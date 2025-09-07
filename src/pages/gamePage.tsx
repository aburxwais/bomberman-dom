import { COLS, PLAYER_SIZE, ROWS, TILE_SIZE } from "../game/constants";
import { getTile } from "../game/map";
import { textures } from "../game/textures";
import { createSignal, effect, on, onWindow } from "mini";
import { createPlayer } from "../game/player";
import { Game, insertPlayer } from "../game/state";
import { startLoop } from "../game/loop";
import type { Player } from "../game/player";
import { getSprite, type Skin } from "../game/sprites";
import { initInput, isDown } from "../game/input";
import { Direction } from "../game/types";
import { getSocket } from "../lib/socket";
import { loadChatHistory, rerenderChat } from "../utils/chatUtils";
import { ChatMsg } from "server/sockets/types";

const skin = "bat"

// const walking =
//   (isDown("ArrowUp") || isDown("w") || isDown("ArrowDown") || isDown("s")) &&
//   (players[Game.get().meId!]?.facing === Direction.Up || players[Game.get().meId!]?.facing === Direction.Down);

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
    // contains the game itself if we wanna move it around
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
      className="flex flex-col font-mono text-white bg-gray-900/70 border border-gray-700 justify-between rounded-lg w-[320px]"
      style={{ height: `${ROWS * TILE_SIZE}px` }} // match game height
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

  contentRow.append(gameShell, chatPanel); // game + chat side by side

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
    sprite.style.backgroundImage = `url("${getSprite(p.skin as Skin, p.facing)}")`;
    sprite.style.backgroundSize = "contain";
    sprite.style.backgroundRepeat = "no-repeat";
    holder.appendChild(sprite);
    playerLayer.appendChild(holder);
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
        sprite.style.backgroundImage = `url("${url}")`;
      }

      // only bob the *local player* if walking
      if (id === meId && walking) {
        const isVertical = p.facing === Direction.Up || p.facing === Direction.Down;
        sprite.style.setProperty("--bob-amp", isVertical ? "-3px" : "-3px");       // now we can change effect based on direction but keeping same values for now
        sprite.style.setProperty("--bob-duration", isVertical ? "120ms" : "120ms");
        sprite.classList.add("amongus-bob");
      } else {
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
    const tx = 1,
      ty = 1; // temp spawn point
    const startPos = { x: tx * TILE_SIZE, y: ty * TILE_SIZE }; // top left
    insertPlayer(createPlayer("p1", skin, startPos));
    Game.set({ ...Game.get(), meId: "p1" }); // set local player id
  }

  initInput(container);
  startLoop();
  loadChatHistory({ isLoadingHistory, Chat });
  rerenderChat({
      host: chatPanel.querySelector('#chat-list') as HTMLElement,
      chat: Chat,
      isLoadingHistory,
    });

  // Handle page refresh/close - disconnect socket and log out
  onWindow('beforeunload', () => {
    if (socket.connected) {
      socket.disconnect();
    }
  });

  return container; // <-- everything lives inside this
};
export default GamePage;
