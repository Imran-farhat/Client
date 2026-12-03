import { useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import balajiSign from '../assets/balaji_clean.png';
import idhreesSign from '../assets/idhrees_clean.png';

const getPhotoSrc = (data) =>
  data?.photo_url ||
  data?.photo_base64 ||
  data?.photoPreview ||
  null;

const AUTHORITIES = [
  {
    sign: balajiSign,
    nameTamil: 'அ. பாலாஜி',
    role: 'மாநில தலைவர்',
    roleEn: 'State President'
  },
  {
    sign: idhreesSign,
    nameTamil: 'ம. முகமது இத்ரீஸ்',
    role: 'பொதுச்செயலாளர்',
    roleEn: 'General Secretary'
  }
];

const processedSignatureCache = new Map();

function DarkSignature({ src, alt, style }) {
  const [blackSign, setBlackSign] = useState(() => processedSignatureCache.get(src) || src);

  useEffect(() => {
    if (processedSignatureCache.has(src)) {
      setBlackSign(processedSignatureCache.get(src));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        const width = canvas.width;
        const height = canvas.height;

        // Step 1: Detect signature ink pixels based on brightness
        const pixels = new Uint8Array(width * height);
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i+1];
          const b = data[i+2];
          const a = data[i+3];
          const brightness = (r + g + b) / 3;
          
          const idx = i / 4;
          if (brightness < 240 && a > 20) {
            pixels[idx] = 1; // Mark as signature ink
          } else {
            pixels[idx] = 0;
          }
        }

        // Step 2: Perform 3x3 Dilation to thicken signature stroke
        const dilated = new Uint8Array(width * height);
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            if (pixels[idx] === 1) {
              for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                  const ny = y + dy;
                  const nx = x + dx;
                  if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
                    dilated[ny * width + nx] = 1;
                  }
                }
              }
            }
          }
        }

        // Step 3: Write back dilated pure black stroke and pure white background
        for (let i = 0; i < data.length; i += 4) {
          const idx = i / 4;
          if (dilated[idx] === 1) {
            data[i] = 0;     // Red
            data[i+1] = 0;   // Green
            data[i+2] = 0;   // Blue
            data[i+3] = 255; // Alpha fully opaque
          } else {
            data[i] = 255;   // Red
            data[i+1] = 255; // Green
            data[i+2] = 255; // Blue
            data[i+3] = 255; // Alpha fully white
          }
        }
        ctx.putImageData(imgData, 0, 0);
        const resultUrl = canvas.toDataURL();
        processedSignatureCache.set(src, resultUrl);
        setBlackSign(resultUrl);
      } catch (err) {
        console.error('Error processing signature:', err);
      }
    };
    img.src = src;
  }, [src]);

  return <img src={blackSign} alt={alt} style={style} crossOrigin="anonymous" />;
}

