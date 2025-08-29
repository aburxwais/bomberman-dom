import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from "./types";
import { attachAuthMiddleware } from "./middleware/auth";
import { registerLobby } from "./lobby";

export function setupSockets(httpServer: import("http").Server) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
    cors: { origin: ["http://localhost:5173"], credentials: true },
  });

  attachAuthMiddleware(io);
  registerLobby(io);

  return io;
}
