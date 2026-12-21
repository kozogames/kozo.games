/* ==========================================================================
   Chrome Dinosaur — Authentic Chrome T-Rex Dino Runner Edition
   Faithful pixel-art T-Rex, Cacti, Pterodactyls, Day/Night cycle, & 8-bit SFX
   ========================================================================== */

(function () {
  'use strict';

  // Crisp 1-bit pixel sprite matrices (row strings of '#' and '.')
  // T-Rex Idle / Standing (20x22 logical pixels -> rendered at 2x scale = 40x44)
  const DINO_SPRITES = {
    idle: [
      '..........########..',
      '.........##.#######.',
      '.........##########.',
      '.........##########.',
      '.........##########.',
      '.........#####......',
      '.........########...',
      '#.......######......',
      '#......########.....',
      '##....##########....',
      '###..###########.#..',
      '################....',
      '.###############....',
      '..#############.....',
      '...###########......',
      '....#########.......',
      '.....###..##........',
      '.....##...##........',
      '.....##...##........',
      '.....###..###.......'
    ],
    blink: [
      '..........########..',
      '.........##########.',
      '.........##########.',
      '.........##########.',
      '.........##########.',
      '.........#####......',
      '.........########...',
      '#.......######......',
      '#......########.....',
      '##....##########....',
      '###..###########.#..',
      '################....',
      '.###############....',
      '..#############.....',
      '...###########......',
      '....#########.......',
      '.....###..##........',
      '.....##...##........',
      '.....##...##........',
      '.....###..###.......'
    ],
    run1: [
      '..........########..',
      '.........##.#######.',
      '.........##########.',
      '.........##########.',
      '.........##########.',
      '.........#####......',
      '.........########...',
      '#.......######......',
      '#......########.....',
      '##....##########....',
      '###..###########.#..',
      '################....',
      '.###############....',
      '..#############.....',
      '...###########......',
      '....#########.......',
      '.....###..##........',
      '.....##....###......',
      '.....###............',
      '....................'
    ],
    run2: [
      '..........########..',
      '.........##.#######.',
      '.........##########.',
      '.........##########.',
      '.........##########.',
      '.........#####......',
      '.........########...',
      '#.......######......',
      '#......########.....',
      '##....##########....',
      '###..###########.#..',
      '################....',
      '.###############....',
      '..#############.....',
      '...###########......',
      '....#########.......',
      '.....###..##........',
      '......###.##........',
      '..........###.......',
      '....................'
    ],
    crash: [
      '..........########..',
      '.........##...#####.',
      '.........##.#.#####.',
      '.........##...#####.',
      '.........##########.',
      '.........#####......',
      '.........########...',
      '#.......######......',
      '#......########.....',
      '##....##########....',
      '###..###########.#..',
      '################....',
      '.###############....',
      '..#############.....',
      '...###########......',
      '....#########.......',
      '.....###..##........',
      '.....##...##........',
      '.....##...##........',
      '.....###..###.......'
    ],
    // Low wide crouching T-Rex (26x13 logical pixels -> 52x26)
    duck1: [
      '................########..',
      '#..............##.#######.',
      '##.....##################.',
      '####..###################.',
      '#########################.',
      '.##################.......',
      '..#################.##....',
      '...##############.........',
      '....######..###...........',
      '.....###.....##...........',
      '.....##.......###.........',
      '.....###..................',
      '..........................'
    ],
    duck2: [
      '................########..',
      '#..............##.#######.',
      '##.....##################.',
      '####..###################.',
      '#########################.',
      '.##################.......',
      '..#################.##....',
      '...##############.........',
      '....######..###...........',
      '.....####...##............',
      '........##..###...........',
      '........###...............',
      '..........................'
    ]
  };

  // Flying Pterodactyl (21x16 logical pixels -> 42x32)
  const PTERO_SPRITES = {
    flapDown: [
      '.....##..............',
      '....####.............',
      '...######............',
      '..########...........',
      '##########..###......',
      '....#############....',
      '......##############.',
      '.......############..',
      '........######.......',
      '........#####........',
      '........####.........',
      '.........###.........',
      '.........##..........',
      '..........#..........'
    ],
    flapUp: [
      '.........##..........',
      '........###..........',
      '........####.........',
      '........#####........',
      '.....##..####........',
      '....##########.......',
      '...##############....',
      '..#################..',
      '##########..#########',
      '....#############....',
      '......##########.....',
      '.....................',
      '.....................',
      '.....................'
    ]
  };

  // Single cactus pixel templates (scaled 2x)
  const CACTUS_SMALL = [
    '..##.....',
    '..##.....',
    '#.##.....',
    '#.##...#.',
    '#.##..##.',
    '####..##.',
    '.###..##.',
    '..##.###.',
    '..#####..',
    '..####...',
    '..##.....',
    '..##.....',
    '..##.....',
    '..##.....',
    '..##.....',
    '..##.....'
  ];

  const CACTUS_LARGE = [
    '....###.....',
    '....###.....',
    '....###.....',
    '.##.###.....',
    '.##.###..##.',
    '.##.###..##.',
    '.##.###..##.',
    '.##.###..##.',
    '.######..##.',
    '..#####.###.',
    '....#######.',
    '....######..',
    '....###.....',
    '....###.....',
    '....###.....',
    '....###.....',
    '....###.....',
    '....###.....',
    '....###.....',
    '....###.....',
    '....###.....',
    '....###.....'
  ];

  const CLOUD_SPRITE = [
    '........######..............',
    '.......########.............',
    '......###########...........',
    '...##################.......',
    '..#####################.....',
    '.########################...',
    '############################'
  ];

  function drawMatrix(ctx, matrix, x, y, px, color) {
    ctx.fillStyle = color;
    for (let r = 0; r < matrix.length; r++) {
      const row = matrix[r];
      let runStart = -1;
      for (let c = 0; c <= row.length; c++) {
        const on = c < row.length && row[c] === '#';
        if (on && runStart === -1) {
          runStart = c;
        } else if (!on && runStart !== -1) {
          ctx.fillRect(
            Math.round(x + runStart * px),
            Math.round(y + r * px),
            (c - runStart) * px,
            px
          );
          runStart = -1;
        }
      }
    }
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function createNeonDashGame(container) {
    const gameId = 'endless-runner';
    const STORAGE_KEY = 'arcadenexus_dino_save';

    let savedHigh = 0;
    let muted = false;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.muted === 'boolean') muted = saved.muted;
      if (typeof saved.highScore === 'number') savedHigh = saved.highScore;
    } catch (_) {}

    const engineHigh = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    let highScore = Math.max(engineHigh || 0, savedHigh || 0);

    function persistSave(nextHigh) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ highScore: nextHigh, muted }));
      } catch (_) {}
    }

    // Retro 8-bit Web Audio synthesizer (Chrome Dino Jump, 100-pt Milestone, Crash)
    let audioCtx = null;
    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playSfx(type) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      if (type === 'jump') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.075);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.095);
      } else if (type === 'milestone') {
        // Classic Chrome Dino 100-pt two-tone chime: B5 -> E6
        const notes = [
          { freq: 987.77, start: 0, dur: 0.075 },
          { freq: 1318.51, start: 0.08, dur: 0.22 }
        ];
        notes.forEach((n) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(n.freq, now + n.start);
          gain.gain.setValueAtTime(0.055, now + n.start);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
          osc.connect(gain).connect(ac.destination);
          osc.start(now + n.start);
          osc.stop(now + n.start + n.dur + 0.01);
        });
      } else if (type === 'crash') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(165, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.21);
      }
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">🦖 Chrome Dinosaur</span></div>
          <div class="hud-item"><span class="hud-label">SPEED</span><span class="hud-val text-cyan" id="nd-speed">1.0x</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-val text-amber" id="nd-score">00000</span></div>
          <div class="hud-item"><span class="hud-label">HI</span><span class="hud-val" id="nd-best">${String(highScore).padStart(5, '0')}</span></div>
          <div class="hud-item" style="display:flex;gap:8px;align-items:center;">
            <button class="hud-restart-btn" id="nd-mute" title="Toggle Sound">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="nd-restart" title="Restart">↻ Restart</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="nd-viewport" style="position:relative;flex-direction:column;gap:8px;"></div>
      </div>
    `;

    const viewport = container.querySelector('#nd-viewport');
    const speedEl = container.querySelector('#nd-speed');
    const scoreEl = container.querySelector('#nd-score');
    const bestEl = container.querySelector('#nd-best');
    const muteBtn = container.querySelector('#nd-mute');
    const restartBtn = container.querySelector('#nd-restart');

    const W = 680;
    const H = 260;
    const GROUND_Y = 212;
    const PX = 2;

    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.display = 'block';
    canvas.style.borderRadius = '10px';
    canvas.style.border = '1px solid rgba(148,163,184,0.28)';
    canvas.style.imageRendering = 'pixelated';
    canvas.style.touchAction = 'none';
    canvas.style.userSelect = 'none';
    viewport.appendChild(canvas);
    if (window.kozoFitBox) window.kozoFitBox(canvas, viewport, W, H, { padX: 8, padY: 8, reserveBottom: 56 });

    // Subtle mobile / mouse quick-action bar underneath canvas (>=48px touch targets)
    const touchBar = document.createElement('div');
    touchBar.style.cssText = 'display:flex;gap:12px;align-items:center;justify-content:center;font-size:12px;color:#94a3b8;touch-action:none;';
    touchBar.innerHTML = `
      <button type="button" id="nd-btn-jump" style="min-width:110px;min-height:48px;padding:8px 16px;border-radius:10px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.82);color:#e2e8f0;font-weight:700;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;">▲ Jump (Space / ↑)</button>
      <button type="button" id="nd-btn-duck" style="min-width:110px;min-height:48px;padding:8px 16px;border-radius:10px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.82);color:#e2e8f0;font-weight:700;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;">▼ Duck (↓)</button>
    `;
    viewport.appendChild(touchBar);

    const btnJump = touchBar.querySelector('#nd-btn-jump');
    const btnDuck = touchBar.querySelector('#nd-btn-duck');

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Chrome Dino Game State
    const BASE_SPEED = 240; // Calm slow start (~4.0 px per 60fps frame)
    const MAX_SPEED = 920;  // Blistering late-game top speed (~3.8x)

    let phase = 'idle'; // 'idle' | 'playing' | 'gameover'
    let speed = BASE_SPEED;
    let playElapsed = 0;
    let distance = 0;
    let score = 0;
    let lastMilestone = 0;
    let milestoneFlashTimer = 0;
    let milestoneDisplayScore = 0;

    let horizonWidth = 96; // Classic Chrome Dino ground roll-out on first jump
    let groundBumps = [];
    let clouds = [];
    let stars = [];
    let obstacles = [];
    let nextSpawnDist = 260;

    // Day/Night cycle (toggles every 700 pts, lasts 250 pts)
    let nightBlend = 0;
    let moonPhase = 0;
    let lastNightState = false;
    let moonX = W - 110;

    // Dino state
    const DINO_X = 52;
    const STAND_H = 20 * PX; // 40
    const STAND_W = 20 * PX; // 40
    const DUCK_H = 13 * PX;  // 26
    const DUCK_W = 26 * PX;  // 52

    let dino = {
      x: DINO_X,
      y: GROUND_Y - STAND_H,
      vy: 0,
      onGround: true,
      ducking: false,
      jumpHeld: false,
      speedDrop: false,
      animTimer: 0,
      animFrame: 0,
      blinkTimer: 1.8
    };

    let gameOverAt = 0;
    let animId = 0;
    let lastTime = performance.now();

    function seedEnvironment() {
      groundBumps = [];
      for (let x = 0; x < W + 160; x += 18 + Math.random() * 28) {
        groundBumps.push({
          x,
          w: Math.random() < 0.35 ? 6 : 2,
          h: Math.random() < 0.2 ? 3 : 2,
          dy: Math.random() < 0.5 ? 4 : 8,
          isRidge: Math.random() < 0.14
        });
      }

      clouds = [];
      for (let i = 0; i < 4; i++) {
        clouds.push({
          x: 110 + i * 175 + Math.random() * 55,
          y: 34 + Math.random() * 68,
          speedMul: 0.16 + Math.random() * 0.08
        });
      }

      stars = [];
      for (let i = 0; i < 18; i++) {
        stars.push({
          x: 20 + Math.random() * (W - 40),
          y: 20 + Math.random() * 105,
          phase: Math.random() * Math.PI * 2,
          size: Math.random() < 0.3 ? 3 : 2
        });
      }
    }

    function resetRun(autoStart) {
      speed = BASE_SPEED;
      playElapsed = 0;
      distance = 0;
      score = 0;
      lastMilestone = 0;
      milestoneFlashTimer = 0;
      nightBlend = 0;
      lastNightState = false;
      moonX = W - 110;
      obstacles = [];
      nextSpawnDist = 290;

      dino = {
        x: DINO_X,
        y: GROUND_Y - STAND_H,
        vy: 0,
        onGround: true,
        ducking: false,
        jumpHeld: false,
        speedDrop: false,
        animTimer: 0,
        animFrame: 0,
        blinkTimer: 1.6
      };

      if (autoStart) {
        phase = 'playing';
        horizonWidth = W;
      } else {
        phase = 'idle';
        horizonWidth = 96;
      }

      seedEnvironment();
      syncHud();
    }

    function syncHud() {
      if (scoreEl) scoreEl.textContent = String(score).padStart(5, '0');
      if (bestEl) bestEl.textContent = String(highScore).padStart(5, '0');
      if (speedEl) speedEl.textContent = (speed / BASE_SPEED).toFixed(1) + 'x';
    }

    function commitHighScore() {
      if (score > highScore) {
        highScore = score;
        persistSave(highScore);
        if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
          window.StorageModule.saveHighScore(gameId, highScore);
        }
        syncHud();
      }
    }

    function startJump() {
      getAudio();
      if (phase === 'gameover') {
        if (performance.now() - gameOverAt >= 320) {
          resetRun(true);
          doJump();
        }
        return;
      }
      if (phase === 'idle') {
        phase = 'playing';
      }
      doJump();
    }

    function doJump() {
      if (dino.onGround && !dino.ducking) {
        dino.vy = -650; // Crisp Chrome Dino arc
        dino.onGround = false;
        dino.jumpHeld = true;
        dino.speedDrop = false;
        playSfx('jump');
      }
    }

    function releaseJump() {
      dino.jumpHeld = false;
      // Variable jump height: releasing early caps upward motion for quick low hops
      if (!dino.onGround && dino.vy < -275) {
        dino.vy = -275;
      }
    }

    function setDuck(active) {
      if (phase === 'gameover') return;
      if (active && phase === 'idle') return;
      dino.ducking = active;
      if (active && !dino.onGround) {
        dino.speedDrop = true;
      }
    }

    function spawnObstacle() {
      const canFly = score >= 260;
      const roll = Math.random();

      if (canFly && roll < 0.24) {
        // Flying Pterodactyl at 3 classic Chrome Dino heights:
        // Low (jump over), Mid (jump over or duck under), High (duck or run under)
        const heights = [GROUND_Y - 34, GROUND_Y - 58, GROUND_Y - 82];
        const py = heights[Math.floor(Math.random() * heights.length)];
        const pteroSpeedOffset = (Math.random() - 0.5) * 65;
        obstacles.push({
          type: 'ptero',
          x: W + 30,
          y: py,
          w: 21 * PX,
          h: 14 * PX,
          speedOffset: pteroSpeedOffset,
          flapTimer: 0,
          flapFrame: 0
        });
      } else {
        // Cactus cluster (1, 2, or 3 adjacent cacti)
        const large = score >= 80 && Math.random() < 0.45;
        const maxCount = score < 120 ? 2 : 3;
        const count = 1 + Math.floor(Math.random() * maxCount);
        const tpl = large ? CACTUS_LARGE : CACTUS_SMALL;
        const unitW = tpl[0].length * PX;
        const unitH = tpl.length * PX;
        const overlap = large ? 4 : 3;
        const totalW = unitW * count - overlap * (count - 1);

        obstacles.push({
          type: 'cactus',
          large,
          count,
          overlap,
          unitW,
          x: W + 30,
          y: GROUND_Y - unitH + 2,
          w: totalW,
          h: unitH,
          speedOffset: 0
        });
      }

      // Dynamic spacing scales cleanly with speed so every gap remains fair & jumpable
      const minGap = 205 + (speed - BASE_SPEED) * 0.42;
      const randExtra = 125 + Math.random() * 175;
      nextSpawnDist = minGap + randExtra;
    }

    function boxesOverlap(a, b) {
      return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
      );
    }

    function getDinoHitboxes() {
      if (dino.ducking && dino.onGround) {
        return [
          { x: dino.x + 6, y: dino.y + 4, w: DUCK_W - 14, h: DUCK_H - 6 }
        ];
      }
      // Two inner boxes (head + body/legs) matching Chrome Dino's fair hitboxes
      return [
        { x: dino.x + 20, y: dino.y + 2, w: 16, h: 14 },
        { x: dino.x + 6, y: dino.y + 15, w: 22, h: STAND_H - 18 }
      ];
    }

    function getObstacleHitboxes(o) {
      if (o.type === 'ptero') {
        return [
          { x: o.x + 6, y: o.y + 7, w: o.w - 14, h: o.h - 12 }
        ];
      }
      // Trim outer cactus arm pixels for fair near-misses
      return [
        { x: o.x + 5, y: o.y + 4, w: o.w - 10, h: o.h - 6 }
      ];
    }

    function update(dt) {
      if (phase === 'idle') {
        dino.blinkTimer -= dt;
        if (dino.blinkTimer <= -0.14) {
          dino.blinkTimer = 1.6 + Math.random() * 2.2;
        }
        return;
      }

      if (phase !== 'playing') return;

      // Expand horizon line smoothly on start like Chrome Dino
      if (horizonWidth < W) {
        horizonWidth = Math.min(W, horizonWidth + dt * 1500);
      }

      // Speed progression: slow start, steady mid acceleration, extreme late-game speed
      playElapsed += dt;
      const accel = playElapsed < 20 ? 5.2 : playElapsed < 55 ? 6.8 : 9.2;
      speed = Math.min(MAX_SPEED, speed + accel * dt);

      // Dino vertical physics
      if (!dino.onGround) {
        const grav = dino.speedDrop ? 4200 : 1950;
        dino.vy += grav * dt;
        dino.y += dino.vy * dt;
        const targetGroundY = GROUND_Y - (dino.ducking ? DUCK_H : STAND_H);
        if (dino.y >= targetGroundY) {
          dino.y = targetGroundY;
          dino.vy = 0;
          dino.onGround = true;
          dino.speedDrop = false;
        }
      } else {
        dino.y = GROUND_Y - (dino.ducking ? DUCK_H : STAND_H);
      }

      // Leg stride animation
      dino.animTimer += dt * (speed / BASE_SPEED);
      if (dino.animTimer >= 0.095) {
        dino.animTimer = 0;
        dino.animFrame = 1 - dino.animFrame;
      }

      // Distance & Score (authentic Chrome Dino pacing)
      const dx = speed * dt;
      distance += dx;
      score = Math.floor(distance / 15.5);

      const currentHundred = Math.floor(score / 100);
      if (currentHundred > lastMilestone && score > 0) {
        lastMilestone = currentHundred;
        milestoneDisplayScore = currentHundred * 100;
        milestoneFlashTimer = 1.15;
        playSfx('milestone');
      }

      if (milestoneFlashTimer > 0) {
        milestoneFlashTimer = Math.max(0, milestoneFlashTimer - dt);
      }

      // Day / Night cycle every 700 pts (active for 250 pts)
      const cyclePos = score % 700;
      const isNight = score >= 700 && cyclePos < 250;
      if (isNight && !lastNightState) {
        moonPhase = (moonPhase + 1) % 6;
      }
      lastNightState = isNight;
      nightBlend += ((isNight ? 1 : 0) - nightBlend) * Math.min(1, dt * 3.5);
      if (isNight) {
        moonX -= dt * 10;
        if (moonX < -30) moonX = W + 30;
      }

      // Scroll clouds
      clouds.forEach((c) => {
        c.x -= dx * c.speedMul;
        if (c.x < -70) {
          c.x = W + 30 + Math.random() * 90;
          c.y = 32 + Math.random() * 72;
        }
      });

      // Scroll ground bumps
      groundBumps.forEach((b) => {
        b.x -= dx;
        if (b.x < -20) {
          b.x = W + Math.random() * 45;
          b.dy = Math.random() < 0.5 ? 4 : 8;
        }
      });

      // Spawn & move obstacles
      nextSpawnDist -= dx;
      if (nextSpawnDist <= 0) {
        spawnObstacle();
      }

      const dinoBoxes = getDinoHitboxes();
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= (speed + o.speedOffset) * dt;
        if (o.type === 'ptero') {
          o.flapTimer += dt;
          if (o.flapTimer >= 0.16) {
            o.flapTimer = 0;
            o.flapFrame = 1 - o.flapFrame;
          }
        }

        const obsBoxes = getObstacleHitboxes(o);
        let collided = false;
        for (const db of dinoBoxes) {
          for (const ob of obsBoxes) {
            if (boxesOverlap(db, ob)) {
              collided = true;
              break;
            }
          }
          if (collided) break;
        }

        if (collided) {
          phase = 'gameover';
          dino.ducking = false;
          // Stand upright so crash pose renders clearly at feet
          if (dino.y > GROUND_Y - STAND_H) dino.y = GROUND_Y - STAND_H;
          gameOverAt = performance.now();
          playSfx('crash');
          commitHighScore();
          if (window.StorageModule) {
            window.StorageModule.recordLoss(gameId, {
              score,
              stage: Math.max(1, Math.floor(score / 100) + 1)
            });
          }
          syncHud();
          return;
        }

        if (o.x + o.w < -40) {
          obstacles.splice(i, 1);
        }
      }

      syncHud();
    }

    function render() {
      const bg = lerpColor('#f7f7f7', '#16181c', nightBlend);
      const ink = lerpColor('#535353', '#e2e8f0', nightBlend);
      const subInk = lerpColor('#9a9a9a', '#64748b', nightBlend);
      const cloudInk = lerpColor('#dcdcdc', '#282d36', nightBlend);

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Night stars & Moon
      if (nightBlend > 0.05) {
        ctx.save();
        ctx.globalAlpha = nightBlend * 0.85;
        ctx.fillStyle = '#e2e8f0';
        const tSec = performance.now() * 0.002;
        stars.forEach((s) => {
          const alpha = 0.45 + 0.55 * Math.sin(tSec + s.phase);
          ctx.globalAlpha = nightBlend * alpha;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
        });

        // Pixel crescent moon
        ctx.globalAlpha = nightBlend * 0.9;
        ctx.beginPath();
        ctx.arc(moonX, 46, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(moonX - 5 + moonPhase, 44, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Parallax clouds
      clouds.forEach((c) => {
        drawMatrix(ctx, CLOUD_SPRITE, c.x, c.y, 1.5, cloudInk);
      });

      // Desert horizon line & bumps
      ctx.fillStyle = ink;
      ctx.fillRect(0, GROUND_Y, Math.round(horizonWidth), 2);

      groundBumps.forEach((b) => {
        if (b.x > horizonWidth) return;
        if (b.isRidge) {
          ctx.fillRect(Math.round(b.x), GROUND_Y - 2, 4, 2);
          ctx.fillRect(Math.round(b.x) + 4, GROUND_Y - 3, 4, 3);
        } else {
          ctx.fillRect(Math.round(b.x), GROUND_Y + b.dy, b.w, b.h);
        }
      });

      // Obstacles (Cacti clusters & Pterodactyls)
      obstacles.forEach((o) => {
        if (o.type === 'ptero') {
          const mat = o.flapFrame === 0 ? PTERO_SPRITES.flapDown : PTERO_SPRITES.flapUp;
          drawMatrix(ctx, mat, o.x, o.y, PX, ink);
        } else {
          const tpl = o.large ? CACTUS_LARGE : CACTUS_SMALL;
          for (let c = 0; c < o.count; c++) {
            const cx = o.x + c * (o.unitW - o.overlap);
            drawMatrix(ctx, tpl, cx, o.y, PX, ink);
          }
        }
      });

      // Player T-Rex
      let dinoSprite;
      if (phase === 'gameover') {
        dinoSprite = DINO_SPRITES.crash;
      } else if (phase === 'idle') {
        dinoSprite = dino.blinkTimer < 0 ? DINO_SPRITES.blink : DINO_SPRITES.idle;
      } else if (!dino.onGround) {
        dinoSprite = DINO_SPRITES.idle;
      } else if (dino.ducking) {
        dinoSprite = dino.animFrame === 0 ? DINO_SPRITES.duck1 : DINO_SPRITES.duck2;
      } else {
        dinoSprite = dino.animFrame === 0 ? DINO_SPRITES.run1 : DINO_SPRITES.run2;
      }
      drawMatrix(ctx, dinoSprite, dino.x, dino.y, PX, ink);

      // In-Canvas Classic Monospace "HI 00000  00000" Scoreboard
      ctx.font = 'bold 16px "Courier New", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';

      let showScore = true;
      let shownNum = score;
      if (milestoneFlashTimer > 0) {
        shownNum = milestoneDisplayScore;
        showScore = Math.floor(milestoneFlashTimer * 6) % 2 === 0;
      }

      if (highScore > 0) {
        ctx.fillStyle = subInk;
        ctx.fillText(`HI ${String(highScore).padStart(5, '0')}`, W - 90, 14);
      }
      if (showScore) {
        ctx.fillStyle = ink;
        ctx.fillText(String(shownNum).padStart(5, '0'), W - 18, 14);
      }

      // Idle Prompt
      if (phase === 'idle') {
        ctx.textAlign = 'center';
        ctx.fillStyle = subInk;
        ctx.font = 'bold 13px "Courier New", Consolas, monospace';
        ctx.fillText('PRESS SPACE OR TAP TO JUMP', W / 2, 108);
      }

      // Classic Chrome Dino Game Over Overlay (in-canvas, clean pixel button)
      if (phase === 'gameover') {
        ctx.textAlign = 'center';
        ctx.fillStyle = ink;
        ctx.font = 'bold 20px "Courier New", Consolas, monospace';
        ctx.fillText('G A M E   O V E R', W / 2, 82);

        // Classic square rounded restart button
        const bx = W / 2 - 19;
        const by = 114;
        ctx.fillStyle = ink;
        ctx.fillRect(bx, by, 38, 34);
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(W / 2, by + 17, 9, 0.35 * Math.PI, 1.95 * Math.PI);
        ctx.lineWidth = 3;
        ctx.strokeStyle = bg;
        ctx.stroke();
        // Arrow head
        ctx.beginPath();
        ctx.moveTo(W / 2 + 12, by + 14);
        ctx.lineTo(W / 2 + 5, by + 13);
        ctx.lineTo(W / 2 + 9, by + 19);
        ctx.closePath();
        ctx.fill();
      }
    }

    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      update(dt);
      render();
      animId = requestAnimationFrame(loop);
    }

    // Input handlers
    let swipeStartY = null;

    function onCanvasPointerDown(e) {
      e.preventDefault();
      swipeStartY = e.clientY;
      startJump();
    }

    function onCanvasPointerMove(e) {
      if (swipeStartY !== null && e.clientY - swipeStartY > 26) {
        setDuck(true);
      }
    }

    function onCanvasPointerUp() {
      swipeStartY = null;
      releaseJump();
      setDuck(false);
    }

    function handleKey(k) {
      const key = String(k || '').toLowerCase();
      if (key === ' ' || key === 'arrowup' || key === 'w' || key === 'enter') {
        startJump();
      } else if (key === 'arrowdown' || key === 's') {
        setDuck(true);
      }
    }

    function onWindowKeyUp(e) {
      const key = String(e.key || '').toLowerCase();
      if (key === ' ' || key === 'arrowup' || key === 'w') {
        releaseJump();
      } else if (key === 'arrowdown' || key === 's') {
        setDuck(false);
      }
    }

    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    window.addEventListener('pointermove', onCanvasPointerMove);
    window.addEventListener('pointerup', onCanvasPointerUp);
    window.addEventListener('keyup', onWindowKeyUp);

    if (btnJump) {
      btnJump.addEventListener('pointerdown', (e) => { e.preventDefault(); btnJump.blur(); startJump(); });
      btnJump.addEventListener('pointerup', releaseJump);
      btnJump.addEventListener('pointerleave', releaseJump);
    }
    if (btnDuck) {
      btnDuck.addEventListener('pointerdown', (e) => { e.preventDefault(); btnDuck.blur(); getAudio(); setDuck(true); });
      btnDuck.addEventListener('pointerup', () => setDuck(false));
      btnDuck.addEventListener('pointerleave', () => setDuck(false));
    }

    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        muted = !muted;
        muteBtn.textContent = muted ? '🔇' : '🔊';
        persistSave(highScore);
        if (!muted) playSfx('jump');
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        restartBtn.blur();
        getAudio();
        resetRun(true);
      };
    }

    resetRun(false);
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey,
      destroy: () => {
        cancelAnimationFrame(animId);
        canvas.removeEventListener('pointerdown', onCanvasPointerDown);
        window.removeEventListener('pointermove', onCanvasPointerMove);
        window.removeEventListener('pointerup', onCanvasPointerUp);
        window.removeEventListener('keyup', onWindowKeyUp);
        if (audioCtx && typeof audioCtx.close === 'function') {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      }
    };
  }

  window.NeonDashGame = {
    create: createNeonDashGame
  };
})();
