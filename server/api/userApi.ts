import { Request, Response } from "express";
import type { Skin } from "../../src/shared/skins";

export interface Player { 
    username: string; 
    lives: number; 
    socketId: string;
    inGame: boolean;
    skin: Skin,
    x: number;
    y: number;
    facing: number;
}
export const playersStore = new Map<string, Player>();
export const bySocketId = new Map<string, string>(); // socketId -> username


// helpers
export function ensurePlayerExists(username: string): Player {
    const player = playersStore.get(username);
    if (player) return player;

    const fresh: Player = {
        username,
        lives: 3,
        socketId: "",
        inGame: false,
        skin: "defaultRed", // any valid Skin as it will be overwritten on game init
        x: 0,
        y: 0,
        facing: 0,
}
    playersStore.set(username, fresh);
    return fresh;

};

export function attachSocket(username: string, socketId: string) {
    const player = ensurePlayerExists(username);

    // remove old index if exists
    if (player.socketId) bySocketId.delete(player.socketId);

    player.socketId = socketId;
    bySocketId.set(socketId, username);
}

export function detachSocket(socketId: string) {
    const username = bySocketId.get(socketId);
    if (!username) return;

    const player = playersStore.get(username);
    if (player) {
        player.socketId = "";
        player.inGame = false; // just in case
    }
    bySocketId.delete(socketId);
}

export function upsertPlayer(s: {
    id: string; username: string; skin: Skin; x: number; y: number; facing: number;
  }) {
    const p = ensurePlayerExists(s.username);
    // keep username as key, but set socketId index for quick lookup
    attachSocket(s.username, s.id);
    p.inGame = true;
    p.skin = s.skin;
    p.x = s.x;
    p.y = s.y;
    p.facing = s.facing;
  }

  // update player pose from socket id (which direction they are facing, x/y position)
  export function updatePoseFromSocket(socketId: string, x: number, y: number, facing?: number) {
    const username = bySocketId.get(socketId);
    if (!username) return;
    const p = playersStore.get(username);
    if (!p) return;
    p.x = x;
    p.y = y;
    if (typeof facing === "number") p.facing = facing;
  }
  
  export function removePlayer(username: string) {
    const p = playersStore.get(username);
    if (p?.socketId) bySocketId.delete(p.socketId);
    playersStore.delete(username);
  }

  export const addUsernameHandler = (req: Request, res: Response) => {
    const { username } = req.body;
  
    if (!username || typeof username !== "string" || username.trim() === "" || username.trim().length > 15) {
      return res.status(400).json({ error: "Invalid username" });
    }
    if (playersStore.has(username)) {
      return res.status(409).json({ error: "username already taken" });
    }
  
    const player = ensurePlayerExists(username); // creates with defaults (lives=3, etc.)
    playersStore.set(username, player);
    res.status(201).json(player);
  };
  

export const listPlayersHandler = (_req: Request, res: Response) => {
    res.json([...playersStore.values()]);
};