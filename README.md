# 🎮 Guessing Game - Real-Time Multiplayer Game

A real-time multiplayer guessing game built with Node.js, Express, and Socket.io. Players compete to guess the correct answer to questions set by a rotating game master.

## 📋 Features

- ✅ Real-time multiplayer gameplay using Socket.io
- ✅ Chat-like interface for game interactions
- ✅ Rotating game master system
- ✅ Score tracking and leaderboard
- ✅ 3 attempts per player per round
- ✅ 60-second time limit per round
- ✅ Points system (10 points for correct answers)
- ✅ Live player count and status updates
- ✅ Session-based game rooms
- ✅ Automatic session cleanup

## 🛠️ Technology Stack

- **Backend**: Node.js with Express
- **Real-time Communication**: Socket.io
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Data Storage**: In-memory (Map-based)

## 📁 Project Structure

```
guessing-game/
├── server.js              # Main server file with Socket.io event handlers
├── gameManager.js         # Game logic and session management
├── package.json           # Project dependencies
├── public/                # Client-side files
│   ├── index.html        # Main UI
│   ├── style.css         # Styling
│   └── app.js            # Client-side JavaScript
└── README.md             # This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

   For development with auto-reload:
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   ```
   http://localhost:3000
   ```

## 🎯 How to Play

### Creating a Session

1. Enter your name
2. Enter a unique session ID
3. Click "Create Session"
4. You become the Game Master 👑

### Joining a Session

1. Enter your name
2. Enter the session ID shared by the game master
3. Click "Join Session"
4. Wait for the game to start

### Game Master Responsibilities

1. **Set Question**: Create a question and provide the correct answer
2. **Start Game**: Begin the round once at least 2 players are connected
3. **Observe**: Watch as players submit their guesses
4. **Rotate**: After the round ends, the next player becomes the game master

### Playing as a Regular Player

1. **Wait**: Wait for the game master to start the round
2. **Read**: Read the question displayed
3. **Guess**: Submit your answer (you have 3 attempts)
4. **Compete**: Try to be the first to guess correctly!

### Scoring System

- **Correct Answer**: 10 points
- **Wrong Answer**: 0 points
- **Timeout**: 0 points for all players

## 📡 Socket.io Events

### Client to Server Events

| Event | Payload | Description |
|-------|---------|-------------|
| `session:create` | `{ sessionId, playerName }` | Create a new game session |
| `session:join` | `{ sessionId, playerName }` | Join an existing session |
| `session:leave` | - | Leave current session |
| `question:set` | `{ sessionId, question, answer }` | Set question/answer (GM only) |
| `game:start` | `{ sessionId }` | Start the game round (GM only) |
| `guess:submit` | `{ sessionId, guess }` | Submit a guess |
| `chat:message` | `{ sessionId, message }` | Send chat message |
| `scoreboard:request` | `{ sessionId }` | Request current scoreboard |

### Server to Client Events

| Event | Description |
|-------|-------------|
| `session:created` | Session successfully created |
| `session:joined` | Successfully joined a session |
| `session:updated` | Session state changed |
| `players:updated` | Player list changed |
| `scoreboard:updated` | Scoreboard updated |
| `player:joined` | New player joined |
| `player:left` | Player left session |
| `question:ready` | Question has been set |
| `game:started` | Game round started |
| `guess:attempted` | Player submitted a guess |
| `guess:result` | Result of your guess |
| `game:ended` | Game round ended |
| `chat:message` | Chat message received |

## 🏗️ Architecture Explained

### 1. GameManager (`gameManager.js`)

The `GameManager` class is the core of the application's business logic:

- **Session Management**: Creates, updates, and deletes game sessions
- **Player Management**: Handles player joining, leaving, and rotation
- **Game State**: Tracks whether game is waiting, in-progress, or ended
- **Validation**: Ensures all game rules are followed
- **Scoring**: Manages player scores and attempts

**Key Methods:**
- `createSession()`: Initialize a new game session with a game master
- `joinSession()`: Add a player to an existing session
- `setQuestion()`: Store the question and answer (game master only)
- `startGame()`: Begin a game round (validates requirements)
- `submitGuess()`: Process a player's guess and check correctness
- `endGameWithWinner()`: Award points and rotate game master
- `endGameWithTimeout()`: Handle time expiration
- `rotateGameMaster()`: Pass game master role to next player

### 2. Server (`server.js`)

The Express server with Socket.io integration:

- **HTTP Server**: Serves static files from the `public` directory
- **Socket.io Server**: Handles real-time bidirectional communication
- **Event Handlers**: Processes all game events and emits updates
- **Broadcasting**: Notifies all players in a session about changes
- **Timer Management**: Implements the 60-second countdown

**Key Features:**
- Room-based communication (each session is a Socket.io room)
- Error handling with specific error events
- Automatic cleanup on player disconnect
- Session validation for all operations

### 3. Client (`public/app.js`)

The frontend JavaScript handles:

- **UI State Management**: Shows/hides different game states
- **Socket Event Listeners**: Responds to server events
- **User Input Handling**: Validates and sends user actions
- **Real-time Updates**: Updates UI based on server broadcasts
- **Timer Display**: Shows countdown during active games

### 4. Game Flow

```
1. Game Master creates session
   ↓
