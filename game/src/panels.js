// Overlay panels: the keypad, the symbol dial, clue close-ups, the intro
// card and the escape summary. Layout functions are exported so the input
// layer hit-tests exactly what is drawn.

import {
  INK, GOLD, BRASS, GREEN, RED,
  rr, panel, text, wrapText, drawStar, drawSymbol, drawKey, lockLamp,
} from "./art.js";
import { examineText, locksOpen, formatTime } from "./state.js";
import { drawButton } from "./room.js";

const PANEL = { x: 392, y: 84, w: 496, h: 300 };

export function keypadButtons() {
  const buttons = [];
  const labels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "↵"];
  labels.forEach((label, i) => {
    buttons.push({
      label,
      x: PANEL.x + 128 + (i % 3) * 84,
      y: PANEL.y + 112 + Math.floor(i / 3) * 42,
      w: 72,
      h: 36,
    });
  });
  return buttons;
}

export function dialWheels() {
  return [0, 1, 2, 3].map((i) => ({
    index: i,
    x: PANEL.x + 62 + i * 100,
    y: PANEL.y + 108,
    w: 84,
    h: 96,
  }));
}

export const DIAL_TURN_BUTTON = { x: PANEL.x + 148, y: PANEL.y + 228, w: 200, h: 48 };
export const CLOSE_BUTTON = { x: PANEL.x + PANEL.w - 46, y: PANEL.y + 12, w: 34, h: 34 };
export const AGAIN_BUTTON = { x: 300, y: 332, w: 160, h: 40 };
export const START_BUTTON = { x: 540, y: 330, w: 200, h: 44 };

function dim(ctx) {
  ctx.fillStyle = "rgba(4,8,20,.55)";
  ctx.fillRect(0, 46, 1280, 358);
}

function closeX(ctx, hovered) {
  rr(ctx, CLOSE_BUTTON.x, CLOSE_BUTTON.y, CLOSE_BUTTON.w, CLOSE_BUTTON.h, 8);
  ctx.fillStyle = hovered ? "#7a2e2e" : "#2c1c10";
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, "✕", CLOSE_BUTTON.x + 17, CLOSE_BUTTON.y + 18, 17, INK, "center", "bold");
}

function panelShell(ctx, title, subtitle, hovered) {
  dim(ctx);
  panel(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, "#14213f", GOLD);
  text(ctx, title, PANEL.x + 28, PANEL.y + 34, 24, INK, "left", "bold");
  if (subtitle) {
    text(ctx, subtitle, PANEL.x + 28, PANEL.y + 64, 15, "#c9d6f2", "left");
  }
  closeX(ctx, hovered === "close");
}

export function drawPanel(ctx, game, ui) {
  if (game.phase === "escaped") {
    drawEscape(ctx, game, ui);
    return;
  }
  if (!game.panel) return;
  if (game.panel === "keypad") drawKeypad(ctx, game, ui);
  else if (game.panel === "dial") drawDial(ctx, game, ui);
  else if (game.panel.startsWith("examine:")) {
    drawExamine(ctx, game.panel.slice("examine:".length), ui);
  }
}

function drawKeypad(ctx, game, ui) {
  panelShell(
    ctx,
    "LOCK 1 — KEYPAD",
    "Four digits. The room remembers the hour time stopped.",
    ui.hoverButton,
  );
  // Entry display.
  rr(ctx, PANEL.x + 128, PANEL.y + 82, 240, 30, 6);
  ctx.fillStyle = "#0a2e1a";
  ctx.fill();
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const shown = game.keypadEntry.padEnd(4, "•").split("").join("  ");
  text(ctx, shown, PANEL.x + 248, PANEL.y + 98, 21, GREEN, "center", "bold");
  for (const b of keypadButtons()) {
    const hovered = ui.hoverButton === "key:" + b.label;
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fillStyle = b.label === "↵" ? "#1e5c38" : hovered ? "#2c3d6e" : "#1b2a4d";
    ctx.fill();
    ctx.strokeStyle = b.label === "↵" ? GREEN : BRASS;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, INK, "center", "bold");
  }
  text(
    ctx,
    "Keyboard digits work too — Enter to try, Esc to step back.",
    PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 16, 13.5, "#9fb2d8", "center",
  );
}

