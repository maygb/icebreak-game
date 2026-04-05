export type RoomStatus = "lobby" | "in_progress" | "finished";
export type Phase = "lobby" | "answering" | "guessing" | "results" | "finished";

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

export interface RoomQuestion {
  id: string;
  text: string;
  order: number;
}

export interface AnswerSubmission {
  playerId: string;
  answerText: string;
  submittedAt: string;
}

export interface GuessAssignment {
  guessingPlayerId: string;
  answerOwnerId: string;
  answerText: string;
  options: Array<{ id: string; name: string; emoji: string }>;
  expiresAt: string;
}

export interface GuessSubmission {
  playerId: string;
  guessedPlayerId: string | null;
  actualPlayerId: string;
  result: "hit" | "miss" | "timeout";
  pointsDelta: number;
  submittedAt: string;
}

export interface QuestionRound {
  questionId: string;
  answers: Record<string, AnswerSubmission>;
  awardedBonuses: Record<string, number>;
  scoreAtRoundStart: Record<string, number>;
  assignments: Record<string, GuessAssignment>;
  guesses: Record<string, GuessSubmission>;
  startedAt: string;
}

export interface GameRoomState {
  id: string;
  code: string;
  hostPlayerId: string;
  status: RoomStatus;
  phase: Phase;
  currentQuestionIndex: number;
  guessingSeconds: number;
  players: RoomPlayer[];
  questions: RoomQuestion[];
  rounds: Record<string, QuestionRound>;
  createdAt: string;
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

export interface RoomView {
  id: string;
  code: string;
  hostPlayerId: string;
  status: RoomStatus;
  phase: Phase;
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
  currentGuess: GuessSubmission | null;
}

