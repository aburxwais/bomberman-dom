import type { Server, Socket } from "socket.io";

export type LobbyCounter = { count: number; waitingCount: number };
export type ChatMsg = { id: string; from: string; text: string; at: number };
export type WaitingListUpdate = { waitingPlayers: string[]; position?: number };

export interface ServerToClientEvents {
    "auth:ok": (p: { youId: string; nick: string; status: 'active' | 'waiting'; position?: number }) => void;
    "auth:error": (message: string) => void;
    "lobby:counter": (p: LobbyCounter) => void;
    "lobby:chat": (p: ChatMsg) => void;
    "lobby:waiting-list": (p: WaitingListUpdate) => void;
    "lobby:promoted": () => void;
    "lobby:timer": (p: { timeLeft: number; isActive: boolean }) => void;
    "game:start": () => void;
    "game:end": () => void;
}

export interface ClientToServerEvents {
    "lobby:chat": (text: string) => void;
}

// export interface InterServerEvents {} //might need it later
export interface SocketData { username: string; }

// Convenience typed Socket alias
export type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, SocketData>;
export type TypedSocketServer = Server<ClientToServerEvents, ServerToClientEvents, SocketData>;

