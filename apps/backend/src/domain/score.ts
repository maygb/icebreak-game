export interface ScoreResult {
  result: "hit" | "miss" | "timeout";
  pointsDelta: number;
}

export function calculateScore(
  guessedPlayerId: string | null,
  actualPlayerId: string
): ScoreResult {
  if (!guessedPlayerId) {
    return { result: "timeout", pointsDelta: 0 };
  }

  if (guessedPlayerId === actualPlayerId) {
    return { result: "hit", pointsDelta: 10 };
  }

  return { result: "miss", pointsDelta: -5 };
}
