/**
 * app.js - Client-side JavaScript
 * 
 * This file handles:
 * - Socket.io connection and event handling
 * - UI state management
 * - User interactions
 * - Real-time updates
 */

// Socket.io connection
const socket = io();

// State management
let currentSessionId = null;
let currentPlayerName = null;
let isGameMaster = false;
let gameState = 'waiting';
let attemptsRemaining = 3;
let gameTimer = null;
let timeRemaining = 60;

// DOM Elements - Login Screen
const loginScreen = document.getElementById('loginScreen');
const gameScreen = document.getElementById('gameScreen');
const playerNameInput = document.getElementById('playerName');
const sessionIdInput = document.getElementById('sessionId');
const createSessionBtn = document.getElementById('createSessionBtn');
const joinSessionBtn = document.getElementById('joinSessionBtn');
const loginError = document.getElementById('loginError');

// DOM Elements - Game Screen
const currentSessionIdSpan = document.getElementById('currentSessionId');
const playerCountSpan = document.getElementById('playerCount');
const currentRoundSpan = document.getElementById('currentRound');
const leaveSessionBtn = document.getElementById('leaveSessionBtn');
const playersListDiv = document.getElementById('playersList');
const scoreboardDiv = document.getElementById('scoreboard');
const chatMessagesDiv = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendChatBtn = document.getElementById('sendChatBtn');

// DOM Elements - Game States
const waitingState = document.getElementById('waitingState');
const gameMasterControls = document.getElementById('gameMasterControls');
const playerGameControls = document.getElementById('playerGameControls');
const gameEndedState = document.getElementById('gameEndedState');

// DOM Elements - Game Master
const setupControls = document.getElementById('setupControls');
const observeControls = document.getElementById('observeControls');
const questionInput = document.getElementById('questionInput');
const answerInput = document.getElementById('answerInput');
const setQuestionBtn = document.getElementById('setQuestionBtn');
const startGameBtn = document.getElementById('startGameBtn');
const questionError = document.getElementById('questionError');

// DOM Elements - Player
const gameQuestion = document.getElementById('gameQuestion');
const guessInput = document.getElementById('guessInput');
const submitGuessBtn = document.getElementById('submitGuessBtn');
const attemptsRemainingSpan = document.getElementById('attemptsRemaining');
const guessError = document.getElementById('guessError');
const guessSuccess = document.getElementById('guessSuccess');

/**
 * Utility Functions
 */
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function showError(element, message) {
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => {
        element.classList.remove('show');
    }, 5000);
}

function showSuccess(element, message) {
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => {
        element.classList.remove('show');
    }, 5000);
}

