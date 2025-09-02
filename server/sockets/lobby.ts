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
        
        // If no auth data, they're just viewing (landing page)
        if (!socket.data.username) {
            return;
        }

        // Join lobby (either as active player or waiting)
        socket.join(LOBBY_ROOM);
        const addResult = lobbyService.add(socket.id, socket.data.username);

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
            
            // If someone was promoted from waiting list, notify them
            if (removeResult.promotedPlayer) {
                io.to(removeResult.promotedPlayer).emit("lobby:promoted");
            }
            
            broadcastCounter();
            broadcastWaitingList();
        });
    });
}
