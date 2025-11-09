import {
  COLS,
  INVULNERABLE_TIME,
  PLAYER_SIZE,
  ROWS,
  TILE_SIZE,
} from "../../game/constants";
import { cells, destroyTile, getTile, setTile, Tile } from "../../game/map";
import {
  bombTextures,
  explosionTextures,
  powerupTextures,
  getPowerupTexture,
  textures,
} from "../../game/textures";
import { createSignal, effect, on, onWindow, offWindow } from "mini";
import { createPlayer } from "../../game/player";
import { Game, patchPlayer, confirmBombPlacement } from "../../game/state";
import { startLoop, fpsSignal } from "../../game/loop";
import type { Player } from "../../game/player";
import { getSprite, type Skin, preloadSprites } from "../../game/sprites";
import { initInput, clearInput } from "../../game/input";
import { Direction, killFeedEntry, PlayerMoveData } from "../../game/types";
import { getSocket } from "../../lib/socket";
import ChatPanel from "../../components/chatPanel";
import {
  createFloorLayer,
  createSolidLayer,
  createPlayerLayer,
  createFpsElement,
  createBombLayer,
  createExplosionLayer,
  createKillFeedLayer,
  createPowerupLayer,
  createRespawnOverlay,
  createWinnerOverlay,
  createGameStartOverlay,
  createNukeCountdownOverlay,
} from "./layers";
import { focusGame } from "./focus";
import { Bomb } from "../../game/bomb";
import { bombState } from "../../game/bomb";
import { playSound, registerSounds, stopSound } from "../../utils/sounds";
import { playerOverlapsBomb } from "../../game/collision";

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

registerSounds({
  kill: "/sounds/killed.mp3",
  startingGame: "/sounds/starting_game.mp3",
  win: "/sounds/win.mp3",
  nuke: "/sounds/nuke.mp3",
});

