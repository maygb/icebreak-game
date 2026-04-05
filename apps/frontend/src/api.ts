import { io, Socket } from "socket.io-client";
import type { CreatedRoom, JoinedByCode, RoomState } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "/api";
const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ??
  (import.meta.env.DEV ? "http://localhost:3333" : API_URL.startsWith("/") ? window.location.origin : API_URL);

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: {
        "Content-Type": "application/json"
      },
      ...init
    });
  } catch {
    throw new Error("Nao foi possivel conectar ao servidor. Confirme se o backend esta rodando.");
  }

  const payload = (await response.json().catch(() => ({}))) as { data?: T; error?: string };

  if (!response.ok) {
    throw new Error(payload.error ?? "Request failed");
  }

  return payload.data as T;
}

export const api = {
  createRoom: (hostName: string, hostEmoji: string) =>
    request<CreatedRoom>("/rooms", {
      method: "POST",
      body: JSON.stringify({ hostName, hostEmoji })
    }),
  joinRoomByCode: (code: string, name: string, emoji: string) =>
    request<JoinedByCode>(`/rooms/code/${encodeURIComponent(code)}/join`, {
      method: "POST",
      body: JSON.stringify({ name, emoji })
    }),
  getRoomStatus: (roomId: string, viewerPlayerId?: string) =>
    request<RoomState>(
      `/rooms/${roomId}/status${
        viewerPlayerId ? `?viewerPlayerId=${encodeURIComponent(viewerPlayerId)}` : ""
      }`
    ),
  addQuestion: (roomId: string, hostPlayerId: string, text: string) =>
    request<{ id: string; text: string; order: number }>(`/rooms/${roomId}/questions`, {
      method: "POST",
      body: JSON.stringify({ hostPlayerId, text })
    }),
  removeQuestion: (roomId: string, questionId: string, hostPlayerId: string) =>
    request<{ ok: true }>(`/rooms/${roomId}/questions/${questionId}`, {
      method: "DELETE",
      body: JSON.stringify({ hostPlayerId })
    }),
  startRoom: (roomId: string, hostPlayerId: string) =>
    request<RoomState>(`/rooms/${roomId}/start`, {
      method: "POST",
      body: JSON.stringify({ hostPlayerId })
    }),
  continueAfterResults: (roomId: string, hostPlayerId: string) =>
    request<RoomState>(`/rooms/${roomId}/results/next`, {
      method: "POST",
      body: JSON.stringify({ hostPlayerId })
    }),
  restartRoom: (roomId: string, hostPlayerId: string) =>
    request<RoomState>(`/rooms/${roomId}/restart`, {
      method: "POST",
      body: JSON.stringify({ hostPlayerId })
    }),
  submitAnswer: (roomId: string, playerId: string, answerText: string) =>
    request(`/rooms/${roomId}/questions/current/answers`, {
      method: "POST",
      body: JSON.stringify({ playerId, answerText })
    }),
  submitGuess: (roomId: string, playerId: string, guessedPlayerId: string | null) =>
    request(`/rooms/${roomId}/questions/current/guesses`, {
      method: "POST",
      body: JSON.stringify({ playerId, guessedPlayerId })
    }),
  triggerTimeouts: (roomId: string) =>
    request(`/rooms/${roomId}/guesses/timeout`, {
      method: "POST"
    }),
  createSocket(): Socket {
    return io(SOCKET_URL, {
      transports: ["websocket"]
    });
  }
};
