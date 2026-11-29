import React, { useState } from 'react';
import {
  X,
  Building,
  Gavel,
  ArrowUp,
  CreditCard,
  Lock,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { propertiesMap, boardData, formatMoney, CURRENCY_SYMBOL } from '../data/boardData';
import { calculateRent } from '../utils/rules';

interface DeedSheetModalProps {
  propertyNumber: number | null;
  onClose: () => void;
  onStartAuction?: (propertyNumber: number) => void;
}

export const DeedSheetModal: React.FC<DeedSheetModalProps> = ({
  propertyNumber,
  onClose,
  onStartAuction,
}) => {
  const {
    properties,
    players,
    rentCapRemaining,
    buyProperty,
    payRent,
    ownerLanded,
  } = useGameStore();

  const [pickingBuyer, setPickingBuyer] = useState(false);
  const [pickingPayer, setPickingPayer] = useState(false);
  const [auctionNotice, setAuctionNotice] = useState<string | null>(null);

  if (propertyNumber === null) return null;

  const propData = propertiesMap.get(propertyNumber);
  const propState = properties.find((p) => p.number === propertyNumber);

  if (!propData || !propState) return null;

  const group = boardData.colourGroups.find((g) => g.id === propData.group);
  const owner = propState.ownerId
    ? players.find((p) => p.id === propState.ownerId)
    : null;

  const isOwned = Boolean(owner);
  const currentRent = calculateRent(
    propData,
    propState.rentLevel,
    rentCapRemaining
  );

  const handleBuy = (buyerId: string) => {
    buyProperty(propertyNumber, buyerId);
    onClose();
  };

  const handlePayRent = (payerId: string) => {
    payRent(propertyNumber, payerId);
    onClose();
  };

  const handleOwnerLanded = () => {
    ownerLanded(propertyNumber);
    onClose();
  };

  const handleAuction = () => {
    if (onStartAuction && propertyNumber) {
      onClose();
      onStartAuction(propertyNumber);
    } else {
      setAuctionNotice('Auction will be interactive in Milestone 4. Please Buy or Pass for now.');
      setTimeout(() => setAuctionNotice(null), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl relative text-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Deed Card Title Header in Group Colour */}
        <div
          className="p-4 text-center relative border-b-2 shadow-md"
          style={{
            backgroundColor: group?.colour || '#475569',
            borderColor: 'rgba(0,0,0,0.4)',
          }}
        >
          <button
            onClick={onClose}
            className="absolute right-3 top-3 p-1.5 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-[10px] font-mono tracking-widest text-white/90 uppercase font-bold">
            Title Deed • #{propData.number}
          </div>
          <h2 className="text-xl font-black font-display text-white tracking-wide uppercase drop-shadow-md mt-0.5">
            {propData.name}
          </h2>
          <div className="text-xs text-white/90 font-medium">
            {group?.name} Colour Group
          </div>
        </div>

        {/* Scrollable Deed Body */}
        <div className="p-4 overflow-y-auto space-y-3.5 flex-1 text-xs">
          {/* Price & Ownership Bar */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-mono">
                Purchase Price
              </div>
              <div className="font-lcd text-xl font-bold text-teal-400">
                {CURRENCY_SYMBOL}{propData.price}
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-mono">
                Current Owner
              </div>
              {owner ? (
                <div className="flex items-center gap-1.5 justify-end mt-0.5">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: owner.colour }}
                  />
                  <span className="font-bold text-sm text-slate-200">
                    {owner.name}
                  </span>
                </div>
              ) : (
                <span className="text-xs font-semibold text-slate-400 font-mono">
                  The Bank (Unowned)
                </span>
              )}
            </div>
          </div>

          {/* Owner in Jail Warning */}
          {owner?.inJail && (
            <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-300 flex items-center gap-2">
              <Lock className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span>Owner is in Jail: No rent collected & level does not rise.</span>
            </div>
          )}

          {/* Rain and Storm Notice */}
          {rentCapRemaining > 0 && (
            <div className="p-2 rounded-xl bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-300 text-center font-medium">
              Rain and Storm active: Level 1 rent ({rentCapRemaining} left)
            </div>
          )}

          {/* 5 Rent Rows */}
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 px-1">
              Rent Schedule
            </div>
            <div className="space-y-1">
              {propData.rent.map((amt, idx) => {
                const lvl = idx + 1;
                const isCurrent = isOwned && propState.rentLevel === lvl;

                return (
                  <div
                    key={lvl}
                    className={`flex items-center justify-between p-2 rounded-xl font-mono text-xs transition-colors ${
                      isCurrent
                        ? 'bg-teal-950/90 border-2 border-monopoly-teal text-teal-200 shadow-lcd font-bold'
                        : 'bg-slate-950/50 border border-slate-800/80 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                          isCurrent
                            ? 'bg-monopoly-teal text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {lvl}
                      </div>
                      <span>Level {lvl} Rent</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={isCurrent ? 'text-teal-300 font-lcd text-sm font-bold' : ''}>
                        {CURRENCY_SYMBOL}{amt}
                      </span>
                      {isCurrent && (
                        <span className="text-[9px] bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded font-mono uppercase">
                          Current
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auction Notice if clicked */}
          {auctionNotice && (
            <div className="p-2.5 rounded-xl bg-slate-800 border border-yellow-500/40 text-xs text-yellow-300 text-center animate-fadeIn">
              {auctionNotice}
            </div>
          )}

          {/* Action Choice Panels */}
          <div className="pt-2">
            {!isOwned ? (
              /* UNOWNED ACTIONS */
              <div className="space-y-2">
                {!pickingBuyer ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPickingBuyer(true)}
                      className="py-3 px-3 rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-teal-950/40 touch-target"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Buy for {CURRENCY_SYMBOL}{propData.price}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAuction}
                      className="py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 touch-target"
                    >
                      <Gavel className="w-4 h-4 text-yellow-400" />
                      <span>Auction</span>
                    </button>
                  </div>
                ) : (
                  /* Pick Buyer Sub-Panel */
                  <div className="p-3 rounded-xl bg-slate-950 border border-monopoly-teal/40 space-y-2 animate-fadeIn">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span>Tap Buyer to Complete:</span>
                      <button
                        onClick={() => setPickingBuyer(false)}
                        className="text-slate-400 hover:text-white text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {players.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleBuy(p.id)}
                          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-all active:scale-[0.98] touch-target"
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <div
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: p.colour }}
                            />
                            <span className="font-bold text-xs text-slate-100 truncate">
                              {p.name}
                            </span>
                          </div>
                          <div className="text-[10px] font-lcd text-teal-400 mt-1">
                            {formatMoney(p.balance)}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* OWNED ACTIONS */
              <div className="space-y-2">
                {!pickingPayer ? (
                  <div className="space-y-2">
                    {/* Pay Rent Button */}
                    <div>
                      <button
                        type="button"
                        disabled={Boolean(owner?.inJail)}
                        onClick={() => setPickingPayer(true)}
                        className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-between transition-all touch-target ${
                          owner?.inJail
                            ? 'bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed'
                            : 'bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white shadow-lg shadow-teal-950/40 active:scale-[0.98]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4" />
                          <span>Pay Rent to {owner?.name}</span>
                        </div>
                        <span className="font-lcd text-base font-bold text-teal-200">
                          {CURRENCY_SYMBOL}{currentRent}
                        </span>
                      </button>
                      {owner?.inJail && (
                        <div className="text-[10px] text-red-400 font-mono mt-1 px-1">
                          Disabled: Owner is in Jail (no rent collected)
                        </div>
                      )}
                    </div>

                    {/* Owner landed here */}
                    <div>
                      <button
                        type="button"
                        disabled={Boolean(owner?.inJail)}
                        onClick={handleOwnerLanded}
                        className={`w-full py-3 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all touch-target ${
                          owner?.inJail
                            ? 'bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed'
                            : 'bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 active:scale-[0.98]'
                        }`}
                      >
                        <ArrowUp className="w-4 h-4 text-monopoly-teal" />
                        <span>{owner?.name} Landed Here (Level +1)</span>
                      </button>
                      {owner?.inJail && (
                        <div className="text-[10px] text-red-400 font-mono mt-1 px-1 text-center">
                          Disabled: Owner is in Jail (level does not rise)
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Pick Payer Sub-Panel (Excludes Owner!) */
                  <div className="p-3 rounded-xl bg-slate-950 border border-monopoly-teal/40 space-y-2 animate-fadeIn">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span>Tap Who Landed (Payer):</span>
                      <button
                        onClick={() => setPickingPayer(false)}
                        className="text-slate-400 hover:text-white text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {players
                        .filter((p) => p.id !== owner?.id)
                        .map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handlePayRent(p.id)}
                            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-all active:scale-[0.98] touch-target"
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              <div
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{ backgroundColor: p.colour }}
                              />
                              <span className="font-bold text-xs text-slate-100 truncate">
                                {p.name}
                              </span>
                            </div>
                            <div className="text-[10px] font-lcd text-teal-400 mt-1">
                              Pays {CURRENCY_SYMBOL}{currentRent}
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium rounded-xl transition-colors touch-target text-xs"
          >
            Close Deed
          </button>
        </div>
      </div>
    </div>
  );
};
