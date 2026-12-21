/**
 * ArcadeNexus - 3D Harvest Valley (Stylized 3D Low-Poly Farm Simulator)
 *
 * Upgraded WebGL Agricultural Simulator (100% offline / zero external libs):
 * - Palette & Atmosphere: Sunny sky gradient (#87CEEB -> #E0F6FF), floating white low-poly clouds,
 *   fresh meadow grass (#76C84D - #5DA638), warm tilled earth (#8B5A2B / #5C3A21), red barns (#BC4749 + #F2E9E4),
 *   metallic gray silo (#ADB5BD), farm red harvester (#D62828 / #FCBF49 / #2B2D42), wooden fenced plots.
 * - Real 3D Quaternius Packs: Wheat, Sweet Corn, Ripe Tomatoes, Pumpkins (with 3-stage regrowth sprout->growing->mature),
 *   3D Meadow Grass & Wildflowers, Fruit Trees, Oak/Pine Trees, Barns, Coops, Silo, Windmills & Fences.
 * - Mechanics: Harvest -> Sell into Silo -> Upgrade (1.55^level scaling: Blade, Speed, Cargo, Yield)
 *   -> Unlock Adjacent Fields ($500 Corn, $1,100 Tomato, $2,000 Pumpkin) -> XP Prestige + Helper Drones.
 */

