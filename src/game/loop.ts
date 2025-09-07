// The actual game loop with requestAnimationFrame and fixed time step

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

let rafId: number | null = null; // handle for canceling
let accumulator = 0 // for fixed time step
const MAX_STEPS = 5; // safety cap

let netAccumulator = 0;
const NET_SEND_HZ = 20;


export function startLoop() {
    if (Game.get().isRunning) return; // already running
    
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
    if (!game.isRunning) return; // safety: stop if not running
  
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
    rafId = requestAnimationFrame(loop);
  }

  function step(dt: number) {
    const g = Game.get();
    const meId = g.meId;
    if (!meId) return;
  
    const me = g.players[meId];
    if (!me) return;
  
    const updated = updatePlayer(me, dt);
    patchPlayer(me.id, updated);
  
    netAccumulator += dt;
    if (netAccumulator >= 1 / NET_SEND_HZ) {
      netAccumulator = 0;
  
      const mine = Game.get().players[meId]; // after patch, to read current values
      if (!mine) return;
  
      getSocket().emit("player:move", {
        x: mine.position.x,
        y: mine.position.y,
        vx: mine.velocity.x,
        vy: mine.velocity.y,
        facing: DIR_TO_NUM[mine.facing], // cast to number if Direction can be represented as a number
        skin: mine.skin,              // handy for late-joiners if we decide to allow that later
      });
    }
  }