2. Players join session
   ↓
3. Game Master sets question & answer
   ↓
4. Game Master starts game (requires ≥2 players)
   ↓
5. Players submit guesses (3 attempts each)
   ↓
6. Game ends when:
   - A player guesses correctly (10 points awarded)
   - 60 seconds elapse (no points)
   ↓
7. Next player becomes Game Master
   ↓
8. Return to step 3
```

## 🔒 Input Validation

All inputs are validated both client-side and server-side:

- **Player Names**: Cannot be empty
- **Session IDs**: Cannot be empty, must be unique for creation
- **Questions**: Cannot be empty
- **Answers**: Cannot be empty, normalized to lowercase
- **Guesses**: Cannot be empty, normalized for comparison
- **Attempts**: Limited to 3 per player per round
- **Game Start**: Requires ≥2 players and a question set

## 🎨 UI Features

- **Responsive Design**: Works on desktop and mobile
- **Real-time Updates**: Player list, scoreboard, and chat update instantly
- **Visual Feedback**: Color-coded messages (success, error, system)
- **Timer Display**: Visual countdown with color changes
- **Game Master Badge**: Special styling for the game master
- **Activity Feed**: Chat-like interface showing all game events

## 🔧 Configuration

Default settings (can be modified in code):

- **Port**: 3000 (set via `PORT` environment variable)
- **Time Limit**: 60 seconds per round
- **Attempts**: 3 per player per round
- **Points for Win**: 10 points
- **Minimum Players**: 2 players to start

## 📝 Game Rules

1. **Starting a Session**:
   - Must have at least 2 players
   - Game master must set a question and answer
   
2. **During the Game**:
   - No new players can join while game is in progress
   - Each player gets 3 attempts
   - Game master cannot submit guesses
   
3. **Winning**:
   - First player to guess correctly wins 10 points
   - Other players cannot continue guessing after someone wins
   
4. **Timeout**:
   - If 60 seconds pass, game ends with no winner
   - Answer is revealed to all players
   
5. **Game Master Rotation**:
   - After each round, the next player becomes game master
   - Rotation is circular (wraps around to first player)
   
6. **Session Deletion**:
   - Session is automatically deleted when last player leaves

## 🐛 Error Handling

The application includes comprehensive error handling:

- **Network Errors**: Handles disconnections gracefully
- **Invalid Input**: Validates all user input
- **Game State Errors**: Prevents invalid actions (e.g., joining during game)
- **Permission Errors**: Ensures only game master can perform certain actions
- **Session Errors**: Handles non-existent or deleted sessions

## 🚀 Future Enhancements

Potential improvements:

- [ ] Add database persistence (MongoDB, PostgreSQL)
- [ ] Implement user authentication
- [ ] Add different game modes (multiple choice, hints, etc.)
- [ ] Custom time limits and attempt counts
- [ ] Private sessions with passwords
- [ ] Game history and statistics
- [ ] Achievements and badges
- [ ] Sound effects and animations
- [ ] Mobile app (React Native)
- [ ] Multiple rounds before score reset

## 📄 License

ISC

## 👨‍💻 Author

Built as a backend demonstration project showcasing real-time multiplayer game development.

---

**Enjoy playing! 🎮**

