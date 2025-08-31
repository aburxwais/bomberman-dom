import type { Vec2} from "./types";
import { Direction } from "./types";
import { PLAYER_SIZE } from "./constants";

export interface Player {  // anything we know we wanna track / change about the player
    id: string;
    skin: string; // we have this here so we can change it based on movement


    // core stats
    lives: number;

    // position and movement
    position: Vec2;
    velocity: Vec2;
    size: number; // in pixels, assuming square for simplicity
    facing: Direction;
}

export function createPlayer(id: string, skin: string, startPos: Vec2): Player {
    return {
        id,
        skin,
        lives: 3, 
        position: startPos,
        velocity: { x: 0, y: 0 },
        size: PLAYER_SIZE,
        facing: Direction.Down, // default facing down
    };
}

