import type { RoomPlayer } from "./types.js";

export interface AssignmentResult {
  guessingPlayerId: string;
  answerOwnerId: string;
}

export function buildDerangement(players: RoomPlayer[]): AssignmentResult[] {
  if (players.length < 2) {
    throw new Error("At least two players are required to build assignments.");
  }

  const sorted = [...players].sort((a, b) => a.id.localeCompare(b.id));

  return sorted.map((player, index) => {
    const answerOwner = sorted[(index + 1) % sorted.length];

    return {
      guessingPlayerId: player.id,
      answerOwnerId: answerOwner.id
    };
  });
}
