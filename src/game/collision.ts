// src/game/collision.ts
import { PLAYER_HITBOX_W, PLAYER_HITBOX_H, COLS, ROWS, TILE_SIZE } from "./constants";
import { isSolid } from "./map";
import type { Vec2 } from "./types";
import { gamePlayers, powerupItems, bombs } from "../../server/gameState";
import { Game } from "./state";

const HALF_W = PLAYER_HITBOX_W / 2;
const HALF_H = PLAYER_HITBOX_H / 2;

function clamp(val: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, val));
}

// Cache these calculations
const pxToTile = (px: number) => Math.floor(px / TILE_SIZE);
const tileLeft = (tx: number) => tx * TILE_SIZE;
const tileRight = (tx: number) => (tx + 1) * TILE_SIZE;
const tileTop = (ty: number) => ty * TILE_SIZE;
const tileBot = (ty: number) => (ty + 1) * TILE_SIZE;

// World bounds (calculated once)
const MIN_CX = HALF_W;
const MAX_CX = COLS * TILE_SIZE - HALF_W;
const MIN_CY = HALF_H;
const MAX_CY = ROWS * TILE_SIZE - HALF_H;

// Reuse objects to avoid garbage collection
const tempResult = { x: 0, y: 0 };

export function resolveGridCollisions(
  posTL: Vec2,
  vx: number,
  vy: number,
  dt: number,
  playerId: string
): Vec2 {
  if (vx === 0 && vy === 0) {
    tempResult.x = posTL.x;
    tempResult.y = posTL.y;
    return tempResult;
  }

  let cx = posTL.x + TILE_SIZE / 2;
  let cy = posTL.y + TILE_SIZE / 2;

  const dx = vx * dt;
  const dy = vy * dt;

  // --- X axis
  if (dx !== 0) {
    const nx = cx + dx;
    const top = cy - HALF_H;
    const bot = cy + HALF_H;
    const minTy = pxToTile(top);
    const maxTy = pxToTile(bot - 1);

    if (dx > 0) {
      // right
      const right = nx + HALF_W;
      const tx = pxToTile(right);
      if (tx >= COLS) {
        cx = MAX_CX;
      } else {
        let blocked = false;
        for (let ty = minTy; ty <= maxTy && ty < ROWS; ty++) {
          if (ty >= 0 && isBlocked(tx, ty, playerId)) {
            blocked = true;
            break;
          }
        }
        cx = blocked ? tileLeft(tx) - HALF_W - 1 : clamp(nx, MIN_CX, MAX_CX);
      }
    } else {
      // left
      const left = nx - HALF_W;
      const tx = pxToTile(left);
      if (tx < 0) {
        cx = MIN_CX;
      } else {
        let blocked = false;
        for (let ty = minTy; ty <= maxTy && ty < ROWS; ty++) {
          if (ty >= 0 && isBlocked(tx, ty, playerId)) {
            blocked = true;
            break;
          }
        }
        cx = blocked ? tileRight(tx) + HALF_W + 1 : clamp(nx, MIN_CX, MAX_CX);
      }
    }
  }

  // --- Y axis
  if (dy !== 0) {
    const ny = cy + dy;
    const left = cx - HALF_W;
    const right = cx + HALF_W;
    const minTx = pxToTile(left);
    const maxTx = pxToTile(right - 1);

    if (dy > 0) {
      // down
      const bottom = ny + HALF_H;
      const ty = pxToTile(bottom);
      if (ty >= ROWS) {
        cy = MAX_CY;
      } else {
        let blocked = false;
        for (let tx = minTx; tx <= maxTx && tx < COLS; tx++) {
          if (tx >= 0 && isBlocked(tx, ty, playerId)) {
            blocked = true;
            break;
          }
        }
        cy = blocked ? tileTop(ty) - HALF_H - 1 : clamp(ny, MIN_CY, MAX_CY);
      }
    } else {
      // up
      const top = ny - HALF_H;
      const ty = pxToTile(top);
      if (ty < 0) {
        cy = MIN_CY;
      } else {
        let blocked = false;
        for (let tx = minTx; tx <= maxTx && tx < COLS; tx++) {
          if (tx >= 0 && isBlocked(tx, ty, playerId)) {
            blocked = true;
            break;
          }
        }
        cy = blocked ? tileBot(ty) + HALF_H + 1 : clamp(ny, MIN_CY, MAX_CY);
      }
    }
  }

  tempResult.x = cx - TILE_SIZE / 2;
  tempResult.y = cy - TILE_SIZE / 2;
  return tempResult;
}

