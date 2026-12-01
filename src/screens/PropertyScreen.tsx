import React, { useState } from 'react';
import {
  boardData,
  propertiesMap,
  colourGroupsMap,
  CURRENCY_SYMBOL,
  formatMoney,
} from '../data/boardData';
import { useGameStore } from '../store/gameStore';
import { calculateRent, applyPropertyDigit, resolvePropertyAction } from '../utils/rules';
import { sound } from '../utils/audio';
import { DeviceShell } from '../components/ui/DeviceShell';
import { LcdPanel } from '../components/ui/LcdPanel';
import { Key } from '../components/ui/Key';
import { CityChip } from '../components/ui/CityChip';

export type PropertyScreenMode = 'normal' | 'location' | 'eventMove';

interface PropertyScreenProps {
  mode: PropertyScreenMode;
  onClose: () => void;
  onOpenAuction: (propertyNumber: number) => void;
  onOpenSwitcher: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

export const PropertyScreen: React.FC<PropertyScreenProps> = ({
  mode,
  onClose,
  onOpenAuction,
  onOpenSwitcher,
  onOpenHistory,
  onOpenSettings,
}) => {
  const {
    players,
    activePlayerId,
    properties,
    rentCapRemaining,
    buyProperty,
    payRent,
    ownerLanded,
    cancelLocationFee,
    showToast,
  } = useGameStore();

  const [inputBuffer, setInputBuffer] = useState<string>('');
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);

  const activePlayer =
    players.find((p) => p.id === activePlayerId) || players[0];

  const propData = selectedNumber ? propertiesMap.get(selectedNumber) : undefined;
  const propState = selectedNumber
    ? properties.find((p) => p.number === selectedNumber)
    : undefined;
  const group = propData ? colourGroupsMap.get(propData.group) : undefined;
  const owner = propState?.ownerId
    ? players.find((p) => p.id === propState.ownerId)
    : undefined;

  const isOwned = Boolean(owner);
  const isOwnProperty = Boolean(owner && activePlayer && owner.id === activePlayer.id);
  const isOwnerInJail = Boolean(owner?.inJail);

  const currentRent =
    propData && propState && isOwned
      ? calculateRent(propData, propState.rentLevel, rentCapRemaining)
      : 0;

  // Digit pad input rules
  const handleDigit = (digit: string) => {
    const next = applyPropertyDigit(inputBuffer, digit);
    setInputBuffer(next.buffer);
    setSelectedNumber(next.selectedNumber);
  };

  const handleDel = () => {
    if (!inputBuffer) return;
    const next = inputBuffer.slice(0, -1);
    setInputBuffer(next);
    setSelectedNumber(next ? parseInt(next, 10) : null);
  };

  const handleClr = () => {
    setInputBuffer('');
    setSelectedNumber(null);
  };

  const handleSelectChip = (num: number) => {
    setInputBuffer(String(num));
    setSelectedNumber(num);
  };

  const handleCancelOrBack = () => {
    if (mode === 'location') {
      cancelLocationFee();
      showToast('Location cancelled — M100 refunded', false);
    }
    onClose();
  };

  // LCD lines
  let lcdTop = 'PROPERTY # --';
  let lcdMain = '---';
  let lcdStatus = 'WAITING FOR NUMBER';

  if (mode === 'location' && !propData) {
    lcdTop = 'LOCATION FLIGHT · M100 PAID';
    lcdStatus = 'PICK DESTINATION PROPERTY';
  } else if (mode === 'eventMove' && !propData) {
    lcdTop = 'EVENT MOVE · NO GO SALARY';
    lcdStatus = 'PICK DESTINATION PROPERTY';
  }

  if (propData && propState) {
    lcdTop = `PROPERTY # ${propData.number} · ${group?.name || propData.group}`;
    lcdMain = propData.name;

    if (!isOwned) {
      lcdStatus = `UNOWNED · PRICE ${CURRENCY_SYMBOL}${propData.price}`;
    } else if (isOwnProperty) {
      lcdStatus = `YOURS · LEVEL ${propState.rentLevel}`;
    } else if (isOwnerInJail && owner) {
      lcdStatus = `${owner.name} IN JAIL · NO RENT`;
    } else if (owner) {
      if (mode === 'location' || mode === 'eventMove') {
        lcdStatus = `${owner.name} · NO RENT ON MOVE`;
      } else if (rentCapRemaining > 0) {
        lcdStatus = `RAIN: LVL 1 RENT · ${owner.name} ${CURRENCY_SYMBOL}${currentRent}`;
      } else {
        lcdStatus = `${owner.name} · LVL ${propState.rentLevel} · RENT ${CURRENCY_SYMBOL}${currentRent}`;
      }
    }
  }

