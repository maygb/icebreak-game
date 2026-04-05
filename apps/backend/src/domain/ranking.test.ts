import { describe, expect, it } from "vitest";
import { buildRanking } from "./ranking.js";

const FACE = String.fromCodePoint(0x1f600);

describe("buildRanking", () => {
  it("orders by score, then hits, then misses, then alphabetical name", () => {
    const ranking = buildRanking([
      {
        id: "p3",
        name: "Carla",
        emoji: FACE,
        isConnected: true,
        score: 20,
        hits: 2,
        misses: 2,
        timeouts: 0,
        joinedAt: ""
      },
      {
        id: "p1",
        name: "Ana",
        emoji: FACE,
        isConnected: true,
        score: 25,
        hits: 1,
        misses: 5,
        timeouts: 0,
        joinedAt: ""
      },
      {
        id: "p2",
        name: "Bia",
        emoji: FACE,
        isConnected: true,
        score: 20,
        hits: 3,
        misses: 3,
        timeouts: 0,
        joinedAt: ""
      },
      {
        id: "p4",
        name: "Bruno",
        emoji: FACE,
        isConnected: true,
        score: 20,
        hits: 2,
        misses: 2,
        timeouts: 0,
        joinedAt: ""
      }
    ]);

    expect(ranking.map((entry) => entry.name)).toEqual(["Ana", "Bia", "Bruno", "Carla"]);
  });
});
