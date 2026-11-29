import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  GameState,
  Player,
  PropertyState,
  Transaction,
  GameSnapshot,
  Effect,
  GameSettings,
  EventCard,
  ActiveDebt,
  FinalResult,
} from '../types/game';
import {
  boardData,
  STARTING_BALANCE,
  GO_SALARY,
  LOCATION_FEE,
  JAIL_FEE,
  MIN_PLAYERS,
  MAX_PLAYERS,
  formatMoney,
  propertiesMap,
} from '../data/boardData';
import {
  calculateRent,
  clampLevel,
  checkColourSetBonus,
  getHouseReminderText,
  getOwnedNeighbours,
  getOwnedPropertiesOnSide,
  getOwnedPropertiesInGroup,
  calculateRankings,
} from '../utils/rules';

interface GameStoreActions {
  // Setup & flow
  startNewGame: (playerInputs: { name: string; colour: string }[]) => void;
  resetGame: () => void;
  updateSettings: (newSettings: Partial<GameSettings>) => void;
  clearHouseReminder: () => void;

  // Snapshot & Undo
  pushUndoSnapshot: () => void;
  undo: () => boolean;

  // Effects queue
  enqueueEffect: (effect: Omit<Effect, 'id'>) => void;
  dequeueEffect: () => Effect | undefined;
  clearEffects: () => void;

  // Transactions & Core Gameplay Actions (Milestones 2, 3, 4)
  creditGoSalary: (playerId: string) => void;
  transferMoney: (fromId: string, toId: string, amount: number) => void;
  buyProperty: (propertyNumber: number, buyerId: string) => void;
  payRent: (propertyNumber: number, payerId: string) => void;
  ownerLanded: (propertyNumber: number) => void;
  payLocationFee: (playerId: string) => void;
  sendToJail: (playerId: string) => void;
  leaveJail: (playerId: string, method: 'pay' | 'free') => void;
  winAuction: (propertyNumber: number, winnerId: string, finalBid: number) => void;
  applyEventCard: (params: {
    card: EventCard;
    drawingPlayerId: string;
    targetPropertyNumber?: number;
    targetPlayerId?: string;
    swapPropertyNumber1?: number;
    swapPropertyNumber2?: number;
  }) => void;

  // Debt & Bankruptcy (Milestone 6)
  startDebt: (debt: ActiveDebt) => void;
  clearDebt: () => void;
  resolveDebt: (surrenderedPropertyNumbers: number[]) => void;
  declareBankruptcy: () => void;

  // Banker Tools
  bankerSetBalance: (playerId: string, newBalance: number) => void;
  bankerSetProperty: (
    propertyNumber: number,
    ownerId: string | null,
    rentLevel: number
  ) => void;
  bankerToggleJail: (playerId: string) => void;

  // History & Logging
  addTransaction: (tx: Omit<Transaction, 'id' | 'time'>) => void;
}

export type GameStore = GameState & GameStoreActions;

const initialProperties: PropertyState[] = boardData.properties.map((p) => ({
  number: p.number,
  ownerId: null,
  rentLevel: 1,
}));

const initialSettings: GameSettings = {
  sound: true,
  haptics: true,
};

