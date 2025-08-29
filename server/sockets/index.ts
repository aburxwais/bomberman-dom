import { Server } from "socket.io";
import type {
  TypedSocket,
} from "./types";
import { attachAuthMiddleware } from "./middleware/auth";
import { registerLobby } from "./lobby";

export function setupSockets(httpServer: import("http").Server) {
  const io = new Server<TypedSocket>(httpServer, {
    cors: { origin: ["http://localhost:5173"], credentials: true },
  });

  attachAuthMiddleware(io);
  registerLobby(io);

  return io;
}
