// The room itself: one observatory library in a single 1280x480 frame.
// Every clickable thing in state.js is painted here at the same coordinates,
// with its clue readable at screenshot size: the stopped clock, the star
// chart's symbol order, the comet painting, and the door's three locks.

import {
  INK, GOLD, BRASS, GREEN, RED,
  rr, text, seeded, drawStar, drawMoon, drawComet, drawSymbol,
  drawItemIcon, lockLamp, plaque,
} from "./art.js";
import { ITEMS, DIAL_ANSWER, objective, locksOpen, formatTime } from "./state.js";

export const W = 1280;
export const H = 480;
const TOP = 46; // HUD band height
const FLOOR_Y = 336;
const INV_Y = 404; // inventory band top

export function drawScene(ctx, game, ui) {
  drawWalls(ctx, ui.t);
  drawWindow(ctx, ui.t);
  drawChart(ctx);
  drawClock(ctx);
  drawPainting(ctx);
  drawShelf(ctx);
  drawPlant(ctx);
  drawRug(ctx, game, ui.t);
  drawDesk(ctx, game);
  drawDoor(ctx, game, ui.t);
  drawLampGlow(ctx, ui.t);
  if (ui.hover && !game.panel && game.phase === "playing") {
    drawHover(ctx, ui.hover);
  }
  drawHud(ctx, game);
  drawInventory(ctx, game, ui);
}

function drawWalls(ctx, t) {
  const wall = ctx.createLinearGradient(0, TOP, 0, FLOOR_Y);
  wall.addColorStop(0, "#1d3a4d");
  wall.addColorStop(0.7, "#17303f");
  wall.addColorStop(1, "#12242f");
  ctx.fillStyle = wall;
  ctx.fillRect(0, TOP, W, FLOOR_Y - TOP);
  // Wallpaper stars, faint.
  const rnd = seeded(7);
  ctx.fillStyle = "rgba(232,182,76,.16)";
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = TOP + rnd() * (FLOOR_Y - TOP - 40);
    ctx.fillRect(x, y, 2, 2);
  }
  // Wainscot rail.
  ctx.fillStyle = "#0f2029";
  ctx.fillRect(0, FLOOR_Y - 34, W, 34);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, FLOOR_Y - 36, W, 3);
  // Floorboards in perspective.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, INV_Y);
  floor.addColorStop(0, "#4a3220");
  floor.addColorStop(1, "#2c1c10");
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, W, INV_Y - FLOOR_Y);
  ctx.strokeStyle = "rgba(0,0,0,.45)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 16; i++) {
    const xTop = i * 80;
    ctx.beginPath();
    ctx.moveTo(xTop, FLOOR_Y);
    ctx.lineTo(xTop + (xTop - W / 2) * 0.22, INV_Y);
    ctx.stroke();
  }
  for (const y of [FLOOR_Y + 18, FLOOR_Y + 42]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  void t;
}

function drawWindow(ctx, t) {
  const x = 46, y = 66, w = 238, h = 258;
  ctx.save();
  // Arch shape.
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 90);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#0a1638");
  sky.addColorStop(0.65, "#14265c");
  sky.addColorStop(1, "#1d3a6e");
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.clip();
  const rnd = seeded(42);
  for (let i = 0; i < 130; i++) {
    const sx = x + rnd() * w;
    const sy = y + rnd() * h;
    const tw = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.7);
    ctx.fillStyle = `rgba(255,244,214,${(0.35 + rnd() * 0.6) * tw})`;
    const s = rnd() < 0.12 ? 3 : 2;
    ctx.fillRect(sx, sy, s, s);
  }
  drawMoon(ctx, x + 178, y + 62, 26, "#f6ead0");
  drawComet(ctx, x + 92, y + 96, 17, "#9fd4ff");
  // Rooftops silhouette.
  ctx.fillStyle = "#060d22";
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h - 34);
  ctx.lineTo(x + 52, y + h - 58);
  ctx.lineTo(x + 104, y + h - 34);
  ctx.lineTo(x + 150, y + h - 70);
  ctx.lineTo(x + 196, y + h - 40);
  ctx.lineTo(x + w, y + h - 52);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,196,86,.9)";
  for (const [wx, wy] of [[30, 226], [78, 238], [160, 232], [206, 244]]) {
    ctx.fillRect(x + wx, y + wy, 7, 9);
  }
  ctx.restore();
  // Frame + bars.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 90);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.strokeStyle = "#6e4f26";
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = "rgba(20,26,40,.85)";
  ctx.lineWidth = 5;
  for (const bx of [x + 60, x + 119, x + 178]) {
    ctx.beginPath();
    ctx.moveTo(bx, y + 26);
    ctx.lineTo(bx, y + h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x, y + 150);
  ctx.lineTo(x + w, y + 150);
  ctx.stroke();
  ctx.restore();
  // Telescope silhouette on its tripod.
  ctx.save();
  ctx.strokeStyle = "#0a0f1e";
  ctx.lineCap = "round";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(196, 322);
  ctx.lineTo(238, 252);
  ctx.stroke();
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(150, 292);
  ctx.lineTo(238, 224);
  ctx.stroke();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(226, 233);
  ctx.lineTo(244, 219);
  ctx.stroke();
  ctx.restore();
}

