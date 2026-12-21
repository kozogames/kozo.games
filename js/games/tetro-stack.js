/**
 * ArcadeNexus - Tetro Stack (Enhanced Arcade Puzzle Edition)
 *
 * Key Enhancements:
 * - Faster & Snappier Controls: Responsive DAS/ARR key holding, SRS-style wall kicks,
 *   Spacebar Hard Drop with motion trail + board impact recoil, Hold Piece (C/Shift),
 *   and smart Lock Delay.
 * - Progressive Difficulty per Stage: Smooth gravity speed scaling every 8 lines,
 *   7-bag fair randomizer, combo multipliers, and rising stone obstacle rows from Stage 3+.
 * - Professional Graphics: 468x520 widescreen arcade layout with Hold panel,
 *   3-Piece Next Queue, glossy 3D beveled crystal blocks, glowing landing Ghost Piece,
 *   line-clear laser flashes, particle bursts, and floating combo/level-up popups at 60 FPS.
 */

const TetroStackGame = (function () {
  const COLS = 10;
  const ROWS = 20;
  const BLOCK = 24;
  const BOARD_W = COLS * BLOCK; // 240
  const BOARD_H = ROWS * BLOCK; // 480
  const BOARD_X = 114;
  const BOARD_Y = 20;
  const CANVAS_W = 468;
  const CANVAS_H = 520;

  const LINES_PER_LEVEL = 8;
  const STAGE_COIN_REWARD = 10;
  const EXTRA_SPACE_COST = 50;
  const SAVE_KEY = 'arcadenexus_tetro_save';

  // Classic 7 Tetrominoes with rich beveled palettes
  const PIECES = [
    { name: 'I', matrix: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], base: '#0ea5e9', light: '#7dd3fc', dark: '#0369a1' },
    { name: 'O', matrix: [[1,1],[1,1]],                             base: '#f59e0b', light: '#fde047', dark: '#b45309' },
    { name: 'T', matrix: [[0,1,0],[1,1,1],[0,0,0]],                 base: '#8b5cf6', light: '#c4b5fd', dark: '#5b21b6' },
    { name: 'L', matrix: [[0,0,1],[1,1,1],[0,0,0]],                 base: '#f97316', light: '#fdba74', dark: '#c2410c' },
    { name: 'J', matrix: [[1,0,0],[1,1,1],[0,0,0]],                 base: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' },
    { name: 'S', matrix: [[0,1,1],[1,1,0],[0,0,0]],                 base: '#10b981', light: '#6ee7b7', dark: '#047857' },
    { name: 'Z', matrix: [[1,1,0],[0,1,1],[0,0,0]],                 base: '#ef4444', light: '#fca5a5', dark: '#b91c1c' }
  ];

  const GARBAGE_STYLE = { base: '#64748b', light: '#94a3b8', dark: '#334155', isStone: true };

  // Level themes subtly shift ambient accents as difficulty rises
  const LEVEL_ACCENTS = ['#f97316', '#f59e0b', '#0ea5e9', '#8b5cf6', '#10b981', '#ec4899', '#ef4444'];

  function getDropInterval(level) {
    // Progressive brisk drop speed: starts snappy at 350ms on Stage 1 and accelerates rapidly each stage down to 55ms
    return Math.max(55, Math.round(350 * Math.pow(0.80, level - 1)));
  }

  function createMusicEngine(getMuted) {
    let ac = null;
    let stepTimer = null;
    let stepIdx = 0;

    // Energetic high-tempo arcade melody (Hz, 0 = rest) + driving bassline
    const MELODY = [
      659.25, 0, 493.88, 523.25, 587.33, 0, 523.25, 493.88,
      440.00, 0, 440.00, 523.25, 659.25, 0, 587.33, 523.25,
      493.88, 0, 493.88, 523.25, 587.33, 0, 659.25, 0,
      523.25, 0, 440.00, 0, 440.00, 0, 0, 0,
      0, 587.33, 698.46, 880.00, 0, 783.99, 698.46, 659.25,
      0, 523.25, 659.25, 587.33, 523.25, 493.88, 0, 493.88,
      523.25, 587.33, 0, 659.25, 0, 523.25, 440.00, 0,
      440.00, 0, 523.25, 659.25, 880.00, 783.99, 659.25, 493.88
    ];
    const BASS = [
      164.81, 329.63, 164.81, 329.63, 164.81, 329.63, 164.81, 329.63,
      110.00, 220.00, 110.00, 220.00, 110.00, 220.00, 110.00, 220.00,
      123.47, 246.94, 123.47, 246.94, 164.81, 329.63, 164.81, 329.63,
      110.00, 220.00, 110.00, 220.00, 110.00, 220.00, 146.83, 164.81,
      146.83, 293.66, 146.83, 293.66, 174.61, 349.23, 174.61, 349.23,
      130.81, 261.63, 130.81, 261.63, 123.47, 246.94, 164.81, 329.63,
      110.00, 220.00, 123.47, 246.94, 130.81, 261.63, 146.83, 293.66,
      164.81, 329.63, 146.83, 293.66, 130.81, 261.63, 123.47, 246.94
    ];

    function ensureCtx() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ac = new AC();
      }
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }

    function playNote(freq, dur, type, vol, t) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t);
      o.stop(t + dur + 0.01);
    }

    function playKick(t) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.08);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t);
      o.stop(t + 0.10);
    }

    let isRunning = false;
    let currentLevelFn = () => 1;
    let isActiveFn = () => false;

    function tick() {
      if (!isRunning) return;
      const stepMs = Math.max(95, 148 - (currentLevelFn() - 1) * 6);
      if (!getMuted() && isActiveFn() && ac && ac.state === 'running') {
        const t = ac.currentTime + 0.01;
        const i = stepIdx % MELODY.length;
        const m = MELODY[i];
        const b = BASS[i];
        if (m > 0) playNote(m, stepMs / 1000 * 0.9, 'square', 0.032, t);
        if (b > 0) playNote(b, stepMs / 1000 * 0.85, 'triangle', 0.045, t);
        if (stepIdx % 2 === 0) playKick(t);
        stepIdx++;
      }
      stepTimer = setTimeout(tick, stepMs);
    }

    return {
      unlockAndStart(levelFn, activeFn) {
        currentLevelFn = levelFn;
        isActiveFn = activeFn;
        ensureCtx();
        if (!isRunning) {
          isRunning = true;
          tick();
        }
      },
      destroy() {
        isRunning = false;
        if (stepTimer) { clearTimeout(stepTimer); stepTimer = null; }
        if (ac) { ac.close().catch(() => {}); ac = null; }
      }
    };
  }

  function create(container) {
    const gameId = 'tetris';
    let bestScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    let completedStages = 0;
    let musicMuted = false;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          completedStages = Math.max(0, Number(p.completedStages) || 0);
          musicMuted = Boolean(p.musicMuted);
        }
      }
    } catch (_) {}

    function persistMeta() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ completedStages, musicMuted })); } catch (_) {}
    }

    const music = createMusicEngine(() => musicMuted);

    function getCoins() {
      if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
        return window.StorageModule.getGameProgress(gameId).coins || 0;
      }
      return 0;
    }

    container.innerHTML = `
      <div class="active-game-container tetro-game-container">
        <div class="game-hud-bar" style="background:linear-gradient(90deg,#0f172a,#1e293b);color:#f8fafc;border-bottom:1px solid rgba(56,189,248,0.28);">
          <div class="hud-item"><span class="hud-label" style="color:#94a3b8;">GAME</span><span class="hud-val" style="color:#f8fafc;">🧱 Tetro Stack</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#94a3b8;">SCORE</span><span class="hud-val" style="color:#38bdf8;" id="ts-score">0</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#94a3b8;">LEVEL</span><span class="hud-val" style="color:#34d399;" id="ts-level">1</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#94a3b8;">LINES</span><span class="hud-val" style="color:#cbd5e1;" id="ts-lines">0</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#94a3b8;">COINS</span><span class="hud-val" style="color:#fbbf24;" id="ts-coins">🪙 ${getCoins()}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#94a3b8;">RECORD</span><span class="hud-val" style="color:#fde047;" id="ts-high">${bestScore}</span></div>
          <div class="hud-item" style="gap:4px;">
            <button class="hud-restart-btn" style="color:#f8fafc;background:rgba(148,163,184,0.16);border-color:rgba(148,163,184,0.32);" id="ts-music-btn" title="Toggle Music">${musicMuted ? '🔇 Music' : '🎵 Music'}</button>
            <button class="hud-restart-btn" style="color:#f8fafc;background:rgba(148,163,184,0.16);border-color:rgba(148,163,184,0.32);" id="ts-pause-btn" title="Pause / Resume (Key P)">⏸ Pause</button>
            <button class="hud-restart-btn" style="color:#f8fafc;background:rgba(148,163,184,0.16);border-color:rgba(148,163,184,0.32);" id="ts-restart-btn" title="Restart Game">↻ Restart</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="ts-viewport"></div>
      </div>
    `;

    const viewport = container.querySelector('#ts-viewport');
    const scoreEl = container.querySelector('#ts-score');
    const levelEl = container.querySelector('#ts-level');
    const linesEl = container.querySelector('#ts-lines');
    const coinsEl = container.querySelector('#ts-coins');
    const highEl = container.querySelector('#ts-high');
    const musicBtn = container.querySelector('#ts-music-btn');
    const pauseBtn = container.querySelector('#ts-pause-btn');
    const restartBtn = container.querySelector('#ts-restart-btn');

    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas tetro-canvas';
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    viewport.appendChild(canvas);
    if (window.kozoFitBox) window.kozoFitBox(canvas, viewport, CANVAS_W, CANVAS_H, { padX: 8, padY: 8 });
    const ctx = canvas.getContext('2d');

    function playAudio(type) {
      if (window.ArcadeEngine && typeof window.ArcadeEngine.playSound === 'function') {
        window.ArcadeEngine.playSound(type);
      }
    }

    // Game State
    let grid = [];
    let bag = [];
    let nextQueue = [];
    let currentPiece = null;
    let holdPieceIdx = null;
    let canHold = true;

    let score = 0;
    let linesCleared = 0;
    let level = 1;
    let combo = -1;
    let isGameOver = false;
    let isPaused = false;
    let animId = null;

    // Timing & Lock Delay
    let lastTime = performance.now();
    let dropAcc = 0;
    let lockAcc = 0;
    let isGrounded = false;

    // DAS / ARR Key Hold Repeat State
    const heldDirs = { left: false, right: false, down: false };
    let hDir = 0; // -1 left, +1 right
    let dasTimer = 0;
    let arrTimer = 0;
    let softDropTimer = 0;
    let lastNativeKeyMs = 0;

    // Visual Effects State
    let particles = [];
    let lineFlashes = [];
    let dropTrails = [];
    let floatingPopups = [];
    let boardRecoilY = 0;
    let levelBannerAlpha = 0;
    let levelBannerText = '';

    function cloneMatrix(m) {
      return m.map(row => row.slice());
    }

    function refillBag() {
      const indices = [0, 1, 2, 3, 4, 5, 6];
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = indices[i];
        indices[i] = indices[j];
        indices[j] = tmp;
      }
      bag.push(...indices);
    }

    function pullFromBag() {
      if (bag.length < 4) refillBag();
      return bag.shift();
    }

    function ensureQueue() {
      while (nextQueue.length < 3) {
        nextQueue.push(pullFromBag());
      }
    }

    function spawnPiece(forcedIdx = null) {
      ensureQueue();
      const idx = forcedIdx !== null ? forcedIdx : nextQueue.shift();
      ensureQueue();

      const def = PIECES[idx];
      const mat = cloneMatrix(def.matrix);
      currentPiece = {
        idx,
        matrix: mat,
        style: def,
        x: Math.floor(COLS / 2) - Math.ceil(mat[0].length / 2),
        y: idx === 0 ? -1 : 0
      };
      isGrounded = false;
      lockAcc = 0;

      if (collide(grid, currentPiece, 0, 0)) {
        // Try shifting up 1 row before declaring top-out
        if (!collide(grid, currentPiece, 0, -1)) {
          currentPiece.y -= 1;
        } else {
          triggerGameOver();
        }
      }
    }

    function collide(board, piece, offX = 0, offY = 0, testMat = null) {
      const mat = testMat || piece.matrix;
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const nx = piece.x + c + offX;
          const ny = piece.y + r + offY;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && board[ny][nx]) return true;
        }
      }
      return false;
    }

    function getGhostY() {
      if (!currentPiece) return 0;
      let gy = 0;
      while (!collide(grid, currentPiece, 0, gy + 1)) {
        gy++;
      }
      return currentPiece.y + gy;
    }

    function moveHorizontal(dir) {
      if (!currentPiece || isGameOver || isPaused) return false;
      if (!collide(grid, currentPiece, dir, 0)) {
        currentPiece.x += dir;
        if (isGrounded) lockAcc = Math.max(0, lockAcc - 140);
        playAudio('beep');
        return true;
      }
      return false;
    }

    function rotatePiece(clockwise = true) {
      if (!currentPiece || isGameOver || isPaused) return;
      const m = currentPiece.matrix;
      const N = m.length;
      const rotated = Array.from({ length: N }, (_, r) =>
        Array.from({ length: N }, (_, c) => (clockwise ? m[N - 1 - c][r] : m[c][N - 1 - r]))
      );

      // SRS-style wall kick offsets (0, left/right 1, left/right 2, up 1)
      const kicks = [
        [0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [-1, -1], [1, -1]
      ];
      for (const [kx, ky] of kicks) {
        if (!collide(grid, currentPiece, kx, ky, rotated)) {
          currentPiece.matrix = rotated;
          currentPiece.x += kx;
          currentPiece.y += ky;
          if (isGrounded) lockAcc = Math.max(0, lockAcc - 160);
          playAudio('jump');
          return;
        }
      }
    }

    function softDrop() {
      if (!currentPiece || isGameOver || isPaused) return;
      if (!collide(grid, currentPiece, 0, 1)) {
        currentPiece.y++;
        score += 1;
        dropAcc = 0;
        updateHUD();
      } else {
        isGrounded = true;
      }
    }

    function hardDrop() {
      if (!currentPiece || isGameOver || isPaused) return;
      const startY = currentPiece.y;
      const targetY = getGhostY();
      const dist = targetY - startY;

      if (dist > 0) {
        // Spawn glowing vertical drop trail for each occupied column
        currentPiece.matrix.forEach((row, r) => {
          row.forEach((val, c) => {
            if (val) {
              dropTrails.push({
                x: BOARD_X + (currentPiece.x + c) * BLOCK,
                y: BOARD_Y + Math.max(0, startY + r) * BLOCK,
                w: BLOCK,
                h: (dist + 1) * BLOCK,
                color: currentPiece.style.base,
                alpha: 0.45
              });
            }
          });
        });
        score += dist * 2;
      }

      currentPiece.y = targetY;
      boardRecoilY = Math.min(5, 2 + dist * 0.2);
      playAudio('hit');
      lockPiece();
    }

    function holdSwap() {
      if (!currentPiece || !canHold || isGameOver || isPaused) return;
      const currentIdx = currentPiece.idx;
      if (holdPieceIdx === null) {
        holdPieceIdx = currentIdx;
        spawnPiece();
      } else {
        const swapIdx = holdPieceIdx;
        holdPieceIdx = currentIdx;
        spawnPiece(swapIdx);
      }
      canHold = false;
      dropAcc = 0;
      playAudio('beep');
    }

    function addRisingStoneRow() {
      // Only add hazard stone row if top 2 rows are completely safe/empty
      const topBlocked = grid[0].some(Boolean) || grid[1].some(Boolean);
      if (topBlocked) return false;

      grid.shift();
      const newRow = Array(COLS).fill(GARBAGE_STYLE);
      // Leave 2 open gaps so the row is always clearable
      const gap1 = Math.floor(Math.random() * COLS);
      let gap2 = Math.floor(Math.random() * COLS);
      if (gap2 === gap1) gap2 = (gap1 + 3) % COLS;
      newRow[gap1] = 0;
      newRow[gap2] = 0;
      grid.push(newRow);

      // Push active piece up if needed
      if (currentPiece && collide(grid, currentPiece, 0, 0)) {
        currentPiece.y = Math.max(-1, currentPiece.y - 1);
      }
      return true;
    }

    function lockPiece() {
      if (!currentPiece) return;
      currentPiece.matrix.forEach((row, r) => {
        row.forEach((val, c) => {
          if (val) {
            const gy = currentPiece.y + r;
            const gx = currentPiece.x + c;
            if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) {
              grid[gy][gx] = currentPiece.style;
            }
          }
        });
      });

      canHold = true;
      clearCompletedLines();
      spawnPiece();
      updateHUD();
    }

    function clearCompletedLines() {
      const fullRows = [];
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r].every(cell => cell !== 0)) {
          fullRows.push(r);
        }
      }

      if (fullRows.length === 0) {
        combo = -1;
        return;
      }

      combo++;
      // Spawn particle shards & laser flash along each cleared row
      for (const r of fullRows) {
        lineFlashes.push({ y: BOARD_Y + r * BLOCK, alpha: 1.0 });
        for (let c = 0; c < COLS; c++) {
          const cellStyle = grid[r][c];
          const px = BOARD_X + c * BLOCK + BLOCK / 2;
          const py = BOARD_Y + r * BLOCK + BLOCK / 2;
          for (let k = 0; k < 4; k++) {
            particles.push({
              x: px + (Math.random() - 0.5) * 10,
              y: py + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 5.2,
              vy: -1.5 - Math.random() * 3.8,
              size: 4 + Math.random() * 4,
              color: cellStyle ? cellStyle.light : '#ffffff',
              alpha: 1.0
            });
          }
        }
      }

      // Remove cleared rows cleanly
      const clearedSet = new Set(fullRows);
      const remaining = grid.filter((_, idx) => !clearedSet.has(idx));
      while (remaining.length < ROWS) {
        remaining.unshift(Array(COLS).fill(0));
      }
      grid = remaining;

      // Score formula with level + combo multipliers
      const basePoints = [0, 100, 300, 500, 800][fullRows.length] || fullRows.length * 250;
      const comboBonus = combo > 0 ? combo * 50 * level : 0;
      const gained = basePoints * level + comboBonus;
      score += gained;
      linesCleared += fullRows.length;

      const labels = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRO!'];
      let popupText = `${labels[fullRows.length] || 'CLEAR!'} +${gained}`;
      if (combo > 0) popupText += ` (${combo + 1}x)`;

      floatingPopups.push({
        x: BOARD_X + BOARD_W / 2,
        y: BOARD_Y + fullRows[0] * BLOCK,
        text: popupText,
        color: fullRows.length >= 4 ? '#fde047' : '#ffffff',
        alpha: 1.0
      });

      // Check Stage Up
      const newLevel = Math.floor(linesCleared / LINES_PER_LEVEL) + 1;
      if (newLevel > level) {
        const stagesGained = newLevel - level;
        level = newLevel;
        completedStages += stagesGained;
        persistMeta();
        playAudio('win');
        levelBannerText = `⚡ STAGE ${level} · +${STAGE_COIN_REWARD * stagesGained} 🪙`;
        levelBannerAlpha = 1.0;

        if (window.StorageModule) {
          window.StorageModule.recordWin(gameId, { score, stage: level, coinsEarned: STAGE_COIN_REWARD * stagesGained });
        }
        if (level >= 3 && level % 2 === 1) {
          if (addRisingStoneRow()) {
            levelBannerText = `⚠️ STAGE ${level} · +${STAGE_COIN_REWARD * stagesGained} 🪙`;
            if (window.UIModule) {
              window.UIModule.showToast(`🧱 المرحلة ${level}: أسرع + صف حجري + ${STAGE_COIN_REWARD * stagesGained} 🪙!`);
            }
          }
        } else if (window.UIModule) {
          window.UIModule.showToast(`⚡ المرحلة ${level}! سرعة أعلى + ${STAGE_COIN_REWARD * stagesGained} 🪙`);
        }

        // Trigger automatic interstitial ad after every 2 completed stages
        if (completedStages % 2 === 0 && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
          isPaused = true;
          clearHeldKeys();
          window.ArcadeAds.showInterstitial({
            gameId,
            placement: 'every_2_stages',
            onClose: () => {
              isPaused = false;
              lastTime = performance.now();
            }
          });
        }
      } else {
        playAudio(fullRows.length >= 4 ? 'win' : 'point');
      }

      if (score > bestScore && window.StorageModule) {
        window.StorageModule.saveHighScore(gameId, score);
        bestScore = window.StorageModule.getHighScore(gameId);
      }
      updateHUD();
    }

    function updateHUD() {
      if (scoreEl) scoreEl.textContent = score;
      if (levelEl) levelEl.textContent = level;
      if (linesEl) linesEl.textContent = linesCleared;
      if (coinsEl) coinsEl.textContent = `🪙 ${getCoins()}`;
      if (highEl) highEl.textContent = bestScore;
    }

    function triggerGameOver() {
      isGameOver = true;
      cancelAnimationFrame(animId);
      playAudio('gameover');
      let isNewHigh = false;
      if (window.StorageModule) {
        isNewHigh = window.StorageModule.saveHighScore(gameId, score);
        bestScore = window.StorageModule.getHighScore(gameId);
        updateHUD();
      }

      if (window.ArcadeRetention) {
        window.ArcadeRetention.showOutcomeModal({
          viewport,
          gameId,
          type: 'loss',
          title: 'STACK OVERFLOW',
          score,
          stage: level,
          reviveCost: EXTRA_SPACE_COST,
          reviveLabel: '🧱 مساحة إضافية للاستمرار',
          adReviveLabel: '🎬 شاهد إعلان للحصول على مساحة إضافية',
          onRestart: reset,
          onContinue: () => {
            // Clear top 8 rows cleanly to give extra space and resume!
            for (let r = 0; r < 8 && r < grid.length; r++) {
              grid[r].fill(0);
            }
            dropAcc = 0;
            lockAcc = 0;
            isGrounded = false;
            isGameOver = false;
            currentPiece = null;
            spawnPiece();
            updateHUD();
            lastTime = performance.now();
            animId = requestAnimationFrame(loop);
          }
        });
        return;
      }

      const overlay = document.createElement('div');
      overlay.className = 'game-over-overlay';
      overlay.innerHTML = `
        <div class="game-over-card">
          ${isNewHigh ? '<div class="new-record-tag">🏆 NEW HIGH SCORE!</div>' : ''}
          <h2 class="game-over-title">STACK OVERFLOW</h2>
          <div class="game-over-score-row">
            <div class="go-stat"><span class="stat-lbl">Final Score</span><span class="stat-num">${score}</span></div>
            <div class="go-stat"><span class="stat-lbl">Stage Level ${level} • ${linesCleared} Lines</span></div>
          </div>
          <button class="stage-btn-primary" id="ts-go-restart">↻ Play Again</button>
        </div>
      `;
      viewport.appendChild(overlay);
      const btn = overlay.querySelector('#ts-go-restart');
      if (btn) btn.onclick = () => {
        overlay.remove();
        reset();
      };
    }

    function togglePause() {
      if (isGameOver) return;
      isPaused = !isPaused;
      if (pauseBtn) {
        pauseBtn.textContent = isPaused ? '▶ Resume' : '⏸ Pause';
        pauseBtn.blur();
      }
    }

    function reset() {
      if (restartBtn) restartBtn.blur();
      const oldOverlay = viewport.querySelector('.game-over-overlay');
      if (oldOverlay) oldOverlay.remove();

      grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
      bag = [];
      nextQueue = [];
      holdPieceIdx = null;
      canHold = true;

      score = 0;
      linesCleared = 0;
      level = 1;
      combo = -1;
      isGameOver = false;
      isPaused = false;
      if (pauseBtn) pauseBtn.textContent = '⏸ Pause';

      dropAcc = 0;
      lockAcc = 0;
      isGrounded = false;
      particles = [];
      lineFlashes = [];
      dropTrails = [];
      floatingPopups = [];
      boardRecoilY = 0;
      levelBannerAlpha = 0;

      spawnPiece();
      updateHUD();
      lastTime = performance.now();
      cancelAnimationFrame(animId);
      animId = requestAnimationFrame(loop);
    }

    if (restartBtn) restartBtn.onclick = () => { ensureMusic(); reset(); };
    if (pauseBtn) pauseBtn.onclick = () => { ensureMusic(); togglePause(); };
    if (musicBtn) musicBtn.onclick = () => {
      musicBtn.blur();
      musicMuted = !musicMuted;
      persistMeta();
      musicBtn.textContent = musicMuted ? '🔇 Music' : '🎵 Music';
      if (!musicMuted) ensureMusic();
    };

    function ensureMusic() {
      music.unlockAndStart(() => level, () => !isPaused && !isGameOver);
    }

    // ========================================================================
    // 60 FPS Update & Professional Canvas Renderer
    // ========================================================================
    function loop(now = performance.now()) {
      if (isGameOver) return;

      const dtMs = Math.min(60, Math.max(1, now - lastTime));
      lastTime = now;

      if (!isPaused) {
        update(dtMs);
      }
      render(now);
      animId = requestAnimationFrame(loop);
    }

    function update(dtMs) {
      // Horizontal DAS / ARR smooth key holding
      const desiredDir = (heldDirs.right ? 1 : 0) - (heldDirs.left ? 1 : 0);
      if (desiredDir !== 0) {
        if (desiredDir !== hDir) {
          hDir = desiredDir;
          dasTimer = 0;
          arrTimer = 0;
        } else {
          dasTimer += dtMs;
          if (dasTimer >= 145) {
            arrTimer += dtMs;
            while (arrTimer >= 42) {
              arrTimer -= 42;
              moveHorizontal(hDir);
            }
          }
        }
      } else {
        hDir = 0;
        dasTimer = 0;
        arrTimer = 0;
      }

      // Continuous Soft Drop when holding Down
      if (heldDirs.down) {
        softDropTimer += dtMs;
        while (softDropTimer >= 45) {
          softDropTimer -= 45;
          softDrop();
        }
      } else {
        softDropTimer = 0;
      }

      // Gravity Drop & Smart Lock Delay
      const interval = getDropInterval(level);
      if (currentPiece) {
        if (!collide(grid, currentPiece, 0, 1)) {
          isGrounded = false;
          lockAcc = 0;
          dropAcc += dtMs;
          while (dropAcc >= interval) {
            dropAcc -= interval;
            if (!collide(grid, currentPiece, 0, 1)) {
              currentPiece.y++;
            } else {
              isGrounded = true;
              break;
            }
          }
        } else {
          isGrounded = true;
          lockAcc += dtMs;
          if (lockAcc >= 360) {
            lockPiece();
          }
        }
      }

      // Update FX
      boardRecoilY *= Math.pow(0.82, dtMs / 16.6);
      if (Math.abs(boardRecoilY) < 0.05) boardRecoilY = 0;

      particles.forEach(p => {
        p.x += p.vx * (dtMs / 16.6);
        p.y += p.vy * (dtMs / 16.6);
        p.vy += 0.22 * (dtMs / 16.6);
        p.alpha -= 0.025 * (dtMs / 16.6);
      });
      particles = particles.filter(p => p.alpha > 0);

      lineFlashes.forEach(f => { f.alpha -= 0.06 * (dtMs / 16.6); });
      lineFlashes = lineFlashes.filter(f => f.alpha > 0);

      dropTrails.forEach(t => { t.alpha -= 0.055 * (dtMs / 16.6); });
      dropTrails = dropTrails.filter(t => t.alpha > 0);

      floatingPopups.forEach(p => {
        p.y -= 0.75 * (dtMs / 16.6);
        p.alpha -= 0.018 * (dtMs / 16.6);
      });
      floatingPopups = floatingPopups.filter(p => p.alpha > 0);

      if (levelBannerAlpha > 0) {
        levelBannerAlpha = Math.max(0, levelBannerAlpha - 0.01 * (dtMs / 16.6));
      }
    }

    // Draw a single glossy 3D beveled jewel block
    function drawBeveledBlock(x, y, size, style, alpha = 1.0) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const pad = 1;
      const bx = x + pad;
      const by = y + pad;
      const bs = size - pad * 2;

      // Base fill
      ctx.fillStyle = style.base;
      ctx.fillRect(bx, by, bs, bs);

      // Top & Left bright specular bevel
      const bev = Math.max(2, Math.floor(bs * 0.16));
      ctx.fillStyle = style.light;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + bs, by);
      ctx.lineTo(bx + bs - bev, by + bev);
      ctx.lineTo(bx + bev, by + bev);
      ctx.lineTo(bx + bev, by + bs - bev);
      ctx.lineTo(bx, by + bs);
      ctx.closePath();
      ctx.fill();

      // Bottom & Right deep shadow bevel
      ctx.fillStyle = style.dark;
      ctx.beginPath();
      ctx.moveTo(bx + bs, by + bs);
      ctx.lineTo(bx, by + bs);
      ctx.lineTo(bx + bev, by + bs - bev);
      ctx.lineTo(bx + bs - bev, by + bs - bev);
      ctx.lineTo(bx + bs - bev, by + bev);
      ctx.lineTo(bx + bs, by);
      ctx.closePath();
      ctx.fill();

      // Glossy inner facet
      if (style.isStone) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(bx + bev, by + bev, bs - bev * 2, bs - bev * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(bx + bev + 2, by + bev + 2, 4, 4);
      } else {
        const g = ctx.createLinearGradient(bx, by, bx + bs, by + bs);
        g.addColorStop(0, 'rgba(255,255,255,0.28)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.03)');
        g.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.fillStyle = g;
        ctx.fillRect(bx + bev, by + bev, bs - bev * 2, bs - bev * 2);
      }

      ctx.restore();
    }

    function drawMiniPiece(pieceIdx, cx, cy, cellSize = 14) {
      if (pieceIdx === null || pieceIdx === undefined) return;
      const def = PIECES[pieceIdx];
      const mat = def.matrix;

      // Find occupied bounding box for crisp optical centering
      let minC = 99, maxC = -1, minR = 99, maxR = -1;
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (mat[r][c]) {
            if (c < minC) minC = c;
            if (c > maxC) maxC = c;
            if (r < minR) minR = r;
            if (r > maxR) maxR = r;
          }
        }
      }
      const w = (maxC - minC + 1) * cellSize;
      const h = (maxR - minR + 1) * cellSize;
      const ox = cx - w / 2 - minC * cellSize;
      const oy = cy - h / 2 - minR * cellSize;

      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (mat[r][c]) {
            drawBeveledBlock(ox + c * cellSize, oy + r * cellSize, cellSize, def, 1.0);
          }
        }
      }
    }

    function drawSideCard(x, y, w, h, title, accent) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();

      if (title) {
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, x + w / 2, y + 16);
      }
    }

    function render(now) {
      const accent = LEVEL_ACCENTS[(level - 1) % LEVEL_ACCENTS.length];

      // Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      bgGrad.addColorStop(0, '#090d16');
      bgGrad.addColorStop(1, '#111827');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle ambient stage glow behind board
      const halo = ctx.createRadialGradient(BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2, 20, BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2, 240);
      halo.addColorStop(0, accent + '22');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.save();
      ctx.translate(0, boardRecoilY);

      // Board Outer Frame
      ctx.fillStyle = '#070b13';
      ctx.fillRect(BOARD_X - 3, BOARD_Y - 3, BOARD_W + 6, BOARD_H + 6);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(BOARD_X - 2, BOARD_Y - 2, BOARD_W + 4, BOARD_H + 4);

      // Board Inner Background
      ctx.fillStyle = '#0b101b';
      ctx.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);

      // Subtle Grid Lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(BOARD_X + c * BLOCK, BOARD_Y);
        ctx.lineTo(BOARD_X + c * BLOCK, BOARD_Y + BOARD_H);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(BOARD_X, BOARD_Y + r * BLOCK);
        ctx.lineTo(BOARD_X + BOARD_W, BOARD_Y + r * BLOCK);
        ctx.stroke();
      }

      // Drop Motion Trails
      dropTrails.forEach(t => {
        const tg = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
        tg.addColorStop(0, 'transparent');
        tg.addColorStop(1, t.color);
        ctx.save();
        ctx.globalAlpha = t.alpha;
        ctx.fillStyle = tg;
        ctx.fillRect(t.x + 2, t.y, t.w - 4, t.h);
        ctx.restore();
      });

      // Locked Grid Blocks
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c]) {
            drawBeveledBlock(BOARD_X + c * BLOCK, BOARD_Y + r * BLOCK, BLOCK, grid[r][c], 1.0);
          }
        }
      }

      // Ghost Piece (Landing Projection)
      if (currentPiece) {
        const ghostY = getGhostY();
        const pulse = 0.22 + 0.08 * Math.sin(now * 0.008);
        currentPiece.matrix.forEach((row, r) => {
          row.forEach((val, c) => {
            if (val && ghostY + r >= 0) {
              const gx = BOARD_X + (currentPiece.x + c) * BLOCK + 1;
              const gy = BOARD_Y + (ghostY + r) * BLOCK + 1;
              ctx.save();
              ctx.fillStyle = currentPiece.style.base;
              ctx.globalAlpha = pulse;
              ctx.fillRect(gx, gy, BLOCK - 2, BLOCK - 2);
              ctx.globalAlpha = 0.65;
              ctx.strokeStyle = currentPiece.style.light;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(gx + 0.5, gy + 0.5, BLOCK - 3, BLOCK - 3);
              ctx.restore();
            }
          });
        });

        // Active Falling Piece
        currentPiece.matrix.forEach((row, r) => {
          row.forEach((val, c) => {
            if (val && currentPiece.y + r >= 0) {
              drawBeveledBlock(
                BOARD_X + (currentPiece.x + c) * BLOCK,
                BOARD_Y + (currentPiece.y + r) * BLOCK,
                BLOCK,
                currentPiece.style,
                1.0
              );
            }
          });
        });
      }

      // Line Clear Laser Flashes
      lineFlashes.forEach(f => {
        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(BOARD_X, f.y, BOARD_W, BLOCK);
        ctx.restore();
      });

      // Particles
      particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      });

      // Floating Score / Combo Popups
      floatingPopups.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      // Level-Up / Hazard Banner inside board
      if (levelBannerAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, levelBannerAlpha * 1.4);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(BOARD_X + 10, BOARD_Y + 46, BOARD_W - 20, 34);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(BOARD_X + 10, BOARD_Y + 46, BOARD_W - 20, 34);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(levelBannerText, BOARD_X + BOARD_W / 2, BOARD_Y + 67);
        ctx.restore();
      }

      ctx.restore(); // End board recoil transform

      // ================= LEFT PANEL (HOLD + STATS) =================
      const lx = 12;
      const lw = 90;
      drawSideCard(lx, BOARD_Y, lw, 92, 'HOLD (C)', accent);
      if (holdPieceIdx !== null) {
        ctx.save();
        if (!canHold) ctx.globalAlpha = 0.45;
        drawMiniPiece(holdPieceIdx, lx + lw / 2, BOARD_Y + 56, 13);
        ctx.restore();
      } else {
        ctx.fillStyle = '#475569';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('EMPTY', lx + lw / 2, BOARD_Y + 58);
      }

      // Stage Progress Card
      const nextStageIn = LINES_PER_LEVEL - (linesCleared % LINES_PER_LEVEL);
      const speedLabel = `${(350 / getDropInterval(level)).toFixed(1)}x`;
      drawSideCard(lx, BOARD_Y + 106, lw, 138, 'STAGE', accent);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`${level}`, lx + lw / 2, BOARD_Y + 144);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px sans-serif';
      ctx.fillText(`Speed: ${speedLabel}`, lx + lw / 2, BOARD_Y + 168);
      ctx.fillText(`Next Lvl: ${nextStageIn}L`, lx + lw / 2, BOARD_Y + 186);

      // Level Progress Bar
      const progPct = (linesCleared % LINES_PER_LEVEL) / LINES_PER_LEVEL;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(lx + 12, BOARD_Y + 198, lw - 24, 7);
      ctx.fillStyle = accent;
      ctx.fillRect(lx + 12, BOARD_Y + 198, (lw - 24) * progPct, 7);

      ctx.fillStyle = level >= 3 ? '#fbbf24' : '#64748b';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(level >= 3 ? 'STONE ROWS ON' : 'STAGE 3: HARD', lx + lw / 2, BOARD_Y + 228);

      // Quick Controls Legend Card
      drawSideCard(lx, BOARD_Y + 260, lw, 118, 'CONTROLS', '#94a3b8');
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '9px monospace';
      ctx.fillText('←/→ Move', lx + 9, BOARD_Y + 296);
      ctx.fillText('↑/W Rotate', lx + 9, BOARD_Y + 313);
      ctx.fillText('↓   Soft Drop', lx + 9, BOARD_Y + 330);
      ctx.fillText('SPC Hard Drop', lx + 9, BOARD_Y + 347);
      ctx.fillText('C   Hold', lx + 9, BOARD_Y + 364);

      // ================= RIGHT PANEL (NEXT 3 QUEUE) =================
      const rx = BOARD_X + BOARD_W + 12;
      const rw = 90;
      drawSideCard(rx, BOARD_Y, rw, 232, 'NEXT', accent);
      for (let i = 0; i < 3; i++) {
        if (nextQueue[i] !== undefined) {
          drawMiniPiece(nextQueue[i], rx + rw / 2, BOARD_Y + 56 + i * 64, i === 0 ? 14 : 12);
        }
      }

      // Combo Status Card
      drawSideCard(rx, BOARD_Y + 248, rw, 76, 'COMBO', '#fbbf24');
      ctx.textAlign = 'center';
      ctx.fillStyle = combo > 0 ? '#fde047' : '#475569';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(combo > 0 ? `${combo + 1}x` : '—', rx + rw / 2, BOARD_Y + 298);

      // Pause Overlay
      if (isPaused) {
        ctx.fillStyle = 'rgba(5, 8, 14, 0.8)';
        ctx.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2 - 8);
        ctx.fillStyle = accent;
        ctx.font = '12px sans-serif';
        ctx.fillText('Press P or Resume', BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2 + 18);
      }

      ctx.textAlign = 'left';
    }

    // ========================================================================
    // Input Handling (Physical Keyboard DAS/ARR + Touch Swipe + Virtual Gamepad)
    // ========================================================================
    function handleKeyDown(e) {
      if (isGameOver) return;
      ensureMusic();
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's', ' ', 'c', 'shift', 'p'].includes(k)) {
        lastNativeKeyMs = Date.now();
      }
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) {
        e.preventDefault();
      }

      if (k === 'p') { togglePause(); return; }
      if (isPaused) return;

      if (!e.repeat) {
        if (k === 'arrowleft' || k === 'a') { heldDirs.left = true; moveHorizontal(-1); }
        else if (k === 'arrowright' || k === 'd') { heldDirs.right = true; moveHorizontal(1); }
        else if (k === 'arrowdown' || k === 's') { heldDirs.down = true; softDrop(); }
        else if (k === 'arrowup' || k === 'w') { rotatePiece(true); }
        else if (k === ' ') { hardDrop(); }
        else if (k === 'c' || k === 'shift') { holdSwap(); }
      }
    }

    function handleKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') heldDirs.left = false;
      if (k === 'arrowright' || k === 'd') heldDirs.right = false;
      if (k === 'arrowdown' || k === 's') heldDirs.down = false;
    }

    function clearHeldKeys() {
      heldDirs.left = heldDirs.right = heldDirs.down = false;
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearHeldKeys);

    // Touch / Pointer Swipe Controls directly on canvas
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let swipeMoved = false;

    canvas.addEventListener('pointerdown', (e) => {
      if (isGameOver || isPaused) return;
      ensureMusic();
      touchStartX = e.clientX;
      touchStartY = e.clientY;
      touchStartTime = Date.now();
      swipeMoved = false;
    });

    canvas.addEventListener('pointermove', (e) => {
      if (isGameOver || isPaused || e.buttons === 0) return;
      const dx = e.clientX - touchStartX;
      const dy = e.clientY - touchStartY;
      if (Math.abs(dx) >= 24) {
        moveHorizontal(dx > 0 ? 1 : -1);
        touchStartX = e.clientX;
        swipeMoved = true;
      }
      if (dy >= 26) {
        softDrop();
        touchStartY = e.clientY;
        swipeMoved = true;
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      if (isGameOver || isPaused) return;
      const elapsed = Date.now() - touchStartTime;
      const dy = e.clientY - touchStartY;
      if (!swipeMoved && elapsed < 250) {
        rotatePiece(true);
      } else if (dy > 60 && elapsed < 220) {
        hardDrop();
      }
    });

    reset();

    return {
      handleKey: (key) => {
        // Ignore forwarded modal.js keydown if physical keydown already processed it
        if (Date.now() - lastNativeKeyMs < 40) return;
        if (isGameOver) return;
        ensureMusic();
        const k = key.toLowerCase();
        if (k === 'p') { togglePause(); return; }
        if (isPaused) return;
        if (k === 'arrowleft' || k === 'a') moveHorizontal(-1);
        else if (k === 'arrowright' || k === 'd') moveHorizontal(1);
        else if (k === 'arrowdown' || k === 's') softDrop();
        else if (k === 'arrowup' || k === 'w') rotatePiece(true);
        else if (k === ' ') hardDrop();
        else if (k === 'c' || k === 'shift') holdSwap();
      },
      destroy: () => {
        cancelAnimationFrame(animId);
        music.destroy();
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        window.removeEventListener('blur', clearHeldKeys);
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.TetroStackGame = TetroStackGame;
}
