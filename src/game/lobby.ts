import { createSignal } from "mini";
import { PLAYER_SIZE, PLAYER_SPEED } from "./constants";
import { Direction } from "./types";
import { getSocket } from "../lib/socket";
import { bombState } from "./bomb";
import { resolveLobbyGridCollisions } from "./lobby/lobbyCollision";
import { destroyLobbyTile, respawnLobbyTile, getLobbyTile, LOBBY_TILE_SIZE } from "./lobby/lobbyMap";
import { renderSolidLayer } from "./lobby/lobbyRenderer";
import type { LobbyPlayer, LobbyBomb } from "../types/lobby";
import type { Skin } from "./sprites";
import { chatService } from "../../server/services/chatService";
import { playSound } from "../utils/sounds"; // Add this import

// Lobby constants
const LOBBY_PLAYER_SIZE = PLAYER_SIZE * 0.8;
const BOMB_COOLDOWN = 1000; // 1 second cooldown
const RUN_FRAME_DURATION = 350; // ms per frame, same as main game

// Input mappings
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

export class LobbyManager {
  private socket = getSocket();
  public lobbyPlayers = createSignal<Record<string, LobbyPlayer>>({});
  public lobbyBombs = createSignal<Record<string, LobbyBomb>>({});
  public myId = createSignal<string>("");
  
  private pressed = new Set<string>();
  private actionPressed = new Set<string>();
  private lastBombTime = 0;

  constructor() {
    this.initializeSocket();
  }

  private initializeSocket() {
    // Initialize with current socket connection
    if (this.socket.connected && this.socket.id) {
      this.myId.set(this.socket.id);
    }

    this.socket.on("connect", () => {
      if (this.socket.id) {
        this.myId.set(this.socket.id);
      }
    });

    // Socket listeners for lobby player events
    this.socket.on("lobby:player:join", (data: { id: string; username: string; skin: Skin; x: number; y: number; facing: Direction }) => {
      const joinPlayers = this.lobbyPlayers.get();
      joinPlayers[data.id] = {
        id: data.id,
        username: data.username,
        skin: data.skin,
        position: { x: data.x, y: data.y },
        velocity: { x: 0, y: 0 },
        facing: data.facing,
        animFrame: 0,
        animTime: 0,
        hasBomb: false,
      };
      this.lobbyPlayers.set({ ...joinPlayers });
      
      if (data.id === this.socket.id) {
        this.myId.set(data.id);
      }
    });

    this.socket.on("lobby:skinChange", (data: { id: string; skin: Skin }) => {
      const players = this.lobbyPlayers.get();
      if (players[data.id]) {
        players[data.id].skin = data.skin;
        this.lobbyPlayers.set({ ...players });
      }
    });

    this.socket.on("lobby:player:leave", (data: { id: string }) => {
      const leavePlayers = this.lobbyPlayers.get();
      delete leavePlayers[data.id];
      this.lobbyPlayers.set({ ...leavePlayers });      

      if (Object.keys(this.lobbyPlayers.get()).length <= 0 ) {
        chatService.clear(); // clear chat if no lobby players remain
      }
    });

    this.socket.on("lobby:player:move", (data: { id: string; x: number; y: number; facing: Direction; velocity: { x: number; y: number } }) => {
      if (data.id === this.myId.get()) return; // Don't update our own position from server
      
      const movePlayers = this.lobbyPlayers.get();
      if (movePlayers[data.id]) {
        movePlayers[data.id].position = { x: data.x, y: data.y };
        movePlayers[data.id].facing = data.facing;
        movePlayers[data.id].velocity = data.velocity;
        this.lobbyPlayers.set({ ...movePlayers });
      }
    });

    // Lobby bomb event listeners
    this.socket.on("lobby:bomb:place", (data: { id: string; bombId: string; x: number; y: number; ownerId: string }) => {
      const currentBombs = this.lobbyBombs.get();
      
      // Don't add our own bomb again (already added locally)
      if (data.ownerId === this.myId.get()) return;
      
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
      
      this.lobbyBombs.set({ ...currentBombs, [data.bombId]: networkBomb });
    });

    this.socket.on("lobby:bomb:explode", (data: { bombId: string }) => {
      const currentBombs = this.lobbyBombs.get();
      const bomb = currentBombs[data.bombId];
      if (bomb) {
        // Play explosion sound
        playSound("bombEx", { volume: 0.3 }); // Lower volume for lobby
        
        
        this.lobbyBombs.set({
          ...currentBombs,
          [data.bombId]: { ...bomb, state: bombState.Exploding }
        });
        
        // Handle tile destruction for network bombs
        if (bomb.ownerId !== this.myId.get()) {
          this.handleBombExplosionTileDestruction(bomb);
        }
      }
    });

    this.socket.on("lobby:bomb:remove", (data: { bombId: string }) => {
      const currentBombs = this.lobbyBombs.get();
      const newBombs = { ...currentBombs };
      delete newBombs[data.bombId];
      this.lobbyBombs.set(newBombs);
    });
  }

