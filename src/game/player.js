import { Direction } from "./types";
import { PLAYER_SIZE } from "./constants";
export function createPlayer(id, skin, startPos) {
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
