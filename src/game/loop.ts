import { Game, setLastTime, patchPlayer, updatePlayer } from "./state";
import { STEP } from "./constants";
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

const RUN_FRAME_DURATION = 300; // using this for the run animation timing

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

  setLastTime(nowMs);
  rafId = requestAnimationFrame(loop);
}

function step(dt: number) {
  const g = Game.get();
  for (const id in g.players) {
    const p = g.players[id];
    if (!p) continue;

    const updated = updatePlayer(p, dt);

    const moving = Math.abs(updated.velocity!.x) + Math.abs(updated.velocity!.y) > 0;

    if (moving) {
      updated.animTime = (p.animTime || 0) + dt * 1000; // accumulate ms
      if (updated.animTime >= RUN_FRAME_DURATION) {
        updated.animTime = 0;
        updated.animFrame = ((p.animFrame || 0) + 1) % 2;
      }
    } else {
      updated.animTime = 0;
      updated.animFrame = 0;
    }

    patchPlayer(p.id, updated);

    // network sync for "me"
    if (id === g.meId) {
      netAccumulator += dt;
      if (netAccumulator >= 1 / NET_SEND_HZ) {
        netAccumulator = 0;

        getSocket().emit("player:move", {
          x: p.position.x,
          y: p.position.y,
          vx: p.velocity.x,
          vy: p.velocity.y,
          facing: DIR_TO_NUM[p.facing],
          skin: p.skin,
        });
      }
    }
  }
}
