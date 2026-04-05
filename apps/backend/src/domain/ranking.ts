import type { RankingEntry, RoomPlayer } from "./types.js";

export function buildRanking(players: RoomPlayer[]): RankingEntry[] {
  return [...players]
    .map((player) => ({
      playerId: player.id,
      name: player.name,
      emoji: player.emoji,
      score: player.score,
      hits: player.hits,
      misses: player.misses,
      timeouts: player.timeouts
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.hits !== a.hits) return b.hits - a.hits;
      if (a.misses !== b.misses) return a.misses - b.misses;
      return a.name.localeCompare(b.name);
    });
}

