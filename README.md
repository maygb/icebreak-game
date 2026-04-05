# De quem e essa?

Jogo web de quebra-gelo para times remotos no formato "adivinhe quem escreveu a resposta".

## Resumo rapido

- Somente o host cria a sala e cadastra perguntas
- Jogadores entram com codigo da sala (6 caracteres)
- Cada jogador escolhe nome e emoji
- Tempo por rodada fixo em 15 segundos
- Dados ficam apenas em memoria enquanto a sala existe

## Pontuacao

- Acertou o autor da resposta: +10 pontos
- Errou o palpite: -5 pontos
- Sem palpite no tempo: 0 pontos
- Bonus por velocidade (apenas quando acerta o palpite):
  - acertou com 15s restantes: +15
  - acertou com 14s restantes: +14
  - ...
  - acertou no fim do tempo: +0
  - errou ou timeout: +0 bonus

## Critério de desempate

1. Maior pontuacao
2. Maior numero de acertos
3. Menor numero de erros
4. Ordem alfabetica do nome

## Fluxo do jogo

1. Host cria sala
2. Host adiciona perguntas
3. Jogadores entram com codigo da sala
4. Host inicia a partida (minimo 3 jogadores)
5. Todos respondem
6. Todos tentam adivinhar o autor da resposta anonima
7. Ranking parcial aparece ao fim de cada rodada
8. Host avanca para a proxima pergunta
9. Ranking final aparece ao fim de todas as perguntas
10. Host pode iniciar nova partida mantendo jogadores e perguntas

## Retomada apos recarregar pagina

A aplicacao salva `roomId` e `playerId` no `localStorage`.
Se a pagina for recarregada durante a partida, o jogador volta para a sala automaticamente.

## Tecnologias

- Frontend: React + TypeScript + Vite
- Backend: Node.js + TypeScript + Express + Socket.IO
- Testes: Vitest

## Estrutura

```text
apps/
  backend/
    src/
  frontend/
    src/
```

## Como rodar

1. Instale dependencias:

```bash
npm install
```

2. Copie os arquivos de ambiente:

```powershell
Copy-Item apps/backend/.env.example apps/backend/.env
Copy-Item apps/frontend/.env.example apps/frontend/.env
```

3. Rode frontend + backend:

```bash
npm run dev
```

4. Acesse:

- Frontend: http://localhost:5173
- Backend: http://localhost:3333

## Scripts

- `npm run dev`: sobe frontend e backend
- `npm run build`: build do monorepo
- `npm test`: testes unitarios do backend
- `npm run test:coverage`: testes com cobertura

## Cobertura de testes

A cobertura esta configurada no backend com alvo minimo de 90% para modulos de dominio e regras de jogo (`src/domain` e `src/game`).

## Deploy no Render

O projeto inclui um [render.yaml](C:\Users\may-a\Documents\GitHub\icebreak-game\render.yaml) com dois servicos:

- `de-quem-e-essa-api` (backend Node)
- `de-quem-e-essa-web` (frontend estatico)

Passos sugeridos:

1. Conecte o repositorio no Render
2. Crie os servicos via Blueprint usando `render.yaml`
3. Confirme/ajuste os valores:
   - `CLIENT_URLS` no backend com a URL do frontend
   - `VITE_API_URL` e `VITE_SOCKET_URL` no frontend com a URL publica do backend

