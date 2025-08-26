import {Request, Response} from 'express';

export const rootHandler = (req: Request, res: Response) => {
    res.send('Hello Nigga!');
}