function drawChart(ctx) {
  const x = 316, y = 76, w = 150, h = 142;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.5)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = "#e9dcbc";
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 6);
  ctx.strokeStyle = "#8a6d3b";
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, "STAR CHART", x + w / 2, y + 20, 16, "#4a3418", "center", "bold");
  ctx.strokeStyle = "#b39b63";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 34);
  ctx.lineTo(x + w - 14, y + 34);
  ctx.stroke();
  // The clue in plain sight: the dial's order, numbered and named.
  DIAL_ANSWER.forEach((symbol, i) => {
    const cy = y + 54 + i * 23;
    drawSymbol(ctx, symbol, x + 34, cy, 11, "#8a5a1d");
    text(ctx, `${i + 1}  ${symbol.toUpperCase()}`, x + 56, cy + 1, 15, "#4a3418", "left", "bold");
  });
}

function drawClock(ctx) {
  const cx = 544, cy = 122, r = 52;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.5)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#5d4020";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, 0, Math.PI * 2);
  ctx.fillStyle = "#f3e9cf";
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const big = i % 3 === 0;
    ctx.strokeStyle = "#4a3418";
    ctx.lineWidth = big ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * (r - 16), cy - Math.cos(a) * (r - 16));
    ctx.lineTo(cx + Math.sin(a) * (r - 11), cy - Math.cos(a) * (r - 11));
    ctx.stroke();
  }
  // Stopped at 11:47 — hour hand near 12, minute hand on 47 minutes.
  const hourA = ((11 + 47 / 60) / 12) * Math.PI * 2;
  const minA = (47 / 60) * Math.PI * 2;
  ctx.strokeStyle = "#2c1c10";
  ctx.lineCap = "round";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(hourA) * 26, cy - Math.cos(hourA) * 26);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(minA) * 38, cy - Math.cos(minA) * 38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = BRASS;
  ctx.fill();
  plaque(ctx, cx, cy + r + 16, "STOPPED 11:47");
}

function drawPainting(ctx) {
  const x = 622, y = 76, w = 150, h = 124;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.5)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 4);
  ctx.fillStyle = "#6e4f26";
  ctx.fill();
  ctx.restore();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#101f4d");
  sky.addColorStop(1, "#274069");
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  const rnd = seeded(9);
  ctx.fillStyle = "rgba(255,244,214,.85)";
  for (let i = 0; i < 46; i++) {
    ctx.fillRect(x + rnd() * w, y + rnd() * h * 0.7, 2, 2);
  }
  drawComet(ctx, x + 104, y + 44, 16, "#9fd4ff");
  // Observatory dome on its hill.
  ctx.fillStyle = "#0a1428";
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + w / 2, y + h - 44, x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 70, y + h - 26, 24, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x + 46, y + h - 28, 48, 28);
  ctx.fillStyle = "rgba(255,196,86,.95)";
  ctx.fillRect(x + 64, y + h - 20, 9, 12);
  plaque(ctx, x + w / 2, y + h + 22, "\u201CWHEN THE COMET CAME\u2026\u201D");
}

