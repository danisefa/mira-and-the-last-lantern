// world.js — the state of Mira and the Last Lantern and the rules that change it:
// the puzzle stages, the inventory, Mira's walk, and every line anyone says.
// Mira remembers what you did: her lines change with the stage, and the wrong
// tool on the wrong thing answers with a reason, never a shrug.
import { HOTSPOTS, WALK } from './config.js';

export const STAGES = ['start', 'chestOpen', 'oiled', 'lit'];

export function createWorld() {
  return {
    stage: 'start',
    chestOpen: false,
    oiled: false,
    lit: false,
    ended: false,
    endAt: 0,
    steps: 0,
    startedAt: Date.now(),
    inventory: [
      { id: 'key', name: 'Brass key', blurb: 'Heavy, warm from my pocket.' },
      { id: 'tinderbox', name: 'Tinderbox', blurb: 'Flint, steel and dry tinder.' },
    ],
    selected: null,
    mira: { x: 476, y: 606, targetX: 476, walking: false, facing: 1, phase: 0 },
    dialogue: { speaker: 'Mira', text: '', shown: 0, done: true },
    beamAngle: -0.35,
    shipFlashes: 0,
    flashAt: 0,
    hovered: null,
    focused: 0,
    muted: false,
    notice: '',
  };
}

export function hasItem(world, id) {
  return world.inventory.some((item) => item.id === id);
}

export function addItem(world, item) {
  if (!hasItem(world, item.id)) world.inventory.push(item);
}

export function setDialogue(world, speaker, text) {
  world.dialogue = { speaker, text, shown: 0, done: false };
}

export function advanceDialogue(world) {
  if (!world.dialogue.done) {
    world.dialogue.shown = world.dialogue.text.length;
    world.dialogue.done = true;
    return true;
  }
  return false;
}

// Mira walks to a hotspot's stand point, then the action runs. Clicking Mira
// herself needs no walk: she is already where she stands.
export function requestAction(world, hotspotId, itemId) {
  const spot = HOTSPOTS.find((h) => h.id === hotspotId);
  if (!spot) return null;
  if (hotspotId === 'mira') return { run: () => doAction(world, hotspotId, itemId) };
  world.mira.targetX = spot.standX;
  world.mira.walking = true;
  world.mira.facing = spot.standX >= world.mira.x ? 1 : -1;
  world.pending = { hotspotId, itemId };
  return { pending: world.pending };
}

export function updateWalk(world, dt) {
  const mira = world.mira;
  if (!mira.walking) return false;
  const dx = mira.targetX - mira.x;
  const step = WALK.speed * dt;
  if (Math.abs(dx) <= Math.max(step, WALK.arrive)) {
    mira.x = mira.targetX;
    mira.walking = false;
    mira.phase = 0;
    return true;
  }
  mira.x += Math.sign(dx) * step;
  mira.phase += dt * 11;
  return false;
}

