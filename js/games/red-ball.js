/**
 * KOZO - Red Ball Adventure (Sprite-Upgraded 60-Stage 2D Physics Platformer)
 * Features:
 *  - Calibrated lighter-feel physics with slightly slower controllable top rolling speed (300 px/s)
 *  - 3 Worlds x 20 Stages = 60 playable stages (ALL unlocked from the start)
 *  - 10 Ball Colors & Shapes unlocked strictly by clearing stages (NO coin purchases)
 *  - Real Sprite Pack integration (`window.REDBALL_SPRITES`) across 4 biomes (Meadow, Jungle, Ice, Castle)
 */

const RedBallGame = (function () {
  'use strict';

  const STORAGE_KEY = 'arcadenexus_redball_save';
  const TILE_SIZE = 44;
  const AUTO_AD_INTERVAL_SEC = 180; // Automatic interstitial ad every 3 minutes of active play

  // ==========================================================================
  // Configurable Physics, Speed & Feel Constants
  // ==========================================================================
  const PHYSICS = {
    FIXED_DT: 1 / 120,      // 120Hz physics sub-stepping prevents tunneling
    MAX_FRAME_DT: 0.05,     // Clamp delta time against lag/tab stalls
    RADIUS: 20,             // Player ball radius (px)
    GRAVITY: 1740,          // Crisp downward acceleration (px/s^2)
    FALL_GRAVITY_MULT: 1.22,// Slightly firmer descent for clean landings
    APEX_GRAVITY_MULT: 0.72,// Gentle apex float at jump peak
    ACCEL_GROUND: 2900,     // Snappy start-roll response
    ACCEL_AIR: 2300,        // Responsive mid-air steering
    TURN_ACCEL_MULT: 2.5,   // Fast reversal braking when switching direction
    FRICTION_GROUND: 15.0,  // Clean braking when releasing movement
    FRICTION_AIR: 2.0,      // Light air drag
    MAX_SPEED: 300,         // Calibrated comfortable top speed (px/s)
    MAX_FALL_SPEED: 860,    // Bounded terminal velocity
    JUMP_FORCE: 645,        // Agile jump force (apex ~120px)
    JUMP_CUT: 0.45,         // Variable jump height cut when releasing early
    COYOTE_TIME: 0.13,      // Grace jump window after rolling off edge (130ms)
    JUMP_BUFFER: 0.15,      // Early jump buffer before touching ground (150ms)
    STOMP_BOUNCE: 0.85      // Upward bounce multiplier after defeating an enemy
  };

  // ==========================================================================
  // 10 Ball Colors & Shapes — Unlocked ONLY by Clearing Stages (Not Coins)
  // ==========================================================================
  const BALL_SKINS = [
    { id: 'red',      name: 'الكرة الحمراء',     reqStages: 0,  core: '#FF7043', mid: '#F94A1E', shadow: '#B91C1C', stroke: '#7C2D12', pattern: 'gloss' },
    { id: 'orange',   name: 'البرتقالي اللامع', reqStages: 1,  core: '#FDBA74', mid: '#F97316', shadow: '#C2410C', stroke: '#7C2D12', pattern: 'stripe' },
    { id: 'emerald',  name: 'الأخضر الزمردي',    reqStages: 3,  core: '#6EE7B7', mid: '#10B981', shadow: '#047857', stroke: '#064E3B', pattern: 'gloss' },
    { id: 'cobalt',   name: 'الأزرق الكهربائي', reqStages: 5,  core: '#7DD3FC', mid: '#0284C7', shadow: '#1E3A8A', stroke: '#0F172A', pattern: 'stripe' },
    { id: 'gold',     name: 'النجمة الذهبية',    reqStages: 8,  core: '#FEF08A', mid: '#F59E0B', shadow: '#B45309', stroke: '#78350F', pattern: 'star' },
    { id: 'violet',   name: 'البنفسجي الملكي',   reqStages: 12, core: '#DDD6FE', mid: '#8B5CF6', shadow: '#5B21B6', stroke: '#2E1065', pattern: 'gloss' },
    { id: 'ninja',    name: 'النينجا الداكن',    reqStages: 18, core: '#64748B', mid: '#334155', shadow: '#0F172A', stroke: '#020617', pattern: 'ninja' },
    { id: 'frost',    name: 'الكرة الجليدية',    reqStages: 25, core: '#E0F2FE', mid: '#38BDF8', shadow: '#0369A1', stroke: '#0C4A6E', pattern: 'frost' },
    { id: 'flame',    name: 'كرة اللهب',         reqStages: 35, core: '#FEF08A', mid: '#EF4444', shadow: '#991B1B', stroke: '#450A0A', pattern: 'flame' },
    { id: 'champion', name: 'بطل المراحل',       reqStages: 45, core: '#FDE047', mid: '#EC4899', shadow: '#7C3AED', stroke: '#3B0764', pattern: 'crown' }
  ];

  // ==========================================================================
  // 3 Worlds Definition (20 Stages Each = 60 Total Open Stages)
  // ==========================================================================
  const WORLDS_META = [
    {
      id: 1,
      title: 'المستوى الأول: المروج الخضراء',
      shortTitle: 'المروج (1–20)',
      badge: '🌿',
      skyTop: '#7DD3FC',
      skyMid: '#CFEFFF',
      skyHor: '#FFF7ED',
      bgFar: 'bg_mountains_day',
      bgNear: 'bg_hills_day',
      biome: 'grass',
      accent: '#22C55E'
    },
    {
      id: 2,
      title: 'المستوى الثاني: أدغال المغامرة',
      shortTitle: 'الأدغال (1–20)',
      badge: '🌴',
      skyTop: '#38BDF8',
      skyMid: '#BAE6FD',
      skyHor: '#DCFCE7',
      bgFar: 'bg_forest_top',
      bgNear: 'bg_forest_mid',
      biome: 'jungle',
      accent: '#10B981'
    },
    {
      id: 3,
      title: 'المستوى الثالث: القمم والحصون',
      shortTitle: 'الحصون (1–20)',
      badge: '❄️',
      skyTop: '#1E293B',
      skyMid: '#334155',
      skyHor: '#64748B',
      bgFar: 'bg_mountains_night',
      bgNear: 'bg_hills_night',
      biome: 'ice', // Stages 11-20 automatically switch to Castle!
      accent: '#6366F1'
    }
  ];

  // Seeded PRNG for deterministic handcrafted-quality 60 stages
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Builds 60 distinct, guaranteed-beatable stages across 3 Worlds (20 stages each).
   * Jump kinematics at MAX_SPEED=300, JUMP_FORCE=645, GRAVITY=1740:
   *  - Max apex height ~120px; flat jump reach ~215px
   *  - All gaps stay <= 125px and unassisted cliffs <= 72px (115px cliffs ALWAYS include a 48px crate)
   */
  function generateAll60Stages() {
    const stages = [];
    for (let wIdx = 0; wIdx < 3; wIdx++) {
      const world = WORLDS_META[wIdx];
      for (let sIdx = 0; sIdx < 20; sIdx++) {
        const stageNum = sIdx + 1;
        const globalIdx = wIdx * 20 + sIdx;
        const rng = mulberry32((wIdx + 1) * 9973 + stageNum * 131);

        const isCastle = (wIdx === 2 && stageNum > 10);
        const biome = isCastle ? 'castle' : world.biome;
        const enemyPool = wIdx === 0
          ? ['brick']
          : (wIdx === 1 ? ['crab', 'brick'] : (isCastle ? ['imp', 'brick'] : ['ghost', 'crab']));

        const platforms = [];
        const seesaws = [];
        const movingPlatforms = [];
        const crates = [];
        const spikes = [];
        const enemies = [];
        const stars = [];
        const decors = [];

        // Opening safe runway
        let curX = 0;
        let curY = 452;
        const startW = 460;
        platforms.push({ x: curX, y: curY, w: startW, h: 200 });
        stars.push({ x: 250, y: curY - 42 });
        decors.push({ x: 64, y: curY, kind: 'fence' }, { x: 340, y: curY, kind: 'flower1' });
        curX += startW;

        const numChunks = 3 + Math.min(4, Math.floor((stageNum - 1) / 4) + wIdx);
        let checkpoint = null;
        const midChunk = Math.floor(numChunks / 2);

        for (let c = 0; c < numChunks; c++) {
          const difficulty = (wIdx * 0.35) + (stageNum / 20);
          // Pick chunk archetype suited to World & Stage progression
          const options = ['step_meadow'];
          if (stageNum >= 2 || wIdx >= 1) options.push('seesaw_bridge');
          if (stageNum >= 2 || wIdx >= 1) options.push('crate_cliff');
          if (stageNum >= 3 || wIdx >= 1) options.push('enemy_patrol');
          if (stageNum >= 4 || wIdx >= 1) options.push('moving_lift');
          if (stageNum >= 5 || wIdx >= 2) options.push('spike_plateau');
          if (difficulty >= 0.8) options.push('enemy_patrol', 'moving_lift', 'crate_cliff');

          // Ensure early iconic moments match progression cleanly
          let kind = options[Math.floor(rng() * options.length)];
          if (wIdx === 0 && stageNum === 1 && c === 0) kind = 'step_meadow';
          if (wIdx === 0 && stageNum === 1 && c === 1) kind = 'seesaw_bridge';
          if (wIdx === 0 && stageNum === 2 && c === 0) kind = 'crate_cliff';
          if (wIdx === 0 && stageNum === 3 && c === 0) kind = 'enemy_patrol';

          if (kind === 'step_meadow') {
            const gap = 82 + Math.floor(rng() * 34); // <= 116px
            const deltaY = Math.floor((rng() - 0.52) * 86); // -44..+42px
            curX += gap;
            curY = Math.max(305, Math.min(470, curY + deltaY));
            const pw = 300 + Math.floor(rng() * 140);
            platforms.push({ x: curX, y: curY, w: pw, h: 260 });
            // Optional elevated bonus shelf
            if (pw >= 340 && rng() > 0.35) {
              platforms.push({ x: curX + 90, y: curY - 76, w: 145, h: 28 });
              stars.push({ x: curX + 162, y: curY - 116 });
            } else {
              stars.push({ x: curX + pw * 0.5, y: curY - 46 });
            }
            decors.push({ x: curX + 35, y: curY, kind: 'bush' });
            curX += pw;
          } else if (kind === 'seesaw_bridge') {
            const gap1 = 64;
            const sw = 196;
            const seeY = Math.min(460, curY + 8);
            const seeCenter = curX + gap1 + sw * 0.5;
            seesaws.push({ x: seeCenter, y: seeY, w: sw, h: 14, maxAngle: 0.24 });
            stars.push({ x: seeCenter, y: seeY - 56 });
            curX += gap1 + sw + 64;
            curY = seeY;
            const landW = 290;
            platforms.push({ x: curX, y: curY, w: landW, h: 260 });
            decors.push({ x: curX + 45, y: curY, kind: 'flower2' });
            curX += landW;
          } else if (kind === 'crate_cliff') {
            // Lower approach with crate -> 115px high cliff
            const appW = 340;
            platforms.push({ x: curX + 75, y: curY, w: appW, h: 260 });
            crates.push({ x: curX + 165, y: curY - 48, w: 46, h: 46 });
            stars.push({ x: curX + 210, y: curY - 90 });
            curX += 75 + appW;
            const cliffY = Math.max(270, curY - 114);
            const topW = 280;
            platforms.push({ x: curX, y: cliffY, w: topW, h: 380 });
            stars.push({ x: curX + 130, y: cliffY - 44 });
            curY = cliffY;
            curX += topW;
          } else if (kind === 'enemy_patrol') {
            const gap = 86 + Math.floor(rng() * 28);
            curX += gap;
            curY = Math.max(310, Math.min(465, curY + Math.floor((rng() - 0.5) * 60)));
            const pw = 390 + Math.floor(rng() * 90);
            platforms.push({ x: curX, y: curY, w: pw, h: 260 });
            const eKind = enemyPool[Math.floor(rng() * enemyPool.length)];
            const eSpeed = 76 + wIdx * 14 + Math.min(34, stageNum * 1.4);
            enemies.push({
              kind: eKind,
              x: curX + pw * 0.5 - 20,
              y: curY - 40,
              w: 40,
              h: 40,
              minX: curX + 34,
              maxX: curX + pw - 74,
              speed: eSpeed,
              dir: rng() > 0.5 ? 1 : -1
            });
            stars.push({ x: curX + pw * 0.5, y: curY - 82 });
            decors.push({ x: curX + pw - 68, y: curY, kind: 'fence' });
            curX += pw;
          } else if (kind === 'moving_lift') {
            const vertical = rng() > 0.55;
            if (vertical) {
              const mw = 122;
              const gapL = 72;
              const baseY = Math.max(320, curY - 35);
              movingPlatforms.push({ x: curX + gapL, y: baseY, w: mw, h: 24, axis: 'y', range: 68, speed: 1.45 + wIdx * 0.15, phase: 0 });
              stars.push({ x: curX + gapL + mw * 0.5, y: baseY - 96 });
              curX += gapL + mw + 76;
              curY = Math.max(280, baseY - 52);
              const landW = 280;
              platforms.push({ x: curX, y: curY, w: landW, h: 360 });
              curX += landW;
            } else {
              const mw = 126;
              const range = 92;
              const baseX = curX + 22 + range;
              const mpY = Math.max(300, Math.min(460, curY - 10));
              movingPlatforms.push({ x: baseX, y: mpY, w: mw, h: 24, axis: 'x', range, speed: 1.35 + wIdx * 0.14, phase: 0.4 });
              stars.push({ x: baseX + mw * 0.5, y: mpY - 52 });
              curX += 22 + range * 2 + mw + 24;
              curY = mpY;
              const landW = 290;
              platforms.push({ x: curX, y: curY, w: landW, h: 300 });
              curX += landW;
            }
          } else if (kind === 'spike_plateau') {
            const gap = 82;
            curX += gap;
            curY = Math.max(320, Math.min(460, curY + Math.floor((rng() - 0.5) * 50)));
            const pw = 420;
            platforms.push({ x: curX, y: curY, w: pw, h: 280 });
            const spW = 44;
            const spX = curX + pw * 0.5 - spW * 0.5;
            spikes.push({ x: spX, y: curY, w: spW });
            stars.push({ x: spX + spW * 0.5, y: curY - 76 });
            decors.push({ x: curX + 38, y: curY, kind: 'bush' });
            curX += pw;
          }

          if (!checkpoint && stageNum >= 3 && c === midChunk) {
            checkpoint = { x: curX - 90, y: curY - 20 };
          }
        }

        // Finale Goal Platform
        curX += 84;
        const finW = 420;
        platforms.push({ x: curX, y: curY, w: finW, h: 320 });
        stars.push({ x: curX + 120, y: curY - 46 });
        decors.push({ x: curX + 44, y: curY, kind: 'flower1' }, { x: curX + 310, y: curY, kind: 'tree' });

        stages.push({
          globalIdx,
          worldIdx: wIdx,
          worldId: world.id,
          stageNum,
          key: `${wIdx + 1}-${stageNum}`,
          name: `${world.badge} W${wIdx + 1} · Stage ${stageNum}`,
          biome,
          bgFar: isCastle ? 'bg_castle' : world.bgFar,
          bgNear: isCastle ? 'bg_hills_night' : world.bgNear,
          skyTop: isCastle ? '#1E1B4B' : world.skyTop,
          skyMid: isCastle ? '#312E81' : world.skyMid,
          skyHor: isCastle ? '#4338CA' : world.skyHor,
          worldWidth: curX + finW,
          voidY: 670,
          spawn: { x: 95, y: 400 },
          checkpoint,
          goal: { x: curX + finW - 135, y: curY - 40 },
          platforms,
          seesaws,
          movingPlatforms,
          crates,
          spikes,
          enemies,
          stars,
          decors
        });
      }
    }
    return stages;
  }

  const ALL_STAGES = generateAll60Stages();

  // ==========================================================================
  // Sprite Loader (Zero External Network Requests — Uses Offline Sprite Pack)
  // ==========================================================================
  function createSpriteCache() {
    const cache = {};
    const pack = (typeof window !== 'undefined' && window.REDBALL_SPRITES) ? window.REDBALL_SPRITES : {};
    for (const [k, uri] of Object.entries(pack)) {
      const img = new Image();
      img.src = uri;
      cache[k] = img;
    }
    return cache;
  }

  function isSpriteReady(img) {
    return !!(img && img.complete && img.naturalWidth > 0);
  }

  // ==========================================================================
  // Persistence Helper (Milestone Skins Unlocked by Progress, Not Money)
  // ==========================================================================
  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const clearedMap = (raw.clearedMap && typeof raw.clearedMap === 'object') ? raw.clearedMap : {};
        return {
          selectedSkin: BALL_SKINS.some(s => s.id === raw.selectedSkin) ? raw.selectedSkin : 'red',
          lastWorldIdx: Math.max(0, Math.min(2, Number(raw.lastWorldIdx) || 0)),
          clearedMap,
          coins: Math.max(0, Number(raw.coins) || 0),
          highScore: Math.max(0, Number(raw.highScore) || 0),
          adPlaySeconds: Math.max(0, Number(raw.adPlaySeconds) || 0),
          muted: !!raw.muted
        };
      }
    } catch (_) {}
    return {
      selectedSkin: 'red',
      lastWorldIdx: 0,
      clearedMap: {},
      coins: 0,
      highScore: 0,
      adPlaySeconds: 0,
      muted: false
    };
  }

  function writeSave(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function getClearedCount(save) {
    return Object.keys(save.clearedMap || {}).length;
  }

  function getSkinDef(id) {
    return BALL_SKINS.find(s => s.id === id) || BALL_SKINS[0];
  }

  // ==========================================================================
  // Procedural Web Audio API Sound Effects
  // ==========================================================================
  function createSoundEngine(isMutedFn) {
    let ctx = null;
    let lastPushSoundAt = 0;

    function unlock() {
      if (isMutedFn()) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function play(kind) {
      if (isMutedFn()) return;
      const ac = unlock();
      if (!ac || ac.state !== 'running') return;
      const now = ac.currentTime;

      if (kind === 'jump') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.12);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (kind === 'stomp') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(510, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (kind === 'star') {
        [659.25, 987.77, 1318.5].forEach((freq, idx) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          const t0 = now + idx * 0.045;
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime(0.12, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
          osc.connect(gain).connect(ac.destination);
          osc.start(t0);
          osc.stop(t0 + 0.17);
        });
      } else if (kind === 'push') {
        const ms = performance.now();
        if (ms - lastPushSoundAt < 180) return;
        lastPushSoundAt = ms;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.07);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (kind === 'hurt') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.24);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (kind === 'checkpoint') {
        [523.25, 783.99].forEach((f, i) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + i * 0.07);
          g.gain.setValueAtTime(0.13, now + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.18);
          osc.connect(g).connect(ac.destination);
          osc.start(now + i * 0.07);
          osc.stop(now + i * 0.07 + 0.19);
        });
      } else if (kind === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          const t0 = now + i * 0.08;
          osc.frequency.setValueAtTime(f, t0);
          gain.gain.setValueAtTime(0.16, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
          osc.connect(gain).connect(ac.destination);
          osc.start(t0);
          osc.stop(t0 + 0.36);
        });
      }
    }

    function destroy() {
      if (ctx && typeof ctx.close === 'function') {
        ctx.close().catch(() => {});
        ctx = null;
      }
    }

    return { unlock, play, destroy };
  }

  // ==========================================================================
  // Reusable Ball Renderer (Shared Between Live Gameplay & Ball Color Selector)
  // ==========================================================================
  function renderBallGraphic(targetCtx, skin, r, angle, lookDir, vx, vy, blinkClosed, scaleX = 1, scaleY = 1) {
    targetCtx.save();
    targetCtx.scale(scaleX, scaleY);
    targetCtx.rotate(angle);

    // Glossy radial sphere gradient
    const grad = targetCtx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.14, 0, 0, r);
    grad.addColorStop(0, skin.core);
    grad.addColorStop(0.62, skin.mid);
    grad.addColorStop(1, skin.shadow);

    targetCtx.beginPath();
    targetCtx.arc(0, 0, r, 0, Math.PI * 2);
    targetCtx.fillStyle = grad;
    targetCtx.fill();

    // Skin patterns rotating realistically with the ball
    if (skin.pattern === 'stripe') {
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
      targetCtx.clip();
      targetCtx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      targetCtx.fillRect(-r, -4, r * 2, 8);
      targetCtx.restore();
    } else if (skin.pattern === 'star') {
      targetCtx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      targetCtx.beginPath();
      targetCtx.arc(0, -r * 0.56, r * 0.22, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (skin.pattern === 'ninja') {
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
      targetCtx.clip();
      targetCtx.fillStyle = '#EF4444';
      targetCtx.fillRect(-r, -r * 0.55, r * 2, r * 0.32);
      targetCtx.restore();
    } else if (skin.pattern === 'frost') {
      targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      targetCtx.lineWidth = 1.6;
      targetCtx.beginPath();
      targetCtx.moveTo(-r * 0.45, -r * 0.45);
      targetCtx.lineTo(-r * 0.15, -r * 0.15);
      targetCtx.moveTo(r * 0.45, -r * 0.45);
      targetCtx.lineTo(r * 0.15, -r * 0.15);
      targetCtx.stroke();
    } else if (skin.pattern === 'flame') {
      targetCtx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      targetCtx.lineWidth = 2.8;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r - 2.2, 0, Math.PI * 2);
      targetCtx.stroke();
    } else if (skin.pattern === 'crown') {
      targetCtx.fillStyle = '#FACC15';
      targetCtx.strokeStyle = '#92400E';
      targetCtx.lineWidth = 1.2;
      targetCtx.beginPath();
      targetCtx.moveTo(-8, -r + 3);
      targetCtx.lineTo(-10, -r - 6);
      targetCtx.lineTo(-3, -r - 1);
      targetCtx.lineTo(0, -r - 8);
      targetCtx.lineTo(3, -r - 1);
      targetCtx.lineTo(10, -r - 6);
      targetCtx.lineTo(8, -r + 3);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();
    }

    targetCtx.lineWidth = 2.5;
    targetCtx.strokeStyle = skin.stroke;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, r, 0, Math.PI * 2);
    targetCtx.stroke();

    // Specular glossy highlight
    targetCtx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    targetCtx.beginPath();
    targetCtx.ellipse(-r * 0.34, -r * 0.36, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
    targetCtx.fill();

    // Expressive cartoon face
    const lookX = lookDir * (r * 0.12);
    const eyeY = -r * 0.14;
    const eyeR = r * 0.21;

    if (blinkClosed) {
      targetCtx.strokeStyle = '#FFFFFF';
      targetCtx.lineWidth = 2.2;
      targetCtx.beginPath();
      targetCtx.moveTo(-r * 0.4 + lookX, eyeY);
      targetCtx.lineTo(-r * 0.1 + lookX, eyeY);
      targetCtx.moveTo(r * 0.1 + lookX, eyeY);
      targetCtx.lineTo(r * 0.4 + lookX, eyeY);
      targetCtx.stroke();
    } else {
      targetCtx.fillStyle = '#FFFFFF';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.25 + lookX, eyeY, eyeR, 0, Math.PI * 2);
      targetCtx.arc(r * 0.25 + lookX, eyeY, eyeR, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = skin.stroke;
      targetCtx.lineWidth = 1.2;
      targetCtx.stroke();

      const pxShift = Math.max(-1.6, Math.min(1.6, vx * 0.006)) + lookDir * 0.8;
      const pyShift = Math.max(-1.2, Math.min(1.2, vy * 0.002));
      targetCtx.fillStyle = '#1E293B';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.25 + lookX + pxShift, eyeY + pyShift, r * 0.10, 0, Math.PI * 2);
      targetCtx.arc(r * 0.25 + lookX + pxShift, eyeY + pyShift, r * 0.10, 0, Math.PI * 2);
      targetCtx.fill();
    }

    targetCtx.strokeStyle = skin.stroke;
    targetCtx.lineWidth = 2.0;
    targetCtx.lineCap = 'round';
    targetCtx.beginPath();
    if (vy < -140) {
      targetCtx.fillStyle = skin.stroke;
      targetCtx.arc(lookX, r * 0.32, r * 0.16, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (vy > 260) {
      targetCtx.fillStyle = skin.stroke;
      targetCtx.ellipse(lookX, r * 0.35, r * 0.21, r * 0.15, 0, 0, Math.PI * 2);
      targetCtx.fill();
    } else {
      targetCtx.arc(lookX, r * 0.2, r * 0.3, 0.18 * Math.PI, 0.82 * Math.PI);
      targetCtx.stroke();
    }

    targetCtx.restore();
  }

  // ==========================================================================
  // Game Instance Factory
  // ==========================================================================
  function create(container) {
    const gameId = 'red-ball';
    const save = loadSave();
    const sprites = createSpriteCache();

    container.innerHTML = `
      <div class="active-game-container rb-root" style="position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(180deg,#fff7ed 0%,#ffedd5 100%);font-family:var(--font-sans,system-ui,-apple-system,sans-serif);">
        <style>
          .rb-root button { font-family: inherit; }
          .rb-hud {
            position: absolute; top: 10px; left: 12px; right: 12px; z-index: 8;
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
            pointer-events: none; flex-wrap: wrap;
          }
          .rb-hud-group { display: flex; align-items: center; gap: 6px; pointer-events: auto; }
          .rb-pill {
            display: inline-flex; align-items: center; gap: 6px;
            padding: 6px 12px; border-radius: 999px;
            background: rgba(255, 255, 255, 0.93);
            border: 1.5px solid rgba(249, 115, 22, 0.32);
            box-shadow: 0 4px 12px rgba(234, 88, 12, 0.14);
            color: #431407; font-size: 13px; font-weight: 800;
            user-select: none;
          }
          .rb-icon-btn {
            display: inline-flex; align-items: center; justify-content: center;
            height: 34px; min-width: 34px; padding: 0 11px; border-radius: 999px;
            background: rgba(255, 255, 255, 0.95);
            border: 1.5px solid rgba(249, 115, 22, 0.35);
            color: #9a3412; font-size: 13px; font-weight: 800; cursor: pointer;
            box-shadow: 0 4px 12px rgba(234, 88, 12, 0.14);
            transition: transform 0.12s ease, background 0.15s ease;
          }
          .rb-icon-btn:hover { background: #fff7ed; transform: translateY(-1px); }
          .rb-overlay {
            position: absolute; inset: 0; z-index: 20;
            background: linear-gradient(155deg, rgba(255, 247, 237, 0.9), rgba(255, 237, 213, 0.94));
            display: flex; align-items: center; justify-content: center; padding: 12px;
          }
          .rb-card {
            width: 100%; max-width: 500px; max-height: 100%; overflow-y: auto;
            border-radius: 22px;
            background: linear-gradient(180deg, #ffffff 0%, #fff7ed 100%);
            border: 2px solid rgba(249, 115, 22, 0.38);
            box-shadow: 0 20px 50px rgba(154, 52, 18, 0.22);
            padding: 18px 22px; text-align: center; color: #431407;
            display: flex; flex-direction: column; align-items: center; gap: 12px;
          }
          .rb-title {
            margin: 0; font-size: 27px; font-weight: 900; letter-spacing: -0.5px;
            background: linear-gradient(135deg, #ef4444, #f97316);
            -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          }
          .rb-sub { margin: 0; font-size: 13px; font-weight: 600; color: #9a3412; }
          .rb-btn-row { display: flex; gap: 10px; width: 100%; flex-wrap: wrap; }
          .rb-btn-primary {
            flex: 1 1 auto; padding: 12px 18px; border-radius: 14px; border: none; cursor: pointer;
            background: linear-gradient(135deg, #f97316, #ea580c);
            color: #ffffff; font-size: 15px; font-weight: 900;
            box-shadow: 0 8px 18px rgba(234, 88, 12, 0.32);
            transition: transform 0.12s ease;
          }
          .rb-btn-primary:hover { transform: translateY(-1px); }
          .rb-btn-secondary {
            flex: 1 1 auto; padding: 11px 16px; border-radius: 14px; cursor: pointer;
            background: #ffffff; border: 2px solid rgba(249, 115, 22, 0.45);
            color: #c2410c; font-size: 14px; font-weight: 800;
          }
          .rb-card > .rb-btn-primary,
          .rb-card > .rb-btn-secondary,
          .rb-btn-row[style*="column"] > .rb-btn-primary,
          .rb-btn-row[style*="column"] > .rb-btn-secondary {
            flex: 0 0 auto;
            width: 100%;
          }
          .rb-world-tabs {
            display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 6px; width: 100%;
          }
          .rb-world-tab {
            padding: 8px 6px; border-radius: 12px; cursor: pointer;
            background: #ffffff; border: 1.5px solid rgba(249, 115, 22, 0.28);
            color: #9a3412; font-size: 12px; font-weight: 800;
            display: flex; flex-direction: column; align-items: center; gap: 2px;
            transition: all 0.15s ease;
          }
          .rb-world-tab.active {
            background: linear-gradient(135deg, #f97316, #ea580c);
            color: #ffffff; border-color: #ea580c;
            box-shadow: 0 4px 12px rgba(234, 88, 12, 0.28);
          }
          .rb-stage-grid {
            display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 7px; width: 100%;
          }
          .rb-stage-btn {
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            gap: 2px; padding: 8px 4px; border-radius: 12px; cursor: pointer;
            border: 1.5px solid rgba(249, 115, 22, 0.35);
            background: #ffffff; color: #7c2d12; font-weight: 900; font-size: 14px;
            position: relative; transition: transform 0.1s ease, border-color 0.15s ease;
          }
          .rb-stage-btn:hover { transform: translateY(-2px); border-color: #ea580c; background: #fff7ed; }
          .rb-stage-btn.cleared { border-color: #22c55e; background: #f0fdf4; color: #166534; }
          .rb-skins-grid {
            display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 6px; width: 100%; max-height: 365px; overflow-y: auto; padding: 2px;
          }
          .rb-skin-card {
            display: flex; align-items: center; gap: 8px; padding: 6px 9px;
            border-radius: 13px; background: #ffffff; text-align: right;
            border: 2px solid rgba(249, 115, 22, 0.25); cursor: pointer;
          }
          .rb-skin-card.selected { border-color: #ea580c; background: #fff7ed; box-shadow: 0 4px 12px rgba(234, 88, 12, 0.18); }
          .rb-skin-card.locked { opacity: 0.65; cursor: not-allowed; background: #f8fafc; }
          .rb-touch-controls {
            position: absolute; left: max(14px, env(safe-area-inset-left)); right: max(14px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); z-index: 9;
            display: none; align-items: flex-end; justify-content: space-between;
            pointer-events: none;
          }
          .rb-touch-controls.visible { display: flex; }
          .rb-touch-group { display: flex; gap: 10px; pointer-events: auto; }
          .rb-touch-btn {
            width: 56px; height: 56px; border-radius: 50%;
            background: rgba(255, 255, 255, 0.62);
            border: 2px solid rgba(249, 115, 22, 0.68);
            box-shadow: 0 6px 16px rgba(124, 45, 18, 0.22);
            color: #9a3412; font-size: 20px; font-weight: 900;
            display: flex; align-items: center; justify-content: center;
            touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
          }
          .rb-touch-btn.pressed { background: rgba(249, 115, 22, 0.85); color: #ffffff; transform: scale(0.94); }
          .rb-touch-jump { width: 66px; height: 66px; font-size: 14px; }
          @media (max-width: 640px) {
            .rb-pill { padding: 5px 9px; font-size: 11.5px; }
            .rb-icon-btn { height: 30px; min-width: 30px; padding: 0 8px; font-size: 12px; }
            .rb-stage-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
            .rb-skins-grid { grid-template-columns: 1fr; }
            .rb-touch-btn { width: 52px; height: 52px; font-size: 18px; }
            .rb-touch-jump { width: 60px; height: 60px; font-size: 13px; }
          }
        </style>

        <canvas id="rb-canvas" style="display:block;width:100%;height:100%;touch-action:none;"></canvas>

        <div class="rb-hud" id="rb-hud" style="display:none;">
          <div class="rb-hud-group">
            <div class="rb-pill" id="rb-hearts-pill">❤️❤️❤️</div>
            <div class="rb-pill" id="rb-stars-pill">⭐ 0 / 5</div>
            <div class="rb-pill" id="rb-lvl-pill">W1 · 1/20</div>
            <div class="rb-pill" id="rb-coins-pill">🪙 ${save.coins}</div>
          </div>
          <div class="rb-hud-group">
            <button type="button" class="rb-icon-btn" id="rb-mute-btn" title="Mute / Unmute">${save.muted ? '🔇' : '🔊'}</button>
            <button type="button" class="rb-icon-btn" id="rb-pause-btn" title="Pause">⏸</button>
            <button type="button" class="rb-icon-btn" id="rb-restart-btn" title="Restart">↻</button>
            <button type="button" class="rb-icon-btn" id="rb-home-btn" title="Menu">🏠</button>
          </div>
        </div>

        <div class="rb-touch-controls" id="rb-touch-controls">
          <div class="rb-touch-group">
            <button type="button" class="rb-touch-btn" id="rb-btn-left" aria-label="Move Left">◀</button>
            <button type="button" class="rb-touch-btn" id="rb-btn-right" aria-label="Move Right">▶</button>
          </div>
          <div class="rb-touch-group">
            <button type="button" class="rb-touch-btn rb-touch-jump" id="rb-btn-jump" aria-label="Jump">JUMP</button>
          </div>
        </div>

        <div class="rb-overlay" id="rb-overlay"></div>
      </div>
    `;

    const rootEl = container.querySelector('.rb-root');
    const canvas = container.querySelector('#rb-canvas');
    const ctx = canvas.getContext('2d');
    const hudEl = container.querySelector('#rb-hud');
    const heartsEl = container.querySelector('#rb-hearts-pill');
    const starsEl = container.querySelector('#rb-stars-pill');
    const lvlEl = container.querySelector('#rb-lvl-pill');
    const coinsEl = container.querySelector('#rb-coins-pill');
    const muteBtn = container.querySelector('#rb-mute-btn');
    const pauseBtn = container.querySelector('#rb-pause-btn');
    const restartBtn = container.querySelector('#rb-restart-btn');
    const homeBtn = container.querySelector('#rb-home-btn');
    const touchBar = container.querySelector('#rb-touch-controls');
    const btnLeft = container.querySelector('#rb-btn-left');
    const btnRight = container.querySelector('#rb-btn-right');
    const btnJump = container.querySelector('#rb-btn-jump');
    const overlayEl = container.querySelector('#rb-overlay');

    const sound = createSoundEngine(() => save.muted);

    // Pre-rendered radial glow sprite for collectibles
    const starGlowCanvas = document.createElement('canvas');
    starGlowCanvas.width = 64;
    starGlowCanvas.height = 64;
    const sgCtx = starGlowCanvas.getContext('2d');
    const sg = sgCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
    sg.addColorStop(0.55, 'rgba(245, 158, 11, 0.24)');
    sg.addColorStop(1, 'rgba(245, 158, 11, 0)');
    sgCtx.fillStyle = sg;
    sgCtx.fillRect(0, 0, 64, 64);

    // Background parallax clouds & stars
    const clouds = Array.from({ length: 12 }, (_, i) => ({
      x: i * 320 + ((i * 73) % 120),
      y: 44 + ((i * 53) % 105),
      scale: 0.75 + ((i * 19) % 45) / 100
    }));

    const VIEW_H = 560;
    let viewW = 860;
    let renderScale = 1;
    let dpr = 1;
    let viewH = VIEW_H;

    function updateCanvasSize() {
      const rect = rootEl.getBoundingClientRect();
      const cw = Math.max(260, Math.round(rect.width || 800));
      const ch = Math.max(220, Math.round(rect.height || 520));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      // Dynamic portrait camera zoom-out when aspect < 1 so ahead sightlines stay wide on phones
      const aspect = cw / Math.max(1, ch);
      const portraitZoom = aspect < 1 ? Math.max(0.60, Math.pow(aspect, 0.52)) : 1.0;
      renderScale = (ch / VIEW_H) * portraitZoom;
      viewW = cw / renderScale;
      viewH = ch / renderScale;

      const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      if (state === 'playing' && (isTouch || cw <= 860)) {
        touchBar.classList.add('visible');
      } else {
        touchBar.classList.remove('visible');
      }
    }

    // Active game state
    let state = 'menu'; // 'menu' | 'skins' | 'stages' | 'playing' | 'paused' | 'win' | 'gameover'
    let activeWorldTab = save.lastWorldIdx || 0;
    let currentGlobalIdx = 0;
    let level = null;
    let crates = [];
    let movingPlats = [];
    let seesaws = [];
    let enemies = [];
    let stars = [];
    let particles = [];
    let hearts = 3;
    let starsCollected = 0;
    let checkpointReached = false;
    let activeRespawn = { x: 95, y: 400 };
    let score = 0;
    let camX = 0;
    let shakeTimer = 0;
    let shakeMag = 0;
    let animTime = 0;
    let destroyed = false;
    let animId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let adFlushAccum = 0;

    // Input state
    const keys = { left: false, right: false, jumpHeld: false };
    const touch = { left: false, right: false, jumpHeld: false };
    let prevJumpHeld = false;
    let lastNativeKeyMs = 0;

    const ball = {
      x: 95, y: 400,
      vx: 0, vy: 0,
      angle: 0, angVel: 0,
      scaleX: 1, scaleY: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      invulnTimer: 0,
      blinkTimer: 2.2,
      lookDir: 1,
      groundedPlat: null,
      groundedCrate: null
    };

    function isLeft() { return keys.left || touch.left; }
    function isRight() { return keys.right || touch.right; }
    function isJumpHeld() { return keys.jumpHeld || touch.jumpHeld; }

    function triggerJumpPress() {
      ball.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
    }

    function releaseJumpCut() {
      if (ball.vy < -60) {
        ball.vy *= PHYSICS.JUMP_CUT;
      }
    }

    // ========================================================================
    // Stage Loading & HUD Sync
    // ========================================================================
    function loadLevel(globalIdx, preserveScore = false) {
      currentGlobalIdx = Math.max(0, Math.min(ALL_STAGES.length - 1, globalIdx));
      const def = ALL_STAGES[currentGlobalIdx];
      save.lastWorldIdx = def.worldIdx;
      writeSave(save);

      level = {
        globalIdx: def.globalIdx,
        worldIdx: def.worldIdx,
        worldId: def.worldId,
        stageNum: def.stageNum,
        key: def.key,
        name: def.name,
        biome: def.biome,
        bgFar: def.bgFar,
        bgNear: def.bgNear,
        skyTop: def.skyTop,
        skyMid: def.skyMid,
        skyHor: def.skyHor,
        worldWidth: def.worldWidth,
        voidY: def.voidY,
        spawn: { ...def.spawn },
        checkpoint: def.checkpoint ? { ...def.checkpoint } : null,
        goal: { ...def.goal },
        platforms: def.platforms.map(p => ({ ...p })),
        spikes: def.spikes.map(s => ({ ...s })),
        decors: def.decors.map(d => ({ ...d }))
      };

      crates = def.crates.map(c => ({ ...c, vx: 0, vy: 0, dx: 0, dy: 0, onGround: false }));
      movingPlats = def.movingPlatforms.map(m => ({ ...m, baseX: m.x, baseY: m.y, t: m.phase || 0, dx: 0, dy: 0 }));
      seesaws = def.seesaws.map(s => ({ ...s, angle: 0, angVel: 0 }));
      enemies = def.enemies.map(e => ({ ...e, alive: true, squashTimer: 0 }));
      stars = def.stars.map((st, i) => ({ ...st, collected: false, bobOffset: i * 1.1 }));
      particles = [];

      hearts = 3;
      starsCollected = 0;
      checkpointReached = false;
      activeRespawn = { ...def.spawn };
      if (!preserveScore) score = 0;

      resetBallTo(activeRespawn.x, activeRespawn.y);
      ball.invulnTimer = 0;
      shakeTimer = 0;
      accumulator = 0;
      camX = 0;
      state = 'playing';

      overlayEl.style.display = 'none';
      hudEl.style.display = 'flex';
      updateCanvasSize();
      syncHUD();
    }

    function loadStage(worldIdx, stageIdx) {
      loadLevel(worldIdx * 20 + stageIdx, false);
    }

    function resetBallTo(rx, ry) {
      ball.x = rx;
      ball.y = ry;
      ball.vx = 0;
      ball.vy = 0;
      ball.angVel = 0;
      ball.scaleX = 1;
      ball.scaleY = 1;
      ball.onGround = false;
      ball.coyoteTimer = 0;
      ball.jumpBufferTimer = 0;
      ball.groundedPlat = null;
      ball.groundedCrate = null;
    }

    function syncHUD() {
      heartsEl.textContent = '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(Math.max(0, 3 - hearts));
      starsEl.textContent = `⭐ ${starsCollected} / ${stars.length}`;
      lvlEl.textContent = level ? `W${level.worldId} · ${level.stageNum}/20` : 'W1 · 1/20';
      coinsEl.textContent = `🪙 ${save.coins}`;
    }

    // ========================================================================
    // Particles & Juice
    // ========================================================================
    function spawnDust(x, y, count = 6, color = 'rgba(255,255,255,0.82)') {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 110,
          vy: -30 - Math.random() * 75,
          r: 3 + Math.random() * 4,
          color,
          life: 0.35 + Math.random() * 0.2,
          maxLife: 0.55
        });
      }
    }

    function spawnBurst(x, y, colors, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 85 + Math.random() * 165;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          r: 3.5 + Math.random() * 4,
          color: colors[i % colors.length],
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75
        });
      }
    }

    // ========================================================================
    // Physics Engine (120Hz Sub-stepping + Coyote + Jump Buffer + Crates + Seesaw)
    // ========================================================================
    function circleRectResolve(cx, cy, r, rx, ry, rw, rh) {
      const qx = Math.max(rx, Math.min(cx, rx + rw));
      const qy = Math.max(ry, Math.min(cy, ry + rh));
      const dx = cx - qx;
      const dy = cy - qy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) return null;
      if (d2 < 1e-6) return { nx: 0, ny: -1, pen: r };
      const d = Math.sqrt(d2);
      return { nx: dx / d, ny: dy / d, pen: r - d };
    }

    function loseLife(fromPit = false) {
      if (state !== 'playing') return;
      if (!fromPit && ball.invulnTimer > 0) return;

      hearts = Math.max(0, hearts - 1);
      sound.play('hurt');
      shakeTimer = 0.28;
      shakeMag = 8;
      spawnBurst(ball.x, ball.y, ['#EF4444', '#F97316', '#FFFFFF'], 14);
      syncHUD();

      if (hearts <= 0) {
        triggerGameOver();
        return;
      }

      ball.invulnTimer = 1.45;
      if (fromPit) {
        resetBallTo(activeRespawn.x, activeRespawn.y);
      } else {
        ball.vy = -320;
        ball.vx = -ball.lookDir * 170;
        ball.onGround = false;
      }
    }

    /**
     * Pauses gameplay safely while invoking an automatic interstitial ad every 3 minutes,
     * then restores the active play state seamlessly once closed.
     */
    function triggerTimedAutoAd() {
      save.adPlaySeconds = Math.max(0, save.adPlaySeconds - AUTO_AD_INTERVAL_SEC);
      adFlushAccum = 0;
      writeSave(save);

      if (!window.ArcadeAds || typeof window.ArcadeAds.showInterstitial !== 'function') return;
      const prevState = state;
      let closed = false;
      state = 'ad';
      clearInputs();
      const finishAd = () => {
        closed = true;
        if (destroyed) return;
        if (state === 'ad') {
          state = prevState;
          lastTime = performance.now();
          accumulator = 0;
        }
      };
      const shown = window.ArcadeAds.showInterstitial({
        gameId,
        placement: 'auto_every_3_min',
        onClose: finishAd
      });
      if (!shown && !closed) finishAd();
    }

    function stepPhysics(dt) {
      if (state !== 'playing' || !level) return;

      save.adPlaySeconds += dt;
      adFlushAccum += dt;
      if (adFlushAccum >= 5) {
        adFlushAccum = 0;
        writeSave(save);
      }
      if (save.adPlaySeconds >= AUTO_AD_INTERVAL_SEC) {
        triggerTimedAutoAd();
        if (state !== 'playing') return;
      }

      if (ball.invulnTimer > 0) ball.invulnTimer = Math.max(0, ball.invulnTimer - dt);
      if (ball.coyoteTimer > 0) ball.coyoteTimer = Math.max(0, ball.coyoteTimer - dt);
      if (ball.jumpBufferTimer > 0) ball.jumpBufferTimer = Math.max(0, ball.jumpBufferTimer - dt);
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

      ball.blinkTimer -= dt;
      if (ball.blinkTimer <= -0.11) {
        ball.blinkTimer = 1.8 + Math.random() * 2.4;
      }

      // 1. Update Moving Platforms & carry rider
      for (let i = 0; i < movingPlats.length; i++) {
        const m = movingPlats[i];
        const prevX = m.x;
        const prevY = m.y;
        m.t += m.speed * dt;
        if (m.axis === 'x') m.x = m.baseX + Math.sin(m.t) * m.range;
        else m.y = m.baseY + Math.sin(m.t) * m.range;
        m.dx = m.x - prevX;
        m.dy = m.y - prevY;
      }

      if (ball.groundedPlat && (ball.groundedPlat.dx || ball.groundedPlat.dy)) {
        ball.x += ball.groundedPlat.dx;
        ball.y += ball.groundedPlat.dy;
      }
      if (ball.groundedCrate && (ball.groundedCrate.dx || ball.groundedCrate.dy)) {
        ball.x += ball.groundedCrate.dx;
        ball.y += ball.groundedCrate.dy;
      }

      // 2. Horizontal Acceleration, Fast Turnaround & Jump Execution
      ball.scaleX += (1 - ball.scaleX) * Math.min(1, dt * 16);
      ball.scaleY += (1 - ball.scaleY) * Math.min(1, dt * 16);

      const dir = (isRight() ? 1 : 0) - (isLeft() ? 1 : 0);
      if (dir !== 0) {
        ball.lookDir = dir;
        if (ball.onGround && Math.abs(ball.vx) < 65 && Math.sign(ball.vx) !== dir) {
          ball.vx += dir * 75;
        }
        let accel = ball.onGround ? PHYSICS.ACCEL_GROUND : PHYSICS.ACCEL_AIR;
        if (ball.vx * dir < 0) accel *= PHYSICS.TURN_ACCEL_MULT;
        ball.vx += dir * accel * dt;
      } else {
        const fric = ball.onGround ? PHYSICS.FRICTION_GROUND : PHYSICS.FRICTION_AIR;
        ball.vx *= Math.exp(-fric * dt);
        if (Math.abs(ball.vx) < 3) ball.vx = 0;
      }
      ball.vx = Math.max(-PHYSICS.MAX_SPEED, Math.min(PHYSICS.MAX_SPEED, ball.vx));

      if (ball.jumpBufferTimer > 0 && (ball.onGround || ball.coyoteTimer > 0)) {
        ball.vy = -PHYSICS.JUMP_FORCE;
        ball.scaleX = 0.86;
        ball.scaleY = 1.15;
        ball.onGround = false;
        ball.coyoteTimer = 0;
        ball.jumpBufferTimer = 0;
        ball.groundedPlat = null;
        ball.groundedCrate = null;
        sound.play('jump');
        spawnDust(ball.x, ball.y + PHYSICS.RADIUS - 2, 6, 'rgba(255,255,255,0.86)');
      }

      // 3. Tuned Jump/Fall Gravity & Rolling Integration
      let gravMult = 1.0;
      if (!ball.onGround && Math.abs(ball.vy) < 95) gravMult = PHYSICS.APEX_GRAVITY_MULT;
      else if (ball.vy > 20) gravMult = PHYSICS.FALL_GRAVITY_MULT;
      ball.vy = Math.min(PHYSICS.MAX_FALL_SPEED, ball.vy + PHYSICS.GRAVITY * gravMult * dt);
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.onGround) {
        ball.angVel = ball.vx / PHYSICS.RADIUS;
      } else if (dir !== 0) {
        ball.angVel += (dir * 7 - ball.angVel) * Math.min(1, dt * 4);
      } else {
        ball.angVel *= Math.exp(-0.9 * dt);
      }
      ball.angle += ball.angVel * dt;

      if (ball.x < PHYSICS.RADIUS) {
        ball.x = PHYSICS.RADIUS;
        if (ball.vx < 0) ball.vx = 0;
      } else if (ball.x > level.worldWidth - PHYSICS.RADIUS) {
        ball.x = level.worldWidth - PHYSICS.RADIUS;
        if (ball.vx > 0) ball.vx = 0;
      }

      // 4. Pushable Wooden Crates
      for (let i = 0; i < crates.length; i++) {
        const c = crates[i];
        const prevCX = c.x;
        const prevCY = c.y;
        c.vy = Math.min(PHYSICS.MAX_FALL_SPEED, c.vy + PHYSICS.GRAVITY * dt);
        c.vx *= Math.exp(-9.0 * dt);
        if (Math.abs(c.vx) < 2) c.vx = 0;

        c.x += c.vx * dt;
        for (let p = 0; p < level.platforms.length; p++) {
          const pl = level.platforms[p];
          if (c.x < pl.x + pl.w && c.x + c.w > pl.x && c.y + 4 < pl.y + pl.h && c.y + c.h - 4 > pl.y) {
            c.x = (c.x + c.w * 0.5 < pl.x + pl.w * 0.5) ? (pl.x - c.w) : (pl.x + pl.w);
            c.vx = 0;
          }
        }
        c.x = Math.max(4, Math.min(level.worldWidth - c.w - 4, c.x));

        c.y += c.vy * dt;
        c.onGround = false;
        for (let p = 0; p < level.platforms.length; p++) {
          const pl = level.platforms[p];
          if (c.x + 2 < pl.x + pl.w && c.x + c.w - 2 > pl.x && c.y < pl.y + pl.h && c.y + c.h > pl.y) {
            if (c.vy >= 0 && prevCY + c.h <= pl.y + 16) {
              c.y = pl.y - c.h;
              c.vy = 0;
              c.onGround = true;
            }
          }
        }
        if (c.y > level.voidY) {
          const orig = ALL_STAGES[currentGlobalIdx].crates[i];
          if (orig) { c.x = orig.x; c.y = orig.y; c.vx = 0; c.vy = 0; }
        }
        c.dx = c.x - prevCX;
        c.dy = c.y - prevCY;
      }

      // 5. Platforms, Moving Platforms, Seesaws & Crates Collision
      const wasGrounded = ball.onGround;
      ball.onGround = false;
      ball.groundedPlat = null;
      ball.groundedCrate = null;

      for (let i = 0; i < level.platforms.length; i++) {
        const pl = level.platforms[i];
        const hit = circleRectResolve(ball.x, ball.y, PHYSICS.RADIUS, pl.x, pl.y, pl.w, pl.h);
        if (hit) {
          ball.x += hit.nx * hit.pen;
          ball.y += hit.ny * hit.pen;
          if (hit.ny < -0.55) {
            if (!wasGrounded && ball.vy > 190) {
              ball.scaleX = 1.15;
              ball.scaleY = 0.85;
              spawnDust(ball.x, ball.y + PHYSICS.RADIUS, 5, 'rgba(255,255,255,0.75)');
            }
            if (ball.vy > 0) ball.vy = 0;
            ball.onGround = true;
            ball.coyoteTimer = PHYSICS.COYOTE_TIME;
          } else if (hit.ny > 0.55) {
            if (ball.vy < 0) ball.vy = 0;
          } else if (Math.abs(hit.nx) > 0.68 && ball.y > pl.y + 4 && ball.vx * hit.nx < 0) {
            ball.vx = 0;
          }
        }
      }

      for (let i = 0; i < movingPlats.length; i++) {
        const mp = movingPlats[i];
        const hit = circleRectResolve(ball.x, ball.y, PHYSICS.RADIUS, mp.x, mp.y, mp.w, mp.h);
        if (hit) {
          ball.x += hit.nx * hit.pen;
          ball.y += hit.ny * hit.pen;
          if (hit.ny < -0.55) {
            if (!wasGrounded && ball.vy > 190) {
              ball.scaleX = 1.15;
              ball.scaleY = 0.85;
              spawnDust(ball.x, ball.y + PHYSICS.RADIUS, 5, 'rgba(255,255,255,0.75)');
            }
            if (ball.vy > 0) ball.vy = 0;
            ball.onGround = true;
            ball.coyoteTimer = PHYSICS.COYOTE_TIME;
            ball.groundedPlat = mp;
          } else if (hit.ny > 0.55) {
            if (ball.vy < 0) ball.vy = 0;
          } else if (Math.abs(hit.nx) > 0.68 && ball.y > mp.y + 4 && ball.vx * hit.nx < 0) {
            ball.vx = 0;
          }
        }
      }

      for (let i = 0; i < seesaws.length; i++) {
        const s = seesaws[i];
        const cosA = Math.cos(s.angle);
        const sinA = Math.sin(s.angle);
        const dx = ball.x - s.x;
        const dy = ball.y - s.y;
        const lx = dx * cosA + dy * sinA;
        const ly = -dx * sinA + dy * cosA;
        const hit = circleRectResolve(lx, ly, PHYSICS.RADIUS, -s.w * 0.5, -s.h * 0.5, s.w, s.h);
        if (hit) {
          const wnx = hit.nx * cosA - hit.ny * sinA;
          const wny = hit.nx * sinA + hit.ny * cosA;
          ball.x += wnx * hit.pen;
          ball.y += wny * hit.pen;
          if (hit.ny < -0.55) {
            if (ball.vy > 0) ball.vy = 0;
            ball.onGround = true;
            ball.coyoteTimer = PHYSICS.COYOTE_TIME;
            s.angVel += (lx / (s.w * 0.5)) * 2.5 * dt;
            ball.vx += Math.sin(s.angle) * PHYSICS.GRAVITY * 0.32 * dt;
          }
        }
        s.angVel += (-s.angle * 3.8) * dt;
        s.angVel *= Math.exp(-3.4 * dt);
        s.angle = Math.max(-s.maxAngle, Math.min(s.maxAngle, s.angle + s.angVel * dt));
      }

      for (let i = 0; i < crates.length; i++) {
        const c = crates[i];
        const hit = circleRectResolve(ball.x, ball.y, PHYSICS.RADIUS, c.x, c.y, c.w, c.h);
        if (hit) {
          if (hit.ny < -0.58) {
            ball.x += hit.nx * hit.pen;
            ball.y += hit.ny * hit.pen;
            if (!wasGrounded && ball.vy > 190) {
              ball.scaleX = 1.15;
              ball.scaleY = 0.85;
              spawnDust(ball.x, ball.y + PHYSICS.RADIUS, 5, 'rgba(255,255,255,0.75)');
            }
            if (ball.vy > 0) ball.vy = 0;
            ball.onGround = true;
            ball.coyoteTimer = PHYSICS.COYOTE_TIME;
            ball.groundedCrate = c;
          } else if (hit.ny > 0.58) {
            ball.x += hit.nx * hit.pen;
            ball.y += hit.ny * hit.pen;
            if (ball.vy < 0) ball.vy = 0;
          } else {
            const pushSign = hit.nx > 0 ? -1 : 1;
            const prevTryX = c.x;
            c.x += pushSign * hit.pen * 0.65;
            let wallBlocked = false;
            for (let p = 0; p < level.platforms.length; p++) {
              const pl = level.platforms[p];
              if (c.x < pl.x + pl.w && c.x + c.w > pl.x && c.y + 4 < pl.y + pl.h && c.y + c.h - 4 > pl.y) {
                c.x = (c.x + c.w * 0.5 < pl.x + pl.w * 0.5) ? (pl.x - c.w) : (pl.x + pl.w);
                wallBlocked = true;
              }
            }
            const movedBy = Math.abs(c.x - prevTryX);
            const remPen = Math.max(0, hit.pen - movedBy);
            ball.x += hit.nx * remPen;
            if (!wallBlocked && Math.abs(ball.vx) > 20 && Math.sign(ball.vx) === pushSign) {
              const pushSpd = Math.min(240, Math.abs(ball.vx));
              c.vx = pushSign * pushSpd;
              ball.vx = pushSign * pushSpd;
              sound.play('push');
            } else if (wallBlocked) {
              c.vx = 0;
              ball.vx = 0;
            }
          }
        }
      }

      // 6. Enemies (Patrolling Sprites)
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) {
          if (e.squashTimer > 0) e.squashTimer = Math.max(0, e.squashTimer - dt);
          continue;
        }
        e.x += e.speed * e.dir * dt;
        if (e.x >= e.maxX) { e.x = e.maxX; e.dir = -1; }
        else if (e.x <= e.minX) { e.x = e.minX; e.dir = 1; }

        const hit = circleRectResolve(ball.x, ball.y, PHYSICS.RADIUS - 1, e.x, e.y, e.w, e.h);
        if (hit) {
          const isStomp = (ball.vy >= -35 && (ball.y + PHYSICS.RADIUS * 0.45) <= (e.y + e.h * 0.56)) || hit.ny < -0.5;
          if (isStomp) {
            e.alive = false;
            e.squashTimer = 0.28;
            ball.y = e.y - PHYSICS.RADIUS - 1;
            ball.vy = -PHYSICS.JUMP_FORCE * PHYSICS.STOMP_BOUNCE;
            ball.scaleX = 0.84;
            ball.scaleY = 1.18;
            ball.onGround = false;
            ball.coyoteTimer = 0;
            score += 100;
            save.coins += 2;
            writeSave(save);
            if (window.StorageModule) window.StorageModule.addGameCoins(gameId, 2);
            syncHUD();
            sound.play('stomp');
            shakeTimer = 0.14;
            shakeMag = 4.5;
            spawnBurst(e.x + e.w * 0.5, e.y + e.h * 0.5, ['#374151', '#EF4444', '#F97316'], 14);
          } else {
            loseLife(false);
          }
        }
      }

      // 7. Spikes
      for (let i = 0; i < level.spikes.length; i++) {
        const sp = level.spikes[i];
        const hit = circleRectResolve(ball.x, ball.y, PHYSICS.RADIUS - 4, sp.x + 4, sp.y - 18, sp.w - 8, 18);
        if (hit) { loseLife(false); break; }
      }

      // 8. Pit
      if (ball.y - PHYSICS.RADIUS > level.voidY) loseLife(true);

      // 9. Stars
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        if (st.collected) continue;
        if (Math.hypot(ball.x - st.x, ball.y - st.y) <= PHYSICS.RADIUS + 16) {
          st.collected = true;
          starsCollected++;
          score += 50;
          save.coins += 1;
          writeSave(save);
          if (window.StorageModule) window.StorageModule.addGameCoins(gameId, 1);
          syncHUD();
          sound.play('star');
          spawnBurst(st.x, st.y, ['#FDE047', '#F59E0B', '#FFFFFF'], 10);
        }
      }

      // 10. Checkpoint
      if (level.checkpoint && !checkpointReached && Math.abs(ball.x - level.checkpoint.x) < 34) {
        checkpointReached = true;
        activeRespawn = { x: level.checkpoint.x, y: level.checkpoint.y - 14 };
        sound.play('checkpoint');
        spawnBurst(level.checkpoint.x, level.checkpoint.y - 36, ['#4ADE80', '#FDE047', '#FFFFFF'], 12);
      }

      // 11. Goal Flag
      if (Math.abs(ball.x - level.goal.x) <= 34 && Math.abs(ball.y - level.goal.y) <= 58) {
        triggerLevelWin();
      }
    }

    function updateParticles(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
    }

    // ========================================================================
    // Victory, Game Over & Screens (Menu -> Skins / 3-World x 20-Stage Picker)
    // ========================================================================
    function triggerLevelWin() {
      if (state === 'win') return;
      state = 'win';
      touchBar.classList.remove('visible');
      sound.play('win');
      spawnBurst(level.goal.x, level.goal.y - 35, ['#F97316', '#FDE047', '#22C55E', '#FFFFFF'], 22);

      const totalStars = Math.max(1, stars.length);
      const earnedStars = starsCollected === totalStars ? 3 : (starsCollected >= Math.ceil(totalStars * 0.5) ? 2 : 1);
      const rewardCoins = 12 + starsCollected * 3;

      const prevClearedCount = getClearedCount(save);
      save.clearedMap[level.key] = Math.max(save.clearedMap[level.key] || 0, earnedStars);
      const newClearedCount = getClearedCount(save);

      // Detect newly unlocked milestone ball skins!
      const unlockedNewSkins = BALL_SKINS.filter(sk => prevClearedCount < sk.reqStages && newClearedCount >= sk.reqStages);

      save.coins += rewardCoins;
      score += earnedStars * 100;
      if (score > save.highScore) save.highScore = score;
      writeSave(save);

      if (window.StorageModule) {
        window.StorageModule.recordWin(gameId, {
          score,
          stage: level.stageNum + level.worldIdx * 20,
          coinsEarned: rewardCoins,
          absoluteCoins: save.coins,
          hearts
        });
      }
      syncHUD();

      const hasNext = currentGlobalIdx + 1 < ALL_STAGES.length;
      const starDisplay = '⭐'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
      const unlockBanner = unlockedNewSkins.length > 0
        ? `<div style="padding:7px 12px;border-radius:12px;background:#fef3c7;border:1.5px solid #f59e0b;color:#92400e;font-size:12.5px;font-weight:800;">🎉 فتحت شكلاً جديداً: ${unlockedNewSkins.map(s => s.name).join('، ')}!</div>`
        : '';

      overlayEl.innerHTML = `
        <div class="rb-card" dir="rtl">
          <div style="font-size:36px;line-height:1;">🏁</div>
          <h2 class="rb-title">${hasNext ? 'أحسنت! اكتملت المرحلة' : 'مبارك! أنهيت كل المراحل!'}</h2>
          <p class="rb-sub">المستوى ${level.worldId} · المرحلة ${level.stageNum}</p>
          <div style="font-size:26px;letter-spacing:4px;">${starDisplay}</div>
          ${unlockBanner}
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <span class="rb-pill">⭐ ${starsCollected} / ${stars.length}</span>
            <span class="rb-pill">🏆 المراحل المنجزة: ${newClearedCount}</span>
          </div>
          <div class="rb-btn-row">
            ${hasNext ? `<button type="button" class="rb-btn-primary" id="rb-next-btn">المرحلة التالية ←</button>` : ''}
            <button type="button" class="${hasNext ? 'rb-btn-secondary' : 'rb-btn-primary'}" id="rb-replay-btn">↻ إعادة</button>
          </div>
          <div class="rb-btn-row">
            <button type="button" class="rb-btn-secondary" id="rb-win-levels">🗺️ كل المراحل (60)</button>
            <button type="button" class="rb-btn-secondary" id="rb-win-skins">🎨 ألوان الكرة</button>
          </div>
        </div>
      `;
      overlayEl.style.display = 'flex';

      const nextBtn = overlayEl.querySelector('#rb-next-btn');
      if (nextBtn) {
        nextBtn.onclick = () => {
          sound.unlock();
          loadLevel(currentGlobalIdx + 1, true);
        };
      }
      overlayEl.querySelector('#rb-replay-btn').onclick = () => { sound.unlock(); loadLevel(currentGlobalIdx, false); };
      overlayEl.querySelector('#rb-win-levels').onclick = () => { sound.unlock(); showWorldStagesScreen(); };
      overlayEl.querySelector('#rb-win-skins').onclick = () => { sound.unlock(); showBallSkinsScreen(); };
    }

    function triggerGameOver() {
      state = 'gameover';
      touchBar.classList.remove('visible');
      if (score > save.highScore) save.highScore = score;
      writeSave(save);

      if (window.StorageModule) {
        window.StorageModule.recordLoss(gameId, {
          score,
          stage: level ? (level.stageNum + level.worldIdx * 20) : 1,
          absoluteCoins: save.coins,
          hearts: 0
        });
      }

      const reviveCost = 50;
      const canBuy = save.coins >= reviveCost;
      overlayEl.innerHTML = `
        <div class="rb-card" dir="rtl">
          <div style="font-size:36px;line-height:1;">💥</div>
          <h2 class="rb-title">انتهت القلوب!</h2>
          <p class="rb-sub">المستوى ${level.worldId} · المرحلة ${level.stageNum} • النتيجة ${score}</p>
          <div class="rb-btn-row" style="flex-direction:column;">
            <button type="button" class="rb-btn-primary" id="rb-retry-btn">↻ إعادة المحاولة</button>
            <button type="button" class="rb-btn-secondary" id="rb-buy-revive" ${canBuy ? '' : 'disabled'} style="${canBuy ? '' : 'opacity:0.45;cursor:not-allowed;'}">
              ❤️ متابعة من نقطة الحفظ (${reviveCost} 🪙)
            </button>
            <button type="button" class="rb-btn-secondary" id="rb-ad-revive" style="border-color:#38bdf8;color:#0284c7;">
              🎬 شاهد إعلان للمتابعة مجاناً
            </button>
            <button type="button" class="rb-btn-secondary" id="rb-go-stages" style="padding:9px;">🗺️ العودة للمراحل</button>
          </div>
          <div id="rb-ad-status" style="display:none;font-size:12px;color:#b45309;font-weight:700;"></div>
        </div>
      `;
      overlayEl.style.display = 'flex';

      const statusEl = overlayEl.querySelector('#rb-ad-status');
      overlayEl.querySelector('#rb-retry-btn').onclick = () => { sound.unlock(); loadLevel(currentGlobalIdx, false); };
      overlayEl.querySelector('#rb-go-stages').onclick = () => { sound.unlock(); showWorldStagesScreen(); };

      const buyBtn = overlayEl.querySelector('#rb-buy-revive');
      if (buyBtn && canBuy) {
        buyBtn.onclick = () => {
          sound.unlock();
          save.coins -= reviveCost;
          writeSave(save);
          if (window.StorageModule) window.StorageModule.spendGameCoins(gameId, reviveCost);
          revivePlayer();
        };
      }

      overlayEl.querySelector('#rb-ad-revive').onclick = () => {
        sound.unlock();
        if (window.ArcadeAds) {
          window.ArcadeAds.showRewarded({
            gameId,
            placement: 'red_ball_revive',
            rewardType: 'extra_heart',
            onReward: () => revivePlayer(),
            onUnavailable: () => {
              statusEl.textContent = 'بانتظار ربط مزوّد الإعلانات (Ad SDK Hook Ready)';
              statusEl.style.display = 'block';
            }
          });
        }
      };
    }

    function revivePlayer() {
      hearts = 2;
      state = 'playing';
      resetBallTo(activeRespawn.x, activeRespawn.y);
      ball.invulnTimer = 1.6;
      overlayEl.style.display = 'none';
      updateCanvasSize();
      syncHUD();
    }

    function showPauseScreen() {
      if (state !== 'playing') return;
      state = 'paused';
      writeSave(save);
      touchBar.classList.remove('visible');
      overlayEl.innerHTML = `
        <div class="rb-card" style="max-width:360px;" dir="rtl">
          <h2 class="rb-title">إيقاف مؤقت</h2>
          <p class="rb-sub">المستوى ${level.worldId} · المرحلة ${level.stageNum}</p>
          <div class="rb-btn-row" style="flex-direction:column;">
            <button type="button" class="rb-btn-primary" id="rb-resume-btn">▶ متابعة</button>
            <button type="button" class="rb-btn-secondary" id="rb-p-restart">↻ إعادة المرحلة</button>
            <button type="button" class="rb-btn-secondary" id="rb-p-levels">🗺️ واجهة المراحل</button>
            <button type="button" class="rb-btn-secondary" id="rb-p-menu">🏠 الرئيسية</button>
          </div>
        </div>
      `;
      overlayEl.style.display = 'flex';
      overlayEl.querySelector('#rb-resume-btn').onclick = () => {
        sound.unlock();
        state = 'playing';
        overlayEl.style.display = 'none';
        lastTime = performance.now();
        updateCanvasSize();
      };
      overlayEl.querySelector('#rb-p-restart').onclick = () => { sound.unlock(); loadLevel(currentGlobalIdx, false); };
      overlayEl.querySelector('#rb-p-levels').onclick = () => { sound.unlock(); showWorldStagesScreen(); };
      overlayEl.querySelector('#rb-p-menu').onclick = () => { sound.unlock(); showStartScreen(); };
    }

    // Main Start Screen (Title + Play -> Stage Select + Ball Skins Unlocked via Progress)
    function showStartScreen() {
      state = 'menu';
      hudEl.style.display = 'none';
      touchBar.classList.remove('visible');
      const clearedCount = getClearedCount(save);
      const curSkin = getSkinDef(save.selectedSkin);

      overlayEl.innerHTML = `
        <div class="rb-card" dir="rtl">
          <canvas id="rb-hero-ball-cv" width="84" height="84" style="display:block;width:84px;height:84px;"></canvas>
          <h1 class="rb-title">الكرة الحمراء • Red Ball</h1>
          <p class="rb-sub">3 مستويات × 20 مرحلة ممتعة • افتح ألوان وأشكال الكرات باجتياز المراحل!</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <span class="rb-pill">🏆 المراحل المنجزة: ${clearedCount} / 60</span>
            <span class="rb-pill">🎨 الشكل: ${curSkin.name}</span>
          </div>
          <div class="rb-btn-row">
            <button type="button" class="rb-btn-primary" id="rb-start-play">▶ ابدأ اللعب</button>
            <button type="button" class="rb-btn-secondary" id="rb-start-skins">🎨 اختيار ألوان الكرات</button>
          </div>
          <p style="margin:0;font-size:11.5px;color:#b45309;font-weight:700;">الأسهم أو WASD للتحرك • المسافة أو W / ↑ للقفز</p>
        </div>
      `;
      overlayEl.style.display = 'flex';

      const hcv = overlayEl.querySelector('#rb-hero-ball-cv');
      if (hcv) {
        const hctx = hcv.getContext('2d');
        hctx.translate(42, 44);
        renderBallGraphic(hctx, curSkin, 30, 0, 1, 80, 0, false);
      }

      overlayEl.querySelector('#rb-start-play').onclick = () => {
        sound.unlock();
        showWorldStagesScreen();
      };
      overlayEl.querySelector('#rb-start-skins').onclick = () => {
        sound.unlock();
        showBallSkinsScreen();
      };
    }

    // 3 Worlds x 20 Stages Picker — ALL 60 STAGES UNLOCKED FROM START
    function showWorldStagesScreen() {
      state = 'stages';
      hudEl.style.display = 'none';
      touchBar.classList.remove('visible');
      const clearedCount = getClearedCount(save);
      const worldMeta = WORLDS_META[activeWorldTab];
      const worldStages = ALL_STAGES.slice(activeWorldTab * 20, activeWorldTab * 20 + 20);

      overlayEl.innerHTML = `
        <div class="rb-card" style="max-width:540px;" dir="rtl">
          <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
            <button type="button" class="rb-icon-btn" id="rb-stages-back">← رجوع</button>
            <h2 class="rb-title" style="font-size:21px;">واجهة المراحل (60 مرحلة مفتوحة)</h2>
            <span class="rb-pill" style="font-size:11.5px;">🏆 ${clearedCount}/60</span>
          </div>

          <div class="rb-world-tabs">
            ${WORLDS_META.map((w, wi) => `
              <button type="button" class="rb-world-tab ${wi === activeWorldTab ? 'active' : ''}" data-world-idx="${wi}">
                <span>${w.badge} المستوى ${w.id}</span>
                <span style="font-size:10px;opacity:0.9;">${w.shortTitle}</span>
              </button>
            `).join('')}
          </div>

          <p class="rb-sub">${worldMeta.title} — جميع المراحل الـ 20 متاحة للعب الآن</p>

          <div class="rb-stage-grid">
            ${worldStages.map((st, si) => {
              const earned = save.clearedMap[st.key] || 0;
              return `
                <button type="button" class="rb-stage-btn ${earned > 0 ? 'cleared' : ''}" data-global-idx="${st.globalIdx}">
                  <span>${st.stageNum}</span>
                  <span style="font-size:9px;letter-spacing:-0.5px;">${earned > 0 ? ('⭐'.repeat(earned) + '☆'.repeat(3 - earned)) : '☆☆☆'}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
      overlayEl.style.display = 'flex';

      overlayEl.querySelector('#rb-stages-back').onclick = () => {
        sound.unlock();
        showStartScreen();
      };
      overlayEl.querySelectorAll('.rb-world-tab[data-world-idx]').forEach((tab) => {
        tab.onclick = () => {
          sound.unlock();
          activeWorldTab = Number(tab.dataset.worldIdx);
          save.lastWorldIdx = activeWorldTab;
          writeSave(save);
          showWorldStagesScreen();
        };
      });
      overlayEl.querySelectorAll('.rb-stage-btn[data-global-idx]').forEach((btn) => {
        btn.onclick = () => {
          sound.unlock();
          loadLevel(Number(btn.dataset.globalIdx), false);
        };
      });
    }

    // Ball Colors & Shapes Screen — Unlocked strictly via cleared stage milestones (zero coins!)
    function showBallSkinsScreen() {
      state = 'skins';
      hudEl.style.display = 'none';
      touchBar.classList.remove('visible');
      const clearedCount = getClearedCount(save);

      overlayEl.innerHTML = `
        <div class="rb-card" style="max-width:560px;padding:14px 18px;gap:8px;" dir="rtl">
          <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
            <button type="button" class="rb-icon-btn" id="rb-skins-back">← رجوع</button>
            <h2 class="rb-title" style="font-size:21px;">ألوان وأشكال الكرات</h2>
            <span class="rb-pill" style="font-size:11.5px;">🏆 ${clearedCount} مرحلة</span>
          </div>
          <p class="rb-sub">تُفتح الأشكال تلقائياً باجتياز المراحل — بدون شراء بالعملات!</p>
          <div class="rb-skins-grid">
            ${BALL_SKINS.map((sk) => {
              const unlocked = clearedCount >= sk.reqStages;
              const selected = save.selectedSkin === sk.id;
              return `
                <button type="button" class="rb-skin-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}" data-skin-id="${sk.id}" ${unlocked ? '' : 'disabled'}>
                  <canvas class="rb-skin-preview" data-preview-id="${sk.id}" width="44" height="44" style="flex-shrink:0;"></canvas>
                  <div style="display:flex;flex-direction:column;gap:2px;flex:1;">
                    <strong style="font-size:13px;color:#431407;">${sk.name}</strong>
                    <span style="font-size:11px;font-weight:700;color:${unlocked ? (selected ? '#ea580c' : '#16a34a') : '#64748b'};">
                      ${selected ? '✓ مفعّلة حالياً' : (unlocked ? '✓ مفتوحة — اضغط للاختيار' : `🔒 اجتز ${sk.reqStages} مرحلة (${clearedCount}/${sk.reqStages})`)}
                    </span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
      overlayEl.style.display = 'flex';

      // Draw crisp live preview of every ball color & pattern
      overlayEl.querySelectorAll('.rb-skin-preview').forEach((cv) => {
        const sk = getSkinDef(cv.dataset.previewId);
        const pctx = cv.getContext('2d');
        pctx.translate(22, 23);
        renderBallGraphic(pctx, sk, 16, 0, 1, 40, 0, false);
      });

      overlayEl.querySelector('#rb-skins-back').onclick = () => {
        sound.unlock();
        showStartScreen();
      };
      overlayEl.querySelectorAll('.rb-skin-card[data-skin-id]').forEach((card) => {
        card.onclick = () => {
          const sk = getSkinDef(card.dataset.skinId);
          if (clearedCount < sk.reqStages) return;
          sound.unlock();
          save.selectedSkin = sk.id;
          writeSave(save);
          sound.play('star');
          showBallSkinsScreen();
        };
      });
    }

    // ========================================================================
    // Sprite-Enhanced Rendering (Tiled Platforms, Parallax Sprites, Enemies)
    // ========================================================================
    function drawStarShape(x, y, spikes, outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    function drawBiomeTiles(pl) {
      const x = pl.x, y = pl.y, w = pl.w, h = pl.h;
      const b = level ? level.biome : 'grass';
      const prefix = b === 'jungle' ? 'j_' : (b === 'ice' ? 'i_' : (b === 'castle' ? 'c_' : 'g_'));

      // Thin bridge moving platforms use wood/ice/castle bridge tiles cleanly
      if (h <= 32) {
        const bridgeSpr = sprites[prefix + (b === 'castle' ? 'bridge' : (b === 'ice' ? 'bridge' : 'wood'))] || sprites[prefix + 'top_m'];
        if (isSpriteReady(bridgeSpr)) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, 8);
          ctx.clip();
          const cols = Math.ceil(w / TILE_SIZE);
          for (let col = 0; col < cols; col++) {
            const tx = x + col * TILE_SIZE;
            if (tx + TILE_SIZE < camX - 40 || tx > camX + viewW + 40) continue;
            ctx.drawImage(bridgeSpr, tx, y, TILE_SIZE, Math.max(h, 30));
          }
          ctx.restore();
          ctx.strokeStyle = b === 'ice' ? '#0284C7' : (b === 'castle' ? '#334155' : '#14532D');
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, 8);
          ctx.stroke();
          return;
        }
      }

      const sprL = sprites[prefix + 'top_l'];
      const sprM = sprites[prefix + 'top_m'];
      const sprR = sprites[prefix + 'top_r'];
      const sprFill = sprites[prefix + 'fill'];

      if (isSpriteReady(sprM) && isSpriteReady(sprFill)) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.clip();

        const cols = Math.ceil(w / TILE_SIZE);
        const rows = Math.ceil(h / TILE_SIZE);
        const cStart = Math.max(0, Math.floor((camX - 48 - x) / TILE_SIZE));
        const cEnd = Math.min(cols - 1, Math.ceil((camX + viewW + 48 - x) / TILE_SIZE));

        for (let r = 0; r < rows; r++) {
          const ty = y + r * TILE_SIZE;
          for (let col = cStart; col <= cEnd; col++) {
            const tx = x + col * TILE_SIZE;
            let img = sprFill;
            if (r === 0) {
              img = (col === 0 && isSpriteReady(sprL)) ? sprL : ((col === cols - 1 && isSpriteReady(sprR)) ? sprR : sprM);
            }
            ctx.drawImage(img, tx, ty, TILE_SIZE + 0.6, TILE_SIZE + 0.6);
          }
        }
        ctx.restore();

        ctx.strokeStyle = b === 'ice' ? '#0369A1' : (b === 'castle' ? '#1E293B' : '#14532D');
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.stroke();
        return;
      }

      // Vector fallback if sprite still decoding
      ctx.fillStyle = '#9A5B25';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(x, y, w, Math.min(18, h));
    }

    function drawBackgroundLayer(sprite, scrollFactor, alpha = 1) {
      if (!isSpriteReady(sprite)) return;
      const aspect = sprite.naturalWidth / Math.max(1, sprite.naturalHeight);
      const drawH = VIEW_H * 0.72;
      const drawW = drawH * aspect;
      const startX = -((camX * scrollFactor) % drawW);
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let x = startX - drawW; x < viewW + drawW; x += drawW) {
        ctx.drawImage(sprite, x, VIEW_H - drawH, drawW + 1, drawH);
      }
      ctx.restore();
    }

    function render() {
      const w = viewW;
      const h = VIEW_H;
      const yPadTop = Math.max(0, (viewH - VIEW_H) * 0.45);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const skyFull = ctx.createLinearGradient(0, 0, 0, canvas.height / dpr);
      skyFull.addColorStop(0, level ? level.skyTop : '#7DD3FC');
      skyFull.addColorStop(0.62, level ? level.skyMid : '#CFEFFF');
      skyFull.addColorStop(1, level ? level.skyHor : '#FFF7ED');
      ctx.fillStyle = skyFull;
      ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      ctx.setTransform(dpr * renderScale, 0, 0, dpr * renderScale, 0, yPadTop * dpr * renderScale);

      if (level) {
        const targetCam = Math.max(0, Math.min(level.worldWidth - w, (ball.x + ball.vx * 0.14) - w * 0.36));
        camX += (targetCam - camX) * 0.18;
      }

      // 1. Sky Gradient matching current Biome (fills scrolled canvas vertically too)
      const skyGrad = ctx.createLinearGradient(0, -yPadTop, 0, h + (viewH - VIEW_H));
      skyGrad.addColorStop(0, level ? level.skyTop : '#7DD3FC');
      skyGrad.addColorStop(0.62, level ? level.skyMid : '#CFEFFF');
      skyGrad.addColorStop(1, level ? level.skyHor : '#FFF7ED');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, -yPadTop, w, Math.max(h, viewH) + 8);

      // Sun or Moon
      const isNight = level && (level.biome === 'ice' || level.biome === 'castle');
      const sunX = w * 0.84 - camX * 0.03;
      const sunY = 82;
      ctx.fillStyle = isNight ? 'rgba(226, 232, 240, 0.25)' : 'rgba(253, 186, 116, 0.42)';
      ctx.beginPath(); ctx.arc(sunX, sunY, 54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isNight ? '#E2E8F0' : '#FEF08A';
      ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();

      // 2. Parallax Clouds
      ctx.fillStyle = isNight ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.88)';
      const wrapW = 3600;
      for (let i = 0; i < clouds.length; i++) {
        const cl = clouds[i];
        let cx = (cl.x - camX * 0.12) % wrapW;
        if (cx < -140) cx += wrapW;
        if (cx > w + 140) continue;
        const s = cl.scale;
        ctx.beginPath();
        ctx.arc(cx, cl.y, 22 * s, 0, Math.PI * 2);
        ctx.arc(cx + 22 * s, cl.y - 8 * s, 26 * s, 0, Math.PI * 2);
        ctx.arc(cx + 46 * s, cl.y, 20 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Zip Parallax Scenery Layers (Far + Near)
      if (level) {
        drawBackgroundLayer(sprites[level.bgFar], 0.22, 0.72);
        drawBackgroundLayer(sprites[level.bgNear], 0.44, 0.9);
      }

      if (!level) return;

      ctx.save();
      let sx = 0, sy = 0;
      if (shakeTimer > 0) {
        sx = (Math.random() - 0.5) * shakeMag;
        sy = (Math.random() - 0.5) * shakeMag;
      }
      ctx.translate(-camX + sx, sy);

      const visMinX = camX - 60;
      const visMaxX = camX + w + 60;

      // 4. Decorative Zip Tiles (Flowers, Bushes, Fences, Torches, Crystals) behind gameplay
      const prefix = level.biome === 'jungle' ? 'j_' : (level.biome === 'ice' ? 'i_' : (level.biome === 'castle' ? 'c_' : 'g_'));
      for (let i = 0; i < level.decors.length; i++) {
        const d = level.decors[i];
        if (d.x + 60 < visMinX || d.x - 60 > visMaxX) continue;
        let spr = sprites[prefix + 'bush'];
        if (d.kind === 'fence') spr = sprites[prefix + 'fence'] || sprites[prefix + 'logs'];
        else if (d.kind === 'flower1') spr = sprites[prefix + 'flower1'] || sprites[prefix + 'flower'] || sprites[prefix + 'torch'] || sprites[prefix + 'crystal'];
        else if (d.kind === 'flower2') spr = sprites[prefix + 'flower2'] || sprites[prefix + 'flower'] || sprites[prefix + 'banner'];
        else if (d.kind === 'tree') spr = sprites[prefix + 'tree'] || sprites[prefix + 'logs'] || sprites[prefix + 'crystal'] || sprites[prefix + 'torch'];
        if (isSpriteReady(spr)) {
          const sz = d.kind === 'tree' ? 56 : 38;
          ctx.drawImage(spr, d.x - sz * 0.5, d.y - sz + 3, sz, sz);
        }
      }

      // 5. Moving Platform Guide Tracks
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.36)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 8]);
      for (let i = 0; i < movingPlats.length; i++) {
        const m = movingPlats[i];
        ctx.beginPath();
        if (m.axis === 'x') {
          ctx.moveTo(m.baseX - m.range + m.w * 0.5, m.baseY + m.h * 0.5);
          ctx.lineTo(m.baseX + m.range + m.w * 0.5, m.baseY + m.h * 0.5);
        } else {
          ctx.moveTo(m.baseX + m.w * 0.5, m.baseY - m.range + m.h * 0.5);
          ctx.lineTo(m.baseX + m.w * 0.5, m.baseY + m.range + m.h * 0.5);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // 6. Tiled Platforms & Moving Platforms
      for (let i = 0; i < level.platforms.length; i++) {
        const pl = level.platforms[i];
        if (pl.x + pl.w < visMinX || pl.x > visMaxX) continue;
        drawBiomeTiles(pl);
      }
      for (let i = 0; i < movingPlats.length; i++) {
        const mp = movingPlats[i];
        if (mp.x + mp.w < visMinX || mp.x > visMaxX) continue;
        drawBiomeTiles(mp);
      }

      // 7. Seesaws
      for (let i = 0; i < seesaws.length; i++) {
        const s = seesaws[i];
        if (s.x + s.w < visMinX || s.x - s.w > visMaxX) continue;
        ctx.fillStyle = '#F97316';
        ctx.strokeStyle = '#7C2D12';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - 16, s.y + 26);
        ctx.lineTo(s.x + 16, s.y + 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.roundRect(-s.w * 0.5, -s.h * 0.5, s.w, s.h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 8. Spikes (using Zip Spikes Sprite)
      const spSpr = isNight ? sprites.spikes_light : sprites.spikes_dark;
      for (let i = 0; i < level.spikes.length; i++) {
        const sp = level.spikes[i];
        if (sp.x + sp.w < visMinX || sp.x > visMaxX) continue;
        if (isSpriteReady(spSpr)) {
          ctx.drawImage(spSpr, sp.x, sp.y - 26, sp.w, 28);
        } else {
          ctx.fillStyle = '#4B5563';
          ctx.fillRect(sp.x, sp.y - 18, sp.w, 18);
        }
      }

      // 9. Crates (using Zip box_question / box_plain)
      const crateSpr = sprites.crate_q || sprites.crate_plain;
      for (let i = 0; i < crates.length; i++) {
        const c = crates[i];
        if (c.x + c.w < visMinX || c.x > visMaxX) continue;
        if (isSpriteReady(crateSpr)) {
          ctx.drawImage(crateSpr, c.x, c.y, c.w, c.h);
        } else {
          ctx.fillStyle = '#D97706';
          ctx.fillRect(c.x, c.y, c.w, c.h);
        }
      }

      // 10. Checkpoint Flag Sprite
      if (level.checkpoint) {
        const cp = level.checkpoint;
        if (cp.x + 48 >= visMinX && cp.x - 48 <= visMaxX) {
          const cpSpr = checkpointReached ? sprites.flag_o_up : sprites.flag_o_down;
          if (isSpriteReady(cpSpr)) {
            ctx.drawImage(cpSpr, cp.x - 16, cp.y - 34, 44, 54);
          }
        }
      }

      // 11. Goal Finish Flag (Raised Orange/Green Flag + Checkered Banner)
      if (level.goal.x + 65 >= visMinX && level.goal.x - 50 <= visMaxX) {
        const gx = level.goal.x;
        const gy = level.goal.y + 40;
        const gSpr = sprites.flag_g_up || sprites.flag_o_up;
        if (isSpriteReady(gSpr)) {
          ctx.drawImage(gSpr, gx - 16, gy - 84, 72, 86);
        } else {
          ctx.fillStyle = '#F97316';
          ctx.fillRect(gx, gy - 80, 42, 28);
        }
      }

      // 12. Golden Spinning Stars (Sprites + Pre-rendered Glow)
      const starFrameIdx = Math.floor(animTime * 8) % 3;
      const stSpr = sprites[`star_${starFrameIdx}`] || sprites.star_0;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        if (st.collected || st.x + 28 < visMinX || st.x - 28 > visMaxX) continue;
        const bobY = st.y + Math.sin(animTime * 3.8 + st.bobOffset) * 5;
        ctx.drawImage(starGlowCanvas, st.x - 26, bobY - 26, 52, 52);
        if (isSpriteReady(stSpr)) {
          ctx.drawImage(stSpr, st.x - 16, bobY - 16, 32, 32);
        } else {
          drawStarShape(st.x, bobY, 5, 13, 6);
          ctx.fillStyle = '#FACC15';
          ctx.fill();
        }
      }

      // 13. Enemy Sprites (Animated Walk + Defeated)
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if ((!e.alive && e.squashTimer <= 0) || e.x + e.w < visMinX || e.x > visMaxX) continue;
        const ek = e.kind || 'brick';
        const frame = Math.floor(animTime * 7) % 2;
        const img = !e.alive
          ? sprites[`e_${ek}_dead`]
          : (sprites[`e_${ek}_${frame}`] || sprites[`e_${ek}_0`]);

        ctx.save();
        if (!e.alive) {
          const p = e.squashTimer / 0.28;
          ctx.globalAlpha = p;
          ctx.translate(e.x + e.w * 0.5, e.y + e.h);
          ctx.scale(1.3, Math.max(0.2, p * 0.5));
          ctx.translate(-e.w * 0.5, -e.h);
          if (isSpriteReady(img)) ctx.drawImage(img, 0, 0, e.w, e.h);
        } else {
          const bob = Math.abs(Math.sin(animTime * 7 + e.x * 0.03)) * 2;
          ctx.translate(e.x + e.w * 0.5, e.y + e.h * 0.5 - bob);
          if (e.dir < 0) ctx.scale(-1, 1);
          if (isSpriteReady(img)) {
            ctx.drawImage(img, -e.w * 0.54, -e.h * 0.54, e.w * 1.08, e.h * 1.08);
          } else {
            ctx.fillStyle = '#1F2937';
            ctx.fillRect(-e.w * 0.5, -e.h * 0.5, e.w, e.h);
          }
        }
        ctx.restore();
      }

      // 14. Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 15. Player Ball (with selected Skin Color/Pattern + Realistic Rotation & Squash/Stretch)
      if (!(ball.invulnTimer > 0 && Math.floor(ball.invulnTimer * 16) % 2 === 1)) {
        if (ball.onGround) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
          ctx.beginPath();
          ctx.ellipse(ball.x, ball.y + PHYSICS.RADIUS, PHYSICS.RADIUS * 0.85, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.save();
        ctx.translate(ball.x, ball.y);
        renderBallGraphic(
          ctx,
          getSkinDef(save.selectedSkin),
          PHYSICS.RADIUS,
          ball.angle,
          ball.lookDir,
          ball.vx,
          ball.vy,
          ball.blinkTimer < 0,
          ball.scaleX,
          ball.scaleY
        );
        ctx.restore();
      }

      ctx.restore();
    }

    // ========================================================================
    // Main Frame Loop & Input Wiring
    // ========================================================================
    function frame(now) {
      if (destroyed) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(PHYSICS.MAX_FRAME_DT, Math.max(0.001, rawDt));
      animTime += dt;

      if (state === 'playing') {
        const curJumpHeld = isJumpHeld();
        if (prevJumpHeld && !curJumpHeld) releaseJumpCut();
        prevJumpHeld = curJumpHeld;

        accumulator += dt;
        let subSteps = 0;
        while (accumulator >= PHYSICS.FIXED_DT && subSteps < 6) {
          stepPhysics(PHYSICS.FIXED_DT);
          accumulator -= PHYSICS.FIXED_DT;
          subSteps++;
        }
      }
      updateParticles(dt);
      render();
      animId = requestAnimationFrame(frame);
    }

    function handleKeyDown(e) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      lastNativeKeyMs = Date.now();
      const k = e.key ? e.key.toLowerCase() : '';
      const code = e.code || '';
      if (code === 'ArrowLeft' || code === 'KeyA' || k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        keys.left = true;
        sound.unlock();
      } else if (code === 'ArrowRight' || code === 'KeyD' || k === 'arrowright' || k === 'd') {
        e.preventDefault();
        keys.right = true;
        sound.unlock();
      } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || k === ' ' || k === 'arrowup' || k === 'w') {
        e.preventDefault();
        if (!keys.jumpHeld) triggerJumpPress();
        keys.jumpHeld = true;
        sound.unlock();
      } else if (code === 'KeyP' || k === 'p') {
        if (state === 'playing') showPauseScreen();
        else if (state === 'paused') {
          state = 'playing';
          overlayEl.style.display = 'none';
          lastTime = performance.now();
          updateCanvasSize();
        }
      }
    }

    function handleKeyUp(e) {
      const k = e.key ? e.key.toLowerCase() : '';
      const code = e.code || '';
      if (code === 'ArrowLeft' || code === 'KeyA' || k === 'arrowleft' || k === 'a') keys.left = false;
      else if (code === 'ArrowRight' || code === 'KeyD' || k === 'arrowright' || k === 'd') keys.right = false;
      else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || k === ' ' || k === 'arrowup' || k === 'w') keys.jumpHeld = false;
    }

    function clearInputs() {
      keys.left = keys.right = keys.jumpHeld = false;
      touch.left = touch.right = touch.jumpHeld = false;
    }

    function onVisibilityChange() {
      if (document.hidden && state === 'playing') {
        clearInputs();
        showPauseScreen();
      } else if (!document.hidden) {
        lastTime = performance.now();
      }
    }

    function bindTouchBtn(btn, keyName, onPressFn) {
      const press = (e) => {
        e.preventDefault();
        try { if (e.pointerId !== undefined) btn.setPointerCapture(e.pointerId); } catch (_) {}
        sound.unlock();
        touch[keyName] = true;
        btn.classList.add('pressed');
        if (onPressFn) onPressFn();
      };
      const release = (e) => {
        if (e) e.preventDefault();
        touch[keyName] = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    }

    bindTouchBtn(btnLeft, 'left');
    bindTouchBtn(btnRight, 'right');
    bindTouchBtn(btnJump, 'jumpHeld', triggerJumpPress);

    muteBtn.onclick = () => {
      muteBtn.blur();
      save.muted = !save.muted;
      muteBtn.textContent = save.muted ? '🔇' : '🔊';
      writeSave(save);
    };
    pauseBtn.onclick = () => { pauseBtn.blur(); sound.unlock(); showPauseScreen(); };
    restartBtn.onclick = () => { restartBtn.blur(); sound.unlock(); loadLevel(currentGlobalIdx, false); };
    homeBtn.onclick = () => { homeBtn.blur(); sound.unlock(); showStartScreen(); };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const rbJoy = (window.MobileControls && typeof window.MobileControls.attachJoystick === 'function')
      ? window.MobileControls.attachJoystick(canvas, {
          overlayHost: rootEl,
          deadzone: 0.22,
          maxRadius: 42,
          filter: () => state === 'playing',
          onStart: () => sound.unlock(),
          onMove: (st) => {
            touch.left = st.x < -0.22;
            touch.right = st.x > 0.22;
            if (st.y < -0.58) {
              if (!touch.jumpHeld) triggerJumpPress();
              touch.jumpHeld = true;
            } else if (!btnJump.classList.contains('pressed')) {
              touch.jumpHeld = false;
            }
          },
          onEnd: () => {
            if (!btnLeft.classList.contains('pressed')) touch.left = false;
            if (!btnRight.classList.contains('pressed')) touch.right = false;
            if (!btnJump.classList.contains('pressed')) touch.jumpHeld = false;
          }
        })
      : null;

    let resizeObs = null;
    if (typeof ResizeObserver === 'function') {
      resizeObs = new ResizeObserver(() => updateCanvasSize());
      resizeObs.observe(rootEl);
    }
    const offRbVp = (window.MobileControls && typeof window.MobileControls.onViewportChange === 'function')
      ? window.MobileControls.onViewportChange(updateCanvasSize)
      : (() => { window.addEventListener('resize', updateCanvasSize); return () => window.removeEventListener('resize', updateCanvasSize); })();
    updateCanvasSize();
    showStartScreen();
    lastTime = performance.now();
    animId = requestAnimationFrame(frame);

    return {
      handleKey: (k) => {
        if (Date.now() - lastNativeKeyMs < 40) return;
        const key = String(k || '').toLowerCase();
        if (key === 'arrowup' || key === ' ' || key === 'w' || key === 'a' || key === 'up') {
          if (state === 'playing') triggerJumpPress();
        }
      },
      _debug: {
        loadLevel: (idx) => loadLevel(idx, false),
        loadStage,
        showWorldStagesScreen,
        showBallSkinsScreen,
        stepPhysics: (sec) => {
          const steps = Math.ceil(sec / PHYSICS.FIXED_DT);
          for (let i = 0; i < steps; i++) stepPhysics(PHYSICS.FIXED_DT);
        },
        setInputs: (inp) => Object.assign(keys, inp),
        triggerJump: () => { triggerJumpPress(); keys.jumpHeld = true; },
        releaseJump: () => { keys.jumpHeld = false; releaseJumpCut(); },
        teleport: (x, y) => { ball.x = x; ball.y = y; ball.vx = 0; ball.vy = 0; },
        grantCleared: (n) => {
          for (let i = 0; i < Math.min(n, ALL_STAGES.length); i++) {
            save.clearedMap[ALL_STAGES[i].key] = 3;
          }
          writeSave(save);
        },
        getAllStages: () => ALL_STAGES,
        getState: () => ({
          state, hearts, starsCollected, totalStars: stars.length, score, coins: save.coins,
          globalIdx: currentGlobalIdx,
          worldId: level ? level.worldId : 0,
          stageNum: level ? level.stageNum : 0,
          biome: level ? level.biome : '',
          selectedSkin: save.selectedSkin,
          clearedCount: getClearedCount(save),
          ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, angle: ball.angle, onGround: ball.onGround, coyoteTimer: ball.coyoteTimer, jumpBufferTimer: ball.jumpBufferTimer },
          crates: crates.map(c => ({ x: c.x, y: c.y })),
          enemies: enemies.map(e => ({ x: e.x, y: e.y, alive: e.alive, kind: e.kind })),
          goal: level ? { ...level.goal } : null,
          checkpoint: level && level.checkpoint ? { ...level.checkpoint } : null,
          checkpointReached,
          adPlaySeconds: save.adPlaySeconds
        }),
        renderNow: () => render()
      },
      destroy: () => {
        destroyed = true;
        writeSave(save);
        cancelAnimationFrame(animId);
        if (rbJoy) rbJoy.destroy();
        if (offRbVp) offRbVp();
        if (resizeObs) resizeObs.disconnect();
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        window.removeEventListener('blur', clearInputs);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        sound.destroy();
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.RedBallGame = RedBallGame;
}
