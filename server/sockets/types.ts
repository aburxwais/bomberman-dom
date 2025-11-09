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
  "lobby:skinChange": (p: { id: string; skin: Skin }) => void;

  "game:start": () => void;
  "game:end": () => void;
  "game:timer": (p: { timeLeft: number; isActive: boolean }) => void;
  "game:init": (p: { players: PlayerSnapshot[] }) => void;
  "game:kill": (p: {
    killerId: string;
    killerSkin: string;
    victimId: string;
    victimSkin: string;
    isElimination: boolean;
  }) => void;
  "game:winner": (p: { id: string; username: string; skin: Skin }) => void;
  "game:map": (p: { cells: number[] }) => void;

  "chat": (p: ChatMsg) => void;

  "player:placeBomb": (p: {
    id: string;
    bombId: string;
    x: number;
    y: number;
    range: number;
    detonator?: boolean;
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
  }) => void;
  "player:respawn": (p: {
    id: string;
    x: number;
    y: number;
    facing: Direction;
    lives: number;
  }) => void;
  "player:eliminated": (p: { id: string }) => void;
  "player:leave": (p: { id: string }) => void;

  "player:powerup": (p: { id: string; type: string }) => void;
  "player:powerupConsume": (p: {
    id: string;
    type: string;
    activeUntil?: number;
  }) => void;
  "player:skinChange": (p: {id: string, skin: Skin }) => void;
  "bomb:explode": (p: { bombId: string }) => void;
  "bomb:remove": (p: { bombId: string }) => void;
  "bomb:update": (p: { bombId: string; allowedPassPlayers: string[] }) => void;

  "tile:destroy": (p: { x: number; y: number }) => void;
  "tile:spawn": (p: { x: number; y: number }) => void;
  "walls:spawn": (p: { tiles: { x: number; y: number }[] }) => void;

  "powerup:spawn": (p: {
    id: string;
    type: string;
    x: number;
    y: number;
  }) => void;
  "powerup:despawn": (p: { id: string }) => void;
  "nuke:countdown": (p: { triggeredBy: string; username: string; countdown: number }) => void;
  "nuke:activated": (p: object) => void;
}

export interface ClientToServerEvents {
  "chat": (text: string) => void;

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
    range: number;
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
  "player:skinChange": (p: {id: string, skin: Skin }) => void;
  "lobby:bomb:place": (p: {
    id: string;
    bombId: string;
    x: number;
    y: number;
  }) => void;
  "lobby:skinChange": (p: { id: string; skin: Skin }) => void;
}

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
