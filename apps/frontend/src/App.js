import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
const SESSION_KEY = "icebreak_session";
const EMOJI_OPTIONS = [
    String.fromCodePoint(0x1f575),
    String.fromCodePoint(0x1f600),
    String.fromCodePoint(0x1f60e),
    String.fromCodePoint(0x1f973),
    String.fromCodePoint(0x1f642),
    String.fromCodePoint(0x1f609),
    String.fromCodePoint(0x1f92a),
    String.fromCodePoint(0x1f436),
    String.fromCodePoint(0x1f431),
    String.fromCodePoint(0x1f98a),
    String.fromCodePoint(0x1f43c),
    String.fromCodePoint(0x1f981),
    String.fromCodePoint(0x1f42f),
    String.fromCodePoint(0x1f437),
    String.fromCodePoint(0x1f428)
];
const QUESTION_SUGGESTIONS = [
    "Qual foi a maior vergonha que voce passou na infancia?",
    "Qual mania sua daria um meme interno no time?",
    "Qual talento inutil voce tem e se orgulha secretamente?",
    "Qual foi sua pior gafe em uma reuniao online?",
    "Se seu cafe da manha tivesse trilha sonora, qual musica seria?",
    "Qual desculpa mais criativa voce ja usou para fugir de um compromisso?",
    "Qual foi o apelido mais engracado que ja te deram?",
    "Qual foi seu momento mais fui com confianca e deu errado?",
    "Qual superpoder totalmente bobo voce escolheria para o trabalho?",
    "Qual foi a compra impulsiva mais aleatoria que ja fez?",
    "Que frase voce fala tanto que ja virou bordao?",
    "Se seu humor de segunda-feira fosse um filme, qual seria?"
];
export function App() {
    const [screen, setScreen] = useState("home");
    const [room, setRoom] = useState(null);
    const [currentPlayerId, setCurrentPlayerId] = useState("");
    const [hostName, setHostName] = useState("");
    const [hostEmoji, setHostEmoji] = useState(EMOJI_OPTIONS[0]);
    const [joinCode, setJoinCode] = useState("");
    const [joinName, setJoinName] = useState("");
    const [joinEmoji, setJoinEmoji] = useState(EMOJI_OPTIONS[1]);
    const [newQuestion, setNewQuestion] = useState("");
    const [answerText, setAnswerText] = useState("");
    const [guessPlayerId, setGuessPlayerId] = useState("");
    const [feedback, setFeedback] = useState("");
    const [loading, setLoading] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const currentPlayer = room?.players.find((player) => player.id === currentPlayerId) ?? null;
    const isHost = !!room && currentPlayerId === room.hostPlayerId;
    const assignment = room?.currentAssignment ?? null;
    const playerGuess = room?.currentGuess ?? null;
    useEffect(() => {
        void restoreSession();
    }, []);
    useEffect(() => {
        if (!room || !currentPlayerId)
            return;
        saveSession(room.id, currentPlayerId);
    }, [room?.id, currentPlayerId]);
    useEffect(() => {
        if (!room)
            return;
        const socket = api.createSocket();
        socket.emit("room:subscribe", { roomId: room.id });
        socket.on("room:updated", () => {
            void api
                .getRoomStatus(room.id, currentPlayerId || undefined)
                .then((nextRoom) => setRoom(nextRoom))
                .catch(() => undefined);
        });
        return () => {
            socket.disconnect();
        };
    }, [room?.id, currentPlayerId]);
    useEffect(() => {
        if (!room || room.phase !== "guessing" || !assignment)
            return;
        setNow(Date.now());
        const timer = window.setInterval(() => {
            setNow(Date.now());
            if (new Date(assignment.expiresAt).getTime() <= Date.now()) {
                window.clearInterval(timer);
                void handleTimeout();
            }
        }, 1000);
        return () => window.clearInterval(timer);
    }, [room, assignment]);
    useEffect(() => {
        if (room && room.phase !== "lobby") {
            setFeedback("");
        }
    }, [room?.phase]);
    const timeLeftSeconds = useMemo(() => {
        if (!assignment)
            return 0;
        return Math.max(0, Math.ceil((new Date(assignment.expiresAt).getTime() - now) / 1000));
    }, [assignment, now]);
    const ringRadius = 42;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const guessTotalSeconds = room?.guessingSeconds ?? 15;
    const ringProgress = assignment ? Math.min(1, Math.max(0, timeLeftSeconds / guessTotalSeconds)) : 0;
    const ringOffset = ringCircumference * (1 - ringProgress);
    async function restoreSession() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            if (!raw)
                return;
            const parsed = JSON.parse(raw);
            if (!parsed.roomId || !parsed.playerId)
                return;
            const status = await api.getRoomStatus(parsed.roomId, parsed.playerId);
            setCurrentPlayerId(parsed.playerId);
            setRoom(status);
            setScreen("room");
        }
        catch {
            localStorage.removeItem(SESSION_KEY);
        }
    }
    function saveSession(roomId, playerId) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ roomId, playerId }));
    }
    async function handleCreateRoom() {
        if (!hostName.trim())
            return;
        setLoading(true);
        try {
            const created = await api.createRoom(hostName, hostEmoji);
            const status = await api.getRoomStatus(created.id, created.hostPlayerId);
            setCurrentPlayerId(created.hostPlayerId);
            setRoom(status);
            setScreen("room");
            setFeedback(`Sala ${status.code} criada. Agora adicione perguntas.`);
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao criar sala.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleJoinByCode() {
        if (!joinCode.trim() || !joinName.trim())
            return;
        setLoading(true);
        try {
            const joined = await api.joinRoomByCode(joinCode.toUpperCase(), joinName, joinEmoji);
            const status = await api.getRoomStatus(joined.roomId, joined.player.id);
            setCurrentPlayerId(joined.player.id);
            setRoom(status);
            setScreen("room");
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao entrar na sala.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleAddQuestion(text) {
        if (!room || !isHost || !text.trim())
            return;
        setLoading(true);
        try {
            await api.addQuestion(room.id, currentPlayerId, text);
            setNewQuestion("");
            setRoom(await api.getRoomStatus(room.id, currentPlayerId));
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao adicionar pergunta.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleDeleteQuestion(questionId) {
        if (!room || !isHost)
            return;
        setLoading(true);
        try {
            await api.removeQuestion(room.id, questionId, currentPlayerId);
            setRoom(await api.getRoomStatus(room.id, currentPlayerId));
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao apagar pergunta.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleStartRoom() {
        if (!room || !isHost)
            return;
        setLoading(true);
        try {
            setRoom(await api.startRoom(room.id, currentPlayerId));
            setFeedback("Jogo iniciado.");
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao iniciar jogo.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleContinueAfterResults() {
        if (!room || !isHost)
            return;
        setLoading(true);
        try {
            setRoom(await api.continueAfterResults(room.id, currentPlayerId));
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao avancar rodada.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleRestartRoom() {
        if (!room || !isHost)
            return;
        setLoading(true);
        try {
            setRoom(await api.restartRoom(room.id, currentPlayerId));
            setFeedback("Nova partida iniciada");
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao reiniciar partida.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleSubmitAnswer() {
        if (!room || !currentPlayerId || !answerText.trim())
            return;
        setLoading(true);
        try {
            await api.submitAnswer(room.id, currentPlayerId, answerText);
            setAnswerText("");
            setRoom(await api.getRoomStatus(room.id, currentPlayerId));
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao enviar resposta.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleSubmitGuess() {
        if (!room || !currentPlayerId)
            return;
        setLoading(true);
        try {
            await api.submitGuess(room.id, currentPlayerId, guessPlayerId || null);
            setGuessPlayerId("");
            setRoom(await api.getRoomStatus(room.id, currentPlayerId));
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao enviar palpite.");
        }
        finally {
            setLoading(false);
        }
    }
    async function handleTimeout() {
        if (!room)
            return;
        try {
            await api.triggerTimeouts(room.id);
            setRoom(await api.getRoomStatus(room.id, currentPlayerId));
        }
        catch (error) {
            setFeedback(error instanceof Error ? error.message : "Falha ao aplicar timeout.");
        }
    }
    const showTopBar = !!room && !["results", "finished"].includes(room.phase);
    return (_jsxs("main", { className: "game-shell", children: [feedback && (!room || room.phase === "lobby") ? _jsx("div", { className: "toast", children: feedback }) : null, screen === "home" ? (_jsxs("section", { className: "screen home-screen", children: [_jsx("h1", { children: `De quem é essa? ${String.fromCodePoint(0x1f575)}` }), _jsxs("article", { className: "rules-card", children: [_jsx("h3", { children: "Como jogar" }), _jsxs("ul", { children: [_jsx("li", { children: "O host cria a sala, define as perguntas e inicia a partida" }), _jsx("li", { children: "Cada jogador entra com codigo da sala" }), _jsx("li", { children: "Em cada rodada, todo mundo responde uma pergunta" }), _jsx("li", { children: "Depois, cada pessoa tenta adivinhar quem escreveu uma resposta anonima" })] }), _jsx("h3", { children: "Pontuacao" }), _jsxs("ul", { children: [_jsx("li", { children: "Acertou o autor: +10 pontos" }), _jsx("li", { children: "Errou o palpite: -5 pontos" }), _jsx("li", { children: "Sem resposta no tempo: 0 pontos" }), _jsx("li", { children: "Quem responde mais rapido ganha pontos bonus" })] })] }), _jsxs("div", { className: "actions-row", children: [_jsx("button", { onClick: () => setScreen("host"), children: "Sou host" }), _jsx("button", { className: "ghost", onClick: () => setScreen("join"), children: "Entrar com codigo" })] })] })) : null, screen === "host" ? (_jsxs("section", { className: "screen setup-screen", children: [_jsx("h2", { children: "Criar Sala" }), _jsxs("label", { children: ["Seu nome (host)", _jsx("input", { value: hostName, onChange: (event) => setHostName(event.target.value), placeholder: "Nome" })] }), _jsxs("label", { children: ["Emoji do perfil", _jsx(EmojiPicker, { selected: hostEmoji, onSelect: setHostEmoji })] }), _jsx("p", { className: "meta", children: "Tempo de rodada fixo em 15 segundos." }), _jsxs("div", { className: "actions-row", children: [_jsx("button", { onClick: () => void handleCreateRoom(), disabled: loading, children: "Criar sala" }), _jsx("button", { className: "ghost", onClick: () => setScreen("home"), children: "Voltar" })] })] })) : null, screen === "join" ? (_jsxs("section", { className: "screen setup-screen", children: [_jsx("h2", { children: "Entrar na Sala" }), _jsxs("label", { children: ["Codigo da sala", _jsx("input", { value: joinCode, onChange: (event) => setJoinCode(event.target.value.toUpperCase()), placeholder: "Codigo da sala", maxLength: 6 })] }), _jsxs("label", { children: ["Seu nome", _jsx("input", { value: joinName, onChange: (event) => setJoinName(event.target.value), placeholder: "Nome" })] }), _jsxs("label", { children: ["Emoji do perfil", _jsx(EmojiPicker, { selected: joinEmoji, onSelect: setJoinEmoji })] }), _jsxs("div", { className: "actions-row", children: [_jsx("button", { onClick: () => void handleJoinByCode(), disabled: loading, children: "Entrar" }), _jsx("button", { className: "ghost", onClick: () => setScreen("home"), children: "Voltar" })] })] })) : null, screen === "room" && room ? (_jsxs("section", { className: "screen room-screen", children: [showTopBar ? (_jsxs("header", { className: "room-topbar", children: [_jsxs("div", { children: [_jsx("p", { className: "meta", children: "Sala" }), _jsx("strong", { children: room.code })] }), currentPlayer ? (_jsxs("div", { className: "player-pill", children: [_jsx("span", { children: currentPlayer.emoji }), _jsx("strong", { children: currentPlayer.name }), isHost ? _jsx("small", { children: "Host" }) : null] })) : null] })) : null, room.phase === "lobby" ? (_jsxs("div", { className: "grid-2", children: [_jsxs("article", { className: "card", children: [_jsx("h3", { children: "Sala de espera" }), _jsxs("p", { className: "meta", children: ["Pessoas na sala: ", room.players.length, ". Sao necessarios pelo menos 3 jogadores para iniciar."] }), _jsx("div", { className: "list", children: room.players.map((player) => (_jsxs("div", { className: "line", children: [_jsxs("span", { children: [player.emoji, " ", player.name] }), _jsx("small", { children: player.id === room.hostPlayerId ? "Host" : "Jogador" })] }, player.id))) })] }), _jsxs("article", { className: "card", children: [_jsxs("h3", { children: ["Perguntas (", room.questions.length, ")"] }), isHost ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "inline-input", children: [_jsx("input", { value: newQuestion, onChange: (event) => setNewQuestion(event.target.value), placeholder: "Digite uma pergunta" }), _jsx("button", { onClick: () => void handleAddQuestion(newQuestion), disabled: loading, children: "Adicionar" })] }), _jsx("p", { className: "meta", children: "Sugestoes rapidas" }), _jsx("div", { className: "suggestions", children: QUESTION_SUGGESTIONS.map((question) => (_jsxs("button", { className: "chip", onClick: () => void handleAddQuestion(question), children: ["+ ", question] }, question))) })] })) : (_jsx("p", { className: "meta", children: "Apenas o host pode cadastrar perguntas." })), _jsx("div", { className: "list", children: room.questions.map((question) => (_jsxs("div", { className: "line", children: [_jsxs("span", { children: [question.order, ". ", question.text] }), isHost ? (_jsx("button", { className: "danger", onClick: () => void handleDeleteQuestion(question.id), children: "Apagar" })) : null] }, question.id))) }), isHost ? (_jsx("button", { className: "start", onClick: () => void handleStartRoom(), disabled: loading || room.questions.length === 0 || room.players.length < 3, children: "Iniciar jogo" })) : (_jsx("p", { className: "meta", children: "Aguardando o host iniciar..." }))] })] })) : null, room.phase === "answering" ? (_jsxs("article", { className: "card phase-card", children: [_jsx("h3", { children: "Pergunta da rodada" }), _jsx("p", { children: room.currentQuestion?.text }), _jsx("textarea", { rows: 4, maxLength: 100, value: answerText, onChange: (event) => setAnswerText(event.target.value), placeholder: "Sua resposta (max 100 caracteres)", disabled: room.hasSubmittedAnswer }), _jsx("button", { onClick: () => void handleSubmitAnswer(), disabled: room.hasSubmittedAnswer || loading, children: room.hasSubmittedAnswer ? "Resposta enviada" : "Enviar resposta" }), _jsxs("small", { children: ["Respostas: ", room.progress.answersSubmitted, "/", room.progress.totalPlayers] })] })) : null, room.phase === "guessing" && assignment ? (_jsxs("article", { className: "card phase-card", children: [_jsx("h3", { children: "De quem e essa resposta?" }), _jsxs("p", { className: "quote", children: ["\"", assignment.answerText, "\""] }), _jsxs("div", { className: "timer-wrap", children: [_jsxs("svg", { className: "timer-ring", width: "108", height: "108", viewBox: "0 0 108 108", role: "img", "aria-label": "Tempo restante", children: [_jsx("circle", { className: "ring-bg", cx: "54", cy: "54", r: ringRadius }), _jsx("circle", { className: "ring-progress", cx: "54", cy: "54", r: ringRadius, strokeDasharray: ringCircumference, strokeDashoffset: ringOffset })] }), _jsxs("div", { className: "timer-label", children: [_jsx("strong", { children: timeLeftSeconds }), _jsx("small", { children: "s" })] })] }), _jsx("div", { className: "options", children: assignment.options.map((option) => (_jsxs("button", { className: guessPlayerId === option.id ? "option active" : "option", onClick: () => setGuessPlayerId(option.id), disabled: !!playerGuess, children: [option.emoji, " ", option.name] }, option.id))) }), _jsx("button", { onClick: () => void handleSubmitGuess(), disabled: !guessPlayerId || !!playerGuess || loading, children: playerGuess ? "Palpite enviado" : "Confirmar palpite" }), _jsxs("small", { children: ["Palpites: ", room.progress.guessesSubmitted, "/", room.progress.totalPlayers] })] })) : null, room.phase === "results" ? (_jsxs("article", { className: "card ranking-screen", children: [_jsx("h3", { children: "Ranking Parcial" }), _jsx(Podium, { ranking: room.ranking }), _jsx("div", { className: "list", children: room.ranking.map((entry, index) => (_jsxs("div", { className: "line", children: [_jsxs("span", { children: ["#", index + 1, " ", entry.emoji, " ", entry.name, room.roundSummary ? (_jsx("small", { className: "meta line-detail", children: buildRoundDetail(room, entry.playerId) })) : null] }), _jsxs("strong", { children: [entry.score, " pts", room.roundSummary ? (_jsx("small", { className: "line-delta", children: formatDelta(findRoundDelta(room, entry.playerId)) })) : null] })] }, entry.playerId))) }), isHost ? (_jsx("button", { className: "start", onClick: () => void handleContinueAfterResults(), disabled: loading, children: "Proxima pergunta" })) : (_jsx("p", { className: "meta", children: "Aguardando o host iniciar a proxima rodada." }))] })) : null, room.phase === "finished" ? (_jsxs("article", { className: "card ranking-screen", children: [_jsx("h3", { children: "Ranking Final" }), _jsx(Podium, { ranking: room.ranking }), _jsx("div", { className: "list", children: room.ranking.map((entry, index) => (_jsxs("div", { className: "line", children: [_jsxs("span", { children: ["#", index + 1, " ", entry.emoji, " ", entry.name, room.roundSummary ? (_jsx("small", { className: "meta line-detail", children: buildRoundDetail(room, entry.playerId) })) : null] }), _jsxs("strong", { children: [entry.score, " pts", room.roundSummary ? (_jsx("small", { className: "line-delta", children: formatDelta(findRoundDelta(room, entry.playerId)) })) : null] })] }, entry.playerId))) }), isHost ? (_jsx("button", { className: "start", onClick: () => void handleRestartRoom(), disabled: loading, children: "Iniciar nova partida" })) : null, _jsx("p", { className: "meta", children: "Partida encerrada." })] })) : null] })) : null] }));
}
function EmojiPicker({ selected, onSelect }) {
    return (_jsx("div", { className: "emoji-grid", children: EMOJI_OPTIONS.map((emoji) => (_jsx("button", { type: "button", className: selected === emoji ? "emoji active" : "emoji", onClick: () => onSelect(emoji), children: emoji }, emoji))) }));
}
function Podium({ ranking }) {
    const top = ranking.slice(0, 3);
    if (top.length === 0)
        return null;
    return (_jsx("div", { className: "podium-wrap", children: top.map((entry, index) => {
            const position = index + 1;
            return (_jsxs("div", { className: `podium-col place-${position}`, children: [_jsxs("span", { className: "podium-player", children: [entry.emoji, " ", entry.name] }), _jsxs("strong", { children: [entry.score, " pts"] }), _jsxs("div", { className: "podium-bar", children: ["#", position] })] }, entry.playerId));
        }) }));
}
function findRoundDelta(room, playerId) {
    return room.roundSummary?.entries.find((entry) => entry.playerId === playerId)?.roundPointsDelta ?? 0;
}
function formatDelta(value) {
    if (value > 0)
        return `+${value} rodada`;
    if (value < 0)
        return `${value} rodada`;
    return "0 rodada";
}
function buildRoundDetail(room, playerId) {
    const entry = room.roundSummary?.entries.find((item) => item.playerId === playerId);
    if (!entry)
        return "";
    if (entry.guessResult === "pending") {
        return `Bonus ${entry.answerBonus} | aguardando palpites`;
    }
    const guessed = entry.guessedPlayerName ?? "ninguem";
    const actual = entry.actualPlayerName ?? "desconhecido";
    return `Bonus ${entry.answerBonus} | Chutou: ${guessed} | Era: ${actual}`;
}
