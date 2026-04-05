# Briefing do sistema de quebra-gelo para equipe

## Objetivo

Construir um sistema web para dinâmicas de equipe em home office no formato "adivinhe de quem é a resposta".

A ideia do jogo é:
1. uma pergunta é apresentada para todos os jogadores;
2. cada jogador responde individualmente;
3. quando todos tiverem enviado a resposta, o sistema distribui respostas para adivinhação;
4. cada jogador deve tentar descobrir quem respondeu aquela resposta;
5. ao final de cada rodada, a pontuação é atualizada;
6. ao final do jogo, é exibido um ranking com a maior pontuação até a menor.
7. quem responde mais rápido ganha um bônus na pontuação

Exemplo:
- pergunta: "Qual sua fruta favorita?"
- Mayara responde: "maçã"
- Léo responde: "banana"
- Cris responde: "morango"

Na fase de adivinhação:
- Mayara não pode receber "maçã"
- se Mayara receber "banana", ela só pode escolher entre "Léo" e "Cris"
- o nome "Mayara" nunca pode aparecer como opção para a própria Mayara
- cada jogador deve receber uma resposta que não seja a sua

---

## Objetivo do produto

O sistema deve permitir que um time remoto jogue várias perguntas em sequência, com pontuação acumulada até o fim da rodada completa.

A rodada só termina quando todas as perguntas cadastradas tiverem sido respondidas e julgadas.

---

## Escopo obrigatório

O sistema deve ter:
- frontend
- backend
- persistência de dados
- tela de cadastro de perguntas
- tela de cadastro de jogadores
- tela de jogo/resposta
- tela de adivinhação
- tela de ranking
- controle de tempo por resposta
- pontuação acumulada até o final da rodada
- possibilidade de hospedar em servidor gratuito para acesso via internet

---

## Perfis do sistema

### 1. Administrador / organizador
Responsável por preparar o jogo:
- cadastrar perguntas
- cadastrar jogadores
- iniciar uma rodada
- acompanhar andamento da rodada
- visualizar ranking final

### 2. Jogador
Responsável por:
- entrar no jogo
- responder cada pergunta
- adivinhar quem respondeu a resposta recebida
- acompanhar sua pontuação e ranking

---

## Regras funcionais do jogo

## 1. Cadastro de perguntas
Deve existir uma tela para cadastrar perguntas previamente.

Cada pergunta deve ter no mínimo:
- id
- texto da pergunta
- status (ativa/inativa)
- ordem de execução na rodada

Exemplos:
- Qual sua fruta favorita?
- Qual seu esporte favorito?
- Qual filme você mais gosta?
- Qual comida você escolheria para comer pelo resto da vida?

Regras:
- apenas perguntas ativas entram na rodada
- a rodada deve seguir a ordem cadastrada ou uma ordem definida pelo sistema
- idealmente permitir reordenar perguntas

## 2. Cadastro de jogadores
Deve existir uma tela para cadastrar jogadores.

Cada jogador deve ter no mínimo:
- id
- nome
- status (ativo/inativo)
- pontuação acumulada na rodada atual

Regras:
- só jogadores ativos participam da rodada
- impedir nomes duplicados na mesma rodada
- idealmente permitir remoção e edição antes de iniciar o jogo

## 3. Início da rodada
Ao iniciar a rodada:
- o sistema pega todas as perguntas ativas
- o sistema pega todos os jogadores ativos
- zera a pontuação inicial de todos os jogadores
- cria a estrutura interna da rodada
- a rodada dura até que todas as perguntas cadastradas sejam concluídas

## 4. Fase de resposta
Para cada pergunta:
- todos os jogadores devem visualizar a mesma pergunta
- cada jogador digita sua resposta
- deve existir um botão de confirmação/enviar resposta
- a resposta só é salva quando o jogador clicar em enviar

Regras:
- o sistema precisa identificar quando todos os jogadores responderam
- enquanto nem todos responderem, a rodada não avança
- idealmente exibir um indicador como "2 de 3 jogadores já responderam"
- um jogador não deve ver as respostas dos demais nessa fase
- a resposta pode ser texto curto ou médio
- idealmente limitar tamanho máximo da resposta, por exemplo 100 caracteres
- não permitir resposta vazia

