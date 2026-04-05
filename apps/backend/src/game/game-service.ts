import { buildDerangement } from "../domain/derangement.js";
import { buildRanking } from "../domain/ranking.js";
import { calculateScore } from "../domain/score.js";
import type {
  GameRoomState,
  GuessSubmission,
  Phase,
  QuestionRound,
  RankingEntry,
  RoomPlayer,
  RoomQuestion,
  RoomView
} from "../domain/types.js";
import { createId, createRoomCode } from "../lib/id.js";

export class GameService {
  private rooms = new Map<string, GameRoomState>();
  private static readonly ROUND_SECONDS = 15;

  createRoom(hostName: string, hostEmoji: string) {
    const normalizedHostName = hostName.trim();
    const hostPlayer: RoomPlayer = {
      id: createId("room_player"),
      name: normalizedHostName,
      emoji: hostEmoji.trim(),
      isConnected: true,
      score: 0,
      hits: 0,
      misses: 0,
      timeouts: 0,
      joinedAt: new Date().toISOString()
    };

    const room: GameRoomState = {
      id: createId("room"),
      code: createRoomCode(),
      hostPlayerId: hostPlayer.id,
      status: "lobby",
      phase: "lobby",
      currentQuestionIndex: 0,
      guessingSeconds: GameService.ROUND_SECONDS,
      players: [hostPlayer],
      questions: [],
      rounds: {},
      createdAt: new Date().toISOString()
    };

    this.rooms.set(room.id, room);
    return {
      id: room.id,
      code: room.code,
      hostPlayerId: hostPlayer.id
    };
  }

  listRooms() {
    return [...this.rooms.values()];
  }

  getRoomById(roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error("Room not found.");
    return room;
  }

  getRoomByCode(code: string) {
    const room = [...this.rooms.values()].find((entry) => entry.code === code.toUpperCase());
    if (!room) throw new Error("Room not found.");
    return room;
  }

  joinRoomByCode(code: string, playerName: string, emoji: string) {
    const room = this.getRoomByCode(code);
    const player = this.joinRoom(room.id, playerName, emoji);
    return {
      roomId: room.id,
      code: room.code,
      player
    };
  }

  joinRoom(roomId: string, playerName: string, emoji: string) {
    const room = this.getRoomById(roomId);
    if (room.status !== "lobby") {
      throw new Error("Players can only join before the round starts.");
    }

    const normalized = playerName.trim();
    const duplicate = room.players.find(
      (player) => player.name.toLowerCase() === normalized.toLowerCase()
    );
    if (duplicate) {
      throw new Error("This player name is already in the room.");
    }

    const player: RoomPlayer = {
      id: createId("room_player"),
      name: normalized,
      emoji: emoji.trim(),
      isConnected: true,
      score: 0,
      hits: 0,
      misses: 0,
      timeouts: 0,
      joinedAt: new Date().toISOString()
    };

    room.players.push(player);
    return player;
  }

  addQuestion(roomId: string, hostPlayerId: string, text: string): RoomQuestion {
    const room = this.getRoomById(roomId);
    this.assertHost(room, hostPlayerId);

    if (room.phase !== "lobby") {
      throw new Error("Questions can only be edited while room is in lobby.");
    }

    const question: RoomQuestion = {
      id: createId("question"),
      text: text.trim(),
      order: room.questions.length + 1
    };

    room.questions.push(question);
    return question;
  }

  removeQuestion(roomId: string, hostPlayerId: string, questionId: string) {
    const room = this.getRoomById(roomId);
    this.assertHost(room, hostPlayerId);

    if (room.phase !== "lobby") {
      throw new Error("Questions can only be edited while room is in lobby.");
    }

    const before = room.questions.length;
    room.questions = room.questions
      .filter((question) => question.id !== questionId)
      .map((question, index) => ({ ...question, order: index + 1 }));

    if (room.questions.length === before) {
      throw new Error("Question not found.");
    }

    return { ok: true as const };
  }

  setPlayerConnection(roomId: string, playerId: string, isConnected: boolean) {
    const room = this.getRoomById(roomId);
    const player = room.players.find((entry) => entry.id === playerId);
    if (!player) throw new Error("Player not found in room.");
    player.isConnected = isConnected;
    return room;
  }

  startRoom(roomId: string, hostPlayerId: string) {
    const room = this.getRoomById(roomId);
    this.assertHost(room, hostPlayerId);

    if (room.players.length < 3) {
      throw new Error("At least 3 players are required to start the room.");
    }
    if (room.questions.length === 0) {
      throw new Error("At least 1 question is required to start the room.");
    }

    room.status = "in_progress";
    room.phase = "answering";
    room.currentQuestionIndex = 0;

    room.players = room.players.map((player) => ({
      ...player,
      score: 0,
      hits: 0,
      misses: 0,
      timeouts: 0
    }));

    this.ensureQuestionRound(room);
    return room;
  }

