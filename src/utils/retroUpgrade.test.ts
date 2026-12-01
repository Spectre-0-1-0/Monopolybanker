import { describe, it, expect } from 'vitest';
import { applyPropertyDigit, resolvePropertyAction } from './rules';
import { boardData, getGroupTextColor, formatMoney, propertiesMap } from '../data/boardData';
import { useGameStore } from '../store/gameStore';
import type { Player, PropertyState } from '../types/game';

describe('Retro Banking Unit Upgrade', () => {
  describe('Smart Property Number Pad Input', () => {
    it('ignores "0" alone when buffer is empty', () => {
      const res = applyPropertyDigit('', '0');
      expect(res.buffer).toBe('');
      expect(res.selectedNumber).toBeNull();
    });

    it('updates immediately on single and two digits up to 22 (e.g. 2 -> 22)', () => {
      const step1 = applyPropertyDigit('', '2');
      expect(step1).toEqual({ buffer: '2', selectedNumber: 2 });

      const step2 = applyPropertyDigit(step1.buffer, '2');
      expect(step2).toEqual({ buffer: '22', selectedNumber: 22 });
    });

    it('restarts with the new digit if candidate exceeds 22 or 2 digits', () => {
      // Typing "5" after "2" -> 25 (> 22), starts over with "5"
      const res = applyPropertyDigit('2', '5');
      expect(res).toEqual({ buffer: '5', selectedNumber: 5 });

      // Typing "9" after "12" -> 129 (> 2 digits), starts over with "9"
      const res3Digits = applyPropertyDigit('12', '9');
      expect(res3Digits).toEqual({ buffer: '9', selectedNumber: 9 });

      // Typing "0" after "22" -> 220 (> 22), starts over and ignores lone "0"
      const resZeroOverflow = applyPropertyDigit('22', '0');
      expect(resZeroOverflow).toEqual({ buffer: '', selectedNumber: null });
    });
  });

  describe('Event Icon Groups Data Integrity', () => {
    it('contains all 5 eventIconGroups covering all 23 cards accurately', () => {
      expect(boardData.eventIconGroups.length).toBe(5);
      const countByGroup: Record<string, number> = {};
      boardData.eventIconGroups.forEach((g) => {
        countByGroup[g.id] = boardData.eventCards.filter(
          (c) => c.iconGroup === g.id
        ).length;
      });

      expect(countByGroup.up).toBe(7);
      expect(countByGroup.down).toBe(5);
      expect(countByGroup.house).toBe(3);
      expect(countByGroup.money).toBe(3);
      expect(countByGroup.other).toBe(5);
    });
  });

  describe('Group Text Contrast & Formatting', () => {
    it('returns white on dark colour groups and near-black on light colour groups', () => {
      expect(getGroupTextColor('brown')).toBe('#FFFFFF');
      expect(getGroupTextColor('pink')).toBe('#FFFFFF');
      expect(getGroupTextColor('red')).toBe('#FFFFFF');
      expect(getGroupTextColor('darkblue')).toBe('#FFFFFF');

      expect(getGroupTextColor('lightblue')).toBe('#1C2617');
      expect(getGroupTextColor('orange')).toBe('#1C2617');
      expect(getGroupTextColor('yellow')).toBe('#1C2617');
      expect(getGroupTextColor('green')).toBe('#1C2617');
    });

    it('formats currency with commas matching LCD readout (M1,340)', () => {
      expect(formatMoney(1340)).toBe('M1,340');
      expect(formatMoney(400)).toBe('M400');
      expect(formatMoney(-1500)).toBe('-M1,500');
    });
  });

  describe('Active Player Turn Tracking, Location Refund, and Result Screen', () => {
    it('sets first player active on startNewGame and cycles non-bankrupt players with nextTurn', () => {
      const store = useGameStore.getState();
      store.resetGame();
      store.startNewGame([
        { name: 'Asha', colour: '#EF4444' },
        { name: 'Ravi', colour: '#14B8A6' },
        { name: 'Pooja', colour: '#EAB308' },
      ]);

      let s = useGameStore.getState();
      expect(s.activePlayerId).toBe('player_1');

      store.nextTurn();
      s = useGameStore.getState();
      expect(s.activePlayerId).toBe('player_2');

      store.nextTurn();
      s = useGameStore.getState();
      expect(s.activePlayerId).toBe('player_3');

      store.nextTurn();
      s = useGameStore.getState();
      expect(s.activePlayerId).toBe('player_1');

      // Direct switch
      store.setActivePlayer('player_3');
      expect(useGameStore.getState().activePlayerId).toBe('player_3');
    });

    it('refunds M100 automatically when backing out of Location before picking', () => {
      const store = useGameStore.getState();
      store.startNewGame([
        { name: 'Asha', colour: '#EF4444' },
        { name: 'Ravi', colour: '#14B8A6' },
      ]);

      const initialHistoryLen = useGameStore.getState().history.length;
      const paid = store.payLocationFee('player_1');
      expect(paid).toBe(true);
      expect(useGameStore.getState().players[0].balance).toBe(1400);

      store.cancelLocationFee();
      expect(useGameStore.getState().players[0].balance).toBe(1500);
      expect(useGameStore.getState().history.length).toBe(initialHistoryLen);
    });

    it('populates activeResult on buy and plays deferred colour set fanfare after ResultScreen closes', () => {
      const store = useGameStore.getState();
      store.startNewGame([
        { name: 'Asha', colour: '#EF4444' },
        { name: 'Ravi', colour: '#14B8A6' },
      ]);
      store.clearEffects(); // clear gameStart effect

      // Buy #1 Shillong
      store.buyProperty(1, 'player_1');
      let s = useGameStore.getState();
      expect(s.activeResult?.kind).toBe('buy');
      expect(s.activeResult?.propertyNumber).toBe(1);
      expect(s.activeResult?.deferredEffect).toBeNull();
      store.clearResult();

      // Buy #2 Bubaneswar -> completes Brown group!
      store.buyProperty(2, 'player_1');
      s = useGameStore.getState();
      expect(s.activeResult?.kind).toBe('buy');
      expect(s.activeResult?.newLevel).toBe(3); // 1 + 2 bonus
      expect(s.activeResult?.deferredEffect?.type).toBe('colourSetComplete');
      // Effect queue must wait until Result screen is closed!
      expect(s.effectQueue.length).toBe(0);

      // Closing ResultScreen enqueues the deferred colourSetComplete fanfare!
      store.clearResult();
      s = useGameStore.getState();
      expect(s.activeResult).toBeNull();
      expect(s.effectQueue.length).toBe(1);
      expect(s.effectQueue[0].type).toBe('colourSetComplete');
    });

    it('restores activePlayerId when Undoing an action performed by another active player', () => {
      const store = useGameStore.getState();
      store.startNewGame([
        { name: 'Asha', colour: '#EF4444' },
        { name: 'Ravi', colour: '#14B8A6' },
      ]);
      // Switch active player to Ravi
      store.setActivePlayer('player_2');
      store.creditGoSalary('player_2');

      // Switch active player back to Asha, then Undo Ravi's GO salary
      store.setActivePlayer('player_1');
      store.undo();

      const s = useGameStore.getState();
      expect(s.activePlayerId).toBe('player_2');
      expect(s.players[1].balance).toBe(1500);
    });
  });

  describe('Section 4 Property Action Bar Table', () => {
    const mumbai = propertiesMap.get(22)!; // price 400, rent [300, 400, 560, 810, 1600]
    const asha: Player = { id: 'p1', name: 'Asha', colour: '#EF4444', balance: 1500, inJail: false, bankrupt: false };
    const ravi: Player = { id: 'p2', name: 'Ravi', colour: '#14B8A6', balance: 1500, inJail: false, bankrupt: false };
    const raviInJail: Player = { ...ravi, inJail: true };

    it('returns disabled PICK A PROPERTY / BACK when no property is entered', () => {
      const res = resolvePropertyAction({ mode: 'normal', rentCapRemaining: 0 });
      expect(res.kind).toBe('none');
      expect(res.primaryLabel).toBe('PICK A PROPERTY');
      expect(res.primaryDisabled).toBe(true);
      expect(res.secondaryLabel).toBe('BACK');
    });

    it('Row 1 (Unowned): returns BUY FOR M400 / AUCTION in normal and location modes', () => {
      const unowned: PropertyState = { number: 22, ownerId: null, rentLevel: 1 };
      const resNormal = resolvePropertyAction({
        propData: mumbai,
        propState: unowned,
        activePlayer: asha,
        mode: 'normal',
        rentCapRemaining: 0,
      });
      expect(resNormal.kind).toBe('buy');
      expect(resNormal.primaryLabel).toBe('BUY FOR M400');
      expect(resNormal.primaryDisabled).toBe(false);
      expect(resNormal.secondaryLabel).toBe('AUCTION');

      const resLoc = resolvePropertyAction({
        propData: mumbai,
        propState: unowned,
        activePlayer: asha,
        mode: 'location',
        rentCapRemaining: 0,
      });
      expect(resLoc).toEqual(resNormal);
    });

    it('Row 2 (Active player owns it, lvl < 5): returns LEVEL UP 2 ▸ 3 / CANCEL in normal & location modes', () => {
      const ownedByAsha: PropertyState = { number: 22, ownerId: 'p1', rentLevel: 2 };
      const res = resolvePropertyAction({
        propData: mumbai,
        propState: ownedByAsha,
        activePlayer: asha,
        owner: asha,
        mode: 'normal',
        rentCapRemaining: 0,
      });
      expect(res.kind).toBe('levelUp');
      expect(res.primaryLabel).toBe('LEVEL UP 2 ▸ 3');
      expect(res.primaryDisabled).toBe(false);
      expect(res.secondaryLabel).toBe('CANCEL');
    });

    it('Row 3 (Someone else owns it): returns PAY M400 TO Ravi / JUST LOOKING and respects Rain and Storm cap', () => {
      const ownedByRavi: PropertyState = { number: 22, ownerId: 'p2', rentLevel: 2 };
      const res = resolvePropertyAction({
        propData: mumbai,
        propState: ownedByRavi,
        activePlayer: asha,
        owner: ravi,
        mode: 'normal',
        rentCapRemaining: 0,
      });
      expect(res.kind).toBe('payRent');
      expect(res.rentAmount).toBe(400);
      expect(res.primaryLabel).toBe('PAY M400 TO Ravi');
      expect(res.primaryDisabled).toBe(false);
      expect(res.secondaryLabel).toBe('JUST LOOKING');

      const resRain = resolvePropertyAction({
        propData: mumbai,
        propState: ownedByRavi,
        activePlayer: asha,
        owner: ravi,
        mode: 'normal',
        rentCapRemaining: 2,
      });
      expect(resRain.kind).toBe('payRent');
      expect(resRain.rentAmount).toBe(300); // level 1 rent
      expect(resRain.primaryLabel).toBe('PAY M300 TO Ravi');
    });

    it('Row 4 (Owner in jail): returns disabled NO RENT / BACK', () => {
      const ownedByRavi: PropertyState = { number: 22, ownerId: 'p2', rentLevel: 2 };
      const res = resolvePropertyAction({
        propData: mumbai,
        propState: ownedByRavi,
        activePlayer: asha,
        owner: raviInJail,
        mode: 'normal',
        rentCapRemaining: 0,
      });
      expect(res.kind).toBe('ownerInJail');
      expect(res.primaryLabel).toBe('NO RENT');
      expect(res.primaryDisabled).toBe(true);
      expect(res.secondaryLabel).toBe('BACK');
    });

    it('Row 5 (Location mode, someone else owns it): returns NOTHING HAPPENS / BACK', () => {
      const ownedByRavi: PropertyState = { number: 22, ownerId: 'p2', rentLevel: 2 };
      const res = resolvePropertyAction({
        propData: mumbai,
        propState: ownedByRavi,
        activePlayer: asha,
        owner: ravi,
        mode: 'location',
        rentCapRemaining: 0,
      });
      expect(res.kind).toBe('nothingHappens');
      expect(res.primaryLabel).toBe('NOTHING HAPPENS');
      expect(res.primaryDisabled).toBe(false);
      expect(res.secondaryLabel).toBe('BACK');
    });

    it('Row 7 (Level already 5, own): returns disabled AT MAX LEVEL / CANCEL', () => {
      const maxed: PropertyState = { number: 22, ownerId: 'p1', rentLevel: 5 };
      const res = resolvePropertyAction({
        propData: mumbai,
        propState: maxed,
        activePlayer: asha,
        owner: asha,
        mode: 'normal',
        rentCapRemaining: 0,
      });
      expect(res.kind).toBe('maxLevel');
      expect(res.primaryLabel).toBe('AT MAX LEVEL');
      expect(res.primaryDisabled).toBe(true);
      expect(res.secondaryLabel).toBe('CANCEL');
    });
  });
});
