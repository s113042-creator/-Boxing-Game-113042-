const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

let gameState = 'playing'; // 'playing', 'gameOver'
let winner = null; // 'blue', 'red'

// Player class
class Player {
    constructor(x, y, width, height, color, controls) {
        this.initialX = x;
        this.initialY = y;
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.speed = 5;
        this.dx = 0; // delta x
        this.dy = 0; // delta y
        this.isJumping = false;
        this.velocityY = 0;
        this.groundY = y; // Store initial ground position
        this.gravity = 0.8; // Gravity strength
        this.jumpStrength = -15; // Initial upward velocity for jump
        this.controls = controls; // Object mapping control names to key codes
        this.isPunching = false;
        this.punchDuration = 10; // frames
        this.currentPunchFrame = 0;
        this.punchReach = 30; // How far the punch extends
        this.punchWidth = 10; // Width of the punch hitbox
        this.health = 100;
        this.direction = 1; // 1 for right, -1 for left
        this.isHit = false; // New: for hit feedback
        this.hitDuration = 5; // New: frames for hit feedback
        this.currentHitFrame = 0; // New: counter for hit feedback
    }

    draw() {
        // Determine body color (flash white if hit)
        let bodyColor = this.color;
        if (this.isHit && this.currentHitFrame % 2 === 0) { // Flash effect
            bodyColor = 'white';
        }

        // Draw body
        ctx.fillStyle = bodyColor;
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // Draw head
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y - 20, 20, 0, Math.PI * 2);
        ctx.fill();

        // Draw health bar
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y - 40, this.width, 10);
        ctx.fillStyle = 'green';
        ctx.fillRect(this.x, this.y - 40, this.width * (this.health / 100), 10);

        // Draw punch
        if (this.isPunching) {
            ctx.fillStyle = 'white';
            let punchX = this.x + (this.direction === 1 ? this.width : -this.punchReach);
            ctx.fillRect(punchX, this.y + this.height / 4, this.punchReach, this.punchWidth);
        }
    }

    update() {
        if (gameState !== 'playing') return;

        // Apply vertical velocity (for jumping/falling)
        this.y += this.velocityY;

        // Apply gravity if jumping
        if (this.isJumping) {
            this.velocityY += this.gravity;
        }

        // Check if landed on ground
        if (this.y >= this.groundY) {
            this.y = this.groundY;
            this.isJumping = false;
            this.velocityY = 0;
        }

        // Update horizontal position
        this.x += this.dx;

        // Boundary checks
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > GAME_WIDTH) this.x = GAME_WIDTH - this.width;
        // Keep players in lower half, but allow jumping above groundY
        if (this.y < GAME_HEIGHT / 2) this.y = GAME_HEIGHT / 2; 
        if (this.y + this.height > GAME_HEIGHT) this.y = GAME_HEIGHT - this.height;

        // Punch animation
        if (this.isPunching) {
            this.currentPunchFrame++;
            if (this.currentPunchFrame >= this.punchDuration) {
                this.isPunching = false;
                this.currentPunchFrame = 0;
            }
        }

        // Hit feedback animation
        if (this.isHit) {
            this.currentHitFrame++;
            if (this.currentHitFrame >= this.hitDuration) {
                this.isHit = false;
                this.currentHitFrame = 0;
            }
        }
    }

    jump() {
        if (!this.isJumping) {
            this.isJumping = true;
            this.velocityY = this.jumpStrength;
        }
    }

    punch(opponent) {
        if (gameState !== 'playing') return;
        if (!this.isPunching) {
            this.isPunching = true;
            this.currentPunchFrame = 0;

            // Check for collision with opponent
            let punchX = this.x + (this.direction === 1 ? this.width : -this.punchReach);
            ctx.fillStyle = 'yellow'; // Debug: show punch hitbox
            ctx.fillRect(punchX, this.y + this.height / 4, this.punchReach, this.punchWidth); // Debug: show punch hitbox
            let punchY = this.y + this.height / 4;

            if (
                punchX < opponent.x + opponent.width &&
                punchX + this.punchReach > opponent.x &&
                punchY < opponent.y + opponent.height &&
                punchY + this.punchWidth > opponent.y
            ) {
                opponent.health -= 10; // Reduce opponent's health
                if (opponent.health < 0) opponent.health = 0; // Ensure health doesn't go below 0
                opponent.isHit = true; // New: Set opponent hit feedback
                opponent.currentHitFrame = 0; // New: Reset hit feedback counter
                console.log(`${opponent.color} health: ${opponent.health}`);
            }
        }
    }

    reset() {
        this.x = this.initialX;
        this.y = this.initialY;
        this.health = 100;
        this.isJumping = false;
        this.velocityY = 0;
        this.dx = 0;
        this.dy = 0;
        this.isPunching = false;
        this.currentPunchFrame = 0;
        this.direction = 1;
        this.isHit = false; // Reset hit feedback
        this.currentHitFrame = 0; // Reset hit feedback counter
    }
}

