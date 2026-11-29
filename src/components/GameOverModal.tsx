import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useGameStore } from '../store/gameStore';
import { propertiesMap, formatMoney } from '../data/boardData';
import { calculateRankings } from '../utils/rules';
import {
  Trophy,
  Crown,
  RotateCcw,
} from 'lucide-react';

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
      try {
        // High density victory confetti blast
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.5 },
        });
        setTimeout(() => {
          confetti({
            particleCount: 80,
            spread: 100,
            origin: { y: 0.3 },
          });
        }, 500);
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

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return (
          <div className="w-7 h-7 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 flex items-center justify-center font-black text-xs shadow-gold-glow">
            1st
          </div>
        );
      case 2:
        return (
          <div className="w-7 h-7 rounded-full bg-gradient-to-r from-slate-300 to-slate-400 text-slate-950 flex items-center justify-center font-black text-xs">
            2nd
          </div>
        );
      case 3:
        return (
          <div className="w-7 h-7 rounded-full bg-gradient-to-r from-amber-700 to-amber-800 text-white flex items-center justify-center font-black text-xs">
            3rd
          </div>
        );
      default:
        return (
          <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-xs">
            {rank}th
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/95 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-sm sm:max-w-md bg-slate-900 border-2 border-yellow-500/80 rounded-3xl shadow-2xl relative text-slate-100 flex flex-col max-h-[96vh] overflow-hidden">
        {/* Winner Hero Header */}
        <div className="p-5 bg-gradient-to-b from-amber-950/90 via-slate-900 to-slate-950 border-b border-yellow-500/40 text-center relative overflow-hidden">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 text-slate-950 flex items-center justify-center mx-auto shadow-gold-glow mb-2 animate-bounce">
            <Trophy className="w-9 h-9" />
          </div>

          <div className="inline-flex items-center gap-1.5 py-0.5 px-3 rounded-full bg-yellow-500/20 text-yellow-300 text-[10px] font-mono uppercase tracking-widest font-bold border border-yellow-500/40 mb-1">
            <Crown className="w-3.5 h-3.5 text-yellow-400" />
            <span>Game Champion</span>
          </div>

          <h1 className="text-3xl font-black font-display text-white tracking-wide uppercase drop-shadow-md">
            {winner?.name}
          </h1>

          <div className="font-lcd text-3xl font-bold text-yellow-300 lcd-glow-gold mt-1">
            {formatMoney(winner?.wealth || 0)} Total Wealth
          </div>
        </div>

        {/* Scrollable Leaderboard Breakdown */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1 text-xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
            Final Standings & Wealth Breakdown
          </div>

          <div className="space-y-2">
            {rankings.map((r, index) => {
              const isWinner = index === 0;
              const hasTieBreak =
                index > 0 &&
                r.wealth === rankings[index - 1].wealth &&
                rankings[index - 1].maxPropertyPrice > r.maxPropertyPrice;

              return (
                <div
                  key={r.playerId}
                  className={`p-3 rounded-2xl border transition-all ${
                    isWinner
                      ? 'bg-gradient-to-r from-amber-950/60 to-slate-900 border-yellow-500/80 shadow-md ring-1 ring-yellow-400/40'
                      : r.isBankrupt
                      ? 'bg-red-950/30 border-red-800/50 opacity-70'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {getRankBadge(r.rank)}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <div
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: r.colour }}
                          />
                          <span className="font-bold text-sm text-slate-100">
                            {r.name}
                          </span>
                        </div>
                        {r.isBankrupt ? (
                          <span className="text-[10px] font-mono text-red-400 font-bold">
                            Bankrupt (Game Ended)
                          </span>
                        ) : (
                          <div className="text-[10px] text-slate-400 font-mono">
                            Rank #{r.rank}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-lcd text-lg font-bold text-teal-300">
                        {formatMoney(r.wealth)}
                      </div>
                      <div className="text-[10px] text-slate-400 uppercase font-mono">
                        Total Wealth
                      </div>
                    </div>
                  </div>

                  {/* Financial Breakdown: Cash + Properties */}
                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Cash:</span>
                      <span className="font-bold text-slate-200">
                        {formatMoney(r.cash)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Properties:</span>
                      <span className="font-bold text-yellow-300">
                        {formatMoney(r.propertiesValue)}
                      </span>
                    </div>
                  </div>

                  {/* Tie-break note if applicable */}
                  {hasTieBreak && (
                    <div className="mt-1.5 pt-1 text-[10px] text-amber-300 font-mono">
                      *Tied on wealth; separated by single most expensive property rule.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 bg-slate-950 border-t border-slate-800">
          <button
            onClick={handleStartNewGame}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-teal-400 text-slate-950 font-black text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-teal-500/30 touch-target active:scale-[0.98]"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Start New Game</span>
          </button>
        </div>
      </div>
    </div>
  );
};
