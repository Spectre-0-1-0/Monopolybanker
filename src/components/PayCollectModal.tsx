import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CURRENCY_SYMBOL, formatMoney } from '../data/boardData';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import { LcdPanel } from './ui/LcdPanel';
import { Key } from './ui/Key';

interface PayCollectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PayCollectModal: React.FC<PayCollectModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { players, activePlayerId, transferMoney } = useGameStore();

  const [fromId, setFromId] = useState<string>(activePlayerId || players[0]?.id || 'bank');
  const [toId, setToId] = useState<string>('bank');
  const [amountStr, setAmountStr] = useState<string>('100');

  // Default from active player whenever modal opens
  useEffect(() => {
    if (isOpen) {
      const startFrom = activePlayerId || players[0]?.id || 'bank';
      setFromId(startFrom);
      setToId(startFrom === 'bank' ? players[0]?.id || 'bank' : 'bank');
      setAmountStr('100');
    }
  }, [isOpen, activePlayerId, players]);

  if (!isOpen) return null;

  const amount = parseInt(amountStr, 10) || 0;

  const handleDigit = (digit: string) => {
    if (amountStr === '0') {
      setAmountStr(digit);
    } else if (amountStr.length < 5) {
      setAmountStr(amountStr + digit);
    }
  };

  const handleBackspace = () => {
    if (amountStr.length <= 1) {
      setAmountStr('0');
    } else {
      setAmountStr(amountStr.slice(0, -1));
    }
  };

  const handleClear = () => {
    setAmountStr('0');
  };

  const handleAddQuick = (add: number) => {
    const next = Math.min(99999, amount + add);
    setAmountStr(String(next));
  };

  const fromPlayer = players.find((p) => p.id === fromId);
  const toPlayer = players.find((p) => p.id === toId);
  const fromName = fromId === 'bank' ? 'BANK' : fromPlayer?.name || fromId;
  const toName = toId === 'bank' ? 'BANK' : toPlayer?.name || toId;

  const isValid = amount > 0 && fromId !== toId;

  const handleConfirm = () => {
    if (!isValid) return;
    transferMoney(fromId, toId, amount);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] p-4 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.75)] text-ink flex flex-col max-h-[94vh] gap-2.5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="font-display text-xs font-bold tracking-wider text-text-muted">
            PAY / COLLECT TRANSFER
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-housing-raised border border-housing-edge text-text-muted hover:text-ink"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* LCD Transfer Readout */}
        <LcdPanel
          compact
          topLine={`${fromName} ▸ ${toName}`}
          mainValue={`${CURRENCY_SYMBOL}${amount.toLocaleString('en-US')}`}
          statusLine={
            fromId === toId
              ? 'FROM AND TO MUST BE DIFFERENT'
              : `CONFIRM ${formatMoney(amount)} TRANSFER`
          }
        />

        {/* From / To Pickers */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="space-y-1">
            <div className="font-display text-[10px] font-bold text-text-muted tracking-wider">
              FROM
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
              <button
                type="button"
                onClick={() => {
                  sound.keyClick();
                  haptics.keyClick();
                  setFromId('bank');
                }}
                className={`w-full p-2 rounded-[10px] border text-left font-sans font-semibold transition-all ${
                  fromId === 'bank'
                    ? 'bg-teal text-teal-ink border-teal-light'
                    : 'bg-housing-raised border-housing-edge text-text-muted'
                }`}
              >
                The Bank
              </button>
              {players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    sound.keyClick();
                    haptics.keyClick();
                    setFromId(p.id);
                  }}
                  className={`w-full p-2 rounded-[10px] border text-left font-sans font-semibold flex items-center gap-1.5 transition-all ${
                    fromId === p.id
                      ? 'bg-teal text-teal-ink border-teal-light'
                      : 'bg-housing-raised border-housing-edge text-ink'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: p.colour }}
                  />
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="font-display text-[10px] font-bold text-text-muted tracking-wider">
              TO
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
              <button
                type="button"
                onClick={() => {
                  sound.keyClick();
                  haptics.keyClick();
                  setToId('bank');
                }}
                className={`w-full p-2 rounded-[10px] border text-left font-sans font-semibold transition-all ${
                  toId === 'bank'
                    ? 'bg-teal text-teal-ink border-teal-light'
                    : 'bg-housing-raised border-housing-edge text-text-muted'
                }`}
              >
                The Bank
              </button>
              {players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    sound.keyClick();
                    haptics.keyClick();
                    setToId(p.id);
                  }}
                  className={`w-full p-2 rounded-[10px] border text-left font-sans font-semibold flex items-center gap-1.5 transition-all ${
                    toId === p.id
                      ? 'bg-teal text-teal-ink border-teal-light'
                      : 'bg-housing-raised border-housing-edge text-ink'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: p.colour }}
                  />
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Chips: 50, 100, 200 */}
        <div className="grid grid-cols-3 gap-1.5">
          {[50, 100, 200].map((chip) => (
            <Key
              key={chip}
              variant="dark"
              compact
              lcdLabel
              label={`+${chip}`}
              onClick={() => handleAddQuick(chip)}
            />
          ))}
        </div>

        {/* Cream VT323 Number Pad */}
        <div className="grid grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <Key
              key={digit}
              variant="standard"
              lcdLabel
              compact
              label={digit}
              onClick={() => handleDigit(digit)}
            />
          ))}
          <Key variant="dark" compact label="CLR" onClick={handleClear} />
          <Key
            variant="standard"
            lcdLabel
            compact
            label="0"
            onClick={() => handleDigit('0')}
          />
          <Key variant="dark" compact label="DEL" onClick={handleBackspace} />
        </div>

        {/* Bottom Confirm */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <Key variant="dark" label="CANCEL" onClick={onClose} />
          <Key
            variant="primary"
            disabled={!isValid}
            label="CONFIRM"
            onClick={handleConfirm}
            className="col-span-2"
          />
        </div>
      </div>
    </div>
  );
};
