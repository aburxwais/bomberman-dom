import type {
    ChatMsg,
    TypedSocketServer,
    WaitingListUpdate,
} from "./types";
import { lobbyService } from "../services/lobbyService";
import { chatService } from "../services/chatService";
import { playersStore } from "../api/userApi";


export function registerLobby(io: TypedSocketServer) {
    const LOBBY_ROOM = "lobby";
    const PUBLIC_ROOM = "public"; // For landing page viewers

    // Timer state
    let gameTimer: NodeJS.Timeout | null = null;
    let timeLeft = 0;
    let timerActive = false;

    function broadcastCounter() {
        const counterData = {
            count: lobbyService.count(),
            waitingCount: lobbyService.waitingCount()
        };
        io.to(LOBBY_ROOM).emit("lobby:counter", counterData);
        io.to(PUBLIC_ROOM).emit("lobby:counter", counterData); // Also broadcast to public viewers
    }

    function broadcastWaitingList() {
        const waitingUpdate: WaitingListUpdate = {
            waitingPlayers: lobbyService.getWaitingMembers()
        };
        io.to(LOBBY_ROOM).emit("lobby:waiting-list", waitingUpdate);
        io.to(PUBLIC_ROOM).emit("lobby:waiting-list", waitingUpdate); // Also broadcast to public viewers
    }

    function broadcastTimer() {
        io.to(LOBBY_ROOM).emit("lobby:timer", { timeLeft, isActive: timerActive });
        io.to(PUBLIC_ROOM).emit("lobby:timer", { timeLeft, isActive: timerActive });
    }

    function startTimer(seconds: number) {
        if (gameTimer) {
            clearInterval(gameTimer);
        }

        timeLeft = seconds;
        timerActive = true;
        broadcastTimer();

        gameTimer = setInterval(() => {
            if (timeLeft <= 1) {
                clearInterval(gameTimer!);
                gameTimer = null;
                timerActive = false;
                timeLeft = 0;
                lobbyService.startGame();
                io.to(LOBBY_ROOM).emit("game:start");
                io.to(PUBLIC_ROOM).emit("game:start");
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

        // Don't start timer if game is active
        if (gameActive) {
            if (timerActive) {
                stopTimer();
            }
            return;
        }

        if (playerCount >= 4) {
            if (!timerActive || timeLeft > 10) {
                startTimer(10);
            }
        } else if (playerCount >= 2) {
            if (!timerActive) {
                startTimer(20);
            }
        } else {
            if (timerActive) {
                stopTimer();
            }
        }
    }

    io.on("connection", (socket) => {
        // All connections join public room for receiving updates
        socket.join(PUBLIC_ROOM);

        // Send initial data to all connections
        socket.emit("lobby:counter", {
            count: lobbyService.count(),
            waitingCount: lobbyService.waitingCount()
        });
        socket.emit("lobby:waiting-list", {
            waitingPlayers: lobbyService.getWaitingMembers()
        });
        socket.emit("lobby:timer", { timeLeft, isActive: timerActive });

        // Send initial game state
        if (lobbyService.isGameActive()) {
            socket.emit("game:start");
        }

        // If no auth data, they're just viewing (landing page)
        if (!socket.data.username) {
            return;
        }

        // Join lobby (either as active player or waiting)
        socket.join(LOBBY_ROOM);
        console.log("[DEBUG] Before adding player - current count:", lobbyService.count());
        const addResult = lobbyService.add(socket.id, socket.data.username);
        console.log("[DEBUG] After adding player - new count:", lobbyService.count(), "status:", addResult.status);

        // Acknowledge auth with status
        socket.emit("auth:ok", {
            youId: socket.id,
            nick: socket.data.username,
            status: addResult.status as 'active' | 'waiting',
            position: addResult.position || undefined
        });

        // Counter and waiting list updates
        broadcastCounter();
        broadcastWaitingList();

        checkTimerConditions();

        // Chat from this socket
        socket.on("chat", (text) => {
            let msg: ChatMsg;
            if (text === `${socket.data.username} has joined the lobby` ||
                text.includes(`${socket.data.username} joined the waiting list`) ||
                text === `${socket.data.username} has been promoted to the lobby`) {
                msg = chatService.makeChat('System', text);
            } else {
                msg = chatService.makeChat(socket.data.username, text);
            }
            io.to(LOBBY_ROOM).emit("chat", msg);
            chatService.push(msg);
        });

        // Cleanup
        socket.on("disconnect", () => {
            const removeResult = lobbyService.remove(socket.id);
            console.log(playersStore);

            playersStore.delete(socket.data.username);
            console.log("[io] disconnected:", socket.id, "user:", socket.data.username);



            // Check if game should end due to no active players
            const gameActive = lobbyService.isGameActive();
            const playerCount = lobbyService.count();

            if (gameActive) {
                const msg = chatService.addMessage('System', `${socket.data.username} has left the game`);
                io.to(LOBBY_ROOM).emit("chat", msg)
            } else {
                const msg = chatService.addMessage('System', `${socket.data.username} has left the lobby`);
                io.to(LOBBY_ROOM).emit("chat", msg)
            }

            if (gameActive && playerCount === 0) {
                console.log("[io] All players disconnected during game - ending game");
                const endResult = lobbyService.endGame();

                // Broadcast that game has ended
                io.to(LOBBY_ROOM).emit("game:end");
                io.to(PUBLIC_ROOM).emit("game:end");

                // Notify promoted players
                if (endResult.promotedPlayers && endResult.promotedPlayers.length > 0) {
                    endResult.promotedPlayers.forEach(playerId => {
                        io.to(playerId).emit("lobby:promoted");
                    });
                }
            }

            // If someone was promoted from waiting list, notify them
            if (removeResult.promotedPlayer) {
                io.to(removeResult.promotedPlayer).emit("lobby:promoted");
            }

            broadcastCounter();
            broadcastWaitingList();

            // Check timer conditions when player leaves (will now consider game state)
            checkTimerConditions();
        });
    });
}