## 5. Distribuição para adivinhação
Quando todos responderem a pergunta atual:
- o sistema entra na fase de adivinhação
- cada jogador recebe exatamente uma resposta de outro jogador
- ninguém pode receber a própria resposta
- o nome do próprio jogador nunca pode aparecer como opção de escolha
- a resposta exibida deve vir sem indicar autor

Exemplo:
- Mayara respondeu maçã
- Léo respondeu banana
- Cris respondeu morango

Distribuição válida:
- Mayara recebe banana e pode escolher entre Léo e Cris
- Léo recebe morango e pode escolher entre Mayara e Cris
- Cris recebe maçã e pode escolher entre Mayara e Léo

Regras obrigatórias:
- não pode deixar que a pessoa que deu a resposta receba a própria resposta
- o próprio nome do jogador não deve aparecer nas opções
- cada jogador deve receber apenas uma resposta por pergunta
- a distribuição deve ser automática
- a distribuição deve garantir consistência mesmo com mais jogadores

Observação técnica importante:
- implementar uma lógica de sorteio/permutação sem pontos fixos (derangement), para garantir que ninguém receba a própria resposta

## 6. Fase de adivinhação
Na tela de adivinhação:
- exibir a resposta recebida
- exibir opções de nomes para o jogador selecionar
- exibir contador regressivo de tempo
- exibir botão de enviar palpite

Regra de tempo:
- o jogador tem 20 segundos para responder
- esse tempo deve ser configurável pelo administrador, mas o padrão pode ser 20 segundos

Regras de pontuação:
- se acertar: ganha 10 pontos
- se errar: perde 5 pontos
- se não responder no tempo: recebe 0 pontos naquela tentativa

Comportamento esperado:
- se o jogador acertar, deve aparecer feedback visual de acerto
- se o jogador errar, deve aparecer feedback visual de erro
- se o tempo acabar, o sistema deve encerrar automaticamente a vez e registrar 0 ponto

## 7. Encerramento da pergunta
Depois que todos os jogadores:
- enviarem um palpite, ou
- tiverem o tempo encerrado

o sistema deve:
- calcular os pontos da pergunta atual
- atualizar a pontuação acumulada de cada jogador
- exibir resultado resumido da pergunta
- avançar automaticamente ou por ação do administrador para a próxima pergunta

## 8. Ranking
Ao final de cada pergunta, opcionalmente pode existir um ranking parcial.

Ao final da rodada completa:
- exibir ranking final ordenado da maior pontuação para a menor
- permitir pontuações negativas
- em caso de empate, definir critério claro

Critérios sugeridos de desempate:
1. maior número de acertos
2. menor número de erros
3. ordem alfabética

Dados exibidos no ranking:
- posição
- nome do jogador
- pontuação total
- quantidade de acertos
- quantidade de erros
- quantidade de respostas sem envio no tempo

---

## Requisitos de interface

## Telas mínimas

### 1. Tela inicial
- opção para criar rodada
- opção para entrar na rodada
- identificação do jogador
- código da sala ou link da rodada

### 2. Tela de cadastro de perguntas
- listar perguntas cadastradas
- adicionar nova pergunta
- editar pergunta
- ativar/inativar pergunta
- reordenar perguntas

### 3. Tela de cadastro de jogadores
- listar jogadores
- adicionar jogador
- editar jogador
- remover jogador antes do início da rodada

### 4. Tela de espera / lobby
- mostrar jogadores conectados
- mostrar quantidade de perguntas da rodada
- mostrar status "aguardando início"

### 5. Tela de resposta
- exibir pergunta atual
- campo de texto para resposta
- botão de enviar
- indicador de envio concluído
- status de quantos jogadores já responderam

### 6. Tela de adivinhação
- exibir a resposta sorteada
- exibir nomes possíveis em botões, radio buttons ou select
- exibir contador de 20 segundos
- botão de enviar palpite

### 7. Tela de feedback
- informar se acertou, errou ou se o tempo acabou
- mostrar variação da pontuação na pergunta
- mostrar pontuação acumulada

### 8. Tela de ranking
- ranking parcial e final
- ordenar por pontuação descrescente
- exibir inclusive valores negativos

---

## Requisitos de negócio importantes

