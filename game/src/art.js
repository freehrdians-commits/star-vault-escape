// Drawing helpers and the vault's little icon set. Everything is painted
// with canvas paths at run time — no images, no fonts, no network.

export const INK = "#f3e9cf";
export const GOLD = "#e8b64c";
export const BRASS = "#c9973f";
export const TEAL = "#173f4a";
export const GREEN = "#57d977";
export const RED = "#e5534b";

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.55)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 12);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color, align = "left", weight = "") {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.save();
  ctx.font = `${size}px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let cy = y;
  for (const para of str.split("\n")) {
    if (para.trim() === "") { cy += lineHeight * 0.6; continue; }
    const words = para.split(" ");
    let line = "";
    for (const word of words) {
      const trial = line ? line + " " + word : word;
      if (ctx.measureText(trial).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        cy += lineHeight;
        line = word;
      } else {
        line = trial;
      }
    }
    if (line) { ctx.fillText(line, x, cy); cy += lineHeight; }
  }
  ctx.restore();
  return cy;
}

// Deterministic pseudo-random for star fields and book spines, so every
// render (and every screenshot) is the same room.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function drawStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawMoon(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.32, Math.PI * 1.68);
  ctx.arc(cx + r * 0.55, cy, r * 0.82, Math.PI * 1.55, Math.PI * 0.45, true);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawSun(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
    ctx.lineTo(cx + Math.cos(a) * r * 1.12, cy + Math.sin(a) * r * 1.12);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawComet(ctx, cx, cy, r, color) {
  ctx.save();
  const grad = ctx.createLinearGradient(cx, cy, cx - r * 1.7, cy - r * 1.1);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "rgba(140,200,255,0)");
  ctx.strokeStyle = grad;
  ctx.lineCap = "round";
  for (const off of [-0.35, 0, 0.35]) {
    ctx.lineWidth = Math.max(2, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.2, cy + off * r * 0.4);
    ctx.lineTo(cx - r * 1.7, cy - r * 1.1 + off * r);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = "#dff2ff";
  ctx.fill();
  ctx.restore();
}

export function drawSymbol(ctx, symbol, cx, cy, r, color) {
  if (symbol === "moon") drawMoon(ctx, cx, cy, r, color);
  else if (symbol === "sun") drawSun(ctx, cx, cy, r, color);
  else if (symbol === "star") drawStar(ctx, cx, cy, r, color);
  else if (symbol === "comet") drawComet(ctx, cx + r * 0.35, cy + r * 0.3, r, color);
}

export function drawKey(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2.5, size * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx - size * 0.42, cy, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.14, cy);
  ctx.lineTo(cx + size * 0.62, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + size * 0.38, cy);
  ctx.lineTo(cx + size * 0.38, cy + size * 0.3);
  ctx.moveTo(cx + size * 0.62, cy);
  ctx.lineTo(cx + size * 0.62, cy + size * 0.38);
  ctx.stroke();
  ctx.restore();
}

export function drawOilCan(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  rr(ctx, cx - size * 0.42, cy - size * 0.18, size * 0.84, size * 0.72, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.1, cy - size * 0.18);
  ctx.lineTo(cx + size * 0.55, cy - size * 0.62);
  ctx.lineTo(cx + size * 0.66, cy - size * 0.5);
  ctx.lineTo(cx + size * 0.18, cy - size * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - size * 0.28, cy - size * 0.34, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  drawStar(ctx, cx, cy + size * 0.18, size * 0.2, "#173f4a");
  ctx.restore();
}

export function drawNote(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  rr(ctx, cx - size * 0.38, cy - size * 0.52, size * 0.76, size * 1.04, 3);
  ctx.fill();
  ctx.strokeStyle = "#8a6d3b";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = cy - size * 0.3 + i * size * 0.2;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.24, y);
    ctx.lineTo(cx + size * (i === 3 ? 0.02 : 0.24), y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawItemIcon(ctx, itemId, cx, cy, size) {
  if (itemId === "ironKey") drawKey(ctx, cx, cy, size, "#cfd8e6");
  else if (itemId === "brassKey") drawKey(ctx, cx, cy, size, GOLD);
  else if (itemId === "oilCan") drawOilCan(ctx, cx, cy, size, "#d97742");
  else if (itemId === "note") drawNote(ctx, cx, cy, size, "#f3e9cf");
}

export function lockLamp(ctx, cx, cy, open, r = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = open ? "rgba(87,217,119,.25)" : "rgba(229,83,75,.22)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = open ? GREEN : RED;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function plaque(ctx, cx, cy, label, accent = GOLD) {
  ctx.save();
  ctx.font = "bold 13px Georgia, serif";
  const w = ctx.measureText(label).width + 22;
  rr(ctx, cx - w / 2, cy - 12, w, 24, 6);
  ctx.fillStyle = "rgba(10,16,32,.88)";
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
  text(ctx, label, cx, cy + 1, 13, INK, "center", "bold");
}
