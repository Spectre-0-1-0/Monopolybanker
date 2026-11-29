import React, { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import {
  propertiesMap,
  boardData,
  CURRENCY_SYMBOL,
  AUCTION_BID_STEP,
  formatMoney,
} from '../data/boardData';
import { calculateNextBid, canPlayerBid } from '../utils/rules';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import {
  Gavel,
  X,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface AuctionModalProps {
  isOpen: boolean;
  propertyNumber: number | null;
  onClose: () => void;
}

export const AuctionModal: React.FC<AuctionModalProps> = ({
  isOpen,
  propertyNumber,
  onClose,
}) => {
  const { players, winAuction } = useGameStore();

  const [currentBid, setCurrentBid] = useState(0);
  const [highestBidderId, setHighestBidderId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(5.0);
  const [status, setStatus] = useState<'bidding' | 'sold' | 'no_sale'>('bidding');

  const prevSecondRef = useRef(5);

  const propData = propertyNumber ? propertiesMap.get(propertyNumber) : undefined;
  const group = propData
    ? boardData.colourGroups.find((g) => g.id === propData.group)
    : undefined;

  // Reset auction state whenever opened or property changes
  useEffect(() => {
    if (isOpen) {
      setCurrentBid(0);
      setHighestBidderId(null);
      setTimeLeft(5.0);
      setStatus('bidding');
      prevSecondRef.current = 5;
    }
  }, [isOpen, propertyNumber]);

  // Countdown timer effect
  useEffect(() => {
    if (!isOpen || status !== 'bidding') return;

    const interval = 100; // 100ms tick for smooth countdown
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        const nextTime = Math.max(0, prev - 0.1);
        const currentSec = Math.ceil(nextTime);

        // Sound tick at 4, 3, 2, 1 second boundaries
        if (currentSec !== prevSecondRef.current && currentSec > 0 && currentSec <= 4) {
          sound.auctionTick();
          haptics.tap();
          prevSecondRef.current = currentSec;
        }

        if (nextTime <= 0) {
          clearInterval(timer);
          return 0;
        }
        return nextTime;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [isOpen, status]);

  // Handle countdown termination
  useEffect(() => {
    if (status === 'bidding' && timeLeft === 0) {
      if (highestBidderId && currentBid > 0) {
        setStatus('sold');
        sound.auctionGavel();
        haptics.strongPulse();
      } else {
        setStatus('no_sale');
        sound.tap();
        haptics.tap();
      }
    }
  }, [timeLeft, status, highestBidderId, currentBid]);

  if (!isOpen || !propData) return null;

  const highestBidder = players.find((p) => p.id === highestBidderId);
  const nextBid = calculateNextBid(currentBid, AUCTION_BID_STEP);

  const handlePlaceBid = (playerId: string) => {
    if (status !== 'bidding') return;

    setCurrentBid(nextBid);
    setHighestBidderId(playerId);
    setTimeLeft(5.0);
    prevSecondRef.current = 5;

    sound.tap();
    haptics.pulse();
  };

  const handleRestart = () => {
    setCurrentBid(0);
    setHighestBidderId(null);
    setTimeLeft(5.0);
    setStatus('bidding');
    prevSecondRef.current = 5;
    sound.tap();
    haptics.tap();
  };

  const handleConfirmSale = () => {
    if (!highestBidderId || !propertyNumber || currentBid <= 0) return;
    winAuction(propertyNumber, highestBidderId, currentBid);
    onClose();
  };

  // Ring progress percentage (0 to 100%)
  const timerPercentage = (timeLeft / 5.0) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl relative text-slate-100 flex flex-col max-h-[96vh] overflow-hidden">
        {/* Header: Deed Name & Group Colour */}
        <div
          className="p-3 text-center relative border-b-2 shadow-md"
          style={{
            backgroundColor: group?.colour || '#475569',
            borderColor: 'rgba(0,0,0,0.4)',
          }}
        >
          <button
            onClick={onClose}
            className="absolute right-2.5 top-2.5 p-1.5 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono tracking-widest text-white/90 uppercase font-bold">
            <Gavel className="w-3.5 h-3.5" />
            <span>Live Property Auction • #{propData.number}</span>
          </div>
          <h2 className="text-xl font-black font-display text-white tracking-wide uppercase drop-shadow-md">
            {propData.name}
          </h2>
          <div className="text-[11px] text-white/90 font-medium">
            Board Price: {CURRENCY_SYMBOL}{propData.price} • Starts at {CURRENCY_SYMBOL}{AUCTION_BID_STEP}
          </div>
        </div>

        {/* Center Arena: Current Bid & Countdown */}
        <div className="p-4 flex-1 flex flex-col items-center justify-center text-center overflow-y-auto">
          {status === 'bidding' && (
            <div className="w-full flex flex-col items-center">
              {/* Countdown Bar / Timer */}
              <div className="w-full max-w-[240px] mb-3">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-400 mb-1 px-1">
                  <span>AUCTION TIMER</span>
                  <span
                    className={`text-sm ${
                      timeLeft <= 2 ? 'text-red-400 animate-pulse font-bold' : 'text-teal-300'
                    }`}
                  >
                    {timeLeft.toFixed(1)}s
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full transition-all duration-100 rounded-full ${
                      timeLeft <= 2
                        ? 'bg-red-500 shadow-md shadow-red-500/50'
                        : 'bg-teal-400 shadow-md shadow-teal-400/50'
                    }`}
                    style={{ width: `${timerPercentage}%` }}
                  />
                </div>
              </div>

              {/* Big Bid Display */}
              <div
                className="w-full py-3.5 px-4 rounded-2xl bg-slate-950 border-2 transition-all my-1 flex flex-col items-center justify-center shadow-inner"
                style={{
                  borderColor: highestBidder ? highestBidder.colour : '#334155',
                  boxShadow: highestBidder
                    ? `0 0 25px ${highestBidder.colour}25`
                    : 'none',
                }}
              >
                <div className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                  {highestBidder ? 'Current High Bid' : 'Starting Bid'}
                </div>
                <div className="font-lcd text-4xl sm:text-5xl font-bold text-teal-300 lcd-glow-teal my-0.5">
                  {formatMoney(currentBid > 0 ? currentBid : 0)}
                </div>

                {highestBidder ? (
                  <div className="flex items-center gap-1.5 mt-1 animate-fadeIn">
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: highestBidder.colour }}
                    />
                    <span className="font-bold text-xs text-slate-200">
                      Leading: {highestBidder.name}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 font-mono mt-1">
                    No bids yet (+{formatMoney(AUCTION_BID_STEP)} to open)
                  </span>
                )}
              </div>
            </div>
          )}

          {/* SOLD STATE */}
          {status === 'sold' && highestBidder && (
            <div className="w-full py-4 px-3 rounded-2xl bg-gradient-to-b from-teal-950/60 to-slate-950 border-2 border-teal-500/80 flex flex-col items-center animate-scaleUp text-center">
              <div className="w-14 h-14 rounded-full bg-teal-500/20 border border-teal-400 flex items-center justify-center text-teal-300 shadow-lcd mb-2">
                <Gavel className="w-8 h-8" />
              </div>

              <div className="font-display font-black text-2xl text-yellow-300 uppercase tracking-wider">
                SOLD!
              </div>

              <div className="text-sm font-semibold text-slate-200 mt-1">
                Won by <span className="font-bold text-teal-300">{highestBidder.name}</span>
              </div>

              <div className="font-lcd text-3xl font-bold text-teal-300 my-1.5">
                {formatMoney(currentBid)}
              </div>

              <div className="text-[11px] text-slate-400 font-mono mb-4">
                Pays the Bank • Owns at Rent Level 1
              </div>

              <button
                onClick={handleConfirmSale}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-teal-400 text-slate-950 font-black text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-teal-500/30 touch-target"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Confirm Purchase</span>
              </button>
            </div>
          )}

          {/* NO SALE STATE */}
          {status === 'no_sale' && (
            <div className="w-full py-4 px-3 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center animate-fadeIn text-center">
              <div className="w-12 h-12 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400 mb-2">
                <AlertCircle className="w-6 h-6" />
              </div>

              <div className="font-display font-bold text-xl text-slate-200 uppercase tracking-wide">
                NO SALE
              </div>
              <div className="text-xs text-slate-400 mt-1 mb-4">
                No bids were placed within the countdown.
              </div>

              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  onClick={handleRestart}
                  className="py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 touch-target border border-slate-700"
                >
                  <RotateCcw className="w-4 h-4 text-yellow-400" />
                  <span>Restart Auction</span>
                </button>
                <button
                  onClick={onClose}
                  className="py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-semibold text-xs flex items-center justify-center touch-target border border-slate-700"
                >
                  <span>Close (Unowned)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Area: Bidders Grid (Active during bidding) */}
        {status === 'bidding' && (
          <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
              <span>Tap to Bid {formatMoney(nextBid)}</span>
              <button
                onClick={handleRestart}
                className="text-slate-400 hover:text-white flex items-center gap-1 text-[10px]"
                title="Reset bidding"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {players.map((player) => {
                const isLeading = player.id === highestBidderId;
                const canBid = canPlayerBid(player, currentBid, AUCTION_BID_STEP);

                let reasonText = '';
                if (player.bankrupt) reasonText = 'Bankrupt';
                else if (player.inJail) reasonText = 'In Jail';
                else if (player.balance < nextBid) reasonText = `Need ${formatMoney(nextBid)}`;

                return (
                  <button
                    key={player.id}
                    type="button"
                    disabled={!canBid || isLeading}
                    onClick={() => handlePlaceBid(player.id)}
                    className={`relative p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between min-h-[64px] touch-target active:scale-[0.98] ${
                      isLeading
                        ? 'bg-teal-950/70 border-teal-500/80 shadow-md ring-1 ring-teal-400'
                        : canBid
                        ? 'bg-slate-900 hover:bg-slate-800 border-slate-700'
                        : 'bg-slate-900/40 border-slate-800/50 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    {/* Top Row: Name and Colour */}
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5 truncate">
                        <div
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: player.colour }}
                        />
                        <span className="font-bold text-xs text-slate-100 truncate">
                          {player.name}
                        </span>
                      </div>
                      {player.inJail && (
                        <Lock className="w-3 h-3 text-red-400 flex-shrink-0" />
                      )}
                    </div>

                    {/* Bottom Row: Balance & Action status */}
                    <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-800/60 text-[10px]">
                      <span className="font-lcd text-slate-400">
                        {formatMoney(player.balance)}
                      </span>

                      {isLeading ? (
                        <span className="font-bold text-[9px] text-teal-300 font-mono bg-teal-500/20 px-1 py-0.2 rounded">
                          LEADING
                        </span>
                      ) : canBid ? (
                        <span className="font-bold text-[10px] text-yellow-400 font-mono">
                          +{formatMoney(AUCTION_BID_STEP)}
                        </span>
                      ) : (
                        <span className="text-[9px] text-red-400 font-mono truncate max-w-[70px]">
                          {reasonText}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer info */}
        <div className="py-2 px-3 bg-slate-950/80 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500 font-mono">
          <span>RULE: Bids +{formatMoney(AUCTION_BID_STEP)}</span>
          <span>5s reset on each bid</span>
        </div>
      </div>
    </div>
  );
};
