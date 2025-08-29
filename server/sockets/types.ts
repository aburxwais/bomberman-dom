import type { Socket } from "socket.io";

export type LobbyCounter = { count: number };
export type ChatMsg = { id: string; from: string; text: string; at: number };

export interface ServerToClientEvents {
    "auth:ok": (p: { youId: string; nick: string }) => void;
    "lobby:counter": (p: LobbyCounter) => void;
    "lobby:chat": (p: ChatMsg) => void;
    "auth:error": (message: string) => void;
}

export interface ClientToServerEvents {
    "lobby:chat": (text: string) => void;
}

export interface InterServerEvents {}
export interface SocketData { username: string; }

// Convenience typed Socket alias
export type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
