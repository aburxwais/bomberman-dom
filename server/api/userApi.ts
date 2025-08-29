import { Request, Response } from 'express';

interface Player {
    username: string;
    lives: number;
}

const players = new Map<string, Player>();

export const addUsernameHandler = (req: Request, res: Response) => {
    const { username } = req.body;

    console.log(username);
    

    if (!username || typeof username !== "string") {
        return res.status(400).json({ error: "Invalid username" });
    }

    if (players.has(username)) {
        return res.status(409).json({ error: "username already taken" });
    }

    const player: Player = {
        username,
        lives: 3,
    };

    players.set(username, player);

    res.status(201).json(player);
}

export const listPlayersHandler = (req: Request, res: Response) => {
  res.json([...players.values()]);
};