# 📡 API Documentation - Guessing Game

## Overview

This document provides detailed information about the Socket.io events used in the Guessing Game application.

## Connection

Connect to the Socket.io server:

```javascript
const socket = io('http://localhost:3000');
```

## Client → Server Events

### 1. Create Session

**Event Name**: `session:create`

**Description**: Creates a new game session with the sender as the game master.

**Payload**:
```javascript
{
  sessionId: string,    // Unique identifier for the session
  playerName: string    // Name of the player creating the session
}
```

**Validation**:
- Both `sessionId` and `playerName` must be non-empty strings
- `sessionId` must be unique (not already exist)

**Response Events**:
- Success: `session:created`
- Error: `session:create:error`

**Example**:
```javascript
socket.emit('session:create', {
  sessionId: 'game123',
  playerName: 'Alice'
});
```

---

### 2. Join Session

**Event Name**: `session:join`

**Description**: Join an existing game session as a player.

**Payload**:
```javascript
{
  sessionId: string,    // Session to join
  playerName: string    // Name of the joining player
}
```

**Validation**:
- Both `sessionId` and `playerName` must be non-empty strings
- Session must exist
- Game must not be in progress

**Response Events**:
- Success: `session:joined`
- Error: `session:join:error`

**Example**:
```javascript
socket.emit('session:join', {
  sessionId: 'game123',
  playerName: 'Bob'
});
```

---

### 3. Set Question

**Event Name**: `question:set`

**Description**: Set the question and answer for the next round (Game Master only).

**Payload**:
```javascript
{
  sessionId: string,    // Current session
  question: string,     // The question to ask
  answer: string        // The correct answer
}
```

**Validation**:
- Only game master can set questions
- Game must not be in progress
- Both `question` and `answer` must be non-empty strings
- Answer is normalized to lowercase

**Response Events**:
- Success: `question:ready` (broadcast to all)
- Error: `question:set:error`

**Example**:
```javascript
socket.emit('question:set', {
  sessionId: 'game123',
  question: 'What is the capital of France?',
  answer: 'Paris'
});
```

---

### 4. Start Game

**Event Name**: `game:start`

**Description**: Start the game round (Game Master only).

**Payload**:
```javascript
{
  sessionId: string     // Session to start
}
```

**Validation**:
- Only game master can start the game
- Must have at least 2 players
- Question and answer must be set
- Game must not already be in progress

**Response Events**:
- Success: `game:started` (broadcast to all)
- Error: `game:start:error`

**Example**:
```javascript
socket.emit('game:start', {
  sessionId: 'game123'
});
```

---

### 5. Submit Guess

**Event Name**: `guess:submit`

**Description**: Submit a guess for the current question.

**Payload**:
```javascript
{
  sessionId: string,    // Current session
  guess: string         // Player's guess
}
```

**Validation**:
- Game must be in progress
- Player must not be the game master
- Player must have attempts remaining (max 3)
- Guess must be non-empty string
- Guess is normalized to lowercase for comparison

**Response Events**:
- `guess:result` (to sender)
- `guess:attempted` (broadcast to all)
- `game:ended` (if guess is correct)
- Error: `guess:submit:error`

**Example**:
```javascript
socket.emit('guess:submit', {
  sessionId: 'game123',
  guess: 'Paris'
});
```

---

### 6. Send Chat Message

**Event Name**: `chat:message`

**Description**: Send a chat message to all players in the session.

**Payload**:
```javascript
{
  sessionId: string,    // Current session
  message: string       // Message content
}
```

**Validation**:
- Player must be in the session
- Message must be non-empty string

**Response Events**:
- `chat:message` (broadcast to all including sender)

**Example**:
```javascript
socket.emit('chat:message', {
  sessionId: 'game123',
  message: 'Good luck everyone!'
});
```

---

### 7. Request Scoreboard

**Event Name**: `scoreboard:request`

**Description**: Request the current scoreboard for the session.

**Payload**:
```javascript
{
  sessionId: string     // Session ID
}
```

