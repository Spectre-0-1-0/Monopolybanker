import React from 'react';
import type { Player } from '../../types/game';
import { CURRENCY_SYMBOL, formatMoney } from '../../data/boardData';
import { AnimatedBalance } from '../AnimatedBalance';

interface BankCardProps {
  player: Player;
  propertyCount: number;
  isActive?: boolean;
  delta?: number;
  onClick?: () => void;
  onPropsClick?: (e: React.MouseEvent) => void;
  compact?: boolean;
}

export const BankCard: React.FC<BankCardProps> = ({
  player,
  propertyCount,
  isActive = false,
  delta,
  onClick,
  onPropsClick,
  compact = false,
}) => {
  const activeStyle: React.CSSProperties = isActive
    ? {
        borderColor: player.colour,
        boxShadow: `0 0 0 3px ${player.colour}55`,
      }
    : {};

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      style={activeStyle}
      className={`relative rounded-[14px] bg-housing-raised border-2 border-housing-edge ${
        compact ? 'p-2.5' : 'p-3'
      } transition-all overflow-hidden flex flex-col justify-between ${
        isActive ? '-translate-y-[2px]' : ''
      } ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''} ${
        player.bankrupt ? 'opacity-50 grayscale' : ''
      }`}
    >
      {/* Jail striped bar pattern overlay */}
      {player.inJail && (
        <div
          className="absolute inset-0 jail-bars-bg pointer-events-none z-10"
          aria-hidden="true"
        />
      )}

      {/* Header row: token dot + name + TURN / JAIL badge */}
      <div className="relative z-20 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-3 h-3 rounded-full flex-shrink-0 border border-white/20"
            style={{ backgroundColor: player.colour }}
          />
          <span className="font-sans font-semibold text-xs sm:text-[13px] text-ink truncate">
            {player.name}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {player.inJail && (
            <span className="bg-housing text-minus border border-minus/60 text-[9px] px-1.5 py-0.5 rounded font-display font-bold tracking-wider">
              JAIL
            </span>
          )}
          {player.bankrupt && (
            <span className="bg-housing text-minus border border-minus text-[9px] px-1.5 py-0.5 rounded font-display font-bold">
              OUT
            </span>
          )}
          {isActive && !player.bankrupt && (
            <span className="bg-gold text-teal-ink text-[9px] px-1.5 py-0.5 rounded font-display font-bold tracking-wider">
              TURN
            </span>
          )}
        </div>
      </div>

      {/* Balance in VT323 32px */}
      <div className="relative z-20 my-1 flex items-baseline justify-between gap-1">
        <div className="font-lcd text-[30px] sm:text-[32px] leading-none text-ink tracking-wide">
          <AnimatedBalance value={player.balance} prefix={CURRENCY_SYMBOL} />
        </div>

        {typeof delta === 'number' && delta !== 0 && (
          <span
            className={`font-lcd text-[22px] leading-none font-bold ${
              delta > 0 ? 'text-plus' : 'text-minus'
            }`}
          >
            {delta > 0 ? `+${formatMoney(delta)}` : formatMoney(delta)}
          </span>
        )}
      </div>

      {/* Footer: Property count */}
      <div className="relative z-20 flex items-center justify-between text-[11px] text-text-muted pt-1 border-t border-housing-edge/70">
        {onPropsClick ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPropsClick(e);
            }}
            className="w-full flex items-center justify-between text-left hover:text-teal-light transition-colors"
          >
            <span className="font-sans">Properties</span>
            <span className="font-display font-bold text-ink">
              {propertyCount} ›
            </span>
          </button>
        ) : (
          <>
            <span className="font-sans">Properties</span>
            <span className="font-display font-bold text-ink">
              {propertyCount}
            </span>
          </>
        )}
      </div>
    </div>
  );
};
