import { z } from "zod";

const emojiRegex = /^\p{Extended_Pictographic}(\uFE0F)?$/u;

export const createRoomSchema = z.object({
  hostName: z.string().trim().min(1).max(40),
  hostEmoji: z
    .string()
    .trim()
    .min(1)
    .max(4)
    .refine((value) => emojiRegex.test(value), "Choose a single emoji for profile.")
});

export const joinRoomSchema = z.object({
  name: z.string().trim().min(1).max(40),
  emoji: z
    .string()
    .trim()
    .min(1)
    .max(4)
    .refine((value) => emojiRegex.test(value), "Choose a single emoji for profile.")
});

export const hostActionSchema = z.object({
  hostPlayerId: z.string().min(1)
});

export const createRoomQuestionSchema = z.object({
  hostPlayerId: z.string().min(1),
  text: z.string().trim().min(1).max(160)
});

export const submitAnswerSchema = z.object({
  playerId: z.string().min(1),
  answerText: z.string().trim().min(1).max(100)
});

export const submitGuessSchema = z.object({
  playerId: z.string().min(1),
  guessedPlayerId: z.string().min(1).nullable()
});

