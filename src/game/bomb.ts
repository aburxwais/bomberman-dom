// src/game/bomb.ts
import { getTile, setTile } from "./map";
import {
  INVULNERABLE_TIME,
  PLAYER_SIZE,
  RESPAWN_TIME,
  TILE_SIZE,
} from "./constants";
import type { TypedSocketServer } from "../../server/sockets/types";
import { Direction } from "./types";
import { facingTowardCenter } from "./constants";
import { chatService } from "../../server/services/chatService";

export enum bombState {
  Planted = "planted", // just planted, waiting to explode
  Exploding = "exploding", // explosion active
  Exploded = "exploded", // finished, can be removed
}

export interface Bomb {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  placedAt: number;
  explodeAt: number;
  range: number;
  state: bombState;
  chainTriggered: boolean;
}

export function createBomb(
  ownerId: string,
  x: number,
  y: number,
  range: number,
  overrides: Partial<Bomb> = {}
): Bomb {
  const now = Date.now();
  return {
    id: `bomb-${ownerId}-${now}`,
    ownerId,
    x,
    y,
    placedAt: now,
    explodeAt: now + 3000, // default 3s fuse
    range,
    state: bombState.Planted,
    chainTriggered: false,
    ...overrides,
  };
}

/**
 * Handles a bomb explosion: tile destruction, player damage, cleanup, winner check
 * cause all these happen because of a bomb explosion in one way or another.
 */