1. A resposta de um jogador nunca pode voltar para ele mesmo.
2. O nome do próprio jogador nunca pode aparecer como opção de escolha.
3. A pontuação deve ser acumulada durante toda a rodada.
4. A rodada só termina quando todas as perguntas cadastradas forem concluídas.
5. O sistema deve funcionar para múltiplos jogadores, não apenas 3.
6. O sistema deve suportar no mínimo 3 jogadores.
7. Idealmente suportar entrada e uso por navegador em celular e desktop.
8. O jogo deve funcionar em tempo real ou quase tempo real.
9. Os jogadores devem acessar por link compartilhável, já que o time está em home office.
10. O sistema deve impedir avanço de fase antes que as condições da fase atual tenham sido concluídas.

---

## Requisitos técnicos sugeridos

## Frontend
Sugestão:
- React
- Vite ou Next.js
- interface responsiva para desktop e mobile
- atualização em tempo real via WebSocket, SSE ou polling curto

## Backend
Sugestão:
- Node.js com TypeScript
- NestJS, Express ou Fastify
- API para cadastro, início da rodada, envio de resposta, envio de palpite, ranking e status da sala

## Banco de dados
Sugestão:
- PostgreSQL

## Comunicação em tempo real
Sugestão:
- WebSocket para:
  - atualização de status de jogadores
  - avanço de fase
  - timer
  - atualização de ranking
  - sincronização da sala

---

## Modelagem inicial sugerida

## Entidades

### Player
- id
- name
- isActive
- score
- hits
- misses
- timeouts
- createdAt

### Question
- id
- text
- isActive
- order
- createdAt

### GameRoom
- id
- code
- status
- currentQuestionIndex
- currentPhase
- createdAt

### RoundPlayer
- id
- gameRoomId
- playerId
- score
- hits
- misses
- timeouts

### Answer
- id
- gameRoomId
- questionId
- playerId
- answerText
- submittedAt

### GuessAssignment
- id
- gameRoomId
- questionId
- playerIdWhoGuesses
- answerIdAssigned
- expiresAt

### Guess
- id
- gameRoomId
- questionId
- playerIdWhoGuesses
- guessedPlayerId
- actualPlayerId
- result
- pointsDelta
- submittedAt

---

## Fluxo detalhado da rodada

1. Organizador cria a sala
2. Organizador cadastra ou seleciona perguntas
3. Jogadores entram na sala por link ou código
4. Organizador inicia a rodada
5. Sistema exibe a pergunta 1
6. Todos respondem e clicam em enviar
7. Sistema espera até que todos respondam
8. Sistema sorteia as respostas para adivinhação sem permitir autor para si mesmo
9. Cada jogador recebe uma resposta anônima
10. Cada jogador escolhe um nome entre as opções válidas
11. Se acertar: +10
12. Se errar: -5
13. Se tempo expirar: 0
14. Sistema fecha a pergunta
15. Sistema atualiza ranking
16. Sistema avança para a próxima pergunta
17. Ao terminar a última pergunta, exibe ranking final

---

## Regras de validação e edge cases

O sistema deve tratar estes cenários:

### 1. Jogadores insuficientes
- não permitir iniciar rodada com menos de 3 jogadores

### 2. Nome duplicado
- não permitir dois jogadores com o mesmo nome na mesma sala

### 3. Resposta vazia
- bloquear envio de resposta vazia

### 4. Queda de conexão
- prever reconexão simples do jogador à sala
- restaurar estado atual ao recarregar a página

### 5. Tempo expirado
- registrar timeout
- atribuir 0 ponto
- impedir envio após o prazo

### 6. Navegador atualizado no meio do jogo
- restaurar sala, pergunta atual, fase atual, tempo restante se possível

### 7. Distribuição inválida
- se o sorteio gerar conflito, repetir até obter uma distribuição válida
- idealmente implementar algoritmo robusto ao invés de tentativas aleatórias infinitas

### 8. Jogador desconectado no meio da rodada
- definir regra de produto:
  - opção A: continuar e considerar timeout
  - opção B: pausar rodada até reconexão
- sugestão inicial: considerar timeout para não travar o restante do time

### 9. Texto ofensivo ou resposta duplicada
- duplicidade de resposta pode ser permitida
- conteúdo ofensivo pode ficar fora do escopo inicial do MVP

