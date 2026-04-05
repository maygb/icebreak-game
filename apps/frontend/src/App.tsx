import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import type { RoomState } from "./types";

type Screen = "home" | "host" | "join" | "room";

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
  const [screen, setScreen] = useState<Screen>("home");
  const [room, setRoom] = useState<RoomState | null>(null);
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
    if (!room || !currentPlayerId) return;
    saveSession(room.id, currentPlayerId);
  }, [room?.id, currentPlayerId]);

  useEffect(() => {
    if (!room) return;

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
    if (!room || room.phase !== "guessing" || !assignment) return;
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
    if (!assignment) return 0;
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
      if (!raw) return;
      const parsed = JSON.parse(raw) as { roomId?: string; playerId?: string };
      if (!parsed.roomId || !parsed.playerId) return;

      const status = await api.getRoomStatus(parsed.roomId, parsed.playerId);
      setCurrentPlayerId(parsed.playerId);
      setRoom(status);
      setScreen("room");
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  function saveSession(roomId: string, playerId: string) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ roomId, playerId }));
  }

  async function handleCreateRoom() {
    if (!hostName.trim()) return;

    setLoading(true);
    try {
      const created = await api.createRoom(hostName, hostEmoji);
      const status = await api.getRoomStatus(created.id, created.hostPlayerId);
      setCurrentPlayerId(created.hostPlayerId);
      setRoom(status);
      setScreen("room");
      setFeedback(`Sala ${status.code} criada. Agora adicione perguntas.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao criar sala.");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinByCode() {
    if (!joinCode.trim() || !joinName.trim()) return;

    setLoading(true);
    try {
      const joined = await api.joinRoomByCode(joinCode.toUpperCase(), joinName, joinEmoji);
      const status = await api.getRoomStatus(joined.roomId, joined.player.id);
      setCurrentPlayerId(joined.player.id);
      setRoom(status);
      setScreen("room");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao entrar na sala.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddQuestion(text: string) {
    if (!room || !isHost || !text.trim()) return;

    setLoading(true);
    try {
      await api.addQuestion(room.id, currentPlayerId, text);
      setNewQuestion("");
      setRoom(await api.getRoomStatus(room.id, currentPlayerId));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao adicionar pergunta.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteQuestion(questionId: string) {
    if (!room || !isHost) return;

    setLoading(true);
    try {
      await api.removeQuestion(room.id, questionId, currentPlayerId);
      setRoom(await api.getRoomStatus(room.id, currentPlayerId));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao apagar pergunta.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStartRoom() {
    if (!room || !isHost) return;

    setLoading(true);
    try {
      setRoom(await api.startRoom(room.id, currentPlayerId));
      setFeedback("Jogo iniciado.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao iniciar jogo.");
    } finally {
      setLoading(false);
    }
  }

  async function handleContinueAfterResults() {
    if (!room || !isHost) return;

    setLoading(true);
    try {
      setRoom(await api.continueAfterResults(room.id, currentPlayerId));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao avancar rodada.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRestartRoom() {
    if (!room || !isHost) return;

    setLoading(true);
    try {
      setRoom(await api.restartRoom(room.id, currentPlayerId));
      setFeedback("Nova partida iniciada");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao reiniciar partida.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitAnswer() {
    if (!room || !currentPlayerId || !answerText.trim()) return;

    setLoading(true);
    try {
      await api.submitAnswer(room.id, currentPlayerId, answerText);
      setAnswerText("");
      setRoom(await api.getRoomStatus(room.id, currentPlayerId));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao enviar resposta.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitGuess() {
    if (!room || !currentPlayerId) return;

    setLoading(true);
    try {
      await api.submitGuess(room.id, currentPlayerId, guessPlayerId || null);
      setGuessPlayerId("");
      setRoom(await api.getRoomStatus(room.id, currentPlayerId));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao enviar palpite.");
    } finally {
      setLoading(false);
    }
  }

  async function handleTimeout() {
    if (!room) return;

    try {
      await api.triggerTimeouts(room.id);
      setRoom(await api.getRoomStatus(room.id, currentPlayerId));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Falha ao aplicar timeout.");
    }
  }

  const showTopBar = !!room && !["results", "finished"].includes(room.phase);

  return (
    <main className="game-shell">
      {feedback && (!room || room.phase === "lobby") ? <div className="toast">{feedback}</div> : null}

      {screen === "home" ? (
        <section className="screen home-screen">
          <h1>{`De quem é essa? ${String.fromCodePoint(0x1f575)}`}</h1>
          <article className="rules-card">
            <h3>Como jogar</h3>
            <ul>
              <li>O host cria a sala, define as perguntas e inicia a partida</li>
              <li>Cada jogador entra com codigo da sala</li>
              <li>Em cada rodada, todo mundo responde uma pergunta</li>
              <li>Depois, cada pessoa tenta adivinhar quem escreveu uma resposta anonima</li>
            </ul>
            <h3>Pontuacao</h3>
            <ul>
              <li>Acertou o autor: +10 pontos</li>
              <li>Errou o palpite: -5 pontos</li>
              <li>Sem resposta no tempo: 0 pontos</li>
              <li>Quem responde mais rapido ganha pontos bonus</li>
            </ul>
          </article>
          <div className="actions-row">
            <button onClick={() => setScreen("host")}>Sou host</button>
            <button className="ghost" onClick={() => setScreen("join")}>Entrar com codigo</button>
          </div>
        </section>
      ) : null}

      {screen === "host" ? (
        <section className="screen setup-screen">
          <h2>Criar Sala</h2>
          <label>
            Seu nome (host)
            <input value={hostName} onChange={(event) => setHostName(event.target.value)} placeholder="Nome" />
          </label>
          <label>
            Emoji do perfil
            <EmojiPicker selected={hostEmoji} onSelect={setHostEmoji} />
          </label>
          <p className="meta">Tempo de rodada fixo em 15 segundos.</p>
          <div className="actions-row">
            <button onClick={() => void handleCreateRoom()} disabled={loading}>Criar sala</button>
            <button className="ghost" onClick={() => setScreen("home")}>Voltar</button>
          </div>
        </section>
      ) : null}

      {screen === "join" ? (
        <section className="screen setup-screen">
          <h2>Entrar na Sala</h2>
          <label>
            Codigo da sala
            <input
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              placeholder="Codigo da sala"
              maxLength={6}
            />
          </label>
          <label>
            Seu nome
            <input value={joinName} onChange={(event) => setJoinName(event.target.value)} placeholder="Nome" />
          </label>
          <label>
            Emoji do perfil
            <EmojiPicker selected={joinEmoji} onSelect={setJoinEmoji} />
          </label>
          <div className="actions-row">
            <button onClick={() => void handleJoinByCode()} disabled={loading}>Entrar</button>
            <button className="ghost" onClick={() => setScreen("home")}>Voltar</button>
          </div>
        </section>
      ) : null}

      {screen === "room" && room ? (
        <section className="screen room-screen">
          {showTopBar ? (
            <header className="room-topbar">
              <div>
                <p className="meta">Sala</p>
                <strong>{room.code}</strong>
              </div>
              {currentPlayer ? (
                <div className="player-pill">
                  <span>{currentPlayer.emoji}</span>
                  <strong>{currentPlayer.name}</strong>
                  {isHost ? <small>Host</small> : null}
                </div>
              ) : null}
            </header>
          ) : null}

          {room.phase === "lobby" ? (
            <div className="grid-2">
              <article className="card">
                <h3>Sala de espera</h3>
                <p className="meta">
                  Pessoas na sala: {room.players.length}. Sao necessarios pelo menos 3 jogadores para iniciar.
                </p>
                <div className="list">
                  {room.players.map((player) => (
                    <div className="line" key={player.id}>
                      <span>{player.emoji} {player.name}</span>
                      <small>{player.id === room.hostPlayerId ? "Host" : "Jogador"}</small>
                    </div>
                  ))}
                </div>
              </article>

              <article className="card">
                <h3>Perguntas ({room.questions.length})</h3>
                {isHost ? (
                  <>
                    <div className="inline-input">
                      <input
                        value={newQuestion}
                        onChange={(event) => setNewQuestion(event.target.value)}
                        placeholder="Digite uma pergunta"
                      />
                      <button onClick={() => void handleAddQuestion(newQuestion)} disabled={loading}>Adicionar</button>
                    </div>
                    <p className="meta">Sugestoes rapidas</p>
                    <div className="suggestions">
                      {QUESTION_SUGGESTIONS.map((question) => (
                        <button key={question} className="chip" onClick={() => void handleAddQuestion(question)}>
                          + {question}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="meta">Apenas o host pode cadastrar perguntas.</p>
                )}

                <div className="list">
                  {room.questions.map((question) => (
                    <div className="line" key={question.id}>
                      <span>{question.order}. {question.text}</span>
                      {isHost ? (
                        <button className="danger" onClick={() => void handleDeleteQuestion(question.id)}>
                          Apagar
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>

                {isHost ? (
                  <button
                    className="start"
                    onClick={() => void handleStartRoom()}
                    disabled={loading || room.questions.length === 0 || room.players.length < 3}
                  >
                    Iniciar jogo
                  </button>
                ) : (
                  <p className="meta">Aguardando o host iniciar...</p>
                )}
              </article>
            </div>
          ) : null}

          {room.phase === "answering" ? (
            <article className="card phase-card">
              <h3>Pergunta da rodada</h3>
              <p>{room.currentQuestion?.text}</p>
              <textarea
                rows={4}
                maxLength={100}
                value={answerText}
                onChange={(event) => setAnswerText(event.target.value)}
                placeholder="Sua resposta (max 100 caracteres)"
                disabled={room.hasSubmittedAnswer}
              />
              <button onClick={() => void handleSubmitAnswer()} disabled={room.hasSubmittedAnswer || loading}>
                {room.hasSubmittedAnswer ? "Resposta enviada" : "Enviar resposta"}
              </button>
              <small>
                Respostas: {room.progress.answersSubmitted}/{room.progress.totalPlayers}
              </small>
            </article>
          ) : null}

          {room.phase === "guessing" && assignment ? (
            <article className="card phase-card">
              <h3>De quem e essa resposta?</h3>
              <p className="quote">"{assignment.answerText}"</p>
              <div className="timer-wrap">
                <svg className="timer-ring" width="108" height="108" viewBox="0 0 108 108" role="img" aria-label="Tempo restante">
                  <circle className="ring-bg" cx="54" cy="54" r={ringRadius} />
                  <circle
                    className="ring-progress"
                    cx="54"
                    cy="54"
                    r={ringRadius}
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="timer-label">
                  <strong>{timeLeftSeconds}</strong>
                  <small>s</small>
                </div>
              </div>
              <div className="options">
                {assignment.options.map((option) => (
                  <button
                    key={option.id}
                    className={guessPlayerId === option.id ? "option active" : "option"}
                    onClick={() => setGuessPlayerId(option.id)}
                    disabled={!!playerGuess}
                  >
                    {option.emoji} {option.name}
                  </button>
                ))}
              </div>
              <button onClick={() => void handleSubmitGuess()} disabled={!guessPlayerId || !!playerGuess || loading}>
                {playerGuess ? "Palpite enviado" : "Confirmar palpite"}
              </button>
              <small>
                Palpites: {room.progress.guessesSubmitted}/{room.progress.totalPlayers}
              </small>
            </article>
          ) : null}

          {room.phase === "results" ? (
            <article className="card ranking-screen">
              <h3>Ranking Parcial</h3>
              <Podium ranking={room.ranking} />
              <div className="list">
                {room.ranking.map((entry, index) => (
                  <div className="line" key={entry.playerId}>
                    <span>
                      #{index + 1} {entry.emoji} {entry.name}
                      {room.roundSummary ? (
                        <small className="meta line-detail">
                          {buildRoundDetail(room, entry.playerId)}
                        </small>
                      ) : null}
                    </span>
                    <strong>
                      {entry.score} pts
                      {room.roundSummary ? (
                        <small className="line-delta">{formatDelta(findRoundDelta(room, entry.playerId))}</small>
                      ) : null}
                    </strong>
                  </div>
                ))}
              </div>
              {isHost ? (
                <button className="start" onClick={() => void handleContinueAfterResults()} disabled={loading}>
                  Proxima pergunta
                </button>
              ) : (
                <p className="meta">Aguardando o host iniciar a proxima rodada.</p>
              )}
            </article>
          ) : null}

          {room.phase === "finished" ? (
            <article className="card ranking-screen">
              <h3>Ranking Final</h3>
              <Podium ranking={room.ranking} />
              <div className="list">
                {room.ranking.map((entry, index) => (
                  <div className="line" key={entry.playerId}>
                    <span>
                      #{index + 1} {entry.emoji} {entry.name}
                      {room.roundSummary ? (
                        <small className="meta line-detail">
                          {buildRoundDetail(room, entry.playerId)}
                        </small>
                      ) : null}
                    </span>
                    <strong>
                      {entry.score} pts
                      {room.roundSummary ? (
                        <small className="line-delta">{formatDelta(findRoundDelta(room, entry.playerId))}</small>
                      ) : null}
                    </strong>
                  </div>
                ))}
              </div>
              {isHost ? (
                <button className="start" onClick={() => void handleRestartRoom()} disabled={loading}>
                  Iniciar nova partida
                </button>
              ) : null}
              <p className="meta">Partida encerrada.</p>
            </article>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}

function EmojiPicker({
  selected,
  onSelect
}: {
  selected: string;
  onSelect: (emoji: string) => void;
}) {
  return (
    <div className="emoji-grid">
      {EMOJI_OPTIONS.map((emoji) => (
        <button
          type="button"
          key={emoji}
          className={selected === emoji ? "emoji active" : "emoji"}
          onClick={() => onSelect(emoji)}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

function Podium({ ranking }: { ranking: RoomState["ranking"] }) {
  const top = ranking.slice(0, 3);
  if (top.length === 0) return null;

  return (
    <div className="podium-wrap">
      {top.map((entry, index) => {
        const position = index + 1;
        return (
          <div key={entry.playerId} className={`podium-col place-${position}`}>
            <span className="podium-player">{entry.emoji} {entry.name}</span>
            <strong>{entry.score} pts</strong>
            <div className="podium-bar">#{position}</div>
          </div>
        );
      })}
    </div>
  );
}

function findRoundDelta(room: RoomState, playerId: string) {
  return room.roundSummary?.entries.find((entry) => entry.playerId === playerId)?.roundPointsDelta ?? 0;
}

function formatDelta(value: number) {
  if (value > 0) return `+${value} rodada`;
  if (value < 0) return `${value} rodada`;
  return "0 rodada";
}

function buildRoundDetail(room: RoomState, playerId: string) {
  const entry = room.roundSummary?.entries.find((item) => item.playerId === playerId);
  if (!entry) return "";

  if (entry.guessResult === "pending") {
    return `Bonus ${entry.answerBonus} | aguardando palpites`;
  }

  const guessed = entry.guessedPlayerName ?? "ninguem";
  const actual = entry.actualPlayerName ?? "desconhecido";
  return `Bonus ${entry.answerBonus} | Chutou: ${guessed} | Era: ${actual}`;
}
