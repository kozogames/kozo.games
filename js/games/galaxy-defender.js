/**
 * ArcadeNexus - Galaxy Defender (Kenney Space Edition)
 * Wide Responsive Space Asteroid Shooter:
 * - Dedicated Start Screen (Title, Accumulated Points + Leaderboard, Coins, Play & Ship/Weapon Selection)
 * - Hangar Shop: 1 Free Starter + 10 Unlockable Ships (200 coins each, -100 one-time Ad discount)
 *   + Weapon Shot Upgrades (Default 2 missiles -> 3 missiles @ 1000 / 4 missiles @ 1500, -300 one-time Ad discount)
 * - Rewards: +1 coin per broken asteroid, +150 cumulative leaderboard points per stage victory
 * - Auto Interstitial Ad hook every 3 completed stages
 * - Energetic Web Audio Sci-Fi Synth Music & Punchy SFX
 * - Adaptive full-width playfield on Desktop/Laptop, iPad/Tablet, and Mobile
 */

const GalaxyDefenderGame = (function () {
  const STORAGE_KEY = 'arcadenexus_galaxydefender_save';
  const SHIP_PRICE = 200;
  const SHIP_AD_DISCOUNT = 100;
  const FIRE_AD_DISCOUNT = 300;
  const WIN_POINTS = 150;

  const SHIP_CATALOG = [
    { id: 'starter', nameAr: 'المركبة القياسية', spriteKey: 'ship1', rot: Math.PI, price: 0, engineCol: '#38bdf8' },
    { id: 'falcon_mk2', nameAr: 'الصقر النفاث', spriteKey: 'ship2', rot: Math.PI, price: SHIP_PRICE, engineCol: '#38bdf8' },
    { id: 'viper_x', nameAr: 'الأفعى القتالية', spriteKey: 'ship3', rot: Math.PI, price: SHIP_PRICE, engineCol: '#a855f7' },
    { id: 'nova_wing', nameAr: 'جناح نوفا', spriteKey: 'ship4', rot: Math.PI, price: SHIP_PRICE, engineCol: '#22d3ee' },
    { id: 'comet_s', nameAr: 'المذنّب السريع', spriteKey: 'ship5', rot: Math.PI, price: SHIP_PRICE, engineCol: '#fbbf24' },
    { id: 'titan_arc', nameAr: 'طرادة تايتان', spriteKey: 'ship6', rot: Math.PI, price: SHIP_PRICE, engineCol: '#f97316' },
    { id: 'shadow_jet', nameAr: 'شبح المجرة', spriteKey: 'ship7', rot: Math.PI, price: SHIP_PRICE, engineCol: '#ec4899' },
    { id: 'nebula_ace', nameAr: 'نجم السديم', spriteKey: 'ship8', rot: Math.PI, price: SHIP_PRICE, engineCol: '#10b981' },
    { id: 'solar_hawk', nameAr: 'صقر الشمس', spriteKey: 'ship9', rot: Math.PI, price: SHIP_PRICE, engineCol: '#fde047' },
    { id: 'apollo_rx', nameAr: 'صاروخ أبولو', spriteKey: 'ship10', rot: 0, isRocket: true, price: SHIP_PRICE, engineCol: '#fb923c' },
    { id: 'omega_rx', nameAr: 'صاروخ أوميغا', spriteKey: 'ship11', rot: 0, isRocket: true, price: SHIP_PRICE, engineCol: '#f43f5e' }
  ];

  const FIRE_UPGRADES = [
    { count: 2, id: 'fire_2', nameAr: 'صاروخان (×2)', desc: 'الإطلاق الأساسي (صاروخان)', price: 0, discount: 0 },
    { count: 3, id: 'fire_3', nameAr: '3 صواريخ (×3)', desc: 'تكسير أسرع للأحجار', price: 1000, discount: FIRE_AD_DISCOUNT },
    { count: 4, id: 'fire_4', nameAr: '4 صواريخ (×4)', desc: 'قوة قصوى للمراحل المتقدمة', price: 1500, discount: FIRE_AD_DISCOUNT }
  ];

  const MOCK_LEADERS = [
    { name: 'NovaCommander', pts: 1500 },
    { name: 'StarBlaze', pts: 900 },
    { name: 'AstroAce', pts: 450 },
    { name: 'OrbitPilot', pts: 150 }
  ];

  function create(container) {
    const gameId = 'space-invaders';
    const storedHigh = window.StorageModule ? (window.StorageModule.getHighScore(gameId) || 0) : 0;
    const storedCoins = window.StorageModule ? (window.StorageModule.getGameProgress(gameId).coins || 0) : 0;

    let saveData = {
      level: 1,
      completedStages: 0,
      totalCoins: 0,
      totalRocks: 0,
      points: 0,
      highScore: storedHigh,
      selectedShip: 'starter',
      ownedShips: ['starter'],
      discountedShips: {},
      fireCount: 2,
      ownedFires: [2],
      discountedFires: {},
      muted: false
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          const ownedShips = Array.isArray(p.ownedShips) ? Array.from(new Set(['starter', ...p.ownedShips])) : ['starter'];
          const ownedFires = Array.isArray(p.ownedFires) ? Array.from(new Set([2, ...p.ownedFires.map(Number)])) : [2];
          saveData = {
            level: Math.max(1, Number(p.level) || 1),
            completedStages: Math.max(0, Number(p.completedStages) || 0),
            totalCoins: Math.max(0, Number(p.totalCoins) || 0),
            totalRocks: Math.max(0, Number(p.totalRocks) || 0),
            points: Math.max(0, Number(p.points) || 0),
            highScore: Math.max(storedHigh, Number(p.highScore) || 0, Number(p.points) || 0),
            selectedShip: ownedShips.includes(p.selectedShip) ? p.selectedShip : 'starter',
            ownedShips,
            discountedShips: (p.discountedShips && typeof p.discountedShips === 'object') ? p.discountedShips : {},
            fireCount: ownedFires.includes(Number(p.fireCount)) ? Number(p.fireCount) : 2,
            ownedFires,
            discountedFires: (p.discountedFires && typeof p.discountedFires === 'object') ? p.discountedFires : {},
            muted: Boolean(p.muted)
          };
        }
      }
    } catch (_) {}

    if (storedCoins > saveData.totalCoins) saveData.totalCoins = storedCoins;
    if (storedHigh > saveData.points) saveData.points = storedHigh;

    function persist() {
      saveData.highScore = Math.max(saveData.highScore || 0, saveData.points || 0);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (_) {}
      if (window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins: saveData.totalCoins,
          stage: saveData.level,
          highScore: saveData.highScore
        });
      }
    }

    function getCoins() {
      const ext = window.StorageModule ? (window.StorageModule.getGameProgress(gameId).coins || 0) : 0;
      if (ext !== saveData.totalCoins) saveData.totalCoins = Math.max(saveData.totalCoins, ext);
      return saveData.totalCoins;
    }

    function setCoins(nextCoins) {
      saveData.totalCoins = Math.max(0, Math.round(nextCoins));
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (_) {}
      if (window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins: saveData.totalCoins,
          stage: saveData.level,
          highScore: Math.max(saveData.highScore || 0, saveData.points || 0)
        });
      }
    }

    // Load Kenney base64 sprites cleanly from window.GALAXY_SPRITES
    const pack = window.GALAXY_SPRITES || {};
    const sprites = {};
    for (const [k, src] of Object.entries(pack)) {
      const img = new Image();
      img.src = src;
      sprites[k] = img;
    }

    // Energetic Web Audio Sci-Fi Sound & Music Engine
    let audioCtx = null;
    let noiseBuf = null;
    let musicTimer = null;
    let musicStep = 0;

    function getAudio() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function getNoise(ac) {
      if (noiseBuf) return noiseBuf;
      const len = Math.floor(ac.sampleRate * 0.25);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      return noiseBuf;
    }

    function startMusic() {
      if (saveData.muted || musicTimer) return;
      const ac = getAudio();
      if (!ac) return;
      const bassNotes = [82.41, 82.41, 98.0, 110.0, 123.47, 110.0, 98.0, 92.5];
      const leadNotes = [329.63, 392.0, 493.88, 659.25, 587.33, 493.88, 392.0, 440.0];
      musicTimer = setInterval(() => {
        if (saveData.muted || state !== 'playing') return;
        const ctxA = getAudio();
        if (!ctxA || ctxA.state !== 'running') return;
        const t = ctxA.currentTime;
        const step = musicStep++;

        try {
          // Driving synthwave bass pulse every step
          const bo = ctxA.createOscillator();
          const bg = ctxA.createGain();
          const bf = ctxA.createBiquadFilter();
          bf.type = 'lowpass';
          bf.frequency.setValueAtTime(520, t);
          bo.type = 'sawtooth';
          bo.frequency.setValueAtTime(bassNotes[Math.floor(step / 2) % bassNotes.length], t);
          bg.gain.setValueAtTime(0.036, t);
          bg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
          bo.connect(bf); bf.connect(bg); bg.connect(ctxA.destination);
          bo.start(t); bo.stop(t + 0.12);

          // Energetic kick drum on quarters
          if (step % 4 === 0) {
            const ko = ctxA.createOscillator();
            const kg = ctxA.createGain();
            ko.type = 'sine';
            ko.frequency.setValueAtTime(135, t);
            ko.frequency.exponentialRampToValueAtTime(42, t + 0.09);
            kg.gain.setValueAtTime(0.08, t);
            kg.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
            ko.connect(kg); kg.connect(ctxA.destination);
            ko.start(t); ko.stop(t + 0.11);
          }

          // Crisp hi-hat on off-beats
          if (step % 2 === 1) {
            const hn = ctxA.createBufferSource();
            hn.buffer = getNoise(ctxA);
            const hp = ctxA.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(4800, t);
            const hg = ctxA.createGain();
            hg.gain.setValueAtTime(0.022, t);
            hg.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
            hn.connect(hp); hp.connect(hg); hg.connect(ctxA.destination);
            hn.start(t); hn.stop(t + 0.04);
          }

          // Bright arcade lead accent
          if (step % 2 === 0) {
            const lo = ctxA.createOscillator();
            const lg = ctxA.createGain();
            lo.type = 'triangle';
            lo.frequency.setValueAtTime(leadNotes[step % leadNotes.length], t);
            lg.gain.setValueAtTime(0.024, t);
            lg.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
            lo.connect(lg); lg.connect(ctxA.destination);
            lo.start(t); lo.stop(t + 0.11);
          }
        } catch (_) {}
      }, 105);
    }

    function stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    }

    function playSfx(kind) {
      if (saveData.muted) return;
      const ac = getAudio();
      if (!ac) return;
      const t = ac.currentTime;
      try {
        if (kind === 'laser') {
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(980, t);
          o.frequency.exponentialRampToValueAtTime(220, t + 0.08);
          g.gain.setValueAtTime(0.075, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          o.connect(g); g.connect(ac.destination);
          o.start(t); o.stop(t + 0.10);
        } else if (kind === 'rockHit') {
          const n = ac.createBufferSource();
          n.buffer = getNoise(ac);
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(780, t);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.14, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
          n.connect(lp); lp.connect(g); g.connect(ac.destination);
          n.start(t); n.stop(t + 0.085);
        } else if (kind === 'rockBreak') {
          const n = ac.createBufferSource();
          n.buffer = getNoise(ac);
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(520, t);
          const ng = ac.createGain();
          ng.gain.setValueAtTime(0.24, t);
          ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          n.connect(lp); lp.connect(ng); ng.connect(ac.destination);
          n.start(t); n.stop(t + 0.19);

          const coin = ac.createOscillator();
          const cg = ac.createGain();
          coin.type = 'sine';
          coin.frequency.setValueAtTime(1240, t + 0.015);
          coin.frequency.setValueAtTime(1680, t + 0.065);
          cg.gain.setValueAtTime(0.10, t + 0.015);
          cg.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
          coin.connect(cg); cg.connect(ac.destination);
          coin.start(t + 0.015); coin.stop(t + 0.18);
        } else if (kind === 'damage') {
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(190, t);
          o.frequency.exponentialRampToValueAtTime(42, t + 0.26);
          g.gain.setValueAtTime(0.20, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
          o.connect(g); g.connect(ac.destination);
          o.start(t); o.stop(t + 0.29);
        } else if (kind === 'buy') {
          [587.33, 880, 1174.66].forEach((f, idx) => {
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            const st = t + idx * 0.055;
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.11, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
            o.connect(g); g.connect(ac.destination);
            o.start(st); o.stop(st + 0.19);
          });
        } else if (kind === 'win') {
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            const st = t + idx * 0.08;
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.14, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.30);
            o.connect(g); g.connect(ac.destination);
            o.start(st); o.stop(st + 0.31);
          });
        }
      } catch (_) {}
    }

    container.innerHTML = `
      <div class="active-game-container" style="background:#040712;">
        <div class="game-hud-bar" style="background:linear-gradient(90deg,#090f24,#131d3b);color:#f8fafc;border-bottom:1px solid rgba(56,189,248,0.28);flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">GAME</span><span class="hud-val title-val" style="color:#f8fafc;">🚀 Galaxy Defender</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">STAGE</span><span class="hud-val text-cyan" id="gd-stage">${saveData.level}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">ROCKS</span><span class="hud-val text-amber" id="gd-coins">🪙 0</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">BANK</span><span class="hud-val" style="color:#10b981;" id="gd-bank">${saveData.totalCoins}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#93c5fd;">POINTS</span><span class="hud-val" style="color:#fde047;" id="gd-points">⭐ ${saveData.points}</span></div>
          <div class="hud-item" style="gap:4px;">
            <button class="hud-restart-btn" id="gd-menu-btn" style="color:#f8fafc;background:rgba(56,189,248,0.16);border-color:rgba(56,189,248,0.38);" title="القائمة الرئيسية">🏠 القائمة</button>
            <button class="hud-restart-btn" id="gd-mute-btn" style="color:#f8fafc;background:rgba(148,163,184,0.16);border-color:rgba(148,163,184,0.32);" title="Toggle Audio">${saveData.muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="gd-restart-btn" style="color:#f8fafc;background:rgba(148,163,184,0.16);border-color:rgba(148,163,184,0.32);" title="Restart Stage">↻ Retry</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="gd-viewport" style="position:relative;width:100%;flex:1 1 0%;min-height:0;overflow:hidden;padding:0;"></div>
      </div>
    `;

    const viewport = container.querySelector('#gd-viewport');
    const stageEl = container.querySelector('#gd-stage');
    const coinsEl = container.querySelector('#gd-coins');
    const bankEl = container.querySelector('#gd-bank');
    const pointsEl = container.querySelector('#gd-points');
    const menuBtn = container.querySelector('#gd-menu-btn');
    const muteBtn = container.querySelector('#gd-mute-btn');
    const restartBtn = container.querySelector('#gd-restart-btn');

    let W = 820;
    let H = 540;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas';
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;max-width:100%;max-height:100%;display:block;border-radius:8px;cursor:crosshair;touch-action:none;';
    viewport.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    let level = saveData.level;
    let state = 'start'; // 'start' | 'hangar' | 'playing' | 'won' | 'lost'
    let ship, bullets, rocks, particles, floatTexts, stars;
    let distanceTraveled = 0;
    let stageLength = 2200;
    let stageCoins = 0;
    let shakeTimer = 0;
    let shootCooldown = 0;
    let animId = null;
    let lastTime = performance.now();

    const keys = { left: false, right: false, up: false, down: false, fire: false };
    let pointerActive = false;
    let pointerX = W * 0.5;
    let pointerY = H - 72;

    function getActiveShipDef() {
      return SHIP_CATALOG.find(s => s.id === saveData.selectedShip) || SHIP_CATALOG[0];
    }

    function resizePlayfield() {
      const vw = viewport.clientWidth || 820;
      const vh = viewport.clientHeight || 540;
      const prevW = W;
      const prevH = H;
      const aspect = Math.max(0.42, vw / Math.max(200, vh));
      if (aspect >= 0.72) {
        H = 540;
        W = Math.max(400, Math.min(1040, Math.round(540 * aspect)));
      } else {
        W = 390;
        H = Math.max(540, Math.min(780, Math.round(390 / aspect)));
      }

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rw = Math.round(W * dpr);
      const rh = Math.round(H * dpr);
      if (canvas.width !== rw) canvas.width = rw;
      if (canvas.height !== rh) canvas.height = rh;
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prevW > 0 && prevW !== W && rocks) {
        for (const rk of rocks) {
          rk.x = Math.max(rk.radius + 10, Math.min(W - rk.radius - 10, (rk.x / prevW) * W));
        }
      }
      if (ship) {
        ship.x = Math.max(ship.w * 0.5 + 8, Math.min(W - ship.w * 0.5 - 8, (ship.x / (prevW || W)) * W));
        ship.y = Math.max(H * 0.35, Math.min(H - ship.h * 0.5 - 12, (ship.y / (prevH || H)) * H));
      }
      if (stars) {
        for (const st of stars) {
          st.x = (st.x / (prevW || W)) * W;
          st.y = (st.y / (prevH || H)) * H;
        }
      }
    }

    function initStars() {
      stars = [];
      for (let i = 0; i < 110; i++) {
        const layer = (i % 3) + 1;
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: layer * 0.8,
          spd: layer * 44,
          alpha: 0.35 + layer * 0.22
        });
      }
    }

    function updateHUD() {
      if (stageEl) stageEl.textContent = level;
      if (coinsEl) coinsEl.textContent = `🪙 ${stageCoins}`;
      if (bankEl) bankEl.textContent = getCoins();
      if (pointsEl) pointsEl.textContent = `⭐ ${saveData.points}`;
      if (muteBtn) muteBtn.textContent = saveData.muted ? '🔇' : '🔊';
    }

    function getRankings() {
      const merged = [
        ...MOCK_LEADERS.map(r => ({ ...r, isPlayer: false })),
        { name: 'أنت (نقاطك)', pts: saveData.points, isPlayer: true }
      ];
      merged.sort((a, b) => b.pts - a.pts);
      return merged;
    }

    function showStartScreen() {
      state = 'start';
      pointerActive = false;
      stopMusic();
      viewport.querySelectorAll('.ad-rescue-overlay, .game-over-overlay, #gd-start-overlay, #gd-hangar-overlay').forEach(el => el.remove());

      level = saveData.level || 1;
      initStars();
      populateBackdropStage(level);
      updateHUD();

      const coins = getCoins();
      const shipDef = getActiveShipDef();
      const ranks = getRankings();
      const playerRank = ranks.findIndex(r => r.isPlayer) + 1;

      const overlay = document.createElement('div');
      overlay.id = 'gd-start-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.style.cssText = 'padding:12px;background:rgba(5,9,22,0.78);backdrop-filter:blur(5px);';
      overlay.innerHTML = `
        <div style="position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;" dir="rtl">
          <!-- Top-Left: Player Points & Level -->
          <div id="gd-start-points" style="position:absolute;top:4px;left:4px;display:flex;gap:6px;flex-wrap:wrap;z-index:2;">
            <div style="background:rgba(15,23,48,0.92);border:1px solid rgba(56,189,248,0.45);border-radius:11px;padding:7px 14px;font-size:13px;font-weight:800;color:#67e8f9;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
              ⭐ النقاط: ${saveData.points}
            </div>
            <div style="background:rgba(15,23,48,0.92);border:1px solid rgba(168,85,247,0.45);border-radius:11px;padding:7px 12px;font-size:13px;font-weight:800;color:#d8b4fe;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
              المرحلة: ${level}
            </div>
          </div>

          <!-- Top-Right: Player Coins -->
          <div id="gd-start-coins" style="position:absolute;top:4px;right:4px;background:rgba(15,23,48,0.92);border:1px solid rgba(251,191,36,0.55);border-radius:11px;padding:7px 14px;font-size:13px;font-weight:800;color:#fbbf24;display:inline-flex;align-items:center;gap:6px;box-shadow:0 4px 12px rgba(0,0,0,0.35);z-index:2;">
            <span>🪙</span>
            <span>${coins}</span>
          </div>

          <!-- Center Card: Game Title + Leaderboard + Bottom Action Buttons -->
          <div id="gd-start-card" style="display:flex;flex-direction:column;align-items:center;gap:14px;width:95%;max-width:500px;max-height:calc(100% - 54px);overflow-y:auto;overflow-x:hidden;padding:24px 26px;border-radius:20px;background:linear-gradient(160deg,rgba(12,20,46,0.95),rgba(23,35,74,0.95));border:1.5px solid rgba(168,85,247,0.45);box-shadow:0 18px 44px rgba(0,0,0,0.55);margin-top:34px;">
            <div>
              <h1 style="margin:0;font-size:32px;font-weight:900;letter-spacing:0.5px;background:linear-gradient(135deg,#38bdf8,#c084fc,#fbbf24);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">
                🚀 Galaxy Defender
              </h1>
              <div style="margin-top:5px;font-size:12px;color:#cbd5e1;font-weight:600;">
                المركبة: <strong style="color:#67e8f9;">${shipDef.nameAr}</strong> · السلاح: <strong style="color:#fbbf24;">${saveData.fireCount} صواريخ</strong>
              </div>
            </div>

            <!-- Leaderboard Preview -->
            <div style="width:100%;background:rgba(7,12,30,0.78);border:1px solid rgba(148,163,184,0.22);border-radius:14px;padding:10px 13px;text-align:right;">
              <div style="font-size:12px;font-weight:800;color:#c084fc;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
                <span>🏆 قائمة المتصدرين (+150 نقطة لكل فوز)</span>
                <span style="color:#fde047;">ترتيبك: #${playerRank}</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:4px;">
                ${ranks.slice(0, 5).map((r, i) => `
                  <div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 8px;border-radius:7px;background:${r.isPlayer ? 'rgba(56,189,248,0.18)' : 'rgba(255,255,255,0.04)'};border:${r.isPlayer ? '1px solid rgba(56,189,248,0.45)' : '1px solid transparent'};color:${r.isPlayer ? '#67e8f9' : '#e2e8f0'};font-weight:${r.isPlayer ? '800' : '600'};">
                    <span>${i + 1}. ${r.name}</span>
                    <strong style="color:#fde047;">${r.pts} نقطة</strong>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Bottom Buttons: Start Game & Ship/Weapon Selection -->
            <div style="display:flex;gap:10px;width:100%;flex-wrap:wrap;">
              <button type="button" id="gd-start-play" style="flex:1 1 170px;padding:13px 18px;border:none;border-radius:13px;font-size:16px;font-weight:800;color:#0f172a;background:linear-gradient(135deg,#38bdf8,#22d3ee);box-shadow:0 6px 18px rgba(56,189,248,0.4);cursor:pointer;">
                ▶ ابدأ اللعب
              </button>
              <button type="button" id="gd-start-ships" style="flex:1 1 170px;padding:13px 18px;border:1.5px solid rgba(192,132,252,0.55);border-radius:13px;font-size:15px;font-weight:800;color:#f3e8ff;background:linear-gradient(135deg,rgba(147,51,234,0.35),rgba(126,34,206,0.45));box-shadow:0 6px 18px rgba(147,51,234,0.28);cursor:pointer;">
                🛸 اختيار المركبات
              </button>
            </div>
          </div>
        </div>
      `;

      overlay.querySelector('#gd-start-play').onclick = () => {
        getAudio();
        playSfx('buy');
        overlay.remove();
        buildStage(saveData.level || 1);
        startMusic();
      };

      overlay.querySelector('#gd-start-ships').onclick = () => {
        getAudio();
        overlay.remove();
        showHangar();
      };

      viewport.appendChild(overlay);
    }

    function showHangar() {
      state = 'hangar';
      stopMusic();
      viewport.querySelectorAll('.ad-rescue-overlay, .game-over-overlay, #gd-start-overlay, #gd-hangar-overlay').forEach(el => el.remove());

      const overlay = document.createElement('div');
      overlay.id = 'gd-hangar-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.style.cssText = 'padding:10px;background:rgba(5,9,22,0.88);backdrop-filter:blur(6px);';

      function renderHangar(statusMsg = '') {
        const coins = getCoins();
        overlay.innerHTML = `
          <div class="ad-rescue-card" style="max-width:780px;width:97%;max-height:95%;overflow-y:auto;overflow-x:hidden;padding:14px 16px;gap:12px;text-align:right;background:linear-gradient(165deg,#0c1530,#141f42);color:#f8fafc;border:1.5px solid rgba(168,85,247,0.48);" dir="rtl">
            <!-- Header -->
            <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,0.22);padding-bottom:8px;">
              <button type="button" id="gd-hangar-back" style="padding:7px 14px;border-radius:9px;border:1px solid rgba(56,189,248,0.5);background:rgba(56,189,248,0.16);color:#67e8f9;font-size:12px;font-weight:800;cursor:pointer;">
                → رجوع
              </button>
              <div style="font-size:16px;font-weight:900;color:#e9d5ff;">🛸 اختيار المركبات وترقية الصواريخ</div>
              <div id="gd-hangar-coins" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(251,191,36,0.16);border:1px solid rgba(251,191,36,0.5);font-size:13px;font-weight:800;color:#fbbf24;">
                <span>🪙</span><span>${coins}</span>
              </div>
            </div>

            ${statusMsg ? `<div id="gd-shop-msg" style="width:100%;padding:6px 10px;border-radius:8px;background:rgba(56,189,248,0.15);border:1px solid rgba(56,189,248,0.4);color:#67e8f9;font-size:12px;font-weight:700;text-align:center;">${statusMsg}</div>` : '<div id="gd-shop-msg" style="font-size:12px;color:#cbd5e1;font-weight:600;width:100%;">اختر مركبتك أو قم بترقية عدد الصواريخ لتكسير الأحجار أسرع!</div>'}

            <!-- Fire Count Upgrades (2 / 3 / 4 Missiles) -->
            <div style="width:100%;background:rgba(7,12,28,0.72);border:1px solid rgba(56,189,248,0.3);border-radius:12px;padding:10px 12px;">
              <div style="font-size:13px;font-weight:800;color:#38bdf8;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                <span>🚀 عدد الطلقات (الصواريخ في كل طلقة)</span>
                <span style="font-size:11px;color:#94a3b8;">خصم إعلان -300 عملة لمرة واحدة</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;width:100%;">
                ${FIRE_UPGRADES.map(fu => {
                  const owned = saveData.ownedFires.includes(fu.count);
                  const equipped = saveData.fireCount === fu.count;
                  const discounted = Boolean(saveData.discountedFires[fu.id]);
                  const effPrice = Math.max(0, fu.price - (discounted ? fu.discount : 0));
                  const canAfford = coins >= effPrice;
                  return `
                    <div style="display:flex;flex-direction:column;justify-content:space-between;gap:7px;padding:9px 10px;border-radius:10px;border:2px solid ${equipped ? '#38bdf8' : owned ? 'rgba(56,189,248,0.4)' : 'rgba(251,191,36,0.28)'};background:${equipped ? 'rgba(56,189,248,0.16)' : 'rgba(15,23,48,0.85)'};">
                      <div>
                        <div style="font-size:13px;font-weight:800;color:#f8fafc;">${fu.nameAr}</div>
                        <div style="font-size:10px;color:#94a3b8;margin-top:2px;">${fu.desc}</div>
                        <div style="font-size:11px;font-weight:700;margin-top:4px;color:${owned ? '#4ade80' : '#fbbf24'};">
                          ${owned ? (equipped ? '✓ مُجهّز' : 'مفتوح') : (discounted ? `<del style="opacity:0.6;">${fu.price}</del> ${effPrice} 🪙` : `${fu.price} 🪙`)}
                        </div>
                      </div>
                      <div style="display:flex;gap:5px;">
                        ${owned ? `
                          <button type="button" class="gd-equip-fire" data-count="${fu.count}" style="flex:1;padding:6px 8px;border:none;border-radius:8px;font-size:11px;font-weight:800;cursor:${equipped ? 'default' : 'pointer'};background:${equipped ? 'rgba(56,189,248,0.25)' : 'linear-gradient(135deg,#38bdf8,#0ea5e9)'};color:${equipped ? '#67e8f9' : '#0f172a'};" ${equipped ? 'disabled' : ''}>
                            ${equipped ? '✓ مُختار' : 'تجهيز'}
                          </button>
                        ` : `
                          <button type="button" class="gd-buy-fire" data-id="${fu.id}" style="flex:1;padding:6px 8px;border:none;border-radius:8px;font-size:11px;font-weight:800;background:${canAfford ? 'linear-gradient(135deg,#f59e0b,#d97706)' : '#1e293b'};color:${canAfford ? '#0f172a' : '#94a3b8'};opacity:${canAfford ? '1' : '0.68'};cursor:${canAfford ? 'pointer' : 'not-allowed'};" ${canAfford ? '' : 'disabled'}>
                            شراء ${effPrice} 🪙
                          </button>
                          <button type="button" class="gd-disc-fire" data-id="${fu.id}" style="padding:6px 8px;border-radius:8px;font-size:11px;font-weight:800;background:${discounted ? '#1e293b' : 'rgba(16,185,129,0.18)'};color:${discounted ? '#64748b' : '#4ade80'};border:1px solid ${discounted ? 'rgba(100,116,139,0.35)' : 'rgba(16,185,129,0.55)'};cursor:${discounted ? 'not-allowed' : 'pointer'};" ${discounted ? 'disabled' : ''}>
                            ${discounted ? '✓ -300' : '🎬 -300'}
                          </button>
                        `}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 10 Unlockable Ships + Free Starter -->
            <div style="width:100%;">
              <div style="font-size:13px;font-weight:800;color:#c084fc;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                <span>🛸 أنواع المركبات (10 مركبات مطوّرة بـ 200 🪙 لكل مركبة)</span>
                <span style="font-size:11px;color:#94a3b8;">خصم إعلان -100 عملة لمرة واحدة</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:8px;width:100%;">
                ${SHIP_CATALOG.map(sk => {
                  const owned = saveData.ownedShips.includes(sk.id);
                  const equipped = saveData.selectedShip === sk.id;
                  const discounted = Boolean(saveData.discountedShips[sk.id]);
                  const effPrice = Math.max(0, sk.price - (discounted ? SHIP_AD_DISCOUNT : 0));
                  const canAfford = coins >= effPrice;
                  const spriteSrc = pack[sk.spriteKey] || '';
                  const imgRot = sk.rot ? 'transform:rotate(180deg);' : '';
                  return `
                    <div style="display:flex;flex-direction:column;justify-content:space-between;gap:7px;padding:9px;border-radius:10px;border:2px solid ${equipped ? '#a855f7' : owned ? 'rgba(168,85,247,0.4)' : 'rgba(148,163,184,0.22)'};background:${equipped ? 'rgba(168,85,247,0.18)' : 'rgba(15,23,48,0.82)'};">
                      <div style="display:flex;align-items:center;gap:8px;">
                        <div style="width:42px;height:42px;flex-shrink:0;border-radius:8px;background:rgba(4,7,18,0.75);display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,0.08);">
                          ${spriteSrc ? `<img src="${spriteSrc}" alt="${sk.nameAr}" style="max-width:34px;max-height:34px;object-fit:contain;${imgRot}">` : '🚀'}
                        </div>
                        <div style="min-width:0;">
                          <div style="font-size:12px;font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sk.nameAr}</div>
                          <div style="font-size:10px;font-weight:700;color:${owned ? '#4ade80' : '#fbbf24'};">
                            ${owned ? (equipped ? '✓ مُجهّزة' : 'مملوكة') : (discounted ? `<del style="opacity:0.6;">${sk.price}</del> ${effPrice} 🪙` : `${sk.price} 🪙`)}
                          </div>
                        </div>
                      </div>
                      <div style="display:flex;gap:4px;">
                        ${owned ? `
                          <button type="button" class="gd-equip-ship" data-id="${sk.id}" style="flex:1;padding:5px 6px;border:none;border-radius:7px;font-size:11px;font-weight:800;cursor:${equipped ? 'default' : 'pointer'};background:${equipped ? 'rgba(168,85,247,0.28)' : 'linear-gradient(135deg,#a855f7,#7e22ce)'};color:${equipped ? '#e9d5ff' : '#ffffff'};" ${equipped ? 'disabled' : ''}>
                            ${equipped ? '✓ مُختارة' : 'تجهيز'}
                          </button>
                        ` : `
                          <button type="button" class="gd-buy-ship" data-id="${sk.id}" style="flex:1;padding:5px 6px;border:none;border-radius:7px;font-size:11px;font-weight:800;background:${canAfford ? 'linear-gradient(135deg,#f59e0b,#d97706)' : '#1e293b'};color:${canAfford ? '#0f172a' : '#94a3b8'};opacity:${canAfford ? '1' : '0.68'};cursor:${canAfford ? 'pointer' : 'not-allowed'};" ${canAfford ? '' : 'disabled'}>
                            شراء ${effPrice}
                          </button>
                          <button type="button" class="gd-disc-ship" data-id="${sk.id}" style="padding:5px 6px;border-radius:7px;font-size:10px;font-weight:800;background:${discounted ? '#1e293b' : 'rgba(16,185,129,0.18)'};color:${discounted ? '#64748b' : '#4ade80'};border:1px solid ${discounted ? 'rgba(100,116,139,0.35)' : 'rgba(16,185,129,0.55)'};cursor:${discounted ? 'not-allowed' : 'pointer'};" ${discounted ? 'disabled' : ''}>
                            ${discounted ? '✓ -100' : '🎬 -100'}
                          </button>
                        `}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        `;

        overlay.querySelector('#gd-hangar-back').onclick = () => {
          overlay.remove();
          showStartScreen();
        };

        overlay.querySelectorAll('.gd-equip-ship').forEach(btn => {
          btn.onclick = () => {
            saveData.selectedShip = btn.dataset.id;
            persist();
            playSfx('buy');
            renderHangar('تم تجهيز المركبة!');
          };
        });

        overlay.querySelectorAll('.gd-buy-ship').forEach(btn => {
          btn.onclick = () => {
            const sk = SHIP_CATALOG.find(s => s.id === btn.dataset.id);
            if (!sk || saveData.ownedShips.includes(sk.id)) return;
            const discounted = Boolean(saveData.discountedShips[sk.id]);
            const cost = Math.max(0, sk.price - (discounted ? SHIP_AD_DISCOUNT : 0));
            const cur = getCoins();
            if (cur < cost) {
              renderHangar('عملاتك غير كافية! اجمع العملات بتكسير الأحجار.');
              return;
            }
            setCoins(cur - cost);
            saveData.ownedShips.push(sk.id);
            saveData.selectedShip = sk.id;
            persist();
            updateHUD();
            playSfx('buy');
            renderHangar(`تم شراء وتجهيز ${sk.nameAr}!`);
          };
        });

        overlay.querySelectorAll('.gd-disc-ship').forEach(btn => {
          btn.onclick = () => {
            const id = btn.dataset.id;
            if (saveData.discountedShips[id]) return;
            if (window.ArcadeAds && typeof window.ArcadeAds.showRewarded === 'function') {
              window.ArcadeAds.showRewarded({
                gameId,
                placement: 'ship_discount_100',
                rewardType: 'discount',
                amount: SHIP_AD_DISCOUNT,
                onReward: () => {
                  saveData.discountedShips[id] = true;
                  persist();
                  playSfx('buy');
                  renderHangar('تم تطبيق خصم -100 عملة على المركبة!');
                },
                onUnavailable: () => {
                  renderHangar('الإعلان غير متاح حالياً (بانتظار ربط شبكة الإعلانات).');
                }
              });
            } else {
              renderHangar('الإعلان غير متاح حالياً.');
            }
          };
        });

        overlay.querySelectorAll('.gd-equip-fire').forEach(btn => {
          btn.onclick = () => {
            saveData.fireCount = Number(btn.dataset.count) || 2;
            persist();
            playSfx('buy');
            renderHangar(`تم تفعيل نظام إطلاق ${saveData.fireCount} صواريخ!`);
          };
        });

        overlay.querySelectorAll('.gd-buy-fire').forEach(btn => {
          btn.onclick = () => {
            const fu = FIRE_UPGRADES.find(f => f.id === btn.dataset.id);
            if (!fu || saveData.ownedFires.includes(fu.count)) return;
            const discounted = Boolean(saveData.discountedFires[fu.id]);
            const cost = Math.max(0, fu.price - (discounted ? fu.discount : 0));
            const cur = getCoins();
            if (cur < cost) {
              renderHangar('عملاتك غير كافية لشراء ترقية الصواريخ!');
              return;
            }
            setCoins(cur - cost);
            saveData.ownedFires.push(fu.count);
            saveData.fireCount = fu.count;
            persist();
            updateHUD();
            playSfx('buy');
            renderHangar(`تم فتح وتجهيز ${fu.nameAr}!`);
          };
        });

        overlay.querySelectorAll('.gd-disc-fire').forEach(btn => {
          btn.onclick = () => {
            const id = btn.dataset.id;
            if (saveData.discountedFires[id]) return;
            if (window.ArcadeAds && typeof window.ArcadeAds.showRewarded === 'function') {
              window.ArcadeAds.showRewarded({
                gameId,
                placement: 'fire_upgrade_discount_300',
                rewardType: 'discount',
                amount: FIRE_AD_DISCOUNT,
                onReward: () => {
                  saveData.discountedFires[id] = true;
                  persist();
                  playSfx('buy');
                  renderHangar('تم تطبيق خصم -300 عملة بنجاح!');
                },
                onUnavailable: () => {
                  renderHangar('الإعلان غير متاح حالياً (بانتظار ربط شبكة الإعلانات).');
                }
              });
            } else {
              renderHangar('الإعلان غير متاح حالياً.');
            }
          };
        });
      }

      renderHangar();
      viewport.appendChild(overlay);
    }

    function populateBackdropStage(lvl) {
      stageCoins = 0;
      distanceTraveled = 0;
      stageLength = 1900 + (lvl - 1) * 580;
      shakeTimer = 0;
      shootCooldown = 0;

      const shipDef = getActiveShipDef();
      ship = {
        x: W * 0.5,
        y: H - 72,
        w: shipDef.isRocket ? 30 : 48,
        h: shipDef.isRocket ? 58 : 48,
        hp: 3,
        invuln: 0,
        spriteKey: shipDef.spriteKey,
        rot: shipDef.rot || 0,
        engineCol: shipDef.engineCol || '#38bdf8',
        forwardSpeed: 138 + Math.min(130, (lvl - 1) * 18)
      };

      bullets = [];
      particles = [];
      floatTexts = [];
      rocks = [];

      // Scale rock distribution slightly to wide screens while maintaining clean dodging lanes
      const widthScale = Math.max(0.85, Math.min(1.65, W / 520));
      const rockCount = Math.round((14 + (lvl - 1) * 5 + stageLength / 190) * widthScale);
      const incomingChance = Math.min(0.55, 0.14 + (lvl - 1) * 0.10);
      const meteorKeys = ['meteor1', 'meteor2', 'meteor3', 'meteor4'];
      for (let i = 0; i < rockCount; i++) {
        const worldY = 280 + (i / rockCount) * (stageLength - 420) + (Math.random() - 0.5) * 65;
        const sizeTier = Math.random();
        const isLarge = sizeTier > Math.max(0.58, 0.86 - lvl * 0.04);
        const radius = isLarge ? (24 + Math.random() * 6) : (15 + Math.random() * 6);
        const maxHp = isLarge ? (2 + Math.floor(lvl / 2)) : (lvl >= 4 && Math.random() > 0.55 ? 2 : 1);
        const isIncoming = i > 1 && Math.random() < incomingChance;
        rocks.push({
          x: radius + 16 + Math.random() * Math.max(40, W - (radius + 16) * 2),
          worldY,
          vx: (lvl >= 2 && Math.random() > 0.50) ? (Math.random() - 0.5) * (40 + lvl * 8) : 0,
          vy: isIncoming ? (78 + Math.min(120, lvl * 20) + Math.random() * 35) : 0,
          isIncoming,
          radius,
          hp: maxHp,
          maxHp,
          rot: Math.random() * 6.28,
          rVel: (Math.random() - 0.5) * (isIncoming ? 4.2 : 2.2),
          spriteKey: meteorKeys[i % meteorKeys.length],
          hitFlash: 0,
          broken: false
        });
      }
    }

    function buildStage(lvl) {
      viewport.querySelectorAll('.ad-rescue-overlay, .game-over-overlay, #gd-start-overlay, #gd-hangar-overlay').forEach(el => el.remove());
      level = lvl;
      saveData.level = lvl;
      persist();

      state = 'playing';
      populateBackdropStage(lvl);
      if (!stars) initStars();
      updateHUD();
    }

    function spawnBurst(x, y, col, count = 10) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 175;
        particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 2 + Math.random() * 3.5,
          col,
          life: 0.45 + Math.random() * 0.35
        });
      }
    }

    function fireWeapon() {
      if (state !== 'playing' || shootCooldown > 0) return;
      shootCooldown = Math.max(0.11, 0.165 - level * 0.004);
      const count = saveData.fireCount || 2;
      if (count >= 4) {
        bullets.push({ x: ship.x - 18, y: ship.y - 16, vy: -540 });
        bullets.push({ x: ship.x - 6, y: ship.y - 24, vy: -540 });
        bullets.push({ x: ship.x + 6, y: ship.y - 24, vy: -540 });
        bullets.push({ x: ship.x + 18, y: ship.y - 16, vy: -540 });
      } else if (count === 3) {
        bullets.push({ x: ship.x - 14, y: ship.y - 18, vy: -530 });
        bullets.push({ x: ship.x, y: ship.y - 24, vy: -530 });
        bullets.push({ x: ship.x + 14, y: ship.y - 18, vy: -530 });
      } else {
        // Default: 2 missiles per shot
        bullets.push({ x: ship.x - 11, y: ship.y - 20, vy: -520 });
        bullets.push({ x: ship.x + 11, y: ship.y - 20, vy: -520 });
      }
      playSfx('laser');
    }

    function showEndOverlay(won) {
      stopMusic();
      viewport.querySelectorAll('.game-over-overlay').forEach(el => el.remove());

      const nextBank = getCoins() + stageCoins;
      saveData.totalCoins = nextBank;
      saveData.totalRocks += stageCoins;

      if (won) {
        saveData.points += WIN_POINTS;
        saveData.completedStages = (saveData.completedStages || 0) + 1;
        saveData.level = level + 1;
      }
      persist();

      if (window.StorageModule) {
        window.StorageModule.saveHighScore(gameId, saveData.points);
        if (won) {
          window.StorageModule.recordWin(gameId, {
            score: saveData.points,
            stage: level + 1,
            absoluteCoins: saveData.totalCoins,
            hearts: ship.hp
          });
        } else {
          window.StorageModule.recordLoss(gameId, {
            score: saveData.points,
            stage: level,
            absoluteCoins: saveData.totalCoins,
            hearts: 0
          });
        }
      }
      updateHUD();

      const needsAutoAd = won && (saveData.completedStages % 3 === 0);
      const overlay = document.createElement('div');
      overlay.className = 'game-over-overlay';
      if (won) {
        overlay.innerHTML = `
          <div class="game-over-card" dir="rtl">
            <div class="new-record-tag">🏁 اجتزت خط النهاية!</div>
            <h2 class="game-over-title" style="color:#10b981;">🎉 فوز في المرحلة ${level}!</h2>
            <p style="font-size:13px;color:var(--text-secondary);margin:2px 0 8px;">حصلت على +${WIN_POINTS} نقطة لترتيب المتصدرين!</p>
            <div class="game-over-score-row">
              <div class="go-stat"><span class="stat-lbl">الأحجار المكسورة</span><span class="stat-num" style="color:#f59e0b;">+${stageCoins} 🪙</span></div>
              <div class="go-stat"><span class="stat-lbl">رصيدك</span><span class="stat-num" style="color:#10b981;">${saveData.totalCoins} 🪙</span></div>
              <div class="go-stat"><span class="stat-lbl">مجموع النقاط</span><span class="stat-num" style="color:#fde047;">${saveData.points}</span></div>
            </div>
            <div style="display:flex;gap:8px;width:100%;">
              <button class="stage-btn-primary restart-btn" id="gd-next-btn" style="flex:1;">المرحلة التالية (${level + 1}) ←</button>
              <button class="hud-restart-btn" id="gd-end-menu" style="padding:10px 14px;font-size:13px;">🏠 القائمة</button>
            </div>
          </div>
        `;
        viewport.appendChild(overlay);
        overlay.querySelector('#gd-next-btn').onclick = () => {
          const proceed = () => {
            buildStage(level + 1);
            startMusic();
          };
          if (needsAutoAd && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'every_3_stages',
              onClose: proceed
            });
          } else {
            proceed();
          }
        };
        overlay.querySelector('#gd-end-menu').onclick = () => showStartScreen();
      } else {
        overlay.innerHTML = `
          <div class="game-over-card" dir="rtl">
            <h2 class="game-over-title" style="color:#ef4444;">💥 تحطمت المركبة!</h2>
            <div class="game-over-score-row">
              <div class="go-stat"><span class="stat-lbl">الأحجار المكسورة</span><span class="stat-num" style="color:#f59e0b;">+${stageCoins} 🪙</span></div>
              <div class="go-stat"><span class="stat-lbl">رصيدك</span><span class="stat-num" style="color:#10b981;">${saveData.totalCoins} 🪙</span></div>
              <div class="go-stat"><span class="stat-lbl">النقاط</span><span class="stat-num" style="color:#fde047;">${saveData.points}</span></div>
            </div>
            <div style="display:flex;gap:8px;width:100%;">
              <button class="stage-btn-primary restart-btn" id="gd-retry-btn" style="flex:1;">↻ إعادة المرحلة ${level}</button>
              <button class="hud-restart-btn" id="gd-lost-menu" style="padding:10px 14px;font-size:13px;">🏠 القائمة</button>
            </div>
          </div>
        `;
        viewport.appendChild(overlay);
        overlay.querySelector('#gd-retry-btn').onclick = () => {
          buildStage(level);
          startMusic();
        };
        overlay.querySelector('#gd-lost-menu').onclick = () => showStartScreen();
      }
    }

    function update(dt) {
      if (state === 'start' || state === 'hangar') {
        for (const st of stars) {
          st.y += st.spd * 0.45 * dt;
          if (st.y > H) { st.y = -4; st.x = Math.random() * W; }
        }
        return;
      }
      if (state !== 'playing') return;

      const spdBoost = ship.forwardSpeed / 135;
      for (const st of stars) {
        st.y += st.spd * spdBoost * dt;
        if (st.y > H) { st.y = -4; st.x = Math.random() * W; }
      }

      if (shakeTimer > 0) shakeTimer -= dt;
      if (shootCooldown > 0) shootCooldown -= dt;
      if (ship.invuln > 0) ship.invuln -= dt;

      distanceTraveled += ship.forwardSpeed * dt;

      const moveSpd = 320;
      if (keys.left) ship.x -= moveSpd * dt;
      if (keys.right) ship.x += moveSpd * dt;
      if (keys.up) ship.y -= moveSpd * 0.78 * dt;
      if (keys.down) ship.y += moveSpd * 0.78 * dt;
      if (floatStick && floatStick.isActive()) {
        const jv = floatStick.getVector();
        if (jv.strength > 0.08) {
          ship.x += jv.x * moveSpd * 1.15 * dt;
          ship.y += jv.y * moveSpd * 0.9 * dt;
        }
        fireWeapon();
      } else if (!keys.left && !keys.right && pointerActive) {
        ship.x += (pointerX - ship.x) * Math.min(1, dt * 13);
        ship.y += (pointerY - ship.y) * Math.min(1, dt * 11);
      }
      ship.x = Math.max(ship.w * 0.5 + 8, Math.min(W - ship.w * 0.5 - 8, ship.x));
      ship.y = Math.max(H * 0.35, Math.min(H - ship.h * 0.5 - 12, ship.y));

      if (keys.fire || pointerActive) fireWeapon();

      for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y += bullets[i].vy * dt;
        if (bullets[i].y < -30) bullets.splice(i, 1);
      }

      for (const rk of rocks) {
        if (rk.broken) continue;
        rk.rot += rk.rVel * dt;
        if (rk.hitFlash > 0) rk.hitFlash -= dt;
        if (rk.vx !== 0) {
          rk.x += rk.vx * dt;
          if (rk.x < rk.radius + 8 || rk.x > W - rk.radius - 8) rk.vx = -rk.vx;
        }
        if (rk.vy > 0 && (rk.worldY - distanceTraveled) < ship.y + 130) {
          rk.worldY -= rk.vy * dt;
        }
        const screenY = ship.y - (rk.worldY - distanceTraveled);
        if (screenY < -60 || screenY > H + 70) continue;

        for (let b = bullets.length - 1; b >= 0; b--) {
          const bl = bullets[b];
          if (Math.hypot(bl.x - rk.x, bl.y - screenY) <= rk.radius + 8) {
            bullets.splice(b, 1);
            rk.hp--;
            rk.hitFlash = 0.10;
            spawnBurst(bl.x, bl.y, '#fbbf24', 5);
            if (rk.hp <= 0) {
              rk.broken = true;
              stageCoins += 1; // Strictly 1 coin per broken asteroid
              playSfx('rockBreak');
              spawnBurst(rk.x, screenY, '#b45309', 12);
              spawnBurst(rk.x, screenY, '#facc15', 6);
              floatTexts.push({ x: rk.x, y: screenY - 6, text: '+1 🪙', color: '#fde047', life: 0.85 });
              updateHUD();
              break;
            } else {
              playSfx('rockHit');
            }
          }
        }
        if (rk.broken) continue;

        if (ship.invuln <= 0 && Math.hypot(rk.x - ship.x, screenY - ship.y) <= rk.radius + 16) {
          rk.broken = true;
          ship.hp--;
          ship.invuln = 1.1;
          shakeTimer = 0.28;
          playSfx('damage');
          spawnBurst(ship.x, ship.y, '#ef4444', 18);
          if (ship.hp <= 0) {
            state = 'lost';
            showEndOverlay(false);
            return;
          }
        }
      }

      const finishScreenY = ship.y - (stageLength - distanceTraveled);
      if (finishScreenY >= ship.y - 12) {
        state = 'won';
        playSfx('win');
        spawnBurst(ship.x, ship.y, '#10b981', 26);
        showEndOverlay(true);
        return;
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const ft = floatTexts[i];
        ft.y -= 36 * dt;
        ft.life -= dt;
        if (ft.life <= 0) floatTexts.splice(i, 1);
      }
    }

    function render(nowSec) {
      const sx = shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      const sy = shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      ctx.save();
      ctx.translate(sx, sy);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#040712');
      bgGrad.addColorStop(0.55, '#0b132b');
      bgGrad.addColorStop(1, '#111a33');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-10, -10, W + 20, H + 20);

      for (const st of stars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${st.alpha})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const finishScreenY = ship.y - (stageLength - distanceTraveled);
      if (finishScreenY > -50 && finishScreenY < H + 50) {
        const cell = 14;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < Math.ceil(W / cell); c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#10b981';
            ctx.fillRect(c * cell, finishScreenY + r * cell - cell, cell, cell);
          }
        }
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🏁 FINISH LINE · STAGE ${level} 🏁`, W * 0.5, finishScreenY - 20);
      }

      for (const rk of rocks) {
        if (rk.broken) continue;
        const screenY = ship.y - (rk.worldY - distanceTraveled);
        if (screenY < -60 || screenY > H + 70) continue;

        ctx.save();
        ctx.translate(rk.x, screenY);
        if (rk.isIncoming) {
          ctx.fillStyle = 'rgba(249, 115, 22, 0.28)';
          ctx.beginPath();
          ctx.ellipse(0, -rk.radius * 0.45, rk.radius * 0.85, rk.radius * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.rotate(rk.rot);
        const img = sprites[rk.spriteKey];
        if (img && img.complete && img.naturalWidth > 0) {
          const d = rk.radius * 2.15;
          ctx.drawImage(img, -d * 0.5, -d * 0.5, d, d);
        } else {
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.arc(0, 0, rk.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        if (rk.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.beginPath();
          ctx.arc(0, 0, rk.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        if (rk.maxHp > 1) {
          const bw = rk.radius * 1.4;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(rk.x - bw * 0.5, screenY + rk.radius + 4, bw, 4);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(rk.x - bw * 0.5, screenY + rk.radius + 4, bw * (rk.hp / rk.maxHp), 4);
        }
      }

      const mImg = sprites.missile;
      for (const b of bullets) {
        if (mImg && mImg.complete && mImg.naturalWidth > 0) {
          ctx.drawImage(mImg, b.x - 6, b.y - 12, 12, 24);
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(b.x - 2.5, b.y - 10, 5, 16);
        }
      }

      if (ship.invuln <= 0 || Math.floor(nowSec * 16) % 2 === 0) {
        ctx.save();
        ctx.translate(ship.x, ship.y);

        const tImg = sprites.thruster;
        const flicker = 0.85 + Math.sin(nowSec * 36) * 0.18;
        if (tImg && tImg.complete && tImg.naturalWidth > 0) {
          ctx.drawImage(tImg, -8, ship.h * 0.36, 16, 22 * flicker);
        } else {
          ctx.fillStyle = ship.engineCol || '#38bdf8';
          ctx.beginPath();
          ctx.arc(0, ship.h * 0.45, 6 * flicker, 0, Math.PI * 2);
          ctx.fill();
        }

        if (ship.rot) ctx.rotate(ship.rot);
        const sImg = sprites[ship.spriteKey];
        if (sImg && sImg.complete && sImg.naturalWidth > 0) {
          ctx.drawImage(sImg, -ship.w * 0.5, -ship.h * 0.5, ship.w, ship.h);
        } else {
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.moveTo(0, -20); ctx.lineTo(-18, 16); ctx.lineTo(18, 16); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 2));
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const ft of floatTexts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.5));
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      if (state === 'playing') {
        const prog = Math.max(0, Math.min(1, distanceTraveled / stageLength));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.roundRect(12, 10, W - 24, 24, 12);
        ctx.fill();

        ctx.fillStyle = '#334155';
        ctx.fillRect(24, 19, Math.max(60, W - 188), 6);
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(24, 19, Math.max(60, W - 188) * prog, 6);

        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`🪙 ${stageCoins}`, W - 76, 26);
        ctx.fillStyle = '#f87171';
        ctx.fillText('❤️'.repeat(Math.max(0, ship.hp)), W - 22, 26);
      }

      ctx.restore();
    }

    function loop(now = performance.now()) {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      update(dt);
      render(now / 1000);
      animId = requestAnimationFrame(loop);
    }

    function toCanvasPt(cx, cy) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((cx - rect.left) / (rect.width || 1)) * W,
        y: ((cy - rect.top) / (rect.height || 1)) * H
      };
    }

    const floatStick = (window.MobileControls && typeof window.MobileControls.attachJoystick === 'function')
      ? window.MobileControls.attachJoystick(canvas, {
          overlayHost: viewport,
          deadzone: 0.1,
          maxRadius: 44,
          filter: () => state === 'playing',
          onStart: () => { getAudio(); startMusic(); fireWeapon(); }
        })
      : null;

    function onPointerDown(e) {
      if (state !== 'playing') return;
      if (e.pointerType === 'touch' && floatStick) return;
      getAudio();
      startMusic();
      const pt = toCanvasPt(e.clientX, e.clientY);
      pointerActive = true;
      pointerX = pt.x;
      pointerY = Math.max(H * 0.42, Math.min(H - 35, pt.y));
      fireWeapon();
    }

    function onPointerMove(e) {
      if (state !== 'playing') return;
      if (!pointerActive && e.pointerType === 'touch') return;
      const pt = toCanvasPt(e.clientX, e.clientY);
      pointerX = pt.x;
      if (pointerActive) pointerY = Math.max(H * 0.42, Math.min(H - 35, pt.y));
    }

    function onPointerUp() { pointerActive = false; }

    function setKey(k, down) {
      const key = k.toLowerCase();
      if (key === 'arrowleft' || key === 'a') keys.left = down;
      if (key === 'arrowright' || key === 'd') keys.right = down;
      if (key === 'arrowup' || key === 'w') keys.up = down;
      if (key === 'arrowdown' || key === 's') keys.down = down;
      if (key === ' ' || key === 'b') keys.fire = down;
    }

    let lastNativeKeyMs = 0;
    function onKeyDown(e) {
      if (state !== 'playing') return;
      lastNativeKeyMs = Date.now();
      getAudio();
      startMusic();
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      setKey(e.key, true);
    }

    function onKeyUp(e) { setKey(e.key, false); }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', resizePlayfield);

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => resizePlayfield());
      ro.observe(viewport);
    }
    const offGdVp = (window.MobileControls && typeof window.MobileControls.onViewportChange === 'function')
      ? window.MobileControls.onViewportChange(resizePlayfield)
      : (() => () => {})();

    if (menuBtn) menuBtn.onclick = () => {
      menuBtn.blur();
      showStartScreen();
    };
    if (muteBtn) muteBtn.onclick = () => {
      muteBtn.blur();
      saveData.muted = !saveData.muted;
      persist();
      if (saveData.muted) stopMusic();
      else if (state === 'playing') startMusic();
      updateHUD();
    };
    if (restartBtn) restartBtn.onclick = () => {
      restartBtn.blur();
      buildStage(level);
      startMusic();
    };

    resizePlayfield();
    showStartScreen();
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey: (key) => {
        if (state !== 'playing' || Date.now() - lastNativeKeyMs < 40) return;
        getAudio();
        setKey(key, true);
        if (key === ' ' || key.toLowerCase() === 'b') fireWeapon();
        setTimeout(() => setKey(key, false), 140);
      },
      destroy: () => {
        cancelAnimationFrame(animId);
        stopMusic();
        if (floatStick) floatStick.destroy();
        if (offGdVp) offGdVp();
        if (ro) ro.disconnect();
        if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', resizePlayfield);
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.GalaxyDefenderGame = GalaxyDefenderGame;
}
