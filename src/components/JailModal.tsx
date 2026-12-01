import React from 'react';
import { X, Lock } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { JAIL_FEE, formatMoney } from '../data/boardData';
import { canPayJailFee } from '../utils/rules';
import { LcdPanel } from './ui/LcdPanel';
import { Key } from './ui/Key';

interface JailModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlayerId?: string | null;
}

export const JailModal: React.FC<JailModalProps> = ({
  isOpen,
  onClose,
  initialPlayerId,
}) => {
  const { players, activePlayerId, sendToJail, leaveJail } = useGameStore();

  if (!isOpen) return null;

  const targetId = initialPlayerId || activePlayerId;
  const player = players.find((p) => p.id === targetId) || players[0];

  if (!player) return null;

  const canAfford = canPayJailFee(player, JAIL_FEE);

  const handleSendToJail = () => {
    sendToJail(player.id);
    onClose();
  };

  const handlePayToLeave = () => {
    leaveJail(player.id, 'pay');
    onClose();
  };

  const handleFreeDouble = () => {
    leaveJail(player.id, 'free');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] p-4 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.75)] text-ink flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-minus" />
            <span className="font-display text-xs font-bold tracking-wider text-text-muted">
              JAIL UNIT · {player.name}
            </span>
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

        <LcdPanel
          compact
          topLine={`PLAYER · ${player.name}`}
          mainValue={player.inJail ? 'IN JAIL' : 'FREE'}
          statusLine={
            player.inJail
              ? 'NO RENT · NO LEVEL UP · NO BIDS'
              : `BALANCE ${formatMoney(player.balance)}`
          }
        />

        {/* Only show options that fit their current jail status */}
        {!player.inJail ? (
          <div className="space-y-2.5">
            <Key
              variant="primary"
              label="GOING TO JAIL"
              caption="Landed on Go To Jail or 3 doubles"
              onClick={handleSendToJail}
              className="w-full min-h-[60px]"
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            <Key
              variant="primary"
              label={`PAY ${formatMoney(JAIL_FEE)} TO LEAVE`}
              caption={
                canAfford
                  ? 'Pays bail to Bank (or failed 3rd double)'
                  : 'Triggers debt flow'
              }
              onClick={handlePayToLeave}
              className="w-full min-h-[60px]"
            />
            <Key
              variant="event"
              label="LEFT FREE (ROLLED A DOUBLE)"
              caption="Free release · M0 fee"
              onClick={handleFreeDouble}
              className="w-full min-h-[60px]"
            />
          </div>
        )}

        <Key variant="dark" compact label="CANCEL" onClick={onClose} className="w-full" />
      </div>
    </div>
  );
};
