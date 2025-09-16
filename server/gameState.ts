// server/gameState.ts
import { Direction } from "../src/game/types";
import type { Skin } from "../src/shared/skins";
import type { Bomb } from "../src/game/bomb";

export type PlayerState = {
  id: string;
  skin: Skin;
  x: number;
  y: number;
  facing: Direction;
  lives: number;
  invulnerableUntil?: number; // ms timestamp

  // Powerups

  extraBomb: boolean;   // place one more bomb
  extraRange: boolean;  // bombs +2 range
  speed: boolean;       // faster movement
  extraLife: boolean;   // up to 3 lives
  detonator: boolean;   // manual detonation
  passWall: boolean;    // walk through walls
  passBomb: boolean;    // walk through bombs

  spawn: { x: number; y: number }; // respawn location
};



// Powerups lying on the map
export type PowerupItem = {
  id: string;
  type: "extraBomb" | "extraRange" | "speed" | "extraLife" | "detonator" | "passWall" | "passBomb";
  x: number;
  y: number;
};

// --- Authoritative maps ---
export const gamePlayers = new Map<string, PlayerState>();
export const bombs = new Map<string, Bomb>();
export const powerupItems = new Map<string, PowerupItem>();
