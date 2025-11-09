// server/gameState.ts
import { Direction } from "../src/game/types";
import type { Skin } from "../src/shared/skins";
import type { Bomb } from "../src/game/bomb";

export type PlayerState = {
  id: string;
  username: string;
  skin: Skin;
  x: number;
  y: number;
  facing: Direction;
  lives: number;
  invulnerableUntil?: number; // ms timestamp

  // Powerups
  currentPowerup: "extraBomb" | "extraRange" | "speed" | "extraLife" | "detonator" | "passBomb" | "invincible" | "nuke" | null; // Track the current active powerup

  extraBomb: boolean;   // place one more bomb
  extraRange: boolean;  // bombs +2 range
  speedUntil: number;   // faster movement
  extraLife: boolean;   // up to 3 lives
  detonator: boolean;   // manual detonation
  passBomb: number;    // walk through bombs
  // nuke?: boolean;      // next bomb kills all players

  spawn: { x: number; y: number }; // respawn location
  spectator: boolean;

};



// Powerups lying on the map
export type PowerupItem = {
  id: string;
  type: "extraBomb" | "extraRange" | "speed" | "extraLife" | "detonator" | "passBomb" | "invincible" | "nuke";
  x: number; 
  y: number;
};

// --- Authoritative maps ---
export const gamePlayers = new Map<string, PlayerState>();
export const bombs = new Map<string, Bomb>();
export const powerupItems = new Map<string, PowerupItem>();
