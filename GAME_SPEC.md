# Monopoly Ultimate Banking (India edition) – Banking Unit App Spec

A Progressive Web App that **replaces only the electronic banking unit** because its card reader stopped working. Everything else is played physically as normal: the real board, real dice, real tokens, real houses as rent-level markers, real Title Deed cards and the real Event card deck.

The app does exactly what the unit did: holds every player's money, knows who owns each property and its rent level, takes rent, runs auctions, applies Event cards, and calculates the winner. It does **not** roll dice, move tokens or track whose turn it is.

**Instead of scanning, players tap.** Wherever the unit asked you to tap a card, the app shows a picker:

| On the unit | In the app |
|---|---|
| Tap your **Bank card** | Tap your player tile |
| Tap a **Title Deed** card | Tap the property in the board-style picker |
| Tap an **Event** card | Tap the card you drew in the Event card picker |
| Scroll to the GO / Location / Jail / Auction icon | Tap the GO / Location / Jail button |
| Cancel last transaction | Undo |

Game data (prices, rent tables, event cards, board layout for the picker) lives in `board-data.json`. **Never hard-code game numbers in components; always read them from that file.**

---

## 1. Platform and tech

| Concern | Choice |
|---|---|
| Framework | Vite + React + TypeScript |
| Styling | Tailwind CSS |
| Animation | Framer Motion; `canvas-confetti` for celebrations |
| Sound | Synthesized with the Web Audio API (no audio files). Mute toggle in Settings |
| Haptics | `navigator.vibrate` (Android Chrome), wrapped in try/catch |
| State | Zustand with `persist` (localStorage) so a game survives closing the app |
| PWA | `vite-plugin-pwa`: installable, fully offline after first load, app icon, standalone, portrait only |
| Target | Chrome on Android. No backend, no accounts, no network during play |
| Hosting | Netlify or Vercel (HTTPS needed to install) |
| Screen | Screen Wake Lock during a game; ignore failures |

Big touch targets (min 56px), readable from across the table, dark theme.

**Visual direction:** take it from the real game. Dark slate like the board's border, teal as the main accent (the board's Event and Location spaces), gold for Event card title plates and wins, and every property in its colour-group colour. Balances in a bold, tabular, LCD-style font as a nod to the unit's screen (e.g. "Orbitron" or "Chakra Petch" for numbers, "Inter" for text). Don't copy Hasbro artwork (no Mr. Monopoly images); use our own icons.

---

## 2. Game state

```ts
type Player = {
  id: string;
  name: string;
  colour: string;      // matches their real token
  balance: number;
  inJail: boolean;     // set by the Jail button or an Event card
  bankrupt: boolean;
};

type PropertyState = {
  number: number;      // 1..22, matches board-data.json
  ownerId: string | null;
  rentLevel: number;   // 1..5 while owned; ignored when unowned
};

type Transaction = {
  id: string;
  time: number;
  kind: 'start' | 'go' | 'buy' | 'rent' | 'ownLanding' | 'colourSetBonus' | 'auction'
      | 'location' | 'jailIn' | 'jailPay' | 'jailFree' | 'event' | 'debt' | 'bankrupt'
      | 'manual';
  description: string; // e.g. "Asha paid M400 rent to Ravi for Mumbai"
};

type GameState = {
  status: 'setup' | 'playing' | 'finished';
  players: Player[];
  properties: PropertyState[];
  completedSets: string[];   // colour group ids that already got the set bonus
  rentCapRemaining: number;  // from Rain and Storm
  history: Transaction[];
  undoStack: GameSnapshot[]; // full snapshots before each action, capped at 50
  effectQueue: Effect[];     // effect screens waiting to play (section 5)
  settings: { sound: boolean; haptics: boolean };
  result?: FinalResult;
};
```

**Undo:** before every action, push a snapshot of the whole game state (minus `undoStack` and `effectQueue`) onto `undoStack`. Undo restores it. This is more forgiving than the unit, which could only cancel the single latest transaction.

---

## 3. Main screen and actions

### Layout
- **Header:** Undo, History, Settings.
- **Player tiles** (2×2 grid) = the Bank cards: name, token colour, balance in the LCD font, number of properties, jail bars when in jail. Tap a tile for that player's sheet.
- **Action buttons** (large, two columns):
  - **Property** (the Title Deed tap: buy, rent, own landing, auction)
  - **GO**
  - **Event card**
  - **Location**
  - **Jail**
  - **Pay / Collect** (manual money between players and the bank)
