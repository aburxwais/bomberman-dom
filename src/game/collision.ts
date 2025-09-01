// src/game/collision.ts
import { COLS, ROWS, TILE_SIZE } from "./constants";
import { isSolid } from "./map";
import type { Vec2 } from "./types";

/**
 * We treat the gameplay collider smaller than the sprite
 * so movement through corridors feels better.
 */
export const HITBOX = Math.floor(TILE_SIZE * 0.7); // e.g., 44px when tile=64
const HALF = HITBOX / 2;

function clamp(val: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, val));
}

// Helpers to convert px to tile
const pxToTile = (px: number) => Math.floor(px / TILE_SIZE);
const tileLeft  = (tx: number) => tx * TILE_SIZE;
const tileRight = (tx: number) => (tx + 1) * TILE_SIZE;
const tileTop   = (ty: number) => ty * TILE_SIZE;
const tileBot   = (ty: number) => (ty + 1) * TILE_SIZE;

export function resolveGridCollisions(posTL: Vec2, vx: number, vy: number, dt: number): Vec2 {
  // Convert to center space (anchor + center-of-tile)
  let cx = posTL.x + TILE_SIZE / 2;
  let cy = posTL.y + TILE_SIZE / 2;

  // Intended movement
  const dx = vx * dt;
  const dy = vy * dt;

  // WORLD BOUNDS (center coords)
  const minCx = HALF;
  const maxCx = COLS * TILE_SIZE - HALF;
  const minCy = HALF;
  const maxCy = ROWS * TILE_SIZE - HALF;

  // ---- X axis
  if (dx !== 0) {
    let nx = cx + dx;

    // vertical span (in tiles) of the collider after X move
    const top = cy - HALF;
    const bot = cy + HALF;
    const minTy = pxToTile(top);
    const maxTy = pxToTile(Math.max(top, bot - 0.001));

    if (dx > 0) {
      // moving right → test tiles on the right edge
      const right = nx + HALF;
      const tx = pxToTile(right);
      for (let ty = minTy; ty <= maxTy; ty++) {
        if (isSolid(tx, ty)) {
          // clamp so right edge touches tile's left
          const clampRight = tileLeft(tx) - 0.001;
          nx = clampRight - HALF;
          break;
        }
      }
    } else {
      // moving left → test tiles on the left edge
      const left = nx - HALF;
      const tx = pxToTile(left);
      for (let ty = minTy; ty <= maxTy; ty++) {
        if (isSolid(tx, ty)) {
          const clampLeft = tileRight(tx) + 0.001;
          nx = clampLeft + HALF;
          break;
        }
      }
    }

    // world bounds clamp
    cx = clamp(nx, minCx, maxCx);
  }

  // ---- Y axis
  if (dy !== 0) {
    let ny = cy + dy;

    // horizontal span (in tiles) of the collider after Y move
    const left = cx - HALF;
    const right = cx + HALF;
    const minTx = pxToTile(left);
    const maxTx = pxToTile(Math.max(left, right - 0.001));

    if (dy > 0) {
      // moving down → test bottom edge
      const bottom = ny + HALF;
      const ty = pxToTile(bottom);
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (isSolid(tx, ty)) {
          const clampBottom = tileTop(ty) - 0.001;
          ny = clampBottom - HALF;
          break;
        }
      }
    } else {
      // moving up → test top edge
      const top = ny - HALF;
      const ty = pxToTile(top);
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (isSolid(tx, ty)) {
          const clampTop = tileBot(ty) + 0.001;
          ny = clampTop + HALF;
          break;
        }
      }
    }

    cy = clamp(ny, minCy, maxCy);
  }

  // Convert center back to your top-left anchor
  return {
    x: cx - TILE_SIZE / 2,
    y: cy - TILE_SIZE / 2,
  };
}
