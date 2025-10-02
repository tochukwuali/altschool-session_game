const { GAME } = require('./constants');
const Player = require('./models/Player');
const Session = require('./models/Session');

class GameManager {
  constructor() {
    this.sessions = new Map();
  }

  createSession(sessionId, gameMasterId, gameMasterName) {
    if (this.sessions.has(sessionId)) {
      throw new Error('Session already exists');
    }

    const session = new Session(sessionId, gameMasterId, gameMasterName);

    // Add game master as first player
    session.players.set(gameMasterId, new Player(gameMasterId, gameMasterName, true));

    this.sessions.set(sessionId, session);
    return session;
  }

  joinSession(sessionId, playerId, playerName) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session does not exist');
    }
    if (session.state === GAME.STATES.IN_PROGRESS) {
      throw new Error('Cannot join: Game is already in progress');
    }
    if (session.players.has(playerId)) {
      throw new Error('Player already in session');
    }

    session.players.set(playerId, new Player(playerId, playerName, false));
    return session;
  }

  leaveSession(sessionId, playerId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return null;
    }

    session.players.delete(playerId);

    if (session.players.size === 0) {
      this.deleteSession(sessionId);
      return null;
    }

    if (playerId === session.gameMasterId) {
      const newMaster = Array.from(session.players.values())[0];
      newMaster.isGameMaster = true;
      session.gameMasterId = newMaster.id;
      session.players.forEach((player, id) => {
        player.isGameMaster = (id === session.gameMasterId);
      });
    }

    return session;
  }

  setQuestion(sessionId, gameMasterId, question, answer) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session does not exist');
    }
    if (session.gameMasterId !== gameMasterId) {
      throw new Error('Only game master can set questions');
    }
    if (session.state === GAME.STATES.IN_PROGRESS) {
      throw new Error('Cannot change question while game is in progress');
    }
    if (!question || question.trim().length === 0) {
      throw new Error('Question cannot be empty');
    }
    if (!answer || answer.trim().length === 0) {
      throw new Error('Answer cannot be empty');
    }

    session.question = question.trim();
    session.answer = answer.trim().toLowerCase();
    return session;
  }

  startGame(sessionId, gameMasterId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session does not exist');
    }
    if (session.gameMasterId !== gameMasterId) {
      throw new Error('Only game master can start the game');
    }
    if (session.state === GAME.STATES.IN_PROGRESS) {
      throw new Error('Game is already in progress');
    }
    if (session.players.size < GAME.MIN_PLAYERS) {
      throw new Error('Need at least 2 players to start the game');
    }
    if (!session.question || !session.answer) {
      throw new Error('Question and answer must be set before starting');
    }

    session.players.forEach(player => { player.attempts = 0; });
    session.state = GAME.STATES.IN_PROGRESS;
    session.gameStartTime = Date.now();
    session.currentRound++;
    return session;
  }

  submitGuess(sessionId, playerId, guess) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session does not exist');
    }
    if (session.state !== GAME.STATES.IN_PROGRESS) {
      throw new Error('Game is not in progress');
    }
    const player = session.players.get(playerId);
    if (!player) {
      throw new Error('Player not in session');
    }
    if (player.isGameMaster) {
      throw new Error('Game master cannot guess');
    }
    if (!guess || guess.trim().length === 0) {
      throw new Error('Guess cannot be empty');
    }
    if (player.attempts >= GAME.ATTEMPTS) {
      throw new Error('No attempts remaining');
    }

    player.attempts++;
    const normalizedGuess = guess.trim().toLowerCase();
    const isCorrect = normalizedGuess === session.answer;

    return {
      isCorrect,
      attemptsRemaining: GAME.ATTEMPTS - player.attempts,
      playerName: player.name,
      guess: guess.trim()
    };
  }

  endGameWithWinner(sessionId, winnerId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session does not exist');
    }
    const winner = session.players.get(winnerId);
    if (!winner) {
      throw new Error('Winner not found in session');
    }
    winner.score += GAME.POINTS_WIN;
    session.state = GAME.STATES.ENDED;
    this.rotateGameMaster(sessionId);
    return {
      hasWinner: true,
      winner: { id: winner.id, name: winner.name, score: winner.score },
      answer: session.answer,
      roundDuration: Date.now() - session.gameStartTime
    };
  }

  endGameWithTimeout(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session does not exist');
    }
    session.state = GAME.STATES.ENDED;
    this.rotateGameMaster(sessionId);
    return {
      hasWinner: false,
      answer: session.answer,
      roundDuration: Date.now() - session.gameStartTime
    };
  }

  rotateGameMaster(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) { return; }
    const playerIds = Array.from(session.players.keys());
    const currentMasterIndex = playerIds.indexOf(session.gameMasterId);
    const nextMasterIndex = (currentMasterIndex + 1) % playerIds.length;
    const newMasterId = playerIds[nextMasterIndex];
    session.players.forEach((player, id) => { player.isGameMaster = (id === newMasterId); });
    session.gameMasterId = newMasterId;
    session.question = null;
    session.answer = null;
    session.state = GAME.STATES.WAITING;
  }

  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  deleteSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session && session.timer) { clearTimeout(session.timer); }
    this.sessions.delete(sessionId);
  }

  getPlayerList(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) { return []; }
    return Array.from(session.players.values()).map(player => ({
      id: player.id,
      name: player.name,
      score: player.score,
      isGameMaster: player.isGameMaster,
      attempts: player.attempts
    }));
  }

  getScoreboard(sessionId) {
    const players = this.getPlayerList(sessionId);
    return players.sort((a, b) => b.score - a.score);
  }
}

module.exports = new GameManager();


