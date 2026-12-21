/**
 * ArcadeNexus - Ping Pong (3D-Styled Tournament Edition)
 * Features:
 * - Clean Minimalist Start UI: Center Title + Play / Table Shape buttons, Top-Right Coins, Top-Left compact Leaderboard
 * - Offscreen-cached arena tabletop & paddle sprites for zero-lag locked 60fps performance
 * - Smooth damped AI tracking (zero deadzone oscillation or rotation tremor) & fast player paddle response
 * - 7 Table Colors & Shapes (200 Coins each; Classic Emerald Starter free) + 7 Paddle Colors
 * - First-to-3 Goals Win/Loss rule per stage (+50 Coins + Leaderboard Points per win)
 * - Gradual difficulty scaling & automatic Interstitial Ad after EVERY completed stage
 */

const PingPongGame = (function () {
  const STORAGE_KEY = 'arcadenexus_pong_save';
  const WIN_GOALS = 3;
  const STAGE_COIN_REWARD = 50;
  const TABLE_PRICE = 200;

  // 7 Distinct Table Colors & Geometric Court Shapes
  const TABLES = [
    {
      id: 'emerald_pro',
      nameAr: 'الخضراء الكلاسيكية',
      shapeAr: 'مستطيل البطولة',
      shape: 'classic',
      price: 0,
      frame: '#1e293b',
      trim: '#34d399',
      surfLight: '#19925a',
      surfMid: '#147246',
      surfDark: '#0b4b2e',
      lineCol: 'rgba(255,255,255,0.92)',
      subLineCol: 'rgba(255,255,255,0.48)',
      stamp: 'ITTF PRO'
    },
    {
      id: 'olympic_blue',
      nameAr: 'الأزرق الأولمبي',
      shapeAr: 'دائرة الساحة',
      shape: 'circle_arena',
      price: TABLE_PRICE,
      frame: '#0f172a',
      trim: '#38bdf8',
      surfLight: '#1d6ce0',
      surfMid: '#1550b8',
      surfDark: '#0c337d',
      lineCol: 'rgba(240,249,255,0.94)',
      subLineCol: 'rgba(125,211,252,0.52)',
      stamp: 'OLYMPIC'
    },
    {
      id: 'crimson_octagon',
      nameAr: 'الأحمر البطولي',
      shapeAr: 'مثمّن الزوايا',
      shape: 'octagon',
      price: TABLE_PRICE,
      frame: '#2a0e18',
      trim: '#fb7185',
      surfLight: '#be123c',
      surfMid: '#9f1239',
      surfDark: '#6b0b26',
      lineCol: 'rgba(255,241,242,0.92)',
      subLineCol: 'rgba(253,164,175,0.48)',
      stamp: 'CHAMPION'
    },
    {
      id: 'carbon_hex',
      nameAr: 'الكربون الأسود',
      shapeAr: 'سداسي هندسي',
      shape: 'hex_grid',
      price: TABLE_PRICE,
      frame: '#090d16',
      trim: '#a78bfa',
      surfLight: '#283244',
      surfMid: '#1b2332',
      surfDark: '#0f1520',
      lineCol: 'rgba(226,232,240,0.92)',
      subLineCol: 'rgba(167,139,250,0.45)',
      stamp: 'CARBON PRO'
    },
    {
      id: 'tropical_teal',
      nameAr: 'الفيروزي الاستوائي',
      shapeAr: 'أقواس موجية',
      shape: 'wave',
      price: TABLE_PRICE,
      frame: '#0b2b34',
      trim: '#2dd4bf',
      surfLight: '#0d9488',
      surfMid: '#0f766e',
      surfDark: '#115e59',
      lineCol: 'rgba(240,253,250,0.92)',
      subLineCol: 'rgba(94,234,212,0.52)',
      stamp: 'TROPICAL'
    },
    {
      id: 'cyber_violet',
      nameAr: 'البنفسجي الفلكي',
      shapeAr: 'معيّن ماسي',
      shape: 'diamond',
      price: TABLE_PRICE,
      frame: '#1e1035',
      trim: '#e879f9',
      surfLight: '#7c3aed',
      surfMid: '#5b21b6',
      surfDark: '#3b0764',
      lineCol: 'rgba(250,245,255,0.94)',
      subLineCol: 'rgba(232,121,249,0.50)',
      stamp: 'STAR ARENA'
    },
    {
      id: 'vip_gold',
      nameAr: 'الذهبي الملكي VIP',
      shapeAr: 'إطار ملكي محفور',
      shape: 'royal',
      price: TABLE_PRICE,
      frame: '#422006',
      trim: '#fbbf24',
      surfLight: '#b45309',
      surfMid: '#92400e',
      surfDark: '#5c2806',
      lineCol: 'rgba(254,249,195,0.96)',
      subLineCol: 'rgba(253,224,71,0.58)',
      stamp: 'VIP GOLD'
    }
  ];

  // 7 Distinct Paddle Colors & Blade Shapes
  const PADDLES = [
    { id: 'classic_red',    nameAr: 'أحمر كلاسيكي', shape: 'oval',     faceA: '#ef4444', faceB: '#b91c1c', faceC: '#7f1d1d', wood: '#f3d1a5', handleA: '#92400e', handleB: '#d97706', ripple: 'rgba(248,113,113,0.9)' },
    { id: 'cobalt_blue',    nameAr: 'أزرق سماوي',   shape: 'oval',     faceA: '#38bdf8', faceB: '#0284c7', faceC: '#075985', wood: '#e2e8f0', handleA: '#1e3a8a', handleB: '#3b82f6', ripple: 'rgba(56,189,248,0.9)' },
    { id: 'emerald_pro',    nameAr: 'أخضر زمردي',   shape: 'teardrop', faceA: '#34d399', faceB: '#059669', faceC: '#064e3b', wood: '#fde68a', handleA: '#065f46', handleB: '#10b981', ripple: 'rgba(52,211,153,0.9)' },
    { id: 'solar_amber',    nameAr: 'برتقالي ناري', shape: 'teardrop', faceA: '#fb923c', faceB: '#ea580c', faceC: '#9a3412', wood: '#fed7aa', handleA: '#7c2d12', handleB: '#f97316', ripple: 'rgba(251,146,60,0.9)' },
    { id: 'royal_purple',   nameAr: 'بنفسجي ملكي',  shape: 'hex',      faceA: '#c084fc', faceB: '#7c3aed', faceC: '#4c1d95', wood: '#e9d5ff', handleA: '#4c1d95', handleB: '#9333ea', ripple: 'rgba(192,132,252,0.9)' },
    { id: 'neon_pink',      nameAr: 'وردي متوهج',   shape: 'hex',      faceA: '#f472b6', faceB: '#db2777', faceC: '#831843', wood: '#fbcfe8', handleA: '#831843', handleB: '#ec4899', ripple: 'rgba(244,114,182,0.9)' },
    { id: 'gold_champion',  nameAr: 'ذهبي الأبطال', shape: 'hex',      faceA: '#fde047', faceB: '#eab308', faceC: '#a16207', wood: '#fef3c7', handleA: '#78350f', handleB: '#f59e0b', ripple: 'rgba(253,224,71,0.95)' }
  ];

  const MOCK_GLOBAL_PLAYERS = [
    { name: 'Kenji_JP', pts: 1450 },
    { name: 'Sofia_DE', pts: 1080 },
    { name: 'Tariq_SA', pts: 780 },
    { name: 'Lucas_BR', pts: 480 },
    { name: 'Maya_US', pts: 240 }
  ];

  function create(container) {
    const gameId = 'pong';
    const existingHigh = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;

    let saveData = {
      coins: 0,
      points: 0,
      stage: 1,
      completedStages: 0,
      wins: 0,
      losses: 0,
      highScore: existingHigh,
      ownedTables: ['emerald_pro'],
      equippedTable: 'emerald_pro',
      equippedPaddle: 'classic_red',
      muted: false
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const ownedSet = Array.isArray(parsed.ownedTables) ? parsed.ownedTables : ['emerald_pro'];
          if (!ownedSet.includes('emerald_pro')) ownedSet.unshift('emerald_pro');
          saveData = {
            coins: Math.max(0, Number(parsed.coins) || 0),
            points: Math.max(0, Number(parsed.points) || 0),
            stage: Math.max(1, Number(parsed.stage) || 1),
            completedStages: Math.max(0, Number(parsed.completedStages) || 0),
            wins: Math.max(0, Number(parsed.wins) || 0),
            losses: Math.max(0, Number(parsed.losses) || 0),
            highScore: Math.max(existingHigh, Number(parsed.highScore) || 0),
            ownedTables: ownedSet,
            equippedTable: TABLES.some(t => t.id === parsed.equippedTable) ? parsed.equippedTable : 'emerald_pro',
            equippedPaddle: PADDLES.some(p => p.id === parsed.equippedPaddle) ? parsed.equippedPaddle : 'classic_red',
            muted: Boolean(parsed.muted)
          };
        }
      }
    } catch (_) {}

    if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
      const ext = window.StorageModule.getGameProgress(gameId);
      if (ext && typeof ext.coins === 'number') saveData.coins = Math.max(saveData.coins, ext.coins);
      if (ext && typeof ext.stage === 'number') saveData.stage = Math.max(saveData.stage, ext.stage);
      if (ext && typeof ext.highScore === 'number') saveData.highScore = Math.max(saveData.highScore, ext.highScore);
    }

    function persistSave(syncModule = true) {
      saveData.highScore = Math.max(saveData.highScore || 0, saveData.points || 0);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
      } catch (_) {}
      if (syncModule && window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins: saveData.coins,
          stage: saveData.stage,
          highScore: saveData.highScore
        });
      }
    }

    function getTableDef() {
      return TABLES.find(t => t.id === saveData.equippedTable) || TABLES[0];
    }

    function getPaddleDef() {
      return PADDLES.find(p => p.id === saveData.equippedPaddle) || PADDLES[0];
    }

    function getGlobalRankings() {
      const merged = [
        ...MOCK_GLOBAL_PLAYERS.map(r => ({ ...r, isPlayer: false })),
        { name: 'أنت', pts: saveData.points, isPlayer: true }
      ];
      merged.sort((a, b) => b.pts - a.pts);
      return merged;
    }

    // Gradual Difficulty Configuration: Easy -> Medium -> Hard -> Master AI
    function getStageDifficulty(stg) {
      const s = Math.max(1, stg);
      if (s === 1) {
        return {
          tierAr: 'سهل',
          tierColor: '#4ade80',
          ballSpeed: 4.25,
          maxSpeed: 7.5,
          accel: 1.024,
          aiSpeed: 3.1,
          aiPredictFactor: 0.22,
          aiErrRange: 20
        };
      }
      if (s <= 3) {
        return {
          tierAr: 'متوسط',
          tierColor: '#38bdf8',
          ballSpeed: 4.65 + (s - 2) * 0.3,
          maxSpeed: 8.8 + (s - 2) * 0.4,
          accel: 1.036,
          aiSpeed: 3.8 + (s - 2) * 0.42,
          aiPredictFactor: 0.48,
          aiErrRange: 12
        };
      }
      if (s <= 6) {
        return {
          tierAr: 'صعب',
          tierColor: '#fbbf24',
          ballSpeed: 5.25 + (s - 4) * 0.22,
          maxSpeed: 10.0 + (s - 4) * 0.35,
          accel: 1.046,
          aiSpeed: 4.8 + (s - 4) * 0.38,
          aiPredictFactor: 0.78,
          aiErrRange: 6
        };
      }
      return {
        tierAr: 'محترف قوي',
        tierColor: '#f43f5e',
        ballSpeed: Math.min(6.4, 5.8 + (s - 7) * 0.12),
        maxSpeed: Math.min(11.8, 10.8 + (s - 7) * 0.18),
        accel: 1.055,
        aiSpeed: Math.min(7.2, 5.9 + (s - 7) * 0.22),
        aiPredictFactor: 0.96,
        aiErrRange: 2
      };
    }

    container.innerHTML = `
      <div class="active-game-container pong-pro-container">
        <div class="game-hud-bar" style="justify-content:space-between;flex-wrap:wrap;gap:6px;padding:8px 12px;">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">🏓 Ping Pong</span></div>
          <div class="hud-item"><span class="hud-label">المرحلة</span><span class="hud-val text-cyan" id="pp-stage">${saveData.stage}</span></div>
          <div class="hud-item"><span class="hud-label">النتيجة</span><span class="hud-val" id="pp-match-score" style="color:#f8fafc;background:rgba(15,23,42,0.75);padding:2px 10px;border-radius:999px;font-weight:900;">0 - 0</span></div>
          <div class="hud-item"><span class="hud-label">العملات</span><span class="hud-val text-amber" id="pp-coins">🪙 ${saveData.coins}</span></div>
          <div class="hud-item"><span class="hud-label">النقاط</span><span class="hud-val text-cyan" id="pp-points">⭐ ${saveData.points}</span></div>
          <div class="hud-item" style="display:flex;gap:5px;align-items:center;">
            <button class="hud-restart-btn" id="pp-menu-btn" title="الواجهة الرئيسية">🏠 القائمة</button>
            <button class="hud-restart-btn" id="pp-mute-btn" title="الصوت">${saveData.muted ? '🔇' : '🔊'}</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="pp-viewport" style="position:relative;display:flex;justify-content:center;align-items:center;"></div>
      </div>
    `;

    const viewport = container.querySelector('#pp-viewport');
    const stageEl = container.querySelector('#pp-stage');
    const matchScoreEl = container.querySelector('#pp-match-score');
    const coinsEl = container.querySelector('#pp-coins');
    const pointsEl = container.querySelector('#pp-points');
    const menuBtn = container.querySelector('#pp-menu-btn');
    const muteBtn = container.querySelector('#pp-mute-btn');

    const W = 640;
    const H = 400;
    const dpr = Math.min(1.5, Math.max(1.25, window.devicePixelRatio || 1.25));
    const canvas = document.createElement('canvas');
    canvas.className = 'engine-canvas pong-canvas';
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.cssText = 'display:block;border-radius:12px;cursor:pointer;touch-action:none;box-shadow:0 16px 38px rgba(0,0,0,0.45);';
    viewport.appendChild(canvas);
    if (window.kozoFitBox) window.kozoFitBox(canvas, viewport, W, H, { padX: 8, padY: 8 });
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Offscreen Cache: Static Table Background + Pre-rendered Racket & Ball Sprites (Zero Per-Frame Gradient Lag!)
    const PAD_X1 = 38;
    const PAD_X2 = W - 50;
    const paddleW = 13;
    const paddleH = 72;
    const TABLE_PAD = 18;

    const bgCache = document.createElement('canvas');
    bgCache.width = Math.round(W * dpr);
    bgCache.height = Math.round(H * dpr);
    const bctx = bgCache.getContext('2d');
    if (bctx) bctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const RACKET_W = 64;
    const RACKET_H = 92;
    const p1Sprite = document.createElement('canvas');
    p1Sprite.width = Math.round(RACKET_W * dpr);
    p1Sprite.height = Math.round(RACKET_H * dpr);
    const p1Ctx = p1Sprite.getContext('2d');
    if (p1Ctx) p1Ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const p2Sprite = document.createElement('canvas');
    p2Sprite.width = Math.round(RACKET_W * dpr);
    p2Sprite.height = Math.round(RACKET_H * dpr);
    const p2Ctx = p2Sprite.getContext('2d');
    if (p2Ctx) p2Ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const BALL_SPRITE_SZ = 28;
    const ballSprite = document.createElement('canvas');
    ballSprite.width = Math.round(BALL_SPRITE_SZ * dpr);
    ballSprite.height = Math.round(BALL_SPRITE_SZ * dpr);
    const ballCtx = ballSprite.getContext('2d');
    if (ballCtx) {
      ballCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bc = BALL_SPRITE_SZ * 0.5;
      const br = 8.5;
      const bg = ballCtx.createRadialGradient(bc - br * 0.35, bc - br * 0.35, br * 0.12, bc, bc, br);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.58, '#f8fafc');
      bg.addColorStop(1, '#cbd5e1');
      ballCtx.fillStyle = bg;
      ballCtx.beginPath();
      ballCtx.arc(bc, bc, br, 0, Math.PI * 2);
      ballCtx.fill();
    }

    let cachedBgSignature = '';
    let cachedPaddleSignature = '';

    function drawTableShapeDecorTo(tctx, tbl) {
      const innerX = TABLE_PAD + 3;
      const innerY = TABLE_PAD + 3;
      const innerW = W - (TABLE_PAD + 3) * 2;
      const innerH = H - (TABLE_PAD + 3) * 2;

      tctx.save();
      tctx.strokeStyle = tbl.subLineCol;
      tctx.lineWidth = 2;

      if (tbl.shape === 'circle_arena') {
        tctx.beginPath();
        tctx.arc(W * 0.5, H * 0.5, 76, 0, Math.PI * 2);
        tctx.stroke();
        tctx.beginPath();
        tctx.arc(W * 0.5, H * 0.5, 132, 0, Math.PI * 2);
        tctx.stroke();
      } else if (tbl.shape === 'octagon') {
        const c = 36;
        tctx.beginPath();
        tctx.moveTo(innerX + c, innerY);
        tctx.lineTo(innerX + innerW - c, innerY);
        tctx.lineTo(innerX + innerW, innerY + c);
        tctx.lineTo(innerX + innerW, innerY + innerH - c);
        tctx.lineTo(innerX + innerW - c, innerY + innerH);
        tctx.lineTo(innerX + c, innerY + innerH);
        tctx.lineTo(innerX, innerY + innerH - c);
        tctx.lineTo(innerX, innerY + c);
        tctx.closePath();
        tctx.stroke();
      } else if (tbl.shape === 'hex_grid') {
        tctx.strokeStyle = 'rgba(167,139,250,0.18)';
        for (let gx = innerX + 32; gx < innerX + innerW; gx += 46) {
          tctx.beginPath();
          tctx.moveTo(gx, innerY);
          tctx.lineTo(gx - 24, innerY + innerH);
          tctx.stroke();
        }
      } else if (tbl.shape === 'wave') {
        tctx.beginPath();
        for (let x = innerX; x <= innerX + innerW; x += 12) {
          const wy = H * 0.5 + Math.sin((x - innerX) * 0.04) * 58;
          if (x === innerX) tctx.moveTo(x, wy);
          else tctx.lineTo(x, wy);
        }
        tctx.stroke();
      } else if (tbl.shape === 'diamond') {
        tctx.beginPath();
        tctx.moveTo(W * 0.5, innerY + 18);
        tctx.lineTo(W * 0.72, H * 0.5);
        tctx.lineTo(W * 0.5, innerY + innerH - 18);
        tctx.lineTo(W * 0.28, H * 0.5);
        tctx.closePath();
        tctx.stroke();
      } else if (tbl.shape === 'royal') {
        tctx.lineWidth = 2.5;
        tctx.strokeRect(innerX + 12, innerY + 12, innerW - 24, innerH - 24);
        for (const [cx, cy] of [[innerX + 18, innerY + 18], [innerX + innerW - 18, innerY + 18], [innerX + 18, innerY + innerH - 18], [innerX + innerW - 18, innerY + innerH - 18]]) {
          tctx.beginPath();
          tctx.arc(cx, cy, 8, 0, Math.PI * 2);
          tctx.stroke();
        }
      }
      tctx.restore();
    }

    function rebuildStaticTableCache() {
      const tbl = getTableDef();
      const sig = `${tbl.id}|${stage}|${playerScore}|${aiScore}`;
      if (sig === cachedBgSignature || !bctx) return;
      cachedBgSignature = sig;

      const floorGrad = bctx.createRadialGradient(W * 0.5, H * 0.5, 80, W * 0.5, H * 0.5, W * 0.72);
      floorGrad.addColorStop(0, '#1e293b');
      floorGrad.addColorStop(1, '#090e1c');
      bctx.fillStyle = floorGrad;
      bctx.fillRect(0, 0, W, H);

      bctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      bctx.beginPath();
      bctx.roundRect(TABLE_PAD - 3, TABLE_PAD + 6, W - (TABLE_PAD - 3) * 2, H - TABLE_PAD * 2, 10);
      bctx.fill();

      bctx.fillStyle = tbl.frame;
      bctx.beginPath();
      bctx.roundRect(TABLE_PAD - 6, TABLE_PAD - 6, W - (TABLE_PAD - 6) * 2, H - (TABLE_PAD - 6) * 2, 10);
      bctx.fill();
      bctx.strokeStyle = tbl.trim;
      bctx.lineWidth = 2;
      bctx.stroke();

      const tGrad = bctx.createRadialGradient(W * 0.5, H * 0.45, 25, W * 0.5, H * 0.5, W * 0.6);
      tGrad.addColorStop(0, tbl.surfLight);
      tGrad.addColorStop(0.65, tbl.surfMid);
      tGrad.addColorStop(1, tbl.surfDark);
      bctx.fillStyle = tGrad;
      bctx.fillRect(TABLE_PAD, TABLE_PAD, W - TABLE_PAD * 2, H - TABLE_PAD * 2);

      bctx.strokeStyle = tbl.lineCol;
      bctx.lineWidth = 3;
      bctx.strokeRect(TABLE_PAD + 2, TABLE_PAD + 2, W - (TABLE_PAD + 2) * 2, H - (TABLE_PAD + 2) * 2);

      bctx.strokeStyle = tbl.subLineCol;
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(TABLE_PAD + 2, H / 2);
      bctx.lineTo(W - TABLE_PAD - 2, H / 2);
      bctx.stroke();

      drawTableShapeDecorTo(bctx, tbl);

      bctx.fillStyle = 'rgba(255,255,255,0.11)';
      bctx.font = 'bold 13px sans-serif';
      bctx.textAlign = 'center';
      bctx.fillText(tbl.stamp, W * 0.27, H - 28);
      bctx.fillText(`STAGE ${stage}`, W * 0.73, H - 28);

      bctx.fillStyle = 'rgba(255,255,255,0.14)';
      bctx.font = '900 46px system-ui, sans-serif';
      bctx.fillText(String(playerScore), W * 0.28, H * 0.5 + 16);
      bctx.fillText(String(aiScore), W * 0.72, H * 0.5 + 16);
    }

    function paintRacketSprite(rctx, isPlayer, pd) {
      rctx.clearRect(0, 0, RACKET_W, RACKET_H);
      rctx.save();
      rctx.translate(RACKET_W * 0.5, RACKET_H * 0.5);

      rctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      rctx.beginPath();
      rctx.ellipse(isPlayer ? -3 : 4, 6, 12, paddleH * 0.52, 0, 0, Math.PI * 2);
      rctx.fill();

      const hDir = isPlayer ? -1 : 1;
      const hx0 = hDir * 6;
      const hx1 = hDir * 25;
      const woodGrad = rctx.createLinearGradient(0, -10, 0, 10);
      woodGrad.addColorStop(0, isPlayer ? pd.handleA : '#334155');
      woodGrad.addColorStop(0.5, isPlayer ? pd.handleB : '#64748b');
      woodGrad.addColorStop(1, isPlayer ? pd.handleA : '#1e293b');
      rctx.fillStyle = woodGrad;
      rctx.beginPath();
      rctx.moveTo(hx0, -6);
      rctx.lineTo(hx1, -9);
      rctx.lineTo(hx1, 9);
      rctx.lineTo(hx0, 6);
      rctx.closePath();
      rctx.fill();

      rctx.strokeStyle = 'rgba(255,255,255,0.38)';
      rctx.lineWidth = 2;
      rctx.beginPath();
      rctx.moveTo(hx0 + hDir * 2, 0);
      rctx.lineTo(hx1 - hDir * 2, 0);
      rctx.stroke();

      const rad = isPlayer && pd.shape === 'hex' ? 4 : (isPlayer && pd.shape === 'teardrop' ? 11 : 8);
      rctx.fillStyle = isPlayer ? pd.wood : '#cbd5e1';
      rctx.beginPath();
      rctx.roundRect(-8.5, -paddleH * 0.5, 17, paddleH, rad);
      rctx.fill();

      const faceGrad = rctx.createLinearGradient(-7, -paddleH * 0.5, 7, paddleH * 0.5);
      if (isPlayer) {
        faceGrad.addColorStop(0, pd.faceA);
        faceGrad.addColorStop(0.5, pd.faceB);
        faceGrad.addColorStop(1, pd.faceC);
      } else {
        faceGrad.addColorStop(0, '#334155');
        faceGrad.addColorStop(0.5, '#1e293b');
        faceGrad.addColorStop(1, '#090d16');
      }
      rctx.fillStyle = faceGrad;
      rctx.beginPath();
      rctx.roundRect(-6.5, -paddleH * 0.5 + 2, 13, paddleH - 4, Math.max(2, rad - 1.5));
      rctx.fill();

      rctx.strokeStyle = 'rgba(255,255,255,0.42)';
      rctx.lineWidth = 1.5;
      rctx.beginPath();
      rctx.moveTo(isPlayer ? 4.5 : -4.5, -paddleH * 0.5 + 8);
      rctx.lineTo(isPlayer ? 4.5 : -4.5, paddleH * 0.5 - 8);
      rctx.stroke();

      rctx.restore();
    }

    function rebuildPaddleSprites() {
      const pd = getPaddleDef();
      if (cachedPaddleSignature === pd.id) return;
      cachedPaddleSignature = pd.id;
      if (p1Ctx) paintRacketSprite(p1Ctx, true, pd);
      if (p2Ctx) paintRacketSprite(p2Ctx, false, pd);
    }

    // Acoustic Celluloid Ping Pong Audio Engine
    let audioCtx = null;
    let noiseBuf = null;
    function getAudio() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function getNoiseBuf(ac) {
      if (noiseBuf) return noiseBuf;
      const len = Math.floor((ac.sampleRate || 44100) * 0.045);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate || 44100);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
      }
      return noiseBuf;
    }

    function playPongAudio(type, speedRatio = 1) {
      if (saveData.muted) return;
      const ac = getAudio();
      if (!ac) return;
      const t = ac.currentTime;
      const pitchVar = 0.96 + Math.random() * 0.08;
      const volScale = Math.min(1.25, 0.78 + speedRatio * 0.25);

      try {
        if (type === 'paddle') {
          const snap = ac.createOscillator();
          const snapGain = ac.createGain();
          snap.type = 'sine';
          snap.frequency.setValueAtTime(1090 * pitchVar, t);
          snap.frequency.exponentialRampToValueAtTime(510 * pitchVar, t + 0.036);
          snapGain.gain.setValueAtTime(0.22 * volScale, t);
          snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
          snap.connect(snapGain); snapGain.connect(ac.destination);
          snap.start(t); snap.stop(t + 0.046);

          const wood = ac.createOscillator();
          const woodGain = ac.createGain();
          wood.type = 'triangle';
          wood.frequency.setValueAtTime(245 * pitchVar, t);
          wood.frequency.exponentialRampToValueAtTime(112, t + 0.034);
          woodGain.gain.setValueAtTime(0.15 * volScale, t);
          woodGain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
          wood.connect(woodGain); woodGain.connect(ac.destination);
          wood.start(t); wood.stop(t + 0.042);

          const src = ac.createBufferSource();
          src.buffer = getNoiseBuf(ac);
          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2150 * pitchVar, t);
          bp.Q.setValueAtTime(2.4, t);
          const nGain = ac.createGain();
          nGain.gain.setValueAtTime(0.18 * volScale, t);
          nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
          src.connect(bp); bp.connect(nGain); nGain.connect(ac.destination);
          src.start(t); src.stop(t + 0.03);
        } else if (type === 'table') {
          const ping = ac.createOscillator();
          const pGain = ac.createGain();
          ping.type = 'sine';
          ping.frequency.setValueAtTime(1620 * pitchVar, t);
          ping.frequency.exponentialRampToValueAtTime(1150 * pitchVar, t + 0.026);
          pGain.gain.setValueAtTime(0.16 * volScale, t);
          pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
          ping.connect(pGain); pGain.connect(ac.destination);
          ping.start(t); ping.stop(t + 0.035);
        } else if (type === 'score') {
          [660, 990].forEach((f, idx) => {
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            const st = t + idx * 0.065;
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.11, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.15);
            o.connect(g); g.connect(ac.destination);
            o.start(st); o.stop(st + 0.16);
          });
        } else if (type === 'win') {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            const st = t + idx * 0.075;
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.13, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
            o.connect(g); g.connect(ac.destination);
            o.start(st); o.stop(st + 0.24);
          });
        } else if (type === 'lose') {
          [320, 220, 150].forEach((f, idx) => {
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            const st = t + idx * 0.085;
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.09, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
            o.connect(g); g.connect(ac.destination);
            o.start(st); o.stop(st + 0.20);
          });
        } else if (type === 'buy') {
          [784, 1046].forEach((f, idx) => {
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            const st = t + idx * 0.055;
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.11, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.13);
            o.connect(g); g.connect(ac.destination);
            o.start(st); o.stop(st + 0.14);
          });
        }
      } catch (_) {}
    }

    let stage = saveData.stage || 1;
    let mode = 'start'; // 'start' | 'shop' | 'playing' | 'won' | 'lost'
    let playerScore = 0;
    let aiScore = 0;
    let p1 = { y: H / 2 - paddleH / 2, prevY: H / 2 - paddleH / 2, kick: 0, tilt: 0 };
    let p2 = { y: H / 2 - paddleH / 2, prevY: H / 2 - paddleH / 2, kick: 0, tilt: 0 };
    let aiShotBias = 0;
    let ball = { x: W / 2, y: H / 2, vx: 4.25, vy: 1.8, radius: 8, spinAngle: 0, spinVel: 0.14, arcPhase: 0, trail: [] };
    let servePauseTimer = 0;
    let bannerText = '';
    let bannerTimer = 0;
    let ripples = [];
    let netSway = 0;
    let animId = 0;
    let lastTime = performance.now();
    let keysDown = new Set();
    let waitingInterstitial = false;
    let dirtyBackdrop = true;

    function syncHUD() {
      if (stageEl) stageEl.textContent = String(stage);
      if (matchScoreEl) matchScoreEl.textContent = `${playerScore} - ${aiScore}`;
      if (coinsEl) coinsEl.textContent = `🪙 ${saveData.coins}`;
      if (pointsEl) pointsEl.textContent = `⭐ ${saveData.points}`;
      if (muteBtn) muteBtn.textContent = saveData.muted ? '🔇' : '🔊';
    }

    function pickAiShotBias() {
      const diff = getStageDifficulty(stage);
      aiShotBias = (Math.random() - 0.5) * diff.aiErrRange;
    }

    function launchServe(towardPlayer = false) {
      const diff = getStageDifficulty(stage);
      const dir = towardPlayer ? -1 : 1;
      const angle = (Math.random() - 0.5) * 0.66;
      ball = {
        x: W * 0.5,
        y: H * 0.5 + (Math.random() - 0.5) * 36,
        vx: Math.cos(angle) * diff.ballSpeed * dir,
        vy: Math.sin(angle) * diff.ballSpeed * 0.85,
        radius: 8,
        spinAngle: 0,
        spinVel: 0.14 * dir,
        arcPhase: 0,
        trail: []
      };
      pickAiShotBias();
      servePauseTimer = 0.42;
      dirtyBackdrop = true;
    }

    function startStage(stg) {
      viewport.querySelectorAll('#pp-start-overlay, #pp-shop-overlay, #pp-result-overlay, .ad-rescue-overlay, .game-over-overlay').forEach(el => el.remove());
      stage = Math.max(1, stg);
      saveData.stage = stage;
      persistSave(false);
      playerScore = 0;
      aiScore = 0;
      p1 = { y: H / 2 - paddleH / 2, prevY: H / 2 - paddleH / 2, kick: 0, tilt: 0 };
      p2 = { y: H / 2 - paddleH / 2, prevY: H / 2 - paddleH / 2, kick: 0, tilt: 0 };
      ripples = [];
      netSway = 0;
      bannerText = '';
      bannerTimer = 0;
      waitingInterstitial = false;
      mode = 'playing';
      lastTime = performance.now();
      launchServe(false);
      syncHUD();
      render();
    }

    function showStartScreen() {
      mode = 'start';
      viewport.querySelectorAll('#pp-start-overlay, #pp-shop-overlay, #pp-result-overlay, .ad-rescue-overlay, .game-over-overlay').forEach(el => el.remove());
      stage = saveData.stage || 1;
      syncHUD();
      dirtyBackdrop = true;
      render();

      const ranks = getGlobalRankings();
      const myRank = ranks.findIndex(r => r.isPlayer) + 1;

      const overlay = document.createElement('div');
      overlay.id = 'pp-start-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.style.cssText = 'padding:10px;background:rgba(5,10,24,0.72);backdrop-filter:none;';
      overlay.innerHTML = `
        <div style="position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;" dir="rtl">
          <!-- Top-Left: Small Compact Leaderboard -->
          <div id="pp-start-leaderboard" style="position:absolute;top:6px;left:6px;width:188px;background:rgba(10,18,38,0.92);border:1px solid rgba(56,189,248,0.38);border-radius:10px;padding:6px 8px;text-align:right;z-index:2;box-shadow:0 6px 16px rgba(0,0,0,0.4);">
            <div style="font-size:10.5px;font-weight:800;color:#38bdf8;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;">
              <span>🌍 المتصدرين</span>
              <span style="color:#fde047;">#${myRank} (<span id="pp-start-pts">${saveData.points}</span>)</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:2px;">
              ${ranks.slice(0, 3).map((r, idx) => `
                <div style="display:flex;justify-content:space-between;font-size:10px;padding:2px 5px;border-radius:5px;background:${r.isPlayer ? 'rgba(52,211,153,0.18)' : 'rgba(255,255,255,0.04)'};color:${r.isPlayer ? '#6ee7b7' : '#e2e8f0'};font-weight:${r.isPlayer ? '800' : '600'};">
                  <span>${idx + 1}. ${r.name}</span>
                  <strong style="color:#fde047;">${r.pts}</strong>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Top-Right: Current Gold Coins -->
          <div id="pp-start-coins" style="position:absolute;top:6px;right:6px;background:rgba(10,18,38,0.92);border:1px solid rgba(251,191,36,0.55);border-radius:10px;padding:6px 12px;font-size:12.5px;font-weight:800;color:#fbbf24;display:inline-flex;align-items:center;gap:5px;z-index:2;box-shadow:0 6px 16px rgba(0,0,0,0.4);">
            <span>🪙</span><span>${saveData.coins}</span>
          </div>

          <!-- Clean Center Menu: Title + Play / Choose Table Shape -->
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;width:90%;max-width:330px;padding:20px 22px;border-radius:18px;background:linear-gradient(160deg,rgba(12,24,48,0.94),rgba(18,38,72,0.94));border:1.5px solid rgba(52,211,153,0.48);box-shadow:0 18px 42px rgba(0,0,0,0.55);margin-top:26px;">
            <h1 style="margin:0;font-size:30px;font-weight:900;background:linear-gradient(135deg,#34d399,#38bdf8,#fbbf24);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">
              🏓 Ping Pong
            </h1>
            <div style="display:flex;flex-direction:column;gap:9px;width:100%;">
              <button type="button" id="pp-start-play" style="width:100%;padding:12px 16px;border:none;border-radius:12px;font-size:16px;font-weight:800;color:#062c1e;background:linear-gradient(135deg,#34d399,#10b981);box-shadow:0 6px 18px rgba(16,185,129,0.4);cursor:pointer;">
                ▶ ابدأ اللعب
              </button>
              <button type="button" id="pp-start-shop" style="width:100%;padding:11px 16px;border:1.5px solid rgba(56,189,248,0.55);border-radius:12px;font-size:14px;font-weight:800;color:#e0f2fe;background:linear-gradient(135deg,rgba(14,165,233,0.32),rgba(37,99,235,0.42));cursor:pointer;">
                🎨 اختيار شكل الطاولة
              </button>
            </div>
          </div>
        </div>
      `;

      overlay.querySelector('#pp-start-play').onclick = () => {
        getAudio();
        playPongAudio('buy');
        startStage(stage);
      };

      overlay.querySelector('#pp-start-shop').onclick = () => {
        getAudio();
        showCustomizationShop();
      };

      viewport.appendChild(overlay);
    }

    function showCustomizationShop() {
      mode = 'shop';
      viewport.querySelectorAll('#pp-start-overlay, #pp-shop-overlay, #pp-result-overlay, .ad-rescue-overlay, .game-over-overlay').forEach(el => el.remove());

      const overlay = document.createElement('div');
      overlay.id = 'pp-shop-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.style.cssText = 'padding:8px;background:rgba(5,10,24,0.82);backdrop-filter:none;';

      function renderShop(statusMsg = '') {
        overlay.innerHTML = `
          <div class="ad-rescue-card" style="max-width:620px;width:98%;max-height:97%;overflow-y:auto;padding:10px 12px;gap:7px;text-align:right;background:linear-gradient(165deg,#0b1730,#14254a);color:#f8fafc;border:1.5px solid rgba(56,189,248,0.45);" dir="rtl">
            <div style="display:flex;justify-content:space-between;align-items:center;width:100%;border-bottom:1px solid rgba(148,163,184,0.22);padding-bottom:5px;">
              <button type="button" id="pp-shop-back" style="padding:5px 11px;border-radius:8px;border:1px solid rgba(56,189,248,0.5);background:rgba(56,189,248,0.16);color:#67e8f9;font-size:11.5px;font-weight:800;cursor:pointer;">
                → رجوع
              </button>
              <div style="font-size:14px;font-weight:900;color:#f8fafc;">🎨 أشكال الطاولات والمضارب</div>
              <div id="pp-shop-coins" style="padding:3px 11px;border-radius:999px;background:rgba(251,191,36,0.16);border:1px solid rgba(251,191,36,0.55);font-size:12px;font-weight:800;color:#fbbf24;">
                🪙 ${saveData.coins}
              </div>
            </div>

            ${statusMsg ? `<div id="pp-shop-msg" style="width:100%;padding:4px 8px;border-radius:7px;background:rgba(52,211,153,0.15);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font-size:11px;font-weight:700;text-align:center;">${statusMsg}</div>` : ''}

            <!-- 7 Paddle Colors & Blade Shapes -->
            <div style="width:100%;background:rgba(7,12,28,0.72);border:1px solid rgba(248,113,113,0.3);border-radius:10px;padding:6px 8px;">
              <div style="font-size:11.5px;font-weight:800;color:#fca5a5;margin-bottom:5px;">🏓 ألوان المضرب (7 أشكال)</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(122px,1fr));gap:5px;">
                ${PADDLES.map(pd => {
                  const active = saveData.equippedPaddle === pd.id;
                  return `
                    <button type="button" class="pp-paddle-btn" data-id="${pd.id}"
                      style="display:flex;align-items:center;justify-content:space-between;gap:5px;padding:5px 7px;border-radius:7px;border:2px solid ${active ? '#34d399' : 'rgba(148,163,184,0.28)'};background:${active ? 'rgba(52,211,153,0.18)' : 'rgba(15,23,48,0.85)'};color:#f8fafc;cursor:pointer;font-size:10.5px;font-weight:700;">
                      <span style="display:inline-flex;align-items:center;gap:5px;">
                        <span style="display:inline-block;width:12px;height:12px;border-radius:${pd.shape === 'hex' ? '3px' : '999px'};background:${pd.faceA};border:1.5px solid ${pd.wood};"></span>
                        <span>${pd.nameAr}</span>
                      </span>
                      <span style="color:${active ? '#4ade80' : '#94a3b8'};font-size:9.5px;">${active ? '✓' : 'اختيار'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 7 Table Colors & Shapes (200 Coins Each) -->
            <div style="width:100%;background:rgba(7,12,28,0.72);border:1px solid rgba(56,189,248,0.3);border-radius:10px;padding:6px 8px;">
              <div style="font-size:11.5px;font-weight:800;color:#67e8f9;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;">
                <span>🟩 ألوان وأشكال الطاولات (7 طاولات)</span>
                <span style="font-size:10.5px;color:#fbbf24;">سعر الطاولة: ${TABLE_PRICE} 🪙</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;">
                ${TABLES.map(tb => {
                  const owned = saveData.ownedTables.includes(tb.id);
                  const equipped = saveData.equippedTable === tb.id;
                  const canBuy = saveData.coins >= tb.price;
                  return `
                    <div style="display:flex;flex-direction:column;justify-content:space-between;gap:4px;padding:6px 7px;border-radius:8px;border:2px solid ${equipped ? '#34d399' : owned ? 'rgba(56,189,248,0.38)' : 'rgba(251,191,36,0.28)'};background:${equipped ? 'rgba(52,211,153,0.14)' : 'rgba(15,23,48,0.85)'};">
                      <div style="display:flex;align-items:center;gap:6px;">
                        <div style="width:26px;height:18px;border-radius:4px;background:linear-gradient(135deg,${tb.surfLight},${tb.surfDark});border:1.5px solid ${tb.trim};flex-shrink:0;"></div>
                        <div>
                          <div style="font-size:10.5px;font-weight:800;color:#f8fafc;">${tb.nameAr}</div>
                          <div style="font-size:9.5px;color:#94a3b8;">${tb.shapeAr}</div>
                        </div>
                      </div>
                      ${owned
                        ? `<button type="button" class="pp-table-equip" data-id="${tb.id}" ${equipped ? 'disabled' : ''} style="width:100%;padding:4px;border:none;border-radius:6px;font-size:10.5px;font-weight:800;cursor:${equipped ? 'default' : 'pointer'};background:${equipped ? 'rgba(52,211,153,0.26)' : 'linear-gradient(135deg,#38bdf8,#0ea5e9)'};color:${equipped ? '#6ee7b7' : '#0f172a'};">${equipped ? '✓ مُجهزة' : 'تجهيز'}</button>`
                        : `<button type="button" class="pp-table-buy" data-id="${tb.id}" ${!canBuy ? 'disabled' : ''} style="width:100%;padding:4px;border:none;border-radius:6px;font-size:10.5px;font-weight:800;cursor:${canBuy ? 'pointer' : 'not-allowed'};background:${canBuy ? 'linear-gradient(135deg,#f59e0b,#eab308)' : '#334155'};color:${canBuy ? '#0f172a' : '#94a3b8'};opacity:${canBuy ? 1 : 0.6};">شراء (${tb.price} 🪙)</button>`
                      }
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        `;

        overlay.querySelector('#pp-shop-back').onclick = () => showStartScreen();

        overlay.querySelectorAll('.pp-paddle-btn').forEach(btn => {
          btn.onclick = () => {
            saveData.equippedPaddle = btn.dataset.id;
            persistSave(false);
            cachedPaddleSignature = '';
            dirtyBackdrop = true;
            render();
            playPongAudio('paddle');
            renderShop('تم تغيير لون المضرب بنجاح!');
          };
        });

        overlay.querySelectorAll('.pp-table-equip').forEach(btn => {
          btn.onclick = () => {
            saveData.equippedTable = btn.dataset.id;
            persistSave(false);
            cachedBgSignature = '';
            dirtyBackdrop = true;
            render();
            playPongAudio('buy');
            renderShop('تم تجهيز الطاولة الجديدة!');
          };
        });

        overlay.querySelectorAll('.pp-table-buy').forEach(btn => {
          btn.onclick = () => {
            const tb = TABLES.find(t => t.id === btn.dataset.id);
            if (!tb || saveData.ownedTables.includes(tb.id) || saveData.coins < tb.price) return;
            saveData.coins -= tb.price;
            saveData.ownedTables.push(tb.id);
            saveData.equippedTable = tb.id;
            persistSave(true);
            syncHUD();
            cachedBgSignature = '';
            dirtyBackdrop = true;
            render();
            playPongAudio('win');
            renderShop(`تم شراء وتجهيز "${tb.nameAr}" مقابل ${tb.price} عملة!`);
          };
        });
      }

      renderShop();
      viewport.appendChild(overlay);
    }

    function finishMatch(won) {
      mode = won ? 'won' : 'lost';
      let earnedCoins = 0;
      let earnedPoints = 0;

      if (won) {
        earnedCoins = STAGE_COIN_REWARD;
        earnedPoints = 100 + Math.max(1, playerScore - aiScore) * 15;
        saveData.coins += earnedCoins;
        saveData.points += earnedPoints;
        saveData.wins += 1;
        saveData.completedStages += 1;
        saveData.stage = stage + 1;
        playPongAudio('win');
      } else {
        saveData.losses += 1;
        playPongAudio('lose');
      }

      persistSave(true);
      if (window.StorageModule) {
        if (won) {
          window.StorageModule.recordWin(gameId, {
            score: saveData.points,
            stage: saveData.stage,
            absoluteCoins: saveData.coins
          });
        } else {
          window.StorageModule.recordLoss(gameId, {
            score: saveData.points,
            stage,
            absoluteCoins: saveData.coins
          });
        }
      }
      syncHUD();
      dirtyBackdrop = true;
      render();

      viewport.querySelectorAll('#pp-result-overlay, .game-over-overlay').forEach(el => el.remove());
      const overlay = document.createElement('div');
      overlay.id = 'pp-result-overlay';
      overlay.className = 'game-over-overlay';
      overlay.style.backdropFilter = 'none';

      if (won) {
        overlay.innerHTML = `
          <div class="game-over-card" dir="rtl" style="max-width:360px;">
            <div class="new-record-tag">+${earnedCoins} 🪙 · +${earnedPoints} نقطة</div>
            <h2 class="game-over-title" style="color:#10b981;">🏆 فزت بالمرحلة ${stage}!</h2>
            <div class="game-over-score-row">
              <div class="go-stat"><span class="stat-lbl">النتيجة</span><span class="stat-num" dir="ltr">${playerScore} - ${aiScore}</span></div>
              <div class="go-stat"><span class="stat-lbl">العملات</span><span class="stat-num" style="color:#f59e0b;">🪙 ${saveData.coins}</span></div>
              <div class="go-stat"><span class="stat-lbl">النقاط</span><span class="stat-num" style="color:#38bdf8;">${saveData.points}</span></div>
            </div>
            <div style="display:flex;gap:8px;width:100%;">
              <button type="button" class="stage-btn-primary restart-btn" id="pp-next-stage-btn" style="flex:1;">المرحلة التالية (${stage + 1}) →</button>
              <button type="button" class="stage-btn-secondary restart-btn" id="pp-win-menu-btn">القائمة</button>
            </div>
          </div>
        `;
        viewport.appendChild(overlay);
        const nextBtn = overlay.querySelector('#pp-next-stage-btn');
        nextBtn.onclick = () => {
          const advance = () => {
            waitingInterstitial = false;
            startStage(stage + 1);
          };
          if (window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            waitingInterstitial = true;
            nextBtn.disabled = true;
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'pong_every_stage',
              onClose: advance
            });
          } else {
            advance();
          }
        };
        overlay.querySelector('#pp-win-menu-btn').onclick = () => showStartScreen();
      } else {
        overlay.innerHTML = `
          <div class="game-over-card" dir="rtl" style="max-width:350px;">
            <h2 class="game-over-title" style="color:#ef4444;">❌ خسرت المرحلة ${stage}</h2>
            <div class="game-over-score-row">
              <div class="go-stat"><span class="stat-lbl">النتيجة</span><span class="stat-num" dir="ltr">${playerScore} - ${aiScore}</span></div>
              <div class="go-stat"><span class="stat-lbl">رصيدك</span><span class="stat-num" style="color:#f59e0b;">🪙 ${saveData.coins}</span></div>
            </div>
            <div style="display:flex;gap:8px;width:100%;">
              <button type="button" class="stage-btn-primary restart-btn" id="pp-retry-stage-btn" style="flex:1;">↻ إعادة المرحلة</button>
              <button type="button" class="stage-btn-secondary restart-btn" id="pp-loss-menu-btn">القائمة</button>
            </div>
          </div>
        `;
        viewport.appendChild(overlay);
        overlay.querySelector('#pp-retry-stage-btn').onclick = () => startStage(stage);
        overlay.querySelector('#pp-loss-menu-btn').onclick = () => showStartScreen();
      }
    }

    function predictAiTargetY() {
      if (ball.vx <= 0) return H * 0.5;
      const distX = PAD_X2 - ball.x;
      const frames = distX / Math.max(0.5, ball.vx);
      let predY = ball.y + ball.vy * frames;
      const minY = TABLE_PAD + ball.radius;
      const maxY = H - TABLE_PAD - ball.radius;
      const span = maxY - minY;
      while (predY < minY || predY > maxY) {
        if (predY < minY) predY = minY + (minY - predY);
        if (predY > maxY) predY = maxY - (predY - maxY);
        if (span <= 0) break;
      }
      return predY;
    }

    function stepSimulation(dt) {
      if (mode !== 'playing' || waitingInterstitial) return;
      const fScale = Math.min(2.0, Math.max(0.3, dt * 60));
      const diff = getStageDifficulty(stage);

      // Fast responsive player keyboard steering
      p1.prevY = p1.y;
      if (keysDown.has('w') || keysDown.has('arrowup')) {
        p1.y = Math.max(TABLE_PAD, p1.y - 11.5 * fScale);
      }
      if (keysDown.has('s') || keysDown.has('arrowdown')) {
        p1.y = Math.min(H - TABLE_PAD - paddleH, p1.y + 11.5 * fScale);
      }
      const p1Vel = p1.y - p1.prevY;
      const targetP1Tilt = Math.max(-0.16, Math.min(0.16, p1Vel * 0.015));
      p1.tilt += (targetP1Tilt - p1.tilt) * Math.min(1, 0.25 * fScale);

      if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

      if (servePauseTimer > 0) {
        servePauseTimer = Math.max(0, servePauseTimer - dt);
        return;
      }

      const prevBallX = ball.x;
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 5) ball.trail.shift();

      ball.x += ball.vx * fScale;
      ball.y += ball.vy * fScale;
      ball.spinAngle += ball.spinVel * fScale;
      ball.arcPhase = (ball.arcPhase + 0.085 * fScale) % (Math.PI * 2);

      const spdRatio = Math.hypot(ball.vx, ball.vy) / 5.5;

      if ((prevBallX < W / 2 && ball.x >= W / 2) || (prevBallX > W / 2 && ball.x <= W / 2)) {
        netSway = (ball.vx > 0 ? 1 : -1) * Math.min(5.0, spdRatio * 2.4);
      }
      netSway *= Math.pow(0.86, fScale);

      if (ball.y - ball.radius <= TABLE_PAD) {
        ball.y = TABLE_PAD + ball.radius;
        ball.vy = Math.abs(ball.vy);
        ball.spinVel = -ball.spinVel * 0.9;
        ripples.push({ x: ball.x, y: TABLE_PAD + 2, r: 4, alpha: 0.85, col: 'rgba(255,255,255,0.8)' });
        playPongAudio('table', spdRatio);
      } else if (ball.y + ball.radius >= H - TABLE_PAD) {
        ball.y = H - TABLE_PAD - ball.radius;
        ball.vy = -Math.abs(ball.vy);
        ball.spinVel = -ball.spinVel * 0.9;
        ripples.push({ x: ball.x, y: H - TABLE_PAD - 2, r: 4, alpha: 0.85, col: 'rgba(255,255,255,0.8)' });
        playPongAudio('table', spdRatio);
      }

      // Smoothly Damped AI Paddle Tracking (Zero deadzone jitter or high-frequency tremor!)
      p2.prevY = p2.y;
      const rawTargetY = ball.vx > 0
        ? (ball.y * (1 - diff.aiPredictFactor) + predictAiTargetY() * diff.aiPredictFactor + aiShotBias)
        : (H * 0.5);
      const desiredTop = Math.max(TABLE_PAD, Math.min(H - TABLE_PAD - paddleH, rawTargetY - paddleH * 0.5));
      const deltaY = desiredTop - p2.y;
      const maxAiStep = diff.aiSpeed * fScale;
      if (Math.abs(deltaY) <= 0.35) {
        p2.y = desiredTop;
      } else {
        const smoothStep = Math.sign(deltaY) * Math.min(maxAiStep, Math.max(0.25, Math.abs(deltaY) * 0.20 * fScale));
        p2.y = Math.max(TABLE_PAD, Math.min(H - TABLE_PAD - paddleH, p2.y + smoothStep));
      }
      const p2Vel = p2.y - p2.prevY;
      const targetP2Tilt = Math.max(-0.14, Math.min(0.14, -p2Vel * 0.014));
      p2.tilt += (targetP2Tilt - p2.tilt) * Math.min(1, 0.20 * fScale);

      p1.kick *= Math.pow(0.76, fScale);
      p2.kick *= Math.pow(0.76, fScale);

      const padDef = getPaddleDef();
      if (ball.x - ball.radius <= PAD_X1 + paddleW && ball.x > PAD_X1 - 8 &&
          ball.y + ball.radius >= p1.y && ball.y - ball.radius <= p1.y + paddleH && ball.vx < 0) {
        ball.x = PAD_X1 + paddleW + ball.radius;
        ball.vx = Math.min(diff.maxSpeed, -ball.vx * diff.accel);
        const hitOffset = (ball.y - (p1.y + paddleH / 2)) / (paddleH / 2);
        const padVel = p1Vel * 0.22;
        ball.vy = Math.max(-6.8, Math.min(6.8, hitOffset * 4.8 + padVel));
        ball.spinVel = hitOffset * 0.28 + padVel * 0.08;
        p1.kick = -6;
        pickAiShotBias();
        ripples.push({ x: PAD_X1 + paddleW, y: ball.y, r: 4, alpha: 0.9, col: padDef.ripple });
        playPongAudio('paddle', spdRatio);
      }

      if (ball.x + ball.radius >= PAD_X2 && ball.x < PAD_X2 + paddleW + 8 &&
          ball.y + ball.radius >= p2.y && ball.y - ball.radius <= p2.y + paddleH && ball.vx > 0) {
        ball.x = PAD_X2 - ball.radius;
        ball.vx = Math.max(-diff.maxSpeed, -ball.vx * diff.accel);
        const hitOffset = (ball.y - (p2.y + paddleH / 2)) / (paddleH / 2);
        const aimPush = stage >= 4 ? (p1.y + paddleH * 0.5 < H * 0.5 ? 0.55 : -0.55) : 0;
        ball.vy = Math.max(-6.8, Math.min(6.8, (hitOffset + aimPush) * 4.4));
        ball.spinVel = -hitOffset * 0.26;
        p2.kick = 6;
        ripples.push({ x: PAD_X2, y: ball.y, r: 4, alpha: 0.85, col: 'rgba(226,232,240,0.85)' });
        playPongAudio('paddle', spdRatio);
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].r += 1.45 * fScale;
        ripples[i].alpha -= 0.055 * fScale;
        if (ripples[i].alpha <= 0) ripples.splice(i, 1);
      }

      if (ball.x < -ball.radius - 4) {
        aiScore += 1;
        syncHUD();
        if (aiScore >= WIN_GOALS) {
          finishMatch(false);
          return;
        }
        bannerText = 'هدف للخصم!';
        bannerTimer = 0.85;
        playPongAudio('lose');
        launchServe(false);
      } else if (ball.x > W + ball.radius + 4) {
        playerScore += 1;
        syncHUD();
        if (playerScore >= WIN_GOALS) {
          finishMatch(true);
          return;
        }
        bannerText = `هدف لك! (${playerScore} - ${aiScore})`;
        bannerTimer = 0.85;
        playPongAudio('score');
        launchServe(true);
      }
    }

    function render() {
      rebuildStaticTableCache();
      rebuildPaddleSprites();

      // 1. Blit pre-rendered static tabletop surface in 1 call (zero per-frame gradient allocations!)
      ctx.drawImage(bgCache, 0, 0, W, H);

      // 2. Center Net with Shadow & Chrome Posts
      const netX = W / 2 + netSway * 0.45;
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(netX + 2, TABLE_PAD - 4, 9, H - (TABLE_PAD - 4) * 2);

      ctx.fillStyle = 'rgba(15,23,42,0.58)';
      ctx.fillRect(netX - 3, TABLE_PAD - 6, 6, H - (TABLE_PAD - 6) * 2);

      ctx.strokeStyle = 'rgba(241,245,249,0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let ny = TABLE_PAD - 4; ny <= H - TABLE_PAD + 4; ny += 6) {
        ctx.moveTo(netX - 3, ny);
        ctx.lineTo(netX + 3, ny);
      }
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(netX - 1.5, TABLE_PAD - 6, 3, H - (TABLE_PAD - 6) * 2);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(netX - 4.5, TABLE_PAD - 11, 9, 8);
      ctx.fillRect(netX - 4.5, H - TABLE_PAD + 3, 9, 8);

      // 3. Impact Ripples
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.strokeStyle = rp.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Pre-rendered Rackets with Smoothed Tilt
      ctx.save();
      ctx.translate(PAD_X1 + paddleW * 0.5 + p1.kick, p1.y + paddleH * 0.5);
      if (Math.abs(p1.tilt) > 0.002) ctx.rotate(p1.tilt);
      ctx.drawImage(p1Sprite, -RACKET_W * 0.5, -RACKET_H * 0.5, RACKET_W, RACKET_H);
      ctx.restore();

      ctx.save();
      ctx.translate(PAD_X2 + paddleW * 0.5 + p2.kick, p2.y + paddleH * 0.5);
      if (Math.abs(p2.tilt) > 0.002) ctx.rotate(p2.tilt);
      ctx.drawImage(p2Sprite, -RACKET_W * 0.5, -RACKET_H * 0.5, RACKET_W, RACKET_H);
      ctx.restore();

      // 5. Ball Trail + Cached 3D Sphere Sprite
      for (let i = 0; i < ball.trail.length; i++) {
        const t = ball.trail[i];
        const a = ((i + 1) / ball.trail.length) * 0.22;
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, ball.radius * (0.52 + (i / ball.trail.length) * 0.42), 0, Math.PI * 2);
        ctx.fill();
      }

      const loft = Math.abs(Math.sin(ball.arcPhase)) * 5.2;
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(ball.x + 5 + loft * 0.7, ball.y + 7 + loft * 0.7, ball.radius * 0.9, ball.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawScale = (ball.radius + loft * 0.14) / 8.5;
      const bSz = BALL_SPRITE_SZ * drawScale;
      ctx.drawImage(ballSprite, ball.x - bSz * 0.5, ball.y - bSz * 0.5, bSz, bSz);

      const drawR = ball.radius + loft * 0.14;
      const sx = ball.x + Math.cos(ball.spinAngle) * (drawR * 0.44);
      const sy = ball.y + Math.sin(ball.spinAngle) * (drawR * 0.44);
      ctx.fillStyle = 'rgba(249,115,22,0.82)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (bannerTimer > 0 && bannerText) {
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.82)';
        ctx.beginPath();
        ctx.roundRect(W * 0.5 - 110, 28, 220, 32, 16);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251,191,36,0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bannerText, W * 0.5, 44);
        ctx.restore();
      }
    }

    function loop(now = performance.now()) {
      const dt = Math.min(0.035, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (mode === 'playing') {
        stepSimulation(dt);
        render();
      } else if (dirtyBackdrop) {
        dirtyBackdrop = false;
        render();
      }
      animId = requestAnimationFrame(loop);
    }

    function updatePlayerFromClientY(clientY) {
      if (mode !== 'playing') return;
      const rect = canvas.getBoundingClientRect();
      const mouseY = ((clientY - rect.top) / (rect.height || 1)) * H;
      p1.prevY = p1.y;
      p1.y = Math.max(TABLE_PAD, Math.min(H - TABLE_PAD - paddleH, mouseY - paddleH / 2));
    }

    function handlePointerMove(e) {
      updatePlayerFromClientY(e.clientY);
    }

    function handleKeyDown(e) {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 's' || k === 'arrowup' || k === 'arrowdown') {
        keysDown.add(k);
        if (mode === 'playing') e.preventDefault();
      }
    }

    function handleKeyUp(e) {
      keysDown.delete(e.key.toLowerCase());
    }

    viewport.addEventListener('pointermove', handlePointerMove);
    viewport.addEventListener('pointerdown', handlePointerMove);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    if (menuBtn) {
      menuBtn.onclick = () => {
        menuBtn.blur();
        showStartScreen();
      };
    }

    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        saveData.muted = !saveData.muted;
        persistSave(false);
        syncHUD();
      };
    }

    showStartScreen();
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey: (key) => {
        if (mode !== 'playing') return;
        const k = key.toLowerCase();
        p1.prevY = p1.y;
        if (k === 'arrowup' || k === 'w') p1.y = Math.max(TABLE_PAD, p1.y - 38);
        if (k === 'arrowdown' || k === 's') p1.y = Math.min(H - TABLE_PAD - paddleH, p1.y + 38);
      },
      destroy: () => {
        cancelAnimationFrame(animId);
        viewport.removeEventListener('pointermove', handlePointerMove);
        viewport.removeEventListener('pointerdown', handlePointerMove);
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        if (audioCtx) {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      },
      _debug: {
        getState: () => ({
          stage,
          mode,
          playerScore,
          aiScore,
          coins: saveData.coins,
          points: saveData.points,
          completedStages: saveData.completedStages,
          equippedTable: saveData.equippedTable,
          equippedPaddle: saveData.equippedPaddle,
          ownedTables: [...saveData.ownedTables],
          diff: getStageDifficulty(stage),
          tablesCount: TABLES.length,
          paddlesCount: PADDLES.length,
          rankings: getGlobalRankings(),
          p1Y: p1.y,
          p2Y: p2.y,
          p2Tilt: p2.tilt
        }),
        giveCoins: (n) => {
          saveData.coins = Math.max(0, saveData.coins + n);
          persistSave(true);
          syncHUD();
        },
        scorePlayerGoal: () => {
          playerScore += 1;
          syncHUD();
          if (playerScore >= WIN_GOALS) finishMatch(true);
        },
        scoreAiGoal: () => {
          aiScore += 1;
          syncHUD();
          if (aiScore >= WIN_GOALS) finishMatch(false);
        },
        stepSimAndTestAiStability: () => {
          servePauseTimer = 0;
          ball.x = W * 0.5;
          ball.y = H * 0.35;
          ball.vx = 4.2;
          ball.vy = 0;
          aiShotBias = 0;
          let reversals = 0;
          let prevSign = 0;
          for (let i = 0; i < 60; i++) {
            const before = p2.y;
            stepSimulation(0.016);
            const delta = p2.y - before;
            const sign = Math.abs(delta) > 0.05 ? Math.sign(delta) : 0;
            if (sign !== 0 && prevSign !== 0 && sign !== prevSign) reversals++;
            if (sign !== 0) prevSign = sign;
            render();
          }
          return { reversals, finalP2Y: p2.y, finalP2Tilt: p2.tilt };
        },
        startStage,
        showStartScreen,
        showCustomizationShop
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.PingPongGame = PingPongGame;
}
