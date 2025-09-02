// handle all user inputs
import { Game } from "./state";
import { Direction } from "./types";
import { on, initEvents } from "mini";
const pressed = new Set();
function setMyFacing(dir) {
    const g = Game.get();
    const meId = g.meId;
    if (!meId)
        return;
    const me = g.players[meId];
    if (!me)
        return;
    Game.set({
        ...g,
        players: {
            ...g.players,
            [meId]: { ...me, facing: dir },
        },
    });
}
const keyToFacing = {
    ArrowRight: Direction.Right,
    d: Direction.Right,
    ArrowLeft: Direction.Left,
    a: Direction.Left,
    ArrowUp: Direction.Up,
    w: Direction.Up,
    ArrowDown: Direction.Down,
    s: Direction.Down,
};
export function initInput(root = document) {
    on("keydown", "#game-shell", (e) => {
        const ke = e;
        pressed.add(ke.key);
        const direction = keyToFacing[ke.key];
        if (direction !== undefined) {
            setMyFacing(direction);
            if (ke.key.startsWith("Arrow"))
                ke.preventDefault(); // prevent scrolling with arrows
        }
    });
    on("keyup", "#game-shell", (e) => {
        const ke = e;
        pressed.delete(ke.key);
    });
    initEvents(root);
    return () => {
        pressed.clear();
    };
}
export function isDown(key) {
    return pressed.has(key);
}
