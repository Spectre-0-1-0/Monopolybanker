import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { propertiesMap, formatMoney } from '../data/boardData';
import { canPlayerAvoidBankruptcy } from '../utils/rules';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import { LcdPanel } from './ui/LcdPanel';
import { Key } from './ui/Key';
import { HouseReminder } from './ui/HouseReminder';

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

  const debtorProperties = properties.filter((p) => p.ownerId === debtor.id);
  const cashApplied = Math.max(0, debtor.balance);
  const remainingDebt = Math.max(0, activeDebt.amountDue - cashApplied);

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
    sound.keyClick();
    haptics.keyClick();
    setSelectedProps((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/92 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border-2 border-minus rounded-[24px] p-4 shadow-[0_0_30px_rgba(255,148,151,0.3)] text-ink flex flex-col max-h-[94vh] gap-3">
        <LcdPanel
          compact
          topLine={`DEBT · ${debtor.name} ▸ ${creditor ? creditor.name : 'BANK'}`}
          mainValue={`${formatMoney(remainingDebt)} SHORT`}
          statusLine={`${activeDebt.reason} (${formatMoney(activeDebt.amountDue)} DUE)`}
        />

        {/* Cash Summary */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-[12px] bg-housing-raised border border-housing-edge">
            <div className="font-display text-[10px] text-text-muted">CASH APPLIED</div>
            <div className="font-lcd text-2xl leading-none text-ink mt-0.5">
              {formatMoney(cashApplied)}
            </div>
          </div>
          <div className="p-2.5 rounded-[12px] bg-housing-raised border border-housing-edge">
            <div className="font-display text-[10px] text-text-muted">SELECTED VALUE</div>
            <div
              className={`font-lcd text-2xl leading-none mt-0.5 ${
                isCovered ? 'text-plus' : 'text-gold'
              }`}
            >
              {formatMoney(selectedPropertiesValue)}
            </div>
          </div>
        </div>

        {/* Property Selection */}
        <div className="flex-1 overflow-y-auto space-y-2 min-h-0 pr-0.5">
          <div className="font-display text-[10px] font-bold text-text-muted tracking-wider">
            TAP PROPERTIES TO HAND OVER AT BOARD PRICE
          </div>

          {debtorProperties.length === 0 ? (
            <div className="p-4 rounded-[12px] bg-housing-raised border border-housing-edge text-center text-xs text-text-muted">
              {debtor.name} owns no properties to surrender.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {debtorProperties.map((p) => {
                const data = propertiesMap.get(p.number);
                const isSelected = selectedProps.includes(p.number);
                return (
                  <button
                    key={p.number}
                    type="button"
                    onClick={() => toggleProperty(p.number)}
                    className={`p-2.5 rounded-[12px] border text-left transition-all ${
                      isSelected
                        ? 'bg-gold-bg border-gold text-gold-text'
                        : 'bg-housing-raised border-housing-edge text-ink'
                    }`}
                  >
                    <div className="font-sans font-semibold text-xs truncate">
                      #{p.number} {data?.name}
                    </div>
                    <div className="flex items-center justify-between text-[11px] mt-1">
                      <span className="font-lcd text-lg leading-none">
                        {formatMoney(data?.price || 0)}
                      </span>
                      <span className="font-display text-[10px] text-text-muted">
                        LVL {p.rentLevel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <HouseReminder
            message={
              creditor
                ? `Hand over selected deeds to ${creditor.name} and leave houses where they are.`
                : 'Return selected deeds to the bank and remove houses (levels reset to 1).'
            }
          />
        </div>

        {/* Footer */}
        <div>
          {isCovered ? (
            <Key
              variant="primary"
              label={`SETTLE DEBT · CHANGE ${formatMoney(changeReturned)}`}
              caption="Returns surplus change to debtor"
              onClick={() => resolveDebt(selectedProps)}
              className="w-full min-h-[60px]"
            />
          ) : !canAvoidBankruptcy ? (
            <Key
              variant="event"
              label="DECLARE BANKRUPTCY"
              caption="Cannot cover debt — game ends"
              onClick={() => declareBankruptcy()}
              className="w-full min-h-[60px]"
            />
          ) : (
            <Key
              variant="dark"
              disabled
              label={`NEED ${formatMoney(remainingDebt - selectedPropertiesValue)} MORE`}
              className="w-full min-h-[60px]"
            />
          )}
        </div>
      </div>
    </div>
  );
};
