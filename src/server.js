const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const gameManager = require('./core/GameManager');
const { GAME } = require('./core/constants');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));

const socketSessions = new Map();

function emitError(socket, message, event = 'error') {
  socket.emit(event, { error: true, message });
}

function broadcastSessionUpdate(sessionId) {
  const session = gameManager.getSession(sessionId);
  if (!session) return;
  const players = gameManager.getPlayerList(sessionId);
  io.to(sessionId).emit('session:updated', {
    sessionId: session.id,
    state: session.state,
    playerCount: players.length,
    players: players,
    gameMasterId: session.gameMasterId,
    hasQuestion: !!session.question,
    currentRound: session.currentRound
  });
}

function broadcastPlayerList(sessionId) {
  const players = gameManager.getPlayerList(sessionId);
  io.to(sessionId).emit('players:updated', { players, count: players.length });
}

function broadcastScoreboard(sessionId) {
  const scoreboard = gameManager.getScoreboard(sessionId);
  io.to(sessionId).emit('scoreboard:updated', { scoreboard });
}

io.on('connection', (socket) => {
  console.log(`[CONNECTION] User connected: ${socket.id}`);

  socket.on('session:create', (data) => {
    try {
      const { sessionId, playerName } = data;
      if (!sessionId || sessionId.trim().length === 0) {
        return emitError(socket, 'Session ID is required', 'session:create:error');
      }
      if (!playerName || playerName.trim().length === 0) {
        return emitError(socket, 'Player name is required', 'session:create:error');
      }
      const session = gameManager.createSession(sessionId.trim(), socket.id, playerName.trim());
      socket.join(sessionId);
      socketSessions.set(socket.id, sessionId);
      socket.emit('session:created', { sessionId: session.id, gameMasterId: socket.id, playerName: playerName.trim() });
      broadcastSessionUpdate(sessionId);
    } catch (error) {
      console.error('[ERROR] session:create:', error.message);
      emitError(socket, error.message, 'session:create:error');
    }
  });

  socket.on('session:join', (data) => {
    try {
      const { sessionId, playerName } = data;
      if (!sessionId || sessionId.trim().length === 0) {
        return emitError(socket, 'Session ID is required', 'session:join:error');
      }
      if (!playerName || playerName.trim().length === 0) {
        return emitError(socket, 'Player name is required', 'session:join:error');
      }
      const session = gameManager.joinSession(sessionId.trim(), socket.id, playerName.trim());
      socket.join(sessionId);
      socketSessions.set(socket.id, sessionId);
      socket.emit('session:joined', { sessionId: session.id, playerName: playerName.trim(), gameMasterId: session.gameMasterId, isGameMaster: false });
      io.to(sessionId).emit('player:joined', { playerId: socket.id, playerName: playerName.trim() });
      broadcastSessionUpdate(sessionId);
      broadcastPlayerList(sessionId);
      broadcastScoreboard(sessionId);
    } catch (error) {
      console.error('[ERROR] session:join:', error.message);
      emitError(socket, error.message, 'session:join:error');
    }
  });

  socket.on('question:set', (data) => {
    try {
      const { sessionId, question, answer } = data;
      if (!sessionId) {
        return emitError(socket, 'Session ID is required', 'question:set:error');
      }
      gameManager.setQuestion(sessionId, socket.id, question, answer);
      io.to(sessionId).emit('question:ready', { message: 'Game master has set the question' });
      broadcastSessionUpdate(sessionId);
    } catch (error) {
      console.error('[ERROR] question:set:', error.message);
      emitError(socket, error.message, 'question:set:error');
    }
  });

  socket.on('game:start', (data) => {
    try {
      const { sessionId } = data;
      if (!sessionId) {
        return emitError(socket, 'Session ID is required', 'game:start:error');
      }
      const session = gameManager.startGame(sessionId, socket.id);
      io.to(sessionId).emit('game:started', { question: session.question, timeLimit: GAME.TIME_LIMIT_SECONDS, round: session.currentRound });
      broadcastSessionUpdate(sessionId);
      const timer = setTimeout(() => { handleGameTimeout(sessionId); }, GAME.TIME_LIMIT_SECONDS * 1000);
      session.timer = timer;
    } catch (error) {
      console.error('[ERROR] game:start:', error.message);
      emitError(socket, error.message, 'game:start:error');
    }
  });

  socket.on('guess:submit', (data) => {
    try {
      const { sessionId, guess } = data;
      if (!sessionId) {
        return emitError(socket, 'Session ID is required', 'guess:submit:error');
      }
      const result = gameManager.submitGuess(sessionId, socket.id, guess);
      socket.emit('guess:result', { isCorrect: result.isCorrect, attemptsRemaining: result.attemptsRemaining, guess: result.guess });
      io.to(sessionId).emit('guess:attempted', { playerName: result.playerName, attemptsRemaining: result.attemptsRemaining, isCorrect: result.isCorrect });
      if (result.isCorrect) { handleGameWin(sessionId, socket.id); }
    } catch (error) {
      console.error('[ERROR] guess:submit:', error.message);
      emitError(socket, error.message, 'guess:submit:error');
    }
  });

  socket.on('chat:message', (data) => {
    try {
      const { sessionId, message } = data;
      if (!sessionId || !message) { return; }
      const session = gameManager.getSession(sessionId);
      if (!session) { return emitError(socket, 'Session not found', 'chat:error'); }
      const player = session.players.get(socket.id);
      if (!player) { return emitError(socket, 'Player not in session', 'chat:error'); }
      io.to(sessionId).emit('chat:message', { playerName: player.name, message: message.trim(), timestamp: Date.now() });
    } catch (error) {
      console.error('[ERROR] chat:message:', error.message);
    }
  });

  socket.on('scoreboard:request', (data) => {
    try {
      const { sessionId } = data;
      if (!sessionId) { return; }
      const scoreboard = gameManager.getScoreboard(sessionId);
      socket.emit('scoreboard:updated', { scoreboard });
    } catch (error) {
      console.error('[ERROR] scoreboard:request:', error.message);
    }
  });

  socket.on('session:leave', () => { handlePlayerDisconnect(socket); });
  socket.on('disconnect', () => { handlePlayerDisconnect(socket); });

  function handlePlayerDisconnect(socket) {
    const sessionId = socketSessions.get(socket.id);
    if (!sessionId) { return; }
    const session = gameManager.getSession(sessionId);
    if (!session) { socketSessions.delete(socket.id); return; }
    const player = session.players.get(socket.id);
    const playerName = player ? player.name : 'Unknown';
    const updatedSession = gameManager.leaveSession(sessionId, socket.id);
    socket.leave(sessionId);
    socketSessions.delete(socket.id);
    if (updatedSession) {
      io.to(sessionId).emit('player:left', { playerId: socket.id, playerName: playerName });
      broadcastSessionUpdate(sessionId);
      broadcastPlayerList(sessionId);
      broadcastScoreboard(sessionId);
    }
  }

  function handleGameWin(sessionId, winnerId) {
    const session = gameManager.getSession(sessionId);
    if (!session) return;
    if (session.timer) { clearTimeout(session.timer); session.timer = null; }
    const result = gameManager.endGameWithWinner(sessionId, winnerId);
    io.to(sessionId).emit('game:ended', { hasWinner: true, winner: result.winner, answer: result.answer, duration: result.roundDuration });
    broadcastSessionUpdate(sessionId);
    broadcastScoreboard(sessionId);
  }

  function handleGameTimeout(sessionId) {
    const session = gameManager.getSession(sessionId);
    if (!session || session.state !== GAME.STATES.IN_PROGRESS) { return; }
    const result = gameManager.endGameWithTimeout(sessionId);
    io.to(sessionId).emit('game:ended', { hasWinner: false, answer: result.answer, message: 'Time expired! No winner.', duration: result.roundDuration });
    broadcastSessionUpdate(sessionId);
    broadcastScoreboard(sessionId);
  }
});

server.listen(PORT, () => {
  console.log('========================================');
  console.log('🎮  GUESSING GAME SERVER STARTED  🎮');
  console.log('========================================');
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
  console.log('========================================\n');
});


