import rawBoardData from './board-data.json';
import type { BoardData, ColourGroup, PropertyData } from '../types/game';

// Typed source of truth from board-data.json
export const boardData = rawBoardData as unknown as BoardData;

export const CURRENCY_SYMBOL = boardData.currencySymbol;
export const STARTING_BALANCE = boardData.startingBalance;
export const GO_SALARY = boardData.goSalary;
export const LOCATION_FEE = boardData.locationFee;
export const JAIL_FEE = boardData.jailFee;
export const AUCTION_BID_STEP = boardData.auctionBidStep;
export const MIN_PLAYERS = boardData.minPlayers;
export const MAX_PLAYERS = boardData.maxPlayers;
export const BOARD_SIZE = boardData.boardSize;

// Map for quick O(1) property lookup by number (1..22)
export const propertiesMap = new Map<number, PropertyData>(
  boardData.properties.map((prop) => [prop.number, prop])
);

// Map for quick colour group lookup
export const colourGroupsMap = new Map<string, ColourGroup>(
  boardData.colourGroups.map((group) => [group.id, group])
);

export function getPropertyByNumber(num: number): PropertyData | undefined {
  return propertiesMap.get(num);
}

export function getColourGroupById(id: string): ColourGroup | undefined {
  return colourGroupsMap.get(id);
}

export function getGroupTextColor(groupId: string): string {
  // White on brown, pink, red, darkblue; near-black on lightblue, orange, yellow, green
  switch (groupId) {
    case 'brown':
    case 'pink':
    case 'red':
    case 'darkblue':
      return '#FFFFFF';
    case 'lightblue':
    case 'orange':
    case 'yellow':
    case 'green':
    default:
      return '#1C2617';
  }
}

export function formatMoney(amount: number): string {
  const absFormatted = Math.abs(amount).toLocaleString('en-US');
  if (amount < 0) {
    return `-${CURRENCY_SYMBOL}${absFormatted}`;
  }
  return `${CURRENCY_SYMBOL}${absFormatted}`;
}

// Preset token colours based on board theme & physical token pieces
export const TOKEN_COLOUR_OPTIONS = [
  { name: 'Red', hex: '#EF4444', border: '#B91C1C' },
  { name: 'Teal', hex: '#14B8A6', border: '#0F766E' },
  { name: 'Gold', hex: '#EAB308', border: '#A16207' },
  { name: 'Blue', hex: '#3B82F6', border: '#1D4ED8' },
  { name: 'Purple', hex: '#A855F7', border: '#7E22CE' },
  { name: 'Orange', hex: '#F97316', border: '#C2410C' },
  { name: 'Silver', hex: '#94A3B8', border: '#475569' },
  { name: 'Lime', hex: '#84CC16', border: '#4D7C0F' },
];
