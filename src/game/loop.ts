import { Game, setLastTime, patchPlayer, updatePlayer, placeBomb } from "./state";
import { STEP } from "./constants";
import { getSocket } from "../lib/socket";
import { Direction } from "./types";
import { createSignal } from "mini";
import { isActionPressed } from "./input";
import { updateBombPassPermissions } from "./state";
import { bombState } from "./bomb";

export const fpsSignal = createSignal(0);

let frames = 0;
let fpsLastTime = performance.now();

const DIR_TO_NUM: Record<Direction, 0 | 1 | 2 | 3> = {
  [Direction.Up]: 0,
  [Direction.Right]: 1,
  [Direction.Down]: 2,
  [Direction.Left]: 3,
};

let rafId: number | null = null;
let accumulator = 0;
const MAX_STEPS = 5;

let netAccumulator = 0;
const NET_SEND_HZ = 60;

// NEW: run animation timing
const RUN_FRAME_DURATION = 350; // ms per frame

export function startLoop() {
  if (Game.get().isRunning) return;

  const now = performance.now();
  updateBombPassPermissions();
  setLastTime(now);
  accumulator = 0;
  Game.set({ ...Game.get(), isRunning: true });

  rafId = requestAnimationFrame(loop);
}

export function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  Game.set({ ...Game.get(), isRunning: false });
}

function loop(nowMs: number) {
const game = Game.get();
  if (!game.isRunning) return;

  const last = game.lastTime;
  const dt = Math.min(0.25, (nowMs - last) / 1000); // seconds
  accumulator += dt;

  let stepCount = 0;
  while (accumulator >= STEP && stepCount < MAX_STEPS) {
    step(STEP);
    accumulator -= STEP;
    stepCount++;
  }
  updateAnimations(dt); // update all players' animations
    frames++;
  if (nowMs - fpsLastTime>= 1000) {
    fpsSignal.set(frames);
    frames = 0;
    fpsLastTime = nowMs;
  }
  setLastTime(nowMs);
  rafId = requestAnimationFrame(loop);
}
/*
   Bomb placement cooldown to prevent spamming
   (especially with powerups that reduce fuse time)
*/
const BOMB_COOLDOWN = 3000; // 3 seconds
let lastBombTime = 0; // timestamp of last bomb placement

function countActiveBombs(playerId: string): number { // how many bombs a player has actively on the map
  const game = Game.get();
  return Object.values(game.bombs).filter(
    b => b.ownerId === playerId && b.state !== bombState.Exploded
  ).length;
}

function step(dt: number) {
  const g = Game.get();
  const meId = g.meId;
  if (!meId) return;

  const me = g.players[meId];
  if (!me) return;

  // Don't process input/movement for spectators or dead players
  if (me.spectator || me.eliminated || (me.lives !== undefined && me.lives <= 0)) {
    return;
  }

  // integrate only local player
  const updated = updatePlayer(me, dt);
  patchPlayer(me.id, updated);

  // added debounce for bomb placement, meaning u cant spam bombs
  // when u press the bomb key, it checks if enough time has passed since the last bomb placement
  // if yes, it places a bomb and updates the lastBombTime to current time
  // if no, it ignores the bomb placement request


  if (isActionPressed("placeBomb")) {

    const now = performance.now();

    if (me.detonator) {
      placeBomb(me.id);
      return; // detonator ignores cooldown and active bomb limits 
      

    }

    const hasExtraBomb = me.extraBomb || false;
  
    // time since last bomb
    const sinceLast = now - lastBombTime;
  
    // how many active bombs this player has
    const active = countActiveBombs(me.id);
  
    // max active bombs allowed
    const maxBombs = hasExtraBomb ? 2 : 1;
  
    // condition: cooldown must have passed AND we are under the active bomb limit
    if (active >= maxBombs) {
      return; // cant exceed max bombs
    }
    if (active === 0 && sinceLast < BOMB_COOLDOWN) { // if no active bombs, enfore normal cooldown
      return; 
    }
    placeBomb(me.id);
    lastBombTime = now;
  }

  
  
  // network sync for me
  netAccumulator += dt;
  if (netAccumulator >= 1 / NET_SEND_HZ) {
    netAccumulator = 0;

    const mine = Game.get().players[meId];
    if (!mine) return;

    getSocket().emit("player:move", {
      x: mine.position.x,
      y: mine.position.y,
      vx: mine.velocity.x,
      vy: mine.velocity.y,
      facing: DIR_TO_NUM[mine.facing],
    });
  }
}


function updateAnimations(dt: number) {
  const players = Game.get().players;

  Object.values(players).forEach((player) => {
    const moving =
      Math.abs(player.velocity.x) + Math.abs(player.velocity.y) > 0;

    if (moving) {
      player.animTime = (player.animTime || 0) + dt * 1000;

      /*
      Variable frame timing:
      Basically we have four frames for each running direction: f1, f2, f3, f4
      f1 and f3 are the stride frames
      f2 and f4 are the neutral frames
      We want to spend more time on the stride frames (f1 and f3)
      and less time on the neutral frames (f2 and f4)
      This makes the running animation look more natural
      So we define a RUN_FRAME_DURATION for the stride frames
      and make the neutral frames last for a third of that time
      This way, the animation spends more time on the impactful stride frames
      and less time on the in-between neutral frames
      */

      const currentFrame = player.animFrame || 0;
      const isNeutralFrame = currentFrame % 2 === 1; // f2 or f4
      const frameDuration = isNeutralFrame
        ? RUN_FRAME_DURATION / 3 // less time on neutral frames
        : RUN_FRAME_DURATION; // more time on stride frames

      if (player.animTime >= frameDuration) {
        // const oldFrame = player.animFrame || 0;
        player.animTime = 0;
        player.animFrame = ((player.animFrame || 0) + 1) % 4; // two-frame walk cycle
      }
    } else {
      player.animTime = 0;
      player.animFrame = 0;
    }
  });
}



