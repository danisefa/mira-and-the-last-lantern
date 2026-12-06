// render.js — paints the whole game on one canvas: a dusk shoreline, the keeper's
// cottage, the brass lantern, the sea chest, Mira, Pip, and the inventory strip.
// All texture is seeded, so the same moment always paints the same frame.
import { BEAM, DIALOGUE, HOTSPOTS, INVENTORY, PALETTE, VIEW } from './config.js';
import { elapsedSeconds } from './world.js';
import { mulberry32 } from './random.js';

const rng = mulberry32(20261207);
const STARS = Array.from({ length: 90 }, () => ({
  x: rng() * VIEW.width, y: rng() * 300, r: 0.6 + rng() * 1.4, tw: rng() * 6.28,
}));
const STONES = Array.from({ length: 70 }, () => ({
  x: rng() * 560, y: 170 + rng() * 450, w: 18 + rng() * 42, h: 12 + rng() * 22, a: 0.08 + rng() * 0.14,
}));
const SHIMMER = Array.from({ length: 60 }, () => ({
  x: 560 + rng() * 720, y: 410 + rng() * 210, w: 20 + rng() * 70, a: 0.04 + rng() * 0.1,
}));
const GRASS = Array.from({ length: 46 }, () => ({
  x: rng() * VIEW.width, y: 636 + rng() * 70, h: 8 + rng() * 16, lean: (rng() - 0.5) * 10,
}));
const FIREFLIES = Array.from({ length: 12 }, () => ({
  x: 60 + rng() * 1160, y: 120 + rng() * 380, p: rng() * 6.28, s: 0.4 + rng() * 0.8,
}));

