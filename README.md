# Guessing Game

A real-time multiplayer guessing game built with Node.js, Express, and Socket.io.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```

3. Open http://localhost:3000 in your browser

## How to Play

1. **Create Session**: Enter your name and a session ID, click "Create Session"
2. **Join Session**: Other players enter the same session ID and click "Join Session"
3. **Set Question**: Game master sets a question and answer
4. **Start Game**: Game master starts the round (needs at least 2 players)
5. **Guess**: Players have 3 attempts to guess the correct answer
6. **Win**: First correct guess wins 10 points
7. **Rotate**: Next player becomes game master for the next round

## Game Rules

- 60 second time limit per round
- 3 attempts per player
- Game master cannot guess
- No joining during active games
- Session deleted when all players leave