function addChatMessage(message, type = 'normal') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${type}`;
    messageDiv.textContent = message;
    chatMessagesDiv.appendChild(messageDiv);
    chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
}

function addChatMessageWithSender(sender, message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'chat-message';
    messageDiv.innerHTML = `<span class="sender">${sender}:</span>${message}`;
    chatMessagesDiv.appendChild(messageDiv);
    chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
}

function updateGameState(state) {
    // Hide all states
    waitingState.style.display = 'none';
    gameMasterControls.style.display = 'none';
    playerGameControls.style.display = 'none';
    gameEndedState.style.display = 'none';

    gameState = state;

    if (state === 'waiting') {
        if (isGameMaster) {
            gameMasterControls.style.display = 'block';
            setupControls.style.display = 'block';
            observeControls.style.display = 'none';
        } else {
            waitingState.style.display = 'block';
        }
    } else if (state === 'in-progress') {
        if (isGameMaster) {
            gameMasterControls.style.display = 'block';
            setupControls.style.display = 'none';
            observeControls.style.display = 'block';
        } else {
            playerGameControls.style.display = 'block';
            attemptsRemaining = 3;
            attemptsRemainingSpan.textContent = attemptsRemaining;
        }
    } else if (state === 'ended') {
        gameEndedState.style.display = 'block';
    }
}

function startTimer() {
    timeRemaining = 60;
    updateTimerDisplay();
    
    gameTimer = setInterval(() => {
        timeRemaining--;
        updateTimerDisplay();
        
        if (timeRemaining <= 0) {
            clearInterval(gameTimer);
        }
    }, 1000);
}

function updateTimerDisplay() {
    const timerDisplays = document.querySelectorAll('.timer');
    timerDisplays.forEach(display => {
        display.textContent = `Time: ${timeRemaining}s`;
        
        if (timeRemaining <= 10) {
            display.style.color = '#dc3545';
        } else if (timeRemaining <= 30) {
            display.style.color = '#ffc107';
        } else {
            display.style.color = '#28a745';
        }
    });
}

function stopTimer() {
    if (gameTimer) {
        clearInterval(gameTimer);
        gameTimer = null;
    }
}

/**
 * Event Listeners - Login Screen
 */
createSessionBtn.addEventListener('click', () => {
    const playerName = playerNameInput.value.trim();
    const sessionId = sessionIdInput.value.trim();

    if (!playerName || !sessionId) {
        showError(loginError, 'Please enter both name and session ID');
        return;
    }

    socket.emit('session:create', { sessionId, playerName });
});

joinSessionBtn.addEventListener('click', () => {
    const playerName = playerNameInput.value.trim();
    const sessionId = sessionIdInput.value.trim();

    if (!playerName || !sessionId) {
        showError(loginError, 'Please enter both name and session ID');
        return;
    }

    socket.emit('session:join', { sessionId, playerName });
});

/**
 * Event Listeners - Game Screen
 */
leaveSessionBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to leave the session?')) {
        socket.emit('session:leave');
        location.reload();
    }
});

setQuestionBtn.addEventListener('click', () => {
    const question = questionInput.value.trim();
    const answer = answerInput.value.trim();

    if (!question || !answer) {
        showError(questionError, 'Please enter both question and answer');
        return;
    }

    socket.emit('question:set', {
        sessionId: currentSessionId,
        question,
        answer
    });
});

startGameBtn.addEventListener('click', () => {
    socket.emit('game:start', { sessionId: currentSessionId });
});

submitGuessBtn.addEventListener('click', () => {
    const guess = guessInput.value.trim();

    if (!guess) {
        showError(guessError, 'Please enter a guess');
        return;
    }

    socket.emit('guess:submit', {
        sessionId: currentSessionId,
        guess
    });

    guessInput.value = '';
});

guessInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        submitGuessBtn.click();
    }
});

sendChatBtn.addEventListener('click', () => {
    const message = chatInput.value.trim();

    if (!message) return;

    socket.emit('chat:message', {
        sessionId: currentSessionId,
        message
    });

    chatInput.value = '';
});

chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendChatBtn.click();
    }
});

/**
 * Socket Event Handlers
 */

// Session Created
socket.on('session:created', (data) => {
    currentSessionId = data.sessionId;
    currentPlayerName = data.playerName;
    isGameMaster = true;

    currentSessionIdSpan.textContent = currentSessionId;
    showScreen('gameScreen');
    updateGameState('waiting');
    addChatMessage('Session created! You are the game master.', 'system');
});

// Session Joined
socket.on('session:joined', (data) => {
    currentSessionId = data.sessionId;
    currentPlayerName = data.playerName;
    isGameMaster = data.isGameMaster;

    currentSessionIdSpan.textContent = currentSessionId;
    showScreen('gameScreen');
    updateGameState('waiting');
    addChatMessage('Successfully joined the session!', 'system');
});

// Session Updated
socket.on('session:updated', (data) => {
    playerCountSpan.textContent = data.playerCount;
    currentRoundSpan.textContent = data.currentRound;
    
    // Update game master status
    isGameMaster = (socket.id === data.gameMasterId);
    
    // Update game state
    updateGameState(data.state);
});

// Players Updated
socket.on('players:updated', (data) => {
    playersListDiv.innerHTML = '';
    
    data.players.forEach(player => {
        const playerDiv = document.createElement('div');
        playerDiv.className = `player-item ${player.isGameMaster ? 'game-master' : ''}`;
        
        const playerNameSpan = document.createElement('span');
        playerNameSpan.className = 'player-name';
        playerNameSpan.textContent = player.name;
        
        playerDiv.appendChild(playerNameSpan);
        
        if (player.isGameMaster) {
            const badge = document.createElement('span');
            badge.className = 'player-badge';
            badge.innerHTML = '<svg class="icon" style="width: 12px; height: 12px; margin-right: 4px;"><use href="#icon-crown"></use></svg>Master';
            playerDiv.appendChild(badge);
        }
        
        playersListDiv.appendChild(playerDiv);
    });
});

// Scoreboard Updated
socket.on('scoreboard:updated', (data) => {
    scoreboardDiv.innerHTML = '';
    
    data.scoreboard.forEach((player, index) => {
        const scoreDiv = document.createElement('div');
        scoreDiv.className = 'score-item';
        
        const playerInfo = document.createElement('span');
        playerInfo.textContent = `${index + 1}. ${player.name}`;
        
        const scoreValue = document.createElement('span');
        scoreValue.className = 'score-value';
        scoreValue.textContent = `${player.score} pts`;
        
        scoreDiv.appendChild(playerInfo);
        scoreDiv.appendChild(scoreValue);
        
        scoreboardDiv.appendChild(scoreDiv);
    });
});

// Player Joined
socket.on('player:joined', (data) => {
    addChatMessage(`${data.playerName} joined the session!`, 'system');
});

// Player Left
socket.on('player:left', (data) => {
    addChatMessage(`${data.playerName} left the session.`, 'system');
});

// Question Ready
socket.on('question:ready', (data) => {
    addChatMessage(data.message, 'system');
    if (isGameMaster) {
        startGameBtn.style.display = 'block';
    }
});

// Game Started
socket.on('game:started', (data) => {
    addChatMessage(`Round ${data.round} started! Time limit: ${data.timeLimit} seconds`, 'system');
    
    if (isGameMaster) {
        document.getElementById('gmQuestion').textContent = data.question;
        document.getElementById('gmAnswer').textContent = answerInput.value;
    } else {
        gameQuestion.textContent = data.question;
    }
    
    startTimer();
    updateGameState('in-progress');
});

// Guess Attempted
socket.on('guess:attempted', (data) => {
    if (data.isCorrect) {
        addChatMessage(`${data.playerName} guessed correctly!`, 'success');
    } else {
        addChatMessage(`${data.playerName} guessed incorrectly. ${data.attemptsRemaining} attempts remaining.`, 'system');
    }
});

// Guess Result
socket.on('guess:result', (data) => {
    attemptsRemaining = data.attemptsRemaining;
    attemptsRemainingSpan.textContent = attemptsRemaining;
    
    if (data.isCorrect) {
        showSuccess(guessSuccess, 'Correct! You won!');
        submitGuessBtn.disabled = true;
        guessInput.disabled = true;
    } else {
        if (attemptsRemaining > 0) {
            showError(guessError, `Wrong! ${attemptsRemaining} attempts remaining.`);
        } else {
            showError(guessError, 'No more attempts! Wait for the result.');
            submitGuessBtn.disabled = true;
            guessInput.disabled = true;
        }
    }
});

// Game Ended
socket.on('game:ended', (data) => {
    stopTimer();
    
    if (data.hasWinner) {
        document.getElementById('endGameTitle').textContent = 
            (socket.id === data.winner.id) ? 'You Won!' : `${data.winner.name} Won!`;
        document.getElementById('endGameMessage').textContent = 
            `${data.winner.name} got the correct answer and earned 10 points!`;
    } else {
        document.getElementById('endGameTitle').textContent = 'Time Expired!';
        document.getElementById('endGameMessage').textContent = 
            data.message || 'No one guessed the answer in time.';
    }
    
    document.getElementById('revealedAnswer').textContent = data.answer;
    
    updateGameState('ended');
    
    // Re-enable inputs for next round
    submitGuessBtn.disabled = false;
    guessInput.disabled = false;
    
    // Reset game master controls
    if (isGameMaster) {
        questionInput.value = '';
        answerInput.value = '';
        startGameBtn.style.display = 'none';
    }
    
    setTimeout(() => {
        updateGameState('waiting');
    }, 5000);
});

// Chat Message
socket.on('chat:message', (data) => {
    addChatMessageWithSender(data.playerName, data.message);
});

// Error Handlers
socket.on('session:create:error', (data) => {
    showError(loginError, data.message);
});

socket.on('session:join:error', (data) => {
    showError(loginError, data.message);
});

socket.on('question:set:error', (data) => {
    showError(questionError, data.message);
});

socket.on('game:start:error', (data) => {
    alert(data.message);
});

socket.on('guess:submit:error', (data) => {
    showError(guessError, data.message);
});

socket.on('error', (data) => {
    console.error('Socket error:', data);
});

// Connection Events
socket.on('connect', () => {
    console.log('Connected to server');
});

socket.on('disconnect', () => {
    console.log('Disconnected from server');
    addChatMessage('Disconnected from server', 'error');
});

