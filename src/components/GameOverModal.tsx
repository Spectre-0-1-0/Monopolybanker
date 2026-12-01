import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { propertiesMap, formatMoney } from '../data/boardData';
import { calculateRankings } from '../utils/rules';
import { LcdPanel } from './ui/LcdPanel';
import { Key } from './ui/Key';

interface GameOverModalProps {
  isOpen: boolean;
  onNewGame: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  onNewGame,
}) => {
  const { status, players, properties, resetGame } = useGameStore();

  useEffect(() => {
    if (isOpen || status === 'finished') {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.5 },
        });
        const t = setTimeout(() => {
          confetti({
            particleCount: 80,
            spread: 100,
            origin: { y: 0.3 },
          });
        }, 450);
        return () => clearTimeout(t);
      } catch {}
    }
  }, [isOpen, status]);

  if (!isOpen && status !== 'finished') return null;

  const rankings = calculateRankings(players, properties, propertiesMap);
  const winner = rankings[0];

  const handleStartNewGame = () => {
    resetGame();
    onNewGame();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/92 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border-2 border-gold rounded-[26px] p-4 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.85)] text-ink flex flex-col max-h-[95vh] gap-3">
        {/* Hero LCD */}
        <div className="flex items-center justify-center gap-2 text-gold pt-1">
          <Trophy className="w-6 h-6" />
          <span className="font-display text-sm font-bold tracking-[0.14em]">
            GAME OVER · FINAL PODIUM
          </span>
        </div>

        <LcdPanel
          topLine={`WINNER ▸ ${winner?.name || 'PLAYER'}`}
          mainValue={formatMoney(winner?.wealth || 0)}
          statusLine="GREATEST TOTAL WEALTH"
        />

        {/* Podium Rankings */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-0">
          {rankings.map((r, index) => {
            const isWinner = index === 0;
            const hasTieBreak =
              index > 0 &&
              r.wealth === rankings[index - 1].wealth &&
              rankings[index - 1].maxPropertyPrice > r.maxPropertyPrice;

            return (
              <div
                key={r.playerId}
                className={`p-3 rounded-[14px] border-2 transition-all ${
                  isWinner
                    ? 'bg-gold-bg border-gold text-gold-text'
                    : r.isBankrupt
                    ? 'bg-housing-raised/50 border-minus/50 opacity-65'
                    : 'bg-housing-raised border-housing-edge'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-display text-xs font-bold px-2 py-0.5 rounded ${
                        isWinner
                          ? 'bg-gold text-teal-ink'
                          : 'bg-housing border border-housing-edge text-text-muted'
                      }`}
                    >
                      #{r.rank}
                    </span>
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: r.colour }}
                    />
                    <span className="font-sans font-semibold text-sm truncate">
                      {r.name}
                    </span>
                    {r.isBankrupt && (
                      <span className="text-[9px] font-display font-bold text-minus bg-housing px-1.5 py-0.5 rounded">
                        BANKRUPT
                      </span>
                    )}
                  </div>

                  <span className="font-lcd text-[26px] leading-none flex-shrink-0">
                    {formatMoney(r.wealth)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] opacity-85 mt-1.5 pt-1 border-t border-black/20 font-sans">
                  <span>Cash: {formatMoney(r.cash)}</span>
                  <span>Deeds: {formatMoney(r.propertiesValue)}</span>
                </div>

                {hasTieBreak && (
                  <div className="mt-1 text-[10px] font-sans text-gold">
                    *Separated by single most expensive property tie-break.
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <Key
          variant="primary"
          label="START NEW GAME"
          onClick={handleStartNewGame}
          className="w-full min-h-[60px]"
        />
      </div>
    </div>
  );
};
