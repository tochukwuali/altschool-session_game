class Player {
  constructor(id, name, isGameMaster = false) {
    this.id = id;
    this.name = name;
    this.score = 0;
    this.attempts = 0;
    this.isGameMaster = isGameMaster;
    this.joinedAt = Date.now();
  }
}

module.exports = Player;


