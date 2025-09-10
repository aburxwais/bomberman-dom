import { Game, setLastTime } from "./state";
import { STEP } from "./constants";
import { updatePlayer, patchPlayer } from "./state";
import { getSocket } from "../lib/socket";
import { Direction } from "./types";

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
const NET_SEND_HZ = 20;

let onRender: (() => void) | null = null; // 🔥 external render callback

export function startLoop(renderCb: () => void) {
  if (Game.get().isRunning) return;

  onRender = renderCb;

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
  const dt = Math.min(0.25, (nowMs - last) / 1000);
  accumulator += dt;

  let stepCount = 0;
  while (accumulator >= STEP && stepCount < MAX_STEPS) {
    step(STEP);
    accumulator -= STEP;
    stepCount++;
  }

  setLastTime(nowMs);

  // 🔥 always call renderer, even when idle
  if (onRender) onRender();

  rafId = requestAnimationFrame(loop);
}

function step(dt: number) {
  const g = Game.get();
  const meId = g.meId;
  if (!meId) return;

  const me = g.players[meId];
  if (!me) return;

  const updated = updatePlayer(me, dt);

  // animation timing (local)
  const moving = Math.abs(updated.velocity!.x) + Math.abs(updated.velocity!.y) > 0;
  if (moving) {
    updated.animTime = (me.animTime || 0) + dt * 1000;
    if (updated.animTime > 120) {
      updated.animTime = 0;
      updated.animFrame = ((me.animFrame || 0) + 1) % 4;
    }
  } else {
    updated.animTime = 0;
    updated.animFrame = 0;
  }

  patchPlayer(me.id, updated);

  // network tick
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
