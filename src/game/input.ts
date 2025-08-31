// handle all user inputs

import { Game } from "./state";
import { Direction } from "./types";
import { on, initEvents } from "mini";

const pressed = new Set<string>();

function setMyFacing(dir: Direction) {
    const g = Game.get();
    const meId = g.meId;
    if (!meId) return;
    const me = g.players[meId];
    if (!me) return;
  
    Game.set({
      ...g,
      players: {
        ...g.players,
        [meId]: { ...me, facing: dir },
      },
    });
  }


const keyToFacing: Record<string, Direction> = {
    ArrowRight: Direction.Right,
    d: Direction.Right,
    ArrowLeft: Direction.Left,
    a: Direction.Left,
    ArrowUp: Direction.Up,
    w: Direction.Up,
    ArrowDown: Direction.Down,
    s: Direction.Down,
  };
  


export function initInput(root: HTMLElement | Document = document) {

    on("keydown", "#game-shell", (e) => {
        const ke = e as KeyboardEvent
        pressed.add(ke.key);

        const direction = keyToFacing[ke.key];
        if (direction !== undefined) {
            setMyFacing(direction);
            if (ke.key.startsWith("Arrow")) ke.preventDefault(); // prevent scrolling with arrows
        }
    });

    on("keyup", "#game-shell", (e) => {
        const ke = e as KeyboardEvent
        pressed.delete(ke.key);
    });

    initEvents(root);

    return () => {
        pressed.clear();
    }
}  

export function isDown(key: string) {
    return pressed.has(key);
}