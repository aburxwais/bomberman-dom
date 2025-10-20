// src/lib/socket.ts
import { io, Socket } from "socket.io-client";
import type { ServerToClientEvents, ClientToServerEvents } from "../../server/sockets/types";

let s: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

export function getSocket() {
  if (!s) {
    const HOSTING_IP = import.meta.env.VITE_HOSTING_IP || "localhost";
    s = io(`http://${HOSTING_IP}:8080`, {
      autoConnect: false,
      transports: ["websocket"],
    });
    s.on("connect", () => console.log("[ws] connected:", s!.id));
    s.on("disconnect", (reason) => console.log("[ws] disconnected:", reason));
    s.on("connect_error", (e) => console.error("[ws] connect_error:", e.message));
  } 
  return s;
}