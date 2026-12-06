// input.js — mouse and keyboard for Mira and the Last Lantern: hover labels, the
// cursor that answers, click-to-walk, inventory selection, and the keys (Tab to
// cycle hotspots, Enter to use one, 1-3 to pick an object, R to play again, M
// to mute). A click while Mira walks is ignored: she finishes one errand first.
import { BUTTONS } from './render.js';
import { HOTSPOTS, INVENTORY } from './config.js';
import { advanceDialogue, requestAction } from './world.js';

function pointIn(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createInput(canvas, getWorld, sound, hooks) {
  const ui = { mouseX: -1, mouseY: -1, hoverSlot: null, hoverButton: null };

  function toScene(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function hotspotAt(x, y) {
    // Nearest hotspot first: later entries in HOTSPOTS draw on top.
    for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
      if (pointIn(x, y, HOTSPOTS[i])) return HOTSPOTS[i];
    }
    return null;
  }

  function slotAt(x, y) {
    const world = getWorld();
    const { x: ix, y: iy, slot, gap } = INVENTORY;
    for (let i = 0; i < world.inventory.length; i += 1) {
      const sx = ix + 8 + i * (slot + gap);
      if (pointIn(x, y, { x: sx, y: iy, w: slot, h: slot })) return world.inventory[i];
    }
    return null;
  }

  function buttonAt(x, y) {
    for (const b of BUTTONS) {
      if (pointIn(x, y, b)) return b;
    }
    return null;
  }

  function refreshHover(x, y) {
    const world = getWorld();
    ui.mouseX = x;
    ui.mouseY = y;
    const spot = hotspotAt(x, y);
    world.hovered = spot ? spot.id : null;
    const slot = slotAt(x, y);
    ui.hoverSlot = slot ? slot.id : null;
    ui.hoverButton = buttonAt(x, y)?.id ?? null;
    const over = spot || slot || ui.hoverButton;
    canvas.style.cursor = over ? 'pointer' : 'default';
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toScene(event);
    refreshHover(p.x, p.y);
  });

  canvas.addEventListener('click', (event) => {
    sound.ensure();
    const world = getWorld();
    const p = toScene(event);
    // A line still typing out finishes first; the click is spent on it.
    if (!world.dialogue.done) {
      advanceDialogue(world);
      return;
    }
    const button = buttonAt(p.x, p.y);
    if (button) {
      if (button.id === 'mute') hooks.toggleMute();
      if (button.id === 'restart') hooks.restart();
      return;
    }
    const slot = slotAt(p.x, p.y);
    if (slot) {
      world.selected = world.selected === slot.id ? null : slot.id;
      sound.click();
      return;
    }
    if (world.mira.walking) return;
    const spot = hotspotAt(p.x, p.y);
    if (spot) {
      const req = requestAction(world, spot.id, world.selected);
      if (req && req.run) hooks.runAction(req.run);
      if (req && req.pending) world.pending = req.pending;
      return;
    }
    // Clicking open ground: Mira walks there, no errand attached.
    if (p.y > 580) {
      world.mira.targetX = Math.max(70, Math.min(1210, p.x));
      world.mira.walking = true;
      world.mira.facing = world.mira.targetX >= world.mira.x ? 1 : -1;
      world.pending = null;
    }
  });

  window.addEventListener('keydown', (event) => {
    const world = getWorld();
    if (event.key === 'Tab') {
      event.preventDefault();
      const dir = event.shiftKey ? -1 : 1;
      world.focused = (world.focused + dir + HOTSPOTS.length) % HOTSPOTS.length;
      world.hovered = HOTSPOTS[world.focused].id;
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!world.dialogue.done) {
        advanceDialogue(world);
        return;
      }
      if (world.mira.walking) return;
      const spot = HOTSPOTS[world.focused];
      const req = requestAction(world, spot.id, world.selected);
      if (req && req.run) hooks.runAction(req.run);
      if (req && req.pending) world.pending = req.pending;
      return;
    }
    if (event.key >= '1' && event.key <= '9') {
      const idx = Number(event.key) - 1;
      const item = world.inventory[idx];
      if (item) {
        world.selected = world.selected === item.id ? null : item.id;
        sound.click();
      }
      return;
    }
    if (event.key === 'Escape') {
      world.selected = null;
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      hooks.toggleMute();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      hooks.restart();
    }
  });

  return ui;
}
