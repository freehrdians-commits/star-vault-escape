// The Star Vault — browser wiring: canvas scaling, mouse and keyboard,
// the render loop, and the ?shot= presets the maker's screenshots use
// (each preset is a real moment of play, built by state.js actions).

import { createGame, shotState, act, hotspotAt } from "./state.js";
import {
  drawScene, inventorySlotRect, HINT_BUTTON, RESET_BUTTON, INV_SLOTS,
} from "./room.js";
import {
  drawPanel, drawIntro, keypadButtons, dialWheels,
  DIAL_TURN_BUTTON, CLOSE_BUTTON, AGAIN_BUTTON, START_BUTTON,
} from "./panels.js";
import { playSound } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let game = shot ? shotState(shot) : createGame();
let started = Boolean(shot);
const ui = { hover: null, hoverButton: null, t: shot ? 1.25 : 0 };

function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 480);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(480 * scale)}px`;
}
addEventListener("resize", fit);
fit();

function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 480,
  };
}

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// What is under the pointer right now, as a button id for hover paint.
function buttonAt(p) {
  if (!started) return inside(p, START_BUTTON) ? "start" : null;
  if (game.phase === "escaped") return inside(p, AGAIN_BUTTON) ? "again" : null;
  if (game.panel) {
    if (inside(p, CLOSE_BUTTON)) return "close";
    if (game.panel === "keypad") {
      for (const b of keypadButtons()) {
        if (inside(p, b)) return "key:" + b.label;
      }
    }
    if (game.panel === "dial") {
      for (const w of dialWheels()) {
        if (inside(p, w)) return "wheel:" + w.index;
      }
      if (inside(p, DIAL_TURN_BUTTON)) return "dialTurn";
    }
    return null;
  }
  if (inside(p, HINT_BUTTON)) return "hint";
  if (inside(p, RESET_BUTTON)) return "reset";
  return null;
}

function dispatch(action) {
  const events = act(game, action);
  for (const e of events) {
    if (e.type === "sound") playSound(e.name);
  }
}

canvas.addEventListener("mousemove", (event) => {
  const p = toStage(event);
  ui.hoverButton = buttonAt(p);
  ui.hover = started && !game.panel && game.phase === "playing"
    ? hotspotAt(p.x, p.y)
    : null;
  canvas.style.cursor = ui.hover || ui.hoverButton ? "pointer" : "default";
});

canvas.addEventListener("click", (event) => {
  const p = toStage(event);
  const button = buttonAt(p);
  if (!started) {
    if (button === "start") {
      started = true;
      playSound("panel");
    }
    return;
  }
  if (game.phase === "escaped") {
    if (button === "again") {
      game = createGame();
      playSound("panel");
    }
    return;
  }
  if (game.panel) {
    if (button === "close") dispatch({ kind: "closePanel" });
    else if (button && button.startsWith("key:")) {
      const label = button.slice(4);
      if (label === "C") dispatch({ kind: "keypadClear" });
      else if (label === "↵") dispatch({ kind: "keypadEnter" });
      else dispatch({ kind: "keypad", digit: label });
    } else if (button && button.startsWith("wheel:")) {
      dispatch({ kind: "wheel", index: Number(button.slice(6)) });
    } else if (button === "dialTurn") {
      dispatch({ kind: "dialTurn" });
    }
    return;
  }
  if (button === "hint") return dispatch({ kind: "hint" });
  if (button === "reset") return dispatch({ kind: "reset" });
  // Inventory slots select / put away the held item.
  for (let i = 0; i < INV_SLOTS; i++) {
    if (inside(p, inventorySlotRect(i)) && game.inventory[i]) {
      dispatch({ kind: "select", itemId: game.inventory[i] });
      return;
    }
  }
  const spot = hotspotAt(p.x, p.y);
  if (spot) dispatch({ kind: "click", hotspot: spot.id });
});

addEventListener("keydown", (event) => {
  if (!started) {
    if (event.key === "Enter" || event.key === " ") started = true;
    return;
  }
  const key = event.key;
  if (key === "Escape") dispatch({ kind: "closePanel" });
  else if (key === "h" || key === "H") dispatch({ kind: "hint" });
  else if (key === "r" || key === "R") dispatch({ kind: "reset" });
  else if (game.panel === "keypad" && /^[0-9]$/.test(key)) {
    dispatch({ kind: "keypad", digit: key });
  } else if (game.panel === "keypad" && key === "Enter") {
    dispatch({ kind: "keypadEnter" });
  } else if (game.panel === "keypad" && key === "Backspace") {
    dispatch({ kind: "keypadClear" });
  } else if (game.panel === "dial" && /^[1-4]$/.test(key)) {
    dispatch({ kind: "wheel", index: Number(key) - 1 });
  } else if (game.panel === "dial" && key === "Enter") {
    dispatch({ kind: "dialTurn" });
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    ui.t += dt;
    if (started && game.phase === "playing") game.elapsed += dt;
  }
  drawScene(ctx, game, ui);
  if (!started) drawIntro(ctx, ui);
  else drawPanel(ctx, game, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for headless playtests: the same dispatch the mouse uses.
window.__starVault = {
  get game() { return game; },
  act: dispatch,
  start() { started = true; },
};