// Top-right buttons, in scene coordinates; input.js reads these same rects.
export const BUTTONS = [
  { id: 'mute', label: 'Sound', x: 1130, y: 18, w: 64, h: 34 },
  { id: 'restart', label: 'Again', x: 1200, y: 18, w: 64, h: 34 },
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function render(ctx, world, ui, now) {
  drawSky(ctx, now);
  drawSea(ctx, world, now);
  drawCottage(ctx, world, now);
  drawPorch(ctx);
  drawLantern(ctx, world, now);
  drawChest(ctx, world);
  drawMira(ctx, world, now);
  drawPip(ctx, world, now);
  drawSparkles(ctx, now);
  if (world.lit) drawBeam(ctx, now);
  drawTitle(ctx, world);
  drawInventory(ctx, world, ui);
  drawDialogue(ctx, world);
  drawHover(ctx, world, ui, now);
  drawButtons(ctx, world);
  if (world.ended) drawEnding(ctx, world);
  drawVignette(ctx);
}

function drawSky(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, 410);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(0.92, PALETTE.skyLow);
  g.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, 412);
  for (const s of STARS) {
    const a = 0.35 + 0.55 * Math.abs(Math.sin(now * 0.7 + s.tw));
    ctx.globalAlpha = a * (1 - s.y / 700);
    ctx.fillStyle = '#f4ead0';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Low moon with a soft halo, upper right.
  const halo = ctx.createRadialGradient(1120, 110, 8, 1120, 110, 90);
  halo.addColorStop(0, 'rgba(244,234,208,0.55)');
  halo.addColorStop(1, 'rgba(244,234,208,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(1020, 10, 200, 200);
  ctx.fillStyle = PALETTE.moon;
  ellipse(ctx, 1120, 110, 34, 34);
  ctx.fillStyle = 'rgba(190,170,140,0.5)';
  ellipse(ctx, 1108, 100, 7, 7);
  ellipse(ctx, 1132, 122, 5, 5);
  ellipse(ctx, 1116, 126, 4, 4);
  // Fireflies drifting over the grass.
  for (const f of FIREFLIES) {
    const fx = f.x + Math.sin(now * f.s + f.p) * 14;
    const fy = f.y + Math.cos(now * f.s * 0.8 + f.p) * 8;
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(now * 1.3 + f.p));
    ctx.fillStyle = '#ffe9a8';
    ellipse(ctx, fx, fy, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;
}

function drawSea(ctx, world, now) {
  const g = ctx.createLinearGradient(0, 400, 0, 650);
  g.addColorStop(0, PALETTE.seaShallow);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 400, VIEW.width, 250);
  // Horizon glow where the sun went down.
  const hg = ctx.createLinearGradient(0, 396, 0, 430);
  hg.addColorStop(0, 'rgba(232,168,102,0.55)');
  hg.addColorStop(1, 'rgba(232,168,102,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 396, VIEW.width, 34);
  for (const s of SHIMMER) {
    const wob = Math.sin(now * 0.9 + s.x * 0.02) * 6;
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#cfe8dd';
    ctx.fillRect(s.x + wob, s.y, s.w, 2);
  }
  ctx.globalAlpha = 1;
  // The Merrow, waiting offshore: a small dark hull, one mast, one lamp.
  ctx.fillStyle = '#101826';
  ctx.beginPath();
  ctx.moveTo(1000, 452);
  ctx.lineTo(1108, 452);
  ctx.lineTo(1092, 470);
  ctx.lineTo(1018, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(1050, 408, 5, 46);
  ctx.beginPath();
  ctx.moveTo(1055, 412);
  ctx.lineTo(1085, 436);
  ctx.lineTo(1055, 436);
  ctx.closePath();
  ctx.fill();
  const flashing = shipFlashOn(world, now);
  if (flashing) {
    const glow = ctx.createRadialGradient(1052, 402, 2, 1052, 402, 46);
    glow.addColorStop(0, 'rgba(255,220,140,0.95)');
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(1000, 350, 104, 104);
  }
  ctx.fillStyle = flashing ? '#ffe9a8' : '#8a7a5a';
  ellipse(ctx, 1052, 402, 5, 5);
  // The ship's lamp reflected on the water.
  ctx.globalAlpha = flashing ? 0.5 : 0.12;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(1046, 474, 12, 2);
  ctx.fillRect(1042, 482, 20, 2);
  ctx.globalAlpha = 1;
}

// The Merrow answers with three flashes once the lantern is lit.
export function shipFlashOn(world, now) {
  if (!world.lit || world.litAt === undefined) return false;
  const t = now - world.litAt;
  return (t > 1.2 && t < 1.5) || (t > 1.9 && t < 2.2) || (t > 2.6 && t < 2.9);
}

function drawCottage(ctx, world, now) {
  // Stone wall.
  ctx.fillStyle = PALETTE.cottageStone;
  ctx.fillRect(0, 150, 560, 490);
  ctx.fillStyle = PALETTE.cottageStoneDark;
  for (const s of STONES) {
    ctx.globalAlpha = s.a;
    ctx.fillRect(s.x, s.y, s.w, s.h);
  }
  ctx.globalAlpha = 1;
  // Roof: dark shingles over the wall.
  ctx.fillStyle = PALETTE.cottageRoof;
  ctx.beginPath();
  ctx.moveTo(-20, 170);
  ctx.lineTo(280, 84);
  ctx.lineTo(580, 170);
  ctx.lineTo(580, 196);
  ctx.lineTo(-20, 196);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < 580; x += 46) ctx.fillRect(x, 168, 3, 26);
  // Round window, glowing warm.
  const wx = 284;
  const wy = 266;
  ctx.fillStyle = '#3a2f24';
  ellipse(ctx, wx, wy, 56, 56);
  const glowA = world.lit ? 0.95 : 0.75;
  const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, 48);
  wg.addColorStop(0, `rgba(255,214,138,${glowA})`);
  wg.addColorStop(1, 'rgba(214,140,60,0.85)');
  ctx.fillStyle = wg;
  ellipse(ctx, wx, wy, 46, 46);
  ctx.strokeStyle = '#3a2f24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx - 46, wy);
  ctx.lineTo(wx + 46, wy);
  ctx.moveTo(wx, wy - 46);
  ctx.lineTo(wx, wy + 46);
  ctx.stroke();
  ctx.lineWidth = 1;
  // Wooden door, planks and iron bands.
  ctx.fillStyle = PALETTE.doorWood;
  rr(ctx, 448, 330, 100, 310, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.doorWoodDark;
  for (let i = 1; i < 4; i += 1) ctx.fillRect(448 + i * 25, 330, 2, 310);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(448, 420, 100, 8);
  ctx.fillRect(448, 540, 100, 8);
  ctx.fillStyle = PALETTE.brass;
  ellipse(ctx, 534, 486, 6, 6);
  // A small brass nameplate: the keeper's mark.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(478, 360, 40, 14);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MIRA', 498, 371);
}

function drawPorch(ctx) {
  ctx.fillStyle = PALETTE.plank;
  ctx.fillRect(0, 620, VIEW.width, 100);
  ctx.fillStyle = PALETTE.plankDark;
  for (let y = 640; y < 720; y += 26) ctx.fillRect(0, y, VIEW.width, 2);
  for (const g of GRASS) {
    ctx.strokeStyle = '#3f6b3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.x, 646);
    ctx.lineTo(g.x + g.lean, 646 - g.h);
    ctx.stroke();
  }
  // Rope coil by the door.
  ctx.strokeStyle = '#a98f66';
  ctx.lineWidth = 5;
  for (const r of [16, 11, 6]) {
    ctx.beginPath();
    ctx.ellipse(620, 640, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLantern(ctx, world, now) {
  const x = 938;
  // Iron post.
  ctx.fillStyle = '#23202a';
  ctx.fillRect(x - 7, 300, 14, 340);
  ctx.fillStyle = '#2e2a38';
  ctx.fillRect(x - 12, 296, 24, 10);
  // Hanging ring.
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, 176, 14, Math.PI, 0);
  ctx.stroke();
  // Brass cap.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.moveTo(x - 34, 206);
  ctx.lineTo(x, 178);
  ctx.lineTo(x + 34, 206);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(x - 40, 202, 80, 8);
  // Glass: cold blue-grey while unlit, warm gold once lit.
  const glass = world.lit ? PALETTE.glassLit : PALETTE.glassCold;
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(x - 30, 210);
  ctx.lineTo(x + 30, 210);
  ctx.lineTo(x + 24, 272);
  ctx.lineTo(x - 24, 272);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, 210);
  ctx.lineTo(x, 272);
  ctx.stroke();
  // Flame, flickering, once lit.
  if (world.lit) {
    const flick = Math.sin(now * 9) * 2 + Math.sin(now * 23) * 1.2;
    const fg = ctx.createRadialGradient(x, 246, 2, x, 246, 60);
    fg.addColorStop(0, 'rgba(255,214,138,0.9)');
    fg.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(x - 60, 186, 120, 120);
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.moveTo(x, 228 + flick * 0.4);
    ctx.quadraticCurveTo(x + 10, 246, x, 262);
    ctx.quadraticCurveTo(x - 10, 246, x, 228 + flick * 0.4);
    ctx.fill();
  }
  // Brass base.
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(x - 32, 272, 64, 10);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(x - 26, 282, 52, 8);
  // Warm pool of light on the porch once lit.
  if (world.lit) {
    const pool = ctx.createRadialGradient(x, 636, 10, x, 636, 150);
    pool.addColorStop(0, 'rgba(255,200,110,0.28)');
    pool.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(x - 160, 500, 320, 220);
  }
}

function drawChest(ctx, world) {
  const x = 168;
  const y = 470;
  // A low stone step carries the chest clear of the porch boards.
  ctx.fillStyle = '#5d5348';
  ctx.fillRect(x - 12, y + 80, 196, 14);
  ctx.fillStyle = '#4a4238';
  ctx.fillRect(x - 12, y + 90, 196, 4);
  // Lid: shut flat, or hinged back against the wall once open.
  ctx.fillStyle = PALETTE.doorWood;
  if (world.chestOpen) {
    ctx.save();
    ctx.translate(x + 6, y + 8);
    ctx.rotate(-0.62);
    rr(ctx, 0, -62, 156, 62, 10);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#14101c';
    ctx.fillRect(x + 10, y + 4, 152, 26);
    // The oil can's glint, left behind in the straw.
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fillRect(x + 66, y + 10, 22, 10);
  } else {
    rr(ctx, x, y - 26, 172, 40, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(x + 78, y - 26, 16, 18);
  }
  rr(ctx, x, y, 172, 80, 8);
  ctx.fillStyle = PALETTE.doorWood;
  ctx.fill();
  ctx.fillStyle = PALETTE.doorWoodDark;
  ctx.fillRect(x, y + 36, 172, 3);
  // Brass bands and lock.
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(x + 22, y - 2, 12, 82);
  ctx.fillRect(x + 138, y - 2, 12, 82);
  if (!world.chestOpen) {
    ctx.fillStyle = PALETTE.brassDark;
    rr(ctx, x + 76, y + 8, 20, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#1c1a22';
    ellipse(ctx, x + 86, y + 22, 3, 4);
  }
}

function drawMira(ctx, world, now) {
  const m = world.mira;
  const bob = m.walking ? Math.abs(Math.sin(m.phase)) * 4 : Math.sin(now * 1.4) * 1.2;
  const x = m.x;
  const feet = m.y - bob;
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ellipse(ctx, x, m.y + 4, 42, 8);
  const legSwing = m.walking ? Math.sin(m.phase) * 9 : 0;
  // Boots.
  ctx.fillStyle = '#241a12';
  rr(ctx, x - 22 + legSwing * 0.4, feet - 26, 16, 26, 4);
  ctx.fill();
  rr(ctx, x + 6 - legSwing * 0.4, feet - 26, 16, 26, 4);
  ctx.fill();
  // Teal coat.
  ctx.fillStyle = PALETTE.coatTeal;
  ctx.beginPath();
  ctx.moveTo(x - 30, feet - 150);
  ctx.lineTo(x + 30, feet - 150);
  ctx.lineTo(x + 44, feet - 26);
  ctx.lineTo(x - 44, feet - 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coatDark;
  ctx.fillRect(x - 40, feet - 78, 80, 6);
  // Collar and buttons.
  ctx.fillStyle = PALETTE.coatDark;
  ctx.beginPath();
  ctx.moveTo(x - 16, feet - 150);
  ctx.lineTo(x, feet - 132);
  ctx.lineTo(x + 16, feet - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brassBright;
  for (let i = 0; i < 3; i += 1) ellipse(ctx, x, feet - 128 + i * 22, 2.5, 2.5);
  // Arms: one resting, one holding a small oil rag.
  ctx.strokeStyle = PALETTE.coatDark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 28, feet - 142);
  ctx.lineTo(x - 38, feet - 84);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 28, feet - 142);
  ctx.lineTo(x + 40, feet - 96);
  ctx.stroke();
  ctx.fillStyle = '#d8c9a8';
  ellipse(ctx, x + 42, feet - 92, 7, 6);
  // Mustard scarf, tail fluttering.
  ctx.fillStyle = PALETTE.scarfMustard;
  ctx.fillRect(x - 20, feet - 162, 40, 14);
  const flutter = Math.sin(now * 2.2) * 4;
  ctx.beginPath();
  ctx.moveTo(x - 14, feet - 156);
  ctx.quadraticCurveTo(x - 40, feet - 150 + flutter, x - 52, feet - 138 + flutter);
  ctx.quadraticCurveTo(x - 34, feet - 138 + flutter, x - 12, feet - 148);
  ctx.closePath();
  ctx.fill();
  // Head and auburn hair.
  ctx.fillStyle = '#e8c39a';
  ellipse(ctx, x, feet - 176, 17, 19);
  ctx.fillStyle = PALETTE.hairAuburn;
  ctx.beginPath();
  ctx.arc(x, feet - 182, 18, Math.PI, 0);
  ctx.fill();
  // Hair falling on both sides, and the bun pinned at the back.
  ctx.fillRect(x - 18, feet - 184, 8, 26);
  ctx.fillRect(x + 10, feet - 184, 8, 22);
  ellipse(ctx, x - m.facing * 18, feet - 194, 8, 8);
  // Eyes, looking the way she faces.
  ctx.fillStyle = '#1c1a22';
  ellipse(ctx, x + m.facing * 5 - 4, feet - 176, 1.8, 2.6);
  ellipse(ctx, x + m.facing * 5 + 5, feet - 176, 1.8, 2.6);
  // Warm rim light on her coat once the lamp burns.
  if (world.lit) {
    ctx.fillStyle = 'rgba(255,200,110,0.18)';
    ctx.beginPath();
    ctx.moveTo(x + 30, feet - 150);
    ctx.lineTo(x + 44, feet - 26);
    ctx.lineTo(x + 30, feet - 26);
    ctx.lineTo(x + 18, feet - 150);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPip(ctx, world, now) {
  const x = 380;
  const y = 636;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ellipse(ctx, x, y + 8, 44, 7);
  // Curled body.
  ctx.fillStyle = PALETTE.catGrey;
  ellipse(ctx, x - 6, y, 40, 20);
  // Head, tucked against the body.
  ellipse(ctx, x + 28, y - 6, 16, 14);
  // Ears.
  ctx.beginPath();
  ctx.moveTo(x + 16, y - 16);
  ctx.lineTo(x + 20, y - 28);
  ctx.lineTo(x + 26, y - 17);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 30, y - 18);
  ctx.lineTo(x + 36, y - 28);
  ctx.lineTo(x + 40, y - 16);
  ctx.closePath();
  ctx.fill();
  // Closed eye, a single calm line.
  ctx.strokeStyle = '#1c1a22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 22, y - 8);
  ctx.quadraticCurveTo(x + 27, y - 5, x + 32, y - 8);
  ctx.stroke();
  // Tail, flicking slowly; faster once the lamp is lit.
  const flick = Math.sin(now * (world.lit ? 3.2 : 1.1)) * 6;
  ctx.strokeStyle = PALETTE.catGrey;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 42, y + 4);
  ctx.quadraticCurveTo(x - 62, y - 6, x - 52, y - 20 + flick);
  ctx.stroke();
}

// Small golden sparkles above every hotspot, pulsing gently: in a still image
// they are what says "this can be used", long before any cursor arrives.
function drawSparkles(ctx, now) {
  HOTSPOTS.forEach((spot, i) => {
    const cx = spot.x + spot.w / 2;
    const cy = spot.y - 12;
    const a = 0.3 + 0.4 * Math.abs(Math.sin(now * 1.6 + i * 1.3));
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 2.5, cy - 2.5);
    ctx.lineTo(cx + 7, cy);
    ctx.lineTo(cx + 2.5, cy + 2.5);
    ctx.lineTo(cx, cy + 7);
    ctx.lineTo(cx - 2.5, cy + 2.5);
    ctx.lineTo(cx - 7, cy);
    ctx.lineTo(cx - 2.5, cy - 2.5);
    ctx.closePath();
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawBeam(ctx, now) {
  const { originX, originY, length, spread } = BEAM;
  const sweep = Math.sin(now * 0.32) * 0.5;
  const base = 0.62 + sweep;
  for (const side of [-1, 1]) {
    const a = base + side * spread;
    const ex = originX + Math.sin(a) * length;
    const ey = originY + Math.cos(a) * length;
    const g = ctx.createLinearGradient(originX, originY, ex, ey);
    g.addColorStop(0, 'rgba(255,214,138,0.5)');
    g.addColorStop(1, 'rgba(255,214,138,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(ex, ey);
    ctx.lineTo(originX + Math.sin(base) * length * 0.96, originY + Math.cos(base) * length * 0.96);
    ctx.closePath();
    ctx.fill();
  }
  // Warm shimmer where the beam meets the water.
  const footX = originX + Math.sin(base) * 420;
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(footX - 60 + i * 26, 452 + i * 8, 60 - i * 8, 2);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(10,12,28,0.45)';
  rr(ctx, 24, 18, 470, 74, 10);
  ctx.fill();
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Mira and the Last Lantern', 40, 48);
  ctx.fillStyle = '#d9c9a0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(world.lit ? 'The light is lit — the Merrow is coming home.' : 'Light the lantern before the tide turns.', 40, 74);
}

function drawInventory(ctx, world, ui) {
  const { x, y, slot, gap, barH } = INVENTORY;
  const totalW = world.inventory.length * slot + (world.inventory.length - 1) * gap + 300;
  ctx.fillStyle = 'rgba(10,12,28,0.6)';
  rr(ctx, x - 12, y - 8, totalW, barH + 16, 10);
  ctx.fill();
  ctx.fillStyle = '#d9c9a0';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('POCKET', x + 2, y - 14);
  world.inventory.forEach((item, i) => {
    const sx = x + 8 + i * (slot + gap);
    const sy = y;
    const selected = world.selected === item.id;
    ctx.fillStyle = selected ? 'rgba(242,201,107,0.35)' : 'rgba(243,230,200,0.12)';
    rr(ctx, sx, sy, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.brassBright : 'rgba(243,230,200,0.5)';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, sx, sy, slot, slot, 8);
    ctx.stroke();
    drawItemIcon(ctx, item.id, sx + slot / 2, sy + slot / 2);
    if (ui.hoverSlot === item.id) {
      ctx.fillStyle = '#f3e6c8';
      ctx.font = '13px Georgia, serif';
      ctx.fillText(`${item.name} — ${item.blurb}`, sx, sy - 8);
    }
  });
  ctx.fillStyle = '#d9c9a0';
  ctx.font = '13px Georgia, serif';
  const hintX = x + 8 + world.inventory.length * (slot + gap) + 8;
  ctx.fillText('Click an object, then click', hintX, y + 24);
  ctx.fillText('where to use it. Tab cycles the scene.', hintX, y + 44);
}

function drawItemIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (id === 'key') {
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-8, -6, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(16, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, 6);
    ctx.lineTo(16, 2);
    ctx.moveTo(14, 10);
    ctx.lineTo(20, 6);
    ctx.stroke();
  } else if (id === 'tinderbox') {
    ctx.fillStyle = '#3a2f24';
    rr(ctx, -16, -10, 32, 22, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 2;
    rr(ctx, -16, -10, 32, 22, 4);
    ctx.stroke();
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(2, -14);
    ctx.lineTo(14, -2);
    ctx.lineTo(6, 4);
    ctx.lineTo(12, 12);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'oil') {
    ctx.fillStyle = PALETTE.brass;
    rr(ctx, -14, -8, 26, 24, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(22, -14);
    ctx.lineTo(26, -10);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-2, -12, 7, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDialogue(ctx, world) {
  const d = world.dialogue;
  if (!d.text) return;
  const { x, y, w, h } = DIALOGUE;
  ctx.fillStyle = 'rgba(20,16,28,0.82)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.7)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.scarfMustard;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(d.speaker.toUpperCase(), x + 22, y + 26);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '19px Georgia, serif';
  const shown = d.text.slice(0, d.shown);
  wrapText(ctx, shown, x + 22, y + 56, w - 44, 26);
  if (d.done) {
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = '14px Georgia, serif';
    ctx.fillText('▼', x + w - 34, y + h - 14);
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawHover(ctx, world, ui, now) {
  const id = world.hovered;
  if (!id) return;
  const spot = HOTSPOTS.find((h) => h.id === id);
  if (!spot) return;
  const pulse = 0.45 + 0.3 * Math.sin(now * 3);
  ctx.strokeStyle = `rgba(242,201,107,${pulse})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  rr(ctx, spot.x - 6, spot.y - 6, spot.w + 12, spot.h + 12, 12);
  ctx.stroke();
  ctx.setLineDash([]);
  // Label pill by the cursor.
  const label = spot.label;
  ctx.font = '14px Georgia, serif';
  const tw = ctx.measureText(label).width;
  const lx = Math.min(ui.mouseX + 16, VIEW.width - tw - 28);
  const ly = Math.max(ui.mouseY - 34, 12);
  ctx.fillStyle = 'rgba(10,12,28,0.85)';
  rr(ctx, lx, ly, tw + 20, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#f3e6c8';
  ctx.textAlign = 'left';
  ctx.fillText(label, lx + 10, ly + 18);
}

function drawButtons(ctx, world) {
  for (const b of BUTTONS) {
    ctx.fillStyle = 'rgba(10,12,28,0.55)';
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(243,230,200,0.5)';
    ctx.lineWidth = 1.5;
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.stroke();
    ctx.fillStyle = '#f3e6c8';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    const text = b.id === 'mute' ? (world.muted ? 'Muted' : 'Sound') : 'Again';
    ctx.fillText(text, b.x + b.w / 2, b.y + 22);
  }
  ctx.textAlign = 'left';
}

function drawEnding(ctx, world) {
  ctx.fillStyle = 'rgba(8,10,26,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 660;
  const h = 280;
  const x = (VIEW.width - w) / 2;
  const y = 180;
  ctx.fillStyle = '#f3e6c8';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('THE LIGHT IS LIT', VIEW.width / 2, y + 64);
  ctx.font = '19px Georgia, serif';
  ctx.fillText('The Merrow finds the shore, and the tide', VIEW.width / 2, y + 116);
  ctx.fillText('can do its worst. Thank you for keeping the light.', VIEW.width / 2, y + 144);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#6d5f4f';
  const secs = elapsedSeconds(world);
  ctx.fillText(`Solved in ${world.steps} steps · ${secs}s`, VIEW.width / 2, y + 196);
  ctx.fillText('Press R to keep the light burning — play again.', VIEW.width / 2, y + 232);
  ctx.textAlign = 'left';
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(640, 360, 300, 640, 360, 780);
  g.addColorStop(0, 'rgba(0,0,10,0)');
  g.addColorStop(1, 'rgba(0,0,10,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
