import { COLS, PLAYER_SIZE, ROWS, TILE_SIZE } from "../../game/constants";
import { destroyTile, getTile } from "../../game/map";
import {
  bombTextures,
  explosionTextures,
  powerupTextures,
  getPowerupTexture,
} from "../../game/textures";
import { createSignal, effect, on, onWindow } from "mini";
import { createPlayer } from "../../game/player";
import { Game, insertPlayer, patchPlayer } from "../../game/state";
import { startLoop, fpsSignal } from "../../game/loop";
import type { Player } from "../../game/player";
import { getSprite, type Skin, preloadSprites } from "../../game/sprites";
import { initInput } from "../../game/input";
import { Direction, killFeedEntry } from "../../game/types";
import { getSocket } from "../../lib/socket";
import { loadChatHistory, rerenderChat } from "../../utils/chatUtils";
import { ChatMsg } from "server/sockets/types";
import {
  createFloorLayer,
  createSolidLayer,
  createPlayerLayer,
  createFpsElement,
  createBombLayer,
  createExplosionLayer,
  createKillFeedLayer,
  createPowerupLayer,
} from "./layers";
import { focusGame } from "./focus";
import { Bomb } from "../../game/bomb";
import { bombState } from "../../game/bomb";

type PowerupState = {
  id: string;
  type: string;
  x: number;
  y: number;
};
const powerups: Record<string, PowerupState> = {};

const NUM_TO_DIR = ["up", "right", "down", "left"] as const;
function toDir(val: number | Direction): Direction {
  return (typeof val === "number" ? NUM_TO_DIR[val] : val) as Direction;
}

const GamePage = () => {
  const socket = getSocket();

  const chatInput = createSignal("");
  const isLoadingHistory = createSignal(true);
  const Chat = createSignal<ChatMsg[]>([]);
  const killFeed = createSignal<killFeedEntry[]>([]);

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

  const floorLayer = createFloorLayer();
  const solidLayer = createSolidLayer();
  const playerLayer = createPlayerLayer();
  const bombLayer = createBombLayer();
  const explosionLayer = createExplosionLayer();
  const killFeedLayer = createKillFeedLayer();
  const fpsEl = createFpsElement();
  const powerupLayer = createPowerupLayer();

  root.append(
    floorLayer,
    solidLayer,
    playerLayer,
    bombLayer,
    explosionLayer,
    killFeedLayer,
    powerupLayer
  );
  gameShell.appendChild(root);
  gameShell.appendChild(fpsEl);

  killFeed.subscribe((entries) => {
    killFeedLayer.innerHTML = "";
    for (const e of entries) {
      const killerSkinUrl =
        getSprite(e.killerSkin as Skin, Direction.Down) ?? "";
      const victimSkinUrl =
        getSprite(e.victimSkin as Skin, Direction.Down) ?? "";

      const el = (
        <div
          className="bg-black/60 text-white px-3 py-1 rounded-lg flex items-center gap-2"
          style="font-family: 'Space Nova', sans-serif; font-size: 14px; image-rendering: pixelated;"
        >
          <img src={killerSkinUrl} alt="Killer" className="w-8 h-8" />
          <span className="text-gray-400">killed</span>
          <img src={victimSkinUrl} alt="Victim" className="w-8 h-8" />
          {e.isElimination && (
            <span className="text-red-400 ml-2">(eliminated)</span>
          )}
        </div>
      ) as HTMLElement;

      killFeedLayer.appendChild(el);
    }
  });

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
          focusGame();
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

  /*
  RENDER START
*/

  const playerElements = new Map<string, HTMLElement>();
  function createPlayerElement(p: Player): HTMLElement {
    const url = getSprite(p.skin as Skin, p.facing);
    const sprite = (
      <div
        className="w-full h-full"
        style={{
          backgroundImage: url ? `url("${url}")` : "",
          backgroundSize: "contain",
          backgroundRepeat: "no-repeat",
        }}
      />
    ) as HTMLElement;

    const holder = (
      <div
        className="absolute will-change-transform"
        style={{
          width: `${PLAYER_SIZE}px`,
          height: `${PLAYER_SIZE}px`,
          imageRendering: "pixelated",
        }}
      >
        {sprite}
      </div>
    ) as HTMLElement;

    playerLayer.appendChild(holder);
    playerElements.set(p.id, holder);

    return holder;
  }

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
    for (const id in players) {
      const p = players[id];
      const holder = playerElements.get(id) ?? createPlayerElement(p);

      const offset = (TILE_SIZE - PLAYER_SIZE) / 2;
      const x = Math.round(p.position.x + offset);
      const y = Math.round(p.position.y + offset);
      holder.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      const sprite = holder.firstElementChild as HTMLElement;

      const url = getSprite(p.skin as Skin, p.facing, {
        isRunning: Math.abs(p.velocity.x) + Math.abs(p.velocity.y) > 0,
        frame: p.animFrame,
      });
      if (url && sprite.style.backgroundImage !== `url("${url}")`) {
        sprite.style.backgroundImage = `url("${url}")`;
      }
    }

    removePlayerElements(players);
  }

