import { describe, it, expect } from 'vitest';
import { useGameStore } from '../store/gameStore';
import { boardData, propertiesMap } from '../data/boardData';

describe('Milestone 7: End-to-End Random 4-Player Game Simulation', () => {
  it(
    'plays a full randomized 4-player game through all store actions until bankruptcy occurs',
    () => {
    const store = useGameStore.getState();
    store.resetGame();

    store.startNewGame([
      { name: 'Asha', colour: '#EF4444' },
      { name: 'Ravi', colour: '#14B8A6' },
      { name: 'Pooja', colour: '#EAB308' },
      { name: 'Vikram', colour: '#3B82F6' },
    ]);

    let state = useGameStore.getState();
    expect(state.players.length).toBe(4);
    expect(state.status).toBe('playing');

    let turnsCount = 0;
    const MAX_TURNS = 80;

    while (state.status === 'playing' && turnsCount < MAX_TURNS) {
      turnsCount++;
      const activePlayers = state.players.filter((p) => !p.bankrupt);
      if (activePlayers.length < 2) break;

      const randomPlayer = activePlayers[Math.floor(Math.random() * activePlayers.length)];
      const randomPropNumber = Math.floor(Math.random() * 22) + 1; // 1 to 22
      const propState = state.properties.find((p) => p.number === randomPropNumber)!;
      const propData = propertiesMap.get(randomPropNumber)!;

      // Handle any active debt first
      if (state.activeDebt) {
        const debtor = state.players.find((p) => p.id === state.activeDebt!.debtorId)!;
        const debtorProps = state.properties.filter((p) => p.ownerId === debtor.id);
        const debtAmount = state.activeDebt.amountDue;
        const debtorCash = Math.max(0, debtor.balance);
        const needed = debtAmount - debtorCash;

        // Debtor surrenders properties until covered or runs out
        const surrendered: number[] = [];
        let val = 0;
        for (const pr of debtorProps) {
          if (val >= needed) break;
          const prData = propertiesMap.get(pr.number);
          if (prData) {
            surrendered.push(pr.number);
            val += prData.price;
          }
        }

        if (val >= needed) {
          store.resolveDebt(surrendered);
        } else {
          // Out of properties & cash -> Bankruptcy!
          store.declareBankruptcy();
        }

        state = useGameStore.getState();
        if (state.status === 'finished') break;
        continue;
      }

      // Pick an action randomly
      const actionRoll = Math.random();

      if (actionRoll < 0.2) {
        // 1. Pass / Land on GO (+M200)
        store.creditGoSalary(randomPlayer.id);
      } else if (actionRoll < 0.45) {
        // 2. Property Landing
        if (propState.ownerId === null) {
          // Unowned: Buy if can afford, otherwise Auction
          if (randomPlayer.balance >= propData.price && !randomPlayer.inJail) {
            store.buyProperty(randomPropNumber, randomPlayer.id);
          } else {
            // Auction to highest available bidder
            const eligible = state.players.filter((p) => !p.inJail && !p.bankrupt && p.balance >= 20);
            if (eligible.length > 0) {
              const winner = eligible[Math.floor(Math.random() * eligible.length)];
              const winningBid = Math.min(winner.balance, Math.max(20, Math.floor(propData.price * 0.8)));
              store.winAuction(randomPropNumber, winner.id, winningBid);
            }
          }
        } else if (propState.ownerId === randomPlayer.id) {
          // Self landed -> raise level +1
          store.ownerLanded(randomPropNumber);
        } else {
          // Other player's property -> Pay rent
          store.payRent(randomPropNumber, randomPlayer.id);
        }
      } else if (actionRoll < 0.6) {
        // 3. Location space flight
        if (randomPlayer.balance >= 100) {
          store.payLocationFee(randomPlayer.id);
        }
      } else if (actionRoll < 0.75) {
        // 4. Jail flow
        if (randomPlayer.inJail) {
          if (randomPlayer.balance >= 100 && Math.random() < 0.5) {
            store.leaveJail(randomPlayer.id, 'pay');
          } else {
            store.leaveJail(randomPlayer.id, 'free');
          }
        } else if (Math.random() < 0.15) {
          store.sendToJail(randomPlayer.id);
        }
      } else {
        // 5. Draw a random Event Card
        const randomCard = boardData.eventCards[Math.floor(Math.random() * boardData.eventCards.length)];
        const myProps = state.properties.filter((p) => p.ownerId === randomPlayer.id);
        const otherPlayers = state.players.filter((p) => p.id !== randomPlayer.id && !p.bankrupt);

        store.applyEventCard({
          card: randomCard,
          drawingPlayerId: randomPlayer.id,
          targetPropertyNumber: myProps.length > 0 ? myProps[0].number : 1,
          targetPlayerId: otherPlayers.length > 0 ? otherPlayers[0].id : undefined,
          swapPropertyNumber1: myProps.length > 0 ? myProps[0].number : undefined,
          swapPropertyNumber2: 2,
        });
      }

      state = useGameStore.getState();

      // Clear effect queue so it doesn't balloon in memory
      if (state.effectQueue.length > 10) {
        store.clearEffects();
      }
    }

    // If game didn't finish through natural dice rolls within loop, trigger a forced high debt to test final bankruptcy
    if (state.status === 'playing') {
      const victim = state.players[0];
      const creditor = state.players[1];
      store.startDebt({
        debtorId: victim.id,
        creditorId: creditor.id,
        amountDue: 50000, // Exceeds all purchasing power
        reason: 'Final test debt',
      });
      store.declareBankruptcy();
      state = useGameStore.getState();
    }

    // Verify game completed cleanly
    expect(state.status).toBe('finished');
    expect(state.result).toBeDefined();
    expect(state.result?.winnerId).toBeDefined();

    // Verify rankings and balances
    const rankings = state.result!.rankings;
    expect(rankings.length).toBe(4);
    expect(rankings[0].rank).toBe(1);

    // Winner has highest or equal wealth
    expect(rankings[0].wealth).toBeGreaterThanOrEqual(rankings[1].wealth);

    // No balances are NaN
    state.players.forEach((p) => {
      expect(Number.isNaN(p.balance)).toBe(false);
      expect(p.balance).toBeGreaterThanOrEqual(0);
    });

    console.log(`Simulation complete in ${turnsCount} turns! Winner: ${rankings[0].playerId}`);
  }, 25000);
});