  public updateLobbyPlayer(player: LobbyPlayer, dt: number): Partial<LobbyPlayer> {
    // Don't move player if chat input is focused
    const chatInput = document.querySelector("#chat-input") as HTMLInputElement;
    const isChatFocused = chatInput && document.activeElement === chatInput;
    
    let ax = 0, ay = 0;

    // Only process movement input if chat is not focused
    if (!isChatFocused) {
      if (this.pressed.has("ArrowLeft") || this.pressed.has("a"))  ax -= 1;
      if (this.pressed.has("ArrowRight") || this.pressed.has("d")) ax += 1;
      if (this.pressed.has("ArrowUp") || this.pressed.has("w"))    ay -= 1;
      if (this.pressed.has("ArrowDown") || this.pressed.has("s"))  ay += 1;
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

  // Lightweight collision resolution for other players
  public resolveLobbyCollision(position: { x: number, y: number }, vx: number, vy: number, dt: number) {
    return resolveLobbyGridCollisions(position, vx, vy, dt);
  }

  public placeLobbyBomb(playerId: string) {
    const bombPlayers = this.lobbyPlayers.get();
    const player = bombPlayers[playerId];
    if (!player) return;

    // Convert pixel position to tile position
    const centerX = player.position.x + LOBBY_PLAYER_SIZE / 2;
    const centerY = player.position.y + LOBBY_PLAYER_SIZE / 2;
    const tileX = Math.floor(centerX / LOBBY_TILE_SIZE);
    const tileY = Math.floor(centerY / LOBBY_TILE_SIZE);

    // Check if bomb already exists at this location
    const bombs = this.lobbyBombs.get();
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

    // Add bomb locally
    this.lobbyBombs.set({ ...bombs, [bombId]: lobbyBomb });

    // Emit bomb placement to server for other players to see
    this.socket.emit("lobby:bomb:place", {
      id: playerId,
      bombId: bombId,
      x: tileX,
      y: tileY
    });

    // Schedule explosion
    setTimeout(() => {
      const currentBombs = this.lobbyBombs.get();
      const bomb = currentBombs[bombId];
      if (bomb && bomb.state === bombState.Planted) {
        // Play explosion sound for local bomb
        playSound("bombEx", { volume: 0.3 }); // Lower volume for lobby
        // 
        // 
        // 
        // ("lobby bomb exploded 2"); // tf is this?????? - Ahmed
        // 
        // 
        // 
        
        this.lobbyBombs.set({
          ...currentBombs,
          [bombId]: { ...bomb, state: bombState.Exploding }
        });

        this.handleBombExplosionTileDestruction(lobbyBomb);

        // Remove bomb after explosion animation
        setTimeout(() => {
          const newBombs = { ...this.lobbyBombs.get() };
          delete newBombs[bombId];
          this.lobbyBombs.set(newBombs);
        }, 800);
      }
    }, 3000);
  }

  private handleBombExplosionTileDestruction(bomb: LobbyBomb) {
    const dirs = [
      { dx: 0, dy: -1 }, // up
      { dx: 1, dy: 0 },  // right
      { dx: 0, dy: 1 },  // down
      { dx: -1, dy: 0 }, // left
    ];

    // Destroy tiles in explosion range
    const destroyedTiles: { x: number; y: number }[] = [];
    
    for (const { dx, dy } of dirs) {
      for (let step = 1; step <= bomb.range; step++) {
        const tx = bomb.x + dx * step;
        const ty = bomb.y + dy * step;
        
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
  }

  public handleKeyDown = (e: Event) => {
    const ke = e as KeyboardEvent;
    if (!this.myId.get()) return;
    
    const wasPressed = this.pressed.has(ke.key);
    this.pressed.add(ke.key);
    
    // Handle bomb placement
    if (!wasPressed && keyToAction[ke.key]) {
      this.actionPressed.add(ke.key);
      if (ke.key === " ") { // spacebar
        // Don't place bombs or prevent default if chat input is focused
        const chatInput = document.querySelector("#chat-input") as HTMLInputElement;
        if (chatInput && document.activeElement === chatInput) {
          return; // Let the space go through to the chat input
        }
        
        const now = Date.now();
        if (now - this.lastBombTime >= BOMB_COOLDOWN) {
          // Check if player already has a bomb before placing
          const bombs = this.lobbyBombs.get();
          const playerBombExists = Object.values(bombs).find(
            bomb => bomb.ownerId === this.myId.get() && bomb.state === bombState.Planted
          );
          if (!playerBombExists) {
            this.placeLobbyBomb(this.myId.get());
            this.lastBombTime = now;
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
        const inputPlayers = this.lobbyPlayers.get();
        const me = inputPlayers[this.myId.get()];
        if (me) {
          me.facing = direction;
          // Set velocity based on input
          let vx = 0, vy = 0;
          if (this.pressed.has('ArrowRight') || this.pressed.has('d')) vx += PLAYER_SPEED;
          if (this.pressed.has('ArrowLeft') || this.pressed.has('a')) vx -= PLAYER_SPEED;
          if (this.pressed.has('ArrowUp') || this.pressed.has('w')) vy -= PLAYER_SPEED;
          if (this.pressed.has('ArrowDown') || this.pressed.has('s')) vy += PLAYER_SPEED;
          
          me.velocity = { x: vx, y: vy };
          this.lobbyPlayers.set({ ...inputPlayers });
        
          // Emit to server (convert to server coordinates)
          this.socket.emit("lobby:player:move", {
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

  public handleKeyUp = (e: Event) => {
    const ke = e as KeyboardEvent;
    if (!this.myId.get()) return;
    
    this.pressed.delete(ke.key);
    this.actionPressed.delete(ke.key);
    
    const direction = keyToFacing[ke.key];
    if (direction !== undefined) {
      const keyupPlayers = this.lobbyPlayers.get();
      const me = keyupPlayers[this.myId.get()];
      if (me) {
        // Recalculate velocity based on remaining pressed keys
        let vx = 0, vy = 0;
        if (this.pressed.has('ArrowRight') || this.pressed.has('d')) vx += PLAYER_SPEED;
        if (this.pressed.has('ArrowLeft') || this.pressed.has('a')) vx -= PLAYER_SPEED;
        if (this.pressed.has('ArrowUp') || this.pressed.has('w')) vy -= PLAYER_SPEED;
        if (this.pressed.has('ArrowDown') || this.pressed.has('s')) vy += PLAYER_SPEED;
        
        me.velocity = { x: vx, y: vy };
        this.lobbyPlayers.set({ ...keyupPlayers });
        
        // Emit to server
        this.socket.emit("lobby:player:move", {
          id: me.id,
          x: me.position.x,
          y: me.position.y,
          facing: me.facing,
          velocity: { x: vx, y: vy }
        });
      }
    }
  };

  public updatePlayerAnimations(deltaTime: number) {
    const players = this.lobbyPlayers.get();
    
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
  }

  public getLobbyPlayerSize() {
    return LOBBY_PLAYER_SIZE;
  }

  public cleanup() {
    // Remove all lobby-specific socket listeners to prevent conflicts with game
    this.socket.off("lobby:player:join");
    this.socket.off("lobby:player:leave");
    this.socket.off("lobby:player:move");
    this.socket.off("lobby:bomb:place");
    this.socket.off("lobby:bomb:explode");
    this.socket.off("lobby:bomb:remove");
    
    // Clear state
    this.lobbyPlayers.set({});
    this.lobbyBombs.set({});
    this.pressed.clear();
    this.actionPressed.clear();
  }
}