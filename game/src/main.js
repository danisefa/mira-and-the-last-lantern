// main.js — wires Mira and the Last Lantern together: the canvas, the loop, the
// typewriter, Mira's walk, the ship's answer and the ending. `?shot=start|play|
// action|end&seed=N` stages a screenshot scene instead of a fresh game.
import { SoundBank } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { TYPE_SPEED } from './config.js';
import {
  advanceDialogue,
  createWorld,
  doAction,
  markLit,
  restart,
  setDialogue,
  updateEnding,
  updateWalk,
} from './world.js';

const canvas = document.getElementById('game');
canvas.width = 1280;
canvas.height = 720;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const sound = new SoundBank();
const G = { world: createWorld() };
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const now0 = performance.now() / 1000;

if (shot) {
  G.world = stageShot(shot, now0);
} else {
  setDialogue(G.world, 'Mira', 'The light must burn before the tide turns — or the Merrow will miss the shore and never find us.');
}

function playSound(name) {
  if (!sound || !name) return;
  if (name === 'unlock') sound.unlock();
  else if (name === 'pour') sound.pour();
  else if (name === 'strike') sound.strike();
  else if (name === 'meow') sound.meow();
  else if (name === 'denied') sound.denied();
  else sound.click();
}

function runAction(fn) {
  const result = fn();
  if (!result) return;
  playSound(result.sound);
  if (result.lit) {
    markLit(G.world, performance.now() / 1000);
    sound.chime();
  }
  announce();
}

function announce() {
  const d = G.world.dialogue;
  if (status && d.text) status.textContent = `${d.speaker}: ${d.text}`;
}

const ui = createInput(canvas, () => G.world, sound, {
  runAction,
  toggleMute() {
    sound.ensure();
    G.world.muted = !G.world.muted;
    sound.setMuted(G.world.muted);
  },
  restart() {
    G.world = restart(G.world);
    if (!shot) {
      setDialogue(G.world, 'Mira', 'The light must burn before the tide turns — or the Merrow will miss the shore and never find us.');
    }
    announce();
  },
});

let last = performance.now();
let lastDialogue = '';

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  const world = G.world;

  // Typewriter: reveal the dialogue line a few characters at a time.
  const d = world.dialogue;
  if (!d.done && d.shown < d.text.length) {
    d.shown = Math.min(d.text.length, d.shown + TYPE_SPEED * dt);
    if (d.shown >= d.text.length) d.done = true;
  }
  if (d.text !== lastDialogue) {
    lastDialogue = d.text;
    announce();
  }

  // Mira's walk, then the errand she walked for.
  if (updateWalk(world, dt) && world.pending) {
    const pending = world.pending;
    world.pending = null;
    runAction(() => doAction(world, pending.hotspotId, pending.itemId));
  }

  // The ship answers the lit lamp, then the ending card rises.
  if (updateEnding(world, dt, now)) {
    setDialogue(world, 'Mira', 'There she burns. The Merrow will see us from three miles out.');
    sound.chime();
  }

  render(ctx, world, ui, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
