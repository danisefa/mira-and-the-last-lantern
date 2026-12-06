// shots.js — stages the four screenshots through the game's own rules: each
// scene is a real state a player can reach, driven by the same actions a click
// would run, with Mira walked to where she stands and the dialogue typed out.
import { advanceDialogue, createWorld, doAction, markLit, setDialogue } from './world.js';

const INTRO = 'The light must burn before the tide turns — or the Merrow will miss the shore and never find us.';

function finishDialogue(world) {
  world.dialogue.shown = world.dialogue.text.length;
  world.dialogue.done = true;
}

function useOn(world, hotspotId, itemId, standX) {
  world.mira.x = standX;
  world.mira.targetX = standX;
  world.mira.walking = false;
  const result = doAction(world, hotspotId, itemId);
  finishDialogue(world);
  return result;
}

/**
 * Set `world` to the named scene and return it. start: the opening moment, lamp
 * dark, key and tinderbox in the pocket. play: the chest open, the oil can found.
 * action: the lamp just struck alight, beam sweeping. end: the ending card.
 */
export function stageShot(name, now) {
  const world = createWorld();
  if (name === 'play') {
    useOn(world, 'chest', 'key', 356);
    setDialogue(world, 'Mira', 'The oil can! I knew I had stowed it somewhere dry. One step closer — oil, then fire.');
    finishDialogue(world);
    world.mira.x = 356;
    return world;
  }
  if (name === 'action') {
    useOn(world, 'chest', 'key', 356);
    useOn(world, 'lantern', 'oil', 836);
    const result = useOn(world, 'lantern', 'tinderbox', 836);
    if (result && result.lit) markLit(world, now - 0.8);
    setDialogue(world, 'Mira', 'Burn, you beautiful old thing. Burn!');
    finishDialogue(world);
    world.mira.x = 836;
    return world;
  }
  if (name === 'end') {
    useOn(world, 'chest', 'key', 356);
    useOn(world, 'lantern', 'oil', 836);
    const result = useOn(world, 'lantern', 'tinderbox', 836);
    if (result && result.lit) markLit(world, now - 5);
    world.ended = true;
    world.endAt = now;
    world.steps = 7;
    world.startedAt = Date.now() - 95000;
    world.mira.x = 836;
    return world;
  }
  setDialogue(world, 'Mira', INTRO);
  finishDialogue(world);
  return world;
}

export { advanceDialogue, createWorld, INTRO };
