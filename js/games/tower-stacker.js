/* ==========================================================================
   Tower Stacker — Wide-Angle Cosmic 3D Edition
   Features:
   - Kenney Space Skybox (Spiral Galaxy) backdrop with vertical altitude parallax
   - Wide-angle 3D isometric slab projection showing deep tower & full runway
   - Falling 3D sliced overhang chunks, Perfect-drop shockwaves, & space pedestal
   - On miss: Finish Stage (+10 coins, auto interstitial every 3 stages), or continue
     via Rewarded Ad or 40 coins to preserve current run score
   - Harmonic rising Web Audio pitch scale & mute toggle
   ========================================================================== */

(function () {
  'use strict';

  function hsl(h, s, l, a = 1) {
    return `hsla(${((h % 360) + 360) % 360}, ${s}%, ${l}%, ${a})`;
  }

  function createTowerStackerGame(container) {
    const gameId = 'tower-stacker';
    const STORAGE_KEY = 'arcadenexus_tower_save';

    let savedHigh = 0;
    let lastScore = 0;
    let totalCoins = 0;
    let level = 1;
    let completedStages = 0;
    let muted = false;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.highScore === 'number') savedHigh = saved.highScore;
      if (typeof saved.lastScore === 'number') lastScore = Math.max(0, Math.round(saved.lastScore));
      if (typeof saved.coins === 'number') totalCoins = Math.max(0, Math.round(saved.coins));
      if (typeof saved.level === 'number') level = Math.max(1, Math.round(saved.level));
      if (typeof saved.completedStages === 'number') completedStages = Math.max(0, Math.round(saved.completedStages));
      if (typeof saved.muted === 'boolean') muted = saved.muted;
    } catch (_) {}

    if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
      const prog = window.StorageModule.getGameProgress(gameId);
      totalCoins = Math.max(totalCoins, prog.coins || 0);
    }

    const engineHigh = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    let highScore = Math.max(engineHigh || 0, savedHigh || 0);

    function persistSave(syncProgress = false) {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ highScore, lastScore, coins: totalCoins, level, completedStages, muted })
        );
      } catch (_) {}
      if (syncProgress && window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins: totalCoins,
          stage: level,
          highScore
        });
      }
    }

    // Load Kenney Skybox Background Image
    const bgImg = new Image();
    let bgLoaded = false;
    bgImg.onload = () => { bgLoaded = true; };
    if (window.TOWER_BACKGROUNDS && window.TOWER_BACKGROUNDS.galaxy) {
      bgImg.src = window.TOWER_BACKGROUNDS.galaxy;
    }

    // Web Audio Harmonic Sound Synthesizer
    let audioCtx = null;
    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    const SCALE_NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

    function playPlaceSound(step, isPerfect) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      const baseFreq = SCALE_NOTES[step % SCALE_NOTES.length];
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = isPerfect ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      if (isPerfect) {
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.14);
      }
      gain.gain.setValueAtTime(isPerfect ? 0.11 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isPerfect ? 0.22 : 0.14));
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    function playFailSound() {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.34);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" style="flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">🏗️ Tower Stacker</span></div>
          <div class="hud-item"><span class="hud-label">STAGE</span><span class="hud-val text-cyan" id="ts-stage">${level}</span></div>
          <div class="hud-item"><span class="hud-label">COINS</span><span class="hud-val text-amber" id="ts-coins">🪙 ${totalCoins}</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-val text-amber" id="ts-score">0</span></div>
          <div class="hud-item"><span class="hud-label">BEST</span><span class="hud-val" id="ts-best">${highScore}</span></div>
          <div class="hud-item" style="display:flex;gap:8px;align-items:center;">
            <button class="hud-restart-btn" id="ts-mute" title="Toggle Sound">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="ts-restart" title="Restart Stage">↻ Restart</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="ts-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#ts-viewport');
    const stageEl = container.querySelector('#ts-stage');
    const coinsEl = container.querySelector('#ts-coins');
    const scoreEl = container.querySelector('#ts-score');
    const bestEl = container.querySelector('#ts-best');
    const muteBtn = container.querySelector('#ts-mute');
    const restartBtn = container.querySelector('#ts-restart');

    const W = 640;
    const H = 520;
    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.display = 'block';
    canvas.style.borderRadius = '12px';
    canvas.style.border = '1px solid rgba(148,163,184,0.28)';
    canvas.style.touchAction = 'manipulation';
    canvas.style.userSelect = 'none';
    viewport.appendChild(canvas);
    if (window.kozoFitBox) window.kozoFitBox(canvas, viewport, W, H, { padX: 8, padY: 8 });

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const BASE_W = 138;
    const SLAB_H = 18;
    const DEPTH_DX = 22;
    const DEPTH_DY = -13;
    const SWING_MIN_X = 44;
    const SWING_MAX_X = W - 44 - DEPTH_DX;
    const PERFECT_TOL = 5.5;
    const ANCHOR_SCREEN_Y = H - 86;

    let stack = [];
    let current = null;
    let debris = [];
    let shockwaves = [];
    let popups = [];
    let stars = [];

    let score = 0;
    let lastMissedSnapshot = null;
    let combo = 0;
    let hueBase = 175;
    let camY = 0;
    let targetCamY = 0;
    let isGameOver = false;
    let shakeMag = 0;

    let animId = 0;
    let lastTime = performance.now();

    function seedStars() {
      stars = [];
      for (let i = 0; i < 42; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 0.7 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 2.2
        });
      }
    }

    function worldToScreenY(worldY) {
      return ANCHOR_SCREEN_Y - (worldY - camY);
    }

    function resetGame() {
      const prevOverlay = viewport.querySelector('#ts-gameover-overlay');
      if (prevOverlay) prevOverlay.remove();

      hueBase = Math.floor(Math.random() * 360);
      stack = [
        {
          x: (W - DEPTH_DX - BASE_W) * 0.5,
          y: 0,
          w: BASE_W,
          h: SLAB_H,
          hue: hueBase
        }
      ];
      debris = [];
      shockwaves = [];
      popups = [];
      score = 0;
      lastMissedSnapshot = null;
      combo = 0;
      camY = 0;
      targetCamY = 0;
      isGameOver = false;
      shakeMag = 0;

      spawnNextSlab();
      syncHud();
    }

    function spawnNextSlab(fromSnapshot = null) {
      const top = stack[stack.length - 1];
      const floorIdx = stack.length;
      const fromLeft = fromSnapshot ? fromSnapshot.dir > 0 : (floorIdx % 2 === 1);
      const w = fromSnapshot ? fromSnapshot.w : top.w;
      const startX = fromLeft ? SWING_MIN_X : SWING_MAX_X - w;
      const speed = fromSnapshot ? fromSnapshot.speed : Math.min(430, 185 + floorIdx * 7.5);
      const nextHue = fromSnapshot ? fromSnapshot.hue : ((hueBase + floorIdx * 11) % 360);

      current = {
        x: startX,
        y: top.y + SLAB_H,
        w,
        h: SLAB_H,
        hue: nextHue,
        dir: fromLeft ? 1 : -1,
        speed
      };

      const stackTopWorldY = current.y;
      const desiredScreenTop = 210;
      const minCam = (stackTopWorldY - (ANCHOR_SCREEN_Y - desiredScreenTop));
      targetCamY = Math.max(0, minCam);
    }

    function syncHud() {
      if (stageEl) stageEl.textContent = String(level);
      if (coinsEl) coinsEl.textContent = `🪙 ${totalCoins}`;
      if (scoreEl) scoreEl.textContent = String(score);
      if (bestEl) bestEl.textContent = String(highScore);
    }

    function continueFromLastPiece() {
      const prevOverlay = viewport.querySelector('#ts-gameover-overlay');
      if (prevOverlay) prevOverlay.remove();
      isGameOver = false;
      shakeMag = 0;
      spawnNextSlab(lastMissedSnapshot);
      lastMissedSnapshot = null;
      persistSave(true);
      syncHud();
    }

    function showLossModal() {
      const prev = viewport.querySelector('#ts-gameover-overlay');
      if (prev) prev.remove();

      const overlay = document.createElement('div');
      overlay.id = 'ts-gameover-overlay';
      overlay.className = 'game-over-overlay';
      const floorsBuilt = Math.max(0, stack.length - 1);
      const canBuy = totalCoins >= 40;

      overlay.innerHTML = `
        <div class="game-over-card" dir="rtl" style="max-width:348px;background:linear-gradient(165deg,#0f172a,#1e293b);border:1.5px solid rgba(251,191,36,0.45);color:#f8fafc;">
          <h2 class="game-over-title" style="color:#fb7185;margin:0;">سقطت القطعة!</h2>
          <div style="font-size:12px;color:#cbd5e1;">المرحلة ${level} • الطوابق: <strong>${floorsBuilt}</strong></div>
          <div class="game-over-score-row" style="width:100%;justify-content:center;gap:16px;">
            <div class="go-stat">
              <span class="stat-lbl" style="color:#94a3b8;">السكور الحالي</span>
              <span class="stat-num" style="color:#38bdf8;">${score}</span>
            </div>
            <div class="go-stat">
              <span class="stat-lbl" style="color:#94a3b8;">أعلى سكور</span>
              <span class="stat-num" style="color:#fde047;">${highScore}</span>
            </div>
          </div>
          <div style="font-size:13px;font-weight:800;color:#fde047;">رصيدك الحالي: 🪙 ${totalCoins}</div>
          <div style="display:flex;flex-direction:column;gap:9px;width:100%;margin-top:4px;">
            <button type="button" class="stage-btn-primary restart-btn" id="ts-ad-continue-btn"
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#ffffff;font-weight:800;">
              🎬 شاهد إعلاناً لإكمال المرحلة (${score})
            </button>
            <button type="button" class="stage-btn-primary restart-btn" id="ts-buy-continue-btn" ${canBuy ? '' : 'disabled'}
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;${canBuy ? 'background:linear-gradient(135deg,#f59e0b,#d97706);color:#0f172a;font-weight:800;' : 'background:#334155;color:#94a3b8;opacity:0.55;cursor:not-allowed;'}">
              🪙 دفع 40 عملة لإكمال المرحلة (${score})
            </button>
            <button type="button" class="stage-btn-secondary restart-btn" id="ts-finish-stage-btn"
              style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:none;background:linear-gradient(135deg,#059669,#10b981);color:#ffffff;font-weight:800;">
              🏁 إنهاء المرحلة والحصول على 10 🪙
            </button>
          </div>
          <div id="ts-ad-status" style="display:none;font-size:11px;color:#fca5a5;margin-top:4px;"></div>
        </div>
      `;
      viewport.appendChild(overlay);

      const statusEl = overlay.querySelector('#ts-ad-status');
      const adBtn = overlay.querySelector('#ts-ad-continue-btn');
      const buyBtn = overlay.querySelector('#ts-buy-continue-btn');
      const finishBtn = overlay.querySelector('#ts-finish-stage-btn');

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
            placement: 'tower_continue_last_piece',
            rewardType: 'continue',
            amount: 1,
            onReward: continueFromLastPiece,
            onCancel: () => {
              if (statusEl) {
                statusEl.textContent = 'توقف الإعلان — يمكنك المتابعة بالإعلان أو دفع 40 🪙 أو إنهاء المرحلة.';
                statusEl.style.display = 'block';
              }
            },
            onUnavailable: onUnavail
          });
        };
      }

      if (buyBtn) {
        buyBtn.onclick = () => {
          if (totalCoins < 40) return;
          totalCoins -= 40;
          continueFromLastPiece();
        };
      }

      if (finishBtn) {
        finishBtn.onclick = () => {
          lastScore = score;
          if (score > highScore) highScore = score;
          totalCoins += 10;
          completedStages += 1;
          level += 1;
          persistSave(false);
          if (window.StorageModule) {
            window.StorageModule.recordWin(gameId, {
              score,
              stage: level,
              absoluteCoins: totalCoins
            });
          }

          const startNext = () => resetGame();
          if (completedStages % 3 === 0 && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'tower_every_3_stages',
              onClose: startNext
            });
          } else {
            startNext();
          }
        };
      }
    }

    function dropSlab() {
      getAudio();
      if (isGameOver) return;
      if (!current) return;

      const top = stack[stack.length - 1];
      const diff = current.x - top.x;

      if (Math.abs(diff) >= current.w) {
        lastMissedSnapshot = {
          w: current.w,
          hue: current.hue,
          dir: current.dir,
          speed: current.speed
        };
        debris.push({
          x: current.x,
          y: current.y,
          w: current.w,
          h: current.h,
          hue: current.hue,
          vx: diff >= 0 ? 75 : -75,
          vy: -40,
          rot: 0,
          vrot: diff >= 0 ? 1.8 : -1.8,
          alpha: 1
        });
        current = null;
        isGameOver = true;
        shakeMag = 7;
        playFailSound();

        lastScore = score;
        if (score > highScore) {
          highScore = score;
          if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
            window.StorageModule.saveHighScore(gameId, highScore);
          }
        }
        persistSave();
        syncHud();
        showLossModal();
        return;
      }

      const isPerfect = Math.abs(diff) <= PERFECT_TOL;
      let placedX = diff > 0 ? current.x : top.x;
      let placedW = current.w - Math.abs(diff);

      if (isPerfect) {
        placedX = top.x;
        placedW = top.w;
        combo += 1;
        if (combo >= 5 && placedW < BASE_W) {
          const grow = Math.min(8, BASE_W - placedW);
          placedX -= grow * 0.5;
          placedW += grow;
        }
        shockwaves.push({
          x: placedX,
          y: current.y,
          w: placedW,
          hue: current.hue,
          t: 0
        });
      } else {
        combo = 0;
        const cutW = Math.abs(diff);
        const cutX = diff > 0 ? top.x + top.w : current.x;
        debris.push({
          x: cutX,
          y: current.y,
          w: cutW,
          h: current.h,
          hue: current.hue,
          vx: diff > 0 ? 85 : -85,
          vy: 35,
          rot: 0,
          vrot: diff > 0 ? 2.8 : -2.8,
          alpha: 1
        });
      }

      stack.push({
        x: placedX,
        y: current.y,
        w: placedW,
        h: SLAB_H,
        hue: current.hue
      });

      const gainedScore = isPerfect ? 15 + Math.min(combo, 6) * 5 : 10;
      score += gainedScore;

      if (score > highScore) {
        highScore = score;
        persistSave();
        if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
          window.StorageModule.saveHighScore(gameId, highScore);
        }
      }

      playPlaceSound(stack.length - 1, isPerfect);

      popups.push({
        x: placedX + placedW * 0.5 + DEPTH_DX * 0.4,
        y: current.y + SLAB_H + 6,
        text: isPerfect ? (combo > 1 ? `PERFECT x${combo}!` : 'PERFECT!') : `+${gainedScore}`,
        hue: current.hue,
        isPerfect,
        t: 0
      });

      spawnNextSlab();
      syncHud();
    }

    function drawBackground() {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#090b1d');
      grad.addColorStop(1, '#151230');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      if (bgLoaded) {
        const coverScale = Math.max(W / bgImg.width, (H * 1.35) / bgImg.height);
        const drawW = bgImg.width * coverScale;
        const drawH = bgImg.height * coverScale;
        const dx = (W - drawW) * 0.5;
        const climbProgress = Math.min(1, camY / 2600);
        const maxShift = Math.max(0, drawH - H);
        const dy = -maxShift * (0.72 - climbProgress * 0.58);

        ctx.save();
        ctx.drawImage(bgImg, dx, dy, drawW, drawH);
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.18, W * 0.5, H * 0.5, W * 0.78);
        vig.addColorStop(0, 'rgba(10, 12, 30, 0.05)');
        vig.addColorStop(1, 'rgba(6, 7, 18, 0.48)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      const tSec = performance.now() * 0.001;
      stars.forEach((s) => {
        const py = ((s.y + camY * 0.12) % H + H) % H;
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * s.speed + s.phase));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(s.x, py, s.r, s.r);
      });
    }

    function draw3DSlab(x, screenY, w, h, hue, alpha = 1) {
      if (w <= 0.5) return;
      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.beginPath();
      ctx.moveTo(x, screenY);
      ctx.lineTo(x + DEPTH_DX, screenY + DEPTH_DY);
      ctx.lineTo(x + w + DEPTH_DX, screenY + DEPTH_DY);
      ctx.lineTo(x + w, screenY);
      ctx.closePath();
      const topGrad = ctx.createLinearGradient(x, screenY + DEPTH_DY, x + w, screenY);
      topGrad.addColorStop(0, hsl(hue, 88, 72));
      topGrad.addColorStop(1, hsl(hue + 14, 86, 62));
      ctx.fillStyle = topGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + w, screenY);
      ctx.lineTo(x + w + DEPTH_DX, screenY + DEPTH_DY);
      ctx.lineTo(x + w + DEPTH_DX, screenY + DEPTH_DY + h);
      ctx.lineTo(x + w, screenY + h);
      ctx.closePath();
      ctx.fillStyle = hsl(hue - 6, 72, 34);
      ctx.fill();

      const frontGrad = ctx.createLinearGradient(x, screenY, x, screenY + h);
      frontGrad.addColorStop(0, hsl(hue, 84, 56));
      frontGrad.addColorStop(1, hsl(hue - 4, 80, 44));
      ctx.fillStyle = frontGrad;
      ctx.fillRect(x, screenY, w, h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, screenY);
      ctx.lineTo(x + w, screenY);
      ctx.lineTo(x + w + DEPTH_DX, screenY + DEPTH_DY);
      ctx.stroke();

      ctx.restore();
    }

    function drawPedestal(baseSlab) {
      const sy = worldToScreenY(baseSlab.y);
      if (sy > H + 30) return;
      const pedH = Math.max(40, H - sy + 40);
      const x = baseSlab.x;
      const w = baseSlab.w;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + w, sy);
      ctx.lineTo(x + w + DEPTH_DX, sy + DEPTH_DY);
      ctx.lineTo(x + w + DEPTH_DX, sy + DEPTH_DY + pedH);
      ctx.lineTo(x + w, sy + pedH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();

      const pGrad = ctx.createLinearGradient(x, sy, x, sy + pedH);
      pGrad.addColorStop(0, 'rgba(30, 41, 59, 0.95)');
      pGrad.addColorStop(1, 'rgba(8, 12, 26, 0.98)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(x, sy, w, pedH);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.fillRect(x, sy, w, 1.5);
      ctx.restore();
    }

    function update(dt) {
      camY += (targetCamY - camY) * Math.min(1, dt * 6.5);
      if (shakeMag > 0) shakeMag = Math.max(0, shakeMag - dt * 28);

      if (!isGameOver && current) {
        current.x += current.speed * current.dir * dt;
        if (current.x + current.w >= SWING_MAX_X) {
          current.x = SWING_MAX_X - current.w;
          current.dir = -1;
        } else if (current.x <= SWING_MIN_X) {
          current.x = SWING_MIN_X;
          current.dir = 1;
        }
      }

      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.vy -= 520 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.vrot * dt;
        d.alpha -= dt * 0.65;
        if (d.alpha <= 0 || worldToScreenY(d.y) > H + 120) {
          debris.splice(i, 1);
        }
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        shockwaves[i].t += dt;
        if (shockwaves[i].t >= 0.55) shockwaves.splice(i, 1);
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].t += dt;
        popups[i].y += dt * 42;
        if (popups[i].t >= 0.95) popups.splice(i, 1);
      }
    }

    function render() {
      ctx.save();
      if (shakeMag > 0) {
        const sx = (Math.random() - 0.5) * shakeMag;
        const sy = (Math.random() - 0.5) * shakeMag;
        ctx.translate(sx, sy);
      }

      drawBackground();

      if (stack.length > 0) {
        drawPedestal(stack[0]);
      }

      for (let i = 0; i < stack.length; i++) {
        const b = stack[i];
        const sy = worldToScreenY(b.y) - b.h;
        if (sy > H + 40 || sy + b.h + DEPTH_DY < -60) continue;
        draw3DSlab(b.x, sy, b.w, b.h, b.hue, 1);
      }

      shockwaves.forEach((sw) => {
        const p = sw.t / 0.55;
        const expand = p * 34;
        const sy = worldToScreenY(sw.y) - SLAB_H;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - p) * 0.85})`;
        ctx.lineWidth = 2.5 * (1 - p) + 0.5;
        ctx.beginPath();
        ctx.moveTo(sw.x - expand, sy);
        ctx.lineTo(sw.x + DEPTH_DX, sy + DEPTH_DY - expand * 0.45);
        ctx.lineTo(sw.x + sw.w + DEPTH_DX + expand, sy + DEPTH_DY - expand * 0.45);
        ctx.lineTo(sw.x + sw.w + expand, sy);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      });

      if (current && !isGameOver) {
        const sy = worldToScreenY(current.y) - current.h;
        draw3DSlab(current.x, sy, current.w, current.h, current.hue, 1);

        const top = stack[stack.length - 1];
        if (top && Math.abs(current.x - top.x) <= PERFECT_TOL) {
          ctx.save();
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(top.x, sy + current.h);
          ctx.lineTo(top.x, sy + current.h + 12);
          ctx.moveTo(top.x + top.w, sy + current.h);
          ctx.lineTo(top.x + top.w, sy + current.h + 12);
          ctx.stroke();
          ctx.restore();
        }
      }

      debris.forEach((d) => {
        const sy = worldToScreenY(d.y) - d.h;
        ctx.save();
        const cx = d.x + d.w * 0.5;
        const cy = sy + d.h * 0.5;
        ctx.translate(cx, cy);
        ctx.rotate(d.rot);
        draw3DSlab(-d.w * 0.5, -d.h * 0.5, d.w, d.h, d.hue, Math.max(0, d.alpha));
        ctx.restore();
      });

      popups.forEach((pop) => {
        const p = pop.t / 0.95;
        const alpha = p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3);
        const sy = worldToScreenY(pop.y);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.fillStyle = pop.isPerfect ? '#fef08a' : '#e2e8f0';
        ctx.font = `800 ${pop.isPerfect ? 15 : 13}px system-ui, sans-serif`;
        ctx.fillText(pop.text, pop.x, sy - 10);
        ctx.restore();
      });

      // Top of screen stats: Coins, Current Score, Best Score (+ Stage)
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(12, 8, 175, 28, 14);
      ctx.roundRect(W * 0.5 - 88, 8, 176, 28, 14);
      ctx.roundRect(W - 187, 8, 175, 28, 14);
      ctx.fill();

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
      ctx.beginPath(); ctx.roundRect(12, 8, 175, 28, 14); ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath(); ctx.roundRect(W * 0.5 - 88, 8, 176, 28, 14); ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.beginPath(); ctx.roundRect(W - 187, 8, 175, 28, 14); ctx.stroke();

      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = '#fde047';
      ctx.fillText(`العملات: 🪙 ${totalCoins}`, 99.5, 22.5);

      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`السكور: ${score}  •  م${level}`, W * 0.5, 22.5);

      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`أعلى سكور: ${highScore}`, W - 99.5, 22.5);
      ctx.restore();

      if (stack.length === 1 && !isGameOver) {
        ctx.save();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('اضغط أو انقر بالمسافة لتثبيت القطعة', W * 0.5, 56);
        ctx.restore();
      }

      ctx.restore();
    }

    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      update(dt);
      render();
      animId = requestAnimationFrame(loop);
    }

    function onPointerDown(e) {
      e.preventDefault();
      dropSlab();
    }

    function handleKey(k) {
      const key = String(k || '').toLowerCase();
      if (key === ' ' || key === 'arrowup' || key === 'arrowdown' || key === 'w' || key === 'enter') {
        dropSlab();
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);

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
        resetGame();
      };
    }

    seedStars();
    resetGame();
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
          floorsBuilt: Math.max(0, stack.length - 1),
          score,
          lastScore,
          highScore,
          isGameOver,
          hasCurrent: !!current
        }),
        giveCoins: (n) => {
          totalCoins = Math.max(0, totalCoins + n);
          persistSave(true);
          syncHud();
        },
        placePerfectFloor: () => {
          if (!current || stack.length === 0) return;
          current.x = stack[stack.length - 1].x;
          dropSlab();
        },
        forceMiss: () => {
          if (!current || stack.length === 0) return;
          current.x = stack[stack.length - 1].x + current.w + 20;
          dropSlab();
        }
      }
    };
  }

  window.TowerStackerGame = {
    create: createTowerStackerGame
  };
})();
