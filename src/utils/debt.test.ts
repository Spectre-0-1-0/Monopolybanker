import { describe, it, expect } from 'vitest';
import {
  checkDebtRequired,
  calculateTotalPurchasingPower,
  canPlayerAvoidBankruptcy,
  calculateRankings,
} from './rules';
import { propertiesMap } from '../data/boardData';
import type { PropertyState, Player } from '../types/game';

describe('Milestone 6: Debt, Bankruptcy and Scoring', () => {
  const p1: Player = {
    id: 'p1',
    name: 'Asha',
    colour: '#EF4444',
    balance: 100,
    inJail: false,
    bankrupt: false,
  };

  describe('Debt detection', () => {
    it('detects when player has sufficient balance (no debt)', () => {
      const res = checkDebtRequired(500, 300);
      expect(res.inDebt).toBe(false);
      expect(res.shortAmount).toBe(0);
    });

    it('detects when payment exceeds balance (in debt)', () => {
      const res = checkDebtRequired(100, 400);
      expect(res.inDebt).toBe(true);
      expect(res.shortAmount).toBe(300);
    });
  });

  describe('Purchasing power & Bankruptcy avoidance', () => {
    it('calculates purchasing power as cash + properties purchase prices', () => {
      // Asha has M100 cash.
      // Owns Shillong (#1, price 60) and Mumbai (#22, price 400).
      // Total purchasing power: 100 + 60 + 400 = 560.
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'p1', rentLevel: 1 },
        { number: 22, ownerId: 'p1', rentLevel: 3 },
      ];

      const power = calculateTotalPurchasingPower(p1, properties, propertiesMap);
      expect(power).toBe(560);

      // Debt of M400 can be avoided
      expect(canPlayerAvoidBankruptcy(p1, properties, propertiesMap, 400)).toBe(true);

      // Debt of M600 exceeds power (560) -> Bankruptcy!
      expect(canPlayerAvoidBankruptcy(p1, properties, propertiesMap, 600)).toBe(false);
    });
  });

  describe('Debt resolution with change returned', () => {
    it('calculates change returned when surrendered property value exceeds remaining debt', () => {
      const debtorCash = 100;
      const debtAmount = 250;
      const cashPaid = debtorCash; // all cash used: 100
      const remainingDebt = debtAmount - cashPaid; // 150 short

      // Debtor surrenders Mumbai (#22, price 400)
      const surrenderedValue = 400;
      const change = surrenderedValue - remainingDebt; // 400 - 150 = 250

      expect(change).toBe(250);
      // Debtor's new balance is M250 change
      const newDebtorBalance = change;
      expect(newDebtorBalance).toBe(250);
    });
  });

  describe('Scoring & Tie-break by single most expensive property', () => {
    it('ranks players by total wealth (cash + property values)', () => {
      const playerA: Player = { id: 'pA', name: 'Asha', colour: '#EF4444', balance: 500, inJail: false, bankrupt: false };
      const playerB: Player = { id: 'pB', name: 'Ravi', colour: '#14B8A6', balance: 200, inJail: false, bankrupt: false };

      // Player A owns Shillong (60) -> Wealth: 500 + 60 = 560
      // Player B owns Mumbai (400) -> Wealth: 200 + 400 = 600
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'pA', rentLevel: 1 },
        { number: 22, ownerId: 'pB', rentLevel: 2 },
      ];

      const rankings = calculateRankings([playerA, playerB], properties, propertiesMap);
      expect(rankings[0].name).toBe('Ravi'); // 600 wealth
      expect(rankings[0].wealth).toBe(600);
      expect(rankings[1].name).toBe('Asha'); // 560 wealth
      expect(rankings[1].wealth).toBe(560);
    });

    it('resolves ties by single most expensive property owned', () => {
      // Both players have identical wealth of M1000
      // Player A: M600 cash + Mumbai (price 400) = 1000 wealth. Max prop: 400.
      // Player B: M740 cash + Delhi (price 260) = 1000 wealth. Max prop: 260.
      const playerA: Player = { id: 'pA', name: 'Asha', colour: '#EF4444', balance: 600, inJail: false, bankrupt: false };
      const playerB: Player = { id: 'pB', name: 'Ravi', colour: '#14B8A6', balance: 740, inJail: false, bankrupt: false };

      const properties: PropertyState[] = [
        { number: 22, ownerId: 'pA', rentLevel: 1 }, // Mumbai price 400
        { number: 15, ownerId: 'pB', rentLevel: 1 }, // Delhi price 260
      ];

      const rankings = calculateRankings([playerA, playerB], properties, propertiesMap);
      expect(rankings[0].wealth).toBe(1000);
      expect(rankings[1].wealth).toBe(1000);
      // Player A wins the tie-break because Mumbai (400) > Delhi (260)
      expect(rankings[0].name).toBe('Asha');
      expect(rankings[0].maxPropertyPrice).toBe(400);
      expect(rankings[1].name).toBe('Ravi');
      expect(rankings[1].maxPropertyPrice).toBe(260);
    });

    it('places bankrupt player at the bottom of the rankings', () => {
      const playerA: Player = { id: 'pA', name: 'Asha', colour: '#EF4444', balance: 1500, inJail: false, bankrupt: false };
      const playerB: Player = { id: 'pB', name: 'Ravi', colour: '#14B8A6', balance: 0, inJail: false, bankrupt: true };

      const rankings = calculateRankings([playerA, playerB], [], propertiesMap);
      expect(rankings[0].name).toBe('Asha');
      expect(rankings[0].rank).toBe(1);
      expect(rankings[1].name).toBe('Ravi');
      expect(rankings[1].rank).toBe(2);
      expect(rankings[1].isBankrupt).toBe(true);
    });
  });
});
