/**
 * ArcadeNexus - Crossy Hopper (Kenney Pixel Vehicle Edition)
 * Progressive Multi-Lane Highway Crossing:
 * - Level 1 starts at 5 lanes, expanding cleanly up to 8 lanes (Level 4)
 * - Level 5+: 8 lanes split by a safe Middle Sidewalk (4 + median + 4)
 * - Level 6+: 1-2 ultra-fast speeder cars appear alongside regular traffic
 * - No hearts: crash before median restarts the stage; crash after crossing median allows watching a Rewarded Ad to resume at the median (or restarting the stage)
 * - Automatic Interstitial Ad hook every 3 cleared stages
 * - Direct gameplay (no start lobby) with a small current-stage indicator on the left
 */

const CrossyHopperGame = (function () {
  const VEHICLE_CATALOG = [
    { key: 'cycle',         w: 32, h: 22, speedMult: 1.30 },
    { key: 'sports_red',    w: 44, h: 24, speedMult: 1.25 },
    { key: 'sports_yellow', w: 44, h: 24, speedMult: 1.25 },
    { key: 'taxi',          w: 46, h: 26, speedMult: 1.05 },
    { key: 'police',        w: 48, h: 26, speedMult: 1.18 },
    { key: 'sedan_blue',    w: 46, h: 26, speedMult: 1.00 },
    { key: 'suv_green',     w: 48, h: 28, speedMult: 0.96 },
    { key: 'van',           w: 52, h: 28, speedMult: 0.90 },
    { key: 'hotdog',        w: 54, h: 32, speedMult: 0.85 },
    { key: 'ambulance',     w: 56, h: 30, speedMult: 1.12 },
    { key: 'truckdelivery', w: 62, h: 32, speedMult: 0.82 },
    { key: 'firetruck',     w: 66, h: 32, speedMult: 0.92 },
    { key: 'bus_school',    w: 68, h: 30, speedMult: 0.80 },
    { key: 'bus',           w: 70, h: 30, speedMult: 0.78 }
  ];

  const FAST_KEYS = ['sports_red', 'sports_yellow', 'police'];

  function create(container) {
    const gameId = 'crossy-road';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;

    // Load bundled base64 sprites cleanly
    const pack = window.CROSSY_SPRITES || {};
    const sprites = {};
    for (const [k, src] of Object.entries(pack)) {
      const img = new Image();
      img.src = src;
      sprites[k] = img;
    }

    const STORAGE_KEY = 'arcadenexus_crossy_save';
    let saveData = { level: 1, completedStages: 0, muted: false };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (saved && typeof saved === 'object') {
        saveData = {
          level: Math.max(1, Number(saved.level) || 1),
          completedStages: Math.max(0, Number(saved.completedStages) || 0),
          muted: Boolean(saved.muted)
        };
      }
    } catch (_) {}

    function persistSave() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    let muted = saveData.muted;
    let audioCtx = null;
    let noiseBuffer = null;
    let lastPassMs = 0;
    let lastHornMs = 0;

    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      if (!noiseBuffer && audioCtx) {
        const len = Math.floor(audioCtx.sampleRate * 0.6);
        noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      return audioCtx;
    }

    function playAudio(type, isHeavy = false) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      if (type === 'carPass') {
        if (!noiseBuffer) return;
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = isHeavy ? 1.8 : 2.4;
        const baseFreq = isHeavy ? 320 : 620;
        filter.frequency.setValueAtTime(baseFreq * 1.35, now);
        filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.22);

        const gain = ac.createGain();
        const peak = isHeavy ? 0.055 : 0.04;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

        src.connect(filter).connect(gain).connect(ac.destination);
        src.start(now);
        src.stop(now + 0.25);
        return;
      }

      if (type === 'horn') {
        const f1 = isHeavy ? 246.94 : 392.0;
        const f2 = isHeavy ? 311.13 : 493.88;
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = isHeavy ? 950 : 1450;

        const gain = ac.createGain();
        const peak = isHeavy ? 0.048 : 0.038;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.015);
        gain.gain.setValueAtTime(peak * 0.85, now + 0.11);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

        filter.connect(gain).connect(ac.destination);
        [f1, f2].forEach((freq) => {
          const osc = ac.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          osc.connect(filter);
          osc.start(now);
          osc.stop(now + 0.19);
        });
        return;
      }

      if (type === 'crash' || type === 'hit') {
        const sub = ac.createOscillator();
        const subGain = ac.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(140, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.28);
        subGain.gain.setValueAtTime(0.24, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        sub.connect(subGain).connect(ac.destination);
        sub.start(now);
        sub.stop(now + 0.31);

        const metal = ac.createOscillator();
        const metalGain = ac.createGain();
        metal.type = 'square';
        metal.frequency.setValueAtTime(290, now);
        metal.frequency.exponentialRampToValueAtTime(75, now + 0.16);
        metalGain.gain.setValueAtTime(0.09, now);
        metalGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        metal.connect(metalGain).connect(ac.destination);
        metal.start(now);
        metal.stop(now + 0.18);

        if (noiseBuffer) {
          const src = ac.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1100, now);
          bp.frequency.exponentialRampToValueAtTime(280, now + 0.34);
          bp.Q.value = 1.1;
          const nGain = ac.createGain();
          nGain.gain.setValueAtTime(0.22, now);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
          src.connect(bp).connect(nGain).connect(ac.destination);
          src.start(now);
          src.stop(now + 0.37);
        }
        return;
      }

      if (type === 'hop' || type === 'jump') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.1);
        return;
      }

      if (type === 'bump' || type === 'beep') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.1);
        return;
      }

      if (type === 'checkpoint') {
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
          const t = now + idx * 0.06;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          osc.connect(gain).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.19);
        });
        return;
      }

      if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const t = now + idx * 0.065;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          osc.connect(gain).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.23);
        });
      }
    }

    function sfx(type, isHeavy = false) {
      playAudio(type, isHeavy);
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" style="flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">🚦 Crossy Hopper</span></div>
          <div class="hud-item"><span class="hud-label">STAGE</span><span class="hud-val text-cyan" id="ch-stage">${saveData.level}</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-val text-amber" id="ch-score">0</span></div>
          <div class="hud-item"><span class="hud-label">RECORD</span><span class="hud-val" id="ch-best">${highScore}</span></div>
          <div class="hud-item" style="display:flex;gap:8px;align-items:center;">
            <button class="hud-restart-btn" id="ch-mute-btn" title="Toggle Sound">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="ch-restart" title="Restart Stage">↻ Restart</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="ch-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#ch-viewport');
    const stageEl = container.querySelector('#ch-stage');
    const scoreEl = container.querySelector('#ch-score');
    const bestEl = container.querySelector('#ch-best');
    const muteBtn = container.querySelector('#ch-mute-btn');
    const restartBtn = container.querySelector('#ch-restart');

    const W = 520;
    const H = 500;
    const dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1.5));
    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas';
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.cssText = 'display:block;border-radius:10px;cursor:pointer;touch-action:manipulation;';
    viewport.appendChild(canvas);
    if (window.kozoFitBox) window.kozoFitBox(canvas, viewport, W, H, { padX: 8, padY: 8 });
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let level = saveData.level;
    let score = 0;
    let player, lanes, barriers, particles, floatTexts, animId, isGameOver, isTransitioning;
    let roadTop = 62;
    let roadBot = 438;
    let laneH = 60;
    let hasMedian = false;
    let medianY = 0;
    let crossedMedian = false;
    let stepCount = 0;
    let lastTime = performance.now();

    function updateHUD() {
      if (stageEl) stageEl.textContent = level;
      if (scoreEl) scoreEl.textContent = score;
      if (window.StorageModule && bestEl) {
        bestEl.textContent = Math.max(window.StorageModule.getHighScore(gameId), score);
      }
    }

    function buildLevel(lvl, resetScore = false) {
      viewport.querySelectorAll('.game-over-overlay, .ad-rescue-overlay').forEach(el => el.remove());
      level = lvl;
      saveData.level = lvl;
      persistSave();
      if (resetScore) score = 0;
      isGameOver = false;
      isTransitioning = false;
      crossedMedian = false;
      particles = [];
      floatTexts = [];

      // Stage Progression:
      // Lvl 1: 5 lanes, Lvl 2: 6 lanes, Lvl 3: 7 lanes, Lvl 4: 8 lanes,
      // Lvl 5+: 8 lanes + middle sidewalk (4 lower lanes + median + 4 upper lanes)
      // Lvl 6+: adds 1-2 ultra-fast cars alongside normal traffic
      const laneCount = lvl === 1 ? 5 : lvl === 2 ? 6 : lvl === 3 ? 7 : 8;
      hasMedian = lvl >= 5;
      const totalRows = laneCount + (hasMedian ? 1 : 0);
      const maxRoadH = Math.min(376, totalRows * 60);
      roadTop = Math.round((H - maxRoadH) * 0.5);
      roadBot = H - roadTop;
      laneH = (roadBot - roadTop) / totalRows;
      medianY = hasMedian ? roadTop + 4.5 * laneH : 0;

      const startY = roadBot + laneH * 0.5;
      player = {
        x: W * 0.5,
        y: startY,
        fromX: W * 0.5,
        fromY: startY,
        toX: W * 0.5,
        toY: startY,
        hopT: 1,
        dir: 1, // 1 = right, -1 = left
        w: 26,
        h: 30,
        stepX: 34,
        stepY: laneH
      };

      // Choose 1-2 dedicated ultra-fast speeder lanes starting at Stage 6+
      const fastLaneSet = new Set();
      if (lvl >= 6) {
        const fastCount = lvl >= 8 ? 2 : 1;
        const firstFast = (lvl * 3) % laneCount;
        fastLaneSet.add(firstFast);
        if (fastCount === 2) {
          // Put second speeder on the opposite half (above vs below median) for balance
          const secondFast = firstFast < 4 ? (4 + ((lvl + 1) % 4)) : ((lvl + 1) % 4);
          fastLaneSet.add(secondFast);
        }
      }

      lanes = [];
      for (let i = 0; i < laneCount; i++) {
        const visualRow = (hasMedian && i >= 4) ? i + 1 : i;
        const yCenter = roadTop + laneH * (visualRow + 0.5);
        const dir = i % 2 === 0 ? 1 : -1;
        const isFastLane = fastLaneSet.has(i);
        const baseSpeed = (82 + Math.min(130, (lvl - 1) * 18) + (i % 3) * 16) * dir;
        const vehicles = [];
        const laneSeedOffset = (lvl * 3 + i * 5) % VEHICLE_CATALOG.length;

        if (isFastLane) {
          // Single ultra-fast speeder slicing cleanly across this lane
          const fKey = FAST_KEYS[(lvl + i) % FAST_KEYS.length];
          const vDef = VEHICLE_CATALOG.find(c => c.key === fKey) || VEHICLE_CATALOG[1];
          const fastSpeed = (335 + Math.min(95, (lvl - 6) * 16)) * dir;
          vehicles.push({
            x: dir > 0 ? 95 : W - 95,
            y: yCenter,
            w: vDef.w,
            h: vDef.h,
            key: vDef.key,
            speed: fastSpeed,
            isFast: true
          });
        } else {
          const carsPerLane = lvl >= 3 ? 3 : 2;
          for (let v = 0; v < carsPerLane; v++) {
            const vDef = VEHICLE_CATALOG[(laneSeedOffset + v * 3 + i) % VEHICLE_CATALOG.length];
            const spacing = (W + 140) / carsPerLane;
            let vx = ((v * spacing + i * 115 + lvl * 47) % (W + 120)) - 40;
            if (i === laneCount - 1 && Math.abs(vx - W * 0.5) < 75) vx += 95;
            vehicles.push({
              x: vx,
              y: yCenter,
              w: vDef.w,
              h: vDef.h,
              key: vDef.key,
              speed: baseSpeed * vDef.speedMult,
              isFast: false
            });
          }
        }
        lanes.push({ laneIdx: i, visualRow, yCenter, h: laneH, dir, isFastLane, vehicles });
      }

      // Road Barriers in Advanced Stages (Level 2+), kept off fast lanes and median
      barriers = [];
      if (lvl >= 2) {
        const barrierCount = Math.min(9, 2 + (lvl - 1) * 2);
        const safeCorridorX = 110 + ((lvl * 83) % (W - 220));
        const safeLanes = lanes.filter(ln => !ln.isFastLane);
        for (let b = 0; b < barrierCount && safeLanes.length > 0; b++) {
          const ln = safeLanes[b % safeLanes.length];
          let bx = 56 + ((b * 137 + lvl * 61) % (W - 112));
          if (Math.abs(bx - safeCorridorX) < 54) {
            bx = bx < safeCorridorX ? Math.max(40, safeCorridorX - 70) : Math.min(W - 40, safeCorridorX + 70);
          }
          if (ln.laneIdx === laneCount - 1 && Math.abs(bx - W * 0.5) < 46) {
            bx = bx < W * 0.5 ? Math.max(36, W * 0.5 - 56) : Math.min(W - 36, W * 0.5 + 56);
          }
          barriers.push({
            x: bx,
            y: ln.yCenter,
            w: 32,
            h: 20,
            hasSign: b % 2 === 0
          });
        }
      }

      updateHUD();
    }

    function spawnDust(x, y, col = '#cbd5e1', count = 6) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 24 + Math.random() * 52;
        particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 2 + Math.random() * 2.5,
          col,
          life: 0.35 + Math.random() * 0.2
        });
      }
    }

    function resumeAtMedian() {
      viewport.querySelectorAll('.game-over-overlay').forEach(el => el.remove());
      isGameOver = false;
      player.x = W * 0.5;
      player.y = medianY;
      player.fromX = player.x;
      player.fromY = player.y;
      player.toX = player.x;
      player.toY = player.y;
      player.hopT = 1;
      player.dir = 1;
      sfx('checkpoint');
      spawnDust(player.x, player.y, '#4ade80', 10);
    }

    function showGameOverModal() {
      viewport.querySelectorAll('.game-over-overlay').forEach(el => el.remove());
      if (window.StorageModule) {
        window.StorageModule.saveHighScore(gameId, score);
        window.StorageModule.recordLoss(gameId, { score, stage: level });
      }
      updateHUD();

      const canAdMedianResume = hasMedian && crossedMedian;
      const overlay = document.createElement('div');
      overlay.className = 'game-over-overlay';
      overlay.innerHTML = `
        <div class="game-over-card" style="max-width:340px;background:linear-gradient(165deg,#0f172a,#1e293b);border:1.5px solid rgba(56,189,248,0.38);color:#f8fafc;" dir="rtl">
          <h2 class="game-over-title" style="color:#f87171;">💥 حادث مروري!</h2>
          <p style="font-size:12px;color:#cbd5e1;margin:0 0 8px;">
            ${canAdMedianResume
              ? 'لقد قطعت الرصيف الأوسط — شاهد إعلاناً للعودة إلى الرصيف أو أعد المرحلة.'
              : `ستعيد المرحلة ${level} من البداية`}
          </p>
          <div class="game-over-score-row">
            <div class="go-stat"><span class="stat-lbl">المرحلة</span><span class="stat-num" style="color:#38bdf8;">${level}</span></div>
            <div class="go-stat"><span class="stat-lbl">النقاط</span><span class="stat-num" style="color:#f59e0b;">${score}</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;width:100%;">
            ${canAdMedianResume ? `
              <button type="button" class="stage-btn-primary restart-btn" id="ch-ad-median-btn" style="background:linear-gradient(135deg,#22c55e,#16a34a);color:#ffffff;border:none;padding:11px 16px;border-radius:10px;font-weight:800;">
                🎬 شاهد إعلان للعودة إلى الرصيف
              </button>
            ` : ''}
            <button type="button" class="restart-btn" id="ch-retry-btn" style="padding:11px 16px;border-radius:10px;font-weight:800;cursor:pointer;${canAdMedianResume ? 'background:rgba(148,163,184,0.18);color:#f8fafc;border:1px solid rgba(148,163,184,0.45);' : 'background:linear-gradient(135deg,#f97316,#ea580c);color:#ffffff;border:none;'}">
              ↻ إعادة المرحلة ${level}
            </button>
          </div>
          <div id="ch-ad-status" style="display:none;font-size:11px;color:#fca5a5;margin-top:8px;"></div>
        </div>
      `;
      viewport.appendChild(overlay);

      const adBtn = overlay.querySelector('#ch-ad-median-btn');
      const statusEl = overlay.querySelector('#ch-ad-status');
      if (adBtn) {
        adBtn.onclick = () => {
          if (window.ArcadeAds && typeof window.ArcadeAds.showRewarded === 'function') {
            window.ArcadeAds.showRewarded({
              gameId,
              placement: 'crossy_median_revive',
              rewardType: 'median_checkpoint',
              amount: 1,
              onReward: () => resumeAtMedian(),
              onUnavailable: () => {
                if (statusEl) {
                  statusEl.textContent = 'الإعلان غير متاح حالياً (بانتظار ربط شبكة الإعلانات).';
                  statusEl.style.display = 'block';
                }
              }
            });
          } else if (statusEl) {
            statusEl.textContent = 'الإعلان غير متاح حالياً.';
            statusEl.style.display = 'block';
          }
        };
      }

      overlay.querySelector('#ch-retry-btn').onclick = () => {
        buildLevel(level, false);
      };
    }

    function tryHop(dx, dy) {
      if (isGameOver || isTransitioning) return;
      const nx = Math.max(24, Math.min(W - 24, player.toX + dx));
      const ny = Math.max(Math.max(18, roadTop - laneH * 0.5), Math.min(H - 22, player.toY + dy));

      for (const br of barriers) {
        if (Math.abs(nx - br.x) < (br.w * 0.5 + 11) && Math.abs(ny - br.y) < (br.h * 0.5 + 11)) {
          sfx('beep');
          spawnDust(nx, ny, '#f87171', 5);
          return;
        }
      }

      if (dx < 0) player.dir = -1;
      else if (dx > 0) player.dir = 1;

      player.fromX = player.x;
      player.fromY = player.y;
      player.toX = nx;
      player.toY = ny;
      player.hopT = 0;
      stepCount++;
      sfx('jump');
      spawnDust(player.x, player.y + 8, '#e2e8f0', 4);
    }

    function update(dt) {
      if (isGameOver || isTransitioning) return;

      if (player.hopT < 1) {
        player.hopT = Math.min(1, player.hopT + dt * 9.5);
        player.x = player.fromX + (player.toX - player.fromX) * player.hopT;
        player.y = player.fromY + (player.toY - player.fromY) * player.hopT;
      }

      if (hasMedian && !crossedMedian && player.y <= medianY + laneH * 0.25) {
        crossedMedian = true;
        sfx('checkpoint');
        floatTexts.push({ x: player.x, y: medianY - 14, text: '✓ رصيف المنتصف', col: '#4ade80', life: 1.3 });
      }

      const nowMs = performance.now();
      for (const lane of lanes) {
        for (const v of lane.vehicles) {
          v.x += v.speed * dt;
          if (v.speed > 0 && v.x > W + v.w) {
            v.x = -v.w - (v.isFast ? 60 : 20);
            v._honked = false;
            v._passed = false;
          }
          if (v.speed < 0 && v.x < -v.w - (v.isFast ? 60 : 20)) {
            v.x = W + v.w;
            v._honked = false;
            v._passed = false;
          }

          const isHeavy = v.w >= 58;
          const dx = player.x - v.x;
          const dy = Math.abs(player.y - v.y);

          const approaching = (v.speed > 0 && dx > 22 && dx < 120) || (v.speed < 0 && dx < -22 && dx > -120);
          if (approaching && dy < 46 && !v._honked && nowMs - lastHornMs >= 1500) {
            v._honked = true;
            lastHornMs = nowMs;
            sfx('horn', isHeavy);
          }

          if (Math.abs(dx) < 18 && dy < 82 && !v._passed && nowMs - lastPassMs >= 650) {
            v._passed = true;
            lastPassMs = nowMs;
            sfx('carPass', isHeavy);
          } else if (Math.abs(dx) > 95) {
            v._passed = false;
          }

          const hitX = Math.abs(player.x - v.x) < (v.w * 0.43 + 8);
          const hitY = Math.abs(player.y - v.y) < (Math.min(laneH * 0.38, v.h * 0.38) + 7);
          if (hitX && hitY) {
            isGameOver = true;
            sfx('crash', isHeavy);
            spawnDust(player.x, player.y, '#ef4444', 14);
            showGameOverModal();
            return;
          }
        }
      }

      // Reached Top Finish Crosswalk! Advance stage + automatic ad every 3 stages
      if (player.y <= roadTop - 6 && player.hopT >= 0.8) {
        score += 50 + level * 25;
        saveData.completedStages = (saveData.completedStages || 0) + 1;
        saveData.level = level + 1;
        persistSave();
        if (window.StorageModule) {
          window.StorageModule.recordWin(gameId, { score, stage: level + 1, coinsEarned: 15 });
        }
        sfx('win');
        const needsInterstitial = saveData.completedStages % 3 === 0;
        if (needsInterstitial && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
          isTransitioning = true;
          window.ArcadeAds.showInterstitial({
            gameId,
            placement: 'crossy_every_3_stages',
            onClose: () => buildLevel(level + 1, false)
          });
        } else {
          buildLevel(level + 1, false);
        }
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
        ft.y -= 24 * dt;
        ft.life -= dt;
        if (ft.life <= 0) floatTexts.splice(i, 1);
      }
    }

    function drawSprite(key, cx, cy, w, h, flipX = false) {
      const img = sprites[key];
      if (!img || !img.complete || img.naturalWidth === 0) return false;
      ctx.save();
      ctx.translate(cx, cy);
      if (flipX) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
      ctx.restore();
      return true;
    }

    function render() {
      // 1. Lush Green Park Grass Sidewalks (Top Finish & Bottom Start)
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#4ade80';
      for (let x = 0; x < W; x += 36) {
        ctx.fillRect(x, 6, 18, Math.max(20, roadTop - 10));
        ctx.fillRect(x + 18, roadBot + 6, 18, Math.max(20, H - roadBot - 12));
      }

      // 2. Wide Asphalt Multi-Lane Roadway with Curbs
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, roadTop - 6, W, 6);
      ctx.fillRect(0, roadBot, W, 6);

      ctx.fillStyle = '#334155';
      ctx.fillRect(0, roadTop, W, roadBot - roadTop);

      // Yellow edge lines
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, roadTop + 2, W, 2);
      ctx.fillRect(0, roadBot - 4, W, 2);

      // Subtle dashed lane dividers between adjacent road lanes
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 14]);
      for (let i = 1; i < lanes.length; i++) {
        // Do not draw a dashed divider across the median boundary
        if (hasMedian && i === 4) continue;
        const ly = lanes[i].yCenter - lanes[i].h * 0.5;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(W, ly);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Highlight fast speeder lanes subtly with caution edge markers
      for (const ln of lanes) {
        if (!ln.isFastLane) continue;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
        ctx.fillRect(0, ln.yCenter - ln.h * 0.5, W, ln.h);
      }

      // Safe Middle Sidewalk (Stage 5+)
      if (hasMedian) {
        const medTop = roadTop + 4 * laneH;
        const medH = laneH;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, medTop, W, medH);

        // Paver blocks along median sidewalk
        ctx.fillStyle = '#cbd5e1';
        for (let x = 4; x < W; x += 28) {
          ctx.fillRect(x, medTop + 6, 22, medH - 12);
        }

        // Raised concrete curbs + bright green checkpoint accent once reached
        ctx.fillStyle = crossedMedian ? '#22c55e' : '#e2e8f0';
        ctx.fillRect(0, medTop, W, 4);
        ctx.fillRect(0, medTop + medH - 4, W, 4);

        // Small median planter tufts
        for (let x = 24; x < W; x += 112) {
          if (Math.abs(x - W * 0.5) < 40) continue;
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(x, medianY, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Zebra Crosswalk at Top Sidewalk (clean unobstructed finish)
      const zebraY = Math.max(24, roadTop - 22);
      for (let x = 22; x < W - 22; x += 28) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.fillRect(x, zebraY, 16, 13);
      }

      // Street Lamps on lower curb
      for (let lx = 55; lx < W; lx += 130) {
        drawSprite('light_double', lx, roadBot + 6, 18, 28, false);
      }

      // 3. Road Barriers (Level 2+)
      for (const br of barriers) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(br.x, br.y + 8, br.w * 0.52, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!drawSprite('barrier', br.x, br.y, br.w, br.h, false)) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(br.x - br.w * 0.5, br.y - br.h * 0.5, br.w, br.h);
        }
        if (br.hasSign) {
          drawSprite('sign_red', br.x + 18, br.y - 6, 16, 22, false);
        }
      }

      // 4. Pixel-Art Vehicles (+ subtle speed streaks on ultra-fast cars)
      for (const lane of lanes) {
        for (const v of lane.vehicles) {
          if (v.isFast) {
            const tailDir = v.speed > 0 ? -1 : 1;
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)';
            ctx.lineWidth = 2;
            for (let s = -1; s <= 1; s += 2) {
              ctx.beginPath();
              ctx.moveTo(v.x + tailDir * v.w * 0.5, v.y + s * 6);
              ctx.lineTo(v.x + tailDir * (v.w * 0.5 + 24), v.y + s * 6);
              ctx.stroke();
            }
          }
          ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
          ctx.beginPath();
          ctx.ellipse(v.x, v.y + v.h * 0.36, v.w * 0.46, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          if (!drawSprite(v.key, v.x, v.y, v.w, v.h, v.speed < 0)) {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(v.x - v.w * 0.5, v.y - v.h * 0.5, v.w, v.h);
          }
        }
      }

      // 5. Dust & Spark Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 2.5));
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 6. Animated Hero Character
      const hopLift = player.hopT < 1 ? Math.sin(player.hopT * Math.PI) * 11 : 0;
      const charKey = isGameOver
        ? 'man_fall'
        : (player.hopT < 1 ? (stepCount % 2 === 0 ? 'man_walk1' : 'man_walk2') : 'man');
      const cw = isGameOver ? 30 : player.w;
      const ch = isGameOver ? 18 : player.h;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 12, Math.max(6, 11 - hopLift * 0.35), 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!drawSprite(charKey, player.x, player.y - hopLift, cw, ch, player.dir < 0)) {
        ctx.fillStyle = '#10b981';
        ctx.fillRect(player.x - 12, player.y - 12 - hopLift, 24, 24);
      }

      // Floating checkpoint popup
      for (const ft of floatTexts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.4));
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = 3;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.col;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      // 7. Small Current Stage Number Badge on the Left inside the Game
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(10, 8, 72, 20, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`المرحلة ${level}`, 46, 21.5);
    }

    function loop(now = performance.now()) {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      update(dt);
      render();
      animId = requestAnimationFrame(loop);
    }

    function handleKey(key) {
      const k = key.toLowerCase();
      if (k === 'arrowup' || k === 'w') tryHop(0, -player.stepY);
      else if (k === 'arrowdown' || k === 's') tryHop(0, player.stepY);
      else if (k === 'arrowleft' || k === 'a') tryHop(-player.stepX, 0);
      else if (k === 'arrowright' || k === 'd') tryHop(player.stepX, 0);
    }

    function onPointerDown(e) {
      e.preventDefault();
      getAudio();
      if (isGameOver || isTransitioning) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / (rect.width || 1)) * W;
      const py = ((e.clientY - rect.top) / (rect.height || 1)) * H;
      const dx = px - player.x;
      const dy = py - player.y;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        tryHop(dx > 0 ? player.stepX : -player.stepX, 0);
      } else {
        tryHop(0, dy > 16 ? player.stepY : -player.stepY);
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        muted = !muted;
        saveData.muted = muted;
        persistSave();
        muteBtn.textContent = muted ? '🔇' : '🔊';
        if (!muted) playAudio('hop');
      };
    }
    if (restartBtn) {
      restartBtn.onclick = () => {
        restartBtn.blur();
        getAudio();
        buildLevel(level, false);
      };
    }

    buildLevel(saveData.level || 1, false);
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey,
      destroy: () => {
        cancelAnimationFrame(animId);
        canvas.removeEventListener('pointerdown', onPointerDown);
        if (audioCtx && typeof audioCtx.close === 'function') {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      },
      _debug: {
        getState: () => ({
          level,
          laneCount: lanes ? lanes.length : 0,
          hasMedian,
          medianY,
          crossedMedian,
          fastCarCount: lanes ? lanes.reduce((acc, l) => acc + l.vehicles.filter(v => v.isFast).length, 0) : 0,
          playerY: player ? player.y : 0,
          stepY: player ? player.stepY : 0,
          completedStages: saveData.completedStages,
          isGameOver
        }),
        buildLevel: (l) => buildLevel(l, false),
        placeOnMedian: () => {
          if (!hasMedian) return;
          player.y = medianY;
          player.fromY = medianY;
          player.toY = medianY;
          player.hopT = 1;
        },
        triggerHit: () => {
          isGameOver = true;
          showGameOverModal();
        },
        forceReachFinish: () => {
          player.y = roadTop - 8;
          player.hopT = 1;
        }
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.CrossyHopperGame = CrossyHopperGame;
}
