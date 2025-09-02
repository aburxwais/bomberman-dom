// src/server.ts
import express from "express";
import cors from "cors";
import http from "http";
import { setupSockets } from "./sockets";
import { addUsernameHandler, listPlayersHandler, playersStore } from "./api/userApi";
import { getChatHistory } from "./api/chatApi";
import { lobbyService } from "./services/lobbyService";

const app = express();
const server = http.createServer(app);

// HTTP middleware
app.use(express.json());
app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:5174"],
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"],
  credentials: false,
}));

// Lobby route protection middleware
app.get("/lobby", (req, res) => {
  const username = req.headers.username as string;
  
  if (!username) {
    return res.status(401).json({ error: "No username provided", redirect: "/" });
  }
  
  const socketId = lobbyService.getSocketIdByUsername(username);
  if (!socketId || !lobbyService.isActive(socketId)) {
    return res.status(403).json({ error: "Access denied - player not in active lobby", redirect: "/" });
  }
  
  // If active player, allow access (this is handled by frontend routing)
  res.status(200).json({ status: "authorized" });
});

// REST endpoints
app.post("/nickname", addUsernameHandler);
app.get("/waitinglist", listPlayersHandler);
app.get("/chat/history", getChatHistory);

app.post("/player-status", (req, res) => {
  const { username } = req.body;
  
  if (!username) {
    return res.status(400).json({ error: "Username required" });
  }
  
  // Find socket ID for username
  const socketId = lobbyService.getSocketIdByUsername(username);
  
  if (!socketId) {
    return res.json({ status: 'disconnected' });
  }
  
  const isActive = lobbyService.isActive(socketId);
  const isWaiting = lobbyService.isWaiting(socketId);
  
  if (isActive) {
    res.json({ status: 'active' });
  } else if (isWaiting) {
    res.json({ status: 'waiting' });
  } else {
    res.json({ status: 'disconnected' });
  }
});

// Socket.IO attach
const io = setupSockets(server);

// Optional: observe connections globally
io.on("connection", (socket) => {
  // auto-register if missing
  if (socket.data.username && !playersStore.has(socket.data.username)) {
    playersStore.set(socket.data.username, { username: socket.data.username, lives: 3 });
  }
  console.log("[io] connected:", socket.id, "user:", socket.data.username || "anonymous");
});

// Reset lobby state on server start
lobbyService.reset();

server.listen(8080, () => {
  console.log("HTTP+WS on http://localhost:8080");
});
