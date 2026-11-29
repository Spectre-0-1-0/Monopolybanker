import { boardData, STARTING_BALANCE, GO_SALARY, LOCATION_FEE, propertiesMap } from '../src/data/boardData';
import { useGameStore } from '../src/store/gameStore';
import { calculatePlayerWealth } from '../src/utils/rules';

console.log('Testing Milestone 3 Store Actions & Game Mechanics...');

const store = useGameStore.getState();
store.startNewGame([
  { name: 'Asha', colour: '#EF4444' },
  { name: 'Ravi', colour: '#14B8A6' },
  { name: 'Kiran', colour: '#EAB308' },
]);

let state = useGameStore.getState();
const p1 = state.players[0]; // Asha
const p2 = state.players[1]; // Ravi

// 1. Buy Property #1 (Shillong, price: 60, group: brown)
const shillongData = propertiesMap.get(1)!;
store.buyProperty(1, p1.id);
state = useGameStore.getState();

console.log('✓ Asha bought Shillong: balance', state.players[0].balance);
if (state.players[0].balance !== STARTING_BALANCE - shillongData.price) {
  throw new Error('Buyer balance deduction incorrect');
}
const prop1State = state.properties.find((p) => p.number === 1)!;
if (prop1State.ownerId !== p1.id || prop1State.rentLevel !== 1) {
  throw new Error('Property #1 ownership or level incorrect');
}
if (!state.houseReminder?.includes('Shillong')) {
  throw new Error('House reminder not set for buy');
}

// 2. Buy Property #2 (Bubaneswar, price: 60, group: brown) by Asha
// Completes brown colour group! Sole owner -> +2 levels bonus
store.buyProperty(2, p1.id);
state = useGameStore.getState();

const prop1AfterBonus = state.properties.find((p) => p.number === 1)!;
const prop2AfterBonus = state.properties.find((p) => p.number === 2)!;
console.log('✓ Colour set complete bonus (+2 levels): Shillong level =', prop1AfterBonus.rentLevel, 'Bubaneswar level =', prop2AfterBonus.rentLevel);
if (prop1AfterBonus.rentLevel !== 3 || prop2AfterBonus.rentLevel !== 3) {
  throw new Error(`Expected level 3 after +2 colour set bonus, got ${prop1AfterBonus.rentLevel}`);
}
if (!state.completedSets.includes('brown')) {
  throw new Error('Brown group not added to completedSets');
}

// 3. Rent Payment: Ravi lands on Asha's Shillong (level 3 rent = 220)
const ashaBeforeRent = state.players[0].balance;
const raviBeforeRent = state.players[1].balance;
const rentLevelBefore = prop1AfterBonus.rentLevel; // 3

store.payRent(1, p2.id);
state = useGameStore.getState();

console.log('✓ Rent paid: Ravi balance =', state.players[1].balance, 'Asha balance =', state.players[0].balance);
if (state.players[1].balance !== raviBeforeRent - 220) {
  throw new Error('Payer rent deduction incorrect');
}
if (state.players[0].balance !== ashaBeforeRent + 220) {
  throw new Error('Owner rent credit incorrect');
}
const prop1AfterRent = state.properties.find((p) => p.number === 1)!;
if (prop1AfterRent.rentLevel !== rentLevelBefore + 1) {
  throw new Error(`Expected level to increase to 4, got ${prop1AfterRent.rentLevel}`);
}
if (!state.houseReminder?.includes('level 4')) {
  throw new Error('House reminder not updated to level 4');
}

// 4. Owner Lands: Asha lands on own Shillong (level 4 -> 5)
store.ownerLanded(1);
state = useGameStore.getState();
const prop1AfterOwnerLanded = state.properties.find((p) => p.number === 1)!;
console.log('✓ Owner landed: Shillong level rose to', prop1AfterOwnerLanded.rentLevel);
if (prop1AfterOwnerLanded.rentLevel !== 5) {
  throw new Error(`Expected level 5, got ${prop1AfterOwnerLanded.rentLevel}`);
}

// Clamping: Owner lands again on level 5 -> stays 5
store.ownerLanded(1);
state = useGameStore.getState();
if (state.properties.find((p) => p.number === 1)!.rentLevel !== 5) {
  throw new Error('Level not clamped at 5');
}
console.log('✓ Level clamped at 5 successfully');

// 5. Location Fee: Ravi uses Location (pays M100)
const raviBeforeLocation = state.players[1].balance;
store.payLocationFee(p2.id);
state = useGameStore.getState();
console.log('✓ Location fee paid: Ravi balance =', state.players[1].balance);
if (state.players[1].balance !== raviBeforeLocation - LOCATION_FEE) {
  throw new Error('Location fee deduction incorrect');
}

// 6. Player Total Wealth
const ashaWealth = calculatePlayerWealth(state.players[0], state.properties, propertiesMap);
const expectedWealth = state.players[0].balance + shillongData.price + 60; // 60 + 60 for Shillong + Bubaneswar
console.log('✓ Asha total wealth =', ashaWealth, 'matches expected:', expectedWealth);
if (ashaWealth !== expectedWealth) {
  throw new Error('Wealth calculation mismatch');
}

// 7. Undo Stack restoration
console.log('Testing Undo...');
store.undo(); // Undo Location fee
state = useGameStore.getState();
if (state.players[1].balance !== raviBeforeLocation) {
  throw new Error('Undo failed to restore Ravi balance');
}
console.log('✓ Undo restored previous state perfectly');

console.log('ALL MILESTONE 3 TESTS & STORE VERIFICATIONS PASSED 100%!');
