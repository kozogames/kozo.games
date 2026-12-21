/**
 * ArcadeNexus - Cyber Flap (Forest Edition)
 * - Forest adventure: parallax hills, pine forest, canopy ceiling, falling leaves & light rays
 * - Obstacles are real trees (hanging trees from the canopy + rising trees from the ground)
 * - Mid-stage checkpoint flag: crash after the flag -> continue from the flag,
 *   crash before the flag -> restart the stage from its beginning
 * - +10 gold coins per cleared stage, automatic interstitial ad hook every 2 cleared stages
 * - Start screen (title, Play, Change Ball) + top-right Stage & Coins panel
 * - 15 ball skins: 7 color skins (50 coins OR rewarded ad) + 8 shape skins (100 coins)
 * - Procedural Web Audio: wing whoosh, bell points, wood crash, checkpoint fanfare, forest music & birds
 */

const CyberFlapGame = (function () {
  const STORAGE_KEY = 'arcadenexus_cyberflap_save';
  const GAME_ID = 'flappy-bird';
  const COINS_PER_STAGE = 10;
  const COLOR_PRICE = 50;
  const SHAPE_PRICE = 100;
  const AD_EVERY_STAGES = 2;

  const TW = 64;          // tree column width (collision footprint)
  const BALL_R = 12;      // hitbox radius (identical for every skin)
  const DRAW_R = 13.5;    // visual radius
  const GROUND_H = 58;
  const TOP_MARGIN = 46;
  const BOTTOM_MARGIN = 38;

  const SKINS = [
    { id: 'classic', nameAr: 'الكرة الذهبية', kind: 'color', price: 0, base: '#fbbf24', dark: '#b45309' },
    // 7 color-only skins (50 coins or rewarded ad)
    { id: 'ruby', nameAr: 'الياقوتي', kind: 'color', price: COLOR_PRICE, base: '#ef4444', dark: '#7f1d1d' },
    { id: 'ocean', nameAr: 'الأزرق المحيطي', kind: 'color', price: COLOR_PRICE, base: '#3b82f6', dark: '#1e3a8a' },
    { id: 'emerald', nameAr: 'الزمردي', kind: 'color', price: COLOR_PRICE, base: '#22c55e', dark: '#14532d' },
    { id: 'violet', nameAr: 'البنفسجي', kind: 'color', price: COLOR_PRICE, base: '#a855f7', dark: '#4c1d95' },
    { id: 'rose', nameAr: 'الوردي', kind: 'color', price: COLOR_PRICE, base: '#ec4899', dark: '#831843' },
    { id: 'sunset', nameAr: 'البرتقالي', kind: 'color', price: COLOR_PRICE, base: '#f97316', dark: '#7c2d12' },
    { id: 'frost', nameAr: 'الفضي الثلجي', kind: 'color', price: COLOR_PRICE, base: '#e2e8f0', dark: '#475569' },
    // 8 shape skins (100 coins)
    { id: 'bird', nameAr: 'العصفور', kind: 'shape', price: SHAPE_PRICE },
    { id: 'bee', nameAr: 'النحلة', kind: 'shape', price: SHAPE_PRICE },
    { id: 'owl', nameAr: 'البومة', kind: 'shape', price: SHAPE_PRICE },
    { id: 'ladybug', nameAr: 'الدعسوقة', kind: 'shape', price: SHAPE_PRICE },
    { id: 'soccer', nameAr: 'كرة القدم', kind: 'shape', price: SHAPE_PRICE },
    { id: 'basket', nameAr: 'كرة السلة', kind: 'shape', price: SHAPE_PRICE },
    { id: 'planet', nameAr: 'الكوكب', kind: 'shape', price: SHAPE_PRICE },
    { id: 'smile', nameAr: 'الوجه المبتسم', kind: 'shape', price: SHAPE_PRICE }
  ];

  const PI2 = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hash(i, seed) {
    const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function circleRect(cx, cy, r, rx, ry, rw, rh) {
    if (rw <= 0 || rh <= 0) return false;
    const nx = clamp(cx, rx, rx + rw);
    const ny = clamp(cy, ry, ry + rh);
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }

  // ------------------------------------------------------------------------
  // Ball skin renderer (shared by gameplay + shop previews)
  // ------------------------------------------------------------------------
  function sphere(c, r, base, dark) {
    const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.08, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.28, base);
    g.addColorStop(1, dark);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, PI2);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.28)';
    c.lineWidth = Math.max(1, r * 0.08);
    c.stroke();
  }
  function shine(c, r) {
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.ellipse(-r * 0.38, -r * 0.46, r * 0.22, r * 0.12, -0.6, 0, PI2);
    c.fill();
  }
  function polygon(c, x, y, rad, sides, rot) {
    c.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * PI2;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawBall(c, skin, x, y, r, t, vy, spin) {
    const tilt = clamp(vy / 650, -0.45, 0.8);
    c.save();
    c.translate(x, y);

    if (skin.kind === 'color') {
      sphere(c, r, skin.base, skin.dark);
      shine(c, r);
      c.restore();
      return;
    }

    switch (skin.id) {
      case 'bird': {
        c.rotate(tilt);
        // crest
        c.fillStyle = '#dc2626';
        c.beginPath();
        c.moveTo(-r * 0.1, -r * 0.85); c.lineTo(r * 0.05, -r * 1.35); c.lineTo(r * 0.3, -r * 0.82);
        c.closePath(); c.fill();
        sphere(c, r, '#ef4444', '#991b1b');
        c.fillStyle = '#fee2e2';
        c.beginPath(); c.ellipse(r * 0.12, r * 0.4, r * 0.5, r * 0.36, 0, 0, PI2); c.fill();
        // wing (flaps)
        c.save();
        c.translate(-r * 0.25, r * 0.05);
        c.rotate(-0.25 + Math.sin(t * 22) * 0.55);
        c.fillStyle = '#b91c1c';
        c.beginPath(); c.ellipse(-r * 0.2, 0, r * 0.52, r * 0.28, 0, 0, PI2); c.fill();
        c.restore();
        // eye
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(r * 0.38, -r * 0.28, r * 0.27, 0, PI2); c.fill();
        c.fillStyle = '#111827';
        c.beginPath(); c.arc(r * 0.46, -r * 0.27, r * 0.13, 0, PI2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(r * 0.5, -r * 0.32, r * 0.05, 0, PI2); c.fill();
        // beak
        c.fillStyle = '#f59e0b';
        c.beginPath();
        c.moveTo(r * 0.78, -r * 0.08); c.lineTo(r * 1.3, r * 0.08); c.lineTo(r * 0.78, r * 0.26);
        c.closePath(); c.fill();
        break;
      }
      case 'bee': {
        c.rotate(tilt * 0.6);
        // stinger
        c.fillStyle = '#1f2937';
        c.beginPath(); c.moveTo(-r * 0.92, -r * 0.12); c.lineTo(-r * 1.35, 0); c.lineTo(-r * 0.92, r * 0.12); c.closePath(); c.fill();
        sphere(c, r, '#facc15', '#a16207');
        c.save();
        c.beginPath(); c.arc(0, 0, r, 0, PI2); c.clip();
        c.fillStyle = 'rgba(17,24,39,0.92)';
        c.fillRect(-r * 0.5, -r, r * 0.26, r * 2);
        c.fillRect(r * 0.02, -r, r * 0.26, r * 2);
        c.restore();
        shine(c, r);
        // eye
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(r * 0.58, -r * 0.18, r * 0.2, 0, PI2); c.fill();
        c.fillStyle = '#111827';
        c.beginPath(); c.arc(r * 0.64, -r * 0.18, r * 0.1, 0, PI2); c.fill();
        // antenna
        c.strokeStyle = '#111827'; c.lineWidth = Math.max(1, r * 0.08);
        c.beginPath(); c.moveTo(r * 0.45, -r * 0.75); c.lineTo(r * 0.72, -r * 1.18); c.stroke();
        c.fillStyle = '#111827';
        c.beginPath(); c.arc(r * 0.72, -r * 1.18, r * 0.09, 0, PI2); c.fill();
        // wings
        const wf = 0.55 + 0.45 * Math.abs(Math.sin(t * 30));
        c.fillStyle = 'rgba(224,242,254,0.78)';
        c.strokeStyle = 'rgba(148,163,184,0.8)';
        c.lineWidth = 1;
        c.beginPath(); c.ellipse(-r * 0.2, -r * 0.95, r * 0.32, r * 0.52 * wf, -0.45, 0, PI2); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(r * 0.18, -r * 0.92, r * 0.27, r * 0.45 * wf, 0.3, 0, PI2); c.fill(); c.stroke();
        break;
      }
      case 'owl': {
        c.rotate(tilt * 0.5);
        c.fillStyle = '#78350f';
        c.beginPath(); c.moveTo(-r * 0.72, -r * 0.5); c.lineTo(-r * 0.6, -r * 1.2); c.lineTo(-r * 0.22, -r * 0.78); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(r * 0.72, -r * 0.5); c.lineTo(r * 0.6, -r * 1.2); c.lineTo(r * 0.22, -r * 0.78); c.closePath(); c.fill();
        sphere(c, r, '#a16207', '#4a2c0b');
        c.fillStyle = 'rgba(253,230,138,0.85)';
        c.beginPath(); c.ellipse(0, r * 0.45, r * 0.48, r * 0.4, 0, 0, PI2); c.fill();
        c.strokeStyle = 'rgba(120,53,15,0.6)'; c.lineWidth = Math.max(1, r * 0.06);
        for (let k = 0; k < 2; k++) {
          c.beginPath(); c.moveTo(-r * 0.18, r * (0.35 + k * 0.22)); c.lineTo(0, r * (0.45 + k * 0.22)); c.lineTo(r * 0.18, r * (0.35 + k * 0.22)); c.stroke();
        }
        [-1, 1].forEach(sd => {
          c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(sd * r * 0.36, -r * 0.16, r * 0.32, 0, PI2); c.fill();
          c.strokeStyle = '#f59e0b'; c.lineWidth = Math.max(1, r * 0.09); c.stroke();
          c.fillStyle = '#111827';
          c.beginPath(); c.arc(sd * r * 0.36 + r * 0.05, -r * 0.14, r * 0.15, 0, PI2); c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(sd * r * 0.36 + r * 0.09, -r * 0.2, r * 0.05, 0, PI2); c.fill();
        });
        c.fillStyle = '#f59e0b';
        c.beginPath(); c.moveTo(-r * 0.12, r * 0.06); c.lineTo(r * 0.12, r * 0.06); c.lineTo(0, r * 0.3); c.closePath(); c.fill();
        break;
      }
      case 'ladybug': {
        c.rotate(tilt * 0.5);
        c.fillStyle = '#111827';
        c.beginPath(); c.arc(r * 0.78, 0, r * 0.42, 0, PI2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(r * 0.95, -r * 0.16, r * 0.09, 0, PI2); c.fill();
        c.beginPath(); c.arc(r * 0.95, r * 0.16, r * 0.09, 0, PI2); c.fill();
        sphere(c, r * 0.95, '#ef4444', '#7f1d1d');
        c.strokeStyle = '#111827'; c.lineWidth = Math.max(1, r * 0.1);
        c.beginPath(); c.moveTo(-r * 0.92, 0); c.lineTo(r * 0.55, 0); c.stroke();
        c.fillStyle = '#111827';
        [[-0.42, -0.45, 0.17], [0.15, -0.5, 0.15], [-0.42, 0.45, 0.17], [0.15, 0.5, 0.15], [-0.72, 0, 0.12]].forEach(s => {
          c.beginPath(); c.arc(r * s[0], r * s[1], r * s[2], 0, PI2); c.fill();
        });
        shine(c, r * 0.95);
        break;
      }
      case 'soccer': {
        c.rotate(spin);
        sphere(c, r, '#f8fafc', '#94a3b8');
        c.save();
        c.beginPath(); c.arc(0, 0, r, 0, PI2); c.clip();
        c.fillStyle = '#111827';
        polygon(c, 0, 0, r * 0.36, 5, -Math.PI / 2); c.fill();
        c.strokeStyle = '#111827'; c.lineWidth = Math.max(1, r * 0.07);
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + k * PI2 / 5;
          const ox = Math.cos(a) * r * 1.0;
          const oy = Math.sin(a) * r * 1.0;
          polygon(c, ox, oy, r * 0.34, 5, a + Math.PI / 5 + Math.PI); c.fill();
          c.beginPath();
          c.moveTo(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36);
          c.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
          c.stroke();
        }
        c.restore();
        shine(c, r);
        break;
      }
      case 'basket': {
        c.rotate(spin);
        sphere(c, r, '#f97316', '#9a3412');
        c.save();
        c.beginPath(); c.arc(0, 0, r, 0, PI2); c.clip();
        c.strokeStyle = '#1c1917'; c.lineWidth = Math.max(1, r * 0.09);
        c.beginPath(); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
        c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke();
        c.beginPath(); c.arc(-r * 1.25, 0, r * 0.95, -0.9, 0.9); c.stroke();
        c.beginPath(); c.arc(r * 1.25, 0, r * 0.95, Math.PI - 0.9, Math.PI + 0.9); c.stroke();
        c.restore();
        shine(c, r);
        break;
      }
      case 'planet': {
        c.rotate(-0.35);
        c.strokeStyle = 'rgba(252,211,77,0.9)';
        c.lineWidth = Math.max(1.5, r * 0.22);
        c.beginPath(); c.ellipse(0, 0, r * 1.62, r * 0.42, 0, Math.PI, PI2); c.stroke();
        sphere(c, r, '#8b5cf6', '#2e1065');
        c.save();
        c.beginPath(); c.arc(0, 0, r, 0, PI2); c.clip();
        c.fillStyle = 'rgba(236,72,153,0.28)';
        c.fillRect(-r, -r * 0.42, r * 2, r * 0.22);
        c.fillStyle = 'rgba(56,189,248,0.25)';
        c.fillRect(-r, r * 0.15, r * 2, r * 0.2);
        c.restore();
        shine(c, r);
        c.strokeStyle = 'rgba(252,211,77,0.95)';
        c.lineWidth = Math.max(1.5, r * 0.22);
        c.beginPath(); c.ellipse(0, 0, r * 1.62, r * 0.42, 0, 0, Math.PI); c.stroke();
        break;
      }
      case 'smile':
      default: {
        c.rotate(tilt * 0.4);
        sphere(c, r, '#fde047', '#ca8a04');
        c.fillStyle = '#1f2937';
        c.beginPath(); c.ellipse(-r * 0.32, -r * 0.22, r * 0.1, r * 0.17, 0, 0, PI2); c.fill();
        c.beginPath(); c.ellipse(r * 0.32, -r * 0.22, r * 0.1, r * 0.17, 0, 0, PI2); c.fill();
        c.strokeStyle = '#7c2d12'; c.lineWidth = Math.max(1.2, r * 0.12); c.lineCap = 'round';
        c.beginPath(); c.arc(0, r * 0.05, r * 0.5, 0.18 * Math.PI, 0.82 * Math.PI); c.stroke();
        c.lineCap = 'butt';
        c.fillStyle = 'rgba(244,114,182,0.45)';
        c.beginPath(); c.arc(-r * 0.58, r * 0.22, r * 0.14, 0, PI2); c.fill();
        c.beginPath(); c.arc(r * 0.58, r * 0.22, r * 0.14, 0, PI2); c.fill();
        shine(c, r);
        break;
      }
    }
    c.restore();
  }

  // ------------------------------------------------------------------------
  // Game factory
  // ------------------------------------------------------------------------
  function create(container) {
    const storedHigh = window.StorageModule ? (window.StorageModule.getHighScore(GAME_ID) || 0) : 0;

    let saveData = {
      coins: 0,
      stage: 1,
      completedStages: 0,
      best: storedHigh,
      skin: 'classic',
      ownedSkins: ['classic'],
      muted: false
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          const owned = Array.isArray(p.ownedSkins)
            ? Array.from(new Set(['classic', ...p.ownedSkins.filter(id => SKINS.some(s => s.id === id))]))
            : ['classic'];
          saveData = {
            coins: Math.max(0, Number(p.coins) || 0),
            stage: Math.max(1, Number(p.stage) || 1),
            completedStages: Math.max(0, Number(p.completedStages) || 0),
            best: Math.max(storedHigh, Number(p.best) || 0),
            skin: owned.includes(p.skin) ? p.skin : 'classic',
            ownedSkins: owned,
            muted: Boolean(p.muted)
          };
        }
      }
    } catch (_) {}

    if (window.StorageModule) {
      const ext = window.StorageModule.getGameProgress(GAME_ID).coins || 0;
      if (ext > saveData.coins) saveData.coins = ext;
    }

    function persist() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (_) {}
      if (window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(GAME_ID, {
          coins: saveData.coins,
          stage: saveData.stage,
          highScore: saveData.best
        });
      }
    }

    function getSkin(id) {
      return SKINS.find(s => s.id === (id || saveData.skin)) || SKINS[0];
    }

    // ----------------------------------------------------------------------
    // Procedural audio
    // ----------------------------------------------------------------------
    let audioCtx = null;
    let masterGain = null;
    let noiseBuf = null;
    let musicTimer = null;
    let musicStep = 0;

    function getAudio() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          audioCtx = new AC();
          masterGain = audioCtx.createGain();
          masterGain.gain.value = 0.9;
          masterGain.connect(audioCtx.destination);
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }
    function getNoise(ac) {
      if (noiseBuf) return noiseBuf;
      const len = Math.floor(ac.sampleRate * 0.6);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return noiseBuf;
    }
    function tone(ac, type, freq, start, dur, vol, endFreq) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, start);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g); g.connect(masterGain);
      o.start(start); o.stop(start + dur + 0.02);
    }
    function noise(ac, start, dur, vol, filterType, f0, f1, q) {
      const n = ac.createBufferSource();
      n.buffer = getNoise(ac);
      const f = ac.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(f0, start);
      if (f1) f.frequency.exponentialRampToValueAtTime(f1, start + dur);
      if (q) f.Q.value = q;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      n.connect(f); f.connect(g); g.connect(masterGain);
      n.start(start, Math.random() * 0.2); n.stop(start + dur + 0.02);
    }

    function playSfx(kind) {
      if (saveData.muted) return;
      const ac = getAudio();
      if (!ac) return;
      const t = ac.currentTime;
      try {
        if (kind === 'flap') {
          noise(ac, t, 0.13, 0.16, 'bandpass', 700, 2200, 1.4);
          tone(ac, 'sine', 420, t, 0.09, 0.05, 680);
        } else if (kind === 'point') {
          tone(ac, 'sine', 1318.5, t, 0.32, 0.09);
          tone(ac, 'sine', 1975.5, t + 0.005, 0.22, 0.04);
          tone(ac, 'triangle', 2637, t, 0.08, 0.02);
        } else if (kind === 'checkpoint') {
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(ac, 'triangle', f, t + i * 0.075, 0.28, 0.1));
          noise(ac, t + 0.3, 0.35, 0.05, 'highpass', 6000, 9000);
        } else if (kind === 'crash') {
          tone(ac, 'sine', 150, t, 0.32, 0.32, 48);
          noise(ac, t, 0.18, 0.28, 'lowpass', 1400, 300);
          noise(ac, t + 0.04, 0.45, 0.1, 'highpass', 2500, 5000);
          tone(ac, 'square', 95, t, 0.06, 0.05);
        } else if (kind === 'fall') {
          tone(ac, 'triangle', 620, t, 0.55, 0.06, 140);
        } else if (kind === 'win') {
          const notes = [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
          notes.forEach((f, i) => tone(ac, 'triangle', f, t + i * 0.09, 0.26, 0.11));
          [1046.5, 1318.5, 1567.98].forEach(f => tone(ac, 'sine', f, t + 0.58, 0.7, 0.06));
        } else if (kind === 'coin') {
          tone(ac, 'square', 987.77, t, 0.08, 0.05);
          tone(ac, 'square', 1318.5, t + 0.07, 0.22, 0.05);
        } else if (kind === 'buy') {
          [659.25, 880, 1318.5].forEach((f, i) => tone(ac, 'triangle', f, t + i * 0.06, 0.2, 0.1));
        } else if (kind === 'click') {
          tone(ac, 'sine', 880, t, 0.05, 0.06, 660);
        } else if (kind === 'deny') {
          tone(ac, 'sawtooth', 160, t, 0.2, 0.06, 110);
        }
      } catch (_) {}
    }

    // Calm, low-volume, evolving woodland ambient soundtrack (non-repetitive)
    const CHORDS = [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [146.83, 220.00, 261.63, 349.23], // Dm7
      [116.54, 174.61, 220.00, 293.66], // Bbmaj7
      [130.81, 196.00, 261.63, 329.63], // C6
      [164.81, 246.94, 293.66, 392.00], // Em7
      [146.83, 220.00, 293.66, 329.63], // Dm9
      [130.81, 196.00, 261.63, 293.66]  // Csus2
    ];
    let chordIdx = 0;

    function softNote(ac, freq, start, attack, release, vol, cutoff) {
      const o = ac.createOscillator();
      const lp = ac.createBiquadFilter();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, start);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cutoff || 720, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
      o.connect(lp); lp.connect(g); g.connect(masterGain);
      o.start(start); o.stop(start + attack + release + 0.04);
    }

    function startMusic() {
      if (saveData.muted || musicTimer) return;
      if (!getAudio()) return;
      musicStep = 0;
      musicTimer = setInterval(() => {
        if (saveData.muted || !audioCtx || audioCtx.state !== 'running') return;
        const step = musicStep++;
        const t = audioCtx.currentTime + 0.03;
        try {
          if (step % 6 === 0) {
            if (step > 0) {
              chordIdx = (chordIdx + (Math.random() < 0.25 ? 2 : 1)) % CHORDS.length;
            }
            const ch = CHORDS[chordIdx];
            softNote(audioCtx, ch[0], t, 0.9, 2.7, 0.009, 640);
            softNote(audioCtx, ch[1], t + 0.12, 1.0, 2.6, 0.008, 720);
            if (Math.random() < 0.15) {
              noise(audioCtx, t, 1.8, 0.004, 'lowpass', 320, 260);
            }
          } else if (Math.random() < 0.45) {
            const ch = CHORDS[chordIdx];
            const pick = ch[1 + Math.floor(Math.random() * (ch.length - 1))];
            const octave = Math.random() < 0.35 ? 1.5 : 1;
            const jitter = Math.random() * 0.09;
            softNote(audioCtx, pick * octave, t + jitter, 0.04, 1.15, 0.011, 820);
          }
        } catch (_) {}
      }, 680);
    }
    function stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    }

    // ----------------------------------------------------------------------
    // DOM shell
    // ----------------------------------------------------------------------
    container.innerHTML = `
      <div class="active-game-container" style="background:#0f2416;">
        <div class="game-hud-bar" style="background:linear-gradient(90deg,#163a22,#24502c);color:#f8fafc;border-bottom:1px solid rgba(132,204,22,0.35);flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label" style="color:#bef264;">GAME</span><span class="hud-val title-val" style="color:#f8fafc;">🌲 Cyber Flap</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#bef264;">STAGE</span><span class="hud-val" style="color:#fde68a;" id="cf-stage">${saveData.stage}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#bef264;">SCORE</span><span class="hud-val" style="color:#86efac;" id="cf-score">0</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#bef264;">COINS</span><span class="hud-val" style="color:#fbbf24;" id="cf-coins">🪙 ${saveData.coins}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#bef264;">BEST</span><span class="hud-val" style="color:#fdba74;" id="cf-best">${saveData.best}</span></div>
          <div class="hud-item" style="gap:4px;">
            <button class="hud-restart-btn" id="cf-menu-btn" style="color:#f8fafc;background:rgba(132,204,22,0.18);border-color:rgba(132,204,22,0.45);" title="القائمة الرئيسية">🏠 القائمة</button>
            <button class="hud-restart-btn" id="cf-mute-btn" style="color:#f8fafc;background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.28);" title="الصوت">${saveData.muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="cf-retry-hud" style="color:#f8fafc;background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.28);" title="إعادة المرحلة">↻ Retry</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="cf-viewport" style="position:relative;width:100%;flex:1 1 0%;min-height:0;overflow:hidden;padding:0;"></div>
      </div>
    `;

    const viewport = container.querySelector('#cf-viewport');
    const stageEl = container.querySelector('#cf-stage');
    const scoreEl = container.querySelector('#cf-score');
    const coinsEl = container.querySelector('#cf-coins');
    const bestEl = container.querySelector('#cf-best');
    const menuBtn = container.querySelector('#cf-menu-btn');
    const muteBtn = container.querySelector('#cf-mute-btn');
    const retryHudBtn = container.querySelector('#cf-retry-hud');

    let W = 400;
    let H = 520;
    const dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1.5));
    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas';
    canvas.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:block;border-radius:8px;cursor:pointer;touch-action:none;';
    viewport.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    // ----------------------------------------------------------------------
    // State
    // ----------------------------------------------------------------------
    let state = 'menu'; // menu | skins | ready | playing | crashed | dead | cleared
    let course = null;
    let camX = 0;
    let ball = { y: 200, vy: 0, spin: 0 };
    let readyY = 200;
    let bobT = 0;
    let checkpointReached = false;
    let score = 0;
    let stageStartScore = 0;
    let checkpointScore = 0;
    let crashTimer = 0;
    let shake = 0;
    let invuln = 0;
    let particles = [];
    let floatTexts = [];
    let lastFlapMs = 0;
    let animId = null;
    let lastTime = performance.now();
    let overlayEl = null;
    let clearedTimeout = null;
    let coinSfxTimeout = null;
    let fallTimeout = null;
    let destroyed = false;

    const bgLeaves = [];
    for (let i = 0; i < 14; i++) {
      bgLeaves.push({
        x: Math.random() * 900, y: Math.random() * 520,
        vx: -10 - Math.random() * 18, vy: 14 + Math.random() * 18,
        rot: Math.random() * PI2, vr: (Math.random() - 0.5) * 3,
        s: 3 + Math.random() * 3,
        col: ['#a3e635', '#facc15', '#fb923c', '#65a30d'][i % 4]
      });
    }

    function groundY() { return H - GROUND_H; }
    function ballX() { return Math.round(Math.min(W * 0.3, 150)); }

    function updateHUD() {
      if (stageEl) stageEl.textContent = saveData.stage;
      if (scoreEl) scoreEl.textContent = score;
      if (coinsEl) coinsEl.textContent = `🪙 ${saveData.coins}`;
      if (bestEl) bestEl.textContent = saveData.best;
      if (muteBtn) muteBtn.textContent = saveData.muted ? '🔇' : '🔊';
    }

    function resize() {
      const vw = Math.max(200, viewport.clientWidth || 400);
      const vh = Math.max(200, viewport.clientHeight || 520);
      const aspect = vw / vh;
      if (aspect >= 0.72) {
        H = 520;
        W = Math.round(clamp(520 * aspect, 380, 940));
      } else {
        W = 370;
        H = Math.round(clamp(370 / aspect, 520, 780));
      }
      const rw = Math.round(W * dpr);
      const rh = Math.round(H * dpr);
      if (canvas.width !== rw) canvas.width = rw;
      if (canvas.height !== rh) canvas.height = rh;
      const scale = Math.min(vw / W, vh / H);
      const sw = `${Math.floor(W * scale)}px`;
      const sh = `${Math.floor(H * scale)}px`;
      if (canvas.style.width !== sw) canvas.style.width = sw;
      if (canvas.style.height !== sh) canvas.style.height = sh;
      if (state === 'ready') ball.y = clamp(ball.y, 40, groundY() - 40);
    }

    // ----------------------------------------------------------------------
    // Course / stage logic
    // ----------------------------------------------------------------------
    function buildCourse(stg) {
      const rng = mulberry32(stg * 7919 + 1234);
      const n = Math.min(40, 8 + (stg - 1) * 2);
      const spacing = Math.max(200, 245 - (stg - 1) * 4);
      const gap = Math.max(112, 154 - (stg - 1) * 4);
      const speed = Math.min(210, 140 + (stg - 1) * 7);
      const firstX = 430;
      const gates = [];
      let prevF = 0.5;
      for (let i = 0; i < n; i++) {
        let f = prevF + (rng() * 2 - 1) * 0.5;
        f = clamp(f, 0.04, 0.96);
        prevF = f;
        gates.push({ x: firstX + i * spacing, f, passed: false, seed: Math.floor(rng() * 1000) });
      }
      const mid = Math.floor(n / 2);
      const flagX = gates[mid - 1].x + TW + (spacing - TW) / 2;
      const finishX = gates[n - 1].x + TW + 170;
      return { stage: stg, n, spacing, gap, speed, gates, mid, flagX, finishX };
    }

    function gapTop(g) {
      const avail = groundY() - TOP_MARGIN - BOTTOM_MARGIN - course.gap;
      return TOP_MARGIN + g.f * Math.max(0, avail);
    }

    function clearOverlay() {
      if (overlayEl) { overlayEl.remove(); overlayEl = null; }
      viewport.querySelectorAll('.cf-overlay').forEach(el => el.remove());
    }

    function startStage(fromCheckpoint) {
      clearOverlay();
      if (!course || course.stage !== saveData.stage) course = buildCourse(saveData.stage);
      particles = [];
      floatTexts = [];
      shake = 0;
      crashTimer = 0;

      if (fromCheckpoint && checkpointReached) {
        camX = course.flagX - ballX();
        course.gates.forEach((g, i) => { g.passed = i < course.mid; });
        score = checkpointScore;
        const nextG = course.gates[course.mid];
        readyY = gapTop(nextG) + course.gap / 2;
        invuln = 0.6;
      } else {
        checkpointReached = false;
        camX = 0;
        course.gates.forEach(g => { g.passed = false; });
        score = stageStartScore;
        readyY = clamp(groundY() * 0.45, 60, groundY() - 60);
        invuln = 0;
      }
      ball = { y: readyY, vy: 0, spin: 0 };
      bobT = 0;
      state = 'ready';
      updateHUD();
    }

    function beginNewStage() {
      course = buildCourse(saveData.stage);
      checkpointReached = false;
      stageStartScore = score;
      checkpointScore = score;
      startStage(false);
    }

    function flap() {
      if (state !== 'ready' && state !== 'playing') return;
      const nowMs = performance.now();
      if (nowMs - lastFlapMs < 35) return;
      lastFlapMs = nowMs;
      if (state === 'ready') state = 'playing';
      ball.vy = -400;
      playSfx('flap');
      for (let i = 0; i < 3; i++) {
        particles.push({
          x: ballX() - 8, y: ball.y + 6, vx: -40 - Math.random() * 60, vy: 20 + Math.random() * 40,
          life: 0.4, max: 0.4, r: 2 + Math.random() * 2, col: 'rgba(255,255,255,0.8)', type: 'dot'
        });
      }
    }

    function burstLeaves(x, y, count) {
      const cols = ['#4ade80', '#16a34a', '#a3e635', '#65a30d', '#facc15'];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * PI2;
        const sp = 60 + Math.random() * 180;
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
          life: 1.1, max: 1.1, r: 3 + Math.random() * 3, rot: Math.random() * PI2, vr: (Math.random() - 0.5) * 10,
          col: cols[i % cols.length], type: 'leaf'
        });
      }
    }
    function burstConfetti(x, y, count) {
      const cols = ['#f43f5e', '#fbbf24', '#22c55e', '#3b82f6', '#a855f7', '#f97316'];
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const sp = 140 + Math.random() * 220;
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 1.6, max: 1.6, r: 3 + Math.random() * 2.5, rot: Math.random() * PI2, vr: (Math.random() - 0.5) * 14,
          col: cols[i % cols.length], type: 'confetti'
        });
      }
    }

    function crash() {
      if (state !== 'playing') return;
      state = 'crashed';
      crashTimer = 1.0;
      shake = 0.35;
      ball.vy = Math.min(ball.vy, -120);
      playSfx('crash');
      fallTimeout = setTimeout(() => { if (!destroyed && (state === 'crashed' || state === 'dead')) playSfx('fall'); }, 120);
      burstLeaves(ballX(), ball.y, 18);
      if (score > saveData.best) saveData.best = score;
      persist();
      if (window.StorageModule) {
        window.StorageModule.saveHighScore(GAME_ID, saveData.best);
        window.StorageModule.recordLoss(GAME_ID, { score, stage: saveData.stage, absoluteCoins: saveData.coins, hearts: 0 });
      }
      updateHUD();
    }

    function stageCleared() {
      state = 'cleared';
      score += 5;
      saveData.coins += COINS_PER_STAGE;
      saveData.completedStages += 1;
      const clearedStage = saveData.stage;
      saveData.stage += 1;
      if (score > saveData.best) saveData.best = score;
      persist();
      if (window.StorageModule) {
        window.StorageModule.saveHighScore(GAME_ID, saveData.best);
        window.StorageModule.recordWin(GAME_ID, { score, stage: saveData.stage, absoluteCoins: saveData.coins, hearts: 1 });
      }
      updateHUD();
      playSfx('win');
      coinSfxTimeout = setTimeout(() => { if (!destroyed) playSfx('coin'); }, 650);
      burstConfetti(ballX(), ball.y, 46);
      floatTexts.push({ x: ballX() + 30, y: ball.y - 20, text: `+${COINS_PER_STAGE} 🪙`, col: '#fde047', life: 1.4 });
      clearedTimeout = setTimeout(() => { if (!destroyed) showClearedOverlay(clearedStage); }, 900);
    }

    // ----------------------------------------------------------------------
    // Update
    // ----------------------------------------------------------------------
    function updateAmbient(dt, scrollSpeed) {
      for (const lf of bgLeaves) {
        lf.x += (lf.vx - scrollSpeed * 0.25) * dt;
        lf.y += lf.vy * dt;
        lf.rot += lf.vr * dt;
        if (lf.y > groundY() || lf.x < -20) {
          lf.x = Math.random() * (W + 120);
          lf.y = -10 - Math.random() * 60;
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === 'leaf' || p.type === 'confetti') {
          p.vy += 240 * dt;
          p.vx *= (1 - 1.2 * dt);
          p.rot += p.vr * dt;
        }
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i];
        f.y -= 34 * dt;
        f.life -= dt;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }
      if (shake > 0) shake -= dt;
    }

    function update(dt) {
      if (state === 'menu' || state === 'skins') {
        camX += 45 * dt;
        updateAmbient(dt, 45);
        return;
      }
      if (!course) { updateAmbient(dt, 0); return; }

      if (state === 'ready') {
        bobT += dt * 4.2;
        ball.y = readyY + Math.sin(bobT) * 7;
        updateAmbient(dt, 0);
        return;
      }

      if (state === 'crashed' || state === 'dead') {
        ball.vy = Math.min(650, ball.vy + 1300 * dt);
        ball.y = Math.min(groundY() - BALL_R, ball.y + ball.vy * dt);
        ball.spin += dt * 9;
        if (state === 'crashed') {
          crashTimer -= dt;
          if (crashTimer <= 0) {
            state = 'dead';
            showDeathOverlay();
          }
        }
        updateAmbient(dt, 0);
        return;
      }

      if (state === 'cleared') {
        camX += course.speed * 0.6 * dt;
        ball.vy = Math.min(320, ball.vy + 900 * dt);
        ball.y = clamp(ball.y + ball.vy * dt, 40, groundY() - BALL_R - 4);
        if (ball.y >= groundY() - BALL_R - 4) ball.vy = -260;
        ball.spin += dt * 6;
        updateAmbient(dt, course.speed * 0.6);
        return;
      }

      // playing
      const bx = ballX();
      camX += course.speed * dt;
      ball.vy = Math.min(620, ball.vy + 1300 * dt);
      ball.y += ball.vy * dt;
      ball.spin += dt * (4 + course.speed / 60);
      if (invuln > 0) invuln -= dt;

      // canopy ceiling bonk (no death)
      if (ball.y - BALL_R < 14) {
        ball.y = 14 + BALL_R;
        ball.vy = Math.max(ball.vy, 40);
      }

      const worldBall = camX + bx;
      const gTop = groundY();

      for (let i = 0; i < course.gates.length; i++) {
        const g = course.gates[i];
        const sx = g.x - camX;
        if (sx > W + 80) break;
        if (sx + TW < -80) continue;

        if (!g.passed && g.x + TW < worldBall - BALL_R) {
          g.passed = true;
          score += 1;
          playSfx('point');
          floatTexts.push({ x: bx + 10, y: ball.y - 22, text: '+1', col: '#ffffff', life: 0.7 });
          updateHUD();
        }

        if (invuln <= 0 && sx < bx + BALL_R + 6 && sx + TW > bx - BALL_R - 6) {
          const gt = gapTop(g);
          const gb = gt + course.gap;
          const hit =
            circleRect(bx, ball.y, BALL_R, sx + 5, 0, TW - 10, gt) ||
            circleRect(bx, ball.y, BALL_R, sx + 5, gb, TW - 10, gTop - gb);
          if (hit) { crash(); updateAmbient(dt, 0); return; }
        }
      }

      // checkpoint flag
      if (!checkpointReached && worldBall >= course.flagX) {
        checkpointReached = true;
        checkpointScore = score;
        playSfx('checkpoint');
        const fx = course.flagX - camX;
        burstConfetti(fx, gTop - 110, 22);
        floatTexts.push({ x: fx, y: gTop - 140, text: '🚩 تم حفظ التقدم!', col: '#bbf7d0', life: 1.6 });
      }

      // ground collision
      if (ball.y + BALL_R >= gTop) {
        ball.y = gTop - BALL_R;
        crash();
        updateAmbient(dt, 0);
        return;
      }

      // finish
      if (worldBall >= course.finishX) {
        stageCleared();
      }

      updateAmbient(dt, course.speed);
    }

    // ----------------------------------------------------------------------
    // Rendering
    // ----------------------------------------------------------------------
    function drawSky(t) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#5fb6e6');
      g.addColorStop(0.45, '#a8dcd1');
      g.addColorStop(0.8, '#d7efc2');
      g.addColorStop(1, '#c8e6a8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      const sx = W * 0.8;
      const sy = 78;
      const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 120);
      sg.addColorStop(0, 'rgba(255,253,231,0.98)');
      sg.addColorStop(0.18, 'rgba(255,241,170,0.75)');
      sg.addColorStop(1, 'rgba(255,241,170,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, 120, 0, PI2); ctx.fill();

      // soft god-rays
      ctx.save();
      ctx.globalAlpha = 0.07 + Math.sin(t * 0.6) * 0.015;
      ctx.fillStyle = '#fffbe0';
      for (let i = 0; i < 4; i++) {
        const ox = sx - 60 - i * 110;
        ctx.beginPath();
        ctx.moveTo(ox, 0); ctx.lineTo(ox + 50, 0);
        ctx.lineTo(ox - 120, groundY()); ctx.lineTo(ox - 220, groundY());
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    function drawClouds() {
      const off = camX * 0.08;
      const span = W + 260;
      for (let i = 0; i < 5; i++) {
        let x = (i * 230 + 60 - off) % span;
        if (x < -130) x += span;
        const y = 40 + hash(i, 3) * 90;
        const s = 0.7 + hash(i, 5) * 0.6;
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        [[0, 0, 38, 14], [26, -8, 24, 15], [-22, -4, 20, 12]].forEach(([dx, dy, rx, ry]) => {
          ctx.beginPath();
          ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, PI2);
          ctx.fill();
        });
      }
    }

    function drawHills() {
      const gy = groundY();
      const off = camX * 0.15;
      ctx.fillStyle = '#9ccfb0';
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= W + 8; x += 8) {
        const y = gy - 95 - (Math.sin((x + off) * 0.006) * 26 + Math.sin((x + off) * 0.014 + 1.3) * 12);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, gy);
      ctx.closePath();
      ctx.fill();
    }

    function drawPine(x, base, h, col, colLight) {
      const w = h * 0.42;
      ctx.fillStyle = '#5b3a1e';
      ctx.fillRect(x - h * 0.03, base - h * 0.18, h * 0.06, h * 0.18);
      for (let k = 0; k < 3; k++) {
        const ty = base - h * 0.15 - k * h * 0.26;
        const tw = w * (1 - k * 0.22);
        ctx.fillStyle = k === 2 && colLight ? colLight : col;
        ctx.beginPath();
        ctx.moveTo(x, ty - h * 0.42);
        ctx.lineTo(x + tw / 2, ty);
        ctx.lineTo(x - tw / 2, ty);
        ctx.closePath();
        ctx.fill();
      }
    }

    function drawPineLayer(factor, spacing, base, minH, varH, col, colLight, seed) {
      const off = camX * factor;
      const start = Math.floor(off / spacing) - 1;
      const end = start + Math.ceil(W / spacing) + 3;
      for (let i = start; i <= end; i++) {
        const x = i * spacing - off + hash(i, seed) * spacing * 0.5;
        const h = minH + hash(i, seed + 1) * varH;
        drawPine(x, base, h, col, colLight);
      }
    }

    function drawGround() {
      const gy = groundY();
      const dg = ctx.createLinearGradient(0, gy, 0, H);
      dg.addColorStop(0, '#8b5a2b');
      dg.addColorStop(1, '#5c3a1b');
      ctx.fillStyle = dg;
      ctx.fillRect(0, gy, W, H - gy);

      const off = camX;
      // pebbles
      const pStart = Math.floor(off / 34) - 1;
      for (let i = pStart; i < pStart + Math.ceil(W / 34) + 3; i++) {
        const x = i * 34 - off + hash(i, 9) * 20;
        const y = gy + 22 + hash(i, 10) * (GROUND_H - 30);
        ctx.fillStyle = 'rgba(60,35,15,0.45)';
        ctx.beginPath(); ctx.ellipse(x, y, 3 + hash(i, 11) * 4, 2 + hash(i, 12) * 2, 0, 0, PI2); ctx.fill();
      }
      // grass band
      ctx.fillStyle = '#6cb83a';
      ctx.fillRect(0, gy, W, 13);
      ctx.fillStyle = '#4d9a2a';
      ctx.fillRect(0, gy + 11, W, 4);
      // blades
      const bStart = Math.floor(off / 9) - 1;
      ctx.fillStyle = '#82cf4b';
      for (let i = bStart; i < bStart + Math.ceil(W / 9) + 3; i++) {
        const x = i * 9 - off;
        const h = 5 + hash(i, 13) * 7;
        ctx.beginPath();
        ctx.moveTo(x, gy + 2); ctx.lineTo(x + 3, gy - h); ctx.lineTo(x + 6, gy + 2);
        ctx.closePath(); ctx.fill();
      }
      // flowers
      const fStart = Math.floor(off / 70) - 1;
      for (let i = fStart; i < fStart + Math.ceil(W / 70) + 3; i++) {
        if (hash(i, 14) < 0.45) continue;
        const x = i * 70 - off + hash(i, 15) * 40;
        ctx.fillStyle = ['#f472b6', '#fde047', '#ffffff', '#c084fc'][Math.floor(hash(i, 16) * 4)];
        ctx.beginPath(); ctx.arc(x, gy - 3, 2.6, 0, PI2); ctx.fill();
      }
    }

    function drawCanopyCeiling() {
      const off = camX * 0.9;
      const sp = 24;
      const start = Math.floor(off / sp) - 1;
      for (let i = start; i < start + Math.ceil(W / sp) + 3; i++) {
        const x = i * sp - off;
        const r = 16 + hash(i, 21) * 10;
        ctx.fillStyle = '#2d6a33';
        ctx.beginPath(); ctx.arc(x, -2 + hash(i, 22) * 6, r, 0, PI2); ctx.fill();
      }
      for (let i = start; i < start + Math.ceil(W / sp) + 3; i++) {
        const x = i * sp - off + 10;
        ctx.fillStyle = '#3f8f45';
        ctx.beginPath(); ctx.arc(x, -6 + hash(i, 23) * 5, 10 + hash(i, 24) * 6, 0, PI2); ctx.fill();
      }
    }

    function drawTrunk(x, y, w, h, seed) {
      if (h <= 0) return;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, '#3b2310');
      g.addColorStop(0.25, '#7c4d25');
      g.addColorStop(0.55, '#9c6635');
      g.addColorStop(0.82, '#5e3819');
      g.addColorStop(1, '#2f1b0c');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      // Organic wavy bark grooves
      ctx.strokeStyle = 'rgba(34, 18, 6, 0.42)';
      ctx.lineWidth = 1.6;
      for (let k = 1; k < 5; k++) {
        const lx = x + (w / 5) * k;
        const wob = (hash(seed + k, 71) - 0.5) * 4;
        ctx.beginPath();
        ctx.moveTo(lx, y);
        ctx.bezierCurveTo(lx + 4 + wob, y + h * 0.32, lx - 4 - wob, y + h * 0.68, lx + wob * 0.5, y + h);
        ctx.stroke();
      }

      // Wood grain knot
      if (h > 48 && hash(seed, 73) > 0.32) {
        const kx = x + w * (0.34 + hash(seed, 74) * 0.32);
        const ky = y + h * (0.35 + hash(seed, 75) * 0.3);
        ctx.strokeStyle = 'rgba(42, 22, 8, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 4.5, 9, 0, 0, PI2);
        ctx.stroke();
      }

      // Subtle bark moss accents along shadowed edge
      if (h > 34) {
        ctx.fillStyle = 'rgba(77, 148, 52, 0.52)';
        const my = y + h * (0.25 + hash(seed, 77) * 0.5);
        ctx.beginPath();
        ctx.ellipse(x + 4, my, 3.2, 8, 0, 0, PI2);
        ctx.fill();
      }
    }

    function drawCarvedRim(x, y, w, isTopEdge) {
      const rimH = 11;
      const ry = isTopEdge ? y - rimH : y;
      const r = 4;

      // Heartwood bevel (cleanly inside trunk bounds [0..gt] or [gb..gy])
      ctx.fillStyle = '#c88d50';
      ctx.beginPath();
      ctx.roundRect(x, ry, w, rimH, r);
      ctx.fill();

      ctx.fillStyle = '#e0ac6e';
      ctx.fillRect(x + 6, ry + (isTopEdge ? 2 : 3), w - 12, rimH - 5);

      ctx.strokeStyle = '#70421c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x, ry, w, rimH, r);
      ctx.stroke();

      // Fine growth-ring curves across the cut heartwood
      ctx.strokeStyle = 'rgba(120, 68, 25, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 9, ry + rimH * 0.5);
      ctx.quadraticCurveTo(x + w * 0.5, ry + (isTopEdge ? rimH * 0.25 : rimH * 0.75), x + w - 9, ry + rimH * 0.5);
      ctx.stroke();
    }

    function drawTrees() {
      const gy = groundY();
      const trunkW = TW - 10; // 54px wide giant wooden trunk
      for (const g of course.gates) {
        const sx = g.x - camX;
        if (sx > W + 90 || sx + TW < -90) continue;
        const gt = gapTop(g);
        const gb = gt + course.gap;
        const tx = sx + 5;

        // Subtle ground shadow beneath the massive roots
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.beginPath();
        ctx.ellipse(sx + TW * 0.5, gy + 3, TW * 0.68, 5, 0, 0, PI2);
        ctx.fill();

        // Single towering giant tree trunk with an opening carved in the middle
        drawTrunk(tx, 0, trunkW, Math.max(0, gt - 9), g.seed);
        if (gt >= 11) drawCarvedRim(tx, gt, trunkW, true);

        drawTrunk(tx, gb + 9, trunkW, Math.max(0, gy - gb - 9), g.seed + 19);
        drawCarvedRim(tx, gb, trunkW, false);

        // Wide sturdy roots gripping the forest floor
        ctx.fillStyle = '#4a2e15';
        ctx.beginPath();
        ctx.moveTo(sx - 8, gy + 1);
        ctx.quadraticCurveTo(tx - 1, gy - 8, tx + 2, gy - 22);
        ctx.lineTo(tx + trunkW - 2, gy - 22);
        ctx.quadraticCurveTo(tx + trunkW + 1, gy - 8, sx + TW + 8, gy + 1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#6f4520';
        ctx.beginPath();
        ctx.moveTo(sx, gy + 1);
        ctx.quadraticCurveTo(tx + 4, gy - 6, tx + 7, gy - 17);
        ctx.lineTo(tx + trunkW - 7, gy - 17);
        ctx.quadraticCurveTo(tx + trunkW - 4, gy - 6, sx + TW, gy + 1);
        ctx.closePath();
        ctx.fill();
      }
    }

    function drawFlag(t) {
      const gy = groundY();
      const fx = course.flagX - camX;
      if (fx < -60 || fx > W + 60) return;
      const poleTop = gy - 120;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(fx, gy + 2, 14, 4, 0, 0, PI2); ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(fx - 3, poleTop, 6, gy - poleTop);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(fx, poleTop, 5, 0, PI2); ctx.fill();

      const col = checkpointReached ? '#22c55e' : '#ef4444';
      const dark = checkpointReached ? '#15803d' : '#b91c1c';
      const fw = 46;
      const fh = 30;
      ctx.beginPath();
      ctx.moveTo(fx + 3, poleTop + 6);
      for (let i = 0; i <= 10; i++) {
        const px = fx + 3 + (fw * i) / 10;
        const py = poleTop + 6 + Math.sin(t * 6 + i * 0.7) * 3 * (i / 10);
        ctx.lineTo(px, py);
      }
      for (let i = 10; i >= 0; i--) {
        const px = fx + 3 + (fw * i) / 10;
        const py = poleTop + 6 + fh + Math.sin(t * 6 + i * 0.7) * 3 * (i / 10);
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      const fg = ctx.createLinearGradient(fx, 0, fx + fw, 0);
      fg.addColorStop(0, dark);
      fg.addColorStop(1, col);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(checkpointReached ? '✓' : '½', fx + 3 + fw / 2, poleTop + 6 + fh / 2 + 5);

      ctx.fillStyle = 'rgba(15,40,20,0.75)';
      ctx.beginPath(); ctx.roundRect(fx - 40, poleTop - 30, 80, 18, 9); ctx.fill();
      ctx.fillStyle = checkpointReached ? '#86efac' : '#fde68a';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText(checkpointReached ? 'نقطة الحفظ ✓' : 'منتصف الطريق', fx, poleTop - 17);
    }

    function drawFinish() {
      const gy = groundY();
      const fx = course.finishX - camX;
      if (fx < -120 || fx > W + 120) return;
      const top = gy - 170;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(fx - 46, top, 9, gy - top);
      ctx.fillRect(fx + 37, top, 9, gy - top);
      const cell = 10;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111827';
          ctx.fillRect(fx - 45 + c * cell, top + r * cell, cell, cell);
        }
      }
      ctx.fillStyle = 'rgba(15,40,20,0.8)';
      ctx.beginPath(); ctx.roundRect(fx - 44, top + 34, 88, 20, 8); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🏁 النهاية', fx, top + 48);
    }

    function drawParticles() {
      for (const p of particles) {
        const a = clamp(p.life / p.max, 0, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.col;
        if (p.type === 'leaf') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.7, 0, 0, PI2); ctx.fill();
          ctx.restore();
        } else if (p.type === 'confetti') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
          ctx.restore();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, PI2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawHudOverlay() {
      // Progress bar (top-left) with checkpoint flag marker
      const barX = 14;
      const barY = 24;
      const barW = Math.max(120, Math.min(260, W - 200));
      const total = Math.max(1, course.finishX - ballX());
      const prog = clamp(camX / total, 0, 1);
      const flagP = clamp((course.flagX - ballX()) / total, 0, 1);
      ctx.fillStyle = 'rgba(15,40,20,0.72)';
      ctx.beginPath(); ctx.roundRect(barX - 6, barY - 10, barW + 12, 20, 10); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(barX, barY - 3, barW, 6);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(barX, barY - 3, barW * prog, 6);
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(checkpointReached ? '🚩' : '🚩', barX + barW * flagP, barY - 5);
      ctx.fillText('🏁', barX + barW, barY - 5);

      // Top-right panel: current stage + coins
      const pw = 150;
      const px = W - pw - 12;
      const py = 12;
      ctx.fillStyle = 'rgba(15,40,20,0.78)';
      ctx.beginPath(); ctx.roundRect(px, py, pw, 28, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(190,242,100,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`المرحلة ${saveData.stage}`, px + pw - 10, py + 18);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`🪙 ${saveData.coins}`, px + 10, py + 18);
    }

    function drawReadyPrompt() {
      const bw = Math.min(330, W - 40);
      const bx = (W - bw) / 2;
      const by = groundY() - 132;
      ctx.fillStyle = 'rgba(15,40,20,0.78)';
      ctx.strokeStyle = 'rgba(190,242,100,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 92, 14); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(checkpointReached ? `🚩 المتابعة من العلم · المرحلة ${saveData.stage}` : `المرحلة ${saveData.stage} · ${course.n} شجرة`, W / 2, by + 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('اضغط باستمرار أو انقر لإبقاء الكرة مرتفعة', W / 2, by + 50);
      ctx.fillStyle = '#bbf7d0';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText('Tap / Click / Space  •  العلم 🚩 في منتصف الطريق يحفظ تقدّمك', W / 2, by + 74);
    }

    function render(now) {
      const t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - 0.5) * 9 * (shake / 0.35), (Math.random() - 0.5) * 9 * (shake / 0.35));

      drawSky(t);
      drawClouds();
      drawHills();
      drawPineLayer(0.28, 46, groundY() - 30, 70, 50, '#6fae86', null, 51);
      drawPineLayer(0.55, 64, groundY() + 2, 110, 70, '#3f8a5c', '#4d9a68', 61);

      // background falling leaves
      for (const lf of bgLeaves) {
        ctx.save();
        ctx.globalAlpha = 0.75;
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.rot);
        ctx.fillStyle = lf.col;
        ctx.beginPath(); ctx.ellipse(0, 0, lf.s * 1.4, lf.s * 0.7, 0, 0, PI2); ctx.fill();
        ctx.restore();
      }

      const inGame = course && state !== 'menu' && state !== 'skins';
      if (inGame) {
        drawFlag(t);
        drawFinish();
        drawTrees(t);
      }
      drawGround();
      drawCanopyCeiling();

      if (inGame) {
        const bx = ballX();
        // ground shadow
        const hgt = clamp((groundY() - ball.y) / groundY(), 0, 1);
        ctx.fillStyle = `rgba(0,0,0,${0.22 * (1 - hgt * 0.7)})`;
        ctx.beginPath(); ctx.ellipse(bx, groundY() + 3, 12 * (1 - hgt * 0.5), 3.5, 0, 0, PI2); ctx.fill();

        const blink = invuln > 0 && Math.floor(invuln * 12) % 2 === 0;
        if (!blink) drawBall(ctx, getSkin(), bx, ball.y, DRAW_R, t, ball.vy, ball.spin);
      }

      drawParticles();

      for (const f of floatTexts) {
        ctx.globalAlpha = clamp(f.life * 1.4, 0, 1);
        ctx.fillStyle = f.col;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 3;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (inGame) {
        drawHudOverlay();
        if (state === 'ready') drawReadyPrompt();
      }
    }

    function loop(now = performance.now()) {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      update(dt);
      render(now);
      animId = requestAnimationFrame(loop);
    }

    // ----------------------------------------------------------------------
    // Overlays: start screen, skins shop, death, stage cleared
    // ----------------------------------------------------------------------
    function makeOverlay(id) {
      clearOverlay();
      const el = document.createElement('div');
      el.id = id;
      el.className = 'ad-rescue-overlay cf-overlay';
      el.style.cssText = 'padding:10px;background:rgba(10,30,16,0.55);backdrop-filter:blur(3px);';
      viewport.appendChild(el);
      overlayEl = el;
      return el;
    }

    function drawPreviewCanvases(root, size) {
      root.querySelectorAll('canvas[data-skin]').forEach(cv => {
        const skin = getSkin(cv.dataset.skin);
        const s = size || Number(cv.dataset.size) || 56;
        cv.width = s * 2;
        cv.height = s * 2;
        const c = cv.getContext('2d');
        c.setTransform(2, 0, 0, 2, 0, 0);
        c.clearRect(0, 0, s, s);
        drawBall(c, skin, s / 2, s / 2, s * 0.3, 0.35, 0, 0.4);
      });
    }

    function showStartScreen() {
      state = 'menu';
      const skin = getSkin();
      const el = makeOverlay('cf-start-overlay');
      el.innerHTML = `
        <div style="position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;" dir="rtl">
          <div id="cf-start-stats" style="position:absolute;top:4px;right:4px;display:flex;flex-direction:column;gap:6px;align-items:stretch;z-index:2;">
            <div style="background:rgba(20,48,26,0.92);border:1px solid rgba(190,242,100,0.5);border-radius:11px;padding:7px 14px;font-size:13px;font-weight:800;color:#fde68a;box-shadow:0 4px 12px rgba(0,0,0,0.3);">
              🌲 المرحلة الحالية: <span id="cf-start-stage">${saveData.stage}</span>
            </div>
            <div style="background:rgba(20,48,26,0.92);border:1px solid rgba(251,191,36,0.55);border-radius:11px;padding:7px 14px;font-size:13px;font-weight:800;color:#fbbf24;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 4px 12px rgba(0,0,0,0.3);">
              <span>🪙</span><span id="cf-start-coins">${saveData.coins}</span>
            </div>
          </div>

          <div id="cf-start-card" style="display:flex;flex-direction:column;align-items:center;gap:14px;width:94%;max-width:440px;max-height:calc(100% - 20px);overflow-y:auto;overflow-x:hidden;padding:24px 24px 22px;border-radius:22px;background:linear-gradient(165deg,rgba(22,58,32,0.94),rgba(48,82,36,0.94));border:2px solid rgba(190,242,100,0.5);box-shadow:0 18px 44px rgba(0,0,0,0.45);margin-top:46px;">
            <canvas data-skin="${skin.id}" data-size="84" style="width:84px;height:84px;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.35));"></canvas>
            <div>
              <h1 style="margin:0;font-size:36px;font-weight:900;letter-spacing:0.5px;background:linear-gradient(135deg,#bef264,#fde047,#fb923c);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">Cyber Flap</h1>
              <div style="margin-top:4px;font-size:13px;color:#d9f99d;font-weight:700;">🌲 مغامرة الغابة · ${skin.nameAr}</div>
            </div>
            <div style="width:100%;font-size:12px;color:#ecfccb;background:rgba(10,30,16,0.45);border:1px solid rgba(190,242,100,0.22);border-radius:12px;padding:8px 10px;line-height:1.7;">
              🚩 علم في منتصف كل مرحلة يحفظ تقدّمك · 🪙 +${COINS_PER_STAGE} عملات لكل مرحلة
            </div>
            <div style="display:flex;gap:10px;width:100%;flex-wrap:wrap;">
              <button type="button" id="cf-start-play" style="flex:1 1 160px;padding:13px 18px;border:none;border-radius:14px;font-size:16px;font-weight:900;color:#3b1d06;background:linear-gradient(135deg,#fde047,#f59e0b);box-shadow:0 6px 18px rgba(245,158,11,0.4);cursor:pointer;">▶ ابدأ اللعب</button>
              <button type="button" id="cf-start-skins" style="flex:1 1 160px;padding:13px 18px;border:1.5px solid rgba(190,242,100,0.6);border-radius:14px;font-size:15px;font-weight:800;color:#f7fee7;background:linear-gradient(135deg,rgba(22,163,74,0.55),rgba(21,128,61,0.7));box-shadow:0 6px 18px rgba(22,163,74,0.3);cursor:pointer;">🎨 تغيير شكل الكرة</button>
            </div>
          </div>
        </div>
      `;
      drawPreviewCanvases(el);
      el.querySelector('#cf-start-play').onclick = () => {
        getAudio();
        playSfx('click');
        startMusic();
        beginNewStage();
      };
      el.querySelector('#cf-start-skins').onclick = () => {
        getAudio();
        playSfx('click');
        showSkinsScreen();
      };
      updateHUD();
    }

    function showSkinsScreen(msg) {
      state = 'skins';
      const el = makeOverlay('cf-skins-overlay');
      el.style.background = 'rgba(10,30,16,0.72)';

      const colorSkins = SKINS.filter(s => s.kind === 'color' && s.price > 0);
      const shapeSkins = SKINS.filter(s => s.kind === 'shape');
      const classic = SKINS[0];

      function card(sk) {
        const owned = saveData.ownedSkins.includes(sk.id);
        const equipped = saveData.skin === sk.id;
        const canAfford = saveData.coins >= sk.price;
        let actions;
        if (owned) {
          actions = `<button type="button" class="cf-equip" data-id="${sk.id}" style="flex:1;padding:6px 6px;border:none;border-radius:8px;font-size:11px;font-weight:800;cursor:${equipped ? 'default' : 'pointer'};background:${equipped ? 'rgba(132,204,22,0.25)' : 'linear-gradient(135deg,#84cc16,#4d7c0f)'};color:${equipped ? '#d9f99d' : '#ffffff'};" ${equipped ? 'disabled' : ''}>${equipped ? '✓ مُختارة' : 'اختيار'}</button>`;
        } else {
          actions = `<button type="button" class="cf-buy" data-id="${sk.id}" style="flex:1;padding:6px 6px;border:none;border-radius:8px;font-size:11px;font-weight:800;background:${canAfford ? 'linear-gradient(135deg,#fbbf24,#d97706)' : '#2f3d2f'};color:${canAfford ? '#3b1d06' : '#94a3b8'};opacity:${canAfford ? '1' : '0.7'};cursor:${canAfford ? 'pointer' : 'not-allowed'};" ${canAfford ? '' : 'disabled'}>شراء ${sk.price} 🪙</button>`;
          if (sk.kind === 'color') {
            actions += `<button type="button" class="cf-ad" data-id="${sk.id}" style="padding:6px 7px;border-radius:8px;font-size:11px;font-weight:800;background:rgba(56,189,248,0.16);color:#7dd3fc;border:1px solid rgba(56,189,248,0.5);cursor:pointer;" title="شاهد إعلاناً لفتح اللون مجاناً">🎬 إعلان</button>`;
          }
        }
        return `
          <div class="cf-skin-card" data-id="${sk.id}" style="display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:12px;border:2px solid ${equipped ? '#a3e635' : owned ? 'rgba(163,230,53,0.4)' : 'rgba(255,255,255,0.12)'};background:${equipped ? 'rgba(132,204,22,0.18)' : 'rgba(15,38,20,0.85)'};">
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="width:46px;height:46px;flex-shrink:0;border-radius:10px;background:radial-gradient(circle at 50% 40%,#bfe8c9,#5fae7a);display:flex;align-items:center;justify-content:center;">
                <canvas data-skin="${sk.id}" data-size="44" style="width:44px;height:44px;"></canvas>
              </div>
              <div style="min-width:0;">
                <div style="font-size:12px;font-weight:800;color:#f7fee7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sk.nameAr}</div>
                <div style="font-size:10px;font-weight:700;color:${owned ? '#86efac' : '#fbbf24'};">${owned ? (equipped ? '✓ مُجهّزة' : 'مملوكة') : (sk.kind === 'color' ? `${sk.price} 🪙 أو إعلان` : `${sk.price} 🪙`)}</div>
              </div>
            </div>
            <div style="display:flex;gap:4px;">${actions}</div>
          </div>
        `;
      }

      el.innerHTML = `
        <div class="ad-rescue-card" style="max-width:780px;width:97%;max-height:95%;overflow-y:auto;overflow-x:hidden;padding:14px 16px;gap:12px;text-align:right;background:linear-gradient(165deg,#16341f,#284d2a);color:#f7fee7;border:2px solid rgba(190,242,100,0.5);" dir="rtl">
          <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px;flex-wrap:wrap;border-bottom:1px solid rgba(190,242,100,0.25);padding-bottom:8px;">
            <button type="button" id="cf-skins-back" style="padding:7px 14px;border-radius:9px;border:1px solid rgba(190,242,100,0.5);background:rgba(132,204,22,0.16);color:#d9f99d;font-size:12px;font-weight:800;cursor:pointer;">→ رجوع</button>
            <div style="font-size:16px;font-weight:900;color:#fde68a;">🎨 أشكال الكرة (15 شكلاً)</div>
            <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(251,191,36,0.16);border:1px solid rgba(251,191,36,0.5);font-size:13px;font-weight:800;color:#fbbf24;">
              <span>🪙</span><span id="cf-skins-coins">${saveData.coins}</span>
            </div>
          </div>
          <div id="cf-skins-msg" style="width:100%;font-size:12px;font-weight:700;color:${msg ? '#7dd3fc' : '#d9f99d'};${msg ? 'padding:6px 10px;border-radius:8px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.4);text-align:center;' : ''}">${msg || 'اختر شكل كرتك المفضّل — الألوان بـ 50 عملة أو مشاهدة إعلان، والأشكال المميزة بـ 100 عملة.'}</div>

          <div style="width:100%;">
            <div style="font-size:13px;font-weight:800;color:#bef264;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <span>🎨 ألوان الكرة (7 ألوان)</span>
              <span style="font-size:11px;color:#a7c4a0;">50 🪙 أو 🎬 إعلان</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;">
              ${card(classic)}
              ${colorSkins.map(card).join('')}
            </div>
          </div>

          <div style="width:100%;">
            <div style="font-size:13px;font-weight:800;color:#fdba74;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <span>✨ أشكال مميزة (8 أشكال)</span>
              <span style="font-size:11px;color:#a7c4a0;">100 🪙 لكل شكل</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;">
              ${shapeSkins.map(card).join('')}
            </div>
          </div>
        </div>
      `;
      drawPreviewCanvases(el);

      el.querySelector('#cf-skins-back').onclick = () => { playSfx('click'); showStartScreen(); };

      el.querySelectorAll('.cf-equip').forEach(btn => {
        btn.onclick = () => {
          saveData.skin = btn.dataset.id;
          persist();
          playSfx('click');
          showSkinsScreen(`تم اختيار ${getSkin().nameAr}!`);
        };
      });

      el.querySelectorAll('.cf-buy').forEach(btn => {
        btn.onclick = () => {
          const sk = getSkin(btn.dataset.id);
          if (!sk || saveData.ownedSkins.includes(sk.id)) return;
          if (saveData.coins < sk.price) {
            playSfx('deny');
            showSkinsScreen('عملاتك غير كافية! اجتز المزيد من المراحل لجمع العملات.');
            return;
          }
          saveData.coins -= sk.price;
          saveData.ownedSkins.push(sk.id);
          saveData.skin = sk.id;
          persist();
          updateHUD();
          playSfx('buy');
          showSkinsScreen(`تم شراء واختيار ${sk.nameAr}!`);
        };
      });

      el.querySelectorAll('.cf-ad').forEach(btn => {
        btn.onclick = () => {
          const sk = getSkin(btn.dataset.id);
          if (!sk || sk.kind !== 'color' || saveData.ownedSkins.includes(sk.id)) return;
          if (window.ArcadeAds && typeof window.ArcadeAds.showRewarded === 'function') {
            window.ArcadeAds.showRewarded({
              gameId: GAME_ID,
              placement: 'flap_color_skin_unlock',
              rewardType: 'skin_unlock',
              amount: 1,
              onReward: () => {
                if (!saveData.ownedSkins.includes(sk.id)) saveData.ownedSkins.push(sk.id);
                saveData.skin = sk.id;
                persist();
                playSfx('buy');
                showSkinsScreen(`تم فتح ${sk.nameAr} بمشاهدة الإعلان!`);
              },
              onUnavailable: () => {
                playSfx('deny');
                showSkinsScreen('الإعلان غير متاح حالياً (بانتظار ربط شبكة الإعلانات).');
              }
            });
          } else {
            showSkinsScreen('الإعلان غير متاح حالياً.');
          }
        };
      });
    }

    function showDeathOverlay() {
      const el = makeOverlay('cf-death-overlay');
      el.style.background = 'rgba(10,30,16,0.45)';
      const fromFlag = checkpointReached;
      el.innerHTML = `
        <div class="game-over-card" dir="rtl" style="background:linear-gradient(165deg,#1d3b24,#33562c);border:2px solid ${fromFlag ? 'rgba(134,239,172,0.6)' : 'rgba(251,146,60,0.6)'};color:#f7fee7;max-width:360px;">
          <h2 class="game-over-title" style="color:#fca5a5;margin-bottom:6px;">💥 اصطدمت بالشجرة!</h2>
          <p style="font-size:13px;font-weight:700;margin:0 0 10px;color:${fromFlag ? '#86efac' : '#fdba74'};">
            ${fromFlag ? '🚩 لقد عبرت العلم — ستكمل من منتصف الطريق' : 'لم تصل إلى العلم بعد — ستعيد المرحلة من البداية'}
          </p>
          <div class="game-over-score-row">
            <div class="go-stat"><span class="stat-lbl">المرحلة</span><span class="stat-num" style="color:#fde68a;">${saveData.stage}</span></div>
            <div class="go-stat"><span class="stat-lbl">النقاط</span><span class="stat-num" style="color:#86efac;">${score}</span></div>
            <div class="go-stat"><span class="stat-lbl">العملات</span><span class="stat-num" style="color:#fbbf24;">${saveData.coins} 🪙</span></div>
          </div>
          <div style="display:flex;gap:8px;width:100%;">
            ${fromFlag
              ? '<button class="stage-btn-primary restart-btn" id="cf-continue-btn" style="flex:1;background:linear-gradient(135deg,#22c55e,#15803d);color:#fff;">🚩 متابعة من العلم</button>'
              : '<button class="stage-btn-primary restart-btn" id="cf-retry-btn" style="flex:1;background:linear-gradient(135deg,#f59e0b,#c2410c);color:#fff;">↻ إعادة المرحلة</button>'}
            <button class="hud-restart-btn" id="cf-death-menu" style="padding:10px 14px;font-size:13px;color:#f7fee7;background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.3);">🏠 القائمة</button>
          </div>
        </div>
      `;
      const primary = el.querySelector('#cf-continue-btn') || el.querySelector('#cf-retry-btn');
      primary.onclick = () => { playSfx('click'); startStage(fromFlag); };
      el.querySelector('#cf-death-menu').onclick = () => { playSfx('click'); showStartScreen(); };
    }

    function showClearedOverlay(clearedStage) {
      if (state !== 'cleared') return;
      const el = makeOverlay('cf-cleared-overlay');
      el.style.background = 'rgba(10,30,16,0.4)';
      const needsAd = saveData.completedStages % AD_EVERY_STAGES === 0;
      el.innerHTML = `
        <div class="game-over-card" dir="rtl" style="background:linear-gradient(165deg,#1d3b24,#33562c);border:2px solid rgba(253,224,71,0.6);color:#f7fee7;max-width:360px;">
          <div class="new-record-tag" style="background:rgba(132,204,22,0.2);color:#d9f99d;">🏁 وصلت لخط النهاية!</div>
          <h2 class="game-over-title" style="color:#bef264;">🎉 اجتزت المرحلة ${clearedStage}!</h2>
          <div class="game-over-score-row">
            <div class="go-stat"><span class="stat-lbl">المكافأة</span><span class="stat-num" style="color:#fde047;">+${COINS_PER_STAGE} 🪙</span></div>
            <div class="go-stat"><span class="stat-lbl">رصيدك</span><span class="stat-num" style="color:#fbbf24;">${saveData.coins} 🪙</span></div>
            <div class="go-stat"><span class="stat-lbl">النقاط</span><span class="stat-num" style="color:#86efac;">${score}</span></div>
          </div>
          <div style="display:flex;gap:8px;width:100%;">
            <button class="stage-btn-primary restart-btn" id="cf-next-btn" style="flex:1;background:linear-gradient(135deg,#fde047,#f59e0b);color:#3b1d06;">المرحلة التالية (${saveData.stage}) ←</button>
            <button class="hud-restart-btn" id="cf-cleared-menu" style="padding:10px 14px;font-size:13px;color:#f7fee7;background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.3);">🏠 القائمة</button>
          </div>
        </div>
      `;
      el.querySelector('#cf-next-btn').onclick = () => {
        playSfx('click');
        const proceed = () => beginNewStage();
        if (needsAd && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
          window.ArcadeAds.showInterstitial({ gameId: GAME_ID, placement: 'flap_every_2_stages', onClose: proceed });
        } else {
          proceed();
        }
      };
      el.querySelector('#cf-cleared-menu').onclick = () => { playSfx('click'); showStartScreen(); };
    }

    // ----------------------------------------------------------------------
    // Input
    // ----------------------------------------------------------------------
    function onPointerDown(e) {
      getAudio();
      if (state === 'ready' || state === 'playing') {
        e.preventDefault();
        flap();
      }
    }
    function triggerPrimaryOverlay() {
      if (state !== 'dead') return false;
      const btn = viewport.querySelector('#cf-continue-btn, #cf-retry-btn');
      if (btn) { btn.click(); return true; }
      return false;
    }
    function onKeyDown(e) {
      const k = e.key;
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
        if (state === 'ready' || state === 'playing') {
          e.preventDefault();
          getAudio();
          flap();
        } else if (state === 'dead') {
          e.preventDefault();
          triggerPrimaryOverlay();
        }
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', resize);
    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => resize());
      ro.observe(viewport);
    }
    const offCfVp = (window.MobileControls && typeof window.MobileControls.onViewportChange === 'function')
      ? window.MobileControls.onViewportChange(resize)
      : null;

    if (menuBtn) menuBtn.onclick = () => { menuBtn.blur(); playSfx('click'); showStartScreen(); };
    if (muteBtn) muteBtn.onclick = () => {
      muteBtn.blur();
      saveData.muted = !saveData.muted;
      persist();
      if (saveData.muted) stopMusic(); else { getAudio(); startMusic(); }
      updateHUD();
    };
    if (retryHudBtn) retryHudBtn.onclick = () => {
      retryHudBtn.blur();
      playSfx('click');
      if (state === 'menu' || state === 'skins') { startMusic(); beginNewStage(); return; }
      checkpointReached = false;
      startStage(false);
    };

    resize();
    showStartScreen();
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey: (key) => {
        const k = String(key || '').toLowerCase();
        if (k === ' ' || k === 'arrowup' || k === 'w' || k === 'a' || k === 'b') {
          if (state === 'ready' || state === 'playing') { getAudio(); flap(); }
          else if (state === 'dead') triggerPrimaryOverlay();
        }
      },
      destroy: () => {
        destroyed = true;
        clearTimeout(clearedTimeout);
        clearTimeout(coinSfxTimeout);
        clearTimeout(fallTimeout);
        cancelAnimationFrame(animId);
        stopMusic();
        if (ro) ro.disconnect();
        if (offCfVp) offCfVp();
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('resize', resize);
        if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
      },
      // exposed for automated verification only
      _debug: {
        getState: () => state,
        getSave: () => JSON.parse(JSON.stringify(saveData)),
        getCourse: () => course,
        isCheckpoint: () => checkpointReached,
        setCam: (x) => { camX = x; },
        forceCrash: () => { if (state === 'ready') state = 'playing'; crash(); },
        flap
      }
    };
  }

  return { create, SKINS };
})();

if (typeof window !== 'undefined') {
  window.CyberFlapGame = CyberFlapGame;
}