export function explodeBomb(
  io: TypedSocketServer,
  bombs: Map<string, Bomb>,
  gamePlayers: Map<
    string,
    {
      username: string;
      skin: string;
      x: number;
      y: number;
      facing: Direction;
      lives: number;
      invulnerableUntil?: number;
      spawn: { x: number; y: number };
      spectator: boolean;
    }
  >,
  bombId: string,
  GAME_ROOM: string
) {
  const bomb = bombs.get(bombId);
  if (!bomb) return;

  console.log(`[explodeBomb] Bomb triggered`, {
    bombId,
    bombTile: { x: bomb.x, y: bomb.y },
    range: bomb.range,
  });

  bomb.state = bombState.Exploding; // mark as exploding so the damage only occurs for the explosion part of the animation
  io.to(GAME_ROOM).emit("bomb:explode", { bombId });

  const hitPlayers = new Set<string>(); // track players already hit by this bomb

  const dirs = [
    { dx: 0, dy: -1 }, // up
    { dx: 1, dy: 0 }, // right
    { dx: 0, dy: 1 }, // down
    { dx: -1, dy: 0 }, // left
  ];

  // --- check bomb center first ---
  for (const [playerID, player] of gamePlayers) {
    if (hitPlayers.has(playerID)) continue;
    if (overlapsTile(player.x, player.y, bomb.x, bomb.y)) {
      hitPlayers.add(playerID);

      const now = Date.now();
      if (player.invulnerableUntil && now < player.invulnerableUntil) {
        console.log(
          `[explodeBomb] Player ${playerID} is invulnerable until ${player.invulnerableUntil}`
        );
        continue;
      }

      player.lives -= 1;
      console.log(
        `[explodeBomb] Player ${playerID} now has ${player.lives} lives`
      );

      const isElimination = player.lives <= 0;
      io.to(GAME_ROOM).emit("game:kill", {
        killerId: bomb.ownerId,
        killerSkin: gamePlayers.get(bomb.ownerId)?.skin || "defaultRed",
        victimId: playerID,
        victimSkin: player.skin,
        isElimination,
      });

      if (isElimination) {
        console.log(`[explodeBomb] Player ${playerID} eliminated`);
        io.to(GAME_ROOM).emit("player:eliminated", { id: playerID });
        gamePlayers.delete(playerID);

        const chatMessage = chatService.addMessage(
          "Killing",
          `Player ${player.username} was ELIMINATED by ${
            gamePlayers.get(bomb.ownerId)?.username || "Unknown"
          }`
        );
        io.to(GAME_ROOM).emit("chat", chatMessage);
      } else {
        io.to(GAME_ROOM).emit("player:hit", {
          id: playerID,
          by: { bombId: bomb.id, ownerId: bomb.ownerId },
          lives: player.lives,
        });

        const chatMessage = chatService.addMessage(
          "Killing",
          `Player ${player.username} was killed by ${
            gamePlayers.get(bomb.ownerId)?.username || "Unknown"
          }`
        );
        io.to(GAME_ROOM).emit("chat", chatMessage);

        // respawn after 3s
        setTimeout(() => {
          const spawn = player.spawn;
          player.x = spawn.x;
          player.y = spawn.y;
          player.facing = facingTowardCenter(spawn.x, spawn.y);

          player.invulnerableUntil = Date.now() + INVULNERABLE_TIME;

          console.log(`[explodeBomb] Respawning player ${playerID} at`, spawn);

          io.to(GAME_ROOM).emit("player:respawn", {
            id: playerID,
            x: player.x,
            y: player.y,
            facing: facingTowardCenter(player.x, player.y),
            lives: player.lives,
          });
        }, RESPAWN_TIME);
      }
    }
  }

  // --- outward flames ---
  for (const { dx, dy } of dirs) {
    for (let step = 1; step <= bomb.range; step++) {
      const tx = bomb.x + dx * step;
      const ty = bomb.y + dy * step;

      console.log(`[explodeBomb] Checking tile`, {
        tx,
        ty,
        step,
        dir: { dx, dy },
      });

      const tile = getTile(tx, ty);
      if (tile === 2) {
        console.log(`[explodeBomb] Hit hard wall at`, { tx, ty });
        break;
      }
      if (tile === 1) {
        console.log(`[explodeBomb] Destroyed soft wall at`, { tx, ty });
        setTile(tx, ty, 0);
        io.to(GAME_ROOM).emit("tile:destroy", { x: tx, y: ty });
        break;
      }

      // --- player hit detection ---
      for (const [playerID, player] of gamePlayers) {
        if (hitPlayers.has(playerID)) continue;

        const centerX = player.x + PLAYER_SIZE / 2;
        const centerY = player.y + PLAYER_SIZE / 2;
        const px = Math.floor(centerX / TILE_SIZE);
        const py = Math.floor(centerY / TILE_SIZE);

        console.log(`[explodeBomb] Compare player vs bomb`, {
          playerID,
          playerRaw: { x: player.x, y: player.y },
          playerTile: { px, py },
          bombTile: { tx, ty },
        });

        if (overlapsTile(player.x, player.y, tx, ty)) {
          hitPlayers.add(playerID);
          console.log(
            `[explodeBomb] Player ${playerID} overlaps explosion tile (${tx},${ty})`
          );

          const now = Date.now();
          if (player.invulnerableUntil && now < player.invulnerableUntil) {
            console.log(
              `[explodeBomb] Player ${playerID} is invulnerable until ${player.invulnerableUntil}`
            );
            continue;
          }

          player.lives -= 1;
          console.log(
            `[explodeBomb] Player ${playerID} now has ${player.lives} lives`
          );

          const isElimination = player.lives <= 0;
          io.to(GAME_ROOM).emit("game:kill", {
            killerId: bomb.ownerId,
            killerSkin: gamePlayers.get(bomb.ownerId)?.skin || "defaultRed",
            victimId: playerID,
            victimSkin: player.skin,
            isElimination,
          });

          if (isElimination) {
            console.log(`[explodeBomb] Player ${playerID} eliminated`);
            io.to(GAME_ROOM).emit("player:eliminated", { id: playerID });
            gamePlayers.delete(playerID);

            const chatMessage = chatService.addMessage(
              "Killing",
              `Player ${player.username} was ELIMINATED by ${
                gamePlayers.get(bomb.ownerId)?.username || "Unknown"
              }`
            );
            io.to(GAME_ROOM).emit("chat", chatMessage);
          } else {
            io.to(GAME_ROOM).emit("player:hit", {
              id: playerID,
              by: { bombId: bomb.id, ownerId: bomb.ownerId },
              lives: player.lives,
            });

            const chatMessage = chatService.addMessage(
              "Killing",
              `Player ${player.username} was killed by ${
                gamePlayers.get(bomb.ownerId)?.username || "Unknown"
              }`
            );

            io.to(GAME_ROOM).emit("chat", chatMessage);

            // respawn after 3s
            setTimeout(() => {
              const spawn = player.spawn;
              player.x = spawn.x;
              player.y = spawn.y;
              player.facing = facingTowardCenter(spawn.x, spawn.y);

              player.invulnerableUntil = Date.now() + INVULNERABLE_TIME;

              console.log(
                `[explodeBomb] Respawning player ${playerID} at`,
                spawn
              );

              io.to(GAME_ROOM).emit("player:respawn", {
                id: playerID,
                x: player.x,
                y: player.y,
                facing: facingTowardCenter(player.x, player.y),
                lives: player.lives,
              });
            }, RESPAWN_TIME);
          }
        }
      }
    }
  }

  // cleanup
  setTimeout(() => {
    console.log(`[explodeBomb] Bomb ${bombId} removed`);
    bombs.delete(bombId);
    io.to(GAME_ROOM).emit("bomb:remove", { bombId });
  }, 500);

  // --- winner check ---
  if (gamePlayers.size === 1) {
    const [winnerId, winner] = [...gamePlayers.entries()][0];
    console.log(`[explodeBomb] Winner: ${winnerId}`);
    io.to(GAME_ROOM).emit("game:winner", {
      id: winnerId,
      username: winner.username, // TODO: pass real username
      skin: winner.skin as "defaultRed" | "rick" | "bat" | "viking",
    });

    
  } else if (gamePlayers.size === 0) {
    console.log(`[explodeBomb] No players left, game end`);
    io.to(GAME_ROOM).emit("game:end");
  }
}

// --- helper: check if player sprite overlaps a tile ---
function overlapsTile(
  playerX: number,
  playerY: number,
  tileX: number,
  tileY: number
): boolean {
  const tileLeft = tileX * TILE_SIZE;
  const tileRight = tileLeft + TILE_SIZE;
  const tileTop = tileY * TILE_SIZE;
  const tileBottom = tileTop + TILE_SIZE;

  const playerLeft = playerX;
  const playerRight = playerX + PLAYER_SIZE;
  const playerTop = playerY;
  const playerBottom = playerY + PLAYER_SIZE;

  return (
    playerRight > tileLeft &&
    playerLeft < tileRight &&
    playerBottom > tileTop &&
    playerTop < tileBottom
  );
}