- A small banner when Rain and Storm is active ("Level 1 rent: 2 left").

### Property picker (used everywhere a deed is needed)
Laid out like the real board (the 36-space ring from `board-data.json` `spaces`, same order and colours), so players tap the space they're looking at on the table. Non-property spaces are shown but not tappable. Each property shows a colour dot for its owner and pips for its rent level. A search box and a "list by colour" toggle sit above it.

### Property action (the most common one)
1. Tap **Property** → pick the property.
2. The deed sheet opens: name, colour, price, all 5 rent rows with the current level highlighted, owner.
3. It shows only the choices that fit:
   - **Unowned:** "Buy for M___" → tap the buyer's tile → SOLD. Or "Auction".
   - **Owned:** "Pay rent" → tap the player who landed (the owner isn't offered) → rent goes to the owner, level +1. And "Owner landed here" → level +1.
   - Owner **in jail**: rent and owner-landing buttons are disabled with "Owner is in jail, no rent".
4. Close without choosing = just checking the deed (like tapping a deed and pressing X on the unit).

### GO
Tap **GO** → tap the player → +M200.

### Location
Tap **Location** → tap the player → pay M100 → pick the property they moved their token to → buy / auction if unowned, level +1 if they own it, nothing if someone else owns it.

### Jail
Tap **Jail** → tap the player →
- **Going to jail**: marks them in jail.
- **Pay M100 to leave** (also used when they fail their third double).
- **Left free (rolled a double)**.

### Event card
Tap **Event card** → pick the card the player drew from a grid of all 23 (gold title plates, search box) → tap the player who drew it → the card shows full-screen with its text → the app asks for exactly what the card needs (a property, another player) → applies it.

### Pay / Collect
Pick from player, to player or Bank, amount (number pad with quick chips: 50, 100, 200), confirm. For anything the rules don't cover.

### Player sheet (tap a tile)
Their properties grouped by colour with levels, total wealth, jail status, and quick buttons for GO, Pay / Collect, Jail.

---

## 4. Rules the app must enforce

All amounts are in M. Numbers come from `board-data.json`.

### Setup
- 2–4 players, each with a name and token colour.
- Every player starts with **M1500**.
- All 22 properties start unowned.

### GO
- Players press GO when they land on or pass GO: **+M200**.
- Not when moving because of an Event card, a Location space or going to jail. The GO screen reminds players of this.

### Rent levels
- Each owned property has a rent level **1 to 5**. Rent = `rent[level - 1]`.
- Never above 5 or below 1 while owned.
- A property returned to the bank becomes unowned and its level resets.
- After any level change, the app tells players where to put the real house: "Move the house on Mumbai to level 3".

### Buying
- Landing on an unowned property: **must buy or auction**.
- Buy: buyer pays the board price to the bank, owns it at level 1.
- After any change of ownership (buy, auction, swap), run the colour set bonus check.

### Colour set bonus
- When the **last unowned property in a colour group** gets an owner and the group isn't in `completedSets`:
  - One player owns the whole group: every property in it goes **up 2 levels**.
  - Two or more players own it: every property in it goes **up 1 level**.
  - Add the group to `completedSets`. First time only.

### Rent
- The payer pays the owner the rent at the current level (or level 1 while `rentCapRemaining > 0`, then decrement), then the level goes **up 1**.
- Owner in jail: no rent, no level change.
- Can't afford it → debt flow.

### Owner lands on own property
- Level goes **up 1**, no money moves. Not while the owner is in jail.

### Location spaces
- Pay **M100** to the bank, then pick the property moved to.
  - Unowned: buy or auction.
  - Owned by the player: level +1.
  - Owned by someone else: nothing happens (the rulebook only lists buy, raise, or do nothing).

### Auctions
- When a player won't buy an unowned property, it must be auctioned.
- Every player not in jail and not bankrupt may bid, including the one who declined.
- Bids go up by **M20**; first bid M20. Nobody can bid above their balance.
- About a 5-second countdown, reset on every bid, with 4-3-2-1 ticks.
- When time runs out, the highest bidder pays the bank and owns it at level 1. Colour set check runs.
- No bids → "Restart auction" or "No one wants it" (stays unowned).

### Jail
- In jail: no rent collected, no owner-landing rises, no auction bids. Event card rent changes still affect their properties.
- Leaving: pay M100, or roll a double (free). If no double by the third turn, pay M100. Players handle the dice; the app just records the result.

### Event cards
- The player draws the top physical card, reads it aloud, and picks it in the app.
- If the card can't be applied (e.g. the player owns nothing), show "Nothing happens".
- Event movement never collects GO salary.

**Neighbours:** a property's neighbours are the previous and next property number (wrapping 22 ↔ 1), even across a corner or a non-property space. Event changes only apply to **owned** properties; unowned ones are skipped. A player can be their own neighbour.

**Effect types.** All 23 cards in `board-data.json` use one of these. "Current player" drew the card.

```ts
type EventEffect =
  | { type: 'rentLevelChange'; target: 'side' | 'group';
      choose: 'ownProperty' | 'anyProperty'; amount: number }
  | { type: 'rentLevelSelfAndNeighbours'; choose: 'ownProperty';
      selfAmount: number; neighbourAmount: number }
  | { type: 'setRentLevel'; choose: 'ownProperty' | 'anyProperty'; level: number }
  | { type: 'moveToAnyProperty' }
  | { type: 'bothCollect'; amount: number }
  | { type: 'sendOtherToJail' }
  | { type: 'payBankPerProperty'; amount: number }
  | { type: 'rentCapLevel1'; payments: number }
  | { type: 'swapProperties' }
  | { type: 'allToFreeParking' };
```

| Type | What the app does | Cards |
|---|---|---|
| `rentLevelChange` | Current player picks a property (`ownProperty` = one they own). Every **owned** property on the same `side`, or in the same colour `group`, changes by `amount`, clamped 1–5. | Ew! It Stinks!, What a Ride!, Crime Down, Stargazing, On the Map, 'Tis the Season |
| `rentLevelSelfAndNeighbours` | Pick one of your properties. It changes by `selfAmount`; each **owned** neighbour by `neighbourAmount` (even your own). Clamp 1–5. | It's a Boy!, House Party |
| `setRentLevel` | Pick a property (`anyProperty` = any **owned** property, anyone's). Its level becomes `level`. | Grand Designs (to 5), Cyclone Alert, Neighbour Trouble, Demolished (to 1) |
| `moveToAnyProperty` | Player moves their token to any property (no GO salary) and picks it in the app. Unowned: buy or auction. Own: level +1. Someone else's: nothing. | Boom Town, Deal of the Week, Stop the Presses |
| `bothCollect` | Pick another player. Bank pays `amount` to the current player **and** the chosen player. | Squeaky Clean, Love Is in the Air |
| `sendOtherToJail` | Pick another player; mark them in jail. | Pick Your Own |
| `payBankPerProperty` | Pay `amount` × number of properties owned to the bank. Can trigger debt. | Highway Tax |
| `rentCapLevel1` | `rentCapRemaining = payments`. The next that many rent payments (anyone's) charge level 1 rent; levels still rise. Banner while active. | Rain and Storm |
| `swapProperties` | Pick another player; each picks one of their own properties; owners swap, levels stay. Remind players to swap the real deed cards. Colour set check. Nothing if either owns nothing. | Haunted House, In the Money |
| `allToFreeParking` | No money moves. Show: "Everyone not in jail, move your token to Free Parking. Don't collect GO." | Traffic Jam |

**Interpretations to confirm in play:** `bothCollect` reads the card as both players collecting from the bank. `rentCapLevel1` assumes the cap applies to anyone's rent and levels still rise. If the group plays these differently, only the handlers change.

### Debt
When a player owes more than their balance:
1. Their whole balance goes toward the debt.
2. They pick properties to hand over, one at a time, each worth its **board purchase price**.
   - **To another player:** ownership moves, level stays. Remind them to hand over the real deed and leave the house where it is.
   - **To the bank:** property becomes unowned, level resets. Remind them to return the deed and remove the house.
3. Once covered, any **change** (excess value) goes back to the debtor.
4. If money plus all properties can't cover it, the player is **bankrupt** and the game ends.

### End of game and scoring
- The game ends the moment **one** player goes bankrupt.
- If they owed another player, the bank makes up the unpaid part to that creditor.
- Wealth = balance + purchase prices of properties owned.
- Rank by wealth. **Tie-break:** the tied player owning the single most expensive property wins.

### Banker tools
Behind Settings with a confirm step: adjust any balance, change any property's owner or level, toggle jail. Logged as `manual` and undoable.

---

## 5. Effect screens

Every action gets a short full-screen effect, like the unit's beeps and screen but much richer. Game logic pushes effects onto `effectQueue`; a single `<EffectOverlay>` plays them in order, so a rent payment that also raises a level plays both.

**Rules for all effects**
- 1–2.5 seconds each. **Tap anywhere to skip.**
- State is already updated before the effect plays; effects are presentation only. Undo clears the queue.
- Respect `prefers-reduced-motion`: fades instead of movement, sounds kept.
- Each effect has a matching sound and vibration, obeying Settings.
- Player tile balances count up or down to the new value after money moves.
- Effects that change a rent level end with the house reminder: "Move the house on Kochi to level 4".

| Moment | Effect | Sound / haptic |
|---|---|---|
| Game start | Each player's tile flips in as a bank card and M1500 counts up | Chime / pulse |
| GO | Big "+M200" bursts and flies into the player's tile | Coin chime / double pulse |
| Buy | The deed slides up in its group colour with 5 rent rows; a "SOLD" stamp lands with the buyer's name | "Ka-ching" / strong pulse |
| Rent | Coins stream from payer tile to owner tile, amount in the middle, then the deed's level marker slides up one row | Coin stream / pulse |
| Owner landed | Deed appears, level marker slides up, "+1" arrow | Rising blip |
| Colour set complete | Confetti, the set's deeds fan out, levels jump (+1 or +2), "COLOUR SET!" banner | Fanfare / long pattern |
| Auction | Full screen: deed, huge current bid, bidder's colour glows, countdown ring with 4-3-2-1; ends with "SOLD to X for M___" or "NO SALE" | Tick per second, gavel |
| Event card | The chosen card flips over full-screen: gold title plate, flavour text, instruction. After applying, each affected deed flashes a green up or red down arrow with its new level | Card flip, rise or fall tones |
| Rain and Storm | Rain sweeps across the screen; banner stays while active | Thunder |
| Swap | Two deeds fly past each other between the players' tiles | Whoosh |
| Location | Teal map pin drops onto the chosen deed | Pin drop |
| Jail in | Bars slam down over the player's tile | Clang / heavy buzz |
| Jail out | Bars lift | Unlock click |
| Debt | Screen edge pulses red, "M___ short" | Warning buzz |
| Bankrupt | Player tile cracks and greys out | Low falling tone |
| Winner | Podium with 1st/2nd/3rd, winner's wealth counting up, heavy confetti | Victory fanfare |
| Undo | Quick rewind sweep | Reverse whoosh |

---

## 6. Screens

1. **Home**: Continue game (if saved), New game, Settings.
2. **New game**: 2–4 players with name and token colour. Start → game start effect.
3. **Main screen** (section 3).
4. **Property picker** and **deed sheet**.
5. **Player sheet**.
6. **Auction**, **Event card picker and card screen**, **Debt**, **History**, **Banker tools**, **Settings**.
7. **Game over**: rankings, wealth breakdown (cash + property), winner celebration, New game.

Any money action a player starts manually shows the amounts before confirming. Rule-driven results (rent, GO, colour set) apply straight away, play their effect, and can be undone.

---

## 7. Build milestones

Build and test one milestone at a time on the phone. The effect system comes early so every feature ships with its effect.

1. **Scaffold + PWA**: Vite/React/TS/Tailwind, Zustand with persist, PWA manifest and service worker, app icon, theme and fonts, Home and New game screens. Deploy and install on the phone; confirm it opens offline.
2. **Main screen, money and effects engine**: player tiles, action buttons, Undo, History, Banker tools, Settings, effect queue + `<EffectOverlay>`, sound and haptics helpers, GO and Pay / Collect with their effects.
3. **Properties and rent**: property picker, deed sheet, buy, rent with levels, owner landed, colour set bonus, player sheet, Location, house reminders. With effects.
4. **Auctions and jail**: auction screen and countdown, Jail button flows, jail rules on rent and bidding. With effects.
5. **Event cards**: card picker, card screen, all 10 effect types, arrow effects.
6. **Debt, bankruptcy and scoring**: debt screen, game over screen, tie-break, winner celebration.
7. **Polish and play-test**: wake lock, reduced motion, edge cases, performance on the phone, a full test game at the table.

---

## 8. Game data

`board-data.json` is complete: the 36-space board layout (used to draw the property picker like the real board), all 22 properties with prices and rent tables, colour groups, and all 23 Event cards with their effects and full text.
