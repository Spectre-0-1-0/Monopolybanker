import React, { useState, useEffect } from 'react';
import {
  Undo2,
  History as HistoryIcon,
  Settings,
  Building,
  ArrowRightCircle,
  Sparkles,
  MapPin,
  Lock,
  ArrowLeftRight,
  Home,
  HomeIcon,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { SettingsModal } from '../components/SettingsModal';
import { HistoryModal } from '../components/HistoryModal';
import { GoModal } from '../components/GoModal';
import { PayCollectModal } from '../components/PayCollectModal';
import { LocationModal } from '../components/LocationModal';
import { PropertyPickerModal } from '../components/PropertyPickerModal';
import { DeedSheetModal } from '../components/DeedSheetModal';
import { PlayerSheetModal } from '../components/PlayerSheetModal';
import { AuctionModal } from '../components/AuctionModal';
import { JailModal } from '../components/JailModal';
import { EventCardPickerModal } from '../components/EventCardPickerModal';
import { EventCardModal } from '../components/EventCardModal';
import { DebtModal } from '../components/DebtModal';
import { GameOverModal } from '../components/GameOverModal';
import { AnimatedBalance } from '../components/AnimatedBalance';
import { CURRENCY_SYMBOL } from '../data/boardData';
import type { Player, EventCard } from '../types/game';

interface MainScreenProps {
  onNavigateHome: () => void;
}

export const MainScreen: React.FC<MainScreenProps> = ({ onNavigateHome }) => {
  const {
    status,
    players,
    properties,
    undo,
    undoStack,
    rentCapRemaining,
    houseReminder,
    clearHouseReminder,
  } = useGameStore();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isGoOpen, setIsGoOpen] = useState(false);
  const [isPayCollectOpen, setIsPayCollectOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isPropertyPickerOpen, setIsPropertyPickerOpen] = useState(false);
  const [isEventPickerOpen, setIsEventPickerOpen] = useState(false);
  const [activeEventCard, setActiveEventCard] = useState<EventCard | null>(null);
  const [activeEventPlayerId, setActiveEventPlayerId] = useState<string | null>(null);
  const [isJailOpen, setIsJailOpen] = useState(false);
  const [jailPlayerId, setJailPlayerId] = useState<string | null>(null);
  const [auctionPropertyNum, setAuctionPropertyNum] = useState<number | null>(null);
  const [selectedPropertyNum, setSelectedPropertyNum] = useState<number | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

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

  const handlePropertySelected = (propertyNumber: number) => {
    setIsPropertyPickerOpen(false);
    setSelectedPropertyNum(propertyNumber);
  };

  const getPlayerPropertiesCount = (playerId: string) => {
    return properties.filter((p) => p.ownerId === playerId).length;
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-925 text-slate-100 w-full max-w-[390px] mx-auto px-3.5 py-3 safe-top safe-bottom justify-between overflow-x-hidden">
      {/* 1. Header Bar: Home, Undo, History, Settings */}
      <header className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
        <button
          onClick={onNavigateHome}
          className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white touch-target flex items-center justify-center transition-colors"
          title="Home"
          aria-label="Home"
        >
          <Home className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          {/* Undo Button with Snapshots */}
          <button
            onClick={() => {
              if (canUndo) {
                undo();
              }
            }}
            disabled={!canUndo}
            className={`p-2.5 rounded-xl border flex items-center justify-center transition-all touch-target ${
              canUndo
                ? 'bg-slate-900 border-teal-500/50 text-monopoly-teal hover:text-monopoly-teal-light shadow-lcd'
                : 'bg-slate-900/40 border-slate-800/50 text-slate-600 cursor-not-allowed'
            }`}
            title={canUndo ? `Undo last action (${undoStack.length} snapshots available)` : 'Undo'}
            aria-label="Undo"
          >
            <Undo2 className="w-5 h-5" />
          </button>

          {/* History Button */}
          <button
            onClick={() => setIsHistoryOpen(true)}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white touch-target flex items-center justify-center transition-colors"
            title="Transaction History"
            aria-label="History"
          >
            <HistoryIcon className="w-5 h-5" />
          </button>

          {/* Settings Button */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white touch-target flex items-center justify-center transition-colors"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* House Reminder Banner */}
      {houseReminder && (
        <div className="my-1.5 p-2.5 rounded-xl bg-gradient-to-r from-amber-950/80 to-slate-900 border-2 border-amber-500/50 text-xs text-amber-200 flex items-center justify-between gap-2 shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <HomeIcon className="w-4 h-4 text-amber-400 flex-shrink-0 animate-bounce" />
            <span className="font-semibold">{houseReminder}</span>
          </div>
          <button
            onClick={clearHouseReminder}
            className="p-1 rounded-lg hover:bg-black/30 text-amber-400/80 hover:text-amber-200"
            aria-label="Dismiss house reminder"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Rain and Storm banner if active */}
      {rentCapRemaining > 0 && (
        <div className="my-1.5 p-2 rounded-xl bg-amber-950/50 border border-amber-500/40 text-xs text-amber-300 font-semibold text-center animate-pulse">
          Rain and Storm active: Level 1 rent ({rentCapRemaining} left)
        </div>
      )}

      {/* 2. Player Tiles Grid (2x2) = The Bank Cards */}
      <section className="grid grid-cols-2 gap-2.5 my-2" aria-label="Player Bank Cards">
        {players.map((player) => {
          const propCount = getPlayerPropertiesCount(player.id);
          return (
            <div
              key={player.id}
              onClick={() => setSelectedPlayer(player)}
              className="relative p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 shadow-lg cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between min-h-[114px] overflow-hidden group"
            >
              {/* Token Colour Strip */}
              <div
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: player.colour }}
              />

              {/* Player Header */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5 truncate">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: player.colour }}
                  />
                  <span className="font-bold text-xs sm:text-sm text-slate-100 truncate">
                    {player.name}
                  </span>
                </div>
                {player.inJail && (
                  <span className="bg-red-950/80 text-red-400 text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border border-red-800">
                    JAIL
                  </span>
                )}
              </div>

              {/* Balance in Bold Tabular LCD Font */}
              <div className="my-1.5">
                <div className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">
                  Balance
                </div>
                <div className="text-xl sm:text-2xl font-bold text-teal-400 tracking-wide">
                  <AnimatedBalance value={player.balance} prefix={CURRENCY_SYMBOL} />
                </div>
              </div>

              {/* Footer: Property Count */}
              <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-1">
                <span>Properties</span>
                <span className="font-mono font-semibold text-slate-300">
                  {propCount}
                </span>
              </div>

              {/* Jail Bars Overlay on Player Tile */}
              {player.inJail && (
                <div
                  className="absolute inset-0 bg-slate-950/70 pointer-events-none flex flex-col justify-between overflow-hidden z-10 animate-fadeIn"
                  title={`${player.name} is in Jail`}
                >
                  {/* Steel Bars */}
                  <div className="absolute inset-0 flex justify-between px-3.5 py-0 pointer-events-none opacity-90">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="w-1.5 h-full bg-gradient-to-r from-slate-400 via-slate-100 to-slate-500 border-x border-slate-700 shadow-md shadow-black"
                      />
                    ))}
                  </div>
                  {/* Center Jail Badge */}
                  <div className="my-auto mx-auto z-20 px-2 py-0.5 rounded bg-red-950/95 border border-red-500/80 text-red-300 font-mono font-black text-[9px] tracking-wider uppercase shadow-xl flex items-center gap-1 backdrop-blur-xs">
                    <Lock className="w-2.5 h-2.5 text-red-400" />
                    <span>IN JAIL</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* 3. Action Buttons (Large 2-column grid matching spec) */}
      <section className="space-y-1.5 mt-auto pt-1" aria-label="Action Buttons">
        <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">
          Electronic Banking Unit Actions
        </div>
        <div className="grid grid-cols-2 gap-2">
          {/* 1. Property Button (Active in Milestone 3!) */}
          <button
            onClick={() => setIsPropertyPickerOpen(true)}
            className="flex items-center gap-2.5 p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 hover:to-slate-800 border border-monopoly-teal/40 text-left transition-all touch-target active:scale-[0.98] shadow-md shadow-teal-950/20"
          >
            <div className="p-2 rounded-xl bg-teal-500/15 text-monopoly-teal-light border border-teal-500/30 flex-shrink-0">
              <Building className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-teal-300 truncate">Property</div>
              <div className="text-[10px] text-teal-400/90 truncate">Board Picker</div>
            </div>
          </button>

          {/* 2. GO Button (Active in Milestone 2) */}
          <button
            onClick={() => setIsGoOpen(true)}
            className="flex items-center gap-2.5 p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 hover:to-slate-800 border border-yellow-500/40 text-left transition-all touch-target active:scale-[0.98] shadow-md shadow-yellow-950/20"
          >
            <div className="p-2 rounded-xl bg-yellow-500/15 text-monopoly-gold border border-yellow-500/30 flex-shrink-0">
              <ArrowRightCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-yellow-300 truncate">GO (+M200)</div>
              <div className="text-[10px] text-yellow-500/90 truncate">Pass / Land</div>
            </div>
          </button>

          {/* 3. Event Card Button (Active in Milestone 5!) */}
          <button
            onClick={() => setIsEventPickerOpen(true)}
            className="flex items-center gap-2.5 p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 hover:to-slate-800 border border-yellow-500/40 text-left transition-all touch-target active:scale-[0.98] shadow-md shadow-yellow-950/20"
          >
            <div className="p-2 rounded-xl bg-yellow-500/15 text-amber-300 border border-yellow-500/30 flex-shrink-0">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-yellow-300 truncate">Event card</div>
              <div className="text-[10px] text-yellow-500/90 truncate">23 Card Deck</div>
            </div>
          </button>

          {/* 4. Location Button (Active in Milestone 3!) */}
          <button
            onClick={() => setIsLocationOpen(true)}
            className="flex items-center gap-2.5 p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 hover:to-slate-800 border border-teal-500/40 text-left transition-all touch-target active:scale-[0.98] shadow-md shadow-teal-950/20"
          >
            <div className="p-2 rounded-xl bg-teal-500/15 text-teal-300 border border-teal-500/30 flex-shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-teal-300 truncate">Location</div>
              <div className="text-[10px] text-teal-400/90 truncate">Move Anywhere</div>
            </div>
          </button>

          {/* 5. Jail Button (Active in Milestone 4!) */}
          <button
            onClick={() => setIsJailOpen(true)}
            className="flex items-center gap-2.5 p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 hover:to-slate-800 border border-red-500/40 text-left transition-all touch-target active:scale-[0.98] shadow-md shadow-red-950/20"
          >
            <div className="p-2 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 flex-shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-red-300 truncate">Jail</div>
              <div className="text-[10px] text-red-400/90 truncate">Bail & Rules</div>
            </div>
          </button>

          {/* 6. Pay / Collect Button (Active in Milestone 2) */}
          <button
            onClick={() => setIsPayCollectOpen(true)}
            className="flex items-center gap-2.5 p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 hover:to-slate-800 border border-monopoly-teal/40 text-left transition-all touch-target active:scale-[0.98] shadow-md shadow-teal-950/20"
          >
            <div className="p-2 rounded-xl bg-teal-500/15 text-monopoly-teal-light border border-teal-500/30 flex-shrink-0">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-teal-300 truncate">Pay / Collect</div>
              <div className="text-[10px] text-teal-400/90 truncate">Number Pad</div>
            </div>
          </button>
        </div>
      </section>

      {/* Property Picker Modal */}
      <PropertyPickerModal
        isOpen={isPropertyPickerOpen}
        onClose={() => setIsPropertyPickerOpen(false)}
        onSelectProperty={handlePropertySelected}
      />

      {/* Deed Sheet Modal */}
      <DeedSheetModal
        propertyNumber={selectedPropertyNum}
        onClose={() => setSelectedPropertyNum(null)}
        onStartAuction={(num) => setAuctionPropertyNum(num)}
      />

      {/* Location Modal */}
      <LocationModal
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
        onStartAuction={(num) => setAuctionPropertyNum(num)}
      />

      {/* Player Sheet Modal (when a tile is tapped) */}
      <PlayerSheetModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        onOpenGo={() => setIsGoOpen(true)}
        onOpenPayCollect={() => setIsPayCollectOpen(true)}
        onOpenJail={(pid) => {
          setJailPlayerId(pid);
          setIsJailOpen(true);
        }}
      />

      {/* Auction Modal (Milestone 4) */}
      <AuctionModal
        isOpen={auctionPropertyNum !== null}
        propertyNumber={auctionPropertyNum}
        onClose={() => setAuctionPropertyNum(null)}
      />

      {/* Jail Modal (Milestone 4) */}
      <JailModal
        isOpen={isJailOpen}
        initialPlayerId={jailPlayerId}
        onClose={() => {
          setIsJailOpen(false);
          setJailPlayerId(null);
        }}
      />

      {/* Event Card Picker Modal (Milestone 5) */}
      <EventCardPickerModal
        isOpen={isEventPickerOpen}
        onClose={() => setIsEventPickerOpen(false)}
        onCardSelected={(card, playerId) => {
          setActiveEventCard(card);
          setActiveEventPlayerId(playerId);
          setIsEventPickerOpen(false);
        }}
      />

      {/* Event Card Flip & Execution Modal (Milestone 5) */}
      <EventCardModal
        isOpen={activeEventCard !== null}
        card={activeEventCard}
        drawingPlayerId={activeEventPlayerId}
        onClose={() => {
          setActiveEventCard(null);
          setActiveEventPlayerId(null);
        }}
        onMoveToProperty={() => {
          setIsLocationOpen(true);
        }}
      />

      {/* Modals */}
      <GoModal isOpen={isGoOpen} onClose={() => setIsGoOpen(false)} />
      <PayCollectModal
        isOpen={isPayCollectOpen}
        onClose={() => setIsPayCollectOpen(false)}
      />
      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onNavigateHome={onNavigateHome}
      />

      {/* Debt Recovery Modal (Milestone 6) */}
      <DebtModal />

      {/* Game Over Leaderboard Modal (Milestone 6) */}
      <GameOverModal
        isOpen={status === 'finished'}
        onNewGame={onNavigateHome}
      />
    </div>
  );
};
