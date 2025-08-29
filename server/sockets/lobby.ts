// src/sockets/lobby.ts
import type {
    ChatMsg,
    TypedSocket,
    TypedSocketServer,
} from "./types";
import { lobbyService } from "../services/lobbyService";
import { chatService } from "../services/chatService";
import { playersStore } from "../api/userApi";


export function registerLobby(io: TypedSocketServer) {
    const LOBBY_ROOM = "lobby";
    const MAXIMUM_LOBBY_USERS = 4;

    function broadcastCounter() {
        io.to(LOBBY_ROOM).emit("lobby:counter", { count: lobbyService.count() });
        console.log("[io] lobby count:", lobbyService.count());
    }

    io.on("connection", (socket: TypedSocket) => {

        if (lobbyService.count() >= MAXIMUM_LOBBY_USERS) {
            console.log(`[io] lobby full, rejecting connection: ${socket.id}`);
            socket.emit("auth:error", "Lobby is full. Maximum 4 players allowed.");
            socket.disconnect(true);
            return;
        }

        // Join lobby
        socket.join(LOBBY_ROOM);
        lobbyService.add(socket.id);

        // Acknowledge auth
        socket.emit("auth:ok", { youId: socket.id, nick: socket.data.username });

        // Counter update
        broadcastCounter();

        // Chat from this socket
        socket.on("lobby:chat", (text) => {
            let msg: ChatMsg;
            if (text === `${socket.data.username} has joined the lobby`) {
                msg = chatService.makeChat('System', text);
            } else {
                msg = chatService.makeChat(socket.data.username, text);
            }
            io.to(LOBBY_ROOM).emit("lobby:chat", msg);
            chatService.push(msg);
        });

        // Cleanup
        socket.on("disconnect", () => {
            lobbyService.remove(socket.id);
            console.log(playersStore);

            playersStore.delete(socket.data.username);
            console.log("[io] disconnected:", socket.id, "user:", socket.data.username);
            broadcastCounter();
        });
    });
}