  // Primary & Secondary Action Bar resolution (exact Section 4 rules)
  const actionDecision = resolvePropertyAction({
    propData,
    propState,
    activePlayer,
    owner,
    mode,
    rentCapRemaining,
    currencySymbol: CURRENCY_SYMBOL,
  });

  const handlePrimaryAction = () => {
    if (!propData || !propState || !activePlayer) return;

    if (actionDecision.kind === 'buy') {
      if (activePlayer.balance < propData.price) {
        sound.error();
        showToast(
          `Not enough cash for ${propData.name} (${formatMoney(propData.price)}) — try AUCTION`,
          false,
          'error'
        );
        return;
      }
      buyProperty(propData.number, activePlayer.id);
      onClose();
      return;
    }

    if (actionDecision.kind === 'levelUp') {
      ownerLanded(propData.number);
      onClose();
      return;
    }

    if (actionDecision.kind === 'nothingHappens') {
      showToast(
        `Moved to ${propData.name} (${owner?.name}) — nothing happens`,
        false
      );
      onClose();
      return;
    }

    if (actionDecision.kind === 'payRent') {
      payRent(propData.number, activePlayer.id);
      onClose();
    }
  };

  const handleSecondaryAction = () => {
    if (propData && !isOwned) {
      onClose();
      onOpenAuction(propData.number);
      return;
    }
    handleCancelOrBack();
  };

  const { primaryLabel, primaryDisabled, secondaryLabel } = actionDecision;

  return (
    <DeviceShell
      showPlayerPill
      onOpenSwitcher={onOpenSwitcher}
      onOpenHistory={onOpenHistory}
      onOpenSettings={onOpenSettings}
    >
      <div className="flex flex-col flex-1 gap-2 min-h-0">
        {/* LCD Screen */}
        <LcdPanel
          compact
          topLine={lcdTop}
          mainValue={lcdMain}
          statusLine={lcdStatus}
        />

        {/* Number Pad: 6 columns x 2 rows */}
        <div>
          <div className="font-display text-[10px] font-bold text-text-muted tracking-[0.14em] mb-1 px-0.5">
            TYPE THE NUMBER ON THE BOARD
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
              <Key
                key={d}
                variant="standard"
                lcdLabel
                compact
                label={d}
                onClick={() => handleDigit(d)}
              />
            ))}
            <Key
              variant="dark"
              compact
              label="DEL"
              onClick={handleDel}
            />
            <Key
              variant="dark"
              compact
              label="CLR"
              onClick={handleClr}
            />
          </div>
        </div>

        {/* City Chips: 8 rows (one per colour group), 3 columns */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-0.5">
          <div className="font-display text-[10px] font-bold text-text-muted tracking-[0.14em] mb-1 px-0.5">
            OR TAP THE CITY
          </div>
          <div className="space-y-1">
            {boardData.colourGroups.map((grp) => (
              <div key={grp.id} className="grid grid-cols-3 gap-1">
                {grp.properties.map((num) => {
                  const data = propertiesMap.get(num);
                  const state = properties.find((p) => p.number === num);
                  const propOwner = state?.ownerId
                    ? players.find((p) => p.id === state.ownerId)
                    : null;
                  if (!data) return null;

                  return (
                    <CityChip
                      key={num}
                      number={data.number}
                      name={data.name}
                      groupId={grp.id}
                      groupColour={grp.colour}
                      selected={selectedNumber === num}
                      ownerColour={propOwner?.colour || null}
                      onClick={() => handleSelectChip(num)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom 2:1 Action Bar (60px keys) */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <Key
            variant="primary"
            disabled={primaryDisabled}
            label={primaryLabel}
            onClick={handlePrimaryAction}
            className="col-span-2 min-h-[60px]"
          />
          <Key
            variant="dark"
            label={secondaryLabel}
            onClick={handleSecondaryAction}
            className="col-span-1 min-h-[60px]"
          />
        </div>
      </div>
    </DeviceShell>
  );
};
