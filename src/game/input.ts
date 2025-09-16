// handle all user inputs

import { focusChat } from "../pages/gamePage/focus";
import { Game } from "./state";
import { Direction } from "./types";
import { on, initEvents } from "mini";

const pressed = new Set<string>();
const actionPressed = new Set<string>(); // for actions like placing bombs, we need to track it separately than movement because its passive (dont hold down to keep placing bombs)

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
  

const keyToAction: Record<string, string> = {
  " ": "placeBomb", // spacebar
  "Enter": "chat",  // so its easier for players to chat while playing
}

export function isActionDown(action: string) {
  for (const [key, act] of Object.entries(keyToAction)) {
    if (act === action && pressed.has(key)) {
      return true;
    }
  }
  return false;
}

export function isActionPressed(action: string) {
  for (const [key,act] of Object.entries(keyToAction)) {
    if (act === action && actionPressed.has(key)) {
      actionPressed.delete(key); // reset it so it only triggers once per keypress
      return true;
    }
  }
  return false;
}

export function initInput(root: HTMLElement | Document = document, timerActive: boolean = false) {
    const handleKeyDown = (e: Event) => {
        const ke = e as KeyboardEvent;
        const wasPressed = pressed.has(ke.key);
        pressed.add(ke.key);

        // track single-press actions
        if (!wasPressed && keyToAction[ke.key]) {
            actionPressed.add(ke.key);
            console.log("action pressed:", ke.key, keyToAction[ke.key]); // Debug log
        }

        // movement
        const direction = keyToFacing[ke.key];
        if (direction !== undefined) {
            setMyFacing(direction);
            try {
                if (ke.key.startsWith("Arrow")) ke.preventDefault();
            } catch (err) {
              console.warn("preventDefault failed:", err);
            }
        }

        // actions
        if (keyToAction[ke.key]) {
            try {
                ke.preventDefault(); // Prevent default for action keys
            } catch (err) {
                // Silently ignore preventDefault errors on passive listeners
            }
            
            if (ke.key === "Enter") {
                // open chat input
                focusChat();
                return;
            }
        }
    };

    const handleKeyUp = (e: Event) => {
        const ke = e as KeyboardEvent;
        pressed.delete(ke.key);
        // actionPressed items are automatically removed when checked
    };

    // Use mini's on function


    on("keydown", "#game-shell", handleKeyDown);
    on("keyup", "#game-shell", handleKeyUp);

    // Initialize mini events
    initEvents(root);

    // Return cleanup function
    return () => {
        pressed.clear();
        actionPressed.clear();
        // Mini's on function should handle cleanup when initEvents is called again
    };
}
export function isDown(key: string) {
    return pressed.has(key);
}