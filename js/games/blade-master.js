/* ==========================================================================
   Blade Master 3D — Enhanced Forest Target Range Edition
   Features:
   - Upgraded 3D forest lighting, cylindrical timber stand, beveled bullseye target,
     impact shockwaves, and detailed 3D hollow-ground steel throwing knives
   - Smoothed difficulty ramp stretching speed, pulses, obstacles, and reversals over
     more stages instead of spiking early
   - Direct gameplay launch (no start screen) with top HUD & canvas Stage + Coins display
   - +10 Gold Coins per cleared stage + automatic interstitial ad every 2 stages
   - On blade collision: pay 50 coins or watch Rewarded Ad to retry the exact missed throw,
     or restart the stage cleanly
   ========================================================================== */

(function () {
  'use strict';

  const TARGET_KEYS = [
    'target_colored',
    'target_red1',
    'target_red2',
    'target_red3',
    'target_white'
  ];

  function createBladeMasterGame(container) {
    const gameId = 'target-knife';
    const STORAGE_KEY = 'arcadenexus_blade_save';

    let savedHigh = 0;
    let totalCoins = 0;
    let level = 1;
    let completedStages = 0;
    let muted = false;

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.highScore === 'number') savedHigh = saved.highScore;
      if (typeof saved.coins === 'number') totalCoins = Math.max(0, Math.round(saved.coins));
      if (typeof saved.level === 'number') level = Math.max(1, Math.round(saved.level));
      if (typeof saved.completedStages === 'number') completedStages = Math.max(0, Math.round(saved.completedStages));
      if (typeof saved.muted === 'boolean') muted = saved.muted;
    } catch (_) {}

    if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
      const prog = window.StorageModule.getGameProgress(gameId);
      totalCoins = Math.max(totalCoins, prog.coins || 0);
      level = Math.max(level, prog.stage || 1);
    }

    const engineHigh = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    let highScore = Math.max(engineHigh || 0, savedHigh || 0);

    function persistSave(syncProgress = false) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          highScore,
          coins: totalCoins,
          level,
          completedStages,
          muted
        }));
      } catch (_) {}
      if (syncProgress && window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins: totalCoins,
          stage: level,
          highScore
        });
      }
    }

    // Load Kenney Shooting Gallery sprites
    const sprites = {};
    if (window.BLADE_SPRITES) {
      Object.keys(window.BLADE_SPRITES).forEach((k) => {
        const img = new Image();
        img.src = window.BLADE_SPRITES[k];
        sprites[k] = img;
      });
    }

    // Web Audio Synthesizer
    let audioCtx = null;
    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playBladeSfx(type) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      if (type === 'throw') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(560, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (type === 'stick') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.085);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'clang') {
        [980, 1470, 2120].forEach((f, idx) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = idx === 0 ? 'square' : 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.24);
          gain.gain.setValueAtTime(0.065 / (idx + 1), now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
          osc.connect(gain).connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.27);
        });
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const t = now + i * 0.065;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(0.09, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          osc.connect(gain).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.23);
        });
      }
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" style="flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">🗡️ Blade Master 3D</span></div>
          <div class="hud-item"><span class="hud-label">STAGE</span><span class="hud-val text-cyan" id="bm-stage">${level}</span></div>
          <div class="hud-item"><span class="hud-label">COINS</span><span class="hud-val text-amber" id="bm-coins">🪙 ${totalCoins}</span></div>
          <div class="hud-item"><span class="hud-label">KNIVES</span><span class="hud-val text-amber" id="bm-knives">5</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-val text-amber" id="bm-score">0</span></div>
          <div class="hud-item"><span class="hud-label">BEST</span><span class="hud-val" id="bm-best">${highScore}</span></div>
          <div class="hud-item" style="display:flex;gap:8px;align-items:center;">
            <button class="hud-restart-btn" id="bm-mute" title="Toggle Sound">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="bm-restart" title="Restart Stage">↻ Restart</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="bm-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#bm-viewport');
    const stageEl = container.querySelector('#bm-stage');
    const coinsEl = container.querySelector('#bm-coins');
    const knivesEl = container.querySelector('#bm-knives');
    const scoreEl = container.querySelector('#bm-score');
    const bestEl = container.querySelector('#bm-best');
    const muteBtn = container.querySelector('#bm-mute');
    const restartBtn = container.querySelector('#bm-restart');

    const W = 460;
    const H = 520;
    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.display = 'block';
    canvas.style.borderRadius = '12px';
    canvas.style.border = '1px solid rgba(52, 211, 153, 0.35)';
    canvas.style.touchAction = 'manipulation';
    canvas.style.userSelect = 'none';
    viewport.appendChild(canvas);
    if (window.kozoFitBox) window.kozoFitBox(canvas, viewport, W, H, { padX: 8, padY: 8 });

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Pre-rendered static forest backdrop for crisp 60fps performance
    const skyBgCanvas = document.createElement('canvas');
    skyBgCanvas.width = W * dpr;
    skyBgCanvas.height = H * dpr;
    const sctx = skyBgCanvas.getContext('2d');
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    (function buildStaticForestLayer() {
      // Rich sunlit sky & forest canopy depth
      const sky = sctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.28, '#bae6fd');
      sky.addColorStop(0.55, '#dcfce7');
      sky.addColorStop(0.76, '#4d7c0f');
      sky.addColorStop(1, '#14532d');
      sctx.fillStyle = sky;
      sctx.fillRect(0, 0, W, H);

      // Warm morning sun halo & rays
      const sunGrad = sctx.createRadialGradient(84, 58, 6, 84, 58, 130);
      sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
      sunGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.32)');
      sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      sctx.fillStyle = sunGrad;
      sctx.fillRect(0, 0, W, 220);

      // Volumetric sunbeams filtering into clearing
      const beam = sctx.createLinearGradient(70, 0, 290, H * 0.78);
      beam.addColorStop(0, 'rgba(254, 249, 195, 0.24)');
      beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
      sctx.fillStyle = beam;
      sctx.beginPath();
      sctx.moveTo(46, 0);
      sctx.lineTo(175, 0);
      sctx.lineTo(390, H * 0.85);
      sctx.lineTo(155, H * 0.85);
      sctx.closePath();
      sctx.fill();

      // Far mountain ridge
      sctx.fillStyle = 'rgba(30, 82, 74, 0.42)';
      sctx.beginPath();
      sctx.moveTo(0, 265);
      sctx.lineTo(75, 224);
      sctx.lineTo(155, 250);
      sctx.lineTo(245, 212);
      sctx.lineTo(335, 246);
      sctx.lineTo(420, 218);
      sctx.lineTo(W, 244);
      sctx.lineTo(W, H);
      sctx.lineTo(0, H);
      sctx.closePath();
      sctx.fill();

      // Mid misty pine ridge
      sctx.fillStyle = '#1b4d37';
      sctx.beginPath();
      sctx.moveTo(0, H);
      for (let x = 0; x <= W + 36; x += 32) {
        const peak = 278 + Math.sin(x * 0.055) * 20;
        sctx.lineTo(x, peak);
        sctx.lineTo(x + 16, peak - 28);
      }
      sctx.lineTo(W, H);
      sctx.closePath();
      sctx.fill();
    })();

    // Target & Knife Geometry
    const CX = W * 0.5;
    const CY = 166;
    const TARGET_R = 68;
    const LAUNCH_Y = H - 84;
    const KNIFE_HIT_Y = CY + TARGET_R - 4;
    const THROW_SPEED = 1560;
    const COLLIDE_ARC = 0.24;

    let score = 0;
    let stageBaseScore = 0;
    let totalKnivesForStage = 5;
    let knivesLeft = 5;
    let stuckAngles = [];
    let angle = 0;
    let rotPhase = 0;
    let targetKey = TARGET_KEYS[0];

    let thrownKnife = null;
    let fallingKnife = null;
    let targetRecoilY = 0;
    let impactFlashAlpha = 0;
    let shakeMag = 0;
    let stageClearTimer = 0;
    let waitingInterstitial = false;
    let isGameOver = false;

    let particles = [];
    let shockRings = [];
    let leaves = [];
    let clouds = [
      { x: 60, y: 46, spd: 11, scale: 0.72, key: 'cloud1' },
      { x: 280, y: 72, spd: 7.5, scale: 0.65, key: 'cloud2' }
    ];

    let animId = 0;
    let lastTime = performance.now();

    function seedForestLeaves() {
      leaves = [];
      for (let i = 0; i < 14; i++) {
        leaves.push({
          x: Math.random() * W,
          y: Math.random() * (H - 60),
          vx: -10 + Math.random() * 20,
          vy: 14 + Math.random() * 18,
          phase: Math.random() * Math.PI * 2,
          size: 3 + Math.random() * 3
        });
      }
    }

    function syncHud() {
      if (stageEl) stageEl.textContent = String(level);
      if (coinsEl) coinsEl.textContent = `🪙 ${totalCoins}`;
      if (knivesEl) knivesEl.textContent = String(knivesLeft);
      if (scoreEl) scoreEl.textContent = String(score);
      if (bestEl) bestEl.textContent = String(highScore);
    }

    // Gradual progression curve reaching peak difficulty after many more stages
    function getKnivesForStage(stg) {
      if (stg === 1) return 5;
      if (stg <= 3) return 6;
      return Math.min(12, 5 + Math.floor(stg / 2));
    }

    function getPreObstacleCount(stg) {
      if (stg <= 2) return 0;
      if (stg <= 4) return 1;
      if (stg <= 7) return 2;
      if (stg <= 11) return 3;
      return 4;
    }

    function buildStage(stg, resetStageScore = false) {
      const prevOverlay = viewport.querySelector('#bm-gameover-overlay');
      if (prevOverlay) prevOverlay.remove();

      level = Math.max(1, stg);
      if (resetStageScore) {
        score = stageBaseScore;
      }
      angle = 0;
      rotPhase = 0;
      thrownKnife = null;
      fallingKnife = null;
      targetRecoilY = 0;
      impactFlashAlpha = 0;
      stageClearTimer = 0;
      waitingInterstitial = false;
      isGameOver = false;
      shakeMag = 0;
      shockRings = [];

      targetKey = TARGET_KEYS[(level - 1) % TARGET_KEYS.length];
      totalKnivesForStage = getKnivesForStage(level);
      knivesLeft = totalKnivesForStage;

      stuckAngles = [];
      const preCount = getPreObstacleCount(level);
      for (let i = 0; i < preCount; i++) {
        const candidate = (i * ((Math.PI * 2) / preCount)) + 0.9;
        stuckAngles.push(candidate % (Math.PI * 2));
      }
      persistSave(false);
      syncHud();
    }

    function resetGame() {
      score = 0;
      stageBaseScore = 0;
      particles = [];
      buildStage(1, false);
    }

    function retryLastShot() {
      const prevOverlay = viewport.querySelector('#bm-gameover-overlay');
      if (prevOverlay) prevOverlay.remove();

      isGameOver = false;
      thrownKnife = null;
      fallingKnife = null;
      shakeMag = 0;
      // Preserve exact stage, stuckAngles, score, and remaining knivesLeft!
      persistSave(true);
      syncHud();
    }

    function showCollisionModal() {
      const prev = viewport.querySelector('#bm-gameover-overlay');
      if (prev) prev.remove();

      const overlay = document.createElement('div');
      overlay.id = 'bm-gameover-overlay';
      overlay.className = 'game-over-overlay';
      const canBuy = totalCoins >= 50;

      overlay.innerHTML = `
        <div class="game-over-card" dir="rtl" style="max-width:344px;background:linear-gradient(165deg,#0f172a,#1e293b);border:1.5px solid rgba(248,113,113,0.5);color:#f8fafc;">
          <h2 class="game-over-title" style="color:#f87171;margin:0;">⚔️ اصطدام السكاكين!</h2>
          <div style="font-size:12px;color:#cbd5e1;">
            المرحلة ${level} • السكاكين المتبقية: <strong style="color:#38bdf8;">${knivesLeft}</strong> • السكور: <strong>${score}</strong>
          </div>
          <div style="font-size:13px;font-weight:800;color:#fde047;">رصيدك الحالي: 🪙 ${totalCoins}</div>
          <div style="display:flex;flex-direction:column;gap:9px;width:100%;margin-top:4px;">
            <button type="button" class="stage-btn-primary restart-btn" id="bm-buy-retry-btn" ${canBuy ? '' : 'disabled'}
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;${canBuy ? 'background:linear-gradient(135deg,#f59e0b,#d97706);color:#0f172a;font-weight:800;' : 'background:#334155;color:#94a3b8;opacity:0.55;cursor:not-allowed;'}">
              🎯 إعادة آخر ضربة (50 🪙)
            </button>
            <button type="button" class="stage-btn-secondary restart-btn" id="bm-ad-retry-btn"
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#ffffff;font-weight:800;">
              🎬 شاهد إعلاناً لإعادة آخر ضربة
            </button>
            <button type="button" class="stage-btn-secondary restart-btn" id="bm-retry-stage-btn"
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;background:#334155;color:#f8fafc;border:1px solid rgba(148,163,184,0.45);font-weight:700;">
              ↻ إعادة المرحلة
            </button>
          </div>
          <div id="bm-ad-status" style="display:none;font-size:11px;color:#fca5a5;margin-top:4px;"></div>
        </div>
      `;
      viewport.appendChild(overlay);

      const statusEl = overlay.querySelector('#bm-ad-status');
      const buyBtn = overlay.querySelector('#bm-buy-retry-btn');
      const adBtn = overlay.querySelector('#bm-ad-retry-btn');
      const retryBtn = overlay.querySelector('#bm-retry-stage-btn');

      if (buyBtn) {
        buyBtn.onclick = () => {
          if (totalCoins < 50) return;
          totalCoins -= 50;
          retryLastShot();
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
            placement: 'blade_retry_last_shot',
            rewardType: 'retry_shot',
            amount: 1,
            onReward: retryLastShot,
            onUnavailable: onUnavail
          });
        };
      }

      if (retryBtn) {
        retryBtn.onclick = () => buildStage(level, true);
      }
    }

    function commitScore(pts) {
      score += pts;
      if (score > highScore) {
        highScore = score;
        persistSave(false);
        if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
          window.StorageModule.saveHighScore(gameId, highScore);
        }
      }
    }

    function spawnImpactParticles(x, y, colors, count = 12, upward = false) {
      for (let i = 0; i < count; i++) {
        const ang = upward
          ? -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9
          : Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 195;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 2.5 + Math.random() * 3.5,
          color: colors[i % colors.length],
          life: 0.35 + Math.random() * 0.3,
          alpha: 1
        });
      }
    }

    function throwKnife() {
      getAudio();
      if (isGameOver || stageClearTimer > 0 || waitingInterstitial || thrownKnife || knivesLeft <= 0) return;

      thrownKnife = {
        x: CX,
        y: LAUNCH_Y,
        prevY: LAUNCH_Y
      };
      playBladeSfx('throw');
    }

    function angleDiff(a, b) {
      let d = Math.abs(a - b) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      return d;
    }

    function update(dt) {
      clouds.forEach((c) => {
        c.x += c.spd * dt;
        if (c.x > W + 90) c.x = -110;
      });
      leaves.forEach((lf) => {
        lf.phase += dt * 2.2;
        lf.x += (lf.vx + Math.sin(lf.phase) * 14) * dt;
        lf.y += lf.vy * dt;
        if (lf.y > H - 40) {
          lf.y = -10;
          lf.x = Math.random() * W;
        }
      });

      targetRecoilY *= Math.pow(0.001, dt);
      if (Math.abs(targetRecoilY) < 0.2) targetRecoilY = 0;
      if (impactFlashAlpha > 0) impactFlashAlpha = Math.max(0, impactFlashAlpha - dt * 5.2);
      if (shakeMag > 0) shakeMag = Math.max(0, shakeMag - dt * 32);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        p.alpha = Math.max(0, p.life * 2);
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = shockRings.length - 1; i >= 0; i--) {
        shockRings[i].t += dt;
        if (shockRings[i].t >= 0.35) shockRings.splice(i, 1);
      }

      if (fallingKnife) {
        fallingKnife.vy += 980 * dt;
        fallingKnife.x += fallingKnife.vx * dt;
        fallingKnife.y += fallingKnife.vy * dt;
        fallingKnife.rot += fallingKnife.vrot * dt;
      }

      if (isGameOver || waitingInterstitial) return;

      if (stageClearTimer > 0) {
        stageClearTimer -= dt;
        if (stageClearTimer <= 0) {
          stageClearTimer = 0;
          const nextLvl = level + 1;
          if (completedStages > 0 && completedStages % 2 === 0 && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            waitingInterstitial = true;
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'blade_every_2_stages',
              onClose: () => {
                waitingInterstitial = false;
                buildStage(nextLvl, false);
              }
            });
          } else {
            buildStage(nextLvl, false);
          }
        }
        return;
      }

      // Extended gradual difficulty ramp across many stages
      rotPhase += dt;
      let rotSpeed = 1.55 + Math.min(1.65, (level - 1) * 0.11);
      if (level >= 5 && level <= 7) {
        // Stages 5-7 introduce smooth gentle speed modulation (no abrupt reverse)
        rotSpeed *= (0.72 + 0.38 * Math.sin(rotPhase * 1.1));
      } else if (level >= 8) {
        // Stage 8+ adds smooth progressive direction reversals
        const wave = Math.sin(rotPhase * (1.05 + Math.min(0.85, (level - 7) * 0.08)));
        rotSpeed *= wave * 1.12;
      }
      angle += rotSpeed * dt;

      if (thrownKnife) {
        thrownKnife.prevY = thrownKnife.y;
        thrownKnife.y -= THROW_SPEED * dt;

        if (thrownKnife.y <= KNIFE_HIT_Y) {
          const hitLocal = ((-angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

          let hitOther = false;
          for (let i = 0; i < stuckAngles.length; i++) {
            if (angleDiff(hitLocal, stuckAngles[i]) < COLLIDE_ARC) {
              hitOther = true;
              break;
            }
          }

          if (hitOther) {
            isGameOver = true;
            playBladeSfx('clang');
            shakeMag = 9;
            spawnImpactParticles(CX, KNIFE_HIT_Y + 6, ['#fef08a', '#f8fafc', '#fb923c'], 18, false);
            fallingKnife = {
              x: CX,
              y: KNIFE_HIT_Y + 24,
              vx: (Math.random() < 0.5 ? -1 : 1) * 145,
              vy: 160,
              rot: 0,
              vrot: (Math.random() < 0.5 ? -1 : 1) * 9.5
            };
            thrownKnife = null;
            commitScore(0);
            persistSave(true);
            if (window.StorageModule) {
              window.StorageModule.recordLoss(gameId, { score, stage: level, absoluteCoins: totalCoins });
            }
            syncHud();
            showCollisionModal();
            return;
          }

          stuckAngles.push(hitLocal);
          thrownKnife = null;
          knivesLeft -= 1;
          targetRecoilY = -8;
          impactFlashAlpha = 0.85;
          shakeMag = 2.6;
          shockRings.push({ x: CX, y: KNIFE_HIT_Y + 2, t: 0 });
          playBladeSfx('stick');
          spawnImpactParticles(CX, KNIFE_HIT_Y + 2, ['#f8fafc', '#e11d48', '#d97706', '#fde047'], 10, false);
          commitScore(15 + level * 5);

          if (knivesLeft <= 0) {
            playBladeSfx('win');
            commitScore(50 + level * 15);
            totalCoins += 10;
            completedStages += 1;
            stageBaseScore = score;
            persistSave(false);
            if (window.StorageModule) {
              window.StorageModule.recordWin(gameId, { score, stage: level + 1, absoluteCoins: totalCoins });
            }
            spawnImpactParticles(CX, CY, ['#ef4444', '#f8fafc', '#fbbf24', '#38bdf8', '#b45309'], 32, false);
            stageClearTimer = 1.25;
          }
          syncHud();
        }
      }
    }

    function drawForestBackground() {
      ctx.drawImage(skyBgCanvas, 0, 0, W, H);

      // Drifting clouds
      clouds.forEach((c) => {
        const img = sprites[c.key];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.globalAlpha = 0.88;
          ctx.drawImage(img, c.x, c.y, img.naturalWidth * c.scale, img.naturalHeight * c.scale);
          ctx.restore();
        }
      });

      // Framed pine & oak forest depth
      const oak = sprites.tree_oak;
      const pine = sprites.tree_pine;
      if (pine && pine.complete && pine.naturalWidth > 0) {
        ctx.drawImage(pine, -16, 184, 114, 190);
        ctx.drawImage(pine, W - 98, 188, 114, 190);
        ctx.drawImage(pine, 64, 218, 82, 136);
        ctx.drawImage(pine, W - 146, 220, 82, 136);
      }
      if (oak && oak.complete && oak.naturalWidth > 0) {
        ctx.drawImage(oak, 22, 228, 92, 152);
        ctx.drawImage(oak, W - 114, 225, 94, 155);
      }

      // Layered Kenney meadow grass (alternating flip eliminates tile seams)
      const g1 = sprites.grass1;
      const g2 = sprites.grass2;
      if (g2 && g2.complete && g2.naturalWidth > 0) {
        let idx = 0;
        for (let gx = -12; gx < W + 12; gx += 126, idx++) {
          ctx.save();
          if (idx % 2 === 1) {
            ctx.translate(gx + 66, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(g2, -66, H - 156, 132, 168);
          } else {
            ctx.drawImage(g2, gx, H - 156, 132, 168);
          }
          ctx.restore();
        }
      }
      if (g1 && g1.complete && g1.naturalWidth > 0) {
        let idx = 0;
        for (let gx = -20; gx < W + 20; gx += 124, idx++) {
          ctx.save();
          if (idx % 2 === 1) {
            ctx.translate(gx + 65, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(g1, -65, H - 122, 130, 144);
          } else {
            ctx.drawImage(g1, gx, H - 122, 130, 144);
          }
          ctx.restore();
        }
      }

      // Rich textured 3D forest earth + timber throwing line
      const groundGrad = ctx.createLinearGradient(0, H - 64, 0, H);
      groundGrad.addColorStop(0, 'rgba(54, 83, 20, 0)');
      groundGrad.addColorStop(0.32, 'rgba(54, 83, 20, 0.92)');
      groundGrad.addColorStop(1, '#1a2e05');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, H - 64, W, 64);

      // Subtle timber throwing platform bar
      const railGrad = ctx.createLinearGradient(CX - 54, H - 16, CX - 54, H - 4);
      railGrad.addColorStop(0, '#b45309');
      railGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = railGrad;
      ctx.beginPath();
      ctx.roundRect(CX - 54, H - 16, 108, 12, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Sunlit leaves floating cleanly
      ctx.fillStyle = 'rgba(217, 249, 157, 0.68)';
      leaves.forEach((lf) => {
        ctx.save();
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.phase);
        ctx.beginPath();
        ctx.ellipse(0, 0, lf.size, lf.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // Crisp 3D hollow-ground throwing knife
    function drawThrowingKnife(x, tipY, rotAngle = 0, scale = 1) {
      ctx.save();
      ctx.translate(x, tipY);
      if (rotAngle !== 0) ctx.rotate(rotAngle);
      ctx.scale(scale, scale);

      // Contact shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.moveTo(2.5, 2.5);
      ctx.lineTo(9.5, 20);
      ctx.lineTo(7, 36);
      ctx.lineTo(7, 64);
      ctx.lineTo(-4, 64);
      ctx.lineTo(-4, 36);
      ctx.lineTo(-6, 20);
      ctx.closePath();
      ctx.fill();

      // Bright mirrored steel left bevel
      const bladeLeft = ctx.createLinearGradient(-7, 0, 0, 36);
      bladeLeft.addColorStop(0, '#ffffff');
      bladeLeft.addColorStop(0.55, '#f1f5f9');
      bladeLeft.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = bladeLeft;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-6.8, 18);
      ctx.lineTo(-4.8, 36);
      ctx.lineTo(0, 36);
      ctx.closePath();
      ctx.fill();

      // Shaded steel right bevel
      const bladeRight = ctx.createLinearGradient(0, 0, 7, 36);
      bladeRight.addColorStop(0, '#e2e8f0');
      bladeRight.addColorStop(0.55, '#94a3b8');
      bladeRight.addColorStop(1, '#64748b');
      ctx.fillStyle = bladeRight;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(6.8, 18);
      ctx.lineTo(4.8, 36);
      ctx.lineTo(0, 36);
      ctx.closePath();
      ctx.fill();

      // Sharp fuller groove + crisp outline
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(6.8, 18);
      ctx.lineTo(4.8, 36);
      ctx.lineTo(-4.8, 36);
      ctx.lineTo(-6.8, 18);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-0.4, 2);
      ctx.lineTo(-5.2, 17.5);
      ctx.stroke();

      // 3D Brass crossguard
      const guardGrad = ctx.createLinearGradient(-9, 35, 9, 35);
      guardGrad.addColorStop(0, '#d97706');
      guardGrad.addColorStop(0.45, '#fde047');
      guardGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = guardGrad;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-9, 35, 18, 5.2, 2.2);
      ctx.fill();
      ctx.stroke();

      // Walnut grip with brass rivets
      const gripGrad = ctx.createLinearGradient(-4.4, 40, 4.4, 40);
      gripGrad.addColorStop(0, '#78350f');
      gripGrad.addColorStop(0.45, '#b45309');
      gripGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = gripGrad;
      ctx.beginPath();
      ctx.roundRect(-4.4, 40, 8.8, 21.5, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      [45, 51, 57].forEach((gy) => {
        ctx.beginPath();
        ctx.arc(0, gy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Rounded brass pommel cap
      const pomGrad = ctx.createRadialGradient(-1, 61, 0.5, 0, 62.5, 4.4);
      pomGrad.addColorStop(0, '#fef08a');
      pomGrad.addColorStop(0.65, '#f59e0b');
      pomGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = pomGrad;
      ctx.strokeStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(0, 62.5, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    function drawTargetBoard(cx, cy) {
      if (stageClearTimer > 0) return;

      // Cylindrical 3D wooden post supporting the target
      ctx.save();
      const postGrad = ctx.createLinearGradient(cx - 12, 0, cx + 12, 0);
      postGrad.addColorStop(0, '#451a03');
      postGrad.addColorStop(0.35, '#b45309');
      postGrad.addColorStop(0.7, '#92400e');
      postGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = postGrad;
      ctx.fillRect(cx - 12, cy + 10, 24, H - cy - 52);
      ctx.strokeStyle = '#290f02';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 12, cy + 10, 24, H - cy - 52);
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy + targetRecoilY);
      ctx.rotate(angle);

      // Embedded knives behind target rim
      stuckAngles.forEach((a) => {
        ctx.save();
        ctx.rotate(a);
        drawThrowingKnife(0, TARGET_R - 14, 0, 0.94);
        ctx.restore();
      });

      // Soft cast shadow & 3D wooden outer drum bevel
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.arc(4, 6, TARGET_R + 5, 0, Math.PI * 2);
      ctx.fill();

      const rimGrad = ctx.createRadialGradient(-14, -14, TARGET_R * 0.4, 0, 0, TARGET_R + 5);
      rimGrad.addColorStop(0, '#d97706');
      rimGrad.addColorStop(0.85, '#92400e');
      rimGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(0, 0, TARGET_R + 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Crisp Kenney Bullseye Target face
      const tImg = sprites[targetKey];
      if (tImg && tImg.complete && tImg.naturalWidth > 0) {
        const size = TARGET_R * 2;
        ctx.drawImage(tImg, -TARGET_R, -TARGET_R, size, size);
      } else {
        const rings = ['#ef4444', '#ffffff', '#ef4444', '#ffffff', '#ef4444'];
        rings.forEach((col, idx) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(0, 0, TARGET_R * (1 - idx * 0.18), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Subtle glossy curvature sheen & brass bolts
      const sheen = ctx.createLinearGradient(-TARGET_R, -TARGET_R, TARGET_R, TARGET_R);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(0, 0, TARGET_R, 0, Math.PI * 2);
      ctx.fill();

      // Impact flash overlay on knife strike
      if (impactFlashAlpha > 0) {
        ctx.fillStyle = `rgba(254, 240, 138, ${(impactFlashAlpha * 0.35).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, TARGET_R, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function drawRemainingKnivesHUD() {
      for (let i = 0; i < totalKnivesForStage; i++) {
        const active = i < knivesLeft;
        const kx = 22;
        const ky = H - 72 - i * 16;
        ctx.save();
        ctx.globalAlpha = active ? 0.95 : 0.24;
        ctx.translate(kx, ky);
        ctx.rotate(-Math.PI * 0.35);
        ctx.fillStyle = active ? '#f8fafc' : '#64748b';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(3, -2);
        ctx.lineTo(2, 6);
        ctx.lineTo(-2, 6);
        ctx.lineTo(-3, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? '#b45309' : '#475569';
        ctx.fillRect(-1.5, 6, 3, 6);
        ctx.restore();
      }
    }

    function drawTopCanvasStats() {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
      ctx.beginPath();
      ctx.roundRect(12, 8, 124, 26, 13);
      ctx.roundRect(W - 136, 8, 124, 26, 13);
      ctx.fill();

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.beginPath(); ctx.roundRect(12, 8, 124, 26, 13); ctx.stroke();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.beginPath(); ctx.roundRect(W - 136, 8, 124, 26, 13); ctx.stroke();

      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(`المرحلة ${level}`, 74, 21.5);

      ctx.fillStyle = '#fde047';
      ctx.fillText(`🪙 ${totalCoins}`, W - 74, 21.5);
      ctx.restore();
    }

    function render() {
      ctx.save();
      if (shakeMag > 0) {
        ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
      }

      drawForestBackground();
      drawTargetBoard(CX, CY);

      // Expanding impact shock rings
      shockRings.forEach((sr) => {
        const p = sr.t / 0.35;
        ctx.save();
        ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - p) * 0.8})`;
        ctx.lineWidth = 2.5 * (1 - p);
        ctx.beginPath();
        ctx.arc(sr.x, sr.y, 8 + p * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      if (thrownKnife) {
        const streakLen = Math.min(95, Math.max(24, LAUNCH_Y - thrownKnife.y));
        const streak = ctx.createLinearGradient(CX, thrownKnife.y + 15, CX, thrownKnife.y + 15 + streakLen);
        streak.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
        streak.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = streak;
        ctx.fillRect(CX - 3, thrownKnife.y + 15, 6, streakLen);

        drawThrowingKnife(thrownKnife.x, thrownKnife.y, 0, 1);
      } else if (!isGameOver && stageClearTimer <= 0 && knivesLeft > 0) {
        drawThrowingKnife(CX, LAUNCH_Y, 0, 1);
      }

      if (fallingKnife) {
        drawThrowingKnife(fallingKnife.x, fallingKnife.y, fallingKnife.rot, 1);
      }

      particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        ctx.restore();
      });

      drawRemainingKnivesHUD();
      drawTopCanvasStats();

      if (stageClearTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(W * 0.5 - 135, CY - 42, 270, 84, 14);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 20px system-ui, sans-serif';
        ctx.fillText(`تم إنهاء المرحلة ${level}!`, W * 0.5, CY - 12);
        ctx.fillStyle = '#fde047';
        ctx.font = '800 16px system-ui, sans-serif';
        ctx.fillText('+10 قطع نقدية 🪙', W * 0.5, CY + 14);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText(`جاري الانتقال للمرحلة ${level + 1}...`, W * 0.5, CY + 34);
        ctx.restore();
      }

      if (level === 1 && knivesLeft === totalKnivesForStage && !thrownKnife && !isGameOver) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 4;
        ctx.fillText('اضغط أو انقر بالمسافة لرمي السكين', CX, H - 24);
        ctx.restore();
      }

      ctx.restore();
    }

    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.045);
      lastTime = now;
      update(dt);
      render();
      animId = requestAnimationFrame(loop);
    }

    function onPointerDown(e) {
      e.preventDefault();
      throwKnife();
    }

    function handleKey(k) {
      const key = String(k || '').toLowerCase();
      if (key === ' ' || key === 'arrowup' || key === 'w' || key === 'enter') {
        throwKnife();
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);

    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        muted = !muted;
        muteBtn.textContent = muted ? '🔇' : '🔊';
        persistSave(false);
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        restartBtn.blur();
        getAudio();
        buildStage(level, true);
      };
    }

    seedForestLeaves();
    buildStage(level, false);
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
          completedStages,
          totalCoins,
          knivesLeft,
          totalKnivesForStage,
          preCount: stuckAngles.length,
          score,
          isGameOver,
          stageClearTimer
        }),
        giveCoins: (n) => {
          totalCoins = Math.max(0, totalCoins + n);
          persistSave(true);
          syncHud();
        },
        throwSafeShot: () => {
          // Place hit safely at open angle away from stuck blades
          let safeAngle = 0;
          for (let deg = 0; deg < 360; deg += 5) {
            const candidate = (deg * Math.PI) / 180;
            if (stuckAngles.every((a) => angleDiff(candidate, a) >= COLLIDE_ARC + 0.08)) {
              safeAngle = candidate;
              break;
            }
          }
          angle = (-safeAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          thrownKnife = { x: CX, y: KNIFE_HIT_Y + 2, prevY: LAUNCH_Y };
          update(0.016);
        },
        forceCollisionMiss: () => {
          if (stuckAngles.length === 0) stuckAngles.push(0);
          angle = (-stuckAngles[0] % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          thrownKnife = { x: CX, y: KNIFE_HIT_Y + 2, prevY: LAUNCH_Y };
          update(0.016);
        },
        forceClearStage: (finishTransition = true) => {
          while (knivesLeft > 0 && stageClearTimer <= 0 && !isGameOver) {
            let safeAngle = 0;
            for (let deg = 0; deg < 360; deg += 5) {
              const candidate = (deg * Math.PI) / 180;
              if (stuckAngles.every((a) => angleDiff(candidate, a) >= COLLIDE_ARC + 0.08)) {
                safeAngle = candidate;
                break;
              }
            }
            angle = (-safeAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            thrownKnife = { x: CX, y: KNIFE_HIT_Y + 2, prevY: LAUNCH_Y };
            update(0.016);
          }
          if (finishTransition && stageClearTimer > 0) {
            update(stageClearTimer + 0.05);
          }
        },
        buildStage
      }
    };
  }

  window.BladeMasterGame = {
    create: createBladeMasterGame
  };
})();
