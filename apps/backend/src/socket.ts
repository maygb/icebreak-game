import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { GameService } from "./game/game-service.js";

export function attachSocket(server: HttpServer, gameService: GameService, allowedOrigins: string[]) {
  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    socket.on("room:subscribe", ({ roomId }: { roomId: string }) => {
      socket.join(roomId);
      socket.emit("room:updated", { roomId });
    });

    socket.on("room:disconnect-player", ({ roomId, playerId }) => {
      gameService.setPlayerConnection(roomId, playerId, false);
      io.to(roomId).emit("room:updated", { roomId });
    });
  });

  return io;
}
