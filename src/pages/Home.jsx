import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ParticleBackground from '../components/ParticleBackground';
import OrgLogo from '../components/OrgLogo';
import HeroCarousel from '../components/HeroCarousel';
import AnimatedNumber from '../components/AnimatedNumber';
import { supabase } from '../supabase/client';
import { getSWRCache, setSWRCache } from '../utils/cache';
import SEO from '../components/SEO';
import { ORG_PHONE } from '../config/constants';

const HOME_COUNT_CACHE_KEY = 'home_approved_member_count';

const STATIC_STATS = [
  { label: 'செயல்பாட்டு ஆண்டுகள்', suffix: '+', staticNum: 6 },
  { label: 'கிளைகள்', suffix: '', staticNum: 38 },
];

function Home() {
  const [memberCount, setMemberCount] = useState(() => getSWRCache(HOME_COUNT_CACHE_KEY));
  const debounceRef = useRef(null);

  // Fetch live approved member count from Supabase (pending/rejected are excluded until approved)
  useEffect(() => {
    let mounted = true;
    const fetchCount = async () => {
      try {
        const { count: rawCount, error } = await supabase
          .from('members')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'approved');
        if (error) throw error;
        const total = rawCount ?? 0;
        if (!mounted) return;
        if (total > 0) {
          setSWRCache(HOME_COUNT_CACHE_KEY, total);
        }
        setMemberCount(total);
      } catch (err) {
        console.error('Error fetching member count:', err);
        if (mounted) {
          setMemberCount((prev) => (prev === null ? 0 : prev));
        }
      }
    };
    fetchCount();

    // Debounced real-time subscription so count updates smoothly as new members register
    const sub = supabase
      .channel('home-member-count')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(fetchCount, 400);
      })
      .subscribe();

    return () => {
      mounted = false;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      supabase.removeChannel(sub);
    };
  }, []);

  const displayStats = [
    {
      label: 'மொத்த உறுப்பினர்கள்',
      suffix: '',
      live: true,
      value: memberCount,
    },
    {
      label: STATIC_STATS[0].label,
      suffix: STATIC_STATS[0].suffix,
      value: STATIC_STATS[0].staticNum,
    },
    {
      label: STATIC_STATS[1].label,
      suffix: STATIC_STATS[1].suffix,
      value: STATIC_STATS[1].staticNum,
    },
  ];

  return (
    <>
      <SEO
        title="முகப்பு / Home"
        description={`தென்னிந்திய வெல்டிங் தொழிலாளர்கள் நலச்சங்கம் - Thennindia Welding Thozhilaalargal Nala Sangam. Membership & ID card inquiries: ${ORG_PHONE}`}
        url="/"
      />
      <section className="relative overflow-hidden bg-hero px-6 py-16 md:px-10">
      <ParticleBackground />
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-4xl text-center">
          <div className="logo-ring mx-auto w-fit">
            <OrgLogo size={100} />
          </div>
          <p className="mt-6 text-sm uppercase tracking-[0.3em] text-amber font-semibold">Thennindia Welding Thozhilaalargal Nala Sangam</p>
          <h1 className="mt-4 text-[2rem] font-display tracking-[0.04em] md:text-5xl" style={{ color: '#FFFFFF' }}>தென்னிந்திய வெல்டிங் தொழிலாளர்கள் நலச்சங்கம்</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 md:mt-6" style={{ color: '#B8C9E0' }}>Industrial-Premium Welding Network</p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
            <Link to="/register" className="button-amber inline-flex justify-center px-8 py-4 text-sm font-semibold text-black">
              Join Now
            </Link>
            <Link to="/about" className="inline-flex justify-center rounded-full border-2 px-8 py-4 text-sm font-medium transition hover:bg-white/10" style={{ borderColor: '#FFFFFF', color: '#FFFFFF' }}>
              Learn More
            </Link>
          </div>
        </div>

        <div className="mt-14 space-y-8">
          <HeroCarousel />

          <div className="rounded-[32px] border border-[var(--border)] bg-card p-6 md:p-8" style={{ boxShadow: 'var(--card-shadow)' }}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {displayStats.map((stat, index) => (
                <div key={stat.label} className="rounded-3xl p-6 text-center flex flex-col justify-center" style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderLeft: '3px solid var(--amber)',
                  boxShadow: 'var(--card-shadow)',
                }}>
                  <p className="font-display" style={{ fontSize: '2.8rem', color: 'var(--navy)' }}>
                    {stat.value === null ? (
                      <span className="inline-block h-10 w-24 rounded-xl bg-slate-200/70 dark:bg-white/10 animate-pulse align-middle" />
                    ) : (
                      <AnimatedNumber value={stat.value} duration={380} />
                    )}
                    <span style={{ color: 'var(--amber)' }}>{stat.suffix}</span>
                  </p>
                  <p className="mt-2" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{stat.label}</p>
                  {stat.live && (
                    <p style={{ fontSize: '10px', color: '#22C55E', marginTop: '2px', fontWeight: 600 }}>🟢 Live</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  </>
  );
}

export default Home;