function drawShelf(ctx) {
  const x = 798, y = 66, w = 128, h = 262;
  ctx.fillStyle = "#3d2812";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#241708";
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  const colors = ["#7a2e2e", "#27536b", "#2e6b46", "#8a5a1d", "#4d2e6b", "#94502a", "#1f5c5c"];
  const rnd = seeded(31);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + 14 + shelf * 64;
    let bx = x + 8;
    while (bx < x + w - 16) {
      const bw = 10 + rnd() * 9;
      const bh = 40 + rnd() * 12;
      ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
      ctx.fillRect(bx, sy + 52 - bh, bw, bh);
      ctx.fillStyle = "rgba(232,182,76,.75)";
      ctx.fillRect(bx + 2, sy + 52 - bh + 6, bw - 4, 3);
      bx += bw + 2;
    }
    ctx.fillStyle = "#54371a";
    ctx.fillRect(x + 4, sy + 52, w - 8, 6);
  }
}

function drawPlant(ctx) {
  const cx = 324;
  ctx.fillStyle = "#7a3b26";
  ctx.beginPath();
  ctx.moveTo(cx - 24, 356);
  ctx.lineTo(cx + 24, 356);
  ctx.lineTo(cx + 17, 392);
  ctx.lineTo(cx - 17, 392);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#94502a";
  ctx.fillRect(cx - 27, 346, 54, 12);
  ctx.strokeStyle = "#2e7d4f";
  ctx.lineCap = "round";
  const rnd = seeded(5);
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.7;
    const len = 42 + rnd() * 34;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 348);
    ctx.quadraticCurveTo(
      cx + Math.cos(a) * len * 0.6, 348 + Math.sin(a) * len * 0.7,
      cx + Math.cos(a) * len, 348 + Math.sin(a) * len + 16,
    );
    ctx.stroke();
  }
}

function drawRug(ctx, game, t) {
  const x = 330, y = 356, w = 300, h = 42;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 26, y);
  ctx.lineTo(x + w - 26, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = "#5d2333";
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 44, y + 9);
  ctx.lineTo(x + w - 44, y + 9);
  ctx.lineTo(x + w - 20, y + h - 9);
  ctx.lineTo(x + 20, y + h - 9);
  ctx.closePath();
  ctx.strokeStyle = "rgba(232,182,76,.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    drawStar(ctx, x + 70 + i * 42, y + h / 2, 8, "rgba(232,182,76,.8)");
  }
  // Curled corner with the iron key's glint, until it is taken.
  ctx.beginPath();
  ctx.moveTo(x + 6, y + h);
  ctx.quadraticCurveTo(x + 34, y + h - 26, x + 58, y + h - 4);
  ctx.quadraticCurveTo(x + 30, y + h - 6, x + 6, y + h);
  ctx.fillStyle = "#7a2e44";
  ctx.fill();
  if (!game.inventory.includes("ironKey")) {
    const glint = 0.6 + 0.4 * Math.sin(t * 4);
    drawStar(ctx, x + 40, y + h - 14, 7 * glint + 3, "#ffe9a8");
  }
  ctx.restore();
}

function drawDesk(ctx, game) {
  const x = 452, y = 292, w = 248, h = 92;
  // Lamp with a warm pool of light.
  const glow = ctx.createRadialGradient(500, 252, 6, 500, 252, 130);
  glow.addColorStop(0, "rgba(255,205,110,.4)");
  glow.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(370, 122, 260, 260);
  ctx.strokeStyle = "#2c1c10";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(500, 292);
  ctx.lineTo(500, 256);
  ctx.stroke();
  ctx.fillStyle = "#1f5c4a";
  ctx.beginPath();
  ctx.moveTo(472, 258);
  ctx.quadraticCurveTo(500, 226, 528, 258);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(500, 256, 7, 0, Math.PI * 2);
  ctx.fill();
  // Open journal on the desk.
  ctx.save();
  ctx.translate(608, 280);
  ctx.fillStyle = "#f3e9cf";
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(-26, -20, -48, -12);
  ctx.lineTo(-48, 12);
  ctx.quadraticCurveTo(-24, 5, 0, 12);
  ctx.quadraticCurveTo(24, 5, 48, 12);
  ctx.lineTo(48, -12);
  ctx.quadraticCurveTo(26, -20, 0, -12);
  ctx.fill();
  ctx.strokeStyle = "#8a6d3b";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(74,52,24,.7)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-40, -6 + i * 7);
    ctx.lineTo(-8, -9 + i * 7);
    ctx.moveTo(8, -9 + i * 7);
    ctx.lineTo(40, -6 + i * 7);
    ctx.stroke();
  }
  ctx.restore();
  // Desk body and the locked drawer.
  ctx.fillStyle = "#4a3018";
  ctx.fillRect(x - 8, y, w + 16, 14);
  ctx.fillStyle = "#3d2812";
  ctx.fillRect(x, y + 14, w, h - 14);
  const dx = x + 58, dy = y + 26, dw = 132, dh = 46;
  if (game.drawerOpen) {
    ctx.fillStyle = "#1c1006";
    ctx.fillRect(dx, dy, dw, dh);
    ctx.fillStyle = "#54371a";
    ctx.fillRect(dx - 6, dy + dh - 8, dw + 12, 16);
    text(ctx, "DRAWER OPEN", dx + dw / 2, dy + 20, 14, GOLD, "center", "bold");
  } else {
    rr(ctx, dx, dy, dw, dh, 5);
    ctx.fillStyle = "#54371a";
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dx + dw / 2, dy + dh / 2 - 4, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#241708";
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.stroke();
    ctx.fillRect(dx + dw / 2 - 3, dy + dh / 2 + 1, 6, 12);
    text(ctx, "LOCKED DRAWER", dx + dw / 2, dy + dh + 16, 13, INK, "center", "bold");
  }
  ctx.fillStyle = "#2c1c10";
  ctx.fillRect(x + 10, y + h - 6, 16, 12);
  ctx.fillRect(x + w - 26, y + h - 6, 16, 12);
}

