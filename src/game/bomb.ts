// src/game/bomb.ts
import { getTile, setTile, countDestructibleTiles, randomizeDestructibleWalls } from "./map";
import {
  PLAYER_HITBOX_H,
  PLAYER_HITBOX_W,
  PLAYER_SIZE,
  TILE_SIZE,
  RESPAWN_TIME,
  INVULNERABLE_TIME,
} from "./constants";
import { spawnPowerup } from "./powerups";

export enum bombState {
  Planted = "planted", // just planted, waiting to explode
  Exploding = "exploding", // explosion active
  Exploded = "exploded", // finished, can be removed
}

import type { TypedSocketServer } from "../../server/sockets/types";
import { Direction } from "./types";
import { facingTowardCenter } from "./constants";
import { chatService } from "../../server/services/chatService";
import { powerupItems } from "../../server/gameState";

export interface Bomb {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  placedAt: number;
  explodeAt: number;
  range: number;
  state: bombState;
  allowOwnerPass?: boolean; // can the owner walk through this bomb (for a short time after placing it)
  allowedPassPlayers?: Set<string>; // which players can pass through this bomb (for a short time after placing it)
  isDetonator?: boolean; // was this bomb placed by a player with the detonator powerup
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
    ...overrides,
  };
}

/**
 * Handles a bomb explosion: tile destruction, player damage, cleanup, winner check
 * cause all these happen because of a bomb explosion in one way or another.
 * Returns winner info if there's a winner, null otherwise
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
): { winnerId: string; winner: { username: string; skin: string } } | null {
  const bomb = bombs.get(bombId);
  if (!bomb) return null;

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
        continue;
      }

      if (!player.spectator) {
        player.spectator = true;
        player.lives -= 1;

        const isElimination = player.lives <= 0;
        io.to(GAME_ROOM).emit("game:kill", {
          killerId: bomb.ownerId,
          killerSkin: gamePlayers.get(bomb.ownerId)?.skin || "defaultRed",
          victimId: playerID,
          victimSkin: player.skin,
          isElimination,
        });

        if (isElimination) {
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
            player.spectator = false;
            player.facing = facingTowardCenter(spawn.x, spawn.y);

            player.invulnerableUntil = Date.now() + INVULNERABLE_TIME;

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

  // --- outward flames ---
  for (const { dx, dy } of dirs) {
    for (let step = 1; step <= bomb.range; step++) {
      const tx = bomb.x + dx * step;
      const ty = bomb.y + dy * step;
      const tile = getTile(tx, ty);
      if (tile === 2) {
        break;
      }
      if (tile === 1) {
        setTile(tx, ty, 0);
        io.to(GAME_ROOM).emit("tile:destroy", { x: tx, y: ty });

        spawnPowerup(io, tx, ty);
        // if a soft tile is destroyed, there is a chance to spawn a powerup

        break;
      }

      // --- player hit detection ---
      for (const [playerID, player] of gamePlayers) {
        if (hitPlayers.has(playerID)) continue;

        // i think these below vars were just for debugging

        // const centerX = player.x + PLAYER_SIZE / 2;
        // const centerY = player.y + PLAYER_SIZE / 2;
        // const px = Math.floor(centerX / TILE_SIZE);
        // const py = Math.floor(centerY / TILE_SIZE);

        if (overlapsTile(player.x, player.y, tx, ty)) {
          hitPlayers.add(playerID);

          const now = Date.now();
          if (player.invulnerableUntil && now < player.invulnerableUntil) {
            continue;
          }

          if (!player.spectator) {
            player.spectator = true;
            player.lives -= 1;

            const isElimination = player.lives <= 0;
            io.to(GAME_ROOM).emit("game:kill", {
              killerId: bomb.ownerId,
              killerSkin: gamePlayers.get(bomb.ownerId)?.skin || "defaultRed",
              victimId: playerID,
              victimSkin: player.skin,
              isElimination,
            });

            if (isElimination) {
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
            }

            // respawn after 3s
            setTimeout(() => {
              const spawn = player.spawn;
              player.x = spawn.x;
              player.y = spawn.y;
              player.spectator = false;
              player.facing = facingTowardCenter(spawn.x, spawn.y);

              player.invulnerableUntil = Date.now() + INVULNERABLE_TIME;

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
    bombs.delete(bombId);
    io.to(GAME_ROOM).emit("bomb:remove", { bombId });
  }, 500);

  // --- check if we need to respawn walls ---
  const currentWallCount = countDestructibleTiles();
  const MIN_WALLS = 10;
  const RESPAWN_COUNT = 20;

  if (currentWallCount <= MIN_WALLS) {
    // Get player tile positions to avoid spawning walls on them
    const playerTilePositions: { x: number; y: number }[] = [];
    gamePlayers.forEach((player) => {
      const centerX = player.x + PLAYER_SIZE / 2;
      const centerY = player.y + PLAYER_SIZE / 2;
      const tileX = Math.floor(centerX / TILE_SIZE);
      const tileY = Math.floor(centerY / TILE_SIZE);
      playerTilePositions.push({ x: tileX, y: tileY });
    });

    // Get powerup tile positions to avoid spawning walls on them
    const powerupTilePositions: { x: number; y: number }[] = [];
    powerupItems.forEach((powerup) => {
      powerupTilePositions.push({ x: powerup.x, y: powerup.y });
    });

    // Spawn new walls, avoiding player and powerup positions
    const spawnedWalls = randomizeDestructibleWalls(
      RESPAWN_COUNT,
      playerTilePositions,
      powerupTilePositions
    );

    // Notify clients about the new walls
    if (spawnedWalls && spawnedWalls.length > 0) {
      io.to(GAME_ROOM).emit("walls:spawn", { tiles: spawnedWalls });
    }
  }

  // --- winner check ---
  if (gamePlayers.size === 1) {
    const [winnerId, winner] = [...gamePlayers.entries()][0];
    io.to(GAME_ROOM).emit("game:winner", {
      id: winnerId,
      username: winner.username, // TODO: pass real username
      skin: winner.skin as "defaultRed" | "rick" | "bat" | "viking",
    });
    return { winnerId, winner };
  } else if (gamePlayers.size === 0) {
    io.to(GAME_ROOM).emit("game:end");
  }

  return null;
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

  // Center of the rendered sprite (which is 58x58)
  const centerX = playerX + PLAYER_SIZE / 2;
  const centerY = playerY + PLAYER_SIZE / 2;

  // Build a smaller AABB (hitbox) centered on the sprite
  const HALF_H = PLAYER_HITBOX_H / 2;
  const HALF_W = PLAYER_HITBOX_W / 2;
  const playerLeft = centerX - HALF_W;
  const playerRight = centerX + HALF_W;
  const playerTop = centerY - HALF_H;
  const playerBottom = centerY + HALF_H;

  return (
    playerRight > tileLeft &&
    playerLeft < tileRight &&
    playerBottom > tileTop &&
    playerTop < tileBottom
  );
}
