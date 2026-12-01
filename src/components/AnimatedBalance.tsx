import React, { useEffect, useState, useRef } from 'react';

interface AnimatedBalanceProps {
  value: number;
  prefix?: string;
  className?: string;
}

export const AnimatedBalance: React.FC<AnimatedBalanceProps> = ({
  value,
  prefix = 'M',
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    // If value didn't change, do nothing
    if (prevValueRef.current === value) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const startValue = prevValueRef.current;
    const endValue = value;
    const duration = 600; // ms
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutCubic
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startValue + (endValue - startValue) * ease);

      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        prevValueRef.current = endValue;
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  const absFormatted = Math.abs(displayValue).toLocaleString('en-US');
  const formatted =
    displayValue < 0
      ? `-${prefix}${absFormatted}`
      : `${prefix}${absFormatted}`;

  return <span className={`font-lcd ${className}`}>{formatted}</span>;
};
