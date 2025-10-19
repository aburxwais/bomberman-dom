import { Server } from "socket.io";
import type {
  TypedSocket,
} from "./types";
import { attachAuthMiddleware } from "./middleware/auth";
import { registerLobby } from "./lobby";

export function setupSockets(httpServer: import("http").Server) {
  const HOSTING_IP = process.env.HOSTING_IP || "localhost";
  
  const io = new Server<TypedSocket>(httpServer, {
    cors: { 
      origin: [
        `http://${HOSTING_IP}:5173`,
        `http://${HOSTING_IP}:5174`,
        "http://localhost:5173",
        "http://localhost:5174"
      ], 
      credentials: true 
    },
  });

  attachAuthMiddleware(io);
  registerLobby(io);

  return io;
}