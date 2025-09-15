import type { Direction } from "../game/types";
import type { Skin } from "../game/sprites";
import { bombState } from "../game/bomb";

export interface LobbyPlayer {
  id: string;
  username: string;
  skin: Skin;
  position: { x: number; y: number };
  velocity: { x: number; y: number };
  facing: Direction;
  animFrame: number;
  animTime: number;
  hasBomb: boolean;
}

export interface LobbyBomb {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  placedAt: number;
  explodeAt: number;
  range: number;
  state: bombState;
}