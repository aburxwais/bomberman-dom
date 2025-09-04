// src/sockets/lobby.ts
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
        console.log("[io] lobby count:", lobbyService.count(), "waiting:", lobbyService.waitingCount());
    }

    function broadcastWaitingList() {
        const waitingUpdate: WaitingListUpdate = {
            waitingPlayers: lobbyService.getWaitingMembers()
        };
        io.to(LOBBY_ROOM).emit("lobby:waiting-list", waitingUpdate);
        io.to(PUBLIC_ROOM).emit("lobby:waiting-list", waitingUpdate); // Also broadcast to public viewers
    }

    function broadcastTimer() {
        console.log("[TIMER DEBUG] Broadcasting timer state:", { timeLeft, isActive: timerActive });
        io.to(LOBBY_ROOM).emit("lobby:timer", { timeLeft, isActive: timerActive });
        io.to(PUBLIC_ROOM).emit("lobby:timer", { timeLeft, isActive: timerActive });
    }

    function startTimer(seconds: number) {
        console.log("[TIMER DEBUG] Starting timer with", seconds, "seconds");
        if (gameTimer) {
            clearInterval(gameTimer);
        }
        
        timeLeft = seconds;
        timerActive = true;
        console.log("[TIMER DEBUG] Timer started - timeLeft:", timeLeft, "timerActive:", timerActive);
        broadcastTimer();
        
        gameTimer = setInterval(() => {
            timeLeft--;
            broadcastTimer();
            
            if (timeLeft <= 0) {
                clearInterval(gameTimer!);
                gameTimer = null;
                timerActive = false;
                // Start the game
                console.log("[io] Game starting! Marking game as active");
                lobbyService.startGame();
                io.to(LOBBY_ROOM).emit("game:start");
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
        console.log("[TIMER DEBUG] Checking timer conditions - Player count:", playerCount, "Game active:", gameActive, "Timer active:", timerActive, "Time left:", timeLeft);
        
        // Don't start timer if game is active
        if (gameActive) {
            console.log("[TIMER DEBUG] Game is active, not starting timer");
            if (timerActive) {
                console.log("[TIMER DEBUG] Stopping timer because game is active");
                stopTimer();
            }
            return;
        }
        
        if (playerCount >= 4) {
            // 4 players: start 10-second countdown
            console.log("[TIMER DEBUG] 4+ players detected, checking if timer needs to be adjusted");
            if (!timerActive || timeLeft > 10) {
                console.log("[TIMER DEBUG] Starting/adjusting 10-second timer");
                startTimer(10);
            }
        } else if (playerCount >= 2) {
            // 2-3 players: start 20-second countdown
            console.log("[TIMER DEBUG] 2-3 players detected, checking if timer needs to start");
            if (!timerActive) {
                console.log("[TIMER DEBUG] Starting 20-second timer");
                startTimer(20);
            }
        } else {
            // Less than 2 players: stop timer
            console.log("[TIMER DEBUG] Less than 2 players, stopping timer if active");
            if (timerActive) {
                console.log("[TIMER DEBUG] Stopping timer");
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
        
        // Check timer conditions when player joins
        console.log("[DEBUG] About to check timer conditions with count:", lobbyService.count());
        checkTimerConditions();

        // Chat from this socket
        socket.on("lobby:chat", (text) => {
            let msg: ChatMsg;
            if (text === `${socket.data.username} has joined the lobby` || 
                text.includes(`${socket.data.username} joined the waiting list`) ||
                text === `${socket.data.username} has been promoted to the lobby`) {
                msg = chatService.makeChat('System', text);
            } else {
                msg = chatService.makeChat(socket.data.username, text);
            }
            io.to(LOBBY_ROOM).emit("lobby:chat", msg);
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
            
            if (gameActive && playerCount === 0) {
                console.log("[io] All players disconnected during game - ending game");
                lobbyService.endGame();
                // Reset any remaining state if needed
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
