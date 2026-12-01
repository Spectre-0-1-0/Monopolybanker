import React from 'react';
import { getGroupTextColor } from '../../data/boardData';
import { sound } from '../../utils/audio';
import { haptics } from '../../utils/haptics';

interface CityChipProps {
  number: number;
  name: string;
  groupId: string;
  groupColour: string;
  selected: boolean;
  ownerColour?: string | null;
  onClick: () => void;
}

export const CityChip: React.FC<CityChipProps> = ({
  number,
  name,
  groupId,
  groupColour,
  selected,
  ownerColour,
  onClick,
}) => {
  const contrastingText = getGroupTextColor(groupId);

  const chipStyle: React.CSSProperties = selected
    ? {
        backgroundColor: groupColour,
        color: contrastingText,
        borderColor: '#FFFFFF',
        borderWidth: '2px',
      }
    : {
        backgroundColor: `${groupColour}2E`, // ~18% opacity
        borderColor: `${groupColour}99`, // 60% opacity
        borderWidth: '1px',
        color: '#E8EAED',
      };

  return (
    <button
      type="button"
      onClick={() => {
        sound.keyClick();
        haptics.keyClick();
        onClick();
      }}
      style={chipStyle}
      className="h-[34px] rounded-[8px] px-1.5 flex items-center justify-between gap-1 text-left transition-all active:scale-[0.97] min-w-0"
    >
      <div className="flex items-center gap-1 min-w-0">
        <span className="font-lcd text-[18px] leading-none flex-shrink-0">
          {number}
        </span>
        <span className="font-sans text-[11px] font-semibold truncate">
          {name}
        </span>
      </div>
      {ownerColour && (
        <span
          className="w-2 h-2 rounded-full flex-shrink-0 border border-black/40"
          style={{ backgroundColor: ownerColour }}
        />
      )}
    </button>
  );
};
