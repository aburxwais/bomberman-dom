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
import { getTile, setTile } from "../../src/game/map";

import { assignSkins, type Skin } from "../../src/shared/skins";
import { PLAYER_SIZE } from "../../src/game/constants";

const bombs = new Map<
  string,
  {
    id: string;
    ownerId: string;
    x: number;
    y: number;
    placedAt: number;
    explodeAt: number;
    range: number;
    state: "planted" | "exploding";
    chainTriggered: boolean;
  }
>();

export function registerLobby(io: TypedSocketServer) {
  //  map/game constants
  const TILE_SIZE = 48;
  const COLS = 17;
  const ROWS = 12;

  const gamePlayers = new Map<
    string,
    {
      skin: Skin;
      x: number;
      y: number;
      facing: number;
      lives: number;
      invulnerableUntil?: number; // after being hit, the time until you can be hit again
      spawn: { x: number; y: number }; // so we can know where to respawn them instead of random corner
    }
  >();

  const GAME_ROOM = "game";
  const LOBBY_ROOM = "lobby";
  const PUBLIC_ROOM = "public";

  const cornerTiles = [
    { x: 1, y: 1 }, // top-left
    { x: COLS - 2, y: 1 }, // top-right
    { x: 1, y: ROWS - 2 }, // bottom-left
    { x: COLS - 2, y: ROWS - 2 }, // bottom-right
  ];
  const CENTER = { x: (COLS * TILE_SIZE) / 2, y: (ROWS * TILE_SIZE) / 2 };
  const DIR = { Up: 0, Right: 1, Down: 2, Left: 3 } as const;

  function tilesToPixels(tx: number, ty: number) {
    return { x: tx * TILE_SIZE, y: ty * TILE_SIZE };
  }
  function facingTowardCenter(px: number, py: number) {
    const dx = CENTER.x - px;
    const dy = CENTER.y - py;
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? DIR.Right : DIR.Left;
    return dy >= 0 ? DIR.Down : DIR.Up;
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
          gamePlayers.set(s.id, {
            skin,
            lives: 3,
            x: pos.x,
            y: pos.y,
            facing: facingTowardCenter(pos.x, pos.y),
            spawn: { x: pos.x, y: pos.y },
          });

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
      if (!timerActive) startTimer(20);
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

      // console.log("[player:move] from", socket.id, {
      //   x: data.x,
      //   y: data.y,
      //   facing: data.facing,
      //   skin: serverSkin,
      // });

      socket.to(GAME_ROOM).emit("player:move", payload);
      updatePoseFromSocket(socket.id, data.x, data.y, data.facing);
    });
    socket.on("player:placeBomb", ({ id, bombId, x, y }) => {
      // sanity check for if the requesting socket matches the player ID
      if (socket.id !== id) {
        console.warn(
          `[player:placeBomb] socket ID mismatch: ${socket.id} vs ${id}`
        );
        return;
      }

      // Check if a bomb already exists at this location
      const bombExists = Array.from(bombs.values()).find(
        (bomb) => bomb.x === x && bomb.y === y && bomb.state === "planted"
      );
      if (bombExists) return; // don't place another bomb here

      // Create and store the bomb
      const bomb = {
        id: bombId,
        ownerId: id,
        x,
        y,
        placedAt: Date.now(),
        explodeAt: Date.now() + 3000,
        range: 1,
        state: "planted" as const,
        chainTriggered: false,
      };

      bombs.set(bombId, bomb);

      // Tell all clients to render the new bomb
      io.to(GAME_ROOM).emit("player:placeBomb", { id, bombId, x, y });

      // Schedule explosion
      setTimeout(() => explodeBomb(bombId), 3000);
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

  /*
Below function handles bomb explosions, including destroying tiles, hitting players, 
chain reactions (eventually), and checking for game winners.
*/
  function explodeBomb(bombId: string) {
    console.log("[explodeBomb]", { bombId });
    const bomb = bombs.get(bombId);
    if (!bomb) return;

    bomb.state = "exploding";
    io.to(GAME_ROOM).emit("bomb:explode", { bombId });

    // explosion logic: find destructible tiles so we can visually remove them
    const dirs = [
      { dx: 0, dy: -1 }, // up
      { dx: 1, dy: 0 }, // right
      { dx: 0, dy: 1 }, // down
      { dx: -1, dy: 0 }, // left
    ];

    for (const { dx, dy } of dirs) {
      for (let step = 1; step <= bomb.range; step++) {
        const tx = bomb.x + dx * step;
        const ty = bomb.y + dy * step;

        const tile = getTile(tx, ty);
        if (tile === 2) break; // hard wall
        if (tile === 1) {
          setTile(tx, ty, 0); // destroy the block
          io.to(GAME_ROOM).emit("tile:destroy", { x: tx, y: ty });
          break;
        }

        // player hit detection

        for (const [playerID, player] of gamePlayers) {
          const p = playersStore.get(playerID);
          if (!p) continue;

          const px = Math.floor(p.x / TILE_SIZE);
          const py = Math.floor(p.y / TILE_SIZE);
          console.log("[hit-check]", {
            playerID,
            raw: { x: p.x, y: p.y },
            tile: {
              px: Math.floor((p.x + PLAYER_SIZE / 2) / TILE_SIZE),
              py: Math.floor((p.y + PLAYER_SIZE / 2) / TILE_SIZE),
            },
            explosion: { tx, ty },
          });

          if (px === tx && py === ty) {
            // invulnerability check
            const now = Date.now();
            if (player.invulnerableUntil && now < player.invulnerableUntil) {
              continue; // still invulnerable so skip
            }
            // player is on this tile, they get hit
            console.log("[bomb:explode] player hit", {
              playerID,
              px,
              py,
              tx,
              ty,
            });
            player.lives -= 1;
            const isElimination = player.lives <= 0;
            io.to(GAME_ROOM).emit("game:kill", {
              killerId: bomb.ownerId,
              killerSkin: gamePlayers.get(bomb.ownerId)?.skin || "defaultRed",
              victimId: playerID,
              victimSkin: player.skin,
              isElimination,
            });

            if (isElimination) {
              // player is out of lives, remove from game
              io.to(GAME_ROOM).emit("player:eliminated", { id: playerID });
              gamePlayers.delete(playerID);
            } else {
              io.to(GAME_ROOM).emit("player:hit", {
                id: playerID,
                by: { bombId: bomb.id, ownerId: bomb.ownerId },
                lives: player.lives,
              });

              // respawn player at their spawn corner
              setTimeout(() => {
                const spawn = player.spawn;
                p.x = spawn.x;
                p.y = spawn.y;
                p.facing = player.facing;

                // invulnerability window
                player.invulnerableUntil = Date.now() + 3000;

                io.to(GAME_ROOM).emit("player:respawn", {
                  id: playerID,
                  x: p.x,
                  y: p.y,
                  facing: p.facing,
                  lives: player.lives,
                });
              }, 1000);
            }
          }
        }
        // chain reactions can go here…

        // game winner check
        if (gamePlayers.size === 1) {
          const [winnerId, winner] = [...gamePlayers.entries()][0];
          const username = playersStore.get(winnerId)?.username || "player";
          io.to(GAME_ROOM).emit("game:winner", {
            id: winnerId,
            username,
            skin: winner.skin,
          });
        } else if (gamePlayers.size === 0) {
          // no winners, everyone died at once somehow
          io.to(GAME_ROOM).emit("game:end");
        }
      }
    }
    setTimeout(() => {
      bombs.delete(bombId);
      io.to(GAME_ROOM).emit("bomb:remove", { bombId });
    }, 500);
  }
}
