import type { PropertyData, PropertyState, ColourGroup, Player } from '../types/game';

/**
 * Rent calculation:
 * - Owned properties charge rent at their current level (1..5): rent[level - 1]
 * - If rentCapRemaining > 0 (from Rain and Storm), rent is capped at level 1: rent[0]
 */
export function calculateRent(
  propData: PropertyData,
  currentLevel: number,
  rentCapRemaining: number = 0
): number {
  const clampedLevel = clampLevel(currentLevel);
  if (rentCapRemaining > 0) {
    return propData.rent[0];
  }
  return propData.rent[clampedLevel - 1];
}

/**
 * Rent levels are strictly clamped between 1 and 5 while owned.
 */
export function clampLevel(level: number): number {
  return Math.max(1, Math.min(5, level));
}

export interface ColourSetBonusResult {
  groupId: string;
  soleOwnerId: string | null;
  bonusLevels: 1 | 2;
  propertyNumbers: number[];
}

/**
 * Checks if a colour group was just completed (all properties in the group now have an owner).
 * - Only applies if the group has not already received the bonus (not in completedSets).
 * - One player owns the whole group: every property goes up 2 levels (+2).
 * - Two or more players own it: every property goes up 1 level (+1).
 */
export function checkColourSetBonus(
  groupId: string,
  properties: PropertyState[],
  colourGroups: ColourGroup[],
  completedSets: string[]
): ColourSetBonusResult | null {
  // If this colour set already got its bonus, skip (first time only)
  if (completedSets.includes(groupId)) {
    return null;
  }

  const group = colourGroups.find((g) => g.id === groupId);
  if (!group) return null;

  const groupProperties = properties.filter((p) =>
    group.properties.includes(p.number)
  );

  // Check if ALL properties in the group have an owner
  const allOwned = groupProperties.every((p) => p.ownerId !== null);
  if (!allOwned) {
    return null;
  }

  // Determine if single owner or shared
  const owners = new Set(groupProperties.map((p) => p.ownerId));
  const isSoleOwner = owners.size === 1;
  const soleOwnerId = isSoleOwner ? groupProperties[0].ownerId : null;
  const bonusLevels: 1 | 2 = isSoleOwner ? 2 : 1;

  return {
    groupId,
    soleOwnerId,
    bonusLevels,
    propertyNumbers: group.properties,
  };
}

/**
 * Total wealth = cash balance + purchase prices of properties owned.
 */
export function calculatePlayerWealth(
  player: Player,
  properties: PropertyState[],
  propertiesMap: Map<number, PropertyData>
): number {
  const ownedProps = properties.filter((p) => p.ownerId === player.id);
  const propertyValues = ownedProps.reduce((sum, p) => {
    const data = propertiesMap.get(p.number);
    return sum + (data ? data.price : 0);
  }, 0);

  return player.balance + propertyValues;
}

/**
 * House reminder text after level changes:
 * e.g., "Move the house on Mumbai to level 3"
 */
export function getHouseReminderText(propertyName: string, newLevel: number): string {
  return `Move the house on ${propertyName} to level ${newLevel}`;
}

/**
 * Eligible bidders for an auction:
 * - Every player not in jail and not bankrupt.
 */
export function getEligibleBidders(players: Player[]): Player[] {
  return players.filter((p) => !p.inJail && !p.bankrupt);
}

/**
 * Next bid calculation:
 * - First bid is bidStep (M20).
 * - Subsequent bids increase by bidStep.
 */
export function calculateNextBid(currentBid: number, bidStep: number = 20): number {
  return currentBid === 0 ? bidStep : currentBid + bidStep;
}

/**
 * Checks if a player can place a bid:
 * - Must not be in jail.
 * - Must not be bankrupt.
 * - Must have balance >= nextBid.
 */
export function canPlayerBid(
  player: Player,
  currentBid: number,
  bidStep: number = 20
): boolean {
  if (player.inJail || player.bankrupt) return false;
  const nextBid = calculateNextBid(currentBid, bidStep);
  return player.balance >= nextBid;
}

/**
 * Jail restrictions:
 * - In jail: no rent collected, no owner-landing rises, no auction bids.
 */
export function canOwnerCollectRent(owner: Player | undefined | null): boolean {
  if (!owner) return false;
  return !owner.inJail && !owner.bankrupt;
}

