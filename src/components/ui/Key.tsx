import React from 'react';
import { sound } from '../../utils/audio';
import { haptics } from '../../utils/haptics';

export type KeyVariant = 'primary' | 'event' | 'standard' | 'dark';

interface KeyProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: KeyVariant;
  label: React.ReactNode;
  caption?: string;
  lcdLabel?: boolean;
  compact?: boolean;
}

const VARIANT_CLASSES: Record<KeyVariant, string> = {
  primary:
    'bg-teal text-teal-ink shadow-[0_6px_0_#0F6E70] active:shadow-[0_2px_0_#0F6E70]',
  event:
    'bg-gold text-teal-ink shadow-[0_6px_0_#9C7A1F] active:shadow-[0_2px_0_#9C7A1F]',
  standard:
    'bg-key-cream text-lcd-ink shadow-[0_6px_0_#A8A291] active:shadow-[0_2px_0_#A8A291]',
  dark:
    'bg-housing-raised text-ink border border-housing-edge shadow-[0_6px_0_#0E1013] active:shadow-[0_2px_0_#0E1013]',
};

const DISABLED_CLASSES =
  'bg-housing-raised/60 text-text-muted border border-housing-edge/60 shadow-[0_4px_0_#0E1013] opacity-55 cursor-not-allowed';

export const Key: React.FC<KeyProps> = ({
  variant = 'standard',
  label,
  caption,
  lcdLabel = false,
  compact = false,
  disabled,
  className = '',
  onClick,
  type = 'button',
  ...rest
}) => {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    sound.keyClick();
    haptics.keyClick();
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={`rounded-[15px] flex flex-col items-center justify-center text-center transition-transform duration-75 select-none mb-[6px] ${
        compact ? 'min-h-[44px] px-1.5 py-1.5' : 'min-h-[56px] px-1.5 sm:px-2.5 py-2'
      } ${
        disabled
          ? DISABLED_CLASSES
          : `${VARIANT_CLASSES[variant]} active:translate-y-[4px]`
      } ${className}`}
      {...rest}
    >
      <span
        className={
          lcdLabel
            ? 'font-lcd text-[26px] leading-none tracking-wide'
            : 'font-display text-[12px] sm:text-[14px] font-bold leading-tight tracking-[0.06em] uppercase'
        }
      >
        {label}
      </span>
      {caption && (
        <span className="font-sans text-[10px] leading-tight opacity-80 mt-0.5 truncate max-w-full">
          {caption}
        </span>
      )}
    </button>
  );
};
