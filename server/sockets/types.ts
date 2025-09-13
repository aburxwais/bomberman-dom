import type { Server, Socket } from "socket.io";
import { Direction } from "src/game/types";
import type { Skin } from "src/shared/skins";

export type LobbyCounter = { count: number; waitingCount: number };
export type ChatMsg = { id: string; from: string; text: string; at: number };
export type WaitingListUpdate = { waitingPlayers: string[]; position?: number };

export type PlayerSnapshot = {
  id: string;
  username: string;
  skin: Skin,
  x: number;
  y: number;
  facing: Direction
};

export interface ServerToClientEvents {
  "auth:ok": (p: { youId: string; nick: string; status: 'active' | 'waiting'; position?: number }) => void;
  "auth:error": (message: string) => void;
  "lobby:counter": (p: LobbyCounter) => void;
  "lobby:waiting-list": (p: WaitingListUpdate) => void;
  "lobby:promoted": () => void;
  "lobby:timer": (p: { timeLeft: number; isActive: boolean }) => void;
  "game:start": () => void;
  "game:end": () => void;

  // from HEAD
  "chat": (p: ChatMsg) => void;

  // from feature
  "game:init": (p: { players: PlayerSnapshot[] }) => void;
  "player:move": (p: {
    id: string;
    x: number;
    y: number;
    vx?: number;
    vy?: number;
    facing?: number;
    skin?: string;
  }) => void;
  "player:placeBomb": (p: { id: string; bombId: string; x: number; y: number }) => void;
  "bomb:explode": (p: { bombId: string }) => void;   // tells all clients this bomb exploded
  "bomb:remove": (p: { bombId: string }) => void;    // tells clients to clean up after animation
  "tile:destroy": (p: { x: number; y: number }) => void; // tells clients to destroy a tile at x,y
}

export interface ClientToServerEvents {
  // from HEAD
  "chat": (text: string) => void;

  // from feature
  "lobby:chat": (text: string) => void;
  "player:move": (p: {
    x: number;
    y: number;
    vx?: number;
    vy?: number;
    facing?: number;
    skin?: string;
  }) => void;
  "player:placeBomb": (p: { id: string; bombId: string; x: number; y: number }) => void;
  

}

// export interface InterServerEvents {} //might need it later
export interface SocketData { username: string; }

// Convenience typed Socket alias
export type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, SocketData>;
export type TypedSocketServer = Server<ClientToServerEvents, ServerToClientEvents, SocketData>;
