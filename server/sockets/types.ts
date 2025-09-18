import type { Server, Socket } from "socket.io";
import { Direction } from "src/game/types";
import type { Skin } from "src/shared/skins";

export type LobbyCounter = { count: number; waitingCount: number };
export type ChatMsg = { id: string; from: string; text: string; at: number };
export type WaitingListUpdate = { waitingPlayers: string[]; position?: number };
export type ActivePlayersUpdate = {
  players: { id: string; username: string; skin: Skin }[];
};

export type PlayerSnapshot = {
  id: string;
  username: string;
  skin: Skin;
  x: number;
  y: number;
  facing: Direction;
};

export interface ServerToClientEvents {
  "auth:ok": (p: {
    youId: string;
    nick: string;
    status: "active" | "waiting";
    position?: number;
  }) => void;
  "auth:error": (message: string) => void;

  "lobby:counter": (p: LobbyCounter) => void;
  "lobby:waiting-list": (p: WaitingListUpdate) => void;
  "lobby:active-players": (p: ActivePlayersUpdate) => void;
  "lobby:promoted": () => void;
  "lobby:timer": (p: { timeLeft: number; isActive: boolean }) => void;
  // Lobby game area events
  "lobby:player:join": (p: {
    id: string;
    username: string;
    skin: Skin;
    x: number;
    y: number;
    facing: Direction;
  }) => void;
  "lobby:player:move": (p: {
    id: string;
    x: number;
    y: number;
    facing: Direction;
    velocity: { x: number; y: number };
  }) => void;
  "lobby:player:leave": (p: { id: string }) => void;
  "lobby:bomb:place": (p: {
    id: string;
    bombId: string;
    x: number;
    y: number;
    ownerId: string;
  }) => void;
  "lobby:bomb:explode": (p: { bombId: string }) => void;
  "lobby:bomb:remove": (p: { bombId: string }) => void;

  "game:start": () => void;
  "game:end": () => void;
  "game:timer": (p: { timeLeft: number; isActive: boolean }) => void;
  "game:kill": (p: {
    killerId: string;
    killerSkin: string;
    victimId: string;
    victimSkin: string;
    isElimination: boolean /* true if final life */;
  }) => void; // tells clients a player killed another player, cause i wanna do a kill feed, also allows us to do stats later
  "game:winner": (p: { id: string; username: string; skin: Skin }) => void; // tells clients who won the game, not handled yet but adding it for convenience


  // from HEAD
  chat: (p: ChatMsg) => void;

  // from feature
  "bomb:explode": (p: { bombId: string }) => void; // tells all clients this bomb exploded
  "bomb:remove": (p: { bombId: string }) => void; // tells clients to clean up after animation

  "tile:destroy": (p: { x: number; y: number }) => void; // tells clients to destroy a tile at x,y

  "game:init": (p: { players: PlayerSnapshot[] }) => void;

  "player:placeBomb": (p: {
    id: string;
    bombId: string;
    x: number;
    y: number;
  }) => void;
  "player:move": (p: {
    id: string;
    x: number;
    y: number;
    vx?: number;
    vy?: number;
    facing?: number;
    skin?: string;
  }) => void;
  "player:hit": (p: {
    id: string;
    by: { bombId: string; ownerId: string };
    lives: number;
  }) => void; // tells clients a player was hit by a bomb
  "player:respawn": (p: {
    id: string;
    x: number;
    y: number;
    facing: Direction;
    lives: number;
  }) => void; // tells clients a player has respawned
  "player:eliminated": (p: { id: string }) => void; // tells clients a player has been eliminated
  "player:leave": (p: { id: string }) => void; // tells clients a player has left the game
}

export interface ClientToServerEvents {
  // from HEAD
  chat: (text: string) => void;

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
  "player:placeBomb": (p: {
    id: string;
    bombId: string;
    x: number;
    y: number;
  }) => void;

  // Lobby game area client events
  "lobby:request:spawn": () => void;
  "lobby:player:move": (p: {
    id: string;
    x: number;
    y: number;
    facing: Direction;
    velocity: { x: number; y: number };
  }) => void;
  "lobby:bomb:place": (p: {
    id: string;
    bombId: string;
    x: number;
    y: number;
  }) => void;
}

// export interface InterServerEvents {} //might need it later
export interface SocketData {
  username: string;
}

// Convenience typed Socket alias
export type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData
>;
export type TypedSocketServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData
>;
