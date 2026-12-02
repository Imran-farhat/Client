import { memo, useMemo } from 'react';

function ParticleBackground() {
  const particles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, index) => {
        const size = `${4 + Math.random() * 6}px`;
        return {
          key: index,
          style: {
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 4}s`,
            animationDuration: `${2 + Math.random() * 3}s`,
            width: size,
            height: size,
            willChange: 'transform, opacity',
          },
        };
      }),
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <span key={p.key} className="particle" style={p.style} />
      ))}
    </div>
  );
}

export default memo(ParticleBackground);
