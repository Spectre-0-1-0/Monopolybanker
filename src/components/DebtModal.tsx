import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { propertiesMap, formatMoney } from '../data/boardData';
import { canPlayerAvoidBankruptcy } from '../utils/rules';
import {
  AlertTriangle,
  CheckCircle2,
  Skull,
} from 'lucide-react';

export const DebtModal: React.FC = () => {
  const { activeDebt, players, properties, resolveDebt, declareBankruptcy } =
    useGameStore();

  const [selectedProps, setSelectedProps] = useState<number[]>([]);

  if (!activeDebt) return null;

  const debtor = players.find((p) => p.id === activeDebt.debtorId);
  const creditor = activeDebt.creditorId
    ? players.find((p) => p.id === activeDebt.creditorId)
    : null;

  if (!debtor) return null;

  // Debtor's properties
  const debtorProperties = properties.filter((p) => p.ownerId === debtor.id);

  // Cash applied (all debtor's cash)
  const cashApplied = Math.max(0, debtor.balance);
  const remainingDebt = Math.max(0, activeDebt.amountDue - cashApplied);

  // Value of selected properties
  const selectedPropertiesValue = selectedProps.reduce((sum, num) => {
    const data = propertiesMap.get(num);
    return sum + (data ? data.price : 0);
  }, 0);

  const isCovered = selectedPropertiesValue >= remainingDebt;
  const changeReturned = Math.max(0, selectedPropertiesValue - remainingDebt);
  const canAvoidBankruptcy = canPlayerAvoidBankruptcy(
    debtor,
    properties,
    propertiesMap,
    activeDebt.amountDue
  );

  const toggleProperty = (num: number) => {
    setSelectedProps((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
    );
  };

  const handleConfirmResolution = () => {
    if (!isCovered) return;
    resolveDebt(selectedProps);
  };

  const handleBankruptcy = () => {
    declareBankruptcy();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/95 backdrop-blur-md animate-fadeIn">
      {/* Red pulsing border overlay per spec */}
      <div className="absolute inset-0 pointer-events-none border-4 border-red-500/50 animate-pulse" />

      <div className="w-full max-w-sm sm:max-w-md bg-slate-900 border-2 border-red-500/80 rounded-2xl shadow-2xl relative text-slate-100 flex flex-col max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-red-950 via-slate-900 to-red-950 border-b border-red-500/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40">
              <AlertTriangle className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <h2 className="text-base font-black font-display uppercase tracking-wider text-red-400">
                DEBT RECOVERY
              </h2>
              <div className="text-[11px] text-red-300 font-mono">
                {debtor.name} owes {formatMoney(activeDebt.amountDue)} to {creditor ? creditor.name : 'the Bank'}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Reason Banner */}
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <span className="text-slate-400">Payment Reason:</span>
            <span className="font-bold text-slate-200">{activeDebt.reason}</span>
          </div>

          {/* Breakdown: Cash Applied + Remaining Debt */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] text-slate-400 font-mono uppercase">
                1. Cash Applied
              </div>
              <div className="font-lcd text-xl font-bold text-teal-300">
                {formatMoney(cashApplied)}
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                (All balance used)
              </div>
            </div>

            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/40">
              <div className="text-[10px] text-red-300 font-mono uppercase">
                2. Remaining Deficit
              </div>
              <div className="font-lcd text-xl font-bold text-red-400">
                {formatMoney(remainingDebt)}
              </div>
              <div className="text-[10px] text-red-300/80 font-mono mt-0.5">
                Needs property value
              </div>
            </div>
          </div>

          {/* Properties Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300 uppercase tracking-wide">
              <span>Select Properties to Hand Over:</span>
              <span className="font-mono text-amber-400 text-[11px]">
                Selected: {formatMoney(selectedPropertiesValue)}
              </span>
            </div>

            {debtorProperties.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-slate-400">
                {debtor.name} owns no properties to surrender!
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-0.5">
                {debtorProperties.map((p) => {
                  const data = propertiesMap.get(p.number);
                  const isSelected = selectedProps.includes(p.number);
                  return (
                    <button
                      key={p.number}
                      type="button"
                      onClick={() => toggleProperty(p.number)}
                      className={`p-2.5 rounded-xl border text-left transition-all touch-target flex flex-col justify-between ${
                        isSelected
                          ? 'bg-amber-950/80 border-amber-500 shadow-md ring-1 ring-amber-400'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-xs text-slate-100 truncate">
                        {data?.name}
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-lcd mt-1.5 pt-1 border-t border-slate-800/80">
                        <span className="text-teal-400 font-bold">
                          Worth {formatMoney(data ? data.price : 0)}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Lvl {p.rentLevel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Real Deed Card Rule Reminder */}
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 space-y-1">
            <div className="font-semibold text-amber-300">Rule Instructions:</div>
            {creditor ? (
              <p>
                Transferred to <strong>{creditor.name}</strong> at current rent levels. Hand over physical deed cards and leave houses where they are.
              </p>
            ) : (
              <p>
                Transferred to <strong>the Bank</strong>. Return deed cards to the bank and remove houses (levels reset to 1).
              </p>
            )}
          </div>

          {/* Change Returned Notice if Covered */}
          {isCovered && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/60 text-center animate-fadeIn">
              <div className="text-[10px] font-mono text-emerald-300 uppercase">
                Debt Cleared • Change Returned to {debtor.name}
              </div>
              <div className="font-lcd text-2xl font-bold text-emerald-400 my-0.5">
                +{formatMoney(changeReturned)}
              </div>
              <div className="text-[10px] text-emerald-300/80 font-mono">
                {debtor.name}'s new balance after receiving change
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2">
          {isCovered ? (
            <button
              onClick={handleConfirmResolution}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-black text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 touch-target active:scale-[0.98]"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Confirm & Pay (Change: {formatMoney(changeReturned)})</span>
            </button>
          ) : !canAvoidBankruptcy ? (
            <button
              onClick={handleBankruptcy}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-black text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-red-950/60 touch-target active:scale-[0.98] animate-pulse"
            >
              <Skull className="w-5 h-5 text-red-200" />
              <span>Declare Bankruptcy (Game Over)</span>
            </button>
          ) : (
            <div className="text-center text-xs font-mono text-red-400 py-2">
              Select properties worth at least {formatMoney(remainingDebt)} (Still short: {formatMoney(remainingDebt - selectedPropertiesValue)})
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
