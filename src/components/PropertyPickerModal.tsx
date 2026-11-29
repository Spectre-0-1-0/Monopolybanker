import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  LayoutGrid,
  List,
  Building,
  Sparkles,
  MapPin,
  Lock,
  ArrowRightCircle,
  ParkingSquare,
  AlertCircle,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { boardData, propertiesMap, CURRENCY_SYMBOL } from '../data/boardData';
import type { BoardSpace, PropertyData } from '../types/game';

interface PropertyPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProperty: (propertyNumber: number) => void;
  title?: string;
  subtitle?: string;
}

export const PropertyPickerModal: React.FC<PropertyPickerModalProps> = ({
  isOpen,
  onClose,
  onSelectProperty,
  title = 'Pick Property',
  subtitle = 'Tap a property from the board',
}) => {
  const { properties, players } = useGameStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'board' | 'colour'>('board');

  const playerMap = useMemo(() => {
    return new Map(players.map((p) => [p.id, p]));
  }, [players]);

  const propertyStateMap = useMemo(() => {
    return new Map(properties.map((p) => [p.number, p]));
  }, [properties]);

  // Filtered properties for search or colour view
  const filteredProperties = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return boardData.properties;
    return boardData.properties.filter((prop) => {
      const matchName = prop.name.toLowerCase().includes(q);
      const group = boardData.colourGroups.find((g) => g.id === prop.group);
      const matchGroup = group?.name.toLowerCase().includes(q);
      const matchNum = String(prop.number) === q;
      return matchName || matchGroup || matchNum;
    });
  }, [searchQuery]);

  if (!isOpen) return null;

  // Render a non-property board space
  const renderSpecialSpace = (space: BoardSpace) => {
    let icon = <Building className="w-3.5 h-3.5" />;
    let label = '';
    let bg = 'bg-slate-900/60 border-slate-800 text-slate-500';

    switch (space.type) {
      case 'go':
        icon = <ArrowRightCircle className="w-4 h-4 text-monopoly-gold" />;
        label = 'GO';
        bg = 'bg-yellow-950/30 border-yellow-700/40 text-yellow-400';
        break;
      case 'event':
        icon = <Sparkles className="w-3.5 h-3.5 text-monopoly-teal" />;
        label = 'EVENT';
        bg = 'bg-teal-950/30 border-teal-700/40 text-teal-300';
        break;
      case 'location':
        icon = <MapPin className="w-3.5 h-3.5 text-monopoly-teal" />;
        label = 'LOCATION';
        bg = 'bg-teal-950/30 border-teal-700/40 text-teal-300';
        break;
      case 'jail':
        icon = <Lock className="w-3.5 h-3.5 text-red-400" />;
        label = 'JAIL';
        bg = 'bg-red-950/30 border-red-700/40 text-red-400';
        break;
      case 'freeParking':
        icon = <ParkingSquare className="w-3.5 h-3.5 text-cyan-400" />;
        label = 'PARKING';
        bg = 'bg-cyan-950/30 border-cyan-700/40 text-cyan-300';
        break;
      case 'goToJail':
        icon = <AlertCircle className="w-3.5 h-3.5 text-red-400" />;
        label = 'TO JAIL';
        bg = 'bg-red-950/30 border-red-700/40 text-red-400';
        break;
    }

    return (
      <div
        key={`space-${space.pos}`}
        className={`p-1.5 sm:p-2 rounded-xl border flex flex-col items-center justify-center opacity-60 cursor-not-allowed text-center select-none ${bg}`}
      >
        {icon}
        <span className="text-[9px] font-bold tracking-wider mt-1 font-mono">
          {label}
        </span>
      </div>
    );
  };

  // Render a clickable property tile
  const renderPropertyTile = (propData: PropertyData) => {
    const pState = propertyStateMap.get(propData.number);
    const owner = pState?.ownerId ? playerMap.get(pState.ownerId) : null;
    const group = boardData.colourGroups.find((g) => g.id === propData.group);

    return (
      <button
        key={`prop-${propData.number}`}
        type="button"
        onClick={() => onSelectProperty(propData.number)}
        className="relative rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-700/80 hover:border-monopoly-teal/60 transition-all p-2 flex flex-col justify-between text-left shadow-md group touch-target overflow-hidden active:scale-[0.97]"
      >
        {/* Top colour strip */}
        <div
          className="absolute top-0 left-0 right-0 h-2"
          style={{ backgroundColor: group?.colour || '#94A3B8' }}
        />

        <div className="pt-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-slate-400 font-bold">
              #{propData.number}
            </span>
            {owner ? (
              <div
                className="w-2.5 h-2.5 rounded-full ring-2 ring-slate-900"
                style={{ backgroundColor: owner.colour }}
                title={`Owned by ${owner.name}`}
              />
            ) : (
              <span className="text-[9px] text-slate-500 font-mono">UNOWNED</span>
            )}
          </div>
          <div className="font-bold text-xs text-slate-100 truncate mt-0.5">
            {propData.name}
          </div>
        </div>

        {/* Bottom Level / Price info */}
        <div className="mt-2 pt-1 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
          {owner ? (
            <div className="flex items-center gap-1">
              <span className="text-slate-400 font-mono">L{pState?.rentLevel || 1}</span>
              {/* Level pips */}
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((pip) => (
                  <div
                    key={pip}
                    className={`w-1.5 h-1.5 rounded-full ${
                      pip <= (pState?.rentLevel || 1)
                        ? 'bg-monopoly-teal shadow-lcd'
                        : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <span className="font-lcd text-teal-400 font-bold">
              {CURRENCY_SYMBOL}{propData.price}
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl relative text-slate-100 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-100">
              {title}
            </h2>
            <div className="text-[11px] text-slate-400">{subtitle}</div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Controls: Search & View Toggle */}
        <div className="py-2.5 flex items-center gap-2">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search property or colour..."
              className="w-full bg-slate-950 border border-slate-700 focus:border-monopoly-teal rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* View Toggle */}
          <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'board'
                  ? 'bg-monopoly-teal text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Board Order"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('colour')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'colour'
                  ? 'bg-monopoly-teal text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Group by Colour"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Picker Content */}
        <div className="overflow-y-auto flex-1 py-1 pr-0.5 space-y-4">
          {searchQuery ? (
            /* Search Results */
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Matching Properties ({filteredProperties.length})
              </div>
              <div className="grid grid-cols-2 gap-2">
                {filteredProperties.map(renderPropertyTile)}
              </div>
            </div>
          ) : viewMode === 'board' ? (
            /* 1. Real Board Order (36 spaces in sequence starting at GO) */
            <div className="space-y-2">
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                Board Ring Spaces (Clockwise from GO)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {boardData.spaces.map((space) => {
                  if (space.type === 'property' && space.number) {
                    const propData = propertiesMap.get(space.number);
                    return propData ? renderPropertyTile(propData) : null;
                  }
                  return renderSpecialSpace(space);
                })}
              </div>
            </div>
          ) : (
            /* 2. Group by Colour View */
            <div className="space-y-3">
              {boardData.colourGroups.map((group) => {
                const groupProps = group.properties
                  .map((num) => propertiesMap.get(num))
                  .filter((p): p is PropertyData => Boolean(p));

                return (
                  <div
                    key={group.id}
                    className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: group.colour }}
                      />
                      <span className="font-bold text-xs text-slate-200 uppercase tracking-wide">
                        {group.name} Group
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {groupProps.map(renderPropertyTile)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors touch-target"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
