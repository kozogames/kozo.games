/* ==========================================================================
   15-Tile Slide — Handcrafted Wooden Edition (9 / 12 / 15 Modes)
   Features:
   - Rich warm walnut & oak wooden cabinet aesthetics with wood grain & brass pins
   - 3 difficulty stages: 9 (3x3), 12 (4x3), and 15 (4x4) with mode selector
   - Side miniature solved reference board showing exact Left-to-Right tile order
   - Live elapsed solve timer (MM:SS) + per-stage Best Time persistence
   - Multi-tile row/column sliding, arrow keys, & Web Audio wooden clack SFX
   ========================================================================== */

(function () {
  'use strict';

  const BOARDS = {
    9:  { key: 9,  label: '9',  gridLabel: '3×3', cols: 3, rows: 3, desc: 'لوح 3×3 · سريع' },
    12: { key: 12, label: '12', gridLabel: '4×3', cols: 4, rows: 3, desc: 'لوح 4×3 · متوسط' },
    15: { key: 15, label: '15', gridLabel: '4×4', cols: 4, rows: 4, desc: 'لوح 4×4 · كلاسيكي' }
  };

  function formatTime(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatExactTime(ms) {
    const secs = Math.max(0, ms / 1000);
    const m = Math.floor(secs / 60);
    const s = (secs % 60).toFixed(1).padStart(4, '0');
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  function createTileSlideGame(container) {
    const gameId = 'sliding-puzzle';
    const STORAGE_KEY = 'arcadenexus_woodslide_save';
    const STYLE_ID = 'wood-tile-slide-styles';

    let bestTimes = {};
    let lastTimes = {};
    let roundsPlayed = 0;
    let pendingInterstitial = false;
    let waitingInterstitial = false;
    let muted = false;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (saved.bestTimes && typeof saved.bestTimes === 'object') bestTimes = saved.bestTimes;
      if (saved.lastTimes && typeof saved.lastTimes === 'object') lastTimes = saved.lastTimes;
      if (Number.isFinite(saved.roundsPlayed)) roundsPlayed = Math.max(0, Number(saved.roundsPlayed) || 0);
      if (typeof saved.muted === 'boolean') muted = saved.muted;
    } catch (_) {}

    function persistSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ bestTimes, lastTimes, roundsPlayed, muted }));
      } catch (_) {}
    }

    // Inject scoped wooden cabinet & tile styles once
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        .wts-stage-wrap {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 10px 8px;
          user-select: none;
        }
        .wts-mode-screen {
          width: 100%;
          max-width: 560px;
          padding: 22px 20px;
          border-radius: 16px;
          background:
            repeating-linear-gradient(92deg, rgba(255,214,160,0.04) 0px, rgba(255,214,160,0.04) 2px, transparent 2px, transparent 11px),
            linear-gradient(155deg, #5c371c 0%, #3d2210 55%, #2b160a 100%);
          border: 3px solid #7c4d29;
          box-shadow: inset 0 2px 0 rgba(255,220,175,0.22), 0 14px 32px rgba(0,0,0,0.45);
          text-align: center;
          color: #fef3c7;
        }
        .wts-mode-title {
          font-size: 21px;
          font-weight: 800;
          margin: 0 0 6px;
          letter-spacing: 0.4px;
          color: #fde68a;
          text-shadow: 0 2px 4px rgba(0,0,0,0.6);
        }
        .wts-mode-sub {
          font-size: 13px;
          color: #e7c8a0;
          margin: 0 0 18px;
        }
        .wts-mode-cards {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 540px) {
          .wts-mode-cards { grid-template-columns: 1fr; }
        }
        .wts-mode-card {
          cursor: pointer;
          border-radius: 12px;
          padding: 16px 12px;
          border: 2px solid #9c6231;
          background:
            repeating-linear-gradient(12deg, rgba(120,62,18,0.09) 0px, rgba(120,62,18,0.09) 3px, transparent 3px, transparent 10px),
            linear-gradient(180deg, #f3c485 0%, #d49650 58%, #b77735 100%);
          color: #3a1d08;
          box-shadow: inset 0 2px 0 rgba(255,246,220,0.65), inset 0 -4px 0 #844c19, 0 6px 14px rgba(0,0,0,0.38);
          transition: transform 0.16s ease, filter 0.16s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
        }
        .wts-mode-card:hover {
          transform: translateY(-3px);
          filter: brightness(1.06);
        }
        .wts-mode-card:active {
          transform: translateY(1px);
        }
        .wts-card-num {
          font-size: 30px;
          font-weight: 900;
          line-height: 1;
          text-shadow: 0 1px 0 rgba(255,245,220,0.55);
        }
        .wts-card-grid {
          font-size: 12px;
          font-weight: 800;
          padding: 2px 9px;
          border-radius: 999px;
          background: rgba(58,29,8,0.16);
          color: #3a1d08;
        }
        .wts-card-desc {
          font-size: 11px;
          font-weight: 600;
          color: #542c0d;
          margin-top: 2px;
        }
        .wts-card-best {
          font-size: 11px;
          font-weight: 700;
          color: #6b370f;
          margin-top: 4px;
        }

        /* Play Workspace: Main Wooden Board + Side Goal Reference */
        .wts-play-area {
          width: 100%;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 18px;
        }
        .wts-stage-pills {
          display: flex;
          gap: 6px;
          align-items: center;
          justify-content: center;
        }
        .wts-pill {
          border: 1px solid #8d5528;
          background: rgba(56, 31, 14, 0.85);
          color: #f3d2a4;
          font-size: 12px;
          font-weight: 700;
          padding: 5px 12px;
          border-radius: 999px;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .wts-pill.active {
          background: linear-gradient(180deg, #f3c485 0%, #cf8e46 100%);
          color: #3a1d08;
          border-color: #fde68a;
          box-shadow: 0 2px 8px rgba(245,158,11,0.35);
        }
        .wts-frame {
          position: relative;
          padding: 15px;
          border-radius: 16px;
          background:
            repeating-linear-gradient(94deg, rgba(255,214,160,0.045) 0px, rgba(255,214,160,0.045) 2px, transparent 2px, transparent 10px),
            linear-gradient(150deg, #6b3f20 0%, #4b2b14 50%, #341c0b 100%);
          border: 3px solid #8b552c;
          box-shadow:
            inset 0 2px 1px rgba(255,228,185,0.28),
            inset 0 -3px 6px rgba(0,0,0,0.5),
            0 14px 28px rgba(0,0,0,0.45);
        }
        .wts-pin {
          position: absolute;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: radial-gradient(circle at 30% 30%, #fef08a, #b45309);
          box-shadow: 0 1px 2px rgba(0,0,0,0.65);
        }
        .wts-pin.tl { top: 6px; left: 6px; }
        .wts-pin.tr { top: 6px; right: 6px; }
        .wts-pin.bl { bottom: 6px; left: 6px; }
        .wts-pin.br { bottom: 6px; right: 6px; }

        .wts-tray {
          position: relative;
          border-radius: 10px;
          background:
            repeating-linear-gradient(2deg, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.12) 2px, transparent 2px, transparent 9px),
            linear-gradient(180deg, #1d0f06 0%, #2b170a 100%);
          box-shadow: inset 0 4px 12px rgba(0,0,0,0.8), 0 1px 0 rgba(255,220,170,0.18);
          overflow: hidden;
        }
        .wts-tile {
          position: absolute;
          top: 0;
          left: 0;
          border: none;
          border-radius: 10px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Trebuchet MS', system-ui, sans-serif;
          font-weight: 900;
          color: #3a1d07;
          text-shadow: 0 1px 0 rgba(255,244,214,0.65);
          background:
            repeating-linear-gradient(
              8deg,
              rgba(130, 68, 22, 0.08) 0px,
              rgba(130, 68, 22, 0.08) 2px,
              transparent 2px,
              transparent 8px
            ),
            linear-gradient(165deg, #f6ca8c 0%, #dfa15b 52%, #be7b37 100%);
          box-shadow:
            inset 0 2px 0 rgba(255, 248, 226, 0.72),
            inset 0 -4px 0 #8a4f1b,
            inset 1px 0 0 rgba(255,235,195,0.4),
            0 4px 8px rgba(0, 0, 0, 0.5);
          transition: transform 0.11s cubic-bezier(0.22, 1, 0.36, 1), filter 0.12s ease;
          padding: 0;
        }
        .wts-tile:hover {
          filter: brightness(1.06);
        }
        .wts-tile.in-place::after {
          content: '';
          position: absolute;
          top: 6px;
          right: 6px;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #15803d;
          box-shadow: 0 0 0 1.5px rgba(254,243,199,0.75);
        }
        .wts-tile.solved-glow {
          box-shadow:
            inset 0 2px 0 rgba(255, 250, 225, 0.85),
            inset 0 -4px 0 #92541c,
            0 0 14px rgba(251, 191, 36, 0.45);
        }

        /* Side Reference Miniature Solved Board */
        .wts-ref-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 12px;
          border-radius: 14px;
          background:
            repeating-linear-gradient(92deg, rgba(255,214,160,0.035) 0px, rgba(255,214,160,0.035) 2px, transparent 2px, transparent 10px),
            linear-gradient(160deg, #4b2b14 0%, #2f1a0c 100%);
          border: 2px solid #7d4c27;
          box-shadow: inset 0 1px 0 rgba(255,225,180,0.22), 0 8px 20px rgba(0,0,0,0.35);
          color: #fde68a;
        }
        .wts-ref-header {
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.4px;
          text-transform: uppercase;
          color: #fde68a;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .wts-ref-dir {
          font-size: 11px;
          font-weight: 700;
          color: #eab308;
          background: rgba(20, 10, 4, 0.55);
          padding: 2px 8px;
          border-radius: 999px;
        }
        .wts-ref-grid {
          display: grid;
          gap: 4px;
          padding: 6px;
          border-radius: 8px;
          background: #1d0e05;
          box-shadow: inset 0 2px 6px rgba(0,0,0,0.7);
        }
        .wts-ref-cell {
          width: 28px;
          height: 28px;
          border-radius: 5px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 800;
          color: #3a1d07;
          background: linear-gradient(170deg, #f3c485 0%, #cf8e46 100%);
          box-shadow: inset 0 1px 0 rgba(255,248,225,0.65), inset 0 -2px 0 #8a4f1b;
        }
        .wts-ref-cell.empty {
          background: rgba(15, 7, 2, 0.65);
          box-shadow: inset 0 1px 4px rgba(0,0,0,0.85);
        }

        /* Win Overlay inside Tray */
        .wts-win-overlay {
          position: absolute;
          inset: 0;
          background: rgba(24, 12, 5, 0.84);
          backdrop-filter: blur(3px);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          text-align: center;
          padding: 16px;
          color: #fef3c7;
          z-index: 5;
          border-radius: 10px;
          animation: wtsFadeIn 0.25s ease;
        }
        @keyframes wtsFadeIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }
        .wts-win-btn {
          border: none;
          border-radius: 9px;
          padding: 9px 18px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          color: #3a1d07;
          background: linear-gradient(180deg, #fde68a 0%, #f59e0b 100%);
          box-shadow: 0 4px 12px rgba(245,158,11,0.35);
        }
        .wts-win-btn.secondary {
          background: rgba(92, 55, 28, 0.9);
          color: #fde68a;
          border: 1px solid #9c6231;
          box-shadow: none;
        }
      `;
      document.head.appendChild(style);
    }

    // Tactile Wooden Web Audio Synthesizer
    let audioCtx = null;
    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playWoodSound(type) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      if (type === 'slide') {
        // Warm hollow wooden block clack
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(165, now + 0.055);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (type === 'thud') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.075);
      } else if (type === 'win') {
        // Warm marimba-like wooden win arpeggio
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const t = now + i * 0.08;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.12, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          osc.connect(gain).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.3);
        });
      }
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" dir="rtl" style="flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label">اللعبة</span><span class="hud-val title-val">🪵 15-Tile Slide</span></div>
          <div class="hud-item"><span class="hud-label">الخشب</span><span class="hud-val text-cyan" id="wts-stage-val">—</span></div>
          <div class="hud-item"><span class="hud-label">المؤقت</span><span class="hud-val text-amber" id="wts-time">00:00</span></div>
          <div class="hud-item"><span class="hud-label">آخر وقت</span><span class="hud-val" id="wts-last" style="color:#047857;">--:--</span></div>
          <div class="hud-item"><span class="hud-label">الحركات</span><span class="hud-val" id="wts-moves">0</span></div>
          <div class="hud-item" style="display:flex;gap:6px;align-items:center;">
            <button class="hud-restart-btn" id="wts-mute" title="الصوت">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="wts-modes-btn" title="تغيير عدد الأخشاب">عدد الأخشاب</button>
            <button class="hud-restart-btn" id="wts-restart" title="خلط">↻ خلط</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="wts-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#wts-viewport');
    const stageValEl = container.querySelector('#wts-stage-val');
    const timeEl = container.querySelector('#wts-time');
    const lastEl = container.querySelector('#wts-last');
    const movesEl = container.querySelector('#wts-moves');
    const muteBtn = container.querySelector('#wts-mute');
    const modesBtn = container.querySelector('#wts-modes-btn');
    const restartBtn = container.querySelector('#wts-restart');

    let currentStage = null; // STAGES[9] | STAGES[12] | STAGES[15]
    let board = [];          // Flat array length = cols * rows, 0 = empty slot
    let tileEls = {};        // Map value -> button element for smooth CSS transform slides
    let moves = 0;
    let isSolved = false;
    let startMs = 0;
    let elapsedMs = 0;
    let timerInterval = 0;

    let trayEl = null;
    let cellSize = 76;
    const GAP = 7;

    function stopTimer() {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = 0;
      }
    }

    function startTimer() {
      stopTimer();
      startMs = performance.now();
      elapsedMs = 0;
      if (timeEl) timeEl.textContent = '00:00';
      timerInterval = setInterval(() => {
        if (isSolved) return;
        elapsedMs = performance.now() - startMs;
        if (timeEl) timeEl.textContent = formatTime(elapsedMs);
      }, 200);
    }

    function isBoardSolved(arr) {
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] !== i + 1) return false;
      }
      return arr[arr.length - 1] === 0;
    }

    function generateSolvableBoard(cols, rows) {
      const total = cols * rows;
      const arr = Array.from({ length: total - 1 }, (_, i) => i + 1).concat([0]);
      let emptyIdx = total - 1;
      let prevIdx = -1;
      const steps = 140 + total * 10;

      for (let s = 0; s < steps; s++) {
        const er = Math.floor(emptyIdx / cols);
        const ec = emptyIdx % cols;
        const neighbors = [];
        if (er > 0) neighbors.push(emptyIdx - cols);
        if (er < rows - 1) neighbors.push(emptyIdx + cols);
        if (ec > 0) neighbors.push(emptyIdx - 1);
        if (ec < cols - 1) neighbors.push(emptyIdx + 1);

        const filtered = neighbors.filter((n) => n !== prevIdx);
        const pick = filtered[Math.floor(Math.random() * filtered.length)];
        [arr[emptyIdx], arr[pick]] = [arr[pick], arr[emptyIdx]];
        prevIdx = emptyIdx;
        emptyIdx = pick;
      }

      // Ensure never accidentally starts already solved
      if (isBoardSolved(arr)) {
        [arr[total - 2], arr[total - 1]] = [arr[total - 1], arr[total - 2]];
      }
      return arr;
    }

    function runWithInterstitialIfDue(actionFn) {
      if (pendingInterstitial && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
        pendingInterstitial = false;
        waitingInterstitial = true;
        window.ArcadeAds.showInterstitial({
          gameId,
          placement: 'woodslide_every_2_plays',
          onClose: () => {
            waitingInterstitial = false;
            actionFn();
          }
        });
      } else {
        actionFn();
      }
    }

    function updateHudStats() {
      if (stageValEl) {
        stageValEl.textContent = currentStage ? `${currentStage.label} خشبة` : 'اختر';
      }
      if (movesEl) movesEl.textContent = String(moves);
      if (lastEl) {
        const lt = currentStage && lastTimes[currentStage.key];
        lastEl.textContent = lt ? formatExactTime(lt) : '--:--';
      }
    }

    function showModeSelector() {
      stopTimer();
      currentStage = null;
      isSolved = false;
      moves = 0;
      elapsedMs = 0;
      if (timeEl) timeEl.textContent = '00:00';
      updateHudStats();

      viewport.innerHTML = `
        <div class="wts-stage-wrap">
          <div class="wts-mode-screen" dir="rtl">
            <h3 class="wts-mode-title">🪵 اختر عدد الأخشاب</h3>
            <p class="wts-mode-sub">رتّب الأرقام من اليسار إلى اليمين واحسب وقتك — كل لوح يحتفظ بآخر مؤقت لك</p>
            <div class="wts-mode-cards" dir="ltr">
              ${[9, 12, 15].map((k) => {
                const st = BOARDS[k];
                const lt = lastTimes[k] ? formatExactTime(lastTimes[k]) : '—';
                const bt = bestTimes[k] ? formatExactTime(bestTimes[k]) : '—';
                return `
                  <button type="button" class="wts-mode-card" data-stage="${k}">
                    <span class="wts-card-num">${st.label}</span>
                    <span class="wts-card-grid">${st.gridLabel}</span>
                    <span class="wts-card-desc">${st.desc}</span>
                    <span class="wts-card-best">🕒 آخر وقت: ${lt}</span>
                    <span class="wts-card-best" style="opacity:0.8;">⏱ الأفضل: ${bt}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      viewport.querySelectorAll('.wts-mode-card').forEach((card) => {
        card.onclick = () => {
          getAudio();
          playWoodSound('slide');
          startStage(Number(card.dataset.stage));
        };
      });
    }

    function startStage(stageKey) {
      currentStage = BOARDS[stageKey] || BOARDS[15];
      const { cols, rows } = currentStage;
      board = generateSolvableBoard(cols, rows);
      moves = 0;
      isSolved = false;
      tileEls = {};

      // Responsive tile sizing for 3x3, 4x3, and 4x4
      const maxBoardW = Math.min(340, Math.max(240, (viewport.clientWidth || 560) - 210));
      cellSize = Math.floor((maxBoardW - GAP * (cols + 1)) / cols);
      cellSize = Math.max(58, Math.min(82, cellSize));

      const trayW = cols * cellSize + (cols + 1) * GAP;
      const trayH = rows * cellSize + (rows + 1) * GAP;

      const solvedOrder = Array.from({ length: cols * rows - 1 }, (_, i) => i + 1).concat([0]);

      viewport.innerHTML = `
        <div class="wts-stage-wrap">
          <div class="wts-stage-pills" dir="rtl">
            ${[9, 12, 15].map((k) => `
              <button type="button" class="wts-pill ${k === currentStage.key ? 'active' : ''}" data-pick="${k}">
                ${BOARDS[k].label} خشبة (${BOARDS[k].gridLabel})
              </button>
            `).join('')}
          </div>
          <div class="wts-play-area">
            <div class="wts-frame">
              <span class="wts-pin tl"></span>
              <span class="wts-pin tr"></span>
              <span class="wts-pin bl"></span>
              <span class="wts-pin br"></span>
              <div class="wts-tray" id="wts-tray" style="width:${trayW}px;height:${trayH}px;"></div>
            </div>

            <aside class="wts-ref-card" aria-label="ترتيب الهدف">
              <div class="wts-ref-header">🎯 الترتيب المطلوب</div>
              <div class="wts-ref-dir" dir="ltr">1 → 2 → 3</div>
              <div class="wts-ref-grid" dir="ltr" style="grid-template-columns:repeat(${cols}, 28px);">
                ${solvedOrder.map((val) => `
                  <div class="wts-ref-cell ${val === 0 ? 'empty' : ''}">${val > 0 ? val : ''}</div>
                `).join('')}
              </div>
            </aside>
          </div>
        </div>
      `;

      trayEl = viewport.querySelector('#wts-tray');

      viewport.querySelectorAll('.wts-pill').forEach((btn) => {
        btn.onclick = () => {
          if (waitingInterstitial) return;
          btn.blur();
          getAudio();
          playWoodSound('slide');
          const picked = Number(btn.dataset.pick);
          runWithInterstitialIfDue(() => startStage(picked));
        };
      });

      // Create wooden tile elements positioned cleanly inside the tray
      board.forEach((val) => {
        if (val === 0) return;
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'wts-tile';
        tile.textContent = String(val);
        tile.style.width = `${cellSize}px`;
        tile.style.height = `${cellSize}px`;
        tile.style.fontSize = `${Math.round(cellSize * 0.4)}px`;
        tile.onclick = () => onTileClick(val);
        trayEl.appendChild(tile);
        tileEls[val] = tile;
      });

      positionTiles();
      updateHudStats();
      startTimer();
    }

    function positionTiles() {
      if (!currentStage) return;
      const { cols } = currentStage;
      board.forEach((val, idx) => {
        if (val === 0) return;
        const el = tileEls[val];
        if (!el) return;
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x = GAP + c * (cellSize + GAP);
        const y = GAP + r * (cellSize + GAP);
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        el.classList.toggle('in-place', val === idx + 1);
        el.classList.toggle('solved-glow', isSolved);
      });
    }

    function onTileClick(val) {
      getAudio();
      if (isSolved || !currentStage) return;
      const idx = board.indexOf(val);
      if (idx < 0) return;

      const { cols } = currentStage;
      const emptyIdx = board.indexOf(0);
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const er = Math.floor(emptyIdx / cols);
      const ec = emptyIdx % cols;

      // Allow sliding single adjacent tile OR shifting an entire row/column toward the empty gap!
      if (r === er && c !== ec) {
        const step = c < ec ? -1 : 1;
        for (let col = ec; col !== c; col += step) {
          const from = r * cols + (col + step);
          const to = r * cols + col;
          board[to] = board[from];
        }
        board[idx] = 0;
        finishMove();
      } else if (c === ec && r !== er) {
        const step = r < er ? -1 : 1;
        for (let row = er; row !== r; row += step) {
          const from = (row + step) * cols + c;
          const to = row * cols + c;
          board[to] = board[from];
        }
        board[idx] = 0;
        finishMove();
      } else {
        playWoodSound('thud');
      }
    }

    function onRoundSolved() {
      isSolved = true;
      elapsedMs = Math.max(100, performance.now() - startMs);
      stopTimer();
      if (timeEl) timeEl.textContent = formatTime(elapsedMs);
      positionTiles();
      playWoodSound('win');

      const k = currentStage.key;
      lastTimes[k] = elapsedMs;
      if (!bestTimes[k] || elapsedMs < bestTimes[k]) {
        bestTimes[k] = elapsedMs;
      }
      roundsPlayed += 1;
      if (roundsPlayed % 2 === 0) {
        pendingInterstitial = true;
      }
      persistSave();
      showSolvedTimerOverlay();
      updateHudStats();
    }

    function finishMove() {
      moves += 1;
      playWoodSound('slide');
      positionTiles();

      if (isBoardSolved(board)) {
        onRoundSolved();
      } else {
        updateHudStats();
      }
    }

    function showSolvedTimerOverlay() {
      if (!trayEl || !currentStage) return;
      const k = currentStage.key;
      const overlay = document.createElement('div');
      overlay.id = 'wts-solved-overlay';
      overlay.className = 'wts-win-overlay';
      overlay.setAttribute('dir', 'rtl');
      overlay.innerHTML = `
        <div style="font-size:26px;line-height:1;">⏱️</div>
        <div style="font-size:17px;font-weight:800;color:#fde68a;">تم ترتيب ${k} خشبة!</div>
        <div style="font-size:13px;color:#f3d2a4;">
          الوقت المستغرق: <strong id="wts-overlay-time">${formatExactTime(elapsedMs)}</strong> • الحركات: <strong>${moves}</strong>
        </div>
        <div style="font-size:11.5px;color:#e7c8a0;">
          🕒 آخر مؤقت لهذا العدد: <strong>${formatExactTime(lastTimes[k])}</strong>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
          <button type="button" class="wts-win-btn" id="wts-again-btn">↻ العب مرة أخرى</button>
          <button type="button" class="wts-win-btn secondary" id="wts-change-btn">🪵 تغيير عدد الخشب</button>
        </div>
      `;
      trayEl.appendChild(overlay);

      const againBtn = overlay.querySelector('#wts-again-btn');
      if (againBtn) {
        againBtn.onclick = () => {
          if (waitingInterstitial) return;
          getAudio();
          playWoodSound('slide');
          runWithInterstitialIfDue(() => startStage(k));
        };
      }
      const changeBtn = overlay.querySelector('#wts-change-btn');
      if (changeBtn) {
        changeBtn.onclick = () => {
          if (waitingInterstitial) return;
          getAudio();
          playWoodSound('slide');
          runWithInterstitialIfDue(() => showModeSelector());
        };
      }
    }

    function handleKey(k) {
      if (!currentStage || isSolved) return;
      const key = String(k || '').toLowerCase();
      const { cols, rows } = currentStage;
      const emptyIdx = board.indexOf(0);
      const er = Math.floor(emptyIdx / cols);
      const ec = emptyIdx % cols;
      let targetIdx = -1;

      // Sliding puzzle convention: ArrowUp moves the tile BELOW up into empty space
      if ((key === 'arrowup' || key === 'w') && er < rows - 1) targetIdx = emptyIdx + cols;
      else if ((key === 'arrowdown' || key === 's') && er > 0) targetIdx = emptyIdx - cols;
      else if ((key === 'arrowleft' || key === 'a') && ec < cols - 1) targetIdx = emptyIdx + 1;
      else if ((key === 'arrowright' || key === 'd') && ec > 0) targetIdx = emptyIdx - 1;

      if (targetIdx >= 0 && board[targetIdx] > 0) {
        getAudio();
        onTileClick(board[targetIdx]);
      }
    }

    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        muted = !muted;
        muteBtn.textContent = muted ? '🔇' : '🔊';
        persistSave();
      };
    }

    if (modesBtn) {
      modesBtn.onclick = () => {
        if (waitingInterstitial) return;
        modesBtn.blur();
        runWithInterstitialIfDue(() => showModeSelector());
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        if (waitingInterstitial) return;
        restartBtn.blur();
        getAudio();
        if (currentStage) {
          playWoodSound('slide');
          const curK = currentStage.key;
          runWithInterstitialIfDue(() => startStage(curK));
        } else {
          showModeSelector();
        }
      };
    }

    showModeSelector();

    return {
      handleKey,
      destroy: () => {
        stopTimer();
        if (audioCtx && typeof audioCtx.close === 'function') {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      },
      _debug: {
        getState: () => ({
          woodCount: currentStage ? currentStage.key : null,
          board: board.slice(),
          moves,
          isSolved,
          elapsedMs,
          lastTimes: { ...lastTimes },
          bestTimes: { ...bestTimes },
          roundsPlayed,
          pendingInterstitial
        }),
        forceOneMoveFromSolve: () => {
          if (!currentStage) return false;
          const { cols, rows } = currentStage;
          const total = cols * rows;
          board = Array.from({ length: total - 1 }, (_, i) => i + 1).concat([0]);
          // Swap last two tiles (empty slot at total-1 swaps left with tile total-1) so 1 click solves!
          [board[total - 2], board[total - 1]] = [board[total - 1], board[total - 2]];
          positionTiles();
          return total - 1;
        },
        clickTile: (val) => onTileClick(val)
      }
    };
  }

  window.TileSlideGame = {
    create: createTileSlideGame
  };
})();
