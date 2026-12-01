import React, { useState, useEffect } from 'react';
import { CloudRain } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { GO_SALARY, LOCATION_FEE, formatMoney, CURRENCY_SYMBOL } from '../data/boardData';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import type { Player, EventCard } from '../types/game';

import { DeviceShell } from '../components/ui/DeviceShell';
import { LcdPanel } from '../components/ui/LcdPanel';
import { BankCard } from '../components/ui/BankCard';
import { Key } from '../components/ui/Key';
import { HouseReminder } from '../components/ui/HouseReminder';
import { QuickPlayerSwitcherModal } from '../components/ui/QuickPlayerSwitcherModal';

import { PropertyScreen, type PropertyScreenMode } from './PropertyScreen';
import { ResultScreen } from './ResultScreen';
import { SettingsModal } from '../components/SettingsModal';
import { HistoryModal } from '../components/HistoryModal';
import { PayCollectModal } from '../components/PayCollectModal';
import { PlayerSheetModal } from '../components/PlayerSheetModal';
import { AuctionModal } from '../components/AuctionModal';
import { JailModal } from '../components/JailModal';
import { EventCardPickerModal } from '../components/EventCardPickerModal';
import { EventCardModal } from '../components/EventCardModal';
import { DebtModal } from '../components/DebtModal';
import { GameOverModal } from '../components/GameOverModal';

interface MainScreenProps {
  onNavigateHome: () => void;
}

