import React from 'react';
import { X, Check } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { formatMoney } from '../../data/boardData';
import { sound } from '../../utils/audio';
import { haptics } from '../../utils/haptics';

interface QuickPlayerSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickPlayerSwitcherModal: React.FC<QuickPlayerSwitcherModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { players, activePlayerId, setActivePlayer } = useGameStore();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[360px] bg-housing border border-housing-edge rounded-[22px] p-4 shadow-2xl text-ink">
        <div className="flex items-center justify-between pb-3 border-b border-housing-edge">
          <h2 className="font-display text-sm font-bold tracking-wider uppercase text-ink">
            Switch Active Player
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-housing-raised border border-housing-edge text-text-muted hover:text-ink"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-3 space-y-2">
          {players.map((p) => {
            const isActive = p.id === activePlayerId;
            return (
              <button
                key={p.id}
                type="button"
                disabled={p.bankrupt}
                onClick={() => {
                  sound.keyClick();
                  haptics.keyClick();
                  setActivePlayer(p.id);
                  onClose();
                }}
                style={
                  isActive
                    ? { borderColor: p.colour, boxShadow: `0 0 0 2px ${p.colour}55` }
                    : undefined
                }
                className={`w-full p-3 rounded-[14px] bg-housing-raised border-2 border-housing-edge flex items-center justify-between transition-all ${
                  p.bankrupt ? 'opacity-45 cursor-not-allowed' : 'active:scale-[0.98]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: p.colour }}
                  />
                  <div className="text-left min-w-0">
                    <div className="font-sans font-semibold text-sm text-ink truncate flex items-center gap-1.5">
                      <span>{p.name}</span>
                      {p.inJail && (
                        <span className="text-[9px] font-display font-bold text-minus bg-housing px-1.5 py-0.5 rounded">
                          JAIL
                        </span>
                      )}
                    </div>
                    <div className="font-lcd text-[22px] leading-none text-text-muted">
                      {formatMoney(p.balance)}
                    </div>
                  </div>
                </div>

                {isActive && (
                  <span className="bg-gold text-teal-ink text-[10px] font-display font-bold px-2 py-0.5 rounded flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    TURN
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
