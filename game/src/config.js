// config.js — the fixed numbers of Mira and the Last Lantern: canvas size, palette,
// hotspot geometry, walk targets, inventory layout and the timing of every animation.
export const VIEW = { width: 1280, height: 720 };

// Dusk palette: indigo sky, amber horizon, teal sea, warm cottage light.
export const PALETTE = {
  skyTop: '#1b2350',
  skyMid: '#3a3568',
  skyLow: '#c97e4a',
  horizon: '#e8a866',
  seaDeep: '#12333d',
  seaShallow: '#2a6a72',
  moon: '#f4ead0',
  cottageStone: '#8a7a68',
  cottageStoneDark: '#6d5f4f',
  cottageRoof: '#4a2f2a',
  doorWood: '#5d3f2a',
  doorWoodDark: '#472f1e',
  brass: '#c9973f',
  brassDark: '#8a6a26',
  brassBright: '#f2c96b',
  glassCold: '#9fb4c8',
  glassLit: '#ffd98a',
  coatTeal: '#2f6f6a',
  coatDark: '#235550',
  hairAuburn: '#7a3b1e',
  scarfMustard: '#d9a441',
  catGrey: '#5b5b66',
  plank: '#6b4c33',
  plankDark: '#543a26',
  ink: '#1c1a22',
  parchment: '#f3e6c8',
};

export const WALK = { speed: 260, arrive: 6 };

// Hotspots, in scene coordinates. Each one has a label the cursor shows, a stand
// point Mira walks to before she acts, and a draw order (far to near).
export const HOTSPOTS = [
  { id: 'window', label: 'Cottage window', x: 236, y: 218, w: 96, h: 96, standX: 330, standY: 606 },
  { id: 'lantern', label: 'Brass lantern', x: 872, y: 168, w: 132, h: 272, standX: 836, standY: 606 },
  { id: 'chest', label: 'Old sea chest', x: 168, y: 444, w: 172, h: 116, standX: 356, standY: 612 },
  { id: 'mira', label: 'Mira, the keeper', x: 428, y: 296, w: 96, h: 324, standX: 560, standY: 606 },
  { id: 'pip', label: 'Pip the cat', x: 332, y: 596, w: 96, h: 66, standX: 430, standY: 622 },
];

// Inventory strip: bottom bar, slots left to right.
export const INVENTORY = { x: 36, y: 648, slot: 64, gap: 12, barH: 60 };

// Dialogue box sits just above the inventory strip, on the right, so the chest,
// Mira and Pip on the left of the scene stay visible while someone speaks.
export const DIALOGUE = { x: 600, y: 520, w: 644, h: 112 };

// The beam sweeps this far across the sea when the lantern is lit.
export const BEAM = { originX: 938, originY: 236, length: 560, spread: 0.16 };

// Typewriter speed for dialogue lines, characters per second.
export const TYPE_SPEED = 46;
