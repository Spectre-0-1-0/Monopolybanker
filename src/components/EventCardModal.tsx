import React, { useState, useMemo, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { propertiesMap, formatMoney } from '../data/boardData';
import { getNeighbourNumbers } from '../utils/rules';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import type { EventCard } from '../types/game';
import { AlertCircle, RotateCw, X } from 'lucide-react';
import { Key } from './ui/Key';
import { LcdPanel } from './ui/LcdPanel';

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

  // Reset selections and play flip chime whenever card opens
  useEffect(() => {
    if (isOpen && card) {
      setTargetPropNum(null);
      setTargetPlayerId(null);
      setSwapPropNum1(null);
      setSwapPropNum2(null);
      sound.eventCard(card.iconGroup !== 'down');
      haptics.pulse();
    }
  }, [isOpen, card]);

  const drawingPlayer = players.find((p) => p.id === drawingPlayerId);

  const myOwnedProps = useMemo(() => {
    if (!drawingPlayerId) return [];
    return properties.filter((p) => p.ownerId === drawingPlayerId);
  }, [properties, drawingPlayerId]);

  const allOwnedProps = useMemo(() => {
    return properties.filter((p) => p.ownerId !== null);
  }, [properties]);

  const targetPlayerOwnedProps = useMemo(() => {
    if (!targetPlayerId) return [];
    return properties.filter((p) => p.ownerId === targetPlayerId);
  }, [properties, targetPlayerId]);

  if (!isOpen || !card || !drawingPlayer) return null;

  const effect = card.effect;

  let canApply = true;
  let nothingHappensReason = '';

  if (effect.type === 'rentLevelChange' && effect.choose === 'ownProperty' && myOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = `${drawingPlayer.name} owns no properties on the board.`;
  } else if (effect.type === 'rentLevelChange' && effect.choose === 'anyProperty' && allOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = 'No properties are currently owned by any player.';
  } else if (effect.type === 'rentLevelSelfAndNeighbours' && myOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = `${drawingPlayer.name} owns no properties to centre the effect on.`;
  } else if (effect.type === 'setRentLevel' && effect.choose === 'ownProperty' && myOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = `${drawingPlayer.name} owns no properties on the board.`;
  } else if (effect.type === 'setRentLevel' && effect.choose === 'anyProperty' && allOwnedProps.length === 0) {
    canApply = false;
    nothingHappensReason = 'No properties are currently owned by any player.';
  } else if (effect.type === 'swapProperties') {
    if (myOwnedProps.length === 0) {
      canApply = false;
      nothingHappensReason = `${drawingPlayer.name} owns no properties to swap.`;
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

  let isReadyToSubmit = false;
  if (!canApply) {
    isReadyToSubmit = true;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] p-4 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.75)] text-ink flex flex-col max-h-[92vh] animate-scaleUp">
        {/* Top Row: Drawing Player + Close */}
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: drawingPlayer.colour }}
            />
            <span className="font-display text-xs font-bold tracking-wider text-text-muted">
              DRAWN BY {drawingPlayer.name}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-housing-raised border border-housing-edge text-text-muted hover:text-ink"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Full-screen style Card Plate */}
        <div className="p-3.5 rounded-[16px] bg-gold-bg border-2 border-gold mb-3 space-y-2">
          <div className="inline-block py-1 px-3 rounded-md bg-gold text-teal-ink font-display font-bold text-sm tracking-wider">
            {card.title}
          </div>
          <p className="font-sans text-xs text-gold-text leading-relaxed">
            {card.text}
          </p>
        </div>

        {/* Scrollable Selection Area */}
        <div className="overflow-y-auto flex-1 space-y-3 pr-0.5 text-xs">
          {!canApply ? (
            <div className="p-4 rounded-[14px] bg-housing-raised border border-housing-edge text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-gold mx-auto" />
              <div className="font-display font-bold text-sm text-ink">
                NOTHING HAPPENS
              </div>
              <p className="font-sans text-xs text-text-muted">
                {nothingHappensReason}
              </p>
            </div>
          ) : (
            <>
              {(effect.type === 'rentLevelChange' ||
                effect.type === 'rentLevelSelfAndNeighbours' ||
                effect.type === 'setRentLevel') && (
                <div className="space-y-2">
                  <div className="font-display text-[11px] font-bold text-text-muted tracking-wider">
                    {effect.choose === 'ownProperty'
                      ? `PICK ${drawingPlayer.name}'S PROPERTY`
                      : 'PICK ANY OWNED PROPERTY'}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                    {(effect.choose === 'ownProperty' ? myOwnedProps : allOwnedProps).map((p) => {
                      const data = propertiesMap.get(p.number);
                      const isSelected = targetPropNum === p.number;
                      const owner = players.find((pl) => pl.id === p.ownerId);

                      return (
                        <button
                          key={p.number}
                          type="button"
                          onClick={() => {
                            sound.keyClick();
                            haptics.keyClick();
                            setTargetPropNum(p.number);
                          }}
                          className={`p-2.5 rounded-[12px] border text-left transition-all ${
                            isSelected
                              ? 'bg-gold-bg border-gold text-gold-text'
                              : 'bg-housing-raised border-housing-edge text-ink hover:border-teal-light'
                          }`}
                        >
                          <div className="font-sans font-semibold text-xs truncate">
                            #{p.number} {data?.name}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-text-muted mt-1">
                            <span className="font-lcd text-base leading-none">LVL {p.rentLevel}</span>
                            {owner && effect.choose === 'anyProperty' && (
                              <span className="truncate max-w-[60px]">{owner.name}</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {effect.type === 'rentLevelSelfAndNeighbours' && targetPropNum && (
                    <div className="p-2.5 rounded-[12px] bg-housing-raised border border-housing-edge text-[11px] text-text-muted space-y-1">
                      <div className="font-display font-bold text-[10px] text-gold">
                        NEIGHBOURS IMPACTED
                      </div>
                      {(() => {
                        const [prevNum, nextNum] = getNeighbourNumbers(targetPropNum);
                        const prevProp = properties.find((pr) => pr.number === prevNum);
                        const nextProp = properties.find((pr) => pr.number === nextNum);
                        const prevData = propertiesMap.get(prevNum);
                        const nextData = propertiesMap.get(nextNum);

                        return (
                          <div className="flex flex-col gap-0.5 font-sans">
                            <span>
                              #{prevNum} {prevData?.name}: {prevProp?.ownerId ? 'Owned (-1)' : 'Unowned (skipped)'}
                            </span>
                            <span>
                              #{nextNum} {nextData?.name}: {nextProp?.ownerId ? 'Owned (-1)' : 'Unowned (skipped)'}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {(effect.type === 'bothCollect' || effect.type === 'sendOtherToJail') && (
                <div className="space-y-2">
                  <div className="font-display text-[11px] font-bold text-text-muted tracking-wider">
                    {effect.type === 'bothCollect'
                      ? 'PICK PARTNER PLAYER'
                      : 'PICK PLAYER TO SEND TO JAIL'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {players
                      .filter((p) => p.id !== drawingPlayer.id && !p.bankrupt)
                      .map((p) => {
                        const isSelected = targetPlayerId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              sound.keyClick();
                              haptics.keyClick();
                              setTargetPlayerId(p.id);
                            }}
                            className={`p-3 rounded-[12px] border text-left flex items-center gap-2 transition-all ${
                              isSelected
                                ? 'bg-gold-bg border-gold text-gold-text'
                                : 'bg-housing-raised border-housing-edge text-ink hover:border-teal-light'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: p.colour }}
                            />
                            <span className="font-sans font-semibold text-xs truncate">
                              {p.name}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              {effect.type === 'swapProperties' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-[12px] bg-housing-raised border border-housing-edge text-[11px] text-text-muted flex items-center gap-2">
                    <RotateCw className="w-4 h-4 text-teal-light flex-shrink-0" />
                    <span>Swap ownership; rent levels stay as-is.</span>
                  </div>

                  <div>
                    <div className="font-display text-[10px] font-bold text-text-muted mb-1">
                      1. {drawingPlayer.name}'S PROPERTY
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {myOwnedProps.map((p) => {
                        const data = propertiesMap.get(p.number);
                        return (
                          <button
                            key={p.number}
                            type="button"
                            onClick={() => {
                              sound.keyClick();
                              haptics.keyClick();
                              setSwapPropNum1(p.number);
                            }}
                            className={`p-2 rounded-[10px] border text-left ${
                              swapPropNum1 === p.number
                                ? 'bg-gold-bg border-gold text-gold-text'
                                : 'bg-housing-raised border-housing-edge text-ink'
                            }`}
                          >
                            <div className="font-semibold truncate">{data?.name}</div>
                            <div className="font-lcd text-sm text-text-muted">LVL {p.rentLevel}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="font-display text-[10px] font-bold text-text-muted mb-1">
                      2. OTHER PLAYER
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {players
                        .filter((p) => p.id !== drawingPlayer.id && properties.some((pr) => pr.ownerId === p.id))
                        .map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              sound.keyClick();
                              haptics.keyClick();
                              setTargetPlayerId(p.id);
                              setSwapPropNum2(null);
                            }}
                            className={`p-2 rounded-[10px] border text-left flex items-center gap-2 ${
                              targetPlayerId === p.id
                                ? 'bg-gold-bg border-gold text-gold-text'
                                : 'bg-housing-raised border-housing-edge text-ink'
                            }`}
                          >
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.colour }} />
                            <span className="font-semibold truncate">{p.name}</span>
                          </button>
                        ))}
                    </div>
                  </div>

                  {targetPlayerId && (
                    <div>
                      <div className="font-display text-[10px] font-bold text-text-muted mb-1">
                        3. PROPERTY TO RECEIVE
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {targetPlayerOwnedProps.map((p) => {
                          const data = propertiesMap.get(p.number);
                          return (
                            <button
                              key={p.number}
                              type="button"
                              onClick={() => {
                                sound.keyClick();
                                haptics.keyClick();
                                setSwapPropNum2(p.number);
                              }}
                              className={`p-2 rounded-[10px] border text-left ${
                                swapPropNum2 === p.number
                                  ? 'bg-gold-bg border-gold text-gold-text'
                                  : 'bg-housing-raised border-housing-edge text-ink'
                              }`}
                            >
                              <div className="font-semibold truncate">{data?.name}</div>
                              <div className="font-lcd text-sm text-text-muted">LVL {p.rentLevel}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {effect.type === 'payBankPerProperty' && (
                <LcdPanel
                  compact
                  topLine={`${drawingPlayer.name} · ${myOwnedProps.length} PROPERTIES`}
                  mainValue={formatMoney(effect.amount * myOwnedProps.length)}
                  statusLine={`HIGHWAY TAX (${formatMoney(effect.amount)} EACH)`}
                />
              )}

              {effect.type === 'rentCapLevel1' && (
                <LcdPanel
                  compact
                  topLine="RAIN AND STORM"
                  mainValue={`${effect.payments} RENTS AT LVL 1`}
                  statusLine="LEVELS STILL RISE NORMALLY"
                />
              )}

              {effect.type === 'allToFreeParking' && (
                <div className="p-3 rounded-[14px] bg-housing-raised border border-housing-edge text-center font-sans text-xs text-ink">
                  Everyone not in jail, move your token to Free Parking. Don&apos;t collect GO.
                </div>
              )}

              {effect.type === 'moveToAnyProperty' && (
                <div className="p-3 rounded-[14px] bg-housing-raised border border-housing-edge text-center font-sans text-xs text-ink">
                  Move token to any property (no GO salary), then tap it on the Property screen.
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Keys */}
        <div className="grid grid-cols-3 gap-2 pt-3">
          <Key variant="dark" label="CANCEL" onClick={onClose} />
          <Key
            variant={canApply ? 'event' : 'standard'}
            disabled={!isReadyToSubmit}
            label={
              !canApply
                ? 'NOTHING HAPPENS'
                : effect.type === 'moveToAnyProperty'
                ? 'PICK PROPERTY'
                : 'APPLY CARD'
            }
            onClick={handleApply}
            className="col-span-2"
          />
        </div>
      </div>
    </div>
  );
};