const GamePage = () => {
  const socket = getSocket();

  const blockIfSpectator = (e: Event) => {
    const g = Game.get?.();
    const me =
      g && typeof g.meId !== "undefined" && g.players
        ? g.players[g.meId]
        : undefined;
    if (!me) return;
    const lives = typeof me.lives === "number" ? me.lives : 1;
    const eliminated = (me as Player).eliminated === true;
    if (me.spectator || eliminated || lives <= 0) {
      e.preventDefault();
      (e as Event & { stopImmediatePropagation?: () => void }).stopImmediatePropagation?.();
    }
  };

  // Register with capture and passive: false so preventDefault works
  onWindow("keydown", blockIfSpectator, { capture: true, passive: false });
  onWindow("keyup", blockIfSpectator, { capture: true, passive: false });

  // Clean up on unload/navigation
  onWindow("beforeunload", () => {
    offWindow("keydown", blockIfSpectator);
    offWindow("keyup", blockIfSpectator);
  });

  const killFeed = createSignal<killFeedEntry[]>([]);

  const gameStartTimerActive = createSignal(false);
  const gameStartTimeLeft = createSignal(0);

  const nukeCountdownActive = createSignal(false);
  const nukeTimeLeft = createSignal(0);
  const nukeTriggeredBy = createSignal("");

  preloadSprites();

  const container = (
    <div
      id="game-container"
      className="flex flex-col justify-evenly w-screen min-h-screen h-[100vh] px-6 py-6"
    >
      <h1 className="mb-4 text-4xl text-white text-center w-full">
        AMONGUS-DOM
      </h1>
    </div>
  ) as HTMLElement;

  const contentRow = (
    <div className="flex justify-center gap-6" />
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

  const gameStartOverlay = createGameStartOverlay(
    gameStartTimerActive,
    gameStartTimeLeft
  );

  container.appendChild(gameStartOverlay);

  gameStartTimerActive.subscribe(() => {
    gameStartOverlay.style.display = gameStartTimerActive.get()
      ? "flex"
      : "none";
  });
  gameStartTimeLeft.subscribe(() => {
    gameStartOverlay.querySelector(
      "div:last-child"
    )!.textContent = `${gameStartTimeLeft.get()}s`;
  });

  const root = (
    <div
      className="relative select-none"
      style={{
        width: `${COLS * TILE_SIZE}px`,
        height: `${ROWS * TILE_SIZE}px`,
      }}
    />
  ) as HTMLElement;

  let floorLayer: HTMLElement | undefined;
  let solidLayer: HTMLElement | undefined;
  const playerLayer = createPlayerLayer();
  const bombLayer = createBombLayer();
  const explosionLayer = createExplosionLayer();
  const killFeedLayer = createKillFeedLayer();
  const fpsEl = createFpsElement();
  const powerupLayer = createPowerupLayer();

  root.append(
    playerLayer,
    bombLayer,
    explosionLayer,
    killFeedLayer,
    powerupLayer
  );
  gameShell.appendChild(root);
  container.append(killFeedLayer, fpsEl);

  effect(() => {
    killFeedLayer.innerHTML = "";
    for (const e of killFeed.get()) {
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

  const chatPanel = ChatPanel({
    height: `${(ROWS * TILE_SIZE + 60) / 2}px`,
    width: "320px",
    onSubmit: () => focusGame(),
  });

  const rightPanel = (
    <div className="flex flex-col justify-center gap-4 h-full" />
  ) as HTMLElement;

  const playerStatus = (
    <aside
      className="flex flex-col font-mono text-white bg-gray-900/70 border border-gray-700 rounded-lg p-2 gap-2"
      style={{ height: `${(ROWS * TILE_SIZE - 100) / 2}px`, width: "320px" }}
      id="player-status"
    />
  ) as HTMLElement;

  // Render all players with their lives, names, and skin
  const rerenderPlayerStatus = () => {
    playerStatus.innerHTML = "";
    const players = Game.get().players;
    const meId = Game.get().meId;

    const hasAnyPowerup = (player: Player): boolean => {
      return !!(
        player.extraBomb ||
        player.extraRange ||
        player.detonator ||
        (player.passBomb && player.passBomb > Date.now()) || // Check timestamp
        (player.speedUntil && player.speedUntil > Date.now()) ||
        (player.invulnerableUntil && player.invulnerableUntil > Date.now())
      );
    };
    // Sort so current player is first
    const sortedPlayers = Object.values(players).sort((a, b) => {
      if (a.id === meId) return -1;
      if (b.id === meId) return 1;
      return 0;
    });
    sortedPlayers.forEach((p) => {
      const skinUrl = getSprite(p.skin as Skin, Direction.Right) ?? "";
      const isMe = p.id === meId;
      // If eliminated, show name in red and mark eliminated
      const isEliminated = !!p.eliminated;
      const nameColor = isEliminated ? "text-red-500" : "text-white";
      const el = (
        <div className="flex items-center gap-3 bg-black/30 rounded-xl px-2 py-1">
          <img
            src={skinUrl}
            alt={p.username ?? p.id}
            className="w-10 h-10"
            style={{ imageRendering: "pixelated" }}
          />
          <span className={`font-bold text-sm ${nameColor}`}>
            {p.username ?? p.id}
            {isMe && <span className="ml-2 text-xs text-green-400">(you)</span>}
            {!isMe && p.spectator && !isEliminated && (
              <span className="ml-2 text-gray-400">(Spectating)</span>
            )}
            {!isMe && p.spectator && isEliminated && (
              <span className="ml-2 text-red-500">(Eliminated)</span>
            )}
          </span>
          {!p.spectator && !isEliminated && (
            <div className="flex justify-end items-center gap-[2px]">
              {[0, 1, 2].map((i) => (
                <img
                  src={`/assets/${p.lives > i ? "redHeart" : "grayHeart"}.svg`}
                  width={10}
                />
              ))}
            </div>
          )}
         {hasAnyPowerup(p) && !p.spectator && !isEliminated ? (
            <div className="flex items-center gap-1 ml-auto">
              {p.extraBomb === true ? (
                <img
                  src={getPowerupTexture("extraBomb")}
                  alt="Extra Bomb"
                  className="w-6 h-6"
                />
              ) : null}
              {p.extraRange === true ? (
                <img
                  src={getPowerupTexture("extraRange")}
                  alt="Extra Range"
                  className="w-6 h-6"
                />
              ) : null}
              {p.detonator === true ? (
                <img
                  src={getPowerupTexture("detonator")}
                  alt="Detonator"
                  className="w-6 h-6"
                />
              ) : null}
              {p.passBomb && p.passBomb > 0 && p.passBomb > Date.now() ? (
                <img
                  src={getPowerupTexture("passBomb")}
                  alt="Pass Bomb"
                  className="w-6 h-6"
                />
              ) : null}
              {p.speedUntil && p.speedUntil > 0 && p.speedUntil > Date.now() ? (
                <img
                  src={getPowerupTexture("speed")}
                  alt="Speed"
                  className="w-6 h-6"
                />
              ) : null}
              {p.invulnerableUntil && p.invulnerableUntil > 0 && p.invulnerableUntil > Date.now() ? (
                <img
                  src={getPowerupTexture("invincible")}
                  alt="Invincible"
                  className="w-6 h-6"
                />
              ) : null}

            </div>
          ): (
           <div></div>
          )}
        </div>
      ) as HTMLElement;
      playerStatus.appendChild(el);
    });
  };

  Game.subscribe(() => {
    rerenderPlayerStatus();
  });

  rightPanel.append(playerStatus, chatPanel);

  contentRow.append(gameShell, rightPanel);

  container.appendChild(contentRow);

  /*
  RENDER START
*/

  const playerElements = new Map<string, HTMLElement>();
  function createPlayerElement(p: Player): HTMLElement {
    const url = getSprite(p.skin as Skin, p.facing);
    const sprite = (
      <img
        className="w-full h-full"
        src={url || ""}
        alt="player"
        style={{
          objectFit: "contain",
          imageRendering: "pixelated",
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

    const nameTag = (
      <div
        className={`absolute -top-5 left-1/2 transform -translate-x-1/2 text-[0.6em] font-light ${
          p.id !== Game.get().meId ? "text-white" : "text-green-400"
        } bg-black/60 px-1 rounded whitespace-nowrap`}
      >
        {p.id === Game.get().meId ? "You" : p.username}
      </div>
    ) as HTMLElement;

    holder.append(nameTag);
    playerLayer.appendChild(holder);
    playerElements.set(p.id, holder);

    return holder;
  }

  on("click", "#game-shell", () => gameShell.focus());
  setTimeout(() => gameShell.focus(), 0);
  const lastSpriteURL: Record<string, string> = {};

  function renderPlayers(players: Record<string, Player>) {
    for (const [id, el] of playerElements) {
      if (!players[id]) {
        el.remove();
        playerElements.delete(id);
        delete lastSpriteURL[id];
      }
    }
  
    for (const id in players) {
      const p = players[id];
      if (p.spectator) {
        const el = playerElements.get(id);
        if (el) {
          el.remove();
          playerElements.delete(id);
          delete lastSpriteURL[id];
        }
        continue;
      }
  
      const holder = playerElements.get(id) ?? createPlayerElement(p);
  
      const offset = (TILE_SIZE - PLAYER_SIZE) / 2;
      const x = Math.round(p.position.x + offset);
      const y = Math.round(p.position.y + offset);
      holder.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  
      const sprite = holder.firstElementChild as HTMLImageElement;

      // get the correct sprite url for the current skin + facing + movement
      const url = getSprite(p.skin as Skin, p.facing, {
        isRunning: Math.abs(p.velocity.x) + Math.abs(p.velocity.y) > 0,
        frame: p.animFrame,
      });

      // only update src if the sprite actually changed
      if (url && lastSpriteURL[id] !== url) {
        sprite.src = url;
        lastSpriteURL[id] = url;
      }
    }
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

  const explosionPatterns = new Map<
    string,
    Array<{ x: number; y: number; texture: string }>
  >();

  function applyRemoteMovement(id: string, data: PlayerMoveData) {
    const p = Game.get().players[id];
    if (!p) return;
  
    const lastFacing = p.facing;
    const newFacing = toDir(data.facing ?? Direction.Down);
    const facingChanged = newFacing !== lastFacing;

    patchPlayer(id, {
      position: { x: data.x, y: data.y },
      velocity: { x: data.vx ?? 0, y: data.vy ?? 0 },
      ...(facingChanged || (data.vx === 0 && data.vy === 0) ? { facing: newFacing } : {})
    });
  
    // prevent flash: update facing only if changed or player stopped
    if (facingChanged || (p.velocity.x === 0 && p.velocity.y === 0)) {
      p.facing = newFacing;
    }
  
  }
  

  function renderExplosions(bombs: Record<string, Bomb>) {
    if (!explosionLayer) return;
    explosionLayer.innerHTML = "";

    for (const b of Object.values(bombs)) {
      if (b.state !== bombState.Exploding) continue;

      const pattern = explosionPatterns.get(b.id);
      if (!pattern) continue;

      for (const { x, y, texture } of pattern) {
        renderExplosionTile(explosionLayer, x, y, texture);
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

  let walkingSoundPlaying = false;
  const eventBuffers: Record<string, { skinChange?: Skin; move?: PlayerMoveData }> = {};

  effect(() => {
    const players = Game.get().players;
    const meId = Game.get().meId;
    const me = meId ? players[meId] : undefined;

    for (const id in eventBuffers) {
    const buffer = eventBuffers[id];
    if (!buffer) continue;

    if (buffer.skinChange) {
      patchPlayer(id, { skin: buffer.skinChange });
      buffer.skinChange = undefined;
    }

    if (buffer.move) {
      applyRemoteMovement(id, buffer.move);
      buffer.move = undefined;
    }
  }

    // Handle walking sound for current player
    if (me && !me.spectator) {
      const isMoving = Math.abs(me.velocity.x) + Math.abs(me.velocity.y) > 0;

      if (isMoving && !walkingSoundPlaying) {
        // Start walking sound
        playSound("walking", { volume: 0.6, loop: true });
        walkingSoundPlaying = true;
      } else if (!isMoving && walkingSoundPlaying) {
        // Stop walking sound
        stopSound("walking");
        walkingSoundPlaying = false;
      }
    } else if (walkingSoundPlaying) {
      // Player became spectator, stop sound
      stopSound("walking");
      walkingSoundPlaying = false;
    }
    renderPlayers(Game.get().players);
    renderBombs(Game.get().bombs);
    renderExplosions(Game.get().bombs);
    // renderBombPreview(Game.get().bombs);
    renderPowerups();
    fpsEl.textContent = `FPS: ${fpsSignal.get()}`;
  });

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
      const p = createPlayer(s.id, s.username, s.skin, { x: s.x, y: s.y });
      p.facing = toDir(s.facing);
      next[p.id] = p;
    }
    Game.set({ ...Game.get(), players: next });
  });

  socket.on("game:map", ({ cells: newCells }) => {
    // Update local map state
    for (let i = 0; i < cells.length; i++) cells[i] = newCells[i] as Tile;


    solidLayer = createSolidLayer();
    floorLayer = createFloorLayer();

    root.prepend(floorLayer, solidLayer);
  });



  socket.on("player:move", (data) => {
    const { id } = data;
    if (id === Game.get().meId) return;
    if (!eventBuffers[id]) eventBuffers[id] = {};
    eventBuffers[id].move = data;
  });
  
  socket.on("player:skinChange", ({ id, skin }) => {
    if (!eventBuffers[id]) eventBuffers[id] = {};
    eventBuffers[id].skinChange = skin;
  });


  socket.on("player:placeBomb", ({ id, bombId, x, y, range }) => {
    const g = Game.get();

    if (id === g.meId) {
      confirmBombPlacement(bombId);
    }
  
    if (g.bombs[bombId]) return; // bomb already exists

    const bomb: Bomb = {
      id: bombId,
      ownerId: id,
      x,
      y,
      placedAt: Date.now(),
      explodeAt: Date.now() + 3000,
      range: range ?? 1,
      state: bombState.Planted,
      allowedPassPlayers: new Set<string>(), // only owner can pass through their own bombs for a short time
    };

    const initialOverlapPlayers = new Set<string>();

    for (const [pid, player] of Object.entries(g.players)) {
      if (player.spectator) continue;

      const overlaps = playerOverlapsBomb(player.position.x, player.position.y, x, y);

      if (overlaps) {
        initialOverlapPlayers.add(pid);

      }
    }
    bomb.allowedPassPlayers = initialOverlapPlayers;

    Game.set({ ...g, bombs: { ...g.bombs, [bombId]: bomb } });
  });

  socket.on("bomb:explode", ({ bombId }) => {
    playSound("bombEx", { volume: 0.4 });

    const g = Game.get();
    const bomb = g.bombs[bombId];
    if (!bomb) return;

    // Calculate explosion pattern NOW, before tiles are destroyed
    const pattern: Array<{ x: number; y: number; texture: string }> = [];

    // Center explosion
    pattern.push({ x: bomb.x, y: bomb.y, texture: explosionTextures.center });

    // 4 directions
    const directions = [
      {
        dx: 0,
        dy: -1,
        body: explosionTextures.vertical,
        end: explosionTextures.endUp,
      },
      {
        dx: 0,
        dy: 1,
        body: explosionTextures.vertical,
        end: explosionTextures.endDown,
      },
      {
        dx: -1,
        dy: 0,
        body: explosionTextures.horizontal,
        end: explosionTextures.endLeft,
      },
      {
        dx: 1,
        dy: 0,
        body: explosionTextures.horizontal,
        end: explosionTextures.endRight,
      },
    ];

    for (const { dx, dy, body, end } of directions) {
      for (let step = 1; step <= bomb.range; step++) {
        const tx = bomb.x + dx * step;
        const ty = bomb.y + dy * step;
        const tile = getTile(tx, ty);

        if (tile === 2) {
          // Wall - stop immediately
          break;
        }

        if (tile === 1) {
          // Destructible block - render end and stop
          pattern.push({ x: tx, y: ty, texture: end });
          break;
        }

        // Empty tile - render body
        pattern.push({ x: tx, y: ty, texture: body });

        // If this is the last step, also add end texture
        if (step === bomb.range) {
          pattern.push({ x: tx, y: ty, texture: end });
        }
      }
    }

    // Store the pattern for rendering
    explosionPatterns.set(bombId, pattern);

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

    // Clean up the stored explosion pattern
    explosionPatterns.delete(bombId);

    Game.set({
      ...g,
      bombs: newBombs,
    });
  });

  socket.on("tile:destroy", ({ x, y }) => {
    destroyTile(x, y);

    const el = solidLayer?.querySelector(`[data-tile="${x},${y}"]`); // this is the tile that should be removed, when creating the layer we added a tag to each tile for this reason
    if (el) el.remove();
  });

  socket.on("tile:spawn", ({ x, y }) => {
    // Spawn a new destructible tile on the client
    const tileSize = TILE_SIZE;
    const el = (
      <div
        className="absolute"
        style={{
          left: `${x * tileSize}px`,
          top: `${y * tileSize}px`,
          width: `${tileSize}px`,
          height: `${tileSize}px`,
          backgroundImage: `url(${textures[1]})`, // texture for destructible tile
          backgroundSize: "100% 100%",
          imageRendering: "pixelated",
        }}
        data-tile={`${x},${y}`}
      />
    ) as HTMLElement;

    solidLayer?.appendChild(el);
  });

  socket.on("walls:spawn", ({ tiles }) => {
    // Spawn multiple destructible walls at once
    tiles.forEach(({ x, y }) => {
      // Update the game state
      setTile(x, y, 1);

      // Render the tile on the client
      const el = (
        <div
          className="absolute"
          style={{
            left: `${x * TILE_SIZE}px`,
            top: `${y * TILE_SIZE}px`,
            width: `${TILE_SIZE}px`,
            height: `${TILE_SIZE}px`,
            backgroundImage: `url(${textures[1]})`, // texture for destructible tile
            backgroundSize: "100% 100%",
            imageRendering: "pixelated",
          }}
          data-tile={`${x},${y}`}
        />
      ) as HTMLElement;

      solidLayer?.appendChild(el);
    });
  });

  socket.on("player:leave", ({ id }) => {
    const g = Game.get();
    const newPlayers = { ...g.players };
    delete newPlayers[id];
    Game.set({ ...g, players: newPlayers });
  });

  socket.on("player:eliminated", ({ id }) => {
    const g = Game.get();
    const newPlayers = { ...g.players };
    if (newPlayers[id]) {
      newPlayers[id].eliminated = true;
      newPlayers[id].spectator = true;
    }
    Game.set({ ...g, players: newPlayers });

    // Remove player element immediately
    const el = playerElements.get(id);
    if (el) {
      el.remove();
      playerElements.delete(id);
      delete lastSpriteURL[id];
    }
  });

  socket.on(
    "game:kill",
    ({ killerId, killerSkin, victimId, victimSkin, isElimination }) => {
      playSound("kill", { volume: 0.6 });

      if (victimId === Game.get().meId) {
        stopSound("walking");
        walkingSoundPlaying = false;
        clearInput(); // Clear all pressed keys when player dies
      }

      const entry: killFeedEntry = {
        id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`, // Fallback if not available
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

      if (Game.get().players[victimId]) {
        patchPlayer(victimId, { spectator: true });
      }

      if (Game.get().meId === victimId && !isElimination) {
        // respawning counter
        const respawnOverlayElement = createRespawnOverlay();

        container.appendChild(respawnOverlayElement);

        let timeLeft = 3;
        const timerEl = respawnOverlayElement.querySelector(
          "#respawn-timer"
        ) as HTMLElement;

        const interval = setInterval(() => {
          timeLeft--;
          if (timerEl) timerEl.textContent = `${timeLeft}s`;
          if (timeLeft <= 0) {
            clearInterval(interval);
            respawnOverlayElement.remove();
          }
        }, 1000);
      }

      if (isElimination) {
        const g = Game.get();
        const newPlayers = { ...g.players };
        if (newPlayers[victimId]) {
          newPlayers[victimId].eliminated = true;
          newPlayers[victimId].spectator = true;
        }
        Game.set({ ...g, players: newPlayers });

        // Remove player element immediately when eliminated
        const el = playerElements.get(victimId);
        if (el) {
          el.remove();
          playerElements.delete(victimId);
          delete lastSpriteURL[victimId];
        }
      }

      // Removal of kill feed entry is now handled by timestamp-based filtering in the effect above.
    }
  );
  socket.on("player:respawn", ({ id, x, y, facing, lives }) => {
    patchPlayer(id, {
      position: { x, y },
      velocity: { x: 0, y: 0 },
      facing: toDir(facing ?? Direction.Down),
      lives,
      spectator: lives <= 0,
    });

    setTimeout(() => playerElements.get(id)?.classList.add("pulse"), 0);
    setTimeout(
      () => playerElements.get(id)?.classList.remove("pulse"),
      INVULNERABLE_TIME
    );
  });

  socket.on("game:timer", ({ timeLeft, isActive }) => {
    if (isActive && !gameStartTimerActive.get()) {
      playSound("startingGame", { volume: 0.6 });
    }

    gameStartTimeLeft.set(timeLeft);
    gameStartTimerActive.set(isActive);
  });

  socket.on("game:winner", ({ username, skin }) => {
    playSound("win", { volume: 0.6 });

    let timeLeft = 5;
    const winnerLayer = createWinnerOverlay(username, skin, timeLeft);

    setTimeout(() => {
      container.appendChild(winnerLayer);

      // Update the timer every second
      const timerEl = winnerLayer.querySelector("#winner-timer") as HTMLElement;
      const interval = setInterval(() => {
        timeLeft--;
        if (timerEl) timerEl.textContent = `${timeLeft}s`;
        if (timeLeft <= 0) {
          clearInterval(interval);
          location.reload(); // Reload page to reset everything
        }
      }, 1000);
    }, 500);
  });

  socket.on("bomb:update", ({ bombId, allowedPassPlayers }) => {
    const g = Game.get();
    const bomb = g.bombs[bombId];
    if (!bomb) return;

    const updated = {
      ...bomb,
      allowedPassPlayers: new Set<string>(allowedPassPlayers),
    };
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
    const player = Game.get().players[id];
    if (!player) {
      return;
    }

    const now = Date.now();

    // Build the patch object that will clear old powerup and apply new one atomically
    const patch: Partial<Player> = {
      currentPowerup: type as Player["currentPowerup"],
      // Clear all powerup effects first
      extraBomb: false,
      extraRange: false,
      detonator: false,
      speedUntil: 0,
      passBomb: 0,
      invulnerableUntil: 0,
    };

    // Apply the new powerup
    switch (type) {
      case "speed":
        patch.speedUntil = now + 5000;
        break;
      case "extraLife":
        patch.lives = Math.min(player.lives + 1, 3);
        break;
      case "extraBomb":
        patch.extraBomb = true;
        break;
      case "extraRange":
        patch.extraRange = true;
        break;
      case "detonator":
        patch.detonator = true;
        break;
      case "passBomb":
        patch.passBomb = now + 10000;
        break;
      case "invincible":
        patch.invulnerableUntil = now + 10000;
        break;
      case "nuke":
        break;
    }

    // Apply all changes in a single atomic update
    patchPlayer(id, patch);
  });

  socket.on("player:powerupConsume", ({ id, type, activeUntil }) => {
    // Client sync with server state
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

        case "passBomb":
          if (!activeUntil || Date.now() >= activeUntil) {
            patchPlayer(id, { passBomb: 0 }); 
          }
          break;
      case "invincible":
        if (!activeUntil || Date.now() >= activeUntil) {
          patchPlayer(id, { invulnerableUntil: 0 });
        }
        break;
      case "nuke":
        break;
    }
  });

  socket.on("nuke:countdown", ({ triggeredBy, username, countdown }) => {
    playSound("nuke", { volume: 0.6 });

    nukeTriggeredBy.set(triggeredBy);
    nukeTimeLeft.set(countdown);
    nukeCountdownActive.set(true);

    const overlay = createNukeCountdownOverlay(username, countdown);
    container.appendChild(overlay);

    let timeLeft = countdown;
    const timerEl = overlay.querySelector("#nuke-timer") as HTMLElement;

    const interval = setInterval(() => {
      timeLeft--;
      if (timerEl) timerEl.textContent = `${timeLeft}s`;
      
      if (timeLeft <= 0) {
        clearInterval(interval);
        overlay.remove();
        nukeCountdownActive.set(false);
      }
    }, 1000);

  })

  socket.on("nuke:activated", () => {
    // TODO
  })

  socket.on("game:end", () => {
    const g = Game.get();

    const resetPlayers: Record<string, Player> = {};
    for (const [id, player] of Object.entries(g.players)) {
      resetPlayers[id] = {
        ...player,
        lives: 3,
        currentPowerup: null,
        extraBomb: false,
        extraRange: false,
        detonator: false,
        passBomb: 0,
        spectator: false,
        eliminated: false,
        speedUntil: 0,
        invulnerableUntil: 0,
      };
    }
    Game.set({ ...g, players: resetPlayers, bombs: {} });

    explosionPatterns.clear();
  });

  onWindow("beforeunload", () => {
    if (socket.connected) {
      socket.disconnect();
    }
  });

  setTimeout(() => {
    initInput(container);
    startLoop();
  }, 5000);

  return container;
};

export default GamePage;



