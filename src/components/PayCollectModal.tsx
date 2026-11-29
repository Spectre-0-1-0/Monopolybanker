import React, { useState } from 'react';
import { ArrowLeftRight, X, Building, Check, Delete } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CURRENCY_SYMBOL, formatMoney } from '../data/boardData';

interface PayCollectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PayCollectModal: React.FC<PayCollectModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { players, transferMoney } = useGameStore();

  const [fromId, setFromId] = useState<string>(players[0]?.id || 'bank');
  const [toId, setToId] = useState<string>(players[1]?.id || 'bank');
  const [amountStr, setAmountStr] = useState<string>('100');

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

  const fromName = fromId === 'bank' ? 'Bank' : fromPlayer?.name || fromId;
  const toName = toId === 'bank' ? 'Bank' : toPlayer?.name || toId;

  const isValid = amount > 0 && fromId !== toId;

  const handleConfirm = () => {
    if (!isValid) return;
    transferMoney(fromId, toId, amount);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl relative text-slate-100 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-teal-500/10 text-monopoly-teal border border-teal-500/20">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-100">
              Pay / Collect
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="py-3 space-y-3 overflow-y-auto flex-1">
          {/* From / To Selection Grid */}
          <div className="grid grid-cols-2 gap-2">
            {/* FROM */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Paying (From)
              </label>
              <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => setFromId('bank')}
                  className={`w-full flex items-center gap-1.5 p-2 rounded-lg text-xs font-semibold border transition-all ${
                    fromId === 'bank'
                      ? 'bg-teal-950/80 border-monopoly-teal text-teal-200'
                      : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Building className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">The Bank</span>
                </button>
                {players.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setFromId(p.id)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-xs font-semibold border transition-all ${
                      fromId === p.id
                        ? 'bg-slate-800 border-monopoly-teal text-slate-100 shadow-sm'
                        : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <div
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: p.colour }}
                      />
                      <span className="truncate">{p.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* TO */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Receiving (To)
              </label>
              <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => setToId('bank')}
                  className={`w-full flex items-center gap-1.5 p-2 rounded-lg text-xs font-semibold border transition-all ${
                    toId === 'bank'
                      ? 'bg-teal-950/80 border-monopoly-teal text-teal-200'
                      : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Building className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">The Bank</span>
                </button>
                {players.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setToId(p.id)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-xs font-semibold border transition-all ${
                      toId === p.id
                        ? 'bg-slate-800 border-monopoly-teal text-slate-100 shadow-sm'
                        : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <div
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: p.colour }}
                      />
                      <span className="truncate">{p.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Transfer LCD Display */}
          <div className="p-3 rounded-xl lcd-screen text-center flex flex-col items-center">
            <span className="text-[10px] font-mono tracking-widest text-teal-400 uppercase">
              Amount to Transfer
            </span>
            <div className="font-lcd text-3xl font-bold text-teal-300 lcd-glow-teal my-0.5">
              {CURRENCY_SYMBOL}{amount}
            </div>
            <div className="text-[11px] text-slate-400 truncate max-w-full">
              {fromId === toId ? (
                <span className="text-red-400 font-semibold">
                  From and To must be different
                </span>
              ) : (
                <span>
                  <strong className="text-slate-200">{fromName}</strong> pays{' '}
                  <strong className="text-teal-300">{formatMoney(amount)}</strong> to{' '}
                  <strong className="text-slate-200">{toName}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Quick Chip Buttons */}
          <div className="grid grid-cols-4 gap-1.5">
            {[50, 100, 200, 500].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleAddQuick(chip)}
                className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-teal-300 font-mono transition-colors"
              >
                +{chip}
              </button>
            ))}
          </div>

          {/* Number Pad (3x4 grid) */}
          <div className="grid grid-cols-3 gap-1.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-lg font-bold text-slate-100 font-lcd transition-colors touch-target flex items-center justify-center"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="py-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-750 text-xs font-bold text-slate-400 uppercase transition-colors touch-target flex items-center justify-center"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-lg font-bold text-slate-100 font-lcd transition-colors touch-target flex items-center justify-center"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="py-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-750 text-slate-400 hover:text-white transition-colors touch-target flex items-center justify-center"
              aria-label="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Footer Confirm */}
        <div className="pt-3 border-t border-slate-800 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition-colors touch-target"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!isValid}
            onClick={handleConfirm}
            className={`flex-1 py-3 font-bold rounded-xl flex items-center justify-center gap-2 transition-all touch-target ${
              isValid
                ? 'bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white shadow-lg shadow-teal-950/40 active:scale-[0.98]'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700/50'
            }`}
          >
            <Check className="w-5 h-5" />
            <span>Confirm Transfer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
