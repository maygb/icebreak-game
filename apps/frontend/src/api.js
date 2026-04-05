import { io } from "socket.io-client";
const API_URL = import.meta.env.VITE_API_URL ?? "/api";
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ??
    (import.meta.env.DEV ? "http://localhost:3333" : API_URL.startsWith("/") ? window.location.origin : API_URL);
async function request(path, init) {
    let response;
    try {
        response = await fetch(`${API_URL}${path}`, {
            headers: {
                "Content-Type": "application/json"
            },
            ...init
        });
    }
    catch {
        throw new Error("Nao foi possivel conectar ao servidor. Confirme se o backend esta rodando.");
    }
    const payload = (await response.json().catch(() => ({})));
    if (!response.ok) {
        throw new Error(payload.error ?? "Request failed");
    }
    return payload.data;
}
export const api = {
    createRoom: (hostName, hostEmoji) => request("/rooms", {
        method: "POST",
        body: JSON.stringify({ hostName, hostEmoji })
    }),
    joinRoomByCode: (code, name, emoji) => request(`/rooms/code/${encodeURIComponent(code)}/join`, {
        method: "POST",
        body: JSON.stringify({ name, emoji })
    }),
    getRoomStatus: (roomId, viewerPlayerId) => request(`/rooms/${roomId}/status${viewerPlayerId ? `?viewerPlayerId=${encodeURIComponent(viewerPlayerId)}` : ""}`),
    addQuestion: (roomId, hostPlayerId, text) => request(`/rooms/${roomId}/questions`, {
        method: "POST",
        body: JSON.stringify({ hostPlayerId, text })
    }),
    removeQuestion: (roomId, questionId, hostPlayerId) => request(`/rooms/${roomId}/questions/${questionId}`, {
        method: "DELETE",
        body: JSON.stringify({ hostPlayerId })
    }),
    startRoom: (roomId, hostPlayerId) => request(`/rooms/${roomId}/start`, {
        method: "POST",
        body: JSON.stringify({ hostPlayerId })
    }),
    continueAfterResults: (roomId, hostPlayerId) => request(`/rooms/${roomId}/results/next`, {
        method: "POST",
        body: JSON.stringify({ hostPlayerId })
    }),
    restartRoom: (roomId, hostPlayerId) => request(`/rooms/${roomId}/restart`, {
        method: "POST",
        body: JSON.stringify({ hostPlayerId })
    }),
    submitAnswer: (roomId, playerId, answerText) => request(`/rooms/${roomId}/questions/current/answers`, {
        method: "POST",
        body: JSON.stringify({ playerId, answerText })
    }),
    submitGuess: (roomId, playerId, guessedPlayerId) => request(`/rooms/${roomId}/questions/current/guesses`, {
        method: "POST",
        body: JSON.stringify({ playerId, guessedPlayerId })
    }),
    triggerTimeouts: (roomId) => request(`/rooms/${roomId}/guesses/timeout`, {
        method: "POST"
    }),
    createSocket() {
        return io(SOCKET_URL, {
            transports: ["websocket"]
        });
    }
};
