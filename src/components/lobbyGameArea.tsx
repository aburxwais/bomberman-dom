import { createSignal, on, initEvents } from "mini";
import { PLAYER_SIZE, PLAYER_SPEED, STEP } from "../game/constants";
import { textures, bombTextures, explosionTextures } from "../game/textures";
import { Direction } from "../game/types";
import { getSprite, type Skin } from "../game/sprites";
import { getSocket } from "../lib/socket";
import { bombState } from "../game/bomb";
// Using lobby's local input system instead of game's input
import type { Vec2 } from "../game/types";

// SHARED LOBBY MAP - same for all players
const LOBBY_COLS = 12;
const LOBBY_ROWS = 8;
const LOBBY_TILE_SIZE = 40;

// Fixed lobby map layout (0 = floor, 1 = destructible block, 2 = wall)
const SHARED_LOBBY_MAP = [
  [2,2,2,2,2,2,2,2,2,2,2,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,1,0,0,1,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,2,2,0,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,2,2,2,2,2,2,2,2,2,2,2],
];

// Create a mutable copy for tile destruction
const LOBBY_MAP_STATE: number[][] = SHARED_LOBBY_MAP.map(row => [...row]);

function getLobbyTile(x: number, y: number): number {
  if (x < 0 || y < 0 || x >= LOBBY_COLS || y >= LOBBY_ROWS) return 2; // wall
  return LOBBY_MAP_STATE[y][x];
}

function setLobbyTile(x: number, y: number, tile: number) {
  if (x < 0 || y < 0 || x >= LOBBY_COLS || y >= LOBBY_ROWS) return;
  LOBBY_MAP_STATE[y][x] = tile;
}

function destroyLobbyTile(x: number, y: number) {
  if (getLobbyTile(x, y) === 1) { // only destroy destructible blocks
    setLobbyTile(x, y, 0); // set to floor
    return true;
  }
  return false;
}

function respawnLobbyTile(x: number, y: number) {
  if (SHARED_LOBBY_MAP[y] && SHARED_LOBBY_MAP[y][x] === 1) { // original was destructible
    setLobbyTile(x, y, 1); // respawn the block
    return true;
  }
  return false;
}

function isLobbySolid(x: number, y: number): boolean {
  const tile = getLobbyTile(x, y);
  return tile === 1 || tile === 2;
}

interface LobbyPlayer {
  id: string;
  username: string;
  skin: Skin;
  position: { x: number; y: number };
  velocity: { x: number; y: number };
  facing: Direction;
  animFrame: number;
  animTime: number;
  hasBomb: boolean;
}

interface LobbyBomb {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  placedAt: number;
  explodeAt: number;
  range: number;
  state: bombState;
}

