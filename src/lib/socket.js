// src/lib/socket.ts
import { io } from "socket.io-client";
let s = null;
export function getSocket() {
    if (!s) {
        s = io("http://localhost:8080", {
            autoConnect: false,
            transports: ["websocket"],
        });
        s.on("connect", () => console.log("[ws] connected:", s.id));
        s.on("disconnect", (reason) => console.log("[ws] disconnected:", reason));
        s.on("connect_error", (e) => console.error("[ws] connect_error:", e.message));
    }
    return s;
}
