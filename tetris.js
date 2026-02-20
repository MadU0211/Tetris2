// Tetris Game - Classic Implementation

const COLS = 10;
const ROWS = 20;
const MAX_BLOCK_SIZE = 30;
const COLORS = {
  I: '#00f0f0',
  O: '#f0f000',
  T: '#a000f0',
  S: '#00f000',
  Z: '#f00000',
  J: '#0000f0',
  L: '#f0a000'
};

// Tetromino shapes [rotation][row][col]
const SHAPES = {
  I: [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]],
  O: [[1,1], [1,1]],
  T: [[0,1,0], [1,1,1], [0,0,0]],
  S: [[0,1,1], [1,1,0], [0,0,0]],
  Z: [[1,1,0], [0,1,1], [0,0,0]],
  J: [[1,0,0], [1,1,1], [0,0,0]],
  L: [[0,0,1], [1,1,1], [0,0,0]]
};

class Tetris {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.nextCanvas = document.getElementById('nextCanvas');
    this.nextCtx = this.nextCanvas.getContext('2d');
    this.holdCanvas = document.getElementById('holdCanvas');
    this.holdCtx = this.holdCanvas.getContext('2d');

    this.blockSize = MAX_BLOCK_SIZE;
    this.resizeCanvas();

    this.board = [];
    this.currentPiece = null;
    this.nextPiece = null;
    this.heldPiece = null;
    this.canHold = true;
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('tetrisHighScore') || '0', 10);
    this.level = 1;
    this.lines = 0;
    this.gameOver = false;
    this.gameLoop = null;
    this.lastDrop = 0;
    this.dropInterval = 1000;
    this.paused = false;

    this.init();
  }

  init() {
    this.resetBoard();
    this.nextPiece = this.createPiece();
    this.setupControls();
    this.setupTouchControls();
    this.setupResize();
    this.updateStats();
    this.drawBoard();
    this.drawNext();
    this.drawHold();
  }

  getMaxCanvasSize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isNarrow = w <= 768;
    const panelWidth = isNarrow ? 80 * 2 : 120 * 2;
    const headerH = isNarrow ? 48 : 60;
    const touchH = isNarrow ? 72 : 0;
    const padding = isNarrow ? 16 : 24;
    const availW = w - panelWidth - padding;
    const availH = h - headerH - touchH - padding;
    const byWidth = Math.floor(availW / COLS);
    const byHeight = Math.floor(availH / ROWS);
    return Math.max(12, Math.min(MAX_BLOCK_SIZE, byWidth, byHeight));
  }

  resizeCanvas() {
    this.blockSize = this.getMaxCanvasSize();
    this.canvas.width = COLS * this.blockSize;
    this.canvas.height = ROWS * this.blockSize;
    this.canvas.style.width = this.canvas.width + 'px';
    this.canvas.style.height = this.canvas.height + 'px';
  }

  setupResize() {
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      this.drawBoard();
      this.drawNext();
      this.drawHold();
    });
  }

  setupTouchControls() {
    const controls = document.getElementById('touchControls');
    if (!controls) return;
    controls.querySelectorAll('.touch-btn[data-action]').forEach(btn => {
      const action = btn.getAttribute('data-action');
      const handler = (e) => {
        e.preventDefault();
        if (this.gameOver && action !== 'drop') return;
        switch (action) {
          case 'left': this.move(-1); break;
          case 'right': this.move(1); break;
          case 'down': this.softDrop(); break;
          case 'rotate': this.rotate(); break;
          case 'drop': this.hardDrop(); break;
          case 'hold': this.hold(); break;
        }
      };
      btn.addEventListener('pointerdown', handler);
      btn.addEventListener('touchstart', handler, { passive: false });
    });
  }

  resetBoard() {
    this.board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
  }

  createPiece() {
    const types = Object.keys(SHAPES);
    const type = types[Math.floor(Math.random() * types.length)];
    return {
      type,
      shape: SHAPES[type].map(row => [...row]),
      x: Math.floor(COLS / 2) - Math.floor(SHAPES[type][0].length / 2),
      y: 0,
      rotation: 0
    };
  }

  drawBlock(ctx, x, y, color, size, offsetX = 0, offsetY = 0) {
    if (size == null) size = this.blockSize;
    const px = x * size + offsetX;
    const py = y * size + offsetY;
    
    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
    
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(px + 2, py + 2, 4, 4);
    
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 1, py + 1, size - 2, size - 2);
  }

  drawBoard() {
    this.ctx.fillStyle = '#0a0a12';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.board[r][c]) {
          this.drawBlock(this.ctx, c, r, this.board[r][c]);
        }
      }
    }

    if (this.currentPiece) {
      this.drawPiece(this.ctx, this.currentPiece);
    }

    this.drawGrid();
  }

  drawPiece(ctx, piece, offsetX = 0, offsetY = 0) {
    const shape = piece.shape;
    const color = COLORS[piece.type];
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          this.drawBlock(ctx, piece.x + c, piece.y + r, color, this.blockSize, offsetX, offsetY);
        }
      }
    }
  }

  drawGrid() {
    const bs = this.blockSize;
    this.ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= COLS; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(i * bs, 0);
      this.ctx.lineTo(i * bs, ROWS * bs);
      this.ctx.stroke();
    }
    for (let i = 0; i <= ROWS; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, i * bs);
      this.ctx.lineTo(COLS * bs, i * bs);
      this.ctx.stroke();
    }
  }

  drawNext() {
    this.nextCtx.fillStyle = '#0a0a12';
    this.nextCtx.fillRect(0, 0, 100, 100);
    if (this.nextPiece) {
      const shape = this.nextPiece.shape;
      const color = COLORS[this.nextPiece.type];
      const size = 20;
      const offsetX = (100 - shape[0].length * size) / 2;
      const offsetY = (100 - shape.length * size) / 2;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            this.drawBlock(this.nextCtx, c, r, color, size, offsetX, offsetY);
          }
        }
      }
    }
  }

  drawHold() {
    this.holdCtx.fillStyle = '#0a0a12';
    this.holdCtx.fillRect(0, 0, 100, 100);
    if (this.heldPiece) {
      const shape = SHAPES[this.heldPiece].map(row => [...row]);
      const color = COLORS[this.heldPiece];
      const size = 20;
      const w = shape[0].length, h = shape.length;
      const offsetX = (100 - w * size) / 2;
      const offsetY = (100 - h * size) / 2;
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          if (shape[r][c]) {
            this.drawBlock(this.holdCtx, c, r, color, size, offsetX, offsetY);
          }
        }
      }
    }
  }

  collision(piece, offsetX = 0, offsetY = 0) {
    const shape = piece.shape;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          const newX = piece.x + c + offsetX;
          const newY = piece.y + r + offsetY;
          if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
          if (newY >= 0 && this.board[newY][newX]) return true;
        }
      }
    }
    return false;
  }

  rotate() {
    if (!this.currentPiece || this.gameOver || this.paused) return;
    const piece = this.currentPiece;
    if (piece.type === 'O') return;
    const currentShape = piece.shape.map(row => [...row]);
    const rows = piece.shape.length, cols = piece.shape[0].length;
    const newShape = Array(cols).fill(0).map((_, c) =>
      Array(rows).fill(0).map((_, r) => piece.shape[rows - 1 - r][c])
    );
    
    piece.shape = newShape;
    if (this.collision(piece)) {
      piece.shape = currentShape;
    }
    this.drawBoard();
  }

  move(dir) {
    if (!this.currentPiece || this.gameOver || this.paused) return;
    this.currentPiece.x += dir;
    if (this.collision(this.currentPiece)) {
      this.currentPiece.x -= dir;
    }
    this.drawBoard();
  }

  softDrop() {
    if (!this.currentPiece || this.gameOver || this.paused) return;
    this.currentPiece.y++;
    if (this.collision(this.currentPiece)) {
      this.currentPiece.y--;
      this.lockPiece();
    } else {
      this.score += 1;
      this.updateStats();
    }
    this.drawBoard();
  }

  hardDrop() {
    if (!this.currentPiece || this.gameOver || this.paused) return;
    while (!this.collision(this.currentPiece, 0, 1)) {
      this.currentPiece.y++;
      this.score += 2;
    }
    this.lockPiece();
    this.drawBoard();
  }

  hold() {
    if (!this.currentPiece || this.gameOver || this.paused || !this.canHold) return;
    if (this.heldPiece) {
      const temp = this.heldPiece;
      this.heldPiece = this.currentPiece.type;
      this.currentPiece = { type: temp, shape: SHAPES[temp].map(row => [...row]), x: Math.floor(COLS / 2) - Math.floor(SHAPES[temp][0].length / 2), y: 0, rotation: 0 };
    } else {
      this.heldPiece = this.currentPiece.type;
      this.spawnPiece();
    }
    this.canHold = false;
    this.drawHold();
    this.drawBoard();
  }

  lockPiece() {
    const piece = this.currentPiece;
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (piece.shape[r][c]) {
          const y = piece.y + r;
          const x = piece.x + c;
          if (y < 0) {
            this.endGame();
            return;
          }
          this.board[y][x] = COLORS[piece.type];
        }
      }
    }
    this.clearLines();
    this.canHold = true;
    this.spawnPiece();
  }

  clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (this.board[r].every(cell => cell !== 0)) {
        this.board.splice(r, 1);
        this.board.unshift(Array(COLS).fill(0));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      const points = [0, 100, 300, 500, 800];
      this.score += (points[cleared] || 800) * this.level;
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
      this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
      this.updateStats();
    }
  }

  spawnPiece() {
    this.currentPiece = this.nextPiece;
    this.nextPiece = this.createPiece();
    this.drawNext();
    if (this.collision(this.currentPiece)) {
      this.endGame();
    }
  }

  updateStats() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('tetrisHighScore', String(this.highScore));
    }
    document.getElementById('score').textContent = this.score;
    document.getElementById('highScore').textContent = this.highScore;
    document.getElementById('level').textContent = this.level;
    document.getElementById('lines').textContent = this.lines;
  }

  endGame() {
    this.gameOver = true;
    cancelAnimationFrame(this.gameLoop);
    document.getElementById('gameOverlay').classList.remove('hidden');
    document.getElementById('overlayTitle').textContent = 'GAME OVER';
    document.getElementById('overlayMessage').textContent = `Score: ${this.score}`;
    document.getElementById('playBtn').textContent = 'Play Again';
  }

  setupControls() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && document.getElementById('startOverlay').classList.contains('hidden')) {
        if (this.gameOver) return;
        this.paused = !this.paused;
        document.getElementById('gameOverlay').classList.toggle('hidden', !this.paused);
        if (this.paused) {
          document.getElementById('overlayTitle').textContent = 'PAUSED';
          document.getElementById('playBtn').textContent = 'Resume';
        } else {
          document.getElementById('playBtn').textContent = 'Play';
        }
        return;
      }
      switch (e.key) {
        case 'ArrowLeft': this.move(-1); break;
        case 'ArrowRight': this.move(1); break;
        case 'ArrowDown': this.softDrop(); e.preventDefault(); break;
        case 'ArrowUp': this.rotate(); e.preventDefault(); break;
        case ' ': this.hardDrop(); e.preventDefault(); break;
        case 'Shift': this.hold(); e.preventDefault(); break;
      }
    });
  }

  gameStep(timestamp) {
    if (this.gameOver || this.paused) return;
    if (timestamp - this.lastDrop > this.dropInterval) {
      this.lastDrop = timestamp;
      this.currentPiece.y++;
      if (this.collision(this.currentPiece)) {
        this.currentPiece.y--;
        this.lockPiece();
      }
    }
    this.drawBoard();
  }

  start() {
    this.resetBoard();
    this.score = 0;
    this.level = 1;
    this.lines = 0;
    this.gameOver = false;
    this.heldPiece = null;
    this.canHold = true;
    this.dropInterval = 1000;
    this.paused = false;
    this.nextPiece = this.createPiece();
    this.spawnPiece();
    this.updateStats();
    this.drawHold();
    this.drawNext();
    document.getElementById('startOverlay').classList.add('hidden');
    document.getElementById('gameOverlay').classList.add('hidden');
    
    const gameLoop = (timestamp) => {
      this.gameStep(timestamp);
      this.gameLoop = requestAnimationFrame(gameLoop);
    };
    this.lastDrop = performance.now();
    this.gameLoop = requestAnimationFrame(gameLoop);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const game = new Tetris();

  document.getElementById('startBtn').addEventListener('click', () => game.start());

  document.getElementById('playBtn').addEventListener('click', () => {
    if (game.paused) {
      game.paused = false;
      document.getElementById('gameOverlay').classList.add('hidden');
      document.getElementById('playBtn').textContent = 'Play';
    } else {
      game.start();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !document.getElementById('startOverlay').classList.contains('hidden')) {
      game.start();
    }
  });
});
