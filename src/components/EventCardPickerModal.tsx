import React from 'react';
import { useGameStore } from '../store/gameStore';
import { boardData } from '../data/boardData';
import type { EventCard, EventIconGroup } from '../types/game';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import { DeviceShell } from './ui/DeviceShell';
import { LcdPanel } from './ui/LcdPanel';
import { Key } from './ui/Key';

interface EventCardPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCardSelected: (card: EventCard, drawingPlayerId: string) => void;
  onOpenSwitcher: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

const TONE_COLOR_CLASS: Record<EventIconGroup['tone'], string> = {
  plus: 'text-plus',
  minus: 'text-minus',
  teal: 'text-teal-light',
  gold: 'text-gold',
  muted: 'text-text-muted',
};

export const EventCardPickerModal: React.FC<EventCardPickerModalProps> = ({
  isOpen,
  onClose,
  onCardSelected,
  onOpenSwitcher,
  onOpenHistory,
  onOpenSettings,
}) => {
  const { players, activePlayerId } = useGameStore();

  if (!isOpen) return null;

  const activePlayer =
    players.find((p) => p.id === activePlayerId) || players[0];

  const handleCardTap = (card: EventCard) => {
    if (!activePlayer) return;
    sound.keyClick();
    haptics.keyClick();
    onCardSelected(card, activePlayer.id);
  };

  return (
    <div className="fixed inset-0 z-40 bg-page overflow-y-auto">
      <DeviceShell
        showPlayerPill
        onOpenSwitcher={onOpenSwitcher}
        onOpenHistory={onOpenHistory}
        onOpenSettings={onOpenSettings}
      >
        <div className="flex flex-col flex-1 justify-between gap-2 min-h-0">
          <LcdPanel
            compact
            topLine={`EVENT DECK · ${activePlayer?.name || 'PLAYER'}`}
            mainValue="WHICH CARD?"
            statusLine="MATCH THE BIG ICON ON THE CARD"
          />

          {/* 5 sections from board-data.json eventIconGroups, 3 columns, 48px gold chips */}
          <div className="flex-1 flex flex-col justify-between gap-1.5 py-0.5">
            {boardData.eventIconGroups.map((group) => {
              const cards = boardData.eventCards.filter(
                (c) => c.iconGroup === group.id
              );

              return (
                <div key={group.id} className="space-y-1">
                  <div className="flex items-center gap-1.5 px-0.5 leading-none">
                    <span
                      className={`font-display text-xs font-bold ${
                        TONE_COLOR_CLASS[group.tone]
                      }`}
                    >
                      {group.symbol}
                    </span>
                    <span className="font-display text-[10px] font-bold text-text-muted tracking-[0.12em]">
                      {group.label} ({cards.length})
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {cards.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => handleCardTap(card)}
                        className="h-[46px] sm:h-[48px] px-1.5 rounded-[10px] bg-gold-bg text-gold-text border border-gold/55 hover:border-gold active:scale-[0.97] transition-all flex items-center justify-center text-center leading-tight"
                      >
                        <span className="font-sans text-[11px] font-semibold line-clamp-2">
                          {card.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <Key
            variant="dark"
            compact
            label="BACK"
            onClick={onClose}
            className="w-full"
          />
        </div>
      </DeviceShell>
    </div>
  );
};