function drawDial(ctx, game, ui) {
  panelShell(
    ctx,
    "LOCK 2 — SYMBOL DIAL",
    game.dialOiled
      ? "Oiled and turning. Click a wheel to cycle its symbol."
      : "Rusted shut. The wheels refuse to turn… for now.",
    ui.hoverButton,
  );
  for (const wheel of dialWheels()) {
    const symbol = game.dialWheels[wheel.index];
    const hovered = ui.hoverButton === "wheel:" + wheel.index;
    rr(ctx, wheel.x, wheel.y, wheel.w, wheel.h, 12);
    ctx.fillStyle = hovered ? "#22345e" : "#101a33";
    ctx.fill();
    ctx.strokeStyle = game.dialOiled ? GOLD : "#7a4a2a";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(wheel.x + wheel.w / 2, wheel.y + 40, 27, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1226";
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawSymbol(ctx, symbol, wheel.x + wheel.w / 2, wheel.y + 40, 19, GOLD);
    text(
      ctx, symbol.toUpperCase(),
      wheel.x + wheel.w / 2, wheel.y + 80, 14, INK, "center", "bold",
    );
    text(ctx, String(wheel.index + 1), wheel.x + 14, wheel.y + 16, 13, "#9fb2d8", "center", "bold");
  }
  if (!game.dialOiled) {
    text(
      ctx,
      "Rust. Something in the desk drawer could fix this.",
      PANEL.x + PANEL.w / 2, PANEL.y + 222, 15, "#e8a04c", "center", "bold",
    );
  }
  drawButton(ctx, DIAL_TURN_BUTTON, "TURN THE DIAL", ui.hoverButton === "dialTurn",
    game.dialOiled ? GOLD : "#7a4a2a");
}

function drawExamine(ctx, id, ui) {
  const info = examineText(id);
  if (!info) return;
  panelShell(ctx, info.title, null, ui.hoverButton);
  if (id === "chart") {
    const order = ["moon", "comet", "star", "sun"];
    order.forEach((symbol, i) => {
      const cx = PANEL.x + 86 + i * 112;
      ctx.beginPath();
      ctx.arc(cx, PANEL.y + 128, 34, 0, Math.PI * 2);
      ctx.fillStyle = "#101a33";
      ctx.fill();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawSymbol(ctx, symbol, cx, PANEL.y + 128, 23, GOLD);
      text(ctx, `${i + 1} ${symbol.toUpperCase()}`, cx, PANEL.y + 182, 16, INK, "center", "bold");
      if (i < 3) text(ctx, "›", cx + 56, PANEL.y + 128, 30, GOLD, "center", "bold");
    });
    wrapText(ctx, info.body, PANEL.x + 36, PANEL.y + 222, PANEL.w - 72, 15.5, "#e6dcc0", 23);
  } else if (id === "clock") {
    drawStar(ctx, PANEL.x + PANEL.w / 2, PANEL.y + 118, 16, GOLD);
    text(ctx, "11 : 47", PANEL.x + PANEL.w / 2, PANEL.y + 162, 52, "#ffe9a8", "center", "bold");
    wrapText(ctx, info.body, PANEL.x + 36, PANEL.y + 216, PANEL.w - 72, 16, "#e6dcc0", 24);
  } else {
    wrapText(ctx, info.body, PANEL.x + 36, PANEL.y + 104, PANEL.w - 72, 17, "#e6dcc0", 26);
  }
  text(
    ctx, "Click ✕ or press Esc to step back.",
    PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 18, 13.5, "#9fb2d8", "center",
  );
}

export function drawIntro(ctx, ui) {
  dim(ctx);
  panel(ctx, 290, 60, 700, 330, "#101a33", GOLD);
  drawStar(ctx, 640, 96, 18, GOLD);
  text(ctx, "THE STAR VAULT", 640, 132, 40, INK, "center", "bold");
  text(ctx, "An escape room in one observatory library", 640, 164, 17, "#c9d6f2", "center");
  const lines = [
    "Midnight. The iron door has slammed behind you, and its",
    "three locks — KEYPAD, SYMBOL DIAL, KEYHOLE — hold fast.",
    "Every answer is hidden in plain sight: a stopped clock,",
    "a star chart, a painting, a locked drawer, a curled rug.",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 196 + i * 23, 16.5, "#e6dcc0", "center");
  });
  drawKey(ctx, 452, 296, 26, GOLD);
  text(ctx, "Click the room to search · hold items from your inventory", 648, 290, 14.5, "#9fb2d8", "center");
  text(ctx, "H = hint · R = reset · Esc = close panel · digits type on the keypad", 640, 312, 14.5, "#9fb2d8", "center");
  drawButton(ctx, START_BUTTON, "STEP INSIDE", ui.hoverButton === "start", GREEN);
}

function drawEscape(ctx, game, ui) {
  // The room stays visible; the summary card floats over its left half so
  // the open door and dawn remain in frame.
  panel(ctx, 120, 84, 520, 300, "rgba(16,26,51,.96)", GREEN);
  drawStar(ctx, 380, 118, 18, GOLD);
  text(ctx, "YOU ESCAPED!", 380, 154, 38, INK, "center", "bold");
  text(ctx, "The Star Vault gives up its keeper at last.", 380, 184, 16, "#c9d6f2", "center");
  const rows = [
    ["Time in the vault", formatTime(game.elapsed)],
    ["Hints used", String(game.hintsUsed)],
    ["Locks opened", `${locksOpen(game)} of 3`],
    ["Items found", `${game.inventory.length} of 4`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 216 + i * 26;
    text(ctx, label, 200, y, 16, "#9fb2d8", "left");
    text(ctx, value, 560, y, 16, "#ffe9a8", "right", "bold");
  });
  const grade = game.hintsUsed === 0 && game.elapsed < 300
    ? "Keeper of the Vault — flawless."
    : game.hintsUsed <= 2
      ? "Star reader — a clean escape."
      : "Out is out. The comet approves.";
  text(ctx, grade, 380, 316, 15.5, GREEN, "center", "bold");
  drawButton(ctx, AGAIN_BUTTON, "PLAY AGAIN", ui.hoverButton === "again", GREEN);
  void RED;
  void lockLamp;
}
