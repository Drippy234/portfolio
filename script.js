/**
 * Portfolio Game Script - Chrome Dino Clone
 * 
 * Game Logic Requirements:
 * 1. Player character loads 'my_pic.png'
 * 2. Obstacles styled as computer bugs/glitches
 * 3. Jump using Spacebar or Up Arrow
 * 4. Score counter included
 */

const canvas = document.getElementById('dinoGame');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('game-overlay');

// --- Game State Variables ---
let isPlaying = false;
let score = 0;
let frames = 0;
let gameSpeed = 5;
let animationId;
let obstacles = [];

// --- Configurable Physics Parameters ---
const JUMP_FORCE = 11;       // How high the player jumps
const GRAVITY = 0.6;         // How fast the player falls back down
const FLOOR_Y = canvas.height - 25; // Y-coordinate of the ground

// --- Player Object ---
const player = {
    x: 60,
    y: FLOOR_Y - 45,
    width: 35,
    height: 45,
    dy: 0,                   // Current vertical velocity
    isJumping: false,
    image: new Image()
};

// Load the requested image
player.image.src = 'my_pic.png';

// Fallback logic in case image isn't available
let imgLoaded = false;
player.image.onload = () => { imgLoaded = true; };
player.image.onerror = () => { imgLoaded = false; };

// --- Controls ---
window.addEventListener('keydown', (e) => {
    // Space or ArrowUp to jump
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault(); // Prevent scrolling
        
        if (!isPlaying) {
            startGame();
            return;
        }
        
        // Only jump if player is on the ground
        if (!player.isJumping) {
            player.dy = -JUMP_FORCE;
            player.isJumping = true;
        }
    }
});

// Starts or restarts the game
function startGame() {
    isPlaying = true;
    score = 0;
    frames = 0;
    gameSpeed = 5;
    obstacles = [];
    player.y = FLOOR_Y - player.height;
    player.dy = 0;
    player.isJumping = false;
    overlay.classList.add('hidden');
    
    cancelAnimationFrame(animationId);
    gameLoop();
}

// Game over logic
function gameOver() {
    isPlaying = false;
    overlay.innerHTML = `Game Over!<br>Score: ${Math.floor(score)}<br><span style="font-size: 0.9em; margin-top:10px; display:inline-block">Press Space to Restart</span>`;
    overlay.classList.remove('hidden');
}

// --- Obstacle Class (Bugs/Glitches) ---
class Obstacle {
    constructor() {
        this.width = 20 + Math.random() * 20; // Width: 20px - 40px
        this.height = 25 + Math.random() * 25; // Height: 25px - 50px
        this.x = canvas.width;
        this.y = FLOOR_Y - this.height;
        
        // Colors: Neon Red or Neon Green to simulate "bugs"
        this.color = Math.random() > 0.5 ? '#ff003c' : '#39ff14';
        
        // Subtle animation offset for glitch effect
        this.glitchOffset = Math.random() * 6;
    }
    
    update() {
        this.x -= gameSpeed;
        this.draw();
    }
    
    draw() {
        ctx.fillStyle = this.color;
        // Draw the main body of the "bug"
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Draw glitch/artifact lines occasionally
        if (frames % 3 === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fillRect(
                this.x - this.glitchOffset, 
                this.y + 10, 
                this.width + this.glitchOffset * 2, 
                4
            );
        }
    }
}

// Spawns and manages obstacles
function handleObstacles() {
    // Generate new obstacles at dynamic intervals
    // Gets faster as frames increase
    let spawnRate = Math.max(70, 120 - Math.floor(frames / 150));
    
    if (frames % spawnRate === 0 && frames > 30) {
        obstacles.push(new Obstacle());
    }
    
    // Safely iterate backwards to render and remove obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].update();
        
        // Remove off-screen obstacles to save memory
        if (obstacles[i].x + obstacles[i].width < 0) {
            obstacles.splice(i, 1);
        }
    }
}

// --- Collision Detection (AABB) ---
function checkCollision() {
    for (let i = 0; i < obstacles.length; i++) {
        let obs = obstacles[i];
        
        // Hitbox padding (makes the game slightly more forgiving)
        let padX = 8;
        let padY = 8;
        
        // Player boundaries
        let pRight = player.x + player.width - padX;
        let pLeft = player.x + padX;
        let pBottom = player.y + player.height - padY;
        let pTop = player.y + padY;
        
        // Obstacle boundaries
        let oRight = obs.x + obs.width;
        let oLeft = obs.x;
        let oBottom = obs.y + obs.height;
        let oTop = obs.y;
        
        // If all boundaries overlap, a collision has occurred
        if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
            gameOver();
        }
    }
}

// --- Player Physics ---
function updatePlayer() {
    // Apply gravity
    player.dy += GRAVITY;
    player.y += player.dy;
    
    // Check if hitting the floor
    if (player.y + player.height > FLOOR_Y) {
        player.y = FLOOR_Y - player.height;
        player.dy = 0;
        player.isJumping = false;
    }
    
    // Render Player
    if (imgLoaded) {
        // Render the requested my_pic.png
        ctx.drawImage(player.image, player.x, player.y, player.width, player.height);
    } else {
        // Fallback: A glowing blue block representation
        ctx.fillStyle = '#00f3ff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f3ff';
        ctx.fillRect(player.x, player.y, player.width, player.height);
        ctx.shadowBlur = 0; // Reset shadow so it doesn't affect other drawings
    }
}

// --- Environment Rendering ---
function drawEnvironment() {
    // Draw Ground
    ctx.strokeStyle = '#00f3ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(canvas.width, FLOOR_Y);
    ctx.stroke();
    
    // Draw Score in top right
    ctx.fillStyle = '#f8f8f8';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Score: ${Math.floor(score)}`, canvas.width - 20, 30);
    ctx.textAlign = 'left'; // Reset alignment
}

// --- Main Engine Loop ---
function gameLoop() {
    if (!isPlaying) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Update and draw layers
    drawEnvironment();
    updatePlayer();
    handleObstacles();
    checkCollision();
    
    // Global parameters update
    score += 0.08;
    frames++;
    
    // Gradually increase game speed over time
    if (frames % 600 === 0) {
        gameSpeed += 0.5;
    }
    
    // Next frame
    animationId = requestAnimationFrame(gameLoop);
}

// Initial idle state render
drawEnvironment();
if (imgLoaded) {
    ctx.drawImage(player.image, player.x, FLOOR_Y - player.height, player.width, player.height);
} else {
    ctx.fillStyle = '#00f3ff';
    ctx.fillRect(player.x, FLOOR_Y - player.height, player.width, player.height);
}