**Response Events**:
- `scoreboard:updated`

**Example**:
```javascript
socket.emit('scoreboard:request', {
  sessionId: 'game123'
});
```

---

### 8. Leave Session

**Event Name**: `session:leave`

**Description**: Leave the current session.

**Payload**: None

**Side Effects**:
- Player is removed from session
- If player was game master, role is transferred
- Session is deleted if no players remain
- `player:left` broadcast to remaining players

**Example**:
```javascript
socket.emit('session:leave');
```

---

## Server → Client Events

### 1. Session Created

**Event Name**: `session:created`

**Description**: Confirmation that session was created successfully.

**Payload**:
```javascript
{
  sessionId: string,        // ID of created session
  gameMasterId: string,     // Socket ID of game master
  playerName: string        // Name of the player
}
```

---

### 2. Session Joined

**Event Name**: `session:joined`

**Description**: Confirmation that player joined the session.

**Payload**:
```javascript
{
  sessionId: string,        // ID of joined session
  playerName: string,       // Player's name
  gameMasterId: string,     // Current game master's socket ID
  isGameMaster: boolean     // Whether this player is game master
}
```

---

### 3. Session Updated

**Event Name**: `session:updated`

**Description**: Broadcast when session state changes (sent to all players).

**Payload**:
```javascript
{
  sessionId: string,        // Session ID
  state: string,            // 'waiting' | 'in-progress' | 'ended'
  playerCount: number,      // Number of players
  players: Array,           // Array of player objects
  gameMasterId: string,     // Current game master
  hasQuestion: boolean,     // Whether question is set
  currentRound: number      // Current round number
}
```

---

### 4. Players Updated

**Event Name**: `players:updated`

**Description**: Broadcast when player list changes.

**Payload**:
```javascript
{
  players: [
    {
      id: string,           // Socket ID
      name: string,         // Player name
      score: number,        // Current score
      isGameMaster: boolean,// Game master status
      attempts: number      // Attempts used in current round
    }
  ],
  count: number             // Total player count
}
```

---

### 5. Scoreboard Updated

**Event Name**: `scoreboard:updated`

**Description**: Broadcast scoreboard sorted by score.

**Payload**:
```javascript
{
  scoreboard: [
    {
      id: string,           // Socket ID
      name: string,         // Player name
      score: number,        // Current score
      isGameMaster: boolean // Game master status
    }
  ]
}
```

---

### 6. Player Joined

**Event Name**: `player:joined`

**Description**: Broadcast when a new player joins.

**Payload**:
```javascript
{
  playerId: string,         // Socket ID of new player
  playerName: string        // Name of new player
}
```

---

### 7. Player Left

**Event Name**: `player:left`

**Description**: Broadcast when a player leaves.

**Payload**:
```javascript
{
  playerId: string,         // Socket ID of departing player
  playerName: string        // Name of departing player
}
```

---

### 8. Question Ready

**Event Name**: `question:ready`

**Description**: Broadcast when game master sets a question.

**Payload**:
```javascript
{
  message: string           // Notification message
}
```

---

### 9. Game Started

**Event Name**: `game:started`

**Description**: Broadcast when game round begins.

**Payload**:
```javascript
{
  question: string,         // The question to answer
  timeLimit: number,        // Time limit in seconds (60)
  round: number             // Round number
}
```

---

### 10. Guess Attempted

**Event Name**: `guess:attempted`

**Description**: Broadcast when any player submits a guess.

**Payload**:
```javascript
{
  playerName: string,           // Name of player who guessed
  attemptsRemaining: number,    // Attempts left for this player
  isCorrect: boolean            // Whether guess was correct
}
```

---

### 11. Guess Result

**Event Name**: `guess:result`

**Description**: Sent only to the player who submitted the guess.

**Payload**:
```javascript
{
  isCorrect: boolean,           // Whether guess was correct
  attemptsRemaining: number,    // Attempts remaining
  guess: string                 // The submitted guess
}
```

---

### 12. Game Ended

**Event Name**: `game:ended`

**Description**: Broadcast when the game round ends.