const LobbyGameArea = () => {
  const socket = getSocket();
  const lobbyPlayers = createSignal<Record<string, LobbyPlayer>>({});
  const lobbyBombs = createSignal<Record<string, LobbyBomb>>({});
  const myId = createSignal<string>("");

  // Input state
  const pressed = new Set<string>();
  const actionPressed = new Set<string>();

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
  };

  let lastBombTime = 0;
  const BOMB_COOLDOWN = 1000; // 1 second cooldown
  const RUN_FRAME_DURATION = 350; // ms per frame, same as main game

  // Use shared lobby map constants
  const LOBBY_PLAYER_SIZE = PLAYER_SIZE * 0.8;
  const LOBBY_WIDTH = LOBBY_COLS * LOBBY_TILE_SIZE;
  const LOBBY_HEIGHT = LOBBY_ROWS * LOBBY_TILE_SIZE;

  // Create the lobby game area container
  const container = (
    <div
      className="relative bg-gray-800 border border-gray-600 rounded-lg overflow-hidden"
      style={{
        width: `${LOBBY_WIDTH}px`,
        height: `${LOBBY_HEIGHT}px`,
        outline: 'none',
      }}
      id="lobby-game-area"
    />
  ) as HTMLElement;

  // Create floor layer for lobby
  function createFloorLayer(): HTMLElement {
    const floorLayer = document.createElement("div");
    floorLayer.className = "absolute inset-0";

    for (let y = 0; y < LOBBY_ROWS; y++) {
      for (let x = 0; x < LOBBY_COLS; x++) {
        const tile = document.createElement("div");
        tile.className = "absolute";
        tile.style.left = `${x * LOBBY_TILE_SIZE}px`;
        tile.style.top = `${y * LOBBY_TILE_SIZE}px`;
        tile.style.width = `${LOBBY_TILE_SIZE}px`;
        tile.style.height = `${LOBBY_TILE_SIZE}px`;
        tile.style.backgroundImage = `url(${textures[0]})`;
        tile.style.backgroundSize = "100% 100%";
        tile.style.imageRendering = "pixelated";
        floorLayer.appendChild(tile);
      }
    }

    return floorLayer;
  }

  // Create solid layer for lobby
  function createSolidLayer(): HTMLElement {
    const solidLayer = document.createElement("div");
    solidLayer.className = "absolute inset-0";
    solidLayer.id = "lobby-solid-layer";
    renderSolidLayer(solidLayer);
    return solidLayer;
  }

  // Render solid layer tiles
  function renderSolidLayer(solidLayer?: HTMLElement) {
    const layer = solidLayer || document.getElementById("lobby-solid-layer");
    if (!layer) return;
    
    layer.innerHTML = "";

    for (let y = 0; y < LOBBY_ROWS; y++) {
      for (let x = 0; x < LOBBY_COLS; x++) {
        const t = getLobbyTile(x, y);
        if (t === 0) continue;

        const el = document.createElement("div");
        el.className = "absolute";
        el.style.left = `${x * LOBBY_TILE_SIZE}px`;
        el.style.top = `${y * LOBBY_TILE_SIZE}px`;
        el.style.width = `${LOBBY_TILE_SIZE}px`;
        el.style.height = `${LOBBY_TILE_SIZE}px`;
        el.style.backgroundImage = `url(${textures[t as keyof typeof textures]})`;
        el.style.backgroundSize = "100% 100%";
        el.style.imageRendering = "pixelated";
        el.dataset.tileX = x.toString();
        el.dataset.tileY = y.toString();
        layer.appendChild(el);
      }
    }
  }

  // Create player layer
  const playerLayer = document.createElement("div");
  playerLayer.className = "absolute inset-0";

  // Create bomb layer
  const bombLayer = document.createElement("div");
  bombLayer.className = "absolute inset-0";

  // Add layers to container
  const floorLayer = createFloorLayer();
  const solidLayer = createSolidLayer();
  container.append(floorLayer, solidLayer, bombLayer, playerLayer);

  // Player elements map
  const playerElements = new Map<string, HTMLElement>();

  // Create player element
  function createPlayerElement(player: LobbyPlayer): HTMLElement {
    const holder = document.createElement("div");
    holder.className = "absolute will-change-transform";
    holder.style.width = `${LOBBY_PLAYER_SIZE}px`;
    holder.style.height = `${LOBBY_PLAYER_SIZE}px`;
    holder.style.imageRendering = "pixelated";

    const sprite = document.createElement("div");
    sprite.className = "w-full h-full";
    const url = getSprite(player.skin, player.facing);
    sprite.style.backgroundImage = url ? `url("${url}")` : "";
    sprite.style.backgroundSize = "contain";
    sprite.style.backgroundRepeat = "no-repeat";

    // Add username label
    const nameLabel = document.createElement("div");
    nameLabel.className = "absolute -top-5 left-1/2 transform -translate-x-1/2 text-xs text-white bg-black/60 px-1 rounded whitespace-nowrap";
    nameLabel.textContent = player.username;

    holder.append(sprite, nameLabel);
    playerLayer.appendChild(holder);
    playerElements.set(player.id, holder);

    return holder;
  }


  // Lobby collision system (adapted from game's collision.ts)
  const LOBBY_HITBOX = Math.floor(LOBBY_TILE_SIZE * 0.7);
  const LOBBY_HALF = LOBBY_HITBOX / 2;
  
  const lobbyPxToTile = (px: number) => Math.floor(px / LOBBY_TILE_SIZE);
  const lobbyTileLeft = (tx: number) => tx * LOBBY_TILE_SIZE;
  const lobbyTileRight = (tx: number) => (tx + 1) * LOBBY_TILE_SIZE;
  const lobbyTileTop = (ty: number) => ty * LOBBY_TILE_SIZE;
  const lobbyTileBot = (ty: number) => (ty + 1) * LOBBY_TILE_SIZE;
  
  const LOBBY_MIN_CX = LOBBY_HALF;
  const LOBBY_MAX_CX = LOBBY_COLS * LOBBY_TILE_SIZE - LOBBY_HALF;
  const LOBBY_MIN_CY = LOBBY_HALF;
  const LOBBY_MAX_CY = LOBBY_ROWS * LOBBY_TILE_SIZE - LOBBY_HALF;
  
  function clamp(val: number, lo: number, hi: number) {
    return Math.max(lo, Math.min(hi, val));
  }
  
  function resolveLobbyGridCollisions(posTL: Vec2, vx: number, vy: number, dt: number): Vec2 {
    if (vx === 0 && vy === 0) {
      return { x: posTL.x, y: posTL.y };
    }

    // Convert to center space
    let cx = posTL.x + LOBBY_TILE_SIZE / 2;
    let cy = posTL.y + LOBBY_TILE_SIZE / 2;

    const dx = vx * dt;
    const dy = vy * dt;

    // X axis collision
    if (dx !== 0) {
      const nx = cx + dx;
      const top = cy - LOBBY_HALF;
      const bot = cy + LOBBY_HALF;
      const minTy = lobbyPxToTile(top);
      const maxTy = lobbyPxToTile(Math.max(top, bot - 1));

      if (dx > 0) {
        // moving right
        const right = nx + LOBBY_HALF;
        const tx = lobbyPxToTile(right);
        
        if (tx >= LOBBY_COLS) {
          cx = LOBBY_MAX_CX;
        } else {
          let hasCollision = false;
          for (let ty = minTy; ty <= maxTy && ty < LOBBY_ROWS; ty++) {
            if (ty >= 0 && isLobbySolid(tx, ty)) {
              hasCollision = true;
              break;
            }
          }
          
          if (hasCollision) {
            cx = lobbyTileLeft(tx) - LOBBY_HALF - 1;
          } else {
            cx = clamp(nx, LOBBY_MIN_CX, LOBBY_MAX_CX);
          }
        }
      } else {
        // moving left
        const left = nx - LOBBY_HALF;
        const tx = lobbyPxToTile(left);
        
        if (tx < 0) {
          cx = LOBBY_MIN_CX;
        } else {
          let hasCollision = false;
          for (let ty = minTy; ty <= maxTy && ty < LOBBY_ROWS; ty++) {
            if (ty >= 0 && isLobbySolid(tx, ty)) {
              hasCollision = true;
              break;
            }
          }
          
          if (hasCollision) {
            cx = lobbyTileRight(tx) + LOBBY_HALF + 1;
          } else {
            cx = clamp(nx, LOBBY_MIN_CX, LOBBY_MAX_CX);
          }
        }
      }
    }

    // Y axis collision
    if (dy !== 0) {
      const ny = cy + dy;
      const left = cx - LOBBY_HALF;
      const right = cx + LOBBY_HALF;
      const minTx = lobbyPxToTile(left);
      const maxTx = lobbyPxToTile(Math.max(left, right - 1));

      if (dy > 0) {
        // moving down
        const bottom = ny + LOBBY_HALF;
        const ty = lobbyPxToTile(bottom);
        
        if (ty >= LOBBY_ROWS) {
          cy = LOBBY_MAX_CY;
        } else {
          let hasCollision = false;
          for (let tx = minTx; tx <= maxTx && tx < LOBBY_COLS; tx++) {
            if (tx >= 0 && isLobbySolid(tx, ty)) {
              hasCollision = true;
              break;
            }
          }
          
          if (hasCollision) {
            cy = lobbyTileTop(ty) - LOBBY_HALF - 1;
          } else {
            cy = clamp(ny, LOBBY_MIN_CY, LOBBY_MAX_CY);
          }
        }
      } else {
        // moving up
        const top = ny - LOBBY_HALF;
        const ty = lobbyPxToTile(top);
        
        if (ty < 0) {
          cy = LOBBY_MIN_CY;
        } else {
          let hasCollision = false;
          for (let tx = minTx; tx <= maxTx && tx < LOBBY_COLS; tx++) {
            if (tx >= 0 && isLobbySolid(tx, ty)) {
              hasCollision = true;
              break;
            }
          }
          
          if (hasCollision) {
            cy = lobbyTileBot(ty) + LOBBY_HALF + 1;
          } else {
            cy = clamp(ny, LOBBY_MIN_CY, LOBBY_MAX_CY);
          }
        }
      }
    }

    // Convert back to top-left anchor
    return {
      x: cx - LOBBY_TILE_SIZE / 2,
      y: cy - LOBBY_TILE_SIZE / 2
    };
  }
  
  // Game-like player update function for lobby
  function updateLobbyPlayer(player: LobbyPlayer, dt: number): Partial<LobbyPlayer> {
    // Don't move player if chat input is focused
    const chatInput = document.querySelector("#chat-input") as HTMLInputElement;
    const isChatFocused = chatInput && document.activeElement === chatInput;
    
    let ax = 0, ay = 0;

    // Only process movement input if chat is not focused
    if (!isChatFocused) {
      if (pressed.has("ArrowLeft") || pressed.has("a"))  ax -= 1;
      if (pressed.has("ArrowRight") || pressed.has("d")) ax += 1;
      if (pressed.has("ArrowUp") || pressed.has("w"))    ay -= 1;
      if (pressed.has("ArrowDown") || pressed.has("s"))  ay += 1;
    }

    if (ax !== 0 && ay !== 0) { // normalize diagonal
      const inv = 1 / Math.sqrt(2);
      ax *= inv; ay *= inv;
    }

    const vx = ax * PLAYER_SPEED;
    const vy = ay * PLAYER_SPEED;

    // Use lobby collision system
    const corrected = resolveLobbyGridCollisions(player.position, vx, vy, dt);

    // Facing direction
    let facing = player.facing;
    if (vx !== 0 || vy !== 0) {
      if (Math.abs(vx) >= Math.abs(vy)) {
        facing = vx > 0 ? Direction.Right : Direction.Left;
      } else {
        facing = vy > 0 ? Direction.Down : Direction.Up;
      }
    }

    return {
      position: corrected,
      velocity: { x: vx, y: vy },
      facing,
    };
  }

  // Bomb placement function
  function placeLobbyBomb(playerId: string) {
    const bombPlayers = lobbyPlayers.get();
    const player = bombPlayers[playerId];
    if (!player) return;

    // Convert pixel position to tile position
    const centerX = player.position.x + LOBBY_PLAYER_SIZE / 2;
    const centerY = player.position.y + LOBBY_PLAYER_SIZE / 2;
    const tileX = Math.floor(centerX / LOBBY_TILE_SIZE);
    const tileY = Math.floor(centerY / LOBBY_TILE_SIZE);

    // Check if bomb already exists at this location
    const bombs = lobbyBombs.get();
    const bombExists = Object.values(bombs).find(
      bomb => Math.floor(bomb.x) === tileX && Math.floor(bomb.y) === tileY && bomb.state === bombState.Planted
    );
    if (bombExists) return;

    // Check if player already has a bomb placed (one bomb limit)
    const playerBombExists = Object.values(bombs).find(
      bomb => bomb.ownerId === playerId && bomb.state === bombState.Planted
    );
    if (playerBombExists) return;

    const bombId = `lobby-bomb-${playerId}-${Date.now()}`;
    const now = Date.now();
    const lobbyBomb: LobbyBomb = {
      id: bombId,
      ownerId: playerId,
      x: tileX,
      y: tileY,
      placedAt: now,
      explodeAt: now + 3000,
      range: 1,
      state: bombState.Planted,
    };

    // Update player bomb state - but don't set hasBomb to true yet
    // We'll handle this visually differently to avoid skin issues

    // Add bomb locally
    lobbyBombs.set({ ...bombs, [bombId]: lobbyBomb });

    // Emit bomb placement to server for other players to see
    socket.emit("lobby:bomb:place", {
      id: playerId,
      bombId: bombId,
      x: tileX,
      y: tileY
    });

    // Schedule explosion
    setTimeout(() => {
      const currentBombs = lobbyBombs.get();
      const bomb = currentBombs[bombId];
      if (bomb && bomb.state === bombState.Planted) {
        lobbyBombs.set({
          ...currentBombs,
          [bombId]: { ...bomb, state: bombState.Exploding }
        });

        // Handle tile destruction during explosion
        const dirs = [
          { dx: 0, dy: -1 }, // up
          { dx: 1, dy: 0 },  // right
          { dx: 0, dy: 1 },  // down
          { dx: -1, dy: 0 }, // left
        ];

        // Destroy tiles in explosion range
        const destroyedTiles: { x: number; y: number }[] = [];
        
        for (const { dx, dy } of dirs) {
          for (let step = 1; step <= lobbyBomb.range; step++) {
            const tx = lobbyBomb.x + dx * step;
            const ty = lobbyBomb.y + dy * step;
            
            const tile = getLobbyTile(tx, ty);
            if (tile === 2) break; // hit wall, stop
            if (tile === 1) {
              // Destroy destructible block
              if (destroyLobbyTile(tx, ty)) {
                destroyedTiles.push({ x: tx, y: ty });
                renderSolidLayer(); // Re-render solid layer
              }
              break; // stop after destroying block
            }
          }
        }

        // Schedule tile respawn after 1 second
        setTimeout(() => {
          destroyedTiles.forEach(({ x, y }) => {
            if (respawnLobbyTile(x, y)) {
              renderSolidLayer(); // Re-render solid layer
            }
          });
        }, 1000);

        // Remove bomb after explosion animation
        setTimeout(() => {
          const newBombs = { ...lobbyBombs.get() };
          delete newBombs[bombId];
          lobbyBombs.set(newBombs);
          
          // Player can now place another bomb (one bomb limit reset)
          // No need to manage hasBomb state since we're not using it visually
        }, 800);
      }
    }, 3000);
  }

  // Render bombs function
  function renderBombs() {
    if (!bombLayer) return;
    bombLayer.innerHTML = "";

    const bombs = lobbyBombs.get();
    const bombSize = 32; // Smaller for lobby
    const offset = (LOBBY_TILE_SIZE - bombSize) / 2;

    for (const bomb of Object.values(bombs)) {
      const el = document.createElement("div");
      el.className = "absolute";
      el.style.left = `${bomb.x * LOBBY_TILE_SIZE + offset}px`;
      el.style.top = `${bomb.y * LOBBY_TILE_SIZE + offset}px`;
      el.style.width = `${bombSize}px`;
      el.style.height = `${bombSize}px`;
      el.style.backgroundSize = "contain";
      el.style.backgroundRepeat = "no-repeat";
      el.style.imageRendering = "pixelated";
      el.style.zIndex = "10";

      if (bomb.state === bombState.Planted) {
        // Animate bomb
        const elapsed = Date.now() - bomb.placedAt;
        const frame = Math.floor((elapsed / 200) % 3); // 200ms per frame
        const frameKey = `frame${frame}` as keyof typeof bombTextures;
        el.style.backgroundImage = `url(${bombTextures[frameKey]})`;
      } else if (bomb.state === bombState.Exploding) {
        // Show explosion center
        el.style.backgroundImage = `url(${explosionTextures.center})`;
        el.style.width = `${LOBBY_TILE_SIZE}px`;
        el.style.height = `${LOBBY_TILE_SIZE}px`;
        el.style.left = `${bomb.x * LOBBY_TILE_SIZE}px`;
        el.style.top = `${bomb.y * LOBBY_TILE_SIZE}px`;
        
        // Add explosion flames in all directions
        const dirs = [
          { dx: 0, dy: -1 }, // up
          { dx: 1, dy: 0 },  // right
          { dx: 0, dy: 1 },  // down
          { dx: -1, dy: 0 }, // left
        ];
        
        for (const { dx, dy } of dirs) {
          for (let step = 1; step <= bomb.range; step++) {
            const tx = bomb.x + dx * step;
            const ty = bomb.y + dy * step;
            
            const tile = getLobbyTile(tx, ty);
            if (tile === 2) break; // hit wall, stop
            
            const flameEl = document.createElement("div");
            flameEl.className = "absolute";
            flameEl.style.left = `${tx * LOBBY_TILE_SIZE}px`;
            flameEl.style.top = `${ty * LOBBY_TILE_SIZE}px`;
            flameEl.style.width = `${LOBBY_TILE_SIZE}px`;
            flameEl.style.height = `${LOBBY_TILE_SIZE}px`;
            flameEl.style.backgroundImage = `url(${explosionTextures.center})`;
            flameEl.style.backgroundSize = "contain";
            flameEl.style.backgroundRepeat = "no-repeat";
            flameEl.style.imageRendering = "pixelated";
            flameEl.style.zIndex = "15";
            bombLayer.appendChild(flameEl);
            
            if (tile === 1) break; // hit destructible block, stop
          }
        }
      }

      bombLayer.appendChild(el);
    }
  }

  // Render players
  function renderPlayers() {
    const renderPlayersData = lobbyPlayers.get();
    
    // Remove disconnected players
    for (const [id, element] of playerElements) {
      if (!renderPlayersData[id]) {
        element.remove();
        playerElements.delete(id);
      }
    }

    // Update/create players
    for (const player of Object.values(renderPlayersData)) {
      const element = playerElements.get(player.id) ?? createPlayerElement(player);
      
      // Update position
      element.style.transform = `translate3d(${player.position.x}px, ${player.position.y}px, 0)`;

      // Update sprite (don't use hasBomb to avoid skin issues)
      const sprite = element.firstElementChild as HTMLElement;
      const isMoving = Math.abs(player.velocity.x) + Math.abs(player.velocity.y) > 0;
      const url = getSprite(player.skin, player.facing, {
        isRunning: isMoving,
        frame: player.animFrame,
        hasBomb: false // Always false to prevent skin disappearing
      });
      if (url && sprite.style.backgroundImage !== `url("${url}")`) {
        sprite.style.backgroundImage = `url("${url}")`;
      }
    }
  }

  // Input handling
  const handleKeyDown = (e: Event) => {
    const ke = e as KeyboardEvent;
    if (!myId.get()) return;
    
    const wasPressed = pressed.has(ke.key);
    pressed.add(ke.key);
    
    // Handle bomb placement
    if (!wasPressed && keyToAction[ke.key]) {
      actionPressed.add(ke.key);
      if (ke.key === " ") { // spacebar
        // Don't place bombs or prevent default if chat input is focused
        const chatInput = document.querySelector("#chat-input") as HTMLInputElement;
        if (chatInput && document.activeElement === chatInput) {
          return; // Let the space go through to the chat input
        }
        
        const now = Date.now();
        if (now - lastBombTime >= BOMB_COOLDOWN) {
          // Check if player already has a bomb before placing
          const bombs = lobbyBombs.get();
          const playerBombExists = Object.values(bombs).find(
            bomb => bomb.ownerId === myId.get() && bomb.state === bombState.Planted
          );
          if (!playerBombExists) {
            placeLobbyBomb(myId.get());
            lastBombTime = now;
          }
        }
        try {
          ke.preventDefault();
        } catch (err) {
          console.warn("preventDefault failed:", err);
        }
      }
    }
    
    const direction = keyToFacing[ke.key];
    if (direction !== undefined) {
      // Check if chat input is focused
      const chatInput = document.querySelector("#chat-input") as HTMLInputElement;
      const isChatFocused = chatInput && document.activeElement === chatInput;
      
      // Only process movement actions if chat is not focused
      if (!isChatFocused) {
        const inputPlayers = lobbyPlayers.get();
        const me = inputPlayers[myId.get()];
        if (me) {
          me.facing = direction;
          // Set velocity based on input
          let vx = 0, vy = 0;
          if (pressed.has('ArrowRight') || pressed.has('d')) vx += PLAYER_SPEED;
          if (pressed.has('ArrowLeft') || pressed.has('a')) vx -= PLAYER_SPEED;
          if (pressed.has('ArrowUp') || pressed.has('w')) vy -= PLAYER_SPEED;
          if (pressed.has('ArrowDown') || pressed.has('s')) vy += PLAYER_SPEED;
          
          me.velocity = { x: vx, y: vy };
          lobbyPlayers.set({ ...inputPlayers });
        
          // Emit to server (convert to server coordinates)
          socket.emit("lobby:player:move", {
            id: me.id,
            x: me.position.x,
            y: me.position.y,
            facing: direction,
            velocity: { x: vx, y: vy }
          });
        }
      }
      
      try {
        if (ke.key.startsWith("Arrow")) ke.preventDefault();
      } catch (err) {
        console.warn("preventDefault failed:", err);
      }
    }
  };

  const handleKeyUp = (e: Event) => {
    const ke = e as KeyboardEvent;
    if (!myId.get()) return;
    
    pressed.delete(ke.key);
    actionPressed.delete(ke.key);
    
    const direction = keyToFacing[ke.key];
    if (direction !== undefined) {
      const keyupPlayers = lobbyPlayers.get();
      const me = keyupPlayers[myId.get()];
      if (me) {
        // Recalculate velocity based on remaining pressed keys
        let vx = 0, vy = 0;
        if (pressed.has('ArrowRight') || pressed.has('d')) vx += PLAYER_SPEED;
        if (pressed.has('ArrowLeft') || pressed.has('a')) vx -= PLAYER_SPEED;
        if (pressed.has('ArrowUp') || pressed.has('w')) vy -= PLAYER_SPEED;
        if (pressed.has('ArrowDown') || pressed.has('s')) vy += PLAYER_SPEED;
        
        me.velocity = { x: vx, y: vy };
        lobbyPlayers.set({ ...keyupPlayers });
        
        // Emit to server
        socket.emit("lobby:player:move", {
          id: me.id,
          x: me.position.x,
          y: me.position.y,
          facing: me.facing,
          velocity: { x: vx, y: vy }
        });
      }
    }
  };

  // Set up document-level event listeners using mini framework
  on("keydown", "body", handleKeyDown);
  on("keyup", "body", handleKeyUp);
  
  // Initialize mini events
  initEvents(document);

  // Initialize with current socket connection  
  if (socket.connected && socket.id) {
    myId.set(socket.id);
  }

  socket.on("connect", () => {
    if (socket.id) {
      myId.set(socket.id);
    }
  });

  // Socket listeners for lobby player events
  socket.on("lobby:player:join", (data: { id: string; username: string; skin: Skin; x: number; y: number; facing: Direction }) => {
    const joinPlayers = lobbyPlayers.get();
    joinPlayers[data.id] = {
      id: data.id,
      username: data.username,
      skin: data.skin,
      position: { x: data.x, y: data.y },
      velocity: { x: 0, y: 0 },
      facing: data.facing,
      animFrame: 0,
      animTime: 0,
      hasBomb: false, // Keep for interface compatibility but don't use visually
    };
    lobbyPlayers.set({ ...joinPlayers });
    
    // If this is us joining, set our ID so we can control movement
    if (data.id === socket.id) {
      myId.set(data.id);
    }
  });

  socket.on("lobby:player:move", (data: { id: string; x: number; y: number; facing: Direction; velocity: { x: number; y: number } }) => {
    if (data.id === myId.get()) return; // Don't update our own position from server
    
    const movePlayers = lobbyPlayers.get();
    if (movePlayers[data.id]) {
      movePlayers[data.id].position = { x: data.x, y: data.y };
      movePlayers[data.id].facing = data.facing;
      movePlayers[data.id].velocity = data.velocity;
      lobbyPlayers.set({ ...movePlayers });
    }
  });

  socket.on("lobby:player:leave", (data: { id: string }) => {
    const leavePlayers = lobbyPlayers.get();
    delete leavePlayers[data.id];
    lobbyPlayers.set({ ...leavePlayers });
  });

  // Lobby bomb event listeners
  socket.on("lobby:bomb:place", (data: { id: string; bombId: string; x: number; y: number; ownerId: string }) => {
    const currentBombs = lobbyBombs.get();
    
    // Don't add our own bomb again (already added locally)
    if (data.ownerId === myId.get()) return;
    
    const now = Date.now();
    const networkBomb: LobbyBomb = {
      id: data.bombId,
      ownerId: data.ownerId,
      x: data.x,
      y: data.y,
      placedAt: now,
      explodeAt: now + 3000,
      range: 1,
      state: bombState.Planted,
    };
    
    lobbyBombs.set({ ...currentBombs, [data.bombId]: networkBomb });
  });

  socket.on("lobby:bomb:explode", (data: { bombId: string }) => {
    const currentBombs = lobbyBombs.get();
    const bomb = currentBombs[data.bombId];
    if (bomb) {
      lobbyBombs.set({
        ...currentBombs,
        [data.bombId]: { ...bomb, state: bombState.Exploding }
      });
      
      // Handle tile destruction for network bombs
      if (bomb.ownerId !== myId.get()) {
        const dirs = [
          { dx: 0, dy: -1 }, // up
          { dx: 1, dy: 0 },  // right
          { dx: 0, dy: 1 },  // down
          { dx: -1, dy: 0 }, // left
        ];
        
        const destroyedTiles: { x: number; y: number }[] = [];
        
        for (const { dx, dy } of dirs) {
          for (let step = 1; step <= bomb.range; step++) {
            const tx = bomb.x + dx * step;
            const ty = bomb.y + dy * step;
            
            const tile = getLobbyTile(tx, ty);
            if (tile === 2) break; // hit wall, stop
            if (tile === 1) {
              if (destroyLobbyTile(tx, ty)) {
                destroyedTiles.push({ x: tx, y: ty });
                renderSolidLayer();
              }
              break;
            }
          }
        }
        
        // Schedule tile respawn
        setTimeout(() => {
          destroyedTiles.forEach(({ x, y }) => {
            if (respawnLobbyTile(x, y)) {
              renderSolidLayer();
            }
          });
        }, 1000);
      }
    }
  });

  socket.on("lobby:bomb:remove", (data: { bombId: string }) => {
    const currentBombs = lobbyBombs.get();
    const newBombs = { ...currentBombs };
    delete newBombs[data.bombId];
    lobbyBombs.set(newBombs);
  });

  // Game loop for local player movement and rendering
  let lastTime = 0;
  let animationId: number;
  
  const gameLoop = (currentTime: number) => {
    const deltaTime = Math.min((currentTime - lastTime) / 1000, STEP * 2);
    lastTime = currentTime;

    const players = lobbyPlayers.get();
    const me = players[myId.get()];
    
    if (me) {
      // Update local player using game-like movement system
      const updated = updateLobbyPlayer(me, deltaTime);
      Object.assign(me, updated);
    }
    
    // Update all player animations
    for (const player of Object.values(players)) {
      const moving = Math.abs(player.velocity.x) + Math.abs(player.velocity.y) > 0;
      
      if (moving) {
        player.animTime = (player.animTime || 0) + deltaTime * 1000;
        
        // Variable frame timing like main game
        const currentFrame = player.animFrame || 0;
        const isNeutralFrame = currentFrame % 2 === 1; // f2 or f4
        const frameDuration = isNeutralFrame
          ? RUN_FRAME_DURATION / 3 // less time on neutral frames
          : RUN_FRAME_DURATION; // more time on stride frames
          
        if (player.animTime >= frameDuration) {
          player.animTime = 0;
          player.animFrame = ((player.animFrame || 0) + 1) % 4;
        }
      } else {
        player.animTime = 0;
        player.animFrame = 1; // idle frame
      }
    }

    renderPlayers();
    renderBombs();
    animationId = requestAnimationFrame(gameLoop);
  };

  // Start game loop
  animationId = requestAnimationFrame(gameLoop);

  // Cleanup on unmount
  const cleanup = () => {
    cancelAnimationFrame(animationId);
    // Event listeners are automatically cleaned up by mini framework
  };

  // Subscribe to player and bomb changes for rendering
  lobbyPlayers.subscribe(renderPlayers);
  lobbyBombs.subscribe(renderBombs);

  return { container, cleanup };
};

export default LobbyGameArea;