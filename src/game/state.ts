import type { Player } from "./player";
import { Direction } from "./types";
import { PLAYER_SPEED } from "./constants";
import { isDown } from "./input";
import { createSignal } from "mini";

export interface Gamestate {
    players: Record<string, Player>; // map of player id to player object
    isRunning: boolean; // is the game currently running
    lastTime: number; // last timestamp for game loop
    meId?: string; // my player id, optional
}

export const Game = createSignal<Gamestate>({
    players: {}, 
    isRunning: false,
    lastTime: 0,
});


// helper functions to read game state

export function getPlayers(): Record<string, Player> {
    return Game.get().players;
}
export function getPlayer(id: string): Player | undefined {
    return Game.get().players[id];
}


// helper functions to alter game state
// eg: 
// insertPlayer(createPlayer("p1", "whatever skin we want", { x: 1, y: 1 } [top left corner]));
// patchPlayer("p1", { lives: 2 }); //
export function insertPlayer(p: Player) { // if player exists update, else insert

    const game = Game.get();
    const newPlayers = { ...game.players, [p.id]: p };
    Game.set({ ...game, players: newPlayers });
}


// update only the fields we pass in the patch like lives or eventually powerups
export function patchPlayer(id: string, patch: Partial<Player>) { //
    const game = Game.get();
    const player = game.players[id];
    if (!player) return; // player not found

    const updatedPlayer = { ...player, ...patch };
    const newPlayers = { ...game.players, [id]: updatedPlayer };
    Game.set({ ...game, players: newPlayers });
}

export function removePlayer(id: string) {
    const game = Game.get();
    const newPlayers = { ...game.players };
    delete newPlayers[id];
    Game.set({ ...game, players: newPlayers });
}

export function updatePlayer(p: Player, dt: number): Partial<Player> { // for updating position, velocity, facing based on input
    let ax = 0, ay = 0;

    if (isDown("ArrowLeft") || isDown("a"))  ax -= 1;
    if (isDown("ArrowRight") || isDown("d")) ax += 1;
    if (isDown("ArrowUp") || isDown("w"))    ay -= 1;
    if (isDown("ArrowDown") || isDown("s"))  ay += 1;
  
    if (ax !== 0 && ay !== 0) {  // normalize diagonal movement
      const inv = 1 / Math.sqrt(2);
      ax *= inv; ay *= inv;
    }
  
    const vx = ax * PLAYER_SPEED;
    const vy = ay * PLAYER_SPEED;
  
    const nx = p.position.x + vx * dt; // new position = old position + velocity * delta time
    const ny = p.position.y + vy * dt;
  
    let facing = p.facing;

    if (vx !== 0 || vy !== 0) {   // update facing only if moving
      if (Math.abs(vx) >= Math.abs(vy)) {
        facing = vx > 0 ? Direction.Right : Direction.Left;
      } else {
        facing = vy > 0 ? Direction.Down : Direction.Up;
      }
    }
  
    return {
      position: { x: nx, y: ny },
      velocity: { x: vx, y: vy },
      facing,
    };
  }

export function setRunning(running: boolean) {
    const game = Game.get();
    Game.set({ ...game, isRunning: running });
}

export function setLastTime(time: number) {
    const game = Game.get();
    Game.set({ ...game, lastTime: time });
}  