function renderBombs(bombs: Record<string, Bomb>) {
  if (!bombLayer) return;

  const bombSize = 48;
  const offset = (TILE_SIZE - bombSize) / 2;

  const bombEls = Object.values(bombs).map((b) => {
    let backgroundImage = "";
    let backgroundSize = "";
    let backgroundPosition = "";
    let backgroundRepeat = "";

    if (b.state === bombState.Planted) {
      const progress = (Date.now() - b.placedAt) / (b.explodeAt - b.placedAt);

      let frame = 1;
      if (progress > 0.66) frame = 3;
      else if (progress > 0.33) frame = 2;

      const frameKey = `frame${frame}` as keyof typeof bombTextures;
      backgroundImage = `url(${bombTextures[frameKey]})`;
      backgroundSize = "cover";
      backgroundPosition = "center";
      backgroundRepeat = "no-repeat";
    }

    return (
      <div
        className="absolute"
        style={{
          left: `${b.x * TILE_SIZE + offset}px`,
          top: `${b.y * TILE_SIZE + offset}px`,
          width: `${bombSize}px`,
          height: `${bombSize}px`,
          imageRendering: "pixelated",
          backgroundImage,
          backgroundSize,
          backgroundPosition,
          backgroundRepeat,
        }}
      />
    ) as HTMLElement;
  });

  // Reset and append bombs
  bombLayer.innerHTML = "";
  bombEls.forEach((el) => bombLayer.appendChild(el));
}


 function renderExplosionTile(
  layer: HTMLElement,
  x: number,
  y: number,
  texture: string
) {
  const el = (
    <div
      className="absolute"
      style={{
        left: `${x * TILE_SIZE}px`,
        top: `${y * TILE_SIZE}px`,
        width: `${TILE_SIZE}px`,
        height: `${TILE_SIZE}px`,
        backgroundImage: `url(${texture})`,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        imageRendering: "pixelated",
      }}
    />
  ) as HTMLElement;

  layer.appendChild(el);
}

  function renderExplosions(bombs: Record<string, Bomb>) {
    if (!explosionLayer) return;
    explosionLayer.innerHTML = "";

    for (const b of Object.values(bombs)) {
      if (b.state !== bombState.Exploding) continue;

      // center
      renderExplosionTile(explosionLayer, b.x, b.y, explosionTextures.center);

      // 4 directions
      const directions = [
        {
          dx: 0,
          dy: -1,
          body: explosionTextures.vertical,
          end: explosionTextures.endUp,
        }, // up
        {
          dx: 0,
          dy: 1,
          body: explosionTextures.vertical,
          end: explosionTextures.endDown,
        }, // down
        {
          dx: -1,
          dy: 0,
          body: explosionTextures.horizontal,
          end: explosionTextures.endLeft,
        }, // left
        {
          dx: 1,
          dy: 0,
          body: explosionTextures.horizontal,
          end: explosionTextures.endRight,
        }, // right
      ];

      for (const { dx, dy, body, end } of directions) {
        for (let step = 1; step <= b.range; step++) {
          const tx = b.x + dx * step;
          const ty = b.y + dy * step;

          const tile = getTile(tx, ty);
          if (tile === 2 /* wall */) break; // don't render at all, stop propagation

          if (tile === 1 /* destructible block */) {
            destroyTile(tx, ty); // destroy the block
          }

          // Always draw body first
          renderExplosionTile(explosionLayer, tx, ty, body);

          // If last step or destructible block, also draw the end on top
          if (step === b.range || tile === 1) {
            renderExplosionTile(explosionLayer, tx, ty, end);
            break;
          }
        }
      }
    }
  }

  function renderPowerups() {
    powerupLayer.innerHTML = "";
    const size = 32;
    const offset = (TILE_SIZE - size) / 2;

    for (const p of Object.values(powerups)) {
      const el = (
        <div
          className="absolute"
          style={{
            left: `${p.x * TILE_SIZE + offset}px`,
            top: `${p.y * TILE_SIZE + offset}px`,
            width: `${size}px`,
            height: `${size}px`,
            backgroundImage: `url(${getPowerupTexture(
              p.type as keyof typeof powerupTextures
            )})`,
            backgroundSize: "contain",
            backgroundRepeat: "no-repeat",
            imageRendering: "pixelated",
          }}
        />
      ) as HTMLElement;

      powerupLayer.appendChild(el);
    }
  }

  /*
RENDER END
*/

  effect(() => {
    renderPlayers(Game.get().players);
    renderBombs(Game.get().bombs);
    renderExplosions(Game.get().bombs);
    renderPowerups();
    fpsEl.textContent = `FPS: ${fpsSignal.get()}`;
  });

  // temp spawn (you can remove when server handles init fully)
  {
    const tx = 1,
      ty = 1;
    const startPos = { x: tx * TILE_SIZE, y: ty * TILE_SIZE };
    insertPlayer(createPlayer("p1", "solaire", startPos));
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
    const next: Record<string, Player> = {};
    for (const s of players) {
      const p = createPlayer(s.id, s.skin, { x: s.x, y: s.y });
      p.facing = toDir(s.facing);
      next[p.id] = p;
    }
    Game.set({ ...Game.get(), players: next });
  });

  socket.on("player:move", (data) => {
    const { id, x, y, vx, vy, facing, skin } = data;
    if (id === Game.get().meId) return;
    patchPlayer(id, {
      position: { x, y },
      velocity: { x: vx ?? 0, y: vy ?? 0 },
      facing: toDir(facing ?? Direction.Down),
      skin: (skin ?? "defaultRed") as Skin,
    });
  });

  socket.on("player:placeBomb", ({ id, bombId, x, y }) => {
    const g = Game.get();

    if (id === g.meId) return; // this is our own bomb already placed locally so dont add again
    if (g.bombs[bombId]) return; // bomb already exists

    const bomb: Bomb = {
      id: bombId,
      ownerId: id,
      x,
      y,
      placedAt: Date.now(),
      explodeAt: Date.now() + 3000,
      range: 1,
      state: bombState.Planted,
      allowOwnerPass: true, // allow owner to pass for a short
    };

    Game.set({ ...g, bombs: { ...g.bombs, [bombId]: bomb } });
  });

  socket.on("bomb:explode", ({ bombId }) => {
    const g = Game.get();
    const bomb = g.bombs[bombId];
    if (!bomb) return;

    const updated = { ...bomb, state: bombState.Exploding };

    Game.set({
      ...g,
      bombs: { ...g.bombs, [bombId]: updated },
    });
  });

  socket.on("bomb:remove", ({ bombId }) => {
    const g = Game.get();
    const newBombs = { ...g.bombs };
    delete newBombs[bombId];

    Game.set({
      ...g,
      bombs: newBombs,
    });
  });

  socket.on("tile:destroy", ({ x, y }) => {
    destroyTile(x, y);

    const el = solidLayer.querySelector(`[data-tile="${x},${y}"]`); // this is the tile that should be removed, when creating the layer we added a tag to each tile for this reason
    if (el) el.remove();
  });

  socket.on(
    "game:kill",
    ({ killerId, killerSkin, victimId, victimSkin, isElimination }) => {
      const entry: killFeedEntry = {
        id: crypto.randomUUID(),
        killerId,
        killerSkin,
        victimId,
        victimSkin,
        isElimination,
        at: Date.now(),
      };
      killFeed.set([...killFeed.get(), entry]); // add to kill feed
      setTimeout(() => {
        killFeed.set(killFeed.get().filter((e) => e.id !== entry.id));
      }, 5000);
    }
  );

  socket.on("player:respawn", ({ id, x, y, facing, lives }) => {
    console.log("[client] player:respawn", { id, x, y, facing, lives });

    patchPlayer(id, {
      position: { x, y },
      velocity: { x: 0, y: 0 },
      facing: toDir(facing ?? Direction.Down),
      lives,
    });
  });

  socket.on("bomb:update", ({ bombId, allowOwnerPass }) => {
    const g = Game.get();
    const bomb = g.bombs[bombId];
    if (!bomb) return;

    const updated = { ...bomb, allowOwnerPass };
    Game.set({
      ...g,
      bombs: { ...g.bombs, [bombId]: updated },
    });
  });

  socket.on("powerup:spawn", (p) => {
    powerups[p.id] = p;
    renderPowerups();
  });

  socket.on("powerup:despawn", ({ id }) => {
    delete powerups[id];
    renderPowerups();
  });

  socket.on("player:powerup", ({ id, type }) => {
    console.log("[client] player:powerup", { id, type });
    const player = Game.get().players[id];
    if (!player) {
      return;
    }

    const now = Date.now();
    switch (type) {
      case "speed":
        patchPlayer(id, { speedUntil: now + 5000 });
        break;
      case "extraLife":
        patchPlayer(id, { lives: player.lives + 1 });
        break;
      case "extraBomb":
        patchPlayer(id, { extraBomb: true });
        break;
      case "extraRange":
        patchPlayer(id, { extraRange: true });
        break;
      case "detonator":
        patchPlayer(id, { detonator: true });
        break;
      case "passWall":
        patchPlayer(id, { passWall: true });
        break;
    }
  });

  socket.on("player:powerupConsume", ({ id, type, activeUntil }) => { // Client sync with server state 
    const player = Game.get().players[id];
    if (!player) return;
  
    switch (type) {
      case "extraBomb":
        patchPlayer(id, { extraBomb: false });
        break;
      case "speed":
        // for temporary buff expiry
        if (!activeUntil || Date.now() >= activeUntil) {
          patchPlayer(id, { speedUntil: 0 });
        }
        break;
      case "extraLife": 
        // nothing to do here, its not a boolean or anything like that 
        break;
      case "extraRange":
        patchPlayer(id, { extraRange: false });
        break;
      case "detonator":
        patchPlayer(id, { detonator: false });
        break;
      case "passWall":
        patchPlayer(id, { passWall: false });
        break;
      case "passBomb":
        patchPlayer(id, { passBomb: false });
        break;  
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
