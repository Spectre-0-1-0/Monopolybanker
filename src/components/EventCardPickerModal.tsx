import React, { useState, useMemo } from 'react';
import { useGameStore } from '../store/gameStore';
import { boardData } from '../data/boardData';
import type { EventCard } from '../types/game';
import {
  Sparkles,
  Search,
  X,
  ArrowRight,
  TrendingUp,
  RotateCw,
  Coins,
  ShieldAlert,
} from 'lucide-react';

interface EventCardPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCardSelected: (card: EventCard, drawingPlayerId: string) => void;
}

export const EventCardPickerModal: React.FC<EventCardPickerModalProps> = ({
  isOpen,
  onClose,
  onCardSelected,
}) => {
  const { players } = useGameStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCard, setSelectedCard] = useState<EventCard | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Filter cards by category and search query
  const filteredCards = useMemo(() => {
    return boardData.eventCards.filter((card) => {
      // Search query matching
      const matchesSearch =
        card.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        card.text.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // Category matching
      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'rent') {
        return (
          card.effect.type === 'rentLevelChange' ||
          card.effect.type === 'rentLevelSelfAndNeighbours' ||
          card.effect.type === 'setRentLevel'
        );
      }
      if (selectedCategory === 'movement') {
        return (
          card.effect.type === 'moveToAnyProperty' ||
          card.effect.type === 'allToFreeParking'
        );
      }
      if (selectedCategory === 'money') {
        return (
          card.effect.type === 'bothCollect' ||
          card.effect.type === 'payBankPerProperty' ||
          card.effect.type === 'rentCapLevel1'
        );
      }
      if (selectedCategory === 'swap-jail') {
        return (
          card.effect.type === 'swapProperties' ||
          card.effect.type === 'sendOtherToJail'
        );
      }
      return true;
    });
  }, [searchQuery, selectedCategory]);

  if (!isOpen) return null;

  const handleCardClick = (card: EventCard) => {
    setSelectedCard(card);
  };

  const handlePlayerChosen = (playerId: string) => {
    if (!selectedCard) return;
    onCardSelected(selectedCard, playerId);
    setSelectedCard(null);
  };

  const getCardIcon = (type: string) => {
    switch (type) {
      case 'rentLevelChange':
      case 'rentLevelSelfAndNeighbours':
      case 'setRentLevel':
        return <TrendingUp className="w-4 h-4 text-amber-400" />;
      case 'bothCollect':
      case 'payBankPerProperty':
        return <Coins className="w-4 h-4 text-yellow-400" />;
      case 'sendOtherToJail':
        return <ShieldAlert className="w-4 h-4 text-red-400" />;
      case 'swapProperties':
        return <RotateCw className="w-4 h-4 text-teal-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-amber-300" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-sm sm:max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl relative text-slate-100 flex flex-col max-h-[94vh] overflow-hidden">
        {/* Header with Gold Accent */}
        <div className="p-3.5 bg-gradient-to-r from-amber-950/90 via-slate-900 to-amber-950/90 border-b border-yellow-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-yellow-500/15 text-amber-300 border border-yellow-500/30">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold font-display uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                <span>Event Cards Deck</span>
                <span className="text-[10px] font-mono text-amber-400 font-normal">
                  ({boardData.eventCards.length} cards)
                </span>
              </h2>
              <div className="text-[11px] text-amber-300/80 font-mono">
                {selectedCard ? `Step 2: Who drew "${selectedCard.title}"?` : 'Step 1: Pick the physical card drawn'}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-750 text-slate-400 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 2: Pick Player who drew it (if card selected) */}
        {selectedCard ? (
          <div className="p-4 flex-1 flex flex-col justify-between overflow-y-auto space-y-4 animate-fadeIn">
            <div>
              {/* Selected Card Preview */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-950 to-slate-900 border-2 border-yellow-500/50 shadow-xl relative overflow-hidden mb-4">
                <div className="inline-block py-1 px-3 rounded-md bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 text-slate-950 font-black font-display text-xs uppercase tracking-wider shadow-md mb-2">
                  {selectedCard.title}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedCard.text}
                </p>
              </div>

              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Tap Player Who Drew This Card:
              </div>

              <div className="grid grid-cols-2 gap-2">
                {players.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePlayerChosen(p.id)}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-yellow-500/50 text-left transition-all active:scale-[0.98] flex items-center gap-2.5 touch-target shadow-md group"
                  >
                    <div
                      className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: p.colour }}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-100 truncate group-hover:text-yellow-300">
                        {p.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-lcd">
                        {p.inJail ? 'In Jail' : 'Active'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setSelectedCard(null)}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-semibold touch-target"
            >
              Back to Card List
            </button>
          </div>
        ) : (
          /* Step 1: Card Picker Grid with Search & Category Filters */
          <div className="p-3.5 flex-1 flex flex-col overflow-hidden space-y-2.5">
            {/* Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search card by name or text..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-yellow-500/50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 text-[10px] font-mono no-scrollbar">
              {[
                { id: 'all', label: 'All (23)' },
                { id: 'rent', label: 'Rent Levels' },
                { id: 'movement', label: 'Movement' },
                { id: 'money', label: 'Money & Tax' },
                { id: 'swap-jail', label: 'Swaps & Jail' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-lg border whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50 font-bold'
                      : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Cards Scrollable Grid */}
            <div className="overflow-y-auto flex-1 space-y-2 pr-0.5">
              {filteredCards.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  No event cards found matching "{searchQuery}"
                </div>
              ) : (
                filteredCards.map((card) => (
                  <button
                    key={card.id}
                    onClick={() => handleCardClick(card)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-yellow-500/60 text-left transition-all active:scale-[0.99] flex flex-col gap-1.5 group touch-target shadow-sm"
                  >
                    {/* Gold Title Plate */}
                    <div className="flex items-center justify-between w-full">
                      <div className="inline-flex items-center gap-1.5 py-0.5 px-2 rounded bg-gradient-to-r from-amber-400/90 via-yellow-200/90 to-amber-500/90 text-slate-950 font-bold font-display text-[11px] tracking-wide uppercase shadow-xs group-hover:from-amber-300 group-hover:to-amber-400">
                        {getCardIcon(card.effect.type)}
                        <span>{card.title}</span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-yellow-400 transition-transform group-hover:translate-x-0.5" />
                    </div>

                    {/* Flavour & Instruction Text */}
                    <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                      {card.text}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-2.5 bg-slate-950 border-t border-slate-800 text-center">
          <button
            onClick={onClose}
            className="w-full py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-semibold touch-target"
          >
            Close Deck
          </button>
        </div>
      </div>
    </div>
  );
};