function CardFront({ member, syncedHeight, innerRef }) {
  const memberPhoto = getPhotoSrc(member);

  const fields = [
    { label: 'Name',     value: member.fullName || '-' },
    { label: 'Posting',  value: (member.posting?.trim() === 'மாநில பொருளாளர்' ? 'உறுப்பினர்' : member.posting) || '-' },
    { label: 'D.O.B',   value: member.dob       || '-' },
    { label: 'District', value: member.pledgeDistrict || member.district || '-' },
    { label: 'Address',  value: member.address   || '-' },
    { label: 'Phone No', value: member.mobile    || '-' },
  ];

  const fieldRow = (label, value, bg) => (
    <div key={label} style={{
      display: 'flex',
      alignItems: 'flex-start',
      minHeight: '22px',
      padding: '3.5px 10px 6px 10px',
      background: bg,
      borderBottom: '0.5px solid #E8EDF3',
      boxSizing: 'border-box'
    }}>
      <div style={{
        width: '74px',
        flexShrink: 0,
        fontSize: '10px',
        fontWeight: '700',
        color: '#333333',
        letterSpacing: '0.3px',
        lineHeight: '1.35',
        paddingTop: '1px',
        textTransform: 'uppercase',
        textAlign: 'left',
        whiteSpace: 'nowrap'
      }}>{label}</div>
      <div style={{
        width: '12px',
        flexShrink: 0,
        fontSize: '11.5px',
        fontWeight: '700',
        color: '#555555',
        lineHeight: '1.35',
        textAlign: 'center',
        marginRight: '4px'
      }}>:</div>
      <div style={{
        flex: 1,
        minWidth: 0,
        fontSize: '12px',
        fontWeight: '700',
        color: '#000000',
        wordBreak: 'break-word',
        overflowWrap: 'anywhere',
        lineHeight: '1.35',
        paddingBottom: '1px',
        textAlign: 'left'
      }}>{value}</div>
    </div>
  );

  return (
    <div id="id-card-front" ref={innerRef} style={{
      width: '320px',
      minHeight: syncedHeight ? `${syncedHeight}px` : '480px',
      height: syncedHeight ? `${syncedHeight}px` : 'auto',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      background: '#FFFFFF',
      color: '#000000',
      borderRadius: '8px',
      borderLeft: '7px solid #FF6600',
      borderRight: '1px solid #CCCCCC',
      borderTop: '1px solid #CCCCCC',
      borderBottom: '1px solid #CCCCCC',
      fontFamily: "'Noto Sans Tamil', 'DM Sans', sans-serif",
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      flexShrink: 0,
      boxSizing: 'border-box'
    }}>
      {/* Top tricolor */}
      <div style={{ display: 'flex', height: '6px', flexShrink: 0 }}>
        <div style={{ flex: 1, background: '#FF6600' }} />
        <div style={{ flex: 1, background: '#FFFFFF', borderBottom: '0.5px solid #D1D5DB' }} />
        <div style={{ flex: 1, background: '#008000' }} />
      </div>

      {/* Navy header */}
      <div style={{ background: '#003366', padding: '5px 8px', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <img src={'/logo.png'} alt="TIWTN" style={{ width: '44px', height: '44px', borderRadius: '50%', border: '1.5px solid #FF6B00', flexShrink: 0 }} onError={(e) => { e.target.style.display = 'none'; }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '12px', fontWeight: '800', color: '#FFFFFF', lineHeight: '1.22' }}>தென்னிந்திய வெல்டிங் தொழிலாளர்கள் நலச்சங்கம்</div>
          <div style={{ fontSize: '7.5px', fontWeight: '700', color: '#E0E0E0', letterSpacing: '0.25px', marginTop: '2px' }}>WELDING PROFESSIONALS WELFARE ASSOCIATION</div>
        </div>
      </div>

      {/* Orange divider bar (clean match with back card) */}
      <div style={{ background: '#FF6B00', height: '4px', flexShrink: 0 }} />

      {/* ── PHOTO (Cover-fit via direct fixed dimensions) ── */}
      <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0', borderBottom: '1px solid #E0E0E0', background: '#FFFFFF', flexShrink: 0 }}>
        <div style={{ position: 'relative', width: '70px', height: '84px' }}>
          {memberPhoto ? (
            <img
              src={memberPhoto}
              alt="Member"
              data-member-photo="true"
              crossOrigin="anonymous"
              style={{
                width: '70px',
                height: '84px',
                objectFit: 'cover',
                objectPosition: 'center top',
                border: '1.5px solid #003366',
                borderRadius: '3px',
                display: 'block'
              }}
            />
          ) : (
            <div style={{ width: '70px', height: '84px', border: '1.5px dashed #003366', borderRadius: '3px', background: '#F0F4F8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: '8px', gap: '3px', margin: '0 auto' }}>
              <span style={{ fontSize: '16px' }}>👤</span>PHOTO
            </div>
          )}

          {/* APPROVED circular rubber stamp overlapping the bottom-right corner of the photo */}
          <div style={{
            position: 'absolute',
            bottom: '-10px',
            right: '-21px',
            width: '40px',
            height: '40px',
            zIndex: 10,
            transform: 'rotate(-8deg)',
            pointerEvents: 'none'
          }}>
            <svg width="100%" height="100%" viewBox="0 0 100 100" style={{ mixBlendMode: 'multiply', opacity: 0.9 }}>
              <defs>
                {/* Curved path for the organization name on top */}
                <path id="topTextPath" d="M 12 50 A 38 38 0 0 1 88 50" fill="none" />
                {/* Curved path for the text on bottom */}
                <path id="bottomTextPath" d="M 88 50 A 38 38 0 0 1 12 50" fill="none" />
              </defs>
              
              {/* Outer thick stamp border */}
              <circle cx="50" cy="50" r="46" stroke="#0044cc" strokeWidth="3" fill="none" />
              
              {/* Inner thin stamp border */}
              <circle cx="50" cy="50" r="37" stroke="#0044cc" strokeWidth="1.2" fill="none" />
              
              {/* Top Curved Text */}
              <text fill="#0044cc" fontSize="8.2" fontWeight="900" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="0.1">
                <textPath href="#topTextPath" startOffset="50%" textAnchor="middle">
                  THENNINDIA WELDING
                </textPath>
              </text>
              
              {/* Bottom Curved Text */}
              <text fill="#0044cc" fontSize="6.8" fontWeight="900" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="0.15">
                <textPath href="#bottomTextPath" startOffset="50%" textAnchor="middle">
                  THOZHILAALARGAL NALASANGAM
                </textPath>
              </text>

              {/* Center box behind APPROVED text */}
              <rect x="13" y="38" width="74" height="24" fill="#FFFFFF" stroke="#0044cc" strokeWidth="2.5" rx="1.5" />
              
              {/* Approved text in the center */}
              <text x="50" y="54" fill="#0044cc" fontSize="10.5" fontWeight="900" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="0.5" textAnchor="middle">
                APPROVED
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* ── All 6 fields (full width) ── */}
      <div style={{ borderBottom: '0.5px solid #E0E0E0', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {fields.map((f, i) =>
          fieldRow(f.label, f.value, i % 2 === 0 ? '#FFFFFF' : '#F4F7FB')
        )}
      </div>

      {/* ── Member ID bar ── */}
      <div style={{ padding: '3.5px 10px', background: '#EBF0F8', borderBottom: '0.5px solid #D8E2EF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <div style={{
            fontSize: '9.5px',
            fontWeight: '700',
            color: '#444444',
            letterSpacing: '0.4px',
            textTransform: 'uppercase',
            marginBottom: '1px'
          }}>உறுப்பினர் எண் / Member ID</div>
          <div style={{
            fontFamily: 'Courier Prime, Courier New, monospace',
            fontSize: '12px',
            fontWeight: '800',
            color: '#000000',
            letterSpacing: '1.8px'
          }}>
            {member.memberId || 'TIWTN-2026-XXXXX'}
          </div>
        </div>
        <img src={'/logo.png'} alt="TIWTN" style={{ width: '22px', height: '22px', borderRadius: '50%', border: '1px solid #FF6B00', opacity: 0.75 }} onError={(e) => { e.target.style.display = 'none'; }} />
      </div>

      {/* ── Signature section ── */}
      <div style={{
        padding: '4px 14px 6px 14px',
        background: '#FFFFFF',
        borderTop: '0.5px solid #E0E0E0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        flexShrink: 0
      }}>
        {AUTHORITIES.map((auth, i) => (
          <div key={i} style={{ width: '46%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <DarkSignature
              src={auth.sign}
              alt={auth.nameTamil}
              style={{
                width: '86px',
                height: '28px',
                objectFit: 'contain',
                objectPosition: 'center bottom',
                display: 'block',
                mixBlendMode: 'multiply',
              }}
            />
            <div style={{ borderTop: '1.5px solid #000000', width: '100%', marginBottom: '2px' }} />
            <div style={{ fontSize: '9px', fontWeight: '800', color: '#000000', lineHeight: '1.18' }}>{auth.nameTamil}</div>
            <div style={{ fontSize: '7.5px', fontWeight: '800', color: '#000000', lineHeight: '1.18' }}>{auth.role}</div>
            <div style={{ fontSize: '7.5px', fontWeight: '800', color: '#000000', lineHeight: '1.18' }}>{auth.roleEn}</div>
          </div>
        ))}
      </div>

      {/* Bottom tricolor */}
      <div style={{ display: 'flex', height: '6px', width: '100%', flexShrink: 0 }}>
        <div style={{ flex: 1, background: '#FF6600' }} />
        <div style={{ flex: 1, background: '#FFFFFF', borderTop: '0.5px solid #D1D5DB' }} />
        <div style={{ flex: 1, background: '#008000' }} />
      </div>
    </div>
  );
}

function CardBack({ member, syncedHeight, innerRef }) {
  return (
    <div id="id-card-back" ref={innerRef} style={{
      width: '320px',
      minHeight: syncedHeight ? `${syncedHeight}px` : '480px',
      height: syncedHeight ? `${syncedHeight}px` : 'auto',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      background: '#FFFFFF',
      color: '#000000',
      borderRadius: '8px',
      borderLeft: '7px solid #FF6600',
      borderRight: '1px solid #CCCCCC',
      borderTop: '1px solid #CCCCCC',
      borderBottom: '1px solid #CCCCCC',
      fontFamily: "'Noto Sans Tamil', 'DM Sans', sans-serif",
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      flexShrink: 0,
      boxSizing: 'border-box'
    }}>
      {/* 1. Tricolor top */}
      <div style={{ display: 'flex', height: '6px', flexShrink: 0 }}>
        <div style={{ flex: 1, background: '#FF6600' }} />
        <div style={{ flex: 1, background: '#FFFFFF', borderBottom: '0.5px solid #D1D5DB' }} />
        <div style={{ flex: 1, background: '#008000' }} />
      </div>

      {/* 2. Navy header — same as front */}
      <div style={{ background: '#003366', padding: '5px 8px', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <img src={'/logo.png'} alt="TIWTN" style={{ width: '44px', height: '44px', borderRadius: '50%', border: '1.5px solid #FF6B00', flexShrink: 0 }} onError={(e) => { e.target.style.display = 'none'; }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '12px', fontWeight: '800', color: '#FFFFFF', lineHeight: '1.22' }}>தென்னிந்திய வெல்டிங் தொழிலாளர்கள் நலச்சங்கம்</div>
          <div style={{ fontSize: '7.5px', fontWeight: '700', color: '#E0E0E0', letterSpacing: '0.25px', marginTop: '2px' }}>WELDING PROFESSIONALS WELFARE ASSOCIATION</div>
        </div>
      </div>

      {/* 3. Orange divider bar spacer */}
      <div style={{ background: '#FF6B00', height: '4px', flexShrink: 0 }} />

      {/* 4. Content body */}
      <div style={{ padding: '7px 10px 7px 12px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', position: 'relative' }}>

        {/* Office address */}
        <div style={{
          padding: '3px 0 5px',
          borderBottom: '0.5px solid #E0E0E0'
        }}>
          <div style={{
            fontSize: '10px',
            fontWeight: '700',
            color: '#444444',
            letterSpacing: '0.4px',
            textTransform: 'uppercase',
            marginBottom: '2px'
          }}>அலுவல முகவரி / OFFICE ADDRESS</div>
          <div style={{
            fontSize: '11px',
            fontWeight: '800',
            color: '#000000',
            lineHeight: '1.28'
          }}>
            தென்னிந்திய வெல்டிங் தொழிலாளர்கள் நலச்சங்கம்<br/>
            133/34, 1A, 1A பெங்களூர் ஹைவே,<br/>
            சென்னை – 600124, தமிழ்நாடு.
          </div>
        </div>

        {/* Joined date */}
        <div style={{ borderBottom: '0.5px solid #E0E0E0', padding: '4px 0' }}>
          <div style={{
            fontSize: '10px',
            fontWeight: '700',
            color: '#444444',
            letterSpacing: '0.4px',
            textTransform: 'uppercase',
            marginBottom: '2px'
          }}>இணைந்த தேதி / DATE OF JOINED</div>
          <div style={{
            fontSize: '11.5px',
            fontWeight: '800',
            color: '#000000',
            lineHeight: '1.25'
          }}>{member.joiningDate || member.joinDate || '-'}</div>
        </div>

        {/* Nominee + blood row */}
        <div style={{ display: 'flex', gap: '8px', borderBottom: '0.5px solid #E0E0E0', padding: '4px 0' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '9.5px',
              fontWeight: '700',
              color: '#333333',
              letterSpacing: '0.3px',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap'
            }}>வாரிசுதாரர் / NOMINEE</div>
            <div style={{
              fontSize: '11.5px',
              fontWeight: '800',
              color: '#000000',
              lineHeight: '1.25',
              wordBreak: 'break-word'
            }}>{member.nomineeName || '-'}</div>
          </div>
          <div style={{ width: '115px', flexShrink: 0 }}>
            <div style={{
              fontSize: '9.5px',
              fontWeight: '700',
              color: '#333333',
              letterSpacing: '0.3px',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap'
            }}>இரத்த பிரிவு / BLOOD</div>
            <div style={{
              fontSize: '11.5px',
              fontWeight: '800',
              color: '#000000',
              lineHeight: '1.25'
            }}>{member.bloodGroup || '-'}</div>
          </div>
        </div>

        {/* Aadhaar */}
        <div style={{ borderBottom: '0.5px solid #E0E0E0', padding: '4px 0' }}>
          <div style={{
            fontSize: '10px',
            fontWeight: '700',
            color: '#444444',
            letterSpacing: '0.4px',
            textTransform: 'uppercase',
            marginBottom: '2px'
          }}>ஆதார் எண் / AADHAAR</div>
          <div style={{
            fontFamily: 'Courier Prime, Courier New, monospace',
            fontSize: '12px',
            fontWeight: '800',
            color: '#000000',
            letterSpacing: '1.8px'
          }}>{member.aadhaar || member.aadhar || '-'}</div>
        </div>

        {/* Contact Numbers */}
        <div style={{ borderBottom: '0.5px solid #E0E0E0', padding: '4px 0' }}>
          <div style={{
            fontSize: '10px',
            fontWeight: '700',
            color: '#444444',
            letterSpacing: '0.4px',
            textTransform: 'uppercase',
            marginBottom: '2px'
          }}>தொடர்பு எண் / CONTACT NO</div>
          <div style={{
            fontSize: '11.5px',
            fontWeight: '800',
            color: '#000000',
            lineHeight: '1.25'
          }}>
            +91 98411 40291, +91 86085 08342
          </div>
        </div>

        {/* Disclaimer */}
        <div style={{ margin: '6px 0 2px', padding: '6px 10px', background: '#FFF8F0', border: '0.5px solid #FFB347', borderRadius: '5px', boxSizing: 'border-box' }}>
          <div style={{ fontSize: '8.5px', color: '#333', lineHeight: '1.3' }}>
            இந்த அட்டை சங்கத்தின் சொத்து. தொலைந்தால் திருப்பித் தரவும்.
          </div>
          <div style={{ fontSize: '7.5px', color: '#666', marginTop: '2px', lineHeight: '1.2' }}>
            If found, please return to the above address.
          </div>
        </div>

        {/* Watermark */}
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', opacity: 0.04, pointerEvents: 'none', zIndex: 0 }}>
          <img src={'/logo.png'} alt="watermark" style={{ width: '130px', height: '130px', borderRadius: '50%' }} />
        </div>

      </div>

      {/* 5. Tricolor bottom — flow, last child */}
      <div style={{ display: 'flex', height: '6px', width: '100%', marginTop: 'auto', flexShrink: 0 }}>
        <div style={{ flex: 1, background: '#FF6600' }} />
        <div style={{ flex: 1, background: '#FFFFFF', borderTop: '0.5px solid #D1D5DB' }} />
        <div style={{ flex: 1, background: '#008000' }} />
      </div>
    </div>
  );
}

function IDCard({ member, onReset, showReset = true }) {
  const containerRef = useRef(null);
  const frontCardRef = useRef(null);
  const backCardRef = useRef(null);
  const [cardScale, setCardScale] = useState(1);
  const [isNarrow, setIsNarrow] = useState(false);
  const [syncedHeight, setSyncedHeight] = useState(480);

  // Measure natural border-box height (including 1px top + 1px bottom border)
  const measureNaturalHeight = (el) => {
    if (!el) return 480;
    const prevHeight = el.style.height;
    const prevMinHeight = el.style.minHeight;
    el.style.height = 'auto';
    el.style.minHeight = '0px';
    const measured = Math.max(el.offsetHeight, el.scrollHeight + 2);
    el.style.height = prevHeight;
    el.style.minHeight = prevMinHeight;
    return measured;
  };

  useEffect(() => {
    let cancelled = false;
    const updateMetrics = () => {
      if (cancelled) return;
      const containerW = containerRef.current?.clientWidth || window.innerWidth;
      const nextScale = containerW < 320 ? Math.min(1, Math.max(0.5, (containerW - 4) / 320)) : 1;
      setCardScale(nextScale);
      setIsNarrow(containerW < 480);

      // Measure natural un-constrained height of both cards to lock identical height
      if (frontCardRef.current && backCardRef.current) {
        const frontH = measureNaturalHeight(frontCardRef.current);
        const backH = measureNaturalHeight(backCardRef.current);
        const targetH = Math.max(480, frontH, backH);
        setSyncedHeight((prev) => (prev !== targetH ? targetH : prev));
      }
    };

    updateMetrics();
    document.fonts?.ready?.then(updateMetrics);
    let ro;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(updateMetrics);
      ro.observe(containerRef.current);
    }
    window.addEventListener('resize', updateMetrics);
    return () => {
      cancelled = true;
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateMetrics);
    };
  }, [member]);

  // Pre-draws photo images as canvas elements (correct cover crop) before html2canvas
  // scale must match the html2canvas scale option so the canvas is drawn at full resolution
  const replacePhotosWithCanvas = async (container, scale = 4) => {
    const photoImgs = container.querySelectorAll('img[data-member-photo="true"]');
    await Promise.all(Array.from(photoImgs).map(img => new Promise((resolve) => {
      // Use fixed logical sizes since we're in an off-screen div
      const logicalW = 70;
      const logicalH = 84;
      const canvasW = logicalW * scale;
      const canvasH = logicalH * scale;
      const source = new Image();
      source.crossOrigin = 'anonymous';
      source.onload = () => {
        const c = document.createElement('canvas');
        c.width = canvasW;
        c.height = canvasH;
        // Force display size to match logical layout (html2canvas reads style px)
        c.style.width = logicalW + 'px';
        c.style.height = logicalH + 'px';
        c.style.border = img.style.border;
        c.style.borderRadius = img.style.borderRadius;
        c.style.display = 'block';
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        // Draw cover-crop: scale to fill, align top-center (face visible)
        const imgRatio = source.naturalWidth / source.naturalHeight;
        const boxRatio = logicalW / logicalH;
        let sw, sh, sx, sy;
        if (imgRatio > boxRatio) {
          sh = source.naturalHeight;
          sw = sh * boxRatio;
          sx = (source.naturalWidth - sw) / 2; // center horizontally
          sy = 0;                               // align top
        } else {
          sw = source.naturalWidth;
          sh = sw / boxRatio;
          sx = 0;
          sy = 0;                               // align top (face)
        }
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
        img.parentNode.replaceChild(c, img);
        resolve();
      };
      source.onerror = () => resolve();
      source.src = img.src;
    })));
  };

  const prepareCardClone = (id, cloneId) => {
    const src = document.getElementById(id);
    const clone = src.cloneNode(true);
    clone.id = cloneId;
    // Preserve ALL exact inline styles (borderLeft orange bar, borderRadius, borders, fonts)
    clone.style.transform = 'none';
    clone.style.margin = '0';
    clone.style.position = 'relative';
    clone.style.opacity = '1';
    clone.querySelectorAll('*').forEach(el => {
      el.style.transform = 'none';
      el.style.backdropFilter = 'none';
      el.style.webkitBackdropFilter = 'none';
    });
    clone.querySelectorAll('img').forEach(img => {
      img.style.opacity = '1';
      img.style.visibility = 'visible';
      img.crossOrigin = 'anonymous';
    });
    // Restore subtle watermark opacity
    const wmImg = clone.querySelector('img[alt="watermark"]');
    if (wmImg && wmImg.parentElement) {
      wmImg.parentElement.style.transform = 'translate(-50%, -50%)';
      wmImg.parentElement.style.opacity = '0.04';
    }
    return clone;
  };

  const waitForImages = async (container) => {
    const imgs = Array.from(container.querySelectorAll('img'));
    await Promise.all(imgs.map((img) => {
      if (img.complete) return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      return new Promise((resolve) => {
        img.onload = () => (img.decode ? img.decode().then(resolve).catch(resolve) : resolve());
        img.onerror = resolve;
      });
    }));
  };

  const downloadCard = async () => {
    const wrap = document.createElement('div');
    wrap.style.cssText = `
      position:fixed;
      left:-99999px;
      top:0;
      width:320px;
      z-index:-999;
      pointer-events:none;
      background:#FFFFFF;
    `;
    document.body.appendChild(wrap);

    const clone = prepareCardClone('id-card-front', 'dl-front-clone');
    wrap.appendChild(clone);

    await document.fonts.ready;
    await replacePhotosWithCanvas(clone, 5);
    await waitForImages(clone);
    await new Promise(r => setTimeout(r, 50));

    const captureW = 320;
    const captureH = Math.max(480, syncedHeight, measureNaturalHeight(clone));
    clone.style.width = `${captureW}px`;
    clone.style.minHeight = `${captureH}px`;
    clone.style.height = `${captureH}px`;

    const canvas = await html2canvas(clone, {
      scale: 5,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#FFFFFF',
      logging: false,
      scrollX: 0,
      scrollY: 0,
      width: captureW,
      height: captureH,
      windowWidth: 1200,
      windowHeight: 3000,
      imageTimeout: 15000,
      onclone: (doc) => {
        doc.querySelectorAll('img').forEach(img => {
          img.crossOrigin = 'anonymous';
        });
      }
    });

    document.body.removeChild(wrap);

    const link = document.createElement('a');
    link.download = `TIWTN_${member.fullName}_IDCard.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadBoth = async () => {
    const wrap = document.createElement('div');
    wrap.style.cssText = `
      position:fixed;
      left:-99999px;
      top:0;
      width:700px;
      z-index:-999;
      pointer-events:none;
      background:#FFFFFF;
      display:flex;
      flex-direction:row;
      align-items:flex-start;
      gap:20px;
      padding:20px;
    `;
    document.body.appendChild(wrap);

    const frontClone = prepareCardClone('id-card-front', 'id-card-front-clone');
    const backClone = prepareCardClone('id-card-back', 'id-card-back-clone');
    wrap.appendChild(frontClone);
    wrap.appendChild(backClone);

    await document.fonts.ready;
    await replacePhotosWithCanvas(frontClone, 5);
    await Promise.all([waitForImages(frontClone), waitForImages(backClone)]);
    await new Promise(r => setTimeout(r, 50));

    // Enforce exact identical dimensions on both front and back clones
    const cardW = 320;
    const cardH = Math.max(
      480,
      syncedHeight,
      measureNaturalHeight(frontClone),
      measureNaturalHeight(backClone)
    );
    frontClone.style.width = `${cardW}px`;
    frontClone.style.minHeight = `${cardH}px`;
    frontClone.style.height = `${cardH}px`;
    backClone.style.width = `${cardW}px`;
    backClone.style.minHeight = `${cardH}px`;
    backClone.style.height = `${cardH}px`;

    const baseOpts = {
      scale: 5,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#FFFFFF',
      logging: false,
      scrollX: 0,
      scrollY: 0,
      width: cardW,
      height: cardH,
      windowWidth: 1200,
      windowHeight: 3000,
      imageTimeout: 15000,
      onclone: (doc) => {
        doc.querySelectorAll('img').forEach(img => {
          img.crossOrigin = 'anonymous';
        });
      }
    };

    const [frontCanvas, backCanvas] = await Promise.all([
      html2canvas(frontClone, baseOpts),
      html2canvas(backClone, baseOpts),
    ]);

    document.body.removeChild(wrap);

    // Combine side-by-side cleanly with guaranteed identical dimensions
    const gap = 100; // pixel gap at scale 5
    const cw = frontCanvas.width;
    const ch = Math.max(frontCanvas.height, backCanvas.height);

    const combined = document.createElement('canvas');
    combined.width = cw + gap + backCanvas.width;
    combined.height = ch;

    const ctx = combined.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, combined.width, combined.height);
    ctx.drawImage(frontCanvas, 0, 0);
    ctx.drawImage(backCanvas, cw + gap, 0);

    const link = document.createElement('a');
    link.download = `TIWTN_${member.fullName}_IDCard_BothSides.png`;
    link.href = combined.toDataURL('image/png', 1.0);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const scaledW = Math.round(320 * cardScale);
  const scaledH = Math.round(syncedHeight * cardScale);

  return (
    <div ref={containerRef} className="space-y-6 w-full">
      <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: '20px', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '12px', color: '#666', marginBottom: '6px', fontWeight: 600 }}>முன்பக்கம் (Front)</p>
          <div style={{ width: `${scaledW}px`, height: `${scaledH}px`, margin: '0 auto', overflow: 'hidden' }}>
            <div style={{ width: '320px', height: `${syncedHeight}px`, transform: cardScale < 1 ? `scale(${cardScale})` : 'none', transformOrigin: 'top left' }}>
              <CardFront member={member} syncedHeight={syncedHeight} innerRef={frontCardRef} />
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '12px', color: '#666', marginBottom: '6px', fontWeight: 600 }}>பின்பக்கம் (Back)</p>
          <div style={{ width: `${scaledW}px`, height: `${scaledH}px`, margin: '0 auto', overflow: 'hidden' }}>
            <div style={{ width: '320px', height: `${syncedHeight}px`, transform: cardScale < 1 ? `scale(${cardScale})` : 'none', transformOrigin: 'top left' }}>
              <CardBack member={member} syncedHeight={syncedHeight} innerRef={backCardRef} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
        <button type="button" onClick={downloadCard} style={{ height: '48px', padding: '0 24px', borderRadius: '12px', border: 'none', background: '#FF6B00', color: '#000000', fontSize: '14px', fontWeight: 700, cursor: 'pointer', minWidth: '210px', width: isNarrow ? '100%' : 'auto' }}>
          அட்டை பதிவிறக்கு / Download Front
        </button>
        <button type="button" onClick={downloadBoth} style={{ height: '48px', padding: '0 24px', borderRadius: '12px', border: '1.5px solid #FF6B00', background: '#FFFFFF', color: '#FF6B00', fontSize: '14px', fontWeight: 700, cursor: 'pointer', minWidth: '220px', width: isNarrow ? '100%' : 'auto' }}>
          இரு பக்கமும் பதிவிறக்கு / Download Both Sides
        </button>
        {showReset && (
          <button type="button" onClick={onReset} style={{ height: '48px', padding: '0 24px', borderRadius: '12px', border: '1.5px solid #CCCCCC', background: '#FFFFFF', color: '#003366', fontSize: '14px', fontWeight: 700, cursor: 'pointer', minWidth: '200px', width: isNarrow ? '100%' : 'auto' }}>
            மேலும் ஒருவரை பதிவு / Register Another
          </button>
        )}
      </div>
    </div>
  );
}

export default IDCard;
