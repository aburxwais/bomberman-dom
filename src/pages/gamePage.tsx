import { COLS, PLAYER_SIZE, ROWS, TILE_SIZE } from "../game/constants";
import { getTile } from "../game/map";
import { textures } from "../game/textures";
import { createSignal, effect, on, onWindow } from "mini";
import { createPlayer } from "../game/player";
import { Game, insertPlayer, patchPlayer } from "../game/state";
import { startLoop } from "../game/loop";
import type { Player } from "../game/player";
import { getSprite, type Skin } from "../game/sprites";
import { initInput, isDown } from "../game/input";
import { Direction } from "../game/types";
import { getSocket } from "../lib/socket";
import { loadChatHistory, rerenderChat } from "../utils/chatUtils";
import { ChatMsg } from "server/sockets/types";

const NUM_TO_DIR = ["up", "right", "down","left"] as const;
function toDir(val: number | Direction): Direction {
  return (typeof val === "number" ? NUM_TO_DIR[val] : val) as Direction;
}

const GamePage = () => {
  const socket = getSocket();

  const chatInput = createSignal("");
  const isLoadingHistory = createSignal(true);
  const Chat = createSignal<ChatMsg[]>([]);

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
      <div id="chat-list" className="rounded p-3 custom-scrollbar mb-3 h-full overflow-auto">
        <div className="text-center text-gray-500 py-4">Loading chat history...</div>
      </div>

      <form
        className="flex justify-center gap-2 p-2"
        onSubmit={(e: SubmitEvent) => {
          e.preventDefault();
          const text = chatInput.get().trim();
          if (!text || !socket.connected) return;
          socket.emit("chat", text);
          chatInput.set("");
          const inputEl = document.getElementById("chat-input") as HTMLInputElement | null;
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

  contentRow.append(gameShell, chatPanel);

  Chat.subscribe(() => {
    rerenderChat({
      host: chatPanel.querySelector('#chat-list') as HTMLElement,
      chat: Chat,
      isLoadingHistory,
    });
  });

  isLoadingHistory.subscribe(() => {
    rerenderChat({
      host: chatPanel.querySelector('#chat-list') as HTMLElement,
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
        el.remove();
        playerElements.delete(id);
      }
    }
  }

  function renderPlayers(players: Record<string, Player>) {
    const meId = Game.get().meId;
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
      sprite.style.setProperty("--bob-amp", "-3px");
      sprite.style.setProperty("--bob-duration", "120ms");

      const url = getSprite(p.skin as Skin, p.facing);
      if (sprite.style.backgroundImage !== `url("${url}")`) {
        console.log("[client] update sprite", { id, skin: p.skin, facing: p.facing, url });
        sprite.style.backgroundImage = `url("${url}")`;
      }

      const isLocal = id === meId;
      const hasVelocity = Math.abs(p.velocity.x) + Math.abs(p.velocity.y) > 0;
      const shouldBob = (isLocal && walking) || (!isLocal && hasVelocity);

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

  // merge both: keep old temp spawn + new socket/game:init handlers
  {
    const tx = 1, ty = 1;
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
  
  socket.on("game:init", ({players}) => {
    console.log("[client] game:init players:", players);
    Game.set({ ...Game.get(), players: {} as Record<string, Player>});
    for (const s of players) {
      const p = createPlayer(s.id, s.skin, {x: s.x, y:s.y});
      p.facing = toDir(s.facing);
      insertPlayer(p);
    }
    renderPlayers(Game.get().players);
  });

  socket.on("player:move", (data) => {
    console.log("[client] player:move", data);
    const { id, x, y, vx, vy, facing, skin } = data;
    if (id === Game.get().meId) return;
    patchPlayer(id, {
      position: { x, y },
      velocity: { x: vx ?? 0, y: vy ?? 0 },
      facing: toDir(facing ?? Direction.Down),
      skin: (skin ?? "defaultRed") as Skin,
    });
  });

  onWindow('beforeunload', () => {
    if (socket.connected) {
      socket.disconnect();
    }
  });
  
  initInput(container);
  startLoop();
  loadChatHistory({ isLoadingHistory, Chat });
  rerenderChat({
    host: chatPanel.querySelector('#chat-list') as HTMLElement,
    chat: Chat,
    isLoadingHistory,
  });

  return container;
};
export default GamePage;