---

## APIs sugeridas

### Players
- POST /players
- GET /players
- PUT /players/:id
- DELETE /players/:id

### Questions
- POST /questions
- GET /questions
- PUT /questions/:id
- DELETE /questions/:id

### Rooms / Game
- POST /rooms
- POST /rooms/:id/join
- POST /rooms/:id/start
- GET /rooms/:id/status
- GET /rooms/:id/ranking

### Answers
- POST /rooms/:id/questions/:questionId/answers

### Guesses
- POST /rooms/:id/questions/:questionId/guesses

### Realtime events
- player_joined
- round_started
- question_started
- all_answers_submitted
- guessing_started
- timer_updated
- guess_submitted
- question_finished
- ranking_updated
- round_finished

---

## Critérios de aceite

O projeto será considerado correto se:

1. for possível cadastrar perguntas e jogadores
2. for possível iniciar uma rodada com múltiplas perguntas
3. todos responderem a cada pergunta antes do sistema avançar
4. nenhum jogador receber a própria resposta
5. o próprio nome nunca apareça como opção de palpite
6. houver contagem regressiva na fase de adivinhação
7. acertar somar 10 pontos
8. errar subtrair 5 pontos
9. timeout gerar 0 ponto
10. o ranking final estiver ordenado da maior para a menor pontuação
11. pontuações negativas forem exibidas corretamente
12. os dados permanecerem íntegros até o fim da rodada
13. o sistema puder ser acessado por várias pessoas remotamente por navegador

---

## Escopo do MVP

Para a primeira versão, priorizar:
- criação de sala
- entrada por link/código
- cadastro de perguntas
- cadastro de jogadores
- fluxo completo de pergunta -> resposta -> adivinhação -> pontuação -> ranking
- temporizador de 20 segundos
- ranking final
- deploy público

Pode deixar para depois:
- autenticação real com login
- avatar dos jogadores
- histórico de partidas
- analytics
- moderação de conteúdo
- animações elaboradas
- internacionalização

---

## Sugestão de stack para facilitar deploy gratuito

Sugestão prática para MVP:
- frontend: Vercel
- backend: Render
- banco: Supabase PostgreSQL

Motivo:
- Vercel possui plano Hobby gratuito para projetos pessoais
- Render oferece serviços web gratuitos para hobby/testes, com limitações
- Supabase possui plano Free com banco PostgreSQL e recursos suficientes para MVP

Alternativa:
- projeto full-stack com frontend estático em Cloudflare Pages + backend no Render + banco no Supabase

Observação importante:
- se o projeto usar WebSocket, o backend precisa ser hospedado em uma plataforma que suporte conexões persistentes adequadamente
- para um MVP interno do time, esse stack já deve ser suficiente
- se o free tier não bastar depois, dá para migrar mantendo a mesma arquitetura

---

## Instruções objetivas para a IA que vai desenvolver

Quero que você implemente esse sistema como um MVP funcional completo, com frontend e backend separados.

### Diretrizes
- usar uma arquitetura simples, organizada e fácil de manter
- escrever código limpo
- usar TypeScript no frontend e backend
- criar README com instruções de execução local e deploy
- criar banco de dados e migrations
- preparar variáveis de ambiente
- garantir responsividade
- priorizar simplicidade e robustez do fluxo do jogo
- implementar testes pelo menos para a regra de distribuição das respostas e para o cálculo de pontuação
- não deixar lógica crítica apenas no frontend
- garantir que a validação principal fique no backend

### O que entregar
- frontend
- backend
- arquivo README
- scripts para rodar localmente
- instruções de deploy
- estrutura de banco
- MVP utilizável por link em ambiente online

---

## Melhorias que valem adicionar ao pedido

Para deixar o pedido mais completo, considerar também:

1. código da sala e link compartilhável
2. indicação de jogador conectado/desconectado
3. ranking parcial entre perguntas
4. estado de "aguardando outros jogadores"
5. tela de administrador com controle de início da rodada
6. proteção para não enviar duas vezes a mesma resposta/palpite
7. logs básicos de erro
8. seeds com perguntas iniciais
9. tema visual leve e divertido, mas simples
10. botão para reiniciar rodada com as mesmas perguntas e jogadores

---

