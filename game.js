// Charity:Water Water Conservation Game
// Modular, commented, and responsive

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const timerEl = document.getElementById('timer');
const livesEl = document.getElementById('lives');
const gameOverEl = document.getElementById('game-over');
const endMessageEl = document.getElementById('end-message');
const restartBtn = document.getElementById('restart-btn');

// Responsive canvas
function resizeCanvas() {
    const maxW = 400, maxH = 600;
    let w = Math.min(window.innerWidth * 0.98, maxW);
    let h = maxH * (w / maxW);
    canvas.width = w;
    canvas.height = h;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Game constants
const PLAYER_WIDTH = 60;
const PLAYER_HEIGHT = 40;
const PLAYER_SPEED = 6;
const OBJECT_RADIUS = 22;
const OBJECT_TYPES = [
    { type: 'water', color: '#00bfff', good: true },
    { type: 'coin', color: '#ffd700', good: true },
    { type: 'polluted', color: '#7d5a50', good: false },
    { type: 'bomb', color: '#d90429', good: false }
];
const INITIAL_LIVES = 3;
const INITIAL_TIME = 60; // seconds

// Game state
let player, objects, score, timer, lives, gameActive, difficulty, spawnInterval, lastSpawn, lastUpdate;

function resetGame() {
    player = {
        x: canvas.width / 2 - PLAYER_WIDTH / 2,
        y: canvas.height - PLAYER_HEIGHT - 10,
        width: PLAYER_WIDTH,
        height: PLAYER_HEIGHT,
        speed: 0
    };
    objects = [];
    score = 0;
    timer = INITIAL_TIME;
    lives = INITIAL_LIVES;
    gameActive = true;
    difficulty = 1;
    spawnInterval = 900;
    lastSpawn = 0;
    lastUpdate = performance.now();
    updateHUD();
    gameOverEl.classList.add('hidden');
    loop();
}

function updateHUD() {
    scoreEl.textContent = `Score: ${score}`;
    timerEl.textContent = `Time: ${timer}`;
    livesEl.textContent = `Lives: ${lives}`;
}

// Player movement
let leftPressed = false, rightPressed = false;
document.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') leftPressed = true;
    if (e.key === 'ArrowRight') rightPressed = true;
});
document.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft') leftPressed = false;
    if (e.key === 'ArrowRight') rightPressed = false;
});
// Touch controls
canvas.addEventListener('touchstart', e => {
    const touchX = e.touches[0].clientX - canvas.getBoundingClientRect().left;
    if (touchX < player.x + player.width / 2) leftPressed = true;
    else rightPressed = true;
});
canvas.addEventListener('touchend', () => {
    leftPressed = false;
    rightPressed = false;
});

// Falling object factory
function spawnObject() {
    const typeObj = OBJECT_TYPES[Math.floor(Math.random() * OBJECT_TYPES.length)];
    const x = Math.random() * (canvas.width - OBJECT_RADIUS * 2) + OBJECT_RADIUS;
    const speed = 2 + Math.random() * 2 + difficulty * 0.5;
    objects.push({
        x, y: -OBJECT_RADIUS,
        radius: OBJECT_RADIUS,
        type: typeObj.type,
        color: typeObj.color,
        good: typeObj.good,
        speed
    });
}

// Collision detection
function isColliding(obj) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dx = Math.abs(obj.x - px);
    const dy = Math.abs(obj.y - py);
    return dx < player.width / 2 + obj.radius - 8 && dy < player.height / 2 + obj.radius - 8;
}

// Main game loop
function loop(now = performance.now()) {
    if (!gameActive) return;
    const dt = now - lastUpdate;
    lastUpdate = now;
    // Update timer
    if (dt > 0) {
        timer -= dt / 1000;
        if (timer < 0) timer = 0;
    }
    // Increase difficulty
    difficulty = 1 + (INITIAL_TIME - timer) / 20;
    spawnInterval = Math.max(350, 900 - difficulty * 80);
    // Move player
    if (leftPressed) player.x -= PLAYER_SPEED;
    if (rightPressed) player.x += PLAYER_SPEED;
    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    // Spawn objects
    if (now - lastSpawn > spawnInterval) {
        spawnObject();
        lastSpawn = now;
    }
    // Move objects
    for (let obj of objects) {
        obj.y += obj.speed;
    }
    // Check collisions
    for (let i = objects.length - 1; i >= 0; i--) {
        const obj = objects[i];
        if (isColliding(obj)) {
            if (obj.good) {
                if (obj.type === 'water') score += 10;
                if (obj.type === 'coin') score += 5;
                // Animation: splash/shine
                animateCatch(obj);
            } else {
                lives--;
                timer -= 5;
                animateBad(obj);
            }
            objects.splice(i, 1);
        } else if (obj.y - obj.radius > canvas.height) {
            objects.splice(i, 1);
        }
    }
    updateHUD();
    // End game check
    if (lives <= 0 || timer <= 0) {
        endGame();
        return;
    }
    // Draw
    draw();
    requestAnimationFrame(loop);
}

// Drawing
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Draw player (bucket)
    drawPlayer();
    // Draw objects
    for (let obj of objects) {
        drawObject(obj);
    }
}
function drawPlayer() {
    // Bucket: blue rectangle with handle
    ctx.save();
    ctx.fillStyle = '#0099cc';
    ctx.fillRect(player.x, player.y, player.width, player.height);
    ctx.strokeStyle = '#005580';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x + player.width / 2, player.y, player.width / 2, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
}
function drawObject(obj) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(obj.x, obj.y, obj.radius, 0, 2 * Math.PI);
    ctx.fillStyle = obj.color;
    ctx.shadowColor = obj.color;
    ctx.shadowBlur = 10;
    ctx.fill();
    // Icon
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let icon = '';
    if (obj.type === 'water') icon = '💧';
    if (obj.type === 'coin') icon = '🪙';
    if (obj.type === 'polluted') icon = '🦠';
    if (obj.type === 'bomb') icon = '💣';
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillText(icon, obj.x, obj.y);
    ctx.restore();
}
// Simple catch animation
function animateCatch(obj) {
    // Splash effect
    for (let i = 0; i < 8; i++) {
        setTimeout(() => {
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(obj.x, obj.y, obj.radius + i * 3, 0, 2 * Math.PI);
            ctx.strokeStyle = '#00bfff';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }, i * 20);
    }
}
function animateBad(obj) {
    // Red flash
    for (let i = 0; i < 4; i++) {
        setTimeout(() => {
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = '#d90429';
            ctx.beginPath();
            ctx.arc(obj.x, obj.y, obj.radius + i * 2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.restore();
        }, i * 30);
    }
}
// End game
function endGame() {
    gameActive = false;
    draw();
    let msg = 'Clean water saves lives! Conserve every drop. Support clean water initiatives.';
    if (lives <= 0) msg = 'You ran out of lives! Avoid polluted water and bombs.';
    if (timer <= 0) msg = 'Time is up! Every second counts for clean water.';
    endMessageEl.textContent = msg;
    gameOverEl.classList.remove('hidden');
}
restartBtn.addEventListener('click', resetGame);

// Start game on load
window.onload = resetGame;
