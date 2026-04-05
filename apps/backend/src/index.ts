import { createServer } from "node:http";
import cors from "cors";
import express from "express";
import { GameService } from "./game/game-service.js";
import { registerRoutes } from "./http/routes.js";
import { attachSocket } from "./socket.js";

const app = express();
const port = Number(process.env.PORT ?? 3333);
const allowedOrigins = (process.env.CLIENT_URLS ??
  process.env.CLIENT_URL ??
  "http://localhost:5173,http://localhost:5174")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    credentials: true,
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin not allowed by CORS."));
    }
  })
);
app.use(express.json());

const gameService = new GameService();

const server = createServer(app);
const io = attachSocket(server, gameService, allowedOrigins);
registerRoutes(app, gameService, (roomId) => {
  io.to(roomId).emit("room:updated", { roomId });
});

server.listen(port, () => {
  console.log(`Icebreak backend running on http://localhost:${port}`);
});

