import { useEffect, useRef, useState } from 'react';

/**
 * High-performance isolated numeric counter using requestAnimationFrame.
 * Keeps animations self-contained so parent components do not re-render on each frame.
 */
function AnimatedNumber({ value, duration = 420, formatIndian = false, fallback = '...' }) {
  const isNumeric = typeof value === 'number' && !Number.isNaN(value);
  const [display, setDisplay] = useState(() => (isNumeric ? value : 0));
  const prevValueRef = useRef(isNumeric ? value : 0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!isNumeric) return;

    const startVal = prevValueRef.current;
    const targetVal = value;
    if (startVal === targetVal) {
      setDisplay(targetVal);
      return;
    }

    // Respect reduced motion preference or tiny deltas
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || duration <= 0) {
      prevValueRef.current = targetVal;
      setDisplay(targetVal);
      return;
    }

    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic for snappy visual arrival
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (targetVal - startVal) * eased);
      setDisplay(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        prevValueRef.current = targetVal;
        setDisplay(targetVal);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration, isNumeric]);

  if (!isNumeric) return <>{fallback}</>;
  return <>{formatIndian ? display.toLocaleString('en-IN') : display}</>;
}

export default AnimatedNumber;
