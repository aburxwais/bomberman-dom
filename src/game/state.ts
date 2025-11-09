// src/game/state.ts
import type { Player } from "./player";
import { Direction } from "./types";
import { PLAYER_SPEED } from "./constants";
import { isDown } from "./input";
import { createSignal } from "mini";
import { resolveGridCollisions } from "./collision"; 
import { Bomb } from "./bomb";
import { TILE_SIZE } from "./constants";
import { createBomb } from "./bomb";
import { getSocket } from "../lib/socket";

export interface Gamestate {
  players: Record<string, Player>;
  isRunning: boolean;
  lastTime: number;
  meId?: string;
  bombs: Record<string, Bomb>; // 
  _frameId?: number; // for requestAnimationFrame
  pendingBombs: Set<string>; // bomb IDs that are pending explosion
}


export const Game = createSignal<Gamestate>({
  players: {},
  isRunning: false,
  lastTime: 0,
  bombs: {},
  _frameId: 0, 
  pendingBombs: new Set(),
});

// helpers …
export function getPlayers(): Record<string, Player> { return Game.get().players; }
export function getPlayer(id: string): Player | undefined { return Game.get().players[id]; }

export function insertPlayer(p: Player) {
  const game = Game.get();
  const newPlayers = { ...game.players, [p.id]: p };
  Game.set({ ...game, players: newPlayers });
}

export function patchPlayer(id: string, patch: Partial<Player>) {
  const game = Game.get();
  const player = game.players[id];
  if (!player) return;
  const updated = { ...player, ...patch };
  const newPlayers = { ...game.players, [id]: updated };
  Game.set({ ...game, players: newPlayers });
}

export function removePlayer(id: string) {
  const game = Game.get();
  const newPlayers = { ...game.players };
  delete newPlayers[id];
  Game.set({ ...game, players: newPlayers });
}

