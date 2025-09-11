import { Game, setLastTime, patchPlayer, updatePlayer } from "./state";
import { STEP } from "./constants";
import { getSocket } from "../lib/socket";
import { Direction } from "./types";
import { createSignal } from "mini";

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
const RUN_FRAME_DURATION = 300; // ms per frame

export function startLoop() {
  if (Game.get().isRunning) return;

  const now = performance.now();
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
  updateAnimations(dt); // NEW: update all players' animations
    frames++;
  if (nowMs - fpsLastTime>= 1000) {
    fpsSignal.set(frames);
    frames = 0;
    fpsLastTime = nowMs;
  }
  setLastTime(nowMs);
  rafId = requestAnimationFrame(loop);
}

function step(dt: number) {
  const g = Game.get();
  const meId = g.meId;
  if (!meId) return;

  const me = g.players[meId];
  if (!me) return;

  // integrate only local player
  const updated = updatePlayer(me, dt);

  // --- animation update (moved here) ---
  // const moving = Math.abs(updated.velocity!.x) + Math.abs(updated.velocity!.y) > 0;

  // if (moving) {
  //   updated.animTime = (me.animTime || 0) + dt * 1000; // accumulate ms
  //   if (updated.animTime >= RUN_FRAME_DURATION) {
  //     updated.animTime = 0;
  //     updated.animFrame = ((me.animFrame || 0) + 1) % 2;
  //   }
  // } else {
  //   updated.animTime = 0;
  //   updated.animFrame = 0;
  // }
  // -------------------------------------

  patchPlayer(me.id, updated);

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
      skin: mine.skin,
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

      // Frame stepping
      if (player.animTime >= RUN_FRAME_DURATION) {
        player.animTime = 0;
        player.animFrame = ((player.animFrame || 0) + 1) % 2; // two-frame walk cycle
      }
    } else {
      player.animTime = 0;
      player.animFrame = 0;
    }
  });
}