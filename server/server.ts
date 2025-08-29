// src/server.ts
import express from "express";
import cors from "cors";
import http from "http";
import { setupSockets } from "./sockets";
import { addUsernameHandler, listPlayersHandler, playersStore } from "./api/userApi";
import { getChatHistory } from "./api/chatApi";

const app = express();
const server = http.createServer(app);

// HTTP middleware
app.use(express.json());
app.use(cors({
  origin: "http://localhost:5173",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"],
  credentials: false,
}));

// REST endpoints
app.post("/nickname", addUsernameHandler);
app.get("/waitinglist", listPlayersHandler);
app.get("/chat/history", getChatHistory);

// Socket.IO attach
const io = setupSockets(server);

// Optional: observe connections globally
io.on("connection", (socket) => {
  // auto-register if missing
  if (!playersStore.has(socket.data.username)) {
    playersStore.set(socket.data.username, { username: socket.data.username, lives: 3 });
  }
  console.log("[io] connected:", socket.id, "user:", socket.data.username);
});

server.listen(8080, () => {
  console.log("HTTP+WS on http://localhost:8080");
});