const initialState: GameState = {
  status: 'setup',
  players: [],
  properties: initialProperties,
  completedSets: [],
  rentCapRemaining: 0,
  history: [],
  undoStack: [],
  effectQueue: [],
  settings: initialSettings,
};

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      startNewGame: (playerInputs) => {
        if (
          playerInputs.length < MIN_PLAYERS ||
          playerInputs.length > MAX_PLAYERS
        ) {
          throw new Error(
            `Player count must be between ${MIN_PLAYERS} and ${MAX_PLAYERS}`
          );
        }

        const newPlayers: Player[] = playerInputs.map((input, idx) => ({
          id: `player_${idx + 1}`,
          name: input.name.trim() || `Player ${idx + 1}`,
          colour: input.colour,
          balance: STARTING_BALANCE,
          inJail: false,
          bankrupt: false,
        }));

        const freshProperties: PropertyState[] = boardData.properties.map(
          (p) => ({
            number: p.number,
            ownerId: null,
            rentLevel: 1,
          })
        );

        const startTx: Transaction = {
          id: generateId(),
          time: Date.now(),
          kind: 'start',
          description: `Game started with ${newPlayers.length} players. Credited ${formatMoney(STARTING_BALANCE)} to each player.`,
        };

        const startEffect: Effect = {
          id: generateId(),
          type: 'gameStart',
        };

        set({
          status: 'playing',
          players: newPlayers,
          properties: freshProperties,
          completedSets: [],
          rentCapRemaining: 0,
          history: [startTx],
          undoStack: [],
          effectQueue: [startEffect],
          activeDebt: null,
          result: undefined,
        });
      },

      resetGame: () => {
        set({
          status: 'setup',
          players: [],
          properties: boardData.properties.map((p) => ({
            number: p.number,
            ownerId: null,
            rentLevel: 1,
          })),
          completedSets: [],
          rentCapRemaining: 0,
          history: [],
          undoStack: [],
          effectQueue: [],
          activeDebt: null,
          result: undefined,
        });
      },

      updateSettings: (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        }));
      },

      clearHouseReminder: () => {
        set({ houseReminder: null });
      },

      pushUndoSnapshot: () => {
        const state = get();
        const snapshot: GameSnapshot = {
          status: state.status,
          players: JSON.parse(JSON.stringify(state.players)),
          properties: JSON.parse(JSON.stringify(state.properties)),
          completedSets: [...state.completedSets],
          rentCapRemaining: state.rentCapRemaining,
          history: [...state.history],
          settings: { ...state.settings },
          result: state.result ? JSON.parse(JSON.stringify(state.result)) : undefined,
        };

        // Cap undoStack at 50 snapshots
        const updatedStack = [snapshot, ...state.undoStack].slice(0, 50);
        set({ undoStack: updatedStack });
      },

      undo: () => {
        const { undoStack } = get();
        if (undoStack.length === 0) return false;

        const [latestSnapshot, ...remainingStack] = undoStack;
        set({
          status: latestSnapshot.status,
          players: latestSnapshot.players,
          properties: latestSnapshot.properties,
          completedSets: latestSnapshot.completedSets,
          rentCapRemaining: latestSnapshot.rentCapRemaining,
          history: latestSnapshot.history,
          settings: latestSnapshot.settings,
          result: latestSnapshot.result,
          undoStack: remainingStack,
          effectQueue: [], // Undo clears effect queue per GAME_SPEC.md section 5
        });

        // Add undo effect and transaction
        get().addTransaction({
          kind: 'manual',
          description: 'Undo: restored previous game state',
        });

        get().enqueueEffect({
          type: 'undo',
        });

        return true;
      },

      creditGoSalary: (playerId) => {
        const state = get();
        const player = state.players.find((p) => p.id === playerId);
        if (!player) return;

        state.pushUndoSnapshot();

        const updatedPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, balance: p.balance + GO_SALARY } : p
        );

        set({ players: updatedPlayers });

        get().addTransaction({
          kind: 'go',
          description: `${player.name} passed/landed on GO (+${formatMoney(GO_SALARY)})`,
        });

        get().enqueueEffect({
          type: 'go',
          data: { playerId },
        });
      },

      transferMoney: (fromId, toId, amount) => {
        if (amount <= 0 || fromId === toId) return;
        const state = get();

        const fromPlayer = state.players.find((p) => p.id === fromId);
        const toPlayer = state.players.find((p) => p.id === toId);

        const fromName = fromId === 'bank' ? 'Bank' : fromPlayer?.name || fromId;
        const toName = toId === 'bank' ? 'Bank' : toPlayer?.name || toId;

        // Debt check
        if (fromId !== 'bank' && fromPlayer && fromPlayer.balance < amount) {
          get().startDebt({
            debtorId: fromId,
            creditorId: toId === 'bank' ? null : toId,
            amountDue: amount,
            reason: `Transfer to ${toName}`,
          });
          return;
        }

        state.pushUndoSnapshot();

        const updatedPlayers = state.players.map((p) => {
          if (p.id === fromId) {
            return { ...p, balance: p.balance - amount };
          }
          if (p.id === toId) {
            return { ...p, balance: p.balance + amount };
          }
          return p;
        });

        set({ players: updatedPlayers });

        get().addTransaction({
          kind: 'manual',
          description: `${fromName} paid ${formatMoney(amount)} to ${toName}`,
        });

        get().enqueueEffect({
          type: 'payCollect',
          data: {
            amount,
            fromId,
            toId,
            description: `${fromName} paid ${toName}`,
          },
        });
      },

      buyProperty: (propertyNumber, buyerId) => {
        const state = get();
        const buyer = state.players.find((p) => p.id === buyerId);
        const propData = propertiesMap.get(propertyNumber);
        const propState = state.properties.find((p) => p.number === propertyNumber);

        if (!buyer || !propData || !propState) return;

        state.pushUndoSnapshot();

        // 1. Deduct purchase price from buyer
        const updatedPlayers = state.players.map((p) =>
          p.id === buyerId ? { ...p, balance: p.balance - propData.price } : p
        );

        // 2. Assign ownership at level 1
        let updatedProperties = state.properties.map((p) =>
          p.number === propertyNumber ? { ...p, ownerId: buyerId, rentLevel: 1 } : p
        );

        get().addTransaction({
          kind: 'buy',
          description: `${buyer.name} bought ${propData.name} for ${formatMoney(propData.price)}`,
        });

        get().enqueueEffect({
          type: 'buy',
          data: {
            propertyNumber,
            buyerId,
            buyerName: buyer.name,
            propertyName: propData.name,
            price: propData.price,
            group: propData.group,
            colour: buyer.colour,
          },
        });

        let reminderText = getHouseReminderText(propData.name, 1);

        // 3. Colour set bonus check
        const bonus = checkColourSetBonus(
          propData.group,
          updatedProperties,
          boardData.colourGroups,
          state.completedSets
        );

        let newCompletedSets = [...state.completedSets];

        if (bonus) {
          newCompletedSets.push(bonus.groupId);
          const groupInfo = boardData.colourGroups.find((g) => g.id === bonus.groupId);
          const groupName = groupInfo ? groupInfo.name : bonus.groupId;

          updatedProperties = updatedProperties.map((p) => {
            if (bonus.propertyNumbers.includes(p.number)) {
              return { ...p, rentLevel: clampLevel(p.rentLevel + bonus.bonusLevels) };
            }
            return p;
          });

          const bonusDesc = bonus.soleOwnerId
            ? `Colour set complete! ${buyer.name} owns all ${groupName} properties (+2 levels)`
            : `Colour set complete! ${groupName} properties shared (+1 level)`;

          get().addTransaction({
            kind: 'colourSetBonus',
            description: bonusDesc,
          });

          get().enqueueEffect({
            type: 'colourSetComplete',
            data: {
              groupId: bonus.groupId,
              groupName,
              bonusLevels: bonus.bonusLevels,
              soleOwnerId: bonus.soleOwnerId,
              propertyNumbers: bonus.propertyNumbers,
            },
          });

          reminderText = `Colour Set Complete! Move ${groupName} houses up +${bonus.bonusLevels} level(s)`;
        }

        set({
          players: updatedPlayers,
          properties: updatedProperties,
          completedSets: newCompletedSets,
          houseReminder: reminderText,
        });
      },
      payRent: (propertyNumber, payerId) => {
        const state = get();
        const payer = state.players.find((p) => p.id === payerId);
        const propData = propertiesMap.get(propertyNumber);
        const propState = state.properties.find((p) => p.number === propertyNumber);

        if (!payer || !propData || !propState || !propState.ownerId) return;

        const owner = state.players.find((p) => p.id === propState.ownerId);
        if (!owner) return;

        // Owner in jail: no rent collected, no level change!
        if (owner.inJail) return;

        state.pushUndoSnapshot();

        // Calculate rent (respecting Rain and Storm rentCapRemaining)
        const rentAmount = calculateRent(
          propData,
          propState.rentLevel,
          state.rentCapRemaining
        );

        // Debt check
        if (payer.balance < rentAmount) {
          get().startDebt({
            debtorId: payerId,
            creditorId: owner.id,
            amountDue: rentAmount,
            reason: `Rent for ${propData.name}`,
          });
          return;
        }

        const newRentCap =
          state.rentCapRemaining > 0 ? state.rentCapRemaining - 1 : 0;

        // Money transfer
        const updatedPlayers = state.players.map((p) => {
          if (p.id === payerId) {
            return { ...p, balance: p.balance - rentAmount };
          }
          if (p.id === owner.id) {
            return { ...p, balance: p.balance + rentAmount };
          }
          return p;
        });

        // Level goes up 1
        const newLevel = clampLevel(propState.rentLevel + 1);
        const updatedProperties = state.properties.map((p) =>
          p.number === propertyNumber ? { ...p, rentLevel: newLevel } : p
        );

        const houseReminder = getHouseReminderText(propData.name, newLevel);

        get().addTransaction({
          kind: 'rent',
          description: `${payer.name} paid ${formatMoney(rentAmount)} rent to ${owner.name} for ${propData.name}. Level rose to ${newLevel}.`,
        });

        get().enqueueEffect({
          type: 'rent',
          data: {
            propertyNumber,
            propertyName: propData.name,
            payerId,
            payerName: payer.name,
            ownerId: owner.id,
            ownerName: owner.name,
            amount: rentAmount,
            oldLevel: propState.rentLevel,
            newLevel,
            group: propData.group,
          },
        });

        set({
          players: updatedPlayers,
          properties: updatedProperties,
          rentCapRemaining: newRentCap,
          houseReminder,
        });
      },

      ownerLanded: (propertyNumber) => {
        const state = get();
        const propData = propertiesMap.get(propertyNumber);
        const propState = state.properties.find((p) => p.number === propertyNumber);

        if (!propData || !propState || !propState.ownerId) return;

        const owner = state.players.find((p) => p.id === propState.ownerId);
        if (!owner) return;

        // Owner in jail: no owner-landing rise
        if (owner.inJail) return;

        state.pushUndoSnapshot();

        const newLevel = clampLevel(propState.rentLevel + 1);
        const updatedProperties = state.properties.map((p) =>
          p.number === propertyNumber ? { ...p, rentLevel: newLevel } : p
        );

        const houseReminder = getHouseReminderText(propData.name, newLevel);

        get().addTransaction({
          kind: 'ownLanding',
          description: `${owner.name} landed on own property ${propData.name}. Level rose to ${newLevel}.`,
        });

        get().enqueueEffect({
          type: 'ownLanding',
          data: {
            propertyNumber,
            propertyName: propData.name,
            ownerId: owner.id,
            ownerName: owner.name,
            oldLevel: propState.rentLevel,
            newLevel,
            group: propData.group,
          },
        });

        set({
          properties: updatedProperties,
          houseReminder,
        });
      },

      payLocationFee: (playerId) => {
        const state = get();
        const player = state.players.find((p) => p.id === playerId);
        if (!player) return;

        if (player.balance < LOCATION_FEE) {
          get().startDebt({
            debtorId: playerId,
            creditorId: null,
            amountDue: LOCATION_FEE,
            reason: 'Location Space Fee',
          });
          return;
        }

        state.pushUndoSnapshot();

        const updatedPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, balance: p.balance - LOCATION_FEE } : p
        );

        get().addTransaction({
          kind: 'location',
          description: `${player.name} paid ${formatMoney(LOCATION_FEE)} location fee`,
        });

        get().enqueueEffect({
          type: 'location',
          data: { playerId, playerName: player.name },
        });

        set({
          players: updatedPlayers,
        });
      },

      sendToJail: (playerId) => {
        const state = get();
        const player = state.players.find((p) => p.id === playerId);
        if (!player) return;

        state.pushUndoSnapshot();

        const updatedPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, inJail: true } : p
        );

        get().addTransaction({
          kind: 'jailIn',
          description: `${player.name} went to jail`,
        });

        get().enqueueEffect({
          type: 'jailIn',
          data: { playerId, playerName: player.name },
        });

        set({ players: updatedPlayers });
      },

      leaveJail: (playerId, method) => {
        const state = get();
        const player = state.players.find((p) => p.id === playerId);
        if (!player) return;

        if (method === 'pay' && player.balance < JAIL_FEE) {
          get().startDebt({
            debtorId: playerId,
            creditorId: null,
            amountDue: JAIL_FEE,
            reason: 'Jail Bail Fee',
          });
          return;
        }

        state.pushUndoSnapshot();

        const fee = method === 'pay' ? JAIL_FEE : 0;
        const updatedPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, inJail: false, balance: p.balance - fee } : p
        );

        const description =
          method === 'pay'
            ? `${player.name} paid ${formatMoney(JAIL_FEE)} to leave jail`
            : `${player.name} left jail free (rolled a double)`;

        get().addTransaction({
          kind: method === 'pay' ? 'jailPay' : 'jailFree',
          description,
        });

        get().enqueueEffect({
          type: 'jailOut',
          data: { playerId, playerName: player.name, method },
        });

        set({ players: updatedPlayers });
      },

      winAuction: (propertyNumber, winnerId, finalBid) => {
        const state = get();
        const winner = state.players.find((p) => p.id === winnerId);
        const propData = propertiesMap.get(propertyNumber);
        const propState = state.properties.find((p) => p.number === propertyNumber);

        if (!winner || !propData || !propState) return;

        state.pushUndoSnapshot();

        const updatedPlayers = state.players.map((p) =>
          p.id === winnerId ? { ...p, balance: p.balance - finalBid } : p
        );

        let updatedProperties = state.properties.map((p) =>
          p.number === propertyNumber
            ? { ...p, ownerId: winnerId, rentLevel: 1 }
            : p
        );

        get().addTransaction({
          kind: 'auction',
          description: `${winner.name} won auction for ${propData.name} for ${formatMoney(finalBid)}`,
        });

        get().enqueueEffect({
          type: 'buy',
          data: {
            propertyNumber,
            propertyName: propData.name,
            buyerId: winnerId,
            buyerName: winner.name,
            price: finalBid,
            group: propData.group,
          },
        });

        // Colour set bonus check
        const bonus = checkColourSetBonus(
          propData.group,
          updatedProperties,
          boardData.colourGroups,
          state.completedSets
        );

        let newCompletedSets = [...state.completedSets];
        let reminderText: string | null = null;

        if (bonus) {
          newCompletedSets.push(bonus.groupId);
          const groupInfo = boardData.colourGroups.find((g) => g.id === bonus.groupId);
          const groupName = groupInfo ? groupInfo.name : bonus.groupId;

          updatedProperties = updatedProperties.map((p) => {
            if (bonus.propertyNumbers.includes(p.number)) {
              return { ...p, rentLevel: clampLevel(p.rentLevel + bonus.bonusLevels) };
            }
            return p;
          });

          const bonusDesc = bonus.soleOwnerId
            ? `Colour set complete! ${winner.name} owns all ${groupName} properties (+2 levels)`
            : `Colour set complete! ${groupName} properties shared (+1 level)`;

          get().addTransaction({
            kind: 'colourSetBonus',
            description: bonusDesc,
          });

          get().enqueueEffect({
            type: 'colourSetComplete',
            data: {
              groupId: bonus.groupId,
              groupName,
              bonusLevels: bonus.bonusLevels,
              soleOwnerId: bonus.soleOwnerId,
              propertyNumbers: bonus.propertyNumbers,
            },
          });

          reminderText = `Colour Set Complete! Move ${groupName} houses up +${bonus.bonusLevels} level(s)`;
        }

        set({
          players: updatedPlayers,
          properties: updatedProperties,
          completedSets: newCompletedSets,
          houseReminder: reminderText,
        });
      },

      applyEventCard: ({
        card,
        drawingPlayerId,
        targetPropertyNumber,
        targetPlayerId,
        swapPropertyNumber1,
        swapPropertyNumber2,
      }) => {
        const state = get();
        const drawingPlayer = state.players.find((p) => p.id === drawingPlayerId);
        if (!drawingPlayer) return;

        state.pushUndoSnapshot();

        const effect = card.effect;
        let updatedPlayers = [...state.players];
        let updatedProperties = [...state.properties];
        let newCompletedSets = [...state.completedSets];
        let houseReminder: string | null = null;
        const affectedArrows: {
          number: number;
          name: string;
          oldLevel: number;
          newLevel: number;
          delta: number;
        }[] = [];

        switch (effect.type) {
          case 'rentLevelChange': {
            if (!targetPropertyNumber) return;
            const chosenPropData = propertiesMap.get(targetPropertyNumber);
            if (!chosenPropData) return;

            let targetNumbers: number[] = [];
            if (effect.target === 'side') {
              const ownedOnSide = getOwnedPropertiesOnSide(
                chosenPropData.side,
                state.properties,
                propertiesMap
              );
              targetNumbers = ownedOnSide.map((p) => p.number);
            } else {
              const ownedInGroup = getOwnedPropertiesInGroup(
                chosenPropData.group,
                state.properties,
                boardData.colourGroups
              );
              targetNumbers = ownedInGroup.map((p) => p.number);
            }

            updatedProperties = updatedProperties.map((p) => {
              if (targetNumbers.includes(p.number) && p.ownerId !== null) {
                const oldLevel = p.rentLevel;
                const newLevel = clampLevel(oldLevel + effect.amount);
                const propData = propertiesMap.get(p.number);
                affectedArrows.push({
                  number: p.number,
                  name: propData ? propData.name : `#${p.number}`,
                  oldLevel,
                  newLevel,
                  delta: newLevel - oldLevel,
                });
                return { ...p, rentLevel: newLevel };
              }
              return p;
            });

            if (affectedArrows.length > 0) {
              const first = affectedArrows[0];
              houseReminder = getHouseReminderText(first.name, first.newLevel);
            }

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": ${card.text}`,
            });

            get().enqueueEffect({
              type: 'eventCard',
              data: {
                card,
                drawingPlayerName: drawingPlayer.name,
                affectedArrows,
              },
            });
            break;
          }

          case 'rentLevelSelfAndNeighbours': {
            if (!targetPropertyNumber) return;
            const chosenProp = state.properties.find((p) => p.number === targetPropertyNumber);
            if (!chosenProp || chosenProp.ownerId === null) return;

            const ownedNeighbours = getOwnedNeighbours(targetPropertyNumber, state.properties);
            const neighbourNumbers = ownedNeighbours.map((n) => n.number);

            updatedProperties = updatedProperties.map((p) => {
              if (p.number === targetPropertyNumber) {
                const oldLevel = p.rentLevel;
                const newLevel = clampLevel(oldLevel + effect.selfAmount);
                const propData = propertiesMap.get(p.number);
                affectedArrows.push({
                  number: p.number,
                  name: propData ? propData.name : `#${p.number}`,
                  oldLevel,
                  newLevel,
                  delta: newLevel - oldLevel,
                });
                return { ...p, rentLevel: newLevel };
              }
              if (neighbourNumbers.includes(p.number) && p.ownerId !== null) {
                const oldLevel = p.rentLevel;
                const newLevel = clampLevel(oldLevel + effect.neighbourAmount);
                const propData = propertiesMap.get(p.number);
                affectedArrows.push({
                  number: p.number,
                  name: propData ? propData.name : `#${p.number}`,
                  oldLevel,
                  newLevel,
                  delta: newLevel - oldLevel,
                });
                return { ...p, rentLevel: newLevel };
              }
              return p;
            });

            if (affectedArrows.length > 0) {
              const first = affectedArrows[0];
              houseReminder = getHouseReminderText(first.name, first.newLevel);
            }

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": ${card.text}`,
            });

            get().enqueueEffect({
              type: 'eventCard',
              data: {
                card,
                drawingPlayerName: drawingPlayer.name,
                affectedArrows,
              },
            });
            break;
          }

          case 'setRentLevel': {
            if (!targetPropertyNumber) return;
            const targetPropData = propertiesMap.get(targetPropertyNumber);

            updatedProperties = updatedProperties.map((p) => {
              if (p.number === targetPropertyNumber && p.ownerId !== null) {
                const oldLevel = p.rentLevel;
                const newLevel = clampLevel(effect.level);
                affectedArrows.push({
                  number: p.number,
                  name: targetPropData ? targetPropData.name : `#${p.number}`,
                  oldLevel,
                  newLevel,
                  delta: newLevel - oldLevel,
                });
                return { ...p, rentLevel: newLevel };
              }
              return p;
            });

            if (targetPropData) {
              houseReminder = getHouseReminderText(targetPropData.name, effect.level);
            }

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": ${card.text}`,
            });

            get().enqueueEffect({
              type: 'eventCard',
              data: {
                card,
                drawingPlayerName: drawingPlayer.name,
                affectedArrows,
              },
            });
            break;
          }

          case 'bothCollect': {
            if (!targetPlayerId) return;
            const targetPlayer = state.players.find((p) => p.id === targetPlayerId);
            if (!targetPlayer) return;

            updatedPlayers = updatedPlayers.map((p) => {
              if (p.id === drawingPlayerId) return { ...p, balance: p.balance + effect.amount };
              if (p.id === targetPlayerId) return { ...p, balance: p.balance + effect.amount };
              return p;
            });

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": ${drawingPlayer.name} & ${targetPlayer.name} each collected ${formatMoney(effect.amount)} from the Bank`,
            });

            get().enqueueEffect({
              type: 'eventCard',
              data: {
                card,
                drawingPlayerName: drawingPlayer.name,
                targetPlayerName: targetPlayer.name,
                amount: effect.amount,
              },
            });
            break;
          }

          case 'sendOtherToJail': {
            if (!targetPlayerId) return;
            const targetPlayer = state.players.find((p) => p.id === targetPlayerId);
            if (!targetPlayer) return;

            updatedPlayers = updatedPlayers.map((p) =>
              p.id === targetPlayerId ? { ...p, inJail: true } : p
            );

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": Sent ${targetPlayer.name} to Jail!`,
            });

            get().enqueueEffect({
              type: 'jailIn',
              data: { playerId: targetPlayer.id, playerName: targetPlayer.name },
            });
            break;
          }

          case 'payBankPerProperty': {
            const ownedCount = state.properties.filter((p) => p.ownerId === drawingPlayerId).length;
            const totalTax = effect.amount * ownedCount;

            if (drawingPlayer.balance < totalTax) {
              get().startDebt({
                debtorId: drawingPlayerId,
                creditorId: null,
                amountDue: totalTax,
                reason: 'Highway Tax',
              });
              return;
            }

            updatedPlayers = updatedPlayers.map((p) =>
              p.id === drawingPlayerId ? { ...p, balance: p.balance - totalTax } : p
            );

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": Paid ${formatMoney(totalTax)} Highway Tax (${ownedCount} properties × ${formatMoney(effect.amount)}) to the Bank`,
            });

            get().enqueueEffect({
              type: 'eventCard',
              data: {
                card,
                drawingPlayerName: drawingPlayer.name,
                totalTax,
                ownedCount,
              },
            });
            break;
          }

          case 'rentCapLevel1': {
            set({ rentCapRemaining: effect.payments });

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": Rain and Storm active for next ${effect.payments} rent payments (Level 1 rent)`,
            });

            get().enqueueEffect({
              type: 'rainAndStorm',
              data: { payments: effect.payments },
            });
            break;
          }

          case 'swapProperties': {
            if (!targetPlayerId || !swapPropertyNumber1 || !swapPropertyNumber2) return;
            const targetPlayer = state.players.find((p) => p.id === targetPlayerId);
            const prop1Data = propertiesMap.get(swapPropertyNumber1);
            const prop2Data = propertiesMap.get(swapPropertyNumber2);

            if (!targetPlayer || !prop1Data || !prop2Data) return;

            updatedProperties = updatedProperties.map((p) => {
              if (p.number === swapPropertyNumber1) return { ...p, ownerId: targetPlayerId };
              if (p.number === swapPropertyNumber2) return { ...p, ownerId: drawingPlayerId };
              return p;
            });

            // Remind players to swap real deed cards
            houseReminder = `Swap the real deed cards for ${prop1Data.name} and ${prop2Data.name}!`;

            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} and ${targetPlayer.name} swapped ${prop1Data.name} & ${prop2Data.name}`,
            });

            get().enqueueEffect({
              type: 'swap',
              data: {
                player1Name: drawingPlayer.name,
                player2Name: targetPlayer.name,
                prop1Name: prop1Data.name,
                prop2Name: prop2Data.name,
              },
            });

            // Colour set checks on both colour groups!
            for (const grp of [prop1Data.group, prop2Data.group]) {
              const bonus = checkColourSetBonus(
                grp,
                updatedProperties,
                boardData.colourGroups,
                newCompletedSets
              );
              if (bonus) {
                newCompletedSets.push(bonus.groupId);
                const groupInfo = boardData.colourGroups.find((g) => g.id === bonus.groupId);
                const groupName = groupInfo ? groupInfo.name : bonus.groupId;

                updatedProperties = updatedProperties.map((p) => {
                  if (bonus.propertyNumbers.includes(p.number)) {
                    return { ...p, rentLevel: clampLevel(p.rentLevel + bonus.bonusLevels) };
                  }
                  return p;
                });

                get().addTransaction({
                  kind: 'colourSetBonus',
                  description: `Colour set complete from property swap! ${groupName} properties (+${bonus.bonusLevels} levels)`,
                });

                get().enqueueEffect({
                  type: 'colourSetComplete',
                  data: {
                    groupId: bonus.groupId,
                    groupName,
                    bonusLevels: bonus.bonusLevels,
                    soleOwnerId: bonus.soleOwnerId,
                    propertyNumbers: bonus.propertyNumbers,
                  },
                });
              }
            }
            break;
          }

          case 'allToFreeParking': {
            get().addTransaction({
              kind: 'event',
              description: `${drawingPlayer.name} drew "${card.title}": Traffic Jam! All players not in jail move to Free Parking (no GO salary).`,
            });

            get().enqueueEffect({
              type: 'eventCard',
              data: {
                card,
                message: "Everyone not in jail, move your token to Free Parking. Don't collect GO.",
              },
            });
            break;
          }

          default:
            break;
        }

        set({
          players: updatedPlayers,
          properties: updatedProperties,
          completedSets: newCompletedSets,
          houseReminder,
        });
      },

      startDebt: (debt) => {
        get().enqueueEffect({
          type: 'debt',
          data: {
            debtorId: debt.debtorId,
            amountDue: debt.amountDue,
            shortAmount: Math.max(
              0,
              debt.amountDue - (get().players.find((p) => p.id === debt.debtorId)?.balance || 0)
            ),
          },
        });
        set({ activeDebt: debt });
      },

      clearDebt: () => {
        set({ activeDebt: null });
      },

      resolveDebt: (surrenderedPropertyNumbers) => {
        const state = get();
        const debt = state.activeDebt;
        if (!debt) return;

        const debtor = state.players.find((p) => p.id === debt.debtorId);
        if (!debtor) return;

        state.pushUndoSnapshot();

        const creditor = debt.creditorId
          ? state.players.find((p) => p.id === debt.creditorId)
          : null;

        const debtorCashUsed = Math.max(0, debtor.balance);
        const remainingDeficit = debt.amountDue - debtorCashUsed;

        // Calculate value of surrendered properties
        let surrenderedValue = 0;
        const surrenderedPropsData: { name: string; number: number }[] = [];
        surrenderedPropertyNumbers.forEach((num) => {
          const data = propertiesMap.get(num);
          if (data) {
            surrenderedValue += data.price;
            surrenderedPropsData.push({ name: data.name, number: num });
          }
        });

        // Change returned to debtor
        const change = Math.max(0, surrenderedValue - remainingDeficit);

        // Update properties
        let updatedProperties = state.properties.map((p) => {
          if (surrenderedPropertyNumbers.includes(p.number)) {
            if (creditor) {
              // Transferred to player: ownership changes, level stays intact!
              return { ...p, ownerId: creditor.id };
            } else {
              // Transferred to bank: becomes unowned, level resets to 1!
              return { ...p, ownerId: null, rentLevel: 1 };
            }
          }
          return p;
        });

        // Update players balances
        const updatedPlayers = state.players.map((p) => {
          if (p.id === debtor.id) {
            return { ...p, balance: change };
          }
          if (creditor && p.id === creditor.id) {
            return { ...p, balance: p.balance + debtorCashUsed };
          }
          return p;
        });

        // Reminders for physical cards
        const propNames = surrenderedPropsData.map((pr) => pr.name).join(', ');
        const reminder = creditor
          ? `Hand over deed cards for ${propNames} to ${creditor.name} (leave houses at current level).`
          : `Return deed cards for ${propNames} to the bank (remove houses).`;

        get().addTransaction({
          kind: 'debt',
          description: `${debtor.name} resolved debt of ${formatMoney(debt.amountDue)} to ${creditor ? creditor.name : 'the Bank'}. Handed over: ${propNames}. Change returned: ${formatMoney(change)}.`,
        });

        // Colour set check if transferred to a player
        let newCompletedSets = [...state.completedSets];
        if (creditor) {
          for (const num of surrenderedPropertyNumbers) {
            const data = propertiesMap.get(num);
            if (data) {
              const bonus = checkColourSetBonus(
                data.group,
                updatedProperties,
                boardData.colourGroups,
                newCompletedSets
              );
              if (bonus) {
                newCompletedSets.push(bonus.groupId);
                const groupInfo = boardData.colourGroups.find((g) => g.id === bonus.groupId);
                const groupName = groupInfo ? groupInfo.name : bonus.groupId;

                updatedProperties = updatedProperties.map((p) => {
                  if (bonus.propertyNumbers.includes(p.number)) {
                    return { ...p, rentLevel: clampLevel(p.rentLevel + bonus.bonusLevels) };
                  }
                  return p;
                });

                get().addTransaction({
                  kind: 'colourSetBonus',
                  description: `Colour set complete from surrendered property! ${groupName} (+${bonus.bonusLevels} levels)`,
                });

                get().enqueueEffect({
                  type: 'colourSetComplete',
                  data: {
                    groupId: bonus.groupId,
                    groupName,
                    bonusLevels: bonus.bonusLevels,
                    soleOwnerId: bonus.soleOwnerId,
                    propertyNumbers: bonus.propertyNumbers,
                  },
                });
              }
            }
          }
        }

        set({
          players: updatedPlayers,
          properties: updatedProperties,
          completedSets: newCompletedSets,
          houseReminder: reminder,
          activeDebt: null,
        });
      },

      declareBankruptcy: () => {
        const state = get();
        const debt = state.activeDebt;
        if (!debt) return;

        const debtor = state.players.find((p) => p.id === debt.debtorId);
        if (!debtor) return;

        state.pushUndoSnapshot();

        const creditor = debt.creditorId
          ? state.players.find((p) => p.id === debt.creditorId)
          : null;

        // Debtor properties
        const debtorOwnedProps = state.properties.filter((p) => p.ownerId === debtor.id);
        const debtorPropNumbers = debtorOwnedProps.map((p) => p.number);

        // Update properties
        let updatedProperties = state.properties.map((p) => {
          if (debtorPropNumbers.includes(p.number)) {
            if (creditor) {
              return { ...p, ownerId: creditor.id };
            } else {
              return { ...p, ownerId: null, rentLevel: 1 };
            }
          }
          return p;
        });

        // Update players
        // Rule: "The game ends the moment one player goes bankrupt.
        // If they owed another player, the bank makes up the unpaid part to that creditor."
        const updatedPlayers = state.players.map((p) => {
          if (p.id === debtor.id) {
            return { ...p, balance: 0, bankrupt: true };
          }
          if (creditor && p.id === creditor.id) {
            // Creditor receives full amount due (debtor cash + bank covers remainder)
            return { ...p, balance: p.balance + debt.amountDue };
          }
          return p;
        });

        get().addTransaction({
          kind: 'bankrupt',
          description: `${debtor.name} went bankrupt trying to pay ${formatMoney(debt.amountDue)} to ${creditor ? creditor.name : 'the Bank'}. Game over!`,
        });

        // Calculate final rankings and winner
        const rankings = calculateRankings(updatedPlayers, updatedProperties, propertiesMap);
        const winner = rankings[0];

        const finalResult: FinalResult = {
          winnerId: winner.playerId,
          rankings: rankings.map((r) => ({
            playerId: r.playerId,
            rank: r.rank,
            wealth: r.wealth,
            cash: r.cash,
            propertiesValue: r.propertiesValue,
          })),
        };

        get().enqueueEffect({
          type: 'bankrupt',
          data: {
            bankruptPlayerName: debtor.name,
            creditorName: creditor ? creditor.name : 'the Bank',
          },
        });

        get().enqueueEffect({
          type: 'winner',
          data: {
            winnerName: winner.name,
            winnerWealth: winner.wealth,
            rankings,
          },
        });

        set({
          status: 'finished',
          players: updatedPlayers,
          properties: updatedProperties,
          result: finalResult,
          activeDebt: null,
        });
      },

      bankerSetBalance: (playerId, newBalance) => {
        const state = get();
        const player = state.players.find((p) => p.id === playerId);
        if (!player) return;

        state.pushUndoSnapshot();

        const updatedPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, balance: newBalance } : p
        );

        set({ players: updatedPlayers });

        get().addTransaction({
          kind: 'manual',
          description: `Banker: adjusted ${player.name}'s balance to ${formatMoney(newBalance)}`,
        });
      },

      bankerSetProperty: (propertyNumber, ownerId, rentLevel) => {
        const state = get();
        const prop = state.properties.find((p) => p.number === propertyNumber);
        if (!prop) return;

        state.pushUndoSnapshot();

        const updatedProperties = state.properties.map((p) =>
          p.number === propertyNumber
            ? { ...p, ownerId, rentLevel: Math.max(1, Math.min(5, rentLevel)) }
            : p
        );

        set({ properties: updatedProperties });

        const owner = state.players.find((p) => p.id === ownerId);
        const ownerName = owner ? owner.name : 'Bank (unowned)';

        get().addTransaction({
          kind: 'manual',
          description: `Banker: updated Property #${propertyNumber} owner to ${ownerName}, level ${rentLevel}`,
        });
      },

      bankerToggleJail: (playerId) => {
        const state = get();
        const player = state.players.find((p) => p.id === playerId);
        if (!player) return;

        state.pushUndoSnapshot();

        const newJailState = !player.inJail;
        const updatedPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, inJail: newJailState } : p
        );

        set({ players: updatedPlayers });

        get().addTransaction({
          kind: 'manual',
          description: `Banker: toggled ${player.name} jail status to ${newJailState ? 'In Jail' : 'Free'}`,
        });

        get().enqueueEffect({
          type: newJailState ? 'jailIn' : 'jailOut',
          data: { playerId },
        });
      },

      enqueueEffect: (effect) => {
        set((state) => ({
          effectQueue: [...state.effectQueue, { ...effect, id: generateId() }],
        }));
      },

      dequeueEffect: () => {
        const { effectQueue } = get();
        if (effectQueue.length === 0) return undefined;
        const [next, ...rest] = effectQueue;
        set({ effectQueue: rest });
        return next;
      },

      clearEffects: () => {
        set({ effectQueue: [] });
      },

      addTransaction: (tx) => {
        const fullTx: Transaction = {
          ...tx,
          id: generateId(),
          time: Date.now(),
        };
        set((state) => ({
          history: [fullTx, ...state.history],
        }));
      },
    }),
    {
      name: 'monopoly-ultimate-banking-store',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage;
        }
        // In-memory fallback for non-browser/test environments
        const memStore: Record<string, string> = {};
        return {
          getItem: (name: string) => memStore[name] ?? null,
          setItem: (name: string, value: string) => {
            memStore[name] = value;
          },
          removeItem: (name: string) => {
            delete memStore[name];
          },
        };
      }),
      partialize: (state) => ({
        status: state.status,
        players: state.players,
        properties: state.properties,
        completedSets: state.completedSets,
        rentCapRemaining: state.rentCapRemaining,
        history: state.history,
        undoStack: state.undoStack,
        settings: state.settings,
        result: state.result,
      }),
    }
  )
);
