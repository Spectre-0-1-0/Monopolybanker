export type Player = {
  id: string;
  name: string;
  colour: string; // matches their real token
  balance: number;
  inJail: boolean; // set by the Jail button or an Event card
  bankrupt: boolean;
};

export type PropertyState = {
  number: number; // 1..22, matches board-data.json
  ownerId: string | null;
  rentLevel: number; // 1..5 while owned; ignored when unowned
};

export type TransactionKind =
  | 'start'
  | 'go'
  | 'buy'
  | 'rent'
  | 'ownLanding'
  | 'colourSetBonus'
  | 'auction'
  | 'location'
  | 'jailIn'
  | 'jailPay'
  | 'jailFree'
  | 'event'
  | 'debt'
  | 'bankrupt'
  | 'manual';

export type Transaction = {
  id: string;
  time: number;
  kind: TransactionKind;
  description: string; // e.g. "Asha paid M400 rent to Ravi for Mumbai"
};

export type GameSnapshot = {
  status: 'setup' | 'playing' | 'finished';
  players: Player[];
  activePlayerId: string;
  properties: PropertyState[];
  completedSets: string[];
  rentCapRemaining: number;
  history: Transaction[];
  settings: { sound: boolean; haptics: boolean };
  result?: FinalResult;
};

export type Effect = {
  id: string;
  type:
    | 'gameStart'
    | 'go'
    | 'payCollect'
    | 'buy'
    | 'rent'
    | 'ownLanding'
    | 'colourSetComplete'
    | 'auction'
    | 'eventCard'
    | 'rainAndStorm'
    | 'swap'
    | 'location'
    | 'jailIn'
    | 'jailOut'
    | 'debt'
    | 'bankrupt'
    | 'winner'
    | 'undo';
  data?: Record<string, unknown>;
};

export type ActiveDebt = {
  debtorId: string;
  creditorId: string | null; // null = The Bank
  amountDue: number;
  reason: string;
};

export type FinalRanking = {
  playerId: string;
  rank: number;
  wealth: number;
  cash: number;
  propertiesValue: number;
};

export type FinalResult = {
  winnerId: string;
  rankings: FinalRanking[];
};

export type GameSettings = {
  sound: boolean;
  haptics: boolean;
};

export type ActionResult = {
  id: string;
  kind: 'buy' | 'rent' | 'levelUp';
  propertyNumber: number;
  amount: number;
  oldLevel: number;
  newLevel: number;
  payerId?: string;
  ownerId: string;
  rainCapped?: boolean;
  houseReminderText: string;
  deferredEffect?: Omit<Effect, 'id'> | null;
};

export type ToastMessage = {
  id: string;
  text: string;
  canUndo?: boolean;
  tone?: 'normal' | 'error';
};

export type GameState = {
  status: 'setup' | 'playing' | 'finished';
  players: Player[];
  activePlayerId: string;
  properties: PropertyState[];
  completedSets: string[]; // colour group ids that already got the set bonus
  rentCapRemaining: number; // from Rain and Storm
  history: Transaction[];
  undoStack: GameSnapshot[]; // full snapshots before each action, capped at 50
  effectQueue: Effect[]; // effect screens waiting to play (section 5)
  settings: GameSettings;
  houseReminder?: string | null;
  activeDebt?: ActiveDebt | null;
  activeResult?: ActionResult | null;
  toast?: ToastMessage | null;
  result?: FinalResult;
};

/* board-data.json types */

export type BoardSpaceType =
  | 'go'
  | 'property'
  | 'event'
  | 'location'
  | 'jail'
  | 'freeParking'
  | 'goToJail';

export type BoardSpace = {
  pos: number;
  type: BoardSpaceType;
  number?: number;
};

export type ColourGroup = {
  id: string;
  name: string;
  colour: string;
  properties: number[];
};

export type PropertyData = {
  number: number;
  name: string;
  price: number;
  group: string;
  side: 'bottom' | 'left' | 'top' | 'right';
  rent: [number, number, number, number, number];
};

export type EventEffect =
  | { type: 'rentLevelChange'; target: 'side' | 'group'; choose: 'ownProperty' | 'anyProperty'; amount: number }
  | { type: 'rentLevelSelfAndNeighbours'; choose: 'ownProperty'; selfAmount: number; neighbourAmount: number }
  | { type: 'setRentLevel'; choose: 'ownProperty' | 'anyProperty'; level: number }
  | { type: 'moveToAnyProperty' }
  | { type: 'bothCollect'; amount: number }
  | { type: 'sendOtherToJail' }
  | { type: 'payBankPerProperty'; amount: number }
  | { type: 'rentCapLevel1'; payments: number }
  | { type: 'swapProperties' }
  | { type: 'allToFreeParking' };

export type EventIconGroupId = 'up' | 'down' | 'house' | 'money' | 'other';

export type EventIconGroup = {
  id: EventIconGroupId;
  symbol: string;
  label: string;
  tone: 'plus' | 'minus' | 'teal' | 'gold' | 'muted';
};

export type EventCard = {
  id: string;
  title: string;
  text: string;
  iconGroup: EventIconGroupId;
  effect: EventEffect;
};

export type BoardData = {
  currencySymbol: string;
  startingBalance: number;
  goSalary: number;
  locationFee: number;
  jailFee: number;
  auctionBidStep: number;
  minPlayers: number;
  maxPlayers: number;
  boardSize: number;
  spaces: BoardSpace[];
  colourGroups: ColourGroup[];
  properties: PropertyData[];
  eventIconGroups: EventIconGroup[];
  eventCards: EventCard[];
};
