import type { Server, Socket } from "socket.io";

export type LobbyCounter = { count: number };
export type ChatMsg = { id: string; from: string; text: string; at: number };

export interface ServerToClientEvents {
    "auth:ok": (p: { youId: string; nick: string }) => void;
    "auth:error": (message: string) => void;
    "lobby:counter": (p: LobbyCounter) => void;
    "lobby:chat": (p: ChatMsg) => void;
}

export interface ClientToServerEvents {
    "lobby:chat": (text: string) => void;
}

// export interface InterServerEvents {} //might need it later
export interface SocketData { username: string; }

// Convenience typed Socket alias
export type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, SocketData>;
export type TypedSocketServer = Server<ClientToServerEvents, ServerToClientEvents, SocketData>;

