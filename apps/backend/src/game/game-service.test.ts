import { describe, expect, it, vi } from "vitest";
import { GameService } from "./game-service.js";

const FACE = String.fromCodePoint(0x1f600);
const SUNGLASSES = String.fromCodePoint(0x1f60e);
const DOG = String.fromCodePoint(0x1f436);
const CAT = String.fromCodePoint(0x1f431);
const PANDA = String.fromCodePoint(0x1f43c);

describe("GameService", () => {
  it("creates a room with only host and no preloaded questions", () => {
    const service = new GameService();

    const created = service.createRoom("May", FACE);
    const room = service.getRoomById(created.id);

    expect(room.players).toHaveLength(1);
    expect(room.players[0]?.id).toBe(created.hostPlayerId);
    expect(room.players[0]?.name).toBe("May");
    expect(room.players[0]?.emoji).toBe(FACE);
    expect(room.questions).toHaveLength(0);
  });

  it("allows joining by code with emoji", () => {
    const service = new GameService();

    const created = service.createRoom("Host", SUNGLASSES);
    const room = service.getRoomById(created.id);

    const joined = service.joinRoomByCode(room.code, "Leo", DOG);

    expect(joined.roomId).toBe(room.id);
    expect(joined.player.name).toBe("Leo");
    expect(joined.player.emoji).toBe(DOG);
  });

  it("restricts lobby management actions to the host", () => {
    const service = new GameService();

    const created = service.createRoom("Host", FACE);
    const outsider = service.joinRoom(created.id, "Guest", CAT);

    expect(() => service.addQuestion(created.id, outsider.id, "Pergunta")).toThrowError(
      "Only the host can perform this action."
    );

    expect(() => service.startRoom(created.id, outsider.id)).toThrowError(
      "Only the host can perform this action."
    );
  });

  it("lets host add/remove questions before start and keeps order", () => {
    const service = new GameService();

    const created = service.createRoom("Host", FACE);
    const q1 = service.addQuestion(created.id, created.hostPlayerId, "Primeira");
    service.addQuestion(created.id, created.hostPlayerId, "Segunda");

    service.removeQuestion(created.id, created.hostPlayerId, q1.id);

    const room = service.getRoomById(created.id);
    expect(room.questions).toHaveLength(1);
    expect(room.questions[0]?.text).toBe("Segunda");
    expect(room.questions[0]?.order).toBe(1);
  });

  it("requires at least 3 players and 1 question to start", () => {
    const service = new GameService();

    const created = service.createRoom("Host", FACE);

    expect(() => service.startRoom(created.id, created.hostPlayerId)).toThrowError(
      "At least 3 players are required to start the room."
    );

    service.joinRoom(created.id, "A", DOG);
    service.joinRoom(created.id, "B", PANDA);

    expect(() => service.startRoom(created.id, created.hostPlayerId)).toThrowError(
      "At least 1 question is required to start the room."
    );

    service.addQuestion(created.id, created.hostPlayerId, "Qual foi sua maior gafe no trabalho?");

    expect(() => service.startRoom(created.id, created.hostPlayerId)).not.toThrow();
  });

  it("opens partial results after each round and finishes at the end", () => {
    const service = new GameService();

    const created = service.createRoom("Host", FACE);
    const p2 = service.joinRoom(created.id, "A", DOG);
    const p3 = service.joinRoom(created.id, "B", PANDA);

    service.addQuestion(created.id, created.hostPlayerId, "Pergunta 1?");
    service.addQuestion(created.id, created.hostPlayerId, "Pergunta 2?");
    service.startRoom(created.id, created.hostPlayerId);

    const players = service.getRoomById(created.id).players;
    for (const player of players) {
      service.submitAnswer(created.id, player.id, `R-${player.id}`);
    }
    for (const player of players) {
      service.submitGuess(created.id, player.id, null);
    }

    expect(service.getRoomById(created.id).phase).toBe("results");

    service.continueAfterResults(created.id, created.hostPlayerId);
    expect(service.getRoomById(created.id).phase).toBe("answering");

    const playersRound2 = service.getRoomById(created.id).players;
    for (const player of playersRound2) {
      service.submitAnswer(created.id, player.id, `R2-${player.id}`);
    }
    for (const player of playersRound2) {
      service.submitGuess(created.id, player.id, null);
    }

    const end = service.getRoomById(created.id);
    expect(end.phase).toBe("finished");
    expect(end.status).toBe("finished");

    expect(() => service.continueAfterResults(created.id, created.hostPlayerId)).toThrowError(
      'Room phase must be "results" but is "finished".'
    );

    expect(p2.name).toBe("A");
    expect(p3.name).toBe("B");
  });

  it("gives speed bonus points for fast correct guesses", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T10:00:00.000Z"));
    const service = new GameService();
    const created = service.createRoom("Host", FACE);
    const p2 = service.joinRoom(created.id, "A", DOG);
    const p3 = service.joinRoom(created.id, "B", PANDA);
    service.addQuestion(created.id, created.hostPlayerId, "Pergunta 1?");
    service.startRoom(created.id, created.hostPlayerId);

    service.submitAnswer(created.id, created.hostPlayerId, "R1");
    vi.advanceTimersByTime(1000);
    service.submitAnswer(created.id, p2.id, "R2");
    vi.advanceTimersByTime(2000);
    service.submitAnswer(created.id, p3.id, "R3");

    const roomAfterAnswers = service.getRoomById(created.id);
    const qid = roomAfterAnswers.questions[roomAfterAnswers.currentQuestionIndex]!.id;
    const round = roomAfterAnswers.rounds[qid]!;
    service.submitGuess(created.id, created.hostPlayerId, round.assignments[created.hostPlayerId]!.answerOwnerId); // +10 +15
    vi.advanceTimersByTime(5000);
    service.submitGuess(created.id, p2.id, round.assignments[p2.id]!.answerOwnerId); // +10 +10
    vi.advanceTimersByTime(5000);
    service.submitGuess(created.id, p3.id, round.assignments[p3.id]!.answerOwnerId); // +10 +5

    const room = service.getRoomById(created.id);
    const host = room.players.find((entry) => entry.id === created.hostPlayerId);
    const playerA = room.players.find((entry) => entry.id === p2.id);
    const playerB = room.players.find((entry) => entry.id === p3.id);

    expect(host?.score).toBe(25);
    expect(playerA?.score).toBe(20);
    expect(playerB?.score).toBe(15);

    vi.useRealTimers();
  });

  it("does not give bonus after guess timer expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T11:00:00.000Z"));

    const service = new GameService();
    const created = service.createRoom("Host", FACE);
    const p2 = service.joinRoom(created.id, "A", DOG);
    const p3 = service.joinRoom(created.id, "B", PANDA);
    service.addQuestion(created.id, created.hostPlayerId, "Pergunta?");
    service.startRoom(created.id, created.hostPlayerId);

    for (const player of service.getRoomById(created.id).players) {
      service.submitAnswer(created.id, player.id, `R-${player.id}`);
    }

    const room = service.getRoomById(created.id);
    const questionId = room.questions[room.currentQuestionIndex]!.id;
    const round = room.rounds[questionId]!;
    const target = round.assignments[p2.id]!.answerOwnerId;
    vi.advanceTimersByTime(16000);
    service.submitGuess(created.id, p2.id, target);
    service.submitGuess(created.id, created.hostPlayerId, null);
    service.submitGuess(created.id, p3.id, null);

    const final = service.getRoomById(created.id);
    const delayed = final.players.find((entry) => entry.id === p2.id);
    expect(delayed?.score).toBe(10);

    vi.useRealTimers();
  });

  it("applies score rule exactly: bonus + hit/miss/timeout", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00.000Z"));

    const service = new GameService();
    const created = service.createRoom("Host", FACE);
    const p2 = service.joinRoom(created.id, "A", DOG);
    const p3 = service.joinRoom(created.id, "B", PANDA);
    service.addQuestion(created.id, created.hostPlayerId, "Pergunta 1?");
    service.startRoom(created.id, created.hostPlayerId);

    service.submitAnswer(created.id, created.hostPlayerId, "R-host");
    vi.advanceTimersByTime(1000);
    service.submitAnswer(created.id, p2.id, "R-a");
    vi.advanceTimersByTime(2000);
    service.submitAnswer(created.id, p3.id, "R-b");

    const room = service.getRoomById(created.id);
    const questionId = room.questions[room.currentQuestionIndex]!.id;
    const round = room.rounds[questionId]!;

    const hostAssignment = round.assignments[created.hostPlayerId]!;
    const p2Assignment = round.assignments[p2.id]!;

    // host acerta (+10 + bonus 12)
    vi.advanceTimersByTime(3000);
    service.submitGuess(created.id, created.hostPlayerId, hostAssignment.answerOwnerId);

    // p2 erra (-5 + bonus 0)
    const wrongOption = p2Assignment.options.find((opt) => opt.id !== p2Assignment.answerOwnerId)!;
    service.submitGuess(created.id, p2.id, wrongOption.id);

    // p3 timeout (0 + bonus 0)
    service.submitGuess(created.id, p3.id, null);

    const final = service.getRoomById(created.id);
    const host = final.players.find((entry) => entry.id === created.hostPlayerId)!;
    const playerA = final.players.find((entry) => entry.id === p2.id)!;
    const playerB = final.players.find((entry) => entry.id === p3.id)!;

    expect(host.score).toBe(22); // 12 + 10
    expect(playerA.score).toBe(-5); // 0 - 5
    expect(playerB.score).toBe(0); // 0 + 0

    expect(host.hits).toBe(1);
    expect(playerA.misses).toBe(1);
    expect(playerB.timeouts).toBe(1);

    vi.useRealTimers();
  });

  it("allows host to restart match from final ranking", () => {
    const service = new GameService();
    const created = service.createRoom("Host", FACE);
    const p2 = service.joinRoom(created.id, "A", DOG);
    const p3 = service.joinRoom(created.id, "B", PANDA);
    service.addQuestion(created.id, created.hostPlayerId, "Pergunta 1?");
    service.startRoom(created.id, created.hostPlayerId);

    for (const player of service.getRoomById(created.id).players) {
      service.submitAnswer(created.id, player.id, `R-${player.id}`);
    }
    for (const player of service.getRoomById(created.id).players) {
      service.submitGuess(created.id, player.id, null);
    }

    const finished = service.getRoomById(created.id);
    expect(finished.phase).toBe("finished");

    expect(() => service.restartRoom(created.id, p2.id)).toThrowError(
      "Only the host can perform this action."
    );

    const restarted = service.restartRoom(created.id, created.hostPlayerId);
    expect(restarted.phase).toBe("lobby");
    expect(restarted.status).toBe("lobby");
    expect(restarted.currentQuestionIndex).toBe(0);
    expect(Object.keys(restarted.rounds)).toHaveLength(0);
    expect(restarted.players.every((player) => player.score === 0)).toBe(true);
    expect(restarted.players.map((player) => player.name)).toEqual(["Host", "A", "B"]);
  });
});
