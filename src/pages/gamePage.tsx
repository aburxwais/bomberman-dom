import { COLS, PLAYER_SIZE, ROWS, TILE_SIZE } from "../game/constants";
import { getTile } from "../game/map";
import { textures } from "../game/textures";
import { createSignal, effect, on, onWindow } from "mini";
import { createPlayer } from "../game/player";
import { Game, insertPlayer, patchPlayer } from "../game/state";
import { startLoop } from "../game/loop";
import type { Player } from "../game/player";
import { getSprite, type Skin } from "../game/sprites";
import SPRITE_SETS, { preloadSprites } from "../game/sprites";
import { initInput } from "../game/input";
import { Direction } from "../game/types";
import { getSocket } from "../lib/socket";
import { loadChatHistory, rerenderChat } from "../utils/chatUtils";
import { ChatMsg } from "server/sockets/types";



const NUM_TO_DIR = ["up", "right", "down", "left"] as const;
function toDir(val: number | Direction): Direction {
  return (typeof val === "number" ? NUM_TO_DIR[val] : val) as Direction;
}

const GamePage = () => {
  const socket = getSocket();

  const chatInput = createSignal("");
  const isLoadingHistory = createSignal(true);
  const Chat = createSignal<ChatMsg[]>([]);
  preloadSprites();

  const container = (
    <div
      id="game-container"
      className="flex flex-col w-screen min-h-screen h-[100vh] px-6 py-6"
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
    <div
      id="game-shell"
      className="outline-none"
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

  const floorLayer = (<div className="absolute inset-0" />) as HTMLElement;
  const solidLayer = (<div className="absolute inset-0" />) as HTMLElement;
  const playerLayer = (<div className="absolute inset-0" />) as HTMLElement;

  playerLayer.style.zIndex = "10";
  floorLayer.style.zIndex = "0";
  solidLayer.style.zIndex = "5";
  root.style.position = "relative";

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
              backgroundImage: `url(${textures[0]})`,
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
            }}
          />
        ) as HTMLElement
      );
    }
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = getTile(x, y);
      if (t === 0) continue;
      solidLayer.appendChild(
        (
          <div
            className="absolute"
            style={{
              left: `${x * TILE_SIZE}px`,
              top: `${y * TILE_SIZE}px`,
              width: `${TILE_SIZE}px`,
              height: `${TILE_SIZE}px`,
              backgroundImage: `url(${textures[t]})`,
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
            }}
          />
        ) as HTMLElement
      );
    }
  }

  root.append(floorLayer, solidLayer, playerLayer);
  gameShell.appendChild(root);

  const chatPanel = (
    <aside
      className="flex flex-col font-mono text-white bg-gray-900/70 border border-gray-700 justify-between rounded-lg w-[320px]"
      style={{ height: `${ROWS * TILE_SIZE}px` }}
    >
      <div
        id="chat-list"
        className="rounded p-3 custom-scrollbar mb-3 h-full overflow-auto"
      >
        <div className="text-center text-gray-500 py-4">
          Loading chat history...
        </div>
      </div>

      <form
        className="flex justify-center gap-2 p-2"
        onSubmit={(e: SubmitEvent) => {
          e.preventDefault();
          const text = chatInput.get().trim();
          if (!text || !socket.connected) return;
          socket.emit("chat", text);
          chatInput.set("");
          const inputEl = document.getElementById(
            "chat-input"
          ) as HTMLInputElement | null;
          if (inputEl) inputEl.value = "";
        }}
      >
        <input
          id="chat-input"
          className="flex-1 border border-gray-400 rounded-2xl outline-none px-2 py-1 text-sm h-8"
          placeholder="Chat here..."
          autoComplete="off"
          value={chatInput.get()}
          onInput={(e) => chatInput.set((e.target as HTMLInputElement).value)}
        />
        <button
          id="send-button"
          className="border border-gray-400 text-xs hover:cursor-pointer hover:bg-gray-800 transition-all rounded-2xl px-3 py-1 disabled:opacity-50"
          style={"font-family: 'Space Nova';"}
          type="submit"
        >
          Send
        </button>
      </form>
    </aside>
  ) as HTMLElement;

  const ticker = (
    <div
      id="paint-ticker"
      className="absolute bottom-2 right-2 w-2 h-2 bg-red-500"
      style={{ zIndex: 9999 }}
    />
  ) as HTMLElement;
  container.appendChild(ticker);

  const fpsOverlay = (
    <div
      id="fps-overlay"
      className="absolute bottom-2 right-2 text-green-400 text-xs bg-black/70 px-2 py-1 rounded"
      style={{ fontFamily: "monospace", zIndex: 9999 }}
    >
      FPS: 0
    </div>
  ) as HTMLElement;

  container.appendChild(fpsOverlay);
  contentRow.append(gameShell, chatPanel);

  Chat.subscribe(() => {
    rerenderChat({
      host: chatPanel.querySelector("#chat-list") as HTMLElement,
      chat: Chat,
      isLoadingHistory,
    });
  });

  isLoadingHistory.subscribe(() => {
    rerenderChat({
      host: chatPanel.querySelector("#chat-list") as HTMLElement,
      chat: Chat,
      isLoadingHistory,
    });
  });

  socket.on("chat", (m: ChatMsg) => {
    Chat.set([...Chat.get(), m]);
  });

  container.appendChild(contentRow);

  const playerElements = new Map<string, HTMLElement>();
  function createPlayerElement(p: Player): HTMLElement {
    const holder = document.createElement("div");
    holder.className = "absolute will-change-transform";
    holder.style.width = `${PLAYER_SIZE}px`;
    holder.style.height = `${PLAYER_SIZE}px`;
    holder.style.imageRendering = "pixelated";
  
    const sprite = document.createElement("div");
    sprite.className = "w-full h-full";
    holder.appendChild(sprite);
    playerLayer.appendChild(holder);
  
    console.log("[sprite:create]", p.id); // <-- if you see this mid-game near blips, DOM churn is the cause
  
    playerElements.set(p.id, holder);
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
        animation-timing-function: steps(2, end);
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
    for (const [id, el] of playerElements) {
      if (!currentPlayers[id]) {
        console.warn("[sprite:remove]", id);
        el.remove();
        playerElements.delete(id);
      }
    }
  }

  function renderPlayers(players: Record<string, Player>) {
    const INTERP_DELAY = 100; // ms

    function getInterpPos(id: string): { x: number; y: number; facing: Direction } | null {
      const snaps = snapshots[id];
      if (!snaps || snaps.length < 2) return null;

      const renderTime = performance.now() - INTERP_DELAY;

      // here we find two snapshots surrounding the renderTime
      let i = 0;
      while (i < snaps.length && snaps[i].time <= renderTime) {
        i++;
      } {
        if (i=== 0 || i >= snaps.length) return null; // out of bounds
        const prev = snaps[i - 1];
        const next = snaps[i];
        
        const t = (renderTime - prev.time) / (next.time - prev.time);
        const lerp = (a: number, b: number, t: number) => a + (b - a) * t; // linear interpolation

        return {
          x: lerp(prev.x, next.x, t),
          y: lerp(prev.y, next.y, t),
          facing: next.facing, // use next facing for responsiveness
        }
      }
    }

    for (const id in players) {
      let pos = players[id].position;
      let facing = players[id].facing;
      if (id !== Game.get().meId) {
        const interp = getInterpPos(id);
        if (interp) {
          pos = { x: interp.x, y: interp.y };
          facing = interp.facing;
          // we could also patch the player state here if needed
          // patchPlayer(id, { position: pos, facing });
        }
      }
      const p = players[id];
      const holder = playerElements.get(id) ?? createPlayerElement(players[id]);
      

      const offset = (TILE_SIZE - PLAYER_SIZE) / 2;
      holder.style.transform = `translate3d(${Math.round(
        pos.x + offset
      )}px, ${Math.round(pos.y + offset)}px, 0)`;

      const sprite = holder.firstElementChild as HTMLElement;
      const moving = Math.abs(p.velocity.x) + Math.abs(p.velocity.y) > 0;
      const url = moving
      ? getSprite(p.skin, facing, { isRunning: true, frame: p.animFrame })
      : getSprite(p.skin, facing, { hasBomb: p.hasBomb, isRunning: false });

      if (!url) {
        console.error("[sprite:missing]", {
          id,
          skin: p.skin,
          facing: p.facing,
          frame: p.animFrame,
          moving,
        });
        continue; // do not clear background: keep last good one
      }

      const wants = `url("${url}")`;
      // Only update if changed
      if (sprite.style.backgroundImage !== wants) {
        sprite.style.backgroundImage = wants;
      }

      // Ensure consistent styling
      sprite.style.backgroundSize = "contain";
      sprite.style.backgroundRepeat = "no-repeat";
    }

    removePlayerElements(players);
  }

  effect(() => {
    const players = Game.get().players;
    renderPlayers(players);
  });

  // below is for testing without server
  {
    const tx = 1,
      ty = 1;
    const startPos = { x: tx * TILE_SIZE, y: ty * TILE_SIZE };
    insertPlayer(createPlayer("p1", "defaultRed", startPos));
    Game.set({ ...Game.get(), meId: "p1" });
  }

  if (socket.connected) {
    Game.set({ ...Game.get(), meId: socket.id });
  } else {
    socket.once("connect", () => {
      Game.set({ ...Game.get(), meId: socket.id });
    });
  }

  socket.on("game:init", ({ players }) => {
    // Build a new map, then swap once (no empty interim state)
    const next: Record<string, Player> = {};
    for (const s of players) {
      const p = createPlayer(s.id, s.skin, { x: s.x, y: s.y });
      p.facing = toDir(s.facing);
      next[p.id] = p;
    }
    const g = Game.get();
    Game.set({ ...g, players: next }); // single swap, no empty pass
  });

  interface Snapshot {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: Direction;
    time: number; // ms
  }

  const snapshots: Record<string, Snapshot[]> = {};

  socket.on("player:move", (data) => {
    if (data.id === Game.get().meId) return;
    const snap: Snapshot = {
      x: data.x,
      y: data.y,
      vx: data.vx ?? 0,
      vy: data.vy ?? 0,
      facing: toDir(data.facing ?? Direction.Down),
      time: performance.now(),
    };
    if (!snapshots[data.id]) snapshots[data.id] = [];
    snapshots[data.id].push(snap);

    // keep buffer short
    if (snapshots[data.id].length > 50) {
      snapshots[data.id].shift();
    }
  });

  onWindow("beforeunload", () => {
    if (socket.connected) {
      socket.disconnect();
    }
  });

  initInput(container);
  startLoop();
  loadChatHistory({ isLoadingHistory, Chat });
  rerenderChat({
    host: chatPanel.querySelector("#chat-list") as HTMLElement,
    chat: Chat,
    isLoadingHistory,
  });

  return container;
};
export default GamePage;