  continueAfterResults(roomId: string, hostPlayerId: string) {
    const room = this.getRoomById(roomId);
    this.assertHost(room, hostPlayerId);
    this.assertPhase(room.phase, "results");

    room.currentQuestionIndex += 1;
    room.phase = "answering";
    this.ensureQuestionRound(room);
    return room;
  }

  restartRoom(roomId: string, hostPlayerId: string) {
    const room = this.getRoomById(roomId);
    this.assertHost(room, hostPlayerId);

    if (room.phase !== "finished") {
      throw new Error('Room phase must be "finished" to restart.');
    }

    room.status = "lobby";
    room.phase = "lobby";
    room.currentQuestionIndex = 0;
    room.rounds = {};
    room.players = room.players.map((player) => ({
      ...player,
      score: 0,
      hits: 0,
      misses: 0,
      timeouts: 0
    }));

    return room;
  }

  submitAnswer(roomId: string, playerId: string, answerText: string) {
    const room = this.getRoomById(roomId);
    this.assertPhase(room.phase, "answering");

    const question = this.getCurrentQuestion(roomId);
    const round = this.ensureQuestionRound(room);
    const trimmed = answerText.trim();

    if (!trimmed) {
      throw new Error("Answer cannot be empty.");
    }
    if (trimmed.length > 100) {
      throw new Error("Answer must be at most 100 characters.");
    }
    if (!room.players.some((player) => player.id === playerId)) {
      throw new Error("Player not found.");
    }
    if (round.answers[playerId]) {
      throw new Error("This player has already submitted an answer.");
    }
    round.answers[playerId] = {
      playerId,
      answerText: trimmed,
      submittedAt: new Date().toISOString()
    };

    if (Object.keys(round.answers).length === room.players.length) {
      this.openGuessingPhase(room.id, question.id);
    }

    return round.answers[playerId];
  }

  submitGuess(roomId: string, playerId: string, guessedPlayerId: string | null) {
    const room = this.getRoomById(roomId);
    this.assertPhase(room.phase, "guessing");

    const round = this.ensureQuestionRound(room);
    const assignment = round.assignments[playerId];

    if (!assignment) {
      throw new Error("Assignment not found for this player.");
    }
    if (round.guesses[playerId]) {
      throw new Error("This player has already submitted a guess.");
    }
    if (guessedPlayerId === playerId) {
      throw new Error("You cannot guess yourself.");
    }

    const score = calculateScore(guessedPlayerId, assignment.answerOwnerId);
    const guess: GuessSubmission = {
      playerId,
      guessedPlayerId,
      actualPlayerId: assignment.answerOwnerId,
      result: score.result,
      pointsDelta: score.pointsDelta,
      submittedAt: new Date().toISOString()
    };

    round.guesses[playerId] = guess;
    const player = room.players.find((entry) => entry.id === playerId);
    if (!player) throw new Error("Player not found.");

    const awardedBonus = score.result === "hit"
      ? this.calculateGuessBonus(assignment.expiresAt)
      : 0;
    round.awardedBonuses[playerId] = awardedBonus;
    player.score += score.pointsDelta + awardedBonus;
    if (score.result === "hit") player.hits += 1;
    if (score.result === "miss") player.misses += 1;
    if (score.result === "timeout") player.timeouts += 1;

    if (Object.keys(round.guesses).length === room.players.length) {
      this.finishOrOpenResults(room.id);
    }

    return guess;
  }

  forceTimeouts(roomId: string) {
    const room = this.getRoomById(roomId);
    if (room.phase !== "guessing") return room;

    const round = this.ensureQuestionRound(room);
    for (const player of room.players) {
      if (!round.guesses[player.id]) {
        this.submitGuess(roomId, player.id, null);
      }
    }

    return this.getRoomById(roomId);
  }

  getCurrentQuestion(roomId: string) {
    const room = this.getRoomById(roomId);
    const question = room.questions[room.currentQuestionIndex];
    if (!question) {
      throw new Error("No active question available.");
    }
    return question;
  }

  getRanking(roomId: string): RankingEntry[] {
    return buildRanking(this.getRoomById(roomId).players);
  }

