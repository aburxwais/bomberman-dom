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
import { createBomb, Bomb } from "../../src/game/bomb";
import { facingTowardCenter } from "../../src/game/constants";
import { assignSkins, type Skin } from "../../src/shared/skins";
import { Direction } from "../../src/game/types";
const bombs = new Map<string, Bomb>();

export function registerLobby(io: TypedSocketServer) {
  //  map/game constants
  const TILE_SIZE = 48;
  const COLS = 17;
  const ROWS = 12;

  const gamePlayers = new Map<
    string,
    {
      username: string;
      skin: Skin;
      x: number;
      y: number;
      facing: Direction;
      lives: number;
      invulnerableUntil?: number; // after being hit, the time until you can be hit again
      spawn: { x: number; y: number }; // so we can know where to respawn them instead of random corner
      spectator: boolean;
    }
  >();

  // Lobby players for the mini-game area
  const lobbyPlayers = new Map<
    string,
    {
      id: string;
      username: string;
      skin: Skin;
      x: number;
      y: number;
      facing: Direction;
      velocity: { x: number; y: number };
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

  function tilesToPixels(tx: number, ty: number) {
    return { x: tx * TILE_SIZE, y: ty * TILE_SIZE };
  }

  // Track used lobby skins to avoid duplicates
  const usedLobbySkins = new Set<Skin>();

  // Spawn a lobby player at a random safe location (using lobby coordinates)
  function spawnLobbyPlayer(
    socketId: string,
    username: string
  ): { x: number; y: number; skin: Skin } {
    // Safe spawn locations in the lobby map (floor tiles)
    const availableSpots = [
      { x: 1, y: 1 }, // Top-left corner
      { x: 10, y: 1 }, // Top-right corner
      { x: 1, y: 6 }, // Bottom-left corner
      { x: 10, y: 6 }, // Bottom-right corner
      { x: 5, y: 3 }, // Center-left area
      { x: 7, y: 3 }, // Center-right area
      { x: 2, y: 3 }, // Left area
      { x: 9, y: 3 }, // Right area
    ];

    const spot =
      availableSpots[Math.floor(Math.random() * availableSpots.length)];
    // Use lobby tile size (40px) to match client
    const position = { x: spot.x * 40, y: spot.y * 40 };

    // Assign a unique skin that's not already in use
    const skin = assignSkins(1, usedLobbySkins)[0];
    usedLobbySkins.add(skin);

    const lobbyPlayer = {
      id: socketId,
      username,
      skin,
      x: position.x,
      y: position.y,
      facing: Direction.Down,
      velocity: { x: 0, y: 0 },
    };

    lobbyPlayers.set(socketId, lobbyPlayer);
    return { x: position.x, y: position.y, skin };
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
  
  function broadcastActivePlayers() {
    let activePlayersArray;
    
    if (lobbyService.isGameActive()) {
      // During active game, show game players
      activePlayersArray = Array.from(gamePlayers.entries()).map(([socketId, gamePlayer]) => {
        const socket = io.sockets.sockets.get(socketId);
        return {
          id: socketId,
          username: socket?.data.username || "Player",
          skin: gamePlayer.skin
        };
      });
    } else {
      // During lobby, show lobby players
      activePlayersArray = Array.from(lobbyPlayers.values()).map(player => ({
        id: player.id,
        username: player.username,
        skin: player.skin
      }));
    }
    
    io.to(PUBLIC_ROOM).emit("lobby:active-players", { players: activePlayersArray });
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

        // build roster & move into GAME_ROOM
        const players: PlayerSnapshot[] = selected.map((s, i) => {
          s.join(GAME_ROOM);
          const t = cornerTiles[i] ?? cornerTiles[0];
          const pos = tilesToPixels(t.x, t.y);

          // Use the skin from lobby if available, otherwise assign a new one
          let skin: Skin;
          const lobbyPlayer = lobbyPlayers.get(s.id);
          if (lobbyPlayer) {
            skin = lobbyPlayer.skin;
            lobbyPlayers.delete(s.id);
            usedLobbySkins.delete(lobbyPlayer.skin);
          } else {
            const usedGameSkins = new Set(
              Array.from(gamePlayers.values()).map((p) => p.skin)
            );
            skin = assignSkins(1, usedGameSkins)[0];
          }

          // added lives, spawn point, and skin management
          gamePlayers.set(s.id, {
            username: s.data.username || "Player",
            skin,
            lives: 3,
            x: pos.x,
            y: pos.y,
            spectator: false,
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
        io.to(PUBLIC_ROOM).emit("game:start");
        io.to(GAME_ROOM).emit("game:init", { players });

        let gameStartCountdown = 5;
        io.to(GAME_ROOM).emit("game:timer", {
          timeLeft: gameStartCountdown,
          isActive: true,
        });

        const gameStartInterval = setInterval(() => {
          gameStartCountdown--;
          if (gameStartCountdown > 0) {
            io.to(GAME_ROOM).emit("game:timer", {
              timeLeft: gameStartCountdown,
              isActive: true,
            });
            console.log(gameStartCountdown);
          } else {
            io.to(GAME_ROOM).emit("game:timer", {
              timeLeft: 0,
              isActive: false,
            });
            clearInterval(gameStartInterval);
            // Now allow movement and bomb placement (client will handle)
          }
        }, 1000);
        broadcastActivePlayers(); // Update active players display to show game players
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

    // changed the timers to save time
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
    
    // Send current active players for status display
    let activePlayersArray;
    
    if (lobbyService.isGameActive()) {
      // During active game, show game players
      activePlayersArray = Array.from(gamePlayers.entries()).map(([socketId, gamePlayer]) => {
        const playerSocket = io.sockets.sockets.get(socketId);
        return {
          id: socketId,
          username: playerSocket?.data.username || "Player",
          skin: gamePlayer.skin
        };
      });
    } else {
      // During lobby, show lobby players
      activePlayersArray = Array.from(lobbyPlayers.values()).map(player => ({
        id: player.id,
        username: player.username,
        skin: player.skin
      }));
    }
    
    socket.emit("lobby:active-players", { players: activePlayersArray });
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

    // Handle lobby player spawning for active players
    if (addResult.status === "active") {
      let spawnData: { x: number; y: number; skin: Skin };
      const wasAlreadySpawned = lobbyPlayers.has(socket.id);

      if (!wasAlreadySpawned) {
        // Player not yet spawned, create spawn data
        spawnData = spawnLobbyPlayer(socket.id, socket.data.username);
      } else {
        // Player already spawned (likely from promotion), get existing data
        const existingPlayer = lobbyPlayers.get(socket.id);
        spawnData = {
          x: existingPlayer!.x,
          y: existingPlayer!.y,
          skin: existingPlayer!.skin,
        };
      }

      // Send existing lobby players to the player FIRST
      for (const [playerId, player] of lobbyPlayers) {
        if (playerId !== socket.id) {
          socket.emit("lobby:player:join", {
            id: player.id,
            username: player.username,
            skin: player.skin,
            x: player.x,
            y: player.y,
            facing: player.facing,
          });
        }
      }

      // Send the player's own data to themselves so they can see themselves immediately
      socket.emit("lobby:player:join", {
        id: socket.id,
        username: socket.data.username,
        skin: spawnData.skin,
        x: spawnData.x,
        y: spawnData.y,
        facing: Direction.Down,
      });

      if (!wasAlreadySpawned) {
        socket.to(LOBBY_ROOM).emit("lobby:player:join", {
          id: socket.id,
          username: socket.data.username,
          skin: spawnData.skin,
          x: spawnData.x,
          y: spawnData.y,
          facing: Direction.Down,
        });
      }
    }

    attachSocket(socket.data.username, socket.id);
    broadcastCounter();
    broadcastWaitingList();
    broadcastActivePlayers();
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

      // NEW: update server-authoritative positions used by bomb hit detection
      const gp = gamePlayers.get(socket.id);
      if (gp) {
        const before = { x: gp.x, y: gp.y, facing: gp.facing };
        gp.x = data.x; // pixels
        gp.y = data.y; // pixels
        gp.facing = (data.facing ?? Direction.Down) as Direction;

        console.log("[server] player:move -> update gamePlayers", {
          id: socket.id,
          before,
          after: { x: gp.x, y: gp.y, facing: gp.facing },
        });
      }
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
      const bomb = createBomb(id, x, y, 1, { id: bombId }); // default range 1 for now, can be modified later with powerups

      bombs.set(bombId, bomb);

      // Tell all clients to render the new bomb
      io.to(GAME_ROOM).emit("player:placeBomb", { id, bombId, x, y });

      // Schedule explosion
      setTimeout(
        () => explodeBomb(io, bombs, gamePlayers, bombId, GAME_ROOM),
        3000
      );
    });

    // Lobby player movement
    socket.on(
      "lobby:player:move",
      (data: {
        id: string;
        x: number;
        y: number;
        facing: Direction;
        velocity: { x: number; y: number };
      }) => {
        const player = lobbyPlayers.get(socket.id);
        if (player && data.id === socket.id) {
          player.x = data.x;
          player.y = data.y;
          player.facing = data.facing;
          player.velocity = data.velocity;

          // Broadcast to other lobby players
          socket.to(LOBBY_ROOM).emit("lobby:player:move", {
            id: socket.id,
            x: data.x,
            y: data.y,
            facing: data.facing,
            velocity: data.velocity,
          });
        }
      }
    );

    // Lobby bomb handling
    socket.on(
      "lobby:bomb:place",
      (data: { id: string; bombId: string; x: number; y: number }) => {
        if (socket.id !== data.id) {
          console.warn(
            `[lobby:bomb:place] socket ID mismatch: ${socket.id} vs ${data.id}`
          );
          return;
        }

        // Broadcast bomb placement to all lobby players
        socket.to(LOBBY_ROOM).emit("lobby:bomb:place", {
          id: data.id,
          bombId: data.bombId,
          x: data.x,
          y: data.y,
          ownerId: socket.id,
        });

        // Schedule explosion after 3 seconds
        setTimeout(() => {
          io.to(LOBBY_ROOM).emit("lobby:bomb:explode", { bombId: data.bombId });

          // Remove bomb after explosion animation
          setTimeout(() => {
            io.to(LOBBY_ROOM).emit("lobby:bomb:remove", {
              bombId: data.bombId,
            });
          }, 800);
        }, 3000);
      }
    );

    socket.on("disconnect", () => {
      detachSocket(socket.id);
      gamePlayers.delete(socket.id);

      // for the front end to remove the player element from game
      socket.to(GAME_ROOM).emit("player:leave", { id: socket.id });

      // Remove from lobby players and notify others
      if (lobbyPlayers.has(socket.id)) {
        const player = lobbyPlayers.get(socket.id);
        if (player) {
          usedLobbySkins.delete(player.skin); // Free up the skin for others to use
        }
        lobbyPlayers.delete(socket.id);
        socket.to(LOBBY_ROOM).emit("lobby:player:leave", { id: socket.id });
      } else if (lobbyPlayers.size <= 0) {
        chatService.clear(); // clear chat if no lobby players remain
      }

      const removeResult = lobbyService.remove(socket.id);
      playersStore.delete(socket.data.username);

      const gameActive = lobbyService.isGameActive();
      const playerCount = lobbyService.count();

      if (gameActive) {
        const msg = chatService.addMessage(
          "System",
          `${socket.data.username} has left the game`
        );
        io.to(LOBBY_ROOM).emit("chat", msg);
      } else {
        const msg = chatService.addMessage(
          "System",
          `${socket.data.username} has left the lobby`
        );
        io.to(LOBBY_ROOM).emit("chat", msg);
      }

      if (lobbyService.isGameActive() && gamePlayers.size === 1) {
        const [winnerId, winner] = Array.from(gamePlayers.entries())[0];
        io.to(GAME_ROOM).emit("game:winner", {
          id: winnerId,
          username: winner.username,
          skin: winner.skin,
        });

        lobbyService.endGame();
        io.to(LOBBY_ROOM).emit("game:end");
        io.to(PUBLIC_ROOM).emit("game:end");

        socket.leave(GAME_ROOM);
        socket.leave(LOBBY_ROOM);
        gamePlayers.delete(winnerId);
      } else {
        if (gameActive && playerCount === 0) {
          const endResult = lobbyService.endGame();
          io.to(LOBBY_ROOM).emit("game:end");
          io.to(PUBLIC_ROOM).emit("game:end");
          broadcastActivePlayers(); // Update active players display after game ends
        if (endResult.promotedPlayers?.length) {
            endResult.promotedPlayers.forEach((playerId) => {
              io.to(playerId).emit("lobby:promoted");

              // Spawn the promoted player in lobby game area
              const promotedSocket = Array.from(
                io.sockets.sockets.values()
              ).find((s) => s.id === playerId);
              if (
                promotedSocket &&
                promotedSocket.data.username &&
                !lobbyPlayers.has(playerId)
              ) {
                const spawnData = spawnLobbyPlayer(
                  playerId,
                  promotedSocket.data.username
                );

                // Send existing lobby players to the promoted player
                for (const [existingPlayerId, player] of lobbyPlayers) {
                  if (existingPlayerId !== playerId) {
                    promotedSocket.emit("lobby:player:join", {
                      id: player.id,
                      username: player.username,
                      skin: player.skin,
                      x: player.x,
                      y: player.y,
                      facing: player.facing,
                    });
                  }
                }

                // Send the promoted player's data to themselves
                promotedSocket.emit("lobby:player:join", {
                  id: playerId,
                  username: promotedSocket.data.username,
                  skin: spawnData.skin,
                  x: spawnData.x,
                  y: spawnData.y,
                  facing: Direction.Down,
                });

                // Notify all other lobby players about the promoted player
                promotedSocket.to(LOBBY_ROOM).emit("lobby:player:join", {
                  id: playerId,
                  username: promotedSocket.data.username,
                  skin: spawnData.skin,
                  x: spawnData.x,
                  y: spawnData.y,
                  facing: Direction.Down,
                });
              }
            });
          }
        }
      }

      if (removeResult.promotedPlayer) {
        io.to(removeResult.promotedPlayer).emit("lobby:promoted");

        // Spawn the promoted player in lobby game area
        const promotedSocket = Array.from(io.sockets.sockets.values()).find(
          (s) => s.id === removeResult.promotedPlayer
        );
        if (
          promotedSocket &&
          promotedSocket.data.username &&
          !lobbyPlayers.has(removeResult.promotedPlayer)
        ) {
          const spawnData = spawnLobbyPlayer(
            removeResult.promotedPlayer,
            promotedSocket.data.username
          );

          // Send existing lobby players to the promoted player
          for (const [playerId, player] of lobbyPlayers) {
            if (playerId !== removeResult.promotedPlayer) {
              promotedSocket.emit("lobby:player:join", {
                id: player.id,
                username: player.username,
                skin: player.skin,
                x: player.x,
                y: player.y,
                facing: player.facing,
              });
            }
          }

          // Send the promoted player's data to themselves
          promotedSocket.emit("lobby:player:join", {
            id: removeResult.promotedPlayer,
            username: promotedSocket.data.username,
            skin: spawnData.skin,
            x: spawnData.x,
            y: spawnData.y,
            facing: Direction.Down,
          });

          // Notify all other lobby players about the promoted player
          promotedSocket.to(LOBBY_ROOM).emit("lobby:player:join", {
            id: removeResult.promotedPlayer,
            username: promotedSocket.data.username,
            skin: spawnData.skin,
            x: spawnData.x,
            y: spawnData.y,
            facing: Direction.Down,
          });
        }
      }

      broadcastCounter();
      broadcastWaitingList();
      broadcastActivePlayers();
      checkTimerConditions();
    });
  });
}