export function updatePlayer(p: Player, dt: number): Partial<Player> {
  let ax = 0, ay = 0;

  if (isDown("ArrowLeft") || isDown("a"))  ax -= 1;
  if (isDown("ArrowRight") || isDown("d")) ax += 1;
  if (isDown("ArrowUp") || isDown("w"))    ay -= 1;
  if (isDown("ArrowDown") || isDown("s"))  ay += 1;

  if (ax !== 0 && ay !== 0) { // normalize diagonal
    const inv = 1 / Math.sqrt(2);
    ax *= inv; ay *= inv;
  }


  const me = Game.get().players[p.id];
  if (!me) return {}; // should never happen
  const now = Date.now();
  const hasSpeed = me.speedUntil && me.speedUntil > now;
  if (hasSpeed) {
    ax *= 1.5;
    ay *= 1.5;
  }
  const vx = ax * PLAYER_SPEED;
  const vy = ay * PLAYER_SPEED;

  // Current tile position before movement
  // const oldTileX = Math.floor((p.position.x + TILE_SIZE / 2) / TILE_SIZE);
  // const oldTileY = Math.floor((p.position.y + TILE_SIZE / 2) / TILE_SIZE);

  // New tile position after movement
  const corrected = resolveGridCollisions(p.position, vx, vy, dt, p.id);
  
  // const newTileX = Math.floor((corrected.x + vx * dt + TILE_SIZE / 2) / TILE_SIZE);
  // const newTileY = Math.floor((corrected.y + vy * dt + TILE_SIZE / 2) / TILE_SIZE);

  // proposed position (without collisions)
  // const proposed = { x: p.position.x + vx * dt, y: p.position.y + vy * dt };



  // facing
  let facing = p.facing;
  if (vx !== 0 || vy !== 0) {
    if (Math.abs(vx) >= Math.abs(vy)) {
      facing = vx > 0 ? Direction.Right : Direction.Left;
    } else {
      facing = vy > 0 ? Direction.Down : Direction.Up;
    }
  }

  return {
    position: corrected,     // <— use collided position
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

export function placeBomb(playerId: string) {
  const game = Game.get();
  const me = game.players[playerId];
  if (!me || me.spectator) return;

  if (me.detonator) {
    // if player has detonator, check if there are any active bombs to detonate, if there is an active bomb, detonate it by emiting to server, otherwise continue
    const activeBombs = Object.values(game.bombs).filter(bomb => bomb.ownerId === playerId && bomb.state === "planted");
    if (activeBombs.length > 0) {
      // detonate all active bombs
      activeBombs.forEach(bomb => {
        getSocket().emit("player:placeBomb", { id: playerId, bombId: bomb.id, x: bomb.x, y: bomb.y, range:bomb.range});
      });
      return; // detonator ignores cooldown and active bomb limits 
    }
  }

  // checking to see if there is a bomb already at this location, so u dont spam bombs in the same spot (when u have a powerup)
  const playerTileX = Math.floor((me.position.x + TILE_SIZE / 2) / TILE_SIZE);
  const playerTileY = Math.floor((me.position.y + TILE_SIZE / 2) / TILE_SIZE);

  const bombExists = Object.values(game.bombs).find(
    bomb => bomb.x === playerTileX && bomb.y === playerTileY
  );
  if (bombExists) return; // don't place another bomb here

  // snap bomb to center of tile
let range = 1;

if (me.extraRange) {
  range = 15; // extraRange powerup gives +2 range (total 3)
}

const bombId = `bomb-${playerId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

const bomb = createBomb(playerId, playerTileX, playerTileY, range); // default range 1 for now, can be modified later with powerups
  // add short delay before owner can walk through their own bomb
  bomb.allowOwnerPass = true;
  bomb.allowedPassPlayers = new Set([playerId]);

  const newPendingBombs = new Set(game.pendingBombs);
  newPendingBombs.add(bombId);
  
  Game.set({
    ...game,
    pendingBombs: newPendingBombs,
  });
  
    // tell server
    getSocket().emit("player:placeBomb", {
      id: playerId,
      bombId: bomb.id,
      x: playerTileX,
      y: playerTileY,
      range: range,
    });
    setTimeout(() => {
      const currentGame = Game.get();
      if (currentGame.pendingBombs.has(bombId) && !currentGame.bombs[bombId]) {
        console.log(`Bomb ${bombId} was never confirmed by server, removing pending marker`);
        const newPending = new Set(currentGame.pendingBombs);
        newPending.delete(bombId);
        Game.set({ ...currentGame, pendingBombs: newPending });
      }
    }, 2000); // 2 second timeout for server response
}

export function confirmBombPlacement(bombId: string) {
  const game = Game.get();
  const newPendingBombs = new Set(game.pendingBombs);
  newPendingBombs.delete(bombId);
  Game.set({ ...game, pendingBombs: newPendingBombs });
}

export function updateBombPassPermissions() {
  const game = Game.get();
  let needsUpdate = false;

  for (const bombId in game.bombs) {
    const bomb = game.bombs[bombId];
    if (!bomb.allowedPassPlayers || bomb.allowedPassPlayers.size === 0) continue;

    const playersToRemove: string[] = [];

    // Check each player in the allowed list
    for (const playerId of bomb.allowedPassPlayers) {
      const player = game.players[playerId];
      if (!player || player.spectator) {
        playersToRemove.push(playerId);
        continue;
      }

      // Calculate player's current tile
      const pTileX = Math.floor((player.position.x + TILE_SIZE / 2) / TILE_SIZE);
      const pTileY = Math.floor((player.position.y + TILE_SIZE / 2) / TILE_SIZE);

      // If player has left the bomb tile, remove from allowed list
      if (pTileX !== bomb.x || pTileY !== bomb.y) {
        playersToRemove.push(playerId);
      }
    }

    // Remove players who have left the bomb
    if (playersToRemove.length > 0) {
      needsUpdate = true;
      playersToRemove.forEach(pid => bomb.allowedPassPlayers?.delete(pid));
    }
  }

  if (needsUpdate) {
    Game.set({ ...game, bombs: { ...game.bombs } });
  }
}

export function cleanupPendingBombs() {
  const game = Game.get();
  const now = Date.now();
  const timeout = 3500; // 3.5 second timeout
  
  let needsUpdate = false;
  const newPendingBombs = new Set(game.pendingBombs);
  
  for (const bombId of newPendingBombs) {
    const bomb = game.bombs[bombId];
    if (!bomb) {
      // bomb was never added, remove from pending
      newPendingBombs.delete(bombId);
      needsUpdate = true;
      continue;
    }
    
    // if bomb has been pending for too long and still in planted state, remove it
    if (now - bomb.placedAt > timeout && (bomb.state === "planted" || bomb.state === "exploding")) {
      console.log(`Removing orphaned bomb ${bombId} - server never confirmed`);
      const newBombs = { ...game.bombs };
      delete newBombs[bombId];
      newPendingBombs.delete(bombId);
      Game.set({ ...game, bombs: newBombs, pendingBombs: newPendingBombs });
      return;
    }
  }
  
  if (needsUpdate) {
    Game.set({ ...game, pendingBombs: newPendingBombs });
  }
}