  getRoomView(roomId: string, viewerPlayerId?: string): RoomView {
    const room = this.getRoomById(roomId);
    const question = room.questions[room.currentQuestionIndex] ?? null;
    const round = question ? room.rounds[question.id] : null;
    const roundSummary = question && round
      ? {
          questionId: question.id,
          questionText: question.text,
          entries: room.players.map((player) => {
            const guess = round.guesses[player.id];
            const guessedPlayer = guess?.guessedPlayerId
              ? room.players.find((entry) => entry.id === guess.guessedPlayerId) ?? null
              : null;
            const actualPlayer = guess
              ? room.players.find((entry) => entry.id === guess.actualPlayerId) ?? null
              : null;
            const answerBonus = round.awardedBonuses[player.id] ?? 0;
            const guessPointsDelta = guess?.pointsDelta ?? 0;
            return {
              playerId: player.id,
              playerName: player.name,
              playerEmoji: player.emoji,
              roundPointsDelta: player.score - (round.scoreAtRoundStart[player.id] ?? 0),
              answerBonus,
              guessPointsDelta,
              guessedPlayerId: guess?.guessedPlayerId ?? null,
              guessedPlayerName: guessedPlayer?.name ?? null,
              actualPlayerId: guess?.actualPlayerId ?? null,
              actualPlayerName: actualPlayer?.name ?? null,
              guessResult: guess?.result ?? "pending"
            };
          })
        }
      : null;

    return {
      id: room.id,
      code: room.code,
      hostPlayerId: room.hostPlayerId,
      status: room.status,
      phase: room.phase,
      currentQuestionIndex: room.currentQuestionIndex,
      guessingSeconds: room.guessingSeconds,
      players: room.players,
      questions: room.questions,
      createdAt: room.createdAt,
      currentQuestion: question,
      progress: {
        answersSubmitted: round ? Object.keys(round.answers).length : 0,
        guessesSubmitted: round ? Object.keys(round.guesses).length : 0,
        totalPlayers: room.players.length
      },
      ranking: buildRanking(room.players),
      roundSummary,
      hasSubmittedAnswer: !!(viewerPlayerId && question && round?.answers[viewerPlayerId]),
      currentAssignment: viewerPlayerId && question ? round?.assignments[viewerPlayerId] ?? null : null,
      currentGuess: viewerPlayerId && question ? round?.guesses[viewerPlayerId] ?? null : null
    };
  }

  private ensureQuestionRound(room: GameRoomState): QuestionRound {
    const question = room.questions[room.currentQuestionIndex];
    if (!question) {
      throw new Error("Question not found.");
    }

    if (!room.rounds[question.id]) {
      room.rounds[question.id] = {
        questionId: question.id,
        answers: {},
        awardedBonuses: {},
        scoreAtRoundStart: Object.fromEntries(room.players.map((player) => [player.id, player.score])),
        assignments: {},
        guesses: {},
        startedAt: new Date().toISOString()
      };
    }

    return room.rounds[question.id];
  }

  private openGuessingPhase(roomId: string, questionId: string) {
    const room = this.getRoomById(roomId);
    const round = room.rounds[questionId];
    const assignments = buildDerangement(room.players);
    const expiresAt = new Date(Date.now() + room.guessingSeconds * 1000).toISOString();

    for (const assignment of assignments) {
      const answer = round.answers[assignment.answerOwnerId];
      const guessingPlayer = room.players.find((player) => player.id === assignment.guessingPlayerId);
      if (!answer || !guessingPlayer) {
        throw new Error("Could not prepare guess assignments.");
      }

      round.assignments[assignment.guessingPlayerId] = {
        guessingPlayerId: assignment.guessingPlayerId,
        answerOwnerId: assignment.answerOwnerId,
        answerText: answer.answerText,
        expiresAt,
        options: room.players
          .filter((player) => player.id !== assignment.guessingPlayerId)
          .map((player) => ({
            id: player.id,
            name: player.name,
            emoji: player.emoji
          }))
      };
    }

    room.phase = "guessing";
  }

  private finishOrOpenResults(roomId: string) {
    const room = this.getRoomById(roomId);
    const nextIndex = room.currentQuestionIndex + 1;

    if (nextIndex >= room.questions.length) {
      room.phase = "finished";
      room.status = "finished";
      return room;
    }

    room.phase = "results";
    return room;
  }

  private assertPhase(actual: Phase, expected: Phase) {
    if (actual !== expected) {
      throw new Error(`Room phase must be "${expected}" but is "${actual}".`);
    }
  }

  private assertHost(room: GameRoomState, playerId: string) {
    if (room.hostPlayerId !== playerId) {
      throw new Error("Only the host can perform this action.");
    }
  }

  private calculateGuessBonus(expiresAt: string) {
    const remainingMs = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(remainingMs / 1000));
  }
}

