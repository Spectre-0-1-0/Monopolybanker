import React, { useState } from 'react';
import { MapPin, X, AlertCircle } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { LOCATION_FEE, formatMoney, CURRENCY_SYMBOL, propertiesMap } from '../data/boardData';
import { PropertyPickerModal } from './PropertyPickerModal';
import { DeedSheetModal } from './DeedSheetModal';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartAuction?: (propertyNumber: number) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  isOpen,
  onClose,
  onStartAuction,
}) => {
  const { players, properties, payLocationFee, ownerLanded } = useGameStore();

  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [selectedPropNum, setSelectedPropNum] = useState<number | null>(null);
  const [isDeedSheetOpen, setIsDeedSheetOpen] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  if (!isOpen && !isPickerOpen && !isDeedSheetOpen) return null;

  const handleSelectPlayer = (playerId: string) => {
    setSelectedPlayerId(playerId);
    payLocationFee(playerId);
    // Proceed to pick property
    setIsPickerOpen(true);
  };

  const handlePropertyPicked = (propertyNumber: number) => {
    setIsPickerOpen(false);
    const propData = propertiesMap.get(propertyNumber);
    const propState = properties.find((p) => p.number === propertyNumber);

    if (!propData || !propState) {
      onClose();
      return;
    }

    // Rule 1: Unowned -> Buy / Auction
    if (!propState.ownerId) {
      setSelectedPropNum(propertyNumber);
      setIsDeedSheetOpen(true);
      return;
    }

    // Rule 2: Owned by the moving player -> level +1
    if (propState.ownerId === selectedPlayerId) {
      ownerLanded(propertyNumber);
      onClose();
      return;
    }

    // Rule 3: Owned by someone else -> nothing happens (no rent!)
    const owner = players.find((p) => p.id === propState.ownerId);
    setInfoMessage(
      `Moved to ${propData.name} (owned by ${owner?.name || 'another player'}). No rent on Location moves per the rules.`
    );
    setTimeout(() => {
      setInfoMessage(null);
      onClose();
    }, 3200);
  };

  const handleCloseAll = () => {
    setSelectedPlayerId(null);
    setIsPickerOpen(false);
    setSelectedPropNum(null);
    setIsDeedSheetOpen(false);
    setInfoMessage(null);
    onClose();
  };

  return (
    <>
      {/* Step 1: Select Player */}
      {isOpen && !isPickerOpen && !isDeedSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl relative text-slate-100 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-teal-500/10 text-monopoly-teal border border-teal-500/20">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-100">
                    Location Space
                  </h2>
                  <div className="text-[11px] text-slate-400">
                    Fee: {CURRENCY_SYMBOL}{LOCATION_FEE} to Bank
                  </div>
                </div>
              </div>
              <button
                onClick={handleCloseAll}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5">
              <div className="p-3 rounded-xl bg-teal-950/40 border border-teal-500/30 text-xs text-teal-200 leading-relaxed">
                Pay <strong>{CURRENCY_SYMBOL}{LOCATION_FEE}</strong> to move your token to any property space on the board.
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Tap Player Using Location:
                </div>
                <div className="space-y-2">
                  {players.map((player) => (
                    <button
                      key={player.id}
                      onClick={() => handleSelectPlayer(player.id)}
                      className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700 hover:border-teal-500/40 transition-all touch-target active:scale-[0.98]"
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: player.colour }}
                        />
                        <span className="font-bold text-sm text-slate-100">
                          {player.name}
                        </span>
                      </div>
                      <span className="font-lcd text-xs font-bold text-teal-400">
                        {formatMoney(player.balance)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {infoMessage && (
                <div className="p-3 rounded-xl bg-slate-800 border border-monopoly-teal/40 text-xs text-monopoly-teal-light text-center flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-monopoly-teal flex-shrink-0" />
                  <span>{infoMessage}</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800">
              <button
                onClick={handleCloseAll}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs touch-target"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Property Picker */}
      <PropertyPickerModal
        isOpen={isPickerOpen}
        onClose={handleCloseAll}
        onSelectProperty={handlePropertyPicked}
        title="Location Destination"
        subtitle="Pick space moved to"
      />

      {/* Step 3: Deed Sheet if unowned */}
      <DeedSheetModal
        propertyNumber={selectedPropNum}
        onClose={handleCloseAll}
        onStartAuction={(num) => {
          handleCloseAll();
          if (onStartAuction) onStartAuction(num);
        }}
      />
    </>
  );
};
