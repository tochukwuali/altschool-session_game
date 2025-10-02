const { GAME } = require('../constants');

class Session {
  constructor(id, gameMasterId, gameMasterName) {
    this.id = id;
    this.gameMasterId = gameMasterId;
    this.players = new Map();
    this.state = GAME.STATES.WAITING;
    this.question = null;
    this.answer = null;
    this.timer = null;
    this.gameStartTime = null;
    this.currentRound = 0;
    this.createdAt = Date.now();
  }
}

module.exports = Session;


