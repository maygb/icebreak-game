import { describe, expect, it } from "vitest";
import { calculateScore } from "./score.js";

describe("calculateScore", () => {
  it("returns +10 for a correct guess", () => {
    expect(calculateScore("p1", "p1")).toEqual({ result: "hit", pointsDelta: 10 });
  });

  it("returns -5 for an incorrect guess", () => {
    expect(calculateScore("p1", "p2")).toEqual({ result: "miss", pointsDelta: -5 });
  });

  it("returns 0 when time runs out", () => {
    expect(calculateScore(null, "p2")).toEqual({ result: "timeout", pointsDelta: 0 });
  });
});