export function isBlocked(tx: number, ty: number, playerId: string): boolean {
  if (isSolid(tx, ty)) {
    console.log("[isBlocked] Solid wall at", tx, ty);
    return true;
  }

  const game = Game.get();

  for (const bombId in game.bombs) {
    const bomb = game.bombs[bombId];

    // correct player pixel position (tile → pixel top-left)
    const tilePx = tx * TILE_SIZE;
    const tilePy = ty * TILE_SIZE;

    const hit = overlapsBomb(tilePx, tilePy, bomb.x, bomb.y);
    if (hit) {
      console.log(
        "[isBlocked] Overlap detected:",
        { playerId, tile: { tx, ty, tilePx, tilePy } },
        { bombId, bombX: bomb.x, bombY: bomb.y, owner: bomb.ownerId, allowOwnerPass: bomb.allowOwnerPass }
      );

      if (bomb.ownerId === playerId && bomb.allowOwnerPass) {
        console.log("[isBlocked] Allowing owner pass through", bombId);
        continue;
      }

      return true;
    }
  }

  return false;
}


export function tryPickupPowerup(playerId: string, x: number, y: number) {
  const item = Array.from(powerupItems.values()).find(
    (p) => p.x === x && p.y === y
  );
  if (!item) return null; // nothing to pickup

  const player = gamePlayers.get(playerId);
  if (!player) return null;

  // Apply effect locally
  switch (item.type) {
    case "extraBomb":
      player.extraBomb = true;
      break;
    case "extraRange":
      player.extraRange = true;
      break;
    case "speed":
      player.speed = true;
      break;
    case "extraLife":
      player.lives = Math.min(player.lives + 1, 3);
      break; // add life but max 3
    case "detonator":
      player.detonator = true;
      break;
    case "passWall":
      player.passWall = true;
      break;
    case "passBomb":
      player.passBomb = true;
      break;
  }

  powerupItems.delete(item.id);

  return { id: playerId, type: item.type }; // return so lobby.ts can emit
}

// check if a player's hitbox overlaps a bomb at tileX,tileY
export function overlapsBomb(
  px: number,
  py: number,
  bombX: number,
  bombY: number
): boolean {
  // bomb bounds
  const bombLeft = bombX * TILE_SIZE;
  const bombRight = bombLeft + TILE_SIZE;
  const bombTop = bombY * TILE_SIZE;
  const bombBottom = bombTop + TILE_SIZE;

  // player bounds
  const HALF_H = PLAYER_HITBOX_H / 2;
  const HALF_W = PLAYER_HITBOX_W / 2;
  const centerX = px + TILE_SIZE / 2;
  const centerY = py + TILE_SIZE / 2;

  // Build a smaller AABB (hitbox) centered on the sprite
  const playerLeft = centerX - HALF_W;
  const playerRight = centerX + HALF_W;
  const playerTop = centerY - HALF_H;
  const playerBottom = centerY + HALF_H;

  // return true if they overlap
  return (
    playerRight > bombLeft &&
    playerLeft < bombRight &&
    playerBottom > bombTop &&
    playerTop < bombBottom
  );
}


export function playerOverlapsBomb(
  playerX: number,
  playerY: number,
  bombTileX: number,
  bombTileY: number
): boolean {
  const HALF_H = PLAYER_HITBOX_H / 2;
  const HALF_W = PLAYER_HITBOX_W / 2;
  const cx = playerX + TILE_SIZE / 2;
  const cy = playerY + TILE_SIZE / 2;

  const playerLeft   = cx - HALF_W;
  const playerRight  = cx + HALF_W ;
  const playerTop    = cy - HALF_H;
  const playerBottom = cy + HALF_H;

  const bombLeft   = bombTileX * TILE_SIZE;
  const bombRight  = bombLeft + TILE_SIZE;
  const bombTop    = bombTileY * TILE_SIZE;
  const bombBottom = bombTop + TILE_SIZE;

  return (
    playerRight > bombLeft &&
    playerLeft < bombRight &&
    playerBottom > bombTop &&
    playerTop < bombBottom
  );
}