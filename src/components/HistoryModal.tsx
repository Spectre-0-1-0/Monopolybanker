import React from 'react';
import { History, X, Clock } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import type { TransactionKind } from '../types/game';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const KIND_BADGES: Record<TransactionKind, { label: string; bg: string; text: string }> = {
  start: { label: 'START', bg: 'bg-teal-950/60 border-teal-600/40', text: 'text-teal-300' },
  go: { label: 'GO', bg: 'bg-yellow-950/60 border-yellow-600/40', text: 'text-yellow-300' },
  buy: { label: 'BUY', bg: 'bg-emerald-950/60 border-emerald-600/40', text: 'text-emerald-300' },
  rent: { label: 'RENT', bg: 'bg-blue-950/60 border-blue-600/40', text: 'text-blue-300' },
  ownLanding: { label: 'LANDED', bg: 'bg-cyan-950/60 border-cyan-600/40', text: 'text-cyan-300' },
  colourSetBonus: { label: 'SET BONUS', bg: 'bg-amber-950/60 border-amber-600/40', text: 'text-amber-300' },
  auction: { label: 'AUCTION', bg: 'bg-orange-950/60 border-orange-600/40', text: 'text-orange-300' },
  location: { label: 'LOCATION', bg: 'bg-teal-950/60 border-teal-600/40', text: 'text-teal-300' },
  jailIn: { label: 'JAIL IN', bg: 'bg-red-950/60 border-red-600/40', text: 'text-red-300' },
  jailPay: { label: 'JAIL PAY', bg: 'bg-red-950/60 border-red-600/40', text: 'text-red-300' },
  jailFree: { label: 'JAIL FREE', bg: 'bg-green-950/60 border-green-600/40', text: 'text-green-300' },
  event: { label: 'EVENT', bg: 'bg-purple-950/60 border-purple-600/40', text: 'text-purple-300' },
  debt: { label: 'DEBT', bg: 'bg-rose-950/60 border-rose-600/40', text: 'text-rose-300' },
  bankrupt: { label: 'BANKRUPT', bg: 'bg-red-950/80 border-red-500', text: 'text-red-400' },
  manual: { label: 'MANUAL', bg: 'bg-slate-800 border-slate-700', text: 'text-slate-300' },
};

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { history } = useGameStore();

  if (!isOpen) return null;

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl relative text-slate-100 flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-teal-500/10 text-monopoly-teal border border-teal-500/20">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-100">
                Transaction History
              </h2>
              <div className="text-[11px] text-slate-400 font-mono">
                {history.length} logged {history.length === 1 ? 'event' : 'events'}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="py-3 space-y-2 overflow-y-auto flex-1">
          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              No transactions recorded yet.
            </div>
          ) : (
            history.map((tx) => {
              const badge = KIND_BADGES[tx.kind] || KIND_BADGES.manual;
              return (
                <div
                  key={tx.id}
                  className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${badge.bg} ${badge.text}`}
                      >
                        {badge.label}
                      </span>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{formatTime(tx.time)}</span>
                      </div>
                    </div>
                    <div className="text-slate-200 font-medium leading-relaxed">
                      {tx.description}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors touch-target"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
