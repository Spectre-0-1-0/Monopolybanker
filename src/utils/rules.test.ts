import { describe, it, expect } from 'vitest';
import {
  calculateRent,
  clampLevel,
  checkColourSetBonus,
  calculatePlayerWealth,
  getHouseReminderText,
  getEligibleBidders,
  calculateNextBid,
  canPlayerBid,
  canOwnerCollectRent,
  canOwnerAdvanceLevel,
  canPayJailFee,
} from './rules';
import { boardData, propertiesMap } from '../data/boardData';
import type { PropertyState, Player } from '../types/game';

describe('Monopoly Game Rules Engine', () => {
  const mumbai = boardData.properties.find((p) => p.name === 'Mumbai')!;
  const shillong = boardData.properties.find((p) => p.name === 'Shillong')!;

  describe('calculateRent', () => {
    it('calculates exact rent for Mumbai across all levels 1 to 5', () => {
      // Mumbai rent: [300, 400, 560, 810, 1600]
      expect(calculateRent(mumbai, 1)).toBe(300);
      expect(calculateRent(mumbai, 2)).toBe(400);
      expect(calculateRent(mumbai, 3)).toBe(560);
      expect(calculateRent(mumbai, 4)).toBe(810);
      expect(calculateRent(mumbai, 5)).toBe(1600);
    });

    it('calculates exact rent for Shillong across all levels 1 to 5', () => {
      // Shillong rent: [70, 130, 220, 370, 750]
      expect(calculateRent(shillong, 1)).toBe(70);
      expect(calculateRent(shillong, 2)).toBe(130);
      expect(calculateRent(shillong, 3)).toBe(220);
      expect(calculateRent(shillong, 4)).toBe(370);
      expect(calculateRent(shillong, 5)).toBe(750);
    });

    it('caps rent at level 1 when rentCapRemaining > 0 (Rain and Storm)', () => {
      // Even if current level is 4 or 5, rent must be level 1 (300)
      expect(calculateRent(mumbai, 4, 2)).toBe(300);
      expect(calculateRent(mumbai, 5, 1)).toBe(300);
      expect(calculateRent(shillong, 3, 1)).toBe(70);
    });

    it('clamps levels outside 1-5 safely', () => {
      expect(calculateRent(mumbai, 0)).toBe(300);
      expect(calculateRent(mumbai, 10)).toBe(1600);
    });
  });

  describe('clampLevel', () => {
    it('clamps levels strictly between 1 and 5', () => {
      expect(clampLevel(1)).toBe(1);
      expect(clampLevel(3)).toBe(3);
      expect(clampLevel(5)).toBe(5);
      expect(clampLevel(0)).toBe(1);
      expect(clampLevel(-2)).toBe(1);
      expect(clampLevel(6)).toBe(5);
      expect(clampLevel(99)).toBe(5);
    });
  });

  describe('checkColourSetBonus', () => {
    it('returns +2 levels when a single owner completes the colour group', () => {
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'player_1', rentLevel: 1 },
        { number: 2, ownerId: 'player_1', rentLevel: 1 },
      ];

      const result = checkColourSetBonus(
        'brown',
        properties,
        boardData.colourGroups,
        []
      );

      expect(result).not.toBeNull();
      expect(result?.soleOwnerId).toBe('player_1');
      expect(result?.bonusLevels).toBe(2);
      expect(result?.propertyNumbers).toEqual([1, 2]);
    });

    it('returns +1 level when multiple players share ownership of the group', () => {
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'player_1', rentLevel: 1 },
        { number: 2, ownerId: 'player_2', rentLevel: 1 },
      ];

      const result = checkColourSetBonus(
        'brown',
        properties,
        boardData.colourGroups,
        []
      );

      expect(result).not.toBeNull();
      expect(result?.soleOwnerId).toBeNull();
      expect(result?.bonusLevels).toBe(1);
    });

    it('returns null if any property in the group is unowned', () => {
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'player_1', rentLevel: 1 },
        { number: 2, ownerId: null, rentLevel: 1 },
      ];

      const result = checkColourSetBonus(
        'brown',
        properties,
        boardData.colourGroups,
        []
      );

      expect(result).toBeNull();
    });

    it('returns null if the group is already in completedSets (first time only)', () => {
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'player_1', rentLevel: 1 },
        { number: 2, ownerId: 'player_1', rentLevel: 1 },
      ];

      const result = checkColourSetBonus(
        'brown',
        properties,
        boardData.colourGroups,
        ['brown'] // Already received bonus
      );

      expect(result).toBeNull();
    });
  });

  describe('calculatePlayerWealth', () => {
    it('sums cash balance and board prices of owned properties', () => {
      const player: Player = {
        id: 'p1',
        name: 'Asha',
        colour: '#EF4444',
        balance: 1200,
        inJail: false,
        bankrupt: false,
      };

      // Owns Shillong (price 60) and Mumbai (price 400)
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'p1', rentLevel: 2 },
        { number: 22, ownerId: 'p1', rentLevel: 3 },
        { number: 2, ownerId: 'p2', rentLevel: 1 },
      ];

      const wealth = calculatePlayerWealth(player, properties, propertiesMap);
      expect(wealth).toBe(1200 + 60 + 400); // 1660
    });
  });

  describe('getHouseReminderText', () => {
    it('formats correct house reminder text', () => {
      expect(getHouseReminderText('Mumbai', 3)).toBe(
        'Move the house on Mumbai to level 3'
      );
      expect(getHouseReminderText('Kochi', 4)).toBe(
        'Move the house on Kochi to level 4'
      );
    });
  });

  describe('Milestone 4: Auction Logic', () => {
    const players: Player[] = [
      { id: 'p1', name: 'Asha', colour: '#EF4444', balance: 500, inJail: false, bankrupt: false },
      { id: 'p2', name: 'Ravi', colour: '#14B8A6', balance: 15, inJail: false, bankrupt: false },
      { id: 'p3', name: 'Pooja', colour: '#EAB308', balance: 800, inJail: true, bankrupt: false },
      { id: 'p4', name: 'Vikram', colour: '#3B82F6', balance: 0, inJail: false, bankrupt: true },
    ];

    it('filters out players in jail and bankrupt players from eligible bidders', () => {
      const eligible = getEligibleBidders(players);
      expect(eligible.map((p) => p.name)).toEqual(['Asha', 'Ravi']);
      expect(eligible.find((p) => p.name === 'Pooja')).toBeUndefined(); // In Jail
      expect(eligible.find((p) => p.name === 'Vikram')).toBeUndefined(); // Bankrupt
    });

    it('calculates bid step progression correctly (+M20 increments)', () => {
      expect(calculateNextBid(0, 20)).toBe(20);
      expect(calculateNextBid(20, 20)).toBe(40);
      expect(calculateNextBid(40, 20)).toBe(60);
      expect(calculateNextBid(100, 20)).toBe(120);
    });

    it('prevents bidding above player balance', () => {
      // Ravi has M15. First bid is M20. He cannot bid.
      expect(canPlayerBid(players[1], 0, 20)).toBe(false);

      // Asha has M500. First bid is M20. She can bid.
      expect(canPlayerBid(players[0], 0, 20)).toBe(true);

      // At current bid M480, next bid is M500. Asha can bid.
      expect(canPlayerBid(players[0], 480, 20)).toBe(true);

      // At current bid M500, next bid is M520. Asha cannot bid.
      expect(canPlayerBid(players[0], 500, 20)).toBe(false);
    });

    it('prevents jailed or bankrupt players from bidding even with high balance', () => {
      // Pooja has M800 but is in jail
      expect(canPlayerBid(players[2], 0, 20)).toBe(false);
      // Vikram is bankrupt
      expect(canPlayerBid(players[3], 0, 20)).toBe(false);
    });
  });

  describe('Milestone 4: Jail Restrictions', () => {
    const freePlayer: Player = {
      id: 'p1',
      name: 'Asha',
      colour: '#EF4444',
      balance: 1000,
      inJail: false,
      bankrupt: false,
    };

    const jailedPlayer: Player = {
      id: 'p2',
      name: 'Ravi',
      colour: '#14B8A6',
      balance: 500,
      inJail: true,
      bankrupt: false,
    };

    const brokeJailedPlayer: Player = {
      id: 'p3',
      name: 'Pooja',
      colour: '#EAB308',
      balance: 50,
      inJail: true,
      bankrupt: false,
    };

    it('disallows rent collection when owner is in jail', () => {
      expect(canOwnerCollectRent(freePlayer)).toBe(true);
      expect(canOwnerCollectRent(jailedPlayer)).toBe(false);
      expect(canOwnerCollectRent(null)).toBe(false);
    });

    it('disallows owner-landing rent level advancement when owner is in jail', () => {
      expect(canOwnerAdvanceLevel(freePlayer)).toBe(true);
      expect(canOwnerAdvanceLevel(jailedPlayer)).toBe(false);
    });

    it('checks ability to pay jail release fee (M100)', () => {
      expect(canPayJailFee(jailedPlayer, 100)).toBe(true); // M500 balance >= 100
      expect(canPayJailFee(brokeJailedPlayer, 100)).toBe(false); // M50 balance < 100
    });
  });
});
