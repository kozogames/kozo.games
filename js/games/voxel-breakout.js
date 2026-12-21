/* ==========================================================================
   Voxel Breakout — Faceted Crystal Edition
   Features:
   - Rectangular gemstone crystal bricks with beveled prism facets, glints & shatter shards
   - 3 Hearts (❤️❤️❤️) — losing all active balls deducts 1 heart; paddle catch-launch
   - Multi-Ball Crystals appear starting from Stage 2+ (never Stage 1), spawning extra balls
   - +20 Gold Coins awarded at the end of every cleared stage (saved persistently)
   - Accurate circle-AABB collision, smooth mouse/touch/keyboard paddle, & crystal Web Audio SFX
   ========================================================================== */

(function () {
  'use strict';

  const CRYSTAL_THEMES = [
    { name: 'Ruby',     top: '#fda4af', left: '#fb7185', center: '#e11d48', right: '#be123c', bottom: '#881337', edge: '#ffe4e6', glow: '#f43f5e' },
    { name: 'Topaz',    top: '#fde68a', left: '#fbbf24', center: '#d97706', right: '#b45309', bottom: '#78350f', edge: '#fef3c7', glow: '#f59e0b' },
    { name: 'Emerald',  top: '#a7f3d0', left: '#34d399', center: '#059669', right: '#047857', bottom: '#064e3b', edge: '#d1fae5', glow: '#10b981' },
    { name: 'Sapphire', top: '#bae6fd', left: '#38bdf8', center: '#0284c7', right: '#0369a1', bottom: '#0c4a6e', edge: '#e0f2fe', glow: '#0ea5e9' },
    { name: 'Amethyst', top: '#e9d5ff', left: '#c084fc', center: '#9333ea', right: '#7e22ce', bottom: '#4c1d95', edge: '#f3e8ff', glow: '#a855f7' },
    { name: 'Diamond',  top: '#cffafe', left: '#67e8f9', center: '#06b6d4', right: '#0e7490', bottom: '#164e63', edge: '#ecfeff', glow: '#22d3ee' }
  ];

  const MULTIBALL_THEME = {
    name: 'Prism',
    top: '#fef08a', left: '#f472b6', center: '#eab308', right: '#a855f7', bottom: '#7e22ce', edge: '#ffffff', glow: '#fde047'
  };

  function createVoxelBreakoutGame(container) {
    const gameId = 'brick-breaker';
    const STORAGE_KEY = 'arcadenexus_breakout_save';

    let savedHigh = 0;
    let totalCoins = 0;
    let completedStages = 0;
    let muted = false;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.highScore === 'number') savedHigh = saved.highScore;
      if (typeof saved.coins === 'number') totalCoins = Math.max(0, Math.round(saved.coins));
      if (typeof saved.completedStages === 'number') completedStages = Math.max(0, Math.round(saved.completedStages));
      if (typeof saved.muted === 'boolean') muted = saved.muted;
    } catch (_) {}

    if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
      const initProg = window.StorageModule.getGameProgress(gameId);
      totalCoins = Math.max(totalCoins, initProg.coins || 0);
    }

    const engineHigh = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    let highScore = Math.max(engineHigh || 0, savedHigh || 0);

    function persistSave(syncProgress = false) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          highScore,
          coins: totalCoins,
          completedStages,
          muted
        }));
      } catch (_) {}
      if (syncProgress && window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins: totalCoins,
          highScore,
          hearts
        });
      }
    }

    // Web Audio Crystalline Synthesizer
    let audioCtx = null;
    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playCrystalSfx(type, combo = 0) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      if (type === 'crystal') {
        // Glassy bell harmonic ping rising slightly with combo
        const freq = 760 * Math.pow(1.045, Math.min(combo, 12));
        [freq, freq * 1.5].forEach((f, idx) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 1.06, now + 0.08);
          gain.gain.setValueAtTime(idx === 0 ? 0.08 : 0.045, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
          osc.connect(gain).connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.15);
        });
      } else if (type === 'crack') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.07);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.085);
      } else if (type === 'multiball') {
        [659.25, 880, 1174.66, 1567.98].forEach((f, idx) => {
          const t = now + idx * 0.045;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          osc.connect(gain).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.23);
        });
      } else if (type === 'paddle') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(310, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.065);
      } else if (type === 'wall') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(210, now);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'heartLost') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.28);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.31);
      } else if (type === 'stageClear') {
        // Fanfare + celebratory coin cascade
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
          const t = now + idx * 0.075;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.09, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          osc.connect(gain).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.3);
        });
      }
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" style="flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">💎 Voxel Breakout</span></div>
          <div class="hud-item"><span class="hud-label">STAGE</span><span class="hud-val text-cyan" id="vb-stage">1</span></div>
          <div class="hud-item"><span class="hud-label">COINS</span><span class="hud-val text-amber" id="vb-coins">🪙 ${totalCoins}</span></div>
          <div class="hud-item"><span class="hud-label">HEARTS</span><span class="hud-val" id="vb-hearts">❤️❤️❤️</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-val text-amber" id="vb-score">0</span></div>
          <div class="hud-item"><span class="hud-label">BEST</span><span class="hud-val" id="vb-best">${highScore}</span></div>
          <div class="hud-item" style="display:flex;gap:8px;align-items:center;">
            <button class="hud-restart-btn" id="vb-mute" title="Toggle Sound">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="vb-restart" title="Restart">↻ Restart</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="vb-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#vb-viewport');
    const stageEl = container.querySelector('#vb-stage');
    const heartsEl = container.querySelector('#vb-hearts');
    const coinsEl = container.querySelector('#vb-coins');
    const scoreEl = container.querySelector('#vb-score');
    const bestEl = container.querySelector('#vb-best');
    const muteBtn = container.querySelector('#vb-mute');
    const restartBtn = container.querySelector('#vb-restart');

    const W = 560;
    const H = 460;
    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.display = 'block';
    canvas.style.borderRadius = '12px';
    canvas.style.border = '1px solid rgba(56, 189, 248, 0.25)';
    canvas.style.touchAction = 'none';
    canvas.style.userSelect = 'none';
    viewport.appendChild(canvas);
    if (window.kozoFitBox) window.kozoFitBox(canvas, viewport, W, H, { padX: 8, padY: 8 });

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Game State
    const PADDLE_Y = H - 30;
    const PADDLE_H = 13;
    const MAX_BALLS = 8;

    let level = 1;
    let hearts = 3;
    let score = 0;
    let roundCoins = 0;
    let combo = 0;
    let stageClearTimer = 0;
    let waitingInterstitial = false;
    let isGameOver = false;
    let flashRedTimer = 0;

    let paddle = { x: W * 0.5 - 48, w: 96, h: PADDLE_H };
    let balls = [];
    let bricks = [];
    let particles = [];
    let popups = [];
    let stars = [];

    const keysHeld = { left: false, right: false };
    let animId = 0;
    let lastTime = performance.now();

    function seedStars() {
      stars = [];
      for (let i = 0; i < 48; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 0.7 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          spd: 1 + Math.random() * 2
        });
      }
    }

    function syncHud() {
      if (stageEl) stageEl.textContent = String(level);
      if (heartsEl) {
        let str = '';
        for (let i = 0; i < 3; i++) str += i < hearts ? '❤️' : '🖤';
        heartsEl.textContent = str;
      }
      if (coinsEl) coinsEl.textContent = `🪙 ${totalCoins}`;
      if (scoreEl) scoreEl.textContent = String(score);
      if (bestEl) bestEl.textContent = String(highScore);
    }

    function spawnPaddleBall() {
      const baseSpeed = Math.min(470, 295 + (level - 1) * 26);
      balls = [
        {
          x: paddle.x + paddle.w * 0.5,
          y: PADDLE_Y - 8,
          vx: baseSpeed * 0.36 * (Math.random() < 0.5 ? 1 : -1),
          vy: -baseSpeed * 0.93,
          r: 7,
          speed: baseSpeed,
          attached: true,
          trail: []
        }
      ];
    }

    function buildStage(stg) {
      level = stg;
      stageClearTimer = 0;
      combo = 0;
      bricks = [];
      particles = [];
      popups = [];

      const rows = Math.min(7, 4 + Math.floor((stg - 1) / 1));
      const cols = 8;
      const marginX = 28;
      const gap = 7;
      const bw = Math.floor((W - marginX * 2 - gap * (cols - 1)) / cols);
      const bh = 22;
      const startY = 48;

      // Pattern variations per stage (always rectangular crystals, varied formations)
      const candidates = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let include = true;
          if (stg % 4 === 2 && (r === 1 || r === 3) && (c === 0 || c === cols - 1)) include = false;
          if (stg % 4 === 3 && (r + c) % 2 === 1 && r === rows - 1) include = false;
          if (stg % 4 === 0 && Math.abs(c - 3.5) < 0.6 && r < 2) include = false;
          if (!include) continue;

          const themeIdx = (r + stg - 1) % CRYSTAL_THEMES.length;
          // Higher stages introduce tougher 2-HP armored crystals in top rows
          const hp = stg >= 3 && r < Math.min(2, stg - 2) && (c + r) % 3 === 0 ? 2 : 1;

          const brick = {
            x: marginX + c * (bw + gap),
            y: startY + r * (bh + gap),
            w: bw,
            h: bh,
            theme: CRYSTAL_THEMES[themeIdx],
            hp,
            maxHp: hp,
            kind: 'normal',
            alive: true,
            shimmerOffset: (r * 0.4 + c * 0.25)
          };
          bricks.push(brick);
          candidates.push(brick);
        }
      }

      // Stage 2+ ONLY (NOT Stage 1): turn 2–4 inner crystals into Multi-Ball Crystals!
      if (stg >= 2 && candidates.length >= 6) {
        const multiCount = Math.min(4, 1 + Math.floor(stg * 0.7));
        // Shuffle candidates deterministically-ish with Math.random
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }
        for (let m = 0; m < multiCount; m++) {
          const target = candidates[m];
          target.kind = 'multiball';
          target.theme = MULTIBALL_THEME;
          target.hp = 1;
          target.maxHp = 1;
        }
      }

      paddle.w = Math.max(76, 102 - (stg - 1) * 3);
      paddle.x = Math.min(W - paddle.w - 8, Math.max(8, paddle.x));
      spawnPaddleBall();
      syncHud();
    }

    function resetFullGame() {
      const prevOverlay = viewport.querySelector('#vb-gameover-overlay');
      if (prevOverlay) prevOverlay.remove();
      hearts = 3;
      score = 0;
      roundCoins = 0;
      stageClearTimer = 0;
      waitingInterstitial = false;
      isGameOver = false;
      flashRedTimer = 0;
      paddle.x = W * 0.5 - 50;
      buildStage(1);
    }

    function launchAttachedBalls() {
      getAudio();
      if (isGameOver || waitingInterstitial) return;
      if (stageClearTimer > 0) return;
      let launched = false;
      balls.forEach((b) => {
        if (b.attached) {
          b.attached = false;
          launched = true;
        }
      });
      if (launched) playCrystalSfx('paddle');
    }

    function shatterCrystal(brick, count = 14) {
      const cx = brick.x + brick.w * 0.5;
      const cy = brick.y + brick.h * 0.5;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 190;
        particles.push({
          x: cx + (Math.random() - 0.5) * brick.w * 0.6,
          y: cy + (Math.random() - 0.5) * brick.h * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          size: 3 + Math.random() * 4.5,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
          color: i % 3 === 0 ? brick.theme.edge : brick.theme.left,
          alpha: 1,
          life: 0.45 + Math.random() * 0.35
        });
      }
    }

    function spawnExtraBallsFrom(brick, sourceBall) {
      const room = MAX_BALLS - balls.length;
      if (room <= 0) return 0;
      const toAdd = Math.min(2, room);
      const cx = brick.x + brick.w * 0.5;
      const cy = brick.y + brick.h * 0.5;
      const spd = sourceBall.speed;
      const angles = [-0.65, 0.65];

      for (let i = 0; i < toAdd; i++) {
        const ang = -Math.PI * 0.5 + angles[i % angles.length] + (Math.random() - 0.5) * 0.2;
        balls.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 7,
          speed: spd,
          attached: false,
          trail: []
        });
      }
      return toAdd;
    }

    function addScore(pts) {
      score += pts;
      if (score > highScore) {
        highScore = score;
        if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
          window.StorageModule.saveHighScore(gameId, highScore);
        }
        persistSave();
      }
    }

    function update(dt) {
      if (flashRedTimer > 0) flashRedTimer = Math.max(0, flashRedTimer - dt);

      // Update particles & popups even during stage clear transition
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += 380 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        p.life -= dt;
        p.alpha = Math.max(0, p.life * 1.4);
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.y -= 36 * dt;
        pop.t += dt;
        if (pop.t >= 1.15) popups.splice(i, 1);
      }

      if (isGameOver || waitingInterstitial) return;

      if (stageClearTimer > 0) {
        stageClearTimer -= dt;
        if (stageClearTimer <= 0) {
          if (completedStages > 0 && completedStages % 2 === 0 && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            waitingInterstitial = true;
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'breakout_every_2_stages',
              onClose: () => {
                waitingInterstitial = false;
                buildStage(level + 1);
              }
            });
          } else {
            buildStage(level + 1);
          }
        }
        return;
      }

      // Keyboard smooth paddle glide
      const keySpeed = 450;
      if (keysHeld.left) paddle.x -= keySpeed * dt;
      if (keysHeld.right) paddle.x += keySpeed * dt;
      paddle.x = Math.max(6, Math.min(W - paddle.w - 6, paddle.x));

      // Update balls
      for (let bi = balls.length - 1; bi >= 0; bi--) {
        const b = balls[bi];
        if (b.attached) {
          b.x = paddle.x + paddle.w * 0.5;
          b.y = PADDLE_Y - b.r - 1;
          continue;
        }

        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 7) b.trail.shift();

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Arena walls
        if (b.x - b.r <= 0) {
          b.x = b.r;
          b.vx = Math.abs(b.vx);
          playCrystalSfx('wall');
        } else if (b.x + b.r >= W) {
          b.x = W - b.r;
          b.vx = -Math.abs(b.vx);
          playCrystalSfx('wall');
        }
        if (b.y - b.r <= 0) {
          b.y = b.r;
          b.vy = Math.abs(b.vy);
          playCrystalSfx('wall');
        }

        // Paddle collision
        if (
          b.vy > 0 &&
          b.y + b.r >= PADDLE_Y &&
          b.y - b.r <= PADDLE_Y + paddle.h &&
          b.x + b.r >= paddle.x &&
          b.x - b.r <= paddle.x + paddle.w
        ) {
          const hitNorm = Math.max(-0.92, Math.min(0.92, (b.x - (paddle.x + paddle.w * 0.5)) / (paddle.w * 0.5)));
          const bounceAngle = hitNorm * (Math.PI * 0.38); // max ~68 deg from vertical
          b.vx = Math.sin(bounceAngle) * b.speed;
          b.vy = -Math.cos(bounceAngle) * b.speed;
          b.y = PADDLE_Y - b.r - 0.5;
          combo = 0;
          playCrystalSfx('paddle');
        }

        // Crystal brick collision (accurate Circle vs AABB)
        for (let k = 0; k < bricks.length; k++) {
          const br = bricks[k];
          if (!br.alive) continue;

          const closestX = Math.max(br.x, Math.min(b.x, br.x + br.w));
          const closestY = Math.max(br.y, Math.min(b.y, br.y + br.h));
          const dx = b.x - closestX;
          const dy = b.y - closestY;
          if (dx * dx + dy * dy > b.r * b.r) continue;

          // Reflect along minimum penetration axis
          const overlapLeft = (b.x + b.r) - br.x;
          const overlapRight = (br.x + br.w) - (b.x - b.r);
          const overlapTop = (b.y + b.r) - br.y;
          const overlapBottom = (br.y + br.h) - (b.y - b.r);
          const minOverlapX = Math.min(overlapLeft, overlapRight);
          const minOverlapY = Math.min(overlapTop, overlapBottom);

          if (minOverlapX < minOverlapY) {
            b.vx = overlapLeft < overlapRight ? -Math.abs(b.vx) : Math.abs(b.vx);
          } else {
            b.vy = overlapTop < overlapBottom ? -Math.abs(b.vy) : Math.abs(b.vy);
          }
          // Ensure non-flat bounce so ball never traps horizontally
          if (Math.abs(b.vy) < b.speed * 0.24) {
            const signY = b.vy >= 0 ? 1 : -1;
            b.vy = signY * b.speed * 0.26;
            const rem = Math.sqrt(Math.max(1, b.speed * b.speed - b.vy * b.vy));
            b.vx = (b.vx >= 0 ? 1 : -1) * rem;
          }

          br.hp -= 1;
          combo += 1;

          if (br.hp <= 0) {
            br.alive = false;
            shatterCrystal(br, br.kind === 'multiball' ? 22 : 13);
            const pts = 20 + Math.min(combo - 1, 6) * 5 + (br.maxHp > 1 ? 15 : 0);
            addScore(pts);

            if (br.kind === 'multiball') {
              const added = spawnExtraBallsFrom(br, b);
              playCrystalSfx('multiball');
              popups.push({
                x: br.x + br.w * 0.5,
                y: br.y + br.h * 0.5,
                text: added > 0 ? `+${added} BALLS!` : `+${pts}`,
                color: '#fde047',
                t: 0
              });
            } else {
              playCrystalSfx('crystal', combo);
            }
          } else {
            shatterCrystal(br, 5);
            playCrystalSfx('crack');
          }
          syncHud();
          break; // One brick per ball per step prevents tunneling
        }

        // Ball fell below arena
        if (b.y - b.r > H + 12) {
          balls.splice(bi, 1);
        }
      }

      // Only deduct a Heart when ALL active balls are lost
      if (balls.length === 0) {
        hearts -= 1;
        flashRedTimer = 0.35;
        playCrystalSfx('heartLost');
        if (hearts <= 0) {
          hearts = 0;
          isGameOver = true;
          if (score > highScore) highScore = score;
          persistSave(true);
          if (window.StorageModule) {
            window.StorageModule.recordLoss(gameId, { score, stage: level, absoluteCoins: totalCoins, hearts: 0 });
          }
          showOutOfHeartsModal();
        } else {
          if (window.StorageModule) window.StorageModule.setGameHearts(gameId, hearts, 3);
          spawnPaddleBall();
        }
        syncHud();
        return;
      }

      // Stage Clear check -> Award +15 Gold Coins (+ auto interstitial every 2 stages)!
      if (bricks.every((br) => !br.alive)) {
        totalCoins += 15;
        roundCoins += 15;
        completedStages += 1;
        addScore(150);
        persistSave(false);
        if (window.StorageModule) {
          window.StorageModule.recordWin(gameId, { score, stage: level + 1, absoluteCoins: totalCoins, hearts });
        }
        playCrystalSfx('stageClear');
        stageClearTimer = 1.65;
        syncHud();
      }
    }

    function drawCrystalBrick(b, timeSec) {
      const { x, y, w, h, theme } = b;
      const insetX = 8;
      const insetY = 5;

      ctx.save();

      // Subtle crystal outer glow
      ctx.shadowColor = theme.glow;
      ctx.shadowBlur = b.kind === 'multiball' ? 12 : 6;
      ctx.fillStyle = theme.center;
      ctx.fillRect(x, y, w, h);
      ctx.shadowBlur = 0;

      // Top trapezoid facet
      ctx.fillStyle = theme.top;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - insetX, y + insetY);
      ctx.lineTo(x + insetX, y + insetY);
      ctx.closePath();
      ctx.fill();

      // Left facet
      ctx.fillStyle = theme.left;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + insetX, y + insetY);
      ctx.lineTo(x + insetX, y + h - insetY);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();

      // Right facet
      ctx.fillStyle = theme.right;
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w - insetX, y + h - insetY);
      ctx.lineTo(x + w - insetX, y + insetY);
      ctx.closePath();
      ctx.fill();

      // Bottom dark facet
      ctx.fillStyle = theme.bottom;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + insetX, y + h - insetY);
      ctx.lineTo(x + w - insetX, y + h - insetY);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();

      // Inner crystal core plate + diagonal prism highlight
      const innerW = w - insetX * 2;
      const innerH = h - insetY * 2;
      ctx.fillStyle = theme.center;
      ctx.fillRect(x + insetX, y + insetY, innerW, innerH);

      // Diagonal sparkle gleam across crystal face
      const gleamPhase = ((timeSec * 0.9 + b.shimmerOffset) % 3.2);
      if (gleamPhase < 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        const gx = x + insetX + gleamPhase * (innerW - 8);
        ctx.beginPath();
        ctx.moveTo(gx, y + insetY);
        ctx.lineTo(gx + 7, y + insetY);
        ctx.lineTo(gx + 2, y + h - insetY);
        ctx.lineTo(gx - 5, y + h - insetY);
        ctx.closePath();
        ctx.fill();
      }

      // Sharp crystalline bevel frame
      ctx.strokeStyle = theme.edge;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      // Tough 2-HP crystal fracture lines if damaged
      if (b.maxHp > 1 && b.hp === 1) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.25, y + 2);
        ctx.lineTo(x + w * 0.48, y + h * 0.52);
        ctx.lineTo(x + w * 0.36, y + h - 2);
        ctx.moveTo(x + w * 0.48, y + h * 0.52);
        ctx.lineTo(x + w * 0.72, y + h * 0.35);
        ctx.stroke();
      }

      // Multi-Ball Prism Crystal indicator (twin glowing orbs inside crystal!)
      if (b.kind === 'multiball') {
        const pulse = 0.7 + 0.3 * Math.sin(timeSec * 6);
        const cx = x + w * 0.5;
        const cy = y + h * 0.5;
        ctx.fillStyle = `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx - 6, cy, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + 6, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function drawGoldCoin(cx, cy, r) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
      g.addColorStop(0, '#fef08a');
      g.addColorStop(0.6, '#f59e0b');
      g.addColorStop(1, '#b45309');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fde68a';
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.font = `bold ${Math.round(r * 1.25)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', cx, cy + 0.5);
      ctx.restore();
    }

    function render() {
      const timeSec = performance.now() * 0.001;

      // Deep crystal cavern backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#070b18');
      bg.addColorStop(0.55, '#0f172a');
      bg.addColorStop(1, '#131026');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle background dust stars
      stars.forEach((s) => {
        const a = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * s.spd + s.phase));
        ctx.fillStyle = `rgba(203, 213, 225, ${a.toFixed(2)})`;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      });

      // Top-of-game Canvas Overlay Bar: Current Stage (Left) & Current Player Coins (Right)
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(12, 8, 118, 26, 13);
      ctx.roundRect(W - 130, 8, 118, 26, 13);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(12, 8, 118, 26, 13);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
      ctx.beginPath();
      ctx.roundRect(W - 130, 8, 118, 26, 13);
      ctx.stroke();

      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`المرحلة ${level}`, 71, 21.5);

      drawGoldCoin(W - 110, 21, 7.5);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${totalCoins}`, W - 96, 21.5);
      ctx.restore();

      // Crystal bricks
      for (let i = 0; i < bricks.length; i++) {
        if (bricks[i].alive) drawCrystalBrick(bricks[i], timeSec);
      }

      // Crystal shatter shards
      particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.65, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.65, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Crystalline Paddle
      ctx.save();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      const pGrad = ctx.createLinearGradient(paddle.x, PADDLE_Y, paddle.x, PADDLE_Y + paddle.h);
      pGrad.addColorStop(0, '#e0f2fe');
      pGrad.addColorStop(0.35, '#38bdf8');
      pGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(paddle.x, PADDLE_Y, paddle.w, paddle.h, 6);
      ctx.fill();
      ctx.restore();

      // Energy Balls + trails
      balls.forEach((b) => {
        b.trail.forEach((pt, idx) => {
          const tAlpha = ((idx + 1) / b.trail.length) * 0.28;
          ctx.fillStyle = `rgba(125, 211, 252, ${tAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, b.r * ((idx + 2) / 9), 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.save();
        ctx.shadowColor = '#7dd3fc';
        ctx.shadowBlur = 10;
        const orb = ctx.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, b.r);
        orb.addColorStop(0, '#ffffff');
        orb.addColorStop(0.65, '#7dd3fc');
        orb.addColorStop(1, '#0284c7');
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Floating Multi-Ball / Score popups
      popups.forEach((pop) => {
        const a = pop.t < 0.7 ? 1 : Math.max(0, (1.15 - pop.t) / 0.45);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = 'center';
        ctx.font = '800 14px system-ui, sans-serif';
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      });

      // Red heart-lost flash
      if (flashRedTimer > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${(flashRedTimer * 0.65).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Prompt while ball rests on paddle
      if (!isGameOver && stageClearTimer <= 0 && balls.some((b) => b.attached)) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.86)';
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.fillText(
          level === 1
            ? 'Move Paddle & Click / Space to Launch'
            : `Stage ${level}: Break Rainbow Crystals for Extra Balls!`,
          W * 0.5,
          H - 64
        );
        ctx.restore();
      }

      // Stage Clear +20 Gold Coins Overlay
      if (stageClearTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(7, 11, 24, 0.62)';
        ctx.fillRect(0, 0, W, H);

        const cw = 300;
        const ch = 156;
        const cx = (W - cw) * 0.5;
        const cy = (H - ch) * 0.5;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cw, ch, 16);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 22px system-ui, sans-serif';
        ctx.fillText(`STAGE ${level} CLEARED!`, W * 0.5, cy + 46);

        drawGoldCoin(W * 0.5 - 66, cy + 84, 11);
        ctx.fillStyle = '#fde047';
        ctx.font = '800 18px system-ui, sans-serif';
        ctx.fillText('+15 عملة ذهبية', W * 0.5 + 18, cy + 90);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText(`Preparing Stage ${level + 1}...`, W * 0.5, cy + 126);
        ctx.restore();
      }
    }

    function reviveWithHeart() {
      const prev = viewport.querySelector('#vb-gameover-overlay');
      if (prev) prev.remove();
      hearts = 1;
      isGameOver = false;
      flashRedTimer = 0;
      persistSave(true);
      spawnPaddleBall();
      syncHud();
    }

    function showOutOfHeartsModal() {
      const prev = viewport.querySelector('#vb-gameover-overlay');
      if (prev) prev.remove();

      const overlay = document.createElement('div');
      overlay.id = 'vb-gameover-overlay';
      overlay.className = 'game-over-overlay';
      const canBuy = totalCoins >= 50;

      overlay.innerHTML = `
        <div class="game-over-card" dir="rtl" style="max-width:340px;background:linear-gradient(165deg,#0f172a,#1e293b);border:1.5px solid rgba(244,63,94,0.5);color:#f8fafc;">
          <h2 class="game-over-title" style="color:#fb7185;margin:0;">💔 انتهت القلوب!</h2>
          <div style="font-size:12px;color:#cbd5e1;">المرحلة ${level} • السكور ${score} • رصيدك <strong style="color:#fde047;">🪙 ${totalCoins}</strong></div>
          <div style="display:flex;flex-direction:column;gap:9px;width:100%;margin-top:4px;">
            <button type="button" class="stage-btn-primary restart-btn" id="vb-buy-heart-btn" ${canBuy ? '' : 'disabled'}
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;${canBuy ? 'background:linear-gradient(135deg,#f59e0b,#d97706);color:#0f172a;font-weight:800;' : 'background:#334155;color:#94a3b8;opacity:0.55;cursor:not-allowed;'}">
              ❤️ شراء قلب جديد (50 🪙)
            </button>
            <button type="button" class="stage-btn-secondary restart-btn" id="vb-ad-heart-btn"
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#ffffff;font-weight:800;">
              🎬 شاهد إعلاناً للحصول على قلب جديد
            </button>
            <button type="button" class="stage-btn-secondary restart-btn" id="vb-restart-loss-btn"
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;background:#334155;color:#f8fafc;border:1px solid rgba(148,163,184,0.45);font-weight:700;">
              ↻ إعادة اللعب
            </button>
          </div>
          <div id="vb-ad-status" style="display:none;font-size:11px;color:#fca5a5;margin-top:4px;"></div>
        </div>
      `;
      viewport.appendChild(overlay);

      const statusEl = overlay.querySelector('#vb-ad-status');
      const buyBtn = overlay.querySelector('#vb-buy-heart-btn');
      const adBtn = overlay.querySelector('#vb-ad-heart-btn');
      const retryBtn = overlay.querySelector('#vb-restart-loss-btn');

      if (buyBtn) {
        buyBtn.onclick = () => {
          if (totalCoins < 50) return;
          totalCoins -= 50;
          reviveWithHeart();
        };
      }

      if (adBtn) {
        adBtn.onclick = () => {
          const onUnavail = () => {
            if (window.ArcadeRetention && typeof window.ArcadeRetention.notifyAdUnavailable === 'function') {
              window.ArcadeRetention.notifyAdUnavailable(statusEl);
            } else if (statusEl) {
              statusEl.textContent = 'بانتظار ربط مزوّد الإعلانات (Ad SDK Hook Ready)';
              statusEl.style.display = 'block';
            }
          };
          if (!window.ArcadeAds) return onUnavail();
          window.ArcadeAds.showRewarded({
            gameId,
            placement: 'breakout_buy_heart',
            rewardType: 'extra_life',
            amount: 1,
            onReward: reviveWithHeart,
            onUnavailable: onUnavail
          });
        };
      }

      if (retryBtn) {
        retryBtn.onclick = () => resetFullGame();
      }
    }

    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.045);
      lastTime = now;
      update(dt);
      render();
      animId = requestAnimationFrame(loop);
    }

    function movePaddleToClientX(clientX) {
      const rect = canvas.getBoundingClientRect();
      const canvasX = ((clientX - rect.left) / (rect.width || 1)) * W;
      paddle.x = Math.max(6, Math.min(W - paddle.w - 6, canvasX - paddle.w * 0.5));
    }

    function onPointerMove(e) {
      movePaddleToClientX(e.clientX);
    }

    function onPointerDown(e) {
      e.preventDefault();
      movePaddleToClientX(e.clientX);
      launchAttachedBalls();
    }

    function handleKey(k) {
      const key = String(k || '').toLowerCase();
      if (key === 'arrowleft' || key === 'a') {
        paddle.x = Math.max(6, paddle.x - 16);
      } else if (key === 'arrowright' || key === 'd') {
        paddle.x = Math.min(W - paddle.w - 6, paddle.x + 16);
      } else if (key === ' ' || key === 'arrowup' || key === 'w' || key === 'enter') {
        launchAttachedBalls();
      }
    }

    function onKeyDown(e) {
      const key = String(e.key || '').toLowerCase();
      if (key === 'arrowleft' || key === 'a') keysHeld.left = true;
      else if (key === 'arrowright' || key === 'd') keysHeld.right = true;
    }

    function onKeyUp(e) {
      const key = String(e.key || '').toLowerCase();
      if (key === 'arrowleft' || key === 'a') keysHeld.left = false;
      else if (key === 'arrowright' || key === 'd') keysHeld.right = false;
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        muted = !muted;
        muteBtn.textContent = muted ? '🔇' : '🔊';
        persistSave();
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        restartBtn.blur();
        getAudio();
        resetFullGame();
      };
    }

    seedStars();
    resetFullGame();
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey,
      destroy: () => {
        cancelAnimationFrame(animId);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        if (audioCtx && typeof audioCtx.close === 'function') {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      },
      _debug: {
        getState: () => ({
          level,
          hearts,
          totalCoins,
          completedStages,
          score,
          isGameOver,
          stageClearTimer
        }),
        giveCoins: (n) => {
          totalCoins = Math.max(0, totalCoins + n);
          persistSave(true);
          syncHud();
        },
        forceLoseAllHearts: () => {
          hearts = 1;
          balls = [];
          update(0.016);
        },
        forceClearStage: (finishTransition = true) => {
          bricks.forEach((b) => { b.alive = false; });
          update(0.016);
          if (finishTransition) {
            stageClearTimer = 0.01;
            update(0.02);
          }
        }
      }
    };
  }

  window.VoxelBreakoutGame = {
    create: createVoxelBreakoutGame
  };
})();
