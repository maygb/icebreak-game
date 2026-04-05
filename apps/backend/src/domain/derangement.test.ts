import { describe, expect, it } from "vitest";
import { buildDerangement } from "./derangement.js";

describe("buildDerangement", () => {
  it("throws when there are fewer than 2 players", () => {
    expect(() =>
      buildDerangement([
        { id: "a", name: "Ana", emoji: "😀", isConnected: true, score: 0, hits: 0, misses: 0, timeouts: 0, joinedAt: "" }
      ])
    ).toThrowError("At least two players are required to build assignments.");
  });

  it("assigns each player to another player's answer", () => {
    const players = [
      { id: "a", name: "Ana", emoji: "😀", isConnected: true, score: 0, hits: 0, misses: 0, timeouts: 0, joinedAt: "" },
      { id: "b", name: "Bia", emoji: "😎", isConnected: true, score: 0, hits: 0, misses: 0, timeouts: 0, joinedAt: "" },
      { id: "c", name: "Caio", emoji: "🚀", isConnected: true, score: 0, hits: 0, misses: 0, timeouts: 0, joinedAt: "" }
    ];

    const assignments = buildDerangement(players);

    expect(assignments).toHaveLength(3);
    expect(assignments.every((item) => item.guessingPlayerId !== item.answerOwnerId)).toBe(true);
    expect(new Set(assignments.map((item) => item.answerOwnerId)).size).toBe(3);
  });
});