**Payload** (with winner):
```javascript
{
  hasWinner: true,
  winner: {
    id: string,                 // Winner's socket ID
    name: string,               // Winner's name
    score: number               // Winner's new score
  },
  answer: string,               // The correct answer
  duration: number              // Round duration in ms
}
```

**Payload** (timeout):
```javascript
{
  hasWinner: false,
  answer: string,               // The correct answer
  message: string,              // Timeout message
  duration: number              // Round duration in ms
}
```

---

### 13. Chat Message

**Event Name**: `chat:message`

**Description**: Broadcast chat message to all players.

**Payload**:
```javascript
{
  playerName: string,           // Sender's name
  message: string,              // Message content
  timestamp: number             // Unix timestamp
}
```

---

## Error Events

All error events follow this pattern:

**Event Names**:
- `session:create:error`
- `session:join:error`
- `question:set:error`
- `game:start:error`
- `guess:submit:error`
- `error` (generic)

**Payload**:
```javascript
{
  error: true,
  message: string               // Error description
}
```

---

## Connection Events

### Connected

**Event Name**: `connect`

**Description**: Fired when socket connects to server.

**Example**:
```javascript
socket.on('connect', () => {
  console.log('Connected:', socket.id);
});
```

---

### Disconnected

**Event Name**: `disconnect`

**Description**: Fired when socket disconnects from server.

**Example**:
```javascript
socket.on('disconnect', () => {
  console.log('Disconnected');
});
```

---

## Example Usage Flow

```javascript
// 1. Connect to server
const socket = io('http://localhost:3000');

// 2. Create a session
socket.emit('session:create', {
  sessionId: 'myGame',
  playerName: 'Alice'
});

// 3. Listen for session created
socket.on('session:created', (data) => {
  console.log('Session created:', data.sessionId);
});

// 4. Set question (as game master)
socket.emit('question:set', {
  sessionId: 'myGame',
  question: 'What is 2+2?',
  answer: '4'
});

// 5. Start game when ready
socket.emit('game:start', {
  sessionId: 'myGame'
});

// 6. Listen for game started
socket.on('game:started', (data) => {
  console.log('Question:', data.question);
  // Players can now submit guesses
});

// 7. Submit guess (as player)
socket.emit('guess:submit', {
  sessionId: 'myGame',
  guess: '4'
});

// 8. Listen for game ended
socket.on('game:ended', (data) => {
  if (data.hasWinner) {
    console.log('Winner:', data.winner.name);
  }
  console.log('Answer:', data.answer);
});
```

---

## Data Models

### Player Object
```javascript
{
  id: string,              // Socket ID
  name: string,            // Player name
  score: number,           // Total score
  attempts: number,        // Attempts in current round
  isGameMaster: boolean,   // Game master status
  joinedAt: number         // Timestamp
}
```

### Session Object
```javascript
{
  id: string,              // Session ID
  gameMasterId: string,    // Current game master
  players: Map,            // Map of player objects
  state: string,           // 'waiting' | 'in-progress' | 'ended'
  question: string,        // Current question
  answer: string,          // Correct answer (lowercase)
  timer: Timeout,          // Timer reference
  gameStartTime: number,   // Start timestamp
  currentRound: number,    // Round counter
  createdAt: number        // Creation timestamp
}
```

---

## Rate Limits

Currently, there are no rate limits implemented. Consider adding rate limiting for:
- Session creation
- Guess submission
- Chat messages

## Security Considerations

1. **Input Validation**: All inputs are validated server-side
2. **Session Isolation**: Players can only interact with their current session
3. **Permission Checks**: Game master actions are verified
4. **XSS Prevention**: Sanitize user inputs in production
5. **CORS**: Currently allows all origins (restrict in production)

## Testing

Use Socket.io client to test events:

```javascript
// In browser console or Node.js
const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected!');
  
  // Test creating a session
  socket.emit('session:create', {
    sessionId: 'test123',
    playerName: 'Tester'
  });
});
```

---

**For more information, see the main README.md**

