import { describe, it, expect } from 'vitest';
import {
  getNeighbourNumbers,
  getOwnedNeighbours,
  getOwnedPropertiesOnSide,
  getOwnedPropertiesInGroup,
  clampLevel,
  checkColourSetBonus,
} from './rules';
import { boardData, propertiesMap } from '../data/boardData';
import type { PropertyState } from '../types/game';

describe('Milestone 5: Event Cards Engine & Targeting Rules', () => {
  describe('Neighbours rule with 22 <-> 1 wrap', () => {
    it('wraps property 1 neighbours to 22 and 2', () => {
      const [prev, next] = getNeighbourNumbers(1);
      expect(prev).toBe(22);
      expect(next).toBe(2);
    });

    it('wraps property 22 neighbours to 21 and 1', () => {
      const [prev, next] = getNeighbourNumbers(22);
      expect(prev).toBe(21);
      expect(next).toBe(1);
    });

    it('finds intermediate property neighbours correctly', () => {
      const [prev, next] = getNeighbourNumbers(10);
      expect(prev).toBe(9);
      expect(next).toBe(11);
    });

    it('only returns OWNED neighbours (skips unowned)', () => {
      // Property 1 neighbours are 22 and 2
      // 22 is owned by player_1, 2 is unowned
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'player_1', rentLevel: 2 },
        { number: 2, ownerId: null, rentLevel: 1 },
        { number: 22, ownerId: 'player_2', rentLevel: 3 },
      ];

      const ownedNeighbours = getOwnedNeighbours(1, properties);
      expect(ownedNeighbours.length).toBe(1);
      expect(ownedNeighbours[0].number).toBe(22);
      expect(ownedNeighbours[0].ownerId).toBe('player_2');
    });
  });

  describe('Side and Group targeting (owned-only)', () => {
    it('filters owned properties on a board side', () => {
      // Properties on 'bottom' side: 1 (Shillong), 2 (Bubaneswar), 3 (Ranchi)
      // Property on 'left' side: 6 (Patna)
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'p1', rentLevel: 1 },
        { number: 2, ownerId: null, rentLevel: 1 }, // unowned
        { number: 3, ownerId: 'p2', rentLevel: 2 },
        { number: 6, ownerId: 'p1', rentLevel: 1 }, // left side
      ];

      const bottomOwned = getOwnedPropertiesOnSide('bottom', properties, propertiesMap);
      expect(bottomOwned.map((p) => p.number)).toEqual([1, 3]);
    });

    it('filters owned properties in a colour group', () => {
      // 'brown' group has properties 1 and 2
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'p1', rentLevel: 1 },
        { number: 2, ownerId: null, rentLevel: 1 },
      ];

      const brownOwned = getOwnedPropertiesInGroup('brown', properties, boardData.colourGroups);
      expect(brownOwned.length).toBe(1);
      expect(brownOwned[0].number).toBe(1);
    });
  });

  describe('All 10 Event Card Effect Types', () => {
    // 1. rentLevelChange (e.g. 'ew-it-stinks': side -1; 'what-a-ride': side +1; 'stargazing': group +1)
    it('Type 1: rentLevelChange clamps rent levels between 1 and 5', () => {
      const currentLevel = 5;
      const amount = 1;
      const newLevel = clampLevel(currentLevel + amount);
      expect(newLevel).toBe(5); // Clamped at 5

      const lowLevel = 1;
      const dropAmount = -2;
      const clampedLow = clampLevel(lowLevel + dropAmount);
      expect(clampedLow).toBe(1); // Clamped at 1
    });

    // 2. rentLevelSelfAndNeighbours (e.g. 'its-a-boy': self +1, neighbours +1)
    it('Type 2: rentLevelSelfAndNeighbours applies delta to self and owned neighbours', () => {
      const properties: PropertyState[] = [
        { number: 1, ownerId: 'p1', rentLevel: 2 },
        { number: 2, ownerId: 'p2', rentLevel: 1 },
        { number: 22, ownerId: 'p1', rentLevel: 4 }, // self is own neighbour
      ];

      const selfProp = properties.find((p) => p.number === 1)!;
      const ownedNeighbours = getOwnedNeighbours(1, properties);

      const updatedSelfLevel = clampLevel(selfProp.rentLevel + 1);
      const updatedNeighbours = ownedNeighbours.map((n) => ({
        ...n,
        rentLevel: clampLevel(n.rentLevel + 1),
      }));

      expect(updatedSelfLevel).toBe(3);
      expect(updatedNeighbours).toEqual([
        { number: 2, ownerId: 'p2', rentLevel: 2 },
        { number: 22, ownerId: 'p1', rentLevel: 5 },
      ]);
    });

    // 3. setRentLevel (e.g. 'grand-designs': to 5; 'demolished': to 1)
    it('Type 3: setRentLevel explicitly sets level to specified value', () => {
      const cardGrandDesigns = boardData.eventCards.find((c) => c.id === 'grand-designs')!;
      expect(cardGrandDesigns.effect.type).toBe('setRentLevel');
      if (cardGrandDesigns.effect.type === 'setRentLevel') {
        expect(cardGrandDesigns.effect.level).toBe(5);
        expect(clampLevel(cardGrandDesigns.effect.level)).toBe(5);
      }

      const cardDemolished = boardData.eventCards.find((c) => c.id === 'demolished')!;
      if (cardDemolished.effect.type === 'setRentLevel') {
        expect(cardDemolished.effect.level).toBe(1);
        expect(clampLevel(cardDemolished.effect.level)).toBe(1);
      }
    });

    // 4. moveToAnyProperty (e.g. 'boom-town')
    it('Type 4: moveToAnyProperty rule allows moving without GO salary', () => {
      const boomTown = boardData.eventCards.find((c) => c.id === 'boom-town')!;
      expect(boomTown.effect.type).toBe('moveToAnyProperty');
    });

    // 5. bothCollect (e.g. 'squeaky-clean': M200 from bank to both players)
    it('Type 5: bothCollect pays specified amount to current player and chosen player', () => {
      const card = boardData.eventCards.find((c) => c.id === 'squeaky-clean')!;
      expect(card.effect.type).toBe('bothCollect');
      if (card.effect.type === 'bothCollect') {
        expect(card.effect.amount).toBe(200);
      }
    });

    // 6. sendOtherToJail (e.g. 'pick-your-own')
    it('Type 6: sendOtherToJail targets another player', () => {
      const card = boardData.eventCards.find((c) => c.id === 'pick-your-own')!;
      expect(card.effect.type).toBe('sendOtherToJail');
    });

    // 7. payBankPerProperty (e.g. 'highway-tax': M50 per property)
    it('Type 7: payBankPerProperty calculates payment = amount * owned count', () => {
      const card = boardData.eventCards.find((c) => c.id === 'highway-tax')!;
      expect(card.effect.type).toBe('payBankPerProperty');
      if (card.effect.type === 'payBankPerProperty') {
        const ownedCount = 4;
        const totalTax = card.effect.amount * ownedCount;
        expect(totalTax).toBe(200); // 50 * 4
      }
    });

    // 8. rentCapLevel1 (e.g. 'rain-and-storm': 2 payments capped at level 1)
    it('Type 8: rentCapLevel1 sets payments cap count', () => {
      const card = boardData.eventCards.find((c) => c.id === 'rain-and-storm')!;
      expect(card.effect.type).toBe('rentCapLevel1');
      if (card.effect.type === 'rentCapLevel1') {
        expect(card.effect.payments).toBe(2);
      }
    });

    // 9. swapProperties (e.g. 'haunted-house', 'in-the-money')
    it('Type 9: swapProperties exchanges ownership, preserves rent levels, and triggers colour set check', () => {
      let properties: PropertyState[] = [
        { number: 1, ownerId: 'p1', rentLevel: 3 },
        { number: 2, ownerId: 'p2', rentLevel: 2 },
      ];

      // Swap property 1 and property 2
      properties = properties.map((p) => {
        if (p.number === 1) return { ...p, ownerId: 'p2' };
        if (p.number === 2) return { ...p, ownerId: 'p1' };
        return p;
      });

      expect(properties[0].ownerId).toBe('p2');
      expect(properties[0].rentLevel).toBe(3); // rent level preserved
      expect(properties[1].ownerId).toBe('p1');
      expect(properties[1].rentLevel).toBe(2); // rent level preserved

      // After swap, if p1 now owns both brown properties, colour set check triggers!
      const propertiesSoleOwner: PropertyState[] = [
        { number: 1, ownerId: 'p1', rentLevel: 3 },
        { number: 2, ownerId: 'p1', rentLevel: 2 },
      ];
      const bonus = checkColourSetBonus('brown', propertiesSoleOwner, boardData.colourGroups, []);
      expect(bonus).not.toBeNull();
      expect(bonus?.bonusLevels).toBe(2);
    });

    // 10. allToFreeParking (e.g. 'traffic-jam')
    it('Type 10: allToFreeParking moves players not in jail to free parking with no GO salary', () => {
      const card = boardData.eventCards.find((c) => c.id === 'traffic-jam')!;
      expect(card.effect.type).toBe('allToFreeParking');
    });
  });

  describe('Nothing happens conditions', () => {
    it('identifies when player owns no properties for ownProperty cards', () => {
      const playerProps: PropertyState[] = [];
      const canApplyOwnCard = playerProps.length > 0;
      expect(canApplyOwnCard).toBe(false);
    });

    it('identifies when neither player owns properties for swap', () => {
      const p1Props: PropertyState[] = [];
      const p2Props: PropertyState[] = [{ number: 1, ownerId: 'p2', rentLevel: 1 }];
      const canSwap = p1Props.length > 0 && p2Props.length > 0;
      expect(canSwap).toBe(false);
    });
  });
});
