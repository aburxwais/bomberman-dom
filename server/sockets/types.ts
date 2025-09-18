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
  "player:placeBomb": (p: { id: string; bombId: string; x: number; y: number; range: number; detonator?: boolean }) => void;
  "bomb:explode": (p: { bombId: string }) => void;   // tells all clients this bomb exploded
  "bomb:remove": (p: { bombId: string }) => void;    // tells clients to clean up after animation
  "tile:destroy": (p: { x: number; y: number }) => void; // tells clients to destroy a tile at x,y
  "player:hit": (p: { id: string; by: {bombId: string; ownerId: string }; lives: number }) => void; // tells clients a player was hit by a bomb
  "game:kill": (p: {killerId: string; killerSkin: string; victimId: string; victimSkin: string; isElimination: boolean /* true if final life */ }) => void; // tells clients a player killed another player, cause i wanna do a kill feed, also allows us to do stats later
  "player:respawn": (p: { id: string; x: number; y: number; facing: Direction; lives: number }) => void; // tells clients a player has respawned
  "player:eliminated": (p: { id: string }) => void; // tells clients a player has been eliminated
  "game:winner": (p: { id: string; username: string; skin: Skin }) => void; // tells clients who won the game, not handled yet but adding it for convenience
  "player:powerup": (p: { id: string; type: string }) => void; // tells clients a player picked up a powerup
  "player:powerupConsume": (p: { id: string; type: string; activeUntil?: number }) => void; // tells clients that a player has consumed their powerup (so fix client state)
  "bomb:update": (p: { bombId: string; allowedPassPlayers: string[] }) => void; // so owners and normal players can stop passing through their own bombs after a short time
  "powerup:spawn": (p: { id: string; type: string; x: number; y: number }) => void; // tells clients to spawn a powerup at x,y
  "powerup:despawn": (p: { id: string }) => void; // tells clients to remove a powerup (picked up or maybe despawn after some time in future)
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
  "player:placeBomb": (p: { id: string; bombId: string; x: number; y: number; range: number; }) => void;
  

}

// export interface InterServerEvents {} //might need it later
export interface SocketData { username: string; }

// Convenience typed Socket alias
export type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, SocketData>;
export type TypedSocketServer = Server<ClientToServerEvents, ServerToClientEvents, SocketData>;