// Player 1 controls (Arrow keys)
const player1Controls = {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp', // Now triggers jump
    down: 'ArrowDown', // Still for crouching/ducking if implemented later
    punch: 'Space' // Using Space for punch for now
};

// Player 2 controls (WASD) - for potential future 2-player or AI
const player2Controls = {
    left: 'KeyA',
    right: 'KeyD',
    up: 'KeyW', // Now triggers jump
    down: 'KeyS',
    punch: 'KeyF'
};

const player1 = new Player(100, GAME_HEIGHT - 100, 50, 80, 'blue', player1Controls);
const player2 = new Player(GAME_WIDTH - 150, GAME_HEIGHT - 100, 50, 80, 'red', player2Controls);

// Keyboard input handling
const keysPressed = {};

document.addEventListener('keydown', (e) => {
    keysPressed[e.code] = true;

    if (gameState === 'gameOver' && e.code === 'Enter') {
        resetGame();
        return;
    }

    if (gameState !== 'playing') return;

    // Player 1 movement
    if (e.code === player1.controls.left) {
        player1.dx = -player1.speed;
        player1.direction = -1;
    }
    if (e.code === player1.controls.right) {
        player1.dx = player1.speed;
        player1.direction = 1;
    }
    if (e.code === player1.controls.up) {
        player1.jump(); // Call jump method
    }
    // if (e.code === player1.controls.down) { // Removed direct dy manipulation for 'up'
    //     player1.dy = player1.speed;
    // }
    if (e.code === player1.controls.punch) {
        player1.punch(player2);
    }

    // Player 2 movement (for testing or future AI)
    if (e.code === player2.controls.left) {
        player2.dx = -player2.speed;
        player2.direction = -1;
    }
    if (e.code === player2.controls.right) {
        player2.dx = player2.speed;
        player2.direction = 1;
    }
    if (e.code === player2.controls.up) {
        player2.jump(); // Call jump method
    }
    // if (e.code === player2.controls.down) { // Removed direct dy manipulation for 'up'
    //     player2.dy = player2.speed;
    // }
    if (e.code === player2.controls.punch) {
        player2.punch(player1);
    }
});

document.addEventListener('keyup', (e) => {
    keysPressed[e.code] = false;

    if (gameState !== 'playing') return;

    // Player 1 stop movement
    if (e.code === player1.controls.left || e.code === player1.controls.right) {
        player1.dx = 0;
    }
    // if (e.code === player1.controls.up || e.code === player1.controls.down) { // Removed direct dy manipulation for 'up'
    //     player1.dy = 0;
    // }

    // Player 2 stop movement
    if (e.code === player2.controls.left || e.code === player2.controls.right) {
        player2.dx = 0;
    }
    // if (e.code === player2.controls.up || e.code === player2.controls.down) { // Removed direct dy manipulation for 'up'
    //     player2.dy = 0;
    // }
});

function drawWinner() {
    ctx.fillStyle = 'white';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    if (winner === 'blue') {
        ctx.fillText('藍方獲勝！', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30);
    } else if (winner === 'red') {
        ctx.fillText('紅方獲勝！', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30);
    }
    ctx.font = '24px Arial';
    ctx.fillText('按 Enter 鍵重新開始', GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20);
}

function resetGame() {
    player1.reset();
    player2.reset();
    gameState = 'playing';
    winner = null;
}

// Game Loop
function gameLoop() {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT); // Clear canvas

    if (gameState === 'playing') {
        player1.update();
        player2.update();

        player1.draw();
        player2.draw();

        // Check for win condition
        if (player1.health <= 0) {
            gameState = 'gameOver';
            winner = 'red';
        } else if (player2.health <= 0) {
            gameState = 'gameOver';
            winner = 'blue';
        }
    } else if (gameState === 'gameOver') {
        player1.draw(); // Still draw players in their final state
        player2.draw();
        drawWinner();
    }

    requestAnimationFrame(gameLoop); // Loop
}

// Start the game
gameLoop();