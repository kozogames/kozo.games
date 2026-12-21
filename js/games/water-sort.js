/**
 * ArcadeNexus - Water Color Sort (Forest Table & Fluid Physics Edition)
 * - Sunlit Forest backdrop with layered trees & Wooden Tabletop floor
 * - Upgraded requestAnimationFrame fluid pouring physics: smooth 55-deg tilt, gravity-level
 *   liquid counter-slant, parabolic glowing water stream, impact ripples, splash droplets & bubbles
 * - Progressive stage difficulty curve (3 -> 10 colors with deeper shuffling on higher levels)
 * - Economy & Ad Hooks: +10 gold coins per completed stage, Extra Tube costs 50 gold coins
 *   (or Rewarded Ad Hook if coins < 50), and Interstitial Ad Hook after every 2 completed stages
 */

const WaterSortGame = (function () {
  const STORAGE_KEY = 'arcadenexus_watersort_save';
  const CAPACITY = 4;
  const STAGE_COIN_REWARD = 10;
  const EXTRA_TUBE_COST = 50;

  const COLORS = [
    { id: 0, name: 'Coral Red',     top: '#ff6b6b', bot: '#dc2626', glow: 'rgba(239,68,68,0.52)' },
    { id: 1, name: 'Electric Blue', top: '#60a5fa', bot: '#2563eb', glow: 'rgba(59,130,246,0.52)' },
    { id: 2, name: 'Emerald Green', top: '#34d399', bot: '#059669', glow: 'rgba(16,185,129,0.52)' },
    { id: 3, name: 'Amber Yellow',  top: '#fde047', bot: '#d97706', glow: 'rgba(245,158,11,0.52)' },
    { id: 4, name: 'Vivid Purple',  top: '#c084fc', bot: '#7e22ce', glow: 'rgba(168,85,247,0.52)' },
    { id: 5, name: 'Sunset Orange', top: '#fb923c', bot: '#ea580c', glow: 'rgba(249,115,22,0.52)' },
    { id: 6, name: 'Turquoise',     top: '#22d3ee', bot: '#0891b2', glow: 'rgba(6,182,212,0.52)' },
    { id: 7, name: 'Hot Pink',      top: '#f472b6', bot: '#db2777', glow: 'rgba(236,72,153,0.52)' },
    { id: 8, name: 'Neon Lime',     top: '#a3e635', bot: '#65a30d', glow: 'rgba(132,204,22,0.52)' },
    { id: 9, name: 'Royal Indigo',  top: '#818cf8', bot: '#4338ca', glow: 'rgba(99,102,241,0.52)' }
  ];

  // 3 Forest Atmospheres sitting above the Wooden Table Floor
  const FOREST_THEMES = [
    { id: 'daylight', name: 'Sunlit Forest',  skyTop: '#113a26', skyMid: '#1f5c39', skyGlow: '#86efac', mist: 'rgba(187,247,208,0.22)' },
    { id: 'autumn',   name: 'Golden Woods',   skyTop: '#2c1e12', skyMid: '#593b1a', skyGlow: '#fdba74', mist: 'rgba(254,215,170,0.20)' },
    { id: 'moonlit',  name: 'Moonlit Pine',   skyTop: '#0b2228', skyMid: '#133c3b', skyGlow: '#5eead4', mist: 'rgba(153,246,228,0.18)' }
  ];

  function injectStyles() {
    if (document.getElementById('ws-scoped-styles')) return;
    const style = document.createElement('style');
    style.id = 'ws-scoped-styles';
    style.textContent = `
      .ws-root {
        position: relative;
        width: 100%;
        max-width: 1020px;
        height: 100%;
        max-height: 760px;
        min-height: 0;
        border-radius: 14px;
        padding: 14px 16px 16px;
        box-sizing: border-box;
        color: #f8fafc;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        overflow: hidden;
        user-select: none;
        touch-action: manipulation;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.42);
      }
      @media (max-width: 1024px), (hover: none) and (pointer: coarse) {
        .ws-root {
          max-width: 100%;
          max-height: 100%;
          border-radius: 0;
          padding: 10px 10px 12px;
        }
      }
      .ws-forest-layer {
        position: absolute;
        inset: 0 0 33% 0;
        pointer-events: none;
        z-index: 0;
        overflow: hidden;
      }
      .ws-forest-svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      .ws-wood-table {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 36%;
        background:
          repeating-linear-gradient(
            90deg,
            rgba(38, 16, 4, 0.14) 0px,
            rgba(38, 16, 4, 0.14) 2px,
            transparent 2px,
            transparent 112px
          ),
          repeating-linear-gradient(
            180deg,
            rgba(255, 224, 178, 0.06) 0px,
            rgba(255, 224, 178, 0.06) 1px,
            transparent 1px,
            transparent 9px
          ),
          linear-gradient(180deg, #9c5a2b 0%, #7c421a 18%, #5e2e0f 70%, #3d1b07 100%);
        border-top: 4px solid #c98648;
        box-shadow:
          inset 0 6px 14px rgba(255, 232, 195, 0.24),
          inset 0 -10px 22px rgba(0, 0, 0, 0.55),
          0 -6px 20px rgba(0, 0, 0, 0.35);
        pointer-events: none;
        z-index: 1;
      }
      .ws-wood-table::before {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        height: 3px;
        background: linear-gradient(90deg, rgba(255,243,214,0.2), rgba(255,243,214,0.55), rgba(255,243,214,0.2));
      }
      .ws-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        z-index: 4;
        flex-wrap: wrap;
      }
      .ws-badge-group {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ws-level-pill {
        background: rgba(15, 29, 18, 0.72);
        border: 1px solid rgba(254, 240, 138, 0.35);
        padding: 5px 13px;
        border-radius: 999px;
        font-weight: 800;
        font-size: 12px;
        letter-spacing: 0.4px;
        color: #f8fafc;
        backdrop-filter: blur(4px);
      }
      .ws-coin-pill {
        background: rgba(38, 22, 6, 0.78);
        border: 1px solid rgba(251, 191, 36, 0.55);
        padding: 5px 12px;
        border-radius: 999px;
        font-weight: 800;
        font-size: 12px;
        color: #fde047;
        backdrop-filter: blur(4px);
      }
      .ws-icon-btn {
        background: rgba(15, 29, 18, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.25);
        color: #f8fafc;
        border-radius: 999px;
        padding: 5px 11px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.12s, background 0.15s;
        touch-action: manipulation;
      }
      .ws-icon-btn:hover { background: rgba(34, 84, 52, 0.85); transform: translateY(-1px); }
      .ws-icon-btn:active { transform: scale(0.95); }
      .ws-board {
        position: relative;
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-content: center;
        gap: 16px 18px;
        padding: 18px 8px 14px;
        z-index: 3;
      }
      .ws-tube-slot {
        position: relative;
        width: 52px;
        height: 152px;
        display: flex;
        justify-content: center;
        align-items: flex-end;
      }
      .ws-tube-slot::after {
        content: '';
        position: absolute;
        bottom: -4px;
        width: 44px;
        height: 10px;
        border-radius: 50%;
        background: radial-gradient(ellipse at center, rgba(15, 7, 2, 0.62) 0%, rgba(15, 7, 2, 0) 72%);
        pointer-events: none;
        z-index: 0;
      }
      .ws-tube {
        position: relative;
        width: 48px;
        height: 144px;
        border: 2.5px solid rgba(255, 255, 255, 0.56);
        border-top: 2px solid rgba(255, 255, 255, 0.34);
        border-radius: 5px 5px 24px 24px;
        background: linear-gradient(90deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.06) 35%, rgba(0,0,0,0.22) 100%);
        box-shadow: inset 0 -6px 12px rgba(0,0,0,0.25), 0 8px 18px rgba(0,0,0,0.34);
        cursor: pointer;
        overflow: hidden;
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s, border-color 0.2s;
        transform-origin: center center;
        will-change: transform;
        z-index: 2;
      }
      .ws-tube::before {
        content: '';
        position: absolute;
        top: 6px;
        left: 6px;
        width: 5px;
        bottom: 14px;
        border-radius: 4px;
        background: linear-gradient(180deg, rgba(255,255,255,0.52), rgba(255,255,255,0.10));
        pointer-events: none;
        z-index: 5;
      }
      .ws-tube.selected {
        transform: translateY(-24px);
        border-color: rgba(255, 255, 255, 0.96);
        box-shadow: 0 18px 28px rgba(0, 0, 0, 0.48), 0 0 18px rgba(251, 191, 36, 0.58);
      }
      .ws-tube.locked {
        border-color: rgba(250, 204, 21, 0.92);
        box-shadow: 0 0 18px rgba(250, 204, 21, 0.42), inset 0 -6px 12px rgba(0,0,0,0.25);
        cursor: default;
      }
      .ws-tube.shake {
        animation: wsShake 0.36s ease-in-out;
      }
      @keyframes wsShake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-7px); }
        40% { transform: translateX(7px); }
        60% { transform: translateX(-5px); }
        80% { transform: translateX(5px); }
      }
      .ws-liquid-stack {
        position: absolute;
        inset: 4px 2px 2px 2px;
        display: flex;
        flex-direction: column-reverse;
        justify-content: flex-start;
        overflow: hidden;
        border-radius: 0 0 21px 21px;
        pointer-events: none;
      }
      .ws-layer {
        width: 100%;
        height: 25%;
        position: relative;
        transform-origin: center top;
      }
      .ws-layer.top-surface::after {
        content: '';
        position: absolute;
        top: -2px;
        left: -4%;
        right: -4%;
        height: 6px;
        border-radius: 50%;
        background: linear-gradient(180deg, rgba(255,255,255,0.52), rgba(255,255,255,0.16));
      }
      .ws-tube.rippling .ws-layer.top-surface::after {
        animation: wsRipple 0.24s ease-in-out infinite alternate;
      }
      @keyframes wsRipple {
        0% { transform: scaleY(0.75) skewX(-6deg) translateY(0); }
        100% { transform: scaleY(1.45) skewX(6deg) translateY(-2px); }
      }
      .ws-cork {
        position: absolute;
        top: -2px;
        left: 50%;
        transform: translateX(-50%);
        width: 34px;
        height: 12px;
        border-radius: 4px 4px 2px 2px;
        background: linear-gradient(90deg, #92400e, #fbbf24, #92400e);
        box-shadow: 0 3px 6px rgba(0,0,0,0.45);
        z-index: 6;
        animation: wsCorkPop 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
        pointer-events: none;
      }
      @keyframes wsCorkPop {
        0% { transform: translate(-50%, -18px) scale(0.7); opacity: 0; }
        100% { transform: translate(-50%, 0) scale(1); opacity: 1; }
      }
      .ws-shine {
        position: absolute;
        inset: 0;
        background: linear-gradient(120deg, transparent 20%, rgba(255,255,255,0.62) 50%, transparent 80%);
        transform: translateX(-110%);
        animation: wsShineSweep 0.65s ease-out forwards;
        pointer-events: none;
        z-index: 6;
      }
      @keyframes wsShineSweep {
        100% { transform: translateX(120%); }
      }
      .ws-fx-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 12;
      }
      .ws-actions {
        display: flex;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
        z-index: 4;
      }
      .ws-action-btn {
        background: rgba(24, 14, 7, 0.74);
        border: 1.5px solid rgba(253, 186, 116, 0.42);
        color: #fef3c7;
        border-radius: 12px;
        padding: 8px 14px;
        font-weight: 800;
        font-size: 12px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: background 0.15s, transform 0.12s, opacity 0.15s;
        touch-action: manipulation;
        backdrop-filter: blur(4px);
      }
      .ws-action-btn:hover:not(:disabled) { background: rgba(180, 83, 9, 0.85); transform: translateY(-1px); }
      .ws-action-btn:disabled { opacity: 0.42; cursor: not-allowed; }
      .ws-notice-bar {
        position: absolute;
        bottom: 54px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(15, 29, 18, 0.92);
        border: 1px solid rgba(251, 191, 36, 0.55);
        color: #fde68a;
        padding: 6px 14px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        z-index: 16;
        pointer-events: none;
        white-space: nowrap;
      }
      .ws-victory-modal {
        position: absolute;
        inset: 0;
        background: rgba(12, 22, 14, 0.82);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 20;
      }
      .ws-victory-card {
        background: linear-gradient(160deg, #16291b, #23180c);
        border: 1.5px solid rgba(251, 191, 36, 0.65);
        border-radius: 18px;
        padding: 22px 24px;
        text-align: center;
        max-width: 330px;
        width: 90%;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
      }
      @media (max-width: 520px) {
        .ws-board { gap: 12px 10px; padding: 18px 4px 12px; }
        .ws-tube-slot { width: 42px; height: 128px; }
        .ws-tube { width: 39px; height: 122px; border-radius: 4px 4px 20px 20px; }
        .ws-action-btn { padding: 7px 10px; font-size: 11px; }
      }
    `;
    document.head.appendChild(style);
  }

  function renderForestBackdropSVG(theme) {
    return `
      <svg class="ws-forest-svg" viewBox="0 0 680 310" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="wsSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${theme.skyTop}"/>
            <stop offset="70%" stop-color="${theme.skyMid}"/>
            <stop offset="100%" stop-color="#143d25"/>
          </linearGradient>
          <radialGradient id="wsSunGlow" cx="72%" cy="22%" r="48%">
            <stop offset="0%" stop-color="${theme.skyGlow}" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="${theme.skyGlow}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="680" height="310" fill="url(#wsSkyGrad)"/>
        <rect width="680" height="310" fill="url(#wsSunGlow)"/>
        <!-- Sunbeams -->
        <polygon points="480,0 560,0 380,310 260,310" fill="${theme.mist}"/>
        <polygon points="590,0 650,0 520,310 430,310" fill="${theme.mist}" opacity="0.6"/>
        <!-- Distant misty hills & pine silhouettes -->
        <path d="M0,250 Q140,195 300,235 T680,220 L680,310 L0,310 Z" fill="#133822" opacity="0.72"/>
        <g fill="#0e2b1a" opacity="0.88">
          <polygon points="40,260 65,155 90,260"/>
          <polygon points="105,255 135,130 165,255"/>
          <polygon points="190,265 215,165 240,265"/>
          <polygon points="295,258 328,120 361,258"/>
          <polygon points="420,262 452,140 484,262"/>
          <polygon points="520,256 555,115 590,256"/>
          <polygon points="605,264 638,150 670,264"/>
        </g>
        <!-- Midground trunks & leafy oak canopies -->
        <rect x="22" y="135" width="14" height="175" fill="#3e2412"/>
        <rect x="628" y="125" width="16" height="185" fill="#3e2412"/>
        <circle cx="30" cy="128" r="46" fill="#166534"/>
        <circle cx="62" cy="145" r="32" fill="#15803d"/>
        <circle cx="635" cy="118" r="52" fill="#166534"/>
        <circle cx="595" cy="142" r="34" fill="#15803d"/>
        <!-- Forest shrubs along wooden table edge -->
        <ellipse cx="95" cy="306" rx="75" ry="26" fill="#14532d"/>
        <ellipse cx="265" cy="308" rx="68" ry="20" fill="#166534"/>
        <ellipse cx="470" cy="308" rx="80" ry="22" fill="#14532d"/>
        <ellipse cx="615" cy="306" rx="72" ry="26" fill="#166534"/>
      </svg>
    `;
  }

  function createSoundManager(getMuted) {
    let ac = null;
    let noiseBuf = null;

    function ctx() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ac = new AC();
      }
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }

    function getNoise(c) {
      if (noiseBuf) return noiseBuf;
      const len = Math.floor(c.sampleRate * 0.45);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < len; i++) {
        b0 = 0.96 * b0 + (Math.random() * 2 - 1) * 0.14;
        d[i] = b0;
      }
      return noiseBuf;
    }

    return {
      unlock() { ctx(); },
      playSelect(selecting = true) {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(selecting ? 1320 : 960, t);
        o.frequency.exponentialRampToValueAtTime(selecting ? 1760 : 740, t + 0.045);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.06);
      },
      playPour(durationSec, startFillFrac, endFillFrac) {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        const og = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(320 + startFillFrac * 240, t);
        o.frequency.exponentialRampToValueAtTime(420 + endFillFrac * 420, t + durationSec);
        og.gain.setValueAtTime(0.001, t);
        og.gain.linearRampToValueAtTime(0.08, t + 0.05);
        og.gain.exponentialRampToValueAtTime(0.001, t + durationSec);
        o.connect(og); og.connect(c.destination);
        o.start(t); o.stop(t + durationSec + 0.02);

        const n = c.createBufferSource();
        n.buffer = getNoise(c);
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(650 + startFillFrac * 350, t);
        bp.frequency.exponentialRampToValueAtTime(1250 + endFillFrac * 500, t + durationSec);
        bp.Q.setValueAtTime(2.2, t);
        const ng = c.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(0.14, t + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.001, t + durationSec);
        n.connect(bp); bp.connect(ng); ng.connect(c.destination);
        n.start(t); n.stop(t + durationSec + 0.02);
      },
      playInvalid() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(82, t + 0.13);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.15);
      },
      playTubeComplete() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        const pop = c.createOscillator();
        const pg = c.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(210, t);
        pop.frequency.exponentialRampToValueAtTime(640, t + 0.05);
        pg.gain.setValueAtTime(0.14, t);
        pg.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        pop.connect(pg); pg.connect(c.destination);
        pop.start(t); pop.stop(t + 0.08);

        [523.25, 659.25, 783.99].forEach((f, idx) => {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'sine';
          const st = t + 0.05 + idx * 0.055;
          o.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.10, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
          o.connect(g); g.connect(c.destination);
          o.start(st); o.stop(st + 0.23);
        });
      },
      playWin() {
        if (getMuted()) return;
        const c = ctx(); if (!c) return;
        const t = c.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'triangle';
          const st = t + idx * 0.09;
          o.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.14, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.30);
          o.connect(g); g.connect(c.destination);
          o.start(st); o.stop(st + 0.31);
        });
      },
      destroy() {
        if (ac) { ac.close().catch(() => {}); ac = null; }
      }
    };
  }

  // Progressive Difficulty Curve: scales colors, interleaving depth, & empty buffers cleanly
  function levelDifficultySpec(lvl) {
    if (lvl === 1) return { colors: 3, empty: 2, maxSameRun: 3, label: 'تمهيدي' };
    if (lvl === 2) return { colors: 4, empty: 2, maxSameRun: 2, label: 'سهل' };
    if (lvl <= 4)  return { colors: 5, empty: 2, maxSameRun: 2, label: 'متوسط' };
    if (lvl <= 6)  return { colors: 6, empty: 2, maxSameRun: 2, label: 'متقدم' };
    if (lvl <= 9)  return { colors: 7, empty: 2, maxSameRun: 1, label: 'صعب' };
    if (lvl <= 13) return { colors: 8, empty: 2, maxSameRun: 1, label: 'صعب جداً' };
    if (lvl <= 17) return { colors: 9, empty: 2, maxSameRun: 1, label: 'محترف' };
    return { colors: 10, empty: 2, maxSameRun: 1, label: 'خبير' };
  }

  function colorCountForLevel(lvl) {
    return levelDifficultySpec(lvl).colors;
  }

  function isTubeSolved(t) {
    return t.length === CAPACITY && t[0] === t[1] && t[1] === t[2] && t[2] === t[3];
  }

  function isSolvable(initialTubes) {
    const stateKey = ts => ts.map(t => t.join(',')).sort().join('|');
    const isAllSolved = ts => ts.every(t => t.length === 0 || isTubeSolved(t));
    const visited = new Set([stateKey(initialTubes)]);
    const stack = [initialTubes];
    let steps = 0;

    while (stack.length && steps < 2600) {
      steps++;
      const cur = stack.pop();
      if (isAllSolved(cur)) return true;

      for (let i = 0; i < cur.length; i++) {
        const src = cur[i];
        if (!src.length || isTubeSolved(src)) continue;
        const top = src[src.length - 1];
        const monoSrc = src.every(x => x === top);

        for (let j = 0; j < cur.length; j++) {
          if (i === j) continue;
          const dst = cur[j];
          if (dst.length >= CAPACITY) continue;
          if (dst.length > 0 && dst[dst.length - 1] !== top) continue;
          if (monoSrc && dst.length === 0) continue;

          const nxt = cur.map(a => a.slice());
          while (nxt[i].length && nxt[i][nxt[i].length - 1] === top && nxt[j].length < CAPACITY) {
            nxt[j].push(nxt[i].pop());
          }
          const k = stateKey(nxt);
          if (!visited.has(k)) {
            visited.add(k);
            stack.push(nxt);
          }
        }
      }
    }
    return false;
  }

  function countSameRuns(tubes, maxRunAllowed) {
    for (const t of tubes) {
      let run = 1;
      for (let i = 1; i < t.length; i++) {
        if (t[i] === t[i - 1]) {
          run++;
          if (run > maxRunAllowed) return false;
        } else {
          run = 1;
        }
      }
    }
    return true;
  }

  function generateLevel(lvl) {
    const spec = levelDifficultySpec(lvl);
    const colorCount = spec.colors;

    for (let attempt = 0; attempt < 45; attempt++) {
      let seed = lvl * 1009 + attempt * 97 + 17;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const pool = [];
      for (let c = 0; c < colorCount; c++) {
        for (let u = 0; u < CAPACITY; u++) pool.push(c);
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }

      const tubes = [];
      for (let t = 0; t < colorCount; t++) {
        tubes.push(pool.slice(t * CAPACITY, (t + 1) * CAPACITY));
      }
      for (let e = 0; e < spec.empty; e++) tubes.push([]);

      if (tubes.some(t => isTubeSolved(t))) continue;
      if (attempt < 30 && !countSameRuns(tubes, spec.maxSameRun)) continue;
      if (isSolvable(tubes)) return tubes;
    }

    const fallback = [];
    for (let t = 0; t < colorCount; t++) {
      const row = [];
      for (let u = 0; u < CAPACITY; u++) row.push((t + u) % colorCount);
      fallback.push(row);
    }
    fallback.push([], []);
    return fallback;
  }

  function create(container) {
    injectStyles();
    const gameId = 'water-sort';

    let saveData = { level: 1, completedStages: 0, muted: false, themeIdx: 0 };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          saveData = {
            level: Math.max(1, Number(p.level) || 1),
            completedStages: Math.max(0, Number(p.completedStages) || 0),
            muted: Boolean(p.muted),
            themeIdx: (Number(p.themeIdx) || 0) % FOREST_THEMES.length
          };
        }
      }
    } catch (_) {}

    function persist() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getCoins() {
      if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
        return window.StorageModule.getGameProgress(gameId).coins || 0;
      }
      return 0;
    }

    function spendCoins(cost) {
      if (window.StorageModule && typeof window.StorageModule.spendGameCoins === 'function') {
        return window.StorageModule.spendGameCoins(gameId, cost);
      }
      return { ok: false };
    }

    const sfx = createSoundManager(() => saveData.muted);

    let level = saveData.level;
    let initialTubes = [];
    let tubes = [];
    let lockedTubes = [];
    let history = [];
    let selectedIdx = -1;
    let extraTubesLeft = 2;
    let isAnimating = false;
    let isWon = false;
    let pourAnim = null;
    let drops = [];
    let confetti = [];
    let animId = null;
    let noticeTimer = null;

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" style="background:linear-gradient(90deg,#142c1c,#26180c);color:#f8fafc;border-bottom:2px solid rgba(251,191,36,0.38);">
          <div class="hud-item"><span class="hud-label" style="color:#bbf7d0;">GAME</span><span class="hud-val" style="color:#fef3c7;">🧪 Water Color Sort</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#bbf7d0;">LEVEL</span><span class="hud-val" style="color:#4ade80;" id="ws-hud-lvl">${level}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#bbf7d0;">COINS</span><span class="hud-val" style="color:#fbbf24;" id="ws-hud-coins">🪙 ${getCoins()}</span></div>
        </div>
        <div class="game-stage-viewport">
          <div class="ws-root" id="ws-root">
            <div class="ws-forest-layer" id="ws-forest-layer">${renderForestBackdropSVG(FOREST_THEMES[saveData.themeIdx])}</div>
            <div class="ws-wood-table"></div>
            <canvas class="ws-fx-canvas" id="ws-fx-canvas"></canvas>
            <div class="ws-header">
              <div class="ws-badge-group">
                <div class="ws-level-pill" id="ws-lvl-pill">المرحلة ${level} · ${levelDifficultySpec(level).label}</div>
                <div class="ws-coin-pill" id="ws-coin-pill">🪙 ${getCoins()}</div>
              </div>
              <div class="ws-badge-group">
                <button class="ws-icon-btn" id="ws-theme-btn" title="تغيير وقت الغابة">🌲 إضاءة</button>
                <button class="ws-icon-btn" id="ws-mute-btn" title="كتم / تشغيل الصوت">${saveData.muted ? '🔇' : '🔊'}</button>
              </div>
            </div>
            <div class="ws-board" id="ws-board"></div>
            <div class="ws-actions">
              <button class="ws-action-btn" id="ws-undo-btn" title="تراجع">↩ تراجع</button>
              <button class="ws-action-btn" id="ws-restart-btn" title="إعادة المرحلة">↻ إعادة</button>
              <button class="ws-action-btn" id="ws-extra-btn" title="إضافة أنبوب مساعد">+🧪 أنبوب إضافي (50 🪙)</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const rootEl = container.querySelector('#ws-root');
    const forestLayerEl = container.querySelector('#ws-forest-layer');
    const boardEl = container.querySelector('#ws-board');
    const fxCanvas = container.querySelector('#ws-fx-canvas');
    const fxCtx = fxCanvas.getContext('2d');
    const lvlPill = container.querySelector('#ws-lvl-pill');
    const coinPill = container.querySelector('#ws-coin-pill');
    const hudLvl = container.querySelector('#ws-hud-lvl');
    const hudCoins = container.querySelector('#ws-hud-coins');
    const undoBtn = container.querySelector('#ws-undo-btn');
    const restartBtn = container.querySelector('#ws-restart-btn');
    const extraBtn = container.querySelector('#ws-extra-btn');
    const muteBtn = container.querySelector('#ws-mute-btn');
    const themeBtn = container.querySelector('#ws-theme-btn');

    function showNotice(text) {
      rootEl.querySelectorAll('.ws-notice-bar').forEach(el => el.remove());
      const bar = document.createElement('div');
      bar.className = 'ws-notice-bar';
      bar.textContent = text;
      rootEl.appendChild(bar);
      if (noticeTimer) clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => { if (bar.isConnected) bar.remove(); }, 2600);
    }

    function syncFxSize() {
      const r = rootEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        fxCanvas.width = Math.round(r.width);
        fxCanvas.height = Math.round(r.height);
      }
    }

    function spawnConfetti(x, y, colHex, count = 20) {
      syncFxSize();
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.2;
        const spd = 120 + Math.random() * 240;
        confetti.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 40,
          size: 4 + Math.random() * 5,
          col: colHex || COLORS[i % COLORS.length].top,
          rot: Math.random() * 6.28,
          rVel: (Math.random() - 0.5) * 10,
          life: 0.95 + Math.random() * 0.55
        });
      }
    }

    function spawnWinFireworks() {
      syncFxSize();
      const w = fxCanvas.width || 600;
      const h = fxCanvas.height || 400;
      for (let b = 0; b < 5; b++) {
        const bx = w * (0.18 + b * 0.16);
        const by = h * (0.28 + (b % 2) * 0.22);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const spd = 80 + Math.random() * 190;
          confetti.push({
            x: bx, y: by,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 60,
            size: 5 + Math.random() * 5,
            col: COLORS[(b + i) % COLORS.length].top,
            rot: Math.random() * 6,
            rVel: (Math.random() - 0.5) * 12,
            life: 1.4
          });
        }
      }
    }

    function loadLevel(lvl) {
      level = lvl;
      saveData.level = lvl;
      persist();
      rootEl.querySelectorAll('.ws-victory-modal').forEach(el => el.remove());

      initialTubes = generateLevel(lvl);
      tubes = initialTubes.map(t => t.slice());
      lockedTubes = tubes.map(() => false);
      history = [];
      selectedIdx = -1;
      extraTubesLeft = 2;
      isAnimating = false;
      isWon = false;
      pourAnim = null;
      drops = [];
      confetti = [];
      renderBoard();
    }

    function updateControlsUI() {
      const coins = getCoins();
      const spec = levelDifficultySpec(level);
      if (lvlPill) lvlPill.textContent = `المرحلة ${level} · ${spec.label} (${spec.colors} ألوان)`;
      if (coinPill) coinPill.textContent = `🪙 ${coins}`;
      if (hudLvl) hudLvl.textContent = level;
      if (hudCoins) hudCoins.textContent = `🪙 ${coins}`;
      if (undoBtn) undoBtn.disabled = isAnimating || history.length === 0 || isWon;
      if (restartBtn) restartBtn.disabled = isAnimating;
      if (extraBtn) {
        extraBtn.disabled = isAnimating || extraTubesLeft <= 0 || isWon;
        if (extraTubesLeft <= 0) {
          extraBtn.textContent = '+🧪 الحد الأقصى (0 متبقي)';
        } else if (coins >= EXTRA_TUBE_COST) {
          extraBtn.textContent = `+🧪 أنبوب إضافي (${EXTRA_TUBE_COST} 🪙) [${extraTubesLeft}]`;
        } else {
          extraBtn.textContent = `+🧪 أنبوب إضافي (🎬 إعلان) [${extraTubesLeft}]`;
        }
      }
      if (muteBtn) muteBtn.textContent = saveData.muted ? '🔇' : '🔊';
    }

    function renderBoard(justCompletedIdx = -1, rippleIdx = -1) {
      boardEl.innerHTML = '';
      tubes.forEach((arr, idx) => {
        const slot = document.createElement('div');
        slot.className = 'ws-tube-slot';

        const tube = document.createElement('div');
        tube.className = 'ws-tube';
        tube.dataset.idx = idx;
        if (idx === selectedIdx) tube.classList.add('selected');
        if (lockedTubes[idx]) tube.classList.add('locked');
        if (idx === rippleIdx) tube.classList.add('rippling');

        const stack = document.createElement('div');
        stack.className = 'ws-liquid-stack';
        arr.forEach((colId, uIdx) => {
          const cDef = COLORS[colId % COLORS.length];
          const layer = document.createElement('div');
          layer.className = 'ws-layer';
          if (uIdx === arr.length - 1) layer.classList.add('top-surface');
          layer.style.background = `linear-gradient(180deg, ${cDef.top} 0%, ${cDef.bot} 100%)`;
          stack.appendChild(layer);
        });
        tube.appendChild(stack);

        if (lockedTubes[idx]) {
          const cork = document.createElement('div');
          cork.className = 'ws-cork';
          tube.appendChild(cork);
        }
        if (idx === justCompletedIdx) {
          const shine = document.createElement('div');
          shine.className = 'ws-shine';
          tube.appendChild(shine);
        }

        tube.onclick = () => onTubeTap(idx);
        slot.appendChild(tube);
        boardEl.appendChild(slot);
      });
      updateControlsUI();
    }

    function checkWin() {
      const done = tubes.every((t, i) => t.length === 0 || lockedTubes[i]);
      if (!done) return;
      isWon = true;
      saveData.completedStages = (saveData.completedStages || 0) + 1;
      persist();

      if (window.StorageModule && typeof window.StorageModule.recordWin === 'function') {
        window.StorageModule.recordWin(gameId, {
          score: level * 100,
          stage: level + 1,
          coinsEarned: STAGE_COIN_REWARD
        });
      } else if (window.StorageModule) {
        window.StorageModule.saveHighScore(gameId, level * 100);
      }

      updateControlsUI();
      sfx.playWin();
      spawnWinFireworks();

      const needsInterstitial = saveData.completedStages % 2 === 0;

      setTimeout(() => {
        if (!rootEl.isConnected) return;
        const modal = document.createElement('div');
        modal.className = 'ws-victory-modal';
        modal.innerHTML = `
          <div class="ws-victory-card" dir="rtl">
            <div style="font-size:36px;margin-bottom:4px;">🎉</div>
            <h2 style="margin:0 0 6px;color:#fde047;font-size:21px;">أحسنت! المرحلة ${level} مكتملة</h2>
            <p style="margin:0 0 8px;color:#d1fae5;font-size:13px;">حصلت على <strong>+${STAGE_COIN_REWARD} عملات ذهبية</strong> 🪙 (الرصيد: ${getCoins()} 🪙)</p>
            ${needsInterstitial ? '<p style="margin:0 0 12px;color:#fdba74;font-size:11px;">📺 إعلان قصير عند الانتقال (بعد كل مرحلتين)</p>' : '<p style="margin:0 0 12px;color:#cbd5e1;font-size:11px;">تم الحل في ' + history.length + ' نقلة</p>'}
            <button class="ws-action-btn" id="ws-next-lvl" style="width:100%;justify-content:center;background:linear-gradient(135deg,#22c55e,#16a34a);color:#ffffff;font-size:14px;padding:10px 18px;border:none;">
              المرحلة التالية (${level + 1}) ←
            </button>
          </div>
        `;
        rootEl.appendChild(modal);
        modal.querySelector('#ws-next-lvl').onclick = () => {
          if (needsInterstitial && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'every_2_stages',
              onClose: () => loadLevel(level + 1)
            });
          } else {
            loadLevel(level + 1);
          }
        };
      }, 650);
    }

    function canPour(srcIdx, dstIdx) {
      if (srcIdx === dstIdx || lockedTubes[srcIdx] || lockedTubes[dstIdx]) return false;
      const src = tubes[srcIdx];
      const dst = tubes[dstIdx];
      if (!src.length || dst.length >= CAPACITY) return false;
      if (dst.length === 0) return true;
      return src[src.length - 1] === dst[dst.length - 1];
    }

    // Physics-Driven Liquid Pouring Sequence
    function executeAnimatedPour(srcIdx, dstIdx) {
      isAnimating = true;
      selectedIdx = -1;
      updateControlsUI();

      const srcArr = tubes[srcIdx];
      const dstArr = tubes[dstIdx];
      const colorId = srcArr[srcArr.length - 1];
      let count = 0;
      for (let i = srcArr.length - 1; i >= 0; i--) {
        if (srcArr[i] === colorId && dstArr.length + count < CAPACITY) count++;
        else break;
      }

      history.push({
        tubes: tubes.map(t => t.slice()),
        locked: lockedTubes.slice()
      });

      const rootRect = rootEl.getBoundingClientRect();
      const srcEl = boardEl.children[srcIdx]?.querySelector('.ws-tube');
      const dstEl = boardEl.children[dstIdx]?.querySelector('.ws-tube');
      if (!srcEl || !dstEl) {
        for (let k = 0; k < count; k++) dstArr.push(srcArr.pop());
        if (isTubeSolved(dstArr)) lockedTubes[dstIdx] = true;
        isAnimating = false;
        renderBoard(lockedTubes[dstIdx] ? dstIdx : -1);
        checkWin();
        return;
      }

      const sr = srcEl.getBoundingClientRect();
      const dr = dstEl.getBoundingClientRect();
      const srcCx = sr.left + sr.width * 0.5 - rootRect.left;
      const srcCy = sr.top + sr.height * 0.5 - rootRect.top;
      const dstCx = dr.left + dr.width * 0.5 - rootRect.left;
      const dstTopY = dr.top - rootRect.top;
      const halfW = sr.width * 0.42;
      const halfH = sr.height * 0.5;

      const tiltDir = dstCx >= srcCx ? 1 : -1;
      const maxTiltDeg = tiltDir * 60;
      const radMax = maxTiltDeg * Math.PI / 180;
      // Local lip point in CSS center-origin coordinates: (tiltDir * halfW, -halfH)
      const lipLocalX = tiltDir * halfW;
      const lipLocalY = -halfH;
      const dxMax = lipLocalX * Math.cos(radMax) - lipLocalY * Math.sin(radMax);
      const dyMax = lipLocalX * Math.sin(radMax) + lipLocalY * Math.cos(radMax);
      // Position pouring tube so its rotated lip sits cleanly just above the target rim center
      const targetSpoutX = dstCx - tiltDir * 4;
      const targetSpoutY = dstTopY - 26;
      const shiftX = (targetSpoutX - dxMax) - srcCx;
      const shiftY = (targetSpoutY - dyMax) - srcCy;

      const startDstCount = dstArr.length;
      const startFill = startDstCount / CAPACITY;
      const endFill = (startDstCount + count) / CAPACITY;
      const pourDurationMs = 460 + count * 90;
      const cDef = COLORS[colorId % COLORS.length];

      // Pop units from logical source & push onto logical destination immediately
      const removedUnits = [];
      for (let k = 0; k < count; k++) removedUnits.push(srcArr.pop());

      const srcStack = srcEl.querySelector('.ws-liquid-stack');
      const dstStack = dstEl.querySelector('.ws-liquid-stack');
      const shrinkLayers = Array.from(srcStack.children).slice(-count);

      // Prepare rising liquid group inside target tube (continuous smooth height growth)
      dstStack.querySelectorAll('.top-surface').forEach(el => el.classList.remove('top-surface'));
      const growGroup = document.createElement('div');
      growGroup.className = 'ws-layer top-surface';
      growGroup.style.height = '0%';
      growGroup.style.background = `linear-gradient(180deg, ${cDef.top} 0%, ${cDef.bot} 100%)`;
      dstStack.appendChild(growGroup);
      for (const u of removedUnits) dstArr.push(u);

      syncFxSize();
      srcEl.classList.remove('selected');
      srcEl.style.zIndex = '14';
      srcEl.style.transition = 'none';

      const moveInMs = 210;
      const moveOutMs = 220;
      const totalStart = performance.now();
      let pourSoundStarted = false;
      let splashAccum = 0;
      let prevFrame = totalStart;

      function stepPour(now) {
        if (!rootEl.isConnected) return;
        const elapsed = now - totalStart;
        const frameDt = Math.min(0.04, (now - prevFrame) / 1000);
        prevFrame = now;

        if (elapsed < moveInMs) {
          // Phase 1: Lift & tilt smoothly toward destination lip
          const u = elapsed / moveInMs;
          const ease = 1 - Math.pow(1 - u, 3);
          const ang = maxTiltDeg * ease * 0.85;
          srcEl.style.transform = `translate(${(shiftX * ease).toFixed(1)}px, ${(shiftY * ease).toFixed(1)}px) rotate(${ang.toFixed(1)}deg)`;
          srcStack.style.transform = `skewY(${(-ang * 0.48).toFixed(1)}deg)`;
        } else if (elapsed < moveInMs + pourDurationMs) {
          // Phase 2: Pouring stream under gravity + synchronized drain/fill
          if (!pourSoundStarted) {
            pourSoundStarted = true;
            sfx.playPour(pourDurationMs / 1000, startFill, endFill);
            dstEl.classList.add('rippling');
          }
          const p = (elapsed - moveInMs) / pourDurationMs;
          const easeP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const tiltBump = Math.sin(p * Math.PI) * (tiltDir * 6);
          const curAng = maxTiltDeg + tiltBump;
          const rad = curAng * Math.PI / 180;

          srcEl.style.transform = `translate(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px) rotate(${curAng.toFixed(1)}deg)`;
          srcStack.style.transform = `skewY(${(-curAng * 0.48).toFixed(1)}deg)`;

          // Drain source layers continuously
          const remainingUnits = (1 - easeP) * count;
          shrinkLayers.forEach((layer, idx) => {
            const fill = Math.max(0, Math.min(1, remainingUnits - idx));
            layer.style.height = `${(fill * 25).toFixed(2)}%`;
          });

          // Fill target tube continuously
          growGroup.style.height = `${(easeP * count * 25).toFixed(2)}%`;

          // Exact rotated lip world coordinates on fxCanvas
          const lipX = (srcCx + shiftX) + (lipLocalX * Math.cos(rad) - lipLocalY * Math.sin(rad));
          const lipY = (srcCy + shiftY) + (lipLocalX * Math.sin(rad) + lipLocalY * Math.cos(rad));
          const curSurfaceFrac = startFill + (endFill - startFill) * easeP;
          const surfaceY = dstTopY + dr.height * (1 - curSurfaceFrac * 0.94);
          const streamThick = Math.max(2.6, Math.sin(Math.min(1, p * 1.05) * Math.PI) * 7.8);

          pourAnim = {
            x0: lipX,
            y0: lipY,
            x1: dstCx,
            y1: Math.max(dstTopY + 12, surfaceY),
            col: cDef.top,
            botCol: cDef.bot,
            glow: cDef.glow,
            thickness: streamThick
          };

          // Spawn water splash droplets & bubbles at the liquid surface impact
          splashAccum += frameDt;
          if (splashAccum >= 0.045) {
            splashAccum = 0;
            for (let s = 0; s < 2; s++) {
              drops.push({
                x: dstCx + (Math.random() - 0.5) * 6,
                y: Math.max(dstTopY + 12, surfaceY),
                vx: (Math.random() - 0.5) * 65,
                vy: -(40 + Math.random() * 65),
                r: 1.8 + Math.random() * 2.2,
                col: cDef.top,
                life: 0.28 + Math.random() * 0.16
              });
            }
          }
        } else if (elapsed < moveInMs + pourDurationMs + moveOutMs) {
          // Phase 3: Stop stream, smoothly return source tube upright to slot
          if (pourAnim) {
            pourAnim = null;
            dstEl.classList.remove('rippling');
            srcStack.style.transform = '';
          }
          const u = (elapsed - moveInMs - pourDurationMs) / moveOutMs;
          const ease = 1 - Math.pow(1 - u, 3);
          const inv = 1 - ease;
          srcEl.style.transform = `translate(${(shiftX * inv).toFixed(1)}px, ${(shiftY * inv).toFixed(1)}px) rotate(${(maxTiltDeg * inv).toFixed(1)}deg)`;
        } else {
          // Done
          pourAnim = null;
          dstEl.classList.remove('rippling');
          srcEl.style.transform = '';
          srcEl.style.zIndex = '';
          let completedNow = -1;
          if (isTubeSolved(dstArr)) {
            lockedTubes[dstIdx] = true;
            completedNow = dstIdx;
            sfx.playTubeComplete();
            spawnConfetti(dstCx, dstTopY + 8, cDef.top, 24);
          }
          isAnimating = false;
          renderBoard(completedNow);
          checkWin();
          return;
        }

        requestAnimationFrame(stepPour);
      }

      requestAnimationFrame(stepPour);
    }

    function onTubeTap(idx) {
      sfx.unlock();
      if (isAnimating || isWon || lockedTubes[idx]) return;

      if (selectedIdx === -1) {
        if (!tubes[idx].length) {
          const el = boardEl.children[idx]?.querySelector('.ws-tube');
          if (el) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 380); }
          sfx.playInvalid();
          return;
        }
        selectedIdx = idx;
        sfx.playSelect(true);
        renderBoard();
      } else if (selectedIdx === idx) {
        selectedIdx = -1;
        sfx.playSelect(false);
        renderBoard();
      } else if (canPour(selectedIdx, idx)) {
        executeAnimatedPour(selectedIdx, idx);
      } else {
        sfx.playInvalid();
        selectedIdx = -1;
        renderBoard();
        const el = boardEl.children[idx]?.querySelector('.ws-tube');
        if (el) {
          el.classList.add('shake');
          setTimeout(() => el.classList.remove('shake'), 380);
        }
      }
    }

    let lastTick = performance.now();
    function fxLoop(now = performance.now()) {
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTick) / 1000));
      lastTick = now;

      if (fxCanvas.width > 0 && fxCanvas.height > 0 && (pourAnim || drops.length || confetti.length)) {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

        if (pourAnim) {
          fxCtx.save();
          // Outer rich liquid stream curve driven by gravity
          const grad = fxCtx.createLinearGradient(pourAnim.x0, pourAnim.y0, pourAnim.x1, pourAnim.y1);
          grad.addColorStop(0, pourAnim.col);
          grad.addColorStop(1, pourAnim.botCol);
          fxCtx.strokeStyle = grad;
          fxCtx.shadowColor = pourAnim.glow;
          fxCtx.shadowBlur = 12;
          fxCtx.lineWidth = pourAnim.thickness;
          fxCtx.lineCap = 'round';
          const wave = Math.sin(now * 0.035) * 1.8;
          const ctrlX = (pourAnim.x0 + pourAnim.x1) * 0.52 + wave;
          const ctrlY = pourAnim.y0 + 16;
          fxCtx.beginPath();
          fxCtx.moveTo(pourAnim.x0, pourAnim.y0);
          fxCtx.quadraticCurveTo(ctrlX, ctrlY, pourAnim.x1, pourAnim.y1);
          fxCtx.stroke();

          // Glossy specular center core inside the water stream
          fxCtx.strokeStyle = 'rgba(255,255,255,0.48)';
          fxCtx.shadowBlur = 0;
          fxCtx.lineWidth = Math.max(1.2, pourAnim.thickness * 0.32);
          fxCtx.beginPath();
          fxCtx.moveTo(pourAnim.x0 - 1, pourAnim.y0);
          fxCtx.quadraticCurveTo(ctrlX - 1, ctrlY, pourAnim.x1 - 1, pourAnim.y1);
          fxCtx.stroke();
          fxCtx.restore();
        }

        // Splash droplets & bubbles
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.vy += 380 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.life -= dt;
          if (d.life <= 0) { drops.splice(i, 1); continue; }
          fxCtx.save();
          fxCtx.globalAlpha = Math.min(1, d.life * 2.5);
          fxCtx.fillStyle = d.col;
          fxCtx.beginPath();
          fxCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        }

        for (let i = confetti.length - 1; i >= 0; i--) {
          const p = confetti[i];
          p.vy += 420 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.rVel * dt;
          p.life -= dt;
          if (p.life <= 0) {
            confetti.splice(i, 1);
            continue;
          }
          fxCtx.save();
          fxCtx.globalAlpha = Math.min(1, p.life * 1.6);
          fxCtx.translate(p.x, p.y);
          fxCtx.rotate(p.rot);
          fxCtx.fillStyle = p.col;
          fxCtx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.65);
          fxCtx.restore();
        }
      } else if (fxCanvas.width > 0) {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      }

      animId = requestAnimationFrame(fxLoop);
    }

    function grantExtraTube() {
      extraTubesLeft--;
      tubes.push([]);
      lockedTubes.push(false);
      selectedIdx = -1;
      sfx.playTubeComplete();
      renderBoard();
    }

    undoBtn.onclick = () => {
      sfx.unlock();
      if (isAnimating || isWon || !history.length) return;
      const snap = history.pop();
      tubes = snap.tubes;
      lockedTubes = snap.locked;
      selectedIdx = -1;
      sfx.playSelect(false);
      renderBoard();
    };

    restartBtn.onclick = () => {
      sfx.unlock();
      if (isAnimating) return;
      tubes = initialTubes.map(t => t.slice());
      lockedTubes = tubes.map(() => false);
      history = [];
      selectedIdx = -1;
      extraTubesLeft = 2;
      isWon = false;
      rootEl.querySelectorAll('.ws-victory-modal').forEach(el => el.remove());
      sfx.playSelect(true);
      renderBoard();
    };

    // Extra Tube: 50 gold coins if owned; otherwise Rewarded Ad Hook
    extraBtn.onclick = () => {
      sfx.unlock();
      if (isAnimating || isWon || extraTubesLeft <= 0) return;
      const coins = getCoins();
      if (coins >= EXTRA_TUBE_COST) {
        const res = spendCoins(EXTRA_TUBE_COST);
        if (res.ok) {
          grantExtraTube();
          showNotice(`تمت إضافة أنبوب مساعد (-${EXTRA_TUBE_COST} 🪙)`);
        }
        return;
      }

      if (!window.ArcadeAds) {
        showNotice('بانتظار ربط مزوّد الإعلانات للحصول على أنبوب مجاني');
        return;
      }
      window.ArcadeAds.showRewarded({
        gameId,
        placement: 'extra_tube',
        rewardType: 'extra_tube',
        amount: 1,
        onReward: () => {
          grantExtraTube();
          showNotice('🎁 تمت إضافة أنبوب إضافي عبر الإعلان!');
        },
        onUnavailable: () => {
          showNotice('تحتاج 50 🪙 أو ربط مزوّد الإعلانات للمشاهدة');
        }
      });
    };

    muteBtn.onclick = () => {
      saveData.muted = !saveData.muted;
      persist();
      updateControlsUI();
    };

    themeBtn.onclick = () => {
      saveData.themeIdx = (saveData.themeIdx + 1) % FOREST_THEMES.length;
      if (forestLayerEl) forestLayerEl.innerHTML = renderForestBackdropSVG(FOREST_THEMES[saveData.themeIdx]);
      persist();
      sfx.playSelect(true);
    };

    loadLevel(level);
    animId = requestAnimationFrame(fxLoop);

    return {
      handleKey: (k) => {
        if (k === 'r' || k === 'R') restartBtn.click();
        if (k === 'z' || k === 'Z' || k === 'u' || k === 'U') undoBtn.click();
      },
      destroy: () => {
        cancelAnimationFrame(animId);
        if (noticeTimer) clearTimeout(noticeTimer);
        sfx.destroy();
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.WaterSortGame = WaterSortGame;
}