function drawDoor(ctx, game, t) {
  const x = 952, y = 60, w = 252, h = 338;
  const escaped = game.phase === "escaped";
  const ready = locksOpen(game) === 3;
  // Stone frame.
  ctx.fillStyle = "#2a3444";
  ctx.fillRect(x - 14, y - 14, w + 28, h + 14);
  ctx.strokeStyle = "#46536b";
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 14, y - 14, w + 28, h + 14);
  if (escaped) {
    // Open doorway: dawn light and rooftops beyond.
    const dawn = ctx.createLinearGradient(0, y, 0, y + h);
    dawn.addColorStop(0, "#ffe9b8");
    dawn.addColorStop(0.55, "#ffb877");
    dawn.addColorStop(1, "#7a5a8a");
    ctx.fillStyle = dawn;
    ctx.fillRect(x, y, w, h);
    drawStar(ctx, x + w / 2, y + 92, 30, "rgba(255,255,255,.9)");
    ctx.fillStyle = "#3a2a4d";
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h - 70);
    ctx.lineTo(x + 70, y + h - 116);
    ctx.lineTo(x + 140, y + h - 70);
    ctx.lineTo(x + 196, y + h - 104);
    ctx.lineTo(x + w, y + h - 66);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    // The door itself, swung toward the viewer on its left hinge.
    ctx.save();
    ctx.transform(1, 0, -0.32, 1, x + 66, 0);
    ctx.fillStyle = "#232c3d";
    ctx.fillRect(x - 66, y, 66, h);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 62, y + 8, 54, h - 16);
    ctx.restore();
    plaque(ctx, x + w / 2, y + 34, "THE DOOR IS OPEN", GREEN);
    return;
  }
  // Iron door slab.
  const iron = ctx.createLinearGradient(x, y, x + w, y + h);
  iron.addColorStop(0, "#33415c");
  iron.addColorStop(0.5, "#26334a");
  iron.addColorStop(1, "#1b2538");
  ctx.fillStyle = iron;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#101827";
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  // Rivets.
  ctx.fillStyle = "#8fa3c4";
  for (let i = 0; i < 7; i++) {
    for (const rx of [x + 22, x + w - 22]) {
      ctx.beginPath();
      ctx.arc(rx, y + 30 + i * 46, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Three heavy bolts that slide back as locks open.
  const boltStates = [game.locks.keypad, game.locks.dial, game.locks.keyhole];
  boltStates.forEach((open, i) => {
    const by = y + 84 + i * 96;
    ctx.fillStyle = open ? "#3d5a46" : "#141d2e";
    rr(ctx, x + 26, by, w - 52, 22, 6);
    ctx.fill();
    ctx.fillStyle = open ? GREEN : "#5a6c8c";
    const slide = open ? 34 : 0;
    rr(ctx, x + 34 + slide, by + 4, w - 68 - slide * 2, 14, 5);
    ctx.fill();
  });
  text(ctx, "IRON DOOR — 3 LOCKS", x + w / 2, y + 34, 17, INK, "center", "bold");
  drawKeypadPlate(ctx, game);
  drawDialPlate(ctx, game);
  drawKeyholePlate(ctx, game);
  if (ready) {
    const pulse = 0.55 + 0.45 * Math.sin(t * 5);
    ctx.save();
    ctx.strokeStyle = `rgba(87,217,119,${pulse})`;
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.restore();
    plaque(ctx, x + w / 2, y + h - 24, "PUSH THE DOOR!", GREEN);
  }
}

function plate(ctx, x, y, w, h, open) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.55)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = open ? "#1e3a2a" : "#101827";
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 10);
  ctx.strokeStyle = open ? GREEN : BRASS;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawKeypadPlate(ctx, game) {
  const x = 972, y = 120, w = 92, h = 118;
  plate(ctx, x, y, w, h, game.locks.keypad);
  text(ctx, "LOCK 1", x + w / 2, y + 16, 14, GOLD, "center", "bold");
  text(ctx, "KEYPAD", x + w / 2, y + 34, 15, INK, "center", "bold");
  // Display.
  rr(ctx, x + 14, y + 46, w - 28, 22, 4);
  ctx.fillStyle = game.locks.keypad ? "#123d22" : "#0a2e1a";
  ctx.fill();
  text(
    ctx,
    game.locks.keypad ? "OPEN" : "• • • •",
    x + w / 2, y + 58, 15, GREEN, "center", "bold",
  );
  // Mini keys.
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      rr(ctx, x + 16 + c * 22, y + 76 + r * 13, 17, 10, 2);
      ctx.fillStyle = "#2c3d5c";
      ctx.fill();
    }
  }
  lockLamp(ctx, x + w - 14, y + 16, game.locks.keypad, 7);
}

