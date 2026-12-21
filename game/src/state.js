// The Star Vault — pure game state and puzzle logic.
//
// You are locked in the old observatory library at midnight. The iron door
// carries three locks, and every answer is hiding in plain sight in the room:
//
//   LOCK 1  KEYPAD   the wall clock stopped at 11:47 when the comet came
//                    (the painting's plaque says so)  ->  code 1147
//   LOCK 2  DIAL     four symbol wheels; the star chart on the wall shows
//                    the order Moon, Comet, Star, Sun. The dial is rusted
//                    shut until you oil it.
//   LOCK 3  KEYHOLE  the brass door key sleeps in the desk drawer, and the
//                    drawer's little iron key glints under the rug corner.
//
// This module knows nothing about canvas or sound: it turns actions into
// state changes plus a list of events ("sound:clunk", "message:...") that
// the presentation layer plays back. That keeps the whole escape testable
// headlessly by a bot.

export const KEYPAD_CODE = "1147";
export const DIAL_SYMBOLS = ["sun", "moon", "star", "comet"];
export const DIAL_ANSWER = ["moon", "comet", "star", "sun"];

export const ITEMS = {
  ironKey: {
    name: "Iron key",
    blurb: "A small iron key, cold from under the rug.",
  },
  brassKey: {
    name: "Brass door key",
    blurb: "Heavy, warm, cut for the iron door's keyhole.",
  },
  oilCan: {
    name: "Oil can",
    blurb: "Machine oil. Something in here is bound to be rusted.",
  },
  note: {
    name: "Keeper's note",
    blurb: "\u201CThree locks, three answers, all in plain sight.\u201D",
  },
};

// Clickable regions of the room, in the 1280x480 stage coordinates.
// The renderer draws exactly these places, so what you see is what you click.
export const HOTSPOTS = [
  { id: "window",   label: "Arched window",   x: 46,   y: 66,  w: 238, h: 258 },
  { id: "chart",    label: "Star chart",      x: 316,  y: 76,  w: 150, h: 142 },
  { id: "clock",    label: "Stopped clock",   x: 492,  y: 70,  w: 104, h: 104 },
  { id: "painting", label: "Comet painting",  x: 622,  y: 76,  w: 150, h: 124 },
  { id: "shelf",    label: "Bookshelf",       x: 798,  y: 66,  w: 128, h: 262 },
  { id: "desk",     label: "Desk drawer",     x: 452,  y: 292, w: 248, h: 92 },
  { id: "book",     label: "Open journal",    x: 560,  y: 262, w: 96,  h: 36 },
  { id: "rug",      label: "Rug corner",      x: 330,  y: 352, w: 150, h: 44 },
  { id: "plant",    label: "Fern",            x: 292,  y: 286, w: 64,  h: 104 },
  { id: "keypad",   label: "Lock 1: keypad",  x: 972,  y: 120, w: 92,  h: 118 },
  { id: "dial",     label: "Lock 2: dial",    x: 1082, y: 120, w: 104, h: 118 },
  { id: "keyhole",  label: "Lock 3: keyhole", x: 1018, y: 262, w: 92,  h: 92 },
  { id: "door",     label: "Iron door",       x: 952,  y: 60,  w: 252, h: 338 },
];