export function canOwnerAdvanceLevel(owner: Player | undefined | null): boolean {
  if (!owner) return false;
  return !owner.inJail && !owner.bankrupt;
}

export function canPayJailFee(player: Player, jailFee: number = 100): boolean {
  return player.balance >= jailFee;
}

/**
 * Property Neighbours Rule:
 * "A property's neighbours are the previous and next property number (wrapping 22 <-> 1),
 * even across a corner or a non-property space. Event changes only apply to owned properties;
 * unowned ones are skipped. A player can be their own neighbour."
 */
export function getNeighbourNumbers(propertyNumber: number): [number, number] {
  const prev = propertyNumber === 1 ? 22 : propertyNumber - 1;
  const next = propertyNumber === 22 ? 1 : propertyNumber + 1;
  return [prev, next];
}

/**
 * Returns owned neighbours of a given property.
 */
export function getOwnedNeighbours(
  propertyNumber: number,
  properties: PropertyState[]
): PropertyState[] {
  const [prevNum, nextNum] = getNeighbourNumbers(propertyNumber);
  return properties.filter(
    (p) => (p.number === prevNum || p.number === nextNum) && p.ownerId !== null
  );
}

/**
 * Returns owned properties on a given board side.
 */
export function getOwnedPropertiesOnSide(
  side: 'bottom' | 'left' | 'top' | 'right',
  properties: PropertyState[],
  propertiesMap: Map<number, PropertyData>
): PropertyState[] {
  return properties.filter((p) => {
    if (p.ownerId === null) return false;
    const data = propertiesMap.get(p.number);
    return data?.side === side;
  });
}

/**
 * Returns owned properties in a colour group.
 */
export function getOwnedPropertiesInGroup(
  groupId: string,
  properties: PropertyState[],
  colourGroups: ColourGroup[]
): PropertyState[] {
  const group = colourGroups.find((g) => g.id === groupId);
  if (!group) return [];
  return properties.filter(
    (p) => group.properties.includes(p.number) && p.ownerId !== null
  );
}

/**
 * Debt & Bankruptcy Helpers
 */

export interface DebtCheckResult {
  inDebt: boolean;
  shortAmount: number;
}

export function checkDebtRequired(debtorBalance: number, amountDue: number): DebtCheckResult {
  if (debtorBalance >= amountDue) {
    return { inDebt: false, shortAmount: 0 };
  }
  return { inDebt: true, shortAmount: amountDue - debtorBalance };
}

export function calculateTotalPurchasingPower(
  player: Player,
  properties: PropertyState[],
  propertiesMap: Map<number, PropertyData>
): number {
  const ownedProps = properties.filter((p) => p.ownerId === player.id);
  const propertyValues = ownedProps.reduce((sum, p) => {
    const data = propertiesMap.get(p.number);
    return sum + (data ? data.price : 0);
  }, 0);
  return Math.max(0, player.balance) + propertyValues;
}

export function canPlayerAvoidBankruptcy(
  player: Player,
  properties: PropertyState[],
  propertiesMap: Map<number, PropertyData>,
  amountDue: number
): boolean {
  return calculateTotalPurchasingPower(player, properties, propertiesMap) >= amountDue;
}

export interface PlayerRanking {
  playerId: string;
  name: string;
  colour: string;
  rank: number;
  wealth: number;
  cash: number;
  propertiesValue: number;
  maxPropertyPrice: number;
  isBankrupt: boolean;
}

export function calculateRankings(
  players: Player[],
  properties: PropertyState[],
  propertiesMap: Map<number, PropertyData>
): PlayerRanking[] {
  const rankingsData = players.map((p) => {
    const owned = properties.filter((pr) => pr.ownerId === p.id);
    let propertiesValue = 0;
    let maxPropertyPrice = 0;

    owned.forEach((pr) => {
      const data = propertiesMap.get(pr.number);
      if (data) {
        propertiesValue += data.price;
        if (data.price > maxPropertyPrice) {
          maxPropertyPrice = data.price;
        }
      }
    });

    const cash = Math.max(0, p.balance);
    const wealth = p.bankrupt ? 0 : cash + propertiesValue;

    return {
      playerId: p.id,
      name: p.name,
      colour: p.colour,
      rank: 1,
      wealth,
      cash,
      propertiesValue,
      maxPropertyPrice,
      isBankrupt: p.bankrupt,
    };
  });

  // Sort by:
  // 1. Not bankrupt first
  // 2. Wealth descending
  // 3. Tie-break: maxPropertyPrice descending
  rankingsData.sort((a, b) => {
    if (a.isBankrupt && !b.isBankrupt) return 1;
    if (!a.isBankrupt && b.isBankrupt) return -1;
    if (b.wealth !== a.wealth) return b.wealth - a.wealth;
    return b.maxPropertyPrice - a.maxPropertyPrice;
  });

  // Assign ranks
  rankingsData.forEach((item, index) => {
    item.rank = index + 1;
  });

  return rankingsData;
}