function drawDialPlate(ctx, game) {
  const x = 1082, y = 120, w = 104, h = 118;
  plate(ctx, x, y, w, h, game.locks.dial);
  text(ctx, "LOCK 2", x + w / 2, y + 16, 14, GOLD, "center", "bold");
  text(ctx, "SYMBOL DIAL", x + w / 2, y + 34, 14, INK, "center", "bold");
  game.dialWheels.forEach((symbol, i) => {
    const cx = x + 17 + i * 24;
    ctx.beginPath();
    ctx.arc(cx, y + 66, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#1b2538";
    ctx.fill();
    ctx.strokeStyle = game.dialOiled || game.locks.dial ? BRASS : "#7a4a2a";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawSymbol(ctx, symbol, cx, y + 66, 8, GOLD);
  });
  text(
    ctx,
    game.locks.dial ? "OPEN" : game.dialOiled ? "OILED — TURN IT" : "RUSTED SHUT",
    x + w / 2, y + 96, 12.5, game.locks.dial ? GREEN : "#e8a04c", "center", "bold",
  );
  lockLamp(ctx, x + w - 14, y + 16, game.locks.dial, 7);
}

function drawKeyholePlate(ctx, game) {
  const x = 1018, y = 262, w = 92, h = 92;
  plate(ctx, x, y, w, h, game.locks.keyhole);
  text(ctx, "LOCK 3", x + w / 2, y + 16, 14, GOLD, "center", "bold");
  text(ctx, "KEYHOLE", x + w / 2, y + 34, 14, INK, "center", "bold");
  const cx = x + w / 2, cy = y + 62;
  ctx.beginPath();
  ctx.arc(cx, cy - 8, 11, 0, Math.PI * 2);
  ctx.fillStyle = "#05080f";
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy);
  ctx.lineTo(cx + 6, cy);
  ctx.lineTo(cx + 10, cy + 20);
  ctx.lineTo(cx - 10, cy + 20);
  ctx.closePath();
  ctx.fillStyle = "#05080f";
  ctx.fill();
  ctx.stroke();
  if (game.locks.keyhole) {
    text(ctx, "OPEN", cx, y + h - 10, 12, GREEN, "center", "bold");
  }
  lockLamp(ctx, x + w - 14, y + 16, game.locks.keyhole, 7);
}

function drawLampGlow(ctx, t) {
  const flicker = 0.9 + 0.1 * Math.sin(t * 7.3);
  const glow = ctx.createRadialGradient(640, 200, 40, 640, 200, 720);
  glow.addColorStop(0, `rgba(255,214,140,${0.1 * flicker})`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, TOP, W, INV_Y - TOP);
  // Vignette.
  const vin = ctx.createRadialGradient(640, 240, 380, 640, 240, 820);
  vin.addColorStop(0, "rgba(0,0,0,0)");
  vin.addColorStop(1, "rgba(0,0,0,.42)");
  ctx.fillStyle = vin;
  ctx.fillRect(0, TOP, W, INV_Y - TOP);
}

