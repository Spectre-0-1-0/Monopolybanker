import React, { useEffect, useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useGameStore } from '../store/gameStore';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import { CURRENCY_SYMBOL, STARTING_BALANCE, GO_SALARY } from '../data/boardData';
import {
  Sparkles,
  ArrowRightCircle,
  Undo2,
  ArrowLeftRight,
  ArrowUp,
  ArrowDown,
  MapPin,
  Trophy,
  Lock,
  Unlock,
  CloudRain,
  RotateCw,
  Skull,
  AlertTriangle,
} from 'lucide-react';
import { LcdPanel } from './ui/LcdPanel';
import { BankCard } from './ui/BankCard';

export const EffectOverlay: React.FC = () => {
  const { effectQueue, dequeueEffect, settings, players, properties } = useGameStore();
  const currentEffect = effectQueue[0];
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [countUpValue, setCountUpValue] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);
      const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, []);

  useEffect(() => {
    sound.setMuted(!settings.sound);
    haptics.setEnabled(settings.haptics);
  }, [settings]);

  useEffect(() => {
    if (!currentEffect) return;

    switch (currentEffect.type) {
      case 'gameStart':
        sound.gameStart();
        haptics.doublePulse();
        break;
      case 'go':
        sound.go();
        haptics.doublePulse();
        break;
      case 'payCollect':
        sound.payCollect();
        haptics.pulse();
        break;
      case 'buy':
        sound.buy();
        haptics.strongPulse();
        break;
      case 'rent':
        sound.rent();
        haptics.pulse();
        break;
      case 'ownLanding':
        sound.ownLanding();
        haptics.pulse();
        break;
      case 'colourSetComplete':
        sound.colourSetComplete();
        haptics.longPattern();
        if (!prefersReducedMotion) {
          try {
            confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
          } catch {}
        }
        break;
      case 'location':
        sound.location();
        haptics.pulse();
        break;
      case 'jailIn':
        sound.jailIn();
        haptics.heavyBuzz();
        break;
      case 'jailOut':
        sound.jailOut();
        haptics.pulse();
        break;
      case 'auction':
        sound.auctionGavel();
        haptics.strongPulse();
        break;
      case 'eventCard':
        sound.eventCard(true);
        haptics.pulse();
        break;
      case 'rainAndStorm':
        sound.rainAndStorm();
        haptics.heavyBuzz();
        break;
      case 'swap':
        sound.swap();
        haptics.pulse();
        break;
      case 'debt':
        sound.debt();
        haptics.warningBuzz();
        break;
      case 'bankrupt':
        sound.bankrupt();
        haptics.heavyBuzz();
        break;
      case 'winner':
        sound.winner();
        haptics.longPattern();
        if (!prefersReducedMotion) {
          try {
            confetti({ particleCount: 140, spread: 90, origin: { y: 0.5 } });
          } catch {}
        }
        break;
      case 'undo':
        sound.undo();
        haptics.pulse();
        break;
      default:
        sound.keyClick();
        haptics.keyClick();
    }

    if (currentEffect.type === 'gameStart') {
      if (prefersReducedMotion) {
        setCountUpValue(STARTING_BALANCE);
      } else {
        const startTime = performance.now();
        const animate = (time: number) => {
          const progress = Math.min((time - startTime) / 1100, 1);
          const ease = 1 - Math.pow(1 - progress, 2);
          setCountUpValue(Math.floor(STARTING_BALANCE * ease));
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
    }

    const displayDuration =
      currentEffect.type === 'gameStart' || currentEffect.type === 'colourSetComplete'
        ? 2300
        : 1700;

    timerRef.current = window.setTimeout(() => {
      dequeueEffect();
    }, displayDuration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [currentEffect, dequeueEffect, prefersReducedMotion]);

  if (!currentEffect) return null;

  const handleSkip = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    dequeueEffect();
  };

  const effectData = (currentEffect.data || {}) as Record<string, unknown>;
  const targetPlayer = effectData.playerId
    ? players.find((p) => p.id === effectData.playerId)
    : undefined;

  return (
    <div
      onClick={handleSkip}
      role="button"
      tabIndex={0}
      aria-label="Effect screen - tap anywhere to skip"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          handleSkip();
        }
      }}
      className="fixed inset-0 z-50 bg-page/95 backdrop-blur-md flex flex-col items-center justify-center p-4 cursor-pointer animate-fadeIn select-none"
    >
      <div
        className={`w-full max-w-[388px] bg-housing border border-housing-edge rounded-[26px] p-5 shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.85)] flex flex-col items-center text-center gap-3 ${
          prefersReducedMotion ? '' : 'animate-scaleUp'
        }`}
      >
        {/* 1. Game Start */}
        {currentEffect.type === 'gameStart' && (
          <>
            <LcdPanel
              className="w-full"
              topLine="MONOPOLY ULTIMATE BANK"
              mainValue={`${CURRENCY_SYMBOL}${countUpValue.toLocaleString('en-US')}`}
              statusLine="CREDITED TO ALL PLAYERS"
            />
            <div className="grid grid-cols-2 gap-2 w-full">
              {players.map((p, idx) => (
                <BankCard
                  key={p.id}
                  compact
                  player={p}
                  propertyCount={properties.filter((pr) => pr.ownerId === p.id).length}
                  isActive={idx === 0}
                />
              ))}
            </div>
          </>
        )}

        {/* 2. GO Salary */}
        {currentEffect.type === 'go' && (
          <>
            <ArrowRightCircle className="w-12 h-12 text-gold" />
            <LcdPanel
              className="w-full"
              topLine={`GO SALARY ▸ ${targetPlayer?.name || 'PLAYER'}`}
              mainValue={`+${CURRENCY_SYMBOL}${GO_SALARY}`}
              statusLine={
                targetPlayer
                  ? `NEW BALANCE ${CURRENCY_SYMBOL}${targetPlayer.balance.toLocaleString('en-US')}`
                  : 'CREDITED'
              }
            />
          </>
        )}

        {/* 3. Colour Set Complete */}
        {currentEffect.type === 'colourSetComplete' && (
          <>
            <Trophy className="w-12 h-12 text-gold" />
            <LcdPanel
              className="w-full"
              topLine="COLOUR SET COMPLETE!"
              mainValue={`+${Number(effectData.bonusLevels)} LEVELS`}
              statusLine={`${String(effectData.groupName || '')} GROUP · ${
                effectData.soleOwnerId ? 'SOLE OWNER (+2)' : 'SHARED (+1)'
              }`}
            />
          </>
        )}

        {/* 4. Location */}
        {currentEffect.type === 'location' && (
          <>
            <MapPin className="w-12 h-12 text-teal-light" />
            <LcdPanel
              className="w-full"
              topLine="LOCATION FLIGHT"
              mainValue={String(effectData.playerName || 'PLAYER')}
              statusLine="DESTINATION SELECTED"
            />
          </>
        )}

        {/* 5. Pay / Collect */}
        {currentEffect.type === 'payCollect' && (
          <>
            <ArrowLeftRight className="w-12 h-12 text-teal-light" />
            <LcdPanel
              className="w-full"
              topLine="TRANSFER COMPLETE"
              mainValue={`${CURRENCY_SYMBOL}${Number(effectData.amount || 0).toLocaleString('en-US')}`}
              statusLine={String(effectData.description || 'CASH MOVED')}
            />
          </>
        )}

        {/* 6. Undo */}
        {currentEffect.type === 'undo' && (
          <>
            <Undo2 className="w-12 h-12 text-gold" />
            <LcdPanel
              className="w-full"
              topLine="REWIND UNIT"
              mainValue="UNDONE"
              statusLine="PREVIOUS STATE RESTORED"
            />
          </>
        )}

        {/* 7. Jail In */}
        {currentEffect.type === 'jailIn' && (
          <>
            <Lock className="w-12 h-12 text-minus" />
            <LcdPanel
              className="w-full"
              topLine="SENT TO JAIL"
              mainValue={String(effectData.playerName || 'PLAYER')}
              statusLine="NO RENT · NO LEVEL UP · NO BIDS"
            />
          </>
        )}

        {/* 8. Jail Out */}
        {currentEffect.type === 'jailOut' && (
          <>
            <Unlock className="w-12 h-12 text-plus" />
            <LcdPanel
              className="w-full"
              topLine="RELEASED FROM JAIL"
              mainValue={String(effectData.playerName || 'PLAYER')}
              statusLine={
                effectData.method === 'pay' ? 'PAID M100 BAIL' : 'ROLLED A DOUBLE'
              }
            />
          </>
        )}

        {/* 9. Event Card */}
        {currentEffect.type === 'eventCard' && (
          <>
            <div className="py-1 px-3 rounded-md bg-gold text-teal-ink font-display font-bold text-xs tracking-wider">
              {String((effectData.card as { title?: string } | undefined)?.title || 'EVENT CARD')}
            </div>

            {Array.isArray(effectData.affectedArrows) && effectData.affectedArrows.length > 0 && (
              <div className="w-full grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                {(
                  effectData.affectedArrows as {
                    number: number;
                    name: string;
                    oldLevel: number;
                    newLevel: number;
                    delta: number;
                  }[]
                ).map((arrow) => (
                  <div
                    key={arrow.number}
                    className={`p-2 rounded-[10px] border flex items-center justify-between text-xs ${
                      arrow.delta > 0
                        ? 'bg-housing-raised border-plus text-plus'
                        : arrow.delta < 0
                        ? 'bg-housing-raised border-minus text-minus'
                        : 'bg-housing-raised border-housing-edge text-text-muted'
                    }`}
                  >
                    <span className="font-sans font-semibold truncate">{arrow.name}</span>
                    <span className="font-lcd text-lg leading-none flex items-center gap-0.5 flex-shrink-0">
                      {arrow.delta > 0 && <ArrowUp className="w-3.5 h-3.5" />}
                      {arrow.delta < 0 && <ArrowDown className="w-3.5 h-3.5" />}
                      L{arrow.newLevel}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {Boolean(effectData.totalTax) && (
              <LcdPanel
                compact
                className="w-full"
                topLine="HIGHWAY TAX PAID"
                mainValue={`${CURRENCY_SYMBOL}${Number(effectData.totalTax)}`}
                statusLine={`${Number(effectData.ownedCount || 0)} PROPERTIES`}
              />
            )}

            {Boolean(effectData.message) && (
              <div className="p-3 rounded-[12px] bg-housing-raised border border-housing-edge font-sans text-xs text-ink">
                {String(effectData.message)}
              </div>
            )}

            {!effectData.affectedArrows && !effectData.totalTax && !effectData.message && (
              <LcdPanel
                compact
                className="w-full"
                topLine="EVENT APPLIED"
                mainValue={`${CURRENCY_SYMBOL}${Number(effectData.amount || 0)}`}
                statusLine={String(effectData.drawingPlayerName || 'COMPLETE')}
              />
            )}
          </>
        )}

        {/* 10. Rain & Storm */}
        {currentEffect.type === 'rainAndStorm' && (
          <>
            <CloudRain className="w-12 h-12 text-teal-light" />
            <LcdPanel
              className="w-full"
              topLine="RAIN AND STORM"
              mainValue={`${Number(effectData.payments || 2)} RENTS AT LVL 1`}
              statusLine="LEVELS STILL RISE"
            />
          </>
        )}

        {/* 11. Swap */}
        {currentEffect.type === 'swap' && (
          <>
            <RotateCw className="w-12 h-12 text-gold" />
            <LcdPanel
              className="w-full"
              topLine={`${String(effectData.player1Name)} ⇄ ${String(effectData.player2Name)}`}
              mainValue="SWAPPED"
              statusLine={`${String(effectData.prop1Name)} ⇄ ${String(effectData.prop2Name)}`}
            />
          </>
        )}

        {/* 12. Debt */}
        {currentEffect.type === 'debt' && (
          <>
            <AlertTriangle className="w-12 h-12 text-minus" />
            <LcdPanel
              className="w-full"
              topLine="PAYMENT DEFICIT"
              mainValue={`${CURRENCY_SYMBOL}${Number(effectData.shortAmount || 0)} SHORT`}
              statusLine={`TOTAL DUE ${CURRENCY_SYMBOL}${Number(effectData.amountDue || 0)}`}
            />
          </>
        )}

        {/* 13. Bankrupt */}
        {currentEffect.type === 'bankrupt' && (
          <>
            <Skull className="w-12 h-12 text-minus" />
            <LcdPanel
              className="w-full"
              topLine="GAME OVER"
              mainValue="BANKRUPT!"
              statusLine={`${String(effectData.bankruptPlayerName || 'PLAYER')} OUT`}
            />
          </>
        )}

        {/* 14. Winner */}
        {currentEffect.type === 'winner' && (
          <>
            <Sparkles className="w-12 h-12 text-gold" />
            <LcdPanel
              className="w-full"
              topLine="GREATEST WEALTH"
              mainValue={`${String(effectData.winnerName || 'WINNER')} WINS`}
              statusLine={`${CURRENCY_SYMBOL}${Number(effectData.winnerWealth || 0).toLocaleString('en-US')}`}
            />
          </>
        )}

        <div className="font-display text-[10px] text-text-muted tracking-[0.14em] pt-1">
          TAP ANYWHERE TO SKIP
        </div>
      </div>
    </div>
  );
};
