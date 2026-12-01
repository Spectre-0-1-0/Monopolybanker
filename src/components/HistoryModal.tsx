import React from 'react';
import { History, X, Clock } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import type { TransactionKind } from '../types/game';
import { Key } from './ui/Key';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const KIND_BADGES: Record<TransactionKind, { label: string; toneClass: string }> = {
  start: { label: 'START', toneClass: 'border-teal text-teal-light' },
  go: { label: 'GO', toneClass: 'border-gold text-gold' },
  buy: { label: 'BUY', toneClass: 'border-plus text-plus' },
  rent: { label: 'RENT', toneClass: 'border-teal text-teal-light' },
  ownLanding: { label: 'LVL UP', toneClass: 'border-plus text-plus' },
  colourSetBonus: { label: 'SET', toneClass: 'border-gold text-gold' },
  auction: { label: 'AUCTION', toneClass: 'border-gold text-gold' },
  location: { label: 'LOCATION', toneClass: 'border-teal text-teal-light' },
  jailIn: { label: 'JAIL IN', toneClass: 'border-minus text-minus' },
  jailPay: { label: 'BAIL', toneClass: 'border-minus text-minus' },
  jailFree: { label: 'DOUBLE', toneClass: 'border-plus text-plus' },
  event: { label: 'EVENT', toneClass: 'border-gold text-gold' },
  debt: { label: 'DEBT', toneClass: 'border-minus text-minus' },
  bankrupt: { label: 'BANKRUPT', toneClass: 'border-minus text-minus' },
  manual: { label: 'UNIT', toneClass: 'border-housing-edge text-text-muted' },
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] p-4 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.8)] text-ink flex flex-col max-h-[88vh] gap-3">
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-housing-edge">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-teal-light" />
            <div>
              <h2 className="font-display text-sm font-bold tracking-wider">
                TRANSACTION LOG
              </h2>
              <div className="font-sans text-[11px] text-text-muted">
                {history.length} recorded {history.length === 1 ? 'event' : 'events'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-housing-raised border border-housing-edge text-text-muted hover:text-ink"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        <div className="space-y-2 overflow-y-auto flex-1 pr-0.5 min-h-0">
          {history.length === 0 ? (
            <div className="py-12 text-center font-sans text-xs text-text-muted">
              No transactions recorded yet.
            </div>
          ) : (
            history.map((tx) => {
              const badge = KIND_BADGES[tx.kind] || KIND_BADGES.manual;
              return (
                <div
                  key={tx.id}
                  className="p-3 rounded-[12px] bg-housing-raised border border-housing-edge space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-display text-[10px] font-bold px-2 py-0.5 rounded bg-housing border ${badge.toneClass}`}
                    >
                      {badge.label}
                    </span>
                    <div className="flex items-center gap-1 text-[10px] text-text-muted font-sans">
                      <Clock className="w-3 h-3" />
                      <span>{formatTime(tx.time)}</span>
                    </div>
                  </div>
                  <div className="font-sans text-ink leading-relaxed">
                    {tx.description}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <Key variant="dark" compact label="CLOSE" onClick={onClose} className="w-full" />
      </div>
    </div>
  );
};
