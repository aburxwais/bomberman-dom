// src/sockets/middleware/auth.ts
import type { TypedSocketServer } from "../types";

export function attachAuthMiddleware(io: TypedSocketServer) {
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
