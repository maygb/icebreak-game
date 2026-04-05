import type { Express, Response } from "express";
import {
  createRoomQuestionSchema,
  createRoomSchema,
  hostActionSchema,
  joinRoomSchema,
  submitAnswerSchema,
  submitGuessSchema
} from "./schemas.js";
import { GameService } from "../game/game-service.js";

function respond<T>(res: Response, operation: () => T) {
  try {
    return res.json({ data: operation() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    return res.status(400).json({ error: message });
  }
}

export function registerRoutes(app: Express, gameService: GameService, onRoomChange?: (roomId: string) => void) {
  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.get("/rooms", (_req, res) => res.json({ data: gameService.listRooms() }));
  app.post("/rooms", (req, res) =>
    respond(res, () => {
      const body = createRoomSchema.parse(req.body);
      return gameService.createRoom(body.hostName, body.hostEmoji);
    })
  );

  app.get("/rooms/:roomId/status", (req, res) =>
    respond(res, () =>
      gameService.getRoomView(
        req.params.roomId,
        typeof req.query.viewerPlayerId === "string" ? req.query.viewerPlayerId : undefined
      )
    )
  );

  app.get("/rooms/code/:code", (req, res) =>
    respond(res, () => gameService.getRoomByCode(req.params.code))
  );

  app.post("/rooms/code/:code/join", (req, res) =>
    respond(res, () => {
      const body = joinRoomSchema.parse(req.body);
      const joined = gameService.joinRoomByCode(req.params.code, body.name, body.emoji);
      onRoomChange?.(joined.roomId);
      return joined;
    })
  );

  app.post("/rooms/:roomId/questions", (req, res) =>
    respond(res, () => {
      const body = createRoomQuestionSchema.parse(req.body);
      const question = gameService.addQuestion(req.params.roomId, body.hostPlayerId, body.text);
      onRoomChange?.(req.params.roomId);
      return question;
    })
  );

  app.delete("/rooms/:roomId/questions/:questionId", (req, res) =>
    respond(res, () => {
      const body = hostActionSchema.parse(req.body);
      const result = gameService.removeQuestion(req.params.roomId, body.hostPlayerId, req.params.questionId);
      onRoomChange?.(req.params.roomId);
      return result;
    })
  );

  app.post("/rooms/:roomId/start", (req, res) =>
    respond(res, () => {
      const body = hostActionSchema.parse(req.body);
      gameService.startRoom(req.params.roomId, body.hostPlayerId);
      onRoomChange?.(req.params.roomId);
      return gameService.getRoomView(req.params.roomId);
    })
  );

  app.post("/rooms/:roomId/results/next", (req, res) =>
    respond(res, () => {
      const body = hostActionSchema.parse(req.body);
      gameService.continueAfterResults(req.params.roomId, body.hostPlayerId);
      onRoomChange?.(req.params.roomId);
      return gameService.getRoomView(req.params.roomId, body.hostPlayerId);
    })
  );

  app.post("/rooms/:roomId/restart", (req, res) =>
    respond(res, () => {
      const body = hostActionSchema.parse(req.body);
      gameService.restartRoom(req.params.roomId, body.hostPlayerId);
      onRoomChange?.(req.params.roomId);
      return gameService.getRoomView(req.params.roomId, body.hostPlayerId);
    })
  );

  app.post("/rooms/:roomId/questions/current/answers", (req, res) =>
    respond(res, () => {
      const body = submitAnswerSchema.parse(req.body);
      const answer = gameService.submitAnswer(req.params.roomId, body.playerId, body.answerText);
      onRoomChange?.(req.params.roomId);
      return answer;
    })
  );

  app.post("/rooms/:roomId/questions/current/guesses", (req, res) =>
    respond(res, () => {
      const body = submitGuessSchema.parse(req.body);
      const guess = gameService.submitGuess(req.params.roomId, body.playerId, body.guessedPlayerId);
      onRoomChange?.(req.params.roomId);
      return guess;
    })
  );

  app.post("/rooms/:roomId/guesses/timeout", (req, res) =>
    respond(res, () => {
      const room = gameService.forceTimeouts(req.params.roomId);
      onRoomChange?.(req.params.roomId);
      return room;
    })
  );

  app.get("/rooms/:roomId/ranking", (req, res) =>
    respond(res, () => gameService.getRanking(req.params.roomId))
  );
}