export const MainScreen: React.FC<MainScreenProps> = ({ onNavigateHome }) => {
  const {
    status,
    players,
    activePlayerId,
    properties,
    history,
    undo,
    undoStack,
    rentCapRemaining,
    houseReminder,
    clearHouseReminder,
    activeDebt,
    activeResult,
    setActivePlayer,
    nextTurn,
    creditGoSalary,
    payLocationFee,
    showToast,
  } = useGameStore();

  const [propertyMode, setPropertyMode] = useState<PropertyScreenMode | null>(null);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPayCollectOpen, setIsPayCollectOpen] = useState(false);
  const [isJailOpen, setIsJailOpen] = useState(false);
  const [jailPlayerId, setJailPlayerId] = useState<string | null>(null);
  const [isEventPickerOpen, setIsEventPickerOpen] = useState(false);
  const [activeEventCard, setActiveEventCard] = useState<EventCard | null>(null);
  const [activeEventPlayerId, setActiveEventPlayerId] = useState<string | null>(null);
  const [auctionPropertyNum, setAuctionPropertyNum] = useState<number | null>(null);
  const [selectedPlayerForSheet, setSelectedPlayerForSheet] = useState<Player | null>(null);

  const activePlayer =
    players.find((p) => p.id === activePlayerId && !p.bankrupt) ||
    players.find((p) => !p.bankrupt) ||
    players[0];

  const canUndo = undoStack.length > 0;

  // Auto-dismiss house reminder after 8 seconds
  useEffect(() => {
    if (houseReminder) {
      const timer = setTimeout(() => {
        clearHouseReminder();
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [houseReminder, clearHouseReminder]);

  const getPlayerPropertiesCount = (playerId: string) =>
    properties.filter((p) => p.ownerId === playerId).length;

  const latestHistoryText = history[0]?.description || 'READY';

  // One-tap GO key
  const handleGoKey = () => {
    if (!activePlayer) return;
    creditGoSalary(activePlayer.id);
    showToast(`${activePlayer.name} collected +${formatMoney(GO_SALARY)} GO salary`, true);
  };

  // One-tap LOCATION key
  const handleLocationKey = () => {
    if (!activePlayer) return;
    const paid = payLocationFee(activePlayer.id);
    if (paid) {
      sound.location();
      haptics.pulse();
      setPropertyMode('location');
    }
  };

  // One-tap JAIL key (opens sheet directly for active player)
  const handleJailKey = () => {
    if (!activePlayer) return;
    setJailPlayerId(activePlayer.id);
    setIsJailOpen(true);
  };

  // If showing ResultScreen (and no active Debt), render ResultScreen cleanly
  const showResultScreen = Boolean(activeResult && !activeDebt);

  return (
    <>
      {showResultScreen ? (
        <ResultScreen
          onOpenSwitcher={() => setIsSwitcherOpen(true)}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      ) : propertyMode !== null ? (
        <PropertyScreen
          mode={propertyMode}
          onClose={() => setPropertyMode(null)}
          onOpenAuction={(num) => setAuctionPropertyNum(num)}
          onOpenSwitcher={() => setIsSwitcherOpen(true)}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      ) : (
        <DeviceShell
          showPlayerPill
          onOpenSwitcher={() => setIsSwitcherOpen(true)}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        >
          <div className="flex flex-col flex-1 justify-between gap-2.5 min-h-0">
            {/* LCD Screen */}
            <LcdPanel
              topLine={`TURN ▸ ${activePlayer?.name || 'PLAYER'}`}
              mainValue={formatMoney(activePlayer?.balance || 0)}
              statusLine={`LAST ▸ ${latestHistoryText}`}
            />

            {/* Rain & Storm banner between LCD and BankCards when active */}
            {rentCapRemaining > 0 && (
              <div className="bg-gold-bg border border-gold rounded-[10px] px-3 py-1.5 flex items-center justify-center gap-2 text-gold-text">
                <CloudRain className="w-4 h-4 text-gold flex-shrink-0" />
                <span className="font-display text-[11px] font-bold tracking-wider">
                  RAIN & STORM · LVL 1 RENT ({rentCapRemaining} LEFT)
                </span>
              </div>
            )}

            {/* BankCards Grid (2x1 for 2 players, 2x2 for 3-4 players) */}
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-2.5">
                {players.map((player) => (
                  <BankCard
                    key={player.id}
                    player={player}
                    propertyCount={getPlayerPropertiesCount(player.id)}
                    isActive={activePlayer?.id === player.id}
                    onClick={() => {
                      sound.keyClick();
                      haptics.keyClick();
                      setActivePlayer(player.id);
                    }}
                    onPropsClick={() => {
                      sound.keyClick();
                      haptics.keyClick();
                      setSelectedPlayerForSheet(player);
                    }}
                  />
                ))}
              </div>
              <div className="text-center font-sans text-[11px] text-text-muted">
                Tap a bank card to make it that player&apos;s turn
              </div>
            </div>

            {/* Physical House Reminder if active */}
            {houseReminder && (
              <HouseReminder
                message={houseReminder}
                onDismiss={clearHouseReminder}
              />
            )}

            {/* 3-Column Keypad filling remaining height */}
            <div className="grid grid-cols-3 gap-2.5 pt-1 mt-auto">
              {/* Row 1 */}
              <Key
                variant="primary"
                label="PROPERTY"
                caption="rent · buy · level up"
                onClick={() => setPropertyMode('normal')}
                className="col-span-2 min-h-[66px]"
              />
              <Key
                variant="standard"
                label="GO"
                caption={`+${CURRENCY_SYMBOL}${GO_SALARY}`}
                onClick={handleGoKey}
                className="min-h-[66px]"
              />

              {/* Row 2 */}
              <Key
                variant="event"
                label="EVENT"
                onClick={() => setIsEventPickerOpen(true)}
                className="min-h-[62px]"
              />
              <Key
                variant="standard"
                label="LOCATION"
                caption={`−${CURRENCY_SYMBOL}${LOCATION_FEE}`}
                onClick={handleLocationKey}
                className="min-h-[62px]"
              />
              <Key
                variant="standard"
                label="JAIL"
                caption="in · out"
                onClick={handleJailKey}
                className="min-h-[62px]"
              />

              {/* Row 3 */}
              <Key
                variant="standard"
                label="PAY"
                caption="any amount"
                onClick={() => setIsPayCollectOpen(true)}
                className="min-h-[62px]"
              />
              <Key
                variant="dark"
                label="UNDO"
                disabled={!canUndo}
                onClick={() => {
                  if (canUndo) undo();
                }}
                className="min-h-[62px]"
              />
              <Key
                variant="dark"
                label="NEXT ▸"
                onClick={nextTurn}
                className="min-h-[62px]"
              />
            </div>
          </div>
        </DeviceShell>
      )}

      {/* Event Card Picker (Full Device View) */}
      <EventCardPickerModal
        isOpen={isEventPickerOpen}
        onClose={() => setIsEventPickerOpen(false)}
        onCardSelected={(card, playerId) => {
          setActiveEventCard(card);
          setActiveEventPlayerId(playerId);
          setIsEventPickerOpen(false);
        }}
        onOpenSwitcher={() => setIsSwitcherOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Event Card Flip & Apply Modal */}
      <EventCardModal
        isOpen={activeEventCard !== null}
        card={activeEventCard}
        drawingPlayerId={activeEventPlayerId}
        onClose={() => {
          setActiveEventCard(null);
          setActiveEventPlayerId(null);
        }}
        onMoveToProperty={() => setPropertyMode('eventMove')}
      />

      {/* Active Player Quick Switcher */}
      <QuickPlayerSwitcherModal
        isOpen={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />

      {/* Player Properties Sheet Modal */}
      <PlayerSheetModal
        player={selectedPlayerForSheet}
        onClose={() => setSelectedPlayerForSheet(null)}
        onOpenGo={handleGoKey}
        onOpenPayCollect={() => setIsPayCollectOpen(true)}
        onOpenJail={(pid) => {
          setJailPlayerId(pid);
          setIsJailOpen(true);
        }}
      />

      {/* Auction Modal */}
      <AuctionModal
        isOpen={auctionPropertyNum !== null}
        propertyNumber={auctionPropertyNum}
        onClose={() => setAuctionPropertyNum(null)}
      />

      {/* Jail Modal */}
      <JailModal
        isOpen={isJailOpen}
        initialPlayerId={jailPlayerId}
        onClose={() => {
          setIsJailOpen(false);
          setJailPlayerId(null);
        }}
      />

      {/* Pay / Collect Modal */}
      <PayCollectModal
        isOpen={isPayCollectOpen}
        onClose={() => setIsPayCollectOpen(false)}
      />

      {/* History & Settings Modals */}
      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onNavigateHome={onNavigateHome}
      />

      {/* Debt & Game Over Modals */}
      <DebtModal />
      <GameOverModal
        isOpen={status === 'finished'}
        onNewGame={onNavigateHome}
      />
    </>
  );
};
