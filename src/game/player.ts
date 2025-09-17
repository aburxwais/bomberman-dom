import type { Vec2 } from "./types";
import { Direction } from "./types";
import { PLAYER_SIZE } from "./constants";
import { Skin } from "./sprites";

export interface Player {
  // anything we know we wanna track / change about the player
  id: string;
  skin: Skin; // we have this here so we can change it based on movement

  // core stats
  lives: number;

  // position and movement
  position: Vec2;
  velocity: Vec2;
  size: number; // in pixels, assuming square for simplicity
  facing: Direction;

  // animation state
  hasBomb: boolean; // true = show bomb on idle
  animFrame: number; // which run frame
  animTime: number; // accumulator for timing

  // powerups (these are all server authoritative, but client needs to know for display)
  speedUntil?: number;
  extraBomb?: boolean;
  extraRange?: boolean;
  detonator?: boolean;
  passWall?: boolean;
  passBomb?: boolean;
  
}

export function createPlayer(id: string, skin: Skin, startPos: Vec2): Player {
  return {
    id,
    skin,
    lives: 3,
    position: startPos,
    velocity: { x: 0, y: 0 },
    size: PLAYER_SIZE,
    facing: Direction.Down, // default facing down
    hasBomb: false,
    animFrame: 0,
    animTime: 0,
  };
}
