/**
 * ArcadeNexus - Bubble Nebula (Night Sky Edition)
 * - Midnight-blue starry night sky background with gentle twinkling stars
 * - Accurate hex-grid cluster matching (prevents touching same-color bubbles from failing to pop)
 * - Paid Bomb Power-up: 50 gold coins OR Rewarded Ad Hook to arm a cluster-clearing Bomb
 * - Colorless Adaptive Helper Ball earned after 4 consecutive matching pops (adopts color of hit bubble)
 * - Progressive stage difficulty with varied bubble shapes/emblems & formations across stages
 * - +10 gold coins per completed stage & automatic Interstitial Ad Hook every 2 completed stages
 * - Light ambient background music & watery Web Audio bubble pop/collision SFX
 */

const BubbleShooterGame = (function () {
  const SAVE_KEY = 'arcadenexus_bubble_save';
  const STAGE_COIN_REWARD = 10;
  const BOMB_COST = 50;

  const COLOR_PALETTE = [
    { main: '#e11d48', dark: '#881337', light: '#fb7185', name: 'Crimson' },
    { main: '#2563eb', dark: '#1e3a8a', light: '#60a5fa', name: 'Blue' },
    { main: '#059669', dark: '#064e3b', light: '#34d399', name: 'Emerald' },
    { main: '#d97706', dark: '#78350f', light: '#fbbf24', name: 'Amber' },
    { main: '#06b6d4', dark: '#155e75', light: '#67e8f9', name: 'Cyan' },
    { main: '#ea580c', dark: '#7c2d12', light: '#fb923c', name: 'Orange' }
  ];

  // Bubble visual styles evolve across stages
  const BUBBLE_SHAPES = ['sphere', 'ring', 'star', 'hex', 'diamond'];

  const BUBBLE_RADIUS = 12;
  const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
  const ROW_HEIGHT = BUBBLE_RADIUS * 1.74;
  const PROJECTILE_SPEED = 16.0;

  function createBubbleAudio(getMuted) {
    let ac = null;
    let musicTimer = null;
    let step = 0;

    // Gentle, soft night-sky ambient melody (Hz, 0 = rest)
    const NOTES = [
      392.00, 0, 493.88, 587.33, 0, 523.25, 493.88, 0,
      440.00, 0, 523.25, 659.25, 0, 587.33, 523.25, 0,
      349.23, 0, 440.00, 523.25, 0, 493.88, 440.00, 0,
      392.00, 0, 493.88, 587.33, 659.25, 0, 587.33, 0
    ];
    const PAD_CHORDS = [196.00, 220.00, 174.61, 196.00];

    function ctx() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ac = new AC();
      }
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }

    let running = false;
    let isPlayingFn = () => false;

    function tickMusic() {
      if (!running) return;
      if (!getMuted() && isPlayingFn() && ac && ac.state === 'running') {
        const t = ac.currentTime + 0.01;
        const n = NOTES[step % NOTES.length];
        if (n > 0) {
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(n, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.022, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
          o.connect(g); g.connect(ac.destination);
          o.start(t); o.stop(t + 0.36);
        }
        if (step % 8 === 0) {
          const chordFreq = PAD_CHORDS[Math.floor(step / 8) % PAD_CHORDS.length];
          const po = ac.createOscillator();
          const pg = ac.createGain();
          po.type = 'triangle';
          po.frequency.setValueAtTime(chordFreq, t);
          pg.gain.setValueAtTime(0.001, t);
          pg.gain.linearRampToValueAtTime(0.016, t + 0.12);
          pg.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
          po.connect(pg); pg.connect(ac.destination);
          po.start(t); po.stop(t + 1.45);
        }
        step++;
      }
      musicTimer = setTimeout(tickMusic, 240);
    }

    return {
      unlockAndStart(playingFn) {
        isPlayingFn = playingFn;
        ctx();
        if (!running) {
          running = true;
          tickMusic();
        }
      },
      playBubbleHit() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(240, t);
        o.frequency.exponentialRampToValueAtTime(510, t + 0.055);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.08);
      },
      playBubblePop(count = 3) {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const pops = Math.min(6, Math.max(2, count));
        for (let i = 0; i < pops; i++) {
          const st = t + i * 0.032;
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'sine';
          const base = 360 + i * 75;
          o.frequency.setValueAtTime(base, st);
          o.frequency.exponentialRampToValueAtTime(base * 2.1, st + 0.065);
          g.gain.setValueAtTime(0.10, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.08);
          o.connect(g); g.connect(c.destination);
          o.start(st); o.stop(st + 0.09);
        }
      },
      playWallBounce() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(310, t);
        o.frequency.exponentialRampToValueAtTime(420, t + 0.04);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.06);
      },
      playShoot() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(190, t);
        o.frequency.exponentialRampToValueAtTime(430, t + 0.07);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.09);
      },
      playBomb() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.28);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.31);
      },
      playChameleonReady() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          const st = t + idx * 0.05;
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.09, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
          o.connect(g); g.connect(c.destination);
          o.start(st); o.stop(st + 0.17);
        });
      },
      destroy() {
        running = false;
        if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
        if (ac) { ac.close().catch(() => {}); ac = null; }
      }
    };
  }

  function create(container) {
    const gameId = 'bubble-shooter';
    let highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;

    let saveMeta = { stage: 1, completedStages: 0, muted: false };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          saveMeta = {
            stage: Math.max(1, Number(p.stage) || 1),
            completedStages: Math.max(0, Number(p.completedStages) || 0),
            muted: Boolean(p.muted)
          };
        }
      }
    } catch (_) {}

    function persistMeta() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveMeta)); } catch (_) {}
    }

    function getCoins() {
      if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
        return window.StorageModule.getGameProgress(gameId).coins || 0;
      }
      return 0;
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" style="background:linear-gradient(90deg,#0c1633,#16254e);color:#f8fafc;border-bottom:1px solid rgba(103,232,249,0.28);">
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">GAME</span><span class="hud-val" style="color:#f8fafc;">🫧 Bubble Nebula</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">STAGE</span><span class="hud-val" style="color:#67e8f9;" id="bubble-hud-stage">${saveMeta.stage}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">SCORE</span><span class="hud-val" style="color:#38bdf8;" id="bubble-hud-score">0</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">COINS</span><span class="hud-val" style="color:#fbbf24;" id="bubble-hud-coins">🪙 ${getCoins()}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">RECORD</span><span class="hud-val" style="color:#fde047;" id="bubble-hud-high">${highScore}</span></div>
          <div class="hud-item" style="gap:4px;">
            <button class="hud-restart-btn" id="bubble-mute-btn" style="color:#f8fafc;background:rgba(148,163,184,0.16);border-color:rgba(148,163,184,0.32);" title="Toggle Music & SFX">${saveMeta.muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="bubble-quick-restart" style="color:#f8fafc;background:rgba(148,163,184,0.16);border-color:rgba(148,163,184,0.32);" title="Restart Game">↻ Restart</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="bubble-stage-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#bubble-stage-viewport');
    const stageEl = container.querySelector('#bubble-hud-stage');
    const scoreEl = container.querySelector('#bubble-hud-score');
    const coinsEl = container.querySelector('#bubble-hud-coins');
    const highEl = container.querySelector('#bubble-hud-high');
    const muteBtn = container.querySelector('#bubble-mute-btn');
    const restartBtn = container.querySelector('#bubble-quick-restart');

    const boardWrap = document.createElement('div');
    boardWrap.className = 'bubble-board-wrap';
    boardWrap.style.cssText = 'position:relative; margin:0 auto;';
    viewport.appendChild(boardWrap);
    if (window.kozoFitBox) window.kozoFitBox(boardWrap, viewport, 360, 440, { padX: 8, padY: 8 });

    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas';
    canvas.width = 360;
    canvas.height = 440;
    canvas.style.cssText = 'width:100%; height:100%; display:block; border-radius:10px;';
    boardWrap.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const bombBtn = document.createElement('button');
    bombBtn.id = 'bubble-buy-bomb';
    bombBtn.type = 'button';
    bombBtn.style.cssText = 'position:absolute;bottom:10px;right:10px;z-index:6;min-width:48px;min-height:48px;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:800;border:1.5px solid rgba(251,146,60,0.75);background:rgba(15,23,42,0.88);color:#fde68a;cursor:pointer;touch-action:none;box-shadow:0 4px 12px rgba(0,0,0,0.4);';
    boardWrap.appendChild(bombBtn);

    const audio = createBubbleAudio(() => saveMeta.muted);

    // Night Sky Twinkling Stars (never solid black!)
    const STARS = Array.from({ length: 68 }, (_, idx) => {
      const s1 = Math.sin(idx * 91.7 + 13.1) * 43758.5453;
      const s2 = Math.sin(idx * 47.3 + 29.9) * 28411.1234;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      return {
        x: r1 * canvas.width,
        y: r2 * (canvas.height - 40),
        r: 0.6 + ((idx * 17) % 10) * 0.12,
        phase: r1 * Math.PI * 2,
        speed: 1.5 + (idx % 5) * 0.6,
        tint: idx % 7 === 0 ? '#fde68a' : idx % 5 === 0 ? '#bae6fd' : '#ffffff'
      };
    });

    // Game state
    let bubbles = [];
    let particles = [];
    let projectile = null;
    let cannonAngle = 0;
    let score = 0;
    let stage = saveMeta.stage || 1;
    let consecutiveHits = 0;
    let currentBubble = null;
    let nextBubble = null;
    let isStartScreen = true;
    let isAdModalOpen = false;
    let isTransitioning = false;
    let animId = null;
    let isGameOver = false;
    let hudMessage = '';
    let hudMsgTimer = null;

    function showToastMsg(txt) {
      hudMessage = txt;
      if (hudMsgTimer) clearTimeout(hudMsgTimer);
      hudMsgTimer = setTimeout(() => { hudMessage = ''; }, 2400);
      if (window.UIModule && typeof window.UIModule.showToast === 'function') {
        window.UIModule.showToast(txt);
      }
    }

    function updateHUD() {
      const coins = getCoins();
      if (stageEl) stageEl.textContent = stage;
      if (scoreEl) scoreEl.textContent = score;
      if (coinsEl) coinsEl.textContent = `🪙 ${coins}`;
      if (highEl && window.StorageModule) {
        highScore = Math.max(highScore, window.StorageModule.getHighScore(gameId), score);
        highEl.textContent = highScore;
      }
      if (bombBtn) {
        bombBtn.style.display = isStartScreen ? 'none' : 'inline-flex';
        const armed = currentBubble && currentBubble.isPowerup && currentBubble.type === 'bomb';
        if (armed) {
          bombBtn.textContent = '💣 قنبلة جاهزة!';
          bombBtn.disabled = true;
        } else {
          bombBtn.disabled = isGameOver || isAdModalOpen || isTransitioning || isStartScreen;
          bombBtn.textContent = coins >= BOMB_COST ? `💣 قنبلة (${BOMB_COST} 🪙)` : '💣 قنبلة (🎬 إعلان)';
        }
      }
      if (muteBtn) muteBtn.textContent = saveMeta.muted ? '🔇' : '🔊';
    }

    function stageShapePool(lvl) {
      // Unlock & mix varied geometric bubble shapes as stages progress
      const count = Math.min(BUBBLE_SHAPES.length, 1 + Math.floor((lvl + 1) / 2));
      return BUBBLE_SHAPES.slice(0, count);
    }

    function pickRandomBubble() {
      const shapes = stageShapePool(stage);
      const shape = shapes[(stage - 1) % shapes.length];
      if (bubbles.length > 0) {
        const available = [...new Set(bubbles.filter(b => !b.isPowerup).map(b => b.colorIndex))];
        if (available.length > 0) {
          const idx = available[Math.floor(Math.random() * available.length)];
          return { isPowerup: false, colorIndex: idx, shape };
        }
      }
      return {
        isPowerup: false,
        colorIndex: Math.floor(Math.random() * Math.min(3 + stage, COLOR_PALETTE.length)),
        shape
      };
    }

    function showStartScreen() {
      isStartScreen = true;
      isGameOver = false;
      isAdModalOpen = false;
      isTransitioning = false;
      projectile = null;
      stage = saveMeta.stage || 1;
      cancelAnimationFrame(animId);
      viewport.querySelectorAll('.ad-rescue-overlay, .game-over-overlay, #bubble-start-overlay').forEach(el => el.remove());

      generateStage(stage);
      currentBubble = pickRandomBubble();
      nextBubble = pickRandomBubble();
      updateHUD();

      const coins = getCoins();
      const mockRankings = [
        { name: 'NovaStar', score: 4850 },
        { name: 'SkyPop', score: 3620 },
        { name: 'CometX', score: 2740 }
      ];
      const best = Math.max(highScore, window.StorageModule ? (window.StorageModule.getHighScore(gameId) || 0) : 0);

      const overlay = document.createElement('div');
      overlay.id = 'bubble-start-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.style.cssText = 'padding:12px;background:rgba(8,16,42,0.82);backdrop-filter:blur(4px);';
      overlay.innerHTML = `
        <div style="position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;" dir="rtl">
          <!-- Top-Left: Current Player Level -->
          <div id="bubble-start-lvl" style="position:absolute;top:4px;left:4px;background:rgba(15,28,62,0.9);border:1px solid rgba(56,189,248,0.45);border-radius:11px;padding:7px 14px;font-size:13px;font-weight:800;color:#67e8f9;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
            المستوى الحالي: ${stage}
          </div>

          <!-- Top-Right: Player Coins -->
          <div id="bubble-start-coins" style="position:absolute;top:4px;right:4px;background:rgba(15,28,62,0.9);border:1px solid rgba(251,191,36,0.5);border-radius:11px;padding:7px 14px;font-size:13px;font-weight:800;color:#fbbf24;display:inline-flex;align-items:center;gap:6px;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
            <span>🪙</span>
            <span>${coins}</span>
          </div>

          <!-- Center Title, Play Button & Mock Rankings -->
          <div id="bubble-start-card" style="display:flex;flex-direction:column;align-items:center;gap:16px;width:94%;max-width:460px;padding:26px 28px;border-radius:20px;background:linear-gradient(160deg,rgba(15,28,62,0.94),rgba(23,41,87,0.94));border:1.5px solid rgba(103,232,249,0.38);box-shadow:0 18px 44px rgba(0,0,0,0.5);margin-top:30px;">
            <h1 style="margin:0;font-size:34px;font-weight:900;letter-spacing:1px;background:linear-gradient(135deg,#67e8f9,#fbbf24);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">
              Bubble Nebula
            </h1>

            <div style="width:100%;background:rgba(9,18,44,0.72);border:1px solid rgba(148,163,184,0.24);border-radius:14px;padding:12px 14px;text-align:right;">
              <div style="font-size:13px;font-weight:800;color:#93c5fd;margin-bottom:8px;display:flex;justify-content:space-between;">
                <span>🏆 لوحة الترتيب (تجريبية)</span>
                <span style="color:#fde047;">أعلى سكور: ${best}</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${mockRankings.map((r, i) => `
                  <div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,0.05);color:#e2e8f0;">
                    <span>${i + 1}. ${r.name}</span>
                    <strong style="color:#38bdf8;">${r.score}</strong>
                  </div>
                `).join('')}
              </div>
            </div>

            <button type="button" id="bubble-start-play" style="width:100%;padding:14px 24px;border:none;border-radius:14px;font-size:17px;font-weight:800;color:#0f172a;background:linear-gradient(135deg,#38bdf8,#22d3ee);box-shadow:0 6px 20px rgba(56,189,248,0.45);cursor:pointer;">
              ▶ ابدأ اللعب
            </button>
          </div>
        </div>
      `;

      overlay.querySelector('#bubble-start-play').onclick = () => {
        audio.unlockAndStart(() => !isStartScreen && !isGameOver && !isAdModalOpen && !isTransitioning);
        overlay.remove();
        isStartScreen = false;
        updateHUD();
      };

      viewport.appendChild(overlay);
      loop();
    }

    function reset() {
      bubbles = [];
      particles = [];
      projectile = null;
      cannonAngle = 0;
      score = 0;
      stage = saveMeta.stage || 1;
      consecutiveHits = 0;
      isStartScreen = false;
      isAdModalOpen = false;
      isTransitioning = false;
      isGameOver = false;
      cancelAnimationFrame(animId);

      viewport.querySelectorAll('.ad-rescue-overlay, .game-over-overlay, #bubble-start-overlay').forEach(el => el.remove());

      generateStage(stage);
      currentBubble = pickRandomBubble();
      nextBubble = pickRandomBubble();
      updateHUD();
      loop();
    }

    if (restartBtn) restartBtn.onclick = () => {
      audio.unlockAndStart(() => !isGameOver && !isAdModalOpen && !isTransitioning);
      reset();
    };
    if (muteBtn) muteBtn.onclick = () => {
      saveMeta.muted = !saveMeta.muted;
      persistMeta();
      updateHUD();
    };
    if (bombBtn) bombBtn.onclick = () => {
      audio.unlockAndStart(() => !isGameOver && !isAdModalOpen && !isTransitioning);
      buyOrWatchBomb();
    };

    function buyOrWatchBomb() {
      if (isGameOver || isAdModalOpen || isTransitioning) return;
      if (currentBubble && currentBubble.isPowerup && currentBubble.type === 'bomb') return;

      const coins = getCoins();
      if (coins >= BOMB_COST && window.StorageModule) {
        const res = window.StorageModule.spendGameCoins(gameId, BOMB_COST);
        if (res.ok) {
          currentBubble = { isPowerup: true, type: 'bomb' };
          audio.playChameleonReady();
          showToastMsg(`💣 تم تجهيز القنبلة (-${BOMB_COST} 🪙)`);
          updateHUD();
        }
        return;
      }

      if (!window.ArcadeAds) {
        showToastMsg('بانتظار ربط مزوّد الإعلانات لتفعيل القنبلة مجاناً');
        return;
      }

      isAdModalOpen = true;
      window.ArcadeAds.showRewarded({
        gameId,
        placement: 'buy_bomb',
        rewardType: 'super_bomb',
        amount: 1,
        onReward: () => {
          isAdModalOpen = false;
          currentBubble = { isPowerup: true, type: 'bomb' };
          audio.playChameleonReady();
          showToastMsg('💣 تمت إضافة القنبلة الخارقة عبر الإعلان!');
          updateHUD();
          loop();
        },
        onCancel: () => {
          isAdModalOpen = false;
          loop();
        },
        onUnavailable: () => {
          isAdModalOpen = false;
          showToastMsg('تحتاج 50 🪙 أو مزوّد إعلانات لتفعيل القنبلة');
          loop();
        }
      });
    }

    // Generate progressive stage layouts & varied bubble shapes
    function generateStage(level) {
      bubbles = [];
      const numRows = Math.min(4 + level, 9);
      const activeColorsCount = Math.min(3 + Math.floor(level * 0.7), COLOR_PALETTE.length);
      const shapes = stageShapePool(level);
      const layoutMode = (level - 1) % 4; // 0: full rows, 1: V-arch, 2: twin columns, 3: diamond/honeycomb

      for (let r = 0; r < numRows; r++) {
        const isOffset = r % 2 === 1;
        const cols = isOffset ? 12 : 13;
        const startX = isOffset ? BUBBLE_RADIUS + 14 : BUBBLE_RADIUS + 2;

        for (let c = 0; c < cols; c++) {
          if (layoutMode === 1 && r >= 2) {
            const margin = r - 1;
            if (c < margin || c >= cols - margin) continue;
          } else if (layoutMode === 2 && r >= 1) {
            if (c === 5 || c === 6) continue;
          } else if (layoutMode === 3 && r >= 1) {
            if ((r + c) % 4 === 2 && r < numRows - 1) continue;
          }

          const colorIdx = Math.floor(Math.random() * activeColorsCount);
          const shape = shapes[(r + level) % shapes.length];
          bubbles.push({
            x: startX + c * (BUBBLE_DIAMETER + 1.5),
            y: 24 + r * ROW_HEIGHT,
            r: BUBBLE_RADIUS,
            colorIndex: colorIdx,
            color: COLOR_PALETTE[colorIdx],
            shape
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
          r: Math.random() * 3.2 + 1.8,
          color: colorStr || '#fde047',
          alpha: 1,
          decay: Math.random() * 0.035 + 0.02
        });
      }
    }

    function loop(now = performance.now()) {
      if (isGameOver || isAdModalOpen || isTransitioning) return;

      // Move projectile in 2 sub-steps to eliminate edge tunneling & ensure crisp touch sensitivity
      if (projectile) {
        const subSteps = 2;
        for (let s = 0; s < subSteps && projectile; s++) {
          projectile.x += projectile.vx / subSteps;
          projectile.y += projectile.vy / subSteps;

          if (projectile.x - projectile.r <= 4) {
            projectile.x = projectile.r + 4;
            projectile.vx = -projectile.vx;
            audio.playWallBounce();
          } else if (projectile.x + projectile.r >= canvas.width - 4) {
            projectile.x = canvas.width - 4 - projectile.r;
            projectile.vx = -projectile.vx;
            audio.playWallBounce();
          }

          if (projectile.y - projectile.r <= 14) {
            if (projectile.isPowerup && projectile.type === 'bomb') {
              detonateBomb(projectile.x, projectile.y);
            } else {
              handleBubbleImpact(null);
            }
            break;
          } else {
            let bestHit = null;
            let bestDist = Infinity;
            for (let i = 0; i < bubbles.length; i++) {
              const b = bubbles[i];
              const dist = Math.hypot(projectile.x - b.x, projectile.y - b.y);
              if (dist <= (projectile.r + b.r) * 0.98 && dist < bestDist) {
                bestDist = dist;
                bestHit = b;
              }
            }
            if (bestHit) {
              handleBubbleImpact(bestHit);
              break;
            }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.alpha <= 0) particles.splice(i, 1);
      }

      render(now * 0.001);
      animId = requestAnimationFrame(loop);
    }

    // Paid Bomb detonates a large blast radius / cluster of bubbles at once
    function detonateBomb(x, y) {
      audio.playBomb();
      createExplosion(x, y, '#fb923c', 30);
      createExplosion(x, y, '#fde047', 22);

      const targets = bubbles
        .map((b, i) => ({ dist: Math.hypot(x - b.x, y - b.y), index: i }))
        .filter(item => item.dist <= 82)
        .sort((a, b) => a.dist - b.dist);

      // Always blast at least 12 closest bubbles if spread out
      const blastList = targets.length >= 10
        ? targets
        : bubbles.map((b, i) => ({ dist: Math.hypot(x - b.x, y - b.y), index: i })).sort((a, b) => a.dist - b.dist).slice(0, 12);

      blastList.sort((a, b) => b.index - a.index).forEach(t => {
        const popped = bubbles.splice(t.index, 1)[0];
        if (popped) createExplosion(popped.x, popped.y, popped.color ? popped.color.main : '#fb7185');
      });

      dropFloatingBubbles();
      score += blastList.length * 30 + 100;
      projectile = null;
      updateHUD();
      checkBoardAndReload();
    }

    // Snap projectile cleanly to nearest non-overlapping hex grid slot so adjacent neighbors ALWAYS match
    function snapToNearestFreeSlot(px, py, hitBubble) {
      let bestX = px;
      let bestY = hitBubble ? py : 24;
      let bestDist = Infinity;

      const minRow = hitBubble ? Math.max(0, Math.round((py - 24) / ROW_HEIGHT) - 1) : 0;
      const maxRow = hitBubble ? Math.min(18, Math.round((py - 24) / ROW_HEIGHT) + 1) : 0;

      for (let r = minRow; r <= maxRow; r++) {
        const isOffset = r % 2 === 1;
        const cols = isOffset ? 12 : 13;
        const startX = isOffset ? BUBBLE_RADIUS + 14 : BUBBLE_RADIUS + 2;
        const sy = 24 + r * ROW_HEIGHT;

        for (let c = 0; c < cols; c++) {
          const sx = startX + c * (BUBBLE_DIAMETER + 1.5);
          const occupied = bubbles.some(b => Math.hypot(b.x - sx, b.y - sy) < BUBBLE_DIAMETER * 0.72);
          if (occupied) continue;

          // If hitting a bubble, slot must also touch it or ceiling!
          if (hitBubble && r > 0 && Math.hypot(hitBubble.x - sx, hitBubble.y - sy) > BUBBLE_DIAMETER * 1.48) {
            continue;
          }
          const d = Math.hypot(px - sx, py - sy);
          if (d < bestDist) {
            bestDist = d;
            bestX = sx;
            bestY = sy;
          }
        }
      }

      return {
        x: Math.max(BUBBLE_RADIUS + 4, Math.min(canvas.width - BUBBLE_RADIUS - 4, bestX)),
        y: Math.max(24, bestY)
      };
    }

    function handleBubbleImpact(hitBubble) {
      if (!projectile) return;

      if (projectile.isPowerup && projectile.type === 'bomb') {
        return detonateBomb(projectile.x, projectile.y);
      }

      // Adaptive Ball: turns into the exact color of the bubble it touches (player discovers naturally)
      if (projectile.isPowerup && projectile.type === 'chameleon') {
        if (hitBubble) {
          projectile.colorIndex = hitBubble.colorIndex;
          projectile.color = COLOR_PALETTE[hitBubble.colorIndex];
        } else {
          projectile.colorIndex = 0;
          projectile.color = COLOR_PALETTE[0];
        }
        projectile.isPowerup = false;
      }

      // Place projectile on grid FIRST, then check complete connected cluster of same color!
      // This guarantees ANY 3+ touching same-color bubbles always pop, even across color bridges.
      const slot = snapToNearestFreeSlot(projectile.x, projectile.y, hitBubble);
      const placedBubble = {
        x: slot.x,
        y: slot.y,
        r: projectile.r,
        colorIndex: projectile.colorIndex || 0,
        color: COLOR_PALETTE[projectile.colorIndex || 0],
        shape: projectile.shape || 'sphere'
      };
      bubbles.push(placedBubble);
      const placedIdx = bubbles.length - 1;
      projectile = null;

      const cluster = findConnectedCluster(placedIdx);
      if (cluster.length >= 3) {
        cluster.sort((a, b) => b - a).forEach(idx => {
          const popped = bubbles.splice(idx, 1)[0];
          if (popped) createExplosion(popped.x, popped.y, popped.color ? popped.color.main : '#60a5fa');
        });

        dropFloatingBubbles();
        consecutiveHits++;

        const points = cluster.length * 30 + (cluster.length > 3 ? 60 : 0);
        score += points;
        audio.playBubblePop(cluster.length);

        // Silently reward Colorless Adaptive Ball after every 4 consecutive valid hits
        if (consecutiveHits >= 4) {
          consecutiveHits = 0;
          nextBubble = { isPowerup: true, type: 'chameleon' };
          audio.playChameleonReady();
        }

        updateHUD();
        checkBoardAndReload();
        return;
      }

      // Did not reach 3+ matching bubbles
      consecutiveHits = 0;
      audio.playBubbleHit();

      const reachedDanger = bubbles.some(b => b.y + b.r >= canvas.height - 80);
      if (reachedDanger) {
        updateHUD();
        return triggerGameOver();
      }

      updateHUD();
      checkBoardAndReload();
    }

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
            if (dist <= BUBBLE_DIAMETER * 1.42) {
              connected.add(i);
              queue.push(i);
            }
          }
        }
      }

      let droppedCount = 0;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        if (!connected.has(i)) {
          const dropped = bubbles.splice(i, 1)[0];
          createExplosion(dropped.x, dropped.y, dropped.color ? dropped.color.main : '#e11d48', 8);
          droppedCount++;
        }
      }

      if (droppedCount > 0) {
        score += droppedCount * 45;
        audio.playBubblePop(droppedCount + 2);
      }
    }

    function checkBoardAndReload() {
      if (bubbles.length === 0) {
        isTransitioning = true;
        audio.playChameleonReady();
        score += 300 * stage;
        saveMeta.completedStages = (saveMeta.completedStages || 0) + 1;
        persistMeta();

        if (window.StorageModule) {
          window.StorageModule.recordWin(gameId, {
            score,
            stage: stage + 1,
            coinsEarned: STAGE_COIN_REWARD
          });
        }

        const completedStage = stage;
        stage++;
        saveMeta.stage = stage;
        persistMeta();
        updateHUD();
        showToastMsg(`🎉 المرحلة ${completedStage} مكتملة! +${STAGE_COIN_REWARD} 🪙`);

        const advanceStage = () => {
          generateStage(stage);
          reloadCannon();
          isTransitioning = false;
          updateHUD();
          loop();
        };

        setTimeout(() => {
          if (!viewport.isConnected) return;
          if (saveMeta.completedStages % 2 === 0 && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'every_2_stages',
              onClose: advanceStage
            });
          } else {
            advanceStage();
          }
        }, 550);
        return;
      }
      reloadCannon();
    }

    function reloadCannon() {
      currentBubble = nextBubble || pickRandomBubble();
      nextBubble = pickRandomBubble();
      updateHUD();
    }

    function triggerGameOver() {
      isGameOver = true;
      cancelAnimationFrame(animId);
      audio.playBomb();
      updateHUD();

      if (window.ArcadeRetention) {
        window.ArcadeRetention.showOutcomeModal({
          viewport,
          gameId,
          type: 'loss',
          score,
          stage,
          reviveCost: BOMB_COST,
          reviveLabel: '💣 قنبلة إنقاذ للاستمرار',
          adReviveLabel: '🎬 شاهد إعلان لقنبلة إنقاذ مجانية',
          onRestart: reset,
          onContinue: () => {
            const cleared = bubbles.filter(b => b.y + b.r >= canvas.height - 135);
            bubbles = bubbles.filter(b => b.y + b.r < canvas.height - 135);
            cleared.forEach(b => createExplosion(b.x, b.y, b.color ? b.color.main : '#fb7185', 8));
            dropFloatingBubbles();
            isGameOver = false;
            currentBubble = { isPowerup: true, type: 'bomb' };
            projectile = null;
            updateHUD();
            loop();
          }
        });
        return;
      }

      if (window.StorageModule) {
        window.StorageModule.saveHighScore(gameId, score);
      }

      const overlay = document.createElement('div');
      overlay.className = 'game-over-overlay';
      overlay.innerHTML = `
        <div class="game-over-card">
          <h2 class="game-over-title">GAME OVER</h2>
          <div class="game-over-score-row">
            <div class="go-stat"><span class="stat-lbl">Final Score</span><span class="stat-num">${score}</span></div>
          </div>
          <button class="stage-btn-primary restart-btn" id="bubble-restart-btn">Play Again</button>
        </div>
      `;
      viewport.appendChild(overlay);
      const btn = overlay.querySelector('#bubble-restart-btn');
      if (btn) btn.onclick = () => {
        overlay.remove();
        reset();
      };
    }

    // Generous neighbor distance threshold ensures adjacent touching bubbles ALWAYS connect cleanly
    function findConnectedCluster(startIndex) {
      if (!bubbles[startIndex]) return [];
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
            if (dist <= BUBBLE_DIAMETER * 1.44) {
              visited.add(i);
              matchedIndices.push(i);
              queue.push(i);
            }
          }
        }
      }
      return matchedIndices;
    }

    function shoot() {
      if (!isStartScreen && !projectile && !isGameOver && !isAdModalOpen && !isTransitioning && currentBubble !== null) {
        audio.unlockAndStart(() => !isStartScreen && !isGameOver && !isAdModalOpen && !isTransitioning);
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
          shape: currentBubble.shape || 'sphere',
          color: currentBubble.isPowerup ? null : COLOR_PALETTE[currentBubble.colorIndex]
        };

        currentBubble = null;
        audio.playShoot();
        updateHUD();
      }
    }

    function drawBubbleEmblem(x, y, r, shape) {
      if (!shape || shape === 'sphere') return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.4;
      if (shape === 'ring') {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (shape === 'hex') {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
          const px = x + Math.cos(a) * r * 0.55;
          const py = y + Math.sin(a) * r * 0.55;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      } else if (shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(x, y - r * 0.56);
        ctx.lineTo(x + r * 0.56, y);
        ctx.lineTo(x, y + r * 0.56);
        ctx.lineTo(x - r * 0.56, y);
        ctx.closePath();
        ctx.stroke();
      } else if (shape === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? r * 0.58 : r * 0.26;
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
          const px = x + Math.cos(a) * rad;
          const py = y + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawGlossyBubble(x, y, r, colorObj, shape) {
      ctx.save();

      const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.08, x, y, r);
      grad.addColorStop(0, colorObj.light || '#ffffff');
      grad.addColorStop(0.45, colorObj.main);
      grad.addColorStop(1, colorObj.dark);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();

      drawBubbleEmblem(x, y, r, shape);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.27, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Colorless Adaptive Helper Ball (translucent pearl/glass look until it touches a colored ball)
    function drawColorlessBubble(x, y, r) {
      ctx.save();
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#cbd5e1');
      grad.addColorStop(1, '#64748b');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${Math.round(r * 1.05)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x, y + 1);
      ctx.restore();
    }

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

      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1.8;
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
        if (item.type === 'chameleon') drawColorlessBubble(x, y, r);
        else if (item.type === 'bomb') drawBombBubble(x, y, r);
      } else {
        const c = COLOR_PALETTE[item.colorIndex] || COLOR_PALETTE[0];
        drawGlossyBubble(x, y, r, c, item.shape);
      }
    }

    function drawRealisticCannon(cx, cy, angle) {
      ctx.save();

      const wheelW = 12, wheelH = 26;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;

      ctx.fillRect(cx - 36, cy - 8, wheelW, wheelH);
      ctx.strokeRect(cx - 36, cy - 8, wheelW, wheelH);

      ctx.fillRect(cx + 24, cy - 8, wheelW, wheelH);
      ctx.strokeRect(cx + 24, cy - 8, wheelW, wheelH);

      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 26, cy + 2, 52, 6);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      const barrelGrad = ctx.createLinearGradient(-14, 0, 14, 0);
      barrelGrad.addColorStop(0, '#0f172a');
      barrelGrad.addColorStop(0.25, '#334155');
      barrelGrad.addColorStop(0.5, '#64748b');
      barrelGrad.addColorStop(0.75, '#334155');
      barrelGrad.addColorStop(1, '#0f172a');

      ctx.fillStyle = barrelGrad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(12, -4);
      ctx.lineTo(9, -40);
      ctx.lineTo(-9, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-11, -44, 22, 6);
      ctx.strokeRect(-11, -44, 22, 6);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-11, -22, 22, 4);

      if (currentBubble !== null && !projectile) {
        renderBubbleItem(0, -22, BUBBLE_RADIUS - 1, currentBubble);
      }

      ctx.restore();

      const domeGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 20);
      domeGrad.addColorStop(0, '#475569');
      domeGrad.addColorStop(0.7, '#1e293b');
      domeGrad.addColorStop(1, '#0f172a');

      ctx.fillStyle = domeGrad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function render(nowSec = 0) {
      // Deep Midnight-Blue Starry Night Sky (NOT pure black)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      skyGrad.addColorStop(0, '#0a1433');
      skyGrad.addColorStop(0.55, '#132248');
      skyGrad.addColorStop(1, '#1d3263');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Soft twilight nebula glow
      const neb = ctx.createRadialGradient(canvas.width * 0.72, 120, 15, canvas.width * 0.72, 120, 180);
      neb.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      neb.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Small twinkling night sky stars
      for (let i = 0; i < STARS.length; i++) {
        const st = STARS[i];
        const tw = 0.45 + 0.55 * Math.sin(nowSec * st.speed + st.phase);
        ctx.save();
        ctx.globalAlpha = tw;
        ctx.fillStyle = st.tint;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Top ceiling guide
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(canvas.width, 12);
      ctx.stroke();

      // Red Danger Limit Line
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, canvas.height - 80);
      ctx.lineTo(canvas.width, canvas.height - 80);
      ctx.stroke();
      ctx.setLineDash([]);

      bubbles.forEach(b => {
        renderBubbleItem(b.x, b.y, b.r, b);
      });

      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      if (projectile) {
        renderBubbleItem(projectile.x, projectile.y, projectile.r, projectile);
      }

      const cannonX = canvas.width / 2;
      const cannonY = canvas.height - 35;

      if (!isStartScreen && !projectile && !isGameOver && !isAdModalOpen && !isTransitioning) {
        ctx.save();
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(cannonX, cannonY);
        ctx.lineTo(cannonX + Math.sin(cannonAngle) * 165, cannonY - Math.cos(cannonAngle) * 165);
        ctx.stroke();
        ctx.restore();
      }

      drawRealisticCannon(cannonX, cannonY, cannonAngle);

      // Next Bubble preview slot beside cannon (left side; Bomb sits cleanly on bottom-right)
      if (nextBubble) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cannonX - 66, cannonY + 2, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        renderBubbleItem(cannonX - 66, cannonY + 2, 10, nextBubble);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT', cannonX - 66, cannonY - 17);
        ctx.restore();
      }

      if (hudMessage) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(canvas.width * 0.5 - 140, canvas.height - 112, 280, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hudMessage, canvas.width * 0.5, canvas.height - 95);
        ctx.restore();
      }
    }

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / (rect.width || 1);
      const scaleY = canvas.height / (rect.height || 1);
      const x = (e.clientX - rect.left) * scaleX - canvas.width / 2;
      const y = (e.clientY - rect.top) * scaleY - (canvas.height - 35);
      const ang = Math.atan2(x, -y);
      cannonAngle = Math.max(-Math.PI * 0.42, Math.min(Math.PI * 0.42, ang));
    });

    canvas.addEventListener('pointerdown', () => {
      shoot();
    });

    showStartScreen();
    return {
      handleKey: () => shoot(),
      destroy: () => {
        cancelAnimationFrame(animId);
        if (hudMsgTimer) clearTimeout(hudMsgTimer);
        audio.destroy();
      }
    };
  }

  return {
    create
  };
})();

if (typeof window !== 'undefined') {
  window.BubbleShooterGame = BubbleShooterGame;
}
