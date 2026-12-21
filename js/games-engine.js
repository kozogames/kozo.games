/**
 * ArcadeNexus - Unified 20-in-1 Game Engine Suite
 * All 20 games built with native HTML5 Canvas & Responsive DOM
 * Includes Web Audio Synthesizer, Touch/Swipe/Gamepad/Keyboard Input, and High Score saving.
 */

const ArcadeEngine = (function () {
  let activeGameInstance = null;
  let isAudioMuted = false;
  let audioCtx = null;

  // ==========================================================================
  // 1. Web Audio Synthesizer (Zero external audio files required)
  // ==========================================================================
  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playSound(type) {
    if (isAudioMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === 'beep') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'jump') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'point' || type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880, now + 0.06); // A5
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'hit') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.setValueAtTime(240, now + 0.12);
        osc.frequency.setValueAtTime(180, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.5);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      } else if (type === 'win') {
        osc.type = 'triangle';
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const noteOsc = ctx.createOscillator();
          const noteGain = ctx.createGain();
          noteOsc.connect(noteGain);
          noteGain.connect(ctx.destination);
          noteOsc.frequency.setValueAtTime(freq, now + i * 0.09);
          noteGain.gain.setValueAtTime(0.08, now + i * 0.09);
          noteGain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.18);
          noteOsc.start(now + i * 0.09);
          noteOsc.stop(now + i * 0.09 + 0.18);
        });
      }
    } catch (e) {
      // Audio error suppressed safely
    }
  }

  // ==========================================================================
  // Helper: Standard Game Shell / HUD / Game Over Screen
  // ==========================================================================
  function createGameShell(container, title, options = {}) {
    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">${title}</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-val" id="engine-hud-score">0</span></div>
          <div class="hud-item"><span class="hud-label">RECORD</span><span class="hud-val" id="engine-hud-high">${options.highScore || 0}</span></div>
          <div class="hud-item">
            <button class="hud-restart-btn" id="hud-quick-restart" title="Restart Game">↻ Restart</button>
          </div>
          ${options.extraHud || ''}
        </div>
        <div class="game-stage-viewport" id="engine-stage-viewport"></div>
      </div>
    `;
    const viewport = container.querySelector('#engine-stage-viewport');
    return {
      viewport,
      setScore(val) {
        const el = container.querySelector('#engine-hud-score');
        if (el) el.textContent = val;
      },
      setHighScore(val) {
        const el = container.querySelector('#engine-hud-high');
        if (el) el.textContent = val;
      },
      bindRestart(fn) {
        const btn = container.querySelector('#hud-quick-restart');
        if (btn) btn.onclick = fn;
      },
      showWin(score, gameId, onRestart, extra = {}) {
        playSound('win');
        if (window.ArcadeRetention) {
          return window.ArcadeRetention.showOutcomeModal({
            viewport,
            gameId,
            type: 'win',
            score,
            onRestart,
            ...extra
          });
        }
        return this.showGameOver(score, gameId, onRestart, { ...extra, type: 'win' });
      },
      showGameOver(score, gameId, onRestart, extra = {}) {
        if (window.ArcadeRetention && !extra.skipRetention) {
          if (extra.type !== 'win') playSound('gameover');
          return window.ArcadeRetention.showOutcomeModal({
            viewport,
            gameId,
            type: extra.type || 'loss',
            score,
            onRestart,
            ...extra
          });
        }
        playSound('gameover');
        let isNewHigh = false;
        if (window.StorageModule) {
          isNewHigh = window.StorageModule.saveHighScore(gameId, score);
          this.setHighScore(window.StorageModule.getHighScore(gameId));
          if (extra.type === 'win') window.StorageModule.recordWin(gameId, { score, stage: extra.stage || 1, coinsEarned: extra.coinsEarned || 0 });
          else window.StorageModule.recordLoss(gameId, { score, stage: extra.stage || 1 });
        }
        const overlay = document.createElement('div');
        overlay.className = 'game-over-overlay';
        overlay.innerHTML = `
          <div class="game-over-card">
            <h2 class="game-over-title">GAME OVER</h2>
            <div class="game-over-score-row">
              <div class="go-stat"><span class="stat-lbl">Final Score</span><span class="stat-num">${score}</span></div>
              ${isNewHigh ? '<div class="new-record-tag">★ NEW HIGH SCORE! ★</div>' : ''}
            </div>
            <button class="stage-btn-primary restart-btn" id="engine-restart-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
              Play Again
            </button>
          </div>
        `;
        viewport.appendChild(overlay);
        const btn = overlay.querySelector('#engine-restart-btn');
        if (btn) btn.onclick = () => {
          overlay.remove();
          onRestart();
        };
      }
    };
  }

  // ==========================================================================
  // Helper: Setup Canvas with Device Pixel Ratio for sharp rendering
  // ==========================================================================
  function kozoFitBox(el, viewport, intrinsicW, intrinsicH, opts = {}) {
    if (!el || !viewport || !intrinsicW || !intrinsicH) return () => {};
    const padX = opts.padX !== undefined ? opts.padX : 10;
    const padY = opts.padY !== undefined ? opts.padY : 10;
    const reserveBottom = opts.reserveBottom || 0;
    const reserveTop = opts.reserveTop || 0;
    const maxScale = opts.maxScale || 4;
    let ro = null;
    function cleanup() {
      if (ro) { ro.disconnect(); ro = null; }
      window.removeEventListener('resize', update);
    }
    function update() {
      if (!el.isConnected || !viewport.isConnected) { cleanup(); return; }
      const cw = viewport.clientWidth - padX * 2;
      const ch = viewport.clientHeight - padY * 2 - reserveBottom - reserveTop;
      if (cw <= 24 || ch <= 24) return;
      const scale = Math.min(cw / intrinsicW, ch / intrinsicH, maxScale);
      el.style.width = Math.max(80, Math.floor(intrinsicW * scale)) + 'px';
      el.style.height = Math.max(80, Math.floor(intrinsicH * scale)) + 'px';
    }
    update();
    requestAnimationFrame(update);
    setTimeout(update, 60);
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(viewport);
    }
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', update);
    return function cleanup() {
      if (ro) { ro.disconnect(); ro = null; }
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', update);
    };
  }
  if (typeof window !== 'undefined' && !window.kozoFitBox) {
    window.kozoFitBox = kozoFitBox;
  }

  function setupCanvas(viewport, width = 600, height = 400, opts = {}) {
    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas';
    const dpr = opts.highDpi ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    viewport.appendChild(canvas);
    (window.kozoFitBox || kozoFitBox)(canvas, viewport, width, height, { padX: 8, padY: 8 });
    const ctx = canvas.getContext('2d');
    if (ctx && dpr !== 1) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { canvas, ctx, width, height, dpr };
  }

  // ==========================================================================
  // GAME 1: Snake (Smooth 60FPS Interpolated + Progressive Apple & Bombs)
  // ==========================================================================
  function createSnakeGame(container) {
    const gameId = 'snake';
    const highScoreInit = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Snake', {
      highScore: highScoreInit,
      extraHud: `<div class="hud-item"><span class="hud-label">STAGE</span><span class="hud-val" id="snk-stage">1</span></div>`
    });
    const stageEl = container.querySelector('#snk-stage');
    const { canvas, ctx } = setupCanvas(shell.viewport, 440, 440, { highDpi: true });
    canvas.style.touchAction = 'none';

    const gridSize = 22;
    const tileCount = 20;
    const W = tileCount * gridSize;

    // Pre-render static background, apple, and bomb sprites once to avoid per-frame CPU overhead
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = W;
    bgCanvas.height = W;
    const bgCtx = bgCanvas.getContext('2d');
    for (let x = 0; x < tileCount; x++) {
      for (let y = 0; y < tileCount; y++) {
        bgCtx.fillStyle = (x + y) % 2 === 0 ? '#142b1d' : '#183423';
        bgCtx.fillRect(x * gridSize, y * gridSize, gridSize, gridSize);
      }
    }
    bgCtx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    bgCtx.lineWidth = 2;
    bgCtx.strokeRect(1, 1, W - 2, W - 2);

    const spriteSize = 44;
    const spriteHalf = spriteSize * 0.5;
    const appleSprite = document.createElement('canvas');
    appleSprite.width = spriteSize;
    appleSprite.height = spriteSize;
    (function buildAppleSprite() {
      const sctx = appleSprite.getContext('2d');
      sctx.translate(spriteHalf, spriteHalf + 1);
      sctx.scale(1.4, 1.4);
      sctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      sctx.beginPath();
      sctx.ellipse(0, 8, 7.5, 3, 0, 0, Math.PI * 2);
      sctx.fill();

      const rGrad = sctx.createRadialGradient(-3, -3, 1.5, 0, 1, 10);
      rGrad.addColorStop(0, '#fca5a5');
      rGrad.addColorStop(0.35, '#ef4444');
      rGrad.addColorStop(1, '#991b1b');
      sctx.fillStyle = rGrad;
      sctx.beginPath();
      sctx.moveTo(0, -5);
      sctx.bezierCurveTo(6, -9, 10.5, -2, 8, 5);
      sctx.bezierCurveTo(6, 9.5, 1.5, 9.5, 0, 7.5);
      sctx.bezierCurveTo(-1.5, 9.5, -6, 9.5, -8, 5);
      sctx.bezierCurveTo(-10.5, -2, -6, -9, 0, -5);
      sctx.closePath();
      sctx.fill();

      sctx.strokeStyle = '#7f1d1d';
      sctx.lineWidth = 1;
      sctx.stroke();

      sctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      sctx.beginPath();
      sctx.ellipse(-3.8, -2.2, 2.2, 3.6, -0.4, 0, Math.PI * 2);
      sctx.fill();

      sctx.strokeStyle = '#78350f';
      sctx.lineWidth = 2.2;
      sctx.lineCap = 'round';
      sctx.beginPath();
      sctx.moveTo(0, -5);
      sctx.quadraticCurveTo(1, -9, 3, -10.5);
      sctx.stroke();

      sctx.fillStyle = '#4ade80';
      sctx.strokeStyle = '#15803d';
      sctx.lineWidth = 0.8;
      sctx.beginPath();
      sctx.moveTo(0.8, -6.8);
      sctx.quadraticCurveTo(6, -11.5, 8.5, -7);
      sctx.quadraticCurveTo(4.5, -4, 0.8, -6.8);
      sctx.fill();
      sctx.stroke();
    })();

    const bombSprite = document.createElement('canvas');
    bombSprite.width = spriteSize;
    bombSprite.height = spriteSize;
    (function buildBombSprite() {
      const bctx = bombSprite.getContext('2d');
      bctx.translate(spriteHalf, spriteHalf + 2);
      bctx.scale(1.38, 1.38);

      // Ground shadow
      bctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      bctx.beginPath();
      bctx.ellipse(0, 8, 7.8, 3, 0, 0, Math.PI * 2);
      bctx.fill();

      // Brass neck cap
      bctx.fillStyle = '#d97706';
      bctx.strokeStyle = '#78350f';
      bctx.lineWidth = 1;
      bctx.fillRect(-3.2, -9.2, 6.4, 3.5);
      bctx.strokeRect(-3.2, -9.2, 6.4, 3.5);

      // Fuse cord
      bctx.strokeStyle = '#fde68a';
      bctx.lineWidth = 1.8;
      bctx.lineCap = 'round';
      bctx.beginPath();
      bctx.moveTo(0, -9.2);
      bctx.quadraticCurveTo(2.5, -13, 6, -11.5);
      bctx.stroke();

      // Iron sphere body
      const bGrad = bctx.createRadialGradient(-3, -3.5, 1.2, 0, 0, 9.2);
      bGrad.addColorStop(0, '#64748b');
      bGrad.addColorStop(0.35, '#1e293b');
      bGrad.addColorStop(1, '#020617');
      bctx.fillStyle = bGrad;
      bctx.beginPath();
      bctx.arc(0, 0.5, 8.2, 0, Math.PI * 2);
      bctx.fill();
      bctx.strokeStyle = '#0f172a';
      bctx.lineWidth = 1.2;
      bctx.stroke();

      // Subtle danger warning glyph + rim highlight
      bctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      bctx.beginPath();
      bctx.ellipse(-3.2, -2.5, 1.8, 3.0, -0.45, 0, Math.PI * 2);
      bctx.fill();

      bctx.fillStyle = '#ef4444';
      bctx.beginPath();
      bctx.arc(1.2, 1.4, 2.3, 0, Math.PI * 2);
      bctx.fill();
    })();

    const headGrad = ctx.createLinearGradient(-10, -10, 12, 10);
    headGrad.addColorStop(0, '#34d399');
    headGrad.addColorStop(1, '#059669');

    let snake, prevSnake, velocity, inputQueue, food, bombs;
    let score, bestScore, stage, applesEaten, tickMs, lastTickTime, prevRenderTime, animId;
    let isGameOver, isPaused, waitingForMove, ateThisTick, stepCounter;
    let bannerText = '';
    let bannerTimer = 0;
    let particles = [];
    let renderPts = [];

    bestScore = highScoreInit;

    function getStageForScore(val) {
      if (val >= 320) return { stage: 5, bombCount: 4 };
      if (val >= 210) return { stage: 4, bombCount: 3 };
      if (val >= 120) return { stage: 3, bombCount: 2 };
      if (val >= 50) return { stage: 2, bombCount: 1 };
      return { stage: 1, bombCount: 0 };
    }

    function updateHudStats() {
      shell.setScore(score);
      if (score > bestScore) {
        bestScore = score;
        shell.setHighScore(bestScore);
        if (window.StorageModule) {
          window.StorageModule.saveHighScore(gameId, bestScore);
        }
      } else {
        shell.setHighScore(bestScore);
      }
      if (stageEl) stageEl.textContent = stage;
    }

    function isCellOccupied(x, y, excludeList = []) {
      if (snake && snake.some(s => s.x === x && s.y === y)) return true;
      if (food && food.x === x && food.y === y) return true;
      if (bombs && bombs.some(b => b.x === x && b.y === y)) return true;
      if (excludeList.some(c => c.x === x && c.y === y)) return true;
      return false;
    }

    function spawnFood() {
      const free = [];
      for (let x = 0; x < tileCount; x++) {
        for (let y = 0; y < tileCount; y++) {
          if (!snake || !snake.some(s => s.x === x && s.y === y)) {
            if (!bombs || !bombs.some(b => b.x === x && b.y === y)) {
              free.push({ x, y });
            }
          }
        }
      }
      if (free.length === 0) return { x: 0, y: 0 };
      return free[Math.floor(Math.random() * free.length)];
    }

    function spawnBombs(count) {
      bombs = [];
      if (count <= 0) return;
      const head = snake && snake[0] ? snake[0] : { x: 10, y: 10 };
      const vx = velocity ? velocity.x : 0;
      const vy = velocity ? velocity.y : -1;

      const candidates = [];
      const fallback = [];
      for (let x = 0; x < tileCount; x++) {
        for (let y = 0; y < tileCount; y++) {
          if (isCellOccupied(x, y)) continue;
          const distHead = Math.abs(x - head.x) + Math.abs(y - head.y);
          // Never spawn directly in front of the snake's nose (next 5 forward cells)
          let inForwardPath = false;
          for (let step = 1; step <= 5; step++) {
            if (x === head.x + vx * step && y === head.y + vy * step) {
              inForwardPath = true;
              break;
            }
          }
          if (distHead <= 3 || inForwardPath) continue;
          const distApple = food ? (Math.abs(x - food.x) + Math.abs(y - food.y)) : 99;
          if (distApple >= 2) candidates.push({ x, y });
          else fallback.push({ x, y });
        }
      }

      for (let i = 0; i < count; i++) {
        const pool = candidates.length > 0 ? candidates : fallback;
        if (pool.length === 0) break;
        // Prefer bombs that are also somewhat spread apart from each other
        let chosenIdx = Math.floor(Math.random() * pool.length);
        if (bombs.length > 0 && pool.length > 4) {
          for (let attempt = 0; attempt < 5; attempt++) {
            const idx = Math.floor(Math.random() * pool.length);
            const pt = pool[idx];
            const minSep = Math.min(...bombs.map(b => Math.abs(b.x - pt.x) + Math.abs(b.y - pt.y)));
            if (minSep >= 4) { chosenIdx = idx; break; }
          }
        }
        const picked = pool.splice(chosenIdx, 1)[0];
        bombs.push(picked);
      }
    }

    function reset() {
      const prevOverlay = shell.viewport.querySelector('.game-over-overlay');
      if (prevOverlay) prevOverlay.remove();

      snake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }, { x: 10, y: 13 }];
      prevSnake = snake.map(s => ({ x: s.x, y: s.y }));
      velocity = { x: 0, y: -1 };
      inputQueue = [];
      bombs = [];
      food = spawnFood();
      score = 0;
      applesEaten = 0;
      stage = 1;
      tickMs = 115;
      isGameOver = false;
      isPaused = false;
      waitingForMove = false;
      ateThisTick = false;
      stepCounter = 0;
      bannerText = '';
      bannerTimer = 0;
      particles = [];
      updateHudStats();
      const now = performance.now();
      lastTickTime = now;
      prevRenderTime = now;
      cancelAnimationFrame(animId);
      render(now, 1);
      animId = requestAnimationFrame(frame);
    }

    function spawnParticles(gx, gy, cols, count = 12, speedScale = 1) {
      const cx = gx * gridSize + gridSize * 0.5;
      const cy = gy * gridSize + gridSize * 0.5;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (40 + Math.random() * 90) * speedScale;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          r: 2 + Math.random() * 2.5,
          color: cols[i % cols.length],
          life: 0.45
        });
      }
    }

    function playCrunchSound() {
      if (isAudioMuted) return;
      try {
        const ac = getAudioContext();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(740, now + 0.08);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(g).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      } catch (_) {}
    }

    function tick() {
      if (isGameOver || isPaused || waitingForMove) return;

      prevSnake = snake.map(s => ({ x: s.x, y: s.y }));

      if (inputQueue.length > 0) {
        velocity = inputQueue.shift();
      }
      const head = { x: snake[0].x + velocity.x, y: snake[0].y + velocity.y };

      // Wall collision
      if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        return gameOver('wall');
      }

      // Bomb collision
      if (bombs.some(b => b.x === head.x && b.y === head.y)) {
        spawnParticles(head.x, head.y, ['#ef4444', '#f97316', '#facc15', '#475569'], 18, 1.35);
        return gameOver('bomb');
      }

      // Self collision (exclude tail when not eating since tail vacates cleanly)
      const willEat = head.x === food.x && head.y === food.y;
      const checkLen = willEat ? snake.length : snake.length - 1;
      for (let i = 0; i < checkLen; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
          return gameOver('self');
        }
      }

      stepCounter++;
      snake.unshift(head);
      if (willEat) {
        ateThisTick = true;
        applesEaten++;
        score += 10;
        const prevStage = stage;
        const tier = getStageForScore(score);
        stage = tier.stage;
        updateHudStats();
        playCrunchSound();
        spawnParticles(food.x, food.y, ['#ef4444', '#fca5a5', '#4ade80', '#fef08a'], 12, 1);

        // Respawn bombs before food so neither overlaps; ensures apple & bombs appear scattered together in advanced stages
        bombs = [];
        food = spawnFood();
        if (tier.bombCount > 0) {
          spawnBombs(tier.bombCount);
          if (stage > prevStage) {
            bannerText = stage === 2 ? '⚠️ مرحلة 2: احذر القنابل!' : `⚠️ مرحلة ${stage}: ${tier.bombCount} قنابل!`;
            bannerTimer = 2.0;
          }
        }
        tickMs = Math.max(74, 115 - Math.floor(score / 40) * 3);
      } else {
        ateThisTick = false;
        snake.pop();
      }
    }

    function frame(now) {
      if (isGameOver) return;
      const dtSec = Math.min(0.05, Math.max(0.001, (now - (prevRenderTime || now)) * 0.001));
      prevRenderTime = now;

      if (isPaused || waitingForMove) {
        lastTickTime = now;
      } else {
        if (now - lastTickTime > tickMs * 3) {
          lastTickTime = now - tickMs;
        }
        let steps = 0;
        while (!isGameOver && now - lastTickTime >= tickMs && steps < 2) {
          lastTickTime += tickMs;
          tick();
          steps++;
        }
        if (isGameOver) return;
      }

      if (bannerTimer > 0) {
        bannerTimer = Math.max(0, bannerTimer - dtSec);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vy += 120 * dtSec;
        p.life -= dtSec;
        if (p.life <= 0) particles.splice(i, 1);
      }

      const alpha = (isPaused || waitingForMove || isGameOver)
        ? 1
        : Math.min(1, Math.max(0, (now - lastTickTime) / tickMs));
      render(now, alpha);
      animId = requestAnimationFrame(frame);
    }

    function buildInterpolatedPoints(alpha) {
      const half = gridSize * 0.5;
      renderPts.length = 0;

      if (!prevSnake || prevSnake.length === 0 || alpha >= 0.999) {
        for (let i = 0; i < snake.length; i++) {
          renderPts.push({
            x: snake[i].x * gridSize + half,
            y: snake[i].y * gridSize + half
          });
        }
        return renderPts;
      }

      // Smoothly glide head from prevSnake[0] -> snake[0]
      renderPts.push({
        x: (prevSnake[0].x + (snake[0].x - prevSnake[0].x) * alpha) * gridSize + half,
        y: (prevSnake[0].y + (snake[0].y - prevSnake[0].y) * alpha) * gridSize + half
      });

      // Anchor exact grid corner joints
      for (let i = 1; i < snake.length; i++) {
        renderPts.push({
          x: snake[i].x * gridSize + half,
          y: snake[i].y * gridSize + half
        });
      }

      // Smoothly slide tail tip unless snake just grew this tick
      if (!ateThisTick && prevSnake.length > 0) {
        const prevTail = prevSnake[prevSnake.length - 1];
        const curTail = snake[snake.length - 1];
        renderPts.push({
          x: (prevTail.x + (curTail.x - prevTail.x) * alpha) * gridSize + half,
          y: (prevTail.y + (curTail.y - prevTail.y) * alpha) * gridSize + half
        });
      }

      return renderPts;
    }

    function drawSnake(tSec, alpha) {
      const pts = buildInterpolatedPoints(alpha);
      if (pts.length === 0) return;

      // 1. Batched drop shadow under body
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.lineWidth = gridSize * 0.74;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y + 3);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y + 3);
      }
      ctx.stroke();

      // 2. Tapered continuous tubular body (all outlines first, then inner fills so seams stay seamless)
      const bandSpecs = [
        { from: Math.floor(pts.length * 0.62), to: pts.length - 1, wOut: gridSize * 0.62, wIn: gridSize * 0.48 },
        { from: Math.floor(pts.length * 0.28), to: Math.floor(pts.length * 0.62), wOut: gridSize * 0.76, wIn: gridSize * 0.62 },
        { from: 0, to: Math.floor(pts.length * 0.28), wOut: gridSize * 0.88, wIn: gridSize * 0.74 }
      ];

      ctx.strokeStyle = '#065f46';
      for (let b = 0; b < bandSpecs.length; b++) {
        const spec = bandSpecs[b];
        if (spec.to <= spec.from && spec.to < pts.length - 1) continue;
        const startIdx = Math.max(0, spec.from);
        const endIdx = Math.min(pts.length - 1, Math.max(startIdx + 1, spec.to));
        if (endIdx <= startIdx) continue;
        ctx.lineWidth = spec.wOut;
        ctx.beginPath();
        ctx.moveTo(pts[startIdx].x, pts[startIdx].y);
        for (let i = startIdx + 1; i <= endIdx; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }

      ctx.strokeStyle = '#10b981';
      for (let b = 0; b < bandSpecs.length; b++) {
        const spec = bandSpecs[b];
        if (spec.to <= spec.from && spec.to < pts.length - 1) continue;
        const startIdx = Math.max(0, spec.from);
        const endIdx = Math.min(pts.length - 1, Math.max(startIdx + 1, spec.to));
        if (endIdx <= startIdx) continue;
        ctx.lineWidth = spec.wIn;
        ctx.beginPath();
        ctx.moveTo(pts[startIdx].x, pts[startIdx].y);
        for (let i = startIdx + 1; i <= endIdx; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }

      // 3. Subtle scale spots locked to step phase (zero flicker)
      ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.beginPath();
      for (let i = 1; i < snake.length; i++) {
        if (((stepCounter - i) & 1) === 0) {
          const p = pts[i];
          const r = gridSize * (0.20 - (i / Math.max(1, snake.length)) * 0.08);
          ctx.moveTo(p.x + r, p.y);
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      // 4. Detailed Snake Head facing movement vector
      const head = pts[0];
      const ang = Math.atan2(velocity.y, velocity.x);
      const distToFood = Math.hypot(snake[0].x - food.x, snake[0].y - food.y);
      const tongueOut = distToFood <= 3 || (Math.sin(tSec * 6) > 0.35);

      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(ang);

      if (tongueOut) {
        const flick = 5 + Math.sin(tSec * 22) * 2.2;
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gridSize * 0.45, 0);
        ctx.lineTo(gridSize * 0.45 + flick, 0);
        ctx.lineTo(gridSize * 0.45 + flick + 3.5, -2.8);
        ctx.moveTo(gridSize * 0.45 + flick, 0);
        ctx.lineTo(gridSize * 0.45 + flick + 3.5, 2.8);
        ctx.stroke();
      }

      ctx.fillStyle = headGrad;
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9, -8.5);
      ctx.quadraticCurveTo(3, -10.5, 11.5, -4.5);
      ctx.quadraticCurveTo(13.5, 0, 11.5, 4.5);
      ctx.quadraticCurveTo(3, 10.5, -9, 8.5);
      ctx.quadraticCurveTo(-11, 0, -9, -8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Expressive eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2.5, -5.2, 3.3, 0, Math.PI * 2);
      ctx.arc(2.5, 5.2, 3.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(3.6, -5.2, 1.8, 0, Math.PI * 2);
      ctx.arc(3.6, 5.2, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4.2, -5.9, 0.7, 0, Math.PI * 2);
      ctx.arc(4.2, 4.5, 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.arc(8.5, -2, 0.9, 0, Math.PI * 2);
      ctx.arc(8.5, 2, 0.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function render(now, alpha = 1) {
      const tSec = (now || performance.now()) * 0.001;

      // 1 draw call for static checkerboard & border
      ctx.drawImage(bgCanvas, 0, 0);

      // Draw cached Red Apple with gentle pulse
      const fx = food.x * gridSize + gridSize * 0.5;
      const fy = food.y * gridSize + gridSize * 0.5;
      const applePulse = (1 + 0.06 * Math.sin(tSec * 4.5)) * (30 / spriteSize);
      const drawW = spriteSize * applePulse;
      ctx.drawImage(appleSprite, fx - drawW * 0.5, fy - drawW * 0.5, drawW, drawW);

      // Draw Bombs simultaneously in advanced stages (Stage 2+)
      for (let i = 0; i < bombs.length; i++) {
        const b = bombs[i];
        const bx = b.x * gridSize + gridSize * 0.5;
        const by = b.y * gridSize + gridSize * 0.5;
        const bScale = (1 + 0.04 * Math.sin(tSec * 7 + i * 1.4)) * (30 / spriteSize);
        const bw = spriteSize * bScale;
        ctx.drawImage(bombSprite, bx - bw * 0.5, by - bw * 0.5, bw, bw);

        // Live fuse spark (lightweight circles, zero shadowBlur)
        const sparkR = 2.1 + 1.1 * Math.sin(tSec * 24 + i * 2);
        const sx = bx + 6 * 0.95;
        const sy = by - 9.5;
        ctx.fillStyle = (Math.floor(tSec * 16 + i) & 1) === 0 ? '#facc15' : '#fb923c';
        ctx.beginPath();
        ctx.arc(sx, sy, sparkR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lightweight particles
      if (particles.length > 0) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          ctx.globalAlpha = Math.max(0, p.life * 2.2);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Detailed smoothly-interpolated Snake
      drawSnake(tSec, alpha);

      // Optional non-blocking banner on bomb-stage unlock or post-ad resume cue
      if (waitingForMove) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.76)';
        ctx.fillRect(W * 0.1, W * 0.80, W * 0.8, 38);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W * 0.1, W * 0.80, W * 0.8, 38);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`استمرار بالسكور ${score} — اضغط أي اتجاه للمتابعة`, W * 0.5, W * 0.80 + 19);
      } else if (isPaused) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
        ctx.fillRect(0, 0, W, W);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('إيقاف مؤقت — اضغط Space للمتابعة', W * 0.5, W * 0.5);
      } else if (bannerTimer > 0 && bannerText) {
        const a = Math.min(1, bannerTimer * 1.5);
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
        ctx.fillRect(W * 0.18, 12, W * 0.64, 30);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bannerText, W * 0.5, 27);
        ctx.globalAlpha = 1;
      }
    }

    function reviveSnakeKeepScore() {
      // Preserve current run score & stage, relocate snake safely away from walls and bombs
      const keepLen = Math.min(Math.max(3, snake.length), 10);
      const cy = 10;
      const startX = Math.min(tileCount - 5, Math.max(4, Math.floor(tileCount * 0.5) + Math.floor(keepLen * 0.35)));
      snake = [];
      for (let i = 0; i < keepLen; i++) {
        snake.push({ x: Math.max(1, startX - i), y: cy });
      }
      prevSnake = snake.map(s => ({ x: s.x, y: s.y }));
      velocity = { x: 1, y: 0 };
      inputQueue = [];
      isGameOver = false;
      isPaused = false;
      ateThisTick = false;
      waitingForMove = true;

      // Ensure active bombs & food are safe away from the resumed snake & its immediate path
      const tier = getStageForScore(score);
      stage = tier.stage;
      if (!food || snake.some(s => s.x === food.x && s.y === food.y)) {
        food = spawnFood();
      }
      particles = [];
      bombs = [];
      if (tier.bombCount > 0) {
        spawnBombs(tier.bombCount);
      }

      updateHudStats();
      const now = performance.now();
      lastTickTime = now;
      prevRenderTime = now;
      cancelAnimationFrame(animId);
      render(now, 1);
      animId = requestAnimationFrame(frame);
    }

    function showSnakeLossModal(cause) {
      const prev = shell.viewport.querySelector('.game-over-overlay');
      if (prev) prev.remove();

      playSound('gameover');
      const isNewHigh = score > 0 && score >= bestScore && score > highScoreInit;
      if (window.StorageModule && score > window.StorageModule.getHighScore(gameId)) {
        window.StorageModule.saveHighScore(gameId, score);
      }

      const causeLabel = cause === 'bomb'
        ? '💥 اصطدمت بقنبلة!'
        : (cause === 'self' ? '🐍 اصطدمت بنفسك!' : '🧱 اصطدمت بالجدار!');

      const overlay = document.createElement('div');
      overlay.className = 'game-over-overlay';
      overlay.innerHTML = `
        <div class="game-over-card" dir="rtl" style="max-width:340px;background:linear-gradient(165deg,#0f172a,#1e293b);border:1.5px solid rgba(52,211,153,0.4);color:#f8fafc;">
          <h2 class="game-over-title" style="color:#f87171;margin:0;">انتهت الجولة</h2>
          <div style="font-size:13px;font-weight:700;color:#cbd5e1;">${causeLabel}</div>
          <div class="game-over-score-row" style="width:100%;justify-content:center;gap:20px;">
            <div class="go-stat">
              <span class="stat-lbl" style="color:#94a3b8;">السكور الحالي</span>
              <span class="stat-num" id="snk-go-score" style="color:#34d399;">${score}</span>
            </div>
            <div class="go-stat">
              <span class="stat-lbl" style="color:#94a3b8;">أعلى سكور</span>
              <span class="stat-num" id="snk-go-best" style="color:#facc15;">${bestScore}</span>
            </div>
            ${isNewHigh ? '<div class="new-record-tag">★ رقم قياسي جديد! ★</div>' : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:9px;width:100%;">
            <button type="button" class="stage-btn-primary restart-btn" id="snk-ad-continue-btn" style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;background:linear-gradient(135deg,#059669,#10b981);color:#ffffff;font-weight:800;">
              🎬 شاهد إعلاناً للاستكمال على نفس السكور (${score})
            </button>
            <button type="button" class="stage-btn-secondary restart-btn" id="snk-restart-btn" style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;background:#334155;color:#f8fafc;border:1px solid rgba(148,163,184,0.45);font-weight:700;">
              ↻ إعادة اللعب
            </button>
          </div>
          <div id="snk-ad-status" style="display:none;font-size:11px;color:#cbd5e1;margin-top:4px;"></div>
        </div>
      `;
      shell.viewport.appendChild(overlay);

      const statusEl = overlay.querySelector('#snk-ad-status');
      const adBtn = overlay.querySelector('#snk-ad-continue-btn');
      const restartBtn = overlay.querySelector('#snk-restart-btn');

      if (adBtn) {
        adBtn.onclick = () => {
          const notifyUnavail = () => {
            if (window.ArcadeRetention && typeof window.ArcadeRetention.notifyAdUnavailable === 'function') {
              window.ArcadeRetention.notifyAdUnavailable(statusEl);
            } else if (statusEl) {
              statusEl.textContent = 'بانتظار ربط مزوّد الإعلانات (Ad SDK Hook Ready)';
              statusEl.style.display = 'block';
            }
          };
          if (!window.ArcadeAds) return notifyUnavail();
          window.ArcadeAds.showRewarded({
            gameId,
            placement: 'snake_continue_same_score',
            rewardType: 'continue_score',
            amount: score,
            onReward: () => {
              overlay.remove();
              reviveSnakeKeepScore();
            },
            onUnavailable: notifyUnavail
          });
        };
      }

      if (restartBtn) {
        restartBtn.onclick = () => {
          if (window.StorageModule) {
            window.StorageModule.recordLoss(gameId, { score, stage, coinsEarned: 0 });
          }
          overlay.remove();
          reset();
        };
      }
    }

    function gameOver(cause = 'wall') {
      isGameOver = true;
      cancelAnimationFrame(animId);
      render(performance.now(), 1);
      showSnakeLossModal(cause);
    }

    function queueDir(nx, ny) {
      if (isGameOver) return;
      if (waitingForMove) {
        const neck = snake[1] ? { x: snake[1].x - snake[0].x, y: snake[1].y - snake[0].y } : null;
        if (neck && nx === neck.x && ny === neck.y) return;
        velocity = { x: nx, y: ny };
        inputQueue = [];
        waitingForMove = false;
        isPaused = false;
        tick();
        lastTickTime = performance.now();
        return;
      }
      if (isPaused) isPaused = false;
      const last = inputQueue.length > 0 ? inputQueue[inputQueue.length - 1] : velocity;
      if (nx === -last.x && ny === -last.y) return;
      if (nx === last.x && ny === last.y) return;
      if (inputQueue.length < 3) inputQueue.push({ x: nx, y: ny });
    }

    function handleKey(key) {
      if (isGameOver) return;
      const k = String(key || '').toLowerCase();
      if (k === 'arrowup' || k === 'w') queueDir(0, -1);
      else if (k === 'arrowdown' || k === 's') queueDir(0, 1);
      else if (k === 'arrowleft' || k === 'a') queueDir(-1, 0);
      else if (k === 'arrowright' || k === 'd') queueDir(1, 0);
      else if ((k === ' ' || k === 'p') && !waitingForMove) {
        isPaused = !isPaused;
      }
    }

    // Floating Virtual Joystick (touch) + instant swipe Pointer controls (desktop & flicks)
    const snkJoy = (window.MobileControls && typeof window.MobileControls.attachJoystick === 'function')
      ? window.MobileControls.attachJoystick(canvas, {
          overlayHost: shell.viewport,
          deadzone: 0.28,
          maxRadius: 38,
          filter: () => !isGameOver,
          onMove: (st) => {
            if (isGameOver || st.strength < 0.25) return;
            if (Math.abs(st.x) > Math.abs(st.y)) queueDir(st.x > 0 ? 1 : -1, 0);
            else queueDir(0, st.y > 0 ? 1 : -1);
          }
        })
      : null;

    let touchStart = null;
    function onPointerDown(e) {
      if (e.pointerType === 'touch' && snkJoy) return;
      touchStart = { x: e.clientX, y: e.clientY };
    }
    function onPointerMove(e) {
      if (!touchStart || isGameOver) return;
      const dx = e.clientX - touchStart.x;
      const dy = e.clientY - touchStart.y;
      if (Math.hypot(dx, dy) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
      else queueDir(0, dy > 0 ? 1 : -1);
      touchStart = { x: e.clientX, y: e.clientY };
    }
    function onPointerUp(e) {
      if (!touchStart || isGameOver) { touchStart = null; return; }
      const dx = e.clientX - touchStart.x;
      const dy = e.clientY - touchStart.y;
      touchStart = null;
      if (Math.hypot(dx, dy) < 14) return;
      if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
      else queueDir(0, dy > 0 ? 1 : -1);
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    shell.bindRestart(reset);
    reset();

    return {
      handleKey,
      destroy: () => {
        cancelAnimationFrame(animId);
        if (snkJoy) snkJoy.destroy();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
      },
      _debug: {
        getState: () => ({
          score,
          bestScore,
          stage,
          applesEaten,
          tickMs,
          snakeLen: snake.length,
          head: { ...snake[0] },
          food: { ...food },
          bombs: bombs.map(b => ({ ...b })),
          isGameOver,
          waitingForMove,
          isPaused
        }),
        placeFoodInFront: () => {
          const tx = Math.max(1, Math.min(tileCount - 2, snake[0].x + velocity.x));
          const ty = Math.max(1, Math.min(tileCount - 2, snake[0].y + velocity.y));
          food = { x: tx, y: ty };
          tick();
        },
        setScoreAndRefresh: (val) => {
          score = val;
          const prevStage = stage;
          const tier = getStageForScore(score);
          stage = tier.stage;
          updateHudStats();
          bombs = [];
          food = spawnFood();
          if (tier.bombCount > 0) spawnBombs(tier.bombCount);
          if (stage > prevStage && tier.bombCount > 0) {
            bannerText = stage === 2 ? '⚠️ مرحلة 2: احذر القنابل!' : `⚠️ مرحلة ${stage}: ${tier.bombCount} قنابل!`;
            bannerTimer = 2.0;
          }
          render(performance.now(), 1);
        },
        triggerBombHit: () => {
          if (bombs.length === 0) spawnBombs(1);
          const b = bombs[0];
          snake[0] = { x: b.x - velocity.x, y: b.y - velocity.y };
          tick();
        },
        triggerWallHit: () => {
          snake[0] = { x: 0, y: 10 };
          velocity = { x: -1, y: 0 };
          inputQueue = [];
          tick();
        }
      }
    };
  }

  // ==========================================================================
  // GAME 2: 2048 Fusion
  // ==========================================================================
  function create2048Game(container) {
    const gameId = '2048';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, '2048 Fusion', { highScore });
    let grid, score, isGameOver = false;

    shell.viewport.innerHTML = `<div class="board-2048" id="grid-2048"></div>`;
    const boardEl = shell.viewport.querySelector('#grid-2048');

    function reset() {
      grid = Array(4).fill(null).map(() => Array(4).fill(0));
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      spawnTile();
      spawnTile();
      render();
    }

    function spawnTile() {
      const empties = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === 0) empties.push({ r, c });
        }
      }
      if (empties.length > 0) {
        const spot = empties[Math.floor(Math.random() * empties.length)];
        grid[spot.r][spot.c] = Math.random() < 0.9 ? 2 : 4;
      }
    }

    function slide(row) {
      let filtered = row.filter(val => val !== 0);
      for (let i = 0; i < filtered.length - 1; i++) {
        if (filtered[i] === filtered[i + 1]) {
          filtered[i] *= 2;
          score += filtered[i];
          filtered.splice(i + 1, 1);
          playSound('point');
        }
      }
      while (filtered.length < 4) filtered.push(0);
      return filtered;
    }

    function move(dir) {
      if (isGameOver) return;
      let prev = JSON.stringify(grid);
      if (dir === 'left') {
        grid = grid.map(row => slide(row));
      } else if (dir === 'right') {
        grid = grid.map(row => slide([...row].reverse()).reverse());
      } else if (dir === 'up') {
        for (let c = 0; c < 4; c++) {
          let col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
          col = slide(col);
          for (let r = 0; r < 4; r++) grid[r][c] = col[r];
        }
      } else if (dir === 'down') {
        for (let c = 0; c < 4; c++) {
          let col = [grid[3][c], grid[2][c], grid[1][c], grid[0][c]];
          col = slide(col);
          for (let r = 0; r < 4; r++) grid[3 - r][c] = col[r];
        }
      }
      if (JSON.stringify(grid) !== prev) {
        spawnTile();
        shell.setScore(score);
        render();
        checkGameOver();
      }
    }

    function checkGameOver() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === 0) return;
          if (c < 3 && grid[r][c] === grid[r][c + 1]) return;
          if (r < 3 && grid[r][c] === grid[r + 1][c]) return;
        }
      }
      isGameOver = true;
      shell.showGameOver(score, gameId, reset);
    }

    function render() {
      boardEl.innerHTML = '';
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = grid[r][c];
          const tile = document.createElement('div');
          tile.className = `tile-2048 val-${val}`;
          tile.textContent = val > 0 ? val : '';
          boardEl.appendChild(tile);
        }
      }
    }

    function handleKey(key) {
      const k = key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') move('left');
      if (k === 'arrowright' || k === 'd') move('right');
      if (k === 'arrowup' || k === 'w') move('up');
      if (k === 'arrowdown' || k === 's') move('down');
    }

    reset();
    return { handleKey, destroy: () => {} };
  }

  // ==========================================================================
  // GAME 3: Cyber Flap (Progressive Stages, 1 Heart, +20 Coins/Stage, 100-Coin Revive)
  // ==========================================================================
  function createFlappyGame(container) {
    const gameId = 'flappy-bird';
    const STORAGE_KEY = 'arcadenexus_cyberflap_save';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;

    let coins = 0;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.coins === 'number') coins = saved.coins;
    } catch (_) {}

    function persistCoins() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ coins }));
      } catch (_) {}
    }

    const shell = createGameShell(container, 'Cyber Flap', {
      highScore,
      extraHud: `
        <div class="hud-item"><span class="hud-label">STAGE</span><span class="hud-val text-cyan" id="cf-stage">1</span></div>
        <div class="hud-item"><span class="hud-label">LIFE</span><span class="hud-val" id="cf-hearts">❤️</span></div>
        <div class="hud-item"><span class="hud-label">COINS</span><span class="hud-val text-amber" id="cf-coins">🪙 ${coins}</span></div>
      `
    });
    const { canvas, ctx } = setupCanvas(shell.viewport, 360, 480);

    const stageEl = container.querySelector('#cf-stage');
    const heartsEl = container.querySelector('#cf-hearts');
    const coinsEl = container.querySelector('#cf-coins');

    let bird, pipes, score, stage, hearts, stageTargetGates, gatesSpawned, gatesPassed;
    let started, isGameOver, stageClearTimer, invulnTimer, animId, activeOverlay, bobTime;

    function syncHud() {
      if (stageEl) stageEl.textContent = String(stage);
      if (heartsEl) heartsEl.textContent = hearts > 0 ? '❤️'.repeat(hearts) : '🖤';
      if (coinsEl) coinsEl.textContent = `🪙 ${coins}`;
    }

    function clearOverlay() {
      if (activeOverlay) {
        activeOverlay.remove();
        activeOverlay = null;
      }
    }

    function startStage(stg, keepScoreAndHearts) {
      clearOverlay();
      stage = stg;
      if (!keepScoreAndHearts) {
        score = 0;
        hearts = 1;
        shell.setScore(0);
      }
      stageTargetGates = 6 + (stage - 1) * 3; // Longer track on every stage
      gatesSpawned = 0;
      gatesPassed = 0;
      pipes = [];
      bird = { x: 68, y: 210, vy: 0, gravity: 0.35, jump: -6.5, radius: 12 };
      started = false;
      isGameOver = false;
      stageClearTimer = 0;
      invulnTimer = 0;
      bobTime = 0;

      syncHud();
      spawnPipe();
      cancelAnimationFrame(animId);
      loop();
    }

    function reset() {
      startStage(1, false);
    }

    function spawnPipe() {
      if (gatesSpawned >= stageTargetGates) return;
      const gap = Math.max(96, 118 - (stage - 1) * 2);
      const topHeight = Math.floor(Math.random() * (canvas.height - gap - 120)) + 40;
      gatesSpawned += 1;
      pipes.push({
        x: canvas.width + (pipes.length === 0 ? 40 : 0),
        top: topHeight,
        bottom: topHeight + gap,
        passed: false,
        isFinishGate: gatesSpawned === stageTargetGates
      });
    }

    function loop() {
      if (isGameOver) return;

      if (stageClearTimer > 0) {
        stageClearTimer -= 1;
        if (stageClearTimer <= 0) {
          startStage(stage + 1, true);
          return;
        }
        render();
        animId = requestAnimationFrame(loop);
        return;
      }

      if (!started) {
        bobTime += 0.08;
        bird.y = 210 + Math.sin(bobTime) * 7;
        render();
        animId = requestAnimationFrame(loop);
        return;
      }

      if (invulnTimer > 0) invulnTimer -= 1;

      bird.vy += bird.gravity;
      bird.y += bird.vy;

      // Update Pipes (spawn up to stageTargetGates)
      const pipeSpeed = Math.min(3.3, 2.2 + (stage - 1) * 0.14);
      if (gatesSpawned < stageTargetGates && (pipes.length === 0 || pipes[pipes.length - 1].x < canvas.width - 165)) {
        spawnPipe();
      }

      for (let i = 0; i < pipes.length; i++) {
        const p = pipes[i];
        p.x -= pipeSpeed;

        // Score & Stage Progress
        if (!p.passed && p.x + 40 < bird.x) {
          p.passed = true;
          gatesPassed += 1;
          score += 1;
          shell.setScore(score);
          playSound('point');

          if (gatesPassed >= stageTargetGates) {
            // Stage Cleared! Award +20 Coins!
            coins += 20;
            persistCoins();
            if (window.StorageModule) {
              window.StorageModule.recordWin(gameId, { score, stage: stage + 1, absoluteCoins: coins, hearts });
            }
            syncHud();
            playSound('win');
            stageClearTimer = 95; // ~1.5s celebration banner before next stage
            render();
            animId = requestAnimationFrame(loop);
            return;
          }
        }

        // Collision Check
        if (invulnTimer <= 0 && bird.x + bird.radius > p.x && bird.x - bird.radius < p.x + 40) {
          if (bird.y - bird.radius < p.top || bird.y + bird.radius > p.bottom) {
            return handleCrash();
          }
        }
      }

      pipes = pipes.filter(p => p.x > -50);

      // Floor / Ceiling Collision
      if (bird.y + bird.radius >= canvas.height || bird.y - bird.radius <= 0) {
        return handleCrash();
      }

      render();
      animId = requestAnimationFrame(loop);
    }

    function render() {
      ctx.fillStyle = '#0b0f19';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle Stage Progress Track Bar at top of canvas
      const progress = stageTargetGates > 0 ? Math.min(1, gatesPassed / stageTargetGates) : 0;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.fillRect(16, 10, canvas.width - 32, 6);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(16, 10, (canvas.width - 32) * progress, 6);

      // Draw Laser Gates (Pipes)
      pipes.forEach(p => {
        const gateCol = p.isFinishGate ? '#fbbf24' : '#06b6d4';
        ctx.fillStyle = gateCol;
        ctx.shadowColor = gateCol;
        ctx.shadowBlur = 10;
        ctx.fillRect(p.x, 0, 40, p.top);
        ctx.fillRect(p.x, p.bottom, 40, canvas.height - p.bottom);

        // Neon beam between gates
        ctx.fillStyle = p.isFinishGate ? 'rgba(251, 191, 36, 0.28)' : 'rgba(6, 182, 212, 0.2)';
        ctx.fillRect(p.x + 18, p.top, 4, p.bottom - p.top);
      });

      // Draw Cyber Drone Bird
      const blinkSkip = invulnTimer > 0 && Math.floor(invulnTimer / 5) % 2 === 0;
      if (!blinkSkip) {
        ctx.fillStyle = '#f59e0b';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, bird.radius, 0, Math.PI * 2);
        ctx.fill();

        // Wing glow
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(bird.x + 4, bird.y - 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Start Guidance Prompt before first tap
      if (!started && !isGameOver && stageClearTimer <= 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(11, 15, 25, 0.78)';
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(22, 286, canvas.width - 44, 114, 12);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.fillText(`Stage ${stage} • ${stageTargetGates} Gates`, canvas.width / 2, 312);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText('اضغط باستمرار أو انقر لإبقاء الكرة مرتفعة', canvas.width / 2, 340);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText('Tap / Click / Space to Keep Rising!', canvas.width / 2, 364);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillText('Clear Stage = +20 🪙  •  1 Heart ❤️', canvas.width / 2, 386);
        ctx.restore();
      }

      // Stage Clear +20 Coins Banner
      if (stageClearTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(11, 15, 25, 0.84)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(38, 175, canvas.width - 76, 115, 14);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 20px system-ui, sans-serif';
        ctx.fillText(`STAGE ${stage} CLEARED!`, canvas.width / 2, 212);

        ctx.fillStyle = '#fde047';
        ctx.font = '800 17px system-ui, sans-serif';
        ctx.fillText('+20 🪙 Gold Coins!', canvas.width / 2, 244);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText(`Next: Stage ${stage + 1} (${stageTargetGates + 3} Gates)`, canvas.width / 2, 272);
        ctx.restore();
      }
    }

    function jump() {
      if (isGameOver || stageClearTimer > 0) return;
      if (!started) started = true;
      bird.vy = bird.jump;
      playSound('jump');
    }

    function recoverFromCrash() {
      // Safe recovery with remaining/revived heart
      bird.y = 210;
      bird.vy = 0;
      started = false; // Wait cleanly for player's tap so they don't instantly fall again
      invulnTimer = 85;
      // Clear any pipe directly blocking the drone spawn column
      pipes = pipes.filter(p => p.x > bird.x + 90 || p.x + 40 < bird.x - 40);
      syncHud();
      loop();
    }

    function handleCrash() {
      playSound('hit');
      hearts = Math.max(0, hearts - 1);
      syncHud();

      if (hearts > 0) {
        cancelAnimationFrame(animId);
        recoverFromCrash();
        return;
      }

      // 0 Hearts -> Offer Restart OR Pay 100 Coins for +1 Extra Life!
      isGameOver = true;
      cancelAnimationFrame(animId);
      playSound('gameover');

      let isNewHigh = false;
      if (window.StorageModule) {
        isNewHigh = window.StorageModule.saveHighScore(gameId, score);
        shell.setHighScore(window.StorageModule.getHighScore(gameId));
        window.StorageModule.recordLoss(gameId, { score, stage, absoluteCoins: coins, hearts: 0 });
      }

      const canRevive = coins >= 100;
      const overlay = document.createElement('div');
      overlay.className = 'game-over-overlay';
      overlay.innerHTML = `
        <div class="game-over-card" style="max-width:300px;">
          <h2 class="game-over-title">CRASHED!</h2>
          <div class="game-over-score-row">
            <div class="go-stat"><span class="stat-lbl">Score (Stage ${stage})</span><span class="stat-num">${score}</span></div>
            <div class="go-stat"><span class="stat-lbl">Coins</span><span class="stat-num" style="color:#fbbf24;">🪙 ${coins}</span></div>
            ${isNewHigh ? '<div class="new-record-tag">★ NEW HIGH SCORE! ★</div>' : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;width:100%;">
            <button class="stage-btn-primary restart-btn" id="cf-revive-btn" ${canRevive ? '' : 'disabled'} style="${canRevive ? 'background:linear-gradient(135deg,#f59e0b,#d97706);' : 'opacity:0.45;cursor:not-allowed;'}">
              ❤️ إكمال بروح إضافية (100 🪙)
            </button>
            <button class="stage-btn-secondary restart-btn" id="cf-ad-revive-btn" style="border-color:rgba(56,189,248,0.5);">
              🎬 شاهد إعلان للإكمال مجاناً
            </button>
            <button class="stage-btn-primary restart-btn" id="cf-restart-btn" style="background:rgba(51,65,85,0.9);">
              ↻ العودة من البداية (Stage 1)
            </button>
          </div>
          <div id="cf-ad-status" style="display:none;font-size:11px;color:#94a3b8;margin-top:8px;"></div>
        </div>
      `;
      shell.viewport.appendChild(overlay);
      activeOverlay = overlay;

      const reviveBtn = overlay.querySelector('#cf-revive-btn');
      if (reviveBtn) {
        reviveBtn.onclick = () => {
          if (coins < 100) return;
          coins -= 100;
          persistCoins();
          hearts = 1; // Extra life granted!
          if (window.StorageModule) {
            window.StorageModule.updateGameProgress(gameId, { coins, hearts });
          }
          isGameOver = false;
          clearOverlay();
          playSound('win');
          recoverFromCrash();
        };
      }

      const adReviveBtn = overlay.querySelector('#cf-ad-revive-btn');
      const adStatusEl = overlay.querySelector('#cf-ad-status');
      if (adReviveBtn) {
        adReviveBtn.onclick = () => {
          if (!window.ArcadeAds) {
            if (window.ArcadeRetention) window.ArcadeRetention.notifyAdUnavailable(adStatusEl);
            return;
          }
          window.ArcadeAds.showRewarded({
            gameId,
            placement: 'gameover_revive',
            rewardType: 'extra_life',
            amount: 1,
            onReward: () => {
              hearts = 1;
              if (window.StorageModule) window.StorageModule.setGameHearts(gameId, 1);
              isGameOver = false;
              clearOverlay();
              playSound('win');
              recoverFromCrash();
            },
            onUnavailable: () => {
              if (window.ArcadeRetention) window.ArcadeRetention.notifyAdUnavailable(adStatusEl);
            }
          });
        };
      }

      const restartBtn = overlay.querySelector('#cf-restart-btn');
      if (restartBtn) {
        restartBtn.onclick = () => {
          reset();
        };
      }
    }

    function handleKey(k) {
      if (k === ' ' || k === 'arrowup' || k === 'w' || k === 'a' || k === 'b') jump();
    }

    shell.bindRestart(reset);
    canvas.addEventListener('pointerdown', jump);
    reset();
    return {
      handleKey,
      destroy: () => {
        cancelAnimationFrame(animId);
        clearOverlay();
      }
    };
  }

  // ==========================================================================
  // GAME 4: Tetro Stack (Tetris)
  // ==========================================================================
  function createTetrisGame(container) {
    const gameId = 'tetris';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Tetro Stack', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 300, 480);

    const COLS = 10, ROWS = 20, BLOCK = 24;
    const SHAPES = [
      [[1, 1, 1, 1]], // I
      [[1, 1], [1, 1]], // O
      [[0, 1, 0], [1, 1, 1]], // T
      [[1, 0, 0], [1, 1, 1]], // L
      [[0, 0, 1], [1, 1, 1]], // J
      [[0, 1, 1], [1, 1, 0]], // S
      [[1, 1, 0], [0, 1, 1]]  // Z
    ];
    const COLORS = ['#00f3ff', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#ef4444'];

    let grid, currentPiece, dropTimer, score, isGameOver;

    function reset() {
      grid = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      clearInterval(dropTimer);
      spawnPiece();
      dropTimer = setInterval(tick, 500);
      render();
    }

    function spawnPiece() {
      const idx = Math.floor(Math.random() * SHAPES.length);
      currentPiece = {
        matrix: SHAPES[idx],
        color: COLORS[idx],
        x: Math.floor(COLS / 2) - Math.floor(SHAPES[idx][0].length / 2),
        y: 0
      };
      if (collide(grid, currentPiece)) {
        gameOver();
      }
    }

    function collide(grid, piece) {
      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[r].length; c++) {
          if (piece.matrix[r][c]) {
            const newY = piece.y + r;
            const newX = piece.x + c;
            if (newX < 0 || newX >= COLS || newY >= ROWS || (newY >= 0 && grid[newY][newX])) {
              return true;
            }
          }
        }
      }
      return false;
    }

    function merge() {
      currentPiece.matrix.forEach((row, r) => {
        row.forEach((val, c) => {
          if (val) grid[currentPiece.y + r][currentPiece.x + c] = currentPiece.color;
        });
      });
      clearLines();
      spawnPiece();
    }

    function clearLines() {
      let lines = 0;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r].every(cell => cell !== 0)) {
          grid.splice(r, 1);
          grid.unshift(Array(COLS).fill(0));
          lines++;
          r++;
        }
      }
      if (lines > 0) {
        score += lines * 100 * lines;
        shell.setScore(score);
        playSound('point');
      }
    }

    function tick() {
      if (isGameOver) return;
      currentPiece.y++;
      if (collide(grid, currentPiece)) {
        currentPiece.y--;
        merge();
      }
      render();
    }

    function rotate() {
      const m = currentPiece.matrix;
      const rotated = m[0].map((_, i) => m.map(row => row[i]).reverse());
      const prev = currentPiece.matrix;
      currentPiece.matrix = rotated;
      if (collide(grid, currentPiece)) {
        currentPiece.matrix = prev;
      } else {
        playSound('beep');
      }
      render();
    }

    function render() {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Grid
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c]) {
            ctx.fillStyle = grid[r][c];
            ctx.fillRect(c * BLOCK + 1, r * BLOCK + 1, BLOCK - 2, BLOCK - 2);
          } else {
            ctx.strokeStyle = '#151b26';
            ctx.strokeRect(c * BLOCK, r * BLOCK, BLOCK, BLOCK);
          }
        }
      }

      // Draw Active Piece
      if (currentPiece) {
        ctx.fillStyle = currentPiece.color;
        ctx.shadowColor = currentPiece.color;
        ctx.shadowBlur = 8;
        currentPiece.matrix.forEach((row, r) => {
          row.forEach((val, c) => {
            if (val) {
              ctx.fillRect((currentPiece.x + c) * BLOCK + 1, (currentPiece.y + r) * BLOCK + 1, BLOCK - 2, BLOCK - 2);
            }
          });
        });
        ctx.shadowBlur = 0;
      }
    }

    function gameOver() {
      isGameOver = true;
      clearInterval(dropTimer);
      shell.showGameOver(score, gameId, reset);
    }

    function handleKey(key) {
      if (isGameOver) return;
      const k = key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        currentPiece.x--;
        if (collide(grid, currentPiece)) currentPiece.x++;
        render();
      } else if (k === 'arrowright' || k === 'd') {
        currentPiece.x++;
        if (collide(grid, currentPiece)) currentPiece.x--;
        render();
      } else if (k === 'arrowdown' || k === 's') {
        tick();
      } else if (k === 'arrowup' || k === 'w' || k === ' ') {
        rotate();
      }
    }

    reset();
    return { handleKey, destroy: () => clearInterval(dropTimer) };
  }

  // ==========================================================================
  // GAME 5: Ping Pong (Realistic Table Tennis Visuals & Acoustic Audio)
  // ==========================================================================
  function createPongGame(container) {
    const gameId = 'pong';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Ping Pong', { highScore });
    const W = 560, H = 360;
    const dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1.5));
    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas';
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.cssText = 'width:100%;max-width:560px;aspect-ratio:560/360;display:block;border-radius:10px;cursor:none;touch-action:none;';
    shell.viewport.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pre-built noise buffer for realistic celluloid ping-pong strike transients
    let noiseBuf = null;
    function getNoiseBuffer(ac) {
      if (noiseBuf) return noiseBuf;
      const len = Math.floor(ac.sampleRate * 0.04);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
      }
      return noiseBuf;
    }

    function playPongAudio(type, speedRatio = 1) {
      if (isAudioMuted) return;
      try {
        const ac = getAudioContext();
        if (!ac) return;
        const t = ac.currentTime;
        const pitchVar = 0.96 + Math.random() * 0.08;
        const volScale = Math.min(1.25, 0.75 + speedRatio * 0.25);

        if (type === 'paddle') {
          // Crisp celluloid ball + rubber/wood racket "tok/pock"
          const snap = ac.createOscillator();
          const snapGain = ac.createGain();
          snap.type = 'sine';
          snap.frequency.setValueAtTime(1060 * pitchVar, t);
          snap.frequency.exponentialRampToValueAtTime(510 * pitchVar, t + 0.038);
          snapGain.gain.setValueAtTime(0.24 * volScale, t);
          snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
          snap.connect(snapGain); snapGain.connect(ac.destination);
          snap.start(t); snap.stop(t + 0.048);

          const wood = ac.createOscillator();
          const woodGain = ac.createGain();
          wood.type = 'triangle';
          wood.frequency.setValueAtTime(250 * pitchVar, t);
          wood.frequency.exponentialRampToValueAtTime(115, t + 0.035);
          woodGain.gain.setValueAtTime(0.16 * volScale, t);
          woodGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
          wood.connect(woodGain); woodGain.connect(ac.destination);
          wood.start(t); wood.stop(t + 0.042);

          const src = ac.createBufferSource();
          src.buffer = getNoiseBuffer(ac);
          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2100 * pitchVar, t);
          bp.Q.setValueAtTime(2.5, t);
          const nGain = ac.createGain();
          nGain.gain.setValueAtTime(0.20 * volScale, t);
          nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
          src.connect(bp); bp.connect(nGain); nGain.connect(ac.destination);
          src.start(t); src.stop(t + 0.03);
        } else if (type === 'table') {
          // Classic high hollow "ping" off table surface/rail
          const ping = ac.createOscillator();
          const pGain = ac.createGain();
          ping.type = 'sine';
          ping.frequency.setValueAtTime(1580 * pitchVar, t);
          ping.frequency.exponentialRampToValueAtTime(1140 * pitchVar, t + 0.028);
          pGain.gain.setValueAtTime(0.18 * volScale, t);
          pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.034);
          ping.connect(pGain); pGain.connect(ac.destination);
          ping.start(t); ping.stop(t + 0.036);

          const click = ac.createBufferSource();
          click.buffer = getNoiseBuffer(ac);
          const hp = ac.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(2400, t);
          const cGain = ac.createGain();
          cGain.gain.setValueAtTime(0.10, t);
          cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
          click.connect(hp); hp.connect(cGain); cGain.connect(ac.destination);
          click.start(t); click.stop(t + 0.018);
        } else if (type === 'score') {
          [660, 990].forEach((f, idx) => {
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            const st = t + idx * 0.07;
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.11, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
            o.connect(g); g.connect(ac.destination);
            o.start(st); o.stop(st + 0.17);
          });
        }
      } catch (_) {}
    }

    const PAD_X1 = 34, PAD_X2 = W - 44;
    const paddleW = 12, paddleH = 68;
    const TABLE_PAD = 14;
    let p1, p2, ball, score, p1Rally, animId, isGameOver;
    let ripples = [];
    let netSway = 0;

    function reset() {
      p1 = { y: H / 2 - paddleH / 2, prevY: H / 2 - paddleH / 2, kick: 0 };
      p2 = { y: H / 2 - paddleH / 2, prevY: H / 2 - paddleH / 2, kick: 0 };
      ball = { x: W / 2, y: H / 2, vx: 4.1, vy: 1.9, radius: 7.5, spinAngle: 0, spinVel: 0.14, trail: [] };
      score = 0;
      p1Rally = 0;
      ripples = [];
      netSway = 0;
      isGameOver = false;
      shell.setScore(0);
      cancelAnimationFrame(animId);
      loop();
    }

    function spawnRipple(x, y, col) {
      ripples.push({ x, y, r: 4, maxR: 22, alpha: 0.85, col });
    }

    function loop() {
      if (isGameOver) return;

      const prevBallX = ball.x;
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 5) ball.trail.shift();

      // Ball Physics
      ball.x += ball.vx;
      ball.y += ball.vy;
      ball.spinAngle += ball.spinVel;

      const spdRatio = Math.hypot(ball.vx, ball.vy) / 5.5;

      // Net sway when crossing center net
      if ((prevBallX < W / 2 && ball.x >= W / 2) || (prevBallX > W / 2 && ball.x <= W / 2)) {
        netSway = (ball.vx > 0 ? 1 : -1) * Math.min(4.5, spdRatio * 2.2);
      }
      netSway *= 0.86;

      // Top/Bottom Table Sideline Bounce
      if (ball.y - ball.radius <= TABLE_PAD) {
        ball.y = TABLE_PAD + ball.radius;
        ball.vy = Math.abs(ball.vy);
        ball.spinVel = -ball.spinVel * 0.9;
        spawnRipple(ball.x, TABLE_PAD + 2, 'rgba(255,255,255,0.75)');
        playPongAudio('table', spdRatio);
      } else if (ball.y + ball.radius >= H - TABLE_PAD) {
        ball.y = H - TABLE_PAD - ball.radius;
        ball.vy = -Math.abs(ball.vy);
        ball.spinVel = -ball.spinVel * 0.9;
        spawnRipple(ball.x, H - TABLE_PAD - 2, 'rgba(255,255,255,0.75)');
        playPongAudio('table', spdRatio);
      }

      // Adaptive AI Paddle Tracking
      p2.prevY = p2.y;
      const aiCenter = p2.y + paddleH / 2;
      const aiSpeed = Math.min(4.6, 3.2 + score * 0.004);
      if (aiCenter < ball.y - 9) p2.y = Math.min(H - TABLE_PAD - paddleH, p2.y + aiSpeed);
      else if (aiCenter > ball.y + 9) p2.y = Math.max(TABLE_PAD, p2.y - aiSpeed);

      p1.kick *= 0.78;
      p2.kick *= 0.78;

      // P1 Red Racket Collision
      if (ball.x - ball.radius <= PAD_X1 + paddleW && ball.x > PAD_X1 - 6 &&
          ball.y + ball.radius >= p1.y && ball.y - ball.radius <= p1.y + paddleH && ball.vx < 0) {
        ball.x = PAD_X1 + paddleW + ball.radius;
        ball.vx = Math.min(10.5, -ball.vx * 1.045);
        const hitOffset = (ball.y - (p1.y + paddleH / 2)) / (paddleH / 2);
        const padVel = (p1.y - p1.prevY) * 0.25;
        ball.vy = Math.max(-6.5, Math.min(6.5, hitOffset * 4.6 + padVel));
        ball.spinVel = (hitOffset * 0.28) + padVel * 0.08;
        p1.kick = -5;
        p1.prevY = p1.y;
        p1Rally++;
        score += 10;
        shell.setScore(score);
        spawnRipple(PAD_X1 + paddleW, ball.y, 'rgba(248,113,113,0.9)');
        playPongAudio('paddle', spdRatio);
      }

      // P2 Black Racket Collision
      if (ball.x + ball.radius >= PAD_X2 && ball.x < PAD_X2 + paddleW + 6 &&
          ball.y + ball.radius >= p2.y && ball.y - ball.radius <= p2.y + paddleH && ball.vx > 0) {
        ball.x = PAD_X2 - ball.radius;
        ball.vx = Math.max(-10.5, -ball.vx * 1.045);
        const hitOffset = (ball.y - (p2.y + paddleH / 2)) / (paddleH / 2);
        ball.vy = Math.max(-6.5, Math.min(6.5, hitOffset * 4.2));
        ball.spinVel = -hitOffset * 0.26;
        p2.kick = 5;
        spawnRipple(PAD_X2, ball.y, 'rgba(226,232,240,0.85)');
        playPongAudio('paddle', spdRatio);
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].r += 1.4;
        ripples[i].alpha -= 0.06;
        if (ripples[i].alpha <= 0) ripples.splice(i, 1);
      }

      // Miss / Loss
      if (ball.x < -ball.radius) {
        isGameOver = true;
        cancelAnimationFrame(animId);
        return shell.showGameOver(score, gameId, reset, {
          reviveCost: 60,
          onContinue: () => {
            ball = { x: W / 2, y: H / 2, vx: 4.1, vy: 1.9, radius: 7.5, spinAngle: 0, spinVel: 0.14, trail: [] };
            isGameOver = false;
            loop();
          }
        });
      }

      // AI Miss (Reset ball and score bonus + 15 coins)
      if (ball.x > W + ball.radius) {
        score += 50;
        shell.setScore(score);
        if (window.StorageModule) window.StorageModule.recordWin(gameId, { score, coinsEarned: 15 });
        ball.x = W / 2;
        ball.y = H / 2;
        ball.vx = -4.1;
        ball.vy = (Math.random() - 0.5) * 4.0;
        ball.trail = [];
        playPongAudio('score', 1);
      }

      render();
      animId = requestAnimationFrame(loop);
    }

    function drawRacket(x, y, kick, isRed) {
      ctx.save();
      const cx = x + paddleW * 0.5 + kick;
      const cy = y + paddleH * 0.5;
      ctx.translate(cx, cy);

      // Soft drop shadow on the green table
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.ellipse(isRed ? -2 : 4, 5, 11, paddleH * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flared Wooden Handle extending toward table end
      const hDir = isRed ? -1 : 1;
      const hx0 = hDir * 6;
      const hx1 = hDir * 24;
      const woodGrad = ctx.createLinearGradient(0, -10, 0, 10);
      woodGrad.addColorStop(0, '#92400e');
      woodGrad.addColorStop(0.5, '#d97706');
      woodGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = woodGrad;
      ctx.beginPath();
      ctx.moveTo(hx0, -6);
      ctx.lineTo(hx1, -9);
      ctx.lineTo(hx1, 9);
      ctx.lineTo(hx0, 6);
      ctx.closePath();
      ctx.fill();
      // Decorative handle stripe
      ctx.strokeStyle = isRed ? 'rgba(254,226,226,0.45)' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx0 + hDir * 2, 0);
      ctx.lineTo(hx1 - hDir * 1, 0);
      ctx.stroke();

      // Natural Birch Wood Blade Edge + Sponge Rim
      ctx.fillStyle = '#f3d1a5';
      ctx.beginPath();
      ctx.roundRect(-8, -paddleH * 0.5, 16, paddleH, 8);
      ctx.fill();

      // Rubber Face (Red for P1, Sleek Carbon Black for P2)
      const faceGrad = ctx.createLinearGradient(-7, -paddleH * 0.5, 7, paddleH * 0.5);
      if (isRed) {
        faceGrad.addColorStop(0, '#ef4444');
        faceGrad.addColorStop(0.5, '#dc2626');
        faceGrad.addColorStop(1, '#991b1b');
      } else {
        faceGrad.addColorStop(0, '#334155');
        faceGrad.addColorStop(0.5, '#1e293b');
        faceGrad.addColorStop(1, '#090d16');
      }
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.roundRect(-6.5, -paddleH * 0.5 + 2, 13, paddleH - 4, 6.5);
      ctx.fill();

      // Specular highlight along striking edge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(isRed ? 4.5 : -4.5, -paddleH * 0.5 + 8);
      ctx.lineTo(isRed ? 4.5 : -4.5, paddleH * 0.5 - 8);
      ctx.stroke();

      ctx.restore();
    }

    function render() {
      // 1. Arena Hardwood / Slate Floor Around the Table
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Cast Shadow Below Ping-Pong Table
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.roundRect(TABLE_PAD - 2, TABLE_PAD + 4, W - (TABLE_PAD - 2) * 2, H - TABLE_PAD * 2, 6);
      ctx.fill();

      // Table Outer Frame Trim
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(TABLE_PAD - 4, TABLE_PAD - 4, W - (TABLE_PAD - 4) * 2, H - (TABLE_PAD - 4) * 2, 6);
      ctx.fill();

      // 2. Authentic Championship Green Matte Ping-Pong Table Surface
      const tableGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, W * 0.6);
      tableGrad.addColorStop(0, '#198754');
      tableGrad.addColorStop(0.65, '#146c43');
      tableGrad.addColorStop(1, '#0d5032');
      ctx.fillStyle = tableGrad;
      ctx.fillRect(TABLE_PAD, TABLE_PAD, W - TABLE_PAD * 2, H - TABLE_PAD * 2);

      // Crisp White Tournament Table Markings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
      ctx.lineWidth = 3;
      ctx.strokeRect(TABLE_PAD + 2, TABLE_PAD + 2, W - (TABLE_PAD + 2) * 2, H - (TABLE_PAD + 2) * 2);

      // Horizontal Center Service Line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(TABLE_PAD + 2, H / 2);
      ctx.lineTo(W - TABLE_PAD - 2, H / 2);
      ctx.stroke();

      // Subtle Center Watermark Text
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ITTF PRO TABLE', W * 0.28, H - 24);
      ctx.fillText('PRO MATCH', W * 0.72, H - 24);

      // 3. Center Net with Shadow, Mesh Weave, Top White Tape & Steel Clamps
      const netX = W / 2 + netSway * 0.45;
      // Net shadow on green surface
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(netX + 2, TABLE_PAD - 4, 8, H - (TABLE_PAD - 4) * 2);

      // Net dark backing strip
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(netX - 3, TABLE_PAD - 6, 6, H - (TABLE_PAD - 6) * 2);

      // Woven Mesh Grid Lines
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let ny = TABLE_PAD - 4; ny <= H - TABLE_PAD + 4; ny += 6) {
        ctx.moveTo(netX - 3, ny);
        ctx.lineTo(netX + 3, ny);
      }
      ctx.stroke();

      // Top White Net Tape Band
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(netX - 1.5, TABLE_PAD - 6, 3, H - (TABLE_PAD - 6) * 2);

      // Steel Net Posts/Clamps Top & Bottom
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(netX - 4, TABLE_PAD - 10, 8, 7);
      ctx.fillRect(netX - 4, H - TABLE_PAD + 3, 8, 7);

      // 4. Impact Ripples
      for (const rp of ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.strokeStyle = rp.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Realistic Table Tennis Rackets (Red P1 vs Black P2)
      drawRacket(PAD_X1, p1.y, p1.kick, true);
      drawRacket(PAD_X2, p2.y, p2.kick, false);

      // 6. Ball Motion Trail (subtle at high speed)
      for (let i = 0; i < ball.trail.length; i++) {
        const t = ball.trail[i];
        const a = ((i + 1) / ball.trail.length) * 0.18;
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, ball.radius * (0.55 + (i / ball.trail.length) * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Realistic 3D Ping-Pong Ball + Cast Tabletop Shadow + Rotating Star Stamp
      // Shadow on green tabletop
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(ball.x + 5, ball.y + 7, ball.radius * 0.92, ball.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shaded 3D celluloid sphere
      const bGrad = ctx.createRadialGradient(
        ball.x - ball.radius * 0.35, ball.y - ball.radius * 0.35, ball.radius * 0.12,
        ball.x, ball.y, ball.radius
      );
      bGrad.addColorStop(0, '#ffffff');
      bGrad.addColorStop(0.55, '#f8fafc');
      bGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle orange 3-star competition stamp rotating with ball spin
      const sx = ball.x + Math.cos(ball.spinAngle) * (ball.radius * 0.42);
      const sy = ball.y + Math.sin(ball.spinAngle) * (ball.radius * 0.42);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    function handleKey(key) {
      const k = key.toLowerCase();
      p1.prevY = p1.y;
      if (k === 'arrowup' || k === 'w') p1.y = Math.max(TABLE_PAD, p1.y - 25);
      if (k === 'arrowdown' || k === 's') p1.y = Math.min(H - TABLE_PAD - paddleH, p1.y + 25);
    }

    function handlePointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      const mouseY = ((e.clientY - rect.top) / (rect.height || 1)) * H;
      p1.prevY = p1.y;
      p1.y = Math.max(TABLE_PAD, Math.min(H - TABLE_PAD - paddleH, mouseY - paddleH / 2));
    }

    canvas.addEventListener('pointermove', handlePointerMove);
    shell.bindRestart(reset);
    reset();
    return {
      handleKey,
      destroy: () => {
        cancelAnimationFrame(animId);
        canvas.removeEventListener('pointermove', handlePointerMove);
      }
    };
  }

  // ==========================================================================
  // GAME 6: Quantum Memory Match
  // ==========================================================================
  function createMemoryGame(container) {
    const gameId = 'memory-match';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Quantum Memory', { highScore });

    // 50 unique visual symbols so every round showcases fresh varied graphics
    const ALL_ICONS = [
      '🍎', '🍊', '🍋', '🍉', '🍇', '🍓', '🍒', '🍍', '🥑', '🍕',
      '🐶', '🐱', '🦊', '🦁', '🐼', '🐸', '🦋', '🐙', '🐢', '🦉',
      '🌸', '🌻', '🌵', '🍁', '🌊', '🔥', '❄️', '⚡', '🌈', '☀️',
      '🚀', '🛸', '🪐', '🌙', '⭐', '☄️', '👾', '🤖',
      '💎', '👑', '🎯', '🎮', '🎸', '🏆', '⚽', '🏀', '🧭', '🔮', '🎈', '🔔'
    ];

    let preferredCount = 16;
    let selectedCount = null;
    let playerMode = 'solo'; // 'solo' | 'two'
    let currentPlayer = 1;   // 1 | 2
    let p1Score = 0, p2Score = 0;
    let cards = [], flipped = [], matched = [], score = 0, moves = 0;
    let flipTimer = null;

    function shuffleArray(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function clearPendingFlip() {
      if (flipTimer) {
        clearTimeout(flipTimer);
        flipTimer = null;
      }
    }

    function showStartScreen() {
      clearPendingFlip();
      selectedCount = null;
      cards = [];
      flipped = [];
      matched = [];
      score = 0;
      p1Score = 0;
      p2Score = 0;
      currentPlayer = 1;
      moves = 0;
      shell.setScore(0);

      shell.viewport.innerHTML = `
        <div class="memory-start-screen" id="mem-start-screen" dir="rtl">
          <div class="memory-start-card">
            <h2 class="memory-start-title">🧠 Quantum Memory</h2>
            <div class="memory-start-sub">العدد المختار حالياً: <strong>${preferredCount} كرت</strong></div>
            <button type="button" class="memory-start-play-btn" id="mem-start-play">▶ ابدأ اللعب</button>
            <button type="button" class="memory-start-sizes-btn" id="mem-start-sizes">🃏 اختيار عدد الكروت</button>
          </div>
        </div>
      `;

      shell.viewport.querySelector('#mem-start-play').onclick = () => {
        playSound('beep');
        showPlayerModeSelector();
      };
      shell.viewport.querySelector('#mem-start-sizes').onclick = () => {
        playSound('beep');
        showModeSelector(false);
      };
    }

    function showPlayerModeSelector() {
      clearPendingFlip();
      selectedCount = null;
      cards = [];
      flipped = [];
      matched = [];
      score = 0;
      p1Score = 0;
      p2Score = 0;
      currentPlayer = 1;
      moves = 0;
      shell.setScore(0);

      shell.viewport.innerHTML = `
        <div class="memory-mode-picker" id="mem-players-screen" dir="rtl">
          <div class="memory-picker-badge">🧠 QUANTUM MEMORY</div>
          <h3 class="memory-picker-title">اختر عدد اللاعبين</h3>
          <p class="memory-picker-sub">حجم اللوح: <strong>${preferredCount} كرت (${preferredCount / 2} أزواج)</strong> — العب منفرداً أو بنظام الأدوار:</p>
          <div class="memory-players-cards">
            <button type="button" class="memory-player-choice" id="mem-mode-solo">
              <span class="mp-icon">👤</span>
              <span class="mp-title">لاعب واحد</span>
              <span class="mp-desc">النمط الطبيعي المعتاد لتحقيق أعلى نتيجة</span>
            </button>
            <button type="button" class="memory-player-choice" id="mem-mode-two">
              <span class="mp-icon">👥</span>
              <span class="mp-title">لاعبان</span>
              <span class="mp-desc">اللاعب الأول ضد الثاني — نقطة لكل تطابق صحيح</span>
            </button>
          </div>
          <button type="button" class="memory-back-btn" id="mem-players-back">→ رجوع</button>
        </div>
      `;

      shell.viewport.querySelector('#mem-mode-solo').onclick = () => {
        playSound('beep');
        playerMode = 'solo';
        startGame(preferredCount);
      };
      shell.viewport.querySelector('#mem-mode-two').onclick = () => {
        playSound('beep');
        playerMode = 'two';
        startGame(preferredCount);
      };
      shell.viewport.querySelector('#mem-players-back').onclick = () => {
        playSound('beep');
        showStartScreen();
      };
    }

    function showModeSelector(fromBoard = true) {
      clearPendingFlip();
      selectedCount = null;
      cards = [];
      flipped = [];
      matched = [];
      score = 0;
      p1Score = 0;
      p2Score = 0;
      currentPlayer = 1;
      moves = 0;
      shell.setScore(0);

      shell.viewport.innerHTML = `
        <div class="memory-mode-picker" id="mem-mode-picker" dir="rtl">
          <div class="memory-picker-badge">🧠 QUANTUM MEMORY</div>
          <h3 class="memory-picker-title">اختر عدد الكروت</h3>
          <p class="memory-picker-sub">اختر حجم اللوح المناسب — في كل جولة تتغير الرسومات من 50 شكلاً متنوعاً.</p>
          <div class="memory-mode-cards" dir="ltr">
            <button type="button" class="memory-mode-btn" data-count="16">
              <span class="mm-count">16</span>
              <span class="mm-label">كرت</span>
              <span class="mm-meta">8 أزواج • 4×4</span>
            </button>
            <button type="button" class="memory-mode-btn" data-count="22">
              <span class="mm-count">22</span>
              <span class="mm-label">كرت</span>
              <span class="mm-meta">11 زوجاً</span>
            </button>
            <button type="button" class="memory-mode-btn" data-count="30">
              <span class="mm-count">30</span>
              <span class="mm-label">كرت</span>
              <span class="mm-meta">15 زوجاً</span>
            </button>
          </div>
          <button type="button" class="memory-back-btn" id="mem-picker-back">→ رجوع</button>
        </div>
      `;

      shell.viewport.querySelectorAll('.memory-mode-btn').forEach(btn => {
        btn.onclick = () => {
          playSound('beep');
          preferredCount = parseInt(btn.dataset.count, 10);
          if (fromBoard) startGame(preferredCount);
          else showPlayerModeSelector();
        };
      });
      shell.viewport.querySelector('#mem-picker-back').onclick = () => {
        playSound('beep');
        showStartScreen();
      };
    }

    function syncVersusBar() {
      if (playerMode !== 'two') return;
      const p1Pill = shell.viewport.querySelector('#mem-p1-pill');
      const p2Pill = shell.viewport.querySelector('#mem-p2-pill');
      const turnPill = shell.viewport.querySelector('#mem-turn-pill');
      if (p1Pill) {
        p1Pill.classList.toggle('active-p1', currentPlayer === 1);
        p1Pill.textContent = `👤 اللاعب الأول: ${p1Score}`;
      }
      if (p2Pill) {
        p2Pill.classList.toggle('active-p2', currentPlayer === 2);
        p2Pill.textContent = `👤 اللاعب الثاني: ${p2Score}`;
      }
      if (turnPill) {
        turnPill.textContent = currentPlayer === 1 ? 'دور: اللاعب الأول' : 'دور: اللاعب الثاني';
      }
      shell.setScore(`${p1Score} - ${p2Score}`);
    }

    function startGame(count) {
      preferredCount = count;
      selectedCount = count;
      shell.viewport.innerHTML = `
        <div class="memory-board-wrap">
          <div class="memory-topbar" dir="rtl">
            <span class="memory-mode-pill" id="mem-mode-pill">${count} كرت (${count / 2} أزواج)</span>
            <button type="button" class="memory-switch-btn" id="mem-change-size-btn">⇄ تغيير عدد الكروت</button>
            <button type="button" class="memory-switch-btn" id="mem-home-btn">🏠 الرئيسية</button>
          </div>
          ${playerMode === 'two' ? `
            <div class="memory-versus-bar" id="mem-versus-bar" dir="rtl">
              <span class="memory-player-pill active-p1" id="mem-p1-pill">👤 اللاعب الأول: 0</span>
              <span class="memory-turn-pill" id="mem-turn-pill">دور: اللاعب الأول</span>
              <span class="memory-player-pill" id="mem-p2-pill">👤 اللاعب الثاني: 0</span>
            </div>
          ` : ''}
          <div class="memory-grid memory-grid-${count}" id="mem-grid"></div>
        </div>
      `;
      const changeBtn = shell.viewport.querySelector('#mem-change-size-btn');
      if (changeBtn) changeBtn.onclick = () => { playSound('beep'); showModeSelector(true); };
      const homeBtn = shell.viewport.querySelector('#mem-home-btn');
      if (homeBtn) homeBtn.onclick = () => { playSound('beep'); showStartScreen(); };
      reset();
    }

    function reset() {
      if (!selectedCount) {
        showStartScreen();
        return;
      }
      clearPendingFlip();
      const pairCount = selectedCount / 2;
      const pickedIcons = shuffleArray(ALL_ICONS).slice(0, pairCount);
      cards = shuffleArray([...pickedIcons, ...pickedIcons]);
      flipped = [];
      matched = [];
      score = 0;
      p1Score = 0;
      p2Score = 0;
      currentPlayer = 1;
      moves = 0;
      if (playerMode === 'two') syncVersusBar();
      else shell.setScore(0);
      render();
    }

    function render() {
      const gridEl = shell.viewport.querySelector('#mem-grid');
      if (!gridEl) return;
      gridEl.innerHTML = '';
      cards.forEach((symbol, i) => {
        const card = document.createElement('button');
        const isMatched = matched.includes(i);
        const isFlipped = flipped.includes(i) || isMatched;
        card.className = `memory-card ${isFlipped ? 'flipped' : ''} ${isMatched ? 'matched' : ''}`;
        card.textContent = isFlipped ? symbol : '?';
        card.onclick = () => onCardClick(i);
        gridEl.appendChild(card);
      });
    }

    function onCardClick(idx) {
      if (flipped.length >= 2 || flipped.includes(idx) || matched.includes(idx)) return;
      flipped.push(idx);
      playSound('beep');
      render();

      if (flipped.length === 2) {
        moves++;
        const [a, b] = flipped;
        if (cards[a] === cards[b]) {
          matched.push(a, b);
          if (playerMode === 'two') {
            if (currentPlayer === 1) p1Score++;
            else p2Score++;
            syncVersusBar();
          } else {
            score += 100;
            shell.setScore(score);
          }
          playSound('point');
          flipped = [];
          render();
          if (matched.length === cards.length) {
            playSound('win');
            const prevOverlay = shell.viewport.querySelector('.game-over-overlay');
            if (prevOverlay) prevOverlay.remove();
            const overlay = document.createElement('div');
            overlay.id = 'mem-win-overlay';
            overlay.className = 'game-over-overlay';

            if (playerMode === 'two') {
              let headline = '🤝 تعادل بين اللاعبين!';
              let winColor = '#fbbf24';
              if (p1Score > p2Score) {
                headline = '🏆 الفائز: اللاعب الأول!';
                winColor = '#10b981';
              } else if (p2Score > p1Score) {
                headline = '🏆 الفائز: اللاعب الثاني!';
                winColor = '#f59e0b';
              }
              overlay.innerHTML = `
                <div class="game-over-card" dir="rtl" style="max-width:360px;">
                  <h2 class="game-over-title" style="color:${winColor};">${headline}</h2>
                  <div class="game-over-score-row">
                    <div class="go-stat"><span class="stat-lbl">اللاعب الأول</span><span class="stat-num" style="color:#10b981;">${p1Score}</span></div>
                    <div class="go-stat"><span class="stat-lbl">اللاعب الثاني</span><span class="stat-num" style="color:#f59e0b;">${p2Score}</span></div>
                  </div>
                  <div style="display:flex;gap:8px;width:100%;">
                    <button type="button" class="stage-btn-primary restart-btn" id="mem-replay-btn" style="flex:1;background:linear-gradient(135deg,#10b981,#059669);border:none;">↻ جولة جديدة</button>
                    <button type="button" class="stage-btn-secondary restart-btn" id="mem-pick-mode-btn">🏠 الرئيسية</button>
                  </div>
                </div>
              `;
              shell.viewport.appendChild(overlay);
              overlay.querySelector('#mem-replay-btn').onclick = () => {
                overlay.remove();
                reset();
              };
              overlay.querySelector('#mem-pick-mode-btn').onclick = () => {
                overlay.remove();
                showStartScreen();
              };
            } else {
              if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
                window.StorageModule.saveHighScore(gameId, score);
                shell.setHighScore(window.StorageModule.getHighScore(gameId));
              }
              overlay.innerHTML = `
                <div class="game-over-card" dir="rtl" style="max-width:340px;">
                  <h2 class="game-over-title" style="color:#10b981;">🎉 أحسنت! تم التطابق</h2>
                  <div class="game-over-score-row">
                    <div class="go-stat"><span class="stat-lbl">المحاولات</span><span class="stat-num">${moves}</span></div>
                    <div class="go-stat"><span class="stat-lbl">النتيجة</span><span class="stat-num" style="color:#10b981;">${score}</span></div>
                  </div>
                  <div style="display:flex;gap:8px;width:100%;">
                    <button type="button" class="stage-btn-primary restart-btn" id="mem-replay-btn" style="flex:1;background:linear-gradient(135deg,#10b981,#059669);border:none;">↻ العب مجدداً</button>
                    <button type="button" class="stage-btn-secondary restart-btn" id="mem-pick-size-btn">⇄ تغيير الحجم</button>
                  </div>
                </div>
              `;
              shell.viewport.appendChild(overlay);
              overlay.querySelector('#mem-replay-btn').onclick = () => {
                overlay.remove();
                reset();
              };
              overlay.querySelector('#mem-pick-size-btn').onclick = () => {
                overlay.remove();
                showModeSelector(true);
              };
            }
          }
        } else {
          flipTimer = setTimeout(() => {
            flipTimer = null;
            flipped = [];
            if (playerMode === 'two') {
              currentPlayer = currentPlayer === 1 ? 2 : 1;
              syncVersusBar();
            }
            render();
          }, 750);
        }
      }
    }

    shell.bindRestart(() => reset());
    showStartScreen();
    return {
      handleKey: () => {},
      destroy: () => clearPendingFlip()
    };
  }

  // ==========================================================================
  // GAME 7: Tic-Tac-Toe Neo (Childhood Notebook Paper & Pen Edition)
  // ==========================================================================
  function createTicTacToeGame(container) {
    const gameId = 'tic-tac-toe';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Tic-Tac-Toe Neo', { highScore });
    let board, score = 0, isGameOver = false, isAiThinking = false, aiTimer = 0, lastX = -1, lastO = -1, winCombo = null;
    let gameMode = 'ai'; // 'ai' | 'friends'
    let currentTurn = 'X';
    let screenState = 'menu'; // 'menu' | 'playing'
    let boardEl = null, winSvgEl = null, statusEl = null, symXBtn = null, symOBtn = null, rematchBtnEl = null;
    let penNoiseBuf = null;

    function playPenSound(kind) {
      if (isAudioMuted) return;
      try {
        const ctx = getAudioContext();
        if (!ctx) return;
        if (!penNoiseBuf) {
          const len = Math.floor(ctx.sampleRate * 0.25);
          penNoiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = penNoiseBuf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
        const now = ctx.currentTime;

        const scratchStroke = (offsetSec, durSec, fStart, fEnd, peak) => {
          const src = ctx.createBufferSource();
          src.buffer = penNoiseBuf;

          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = 2.6;
          bp.frequency.setValueAtTime(fStart, now + offsetSec);
          bp.frequency.exponentialRampToValueAtTime(fEnd, now + offsetSec + durSec);

          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 950;

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now + offsetSec);
          g.gain.linearRampToValueAtTime(peak, now + offsetSec + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offsetSec + durSec);

          src.connect(bp).connect(hp).connect(g).connect(ctx.destination);
          src.start(now + offsetSec);
          src.stop(now + offsetSec + durSec + 0.01);
        };

        if (kind === 'X') {
          // Two crisp diagonal pen strokes on paper
          scratchStroke(0, 0.065, 2500, 4100, 0.16);
          scratchStroke(0.085, 0.065, 2700, 3800, 0.15);
        } else if (kind === 'O') {
          // One continuous rounded pen loop on paper
          scratchStroke(0, 0.13, 2100, 3400, 0.13);
        } else if (kind === 'line') {
          scratchStroke(0, 0.16, 1900, 4400, 0.17);
        }
      } catch (e) {
        // Audio error suppressed safely
      }
    }

    function clearPendingTimer() {
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = 0; }
    }

    function showStartMenu() {
      clearPendingTimer();
      screenState = 'menu';
      boardEl = winSvgEl = statusEl = symXBtn = symOBtn = rematchBtnEl = null;
      shell.viewport.innerHTML = `
        <div class="ttt-paper-sheet ttt-menu-sheet" id="ttt-start-screen" dir="rtl">
          <span class="ttt-hole h1"></span>
          <span class="ttt-hole h2"></span>
          <span class="ttt-hole h3"></span>
          <h2 class="ttt-menu-title">✎ Tic-Tac-Toe Neo</h2>
          <p class="ttt-menu-sub">لعبة الورقة والقلم الكلاسيكية (X - O)</p>
          <div class="ttt-menu-actions">
            <button type="button" class="ttt-play-btn" id="ttt-start-play">لعب</button>
            <div class="ttt-mode-row">
              <button type="button" class="ttt-mode-btn ${gameMode === 'ai' ? 'active' : ''}" id="ttt-mode-ai">🤖 اللاعب ضد الآلة</button>
              <button type="button" class="ttt-mode-btn ${gameMode === 'friends' ? 'active' : ''}" id="ttt-mode-friends">👥 اللاعب ضد الأصدقاء</button>
            </div>
          </div>
          <div class="ttt-mode-hint" id="ttt-mode-hint">
            ${gameMode === 'ai'
              ? 'النمط المختار: اللاعب يضع X والآلة تضع O.'
              : 'النمط المختار: لعب حر من نفس الجهاز — اختر X أو O بدون رد الآلة.'}
          </div>
        </div>
      `;

      const aiBtn = shell.viewport.querySelector('#ttt-mode-ai');
      const friendsBtn = shell.viewport.querySelector('#ttt-mode-friends');
      const hintEl = shell.viewport.querySelector('#ttt-mode-hint');
      const syncModeUI = () => {
        aiBtn.classList.toggle('active', gameMode === 'ai');
        friendsBtn.classList.toggle('active', gameMode === 'friends');
        hintEl.textContent = gameMode === 'ai'
          ? 'النمط المختار: اللاعب يضع X والآلة تضع O.'
          : 'النمط المختار: لعب حر من نفس الجهاز — اختر X أو O بدون رد الآلة.';
      };

      aiBtn.onclick = () => {
        gameMode = 'ai';
        playSound('beep');
        syncModeUI();
      };
      friendsBtn.onclick = () => {
        gameMode = 'friends';
        playSound('beep');
        syncModeUI();
      };
      shell.viewport.querySelector('#ttt-start-play').onclick = () => {
        playSound('beep');
        startBoard();
      };
    }

    function startBoard() {
      screenState = 'playing';
      shell.viewport.innerHTML = `
        <div class="ttt-paper-sheet">
          <span class="ttt-hole h1"></span>
          <span class="ttt-hole h2"></span>
          <span class="ttt-hole h3"></span>
          <div class="ttt-paper-note">
            ${gameMode === 'friends'
              ? `<div class="ttt-sym-switch">
                   <button type="button" class="ttt-sym-btn sym-x active" id="ttt-sym-x">X</button>
                   <button type="button" class="ttt-sym-btn sym-o" id="ttt-sym-o">O</button>
                 </div>`
              : `<span>✎ X vs O</span>`}
            <span id="ttt-status" dir="${gameMode === 'friends' ? 'rtl' : 'ltr'}" style="color:#1d4ed8;font-size:12px;">Your Turn (X)</span>
          </div>
          <div class="ttt-board-wrap">
            <svg class="ttt-grid-svg" viewBox="0 0 246 246" aria-hidden="true">
              <path d="M81 10 Q84 122 80 236" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round" fill="none" opacity="0.88"/>
              <path d="M164 8 Q161 128 166 238" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round" fill="none" opacity="0.88"/>
              <path d="M10 82 Q125 85 236 80" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round" fill="none" opacity="0.88"/>
              <path d="M8 164 Q122 161 238 166" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round" fill="none" opacity="0.88"/>
            </svg>
            <div class="ttt-board" id="ttt-grid"></div>
            <svg class="ttt-win-svg" id="ttt-win-svg" viewBox="0 0 246 246"></svg>
          </div>
          <div class="ttt-paper-footer" dir="rtl" style="flex-wrap:nowrap;gap:6px;">
            <button type="button" class="ttt-mini-btn" id="ttt-menu-btn" style="white-space:nowrap;">🏠 القائمة</button>
            <button type="button" class="ttt-mini-btn primary" id="ttt-rematch-btn" style="display:none;white-space:nowrap;">🔄 جولة جديدة</button>
          </div>
        </div>
      `;
      boardEl = shell.viewport.querySelector('#ttt-grid');
      winSvgEl = shell.viewport.querySelector('#ttt-win-svg');
      statusEl = shell.viewport.querySelector('#ttt-status');
      symXBtn = shell.viewport.querySelector('#ttt-sym-x');
      symOBtn = shell.viewport.querySelector('#ttt-sym-o');
      rematchBtnEl = shell.viewport.querySelector('#ttt-rematch-btn');

      if (symXBtn && symOBtn) {
        symXBtn.onclick = () => {
          if (isGameOver) return;
          currentTurn = 'X';
          playSound('beep');
          render();
        };
        symOBtn.onclick = () => {
          if (isGameOver) return;
          currentTurn = 'O';
          playSound('beep');
          render();
        };
      }

      shell.viewport.querySelector('#ttt-menu-btn').onclick = () => {
        playSound('beep');
        showStartMenu();
      };
      rematchBtnEl.onclick = () => {
        playSound('beep');
        reset();
      };
      reset();
    }

    function reset() {
      clearPendingTimer();
      board = Array(9).fill('');
      isGameOver = false;
      isAiThinking = false;
      currentTurn = 'X';
      lastX = -1;
      lastO = -1;
      winCombo = null;
      if (winSvgEl) winSvgEl.innerHTML = '';
      if (rematchBtnEl) rematchBtnEl.style.display = 'none';
      render();
    }

    function getWinLineCoords(combo) {
      const centers = [41, 123, 205];
      const r1 = Math.floor(combo[0] / 3), c1 = combo[0] % 3;
      const r2 = Math.floor(combo[2] / 3), c2 = combo[2] % 3;
      return { x1: centers[c1], y1: centers[r1], x2: centers[c2], y2: centers[r2] };
    }

    function checkWinner(b) {
      const wins = [
        [0,1,2], [3,4,5], [6,7,8],
        [0,3,6], [1,4,7], [2,5,8],
        [0,4,8], [2,4,6]
      ];
      for (let combo of wins) {
        const [x, y, z] = combo;
        if (b[x] && b[x] === b[y] && b[x] === b[z]) return { winner: b[x], combo };
      }
      if (b.every(cell => cell !== '')) return { winner: 'tie', combo: null };
      return null;
    }

    function minimax(b, depth, isMax, alpha, beta) {
      const res = checkWinner(b);
      if (res) {
        if (res.winner === 'O') return 10 - depth;
        if (res.winner === 'X') return depth - 10;
        return 0;
      }
      if (isMax) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
          if (b[i] === '') {
            b[i] = 'O';
            best = Math.max(best, minimax(b, depth + 1, false, alpha, beta));
            b[i] = '';
            alpha = Math.max(alpha, best);
            if (beta <= alpha) break;
          }
        }
        return best;
      } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
          if (b[i] === '') {
            b[i] = 'X';
            best = Math.min(best, minimax(b, depth + 1, true, alpha, beta));
            b[i] = '';
            beta = Math.min(beta, best);
            if (beta <= alpha) break;
          }
        }
        return best;
      }
    }

    function aiMove() {
      const empties = board.map((v, i) => v === '' ? i : null).filter(v => v !== null);
      if (empties.length === 0) return -1;

      // 1. Always take an immediate win
      for (let idx of empties) {
        const test = [...board];
        test[idx] = 'O';
        const res = checkWinner(test);
        if (res && res.winner === 'O') {
          board[idx] = 'O';
          return idx;
        }
      }

      // 2. Always block an immediate opponent win
      for (let idx of empties) {
        const test = [...board];
        test[idx] = 'X';
        const res = checkWinner(test);
        if (res && res.winner === 'X') {
          board[idx] = 'O';
          return idx;
        }
      }

      // 3. Score all candidates via Minimax (alpha-beta pruned)
      const scored = empties.map((idx) => {
        const sim = [...board];
        sim[idx] = 'O';
        return { idx, val: minimax(sim, 0, false, -Infinity, Infinity) };
      });
      scored.sort((a, b) => b.val - a.val);

      // Balanced competitive difficulty: ~78% optimal Minimax play (seizes center & forks),
      // ~22% 2nd-best option on non-forced turns so both player and AI can win!
      const topScore = scored[0].val;
      const topMoves = scored.filter(m => m.val === topScore);
      let pick = topMoves[Math.floor(Math.random() * topMoves.length)].idx;

      if (scored.length > topMoves.length && Math.random() < 0.22) {
        const alt = scored.slice(topMoves.length, topMoves.length + 2);
        pick = alt[Math.floor(Math.random() * alt.length)].idx;
      }

      board[pick] = 'O';
      return pick;
    }

    function buildMarkMarkup(val, animate) {
      const cls = animate ? 'ttt-ink-path ttt-ink-anim' : 'ttt-ink-path';
      if (val === 'X') {
        return `
          <svg class="ttt-mark-svg" viewBox="0 0 80 80" aria-label="X">
            <path class="${cls}" d="M16 17 Q40 42 64 63" stroke="#1d4ed8" stroke-width="6.5"/>
            <path class="${cls} delay-2" d="M63 15 Q39 40 15 65" stroke="#1d4ed8" stroke-width="6.5"/>
          </svg>
        `;
      }
      if (val === 'O') {
        return `
          <svg class="ttt-mark-svg" viewBox="0 0 80 80" aria-label="O">
            <path class="${cls}" d="M43 14 C61 13 68 27 66 43 C64 60 51 67 37 66 C20 65 13 52 15 36 C17 20 31 13 46 16" stroke="#dc2626" stroke-width="6.2"/>
          </svg>
        `;
      }
      return '';
    }

    function render() {
      if (!boardEl) return;
      if (symXBtn && symOBtn) {
        symXBtn.classList.toggle('active', currentTurn === 'X');
        symOBtn.classList.toggle('active', currentTurn === 'O');
      }
      if (statusEl) {
        if (gameMode === 'friends') {
          if (!isGameOver) {
            statusEl.textContent = `الدور: ${currentTurn}`;
            statusEl.style.color = currentTurn === 'X' ? '#1d4ed8' : '#dc2626';
          }
        } else {
          statusEl.textContent = isAiThinking ? 'O is thinking...' : 'Your Turn (X)';
          statusEl.style.color = isAiThinking ? '#dc2626' : '#1d4ed8';
        }
      }
      boardEl.innerHTML = '';
      board.forEach((val, i) => {
        const btn = document.createElement('button');
        btn.className = `ttt-cell ${val.toLowerCase()}`;
        if (val) {
          btn.disabled = true;
          btn.innerHTML = buildMarkMarkup(val, i === lastX || i === lastO);
        } else if (isAiThinking) {
          btn.style.cursor = 'wait';
        }
        btn.onclick = () => {
          if (board[i] !== '' || isGameOver || isAiThinking) return;

          // Friends pass-and-play mode on the same device (AI never responds)
          if (gameMode === 'friends') {
            const mark = currentTurn;
            board[i] = mark;
            lastX = mark === 'X' ? i : -1;
            lastO = mark === 'O' ? i : -1;
            playPenSound(mark);
            const res = checkWinner(board);
            if (res) {
              winCombo = res.combo;
              return handleEnd(res.winner);
            }
            currentTurn = mark === 'X' ? 'O' : 'X';
            render();
            return;
          }

          board[i] = 'X';
          lastX = i;
          lastO = -1;
          playPenSound('X');
          const res = checkWinner(board);
          if (res) {
            winCombo = res.combo;
            return handleEnd(res.winner);
          }

          // Realistic pause before computer writes 'O'
          isAiThinking = true;
          render();
          aiTimer = setTimeout(() => {
            aiTimer = 0;
            if (isGameOver || gameMode !== 'ai') return;
            isAiThinking = false;
            lastX = -1;
            lastO = aiMove();
            playPenSound('O');
            const res2 = checkWinner(board);
            if (res2) {
              winCombo = res2.combo;
              return handleEnd(res2.winner);
            }
            render();
          }, 480);
        };
        boardEl.appendChild(btn);
      });

      if (winSvgEl) {
        if (winCombo) {
          const { x1, y1, x2, y2 } = getWinLineCoords(winCombo);
          const color = board[winCombo[0]] === 'X' ? '#1d4ed8' : '#dc2626';
          winSvgEl.innerHTML = `<line class="ttt-win-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="6" stroke-linecap="round" opacity="0.9"/>`;
        } else {
          winSvgEl.innerHTML = '';
        }
      }
    }

    function handleEnd(winner) {
      isGameOver = true;
      render();
      if (winCombo) {
        setTimeout(() => playPenSound('line'), 120);
      }

      if (gameMode === 'friends') {
        if (winner === 'X' || winner === 'O') {
          score += 100;
          shell.setScore(score);
          if (statusEl) {
            statusEl.textContent = `🎉 فاز ${winner}!`;
            statusEl.style.color = winner === 'X' ? '#1d4ed8' : '#dc2626';
          }
          playSound('win');
        } else {
          if (statusEl) {
            statusEl.textContent = '🤝 تعادل!';
            statusEl.style.color = '#475569';
          }
          playSound('hit');
        }
        if (rematchBtnEl) rematchBtnEl.style.display = 'inline-block';
        return;
      }

      if (winner === 'X') {
        score += 100;
        shell.setScore(score);
        if (window.StorageModule) window.StorageModule.recordWin(gameId, { score, coinsEarned: 15 });
        playSound('win');
        setTimeout(() => { if (screenState === 'playing') reset(); }, 1000);
      } else if (winner === 'O') {
        shell.showGameOver(score, gameId, reset);
      } else {
        playSound('hit');
        setTimeout(() => { if (screenState === 'playing') reset(); }, 800);
      }
    }

    shell.bindRestart(() => {
      if (screenState === 'playing') reset();
      else showStartMenu();
    });

    showStartMenu();
    return {
      handleKey: () => {},
      destroy: () => {
        clearPendingTimer();
      }
    };
  }

  // ==========================================================================
  // GAME 8: Voxel Breakout
  // ==========================================================================
  function createBreakoutGame(container) {
    const gameId = 'brick-breaker';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Voxel Breakout', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 480, 360);

    let paddle, ball, bricks, score, animId, isGameOver;

    function reset() {
      paddle = { x: canvas.width / 2 - 40, w: 80, h: 10 };
      ball = { x: canvas.width / 2, y: canvas.height - 40, vx: 3.5, vy: -3.5, radius: 5 };
      bricks = [];
      const rows = 4, cols = 8, bw = 50, bh = 14;
      const colors = ['#ef4444', '#f59e0b', '#10b981', '#06b6d4'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          bricks.push({ x: 30 + c * (bw + 6), y: 30 + r * (bh + 6), w: bw, h: bh, color: colors[r], alive: true });
        }
      }
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      cancelAnimationFrame(animId);
      loop();
    }

    function loop() {
      if (isGameOver) return;
      ball.x += ball.vx;
      ball.y += ball.vy;

      // Walls
      if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= canvas.width) {
        ball.vx = -ball.vx;
        playSound('beep');
      }
      if (ball.y - ball.radius <= 0) {
        ball.vy = -ball.vy;
        playSound('beep');
      }

      // Paddle
      if (ball.y + ball.radius >= canvas.height - 20 && ball.x >= paddle.x && ball.x <= paddle.x + paddle.w && ball.vy > 0) {
        ball.vy = -ball.vy;
        const offset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
        ball.vx = offset * 4.5;
        playSound('beep');
      }

      // Bricks
      bricks.forEach(b => {
        if (b.alive && ball.x > b.x && ball.x < b.x + b.w && ball.y > b.y && ball.y < b.y + b.h) {
          b.alive = false;
          ball.vy = -ball.vy;
          score += 20;
          shell.setScore(score);
          playSound('point');
        }
      });

      // Bottom Miss
      if (ball.y > canvas.height) {
        isGameOver = true;
        cancelAnimationFrame(animId);
        return shell.showGameOver(score, gameId, reset);
      }

      // Victory Check
      if (bricks.every(b => !b.alive)) {
        playSound('win');
        score += 200;
        shell.setScore(score);
        reset();
      }

      render();
      animId = requestAnimationFrame(loop);
    }

    function render() {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Paddle
      ctx.fillStyle = '#00f3ff';
      ctx.shadowColor = '#00f3ff';
      ctx.shadowBlur = 8;
      ctx.fillRect(paddle.x, canvas.height - 20, paddle.w, paddle.h);

      // Draw Ball
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#fff';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();

      // Draw Bricks
      bricks.forEach(b => {
        if (b.alive) {
          ctx.fillStyle = b.color;
          ctx.shadowColor = b.color;
          ctx.shadowBlur = 6;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
      });
      ctx.shadowBlur = 0;
    }

    function handleKey(key) {
      const k = key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') paddle.x = Math.max(0, paddle.x - 25);
      if (k === 'arrowright' || k === 'd') paddle.x = Math.min(canvas.width - paddle.w, paddle.x + 25);
    }

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, (e.clientX - rect.left) - paddle.w / 2));
    });

    reset();
    return { handleKey, destroy: () => cancelAnimationFrame(animId) };
  }

  // ==========================================================================
  // GAME 9: Galaxy Defender (Space Invaders)
  // ==========================================================================
  function createSpaceInvadersGame(container) {
    const gameId = 'space-invaders';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Galaxy Defender', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 440, 400);

    let player, bullets, aliens, alienDir, score, animId, isGameOver;

    function reset() {
      player = { x: canvas.width / 2 - 15, y: canvas.height - 30, w: 30, h: 14 };
      bullets = [];
      aliens = [];
      alienDir = 1;
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 7; c++) {
          aliens.push({ x: 40 + c * 48, y: 30 + r * 30, w: 26, h: 18, alive: true });
        }
      }
      cancelAnimationFrame(animId);
      loop();
    }

    function loop() {
      if (isGameOver) return;

      // Move Aliens
      let hitEdge = false;
      aliens.forEach(a => {
        if (a.alive) {
          a.x += alienDir * 1.2;
          if (a.x <= 10 || a.x + a.w >= canvas.width - 10) hitEdge = true;
          if (a.y + a.h >= player.y) gameOver();
        }
      });
      if (hitEdge) {
        alienDir = -alienDir;
        aliens.forEach(a => { if (a.alive) a.y += 12; });
      }

      // Move Bullets
      bullets.forEach(b => { b.y -= 7; });
      bullets = bullets.filter(b => b.y > 0);

      // Bullet Collision
      bullets.forEach(b => {
        aliens.forEach(a => {
          if (a.alive && b.x >= a.x && b.x <= a.x + a.w && b.y >= a.y && b.y <= a.y + a.h) {
            a.alive = false;
            b.y = -100;
            score += 30;
            shell.setScore(score);
            playSound('hit');
          }
        });
      });

      if (aliens.every(a => !a.alive)) {
        playSound('win');
        score += 200;
        shell.setScore(score);
        reset();
      }

      render();
      animId = requestAnimationFrame(loop);
    }

    function render() {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Player Cannon
      ctx.fillStyle = '#10b981';
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 8;
      ctx.fillRect(player.x, player.y, player.w, player.h);
      ctx.fillRect(player.x + 12, player.y - 6, 6, 6);

      // Bullets
      ctx.fillStyle = '#f59e0b';
      bullets.forEach(b => ctx.fillRect(b.x - 2, b.y, 4, 10));

      // Aliens
      ctx.fillStyle = '#ec4899';
      ctx.shadowColor = '#ec4899';
      aliens.forEach(a => {
        if (a.alive) ctx.fillRect(a.x, a.y, a.w, a.h);
      });
      ctx.shadowBlur = 0;
    }

    function shoot() {
      if (isGameOver) return;
      bullets.push({ x: player.x + player.w / 2, y: player.y });
      playSound('jump');
    }

    function reviveSnake() {
      // Relocate snake safely near center keeping current length & score
      const len = Math.max(3, snake.length);
      snake = [];
      for (let i = 0; i < len; i++) {
        snake.push({ x: Math.max(1, 10 - i), y: 10 });
      }
      velocity = { x: 1, y: 0 };
      inputQueue = [];
      isGameOver = false;
      if (window.StorageModule && coinsEl) {
        coinsEl.textContent = `🪙 ${window.StorageModule.getGameProgress(gameId).coins}`;
      }
      lastTickTime = performance.now();
      render(lastTickTime);
      animId = requestAnimationFrame(frame);
    }

    function gameOver() {
      isGameOver = true;
      cancelAnimationFrame(animId);
      shell.showGameOver(score, gameId, reset, {
        reviveCost: 80,
        onContinue: reviveSnake
      });
    }

    function handleKey(key) {
      const k = key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') player.x = Math.max(10, player.x - 20);
      if (k === 'arrowright' || k === 'd') player.x = Math.min(canvas.width - player.w - 10, player.x + 20);
      if (k === ' ' || k === 'arrowup' || k === 'w' || k === 'b') shoot();
    }

    reset();
    return { handleKey, destroy: () => cancelAnimationFrame(animId) };
  }

  // ==========================================================================
  // GAME 10: Slice Master (Delegated to js/games/slice-master.js)
  // ==========================================================================
  function createSliceMasterFallback(container) {
    const shell = createGameShell(container, 'Slice Master', { highScore: 0 });
    shell.viewport.innerHTML = `<div style="padding:2rem;text-align:center;color:var(--text-secondary);">Slice Master module loading error. Please ensure js/games/slice-master.js is included.</div>`;
    return { handleKey: () => {}, destroy: () => {} };
  }

  // ==========================================================================
  // GAME 11: Classic Sudoku (Fallback stub if js/games/sudoku.js absent)
  // ==========================================================================
  function createSudokuFallback(container) {
    container.innerHTML = `<div class="error-msg">Classic Sudoku module failed to load.</div>`;
    return { handleKey: () => {}, destroy: () => {} };
  }

  // ==========================================================================
  // GAME 12: Water Color Sort (Fallback stub if js/games/water-sort.js absent)
  // ==========================================================================
  function createWaterSortFallback(container) {
    container.innerHTML = `<div class="error-msg">Water Color Sort module failed to load.</div>`;
    return { handleKey: () => {}, destroy: () => {} };
  }

  // ==========================================================================
  // GAME 13: Solitaire Ultimate (Fallback stub if js/games/klondike-solitaire.js is absent)
  // ==========================================================================
  function createSolitaireFallback(container) {
    container.innerHTML = `<div class="error-msg">Solitaire Ultimate module failed to load.</div>`;
    return { handleKey: () => {}, destroy: () => {} };
  }

  // ==========================================================================
  // GAME 14: Hole.io 3D (Fallback stub if js/games/hole-io.js is absent)
  // ==========================================================================
  function createHoleIoFallback(container) {
    container.innerHTML = `<div class="error-msg">Hole.io 3D module failed to load.</div>`;
    return { handleKey: () => {}, destroy: () => {} };
  }

  // ==========================================================================
  // GAME 15: Crossy Hopper
  // ==========================================================================
  function createCrossyGame(container) {
    const gameId = 'crossy-road';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Crossy Hopper', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 360, 420);

    let player, traffic, score, animId, isGameOver;

    function reset() {
      player = { x: canvas.width / 2 - 12, y: canvas.height - 35, size: 24 };
      traffic = [
        { y: 60, speed: 2.5, width: 45, x: 20 },
        { y: 120, speed: -3.0, width: 55, x: 200 },
        { y: 180, speed: 3.5, width: 40, x: 80 },
        { y: 240, speed: -2.0, width: 50, x: 150 },
        { y: 300, speed: 2.8, width: 45, x: 10 }
      ];
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      cancelAnimationFrame(animId);
      loop();
    }

    function loop() {
      if (isGameOver) return;

      // Update traffic
      traffic.forEach(t => {
        t.x += t.speed;
        if (t.speed > 0 && t.x > canvas.width + 50) t.x = -60;
        if (t.speed < 0 && t.x < -60) t.x = canvas.width + 50;

        // Collision
        if (player.y < t.y + 24 && player.y + player.size > t.y &&
            player.x < t.x + t.width && player.x + player.size > t.x) {
          isGameOver = true;
          cancelAnimationFrame(animId);
          return shell.showGameOver(score, gameId, reset);
        }
      });

      // Win line at top
      if (player.y <= 20) {
        score += 50;
        shell.setScore(score);
        playSound('point');
        player.y = canvas.height - 35;
      }

      render();
      animId = requestAnimationFrame(loop);
    }

    function render() {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Lanes
      traffic.forEach(t => {
        ctx.fillStyle = '#151b26';
        ctx.fillRect(0, t.y - 4, canvas.width, 32);
        // Vehicle
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 8;
        ctx.fillRect(t.x, t.y, t.width, 22);
      });

      // Player
      ctx.fillStyle = '#10b981';
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 10;
      ctx.fillRect(player.x, player.y, player.size, player.size);
      ctx.shadowBlur = 0;
    }

    function handleKey(key) {
      const k = key.toLowerCase();
      if (k === 'arrowup' || k === 'w') { player.y -= 30; playSound('jump'); }
      if (k === 'arrowdown' || k === 's') player.y = Math.min(canvas.height - 35, player.y + 30);
      if (k === 'arrowleft' || k === 'a') player.x = Math.max(10, player.x - 30);
      if (k === 'arrowright' || k === 'd') player.x = Math.min(canvas.width - player.size - 10, player.x + 30);
    }

    reset();
    return { handleKey, destroy: () => cancelAnimationFrame(animId) };
  }

  // ==========================================================================
  // GAME 16: 15-Tile Slide
  // ==========================================================================
  function createSlidePuzzleGame(container) {
    const gameId = 'sliding-puzzle';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, '15-Tile Slide', { highScore });
    let tiles = [], moves = 0;

    shell.viewport.innerHTML = `<div class="puzzle-grid" id="slide-grid"></div>`;
    const gridEl = shell.viewport.querySelector('#slide-grid');

    function reset() {
      tiles = Array.from({ length: 15 }, (_, i) => i + 1).concat([0]);
      // Shuffle solvably
      for (let i = 0; i < 60; i++) {
        const empt = tiles.indexOf(0);
        const neighbors = [empt - 1, empt + 1, empt - 4, empt + 4].filter(n => n >= 0 && n < 16);
        const swapIdx = neighbors[Math.floor(Math.random() * neighbors.length)];
        [tiles[empt], tiles[swapIdx]] = [tiles[swapIdx], tiles[empt]];
      }
      moves = 0;
      shell.setScore(0);
      render();
    }

    function render() {
      gridEl.innerHTML = '';
      tiles.forEach((val, i) => {
        const btn = document.createElement('button');
        btn.className = `puzzle-tile ${val === 0 ? 'empty' : ''}`;
        btn.textContent = val > 0 ? val : '';
        btn.onclick = () => {
          const empt = tiles.indexOf(0);
          const valid = (i === empt - 1 && empt % 4 !== 0) ||
                        (i === empt + 1 && i % 4 !== 0) ||
                        (i === empt - 4) || (i === empt + 4);
          if (valid) {
            [tiles[i], tiles[empt]] = [tiles[empt], tiles[i]];
            moves++;
            shell.setScore(moves);
            playSound('beep');
            render();
          }
        };
        gridEl.appendChild(btn);
      });
    }

    reset();
    return {
      handleKey: () => {},
      destroy: () => {
        if (aiTimer) { clearTimeout(aiTimer); aiTimer = 0; }
      }
    };
  }

  // ==========================================================================
  // GAME 17: Chrome Dinosaur
  // ==========================================================================
  function createRunnerGame(container) {
    const gameId = 'endless-runner';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Chrome Dinosaur', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 500, 320);

    let player, obstacles, score, animId, isGameOver;

    function reset() {
      player = { x: 50, y: 220, vy: 0, w: 26, h: 36, onGround: true };
      obstacles = [];
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      cancelAnimationFrame(animId);
      loop();
    }

    function loop() {
      if (isGameOver) return;

      // Player gravity & jump
      player.y += player.vy;
      player.vy += 0.8;
      if (player.y >= 220) {
        player.y = 220;
        player.vy = 0;
        player.onGround = true;
      }

      // Spawn obstacles
      if (obstacles.length === 0 || obstacles[obstacles.length - 1].x < canvas.width - 220) {
        if (Math.random() < 0.05) obstacles.push({ x: canvas.width, w: 20, h: 32 });
      }

      // Move obstacles
      obstacles.forEach(o => {
        o.x -= 5.5;
        // Collision
        if (player.x + player.w > o.x && player.x < o.x + o.w && player.y + player.h > 256 - o.h) {
          isGameOver = true;
          cancelAnimationFrame(animId);
          return shell.showGameOver(score, gameId, reset);
        }
      });
      obstacles = obstacles.filter(o => o.x > -30);

      score++;
      if (score % 10 === 0) shell.setScore(Math.floor(score / 10));

      render();
      animId = requestAnimationFrame(loop);
    }

    function render() {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Floor
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 256, canvas.width, canvas.height - 256);

      // Player
      ctx.fillStyle = '#00f3ff';
      ctx.shadowColor = '#00f3ff';
      ctx.shadowBlur = 10;
      ctx.fillRect(player.x, player.y, player.w, player.h);

      // Obstacles
      ctx.fillStyle = '#ec4899';
      ctx.shadowColor = '#ec4899';
      obstacles.forEach(o => ctx.fillRect(o.x, 256 - o.h, o.w, o.h));
      ctx.shadowBlur = 0;
    }

    function jump() {
      if (player.onGround && !isGameOver) {
        player.vy = -13;
        player.onGround = false;
        playSound('jump');
      }
    }

    function handleKey(k) {
      if (k === ' ' || k === 'arrowup' || k === 'w' || k === 'a') jump();
    }

    canvas.addEventListener('pointerdown', jump);
    reset();
    return { handleKey, destroy: () => cancelAnimationFrame(animId) };
  }

  // ==========================================================================
  // GAME 18: Blade Master 3D (Knife Hit)
  // ==========================================================================
  function createKnifeGame(container) {
    const gameId = 'target-knife';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Blade Master', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 360, 420);

    let angle = 0, knives = [], thrownKnife = null, score = 0, animId, isGameOver;

    function reset() {
      angle = 0;
      knives = [0, 1.2];
      thrownKnife = null;
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      cancelAnimationFrame(animId);
      loop();
    }

    function loop() {
      if (isGameOver) return;
      angle += 0.035;

      // Flying knife
      if (thrownKnife) {
        thrownKnife.y -= 14;
        if (thrownKnife.y <= 160) {
          // Check collision with other knives
          const hitAngle = -angle + Math.PI / 2;
          for (let k of knives) {
            const diff = Math.abs((hitAngle - k + Math.PI * 4) % (Math.PI * 2));
            if (diff < 0.28 || diff > Math.PI * 2 - 0.28) {
              isGameOver = true;
              cancelAnimationFrame(animId);
              return shell.showGameOver(score, gameId, reset);
            }
          }
          knives.push(hitAngle);
          thrownKnife = null;
          score += 10;
          shell.setScore(score);
          playSound('hit');
        }
      }

      render();
      animId = requestAnimationFrame(loop);
    }

    function render() {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2, cy = 130;

      // Draw Rotating Target Wheel
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = '#3b82f6';
      ctx.shadowColor = '#3b82f6';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 45, 0, Math.PI * 2);
      ctx.fill();

      // Stuck Knives
      knives.forEach(a => {
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-3, 40, 6, 26);
        ctx.restore();
      });
      ctx.restore();

      // Thrown Knife
      if (thrownKnife) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 3, thrownKnife.y, 6, 26);
      } else {
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 3, canvas.height - 50, 6, 26);
      }
    }

    function throwKnife() {
      if (!thrownKnife && !isGameOver) {
        thrownKnife = { y: canvas.height - 50 };
        playSound('beep');
      }
    }

    function handleKey(k) {
      if (k === ' ' || k === 'arrowup' || k === 'w' || k === 'a') throwKnife();
    }

    canvas.addEventListener('pointerdown', throwKnife);
    reset();
    return { handleKey, destroy: () => cancelAnimationFrame(animId) };
  }

  // ==========================================================================
  // GAME 19: Tower Stacker
  // ==========================================================================
  function createTowerStackerGame(container) {
    const gameId = 'tower-stacker';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Tower Stacker', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 360, 420);

    let stack = [], currentBlock, dir = 1, speed = 3.5, score = 0, animId, isGameOver;

    function reset() {
      stack = [{ x: 80, y: canvas.height - 30, w: 200, h: 25, color: '#10b981' }];
      currentBlock = { x: 0, y: canvas.height - 60, w: 200, h: 25, color: '#06b6d4' };
      score = 0;
      isGameOver = false;
      shell.setScore(0);
      cancelAnimationFrame(animId);
      loop();
    }

    function loop() {
      if (isGameOver) return;
      currentBlock.x += speed * dir;
      if (currentBlock.x + currentBlock.w >= canvas.width || currentBlock.x <= 0) {
        dir = -dir;
      }

      render();
      animId = requestAnimationFrame(loop);
    }

    function dropBlock() {
      if (isGameOver) return;
      const top = stack[stack.length - 1];
      const diff = currentBlock.x - top.x;

      if (Math.abs(diff) >= currentBlock.w) {
        isGameOver = true;
        cancelAnimationFrame(animId);
        return shell.showGameOver(score, gameId, reset);
      }

      const newW = currentBlock.w - Math.abs(diff);
      const newX = diff > 0 ? currentBlock.x : top.x;
      stack.push({ x: newX, y: currentBlock.y, w: newW, h: 25, color: currentBlock.color });
      score += 10;
      shell.setScore(score);
      playSound('point');

      // Move camera / stack up
      if (stack.length > 8) {
        stack.forEach(b => b.y += 25);
      }

      const colors = ['#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6'];
      currentBlock = {
        x: 0,
        y: stack[stack.length - 1].y - 25,
        w: newW,
        h: 25,
        color: colors[stack.length % colors.length]
      };
    }

    function render() {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      stack.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      });

      if (currentBlock) {
        ctx.fillStyle = currentBlock.color;
        ctx.fillRect(currentBlock.x, currentBlock.y, currentBlock.w, currentBlock.h);
      }
    }

    function handleKey(k) {
      if (k === ' ' || k === 'arrowup' || k === 'w' || k === 'a') dropBlock();
    }

    canvas.addEventListener('pointerdown', dropBlock);
    reset();
    return { handleKey, destroy: () => cancelAnimationFrame(animId) };
  }

  // ==========================================================================
  // GAME 20: Bubble Nebula (Bubble Shooter - Realistic Cannon, Lucky Ball & Bomb)
  // ==========================================================================
  function createBubbleGame(container) {
    const gameId = 'bubble-shooter';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    const shell = createGameShell(container, 'Bubble Nebula', { highScore });
    const { canvas, ctx } = setupCanvas(shell.viewport, 360, 440);

    // Rich, comfortable, non-glowing solid arcade colors (clean, vivid, gentle on eyes)
    const COLOR_PALETTE = [
      { main: '#e11d48', dark: '#881337', light: '#fb7185', name: 'Crimson' },
      { main: '#2563eb', dark: '#1e3a8a', light: '#60a5fa', name: 'Blue' },
      { main: '#059669', dark: '#064e3b', light: '#34d399', name: 'Emerald' },
      { main: '#d97706', dark: '#78350f', light: '#fbbf24', name: 'Amber' },
      { main: '#7c3aed', dark: '#4c1d95', light: '#a78bfa', name: 'Purple' },
      { main: '#ea580c', dark: '#7c2d12', light: '#fb923c', name: 'Orange' }
    ];

    const BUBBLE_RADIUS = 12; // Scaled down (~20% smaller) for denser tactical gameplay
    const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
    const ROW_HEIGHT = BUBBLE_RADIUS * 1.75;
    const PROJECTILE_SPEED = 16.0; // Fast, snappy, high-precision arcade speed

    let bubbles = [];
    let particles = [];
    let projectile = null;
    let cannonAngle = 0;
    let score = 0;
    let stage = 1;
    let consecutiveHits = 0; // Tracks 3-in-a-row for Lucky Bubble
    let successfulPopHits = 0; // Tracks 4 successful bubble-dropping hits for Bomb
    let currentBubble = null;
    let nextBubble = null;
    let adRescueAvailable = true; // One rewarded ad rescue per session
    let isAdModalOpen = false;
    let animId = null;
    let isGameOver = false;

    function pickRandomBubble() {
      // Regular bubbles matching active board colors (no random bomb spam)
      if (bubbles.length > 0) {
        const available = [...new Set(bubbles.filter(b => !b.isPowerup).map(b => b.colorIndex))];
        if (available.length > 0) {
          const idx = available[Math.floor(Math.random() * available.length)];
          return { isPowerup: false, colorIndex: idx };
        }
      }
      return { isPowerup: false, colorIndex: Math.floor(Math.random() * Math.min(stage + 3, COLOR_PALETTE.length)) };
    }

    function reset() {
      bubbles = [];
      particles = [];
      projectile = null;
      cannonAngle = 0;
      score = 0;
      stage = 1;
      consecutiveHits = 0;
      successfulPopHits = 0;
      adRescueAvailable = true;
      isAdModalOpen = false;
      isGameOver = false;
      shell.setScore(0);
      cancelAnimationFrame(animId);

      const adOverlay = shell.viewport.querySelector('.ad-rescue-overlay');
      if (adOverlay) adOverlay.remove();

      generateStage(stage);
      currentBubble = pickRandomBubble();
      nextBubble = pickRandomBubble();
      loop();
    }

    function generateStage(level) {
      bubbles = [];
      const numRows = Math.min(5 + level, 8);
      const activeColorsCount = Math.min(3 + level, COLOR_PALETTE.length);

      for (let r = 0; r < numRows; r++) {
        const isOffset = r % 2 === 1;
        const cols = isOffset ? 12 : 13;
        const startX = isOffset ? BUBBLE_RADIUS + 14 : BUBBLE_RADIUS + 2;

        for (let c = 0; c < cols; c++) {
          const colorIdx = Math.floor(Math.random() * activeColorsCount);
          bubbles.push({
            x: startX + c * (BUBBLE_DIAMETER + 1.5),
            y: 24 + r * ROW_HEIGHT,
            r: BUBBLE_RADIUS,
            colorIndex: colorIdx,
            color: COLOR_PALETTE[colorIdx]
          });
        }
      }
    }

    function createExplosion(x, y, colorStr, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * 5 + 2;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: Math.random() * 3.5 + 2,
          color: colorStr || '#ffcc00',
          alpha: 1,
          decay: Math.random() * 0.035 + 0.02
        });
      }
    }

    function loop() {
      if (isGameOver || isAdModalOpen) return;

      // Update flying projectile
      if (projectile) {
        projectile.x += projectile.vx;
        projectile.y += projectile.vy;

        // Bounce on side walls
        if (projectile.x - projectile.r <= 4) {
          projectile.x = projectile.r + 4;
          projectile.vx = -projectile.vx;
          playSound('beep');
        } else if (projectile.x + projectile.r >= canvas.width - 4) {
          projectile.x = canvas.width - 4 - projectile.r;
          projectile.vx = -projectile.vx;
          playSound('beep');
        }

        // Check collision with ceiling
        if (projectile.y - projectile.r <= 10) {
          if (projectile.isPowerup && projectile.type === 'bomb') {
            detonateBomb(projectile.x, projectile.y);
          } else {
            attachProjectileToGrid();
          }
        } else {
          // Check collision with active bubbles
          for (let i = 0; i < bubbles.length; i++) {
            const b = bubbles[i];
            const dist = Math.hypot(projectile.x - b.x, projectile.y - b.y);
            if (dist < (projectile.r + b.r) * 0.95) {
              handleBubbleImpact(b, i);
              break;
            }
          }
        }
      }

      // Update particles
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
      });
      particles = particles.filter(p => p.alpha > 0);

      render();
      animId = requestAnimationFrame(loop);
    }

    // Power-up 1: Detonate Bomb (Blows up 10 closest bubbles!)
    function detonateBomb(x, y) {
      playSound('hit');
      createExplosion(x, y, '#ff5500', 30);
      createExplosion(x, y, '#ffea00', 20);

      // Find 10 closest bubbles to impact point
      const targets = bubbles
        .map((b, i) => ({ dist: Math.hypot(x - b.x, y - b.y), index: i }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 10);

      targets.sort((a, b) => b.index - a.index).forEach(t => {
        const popped = bubbles.splice(t.index, 1)[0];
        if (popped) {
          createExplosion(popped.x, popped.y, popped.color ? popped.color.main : '#ff007f');
        }
      });

      score += 250;
      shell.setScore(score);
      projectile = null;
      checkBoardClearOrPrepareNext();
    }

    function checkBoardClearOrPrepareNext() {
      if (bubbles.length === 0) {
        playSound('win');
        score += 400 * stage;
        shell.setScore(score);
        stage++;
        setTimeout(() => {
          generateStage(stage);
          prepareNextBubble();
        }, 500);
        return;
      }
      prepareNextBubble();
    }

    function handleBubbleImpact(hitBubble, hitIndex) {
      if (!projectile) return;

      // 1. Bomb Bubble Impact (Blows up closest 10 bubbles)
      if (projectile.isPowerup && projectile.type === 'bomb') {
        return detonateBomb(projectile.x, projectile.y);
      }

      // 2. Lucky Bubble Impact (Transforms to hit bubble's color and pops matching group)
      if (projectile.isPowerup && projectile.type === 'lucky') {
        projectile.colorIndex = hitBubble.colorIndex;
        projectile.color = COLOR_PALETTE[hitBubble.colorIndex];
        projectile.isPowerup = false;
        playSound('win');
      }

      // 3. Match-3 Minimum Requirement:
      // Must be at least 2 existing matching bubbles already touching (so total with projectile >= 3)
      if (hitBubble.colorIndex === projectile.colorIndex) {
        const cluster = findConnectedCluster(hitIndex);
        if (cluster.length >= 2) {
          cluster.sort((a, b) => b - a).forEach(idx => {
            const popped = bubbles.splice(idx, 1)[0];
            createExplosion(popped.x, popped.y, popped.color ? popped.color.main : '#00f0ff');
          });

          // Also drop any floating disconnected bubbles!
          dropFloatingBubbles();

          // Successful consecutive & drop hit!
          consecutiveHits++;
          successfulPopHits++;
          const points = cluster.length * 25 + (cluster.length > 2 ? 60 : 0);
          score += points;
          shell.setScore(score);
          playSound('point');
          projectile = null;

          // Reward 1: After achieving 4 hits that dropped bubbles -> Award a Bomb!
          if (successfulPopHits >= 4) {
            successfulPopHits = 0;
            nextBubble = { isPowerup: true, type: 'bomb' };
            playSound('win');
            if (window.UIModule) {
              window.UIModule.showToast('💣 4 Successful Drops! Super Bomb Armed in Cannon!');
            }
          } else if (consecutiveHits >= 3) {
            // Reward 2: 3 consecutive streak awards a Lucky Rainbow Bubble!
            consecutiveHits = 0;
            nextBubble = { isPowerup: true, type: 'lucky' };
            playSound('win');
            if (window.UIModule) {
              window.UIModule.showToast('✨ 3 STREAK! Lucky Bubble Armed! ✨');
            }
          }

          checkBoardClearOrPrepareNext();
          return;
        }
      }

      // If less than 3 total matching bubbles, attach smoothly next to hit bubble
      consecutiveHits = 0;
      attachProjectileToGrid(hitBubble);
    }

    // Drop any orphan bubbles that lost connection to the ceiling
    function dropFloatingBubbles() {
      if (bubbles.length === 0) return;
      const connected = new Set();
      const queue = [];

      bubbles.forEach((b, i) => {
        if (b.y <= 28) {
          connected.add(i);
          queue.push(i);
        }
      });

      while (queue.length > 0) {
        const curr = queue.shift();
        const currBubble = bubbles[curr];

        for (let i = 0; i < bubbles.length; i++) {
          if (!connected.has(i)) {
            const dist = Math.hypot(currBubble.x - bubbles[i].x, currBubble.y - bubbles[i].y);
            if (dist <= BUBBLE_DIAMETER * 1.35) {
              connected.add(i);
              queue.push(i);
            }
          }
        }
      }

      const falling = [];
      for (let i = bubbles.length - 1; i >= 0; i--) {
        if (!connected.has(i)) {
          const dropped = bubbles.splice(i, 1)[0];
          createExplosion(dropped.x, dropped.y, dropped.color ? dropped.color.main : '#ff007f', 8);
          falling.push(dropped);
        }
      }

      if (falling.length > 0) {
        score += falling.length * 50;
        shell.setScore(score);
        playSound('point');
      }
    }

    function attachProjectileToGrid(hitBubble = null) {
      if (!projectile) return;

      let attachX = projectile.x;
      let attachY = projectile.y;

      if (hitBubble) {
        const ang = Math.atan2(projectile.y - hitBubble.y, projectile.x - hitBubble.x);
        attachX = hitBubble.x + Math.cos(ang) * (BUBBLE_DIAMETER * 0.96);
        attachY = hitBubble.y + Math.sin(ang) * (BUBBLE_DIAMETER * 0.96);
      } else {
        attachY = 24;
      }

      attachX = Math.max(BUBBLE_RADIUS + 4, Math.min(canvas.width - BUBBLE_RADIUS - 4, attachX));

      bubbles.push({
        x: attachX,
        y: attachY,
        r: projectile.r,
        colorIndex: projectile.colorIndex || 0,
        color: COLOR_PALETTE[projectile.colorIndex || 0]
      });
      playSound('hit');
      projectile = null;

      // Check if bubbles crossed the danger line
      const reachedDanger = bubbles.some(b => b.y + b.r >= canvas.height - 80);
      if (reachedDanger) {
        if (adRescueAvailable) {
          triggerAdRescueModal();
          return;
        } else {
          isGameOver = true;
          cancelAnimationFrame(animId);
          return shell.showGameOver(score, gameId, reset);
        }
      }

      prepareNextBubble();
    }

    // Feature: Danger Rewarded Ad Rescue
    function triggerAdRescueModal() {
      isAdModalOpen = true;
      cancelAnimationFrame(animId);

      const overlay = document.createElement('div');
      overlay.className = 'ad-rescue-overlay';
      overlay.innerHTML = `
        <div class="ad-rescue-card">
          <div class="ad-rescue-badge">🚨 DANGER LINE BREACHED!</div>
          <h3>EMERGENCY RESCUE</h3>
          <p>The bubbles reached the danger perimeter! Watch a quick 3-second sponsor ad to get a <strong>Super Bomb</strong> and clear the lower threat?</p>
          <div class="ad-actions-col">
            <button class="stage-btn-primary ad-watch-btn" id="bubble-ad-watch-btn">
              <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              Watch Sponsor Ad (3s) → Get Bomb
            </button>
            <button class="stage-btn-secondary ad-skip-btn" id="bubble-ad-skip-btn">
              Give Up (Game Over)
            </button>
          </div>
        </div>
      `;

      shell.viewport.appendChild(overlay);

      const watchBtn = overlay.querySelector('#bubble-ad-watch-btn');
      const skipBtn = overlay.querySelector('#bubble-ad-skip-btn');

      skipBtn.onclick = () => {
        overlay.remove();
        isAdModalOpen = false;
        isGameOver = true;
        shell.showGameOver(score, gameId, reset);
      };

      watchBtn.onclick = () => {
        // Render 3-second simulated ad screen
        overlay.innerHTML = `
          <div class="ad-rescue-card">
            <div class="ad-player-box">
              <div class="ad-timer-pill">Sponsor Ad • <span id="ad-sec-count">3</span>s remaining</div>
              <div class="ad-brand-logo">⚡</div>
              <h4 class="ad-brand-title">kozo Pro Access</h4>
              <p class="ad-brand-desc">Unlock Turbo Speed & Ultra 3D Game Graphics!</p>
              <div class="ad-progress-bar"><div class="ad-progress-fill"></div></div>
            </div>
          </div>
        `;

        let timeLeft = 3;
        const countEl = overlay.querySelector('#ad-sec-count');
        const countdownTimer = setInterval(() => {
          timeLeft--;
          if (countEl) countEl.textContent = timeLeft;
          if (timeLeft <= 0) {
            clearInterval(countdownTimer);
            overlay.remove();
            isAdModalOpen = false;
            adRescueAvailable = false;

            // Blow up bottom bubbles that crossed the line
            const dangerousBubbles = bubbles.filter(b => b.y + b.r >= canvas.height - 110);
            bubbles = bubbles.filter(b => b.y + b.r < canvas.height - 110);
            dangerousBubbles.forEach(b => createExplosion(b.x, b.y, '#ff007f', 10));

            // Load Bomb powerup directly in cannon
            currentBubble = { isPowerup: true, type: 'bomb' };
            playSound('win');
            if (window.UIModule) {
              window.UIModule.showToast('💣 Ad Finished! Super Bomb Armed & Danger Cleared!');
            }
            loop();
          }
        }, 1000);
      };
    }

    function findConnectedCluster(startIndex) {
      const targetColor = bubbles[startIndex].colorIndex;
      const matchedIndices = [startIndex];
      const queue = [startIndex];
      const visited = new Set([startIndex]);

      while (queue.length > 0) {
        const curr = queue.shift();
        const currBubble = bubbles[curr];

        for (let i = 0; i < bubbles.length; i++) {
          if (!visited.has(i) && bubbles[i].colorIndex === targetColor) {
            const dist = Math.hypot(currBubble.x - bubbles[i].x, currBubble.y - bubbles[i].y);
            if (dist <= BUBBLE_DIAMETER * 1.35) {
              visited.add(i);
              matchedIndices.push(i);
              queue.push(i);
            }
          }
        }
      }
      return matchedIndices;
    }

    function prepareNextBubble() {
      currentBubble = nextBubble;
      nextBubble = pickRandomBubble();
    }

    function shoot() {
      if (!projectile && !isGameOver && !isAdModalOpen && currentBubble !== null) {
        const cannonBaseX = canvas.width / 2;
        const cannonBaseY = canvas.height - 35;

        projectile = {
          x: cannonBaseX + Math.sin(cannonAngle) * 44,
          y: cannonBaseY - Math.cos(cannonAngle) * 44,
          vx: Math.sin(cannonAngle) * PROJECTILE_SPEED,
          vy: -Math.cos(cannonAngle) * PROJECTILE_SPEED,
          r: BUBBLE_RADIUS,
          isPowerup: currentBubble.isPowerup,
          type: currentBubble.type,
          colorIndex: currentBubble.colorIndex,
          color: currentBubble.isPowerup ? null : COLOR_PALETTE[currentBubble.colorIndex]
        };
        currentBubble = null;
        playSound(projectile.isPowerup ? 'point' : 'jump');
      }
    }

    // Helper: Draw Solid, Non-Glowing 3D Sphere Bubble (Gentle & pleasing to eyes)
    function drawGlossyBubble(x, y, r, colorObj) {
      ctx.save();

      // Soft 3D depth gradient (No blinding shadowBlur or glowing neon glare!)
      const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.08, x, y, r);
      grad.addColorStop(0, colorObj.light || '#ffffff');
      grad.addColorStop(0.45, colorObj.main);
      grad.addColorStop(1, colorObj.dark);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp subtle boundary edge for tactile definition
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Gentle, soft highlight spot (soothing, not harsh)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.28, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Helper: Draw Lucky Rainbow Shimmering Bubble (Non-glowing, clean)
    function drawLuckyBubble(x, y, r) {
      ctx.save();
      const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      grad.addColorStop(0, '#e11d48');
      grad.addColorStop(0.25, '#d97706');
      grad.addColorStop(0.5, '#059669');
      grad.addColorStop(0.75, '#2563eb');
      grad.addColorStop(1, '#7c3aed');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Star icon
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${r * 1.2}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', x, y + 1);
      ctx.restore();
    }

    // Helper: Draw Bomb Power-up Bubble (Solid metallic finish)
    function drawBombBubble(x, y, r) {
      ctx.save();
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
      grad.addColorStop(0, '#64748b');
      grad.addColorStop(0.65, '#1e293b');
      grad.addColorStop(1, '#0f172a');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `${r * 1.2}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💣', x, y);
      ctx.restore();
    }

    function renderBubbleItem(x, y, r, item) {
      if (!item) return;
      if (item.isPowerup) {
        if (item.type === 'lucky') drawLuckyBubble(x, y, r);
        else if (item.type === 'bomb') drawBombBubble(x, y, r);
      } else {
        const c = COLOR_PALETTE[item.colorIndex] || COLOR_PALETTE[0];
        drawGlossyBubble(x, y, r, c);
      }
    }

    // Realistic Cyber Arcade Heavy Cannon Drawing
    function drawRealisticCannon(cx, cy, angle) {
      ctx.save();

      // 1. Dual Heavy Mechanical Drive Wheels / Tread Chassis
      const wheelW = 12, wheelH = 26;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;

      // Left wheel with tread ridges
      ctx.fillRect(cx - 36, cy - 8, wheelW, wheelH);
      ctx.strokeRect(cx - 36, cy - 8, wheelW, wheelH);

      // Right wheel
      ctx.fillRect(cx + 24, cy - 8, wheelW, wheelH);
      ctx.strokeRect(cx + 24, cy - 8, wheelW, wheelH);

      // Axle support bar
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 26, cy + 2, 52, 6);

      // 2. Rotating Tapered Cannon Barrel
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Metal Barrel gradient
      const barrelGrad = ctx.createLinearGradient(-14, 0, 14, 0);
      barrelGrad.addColorStop(0, '#0f172a');
      barrelGrad.addColorStop(0.25, '#334155');
      barrelGrad.addColorStop(0.5, '#64748b');
      barrelGrad.addColorStop(0.75, '#334155');
      barrelGrad.addColorStop(1, '#0f172a');

      // Tapered Barrel Polygon
      ctx.fillStyle = barrelGrad;
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -4);       // base left
      ctx.lineTo(12, -4);        // base right
      ctx.lineTo(9, -40);        // nozzle right
      ctx.lineTo(-9, -40);       // nozzle left
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Heavy Flared Muzzle Bell / Energy Lip
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-11, -44, 22, 6);
      ctx.strokeRect(-11, -44, 22, 6);

      // Barrel Armor Collar Rings
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-11, -22, 22, 4);

      // Glass Breech Window & Loaded Bubble inside barrel!
      if (currentBubble !== null && !projectile) {
        renderBubbleItem(0, -22, BUBBLE_RADIUS - 1, currentBubble);
      }

      ctx.restore(); // Exit rotation

      // 3. Central Heavy Steel Turret Dome & Pivot Rivet
      const domeGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 20);
      domeGrad.addColorStop(0, '#475569');
      domeGrad.addColorStop(0.7, '#1e293b');
      domeGrad.addColorStop(1, '#090d16');

      ctx.fillStyle = domeGrad;
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Central bolt highlight
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function render() {
      ctx.fillStyle = '#070a12';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Top ceiling guide
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(canvas.width, 10);
      ctx.stroke();

      // Red Danger Limit Line
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, canvas.height - 80);
      ctx.lineTo(canvas.width, canvas.height - 80);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw all grid bubbles
      bubbles.forEach(b => {
        renderBubbleItem(b.x, b.y, b.r, b);
      });

      // Draw particles
      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Draw projectile in flight
      if (projectile) {
        renderBubbleItem(projectile.x, projectile.y, projectile.r, projectile);
      }

      // Cannon coordinates
      const cannonX = canvas.width / 2;
      const cannonY = canvas.height - 35;

      // Laser guide line
      if (!projectile && !isGameOver && !isAdModalOpen) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(cannonX, cannonY);
        ctx.lineTo(cannonX + Math.sin(cannonAngle) * 160, cannonY - Math.cos(cannonAngle) * 160);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Realistic Arcade Heavy Cannon (Fully visible and unblocked!)
      drawRealisticCannon(cannonX, cannonY, cannonAngle);

      // Clean top header HUD indicators (No bottom bar blocking the cannon)
      ctx.fillStyle = '#00f0ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`STAGE ${stage}`, canvas.width - 14, 22);

      if (successfulPopHits > 0) {
        ctx.fillStyle = '#ff5500';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`💣 BOMB: ${successfulPopHits}/4`, 14, 22);
      }
      ctx.textAlign = 'left';
    }

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) - canvas.width / 2;
      const y = (e.clientY - rect.top) - (canvas.height - 35);
      const ang = Math.atan2(x, -y);
      cannonAngle = Math.max(-Math.PI * 0.42, Math.min(Math.PI * 0.42, ang));
    });

    canvas.addEventListener('pointerdown', () => {
      shoot();
    });

    reset();
    return { handleKey: () => shoot(), destroy: () => cancelAnimationFrame(animId) };
  }

  // ==========================================================================
  // Engine Master Registry & Lifecycle
  // ==========================================================================
  const GAMES_MAP = {
    'snake': createSnakeGame,
    '2048': (container) => window.HarvestValleyGame ? window.HarvestValleyGame.create(container) : create2048Game(container),
    'flappy-bird': (container) => window.CyberFlapGame ? window.CyberFlapGame.create(container) : createFlappyGame(container),
    'tetris': (container) => window.TetroStackGame ? window.TetroStackGame.create(container) : createTetrisGame(container),
    'pong': (container) => window.PingPongGame ? window.PingPongGame.create(container) : createPongGame(container),
    'memory-match': createMemoryGame,
    'tic-tac-toe': createTicTacToeGame,
    'brick-breaker': (container) => window.VoxelBreakoutGame ? window.VoxelBreakoutGame.create(container) : createBreakoutGame(container),
    'space-invaders': (container) => window.GalaxyDefenderGame ? window.GalaxyDefenderGame.create(container) : createSpaceInvadersGame(container),
    'slice-master': (container) => window.SliceMasterGame ? window.SliceMasterGame.create(container) : createSliceMasterFallback(container),
    'minesweeper': (container) => window.SudokuGame ? window.SudokuGame.create(container) : createSudokuFallback(container),
    'water-sort': (container) => window.WaterSortGame ? window.WaterSortGame.create(container) : createWaterSortFallback(container),
    'connect-four': (container) => window.KlondikeSolitaireGame ? window.KlondikeSolitaireGame.create(container) : createSolitaireFallback(container),
    'hole-io': (container) => window.HoleIoGame ? window.HoleIoGame.create(container) : createHoleIoFallback(container),
    'crossy-road': (container) => window.CrossyHopperGame ? window.CrossyHopperGame.create(container) : createCrossyGame(container),
    'sliding-puzzle': (container) => window.TileSlideGame ? window.TileSlideGame.create(container) : createSlidePuzzleGame(container),
    'endless-runner': (container) => window.NeonDashGame ? window.NeonDashGame.create(container) : createRunnerGame(container),
    'target-knife': (container) => window.BladeMasterGame ? window.BladeMasterGame.create(container) : createKnifeGame(container),
    'tower-stacker': (container) => window.TowerStackerGame ? window.TowerStackerGame.create(container) : createTowerStackerGame(container),
    'bubble-shooter': (container) => window.BubbleShooterGame ? window.BubbleShooterGame.create(container) : createBubbleGame(container),
    'red-ball': (container) => window.RedBallGame ? window.RedBallGame.create(container) : createRunnerGame(container)
  };

  function start(gameId, container) {
    stop();
    const factory = GAMES_MAP[gameId];
    if (factory) {
      activeGameInstance = factory(container);
    } else {
      container.innerHTML = `<div class="error-msg">Game [${gameId}] module coming soon.</div>`;
    }
  }

  function stop() {
    if (activeGameInstance && typeof activeGameInstance.destroy === 'function') {
      activeGameInstance.destroy();
    }
    activeGameInstance = null;
  }

  function handleInput(key) {
    if (activeGameInstance && typeof activeGameInstance.handleKey === 'function') {
      activeGameInstance.handleKey(key);
    }
  }

  function setMuted(muted) {
    isAudioMuted = muted;
  }

  return {
    start,
    stop,
    handleInput,
    setMuted,
    playSound,
    getActiveInstance: () => activeGameInstance
  };
})();

if (typeof window !== 'undefined') {
  window.ArcadeEngine = ArcadeEngine;
}
