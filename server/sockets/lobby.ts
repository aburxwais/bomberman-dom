import type {
  ChatMsg,
  PlayerSnapshot,
  TypedSocketServer,
  WaitingListUpdate,
} from "./types";
import { lobbyService } from "../services/lobbyService";
import { chatService } from "../services/chatService";
import {
  playersStore,
  attachSocket,
  upsertPlayer,
  updatePoseFromSocket,
  detachSocket,
} from "../api/userApi";
import { explodeBomb } from "../../src/game/bomb";
import { createBomb } from "../../src/game/bomb";
import { facingTowardCenter } from "../../src/game/constants";

import { assignSkins, type Skin } from "../../src/shared/skins";
import { Direction } from "../../src/game/types";
import { gamePlayers, bombs, PlayerState } from "../gameState";
import { playerOverlapsBomb } from "../../src/game/collision";
import { checkPowerupPickup } from "../../src/game/powerups";

export function registerLobby(io: TypedSocketServer) {
  //  map/game constants
  const TILE_SIZE = 48;
  const COLS = 17;
  const ROWS = 12;

  // const gamePlayers = new Map< // moved to server/gameState.ts
  //   string,
  //   {
  //     skin: Skin;
  //     x: number;
  //     y: number;
  //     facing: Direction;
  //     lives: number;
  //     invulnerableUntil?: number; // after being hit, the time until you can be hit again
  //     // Powerups:
  //     extraBomb: boolean; // can place an additional bomb (within 3 seconds of placing the first one otherwise u lose the extra bomb)
  //     extraRange: boolean; // bombs have +2 range
  //     speed: boolean; // increased movement speed
  //     extraLife: boolean; // extra life (max 3)
  //     Detonator: boolean; // can detonate bombs manually
  //     passWall: boolean; // can walk through walls
  //     passBomb: boolean; // can walk through bombs
  //     spawn: { x: number; y: number }; // so we can know where to respawn them instead of random corner
  //   }
  // >();

  const GAME_ROOM = "game";
  const LOBBY_ROOM = "lobby";
  const PUBLIC_ROOM = "public";

  const cornerTiles = [
    { x: 1, y: 1 }, // top-left
    { x: COLS - 2, y: 1 }, // top-right
    { x: 1, y: ROWS - 2 }, // bottom-left
    { x: COLS - 2, y: ROWS - 2 }, // bottom-right
  ];

  function tilesToPixels(tx: number, ty: number) {
    return { x: tx * TILE_SIZE, y: ty * TILE_SIZE };
  }

  let gameTimer: NodeJS.Timeout | null = null;
  let timeLeft = 0;
  let timerActive = false;

  // broadcast helpers
  function broadcastCounter() {
    const counterData = {
      count: lobbyService.count(),
      waitingCount: lobbyService.waitingCount(),
    };
    io.to(LOBBY_ROOM).emit("lobby:counter", counterData);
    io.to(PUBLIC_ROOM).emit("lobby:counter", counterData);
  }
  function broadcastWaitingList() {
    const waitingUpdate: WaitingListUpdate = {
      waitingPlayers: lobbyService.getWaitingMembers(),
    };
    io.to(LOBBY_ROOM).emit("lobby:waiting-list", waitingUpdate);
    io.to(PUBLIC_ROOM).emit("lobby:waiting-list", waitingUpdate);
  }
  function broadcastTimer() {
    const payload = { timeLeft, isActive: timerActive };
    io.to(LOBBY_ROOM).emit("lobby:timer", payload);
    io.to(PUBLIC_ROOM).emit("lobby:timer", payload);
  }

  // --- start/stop timer ---
  function startTimer(seconds: number) {
    if (gameTimer) clearInterval(gameTimer);
    timeLeft = seconds;
    timerActive = true;
    broadcastTimer();

    gameTimer = setInterval(async () => {
      if (timeLeft <= 1) {
        clearInterval(gameTimer!);
        gameTimer = null;
        timerActive = false;
        timeLeft = 0;

        // mark game active
        lobbyService.startGame();

        // select up to 4 players from lobby
        const lobbySockets = await io.in(LOBBY_ROOM).fetchSockets();
        const selected = lobbySockets.slice(0, 4);

        // assign unique randomized skins
        const skins = assignSkins(selected.length);

        // build roster & move into GAME_ROOM
        const players: PlayerSnapshot[] = selected.map((s, i) => {
          s.join(GAME_ROOM);
          const t = cornerTiles[i] ?? cornerTiles[0];
          const pos = tilesToPixels(t.x, t.y);
          const skin: Skin = skins[i];

          // added lives, spawn point, and skin management
          const ps: PlayerState = {
            id: s.id,
            skin,
            lives: 3,
            x: pos.x,
            y: pos.y,
            facing: facingTowardCenter(pos.x, pos.y),
            spawn: { x: pos.x, y: pos.y },
            extraBomb: false,
            extraRange: false,
            speedUntil: 0,
            extraLife: false,
            detonator: false,
            passWall: 0,
            passBomb: 0,
          };
          gamePlayers.set(s.id, ps);

          // TESTING: gonna give first player a specific powerup to see if they work

          const snap: PlayerSnapshot = {
            id: s.id,
            username: s.data.username || "Player",
            skin,
            x: pos.x,
            y: pos.y,
            facing: facingTowardCenter(pos.x, pos.y),
          };
          upsertPlayer({
            id: snap.id,
            username: snap.username,
            skin: snap.skin,
            x: snap.x,
            y: snap.y,
            facing: snap.facing,
          });
          return snap;
        });

        // transition + spawn snapshot
        // console.log(
        //   "[game:init] roster",
        //   players.map((p) => ({
        //     id: p.id,
        //     user: p.username,
        //     skin: p.skin,
        //     x: p.x,
        //     y: p.y,
        //     facing: p.facing,
        //   }))
        // );

        io.to(LOBBY_ROOM).emit("game:start");
        io.to(GAME_ROOM).emit("game:init", { players });
      } else {
        timeLeft--;
        broadcastTimer();
      }
    }, 1000);
  }

  function stopTimer() {
    if (gameTimer) {
      clearInterval(gameTimer);
      gameTimer = null;
    }
    timerActive = false;
    timeLeft = 0;
    broadcastTimer();
  }

  function checkTimerConditions() {
    const playerCount = lobbyService.count();
    const gameActive = lobbyService.isGameActive();

    if (gameActive) {
      if (timerActive) stopTimer();
      return;
    }

    if (playerCount >= 4) {
      if (!timerActive || timeLeft > 10) startTimer(10);
    } else if (playerCount >= 2) {
      if (!timerActive) startTimer(2);
    } else {
      if (timerActive) stopTimer();
    }
  }

  // --- socket wiring ---
  io.on("connection", (socket) => {
    socket.join(PUBLIC_ROOM);

    socket.emit("lobby:counter", {
      count: lobbyService.count(),
      waitingCount: lobbyService.waitingCount(),
    });
    socket.emit("lobby:waiting-list", {
      waitingPlayers: lobbyService.getWaitingMembers(),
    });
    socket.emit("lobby:timer", { timeLeft, isActive: timerActive });
    if (lobbyService.isGameActive()) {
      socket.emit("game:start");
    }

    if (!socket.data.username) return;

    socket.join(LOBBY_ROOM);
    const addResult = lobbyService.add(socket.id, socket.data.username);
    socket.emit("auth:ok", {
      youId: socket.id,
      nick: socket.data.username,
      status: addResult.status as "active" | "waiting",
      position: addResult.position ?? undefined,
    });

    attachSocket(socket.data.username, socket.id);
    broadcastCounter();
    broadcastWaitingList();
    checkTimerConditions();

    // Chat
    socket.on("chat", (text) => {
      let msg: ChatMsg;
      if (
        text === `${socket.data.username} has joined the lobby` ||
        text.includes(`${socket.data.username} joined the waiting list`) ||
        text === `${socket.data.username} has been promoted to the lobby`
      ) {
        msg = chatService.makeChat("System", text);
      } else {
        msg = chatService.makeChat(socket.data.username, text);
      }
      io.to(LOBBY_ROOM).emit("chat", msg);
      chatService.push(msg);
    });

    socket.on("player:move", (data) => {
      const serverSkin = gamePlayers.get(socket.id)?.skin;

      const payload = { id: socket.id, ...data, skin: serverSkin };
      socket.to(GAME_ROOM).emit("player:move", payload);

      updatePoseFromSocket(socket.id, data.x, data.y, data.facing);

      // update server-authoritative positions used by bomb hit detection
      const gp = gamePlayers.get(socket.id);
      if (gp) {
        // const before = { x: gp.x, y: gp.y, facing: gp.facing };
        gp.x = data.x; // pixels
        gp.y = data.y; // pixels
        gp.facing = (data.facing ?? Direction.Down) as Direction;

        // player hitbox center
        const centerx = gp.x + TILE_SIZE / 2;
        const centery = gp.y + TILE_SIZE / 2;
        const tileX = Math.floor(centerx / TILE_SIZE);
        const tileY = Math.floor(centery / TILE_SIZE);

        bombs.forEach((b) => {
          const now = Date.now();
          const passBomb = gp.passBomb && gp.passBomb > now;
          if (passBomb) {
            // player has passBomb powerup active
            return;
          }
          if (b.ownerId === socket.id && b.allowOwnerPass) {
            if (playerOverlapsBomb(gp.x, gp.y, b.x, b.y)) {
              // still inside bomb
            } else {
              console.log("[server] revoke pass", { bombId: b.id });
              b.allowOwnerPass = false;
              io.to(GAME_ROOM).emit("bomb:update", {
                bombId: b.id,
                allowOwnerPass: false,
              });
            }
          }
        });

        // Bomb collision detection + owner pass-through

        // Powerup pickup test

        const pickup = checkPowerupPickup(socket.id, tileX, tileY, io);
        if (pickup) {
          io.to(GAME_ROOM).emit("player:powerup", {
            id: pickup.id,
            type: pickup.type,
          });
        }

        // console.log("[server] player:move -> update gamePlayers", {
        //   id: socket.id,
        //   before,
        //   after: { x: gp.x, y: gp.y, facing: gp.facing }
        // });
      }
    });

    const lastBombTimes: Record<string, number> = {};
    const BOMB_COOLDOWN = 3000; // ms

    function countActiveBombsServer(playerId: string): number {
      return Array.from(bombs.values()).filter(
        (b) => b.ownerId === playerId && b.state !== "exploded"
      ).length;
    }

    socket.on("player:placeBomb", ({ id, bombId, x, y }) => {
      if (socket.id !== id) {
        return;
      }

      const player = gamePlayers.get(id);
      if (!player) {
        return;
      }

      // DETONATOR HANDLING
      if (player.detonator) {
        // if player has detonator, check if they have an active bomb to detonate

        const existing = Array.from(bombs.values()).find(
          (b) => b.ownerId === id && b.state === "planted" && b.isDetonator
        );

        if (existing) {
          console.log("[server] detonator explode", { bombId: existing.id });
          explodeBomb(io, bombs, gamePlayers, existing.id, GAME_ROOM);
          // emit consume powerup
          player.detonator = false;
          io.to(GAME_ROOM).emit("player:powerupConsume", {
            id,
            type: "detonator",
          });
          return;
        }

        // if no existing bomb, allow placing a new one below
        const range = player.extraRange ? 3 : 1; // fallback
        const bomb = createBomb(id, x, y, range, { id: bombId });
        bomb.allowOwnerPass = true;
        bomb.isDetonator = true;
        bombs.set(bombId, bomb);
        console.log("[server] detonator place", {
          bombId,
          owner: id,
          tile: { x, y },
        });
        io.to(GAME_ROOM).emit("player:placeBomb", {
          id,
          bombId,
          x,
          y,
          detonator: true,
          range,
        });
        return;
      }

      const now = Date.now();
      const sinceLast = now - (lastBombTimes[id] ?? 0);

      const active = countActiveBombsServer(id);
      const maxBombs = player.extraBomb ? 2 : 1;

      console.log("[server] bomb check", {
        sinceLast,
        active,
        maxBombs,
        extraBomb: player.extraBomb,
      });

      const canPlace =
        active < maxBombs &&
        (sinceLast >= BOMB_COOLDOWN || (player.extraBomb && active === 1));

      if (!canPlace) {
        console.warn("[server] reject bomb", {
          sinceLast,
          active,
          maxBombs,
          extraBomb: player.extraBomb,
        });
        return;
      }
      let range = 1;
      if (player.extraRange) {
        range = 3;
        io.to(GAME_ROOM).emit("player:powerupConsume", {
          id,
          type: "extraRange",
        });
        player.extraRange = false;
      }

      const bomb = createBomb(id, x, y, range, { id: bombId });
      bomb.allowOwnerPass = true;
      bombs.set(bombId, bomb);

      console.log("[server] bomb placed", {
        bombId,
        owner: id,
        tile: { x, y },
      });

      io.to(GAME_ROOM).emit("player:placeBomb", { id, bombId, x, y, range});

      // update cooldown timestamp
      lastBombTimes[id] = now;

      // EXTRA BOMB HANDLING
      if (player.extraBomb && active + 1 >= 2) {
        console.log("[server] consumed extraBomb for", id);
        player.extraBomb = false;
        io.to(GAME_ROOM).emit("player:powerupConsume", {
          id,
          type: "extraBomb",
        });
      }

      setTimeout(() => {
        const b = bombs.get(bombId);
        // only explode if still planted and not detonator
        if (b && b.state === "planted" && !b.isDetonator) {
          console.log("[server] bomb exploding", { bombId });
          explodeBomb(io, bombs, gamePlayers, bombId, GAME_ROOM);
        }
      }, 3000);
    });

    socket.on("disconnect", () => {
      detachSocket(socket.id);
      gamePlayers.delete(socket.id);
      const removeResult = lobbyService.remove(socket.id);
      playersStore.delete(socket.data.username);

      const gameActive = lobbyService.isGameActive();
      const playerCount = lobbyService.count();
      if (gameActive && playerCount === 0) {
        const endResult = lobbyService.endGame();
        io.to(LOBBY_ROOM).emit("game:end");
        io.to(PUBLIC_ROOM).emit("game:end");
        if (endResult.promotedPlayers?.length) {
          endResult.promotedPlayers.forEach((playerId) => {
            io.to(playerId).emit("lobby:promoted");
          });
        }
      }

      if (removeResult.promotedPlayer) {
        io.to(removeResult.promotedPlayer).emit("lobby:promoted");
      }

      broadcastCounter();
      broadcastWaitingList();
      checkTimerConditions();
    });
  });
}
