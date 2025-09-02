import { jsx as _jsx, jsxs as _jsxs } from "mini/jsx-runtime";
import { COLS, PLAYER_SIZE, ROWS, TILE_SIZE } from "../game/constants";
import { getTile } from "../game/map";
import { textures } from "../game/textures";
import { effect, on } from "mini";
import { createPlayer } from "../game/player";
import { Game, insertPlayer } from "../game/state";
import { startLoop } from "../game/loop";
import { getSprite } from "../game/sprites";
import { initInput, isDown } from "../game/input";
import { Direction } from "../game/types";
const skin = "bat";
// const walking =
//   (isDown("ArrowUp") || isDown("w") || isDown("ArrowDown") || isDown("s")) &&
//   (players[Game.get().meId!]?.facing === Direction.Up || players[Game.get().meId!]?.facing === Direction.Down);
const GamePage = () => {
    const container = (_jsx("div", { id: "game-container", className: "flex flex-col w-screen min-h-screen h-[100vh] bg-gray-800 px-6 py-6", children: _jsx("h1", { className: "mb-4 text-4xl text-white text-center w-full", children: "AMONGUS-DOM" }) }));
    const contentRow = (_jsx("div", { className: "flex flex-row items-center justify-center gap-6 h-full" }));
    const gameShell = (
    // contains the game itself if we wanna move it around
    _jsx("div", { id: "game-shell", className: "", tabIndex: 0, role: "application", "aria-label": "Game canvas" }));
    const root = (_jsx("div", { className: "relative select-none", style: {
            width: `${COLS * TILE_SIZE}px`,
            height: `${ROWS * TILE_SIZE}px`,
        } }));
    const floorLayer = (_jsx("div", { className: "absolute inset-0" })); // always draw floor below everything else
    const solidLayer = (_jsx("div", { className: "absolute inset-0" })); // blocks & walls only
    const playerLayer = (_jsx("div", { className: "absolute inset-0" })); // players above everything else
    // below we have 2 for loops to draw the map so that when a solid block is broken the floor is still visible below it
    // draw floor in EVERY cell
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            floorLayer.appendChild((_jsx("div", { className: "absolute", style: {
                    left: `${x * TILE_SIZE}px`,
                    top: `${y * TILE_SIZE}px`,
                    width: `${TILE_SIZE}px`,
                    height: `${TILE_SIZE}px`,
                    backgroundImage: `url(${textures[0]})`, // floor for all tiles
                    backgroundSize: "100% 100%",
                    imageRendering: "pixelated",
                } })));
        }
    }
    // overlay solids
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            const t = getTile(x, y);
            if (t === 0)
                continue; // floor already drawn below so skip it
            solidLayer.appendChild((_jsx("div", { className: "absolute", style: {
                    left: `${x * TILE_SIZE}px`,
                    top: `${y * TILE_SIZE}px`,
                    width: `${TILE_SIZE}px`,
                    height: `${TILE_SIZE}px`,
                    backgroundImage: `url(${textures[t]})`, // 1 or 2
                    backgroundSize: "100% 100%",
                    imageRendering: "pixelated",
                } })));
        }
    }
    root.append(floorLayer, solidLayer, playerLayer); // draw order matters here (last = top)
    gameShell.appendChild(root); // keep the full game inside the shell
    const chatPanel = (
    // chat placeholder
    _jsxs("aside", { className: "hidden md:flex flex-col bg-gray-900/60 border border-gray-700 rounded-lg w-[320px]", style: { height: `${ROWS * TILE_SIZE}px` }, children: [_jsx("div", { className: "px-3 py-2 border-b border-gray-700 text-white text-sm font-semibold", children: "Live Chat (placeholder)" }), _jsx("div", { className: "flex-1 overflow-y-auto p-3 space-y-2 text-gray-300 text-sm", children: _jsx("div", { className: "opacity-60", children: "No messages yet\u2026" }) }), _jsx("div", { className: "p-2 border-t border-gray-700", children: _jsx("input", { disabled: true, className: "w-full rounded bg-gray-800 text-gray-400 px-3 py-2 border border-gray-700", placeholder: "Chat coming soon" }) })] }));
    contentRow.append(gameShell, chatPanel); // game + chat side by side
    // put row under the centered title
    container.appendChild(contentRow);
    // Player Rendering
    const playerElements = new Map(); // map of player id to their HTML element
    function createPlayerElement(p) {
        // outer holder controls position
        const holder = (_jsx("div", { className: "absolute will-change-transform", style: {
                width: `${PLAYER_SIZE}px`,
                height: `${PLAYER_SIZE}px`,
                imageRendering: "pixelated",
            } }));
        // inner sprite gets background + bob animation
        const sprite = document.createElement("div");
        sprite.className = "w-full h-full";
        sprite.style.backgroundImage = `url("${getSprite(p.skin, p.facing)}")`;
        sprite.style.backgroundSize = "contain";
        sprite.style.backgroundRepeat = "no-repeat";
        holder.appendChild(sprite);
        playerLayer.appendChild(holder);
        playerElements.set(p.id, holder);
        return holder;
    }
    (function ensureBobStyle() {
        if (document.getElementById("bob-style"))
            return;
        const style = document.createElement("style");
        style.id = "bob-style";
        style.textContent = `
      @keyframes amongus-bob {
        0%   { transform: translateY(0); }
        100% { transform: translateY(var(--bob-amp, -3px)); }
      }
      .amongus-bob {
        animation-name: amongus-bob;
        animation-duration: var(--bob-duration, 240ms);
        animation-timing-function: steps(2, end); /* snappy, 2-frame bob */
        animation-iteration-count: infinite;
        animation-direction: alternate;
        will-change: transform;
      }
    `;
        document.head.appendChild(style);
    })();
    on("click", "#game-shell", () => gameShell.focus());
    setTimeout(() => gameShell.focus(), 0);
    function removePlayerElements(currentPlayers) {
        // remove players that have left
        for (const [id, el] of playerElements) {
            if (!currentPlayers[id]) {
                el.remove();
                playerElements.delete(id);
            }
        }
    }
    function renderPlayers(players) {
        const meId = Game.get().meId;
        // decide if *you* (the local player) are walking up or down or right or left
        const me = players[Game.get().meId];
        const walking = (isDown("ArrowUp") || isDown("w") ||
            isDown("ArrowDown") || isDown("s") ||
            isDown("ArrowRight") || isDown("d") ||
            isDown("ArrowLeft") || isDown("a")) && (me?.facing === Direction.Up ||
            me?.facing === Direction.Down ||
            me?.facing === Direction.Left ||
            me?.facing === Direction.Right);
        for (const id in players) {
            const p = players[id];
            const holder = playerElements.get(id) ?? createPlayerElement(p);
            const offset = (TILE_SIZE - PLAYER_SIZE) / 2;
            const x = Math.round(p.position.x + offset);
            const y = Math.round(p.position.y + offset);
            holder.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            const sprite = holder.firstElementChild;
            // make it obvious; tweak to taste
            sprite.style.setProperty("--bob-amp", "-3px"); // how far it moves (negative = up)
            sprite.style.setProperty("--bob-duration", "120ms"); // how fast the bob is
            const url = getSprite(p.skin, p.facing);
            if (sprite.style.backgroundImage !== `url("${url}")`) {
                sprite.style.backgroundImage = `url("${url}")`;
            }
            // only bob the *local player* if walking
            if (id === meId && walking) {
                const isVertical = p.facing === Direction.Up || p.facing === Direction.Down;
                sprite.style.setProperty("--bob-amp", isVertical ? "-3px" : "-3px"); // now we can change effect based on direction but keeping same values for now
                sprite.style.setProperty("--bob-duration", isVertical ? "120ms" : "120ms");
                sprite.classList.add("amongus-bob");
            }
            else {
                sprite.classList.remove("amongus-bob");
            }
        }
        removePlayerElements(players);
    }
    effect(() => {
        const players = Game.get().players;
        renderPlayers(players);
    });
    {
        const tx = 1, ty = 1; // temp spawn point
        const startPos = { x: tx * TILE_SIZE, y: ty * TILE_SIZE }; // top left
        insertPlayer(createPlayer("p1", skin, startPos));
        Game.set({ ...Game.get(), meId: "p1" }); // set local player id
    }
    initInput(container);
    startLoop();
    return container; // <-- everything lives inside this
};
export default GamePage;
