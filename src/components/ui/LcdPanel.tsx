import React, { useEffect, useState, useRef } from 'react';

interface LcdPanelProps {
  topLine: string;
  mainValue: string;
  statusLine: string;
  compact?: boolean;
  className?: string;
}

export const LcdPanel: React.FC<LcdPanelProps> = ({
  topLine,
  mainValue,
  statusLine,
  compact = false,
  className = '',
}) => {
  const [flicker, setFlicker] = useState(false);
  const prevKeyRef = useRef(`${topLine}|${mainValue}|${statusLine}`);

  useEffect(() => {
    const nextKey = `${topLine}|${mainValue}|${statusLine}`;
    if (nextKey !== prevKeyRef.current) {
      prevKeyRef.current = nextKey;
      setFlicker(true);
      const t = setTimeout(() => setFlicker(false), 95);
      return () => clearTimeout(t);
    }
  }, [topLine, mainValue, statusLine]);

  return (
    <div
      className={`bg-housing-raised p-[6px] rounded-[16px] border border-housing-edge ${className}`}
    >
      <div
        className={`bg-lcd rounded-[12px] px-3 ${
          compact ? 'py-2' : 'py-2.5'
        } shadow-[inset_0_3px_8px_rgba(0,0,0,0.35)] font-lcd uppercase flex flex-col justify-between ${
          flicker ? 'animate-lcd-flicker' : ''
        }`}
      >
        <div className="text-[20px] sm:text-[22px] leading-none text-lcd-ink truncate">
          {topLine}
        </div>
        <div
          className={`${
            compact
              ? 'text-[38px] sm:text-[42px]'
              : 'text-[44px] sm:text-[54px]'
          } leading-[0.95] text-lcd-ink tracking-wide my-1 truncate`}
        >
          {mainValue}
        </div>
        <div className="text-[18px] sm:text-[20px] leading-none text-lcd-dim truncate">
          {statusLine}
        </div>
      </div>
    </div>
  );
};
