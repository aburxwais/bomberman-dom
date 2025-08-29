// src/sockets/middleware/auth.ts
import type { Server } from "socket.io";
import type { ClientToServerEvents, InterServerEvents, ServerToClientEvents, SocketData } from "../types";

export function attachAuthMiddleware(io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>) {
    io.use((socket, next) => {
        const username = String(socket.handshake.auth?.username || "").trim();
        if (!username) {
            socket.disconnect();
            socket.emit("auth:error", "Missing username");
            return next(new Error("missing username"));
        }
        socket.data.username = username;
        return next();
    });
}