const HarvestValleyGame = (function () {
  'use strict';

  const STORAGE_KEY = 'arcadenexus_harvest_save';
  const STYLE_ID = 'harvest-valley-v2-styles';

  // Fenced Crop Plots Configuration (Ordered Progression)
  const CROP_FIELDS = [
    {
      id: 'wheat',
      name: 'Golden Wheat',
      shortName: 'Wheat',
      icon: '🌾',
      mesh: 'wheat',
      sproutMesh: 'wheat_sprout',
      scale: 15.6,
      sproutScale: 13.6,
      baseYield: 2,
      marketPrice: 2,
      regrowSec: 5.2,
      xpPerUnit: 2,
      unlockCost: 0,
      tint: [1.05, 1.02, 0.96],
      sproutTint: [0.95, 1.10, 0.90],
      growingTint: [0.85, 1.12, 0.65],
      particleColor: [0.96, 0.77, 0.26], // #F5C542
      badgeColor: '#F5C542',
      bounds: { minX: 336, maxX: 560, minZ: 112, maxZ: 280 },
      gatePad: null
    },
    {
      id: 'corn',
      name: 'Sweet Corn',
      shortName: 'Corn',
      icon: '🌽',
      mesh: 'corn',
      sproutMesh: 'corn_sprout',
      scale: 11.6,
      sproutScale: 12.2,
      baseYield: 3,
      marketPrice: 4,
      regrowSec: 7.5,
      xpPerUnit: 3,
      unlockCost: 500,
      tint: [1.04, 1.04, 0.98],
      sproutTint: [1.0, 1.08, 0.94],
      growingTint: [0.78, 1.05, 0.62],
      particleColor: [0.98, 0.88, 0.29], // #F9E04B
      badgeColor: '#F9E04B',
      bounds: { minX: 336, maxX: 560, minZ: 392, maxZ: 560 },
      gatePad: { x: 318, z: 476, radius: 24 }
    },
    {
      id: 'tomato',
      name: 'Ripe Tomatoes',
      shortName: 'Tomatoes',
      icon: '🍅',
      mesh: 'tomato',
      sproutMesh: 'tomato_sprout',
      scale: 12.4,
      sproutScale: 12.2,
      baseYield: 4,
      marketPrice: 6,
      regrowSec: 9.5,
      xpPerUnit: 4,
      unlockCost: 1100,
      tint: [1.05, 1.02, 1.0],
      sproutTint: [1.0, 1.08, 0.95],
      growingTint: [0.65, 1.05, 0.58],
      particleColor: [0.90, 0.22, 0.27], // #E63946
      badgeColor: '#E63946',
      bounds: { minX: 668, maxX: 892, minZ: 112, maxZ: 280 },
      gatePad: { x: 650, z: 196, radius: 24 }
    },
    {
      id: 'pumpkin',
      name: 'Pumpkins',
      shortName: 'Pumpkins',
      icon: '🎃',
      mesh: 'pumpkin',
      sproutMesh: 'pumpkin_sprout',
      scale: 14.4,
      sproutScale: 14.8,
      baseYield: 5,
      marketPrice: 10,
      regrowSec: 12.0,
      xpPerUnit: 6,
      unlockCost: 2000,
      tint: [1.06, 1.02, 0.96],
      sproutTint: [1.0, 1.06, 0.92],
      growingTint: [0.76, 1.06, 0.54],
      particleColor: [0.96, 0.55, 0.02], // #F48C06
      badgeColor: '#F48C06',
      bounds: { minX: 668, maxX: 892, minZ: 392, maxZ: 560 },
      gatePad: { x: 650, z: 476, radius: 24 }
    }
  ];

  // Upgrade Definitions using Exponential Cost Curve: BaseCost * (1.55 ^ level)
  const UPGRADE_DEFS = {
    cutter: {
      key: 'cutter',
      title: 'Blade Width',
      desc: 'Wider front cutter swath',
      icon: '✂️',
      baseCost: 30,
      maxLevel: 10,
      accent: '#EF4444'
    },
    speed: {
      key: 'speed',
      title: 'Tractor Engine',
      desc: 'Faster speed & sharper turns',
      icon: '⚡',
      baseCost: 35,
      maxLevel: 10,
      accent: '#F59E0B'
    },
    capacity: {
      key: 'capacity',
      title: 'Cargo Hopper',
      desc: 'Bigger grain trailer capacity',
      icon: '📦',
      baseCost: 25,
      maxLevel: 10,
      accent: '#3B82F6'
    },
    profit: {
      key: 'profit',
      title: 'Harvest Yield',
      desc: 'Boost crops cut & coin multiplier',
      icon: '💰',
      baseCost: 45,
      maxLevel: 10,
      accent: '#10B981'
    }
  };

  function getUpgradeCost(key, lvl) {
    const def = UPGRADE_DEFS[key];
    if (!def || lvl >= def.maxLevel) return Infinity;
    return Math.round(def.baseCost * Math.pow(1.55, lvl));
  }

  function getXpThreshold(level) {
    if (level <= 1) return 0;
    const table = [0, 0, 120, 340, 720, 1350, 2300, 3600, 5400];
    if (level < table.length) return table[level];
    return Math.round(5400 * Math.pow(1.5, level - 8));
  }

  // ========================================================================
  // Matrix Math Helpers (Column-Major Float32)
  // ========================================================================
  function mat4Create() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  function mat4Multiply(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4]     = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
      out[c * 4 + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
      out[c * 4 + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
      out[c * 4 + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
    }
    return out;
  }

  function mat4Perspective(out, fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = (2 * far * near) * nf; out[15] = 0;
    return out;
  }

  function mat4LookAt(out, ex, ey, ez, tx, ty, tz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz;
    const zLen = Math.hypot(zx, zy, zz) || 1;
    zx /= zLen; zy /= zLen; zz /= zLen;

    let xx = zz, xz = -zx;
    const xLen = Math.hypot(xx, xz) || 1;
    xx /= xLen; xz /= xLen;

    const yx = zy * xz;
    const yy = zz * xx - zx * xz;
    const yz = -zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = 0;  out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * ex + xz * ez);
    out[13] = -(yx * ex + yy * ey + yz * ez);
    out[14] = -(zx * ex + zy * ey + zz * ez);
    out[15] = 1;
    return out;
  }

  function mat4SetTRS(m, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    const cy = Math.cos(ry), sy_ = Math.sin(ry);
    const cx = Math.cos(rx), sx_ = Math.sin(rx);
    const cz = Math.cos(rz), sz_ = Math.sin(rz);

    const r00 = cy * cz + sy_ * sx_ * sz_;
    const r01 = cx * sz_;
    const r02 = -sy_ * cz + cy * sx_ * sz_;

    const r10 = -cy * sz_ + sy_ * sx_ * cz;
    const r11 = cx * cz;
    const r12 = sy_ * sz_ + cy * sx_ * cz;

    const r20 = sy_ * cx;
    const r21 = -sx_;
    const r22 = cy * cx;

    m[0] = r00 * sx; m[1] = r01 * sx; m[2] = r02 * sx; m[3] = 0;
    m[4] = r10 * sy; m[5] = r11 * sy; m[6] = r12 * sy; m[7] = 0;
    m[8] = r20 * sz; m[9] = r21 * sz; m[10] = r22 * sz; m[11] = 0;
    m[12] = tx; m[13] = ty; m[14] = tz; m[15] = 1;
    return m;
  }

  function mat4TRS(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    return mat4SetTRS(mat4Create(), tx, ty, tz, rx, ry, rz, sx, sy, sz);
  }

  const _mRoot = mat4Create();
  const _mSub = mat4Create();
  const _mTmp = mat4Create();
  const _mChild = mat4Create();

  function mat3NormalFromMat4(out, m) {
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (Math.abs(det) < 1e-8) {
      out.set([1, 0, 0, 0, 1, 0, 0, 0, 1]);
      return out;
    }
    det = 1.0 / det;
    out[0] = b01 * det;
    out[1] = (-a22 * a01 + a02 * a21) * det;
    out[2] = (a12 * a01 - a02 * a11) * det;
    out[3] = b11 * det;
    out[4] = (a22 * a00 - a02 * a20) * det;
    out[5] = (-a12 * a00 + a02 * a10) * det;
    out[6] = b21 * det;
    out[7] = (-a21 * a00 + a01 * a20) * det;
    out[8] = (a11 * a00 - a01 * a10) * det;
    return out;
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function createBoxData(w, h, d, r, g, b) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const faces = [
      { n: [0, 1, 0], pts: [[-hw, hh, -hd], [-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd]] },
      { n: [0, -1, 0], pts: [[-hw, -hh, hd], [-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd]] },
      { n: [0, 0, 1], pts: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]] },
      { n: [0, 0, -1], pts: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]] },
      { n: [1, 0, 0], pts: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]] },
      { n: [-1, 0, 0], pts: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]] }
    ];
    const pos = [], norm = [], col = [], idx = [];
    let vc = 0;
    for (const f of faces) {
      for (const p of f.pts) {
        pos.push(p[0], p[1], p[2]);
        norm.push(f.n[0], f.n[1], f.n[2]);
        col.push(r, g, b);
      }
      idx.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
      vc += 4;
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), idx: new Uint16Array(idx) };
  }

  function createPlaneData(w, d, r, g, b) {
    const hw = w / 2, hd = d / 2;
    return {
      pos: new Float32Array([-hw, 0, -hd, -hw, 0, hd, hw, 0, hd, hw, 0, -hd]),
      norm: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
      col: new Uint8Array([r, g, b, r, g, b, r, g, b, r, g, b]),
      idx: new Uint16Array([0, 1, 2, 0, 2, 3])
    };
  }

  function texRand(seed) {
    const x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .hv-stage {
        position: relative;
        width: 100%;
        height: 100%;
        min-height: 440px;
        container-type: inline-size;
        overflow: hidden;
        user-select: none;
        touch-action: none;
        background: linear-gradient(180deg, #87CEEB 0%, #E0F6FF 100%);
        font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
      }
      .hv-gl-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
      }
      .hv-2d-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      .hv-hud-tl {
        position: absolute;
        top: 12px;
        left: 12px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        z-index: 12;
        pointer-events: none;
      }
      .hv-hud-tr {
        position: absolute;
        top: 12px;
        right: 12px;
        display: flex;
        align-items: center;
        gap: 7px;
        z-index: 12;
      }
      .hv-hud-bc {
        position: absolute;
        bottom: 14px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 8px;
        z-index: 12;
      }
      .hv-pill {
        background: rgba(255, 255, 255, 0.94);
        color: #1E293B;
        border: 1.5px solid #FFFFFF;
        border-radius: 999px;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);
        padding: 6px 13px;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 13px;
        font-weight: 800;
        pointer-events: auto;
        transition: transform 0.12s ease;
      }
      .hv-pill-btn {
        cursor: pointer;
        border: 1.5px solid rgba(255, 255, 255, 0.96);
      }
      .hv-pill-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.18);
      }
      .hv-pill-btn:active {
        transform: scale(0.96);
      }
      .hv-coin-pill.pop {
        animation: hvCoinPop 0.28s ease;
      }
      @keyframes hvCoinPop {
        0% { transform: scale(1); }
        45% { transform: scale(1.16); }
        100% { transform: scale(1); }
      }
      .hv-upgrade-ready {
        background: rgba(254, 249, 195, 0.94);
        border-color: #FACC15;
        box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.35), 0 8px 18px rgba(15, 23, 42, 0.16);
      }
      .hv-sell-active {
        background: rgba(220, 252, 231, 0.94);
        border-color: #4ADE80;
        color: #166534;
      }
      .hv-bar-track {
        width: 58px;
        height: 7px;
        background: rgba(15, 23, 42, 0.12);
        border-radius: 999px;
        overflow: hidden;
      }
      .hv-bar-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        transition: width 0.2s ease, background-color 0.2s ease;
      }
      .hv-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #EF4444;
        animation: hvDotPulse 1s infinite;
      }
      @keyframes hvDotPulse {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.4); opacity: 0.7; }
      }
      .hv-icon-btn {
        padding: 6px 10px;
        font-size: 14px;
      }
      .hv-shop-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(15, 23, 42, 0.56);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
        z-index: 30;
      }
      .hv-shop-card {
        width: 100%;
        max-width: 480px;
        max-height: 94%;
        overflow-y: auto;
        background: rgba(255, 255, 255, 0.96);
        border-radius: 20px;
        border: 2px solid #FFFFFF;
        box-shadow: 0 24px 48px rgba(15, 23, 42, 0.28);
        padding: 14px 16px;
        color: #1E293B;
      }
      .hv-shop-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 7px 11px;
        border-radius: 12px;
        background: #F8FAFC;
        border: 1px solid #E2E8F0;
      }
      .hv-field-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
      }
      .hv-field-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 5px;
        padding: 8px 6px;
        border-radius: 12px;
        border: 1px solid #E2E8F0;
      }
      .hv-buy-btn {
        border: none;
        border-radius: 999px;
        padding: 7px 14px;
        font-size: 12px;
        font-weight: 800;
        color: #FFFFFF;
        background: linear-gradient(135deg, #22C55E, #16A34A);
        box-shadow: 0 4px 10px rgba(22, 163, 74, 0.28);
        cursor: pointer;
        white-space: nowrap;
      }
      .hv-buy-btn:disabled {
        background: #CBD5E1;
        color: #64748B;
        box-shadow: none;
        cursor: not-allowed;
      }
      @container (max-width: 580px) {
        .hv-hud-tl { top: 8px; left: 8px; gap: 5px; max-width: calc(50% - 10px); }
        .hv-hud-tr { top: 8px; right: 8px; gap: 4px; max-width: calc(50% - 10px); flex-wrap: wrap; justify-content: flex-end; }
        .hv-pill { padding: 4px 8px; font-size: 11px; gap: 4px; }
        .hv-icon-btn { padding: 4px 7px; font-size: 12px; }
        .hv-bar-track { width: 28px; height: 6px; }
      }
    `;
    document.head.appendChild(style);
  }

  function create(container) {
    const gameId = '2048';
    injectStyles();

    // Load Persistent State
    let coins = 0;
    let totalEarned = 0;
    let xp = 0;
    let playerLevel = 1;
    let muted = false;
    let upgradeLevels = { cutter: 0, speed: 0, capacity: 0, profit: 0 };
    let unlockedFields = ['wheat'];

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.coins === 'number') coins = Math.max(0, Math.floor(saved.coins));
      if (typeof saved.totalEarned === 'number') totalEarned = Math.max(0, Math.floor(saved.totalEarned));
      if (typeof saved.xp === 'number') xp = Math.max(0, Math.floor(saved.xp));
      if (typeof saved.muted === 'boolean') muted = saved.muted;
      if (saved.upgradeLevels && typeof saved.upgradeLevels === 'object') {
        for (const k of Object.keys(UPGRADE_DEFS)) {
          const val = Number(saved.upgradeLevels[k]);
          if (Number.isFinite(val)) {
            upgradeLevels[k] = Math.max(0, Math.min(UPGRADE_DEFS[k].maxLevel, Math.floor(val)));
          }
        }
      }
      if (Array.isArray(saved.unlockedFields)) {
        const validIds = new Set(CROP_FIELDS.map(f => f.id));
        const filtered = saved.unlockedFields.filter(id => validIds.has(id));
        if (!filtered.includes('wheat')) filtered.unshift('wheat');
        unlockedFields = filtered;
      }
    } catch (_) {}

    function recomputePlayerLevel() {
      let lvl = 1;
      while (xp >= getXpThreshold(lvl + 1)) lvl++;
      playerLevel = lvl;
    }
    recomputePlayerLevel();

    let lastSaveMs = 0;
    let savePending = false;
    function saveProgress(immediate = false) {
      const now = performance.now();
      if (!immediate && now - lastSaveMs < 1500) {
        savePending = true;
        return;
      }
      lastSaveMs = now;
      savePending = false;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          coins,
          totalEarned,
          xp,
          muted,
          upgradeLevels,
          unlockedFields
        }));
      } catch (_) {}
      if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
        window.StorageModule.saveHighScore(gameId, totalEarned);
      }
    }

    // Build Minimal Unobstructed Stage & Light Pill HUD
    container.innerHTML = `
      <div class="active-game-container" style="background:transparent;">
        <div class="hv-stage" id="hv-stage">
          <canvas class="hv-gl-canvas" id="hv-gl-canvas"></canvas>
          <canvas class="hv-2d-canvas" id="hv-2d-canvas"></canvas>

          <div class="hv-hud-tl">
            <div class="hv-pill hv-coin-pill" id="hv-coin-pill">
              <span style="font-size:16px;line-height:1;">🪙</span>
              <span id="hv-coins-val">0</span>
            </div>
            <div class="hv-pill">
              <span id="hv-lvl-badge" style="color:#15803D;">Lv.1</span>
              <div class="hv-bar-track"><div class="hv-bar-fill" id="hv-xp-fill" style="background:#22C55E;"></div></div>
              <span id="hv-drone-pill" style="display:none;font-size:11px;color:#0284C7;"></span>
            </div>
          </div>

          <div class="hv-hud-tr">
            <div class="hv-pill" id="hv-cargo-pill">
              <span style="font-size:15px;line-height:1;">🌾</span>
              <span id="hv-cargo-val">0 / 40</span>
              <div class="hv-bar-track"><div class="hv-bar-fill" id="hv-cargo-fill" style="background:#F59E0B;"></div></div>
            </div>
            <button type="button" class="hv-pill hv-pill-btn hv-icon-btn" id="hv-cam-btn" title="Switch 3D Camera (C)">🎥</button>
            <button type="button" class="hv-pill hv-pill-btn hv-icon-btn" id="hv-mute-btn" title="Sound On/Off (M)">${muted ? '🔇' : '🔊'}</button>
            <button type="button" class="hv-pill hv-pill-btn hv-icon-btn" id="hv-reset-btn" title="Reset Farm">↻</button>
          </div>

          <div class="hv-hud-bc">
            <button type="button" class="hv-pill hv-pill-btn" id="hv-shop-btn">
              <span>⚙️ Upgrades</span>
              <span class="hv-dot" id="hv-upgrade-dot" style="display:none;"></span>
            </button>
            <button type="button" class="hv-pill hv-pill-btn" id="hv-sell-shortcut" style="display:none;">
              <span>🏠 Barn • Sell</span>
            </button>
          </div>
        </div>
      </div>
    `;

    const stageEl = container.querySelector('#hv-stage');
    const glCanvas = container.querySelector('#hv-gl-canvas');
    const hudCanvas = container.querySelector('#hv-2d-canvas');
    const hudCtx = hudCanvas.getContext('2d');

    const coinPillEl = container.querySelector('#hv-coin-pill');
    const coinsValEl = container.querySelector('#hv-coins-val');
    const lvlBadgeEl = container.querySelector('#hv-lvl-badge');
    const xpFillEl = container.querySelector('#hv-xp-fill');
    const dronePillEl = container.querySelector('#hv-drone-pill');
    const cargoPillEl = container.querySelector('#hv-cargo-pill');
    const cargoValEl = container.querySelector('#hv-cargo-val');
    const cargoFillEl = container.querySelector('#hv-cargo-fill');
    const camBtn = container.querySelector('#hv-cam-btn');
    const muteBtn = container.querySelector('#hv-mute-btn');
    const resetBtn = container.querySelector('#hv-reset-btn');
    const shopBtn = container.querySelector('#hv-shop-btn');
    const upgradeDotEl = container.querySelector('#hv-upgrade-dot');
    const sellShortcutBtn = container.querySelector('#hv-sell-shortcut');

    // WebGL Context
    const gl = glCanvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
               glCanvas.getContext('experimental-webgl', { antialias: true, alpha: false });
    if (!gl) {
      stageEl.innerHTML = `<div class="error-msg" style="padding:2rem;text-align:center;color:#dc2626;">WebGL Not Available</div>`;
      return { handleKey: () => {}, destroy: () => {} };
    }
    const instExt = gl.getExtension('ANGLE_instanced_arrays');

    // Dynamic Viewport Sizing
    let viewW = 900;
    let viewH = 540;
    function syncCanvasSize() {
      const rect = stageEl.getBoundingClientRect();
      const cssW = Math.max(260, Math.round(rect.width || 900));
      const cssH = Math.max(220, Math.round(rect.height || 540));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = cssW;
      viewH = cssH;
      const rw = Math.round(cssW * dpr);
      const rh = Math.round(cssH * dpr);
      if (glCanvas.width !== rw || glCanvas.height !== rh) {
        glCanvas.width = rw;
        glCanvas.height = rh;
      }
      if (hudCanvas.width !== cssW || hudCanvas.height !== cssH) {
        hudCanvas.width = cssW;
        hudCanvas.height = cssH;
      }
    }
    syncCanvasSize();
    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncCanvasSize) : null;
    if (resizeObs) resizeObs.observe(stageEl);
    const offHvVp = (window.MobileControls && typeof window.MobileControls.onViewportChange === 'function')
      ? window.MobileControls.onViewportChange(syncCanvasSize)
      : (() => { window.addEventListener('resize', syncCanvasSize); return () => window.removeEventListener('resize', syncCanvasSize); })();

    // ========================================================================
    // Web Audio Synthesizer (Light, Tactile Farming Audio)
    // ========================================================================
    let audioCtx = null;
    let lastHarvestSfxMs = 0;
    function playSfx(kind) {
      if (muted) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        const now = audioCtx.currentTime;

        if (kind === 'cut') {
          const ms = performance.now();
          if (ms - lastHarvestSfxMs < 58) return;
          lastHarvestSfxMs = ms;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(380 + Math.random() * 140, now);
          osc.frequency.exponentialRampToValueAtTime(760, now + 0.05);
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
          osc.connect(gain).connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.07);
        } else if (kind === 'coin') {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.setValueAtTime(1174.66, now + 0.045);
          gain.gain.setValueAtTime(0.065, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.connect(gain).connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.15);
        } else if (kind === 'fanfare' || kind === 'upgrade') {
          const freqs = kind === 'fanfare' ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
          freqs.forEach((f, idx) => {
            const t = now + idx * 0.06;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0.07, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
            osc.connect(gain).connect(audioCtx.destination);
            osc.start(t);
            osc.stop(t + 0.24);
          });
        } else if (kind === 'full') {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(420, now);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.connect(gain).connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.13);
        }
      } catch (_) {}
    }

    // ========================================================================
    // Shaders (Crisp Stylized Low-Poly Daylight + Sky Gradient + Ground)
    // ========================================================================
    function compileShader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }

    function createProgram(vsSrc, fsSrc) {
      const p = gl.createProgram();
      gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(p);
      return p;
    }

    const FS_COMMON = `
      precision mediump float;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      uniform vec3 uCamPos;
      uniform vec3 uTint;
      uniform float uSpec;
      uniform float uEmissive;
      uniform float uAlpha;
      uniform int uMatMode;

      void main() {
        vec3 sunDir = normalize(vec3(0.45, 0.82, -0.36));

        // Contact shadow disc
        if (uMatMode == 6) {
          float d = length(vLocalPos.xz) * 2.0;
          float a = smoothstep(1.0, 0.22, d) * uAlpha;
          gl_FragColor = vec4(0.06, 0.10, 0.05, a);
          return;
        }

        // Translucent glowing ring/pad outline
        if (uMatMode == 8) {
          float d = length(vLocalPos.xz) * 2.0;
          float ring = smoothstep(0.70, 0.84, d) * (1.0 - smoothstep(0.95, 1.0, d));
          float inner = (1.0 - smoothstep(0.0, 0.85, d)) * 0.22;
          gl_FragColor = vec4(vColor * uTint, (ring + inner) * uAlpha);
          return;
        }

        // Atmospheric Sky Gradient (#87CEEB zenith fading cleanly to #E0F6FF horizon)
        if (uMatMode == 5) {
          vec3 dir = normalize(vWorldPos - uCamPos);
          float h = clamp(dir.y * 1.45, 0.0, 1.0);
          float hs = sqrt(h);
          vec3 horizon = vec3(0.771, 0.931, 1.000); // (#E0F6FF)^2
          vec3 zenith  = vec3(0.280, 0.653, 0.850); // (#87CEEB)^2
          vec3 sky = mix(horizon, zenith, hs);
          float s = max(dot(dir, sunDir), 0.0);
          float s2 = s * s; float s4 = s2 * s2; float s8 = s4 * s4;
          sky += vec3(1.0, 0.92, 0.72) * (s8 * s8) * 0.24;
          gl_FragColor = vec4(sqrt(max(sky, vec3(0.0))), 1.0);
          return;
        }

        vec3 N = normalize(vNormal);
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 H = normalize(sunDir + V);
        vec3 baseCol = vColor * uTint;

        float diff = max(dot(N, sunDir), 0.0);
        float fill = max(dot(N, vec3(-0.68, 0.45, 0.57)), 0.0) * 0.22;
        float hemi = N.y * 0.5 + 0.5;
        vec3 ambient = mix(vec3(0.28, 0.27, 0.23), vec3(0.46, 0.56, 0.66), hemi);
        vec3 sunCol = vec3(0.95, 0.90, 0.80) * (diff + fill);
        float nh = max(dot(N, H), 0.0);
        float nh2 = nh * nh; float nh4 = nh2 * nh2; float nh8 = nh4 * nh4;
        float spec = (nh8 * nh8) * uSpec;

        vec3 linearCol = baseCol * (ambient + sunCol) + vec3(spec) + baseCol * uEmissive;

        // Warm airy horizon fog blending smoothly into #E0F6FF
        float dist = length(uCamPos - vWorldPos);
        float fogFactor = smoothstep(540.0, 1340.0, dist);
        vec3 fogLinear = vec3(0.771, 0.931, 1.000);
        linearCol = mix(linearCol, fogLinear, fogFactor * 0.82);

        gl_FragColor = vec4(sqrt(max(linearCol, vec3(0.0))), uAlpha);
      }
    `;

    const VS_STANDARD = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec3 aCol;
      uniform mat4 uModel;
      uniform mat4 uViewProj;
      uniform mat3 uNormalMat;
      uniform float uWindTime;
      uniform float uWindAmp;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vec4 world = uModel * vec4(aPos, 1.0);
        if (uWindAmp > 0.0 && aPos.y > 0.05) {
          float sway = sin(uWindTime * 1.5 + world.x * 0.03 + world.z * 0.03) * uWindAmp * aPos.y;
          world.x += sway;
          world.z += sway * 0.5;
        }
        vLocalPos = aPos;
        vWorldPos = world.xyz;
        vNormal = uNormalMat * aNorm;
        vColor = aCol;
        gl_Position = uViewProj * world;
      }
    `;

    const VS_INSTANCED = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec3 aCol;
      attribute vec4 aInst; // x, z, rotY, scale
      uniform mat4 uViewProj;
      uniform float uWindTime;
      uniform float uWindAmp;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        float s = aInst.w;
        float c = cos(aInst.z);
        float sn = sin(aInst.z);
        vec3 scaled = aPos * s;
        vec3 rotPos = vec3(scaled.x * c + scaled.z * sn, scaled.y, -scaled.x * sn + scaled.z * c);
        vec3 worldPos = rotPos + vec3(aInst.x, 0.0, aInst.y);
        if (uWindAmp > 0.0 && aPos.y > 0.05) {
          float sway = sin(uWindTime * 1.65 + worldPos.x * 0.035 + worldPos.z * 0.035) * uWindAmp * scaled.y;
          worldPos.x += sway;
          worldPos.z += sway * 0.45;
        }
        vLocalPos = aPos;
        vWorldPos = worldPos;
        vNormal = vec3(aNorm.x * c + aNorm.z * sn, aNorm.y, -aNorm.x * sn + aNorm.z * c);
        vColor = aCol;
        gl_Position = uViewProj * vec4(worldPos, 1.0);
      }
    `;

    const VS_TEX = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec2 aUv;
      uniform mat4 uModel;
      uniform mat4 uViewProj;
      uniform mat3 uNormalMat;
      uniform vec2 uUvScale;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vec4 world = uModel * vec4(aPos, 1.0);
        vWorldPos = world.xyz;
        vNormal = uNormalMat * aNorm;
        vUv = aUv * uUvScale;
        gl_Position = uViewProj * world;
      }
    `;

    const FS_TEX = `
      precision mediump float;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      uniform sampler2D uTex;
      uniform vec3 uCamPos;
      uniform vec3 uTint;
      uniform int uGroundMode;
      void main() {
        vec4 tex = texture2D(uTex, vUv);
        vec3 N = normalize(vNormal);
        vec3 sunDir = normalize(vec3(0.45, 0.82, -0.36));
        vec3 tr = tex.rgb * uTint;
        vec3 baseCol = tr * tr;
        if (uGroundMode == 1) {
          float patchWave = sin(vWorldPos.x * 0.022) * cos(vWorldPos.z * 0.024) * 0.5 + 0.5;
          baseCol *= (0.90 + patchWave * 0.16);
        } else if (uGroundMode == 2) {
          float furrow = sin(vWorldPos.z * 0.45);
          baseCol *= (0.86 + 0.22 * furrow);
          N = normalize(vec3(0.0, 1.0, furrow * 0.24));
        }
        float diff = max(dot(N, sunDir), 0.0);
        float hemi = N.y * 0.5 + 0.5;
        vec3 ambient = mix(vec3(0.28, 0.27, 0.23), vec3(0.46, 0.56, 0.66), hemi);
        vec3 sunCol = vec3(0.95, 0.90, 0.80) * diff;
        vec3 linearCol = baseCol * (ambient + sunCol);
        float dist = length(uCamPos - vWorldPos);
        float fogFactor = smoothstep(540.0, 1340.0, dist);
        vec3 fogLinear = vec3(0.771, 0.931, 1.000);
        linearCol = mix(linearCol, fogLinear, fogFactor * 0.82);
        gl_FragColor = vec4(sqrt(max(linearCol, vec3(0.0))), 1.0);
      }
    `;

    const progStd = createProgram(VS_STANDARD, FS_COMMON);
    const stdLoc = {
      aPos: gl.getAttribLocation(progStd, 'aPos'),
      aNorm: gl.getAttribLocation(progStd, 'aNorm'),
      aCol: gl.getAttribLocation(progStd, 'aCol'),
      uModel: gl.getUniformLocation(progStd, 'uModel'),
      uViewProj: gl.getUniformLocation(progStd, 'uViewProj'),
      uNormalMat: gl.getUniformLocation(progStd, 'uNormalMat'),
      uWindTime: gl.getUniformLocation(progStd, 'uWindTime'),
      uWindAmp: gl.getUniformLocation(progStd, 'uWindAmp'),
      uCamPos: gl.getUniformLocation(progStd, 'uCamPos'),
      uTint: gl.getUniformLocation(progStd, 'uTint'),
      uSpec: gl.getUniformLocation(progStd, 'uSpec'),
      uEmissive: gl.getUniformLocation(progStd, 'uEmissive'),
      uAlpha: gl.getUniformLocation(progStd, 'uAlpha'),
      uMatMode: gl.getUniformLocation(progStd, 'uMatMode')
    };

    const progInst = instExt ? createProgram(VS_INSTANCED, FS_COMMON) : null;
    const instLoc = progInst ? {
      aPos: gl.getAttribLocation(progInst, 'aPos'),
      aNorm: gl.getAttribLocation(progInst, 'aNorm'),
      aCol: gl.getAttribLocation(progInst, 'aCol'),
      aInst: gl.getAttribLocation(progInst, 'aInst'),
      uViewProj: gl.getUniformLocation(progInst, 'uViewProj'),
      uWindTime: gl.getUniformLocation(progInst, 'uWindTime'),
      uWindAmp: gl.getUniformLocation(progInst, 'uWindAmp'),
      uCamPos: gl.getUniformLocation(progInst, 'uCamPos'),
      uTint: gl.getUniformLocation(progInst, 'uTint'),
      uSpec: gl.getUniformLocation(progInst, 'uSpec'),
      uEmissive: gl.getUniformLocation(progInst, 'uEmissive'),
      uAlpha: gl.getUniformLocation(progInst, 'uAlpha'),
      uMatMode: gl.getUniformLocation(progInst, 'uMatMode')
    } : null;

    const progTex = createProgram(VS_TEX, FS_TEX);
    const texLoc = {
      aPos: gl.getAttribLocation(progTex, 'aPos'),
      aNorm: gl.getAttribLocation(progTex, 'aNorm'),
      aUv: gl.getAttribLocation(progTex, 'aUv'),
      uModel: gl.getUniformLocation(progTex, 'uModel'),
      uViewProj: gl.getUniformLocation(progTex, 'uViewProj'),
      uNormalMat: gl.getUniformLocation(progTex, 'uNormalMat'),
      uUvScale: gl.getUniformLocation(progTex, 'uUvScale'),
      uTex: gl.getUniformLocation(progTex, 'uTex'),
      uCamPos: gl.getUniformLocation(progTex, 'uCamPos'),
      uTint: gl.getUniformLocation(progTex, 'uTint'),
      uGroundMode: gl.getUniformLocation(progTex, 'uGroundMode')
    };

    // ========================================================================
    // GPU Meshes & Procedural Terrain Textures
    // ========================================================================
    const gpuMeshes = {};
    const allGpuBuffers = [];
    const allGpuTextures = [];

    function uploadMesh(name, posArr, normArr, colArr, idxArr) {
      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.STATIC_DRAW);
      const normBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, normArr, gl.STATIC_DRAW);
      const colBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
      gl.bufferData(gl.ARRAY_BUFFER, colArr, gl.STATIC_DRAW);
      const idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxArr, gl.STATIC_DRAW);
      allGpuBuffers.push(posBuf, normBuf, colBuf, idxBuf);
      gpuMeshes[name] = { posBuf, normBuf, colBuf, idxBuf, count: idxArr.length };
    }

    function uploadProcedural(name, data) {
      uploadMesh(name, data.pos, data.norm, data.col, data.idx);
    }

    const modelsPack = window.HARVEST_MODELS || { tractorPivots: {}, meshes: {} };
    for (const [name, raw] of Object.entries(modelsPack.meshes)) {
      const pBytes = b64ToBytes(raw.p);
      const nBytes = b64ToBytes(raw.n);
      const cBytes = b64ToBytes(raw.c);
      const iBytes = b64ToBytes(raw.i);
      uploadMesh(
        name,
        new Float32Array(pBytes.buffer),
        new Float32Array(nBytes.buffer),
        cBytes,
        new Uint16Array(iBytes.buffer)
      );
    }

    // Procedural support meshes matching palette (#D62828 red, #FCBF49 yellow, #2B2D42 charcoal)
    uploadProcedural('shadow_disc',   createPlaneData(1, 1, 0, 0, 0));
    uploadProcedural('ring_quad',     createPlaneData(1, 1, 255, 255, 255));
    uploadProcedural('ground_pad',    createPlaneData(1, 1, 198, 204, 212));
    uploadProcedural('stubble',       createBoxData(6.5, 2.0, 6.5, 196, 138, 42));
    uploadProcedural('unit_box',      createBoxData(1, 1, 1, 255, 255, 255));
    uploadProcedural('cutter_bar',    createBoxData(1, 1, 1, 43, 45, 66));    // #2B2D42
    uploadProcedural('cutter_red',    createBoxData(1, 1, 1, 214, 40, 40));   // #D62828
    uploadProcedural('cutter_yellow', createBoxData(1, 1, 1, 252, 191, 73));  // #FCBF49
    uploadProcedural('cutter_arm',    createBoxData(1, 1, 1, 75, 85, 102));
    uploadProcedural('trailer_wall',  createBoxData(1, 1, 1, 188, 71, 73));   // #BC4749
    uploadProcedural('trailer_frame', createBoxData(1, 1, 1, 43, 45, 66));    // #2B2D42
    uploadProcedural('beacon_glow',   createBoxData(1, 1, 1, 252, 191, 73));  // #FCBF49
    uploadProcedural('workshop_gear', createBoxData(1, 1, 1, 252, 191, 73));

    // Low-poly charcoal tires (#2B2D42) with bright yellow rims (#FCBF49)
    (function buildTrailerWheel() {
      const pos = [], norm = [], col = [], idx = [];
      const segs = 12, rad = 0.5, hw = 0.28;
      let vc = 0;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const y0 = Math.sin(a0) * rad, z0 = Math.cos(a0) * rad;
        const y1 = Math.sin(a1) * rad, z1 = Math.cos(a1) * rad;
        const ny = Math.sin((a0 + a1) * 0.5), nz = Math.cos((a0 + a1) * 0.5);
        pos.push(-hw, y0, z0, hw, y0, z0, hw, y1, z1, -hw, y1, z1);
        for (let k = 0; k < 4; k++) { norm.push(0, ny, nz); col.push(43, 45, 66); }
        idx.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
        vc += 4;
        pos.push(hw, 0, 0, hw, y0, z0, hw, y1, z1);
        for (let k = 0; k < 3; k++) { norm.push(1, 0, 0); col.push(252, 191, 73); }
        idx.push(vc, vc + 1, vc + 2);
        vc += 3;
        pos.push(-hw, 0, 0, -hw, y1, z1, -hw, y0, z0);
        for (let k = 0; k < 3; k++) { norm.push(-1, 0, 0); col.push(252, 191, 73); }
        idx.push(vc, vc + 1, vc + 2);
        vc += 3;
      }
      uploadMesh('trailer_wheel', new Float32Array(pos), new Float32Array(norm), new Uint8Array(col), new Uint16Array(idx));
    })();

    // Soft puffy low-poly white clouds
    (function buildCloudCluster() {
      const puffs = [
        [0, 0, 0, 1.0, 0.52, 0.72],
        [-0.70, -0.08, 0.1, 0.65, 0.40, 0.56],
        [0.75, -0.08, -0.08, 0.70, 0.42, 0.58],
        [0.12, 0.24, 0.05, 0.62, 0.44, 0.54]
      ];
      const pos = [], norm = [], col = [], idx = [];
      let vc = 0;
      for (const pf of puffs) {
        const b = createBoxData(pf[3], pf[4], pf[5], 255, 255, 255);
        for (let i = 0; i < b.pos.length; i += 3) {
          pos.push(b.pos[i] + pf[0], b.pos[i + 1] + pf[1], b.pos[i + 2] + pf[2]);
          norm.push(b.norm[i], b.norm[i + 1], b.norm[i + 2]);
          col.push(255, 255, 255);
        }
        for (let i = 0; i < b.idx.length; i++) idx.push(vc + b.idx[i]);
        vc += b.pos.length / 3;
      }
      uploadMesh('cloud', new Float32Array(pos), new Float32Array(norm), new Uint8Array(col), new Uint16Array(idx));
    })();

    // Atmospheric Sky Dome
    (function buildSkyDome() {
      const pos = [], norm = [], col = [], idx = [];
      const stacks = 8, slices = 24, rad = 1800;
      for (let st = 0; st <= stacks; st++) {
        const phi = (st / stacks) * (Math.PI * 0.52);
        const y = Math.sin(phi) * rad;
        const r = Math.cos(phi) * rad;
        for (let sl = 0; sl <= slices; sl++) {
          const th = (sl / slices) * Math.PI * 2;
          pos.push(Math.cos(th) * r, y - 40, Math.sin(th) * r);
          norm.push(0, 1, 0);
          col.push(255, 255, 255);
        }
      }
      for (let st = 0; st < stacks; st++) {
        for (let sl = 0; sl < slices; sl++) {
          const a = st * (slices + 1) + sl;
          const b = a + slices + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      uploadMesh('sky_dome', new Float32Array(pos), new Float32Array(norm), new Uint8Array(col), new Uint16Array(idx));
    })();

    // Gentle distant rolling meadow foothills
    (function buildFoothills() {
      const pos = [], norm = [], col = [], idx = [];
      let vc = 0;
      const segs = 64, radius = 1120, baseH = 68, amp1 = 28, amp2 = 16;
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const h = baseH + Math.sin(a * 5 + 0.4) * amp1 + Math.cos(a * 11 + 1.2) * amp2;
        pts.push({ x: Math.cos(a) * radius, y: Math.max(24, h), z: Math.sin(a) * radius });
      }
      for (let i = 0; i < segs; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % segs];
        const nx = -((p0.x + p1.x) * 0.5) / radius, ny = 0.5, nz = -((p0.z + p1.z) * 0.5) / radius;
        const nl = Math.hypot(nx, ny, nz) || 1;
        pos.push(p0.x, -4, p0.z, p1.x, -4, p1.z, p1.x, p1.y, p1.z, p0.x, p0.y, p0.z);
        for (let k = 0; k < 4; k++) norm.push(nx / nl, ny / nl, nz / nl);
        col.push(93, 166, 56, 93, 166, 56, 134, 210, 96, 134, 210, 96);
        idx.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
        vc += 4;
      }
      uploadMesh('mountains', new Float32Array(pos), new Float32Array(norm), new Uint8Array(col), new Uint16Array(idx));
    })();

    // Ground & Plane Textures
    function buildTexturedPlane(name, w, d) {
      const hw = w * 0.5, hd = d * 0.5;
      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-hw, 0, -hd, -hw, 0, hd, hw, 0, hd, hw, 0, -hd]), gl.STATIC_DRAW);
      const normBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), gl.STATIC_DRAW);
      const uvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 1, 1, 1, 0]), gl.STATIC_DRAW);
      const idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
      allGpuBuffers.push(posBuf, normBuf, uvBuf, idxBuf);
      gpuMeshes[name] = { posBuf, normBuf, uvBuf, idxBuf, count: 6 };
    }
    buildTexturedPlane('tex_ground_meadow', 3200, 3200);
    buildTexturedPlane('tex_ground_unit', 1, 1);

    function uploadPOTTexture(cvs, repeat) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      allGpuTextures.push(tex);
      return tex;
    }

    // Fresh Meadow Green Texture (#76C84D to #5DA638)
    function makeMeadowTex() {
      const S = 512;
      const cvs = document.createElement('canvas');
      cvs.width = S; cvs.height = S;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#76C84D';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 85; i++) {
        const px = texRand(i + 1) * S;
        const py = texRand(i + 201) * S;
        const r = 18 + texRand(i + 401) * 32;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(93, 166, 56, 0.25)' : 'rgba(134, 214, 92, 0.22)';
        for (let ox = -S; ox <= S; ox += S) {
          for (let oy = -S; oy <= S; oy += S) {
            ctx.beginPath();
            ctx.arc(px + ox, py + oy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      for (let i = 0; i < 220; i++) {
        const gx = texRand(i + 1001) * S;
        const gy = texRand(i + 1301) * S;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(93, 166, 56, 0.35)' : 'rgba(155, 228, 108, 0.35)';
        ctx.fillRect(gx, gy, 2, 5);
      }
      return uploadPOTTexture(cvs, true);
    }

    // Tilled Soil Texture (#8B5A2B dry furrows to #5C3A21 fertile troughs)
    function makeSoilTex(fertile) {
      const S = 256;
      const cvs = document.createElement('canvas');
      cvs.width = S; cvs.height = S;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = fertile ? '#5C3A21' : '#8B5A2B';
      ctx.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 16) {
        ctx.fillStyle = fertile ? 'rgba(139, 90, 43, 0.36)' : 'rgba(164, 112, 62, 0.30)';
        ctx.fillRect(0, y, S, 7);
        ctx.fillStyle = fertile ? 'rgba(54, 32, 16, 0.38)' : 'rgba(92, 58, 33, 0.34)';
        ctx.fillRect(0, y + 9, S, 6);
      }
      for (let i = 0; i < 280; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 128, 78, 0.20)' : 'rgba(54, 32, 16, 0.22)';
        ctx.fillRect(texRand(i + 30) * S, texRand(i + 430) * S, 2.5, 2.5);
      }
      return uploadPOTTexture(cvs, true);
    }

    // Warm Country Sand/Gravel Farm Path
    function makeRoadTex() {
      const S = 256;
      const cvs = document.createElement('canvas');
      cvs.width = S; cvs.height = S;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#DFC394';
      ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = 'rgba(192, 156, 106, 0.22)';
      ctx.fillRect(46, 0, 34, S);
      ctx.fillRect(176, 0, 34, S);
      for (let i = 0; i < 320; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 228, 198, 0.28)' : 'rgba(170, 134, 88, 0.22)';
        ctx.fillRect(texRand(i + 71) * S, texRand(i + 371) * S, 2, 2);
      }
      return uploadPOTTexture(cvs, true);
    }

    const texMeadow = makeMeadowTex();
    const texSoilFertile = makeSoilTex(true);
    const texSoilDry = makeSoilTex(false);
    const texRoad = makeRoadTex();

    // Dynamic Instanced Buffer
    const MAX_INSTANCES = 3600;
    const instanceData = new Float32Array(MAX_INSTANCES * 4);
    const instanceBuf = gl.createBuffer();
    allGpuBuffers.push(instanceBuf);

    // ========================================================================
    // WebGL Drawing Helpers
    // ========================================================================
    const viewMat = mat4Create();
    const projMat = mat4Create();
    const viewProjMat = mat4Create();
    const normalMat3 = new Float32Array(9);

    function bindStandardProgram(windAmp, camPos) {
      gl.useProgram(progStd);
      gl.uniformMatrix4fv(stdLoc.uViewProj, false, viewProjMat);
      gl.uniform3f(stdLoc.uCamPos, camPos[0], camPos[1], camPos[2]);
      gl.uniform1f(stdLoc.uWindTime, windTime);
      gl.uniform1f(stdLoc.uWindAmp, windAmp);
    }

    function drawMeshStd(meshName, modelMat, tint = [1, 1, 1], spec = 0.2, emissive = 0.0, matMode = 0, alpha = 1.0) {
      const m = gpuMeshes[meshName];
      if (!m) return;
      mat3NormalFromMat4(normalMat3, modelMat);
      gl.uniformMatrix4fv(stdLoc.uModel, false, modelMat);
      gl.uniformMatrix3fv(stdLoc.uNormalMat, false, normalMat3);
      gl.uniform3f(stdLoc.uTint, tint[0], tint[1], tint[2]);
      gl.uniform1f(stdLoc.uSpec, spec);
      gl.uniform1f(stdLoc.uEmissive, emissive);
      gl.uniform1i(stdLoc.uMatMode, matMode);
      gl.uniform1f(stdLoc.uAlpha, alpha);

      gl.bindBuffer(gl.ARRAY_BUFFER, m.posBuf);
      gl.enableVertexAttribArray(stdLoc.aPos);
      gl.vertexAttribPointer(stdLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.normBuf);
      gl.enableVertexAttribArray(stdLoc.aNorm);
      gl.vertexAttribPointer(stdLoc.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.colBuf);
      gl.enableVertexAttribArray(stdLoc.aCol);
      gl.vertexAttribPointer(stdLoc.aCol, 3, gl.UNSIGNED_BYTE, true, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idxBuf);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }

    function drawMeshInstanced(meshName, instCount, tint, windAmp, camPos) {
      if (instCount <= 0) return;
      const m = gpuMeshes[meshName];
      if (!m) return;
      if (instExt && progInst) {
        gl.useProgram(progInst);
        gl.uniformMatrix4fv(instLoc.uViewProj, false, viewProjMat);
        gl.uniform3f(instLoc.uCamPos, camPos[0], camPos[1], camPos[2]);
        gl.uniform1f(instLoc.uWindTime, windTime);
        gl.uniform1f(instLoc.uWindAmp, windAmp);
        gl.uniform3f(instLoc.uTint, tint[0], tint[1], tint[2]);
        gl.uniform1f(instLoc.uSpec, 0.08);
        gl.uniform1f(instLoc.uEmissive, 0.0);
        gl.uniform1i(instLoc.uMatMode, 0);
        gl.uniform1f(instLoc.uAlpha, 1.0);

        gl.bindBuffer(gl.ARRAY_BUFFER, m.posBuf);
        gl.enableVertexAttribArray(instLoc.aPos);
        gl.vertexAttribPointer(instLoc.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.normBuf);
        gl.enableVertexAttribArray(instLoc.aNorm);
        gl.vertexAttribPointer(instLoc.aNorm, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.colBuf);
        gl.enableVertexAttribArray(instLoc.aCol);
        gl.vertexAttribPointer(instLoc.aCol, 3, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuf);
        gl.bufferData(gl.ARRAY_BUFFER, instanceData.subarray(0, instCount * 4), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(instLoc.aInst);
        gl.vertexAttribPointer(instLoc.aInst, 4, gl.FLOAT, false, 0, 0);
        instExt.vertexAttribDivisorANGLE(instLoc.aInst, 1);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idxBuf);
        instExt.drawElementsInstancedANGLE(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0, instCount);
        instExt.vertexAttribDivisorANGLE(instLoc.aInst, 0);
        gl.disableVertexAttribArray(instLoc.aInst);
      } else {
        bindStandardProgram(windAmp, camPos);
        for (let i = 0; i < instCount; i++) {
          const x = instanceData[i * 4];
          const z = instanceData[i * 4 + 1];
          const r = instanceData[i * 4 + 2];
          const s = instanceData[i * 4 + 3];
          drawMeshStd(meshName, mat4TRS(x, 0, z, 0, r, 0, s, s, s), tint, 0.08, 0);
        }
      }
    }

    function drawInstancedBatch(meshName, flatList, tint, windAmp, camPos) {
      const count = Math.min(Math.floor(flatList.length / 4), MAX_INSTANCES);
      if (count <= 0) return;
      for (let i = 0; i < count * 4; i++) instanceData[i] = flatList[i];
      drawMeshInstanced(meshName, count, tint, windAmp, camPos);
    }

    // Conservative View-Frustum Sphere Culling (Zero-Allocation)
    let _fPxScale = 1.6, _fPyScale = 1.6;
    function updateFrustumBounds() {
      _fPxScale = Math.hypot(projMat[0], 1.0);
      _fPyScale = Math.hypot(projMat[5], 1.0);
    }

    function isSphereVisible(wx, wy, wz, rad) {
      const m = viewProjMat;
      const cw = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
      if (cw < -rad || cw > 1350 + rad) return false;
      if (cw > 1.0) {
        const rx = rad * _fPxScale;
        const cx = m[0] * wx + m[4] * wy + m[8] * wz + m[12];
        if (cx < -(cw + rx) || cx > (cw + rx)) return false;
        const ry = rad * _fPyScale;
        const cy = m[1] * wx + m[5] * wy + m[9] * wz + m[13];
        if (cy < -(cw + ry) || cy > (cw + ry)) return false;
      }
      return true;
    }

    // Preallocated per-frame crop batch buffers (Zero GC pressure)
    const _cropBatches = {};
    const _sproutBatches = {};
    const _growingBatches = {};
    const _stubbleList = [];
    for (const f of CROP_FIELDS) {
      _cropBatches[f.id] = [];
      _sproutBatches[f.id] = [];
      _growingBatches[f.id] = [];
    }

    function drawInstancedCulledBatch(meshName, flatList, tint, windAmp, camPos, midY, rad) {
      let out = 0;
      const limit = MAX_INSTANCES * 4;
      for (let i = 0; i < flatList.length && out < limit; i += 4) {
        const x = flatList[i];
        const z = flatList[i + 1];
        if (!isSphereVisible(x, midY, z, rad)) continue;
        instanceData[out++] = x;
        instanceData[out++] = z;
        instanceData[out++] = flatList[i + 2];
        instanceData[out++] = flatList[i + 3];
      }
      if (out > 0) drawMeshInstanced(meshName, out >> 2, tint, windAmp, camPos);
    }

    function drawTexturedGround(meshName, modelMat, tex, uvScaleX, uvScaleY, groundMode, camPos) {
      const m = gpuMeshes[meshName];
      if (!m || !tex) return;
      gl.useProgram(progTex);
      mat3NormalFromMat4(normalMat3, modelMat);
      gl.uniformMatrix4fv(texLoc.uModel, false, modelMat);
      gl.uniformMatrix4fv(texLoc.uViewProj, false, viewProjMat);
      gl.uniformMatrix3fv(texLoc.uNormalMat, false, normalMat3);
      gl.uniform2f(texLoc.uUvScale, uvScaleX, uvScaleY);
      gl.uniform3f(texLoc.uCamPos, camPos[0], camPos[1], camPos[2]);
      gl.uniform3f(texLoc.uTint, 1, 1, 1);
      gl.uniform1i(texLoc.uGroundMode, groundMode);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(texLoc.uTex, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, m.posBuf);
      gl.enableVertexAttribArray(texLoc.aPos);
      gl.vertexAttribPointer(texLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.normBuf);
      gl.enableVertexAttribArray(texLoc.aNorm);
      gl.vertexAttribPointer(texLoc.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.uvBuf);
      gl.enableVertexAttribArray(texLoc.aUv);
      gl.vertexAttribPointer(texLoc.aUv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idxBuf);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }

    // ========================================================================
    // World Architecture & Gameplay State
    // ========================================================================
    const WORLD_WIDTH = 1040;
    const WORLD_DEPTH = 680;
    const PATCH_STEP = 22;

    const sellZone = { x: 205, z: 196, radius: 48 };
    const upgradeZone = { x: 205, z: 446, radius: 46 };

    const buildings = [
      { mesh: 'barn',          x: 112, z: 162, rot: Math.PI / 2, scale: 7.4,  r: 34 },
      { mesh: 'silo',          x: 106, z: 224, rot: 0,           scale: 7.8,  r: 19 },
      { mesh: 'small_barn',    x: 98,  z: 70,  rot: 0.2,         scale: 7.2,  r: 25 },
      { mesh: 'workshop',      x: 112, z: 446, rot: Math.PI / 2, scale: 8.2,  r: 28 },
      { mesh: 'big_barn',      x: 115, z: 562, rot: Math.PI / 2, scale: 7.6,  r: 36 },
      { mesh: 'chicken_coop',  x: 208, z: 540, rot: -0.5,        scale: 9.0,  r: 15 },
      { mesh: 'water_tower',   x: 42,  z: 548, rot: 0.4,         scale: 6.4,  r: 18 },
      { mesh: 'well',          x: 208, z: 86,  rot: -0.4,        scale: 9.4,  r: 12 },
      { mesh: 'silo_house',    x: 42,  z: 245, rot: Math.PI / 2, scale: 6.4,  r: 24 }
    ];

    const windmills = [
      { kind: 'tower', x: 615, z: 38,  rot: 0,           scale: 7.5 },
      { kind: 'metal', x: 966, z: 340, rot: -Math.PI / 2, scale: 8.5 }
    ];

    // Precompute Fences around the 4 Crop Fields + Homestead Perimeter
    const fenceBatches = { fence: [], fence2: [] };
    (function buildFences() {
      const S = 4.6;
      const span = 5.9 * S; // ~27.14
      function addFenceLine(meshKey, x0, z0, x1, z1, gapStart = -1, gapEnd = -1) {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const ang = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2;
        const count = Math.max(1, Math.floor(len / span));
        const dx = (x1 - x0) / count;
        const dz = (z1 - z0) / count;
        for (let i = 0; i < count; i++) {
          const distMid = (i + 0.5) * (len / count);
          if (gapStart >= 0 && distMid >= gapStart && distMid <= gapEnd) continue;
          const fx = x0 + dx * (i + 0.5);
          const fz = z0 + dz * (i + 0.5);
          fenceBatches[meshKey].push(fx, fz, ang, S);
        }
      }

      CROP_FIELDS.forEach((f, idx) => {
        const b = f.bounds;
        const meshKey = idx % 2 === 0 ? 'fence' : 'fence2';
        // North wall
        addFenceLine(meshKey, b.minX, b.minZ - 6, b.maxX, b.minZ - 6, -1, -1);
        // South wall (gap in middle for smooth north-south passage)
        addFenceLine(meshKey, b.minX, b.maxZ + 6, b.maxX, b.maxZ + 6, 82, 146);
        // East wall
        addFenceLine(meshKey, b.maxX + 6, b.minZ, b.maxX + 6, b.maxZ, -1, -1);
        // West wall (open entrance gate aligned with gatePad!)
        addFenceLine(meshKey, b.minX - 6, b.minZ, b.minX - 6, b.maxZ, 52, 120);
      });

      // Decorative picket fence behind the Coop
      addFenceLine('fence2', 180, 588, 260, 588, -1, -1);
    })();

    // Precompute Real 3D Stylized Perimeter Forest, Orchards, Bushes, 3D Grass & Flowers
    const floraBatches = {
      pine_tree: [], oak_tree: [], oak_tree_2: [],
      apple_tree: [], orange_tree: [], bush_berry: [],
      grass_3d: [], flower_3d: [], rock: []
    };
    const shadowSpots = [];
    const worldTreeColliders = [];

    (function populateScenicNature() {
      const trees = ['pine_tree', 'oak_tree', 'oak_tree_2', 'apple_tree', 'orange_tree'];
      // North & South treelines
      for (let x = -40; x <= WORLD_WIDTH + 60; x += 48) {
        const idx = Math.abs(Math.floor(x / 48));
        if (Math.abs(x - 615) > 52) {
          const tN = trees[idx % trees.length];
          const zN = -18 - (idx % 3) * 18;
          floraBatches[tN].push(x, zN, (idx * 1.1) % 6.28, 18 + (idx % 3) * 2.5);
          shadowSpots.push([x, zN, 26]);
        }
        const tS = trees[(idx + 2) % trees.length];
        const zS = WORLD_DEPTH + 18 + (idx % 3) * 18;
        floraBatches[tS].push(x + 18, zS, (idx * 1.6) % 6.28, 18 + ((idx + 1) % 3) * 2.5);
        shadowSpots.push([x + 18, zS, 26]);
      }
      // East & West treelines
      for (let z = 30; z <= WORLD_DEPTH - 20; z += 56) {
        const idx = Math.floor(z / 56);
        const tW = trees[(idx + 1) % trees.length];
        const tE = trees[(idx + 3) % trees.length];
        floraBatches[tW].push(-32 - (idx % 2) * 16, z, idx * 0.9, 19);
        floraBatches[tE].push(WORLD_WIDTH + 28 + (idx % 2) * 16, z, idx * 1.3, 19);
        shadowSpots.push([-32 - (idx % 2) * 16, z, 26], [WORLD_WIDTH + 28 + (idx % 2) * 16, z, 26]);
      }

      // Sunny Orchard Accent Trees & Berry Bushes in open meadow corners
      const accents = [
        { k: 'apple_tree',  x: 24,  z: 34,  s: 17 },
        { k: 'orange_tree', x: 960, z: 68,  s: 17 },
        { k: 'apple_tree',  x: 968, z: 608, s: 18 },
        { k: 'bush_berry',  x: 595, z: 96,  s: 12 },
        { k: 'bush_berry',  x: 595, z: 582, s: 12 },
        { k: 'bush_berry',  x: 256, z: 598, s: 11 },
        { k: 'rock',        x: 50,  z: 356, s: 12 },
        { k: 'rock',        x: 962, z: 210, s: 14 },
        { k: 'rock',        x: 964, z: 486, s: 13 }
      ];
      for (const a of accents) {
        floraBatches[a.k].push(a.x, a.z, (a.x * 0.13) % 6.28, a.s);
        shadowSpots.push([a.x, a.z, a.k === 'rock' ? 16 : 22]);
        if (a.x > 0 && a.x < WORLD_WIDTH && a.z > 0 && a.z < WORLD_DEPTH) {
          worldTreeColliders.push({ x: a.x, z: a.z, r: a.k === 'bush_berry' ? 9 : 13 });
        }
      }

      // Real 3D Low-Poly Grass Tufts & Wildflowers strictly outside roads, yards & plots
      for (let i = 0; i < 190; i++) {
        const gx = ((i * 197 + 41) % 980) + 30;
        const gz = ((i * 263 + 29) % 620) + 30;
        const inWestHub = gx < 285 && gz > 50 && gz < 595;
        const onRoad = (gx > 240 && gx < 326) || (gx > 578 && gx < 662) || (gz > 296 && gz < 378);
        let inPlot = false;
        for (const f of CROP_FIELDS) {
          if (gx >= f.bounds.minX - 18 && gx <= f.bounds.maxX + 18 && gz >= f.bounds.minZ - 18 && gz <= f.bounds.maxZ + 18) {
            inPlot = true;
            break;
          }
        }
        if (!inWestHub && !onRoad && !inPlot) {
          if (i % 5 === 0) {
            floraBatches.flower_3d.push(gx, gz, (i * 1.1) % 6.28, 12.0 + (i % 3) * 2.0);
          } else {
            floraBatches.grass_3d.push(gx, gz, (i * 1.7) % 6.28, 9.0 + (i % 4) * 1.6);
          }
        }
      }
    })();

    // ========================================================================
    // Live Dynamic Entities (Crop Tiles, Drones, Particles, Popups)
    // ========================================================================
    const cropTiles = [];
    (function populateCropTiles() {
      CROP_FIELDS.forEach((field) => {
        const cols = Math.floor((field.bounds.maxX - field.bounds.minX) / PATCH_STEP);
        const rows = Math.floor((field.bounds.maxZ - field.bounds.minZ) / PATCH_STEP);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const tx = field.bounds.minX + (c + 0.5) * PATCH_STEP + (((r * 13 + c * 7) % 5) - 2) * 0.6;
            const tz = field.bounds.minZ + (r + 0.5) * PATCH_STEP + (((r * 19 + c * 11) % 5) - 2) * 0.6;
            cropTiles.push({
              field,
              x: tx,
              z: tz,
              rot: ((r * 37 + c * 23) % 628) / 100,
              mature: true,
              regrowTimer: 0,
              popTimer: 0,
              reboundTimer: 0
            });
          }
        }
      });
    })();

    let cargoByCrop = { wheat: 0, corn: 0, tomato: 0, pumpkin: 0 };
    let cargoCount = 0;

    // Harvester Vehicle State
    const harvester = {
      x: 274,
      z: 245,
      angle: -0.25,
      speed: 0,
      steerVisual: 0,
      pitchTilt: 0,
      rollTilt: 0,
      beaconAngle: 0,
      wheelRot: 0,
      isMoving: false
    };

    // Helper Drones (automated workers unlocked via Level/Prestige)
    const drones = [
      { id: 0, x: 350, y: 14, z: 180, angle: 0, target: null, cooldown: 0 },
      { id: 1, x: 420, y: 14, z: 220, angle: 0, target: null, cooldown: 0.8 },
      { id: 2, x: 490, y: 14, z: 260, angle: 0, target: null, cooldown: 1.5 }
    ];

    let cameraMode = 'angled'; // 'angled' = 8-way friendly 3D follow view; 'chase' = behind tractor cockpit
    const cam = { x: 274, y: 160, z: 440, targetX: 274, targetY: 0, targetZ: 220, fovY: 46 * Math.PI / 180 };
    let camAngleSmooth = harvester.angle;

    let windTime = 0;
    let windmillAngle = 0;
    let cutterReelAngle = 0;
    let sellUnloadAcc = 0;
    let sellBatchCoins = 0;
    let hasExitedUpgradePad = true;
    let activeGatePad = null;
    let gateUnlockTimer = 0;
    let isShopOpen = false;
    let pingBarnTimer = 0;

    let particles = [];
    let floatingPopups = [];

    const clouds = [
      { x: 40,  y: 124, z: -170, w: 86, h: 32, d: 52, speed: 0.08 },
      { x: 380, y: 138, z: -210, w: 104, h: 38, d: 62, speed: 0.06 },
      { x: 740, y: 118, z: -140, w: 80, h: 30, d: 48, speed: 0.10 },
      { x: 980, y: 134, z: -40,  w: 92, h: 34, d: 56, speed: 0.07 }
    ];

    // Input State
    const realKeys = { up: false, down: false, left: false, right: false };
    const tapKeys = { up: false, down: false, left: false, right: false };
    const joy = { active: false, startX: 0, startY: 0, dx: 0, dz: 0, pointerId: -1 };
    let tapTimers = {};
    let lastNativeKeyMs = 0;
    let animId = null;
    let destroyed = false;
    let lastFrameTime = performance.now();

    function isInput(dir) {
      return realKeys[dir] || tapKeys[dir];
    }

    // Stat Helpers
    function getMaxCargo() {
      return Math.round(40 * Math.pow(1.38, upgradeLevels.capacity));
    }
    function getTrailerDef() {
      const l = upgradeLevels.capacity;
      const prestigeAxles = playerLevel >= 3 ? 2 : (l >= 4 ? 2 : 1);
      return {
        rigScale: 6.2 + l * 0.25 + (playerLevel >= 3 ? 0.35 : 0),
        tLen: 1.32 + l * 0.18,
        tWid: 1.62 + l * 0.09,
        tHgt: 0.62 + l * 0.07,
        axles: prestigeAxles
      };
    }
    function getCutterWidth() {
      return 22 + upgradeLevels.cutter * 7; // 1 lane -> 2 lanes -> 3+ lanes
    }
    function getMoveSpeed() {
      return 2.15 + upgradeLevels.speed * 0.34;
    }
    function getYieldMult() {
      return +(1 + upgradeLevels.profit * 0.30).toFixed(2);
    }
    function getActiveDroneCount() {
      if (playerLevel >= 5) return 3;
      if (playerLevel >= 4) return 2;
      if (playerLevel >= 2) return 1;
      return 0;
    }

    // HUD & Notifications (Zero Forced Reflow + Throttled Save + Dirty DOM Check)
    let hudPopTimer = 0;
    let lastCoinsDisp = -1;
    let lastLvlDisp = -1;
    let lastXpWidth = '';
    let lastDroneDisp = -1;
    let lastCargoDisp = '';
    let lastAnyAffordable = null;
    let lastSellState = '';

    function addCoins(amount, triggerPop = true) {
      if (amount <= 0) return;
      coins += amount;
      totalEarned += amount;
      if (triggerPop && coinPillEl && hudPopTimer <= 0) {
        coinPillEl.classList.add('pop');
        hudPopTimer = 0.25;
      }
      saveProgress(false);
    }

    function addXp(amount) {
      if (amount <= 0) return;
      const prevLvl = playerLevel;
      xp += amount;
      recomputePlayerLevel();
      if (playerLevel > prevLvl) {
        playSfx('fanfare');
        floatingPopups.push({
          x: harvester.x,
          y: 44,
          z: harvester.z,
          text: `⭐ LEVEL ${playerLevel}!`,
          color: '#7C3AED',
          alpha: 1.25
        });
        if (window.UIModule) {
          const msg = playerLevel === 2
            ? '⭐ Level 2! Helper Drone #1 + Heavy Tires unlocked!'
            : (playerLevel === 3 ? '⭐ Level 3! Tandem Mega Combine unlocked!' : `⭐ Reached Level ${playerLevel}!`);
          window.UIModule.showToast(msg);
        }
        saveProgress(true);
      } else {
        saveProgress(false);
      }
    }

    function syncHUD() {
      if (coinsValEl && lastCoinsDisp !== coins) {
        lastCoinsDisp = coins;
        coinsValEl.textContent = coins.toLocaleString();
      }
      if (lvlBadgeEl && lastLvlDisp !== playerLevel) {
        lastLvlDisp = playerLevel;
        lvlBadgeEl.textContent = `Lv.${playerLevel}`;
      }
      const curFloor = getXpThreshold(playerLevel);
      const nextFloor = getXpThreshold(playerLevel + 1);
      const xpPct = nextFloor > curFloor ? Math.min(100, ((xp - curFloor) / (nextFloor - curFloor)) * 100) : 100;
      const xpWStr = `${xpPct.toFixed(1)}%`;
      if (xpFillEl && lastXpWidth !== xpWStr) {
        lastXpWidth = xpWStr;
        xpFillEl.style.width = xpWStr;
      }

      const droneCnt = getActiveDroneCount();
      if (dronePillEl && lastDroneDisp !== droneCnt) {
        lastDroneDisp = droneCnt;
        if (droneCnt > 0) {
          dronePillEl.style.display = 'inline';
          dronePillEl.textContent = `🤖×${droneCnt}`;
        } else {
          dronePillEl.style.display = 'none';
        }
      }

      const maxCargo = getMaxCargo();
      const cargoStr = `${cargoCount} / ${maxCargo}`;
      if (lastCargoDisp !== cargoStr) {
        lastCargoDisp = cargoStr;
        if (cargoValEl) cargoValEl.textContent = cargoStr;
        const cPct = Math.min(100, (cargoCount / Math.max(1, maxCargo)) * 100);
        if (cargoFillEl) {
          cargoFillEl.style.width = `${cPct.toFixed(1)}%`;
          cargoFillEl.style.background = cPct >= 100 ? '#EF4444' : (cPct >= 75 ? '#F59E0B' : '#22C55E');
        }
        if (cargoPillEl) {
          cargoPillEl.style.borderColor = cPct >= 100 ? '#EF4444' : '#FFFFFF';
        }
      }

      let anyAffordable = false;
      for (const k of Object.keys(UPGRADE_DEFS)) {
        if (coins >= getUpgradeCost(k, upgradeLevels[k])) {
          anyAffordable = true;
          break;
        }
      }
      if (!anyAffordable) {
        for (const f of CROP_FIELDS) {
          if (!unlockedFields.includes(f.id) && coins >= f.unlockCost) {
            anyAffordable = true;
            break;
          }
        }
      }
      if (lastAnyAffordable !== anyAffordable) {
        lastAnyAffordable = anyAffordable;
        if (upgradeDotEl) upgradeDotEl.style.display = anyAffordable ? 'inline-block' : 'none';
        if (shopBtn) shopBtn.classList.toggle('hv-upgrade-ready', anyAffordable);
      }

      if (sellShortcutBtn) {
        const sellState = cargoCount > 0 ? (cargoCount >= maxCargo ? `F:${cargoCount}` : `S:${cargoCount}`) : '';
        if (lastSellState !== sellState) {
          lastSellState = sellState;
          if (cargoCount > 0) {
            sellShortcutBtn.style.display = 'inline-flex';
            sellShortcutBtn.classList.toggle('hv-sell-active', cargoCount >= maxCargo);
            sellShortcutBtn.innerHTML = cargoCount >= maxCargo
              ? `<span>🏚️ Full! Sell Now</span>`
              : `<span>🏚️ Sell (${cargoCount})</span>`;
          } else {
            sellShortcutBtn.style.display = 'none';
          }
        }
      }
    }

    // ========================================================================
    // Camera Projection
    // ========================================================================
    function updateCamera(dt = 0.016, snap = false) {
      let desiredX, desiredY, desiredZ, desiredTX, desiredTY, desiredTZ;
      if (cameraMode === 'chase') {
        let diff = harvester.angle - camAngleSmooth;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        camAngleSmooth += diff * (snap ? 1 : (1 - Math.exp(-7.5 * dt)));
        const tDef = getTrailerDef();
        const extra = Math.max(0, tDef.rigScale - 6.2);
        const followDist = 112 + extra * 5.0;
        desiredX = harvester.x - Math.cos(camAngleSmooth) * followDist;
        desiredZ = harvester.z - Math.sin(camAngleSmooth) * followDist;
        desiredY = 58 + extra * 2.5;
        desiredTX = harvester.x + Math.cos(harvester.angle) * 36;
        desiredTY = 12;
        desiredTZ = harvester.z + Math.sin(harvester.angle) * 36;
      } else {
        // Stylized Low-Poly 3D Angled Follow View (frames sky horizon, Barn/Silo, Tractor & Crop Plots!)
        desiredX = harvester.x;
        desiredZ = harvester.z + 196;
        desiredY = 104;
        desiredTX = harvester.x;
        desiredTY = 18;
        desiredTZ = harvester.z - 64;
      }
      const lerp = snap ? 1 : (1 - Math.exp(-10 * dt));
      cam.x += (desiredX - cam.x) * lerp;
      cam.y += (desiredY - cam.y) * lerp;
      cam.z += (desiredZ - cam.z) * lerp;
      cam.targetX += (desiredTX - cam.targetX) * lerp;
      cam.targetY += (desiredTY - cam.targetY) * lerp;
      cam.targetZ += (desiredTZ - cam.targetZ) * lerp;

      const aspect = Math.max(0.42, glCanvas.width / Math.max(1, glCanvas.height));
      const effFov = aspect < 1 ? Math.min(1.06, cam.fovY * (0.76 + 0.24 / aspect)) : cam.fovY;
      mat4LookAt(viewMat, cam.x, cam.y, cam.z, cam.targetX, cam.targetY, cam.targetZ);
      mat4Perspective(projMat, effFov, aspect, 2.0, 2600.0);
      mat4Multiply(viewProjMat, projMat, viewMat);
    }

    function projectToScreen(wx, wy, wz) {
      const m = viewProjMat;
      const cx = m[0] * wx + m[4] * wy + m[8] * wz + m[12];
      const cy = m[1] * wx + m[5] * wy + m[9] * wz + m[13];
      const cw = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
      if (cw <= 1.0) return null;
      return {
        x: ((cx / cw) * 0.5 + 0.5) * hudCanvas.width,
        y: (0.5 - (cy / cw) * 0.5) * hudCanvas.height
      };
    }

    // ========================================================================
    // Harvest, Regrow, Sell, Drones & Progression Logic
    // ========================================================================
    function spawnCropParticles(x, z, color) {
      for (let i = 0; i < 4; i++) {
        particles.push({
          type: 'crop',
          x: x + (Math.random() - 0.5) * 6,
          y: 6 + Math.random() * 4,
          z: z + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 2.8 + Math.random() * 2.0,
          vz: (Math.random() - 0.5) * 2.2,
          size: 2.2 + Math.random() * 1.1,
          color: i === 0 ? [0.29, 0.62, 0.21] : color,
          life: 20
        });
      }
    }

    function harvestTileWithRig(tile, isDrone = false) {
      const f = tile.field;
      const maxCargo = getMaxCargo();
      const mult = getYieldMult();
      const rawAmt = Math.max(1, Math.round(f.baseYield * mult));

      if (!isDrone) {
        if (cargoCount >= maxCargo) return false;
        const added = Math.min(rawAmt, maxCargo - cargoCount);
        cargoByCrop[f.id] = (cargoByCrop[f.id] || 0) + added;
        cargoCount += added;

        tile.mature = false;
        tile.regrowTimer = 0;
        tile.popTimer = 0.24;

        spawnCropParticles(tile.x, tile.z, f.particleColor);
        const estCoins = Math.round(added * f.marketPrice);
        floatingPopups.push({
          x: tile.x,
          y: 20,
          z: tile.z,
          text: `+${added} ${f.icon}`,
          sub: `+${estCoins}🪙`,
          color: '#FFFFFF',
          alpha: 1.0
        });
        playSfx('cut');
        if (cargoCount >= maxCargo) {
          playSfx('full');
        }
        syncHUD();
        return true;
      } else {
        // Automated Helper Drone harvests slowly & banks coins directly!
        const droneCoins = Math.max(1, Math.round(rawAmt * f.marketPrice * 0.7));
        tile.mature = false;
        tile.regrowTimer = 0;
        tile.popTimer = 0.24;
        spawnCropParticles(tile.x, tile.z, f.particleColor);
        addCoins(droneCoins, false);
        addXp(Math.max(1, Math.floor(f.xpPerUnit * 0.5)));
        floatingPopups.push({
          x: tile.x,
          y: 22,
          z: tile.z,
          text: `+$${droneCoins} 🤖`,
          color: '#FACC15',
          alpha: 0.95
        });
        syncHUD();
        return true;
      }
    }

    function updateTractor(dt, dt60) {
      const maxSpeed = getMoveSpeed();
      const loadRatio = Math.min(1, cargoCount / Math.max(1, getMaxCargo()));
      const effectiveMax = maxSpeed * (1 - loadRatio * 0.12);
      const prevSpeed = harvester.speed;
      const steerAlpha = 1 - Math.exp(-9 * dt);

      if (cameraMode === 'chase') {
        const fwd = isInput('up') || (joy.active && joy.dz < -0.2);
        const rev = isInput('down') || (joy.active && joy.dz > 0.2);
        if (fwd) harvester.speed = Math.min(effectiveMax, harvester.speed + 2.4 * dt);
        else if (rev) harvester.speed = Math.max(-effectiveMax * 0.45, harvester.speed - 3.6 * dt);
        else {
          const drag = 3.0 * dt;
          harvester.speed = Math.abs(harvester.speed) <= drag ? 0 : harvester.speed - Math.sign(harvester.speed) * drag;
        }
        const steer = ((isInput('right') ? 1 : 0) - (isInput('left') ? 1 : 0)) || (joy.active ? joy.dx : 0);
        harvester.steerVisual += (Math.max(-0.45, Math.min(0.45, steer * 0.45)) - harvester.steerVisual) * steerAlpha;
        if (Math.abs(steer) > 0.05) {
          const revSign = harvester.speed < -0.05 ? -1 : 1;
          harvester.angle += steer * 0.044 * dt60 * revSign;
        }
      } else {
        let dirX = (isInput('right') ? 1 : 0) - (isInput('left') ? 1 : 0);
        let dirZ = (isInput('down') ? 1 : 0) - (isInput('up') ? 1 : 0);
        if (joy.active && (Math.abs(joy.dx) > 0.06 || Math.abs(joy.dz) > 0.06)) {
          dirX = joy.dx;
          dirZ = joy.dz;
        }
        const mag = Math.hypot(dirX, dirZ);
        if (mag > 0.06) {
          const targetAngle = Math.atan2(dirZ, dirX);
          let diff = targetAngle - harvester.angle;
          while (diff < -Math.PI) diff += Math.PI * 2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          harvester.angle += diff * (1 - Math.exp(-10.5 * dt));
          harvester.steerVisual += (Math.max(-0.45, Math.min(0.45, diff * 0.75)) - harvester.steerVisual) * steerAlpha;
          const targetSpd = effectiveMax * Math.min(1, mag) * Math.max(0.38, Math.cos(diff));
          const acc = (harvester.speed < targetSpd ? 4.8 : 6.0) * dt;
          harvester.speed = Math.abs(targetSpd - harvester.speed) <= acc
            ? targetSpd
            : harvester.speed + Math.sign(targetSpd - harvester.speed) * acc;
        } else {
          const drag = 4.2 * dt;
          harvester.speed = Math.abs(harvester.speed) <= drag ? 0 : harvester.speed - Math.sign(harvester.speed) * drag;
          harvester.steerVisual += (0 - harvester.steerVisual) * steerAlpha;
        }
      }

      if (Math.abs(harvester.speed) < 0.02 && !joy.active && !isInput('up') && !isInput('down')) {
        harvester.speed = 0;
      }

      const accelDelta = (harvester.speed - prevSpeed) / Math.max(0.001, dt);
      harvester.pitchTilt += (Math.max(-0.04, Math.min(0.035, accelDelta * 0.01)) - harvester.pitchTilt) * (1 - Math.exp(-9 * dt));
      harvester.rollTilt += (harvester.steerVisual * 0.05 - harvester.rollTilt) * (1 - Math.exp(-9 * dt));
      harvester.isMoving = Math.abs(harvester.speed) > 0.05;

      if (harvester.isMoving) {
        const dist = harvester.speed * dt60;
        harvester.wheelRot += dist * 0.16;
        let nx = harvester.x + Math.cos(harvester.angle) * dist;
        let nz = harvester.z + Math.sin(harvester.angle) * dist;

        // World bounds
        nx = Math.max(36, Math.min(WORLD_WIDTH - 36, nx));
        nz = Math.max(36, Math.min(WORLD_DEPTH - 36, nz));

        // Smooth push-out collisions with buildings, locked crop plots, and interior trees
        for (const b of buildings) {
          const dx = nx - b.x;
          const dz = nz - b.z;
          const d = Math.hypot(dx, dz);
          const minR = b.r + 13;
          if (d < minR && d > 0.001) {
            nx = b.x + (dx / d) * minR;
            nz = b.z + (dz / d) * minR;
          }
        }
        for (const wt of worldTreeColliders) {
          const dx = nx - wt.x;
          const dz = nz - wt.z;
          const d = Math.hypot(dx, dz);
          const minR = wt.r + 12;
          if (d < minR && d > 0.001) {
            nx = wt.x + (dx / d) * minR;
            nz = wt.z + (dz / d) * minR;
          }
        }
        for (const f of CROP_FIELDS) {
          if (unlockedFields.includes(f.id)) continue;
          const pad = 16;
          const bx0 = f.bounds.minX - pad, bx1 = f.bounds.maxX + pad;
          const bz0 = f.bounds.minZ - pad, bz1 = f.bounds.maxZ + pad;
          if (nx > bx0 && nx < bx1 && nz > bz0 && nz < bz1) {
            const dL = nx - bx0, dR = bx1 - nx, dT = nz - bz0, dB = bz1 - nz;
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) nx = bx0;
            else if (m === dR) nx = bx1;
            else if (m === dT) nz = bz0;
            else nz = bz1;
          }
        }

        harvester.x = nx;
        harvester.z = nz;
      }
    }

    function updateHarvestCheck() {
      if (cargoCount >= getMaxCargo()) return;
      const halfW = getCutterWidth() * 0.5;
      const tDef = getTrailerDef();
      const reach = tDef.rigScale * 2.9;
      const fwdX = Math.cos(harvester.angle), fwdZ = Math.sin(harvester.angle);
      const perpX = -fwdZ, perpZ = fwdX;
      const frontX = harvester.x + fwdX * reach;
      const frontZ = harvester.z + fwdZ * reach;

      for (let i = 0; i < cropTiles.length; i++) {
        const tile = cropTiles[i];
        if (!tile.mature || !unlockedFields.includes(tile.field.id)) continue;
        const dx = tile.x - frontX;
        const dz = tile.z - frontZ;
        const along = dx * fwdX + dz * fwdZ;
        const across = Math.abs(dx * perpX + dz * perpZ);
        if (Math.abs(along) <= 13 && across <= halfW + 4) {
          harvestTileWithRig(tile, false);
          if (cargoCount >= getMaxCargo()) break;
        }
      }
    }

    function updateRegrowth(dt) {
      for (let i = 0; i < cropTiles.length; i++) {
        const t = cropTiles[i];
        if (t.popTimer > 0) t.popTimer = Math.max(0, t.popTimer - dt);
        if (t.reboundTimer > 0) t.reboundTimer = Math.max(0, t.reboundTimer - dt);
        if (!t.mature && unlockedFields.includes(t.field.id)) {
          t.regrowTimer += dt;
          if (t.regrowTimer >= t.field.regrowSec) {
            t.mature = true;
            t.regrowTimer = 0;
            t.reboundTimer = 0.28;
          }
        }
      }
    }

    function updateSellStation(dt) {
      const dist = Math.hypot(harvester.x - sellZone.x, harvester.z - sellZone.z);
      const inside = dist <= sellZone.radius + 14;
      if (!inside || cargoCount <= 0) {
        if (sellBatchCoins > 0) {
          sellBatchCoins = 0;
        }
        sellUnloadAcc = 0;
        return;
      }

      sellUnloadAcc += dt;
      if (sellUnloadAcc < 0.045) return;
      sellUnloadAcc = 0;

      const maxCargo = getMaxCargo();
      let toUnload = Math.min(cargoCount, Math.max(1, Math.ceil(maxCargo / 14)));
      let earned = 0;
      let gainedXp = 0;

      for (const f of CROP_FIELDS) {
        if (toUnload <= 0) break;
        const avail = cargoByCrop[f.id] || 0;
        if (avail <= 0) continue;
        const take = Math.min(avail, toUnload);
        cargoByCrop[f.id] -= take;
        cargoCount -= take;
        toUnload -= take;
        earned += take * f.marketPrice;
        gainedXp += take * f.xpPerUnit;

        // Visual unloading stream particles flying into the metallic Silo!
        const siloX = 106, siloZ = 224;
        for (let k = 0; k < 2; k++) {
          particles.push({
            type: 'grain',
            x: harvester.x + (Math.random() - 0.5) * 6,
            y: 14,
            z: harvester.z + (Math.random() - 0.5) * 6,
            vx: (siloX - harvester.x) * 0.07 + (Math.random() - 0.5) * 0.9,
            vy: 3.4 + Math.random() * 1.2,
            vz: (siloZ - harvester.z) * 0.07 + (Math.random() - 0.5) * 0.9,
            size: 2.5,
            color: f.particleColor,
            life: 20
          });
        }
      }

      if (earned > 0) {
        sellBatchCoins += earned;
        addCoins(earned, true);
        addXp(gainedXp);
        playSfx('coin');
      }

      if (cargoCount <= 0 && sellBatchCoins > 0) {
        floatingPopups.push({
          x: 112,
          y: 66,
          z: 208,
          text: `+$${sellBatchCoins} 🪙`,
          color: '#FACC15',
          alpha: 1.25
        });
        playSfx('upgrade');
        sellBatchCoins = 0;
        saveProgress(true);
      }
      syncHUD();
    }

    function updatePads(dt) {
      // Workshop Upgrade Zone Trigger
      const dUp = Math.hypot(harvester.x - upgradeZone.x, harvester.z - upgradeZone.z);
      if (dUp <= upgradeZone.radius + 10) {
        if (!isShopOpen && hasExitedUpgradePad) {
          hasExitedUpgradePad = false;
          openShop();
        }
      } else {
        hasExitedUpgradePad = true;
      }

      // Locked Land Expansion Gate Pads (0.55s hold auto-unlock!)
      let nearPad = null;
      for (const f of CROP_FIELDS) {
        if (unlockedFields.includes(f.id) || !f.gatePad) continue;
        if (Math.hypot(harvester.x - f.gatePad.x, harvester.z - f.gatePad.z) <= f.gatePad.radius + 14) {
          nearPad = f;
          break;
        }
      }
      if (nearPad && coins >= nearPad.unlockCost) {
        if (activeGatePad !== nearPad) {
          activeGatePad = nearPad;
          gateUnlockTimer = 0;
        }
        gateUnlockTimer += dt;
        if (gateUnlockTimer >= 0.55) {
          unlockField(nearPad.id);
          activeGatePad = null;
          gateUnlockTimer = 0;
        }
      } else {
        activeGatePad = null;
        gateUnlockTimer = 0;
      }
    }

    function unlockField(fieldId) {
      const f = CROP_FIELDS.find(c => c.id === fieldId);
      if (!f || unlockedFields.includes(fieldId) || coins < f.unlockCost) return false;
      coins -= f.unlockCost;
      unlockedFields.push(fieldId);
      playSfx('fanfare');
      floatingPopups.push({
        x: (f.bounds.minX + f.bounds.maxX) * 0.5,
        y: 36,
        z: (f.bounds.minZ + f.bounds.maxZ) * 0.5,
        text: `🔓 ${f.name} Unlocked!`,
        color: '#22C55E',
        alpha: 1.4
      });
      for (let i = 0; i < 16; i++) {
        particles.push({
          type: 'crop',
          x: f.gatePad.x + (Math.random() - 0.5) * 20,
          y: 12,
          z: f.gatePad.z + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 3.5,
          vy: 4 + Math.random() * 2.5,
          vz: (Math.random() - 0.5) * 3.5,
          size: 3.0,
          color: f.particleColor,
          life: 28
        });
      }
      if (window.UIModule) window.UIModule.showToast(`🌱 ${f.name} Field Unlocked!`);
      saveProgress();
      syncHUD();
      return true;
    }

    function updateHelperDrones(dt) {
      const activeCount = getActiveDroneCount();
      if (activeCount <= 0) return;
      const droneSpeed = 52 + (playerLevel - 2) * 14;
      for (let d = 0; d < activeCount; d++) {
        const dr = drones[d];
        if (dr.cooldown > 0) dr.cooldown -= dt;
        if (!dr.target || !dr.target.mature || !unlockedFields.includes(dr.target.field.id)) {
          dr.target = null;
          const pool = cropTiles.filter(t => t.mature && unlockedFields.includes(t.field.id));
          if (pool.length > 0) {
            dr.target = pool[(d * 17 + Math.floor(Math.random() * pool.length)) % pool.length];
          }
        }
        if (dr.target) {
          const dx = dr.target.x - dr.x;
          const dz = dr.target.z - dr.z;
          const dist = Math.hypot(dx, dz);
          dr.angle = Math.atan2(dz, dx);
          if (dist > 6) {
            const step = Math.min(dist, droneSpeed * dt);
            dr.x += (dx / dist) * step;
            dr.z += (dz / dist) * step;
          } else if (dr.cooldown <= 0) {
            harvestTileWithRig(dr.target, true);
            dr.cooldown = Math.max(1.2, 2.4 - (playerLevel - 2) * 0.25);
            dr.target = null;
          }
        }
      }
    }

    function updateParticles(dt60) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt60;
        p.y += p.vy * dt60;
        p.z += p.vz * dt60;
        if (p.type !== 'smoke') {
          p.vy -= 0.28 * dt60;
          if (p.y < 0) p.y = 0;
        }
        p.life -= dt60;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatingPopups.length - 1; i >= 0; i--) {
        const t = floatingPopups[i];
        t.y += 0.68 * dt60;
        t.alpha -= 0.017 * dt60;
        if (t.alpha <= 0) floatingPopups.splice(i, 1);
      }
    }

    // ========================================================================
    // Main Frame Loop
    // ========================================================================
    function loop(now = performance.now()) {
      if (destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      const dt60 = dt * 60;

      windTime += 0.03 * dt60;
      windmillAngle += 0.028 * dt60;
      harvester.beaconAngle += 0.14 * dt60;
      cutterReelAngle += (harvester.isMoving ? harvester.speed * 0.22 : 0.04) * dt60;
      if (pingBarnTimer > 0) pingBarnTimer = Math.max(0, pingBarnTimer - dt);
      if (hudPopTimer > 0) {
        hudPopTimer -= dt;
        if (hudPopTimer <= 0 && coinPillEl) coinPillEl.classList.remove('pop');
      }
      if (savePending && now - lastSaveMs >= 1500) {
        saveProgress(true);
      }

      if (!isShopOpen) {
        updateTractor(dt, dt60);
        updateHarvestCheck();
        updateRegrowth(dt);
        updateSellStation(dt);
        updatePads(dt);
        updateHelperDrones(dt);
        updateParticles(dt60);
      }
      updateCamera(dt, false);

      renderScene();
      renderOverlay();
      animId = requestAnimationFrame(loop);
    }

    // ========================================================================
    // 3D WebGL Scene Render
    // ========================================================================
    function drawTractor(camPos) {
      const tDef = getTrailerDef();
      const S = tDef.rigScale;
      const rootMat = mat4SetTRS(
        _mRoot,
        harvester.x, 0, harvester.z,
        -harvester.pitchTilt,
        Math.PI / 2 - harvester.angle,
        harvester.rollTilt,
        S, S, S
      );

      // Prestige color highlights on Level 3+ & Level 5+
      const chassisTint = playerLevel >= 5 ? [1.08, 1.0, 0.88] : [1, 1, 1];
      drawMeshStd('tractor_chassis', rootMat, chassisTint, 0.42, 0);

      // Rotating Amber Beacon
      const beaconPulse = Math.max(0, Math.sin(harvester.beaconAngle));
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 2.95, -0.58, 0, harvester.beaconAngle, 0, 0.17, 0.17, 0.17));
      drawMeshStd('beacon_glow', _mSub, [1, 1, 1], 0.2, 0.45 + beaconPulse * 0.55);

      // Prestige Roof Gold Lightbar & Twin Cab Trim (Level 2+)
      if (playerLevel >= 2) {
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 2.92, 0.45, 0, 0, 0, 1.1, 0.12, 0.18));
        drawMeshStd('cutter_yellow', _mSub, [1, 1, 1], 0.35, 0.2);
      }
      if (playerLevel >= 3) {
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, -1.12, 1.25, 0.1, 0, 0, 0, 0.12, 0.12, 2.6));
        drawMeshStd('cutter_yellow', _mSub, [1, 1, 1], 0.45, 0.15);
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 1.12, 1.25, 0.1, 0, 0, 0, 0.12, 0.12, 2.6));
        drawMeshStd('cutter_yellow', _mSub, [1, 1, 1], 0.45, 0.15);
      }

      // Wheels (bigger heavy lug scale at Lv. 2+)
      const wScale = playerLevel >= 2 ? 1.14 : 1.0;
      const pv = modelsPack.tractorPivots || {};
      const steerYaw = -harvester.steerVisual;
      const wRot = harvester.wheelRot;
      if (pv.steer_fl && pv.wheel_fl) {
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, pv.steer_fl[0], pv.steer_fl[1], pv.steer_fl[2], 0, steerYaw, 0, 1, 1, 1));
        drawMeshStd('tractor_steer_fl', _mSub, [1, 1, 1], 0.35, 0);
        mat4Multiply(_mChild, _mSub, mat4SetTRS(_mTmp, pv.wheel_fl[0] - pv.steer_fl[0], pv.wheel_fl[1] - pv.steer_fl[1], pv.wheel_fl[2] - pv.steer_fl[2], wRot, 0, 0, wScale, wScale, wScale));
        drawMeshStd('tractor_wheel_fl', _mChild, [1, 1, 1], 0.2, 0);
      }
      if (pv.steer_fr && pv.wheel_fr) {
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, pv.steer_fr[0], pv.steer_fr[1], pv.steer_fr[2], 0, steerYaw, 0, 1, 1, 1));
        drawMeshStd('tractor_steer_fr', _mSub, [1, 1, 1], 0.35, 0);
        mat4Multiply(_mChild, _mSub, mat4SetTRS(_mTmp, pv.wheel_fr[0] - pv.steer_fr[0], pv.wheel_fr[1] - pv.steer_fr[1], pv.wheel_fr[2] - pv.steer_fr[2], wRot, 0, 0, wScale, wScale, wScale));
        drawMeshStd('tractor_wheel_fr', _mChild, [1, 1, 1], 0.2, 0);
      }
      if (pv.wheel_rl) {
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, pv.wheel_rl[0], pv.wheel_rl[1], pv.wheel_rl[2], wRot, 0, 0, wScale, wScale, wScale));
        drawMeshStd('tractor_wheel_rl', _mSub, [1, 1, 1], 0.2, 0);
      }
      if (pv.wheel_rr) {
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, pv.wheel_rr[0], pv.wheel_rr[1], pv.wheel_rr[2], wRot, 0, 0, wScale, wScale, wScale));
        drawMeshStd('tractor_wheel_rr', _mSub, [1, 1, 1], 0.2, 0);
      }

      // Front Cutter Header (Width grows clearly with Blade Upgrades!)
      const cutterW = getCutterWidth() / S;
      const headZ = 2.95;
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, -0.65, 0.72, 2.35, 0, 0, 0, 0.22, 0.25, 1.3));
      drawMeshStd('cutter_arm', _mSub, [1, 1, 1], 0.35, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0.65, 0.72, 2.35, 0, 0, 0, 0.22, 0.25, 1.3));
      drawMeshStd('cutter_arm', _mSub, [1, 1, 1], 0.35, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.56, headZ, 0, 0, 0, cutterW, 0.42, 0.65));
      drawMeshStd('cutter_bar', _mSub, [1, 1, 1], 0.35, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, -cutterW * 0.5, 0.54, headZ + 0.44, 0, 0, 0, 0.26, 0.40, 0.92));
      drawMeshStd('cutter_red', _mSub, [1, 1, 1], 0.4, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, cutterW * 0.5, 0.54, headZ + 0.44, 0, 0, 0, 0.26, 0.40, 0.92));
      drawMeshStd('cutter_red', _mSub, [1, 1, 1], 0.4, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.72, headZ + 0.05, cutterReelAngle * 1.4, 0, 0, cutterW - 0.25, 0.22, 0.22));
      drawMeshStd('cutter_yellow', _mSub, [1, 1, 1], 0.4, 0);
      for (let b = 0; b < 5; b++) {
        const ang = cutterReelAngle + (b * Math.PI * 2) / 5;
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.86 + Math.sin(ang) * 0.50, headZ + 0.08 + Math.cos(ang) * 0.50, ang, 0, 0, cutterW - 0.28, 0.11, 0.18));
        drawMeshStd('cutter_yellow', _mSub, [1, 1, 1], 0.35, 0);
      }

      // Rear Hopper Trailer (Grows physically with Cargo Upgrades & Tandem Axles)
      const { tLen, tWid, tHgt, axles } = tDef;
      const hopZ = -2.18 - tLen * 0.55;
      const wallT = 0.12;
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.56, -2.02, 0, 0, 0, 0.24, 0.15, 0.95));
      drawMeshStd('trailer_frame', _mSub, [1, 1, 1], 0.3, 0);
      const axleZs = axles === 2 ? [hopZ - tLen * 0.24, hopZ + tLen * 0.24] : [hopZ];
      for (const az of axleZs) {
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.42, az, 0, 0, 0, tWid + 0.22, 0.16, 0.22));
        drawMeshStd('trailer_frame', _mSub, [1, 1, 1], 0.3, 0);
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, -(tWid * 0.5 + 0.15), 0.42, az, wRot, 0, 0, 0.86, 0.86, 0.86));
        drawMeshStd('trailer_wheel', _mSub, [1, 1, 1], 0.25, 0);
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, tWid * 0.5 + 0.15, 0.42, az, wRot, 0, 0, 0.86, 0.86, 0.86));
        drawMeshStd('trailer_wheel', _mSub, [1, 1, 1], 0.25, 0);
      }
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.62, hopZ, 0, 0, 0, tWid, 0.18, tLen));
      drawMeshStd('trailer_frame', _mSub, [1, 1, 1], 0.25, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, -(tWid * 0.5 - wallT * 0.5), 0.70 + tHgt * 0.5, hopZ, 0, 0, 0, wallT, tHgt, tLen));
      drawMeshStd('trailer_wall', _mSub, [1, 1, 1], 0.35, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, tWid * 0.5 - wallT * 0.5, 0.70 + tHgt * 0.5, hopZ, 0, 0, 0, wallT, tHgt, tLen));
      drawMeshStd('trailer_wall', _mSub, [1, 1, 1], 0.35, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.70 + tHgt * 0.5, hopZ + tLen * 0.5 - wallT * 0.5, 0, 0, 0, tWid - 0.1, tHgt, wallT));
      drawMeshStd('trailer_wall', _mSub, [1, 1, 1], 0.35, 0);
      mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.70 + tHgt * 0.5, hopZ - tLen * 0.5 + wallT * 0.5, 0, 0, 0, tWid - 0.1, tHgt, wallT));
      drawMeshStd('trailer_wall', _mSub, [1, 1, 1], 0.35, 0);

      // Visible grain fill inside trailer
      const fillPct = Math.min(1, cargoCount / Math.max(1, getMaxCargo()));
      if (fillPct > 0) {
        const gh = Math.max(0.14, tHgt * 0.85 * fillPct);
        mat4Multiply(_mSub, rootMat, mat4SetTRS(_mTmp, 0, 0.72 + gh * 0.5, hopZ, 0, 0, 0, tWid - 0.26, gh, tLen - 0.24));
        drawMeshStd('cutter_yellow', _mSub, [1, 1, 1], 0.1, 0);
      }

      // Draw Automated Helper Drones (Level 2+)
      const activeDrones = getActiveDroneCount();
      for (let d = 0; d < activeDrones; d++) {
        const dr = drones[d];
        const hoverY = 12 + Math.sin(windTime * 2.5 + d * 2.1) * 1.8;
        const dMat = mat4SetTRS(_mSub, dr.x, hoverY, dr.z, 0.12, Math.PI / 2 - dr.angle, 0, 1, 1, 1);
        mat4Multiply(_mChild, dMat, mat4SetTRS(_mTmp, 0, 0, 0, 0, 0, 0, 8, 5, 10));
        drawMeshStd('cutter_red', _mChild, [1, 1, 1], 0.35, 0.08);
        mat4Multiply(_mChild, dMat, mat4SetTRS(_mTmp, 0, 3.5, 0, 0, windTime * 9, 0, 12, 1.0, 2.2));
        drawMeshStd('cutter_yellow', _mChild, [1, 1, 1], 0.35, 0.2);
        mat4Multiply(_mChild, dMat, mat4SetTRS(_mTmp, 0, -1.8, 6.2, 0, 0, 0, 11, 2.0, 3.0));
        drawMeshStd('cutter_bar', _mChild, [1, 1, 1], 0.3, 0);
      }
    }

    const _camPosArr = [0, 0, 0];
    const _ringTintAfford = [0.18, 0.90, 0.44];
    const _ringTintLocked = [0.96, 0.62, 0.08];
    const _sellTint = [0.16, 0.88, 0.42];
    const _upTint = [0.14, 0.72, 0.96];
    const _whiteTint = [1, 1, 1];

    function renderScene() {
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.BLEND);
      gl.clearColor(0.529, 0.808, 0.922, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      _camPosArr[0] = cam.x; _camPosArr[1] = cam.y; _camPosArr[2] = cam.z;
      const camPos = _camPosArr;
      bindStandardProgram(0.0, camPos);
      updateFrustumBounds();

      // 0. Sunny Sky Dome & Meadow Hills
      gl.depthMask(false);
      drawMeshStd('sky_dome', mat4SetTRS(_mRoot, cam.x, 0, cam.z, 0, 0, 0, 1, 1, 1), _whiteTint, 0, 0, 5, 1.0);
      gl.depthMask(true);
      drawMeshStd('mountains', mat4SetTRS(_mRoot, WORLD_WIDTH * 0.5, -2, WORLD_DEPTH * 0.5, 0, 0, 0, 1, 1, 1), _whiteTint, 0.02, 0);

      // 1. Fresh Meadow Ground, Farm Roads & Tilled Crop Plots
      drawTexturedGround('tex_ground_meadow', mat4SetTRS(_mRoot, WORLD_WIDTH * 0.5, 0, WORLD_DEPTH * 0.5, 0, 0, 0, 1, 1, 1), texMeadow, 36, 36, 1, camPos);
      // Connecting sunny dirt paths
      drawTexturedGround('tex_ground_unit', mat4SetTRS(_mRoot, 276, 0.12, 336, 0, 0, 0, 62, 1, 510), texRoad, 0.9, 7.0, 0, camPos);
      drawTexturedGround('tex_ground_unit', mat4SetTRS(_mRoot, 618, 0.12, 336, 0, 0, 0, 52, 1, 460), texRoad, 0.8, 6.0, 0, camPos);
      drawTexturedGround('tex_ground_unit', mat4SetTRS(_mRoot, 515, 0.12, 336, 0, 0, 0, 660, 1, 64), texRoad, 8.2, 0.9, 0, camPos);
      drawTexturedGround('tex_ground_unit', mat4SetTRS(_mRoot, 210, 0.12, sellZone.z, 0, 0, 0, 100, 1, 68), texRoad, 1.2, 1.0, 0, camPos);
      drawTexturedGround('tex_ground_unit', mat4SetTRS(_mRoot, 210, 0.12, upgradeZone.z, 0, 0, 0, 100, 1, 68), texRoad, 1.2, 1.0, 0, camPos);

      // Tilled soil plots (fertile moist #5C3A21 when unlocked, dry warm #8B5A2B when locked)
      for (const f of CROP_FIELDS) {
        const fw = f.bounds.maxX - f.bounds.minX;
        const fd = f.bounds.maxZ - f.bounds.minZ;
        const fx = f.bounds.minX + fw * 0.5;
        const fz = f.bounds.minZ + fd * 0.5;
        if (!isSphereVisible(fx, 0, fz, Math.hypot(fw, fd) * 0.5 + 16)) continue;
        const unlocked = unlockedFields.includes(f.id);
        drawTexturedGround(
          'tex_ground_unit',
          mat4SetTRS(_mRoot, fx, 0.15, fz, 0, 0, 0, fw + 10, 1, fd + 10),
          unlocked ? texSoilFertile : texSoilDry,
          fw / 48, fd / 48, 2, camPos
        );
      }

      // Service circular stone aprons (subtle translucent shadow discs beneath glowing rings)
      bindStandardProgram(0.0, camPos);

      // 2. Soft Alpha-Blended Contact Shadows & Glowing Sell / Upgrade / Gate Rings
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);

      if (isSphereVisible(sellZone.x, 0, sellZone.z, sellZone.radius * 2)) {
        drawMeshStd('shadow_disc', mat4SetTRS(_mRoot, sellZone.x, 0.21, sellZone.z, 0, 0, 0, sellZone.radius * 1.9, 1, sellZone.radius * 1.9), _whiteTint, 0, 0, 6, 0.20);
      }
      if (isSphereVisible(upgradeZone.x, 0, upgradeZone.z, upgradeZone.radius * 2)) {
        drawMeshStd('shadow_disc', mat4SetTRS(_mRoot, upgradeZone.x, 0.21, upgradeZone.z, 0, 0, 0, upgradeZone.radius * 1.9, 1, upgradeZone.radius * 1.9), _whiteTint, 0, 0, 6, 0.20);
      }

      drawMeshStd('shadow_disc', mat4SetTRS(_mRoot, harvester.x - Math.cos(harvester.angle) * 5, 0.24, harvester.z - Math.sin(harvester.angle) * 5, 0, Math.PI / 2 - harvester.angle, 0, 36, 1, 74), _whiteTint, 0, 0, 6, 0.36);
      for (const b of buildings) {
        if (!isSphereVisible(b.x, 4, b.z, b.r * 2.3 + 12)) continue;
        drawMeshStd('shadow_disc', mat4SetTRS(_mRoot, b.x, 0.22, b.z, 0, 0, 0, b.r * 2.1, 1, b.r * 2.1), _whiteTint, 0, 0, 6, 0.32);
      }
      for (const s of shadowSpots) {
        if (!isSphereVisible(s[0], 2, s[1], s[2] * 2.2)) continue;
        drawMeshStd('shadow_disc', mat4SetTRS(_mRoot, s[0], 0.22, s[1], 0, 0, 0, s[2] * 2, 1, s[2] * 2), _whiteTint, 0, 0, 6, 0.24);
      }

      // Drone shadows
      const activeDrones = getActiveDroneCount();
      for (let d = 0; d < activeDrones; d++) {
        drawMeshStd('shadow_disc', mat4SetTRS(_mRoot, drones[d].x, 0.25, drones[d].z, 0, 0, 0, 14, 1, 14), _whiteTint, 0, 0, 6, 0.28);
      }

      // Glowing Green Sell Ring & Cyan/Amber Upgrade Ring + Locked Gate Pads
      const pulse = 0.65 + 0.25 * Math.sin(windTime * 2.6);
      if (isSphereVisible(sellZone.x, 0, sellZone.z, sellZone.radius * 2)) {
        drawMeshStd('ring_quad', mat4SetTRS(_mRoot, sellZone.x, 0.25, sellZone.z, 0, 0, 0, sellZone.radius * 1.9, 1, sellZone.radius * 1.9), _sellTint, 0, 0.35, 8, pulse);
      }
      if (isSphereVisible(upgradeZone.x, 0, upgradeZone.z, upgradeZone.radius * 2)) {
        drawMeshStd('ring_quad', mat4SetTRS(_mRoot, upgradeZone.x, 0.25, upgradeZone.z, 0, 0, 0, upgradeZone.radius * 1.9, 1, upgradeZone.radius * 1.9), _upTint, 0, 0.35, 8, pulse);
      }
      for (const f of CROP_FIELDS) {
        if (unlockedFields.includes(f.id) || !f.gatePad) continue;
        if (!isSphereVisible(f.gatePad.x, 0, f.gatePad.z, f.gatePad.radius * 2.2)) continue;
        const canAfford = coins >= f.unlockCost;
        drawMeshStd('ring_quad', mat4SetTRS(_mRoot, f.gatePad.x, 0.25, f.gatePad.z, 0, 0, 0, f.gatePad.radius * 2.0, 1, f.gatePad.radius * 2.0), canAfford ? _ringTintAfford : _ringTintLocked, 0, 0.3, 8, canAfford ? 0.95 : 0.7);
      }

      gl.depthMask(true);
      gl.disable(gl.BLEND);

      // 3. White Drifting Low-Poly Clouds
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.x += c.speed;
        if (c.x > WORLD_WIDTH + 320) c.x = -340;
        if (isSphereVisible(c.x, c.y, c.z, c.w + 22)) {
          drawMeshStd('cloud', mat4SetTRS(_mRoot, c.x, c.y, c.z, 0, 0, 0, c.w, c.h, c.d), _whiteTint, 0, 0.35);
        }
      }

      // 4. Quaternius Barns, Silo, Coops, Water Tower, Well & Spinning Windmills
      for (const b of buildings) {
        if (!isSphereVisible(b.x, 22, b.z, Math.max(48, b.r * 2.4))) continue;
        drawMeshStd(b.mesh, mat4SetTRS(_mRoot, b.x, 0, b.z, 0, b.rot, 0, b.scale, b.scale, b.scale), _whiteTint, 0.16, 0);
      }
      for (const w of windmills) {
        if (!isSphereVisible(w.x, 30, w.z, 68)) continue;
        mat4SetTRS(_mRoot, w.x, 0, w.z, 0, w.rot, 0, w.scale, w.scale, w.scale);
        if (w.kind === 'tower') {
          drawMeshStd('tower_windmill', _mRoot, _whiteTint, 0.15, 0);
          mat4Multiply(_mSub, _mRoot, mat4SetTRS(_mTmp, 0.014, 7.404, 1.506, 0, 0, windmillAngle, 1, 1, 1));
          drawMeshStd('tower_windmill_blades', _mSub, _whiteTint, 0.18, 0);
        } else {
          drawMeshStd('windmill_tower', _mRoot, _whiteTint, 0.15, 0);
          mat4Multiply(_mSub, _mRoot, mat4SetTRS(_mTmp, 0, 8.94, 0.705, 0, 0, windmillAngle * 1.4, 1, 1, 1));
          drawMeshStd('windmill_blades', _mSub, _whiteTint, 0.18, 0);
        }
      }

      // Revolving golden upgrade gear over Workshop
      if (isSphereVisible(upgradeZone.x - 18, 46, upgradeZone.z, 24)) {
        drawMeshStd('workshop_gear', mat4SetTRS(_mRoot, upgradeZone.x - 18, 46 + Math.sin(windTime * 2) * 3, upgradeZone.z, 0.3, windTime * 1.6, 0, 9, 9, 3.5), _whiteTint, 0.5, 0.25);
      }

      // 5. Fenced Plots & 3D Nature (Frustum-Culled + GPU Instanced)
      drawInstancedCulledBatch('fence', fenceBatches.fence, _whiteTint, 0, camPos, 8, 28);
      drawInstancedCulledBatch('fence2', fenceBatches.fence2, _whiteTint, 0, camPos, 8, 28);
      drawInstancedCulledBatch('pine_tree', floraBatches.pine_tree, _whiteTint, 0.003, camPos, 22, 46);
      drawInstancedCulledBatch('oak_tree', floraBatches.oak_tree, _whiteTint, 0.004, camPos, 22, 46);
      drawInstancedCulledBatch('oak_tree_2', floraBatches.oak_tree_2, _whiteTint, 0.004, camPos, 22, 46);
      drawInstancedCulledBatch('apple_tree', floraBatches.apple_tree, _whiteTint, 0.004, camPos, 22, 46);
      drawInstancedCulledBatch('orange_tree', floraBatches.orange_tree, _whiteTint, 0.004, camPos, 22, 46);
      drawInstancedCulledBatch('bush_berry', floraBatches.bush_berry, _whiteTint, 0.008, camPos, 10, 26);
      drawInstancedCulledBatch('grass_3d', floraBatches.grass_3d, _whiteTint, 0.016, camPos, 6, 20);
      drawInstancedCulledBatch('flower_3d', floraBatches.flower_3d, _whiteTint, 0.016, camPos, 6, 20);
      drawInstancedCulledBatch('rock', floraBatches.rock, _whiteTint, 0, camPos, 8, 22);

      // 6. Instanced 3-Stage Regrowing Crops (Stubble -> Sprout -> Growing -> Mature)
      _stubbleList.length = 0;
      for (const f of CROP_FIELDS) {
        _cropBatches[f.id].length = 0;
        _sproutBatches[f.id].length = 0;
        _growingBatches[f.id].length = 0;
      }

      for (let i = 0; i < cropTiles.length; i++) {
        const t = cropTiles[i];
        const f = t.field;
        if (!unlockedFields.includes(f.id)) continue;
        if (!isSphereVisible(t.x, 8, t.z, 26)) continue;

        if (t.mature) {
          let popS = 1.0;
          if (t.reboundTimer > 0) {
            const p = t.reboundTimer / 0.28;
            popS = 1.0 + Math.sin(p * Math.PI) * 0.22;
          }
          _cropBatches[f.id].push(t.x, t.z, t.rot, f.scale * popS);
        } else {
          if (t.popTimer > 0) {
            const p = t.popTimer / 0.24;
            _cropBatches[f.id].push(t.x, t.z, t.rot, f.scale * Math.max(0.15, p));
            continue;
          }
          const pct = Math.min(0.99, t.regrowTimer / f.regrowSec);
          if (pct < 0.20) {
            _stubbleList.push(t.x, t.z, t.rot, 0.85);
          } else if (pct < 0.60) {
            const stagePct = (pct - 0.20) / 0.40;
            _sproutBatches[f.id].push(t.x, t.z, t.rot, f.sproutScale * (0.45 + stagePct * 0.55));
          } else {
            const stagePct = (pct - 0.60) / 0.40;
            _growingBatches[f.id].push(t.x, t.z, t.rot, f.scale * (0.52 + stagePct * 0.36));
          }
        }
      }

      if (_stubbleList.length > 0) drawInstancedBatch('stubble', _stubbleList, _whiteTint, 0, camPos);
      for (const f of CROP_FIELDS) {
        if (_sproutBatches[f.id].length > 0) drawInstancedBatch(f.sproutMesh, _sproutBatches[f.id], f.sproutTint, 0.014, camPos);
        if (_growingBatches[f.id].length > 0) drawInstancedBatch(f.mesh, _growingBatches[f.id], f.growingTint, 0.018, camPos);
        if (_cropBatches[f.id].length > 0) drawInstancedBatch(f.mesh, _cropBatches[f.id], f.tint, 0.022, camPos);
      }

      // 7. 3D Particles
      bindStandardProgram(0, camPos);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const s = p.size * Math.max(0.25, p.life / 24);
        drawMeshStd('unit_box', mat4SetTRS(_mRoot, p.x, p.y, p.z, p.life * 0.25, p.life * 0.18, 0, s, s, s), p.color, 0.1, 0.15);
      }

      // 8. Harvester Tractor, Cutter Header, Trailer & Helper Drones
      drawTractor(camPos);
    }

    // ========================================================================
    // 2D In-World Labels, Floating Feedback & Virtual Joystick Overlay
    // ========================================================================
    function drawWorldPill(x, y, text, bgColor, textColor, borderColor) {
      hudCtx.save();
      hudCtx.font = 'bold 12px system-ui, -apple-system, sans-serif';
      const w = hudCtx.measureText(text).width + 20;
      const h = 24;
      const left = x - w * 0.5;
      const top = y - h * 0.5;
      hudCtx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      hudCtx.beginPath();
      hudCtx.roundRect(left, top + 2.5, w, h, 12);
      hudCtx.fill();
      hudCtx.fillStyle = bgColor;
      hudCtx.strokeStyle = borderColor;
      hudCtx.lineWidth = 1.6;
      hudCtx.beginPath();
      hudCtx.roundRect(left, top, w, h, 12);
      hudCtx.fill();
      hudCtx.stroke();
      hudCtx.fillStyle = textColor;
      hudCtx.textAlign = 'center';
      hudCtx.textBaseline = 'middle';
      hudCtx.fillText(text, x, y + 0.5);
      hudCtx.restore();
    }

    function renderOverlay() {
      hudCtx.clearRect(0, 0, hudCanvas.width, hudCanvas.height);

      // Sell & Upgrade floating labels
      const sellLbl = projectToScreen(sellZone.x, 38, sellZone.z);
      if (sellLbl) {
        drawWorldPill(sellLbl.x, sellLbl.y, '🌾 SELL ZONE', 'rgba(220, 252, 231, 0.92)', '#166534', '#22C55E');
      }
      const upLbl = projectToScreen(upgradeZone.x, 38, upgradeZone.z);
      if (upLbl) {
        drawWorldPill(upLbl.x, upLbl.y, '⚙️ UPGRADES', 'rgba(224, 242, 254, 0.92)', '#0369A1', '#38BDF8');
      }

      // Price-tagged Unlock Pads for locked plots + progress arc
      for (const f of CROP_FIELDS) {
        if (unlockedFields.includes(f.id) || !f.gatePad) continue;
        const p = projectToScreen(f.gatePad.x, 26, f.gatePad.z);
        if (!p) continue;
        const canAfford = coins >= f.unlockCost;
        drawWorldPill(
          p.x, p.y,
          `🔒 ${f.shortName} • ${f.unlockCost.toLocaleString()} 🪙`,
          canAfford ? 'rgba(220, 252, 231, 0.95)' : 'rgba(255, 255, 255, 0.90)',
          canAfford ? '#15803D' : '#92400E',
          canAfford ? '#22C55E' : '#F59E0B'
        );
        if (activeGatePad === f && gateUnlockTimer > 0) {
          const pct = Math.min(1, gateUnlockTimer / 0.55);
          hudCtx.save();
          hudCtx.strokeStyle = '#22C55E';
          hudCtx.lineWidth = 4;
          hudCtx.beginPath();
          hudCtx.arc(p.x, p.y + 24, 11, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
          hudCtx.stroke();
          hudCtx.restore();
        }
      }

      // Directional Barn Compass when player clicks Sell shortcut or Cargo Full
      if (cargoCount >= getMaxCargo() || pingBarnTimer > 0) {
        const distToBarn = Math.hypot(sellZone.x - harvester.x, sellZone.z - harvester.z);
        if (distToBarn > 75) {
          const tr = projectToScreen(harvester.x, 38, harvester.z);
          if (tr) {
            const label = cargoCount >= getMaxCargo() ? '⚠️ CARGO FULL → BARN' : '⬅️ TO BARN SILO';
            drawWorldPill(tr.x, tr.y, label, 'rgba(254, 242, 242, 0.95)', '#B91C1C', '#EF4444');
          }
        }
      }

      // Floating "+10" Harvest & Coin Feedback Numbers
      for (let i = 0; i < floatingPopups.length; i++) {
        const fp = floatingPopups[i];
        const pt = projectToScreen(fp.x, fp.y, fp.z);
        if (!pt) continue;
        hudCtx.save();
        hudCtx.globalAlpha = Math.max(0, Math.min(1, fp.alpha));
        hudCtx.font = '800 15px system-ui, -apple-system, sans-serif';
        hudCtx.textAlign = 'center';
        hudCtx.lineWidth = 3;
        hudCtx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        hudCtx.strokeText(fp.text, pt.x, pt.y);
        hudCtx.fillStyle = fp.color || '#FFFFFF';
        hudCtx.fillText(fp.text, pt.x, pt.y);
        if (fp.sub) {
          hudCtx.font = '800 12px system-ui, -apple-system, sans-serif';
          hudCtx.strokeText(fp.sub, pt.x, pt.y - 16);
          hudCtx.fillStyle = '#FDE047';
          hudCtx.fillText(fp.sub, pt.x, pt.y - 16);
        }
        hudCtx.restore();
      }

      // Floating Soft Virtual Joystick (handled by MobileControls on touch; canvas fallback for desktop mouse drag)
      if (joy.active && !hvJoy) {
        hudCtx.save();
        hudCtx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        hudCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        hudCtx.lineWidth = 2.5;
        hudCtx.beginPath();
        hudCtx.arc(joy.startX, joy.startY, 38, 0, Math.PI * 2);
        hudCtx.fill();
        hudCtx.stroke();

        hudCtx.fillStyle = '#D62828';
        hudCtx.beginPath();
        hudCtx.arc(joy.startX + joy.dx * 28, joy.startY + joy.dz * 28, 16, 0, Math.PI * 2);
        hudCtx.fill();
        hudCtx.strokeStyle = '#FCBF49';
        hudCtx.lineWidth = 2;
        hudCtx.stroke();
        hudCtx.restore();
      }
    }

    // ========================================================================
    // Upgrade & Land Expansion Modal
    // ========================================================================
    function toggleShop() {
      if (isShopOpen) closeShop();
      else openShop();
    }

    function openShop() {
      isShopOpen = true;
      clearInputs();
      let backdrop = stageEl.querySelector('#hv-shop-backdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'hv-shop-backdrop';
        backdrop.className = 'hv-shop-backdrop';
        stageEl.appendChild(backdrop);
      }
      renderShop(backdrop);
    }

    function closeShop() {
      isShopOpen = false;
      const el = stageEl.querySelector('#hv-shop-backdrop');
      if (el) el.remove();
    }

    function renderShop(backdrop) {
      const upRows = Object.values(UPGRADE_DEFS).map((def) => {
        const lvl = upgradeLevels[def.key];
        const cost = getUpgradeCost(def.key, lvl);
        const maxed = lvl >= def.maxLevel;
        const canBuy = !maxed && coins >= cost;
        return `
          <div class="hv-shop-row">
            <div>
              <div style="font-weight:800;font-size:14px;">${def.icon} ${def.title} <span style="color:#64748B;font-size:12px;">Lv.${lvl}/${def.maxLevel}</span></div>
              <div style="font-size:12px;color:#64748B;">${def.desc}</div>
            </div>
            <button type="button" class="hv-buy-btn" data-up="${def.key}" ${canBuy ? '' : 'disabled'}>
              ${maxed ? 'MAX' : `${cost.toLocaleString()} 🪙`}
            </button>
          </div>
        `;
      }).join('');

      const fieldRows = CROP_FIELDS.filter(f => f.unlockCost > 0).map((f) => {
        const isUnl = unlockedFields.includes(f.id);
        const canBuy = !isUnl && coins >= f.unlockCost;
        return `
          <div class="hv-field-card" style="background:${isUnl ? '#F0FDF4' : '#FFFBEB'};border-color:${isUnl ? '#BBF7D0' : '#FDE68A'};">
            <div style="font-size:20px;line-height:1;">${f.icon}</div>
            <div style="font-weight:800;font-size:12px;">${f.shortName}</div>
            <div style="font-size:10px;color:#64748B;">${f.baseYield * f.marketPrice}🪙 • ${f.regrowSec}s</div>
            <button type="button" class="hv-buy-btn" style="padding:5px 10px;font-size:11px;width:100%;" data-field="${f.id}" ${isUnl || !canBuy ? 'disabled' : ''}>
              ${isUnl ? 'OPEN' : `${f.unlockCost.toLocaleString()} 🪙`}
            </button>
          </div>
        `;
      }).join('');

      backdrop.innerHTML = `
        <div class="hv-shop-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <div>
              <div style="font-size:17px;font-weight:900;color:#1E293B;">🚜 Harvester Upgrades</div>
              <div style="font-size:12px;color:#64748B;">Coins: <strong style="color:#D97706;">${coins.toLocaleString()} 🪙</strong> • Lv.${playerLevel}</div>
            </div>
            <button type="button" id="hv-shop-close" style="border:none;background:#F1F5F9;width:30px;height:30px;border-radius:50%;font-weight:900;cursor:pointer;">✕</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">${upRows}</div>
          <div style="font-size:12px;font-weight:800;color:#475569;margin-bottom:6px;">🌱 Expand Farm Land</div>
          <div class="hv-field-grid">${fieldRows}</div>
        </div>
      `;

      backdrop.querySelector('#hv-shop-close').onclick = closeShop;
      backdrop.onclick = (e) => { if (e.target === backdrop) closeShop(); };

      backdrop.querySelectorAll('[data-up]').forEach((btn) => {
        btn.onclick = () => {
          const k = btn.dataset.up;
          const cost = getUpgradeCost(k, upgradeLevels[k]);
          if (coins < cost || upgradeLevels[k] >= UPGRADE_DEFS[k].maxLevel) return;
          coins -= cost;
          upgradeLevels[k]++;
          playSfx('upgrade');
          saveProgress();
          syncHUD();
          renderShop(backdrop);
        };
      });

      backdrop.querySelectorAll('[data-field]').forEach((btn) => {
        btn.onclick = () => {
          if (unlockField(btn.dataset.field)) renderShop(backdrop);
        };
      });
    }

    // ========================================================================
    // Controls (Keyboard + Soft Floating Virtual Joystick + Buttons)
    // ========================================================================
    function clearInputs() {
      realKeys.up = realKeys.down = realKeys.left = realKeys.right = false;
      tapKeys.up = tapKeys.down = tapKeys.left = tapKeys.right = false;
      joy.active = false;
      joy.dx = 0;
      joy.dz = 0;
    }

    function handleKeyDown(e) {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'e', 'u', 'c', 'v', 'm'].includes(k)) {
        lastNativeKeyMs = Date.now();
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'arrowup' || k === 'w') realKeys.up = true;
      if (k === 'arrowdown' || k === 's') realKeys.down = true;
      if (k === 'arrowleft' || k === 'a') realKeys.left = true;
      if (k === 'arrowright' || k === 'd') realKeys.right = true;
      if (!e.repeat) {
        if (k === 'e' || k === 'u') toggleShop();
        if (k === 'c' || k === 'v') { cameraMode = cameraMode === 'angled' ? 'chase' : 'angled'; }
        if (k === 'm') toggleMute();
      }
    }

    function handleKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') realKeys.up = false;
      if (k === 'arrowdown' || k === 's') realKeys.down = false;
      if (k === 'arrowleft' || k === 'a') realKeys.left = false;
      if (k === 'arrowright' || k === 'd') realKeys.right = false;
    }

    function toggleMute() {
      muted = !muted;
      if (muteBtn) muteBtn.textContent = muted ? '🔇' : '🔊';
      saveProgress();
    }

    function resetFarm() {
      coins = 0;
      totalEarned = 0;
      xp = 0;
      playerLevel = 1;
      cargoCount = 0;
      cargoByCrop = { wheat: 0, corn: 0, tomato: 0, pumpkin: 0 };
      upgradeLevels = { cutter: 0, speed: 0, capacity: 0, profit: 0 };
      unlockedFields = ['wheat'];
      harvester.x = 274;
      harvester.z = 245;
      harvester.angle = -0.25;
      harvester.speed = 0;
      cropTiles.forEach((t) => {
        t.mature = true;
        t.regrowTimer = 0;
        t.popTimer = 0;
        t.reboundTimer = 0;
      });
      particles = [];
      floatingPopups = [];
      closeShop();
      saveProgress();
      syncHUD();
      updateCamera(0.016, true);
    }

    function getCanvasPt(e) {
      const r = stageEl.getBoundingClientRect();
      return {
        x: e.clientX - r.left,
        y: e.clientY - r.top
      };
    }

    const hvJoy = (window.MobileControls && typeof window.MobileControls.attachJoystick === 'function')
      ? window.MobileControls.attachJoystick(glCanvas, {
          overlayHost: stageEl,
          deadzone: 0.1,
          maxRadius: 38,
          filter: () => !isShopOpen,
          onStart: () => {
            joy.active = true;
            joy.dx = 0;
            joy.dz = 0;
          },
          onMove: (st) => {
            joy.active = true;
            joy.dx = st.x;
            joy.dz = st.y;
          },
          onEnd: () => {
            joy.active = false;
            joy.dx = 0;
            joy.dz = 0;
          }
        })
      : null;

    glCanvas.addEventListener('pointerdown', (e) => {
      if (isShopOpen) return;
      if (e.pointerType === 'touch' && hvJoy) return;
      try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
      const pt = getCanvasPt(e);
      joy.active = true;
      joy.pointerId = e.pointerId;
      joy.startX = pt.x;
      joy.startY = pt.y;
      joy.dx = 0;
      joy.dz = 0;
    });

    glCanvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' && hvJoy) return;
      if (!joy.active) return;
      const pt = getCanvasPt(e);
      const rx = pt.x - joy.startX;
      const ry = pt.y - joy.startY;
      const d = Math.hypot(rx, ry);
      if (d > 4) {
        const cl = Math.min(1, d / 32);
        joy.dx = (rx / d) * cl;
        joy.dz = (ry / d) * cl;
      } else {
        joy.dx = 0;
        joy.dz = 0;
      }
    });

    function releaseJoy(e) {
      if (e && e.pointerId !== undefined) {
        try { glCanvas.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      joy.active = false;
      joy.dx = 0;
      joy.dz = 0;
    }
    glCanvas.addEventListener('pointerup', releaseJoy);
    glCanvas.addEventListener('pointercancel', releaseJoy);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearInputs);

    if (camBtn) camBtn.onclick = () => { camBtn.blur(); cameraMode = cameraMode === 'angled' ? 'chase' : 'angled'; };
    if (muteBtn) muteBtn.onclick = () => { muteBtn.blur(); toggleMute(); };
    if (resetBtn) resetBtn.onclick = () => { resetBtn.blur(); resetFarm(); };
    if (shopBtn) shopBtn.onclick = () => { shopBtn.blur(); toggleShop(); };
    if (sellShortcutBtn) sellShortcutBtn.onclick = () => { sellShortcutBtn.blur(); pingBarnTimer = 2.6; };

    function pulseTapKey(dir) {
      tapKeys[dir] = true;
      if (tapTimers[dir]) clearTimeout(tapTimers[dir]);
      tapTimers[dir] = setTimeout(() => { tapKeys[dir] = false; }, 160);
    }

    syncHUD();
    updateCamera(0.016, true);
    renderScene();
    renderOverlay();
    lastFrameTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey: (k) => {
        if (Date.now() - lastNativeKeyMs < 40) return;
        const key = String(k || '').toLowerCase();
        if (key === 'arrowup' || key === 'w') pulseTapKey('up');
        if (key === 'arrowdown' || key === 's') pulseTapKey('down');
        if (key === 'arrowleft' || key === 'a') pulseTapKey('left');
        if (key === 'arrowright' || key === 'd') pulseTapKey('right');
        if (key === 'c' || key === 'v') cameraMode = cameraMode === 'angled' ? 'chase' : 'angled';
        if (key === 'e' || key === 'u') toggleShop();
      },
      _debug: {
        getState: () => ({
          coins, totalEarned, xp, playerLevel, cargoCount, maxCargo: getMaxCargo(),
          upgradeLevels: { ...upgradeLevels },
          unlockedFields: [...unlockedFields],
          harvester: { ...harvester },
          drones: getActiveDroneCount(),
          cropCount: cropTiles.length,
          cutterWidth: getCutterWidth()
        }),
        teleport: (x, z, ang = 0) => { harvester.x = x; harvester.z = z; harvester.angle = ang; updateCamera(0.016, true); },
        stepHarvest: (dt = 0.016) => { updateHarvestCheck(); updateRegrowth(dt); updateSellStation(dt); updatePads(dt); renderScene(); renderOverlay(); },
        grantCoins: (c) => addCoins(c, true),
        grantXp: (x) => addXp(x)
      },
      destroy: () => {
        if (savePending) saveProgress(true);
        destroyed = true;
        cancelAnimationFrame(animId);
        if (hvJoy) hvJoy.destroy();
        if (offHvVp) offHvVp();
        if (resizeObs) resizeObs.disconnect();
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        window.removeEventListener('blur', clearInputs);
        Object.values(tapTimers).forEach(t => clearTimeout(t));
        allGpuBuffers.forEach(b => gl.deleteBuffer(b));
        allGpuTextures.forEach(t => gl.deleteTexture(t));
        if (progStd) gl.deleteProgram(progStd);
        if (progInst) gl.deleteProgram(progInst);
        if (progTex) gl.deleteProgram(progTex);
        if (audioCtx && typeof audioCtx.close === 'function') {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.HarvestValleyGame = HarvestValleyGame;
}
