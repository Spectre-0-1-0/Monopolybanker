import React, { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import {
  propertiesMap,
  boardData,
  CURRENCY_SYMBOL,
  AUCTION_BID_STEP,
  formatMoney,
  getGroupTextColor,
} from '../data/boardData';
import { calculateNextBid, canPlayerBid } from '../utils/rules';
import { sound } from '../utils/audio';
import { haptics } from '../utils/haptics';
import { Gavel, X, Lock } from 'lucide-react';
import { LcdPanel } from './ui/LcdPanel';
import { Key } from './ui/Key';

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

  useEffect(() => {
    if (isOpen) {
      setCurrentBid(0);
      setHighestBidderId(null);
      setTimeLeft(5.0);
      setStatus('bidding');
      prevSecondRef.current = 5;
    }
  }, [isOpen, propertyNumber]);

  useEffect(() => {
    if (!isOpen || status !== 'bidding') return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        const nextTime = Math.max(0, prev - 0.1);
        const currentSec = Math.ceil(nextTime);

        if (currentSec !== prevSecondRef.current && currentSec > 0 && currentSec <= 4) {
          sound.auctionTick();
          haptics.keyClick();
          prevSecondRef.current = currentSec;
        }

        if (nextTime <= 0) {
          clearInterval(timer);
          return 0;
        }
        return nextTime;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [isOpen, status]);

  useEffect(() => {
    if (status === 'bidding' && timeLeft === 0) {
      if (highestBidderId && currentBid > 0) {
        setStatus('sold');
        sound.auctionGavel();
        haptics.strongPulse();
      } else {
        setStatus('no_sale');
        sound.error();
        haptics.keyClick();
      }
    }
  }, [timeLeft, status, highestBidderId, currentBid]);

  if (!isOpen || !propData) return null;

  const highestBidder = players.find((p) => p.id === highestBidderId);
  const nextBid = calculateNextBid(currentBid, AUCTION_BID_STEP);
  const timerPercentage = (timeLeft / 5.0) * 100;

  const handlePlaceBid = (playerId: string) => {
    if (status !== 'bidding') return;
    setCurrentBid(nextBid);
    setHighestBidderId(playerId);
    setTimeLeft(5.0);
    prevSecondRef.current = 5;
    sound.keyClick();
    haptics.pulse();
  };

  const handleRestart = () => {
    setCurrentBid(0);
    setHighestBidderId(null);
    setTimeLeft(5.0);
    setStatus('bidding');
    prevSecondRef.current = 5;
  };

  const handleConfirmSale = () => {
    if (!highestBidderId || !propertyNumber || currentBid <= 0) return;
    winAuction(propertyNumber, highestBidderId, currentBid);
    onClose();
  };

  const bannerColor = group?.colour || '#3A4048';
  const bannerText = group ? getGroupTextColor(group.id) : '#E8EAED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/90 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-[396px] bg-housing border border-housing-edge rounded-[24px] overflow-hidden shadow-[inset_0_2px_0_#2E343B,0_20px_50px_rgba(0,0,0,0.8)] text-ink flex flex-col max-h-[95vh]">
        {/* Group Header Band */}
        <div
          className="px-4 py-3 flex items-center justify-between"
          style={{ backgroundColor: bannerColor, color: bannerText }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-display text-[10px] font-bold tracking-widest opacity-90">
              <Gavel className="w-3.5 h-3.5" />
              <span>AUCTION · #{propData.number}</span>
            </div>
            <h2 className="font-display text-lg font-bold tracking-wider uppercase truncate">
              {propData.name}
            </h2>
            <div className="font-sans text-[11px] opacity-90">
              Board Price {CURRENCY_SYMBOL}{propData.price} · Step +{CURRENCY_SYMBOL}{AUCTION_BID_STEP}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-white"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          {status === 'bidding' && (
            <>
              {/* Countdown bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between font-display text-[11px] font-bold text-text-muted">
                  <span>COUNTDOWN</span>
                  <span className={timeLeft <= 2 ? 'text-minus' : 'text-teal-light'}>
                    {timeLeft.toFixed(1)}S
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-housing-shadow border border-housing-edge overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      timeLeft <= 2 ? 'bg-minus' : 'bg-teal'
                    }`}
                    style={{ width: `${timerPercentage}%` }}
                  />
                </div>
              </div>

              <LcdPanel
                topLine={highestBidder ? `LEADING ▸ ${highestBidder.name}` : 'NO BIDS YET'}
                mainValue={formatMoney(currentBid)}
                statusLine={`NEXT BID ${formatMoney(nextBid)}`}
              />

              {/* Bidder Keys */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {players.map((player) => {
                  const isLeading = player.id === highestBidderId;
                  const canBid = canPlayerBid(player, currentBid, AUCTION_BID_STEP);

                  let subLabel = `${formatMoney(player.balance)}`;
                  if (player.bankrupt) subLabel = 'BANKRUPT';
                  else if (player.inJail) subLabel = 'IN JAIL';
                  else if (player.balance < nextBid) subLabel = `LOW CASH (${formatMoney(player.balance)})`;
                  else if (isLeading) subLabel = 'LEADING BIDDER';

                  return (
                    <Key
                      key={player.id}
                      variant={isLeading ? 'event' : canBid ? 'standard' : 'dark'}
                      disabled={!canBid || isLeading}
                      onClick={() => handlePlaceBid(player.id)}
                      label={
                        <span className="flex items-center justify-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0 border border-black/30"
                            style={{ backgroundColor: player.colour }}
                          />
                          <span className="truncate">{player.name}</span>
                          {player.inJail && <Lock className="w-3 h-3" />}
                          {canBid && !isLeading && (
                            <span className="font-lcd text-lg leading-none">
                              +{CURRENCY_SYMBOL}{AUCTION_BID_STEP}
                            </span>
                          )}
                        </span>
                      }
                      caption={subLabel}
                      className="min-h-[62px]"
                    />
                  );
                })}
              </div>

              <Key
                variant="dark"
                compact
                label="RESTART AUCTION"
                onClick={handleRestart}
                className="w-full"
              />
            </>
          )}

          {status === 'sold' && highestBidder && (
            <div className="space-y-3">
              <LcdPanel
                topLine={`SOLD TO ${highestBidder.name}`}
                mainValue={formatMoney(currentBid)}
                statusLine={`${propData.name} · RENT LEVEL 1`}
              />
              <Key
                variant="primary"
                label="CONFIRM PURCHASE"
                caption="Deducts cash & checks colour set"
                onClick={handleConfirmSale}
                className="w-full min-h-[64px]"
              />
            </div>
          )}

          {status === 'no_sale' && (
            <div className="space-y-3">
              <LcdPanel
                topLine={propData.name}
                mainValue="NO SALE"
                statusLine="NO BIDS RECEIVED"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Key
                  variant="event"
                  label="RESTART"
                  onClick={handleRestart}
                />
                <Key
                  variant="dark"
                  label="NO ONE WANTS IT"
                  onClick={onClose}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
