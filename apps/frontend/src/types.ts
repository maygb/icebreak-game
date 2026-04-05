export interface RoomPlayer {
  id: string;
  name: string;
  emoji: string;
  isConnected: boolean;
  score: number;
  hits: number;
  misses: number;
  timeouts: number;
  joinedAt: string;
}

export interface GuessOption {
  id: string;
  name: string;
  emoji: string;
}

export interface GuessAssignment {
  guessingPlayerId: string;
  answerOwnerId: string;
  answerText: string;
  options: GuessOption[];
  expiresAt: string;
}

export interface RankingEntry {
  playerId: string;
  name: string;
  emoji: string;
  score: number;
  hits: number;
  misses: number;
  timeouts: number;
}

export interface RoomQuestion {
  id: string;
  text: string;
  order: number;
}

export interface RoomState {
  id: string;
  code: string;
  hostPlayerId: string;
  status: "lobby" | "in_progress" | "finished";
  phase: "lobby" | "answering" | "guessing" | "results" | "finished";
  currentQuestionIndex: number;
  guessingSeconds: number;
  players: RoomPlayer[];
  questions: RoomQuestion[];
  createdAt: string;
  currentQuestion: RoomQuestion | null;
  progress: {
    answersSubmitted: number;
    guessesSubmitted: number;
    totalPlayers: number;
  };
  ranking: RankingEntry[];
  roundSummary: {
    questionId: string;
    questionText: string;
    entries: Array<{
      playerId: string;
      playerName: string;
      playerEmoji: string;
      roundPointsDelta: number;
      answerBonus: number;
      guessPointsDelta: number;
      guessedPlayerId: string | null;
      guessedPlayerName: string | null;
      actualPlayerId: string | null;
      actualPlayerName: string | null;
      guessResult: "hit" | "miss" | "timeout" | "pending";
    }>;
  } | null;
  hasSubmittedAnswer: boolean;
  currentAssignment: GuessAssignment | null;
  currentGuess: {
    playerId: string;
    guessedPlayerId: string | null;
    actualPlayerId: string;
    result: "hit" | "miss" | "timeout";
    pointsDelta: number;
    submittedAt: string;
  } | null;
}

export interface CreatedRoom {
  id: string;
  code: string;
  hostPlayerId: string;
}

export interface JoinedByCode {
  roomId: string;
  code: string;
  player: {
    id: string;
    name: string;
    emoji: string;
  };
}

