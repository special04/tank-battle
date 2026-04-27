const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const CANVAS_WIDTH = canvas.width;
const CANVAS_HEIGHT = canvas.height;
const TANK_SIZE = 40;
const BULLET_SIZE = 6;
const BULLET_SPEED = 5;

// Game state
let player;
let bullets = [];
let enemies = [];
let score = 0;

// Key states
const keys = {};

// Input handling
window.addEventListener('keydown', (e) => {
  keys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
  keys[e.key] = false;
});

// Player tank class
class Tank {
  constructor(x, y, color, isPlayer = false) {
    this.x = x;
    this.y = y;
    this.width = TANK_SIZE;
    this.height = TANK_SIZE;
    this.color = color;
    this.speed = isPlayer ? 3 : 1.5;
    this.direction = 'up';
    this.isPlayer = isPlayer;
    this.lastShot = 0;
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);

    // Draw turret
    ctx.fillStyle = '#000';
    switch(this.direction) {
      case 'up':
        ctx.fillRect(this.x + 15, this.y - 8, 10, 10);
        break;
      case 'down':
        ctx.fillRect(this.x + 15, this.y + this.height - 2, 10, 10);
        break;
      case 'left':
        ctx.fillRect(this.x - 8, this.y + 15, 10, 10);
        break;
      case 'right':
        ctx.fillRect(this.x + this.width - 2, this.y + 15, 10, 10);
        break;
    }
  }

  move(direction) {
    this.direction = direction;

    switch(direction) {
      case 'up':
        this.y -= this.speed;
        break;
      case 'down':
        this.y += this.speed;
        break;
      case 'left':
        this.x -= this.speed;
        break;
      case 'right':
        this.x += this.speed;
        break;
    }

    // Boundary check
    this.x = Math.max(0, Math.min(CANVAS_WIDTH - this.width, this.x));
    this.y = Math.max(0, Math.min(CANVAS_HEIGHT - this.height, this.y));
  }

  shoot() {
    const now = Date.now();
    if (now - this.lastShot > 300) { // Cooldown
      this.lastShot = now;

      let bulletX = this.x + this.width / 2 - BULLET_SIZE / 2;
      let bulletY = this.y + this.height / 2 - BULLET_SIZE / 2;
      let bulletDirection = this.direction;
      let bulletSpeedX = 0;
      let bulletSpeedY = 0;

      switch(bulletDirection) {
        case 'up':
          bulletY = this.y;
          bulletSpeedY = -BULLET_SPEED;
          break;
        case 'down':
          bulletY = this.y + this.height;
          bulletSpeedY = BULLET_SPEED;
          break;
        case 'left':
          bulletX = this.x;
          bulletSpeedX = -BULLET_SPEED;
          break;
        case 'right':
          bulletX = this.x + this.width;
          bulletSpeedX = BULLET_SPEED;
          break;
      }

      bullets.push({
        x: bulletX,
        y: bulletY,
        size: BULLET_SIZE,
        speedX: bulletSpeedX,
        speedY: bulletSpeedY,
        isPlayer: this.isPlayer
      });
    }
  }
}

// Bullet collision check
function checkCollision(bullet, target) {
  return bullet.x < target.x + target.width &&
         bullet.x + bullet.size > target.x &&
         bullet.y < target.y + target.height &&
         bullet.y + bullet.size > target.y;
}

// Initialize game
function initGame() {
  player = new Tank(100, 100, 'blue', true);
  bullets = [];
  enemies = [];
  score = 0;

  // Create some enemy tanks
  for (let i = 0; i < 3; i++) {
    const x = Math.random() * (CANVAS_WIDTH - TANK_SIZE);
    const y = Math.random() * (CANVAS_HEIGHT - TANK_SIZE);
    enemies.push(new Tank(x, y, 'red'));
  }
}

// Spawn new enemies periodically
function spawnEnemies() {
  if (enemies.length < 5 && Math.random() < 0.02) {
    const x = Math.random() > 0.5 ? -TANK_SIZE : CANVAS_WIDTH;
    const y = Math.random() * (CANVAS_HEIGHT - TANK_SIZE);
    enemies.push(new Tank(x, y, 'red'));
  }
}

// Update game state
function update() {
  // Player movement
  if (keys['ArrowUp']) player.move('up');
  if (keys['ArrowDown']) player.move('down');
  if (keys['ArrowLeft']) player.move('left');
  if (keys['ArrowRight']) player.move('right');
  if (keys[' '] && !keys.lastSpace) player.shoot();
  keys.lastSpace = keys[' '];

  // Enemy AI
  enemies.forEach(enemy => {
    if (Math.random() < 0.02) {
      const directions = ['up', 'down', 'left', 'right'];
      enemy.move(directions[Math.floor(Math.random() * directions.length)]);
    }

    // Random shooting
    if (Math.random() < 0.01) {
      enemy.shoot();
    }
  });

  // Update bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].x += bullets[i].speedX;
    bullets[i].y += bullets[i].speedY;

    // Remove bullets that are off-screen
    if (bullets[i].x < -BULLET_SIZE ||
        bullets[i].x > CANVAS_WIDTH + BULLET_SIZE ||
        bullets[i].y < -BULLET_SIZE ||
        bullets[i].y > CANVAS_HEIGHT + BULLET_SIZE) {
      bullets.splice(i, 1);
      continue;
    }

    // Check for collisions with enemies or player
    for (let j = enemies.length - 1; j >= 0; j--) {
      if (bullets[i] && bullets[i].isPlayer && checkCollision(bullets[i], enemies[j])) {
        score += 100;
        enemies.splice(j, 1);
        bullets.splice(i, 1);
        break;
      }
    }

    if (bullets[i] && !bullets[i].isPlayer && checkCollision(bullets[i], player)) {
      // Game over would happen here
      bullets.splice(i, 1);
      // In a full game, we'd reset or show game over
    }
  }

  spawnEnemies();
}

// Render game
function render() {
  // Clear canvas
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Draw score
  ctx.fillStyle = 'white';
  ctx.font = '20px Arial';
  ctx.fillText(`Score: ${score}`, 10, 30);

  // Draw player
  player.draw();

  // Draw enemies
  enemies.forEach(enemy => enemy.draw());

  // Draw bullets
  bullets.forEach(bullet => {
    ctx.fillStyle = bullet.isPlayer ? 'white' : 'orange';
    ctx.fillRect(bullet.x, bullet.y, bullet.size, bullet.size);
  });
}

// Game loop
function gameLoop() {
  update();
  render();
  requestAnimationFrame(gameLoop);
}

// Start game
initGame();
gameLoop();