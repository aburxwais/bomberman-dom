// The actual game loop with requestAnimationFrame and fixed time step

import { Game, setLastTime } from "./state";
import { Time } from "./types";
import { STEP } from "./constants";
import { updatePlayer, patchPlayer } from "./state";

let rafId: number | null = null; // handle for canceling

export function startLoop() {
    if (Game.get().isRunning) return; // already running

    setLastTime(performance.now());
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
    const dt = Math.min(0.05, (nowMs - last) / 1000);
    setLastTime(nowMs);
  
    step(dt);
  
    rafId = requestAnimationFrame(loop);
  }

  function step(dt: number) {
    const players = Object.values(Game.get().players);
    for (const p of players) {
      const updated = updatePlayer(p, dt);
      patchPlayer(p.id, updated); 
    }
  }