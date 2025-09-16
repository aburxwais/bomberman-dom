// src/game/collision.ts
import { COLS, ROWS, TILE_SIZE } from "./constants";
import { isSolid } from "./map";
import type { Vec2 } from "./types";
import {gamePlayers, powerupItems, bombs} from "../../server/gameState"

export const HITBOX = Math.floor(TILE_SIZE * 0.7);
const HALF = HITBOX / 2;

function clamp(val: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, val));
}

// Cache these calculations
const pxToTile = (px: number) => Math.floor(px / TILE_SIZE);
const tileLeft  = (tx: number) => tx * TILE_SIZE;
const tileRight = (tx: number) => (tx + 1) * TILE_SIZE;
const tileTop   = (ty: number) => ty * TILE_SIZE;
const tileBot   = (ty: number) => (ty + 1) * TILE_SIZE;

// World bounds (calculated once)
const MIN_CX = HALF;
const MAX_CX = COLS * TILE_SIZE - HALF;
const MIN_CY = HALF;
const MAX_CY = ROWS * TILE_SIZE - HALF;

// Reuse objects to avoid garbage collection
const tempResult = { x: 0, y: 0 };

export function resolveGridCollisions(posTL: Vec2, vx: number, vy: number, dt: number): Vec2 {
  // Early return if no movement
  if (vx === 0 && vy === 0) {
    tempResult.x = posTL.x;
    tempResult.y = posTL.y;
    return tempResult;
  }

  // Convert to center space
  let cx = posTL.x + TILE_SIZE / 2;
  let cy = posTL.y + TILE_SIZE / 2;

  // Intended movement
  const dx = vx * dt;
  const dy = vy * dt;

  // // Store original for comparison
  // const originalCx = cx;
  // const originalCy = cy;

  // ---- X axis collision
  if (dx !== 0) {
    const nx = cx + dx;

    // Pre-calculate vertical span
    const top = cy - HALF;
    const bot = cy + HALF;
    const minTy = pxToTile(top);
    const maxTy = pxToTile(Math.max(top, bot - 1)); // Use -1 instead of -0.001

    if (dx > 0) {
      // moving right
      const right = nx + HALF;
      const tx = pxToTile(right);
      
      // Early bounds check
      if (tx >= COLS) {
        cx = MAX_CX;
      } else {
        // Check collision
        let hasCollision = false;
        for (let ty = minTy; ty <= maxTy && ty < ROWS; ty++) {
          if (ty >= 0 && isSolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cx = tileLeft(tx) - HALF - 1; // Use -1 instead of -0.001
        } else {
          cx = clamp(nx, MIN_CX, MAX_CX);
        }
      }
    } else {
      // moving left
      const left = nx - HALF;
      const tx = pxToTile(left);
      
      // Early bounds check
      if (tx < 0) {
        cx = MIN_CX;
      } else {
        // Check collision
        let hasCollision = false;
        for (let ty = minTy; ty <= maxTy && ty < ROWS; ty++) {
          if (ty >= 0 && isSolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cx = tileRight(tx) + HALF + 1; // Use +1 instead of +0.001
        } else {
          cx = clamp(nx, MIN_CX, MAX_CX);
        }
      }
    }
  }

  // ---- Y axis collision
  if (dy !== 0) {
    const ny = cy + dy;

    // Pre-calculate horizontal span
    const left = cx - HALF;
    const right = cx + HALF;
    const minTx = pxToTile(left);
    const maxTx = pxToTile(Math.max(left, right - 1)); // Use -1 instead of -0.001

    if (dy > 0) {
      // moving down
      const bottom = ny + HALF;
      const ty = pxToTile(bottom);
      
      // Early bounds check
      if (ty >= ROWS) {
        cy = MAX_CY;
      } else {
        // Check collision
        let hasCollision = false;
        for (let tx = minTx; tx <= maxTx && tx < COLS; tx++) {
          if (tx >= 0 && isSolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cy = tileTop(ty) - HALF - 1;
        } else {
          cy = clamp(ny, MIN_CY, MAX_CY);
        }
      }
    } else {
      // moving up
      const top = ny - HALF;
      const ty = pxToTile(top);
      
      // Early bounds check
      if (ty < 0) {
        cy = MIN_CY;
      } else {
        // Check collision
        let hasCollision = false;
        for (let tx = minTx; tx <= maxTx && tx < COLS; tx++) {
          if (tx >= 0 && isSolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cy = tileBot(ty) + HALF + 1;
        } else {
          cy = clamp(ny, MIN_CY, MAX_CY);
        }
      }
    }
  }

  // Convert back to top-left anchor
  tempResult.x = cx - TILE_SIZE / 2;
  tempResult.y = cy - TILE_SIZE / 2;
  
  return tempResult;
}



export function isBlocked(x: number, y: number, playerId: string): boolean {
  if (isSolid(x, y)) return true;

  const bomb = Array.from(bombs.values()).find(b => b.x === x && b.y === y);
  if (bomb) {
    if (bomb.state === "exploding") return true;
    const player = gamePlayers.get(playerId);
    return !player?.passBomb;
  }

  return false;
}

export function tryPickupPowerup(playerId: string, x: number, y: number) {
  const item = Array.from(powerupItems.values()).find(p => p.x === x && p.y === y);
  if (!item) return null; // nothing to pickup

  const player = gamePlayers.get(playerId);
  if (!player) return null;

  // Apply effect locally
  switch (item.type) {
    case "extraBomb":  player.extraBomb   = true; break;
    case "extraRange": player.extraRange  = true; break;
    case "speed":      player.speed       = true; break;
    case "extraLife":  player.lives       = Math.min(player.lives + 1, 3); break; // add life but max 3
    case "detonator":  player.detonator   = true; break;
    case "passWall":   player.passWall    = true; break;
    case "passBomb":   player.passBomb    = true; break;
  }

  powerupItems.delete(item.id);

  return { id: playerId, type: item.type }; // return so lobby.ts can emit
}
