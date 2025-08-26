import express from "express";
import { rootHandler } from './handlers';

const app = express();
const port: number = 8080;

app.get('/', rootHandler);

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`)
})