// The puzzle, in one place. Every branch says something true about the world,
// and every successful step moves the stage forward exactly once.
export function doAction(world, hotspotId, itemId) {
  if (world.ended) return { sound: null };
  world.steps += 1;
  const say = (speaker, text) => setDialogue(world, speaker, text);
  const used = itemId || null;
  world.selected = null;

  if (hotspotId === 'chest') {
    if (used === 'key' && !world.chestOpen) {
      world.chestOpen = true;
      world.stage = 'chestOpen';
      addItem(world, { id: 'oil', name: 'Oil can', blurb: 'Lamp oil, kept dry and full.' });
      say('Mira', 'The oil can! I knew I had stowed it somewhere dry. One step closer — oil, then fire.');
      return { sound: 'unlock' };
    }
    if (used === 'key' && world.chestOpen) {
      say('Mira', 'Already open. The chest has given up everything it had.');
      return { sound: 'denied' };
    }
    if (world.chestOpen) {
      say('Mira', 'Empty now, save for the smell of salt and old rope.');
      return { sound: 'click' };
    }
    if (used) {
      say('Mira', 'No — the chest wants its key, not that. The key is in my pocket, where it always is.');
      return { sound: 'denied' };
    }
    say('Mira', 'Locked tight. The key is… oh. In my pocket. It has been all along.');
    return { sound: 'click' };
  }

  if (hotspotId === 'lantern') {
    if (used === 'oil' && !world.oiled) {
      world.oiled = true;
      world.stage = 'oiled';
      say('Mira', 'Filled to the brim. Now — a spark, and she will burn.');
      return { sound: 'pour' };
    }
    if (used === 'oil' && world.oiled) {
      say('Mira', 'She is full already. What she wants now is fire.');
      return { sound: 'denied' };
    }
    if (used === 'tinderbox' && world.oiled && !world.lit) {
      world.lit = true;
      world.stage = 'lit';
      world.flashAt = 1.2;
      say('Mira', 'Burn, you beautiful old thing. Burn!');
      return { sound: 'strike', lit: true };
    }
    if (used === 'tinderbox' && !world.oiled) {
      say('Mira', 'A spark in a dry lamp is only a spark. Oil first, then fire.');
      return { sound: 'denied' };
    }
    if (used === 'key') {
      say('Mira', 'The key will not light her. Oil, then fire — in that order.');
      return { sound: 'denied' };
    }
    if (used) {
      say('Mira', 'That will not light a lamp. Oil first, then the tinderbox.');
      return { sound: 'denied' };
    }
    if (world.lit) {
      say('Mira', 'There she burns, steady as a held breath. The whole bay can see us now.');
      return { sound: 'click' };
    }
    if (world.oiled) {
      say('Mira', 'Primed and waiting. Strike the tinderbox on her and stand back.');
      return { sound: 'click' };
    }
    say('Mira', 'Cold glass, dry wick. She needs oil first, then a spark.');
    return { sound: 'click' };
  }

  if (hotspotId === 'mira') {
    if (used) {
      say('Mira', 'Not on me — try it on the lamp, or the chest. I only carry the key and the tinderbox.');
      return { sound: 'denied' };
    }
    if (world.lit) {
      say('Mira', 'There she burns. The Merrow will see us from three miles out, and the tide can do its worst.');
      return { sound: 'click' };
    }
    if (world.oiled) {
      say('Mira', 'She is primed. One spark and the whole bay will know we are here. Go on — strike it.');
      return { sound: 'click' };
    }
    if (world.chestOpen) {
      say('Mira', 'The chest gave up its oil. Now the lamp — oil, then fire, then home. In that order, mind.');
      return { sound: 'click' };
    }
    say('Mira', 'Me? I am the keeper. Third winter on this rock, and the lamp still will not light herself.');
    return { sound: 'click' };
  }

  if (hotspotId === 'window') {
    if (used) {
      say('Mira', 'The window is only glass and lamplight. Save that for the lamp.');
      return { sound: 'denied' };
    }
    if (world.lit) {
      say('Mira', 'The Merrow\u2019s lamp answers — three flashes. She sees us. She sees us!');
      return { sound: 'click' };
    }
    say('Mira', 'Beyond the glass, the Merrow waits in the dark, her own lamp unlit, counting on mine.');
    return { sound: 'click' };
  }

  if (hotspotId === 'pip') {
    if (used) {
      say('Mira', 'Pip would only sit on it. She has opinions about my tools, and none of them are kind.');
      return { sound: 'denied' };
    }
    if (world.lit) {
      say('Mira', 'Pip watches the beam sweep the water, tail flicking, as if she lit it herself.');
      return { sound: 'meow' };
    }
    say('Mira', 'Pip purrs, unimpressed by heroics. She has seen three keepers come and go.');
    return { sound: 'meow' };
  }

  return { sound: null };
}

// After the lamp is lit the ship answers with three flashes, then the ending
// card rises. Returns true on the frame the ending begins.
export function updateEnding(world, dt, now) {
  if (!world.lit || world.ended) return false;
  if (world.flashAt > 0) {
    world.flashAt -= dt;
    if (world.flashAt <= 0) world.shipFlashes = 3;
  }
  if (world.shipFlashes > 0) {
    const elapsed = now - (world.litAt ?? now);
    if (elapsed > 4.5) {
      world.ended = true;
      world.endAt = now;
      return true;
    }
  }
  return false;
}

export function markLit(world, now) {
  world.litAt = now;
}

export function restart(world) {
  const fresh = createWorld();
  fresh.muted = world.muted;
  return fresh;
}

export function elapsedSeconds(world) {
  return Math.max(0, Math.round((Date.now() - world.startedAt) / 1000));
}
