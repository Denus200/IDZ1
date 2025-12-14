const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = 400;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const lengthEl = document.getElementById('length');
const highScoreEl = document.getElementById('highScore');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const resetBtn = document.getElementById('resetBtn');
const speedSlider = document.getElementById('speedSlider');
const speedLabel = document.getElementById('speedLabel');

let snake = [{ x: 10, y: 10 }];
let food = { x: 15, y: 15 };
let direction = { x: 1, y: 0 };
let score = 0;
let highScore = 0;
let isRunning = false;
let isPaused = false;
let speed = 150;
let gameLoop = null;

function generateFood() {
    let newFood;
    let isValid;
    do {
        isValid = true;
        newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
        for (let segment of snake) {
            if (segment.x === newFood.x && segment.y === newFood.y) {
                isValid = false;
                break;
            }
        }
    } while (!isValid);
    return newFood;
}

function findPath(start, target, snakeBody) {
    let queue = [[start]];
    let visited = new Set([`${start.x},${start.y}`]);
    let bodySet = new Set(snakeBody.map(s => `${s.x},${s.y}`));

    while (queue.length > 0) {
        let path = queue.shift();
        let current = path[path.length - 1];

        if (current.x === target.x && current.y === target.y) {
            return path;
        }

        const moves = [
            { x: 0, y: -1 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 }
        ];

        for (let move of moves) {
            let next = { x: current.x + move.x, y: current.y + move.y };
            let key = `${next.x},${next.y}`;

            if (next.x >= 0 && next.x < GRID_SIZE && next.y >= 0 && next.y < GRID_SIZE) {
                if (!visited.has(key) && !bodySet.has(key)) {
                    visited.add(key);
                    let newPath = [...path, next];
                    queue.push(newPath);
                }
            }
        }
    }
    return null;
}

function getSafeDirection(head, snakeBody) {
    const moves = [
        { x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }
    ];
    
    const center = { x: GRID_SIZE / 2, y: GRID_SIZE / 2 };
    moves.sort((a, b) => {
        const distA = Math.abs((head.x + a.x) - center.x) + Math.abs((head.y + a.y) - center.y);
        const distB = Math.abs((head.x + b.x) - center.x) + Math.abs((head.y + b.y) - center.y);
        return distA - distB;
    });

    for (let move of moves) {
        let next = { x: head.x + move.x, y: head.y + move.y };
        
        if (next.x >= 0 && next.x < GRID_SIZE && next.y >= 0 && next.y < GRID_SIZE) {
            let collision = snakeBody.some(s => s.x === next.x && s.y === next.y);
            if (!collision) return move;
        }
    }
    return moves[0];
}

function getBotDirection() {
    const head = snake[0];
    const path = findPath(head, food, snake);

    if (path && path.length > 1) {
        const next = path[1];
        return { x: next.x - head.x, y: next.y - head.y };
    } else {
        return getSafeDirection(head, snake);
    }
}

function update() {
    if (!isRunning || isPaused) return;

    const newDirection = getBotDirection();
    const head = snake[0];
    const newHead = {
        x: head.x + newDirection.x,
        y: head.y + newDirection.y
    };

    if (newHead.x < 0 || newHead.x >= GRID_SIZE || 
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
        endGame();
        return;
    }

    snake.unshift(newHead);

    if (newHead.x === food.x && newHead.y === food.y) {
        score += 10;
        food = generateFood();
        updateUI();
    } else {
        snake.pop();
    }

    direction = newDirection;
    draw();
}

function draw() {
    ctx.fillStyle = '#0f1219';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#1e2130';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
    }

    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff2e63';
    ctx.fillStyle = '#ff2e63';
    ctx.beginPath();
    ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 2,
        food.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2 - 4, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    snake.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? '#00ff88' : '#00cc6a';
        
        const padding = 1;
        ctx.fillRect(
            segment.x * CELL_SIZE + padding,
            segment.y * CELL_SIZE + padding,
            CELL_SIZE - padding * 2,
            CELL_SIZE - padding * 2
        );

        if (index === 0) {
            ctx.fillStyle = '#0f1219';
            const eyeSize = 4;
            ctx.fillRect(segment.x * CELL_SIZE + 5, segment.y * CELL_SIZE + 5, eyeSize, eyeSize);
            ctx.fillRect(segment.x * CELL_SIZE + 12, segment.y * CELL_SIZE + 5, eyeSize, eyeSize);
        }
    });
}

function updateUI() {
    scoreEl.textContent = score;
    lengthEl.textContent = snake.length;
    highScoreEl.textContent = highScore;
}

function endGame() {
    isRunning = false;
    isPaused = false;
    if (score > highScore) highScore = score;
    updateUI();
    clearInterval(gameLoop);
    
    startBtn.style.display = 'inline-block';
    pauseBtn.style.display = 'none';
    stopBtn.style.display = 'none';
    
    ctx.fillStyle = 'rgba(15, 18, 25, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2);
}

function stopGame() {
    if (!isRunning) return;
    
    isRunning = false;
    isPaused = false;
    if (score > highScore) highScore = score;
    updateUI();
    clearInterval(gameLoop);
    
    startBtn.style.display = 'inline-block';
    startBtn.innerHTML = '▶ Старт';
    pauseBtn.style.display = 'none';
    stopBtn.style.display = 'none';
    
    ctx.fillStyle = 'rgba(15, 18, 25, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 24px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText('Гру закінчена', canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = '16px Segoe UI';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Рекорд збережено!', canvas.width / 2, canvas.height / 2 + 20);
}

function startGame() {
    if (isRunning && !isPaused) return;
    
    if (isPaused) {
        isPaused = false;
        gameLoop = setInterval(update, speed);
        startBtn.style.display = 'none';
        pauseBtn.style.display = 'inline-block';
        stopBtn.style.display = 'inline-block';
        return;
    }

    resetGameData();
    isRunning = true;
    startBtn.style.display = 'none';
    pauseBtn.style.display = 'inline-block';
    stopBtn.style.display = 'inline-block';
    gameLoop = setInterval(update, speed);
}

function pauseGame() {
    if (!isRunning) return;
    isPaused = true;
    clearInterval(gameLoop);
    startBtn.style.display = 'inline-block';
    startBtn.innerHTML = '▶ Продовжити';
    pauseBtn.style.display = 'none';
}

function resetGame() {
    clearInterval(gameLoop);
    resetGameData();
    draw();
    startBtn.innerHTML = '▶ Старт';
    startBtn.style.display = 'inline-block';
    pauseBtn.style.display = 'none';
    stopBtn.style.display = 'none';
}

function resetGameData() {
    snake = [{ x: 10, y: 10 }];
    food = generateFood();
    direction = { x: 1, y: 0 };
    score = 0;
    isRunning = false;
    isPaused = false;
    updateUI();
}

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', pauseGame);
stopBtn.addEventListener('click', stopGame);
resetBtn.addEventListener('click', resetGame);

speedSlider.addEventListener('input', (e) => {
    speed = parseInt(e.target.value);
    const labels = {
        50: 'Дуже швидко',
        100: 'Швидко',
        150: 'Нормально',
        200: 'Повільно'
    };
    let label = 'Нормально';
    if (speed <= 75) label = labels[50];
    else if (speed <= 125) label = labels[100];
    else if (speed >= 175) label = labels[200];
    
    speedLabel.textContent = label;
    
    if (isRunning && !isPaused) {
        clearInterval(gameLoop);
        gameLoop = setInterval(update, speed);
    }
});

draw();