export interface PropertyPadState {
  buffer: string;
  selectedNumber: number | null;
}

/**
 * Property number pad input rule:
 * - Typing appends a digit.
 * - "0" alone is ignored.
 * - If result would be > 2 digits or > 22, start over with the new digit.
 */
export function applyPropertyDigit(
  currentBuffer: string,
  digit: string
): PropertyPadState {
  if (currentBuffer === '' && digit === '0') {
    return { buffer: '', selectedNumber: null };
  }

  const candidate = currentBuffer + digit;
  const candidateNum = parseInt(candidate, 10);

  if (candidate.length > 2 || candidateNum > 22) {
    if (digit === '0') {
      return { buffer: '', selectedNumber: null };
    }
    return { buffer: digit, selectedNumber: parseInt(digit, 10) };
  }

  return { buffer: candidate, selectedNumber: candidateNum };
}

export type PropertyActionKind =
  | 'none'
  | 'buy'
  | 'levelUp'
  | 'maxLevel'
  | 'payRent'
  | 'ownerInJail'
  | 'nothingHappens';

export interface PropertyActionDecision {
  kind: PropertyActionKind;
  primaryLabel: string;
  primaryDisabled: boolean;
  secondaryLabel: string;
  rentAmount: number;
}

/**
 * Resolves the exact primary and secondary action bar buttons per Section 4.
 */
export function resolvePropertyAction(params: {
  propData?: PropertyData;
  propState?: PropertyState;
  activePlayer?: Player;
  owner?: Player;
  mode: 'normal' | 'location' | 'eventMove';
  rentCapRemaining: number;
  currencySymbol?: string;
}): PropertyActionDecision {
  const {
    propData,
    propState,
    activePlayer,
    owner,
    mode,
    rentCapRemaining,
    currencySymbol = 'M',
  } = params;

  if (!propData || !propState) {
    return {
      kind: 'none',
      primaryLabel: 'PICK A PROPERTY',
      primaryDisabled: true,
      secondaryLabel: 'BACK',
      rentAmount: 0,
    };
  }

  if (!owner) {
    return {
      kind: 'buy',
      primaryLabel: `BUY FOR ${currencySymbol}${propData.price}`,
      primaryDisabled: false,
      secondaryLabel: 'AUCTION',
      rentAmount: 0,
    };
  }

  if (activePlayer && owner.id === activePlayer.id) {
    if (propState.rentLevel >= 5) {
      return {
        kind: 'maxLevel',
        primaryLabel: 'AT MAX LEVEL',
        primaryDisabled: true,
        secondaryLabel: 'CANCEL',
        rentAmount: 0,
      };
    }
    return {
      kind: 'levelUp',
      primaryLabel: `LEVEL UP ${propState.rentLevel} ▸ ${propState.rentLevel + 1}`,
      primaryDisabled: false,
      secondaryLabel: 'CANCEL',
      rentAmount: 0,
    };
  }

  if (mode === 'location' || mode === 'eventMove') {
    return {
      kind: 'nothingHappens',
      primaryLabel: 'NOTHING HAPPENS',
      primaryDisabled: false,
      secondaryLabel: 'BACK',
      rentAmount: 0,
    };
  }

  if (owner.inJail) {
    return {
      kind: 'ownerInJail',
      primaryLabel: 'NO RENT',
      primaryDisabled: true,
      secondaryLabel: 'BACK',
      rentAmount: 0,
    };
  }

  const rentAmount = calculateRent(propData, propState.rentLevel, rentCapRemaining);
  return {
    kind: 'payRent',
    primaryLabel: `PAY ${currencySymbol}${rentAmount} TO ${owner.name}`,
    primaryDisabled: false,
    secondaryLabel: 'JUST LOOKING',
    rentAmount,
  };
}