function drawHover(ctx, hover) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,233,168,.95)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  rr(ctx, hover.x - 3, hover.y - 3, hover.w + 6, hover.h + 6, 8);
  ctx.stroke();
  ctx.restore();
  plaque(ctx, hover.x + hover.w / 2, Math.max(TOP + 16, hover.y - 16), hover.label.toUpperCase());
}

function drawHud(ctx, game) {
  ctx.fillStyle = "#0b1226";
  ctx.fillRect(0, 0, W, TOP);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, TOP - 2, W, 2);
  drawStar(ctx, 26, TOP / 2, 11, GOLD);
  text(ctx, "THE STAR VAULT", 46, TOP / 2 + 1, 19, INK, "left", "bold");
  text(ctx, objective(game), 300, TOP / 2 + 1, 16.5, "#ffe9a8", "left");
  // Lock pips.
  const labels = ["KEYPAD", "DIAL", "KEY"];
  const states = [game.locks.keypad, game.locks.dial, game.locks.keyhole];
  states.forEach((open, i) => {
    const x = 928 + i * 86;
    lockLamp(ctx, x, TOP / 2, open, 8);
    text(ctx, labels[i], x + 14, TOP / 2 + 1, 13, open ? GREEN : INK, "left", "bold");
  });
  text(ctx, formatTime(game.elapsed), 1246, TOP / 2 + 1, 18, INK, "right", "bold");
}

export const INV_SLOTS = 6;
export function inventorySlotRect(i) {
  return { x: 196 + i * 86, y: INV_Y + 8, w: 78, h: 60 };
}
export const HINT_BUTTON = { x: 1092, y: INV_Y + 12, w: 82, h: 52 };
export const RESET_BUTTON = { x: 1184, y: INV_Y + 12, w: 82, h: 52 };

function drawInventory(ctx, game, ui) {
  ctx.fillStyle = "#0b1226";
  ctx.fillRect(0, INV_Y, W, H - INV_Y);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, INV_Y, W, 2);
  text(ctx, "INVENTORY", 18, INV_Y + 22, 15, GOLD, "left", "bold");
  text(ctx, "click an item to hold it", 18, INV_Y + 46, 12.5, "#9fb2d8", "left");
  for (let i = 0; i < INV_SLOTS; i++) {
    const r = inventorySlotRect(i);
    const itemId = game.inventory[i];
    const selected = itemId && game.selected === itemId;
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fillStyle = selected ? "#3a2f14" : "#131e38";
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : "#2c3d6e";
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    if (itemId) {
      drawItemIcon(ctx, itemId, r.x + r.w / 2, r.y + 24, 30);
      text(ctx, ITEMS[itemId].name, r.x + r.w / 2, r.y + 50, 11.5, INK, "center", "bold");
    } else {
      text(ctx, "·", r.x + r.w / 2, r.y + 30, 20, "#33477a", "center");
    }
  }
  // Message line, right of the slots.
  ctx.save();
  rr(ctx, 726, INV_Y + 8, 352, 60, 9);
  ctx.fillStyle = "#101a33";
  ctx.fill();
  ctx.strokeStyle = "#2c3d6e";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  drawMessage(ctx, game.message);
  drawButton(ctx, HINT_BUTTON, "HINT (H)", ui.hoverButton === "hint");
  drawButton(ctx, RESET_BUTTON, "RESET (R)", ui.hoverButton === "reset");
  void RED;
}

function drawMessage(ctx, message) {
  ctx.save();
  ctx.font = "14.5px Georgia, serif";
  ctx.fillStyle = "#ffe9a8";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const words = message.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (ctx.measureText(trial).width > 332 && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, 3);
  shown.forEach((l, i) => {
    ctx.fillText(l, 738, INV_Y + 38 + (i - (shown.length - 1) / 2) * 18);
  });
  ctx.restore();
}

export function drawButton(ctx, r, label, hovered, accent = GOLD) {
  rr(ctx, r.x, r.y, r.w, r.h, 9);
  ctx.fillStyle = hovered ? "#2c3d6e" : "#16244d";
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 14, INK, "center", "bold");
}
