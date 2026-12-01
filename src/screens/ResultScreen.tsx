import React, { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import {
  propertiesMap,
  colourGroupsMap,
  formatMoney,
  CURRENCY_SYMBOL,
} from '../data/boardData';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import { DeviceShell } from '../components/ui/DeviceShell';
import { LcdPanel } from '../components/ui/LcdPanel';
import { BankCard } from '../components/ui/BankCard';
import { DeedCard } from '../components/ui/DeedCard';
import { HouseReminder } from '../components/ui/HouseReminder';
import { Key } from '../components/ui/Key';

interface ResultScreenProps {
  onOpenSwitcher: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  onOpenSwitcher,
  onOpenHistory,
  onOpenSettings,
}) => {
  const {
    activeResult,
    players,
    properties,
    activePlayerId,
    clearResult,
    undo,
  } = useGameStore();

  const [autoClosePaused, setAutoClosePaused] = useState(false);

  // Sound + haptic feedback once per activeResult
  useEffect(() => {
    if (!activeResult) return;
    setAutoClosePaused(false);

    if (activeResult.kind === 'buy') {
      sound.buy();
      haptics.strongPulse();
    } else if (activeResult.kind === 'rent') {
      sound.rent();
      haptics.pulse();
    } else {
      sound.ownLanding();
      haptics.pulse();
    }
  }, [activeResult?.id]);

  // Auto-close after 3 seconds unless paused by touching the screen
  useEffect(() => {
    if (!activeResult || autoClosePaused) return;
    const timer = setTimeout(() => {
      clearResult();
    }, 3000);
    return () => clearTimeout(timer);
  }, [activeResult, autoClosePaused, clearResult]);

  if (!activeResult) return null;

  const propData = propertiesMap.get(activeResult.propertyNumber);
  const group = propData ? colourGroupsMap.get(propData.group) : undefined;
  const owner = players.find((p) => p.id === activeResult.ownerId);
  const payer = activeResult.payerId
    ? players.find((p) => p.id === activeResult.payerId)
    : undefined;

  if (!propData || !group || !owner) return null;

  const getPropCount = (pid: string) =>
    properties.filter((p) => p.ownerId === pid).length;

  let topLine = '';
  let mainValue = '';
  let statusLine = '';

  if (activeResult.kind === 'rent' && payer) {
    topLine = `${payer.name} ▸ ${owner.name}`;
    mainValue = formatMoney(activeResult.amount);
    statusLine = `${propData.name} RENT LEVEL ${activeResult.oldLevel} ▸ ${activeResult.newLevel}`;
  } else if (activeResult.kind === 'buy') {
    topLine = `BUY ▸ ${owner.name}`;
    mainValue = formatMoney(activeResult.amount);
    statusLine = `${propData.name} · LEVEL ${activeResult.newLevel}`;
  } else {
    topLine = `${owner.name} ▸ LEVEL UP`;
    mainValue = `LVL ${activeResult.oldLevel} ▸ ${activeResult.newLevel}`;
    statusLine = `${propData.name} · ${CURRENCY_SYMBOL}${propData.rent[activeResult.newLevel - 1]} RENT`;
  }

  return (
    <DeviceShell
      showPlayerPill
      onOpenSwitcher={onOpenSwitcher}
      onOpenHistory={onOpenHistory}
      onOpenSettings={onOpenSettings}
    >
      {/* Touching anywhere (other than keys) cancels auto-close */}
      <div
        onClick={() => {
          if (!autoClosePaused) setAutoClosePaused(true);
        }}
        className="flex flex-col flex-1 justify-between gap-2.5 min-h-0"
      >
        <LcdPanel
          compact
          topLine={topLine}
          mainValue={mainValue}
          statusLine={statusLine}
        />

        {/* Affected BankCards */}
        {activeResult.kind === 'rent' && payer ? (
          <div className="grid grid-cols-2 gap-2">
            <BankCard
              compact
              player={payer}
              propertyCount={getPropCount(payer.id)}
              isActive={payer.id === activePlayerId}
              delta={-activeResult.amount}
            />
            <BankCard
              compact
              player={owner}
              propertyCount={getPropCount(owner.id)}
              isActive={owner.id === activePlayerId}
              delta={activeResult.amount}
            />
          </div>
        ) : (
          <BankCard
            compact
            player={owner}
            propertyCount={getPropCount(owner.id)}
            isActive={owner.id === activePlayerId}
            delta={activeResult.kind === 'buy' ? -activeResult.amount : undefined}
          />
        )}

        {/* Deed Card showing was -> now */}
        <DeedCard
          property={propData}
          group={group}
          currentLevel={activeResult.newLevel}
          previousLevel={activeResult.oldLevel}
          isOwned
        />

        {/* House Reminder */}
        <HouseReminder message={activeResult.houseReminderText} />

        {/* Action Keys: stopPropagation so tapping keys doesn't merely pause */}
        <div
          className="grid grid-cols-3 gap-2 pt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Key
            variant="dark"
            label="UNDO"
            onClick={() => undo()}
            className="col-span-1"
          />
          <Key
            variant="primary"
            label="DONE"
            caption={
              autoClosePaused ? 'auto-close paused' : 'closes by itself in 3s'
            }
            onClick={() => clearResult()}
            className="col-span-2"
          />
        </div>
      </div>
    </DeviceShell>
  );
};
