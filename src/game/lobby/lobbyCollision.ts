import { LOBBY_COLS, LOBBY_ROWS, LOBBY_TILE_SIZE, isLobbySolid } from "./lobbyMap";
import type { Vec2 } from "../types";

// Lobby collision system (adapted from game's collision.ts)
const LOBBY_HITBOX = Math.floor(LOBBY_TILE_SIZE * 0.7);
const LOBBY_HALF = LOBBY_HITBOX / 2;

const lobbyPxToTile = (px: number) => Math.floor(px / LOBBY_TILE_SIZE);
const lobbyTileLeft = (tx: number) => tx * LOBBY_TILE_SIZE;
const lobbyTileRight = (tx: number) => (tx + 1) * LOBBY_TILE_SIZE;
const lobbyTileTop = (ty: number) => ty * LOBBY_TILE_SIZE;
const lobbyTileBot = (ty: number) => (ty + 1) * LOBBY_TILE_SIZE;

const LOBBY_MIN_CX = LOBBY_HALF;
const LOBBY_MAX_CX = LOBBY_COLS * LOBBY_TILE_SIZE - LOBBY_HALF;
const LOBBY_MIN_CY = LOBBY_HALF;
const LOBBY_MAX_CY = LOBBY_ROWS * LOBBY_TILE_SIZE - LOBBY_HALF;

function clamp(val: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, val));
}

export function resolveLobbyGridCollisions(posTL: Vec2, vx: number, vy: number, dt: number): Vec2 {
  if (vx === 0 && vy === 0) {
    return { x: posTL.x, y: posTL.y };
  }

  // Convert to center space
  let cx = posTL.x + LOBBY_TILE_SIZE / 2;
  let cy = posTL.y + LOBBY_TILE_SIZE / 2;

  const dx = vx * dt;
  const dy = vy * dt;

  // X axis collision
  if (dx !== 0) {
    const nx = cx + dx;
    const top = cy - LOBBY_HALF;
    const bot = cy + LOBBY_HALF;
    const minTy = lobbyPxToTile(top);
    const maxTy = lobbyPxToTile(Math.max(top, bot - 1));

    if (dx > 0) {
      // moving right
      const right = nx + LOBBY_HALF;
      const tx = lobbyPxToTile(right);
      
      if (tx >= LOBBY_COLS) {
        cx = LOBBY_MAX_CX;
      } else {
        let hasCollision = false;
        for (let ty = minTy; ty <= maxTy && ty < LOBBY_ROWS; ty++) {
          if (ty >= 0 && isLobbySolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cx = lobbyTileLeft(tx) - LOBBY_HALF - 1;
        } else {
          cx = clamp(nx, LOBBY_MIN_CX, LOBBY_MAX_CX);
        }
      }
    } else {
      // moving left
      const left = nx - LOBBY_HALF;
      const tx = lobbyPxToTile(left);
      
      if (tx < 0) {
        cx = LOBBY_MIN_CX;
      } else {
        let hasCollision = false;
        for (let ty = minTy; ty <= maxTy && ty < LOBBY_ROWS; ty++) {
          if (ty >= 0 && isLobbySolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cx = lobbyTileRight(tx) + LOBBY_HALF + 1;
        } else {
          cx = clamp(nx, LOBBY_MIN_CX, LOBBY_MAX_CX);
        }
      }
    }
  }

  // Y axis collision
  if (dy !== 0) {
    const ny = cy + dy;
    const left = cx - LOBBY_HALF;
    const right = cx + LOBBY_HALF;
    const minTx = lobbyPxToTile(left);
    const maxTx = lobbyPxToTile(Math.max(left, right - 1));

    if (dy > 0) {
      // moving down
      const bottom = ny + LOBBY_HALF;
      const ty = lobbyPxToTile(bottom);
      
      if (ty >= LOBBY_ROWS) {
        cy = LOBBY_MAX_CY;
      } else {
        let hasCollision = false;
        for (let tx = minTx; tx <= maxTx && tx < LOBBY_COLS; tx++) {
          if (tx >= 0 && isLobbySolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cy = lobbyTileTop(ty) - LOBBY_HALF - 1;
        } else {
          cy = clamp(ny, LOBBY_MIN_CY, LOBBY_MAX_CY);
        }
      }
    } else {
      // moving up
      const top = ny - LOBBY_HALF;
      const ty = lobbyPxToTile(top);
      
      if (ty < 0) {
        cy = LOBBY_MIN_CY;
      } else {
        let hasCollision = false;
        for (let tx = minTx; tx <= maxTx && tx < LOBBY_COLS; tx++) {
          if (tx >= 0 && isLobbySolid(tx, ty)) {
            hasCollision = true;
            break;
          }
        }
        
        if (hasCollision) {
          cy = lobbyTileBot(ty) + LOBBY_HALF + 1;
        } else {
          cy = clamp(ny, LOBBY_MIN_CY, LOBBY_MAX_CY);
        }
      }
    }
  }

  // Convert back to top-left anchor
  return {
    x: cx - LOBBY_TILE_SIZE / 2,
    y: cy - LOBBY_TILE_SIZE / 2
  };
}