// things like map size, tile size, etc...
// sizes in pixels
import { Direction } from "./types";

export const TILE_SIZE = 48; 

export const COLS = 17; 
export const ROWS = 12; 

export const MAP_WIDTH = COLS * TILE_SIZE; 
export const MAP_HEIGHT = ROWS * TILE_SIZE;

export const RESPAWN_TIME = 3000; // milliseconds to respawn after death
export const INVULNERABLE_TIME = 5000; // milliseconds of invulnerability after respawn


// player constants
export const PLAYER_SIZE = 58; 
export const PLAYER_HITBOX_H = 44// slightly smaller than tile, actual size is 58 but thats a visual size
export const PLAYER_HITBOX_W = 34; // slightly smaller than tile, actual size is 58 but thats a visual size
export const PLAYER_SPEED = 120; // pixels per second
export const PLAYER_SIZE_OFFSET = (TILE_SIZE - PLAYER_SIZE) / 2; // to center player in tile


export const STEP = 1 / 60; // fixed time step of 1/60th of a second for game loop


export function facingTowardCenter(px: number, py: number): Direction {
    const dx = MAP_WIDTH / 2 - px;
    const dy = MAP_HEIGHT / 2 - py;
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? Direction.Right : Direction.Left;
    return dy >= 0 ? Direction.Down : Direction.Up;
  }
  