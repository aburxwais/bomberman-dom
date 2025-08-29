import { Request, Response } from "express";

interface Player { username: string; lives: number; }
export const playersStore = new Map<string, Player>(); // <--- exported

export const addUsernameHandler = (req: Request, res: Response) => {
    const { username } = req.body;

    if (!username || typeof username !== "string" || username.trim() === "" || username.trim().length > 15) {
        return res.status(400).json({ error: "Invalid username" });
    }
    if (playersStore.has(username)) {
        return res.status(409).json({ error: "username already taken" });
    }
    const player: Player = { username, lives: 3 };
    playersStore.set(username, player);
    res.status(201).json(player);
};

export const listPlayersHandler = (_req: Request, res: Response) => {
    res.json([...playersStore.values()]);
};
