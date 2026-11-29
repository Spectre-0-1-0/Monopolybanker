import React, { useState, useMemo } from 'react';
import { useGameStore } from '../store/gameStore';
import { propertiesMap, formatMoney } from '../data/boardData';
import { getNeighbourNumbers } from '../utils/rules';
import type { EventCard } from '../types/game';
import {
  X,
  AlertCircle,
  RotateCw,
  CheckCircle2,
  Navigation,
} from 'lucide-react';

interface EventCardModalProps {
  isOpen: boolean;
  card: EventCard | null;
  drawingPlayerId: string | null;
  onClose: () => void;
  onMoveToProperty?: (playerId: string) => void;
}

export const EventCardModal: React.FC<EventCardModalProps> = ({
  isOpen,
  card,
  drawingPlayerId,
  onClose,
  onMoveToProperty,
}) => {
  const { players, properties, applyEventCard } = useGameStore();

  const [targetPropNum, setTargetPropNum] = useState<number | null>(null);
  const [targetPlayerId, setTargetPlayerId] = useState<string | null>(null);
  const [swapPropNum1, setSwapPropNum1] = useState<number | null>(null);
  const [swapPropNum2, setSwapPropNum2] = useState<number | null>(null);

  const drawingPlayer = players.find((p) => p.id === drawingPlayerId);

  // Drawing player's owned properties
  const myOwnedProps = useMemo(() => {
    if (!drawingPlayerId) return [];
    return properties.filter((p) => p.ownerId === drawingPlayerId);
  }, [properties, drawingPlayerId]);

  // All owned properties on the board
  const allOwnedProps = useMemo(() => {
    return properties.filter((p) => p.ownerId !== null);
  }, [properties]);

  // Target player's owned properties for swap
  const targetPlayerOwnedProps = useMemo(() => {
    if (!targetPlayerId) return [];
    return properties.filter((p) => p.ownerId === targetPlayerId);
  }, [properties, targetPlayerId]);

  if (!isOpen || !card || !drawingPlayer) return null;

  const effect = card.effect;

  // Determine if card can be applied or is "Nothing happens"
  let canApply = true;
  let nothingHappensReason = '';

  if (effect.type === 'rentLevelChange' && effect.choose === 'ownProperty' && myOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = 'You do not own any properties on the board.';
  } else if (effect.type === 'rentLevelChange' && effect.choose === 'anyProperty' && allOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = 'No properties are currently owned by any player.';
  } else if (effect.type === 'rentLevelSelfAndNeighbours' && myOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = 'You do not own any properties to centre the effect on.';
  } else if (effect.type === 'setRentLevel' && effect.choose === 'ownProperty' && myOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = 'You do not own any properties on the board.';
  } else if (effect.type === 'setRentLevel' && effect.choose === 'anyProperty' && allOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = 'No properties are currently owned by any player.';
  } else if (effect.type === 'swapProperties') {
    if (myOwnedProps.length === 0) {
      canApply = false;
      nothingHappensReason = `${drawingPlayer.name} does not own any properties to swap.`;
    } else {
      const otherOwners = players.filter(
        (p) => p.id !== drawingPlayer.id && properties.some((pr) => pr.ownerId === p.id)
      );
      if (otherOwners.length === 0) {
        canApply = false;
        nothingHappensReason = 'No other player owns any properties to trade with.';
      }
    }
  }

  // Check if all needed inputs are filled
  let isReadyToSubmit = false;
  if (!canApply) {
    isReadyToSubmit = true; // can dismiss as "Nothing happens"
  } else {
    switch (effect.type) {
      case 'rentLevelChange':
      case 'rentLevelSelfAndNeighbours':
      case 'setRentLevel':
        isReadyToSubmit = targetPropNum !== null;
        break;
      case 'bothCollect':
      case 'sendOtherToJail':
        isReadyToSubmit = targetPlayerId !== null;
        break;
      case 'swapProperties':
        isReadyToSubmit = swapPropNum1 !== null && targetPlayerId !== null && swapPropNum2 !== null;
        break;
      case 'payBankPerProperty':
      case 'rentCapLevel1':
      case 'allToFreeParking':
      case 'moveToAnyProperty':
        isReadyToSubmit = true;
        break;
    }
  }

  const handleApply = () => {
    if (!canApply) {
      onClose();
      return;
    }

    if (effect.type === 'moveToAnyProperty') {
      onClose();
      if (onMoveToProperty && drawingPlayerId) {
        onMoveToProperty(drawingPlayerId);
      }
      return;
    }

    applyEventCard({
      card,
      drawingPlayerId: drawingPlayer.id,
      targetPropertyNumber: targetPropNum || undefined,
      targetPlayerId: targetPlayerId || undefined,
      swapPropertyNumber1: swapPropNum1 || undefined,
      swapPropertyNumber2: swapPropNum2 || undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-sm sm:max-w-md bg-slate-900 border border-yellow-500/50 rounded-2xl shadow-2xl relative text-slate-100 flex flex-col max-h-[95vh] overflow-hidden">
        {/* Card Header Plate */}
        <div className="p-4 bg-gradient-to-b from-amber-950/70 via-slate-900 to-slate-950 border-b border-yellow-500/40 relative">
          <button
            onClick={onClose}
            className="absolute right-3 top-3 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: drawingPlayer.colour }}
            />
            <span className="text-xs font-mono font-bold text-slate-300">
              Drawn by {drawingPlayer.name}
            </span>
          </div>

          {/* 3D Gold Title Plate */}
          <div className="inline-block py-1 px-3.5 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 text-slate-950 font-black font-display text-sm uppercase tracking-wider shadow-lg border border-yellow-200/50">
            {card.title}
          </div>

          <p className="text-xs text-amber-100/90 mt-2.5 leading-relaxed font-sans">
            {card.text}
          </p>
        </div>

        {/* Scrollable Requirement Form Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
          {!canApply ? (
            /* Nothing Happens Screen */
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2 animate-fadeIn">
              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="font-display font-bold text-base text-slate-200 uppercase">
                Nothing Happens
              </div>
              <p className="text-xs text-slate-400">{nothingHappensReason}</p>
            </div>
          ) : (
            <>
              {/* 1. Property Picker for Rent Level Changes */}
              {(effect.type === 'rentLevelChange' ||
                effect.type === 'rentLevelSelfAndNeighbours' ||
                effect.type === 'setRentLevel') && (
                <div className="space-y-2">
                  <div className="font-bold text-slate-300 uppercase tracking-wide flex items-center justify-between">
                    <span>
                      {effect.choose === 'ownProperty'
                        ? 'Select Your Property:'
                        : 'Select Any Owned Property:'}
                    </span>
                    <span className="text-[10px] text-amber-400 font-mono">
                      {targetPropNum ? `#${targetPropNum} selected` : 'Required'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                    {(effect.choose === 'ownProperty' ? myOwnedProps : allOwnedProps).map((p) => {
                      const data = propertiesMap.get(p.number);
                      const isSelected = targetPropNum === p.number;
                      const owner = players.find((pl) => pl.id === p.ownerId);

                      return (
                        <button
                          key={p.number}
                          type="button"
                          onClick={() => setTargetPropNum(p.number)}
                          className={`p-2 rounded-xl border text-left transition-all touch-target flex flex-col justify-between ${
                            isSelected
                              ? 'bg-amber-950/70 border-yellow-500 shadow-md ring-1 ring-yellow-400'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="font-bold text-xs text-slate-100 truncate">
                            {data?.name}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                            <span>Lvl {p.rentLevel}</span>
                            {owner && effect.choose === 'anyProperty' && (
                              <span className="truncate max-w-[50px] font-mono text-[9px] text-slate-300">
                                {owner.name}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Show impacted neighbours preview if applicable */}
                  {effect.type === 'rentLevelSelfAndNeighbours' && targetPropNum && (
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 space-y-1 animate-fadeIn">
                      <span className="font-semibold text-amber-300">Neighbours Impacted:</span>
                      {(() => {
                        const [prevNum, nextNum] = getNeighbourNumbers(targetPropNum);
                        const prevProp = properties.find((pr) => pr.number === prevNum);
                        const nextProp = properties.find((pr) => pr.number === nextNum);
                        const prevData = propertiesMap.get(prevNum);
                        const nextData = propertiesMap.get(nextNum);

                        return (
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span>
                              #{prevNum} {prevData?.name} ({prevProp?.ownerId ? 'Owned' : 'Unowned/Skipped'})
                            </span>
                            <span>
                              #{nextNum} {nextData?.name} ({nextProp?.ownerId ? 'Owned' : 'Unowned/Skipped'})
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* 2. Target Player Picker for bothCollect or sendOtherToJail */}
              {(effect.type === 'bothCollect' || effect.type === 'sendOtherToJail') && (
                <div className="space-y-2">
                  <div className="font-bold text-slate-300 uppercase tracking-wide">
                    {effect.type === 'bothCollect' ? 'Select Partner Player:' : 'Select Player to Send to Jail:'}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {players
                      .filter((p) => p.id !== drawingPlayer.id)
                      .map((p) => {
                        const isSelected = targetPlayerId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setTargetPlayerId(p.id)}
                            className={`p-3 rounded-xl border text-left transition-all touch-target flex items-center gap-2 ${
                              isSelected
                                ? 'bg-amber-950/70 border-yellow-500 shadow-md ring-1 ring-yellow-400'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div
                              className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: p.colour }}
                            />
                            <div className="font-bold text-xs text-slate-100 truncate">
                              {p.name}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* 3. Swap Properties Inputs */}
              {effect.type === 'swapProperties' && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-200 flex items-center gap-2">
                    <RotateCw className="w-4 h-4 text-amber-400 flex-shrink-0 animate-spin" style={{ animationDuration: '6s' }} />
                    <span>Swap property ownership; rent levels remain intact!</span>
                  </div>

                  {/* Pick drawing player's property */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase mb-1">
                      1. Pick {drawingPlayer.name}'s Property:
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {myOwnedProps.map((p) => {
                        const data = propertiesMap.get(p.number);
                        const isSelected = swapPropNum1 === p.number;
                        return (
                          <button
                            key={p.number}
                            type="button"
                            onClick={() => setSwapPropNum1(p.number)}
                            className={`p-2 rounded-xl border text-left transition-all touch-target ${
                              isSelected
                                ? 'bg-amber-950/70 border-yellow-500 ring-1 ring-yellow-400'
                                : 'bg-slate-950 border-slate-800'
                            }`}
                          >
                            <div className="font-bold text-xs text-slate-100 truncate">{data?.name}</div>
                            <div className="text-[10px] text-slate-400">Level {p.rentLevel}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pick other player */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase mb-1">
                      2. Pick Other Player:
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {players
                        .filter((p) => p.id !== drawingPlayer.id && properties.some((pr) => pr.ownerId === p.id))
                        .map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setTargetPlayerId(p.id);
                              setSwapPropNum2(null);
                            }}
                            className={`p-2 rounded-xl border text-left flex items-center gap-2 ${
                              targetPlayerId === p.id
                                ? 'bg-amber-950/70 border-yellow-500 ring-1 ring-yellow-400'
                                : 'bg-slate-950 border-slate-800'
                            }`}
                          >
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.colour }} />
                            <span className="font-bold text-xs text-slate-200">{p.name}</span>
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Pick other player's property */}
                  {targetPlayerId && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-300 uppercase mb-1">
                        3. Pick Target Property to Receive:
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {targetPlayerOwnedProps.map((p) => {
                          const data = propertiesMap.get(p.number);
                          const isSelected = swapPropNum2 === p.number;
                          return (
                            <button
                              key={p.number}
                              type="button"
                              onClick={() => setSwapPropNum2(p.number)}
                              className={`p-2 rounded-xl border text-left ${
                                isSelected
                                  ? 'bg-amber-950/70 border-yellow-500 ring-1 ring-yellow-400'
                                  : 'bg-slate-950 border-slate-800'
                              }`}
                            >
                              <div className="font-bold text-xs text-slate-100 truncate">{data?.name}</div>
                              <div className="text-[10px] text-slate-400">Level {p.rentLevel}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 4. Pay Bank Per Property (Highway Tax) */}
              {effect.type === 'payBankPerProperty' && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                  <div className="text-xs text-slate-400">Highway Tax Calculation:</div>
                  <div className="font-lcd text-3xl font-bold text-yellow-400">
                    {formatMoney(effect.amount * myOwnedProps.length)}
                  </div>
                  <div className="text-[11px] text-slate-300 font-mono">
                    {myOwnedProps.length} properties owned × {formatMoney(effect.amount)}
                  </div>
                </div>
              )}

              {/* 5. Rain and Storm */}
              {effect.type === 'rentCapLevel1' && (
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-950/40 to-slate-950 border border-amber-500/40 text-center space-y-1.5">
                  <div className="text-sm font-bold text-amber-300 uppercase tracking-wide">
                    Rain and Storm Approaching
                  </div>
                  <div className="text-xs text-slate-300">
                    The next <strong>{effect.payments} rent payments</strong> across the whole board will be capped at Level 1 rent!
                  </div>
                </div>
              )}

              {/* 6. Traffic Jam (All to Free Parking) */}
              {effect.type === 'allToFreeParking' && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-1.5">
                  <div className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                    Traffic Jam!
                  </div>
                  <div className="text-xs text-slate-300">
                    "Everyone not in jail, move your token to Free Parking. Don't collect GO."
                  </div>
                </div>
              )}

              {/* 7. Move to any property */}
              {effect.type === 'moveToAnyProperty' && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-teal-500/40 text-center space-y-2">
                  <div className="text-xs text-slate-300">
                    Move your physical token to any property on the board. No GO salary.
                  </div>
                  <div className="text-[11px] text-teal-300 font-mono">
                    Unowned: Buy or Auction • Owned: Level +1 • Other's: Free
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Action Button Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <button
            type="button"
            disabled={!isReadyToSubmit}
            onClick={handleApply}
            className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all touch-target active:scale-[0.98] ${
              !canApply
                ? 'bg-slate-800 hover:bg-slate-750 text-slate-200'
                : isReadyToSubmit
                ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black shadow-amber-500/30'
                : 'bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed'
            }`}
          >
            {!canApply ? (
              <span>Dismiss (Nothing Happens)</span>
            ) : effect.type === 'moveToAnyProperty' ? (
              <>
                <Navigation className="w-4 h-4" />
                <span>Pick Destination Property</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Apply Event Card</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
