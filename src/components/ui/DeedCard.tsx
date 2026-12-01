import React from 'react';
import type { PropertyData, ColourGroup } from '../../types/game';
import { CURRENCY_SYMBOL, getGroupTextColor } from '../../data/boardData';

interface DeedCardProps {
  property: PropertyData;
  group: ColourGroup;
  currentLevel: number;
  previousLevel?: number;
  isOwned?: boolean;
}

export const DeedCard: React.FC<DeedCardProps> = ({
  property,
  group,
  currentLevel,
  previousLevel,
  isOwned = true,
}) => {
  const headerText = getGroupTextColor(group.id);

  return (
    <div className="bg-deed rounded-[14px] overflow-hidden border border-housing-edge shadow-lg text-lcd-ink">
      {/* Top group colour band */}
      <div
        className="px-3.5 py-2.5 flex items-center justify-between gap-2"
        style={{ backgroundColor: group.colour, color: headerText }}
      >
        <div className="min-w-0">
          <div className="font-display text-[10px] font-bold tracking-[0.14em] opacity-85 uppercase">
            {group.name}
          </div>
          <h3 className="font-display text-base font-bold tracking-wider uppercase truncate">
            {property.name}
          </h3>
        </div>
        <span className="bg-gold text-teal-ink font-lcd text-[22px] leading-none px-2 py-0.5 rounded-md border border-black/20 flex-shrink-0">
          #{property.number}
        </span>
      </div>

      {/* 5 Rent Rows */}
      <div className="p-2 space-y-1">
        {property.rent.map((rentAmount, idx) => {
          const level = idx + 1;
          const isNow = isOwned && currentLevel === level;
          const isWas =
            typeof previousLevel === 'number' &&
            previousLevel > 0 &&
            previousLevel !== currentLevel &&
            previousLevel === level;

          const rowStyle: React.CSSProperties = isNow
            ? {
                backgroundColor: group.colour,
                color: headerText,
              }
            : {};

          return (
            <div
              key={level}
              style={rowStyle}
              className={`px-2.5 py-1 rounded-lg flex items-center justify-between text-xs transition-colors ${
                isNow
                  ? 'font-bold shadow-sm'
                  : isWas
                  ? 'bg-black/10 text-lcd-dim'
                  : 'text-lcd-ink/80'
              }`}
            >
              <div className="flex items-center gap-1.5 font-sans">
                {isNow ? (
                  <span className="font-semibold">◆ Level {level} · now</span>
                ) : isWas ? (
                  <span className="font-medium">
                    Level {level} · <span className="uppercase text-[10px] font-bold">was</span>
                  </span>
                ) : (
                  <span>Level {level}</span>
                )}
              </div>
              <span className="font-lcd text-[20px] leading-none">
                {CURRENCY_SYMBOL}{rentAmount}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
