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

export const EffectOverlay: React.FC = () => {
  const { effectQueue, dequeueEffect, settings, players } = useGameStore();
  const currentEffect = effectQueue[0];
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [countUpValue, setCountUpValue] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Check prefers-reduced-motion
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);
      const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, []);

  // Update sound and haptics settings
  useEffect(() => {
    sound.setMuted(!settings.sound);
    haptics.setEnabled(settings.haptics);
  }, [settings.sound, settings.haptics]);

  // Handle current effect trigger & auto-dismiss
  useEffect(() => {
    if (!currentEffect) return;

    // Trigger audio and haptics per GAME_SPEC.md section 5
    switch (currentEffect.type) {
      case 'gameStart':
        sound.gameStart();
        haptics.pulse();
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
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {}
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
        try {
          confetti({
            particleCount: 150,
            spread: 90,
            origin: { y: 0.5 },
          });
        } catch {}
        break;
      case 'undo':
        sound.undo();
        haptics.pulse();
        break;
      default:
        sound.tap();
        haptics.pulse();
    }

    // Counting animation for game start
    if (currentEffect.type === 'gameStart') {
      const start = 0;
      const target = STARTING_BALANCE;
      const duration = 1200;
      const startTime = performance.now();

      const animate = (time: number) => {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOutQuad = 1 - (1 - progress) * (1 - progress);
        setCountUpValue(Math.floor(start + (target - start) * easeOutQuad));
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }

    // Auto dismiss after 1.8 to 2.4s
    const displayDuration =
      currentEffect.type === 'gameStart' || currentEffect.type === 'colourSetComplete'
        ? 2400
        : 1800;

    timerRef.current = window.setTimeout(() => {
      dequeueEffect();
    }, displayDuration);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [currentEffect, dequeueEffect]);

  if (!currentEffect) return null;

  // Tap anywhere to skip
  const handleSkip = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    dequeueEffect();
  };

  const effectData = currentEffect.data || {};
  const targetPlayer = players.find((p) => p.id === effectData.playerId);

  return (
    <div
      onClick={handleSkip}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md select-none cursor-pointer overflow-hidden animate-fadeIn"
      style={{ touchAction: 'none' }}
    >
      {/* 1. Game Start Effect */}
      {currentEffect.type === 'gameStart' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="relative mb-5">
            <div className="w-20 h-20 rounded-3xl bg-teal-500/10 border-2 border-monopoly-teal flex items-center justify-center text-teal-400 shadow-lcd-active">
              <Sparkles className="w-10 h-10 animate-spin" style={{ animationDuration: '6s' }} />
            </div>
            <div className="absolute -inset-1 rounded-3xl bg-teal-400/20 blur-md -z-10 animate-pulse" />
          </div>

          <div className="text-xs font-mono tracking-widest text-monopoly-teal-light uppercase mb-1">
            Unit Activated
          </div>
          <h2 className="text-2xl font-black font-display text-white tracking-wide uppercase mb-3">
            BANKING ONLINE
          </h2>

          {/* Bank Cards Flip in */}
          <div className="grid grid-cols-2 gap-2.5 w-full my-3">
            {players.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-slate-900 border border-slate-700/80 shadow-md text-left flex flex-col justify-between"
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: p.colour }}
                  />
                  <span className="font-bold text-xs text-slate-200 truncate">
                    {p.name}
                  </span>
                </div>
                <div className="font-lcd text-lg font-bold text-teal-300">
                  {CURRENCY_SYMBOL}{countUpValue}
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs text-slate-400 mt-2 font-mono">
            {CURRENCY_SYMBOL}{STARTING_BALANCE} Credited to All Players
          </div>
          <div className="text-[10px] text-slate-500 mt-4 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 2. GO Effect */}
      {currentEffect.type === 'go' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="relative mb-4">
            <div className="w-24 h-24 rounded-full bg-yellow-500/10 border-2 border-monopoly-gold flex items-center justify-center text-monopoly-gold shadow-gold-glow">
              <ArrowRightCircle className="w-14 h-14" />
            </div>
            <div className="absolute -inset-2 rounded-full bg-yellow-500/20 blur-lg -z-10 animate-pulse" />
          </div>

          <div className="font-lcd text-5xl font-black text-yellow-300 lcd-glow-gold tracking-wider my-2">
            +{CURRENCY_SYMBOL}{GO_SALARY}
          </div>

          <h3 className="text-lg font-bold font-display uppercase tracking-wider text-slate-100 mb-1">
            GO SALARY
          </h3>

          {targetPlayer && (
            <div className="mt-2 px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-700 flex items-center gap-2">
              <div
                className="w-3.5 h-3.5 rounded-full"
                style={{ backgroundColor: targetPlayer.colour }}
              />
              <span className="font-bold text-sm text-slate-200">
                {targetPlayer.name}
              </span>
              <span className="font-mono text-xs text-teal-400 font-bold ml-1">
                ({CURRENCY_SYMBOL}{targetPlayer.balance})
              </span>
            </div>
          )}

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 3. BUY EFFECT (SOLD Stamp) */}
      {currentEffect.type === 'buy' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-full rounded-2xl bg-slate-900 border-2 border-slate-700 p-4 shadow-2xl relative overflow-hidden">
            <div className="font-mono text-[10px] text-teal-400 uppercase tracking-widest">
              Title Deed Purchased
            </div>
            <h3 className="text-2xl font-black font-display text-white uppercase mt-0.5">
              {String(effectData.propertyName || 'Property')}
            </h3>

            {/* Giant SOLD Stamp */}
            <div className="my-5 py-3 border-4 border-red-500/90 rounded-2xl text-red-400 font-display font-black text-3xl tracking-widest uppercase rotate-[-6deg] shadow-lg shadow-red-950/40 bg-red-950/40">
              SOLD
              <div className="text-xs font-sans tracking-normal font-bold text-white mt-0.5">
                TO {String(effectData.buyerName || 'BUYER')}
              </div>
            </div>

            <div className="font-lcd text-lg font-bold text-teal-300">
              Paid {CURRENCY_SYMBOL}{Number(effectData.price || 0)}
            </div>

            {/* House reminder */}
            <div className="mt-3 p-2.5 rounded-xl bg-teal-950/60 border border-teal-500/40 text-xs text-teal-200 font-medium">
              Move the house on {String(effectData.propertyName)} to level 1
            </div>
          </div>

          <div className="text-[10px] text-slate-500 mt-4 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 4. RENT EFFECT (Coin stream + Level Up) */}
      {currentEffect.type === 'rent' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-full rounded-2xl bg-slate-900 border-2 border-slate-700 p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300 px-2">
              <span>{String(effectData.payerName)}</span>
              <ArrowRightCircle className="w-4 h-4 text-teal-400 animate-pulse" />
              <span>{String(effectData.ownerName)}</span>
            </div>

            <div className="font-lcd text-4xl font-bold text-teal-300 lcd-glow-teal my-2">
              {CURRENCY_SYMBOL}{Number(effectData.amount || 0)}
            </div>

            <div className="text-xs text-slate-300 font-semibold uppercase">
              Rent for {String(effectData.propertyName)}
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-monopoly-teal/40 flex items-center justify-between text-xs">
              <span className="text-slate-400">Rent Level Raised:</span>
              <div className="flex items-center gap-1.5 font-bold font-mono text-teal-300">
                <span>L{Number(effectData.oldLevel || 1)}</span>
                <ArrowUp className="w-4 h-4 text-monopoly-teal" />
                <span className="text-teal-200 text-sm font-black">
                  L{Number(effectData.newLevel || 2)}
                </span>
              </div>
            </div>

            {/* House reminder */}
            <div className="p-2.5 rounded-xl bg-teal-950/60 border border-teal-500/40 text-xs text-teal-200 font-medium">
              Move the house on {String(effectData.propertyName)} to level {Number(effectData.newLevel || 2)}
            </div>
          </div>

          <div className="text-[10px] text-slate-500 mt-4 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 5. OWNER LANDED EFFECT */}
      {currentEffect.type === 'ownLanding' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-20 h-20 rounded-full bg-teal-500/10 border-2 border-monopoly-teal flex items-center justify-center text-monopoly-teal shadow-lcd mb-3">
            <ArrowUp className="w-10 h-10 text-monopoly-teal-light animate-bounce" />
          </div>

          <h3 className="text-lg font-bold font-display uppercase tracking-wider text-slate-100">
            Owner Landed Here
          </h3>
          <div className="text-xs text-slate-300 mt-0.5">
            {String(effectData.propertyName)}
          </div>

          <div className="my-3 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 flex items-center gap-2">
            <span className="text-xs text-slate-400">Level:</span>
            <span className="font-mono text-xs text-slate-400">
              L{Number(effectData.oldLevel || 1)}
            </span>
            <ArrowUp className="w-3.5 h-3.5 text-monopoly-teal" />
            <span className="font-mono text-sm font-bold text-teal-300">
              L{Number(effectData.newLevel || 2)}
            </span>
          </div>

          {/* House reminder */}
          <div className="p-2.5 rounded-xl bg-teal-950/60 border border-teal-500/40 text-xs text-teal-200 font-medium">
            Move the house on {String(effectData.propertyName)} to level {Number(effectData.newLevel || 2)}
          </div>

          <div className="text-[10px] text-slate-500 mt-4 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 6. COLOUR SET COMPLETE EFFECT */}
      {currentEffect.type === 'colourSetComplete' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-20 h-20 rounded-full bg-yellow-500/10 border-2 border-monopoly-gold flex items-center justify-center text-monopoly-gold shadow-gold-glow mb-3">
            <Trophy className="w-10 h-10 animate-bounce" />
          </div>

          <div className="font-display font-black text-2xl text-yellow-300 tracking-wider uppercase">
            COLOUR SET COMPLETE!
          </div>
          <div className="text-xs text-slate-300 font-semibold mt-1">
            {String(effectData.groupName)} Group Finished
          </div>

          <div className="my-3 py-2 px-4 rounded-xl bg-slate-900 border border-yellow-500/40 text-sm font-bold text-yellow-200">
            +{Number(effectData.bonusLevels)} Rent Level(s) to All Properties in Set!
          </div>

          <div className="text-xs text-slate-400 font-mono">
            {effectData.soleOwnerId ? 'Single Owner Bonus (+2)' : 'Shared Ownership (+1)'}
          </div>

          <div className="text-[10px] text-slate-500 mt-4 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 7. LOCATION EFFECT */}
      {currentEffect.type === 'location' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-20 h-20 rounded-full bg-teal-500/10 border-2 border-monopoly-teal flex items-center justify-center text-teal-300 shadow-lcd mb-3">
            <MapPin className="w-10 h-10 animate-bounce" />
          </div>

          <div className="font-display font-bold text-xl text-teal-300 uppercase tracking-wide">
            Location Flight
          </div>
          <div className="text-xs text-slate-300 mt-1">
            {String(effectData.playerName || 'Player')} moved to destination space
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 8. Pay / Collect Effect */}
      {currentEffect.type === 'payCollect' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-20 h-20 rounded-full bg-teal-500/10 border-2 border-monopoly-teal flex items-center justify-center text-monopoly-teal shadow-lcd mb-4">
            <ArrowLeftRight className="w-10 h-10 text-teal-300" />
          </div>

          <div className="font-lcd text-4xl font-bold text-teal-300 lcd-glow-teal my-2">
            {CURRENCY_SYMBOL}{Number(effectData.amount || 0)}
          </div>

          <div className="text-sm font-semibold text-slate-300 uppercase tracking-wide">
            {String(effectData.description || 'Cash Transaction Complete')}
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 9. Undo Effect */}
      {currentEffect.type === 'undo' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-20 h-20 rounded-full bg-purple-500/10 border-2 border-purple-400 flex items-center justify-center text-purple-400 shadow-lg mb-4">
            <Undo2 className="w-10 h-10 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '4s' }} />
          </div>

          <h2 className="text-2xl font-bold font-display uppercase tracking-wider text-slate-100">
            TRANSACTION UNDONE
          </h2>
          <div className="text-xs text-slate-400 mt-1">
            Restored previous unit state & balances
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 10. Jail In Effect */}
      {currentEffect.type === 'jailIn' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          {/* Animated Jail Bars */}
          <div className="relative w-28 h-28 rounded-2xl bg-slate-950 border-2 border-red-500/50 flex items-center justify-center overflow-hidden shadow-2xl mb-4">
            {/* Vertical iron bars */}
            <div className="absolute inset-0 flex justify-between px-2.5 py-1 z-10 pointer-events-none">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`w-2.5 h-full bg-gradient-to-r from-slate-400 via-slate-200 to-slate-500 border-x border-slate-700 shadow-md ${
                    prefersReducedMotion ? '' : 'animate-bounce'
                  }`}
                  style={{ animationDuration: '0.4s', animationIterationCount: '1' }}
                />
              ))}
            </div>
            <Lock className="w-12 h-12 text-red-500 z-0 opacity-80" />
          </div>

          <div className="font-display font-black text-2xl text-red-400 tracking-wider uppercase">
            GOING TO JAIL
          </div>
          <div className="text-sm font-bold text-slate-200 mt-1">
            {String(effectData.playerName || 'Player')}
          </div>
          <div className="text-xs text-red-300/80 font-mono mt-1">
            No rent collected • Cannot advance levels • Cannot bid
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 11. Jail Out Effect */}
      {currentEffect.type === 'jailOut' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-24 h-24 rounded-full bg-emerald-500/10 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 shadow-lcd mb-4">
            <Unlock className="w-12 h-12" />
          </div>

          <div className="font-display font-black text-2xl text-emerald-400 tracking-wider uppercase">
            RELEASED FROM JAIL
          </div>
          <div className="text-sm font-bold text-slate-200 mt-1">
            {String(effectData.playerName || 'Player')}
          </div>
          <div className="text-xs text-slate-400 font-mono mt-1">
            {effectData.method === 'pay' ? 'Paid M100 fine to the bank' : 'Rolled a double (free release)'}
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 12. Event Card Effect (Flashing Green Up / Red Down Arrows with new levels) */}
      {currentEffect.type === 'eventCard' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          {/* Gold Plate Title */}
          <div className="py-1 px-4 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 text-slate-950 font-black font-display text-sm uppercase tracking-wider shadow-lg mb-2">
            {String(
              (effectData.card as { title?: string } | undefined)?.title || 'EVENT CARD'
            )}
          </div>

          <div className="text-xs text-slate-300 font-mono mb-3">
            Drawn by {String(effectData.drawingPlayerName || 'Player')}
          </div>

          {/* Affected Deeds Arrows Grid */}
          {Array.isArray(effectData.affectedArrows) && effectData.affectedArrows.length > 0 && (
            <div className="w-full space-y-1.5 my-2">
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                Rent Level Adjustments:
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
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
                    className={`p-2 rounded-xl border flex items-center justify-between font-mono text-xs ${
                      arrow.delta > 0
                        ? 'bg-emerald-950/70 border-emerald-500/80 text-emerald-200 shadow-lcd'
                        : arrow.delta < 0
                        ? 'bg-red-950/70 border-red-500/80 text-red-200 shadow-lcd'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="truncate font-bold text-left mr-1">
                      {arrow.name}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {arrow.delta > 0 ? (
                        <div className="flex items-center text-emerald-400 font-bold animate-bounce">
                          <ArrowUp className="w-3.5 h-3.5" />
                          <span>Lvl {arrow.newLevel}</span>
                        </div>
                      ) : arrow.delta < 0 ? (
                        <div className="flex items-center text-red-400 font-bold animate-bounce">
                          <ArrowDown className="w-3.5 h-3.5" />
                          <span>Lvl {arrow.newLevel}</span>
                        </div>
                      ) : (
                        <span>Lvl {arrow.newLevel}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Money description if present */}
          {Boolean(effectData.totalTax) && (
            <div className="my-2 p-3 rounded-xl bg-slate-900 border border-yellow-500/40 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Tax Paid</div>
              <div className="font-lcd text-2xl font-bold text-yellow-300">
                {CURRENCY_SYMBOL}{Number(effectData.totalTax)}
              </div>
            </div>
          )}

          {/* Traffic Jam or General Message */}
          {Boolean(effectData.message) && (
            <div className="my-2 p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 font-medium">
              {String(effectData.message)}
            </div>
          )}

          <div className="text-[10px] text-slate-500 mt-4 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 13. Rain and Storm Sweep Effect */}
      {currentEffect.type === 'rainAndStorm' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-24 h-24 rounded-full bg-cyan-950/40 border-2 border-cyan-400 flex items-center justify-center text-cyan-300 shadow-lcd mb-3 relative overflow-hidden">
            <CloudRain className="w-12 h-12 text-cyan-400 animate-bounce" />
          </div>

          <h2 className="text-2xl font-black font-display uppercase tracking-wider text-cyan-300">
            RAIN AND STORM!
          </h2>

          <div className="my-3 py-2 px-4 rounded-xl bg-slate-900 border border-cyan-500/40 text-sm font-bold text-cyan-200">
            Next {Number(effectData.payments || 2)} Rent Payments Capped at Level 1!
          </div>

          <div className="text-xs text-slate-400 font-mono">
            Rent levels will still advance after each landing
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 14. Swap Deeds Effect */}
      {currentEffect.type === 'swap' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-400 flex items-center justify-center text-amber-300 shadow-lcd mb-3">
            <RotateCw className="w-10 h-10 animate-spin" style={{ animationDuration: '4s' }} />
          </div>

          <h2 className="text-2xl font-black font-display uppercase tracking-wider text-amber-300">
            PROPERTIES SWAPPED!
          </h2>

          <div className="my-3 p-3 rounded-xl bg-slate-900 border border-amber-500/40 text-xs text-slate-200 space-y-1">
            <div className="font-bold text-slate-100">
              {String(effectData.player1Name)} $\leftrightarrow$ {String(effectData.player2Name)}
            </div>
            <div className="text-amber-200 font-mono">
              {String(effectData.prop1Name)} swapped for {String(effectData.prop2Name)}
            </div>
          </div>

          <div className="text-xs text-amber-400 font-bold font-mono">
            *Please swap the physical title deed cards!*
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 15. Debt Shortage Effect (Screen edge red pulse per spec) */}
      {currentEffect.type === 'debt' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full relative ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-24 h-24 rounded-full bg-red-950/60 border-2 border-red-500 flex items-center justify-center text-red-400 shadow-lg mb-3 animate-bounce">
            <AlertTriangle className="w-12 h-12" />
          </div>

          <h2 className="text-2xl font-black font-display uppercase tracking-wider text-red-400">
            PAYMENT DEFICIT
          </h2>

          <div className="font-lcd text-4xl font-bold text-red-400 my-2 lcd-glow-red">
            {CURRENCY_SYMBOL}{Number(effectData.shortAmount || 0)} SHORT
          </div>

          <div className="text-xs text-slate-300 font-mono">
            Total Due: {CURRENCY_SYMBOL}{Number(effectData.amountDue || 0)} • Debtor must surrender property
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 16. Bankrupt Effect */}
      {currentEffect.type === 'bankrupt' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-24 h-24 rounded-full bg-red-950/80 border-2 border-red-600 flex items-center justify-center text-red-500 shadow-2xl mb-3">
            <Skull className="w-12 h-12 animate-pulse" />
          </div>

          <h2 className="text-3xl font-black font-display uppercase tracking-wider text-red-500">
            BANKRUPT!
          </h2>

          <div className="my-2 text-sm font-bold text-slate-200">
            {String(effectData.bankruptPlayerName || 'Player')} is out of money & property.
          </div>

          <div className="text-xs text-red-400 font-mono">
            Bank covers remainder to {String(effectData.creditorName || 'creditor')}. Game ends!
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to skip
          </div>
        </div>
      )}

      {/* 17. Winner Podium Celebration Effect */}
      {currentEffect.type === 'winner' && (
        <div
          className={`flex flex-col items-center text-center max-w-sm w-full ${
            prefersReducedMotion ? 'opacity-100' : 'animate-scaleUp'
          }`}
        >
          <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 text-slate-950 flex items-center justify-center shadow-gold-glow mb-3 animate-bounce">
            <Trophy className="w-16 h-16" />
          </div>

          <div className="font-display font-black text-3xl text-yellow-300 uppercase tracking-wider drop-shadow-md">
            {String(effectData.winnerName || 'Winner')} WINS!
          </div>

          <div className="font-lcd text-3xl font-bold text-teal-300 lcd-glow-teal my-2">
            {CURRENCY_SYMBOL}{Number(effectData.winnerWealth || 0)}
          </div>

          <div className="text-xs text-slate-300 font-mono">
            Greatest Total Wealth Champion
          </div>

          <div className="text-[10px] text-slate-500 mt-5 tracking-wider uppercase">
            Tap anywhere to view standings
          </div>
        </div>
      )}
    </div>
  );
};
