// src/sockets/lobby.ts
import type { Server } from "socket.io";
import type {
    ClientToServerEvents,
    InterServerEvents,
    ServerToClientEvents,
    SocketData,
    TypedSocket,
} from "./types";
import { LobbyService } from "../services/lobbyService";


export function registerLobby(io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>) {
    const lobbyService = new LobbyService();
    const LOBBY_ROOM = "lobby";
    const MAXIMUM_LOBBY_USERS = 4;

    function broadcastCounter() {
        io.to(LOBBY_ROOM).emit("lobby:counter", { count: lobbyService.count() });
        // console.log("[io] lobby count:", lobbyService.count());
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
            const msg = lobbyService.makeChat(socket.data.username, text);
            io.to(LOBBY_ROOM).emit("lobby:chat", msg);
        });

        // Cleanup
        socket.on("disconnect", () => {
            lobbyService.remove(socket.id);
            broadcastCounter();
        });
    });
}