export function hotspotAt(x, y) {
  // Small, specific regions win over the big door behind them.
  const ordered = [...HOTSPOTS].sort((a, b) => a.w * a.h - b.w * b.h);
  for (const h of ordered) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

const HINTS = [
  "Three locks on the iron door. Start by looking at everything: the answers are in plain sight.",
  "The clock stopped at a particular time, and the painting remembers why. Four digits.",
  "Something small glints where the rug curls up. The desk drawer is waiting for it.",
  "The star chart lists four symbols in order. The dial wants them in that order — once it can turn.",
  "Rust hates oil. The drawer keeps more than the brass key.",
  "Keypad 1147, dial Moon-Comet-Star-Sun (oiled first), then the brass key. You are nearly out.",
];

export function createGame() {
  return {
    phase: "playing", // playing | escaped
    elapsed: 0, // seconds
    hintsUsed: 0,
    hintIndex: 0,
    inventory: [], // item ids, in found order
    selected: null, // item id held in hand
    locks: { keypad: false, dial: false, keyhole: false },
    drawerOpen: false,
    dialOiled: false,
    dialWheels: ["sun", "sun", "sun", "sun"],
    keypadEntry: "",
    panel: null, // null | keypad | dial | examine:<id>
    message: "Locked in the Star Vault. Three locks, one room, midnight.",
    examined: {},
    moves: 0,
  };
}

export function locksOpen(game) {
  return [game.locks.keypad, game.locks.dial, game.locks.keyhole]
    .filter(Boolean).length;
}

export function objective(game) {
  if (game.phase === "escaped") return "You escaped the Star Vault!";
  const n = locksOpen(game);
  if (n === 3) return "All three locks are open — push the iron door!";
  if (n === 0) return "Escape: open the iron door's 3 locks. Click the room to search it.";
  return `Escape: ${n} of 3 locks open. ${3 - n} to go.`;
}

function say(events, text) {
  events.push({ type: "message", text });
}

function sound(events, name) {
  events.push({ type: "sound", name });
}

function give(game, events, itemId) {
  if (!game.inventory.includes(itemId)) {
    game.inventory.push(itemId);
    events.push({ type: "item", itemId });
    sound(events, "pickup");
  }
}

function maybeEscapeReady(game, events) {
  if (locksOpen(game) === 3 && game.phase === "playing") {
    say(events, "CLUNK. All three locks are open. The iron door is yours to push.");
    sound(events, "doorReady");
  }
}

// Examine text for the room's scenery. Each line teaches one clue.
const EXAMINE = {
  window: {
    title: "The arched window",
    body: "Stars over the sleeping town, and one bright comet frozen in the glass. The window is barred — the door is the only way out.",
  },
  chart: {
    title: "Star chart — clue in plain sight",
    body: "The keeper pinned the vault's order where anyone could see it:\n\n   1  MOON      2  COMET\n   3  STAR      4  SUN\n\nFour symbols, in that order.",
  },
  clock: {
    title: "The stopped clock",
    body: "The hands stopped at 11:47 and never moved again. Whatever happened here, it happened at eleven forty-seven.",
  },
  painting: {
    title: "The comet painting",
    body: "A comet over the observatory dome. The brass plaque reads:\n\n\u201CWhen the comet came, time stopped.\u201D",
  },
  shelf: {
    title: "The bookshelf",
    body: "Star atlases, tide tables, and one shelf of keeper's journals. Nothing hides here that the chart doesn't say louder.",
  },
  plant: {
    title: "The fern",
    body: "A very patient fern. It has watched three keepers retire. It offers no key, only shade.",
  },
  book: {
    title: "The keeper's journal",
    body: "\u201CThree locks, three answers, all in plain sight. The clock, the chart, and the drawer. I hid nothing — I only stopped labelling things.\u201D",
  },
};

export function examineText(id) {
  return EXAMINE[id] || null;
}

// One entry point for every interaction. `action` is a plain object:
//   { kind: "click", hotspot: "desk" }
//   { kind: "select", itemId: "ironKey" }
//   { kind: "keypad", digit: "1" } | { kind: "keypadClear" } | { kind: "keypadEnter" }
//   { kind: "wheel", index: 0 } | { kind: "dialTurn" }
//   { kind: "closePanel" } | { kind: "hint" } | { kind: "reset" }
export function act(game, action) {
  const events = [];
  if (action.kind === "reset") {
    Object.assign(game, createGame());
    say(events, "Midnight again. The vault resets, the comet waits.");
    return events;
  }
  if (game.phase === "escaped") return events;
  game.moves++;

  switch (action.kind) {
    case "hint": {
      const text = HINTS[Math.min(game.hintIndex, HINTS.length - 1)];
      game.hintIndex++;
      game.hintsUsed++;
      say(events, "Hint: " + text);
      sound(events, "hint");
      break;
    }
    case "select": {
      game.selected = game.selected === action.itemId ? null : action.itemId;
      if (game.selected) {
        say(events, `Holding the ${ITEMS[action.itemId].name}. ${ITEMS[action.itemId].blurb}`);
        sound(events, "select");
      }
      break;
    }
    case "closePanel":
      game.panel = null;
      game.keypadEntry = "";
      break;
    case "keypad": {
      if (game.locks.keypad) break;
      if (game.keypadEntry.length < 4) {
        game.keypadEntry += action.digit;
        sound(events, "beep");
      }
      break;
    }
    case "keypadClear":
      game.keypadEntry = "";
      sound(events, "beep");
      break;
    case "keypadEnter": {
      if (game.keypadEntry === KEYPAD_CODE) {
        game.locks.keypad = true;
        game.panel = null;
        game.keypadEntry = "";
        say(events, "LOCK 1 OPEN. The keypad sighs green: 11:47, the hour time stopped.");
        sound(events, "unlock");
        maybeEscapeReady(game, events);
      } else {
        game.keypadEntry = "";
        say(events, "The keypad buzzes red. Four digits — the room knows them.");
        sound(events, "error");
      }
      break;
    }
    case "wheel": {
      if (game.locks.dial) break;
      if (!game.dialOiled) {
        say(events, "The wheel won't budge. Rust has claimed the dial — it needs oil.");
        sound(events, "creak");
        break;
      }
      const cur = DIAL_SYMBOLS.indexOf(game.dialWheels[action.index]);
      game.dialWheels[action.index] =
        DIAL_SYMBOLS[(cur + 1) % DIAL_SYMBOLS.length];
      sound(events, "click");
      break;
    }
    case "dialTurn": {
      if (game.locks.dial) break;
      if (!game.dialOiled) {
        say(events, "Seized solid. Oil first, symbols second.");
        sound(events, "creak");
        break;
      }
      const right = game.dialWheels.every((s, i) => s === DIAL_ANSWER[i]);
      if (right) {
        game.locks.dial = true;
        game.panel = null;
        say(events, "LOCK 2 OPEN. Moon, Comet, Star, Sun — the chart never lied.");
        sound(events, "unlock");
        maybeEscapeReady(game, events);
      } else {
        say(events, "The dial turns, thinks, and refuses. The chart shows the order.");
        sound(events, "error");
      }
      break;
    }
    case "click":
      clickHotspot(game, events, action.hotspot);
      break;
    default:
      break;
  }
  for (const e of events) {
    if (e.type === "message") game.message = e.text;
  }
  return events;
}

function clickHotspot(game, events, id) {
  game.examined[id] = true;
  switch (id) {
    case "rug": {
      if (!game.inventory.includes("ironKey")) {
        give(game, events, "ironKey");
        say(events, "Under the rug's curled corner: a small IRON KEY. It glinted on purpose.");
      } else {
        say(events, "Just dust and a rug-shaped secret, already told.");
      }
      break;
    }
    case "book": {
      if (!game.inventory.includes("note")) give(game, events, "note");
      game.panel = "examine:book";
      break;
    }
    case "desk": {
      if (game.drawerOpen) {
        say(events, "The drawer stands open and empty. It did its one job well.");
      } else if (game.selected === "ironKey") {
        game.drawerOpen = true;
        game.selected = null;
        give(game, events, "brassKey");
        give(game, events, "oilCan");
        say(events, "The iron key turns. Inside the drawer: a BRASS DOOR KEY and an OIL CAN.");
        sound(events, "drawer");
      } else if (game.inventory.includes("ironKey")) {
        say(events, "A locked drawer. Select the iron key in your inventory, then click the drawer.");
        sound(events, "creak");
      } else {
        say(events, "The desk drawer is locked with a small iron lock. Its key is somewhere in plain sight.");
        sound(events, "creak");
      }
      break;
    }
    case "keypad": {
      if (game.locks.keypad) {
        say(events, "Lock 1 is open. The keypad glows a satisfied green.");
      } else {
        game.panel = "keypad";
        game.keypadEntry = "";
        sound(events, "panel");
      }
      break;
    }
    case "dial": {
      if (game.locks.dial) {
        say(events, "Lock 2 is open. The four symbols rest in their chart order.");
      } else if (game.selected === "oilCan" && !game.dialOiled) {
        game.dialOiled = true;
        game.selected = null;
        say(events, "Oil sighs into the rust. The dial wheels turn freely now — set the chart's order.");
        sound(events, "oil");
        game.panel = "dial";
      } else {
        game.panel = "dial";
        sound(events, "panel");
      }
      break;
    }
    case "keyhole": {
      if (game.locks.keyhole) {
        say(events, "Lock 3 is open, the brass key still warm in the keyhole.");
      } else if (game.selected === "brassKey") {
        game.locks.keyhole = true;
        game.selected = null;
        say(events, "LOCK 3 OPEN. The brass key turns like it was poured for this door. It was.");
        sound(events, "unlock");
        maybeEscapeReady(game, events);
      } else if (game.inventory.includes("brassKey")) {
        say(events, "A brass keyhole. Select the brass door key, then click the keyhole.");
      } else {
        say(events, "A heavy brass keyhole. Its key sleeps somewhere in this room.");
        sound(events, "creak");
      }
      break;
    }
    case "door": {
      if (locksOpen(game) === 3) {
        game.phase = "escaped";
        game.panel = null;
        say(events, "The iron door swings wide. Cold starlight, town bells, freedom.");
        sound(events, "escape");
      } else {
        const shut = [];
        if (!game.locks.keypad) shut.push("keypad");
        if (!game.locks.dial) shut.push("dial");
        if (!game.locks.keyhole) shut.push("keyhole");
        say(events, `The door holds fast. Still locked: ${shut.join(", ")}.`);
        sound(events, "creak");
      }
      break;
    }
    default: {
      if (EXAMINE[id]) {
        game.panel = "examine:" + id;
        sound(events, "panel");
      }
      break;
    }
  }
}

// Preset states for the maker's screenshots: each one is a real moment of
// play, reached by the same actions a player would take.
export function shotState(name) {
  const game = createGame();
  const run = (actions) => actions.forEach((a) => act(game, a));
  if (name === "cover") {
    run([
      { kind: "click", hotspot: "book" },
      { kind: "closePanel" },
      { kind: "click", hotspot: "rug" },
      { kind: "click", hotspot: "chart" },
      { kind: "closePanel" },
    ]);
    game.elapsed = 96;
    game.message = "Found: keeper's note + iron key. The clock, the chart, the drawer…";
  } else if (name === "keypad") {
    run([
      { kind: "click", hotspot: "clock" },
      { kind: "closePanel" },
      { kind: "click", hotspot: "keypad" },
      { kind: "keypad", digit: "1" },
      { kind: "keypad", digit: "1" },
    ]);
    game.elapsed = 141;
    game.message = "The clock stopped at 11:47. Four digits for the keypad…";
  } else if (name === "dial") {
    run([
      { kind: "click", hotspot: "rug" },
      { kind: "select", itemId: "ironKey" },
      { kind: "click", hotspot: "desk" },
      { kind: "click", hotspot: "keypad" },
      { kind: "keypad", digit: "1" },
      { kind: "keypad", digit: "1" },
      { kind: "keypad", digit: "4" },
      { kind: "keypad", digit: "7" },
      { kind: "keypadEnter" },
      { kind: "select", itemId: "oilCan" },
      { kind: "click", hotspot: "dial" },
      { kind: "wheel", index: 0 },
      { kind: "wheel", index: 1 }, { kind: "wheel", index: 1 }, { kind: "wheel", index: 1 },
      { kind: "wheel", index: 2 }, { kind: "wheel", index: 2 },
    ]);
    game.elapsed = 268;
    game.message = "Lock 1 open. Dial oiled — Moon, Comet, Star… one wheel to go.";
  } else if (name === "escape") {
    run([
      { kind: "click", hotspot: "book" },
      { kind: "closePanel" },
      { kind: "click", hotspot: "rug" },
      { kind: "select", itemId: "ironKey" },
      { kind: "click", hotspot: "desk" },
      { kind: "click", hotspot: "keypad" },
      { kind: "keypad", digit: "1" }, { kind: "keypad", digit: "1" },
      { kind: "keypad", digit: "4" }, { kind: "keypad", digit: "7" },
      { kind: "keypadEnter" },
      { kind: "select", itemId: "oilCan" },
      { kind: "click", hotspot: "dial" },
      { kind: "wheel", index: 0 },
      { kind: "wheel", index: 1 }, { kind: "wheel", index: 1 }, { kind: "wheel", index: 1 },
      { kind: "wheel", index: 2 }, { kind: "wheel", index: 2 },
      { kind: "dialTurn" },
      { kind: "select", itemId: "brassKey" },
      { kind: "click", hotspot: "keyhole" },
      { kind: "click", hotspot: "door" },
    ]);
    game.elapsed = 342;
    game.hintsUsed = 1;
  }
  return game;
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
