import { COLS, PLAYER_SIZE, ROWS, TILE_SIZE } from "../game/constants";
import { getTile } from "../game/map";
import { textures } from "../game/textures";
import { effect, on, onWindow, render } from "mini";
import { createPlayer } from "../game/player";
import { Game, insertPlayer, patchPlayer } from "../game/state";
import { startLoop } from "../game/loop";
import type { Player } from "../game/player";
import { getSprite, type Skin } from "../game/sprites";
import { initInput, isDown } from "../game/input";
import { Direction } from "../game/types";
import { getSocket } from "../lib/socket";

const NUM_TO_DIR = ["up", "right", "down","left"] as const;
function toDir(val: number | Direction): Direction {
  return (typeof val === "number" ? NUM_TO_DIR[val] : val) as Direction;
}


// const walking =
//   (isDown("ArrowUp") || isDown("w") || isDown("ArrowDown") || isDown("s")) &&
//   (players[Game.get().meId!]?.facing === Direction.Up || players[Game.get().meId!]?.facing === Direction.Down);

const GamePage = () => {
  const container = (
    <div
      id="game-container"
      className="flex flex-col w-screen min-h-screen h-[100vh] bg-gray-800 px-6 py-6"
    >
      <h1 className="mb-4 text-4xl text-white text-center w-full">
        AMONGUS-DOM
      </h1>
    </div>
  ) as HTMLElement;

  const contentRow = (
    <div className="flex flex-row items-center justify-center gap-6 h-full" />
  ) as HTMLElement;

  const gameShell = (
    // contains the game itself if we wanna move it around
    <div
      id="game-shell"
      className=""
      tabIndex={0}
      role="application"
      aria-label="Game canvas"
    />
  ) as HTMLElement;

  const root = (
    <div
      className="relative select-none"
      style={{
        width: `${COLS * TILE_SIZE}px`,
        height: `${ROWS * TILE_SIZE}px`,
      }}
    />
  ) as HTMLElement;

  const floorLayer = (<div className="absolute inset-0" />) as HTMLElement; // always draw floor below everything else
  const solidLayer = (<div className="absolute inset-0" />) as HTMLElement; // blocks & walls only

  const playerLayer = (<div className="absolute inset-0" />) as HTMLElement; // players above everything else

  // below we have 2 for loops to draw the map so that when a solid block is broken the floor is still visible below it

  // draw floor in EVERY cell
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      floorLayer.appendChild(
        (
          <div
            className="absolute"
            style={{
              left: `${x * TILE_SIZE}px`,
              top: `${y * TILE_SIZE}px`,
              width: `${TILE_SIZE}px`,
              height: `${TILE_SIZE}px`,
              backgroundImage: `url(${textures[0]})`, // floor for all tiles
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
            }}
          />
        ) as HTMLElement
      );
    }
  }

  // overlay solids
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = getTile(x, y);
      if (t === 0) continue; // floor already drawn below so skip it
      solidLayer.appendChild(
        (
          <div
            className="absolute"
            style={{
              left: `${x * TILE_SIZE}px`,
              top: `${y * TILE_SIZE}px`,
              width: `${TILE_SIZE}px`,
              height: `${TILE_SIZE}px`,
              backgroundImage: `url(${textures[t]})`, // 1 or 2
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
            }}
          />
        ) as HTMLElement
      );
    }
  }

  root.append(floorLayer, solidLayer, playerLayer); // draw order matters here (last = top)
  gameShell.appendChild(root); // keep the full game inside the shell

  const chatPanel = (
    // chat placeholder
    <aside
      className="hidden md:flex flex-col bg-gray-900/60 border border-gray-700 rounded-lg w-[320px]"
      style={{ height: `${ROWS * TILE_SIZE}px` }} // match game height
    >
      <div className="px-3 py-2 border-b border-gray-700 text-white text-sm font-semibold">
        Live Chat (placeholder)
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2 text-gray-300 text-sm">
        <div className="opacity-60">No messages yet…</div>
      </div>
      <div className="p-2 border-t border-gray-700">
        <input
          disabled
          className="w-full rounded bg-gray-800 text-gray-400 px-3 py-2 border border-gray-700"
          placeholder="Chat coming soon"
        />
      </div>
    </aside>
  ) as HTMLElement;

  contentRow.append(gameShell, chatPanel); // game + chat side by side

  // put row under the centered title
  container.appendChild(contentRow);

  // Player Rendering

  const playerElements = new Map<string, HTMLElement>(); // map of player id to their HTML element
  function createPlayerElement(p: Player): HTMLElement {
    // outer holder controls position
    const holder = (
      <div
        className="absolute will-change-transform"
        style={{
          width: `${PLAYER_SIZE}px`,
          height: `${PLAYER_SIZE}px`,
          imageRendering: "pixelated",
        }}
      />
    ) as HTMLElement;
  
    // inner sprite gets background + bob animation
    const sprite = document.createElement("div");
    sprite.className = "w-full h-full";
  
    const url = getSprite(p.skin as Skin, p.facing);
    if (!url) {
      console.warn("[client] getSprite returned empty", { skin: p.skin, facing: p.facing });
    }
    sprite.style.backgroundImage = `url("${url}")`;
    sprite.style.backgroundSize = "contain";
    sprite.style.backgroundRepeat = "no-repeat";
  
    holder.appendChild(sprite);
    playerLayer.appendChild(holder);
    playerElements.set(p.id, holder);
  
    // (optional) safe log
    console.log("[client] create sprite", { id: p.id, skin: p.skin, facing: p.facing, url });
  
    return holder;
  }

  (function ensureBobStyle() {
    if (document.getElementById("bob-style")) return;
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

  function removePlayerElements(currentPlayers: Record<string, Player>) {
    // remove players that have left
    for (const [id, el] of playerElements) {
      if (!currentPlayers[id]) {
        el.remove();
        playerElements.delete(id);
      }
    }
  }

  function renderPlayers(players: Record<string, Player>) {
    const meId = Game.get().meId;
    // decide if *you* (the local player) are walking up or down or right or left
    const me = players[Game.get().meId!];
    const walking =

    (
      isDown("ArrowUp") || isDown("w") ||
      isDown("ArrowDown") || isDown("s") ||
      isDown("ArrowRight") || isDown("d") ||
      isDown("ArrowLeft") || isDown("a")
    ) && (
      me?.facing === Direction.Up ||
      me?.facing === Direction.Down ||
      me?.facing === Direction.Left ||
      me?.facing === Direction.Right
    );

    for (const id in players) {
      const p = players[id];
      const holder = playerElements.get(id) ?? createPlayerElement(p);

      const offset = (TILE_SIZE - PLAYER_SIZE) / 2;
      const x = Math.round(p.position.x + offset);
      const y = Math.round(p.position.y + offset);
      holder.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      const sprite = holder.firstElementChild as HTMLElement;
      // make it obvious; tweak to taste
      sprite.style.setProperty("--bob-amp", "-3px"); // how far it moves (negative = up)
      sprite.style.setProperty("--bob-duration", "120ms"); // how fast the bob is

      const url = getSprite(p.skin as Skin, p.facing);
      if (sprite.style.backgroundImage !== `url("${url}")`) {
        console.log("[client] update sprite", { id, skin: p.skin, facing: p.facing, url });
        sprite.style.backgroundImage = `url("${url}")`;
      }
      const isLocal = id === meId;
      const hasVelocity = Math.abs(p.velocity.x) + Math.abs(p.velocity.y) > 0;
      
      // keep your key-based “walking” calc for local responsiveness
      const shouldBob =
        (isLocal && walking) || (!isLocal && hasVelocity);
      
      // optional per-direction tweak
      const isVertical = p.facing === Direction.Up || p.facing === Direction.Down;
      sprite.style.setProperty("--bob-amp", isVertical ? "-3px" : "-3px");
      sprite.style.setProperty("--bob-duration", isVertical ? "120ms" : "120ms");
      
      if (shouldBob) sprite.classList.add("amongus-bob");
      else sprite.classList.remove("amongus-bob");
    }

    removePlayerElements(players);
  }

  effect(() => {
    const players = Game.get().players;
    renderPlayers(players);
  });


  
  const socket = getSocket();

  // make sure meID is the same as the socket ID
  if (socket.connected) { 
    Game.set({ ...Game.get(), meId: socket.id });
  } else {
    socket.once("connect", () => {
      Game.set({ ...Game.get(), meId: socket.id });
    });
  }
  
  socket.on("game:init", ({players}) => {
    console.log("[client] game:init players:", players);
    Game.set({ ...Game.get(), players: {} as Record<string, Player>}); // clear current players

    for (const s of players) {
      console.log("[client] spawn", s.id, s.username, "skin=", s.skin, "x=", s.x, "y=", s.y, "facing=", s.facing);
      const p = createPlayer(s.id, s.skin, {x: s.x, y:s.y});
      p.facing = toDir(s.facing); // 
      insertPlayer(p);
    }

    renderPlayers(Game.get().players); // initial render

  })

  socket.on("player:move", (data) => {
    console.log("[client] player:move", data);

    const { id, x, y, vx, vy, facing, skin } = data;
    
    
    if (id === Game.get().meId) return; // ignore updates about yourself
    
    patchPlayer(id, {
      position: { x, y },
      velocity: { x: vx ?? 0, y: vy ?? 0 },
      facing: toDir(facing ?? Direction.Down),
      skin: (skin ?? "defaultRed") as Skin,
    })
  })
  // Handle page refresh/close - disconnect socket and log out
  onWindow('beforeunload', () => {
    if (socket.connected) {
      socket.disconnect();
    }
  });
  
  initInput(container);
  startLoop();
  return container; // <-- everything lives inside this
};
export default GamePage;
