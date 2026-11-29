import { useGameStore } from '../src/store/gameStore';
import { canPlayerBid, canOwnerCollectRent, canOwnerAdvanceLevel, canPayJailFee } from '../src/utils/rules';

console.log('--- Testing Milestone 4: Auctions & Jail Restrictions ---');

const store = useGameStore.getState();
store.resetGame();
store.startNewGame([
  { name: 'Asha', colour: '#EF4444' },
  { name: 'Ravi', colour: '#14B8A6' },
  { name: 'Pooja', colour: '#EAB308' },
]);

let s = useGameStore.getState();
const [p1, p2, p3] = s.players;

// 1. Jail Actions Verification
console.log('Testing Jail Action: sendToJail');
s.sendToJail(p1.id);
s = useGameStore.getState();
const ashaJailed = s.players.find((p) => p.id === p1.id)!;
if (!ashaJailed.inJail) throw new Error('Asha should be in jail');
console.log('✓ Asha is in jail');

// Check jail restrictions on rent and owner landed
if (canOwnerCollectRent(ashaJailed)) throw new Error('Jailed owner should not collect rent');
if (canOwnerAdvanceLevel(ashaJailed)) throw new Error('Jailed owner should not advance level');
if (canPlayerBid(ashaJailed, 0, 20)) throw new Error('Jailed player should not be allowed to bid');
console.log('✓ Jailed player correctly restricted from rent, level advance, and auction bids');

// Leave jail via M100 payment
console.log('Testing Jail Action: leaveJail (pay M100)');
s.leaveJail(p1.id, 'pay');
s = useGameStore.getState();
const ashaReleased = s.players.find((p) => p.id === p1.id)!;
if (ashaReleased.inJail) throw new Error('Asha should be released from jail');
if (ashaReleased.balance !== 1400) throw new Error(`Asha balance should be 1400, got ${ashaReleased.balance}`);
console.log('✓ Asha released from jail, paid M100 fee. Balance: 1400');

// Leave jail via Double (Free)
console.log('Testing Jail Action: leaveJail (free double)');
s.sendToJail(p2.id);
s.leaveJail(p2.id, 'free');
s = useGameStore.getState();
const raviReleased = s.players.find((p) => p.id === p2.id)!;
if (raviReleased.inJail) throw new Error('Ravi should be released from jail');
if (raviReleased.balance !== 1500) throw new Error(`Ravi balance should remain 1500, got ${raviReleased.balance}`);
console.log('✓ Ravi released free on double, balance intact: 1500');

// 2. Auction Verification
console.log('Testing Auction: winAuction');
// Property 1 (Shillong, Brown) auctioned to Pooja for M60
s.winAuction(1, p3.id, 60);
s = useGameStore.getState();
const poojaAfterWin = s.players.find((p) => p.id === p3.id)!;
const shillongProp = s.properties.find((p) => p.number === 1)!;

if (poojaAfterWin.balance !== 1440) throw new Error(`Pooja balance should be 1440, got ${poojaAfterWin.balance}`);
if (shillongProp.ownerId !== p3.id) throw new Error('Pooja should own Shillong');
if (shillongProp.rentLevel !== 1) throw new Error('Shillong should start at level 1');
console.log('✓ Pooja won auction for Shillong for M60. Balance: 1440, level: 1');

// Colour set bonus triggers after auction win
// Property 2 (Bhubaneswar, Brown) won by Pooja for M80 -> Completes Brown group!
s.winAuction(2, p3.id, 80);
s = useGameStore.getState();
const shillongAfterBonus = s.properties.find((p) => p.number === 1)!;
const bhubaneswarAfterBonus = s.properties.find((p) => p.number === 2)!;

if (!s.completedSets.includes('brown')) throw new Error('Brown group should be in completedSets');
if (shillongAfterBonus.rentLevel !== 3) throw new Error(`Shillong should be level 3 (+2 sole owner), got ${shillongAfterBonus.rentLevel}`);
if (bhubaneswarAfterBonus.rentLevel !== 3) throw new Error(`Bhubaneswar should be level 3 (+2 sole owner), got ${bhubaneswarAfterBonus.rentLevel}`);
console.log('✓ Colour set bonus applied after auction win! Both Brown properties jumped +2 levels to level 3');

// 3. Testing Undo
console.log('Testing Undo functionality on auction & jail actions...');
s.undo(); // Undo second auction win
s = useGameStore.getState();
if (s.completedSets.includes('brown')) throw new Error('Brown set should not be completed after undo');
console.log('✓ Undo restored state before colour set completion');

console.log('ALL MILESTONE 4 SIMULATIONS PASSED 100%!');
