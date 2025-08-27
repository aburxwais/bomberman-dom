import express from "express";
import cors from "cors";
import { addUsernameHandler, listPlayersHandler } from './api/userApi';

const app = express();
const port: number = 8080;

app.use(express.json());

app.use(
    cors(
        {
            origin: 'http://localhost:5173',
            methods: ['GET', 'POST'],
            allowedHeaders: ['Content-Type'],
            credentials: false,
        }
    )
)

app.post('/nickname', addUsernameHandler);

app.get('/waitinglist', listPlayersHandler);

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`)
})

