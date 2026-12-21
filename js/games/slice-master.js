/**
 * ArcadeNexus - Slice Master (3D Hyper-Casual Arcade)
 * - Direct launch (no front-end start screen), Coins-only HUD (stage hidden)
 * - Batched, zero-GC-churn WebGL renderer for locked 60fps performance
 * - Vibrant cheerful colors under a clear azure blue sky across all biomes
 * - Zero floating cut/combo text popups for distraction-free slicing
 * - Swept substep blade-vs-handle slicing physics & layered Web Audio knife SFX
 * - Interstitial ad every 3 completed stages + Checkpoint Continue (10,000 Coins or Ad)
 */

const SliceMasterGame = (function () {
  // 9 Cosmetic-Only Knives (uniform physics hitbox, unique visuals & trails)
  const BLADES = [
    { id: 'chef',      name: 'Chef Knife',       mesh: 'knife_chef',    tint: [1.08, 1.08, 1.10], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [1.00, 1.00, 1.00], swatch: '#e2e8f0', border: '#92400e' },
    { id: 'cleaver',   name: 'Butcher Cleaver',  mesh: 'knife_cleaver', tint: [1.12, 1.06, 1.08], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [0.98, 0.36, 0.44], swatch: '#fda4af', border: '#9f1239' },
    { id: 'emerald',   name: 'Emerald Edge',     mesh: 'knife_utensil', tint: [0.76, 1.20, 0.96], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [0.16, 0.96, 0.62], swatch: '#6ee7b7', border: '#065f46' },
    { id: 'gold',      name: 'Golden Slicer',    mesh: 'knife_slicer',  tint: [1.30, 1.08, 0.48], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [1.00, 0.86, 0.20], swatch: '#fde047', border: '#92400e' },
    { id: 'cyber',     name: 'Neon Cyber',       mesh: 'knife_cheese',  tint: [0.58, 1.10, 1.36], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [0.18, 0.86, 1.00], swatch: '#38bdf8', border: '#0369a1' },
    { id: 'solar',     name: 'Solar Cutter',     mesh: 'knife_pizza',   tint: [1.30, 0.82, 0.44], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [1.00, 0.56, 0.14], swatch: '#fb923c', border: '#9a3412' },
    { id: 'ruby',      name: 'Crimson Katana',   mesh: 'knife_slicer',  tint: [1.28, 0.56, 0.68], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [0.98, 0.24, 0.54], swatch: '#f43f5e', border: '#881337' },
    { id: 'obsidian',  name: 'Obsidian Blade',   mesh: 'knife_cleaver', tint: [0.50, 0.52, 0.68], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [0.68, 0.42, 0.98], swatch: '#a78bfa', border: '#312e81' },
    { id: 'prismatic', name: 'Prismatic Crown',  mesh: 'knife_cheese',  tint: [1.22, 1.24, 1.32], tip: 1.66, bladeStart: 0.22, handle: -0.92, trailCol: [1.00, 0.92, 0.46], swatch: '#fef08a', border: '#7c3aed' }
  ];

  // Escalating Gacha unlock costs: 1st = 5,000, 2nd = 8,000, rising progressively
  const GACHA_COSTS = [5000, 8000, 12000, 17000, 23000, 30000, 40000, 52000];
  const CONTINUE_COIN_COST = 10000;

  const PROP_TYPES = [
    { kind: 'watermelon',  pts: 18, coins: 8,  hex: '#ef4444', holder: 'cutting_board' },
    { kind: 'apple',       pts: 14, coins: 6,  hex: '#22c55e', holder: 'cutting_board' },
    { kind: 'orange',      pts: 14, coins: 6,  hex: '#fb923c', holder: 'cutting_board' },
    { kind: 'donut',       pts: 20, coins: 10, hex: '#f472b6', holder: 'plate' },
    { kind: 'cake',        pts: 24, coins: 12, hex: '#fb7185', holder: 'plate' },
    { kind: 'burger',      pts: 26, coins: 12, hex: '#f59e0b', holder: 'plate' },
    { kind: 'pineapple',   pts: 24, coins: 10, hex: '#facc15', holder: 'cutting_board' },
    { kind: 'cupcake',     pts: 20, coins: 9,  hex: '#ec4899', holder: 'plate' },
    { kind: 'sushi',       pts: 25, coins: 12, hex: '#fb7185', holder: 'cutting_board' },
    { kind: 'cheese',      pts: 18, coins: 8,  hex: '#fde047', holder: 'cutting_board' },
    { kind: 'croissant',   pts: 16, coins: 8,  hex: '#f59e0b', holder: 'plate' },
    { kind: 'candy_twist', pts: 22, coins: 10, hex: '#ec4899', holder: 'plate' },
    { kind: 'wood_block',  pts: 20, coins: 8,  hex: '#d97706', holder: 'cutting_board' }
  ];

  const BONUS_PROP_TYPES = [
    { kind: 'cash_stack', pts: 60,  coins: 25, hex: '#22c55e', holder: 'plate' },
    { kind: 'gold_bar',   pts: 120, coins: 50, hex: '#fbbf24', holder: 'plate' }
  ];

  // Cheerful, high-saturation themes — ALWAYS paired with a crisp bright Blue Sky
  const STAGE_THEMES = [
    {
      name: 'Sunny Meadow',
      skyTop: [0.07, 0.56, 0.99], skyBot: [0.58, 0.91, 1.00],
      hillA: [0.22, 0.86, 0.40], hillB: [0.12, 0.72, 0.34], floorCol: [0.18, 0.80, 0.44],
      platTop: [1.00, 1.00, 0.98], platPanel: [0.92, 0.96, 1.00], platTrim: [0.08, 0.84, 0.44]
    },
    {
      name: 'Tropical Breeze',
      skyTop: [0.05, 0.60, 0.99], skyBot: [0.56, 0.93, 1.00],
      hillA: [0.16, 0.84, 0.72], hillB: [0.08, 0.68, 0.64], floorCol: [0.12, 0.78, 0.76],
      platTop: [1.00, 0.99, 0.95], platPanel: [0.94, 0.96, 0.98], platTrim: [1.00, 0.52, 0.14]
    },
    {
      name: 'Carnival Park',
      skyTop: [0.10, 0.54, 0.99], skyBot: [0.62, 0.90, 1.00],
      hillA: [0.28, 0.84, 0.52], hillB: [0.16, 0.70, 0.48], floorCol: [0.22, 0.78, 0.56],
      platTop: [1.00, 0.99, 1.00], platPanel: [0.94, 0.93, 0.99], platTrim: [0.98, 0.28, 0.62]
    },
    {
      name: 'Skyline Oasis',
      skyTop: [0.08, 0.50, 0.98], skyBot: [0.60, 0.89, 1.00],
      hillA: [0.24, 0.84, 0.48], hillB: [0.14, 0.70, 0.58], floorCol: [0.16, 0.76, 0.68],
      platTop: [1.00, 1.00, 1.00], platPanel: [0.90, 0.96, 1.00], platTrim: [0.04, 0.78, 0.96]
    }
  ];

  const BONUS_THEME = {
    name: 'Gold Vault Blue',
    skyTop: [0.06, 0.50, 0.98], skyBot: [0.62, 0.91, 1.00],
    hillA: [0.24, 0.84, 0.44], hillB: [0.14, 0.70, 0.38], floorCol: [0.18, 0.78, 0.50],
    platTop: [1.00, 0.98, 0.86], platPanel: [0.98, 0.92, 0.72], platTrim: [0.98, 0.62, 0.08]
  };

  // Pre-allocated constant tints (zero per-frame array allocations)
  const TINT_WHITE = [1.00, 1.00, 1.00];
  const TINT_PROP = [1.14, 1.14, 1.14];
  const TINT_HOLDER = [1.08, 1.08, 1.08];
  const TINT_PILLAR_BACK = [0.16, 0.24, 0.38];
  const TINT_PILLAR_CROWN = [1.00, 0.78, 0.12];
  const TINT_PILLAR_HIT = [1.00, 0.96, 0.48];
  const TINT_BARRIER = [0.99, 0.99, 1.00];
  const TINT_BARRIER_CAP = [0.84, 0.90, 0.98];
  const TINT_SPIKE_BASE = [0.98, 0.16, 0.60];
  const TINT_TRIM_MOVE = [0.06, 0.90, 0.99];
  const TINT_GOLD_SPARK = [1.00, 0.86, 0.16];
  const TINT_WHITE_SPARK = [0.98, 0.98, 1.00];
  const TINT_CREAM_SPARK = [0.98, 0.92, 0.78];
  const TINT_PINK_SPARK = [1.00, 0.20, 0.56];

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function mat4Create() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }
  function mat4Multiply(out, a, b) {
    for (let c = 0; c < 4; c++) {
      const i = c * 4;
      const b0 = b[i], b1 = b[i + 1], b2 = b[i + 2], b3 = b[i + 3];
      out[i]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[i + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[i + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[i + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }
  function mat4Perspective(out, fovY, aspect, near, far) {
    const f = 1.0 / Math.tan(fovY * 0.5);
    const nf = 1 / (near - far);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = (2 * far * near) * nf;
    return out;
  }
  function mat4LookAt(out, ex, ey, ez, tx, ty, tz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz;
    const zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;
    let xx = zz, xy = 0, xz = -zx;
    const xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    out[0] = xx; out[4] = xy; out[8]  = xz; out[12] = -(xx * ex + xy * ey + xz * ez);
    out[1] = yx; out[5] = yy; out[9]  = yz; out[13] = -(yx * ex + yy * ey + yz * ez);
    out[2] = zx; out[6] = zy; out[10] = zz; out[14] = -(zx * ex + zy * ey + zz * ez);
    out[3] = 0;  out[7] = 0;  out[11] = 0;  out[15] = 1;
    return out;
  }

  const _trsMat = new Float32Array(16);
  function mat4TRS(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    if (rx === 0 && ry === 0 && rz === 0) {
      _trsMat[0]  = sx; _trsMat[1]  = 0;  _trsMat[2]  = 0;  _trsMat[3]  = 0;
      _trsMat[4]  = 0;  _trsMat[5]  = sy; _trsMat[6]  = 0;  _trsMat[7]  = 0;
      _trsMat[8]  = 0;  _trsMat[9]  = 0;  _trsMat[10] = sz; _trsMat[11] = 0;
      _trsMat[12] = tx; _trsMat[13] = ty; _trsMat[14] = tz; _trsMat[15] = 1;
      return _trsMat;
    }
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);
    const r00 = cy * cz + syr * sxr * szr;
    const r01 = cx * szr;
    const r02 = -syr * cz + cy * sxr * szr;
    const r10 = -cy * szr + syr * sxr * cz;
    const r11 = cx * cz;
    const r12 = syr * szr + cy * sxr * cz;
    const r20 = syr * cx;
    const r21 = -sxr;
    const r22 = cy * cx;
    _trsMat[0]  = r00 * sx; _trsMat[1]  = r01 * sx; _trsMat[2]  = r02 * sx; _trsMat[3]  = 0;
    _trsMat[4]  = r10 * sy; _trsMat[5]  = r11 * sy; _trsMat[6]  = r12 * sy; _trsMat[7]  = 0;
    _trsMat[8]  = r20 * sz; _trsMat[9]  = r21 * sz; _trsMat[10] = r22 * sz; _trsMat[11] = 0;
    _trsMat[12] = tx;       _trsMat[13] = ty;       _trsMat[14] = tz;       _trsMat[15] = 1;
    return _trsMat;
  }

  function mat3NormalFromMat4(out, m) {
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];
    if (a01 === 0 && a02 === 0 && a10 === 0 && a12 === 0 && a20 === 0 && a21 === 0) {
      out[0] = a00 ? 1 / a00 : 1; out[1] = 0; out[2] = 0;
      out[3] = 0; out[4] = a11 ? 1 / a11 : 1; out[5] = 0;
      out[6] = 0; out[7] = 0; out[8] = a22 ? 1 / a22 : 1;
      return out;
    }
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (!det) return out;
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

  function makeBoxTriSoup(w, h, d, rgb) {
    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    const faces = [
      { n: [0, 0, 1],  v: [[-hw,-hh,hd],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd]] },
      { n: [0, 0, -1], v: [[hw,-hh,-hd],[-hw,-hh,-hd],[-hw,hh,-hd],[hw,hh,-hd]] },
      { n: [0, 1, 0],  v: [[-hw,hh,hd],[hw,hh,hd],[hw,hh,-hd],[-hw,hh,-hd]] },
      { n: [0, -1, 0], v: [[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd]] },
      { n: [1, 0, 0],  v: [[hw,-hh,hd],[hw,-hh,-hd],[hw,hh,-hd],[hw,hh,hd]] },
      { n: [-1, 0, 0], v: [[-hw,-hh,-hd],[-hw,-hh,hd],[-hw,hh,hd],[-hw,hh,-hd]] }
    ];
    const pos = [], norm = [], col = [], uv = [];
    for (const f of faces) {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(f.v[i][0], f.v[i][1], f.v[i][2]);
        norm.push(f.n[0], f.n[1], f.n[2]);
        col.push(rgb[0], rgb[1], rgb[2]);
        uv.push(0.5, 0.5);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: 36 };
  }

  function makePyramidSpike(w, h, d, rgb) {
    const hw = w * 0.5, hd = d * 0.5;
    const tip = [0, h, 0];
    const pts = [[-hw, 0, hd], [hw, 0, hd], [hw, 0, -hd], [-hw, 0, -hd]];
    const pos = [], norm = [], col = [], uv = [];
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = tip[0] - a[0], vy = tip[1] - a[1], vz = tip[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      for (const p of [a, b, tip]) {
        pos.push(p[0], p[1], p[2]);
        norm.push(nx, ny, nz);
        col.push(rgb[0], rgb[1], rgb[2]);
        uv.push(0.5, 0.5);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: 12 };
  }

  function makeSphereDisc(rx, ry, segs, rgb) {
    const prof = [
      [0.01, -ry], [rx * 0.65, -ry * 0.78], [rx * 0.98, 0], [rx * 0.65, ry * 0.78], [0.01, ry]
    ];
    const pos = [], norm = [], col = [], uv = [];
    for (let p = 0; p < prof.length - 1; p++) {
      const r0 = prof[p][0], y0 = prof[p][1], r1 = prof[p + 1][0], y1 = prof[p + 1][1];
      const dy = y1 - y0, dr = r1 - r0, nl = Math.hypot(dy, dr) || 1;
      const ny = -dr / nl, nr = dy / nl;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const verts = [
          [c0 * r0, y0, s0 * r0, c0 * nr, ny, s0 * nr],
          [c1 * r0, y0, s1 * r0, c1 * nr, ny, s1 * nr],
          [c1 * r1, y1, s1 * r1, c1 * nr, ny, s1 * nr],
          [c0 * r1, y1, s0 * r1, c0 * nr, ny, s0 * nr]
        ];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          pos.push(verts[k][0], verts[k][1], verts[k][2]);
          norm.push(verts[k][3], verts[k][4], verts[k][5]);
          col.push(rgb[0], rgb[1], rgb[2]);
          uv.push(0.5, 0.5);
        }
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function makeSawMesh() {
    const pos = [], norm = [], col = [], uv = [];
    const segs = 10, rIn = 0.36, rOut = 0.74, hd = 0.09;
    function pushTri(a, b, c, rgb) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      for (const p of [a, b, c]) {
        pos.push(p[0], p[1], p[2]);
        norm.push(nx, ny, nz);
        col.push(rgb[0], rgb[1], rgb[2]);
        uv.push(0.5, 0.5);
      }
    }
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const p0 = [Math.cos(a0) * rIn, Math.sin(a0) * rIn, hd];
      const p1 = [Math.cos(a1) * rIn, Math.sin(a1) * rIn, hd];
      const pt = [Math.cos(am) * rOut, Math.sin(am) * rOut, 0];
      const q0 = [Math.cos(a0) * rIn, Math.sin(a0) * rIn, -hd];
      const q1 = [Math.cos(a1) * rIn, Math.sin(a1) * rIn, -hd];
      pushTri([0, 0, hd], p0, p1, [241, 245, 249]);
      pushTri([0, 0, -hd], q1, q0, [241, 245, 249]);
      pushTri(p0, pt, p1, [255, 28, 126]);
      pushTri(q1, pt, q0, [255, 28, 126]);
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function makeLayeredPropSoup(w, h, d, rgbMain, rgbBand, halfSide = 0) {
    const hw = halfSide === 0 ? w * 0.5 : w * 0.25;
    const parts = [
      { cx: 0, cy: -h * 0.14, sx: hw * 2, sy: h * 0.72, sz: d, col: rgbMain },
      { cx: 0, cy: h * 0.30,  sx: hw * 1.88, sy: h * 0.28, sz: d * 0.94, col: rgbBand }
    ];
    const pos = [], norm = [], col = [], uv = [];
    for (const pt of parts) {
      const box = makeBoxTriSoup(pt.sx, pt.sy, pt.sz, pt.col);
      for (let i = 0; i < box.count; i++) {
        pos.push(box.pos[i * 3] + pt.cx, box.pos[i * 3 + 1] + pt.cy, box.pos[i * 3 + 2]);
        norm.push(box.norm[i * 3], box.norm[i * 3 + 1], box.norm[i * 3 + 2]);
        col.push(box.col[i * 3], box.col[i * 3 + 1], box.col[i * 3 + 2]);
        uv.push(0.5, 0.5);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function pointToSegDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + u * dx), py - (ay + u * dy));
  }

  function create(container) {
    const gameId = 'slice-master';
    const STORAGE_KEY = 'arcadenexus_slicemaster_save';
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;

    let saveData = { coins: 0, unlocked: ['chef'], equipped: 'chef', stage: 1, completedStages: 0, muted: false };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          saveData = {
            coins: Math.max(0, Number(parsed.coins) || 0),
            unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length ? parsed.unlocked : ['chef'],
            equipped: BLADES.some(b => b.id === parsed.equipped) ? parsed.equipped : 'chef',
            stage: Math.max(1, Number(parsed.stage) || 1),
            completedStages: Math.max(0, Number(parsed.completedStages) || 0),
            muted: Boolean(parsed.muted)
          };
        }
      }
    } catch (_) {}

    function persistSave(syncModule = true) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          coins: saveData.coins,
          unlocked: saveData.unlocked,
          equipped: saveData.equipped,
          stage: saveData.stage,
          completedStages: saveData.completedStages,
          muted: saveData.muted,
          highScore: Math.max(highScore, score)
        }));
      } catch (_) {}
      if (syncModule && window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins: saveData.coins,
          stage: saveData.stage
        });
      }
    }

    // Layered Web Audio Knife SFX with cached Noise Buffer (zero runtime allocations)
    let asmrCtx = null;
    let cachedNoiseBuf = null;
    function getAsmrCtx() {
      if (!asmrCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          asmrCtx = new AC();
          const sr = asmrCtx.sampleRate || 44100;
          const len = Math.floor(sr * 0.45);
          cachedNoiseBuf = asmrCtx.createBuffer(1, len, sr);
          const data = cachedNoiseBuf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
      }
      if (asmrCtx && asmrCtx.state === 'suspended') {
        asmrCtx.resume().catch(() => {});
      }
      return asmrCtx;
    }

    function playAsmr(kind, combo = 1) {
      if (saveData.muted) return;
      const actx = getAsmrCtx();
      if (!actx) return;
      const t = actx.currentTime;
      try {
        if (kind === 'whoosh') {
          // Authentic blade air whip + crisp flip rush
          if (cachedNoiseBuf) {
            const src = actx.createBufferSource();
            const bp = actx.createBiquadFilter();
            const ng = actx.createGain();
            src.buffer = cachedNoiseBuf;
            bp.type = 'bandpass';
            bp.Q.setValueAtTime(2.2, t);
            bp.frequency.setValueAtTime(820, t);
            bp.frequency.exponentialRampToValueAtTime(2400, t + 0.06);
            bp.frequency.exponentialRampToValueAtTime(520, t + 0.16);
            ng.gain.setValueAtTime(0.001, t);
            ng.gain.linearRampToValueAtTime(0.11, t + 0.035);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
            src.connect(bp); bp.connect(ng); ng.connect(actx.destination);
            src.start(t); src.stop(t + 0.17);
          }
          const osc = actx.createOscillator();
          const gain = actx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(240, t);
          osc.frequency.exponentialRampToValueAtTime(460, t + 0.07);
          osc.frequency.exponentialRampToValueAtTime(160, t + 0.15);
          gain.gain.setValueAtTime(0.06, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          osc.connect(gain); gain.connect(actx.destination);
          osc.start(t); osc.stop(t + 0.17);
        } else if (kind === 'slice') {
          // Sharp metallic sheen burst + clean escalating juicy slice snap
          const pitchMult = Math.pow(1.06, Math.min(12, Math.max(0, combo - 1)));
          if (cachedNoiseBuf) {
            const src = actx.createBufferSource();
            const hp = actx.createBiquadFilter();
            const ng = actx.createGain();
            src.buffer = cachedNoiseBuf;
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(2400, t);
            ng.gain.setValueAtTime(0.13, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
            src.connect(hp); hp.connect(ng); ng.connect(actx.destination);
            src.start(t); src.stop(t + 0.05);
          }
          const osc = actx.createOscillator();
          const gain = actx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(640 * pitchMult, t);
          osc.frequency.exponentialRampToValueAtTime(1240 * pitchMult, t + 0.055);
          gain.gain.setValueAtTime(0.12, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
          osc.connect(gain); gain.connect(actx.destination);
          osc.start(t); osc.stop(t + 0.105);
        } else if (kind === 'stick') {
          // Solid steel blade ping + warm wooden board thump
          const thud = actx.createOscillator();
          const ping = actx.createOscillator();
          const g1 = actx.createGain();
          const g2 = actx.createGain();
          thud.type = 'triangle';
          thud.frequency.setValueAtTime(210, t);
          thud.frequency.exponentialRampToValueAtTime(68, t + 0.065);
          g1.gain.setValueAtTime(0.16, t);
          g1.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

          ping.type = 'sine';
          ping.frequency.setValueAtTime(1420, t);
          ping.frequency.exponentialRampToValueAtTime(520, t + 0.07);
          g2.gain.setValueAtTime(0.07, t);
          g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

          thud.connect(g1); g1.connect(actx.destination);
          ping.connect(g2); g2.connect(actx.destination);
          thud.start(t); ping.start(t);
          thud.stop(t + 0.085); ping.stop(t + 0.09);
        } else if (kind === 'handle') {
          const osc = actx.createOscillator();
          const gain = actx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(220, t);
          osc.frequency.exponentialRampToValueAtTime(115, t + 0.07);
          gain.gain.setValueAtTime(0.11, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
          osc.connect(gain); gain.connect(actx.destination);
          osc.start(t); osc.stop(t + 0.095);
        } else if (kind === 'coin') {
          [920, 1220, 1640].forEach((freq, idx) => {
            const osc = actx.createOscillator();
            const gain = actx.createGain();
            osc.type = 'sine';
            const st = t + idx * 0.04;
            osc.frequency.setValueAtTime(freq, st);
            gain.gain.setValueAtTime(0.10, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
            osc.connect(gain); gain.connect(actx.destination);
            osc.start(st); osc.stop(st + 0.15);
          });
        } else if (kind === 'fail') {
          const osc = actx.createOscillator();
          const gain = actx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(230, t);
          osc.frequency.exponentialRampToValueAtTime(62, t + 0.24);
          gain.gain.setValueAtTime(0.14, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
          osc.connect(gain); gain.connect(actx.destination);
          osc.start(t); osc.stop(t + 0.27);
        }
      } catch (_) {}
    }

    // Minimalist HUD: Coins ONLY (zero stage numbers shown anywhere)
    container.innerHTML = `
      <div class="active-game-container slice-master-container">
        <div class="game-hud-bar" style="justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;">
          <div class="hud-item" style="display:flex;align-items:center;gap:8px;">
            <span class="hud-val title-val" style="font-size:14px;">🔪 Slice Master</span>
            <span class="hud-val text-amber" id="sm-coins" style="background:rgba(245,158,11,0.16);border:1px solid rgba(251,191,36,0.45);padding:4px 12px;border-radius:999px;font-weight:800;">🪙 ${saveData.coins}</span>
          </div>
          <div class="hud-item" style="display:flex;gap:6px;align-items:center;">
            <button class="hud-restart-btn text-cyan" id="sm-shop-btn" title="متجر السكاكين">⚔️ المتجر</button>
            <button class="hud-restart-btn" id="sm-mute-btn" title="الصوت">${saveData.muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="sm-restart-btn" title="إعادة">↻ إعادة</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="sm-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#sm-viewport');
    const coinsEl = container.querySelector('#sm-coins');
    const shopBtn = container.querySelector('#sm-shop-btn');
    const muteBtn = container.querySelector('#sm-mute-btn');
    const restartBtn = container.querySelector('#sm-restart-btn');

    let W = 680;
    let H = 430;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const stack = document.createElement('div');
    stack.style.cssText = 'position:relative; width:100%; height:100%; touch-action:none;';
    viewport.appendChild(stack);

    const glCanvas = document.createElement('canvas');
    glCanvas.className = 'engine-canvas slice-canvas';
    glCanvas.style.cssText = 'width:100%; height:100%; display:block; border-radius:10px; cursor:pointer; touch-action:none;';
    stack.appendChild(glCanvas);

    const hudCanvas = document.createElement('canvas');
    hudCanvas.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; pointer-events:none; border-radius:10px;';
    stack.appendChild(hudCanvas);
    const hctx = hudCanvas.getContext('2d');

    function syncCanvasSize() {
      const rect = viewport.getBoundingClientRect();
      const nw = Math.max(240, Math.round(rect.width || viewport.clientWidth || 680));
      const nh = Math.max(200, Math.round(rect.height || viewport.clientHeight || 430));
      const ndpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nw === W && nh === H && ndpr === dpr && glCanvas.width === Math.round(W * dpr)) return;
      W = nw;
      H = nh;
      dpr = ndpr;
      glCanvas.width = Math.round(W * dpr);
      glCanvas.height = Math.round(H * dpr);
      hudCanvas.width = Math.round(W * dpr);
      hudCanvas.height = Math.round(H * dpr);
      if (hctx) hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    syncCanvasSize();
    requestAnimationFrame(syncCanvasSize);
    setTimeout(syncCanvasSize, 80);

    const gl = glCanvas.getContext('webgl', {
      antialias: (window.devicePixelRatio || 1) <= 1.5,
      alpha: false,
      powerPreference: 'high-performance'
    }) || glCanvas.getContext('experimental-webgl', { antialias: false, alpha: false });
    if (!gl) {
      viewport.innerHTML = `<div style="padding:2rem;text-align:center;color:#ef4444;"><h3>WebGL Not Available</h3></div>`;
      return { handleKey: () => {}, destroy: () => {} };
    }

    function compileShader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('SM Shader:', gl.getShaderInfoLog(s));
      return s;
    }

    const VS = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec3 aCol;
      attribute vec2 aUv;
      uniform mat4 uModel;
      uniform mat4 uViewProj;
      uniform mat3 uNormalMat;
      varying vec3 vNorm;
      varying vec3 vCol;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vec4 w = uModel * vec4(aPos, 1.0);
        vWorld = w.xyz;
        vNorm = uNormalMat * aNorm;
        vCol = aCol;
        vUv = aUv;
        gl_Position = uViewProj * w;
      }
    `;

    // Cheerful saturated sunlit arcade shader (zero pale washed-out distance fog)
    const FS = `
      precision mediump float;
      varying vec3 vNorm;
      varying vec3 vCol;
      varying vec2 vUv;
      varying vec3 vWorld;
      uniform sampler2D uTex;
      uniform int uUseTex;
      uniform vec3 uTint;
      uniform vec3 uCamPos;
      uniform float uSpec;
      uniform float uEmissive;
      uniform int uSkyMode;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyBot;
      void main() {
        if (uSkyMode == 1) {
          float t = clamp((vWorld.y + 7.0) / 23.0, 0.0, 1.0);
          gl_FragColor = vec4(mix(uSkyBot, uSkyTop, t), 1.0);
          return;
        }
        vec3 N = normalize(vNorm);
        vec3 L = normalize(vec3(0.42, 0.88, 0.56));
        vec3 V = normalize(uCamPos - vWorld);
        vec3 H = normalize(L + V);

        vec3 albedo = (uUseTex == 1) ? texture2D(uTex, vUv).rgb : vCol;
        vec3 baseTint = max(albedo * uTint, vec3(0.0));

        float diff = max(dot(N, L), 0.0);
        float hemi = N.y * 0.5 + 0.5;
        vec3 amb = mix(vec3(0.32, 0.38, 0.46), vec3(0.56, 0.72, 0.86), hemi);
        float spBase = max(dot(N, H), 0.0);
        float sp2 = spBase * spBase;
        float sp8 = sp2 * sp2 * sp2 * sp2;
        float sp = sp8 * uSpec * 0.95;

        vec3 outCol = baseTint * (amb + vec3(0.68, 0.66, 0.60) * diff + uEmissive) + vec3(sp);
        gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);
      }
    `;

    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    const loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      aCol: gl.getAttribLocation(prog, 'aCol'),
      aUv: gl.getAttribLocation(prog, 'aUv'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
      uNormalMat: gl.getUniformLocation(prog, 'uNormalMat'),
      uTex: gl.getUniformLocation(prog, 'uTex'),
      uUseTex: gl.getUniformLocation(prog, 'uUseTex'),
      uTint: gl.getUniformLocation(prog, 'uTint'),
      uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
      uSpec: gl.getUniformLocation(prog, 'uSpec'),
      uEmissive: gl.getUniformLocation(prog, 'uEmissive'),
      uSkyMode: gl.getUniformLocation(prog, 'uSkyMode'),
      uSkyTop: gl.getUniformLocation(prog, 'uSkyTop'),
      uSkyBot: gl.getUniformLocation(prog, 'uSkyBot')
    };

    const gpuMeshes = {};
    const allBuffers = [];
    const allTextures = [];

    function uploadSoup(name, soup, textured = false) {
      const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, soup.pos, gl.STATIC_DRAW);
      const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, soup.norm, gl.STATIC_DRAW);
      const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, soup.col, gl.STATIC_DRAW);
      const ub = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.bufferData(gl.ARRAY_BUFFER, soup.uv, gl.STATIC_DRAW);
      allBuffers.push(pb, nb, cb, ub);
      gpuMeshes[name] = { pb, nb, cb, ub, count: soup.count, textured };
    }

    uploadSoup('box', makeBoxTriSoup(1, 1, 1, [255, 255, 255]), false);
    uploadSoup('sky', makeBoxTriSoup(120, 56, 1, [255, 255, 255]), false);
    uploadSoup('spike', makePyramidSpike(0.68, 0.96, 0.68, [255, 24, 128]), false);
    uploadSoup('saw', makeSawMesh(), false);
    uploadSoup('cloud', makeSphereDisc(0.85, 0.48, 6, [255, 255, 255]), false);
    uploadSoup('hill', makeSphereDisc(4.8, 3.1, 8, [255, 255, 255]), false);
    uploadSoup('shadow_disc', makeSphereDisc(0.55, 0.02, 8, [45, 58, 76]), false);

    const foodPack = window.SLICE_MODELS || { meshes: {}, meta: {} };
    const modelMeta = foodPack.meta || {};
    let colormapTex = gl.createTexture();
    allTextures.push(colormapTex);
    gl.bindTexture(gl.TEXTURE_2D, colormapTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

    if (foodPack.colormap) {
      const img = new Image();
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, colormapTex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      };
      img.src = foodPack.colormap;
    }

    for (const [name, raw] of Object.entries(foodPack.meshes)) {
      const pBytes = b64ToBytes(raw.p);
      const nBytes = b64ToBytes(raw.n);
      const uBytes = b64ToBytes(raw.u);
      const col = new Uint8Array(raw.c * 3);
      col.fill(255);
      uploadSoup(name, {
        pos: new Float32Array(pBytes.buffer),
        norm: new Float32Array(nBytes.buffer),
        col,
        uv: new Float32Array(uBytes.buffer),
        count: raw.c
      }, true);
    }

    const customPropsSpec = [
      { kind: 'wood_block',  w: 0.92, h: 0.88, d: 0.92, colA: [198, 128, 64], colB: [158, 92, 42],  r: 0.56, ry: 0.44 },
      { kind: 'candy_twist', w: 0.88, h: 0.92, d: 0.88, colA: [248, 56, 146], colB: [255, 244, 250], r: 0.54, ry: 0.46 },
      { kind: 'cash_stack',  w: 1.06, h: 0.62, d: 0.68, colA: [34, 206, 98],  colB: [252, 210, 26], r: 0.58, ry: 0.31 },
      { kind: 'gold_bar',    w: 1.12, h: 0.56, d: 0.64, colA: [252, 208, 24], colB: [255, 248, 214], r: 0.60, ry: 0.28 }
    ];
    for (const cp of customPropsSpec) {
      uploadSoup(cp.kind + '_0', makeLayeredPropSoup(cp.w, cp.h, cp.d, cp.colA, cp.colB, 0), false);
      uploadSoup(cp.kind + '_L', makeLayeredPropSoup(cp.w, cp.h, cp.d, cp.colA, cp.colB, -1), false);
      uploadSoup(cp.kind + '_R', makeLayeredPropSoup(cp.w, cp.h, cp.d, cp.colA, cp.colB, 1), false);
      modelMeta[cp.kind] = { r: cp.r, ry: cp.ry };
    }

    const viewMat = mat4Create();
    const projMat = mat4Create();
    const viewProjMat = mat4Create();
    const normalMat3 = new Float32Array(9);

    let animId = null;
    let lastTime = performance.now();
    let stage = saveData.stage;
    let bonusMode = false;
    let score = 0;
    let stageCoins = 0;
    let slicedCount = 0;
    let comboCount = 0;
    let shakeTimer = 0;
    let propBounceCooldown = 0;
    let platformBounceCooldown = 0;
    let isShopOpen = false;
    let waitingInterstitial = false;
    let state = 'ready';
    let lastNativeKeyMs = 0;
    let bonusTransitionTimer = null;

    let camX = 2.0, camY = 3.2;

    const knife = {
      x: 1.8, y: 0.9, z: 0,
      vx: 0, vy: 0,
      angle: -0.82,
      rotVel: 0,
      bladeLen: 1.66,
      bladeStart: 0.22,
      handleLen: 0.92,
      stuck: true,
      stuckPlatform: null,
      stuckOffX: 0,
      stuckOffY: 0,
      prevBladeStartX: 1.8,
      prevBladeStartY: 0.9,
      prevTipX: 1.8,
      prevTipY: 0.9,
      trail: []
    };

    let lastSafeCheckpoint = null;
    let platforms = [];
    let props = [];
    let spikes = [];
    let barriers = [];
    let saws = [];
    let halves = [];
    let particles = [];
    let pillar = null;
    let clouds = [];
    let bgHills = [];

    // Precomputed alpha-stepped trail CSS strings for current knife (zero per-frame string gen)
    let trailStyleSteps = [];
    function getBladeDef() {
      return BLADES.find(b => b.id === saveData.equipped) || BLADES[0];
    }

    function applyBladeBounds() {
      const bDef = getBladeDef();
      knife.bladeLen = bDef.tip;
      knife.bladeStart = bDef.bladeStart;
      knife.handleLen = Math.abs(bDef.handle);
      const r = Math.round(bDef.trailCol[0] * 255);
      const g = Math.round(bDef.trailCol[1] * 255);
      const b = Math.round(bDef.trailCol[2] * 255);
      trailStyleSteps = [];
      for (let i = 0; i <= 10; i++) {
        trailStyleSteps.push(`rgba(${r},${g},${b},${((i / 10) * 0.78).toFixed(2)})`);
      }
    }

    function updateHUD() {
      if (coinsEl) coinsEl.textContent = `🪙 ${saveData.coins}`;
      if (muteBtn) muteBtn.textContent = saveData.muted ? '🔇' : '🔊';
    }

    function rand(seed) {
      const x = Math.sin(seed * 91.3458) * 47453.5453;
      return x - Math.floor(x);
    }

    function isOffsetSafeOnPlatform(pl, offX) {
      const px = pl.x + offX;
      for (const sp of spikes) {
        if (sp.plat === pl && Math.abs(offX - sp.baseOffX) < 1.55) return false;
      }
      for (const br of barriers) {
        if (br.plat === pl && Math.abs(offX - br.offX) < 0.95) return false;
      }
      for (const sw of saws) {
        if (Math.abs(px - sw.baseX) < 1.45) return false;
      }
      return offX >= 0.45 && offX <= pl.w - 0.55;
    }

    function findSafeCheckpoint(failX) {
      // Search nearest reached platform backward first, or fall back to lastSafeCheckpoint
      let bestPlat = platforms[0];
      for (let i = platforms.length - 1; i >= 0; i--) {
        if (platforms[i].x <= failX + 1.2) {
          bestPlat = platforms[i];
          break;
        }
      }
      const candidates = [
        Math.max(0.55, Math.min(bestPlat.w - 0.65, failX - bestPlat.x)),
        bestPlat.w * 0.25,
        0.75,
        bestPlat.w - 0.75,
        bestPlat.w * 0.5
      ];
      for (const cOff of candidates) {
        if (isOffsetSafeOnPlatform(bestPlat, cOff)) {
          return { plat: bestPlat, offX: cOff };
        }
      }
      // Step backward if current platform had dense hazard edge
      const idx = platforms.indexOf(bestPlat);
      for (let j = idx - 1; j >= 0; j--) {
        const pl = platforms[j];
        for (const cOff of [pl.w - 0.75, pl.w * 0.35, 0.75]) {
          if (isOffsetSafeOnPlatform(pl, cOff)) {
            return { plat: pl, offX: cOff };
          }
        }
      }
      return lastSafeCheckpoint || { plat: platforms[0], offX: 3.2 };
    }

    function syncPrevBladeCoords() {
      const cA = Math.cos(knife.angle), sA = Math.sin(knife.angle);
      knife.prevBladeStartX = knife.x + cA * knife.bladeStart;
      knife.prevBladeStartY = knife.y + sA * knife.bladeStart;
      knife.prevTipX = knife.x + cA * knife.bladeLen;
      knife.prevTipY = knife.y + sA * knife.bladeLen;
    }

    function continueFromCheckpoint() {
      viewport.querySelectorAll('.game-over-overlay').forEach(el => el.remove());
      const cp = findSafeCheckpoint(knife.x);
      lastSafeCheckpoint = cp;
      knife.stuck = true;
      knife.stuckPlatform = cp.plat;
      knife.stuckOffX = cp.offX;
      knife.stuckOffY = 0.78;
      knife.x = cp.plat.x + cp.offX;
      knife.y = cp.plat.y + 0.78;
      knife.vx = 0;
      knife.vy = 0;
      knife.angle = -0.82;
      knife.rotVel = 0;
      knife.trail.length = 0;
      syncPrevBladeCoords();
      shakeTimer = 0;
      state = 'playing';
      camX = knife.x + 1.4;
      camY = knife.y + 3.2;
      updateHUD();
    }

    function buildStage(lvl, isBonus = false) {
      if (bonusTransitionTimer) {
        clearTimeout(bonusTransitionTimer);
        bonusTransitionTimer = null;
      }
      viewport.querySelectorAll('.game-over-overlay').forEach(el => el.remove());
      bonusMode = isBonus;
      platforms = [];
      props = [];
      spikes = [];
      barriers = [];
      saws = [];
      halves = [];
      particles = [];
      if (!isBonus) stageCoins = 0;
      slicedCount = 0;
      comboCount = 0;
      shakeTimer = 0;
      propBounceCooldown = 0;
      platformBounceCooldown = 0;
      waitingInterstitial = false;
      state = 'ready';

      applyBladeBounds();

      clouds = [];
      for (let i = 0; i < 10; i++) {
        clouds.push({
          x: i * 13.5 + rand(lvl * 11 + i) * 5,
          y: 5.2 + rand(lvl * 23 + i) * 4.2,
          z: -8 - rand(lvl * 31 + i) * 7,
          w: 2.7 + rand(lvl * 7 + i) * 2.3
        });
      }

      bgHills = [];
      for (let i = -1; i < 14; i++) {
        bgHills.push({
          x: i * 12.5 + rand(lvl * 41 + i) * 3,
          y: -5.8,
          z: i % 2 === 0 ? -15 : -22,
          sx: 1.7 + rand(lvl * 53 + i) * 1.1,
          sy: 1.3 + rand(lvl * 61 + i) * 1.2,
          layer: i % 2
        });
      }

      // Starter 3D table
      platforms.push({
        x: -1.0, baseX: -1.0, y: 0, w: 6.2, h: 7.5, d: 3.9,
        moveY: 0, moveX: 0, baseY: 0, phase: 0,
        hasHolder: false, holderKind: 'cutting_board', holderX: 0, offHolderX: 0
      });
      let curX = 5.2;
      const segCount = isBonus ? 8 : Math.min(8 + lvl * 2, 16);
      const stackableKinds = ['donut', 'burger', 'cheese', 'apple', 'cake', 'cupcake', 'sushi', 'wood_block', 'candy_twist'];

      for (let i = 0; i < segCount; i++) {
        const s = (isBonus ? lvl + 500 : lvl) * 100 + i * 19;
        const gap = isBonus ? 2.1 : (i === 0 ? 2.1 : 2.3 + Math.min(1.8, lvl * 0.14) + rand(s + 1) * 1.2);
        curX += gap;

        const w = isBonus ? 5.8 : Math.max(4.0, 5.9 - Math.min(1.4, lvl * 0.11) + rand(s + 2) * 1.4);
        const y = isBonus ? (-0.4 + Math.sin(i * 0.7) * 0.9) : (-1.4 + rand(s + 3) * 2.9);
        const moveY = (!isBonus && lvl >= 3 && i % 4 === 2) ? (0.72 + Math.min(0.60, lvl * 0.07)) : 0;
        const moveX = (!isBonus && lvl >= 4 && moveY === 0 && i % 5 === 3) ? (0.62 + Math.min(0.45, lvl * 0.05)) : 0;

        const isMegaTower = isBonus ? (i % 2 === 1) : (i === 1 || i % 3 === 1);
        let trapType = 'none';
        if (!isBonus && i >= 2 && !isMegaTower) {
          const rTrap = rand(s + 5);
          if (lvl === 1) {
            if (rTrap < 0.44 && w >= 4.4) trapType = 'spike';
            else if (rTrap < 0.72) trapType = 'pillar';
          } else if (lvl === 2) {
            if (rTrap < 0.36 && w >= 4.4) trapType = 'spike';
            else if (rTrap < 0.76) trapType = 'pillar';
          } else {
            if (rTrap < 0.32 && w >= 4.4) trapType = 'spike';
            else if (rTrap < 0.64) trapType = 'pillar';
            else if (rTrap < 0.86) trapType = 'saw';
          }
        }

        const offStackX = (trapType === 'spike' || trapType === 'pillar') ? w * 0.27 : w * 0.50;
        const stackX = curX + offStackX;

        let firstPropDef;
        if (isBonus) {
          firstPropDef = BONUS_PROP_TYPES[i % 2];
        } else if (isMegaTower) {
          const kindChoice = (i === 1 && lvl === 1)
            ? 'donut'
            : stackableKinds[Math.floor(rand(s + 27) * stackableKinds.length)];
          firstPropDef = PROP_TYPES.find(p => p.kind === kindChoice) || PROP_TYPES[3];
        } else {
          firstPropDef = PROP_TYPES[Math.floor(rand(s + 20) * PROP_TYPES.length)];
        }

        const holderKind = firstPropDef.holder || 'cutting_board';
        const holderH = (modelMeta[holderKind] && modelMeta[holderKind].topY) ? modelMeta[holderKind].topY : 0.16;

        const plat = {
          x: curX, baseX: curX, y, w, h: 9.0, d: 3.9,
          baseY: y, moveY, moveX,
          phase: rand(s + 4) * Math.PI * 2,
          hasHolder: true,
          holderKind,
          holderX: stackX,
          offHolderX: offStackX
        };
        platforms.push(plat);

        if (trapType === 'spike') {
          const spMoveX = (lvl >= 3 && rand(s + 61) > 0.52) ? 0.55 : 0;
          const spMoveY = (lvl >= 4 && spMoveX === 0 && rand(s + 63) > 0.52) ? 0.55 : 0;
          spikes.push({
            plat,
            baseOffX: w * 0.68,
            offX: w * 0.68,
            baseOffY: 0,
            offY: 0,
            moveX: spMoveX,
            moveY: spMoveY,
            phase: rand(s + 67) * Math.PI * 2
          });
        } else if (trapType === 'pillar') {
          barriers.push({ plat, offX: w * 0.72, w: 0.72, h: 2.35 + Math.min(1.6, lvl * 0.18) });
        } else if (trapType === 'saw') {
          saws.push({
            x: curX - gap * 0.45,
            baseX: curX - gap * 0.45,
            y: y + 2.35,
            baseY: y + 2.35,
            ampY: 0.95 + Math.min(0.6, lvl * 0.08),
            phase: rand(s + 77) * Math.PI * 2,
            r: 0.72
          });
        }

        const stackHeight = isBonus
          ? (isMegaTower ? 6 : 3)
          : (isMegaTower ? (6 + Math.floor(rand(s + 6) * 2)) : (1 + Math.floor(rand(s + 6) * 3)));
        let stackY = y + holderH;
        for (let k = 0; k < stackHeight; k++) {
          const pDef = isBonus
            ? BONUS_PROP_TYPES[(i + k) % 2]
            : ((isMegaTower || k === 0) ? firstPropDef : PROP_TYPES[Math.floor(rand(s + 20 + k) * PROP_TYPES.length)]);
          const meta = modelMeta[pDef.kind] || { r: 0.6, ry: 0.45 };
          stackY += meta.ry;
          const rHex = parseInt(pDef.hex.slice(1, 3), 16) / 255;
          const gHex = parseInt(pDef.hex.slice(3, 5), 16) / 255;
          const bHex = parseInt(pDef.hex.slice(5, 7), 16) / 255;
          props.push({
            ...pDef,
            rgb: [rHex, gHex, bHex],
            r: meta.r,
            ry: meta.ry,
            x: stackX + (k % 2 === 0 ? -0.03 : 0.03),
            y: stackY,
            z: 0,
            plat,
            offX: offStackX + (k % 2 === 0 ? -0.03 : 0.03),
            offY: stackY - y,
            rotY: isMegaTower ? (k * 0.42) : ((rand(s + 40 + k) - 0.5) * 0.55),
            sliced: false
          });
          stackY += meta.ry;
        }

        if ((isBonus || (i > 0 && rand(s + 9) > 0.34)) && trapType !== 'saw') {
          const arcDef = isBonus
            ? BONUS_PROP_TYPES[(i + 1) % 2]
            : PROP_TYPES[(i + lvl) % PROP_TYPES.length];
          const meta = modelMeta[arcDef.kind] || { r: 0.6, ry: 0.45 };
          const rHex = parseInt(arcDef.hex.slice(1, 3), 16) / 255;
          const gHex = parseInt(arcDef.hex.slice(3, 5), 16) / 255;
          const bHex = parseInt(arcDef.hex.slice(5, 7), 16) / 255;
          props.push({
            ...arcDef,
            rgb: [rHex, gHex, bHex],
            r: meta.r,
            ry: meta.ry,
            x: curX - gap * 0.5,
            y: Math.max(plat.y, 0.5) + 2.4 + rand(s + 11) * 1.1,
            z: 0,
            plat: null,
            rotY: rand(s + 13) * 0.7,
            sliced: false
          });
        }
        curX += w;
      }

      const pillarX = curX + 6.0;
      let slotDefs;
      if (isBonus) {
        slotDefs = [
          { label: 'x10',  type: 'mul', val: 10,  col: [0.98, 0.64, 0.04], h: 1.25 },
          { label: 'x5',   type: 'mul', val: 5,   col: [0.56, 0.38, 0.98], h: 1.65 },
          { label: '+250', type: 'add', val: 250, col: [0.16, 0.56, 0.99], h: 1.85 },
          { label: 'x3',   type: 'mul', val: 3,   col: [0.06, 0.80, 0.52], h: 2.00 },
          { label: 'x2',   type: 'mul', val: 2,   col: [0.02, 0.76, 0.92], h: 2.20 },
          { label: '+100', type: 'add', val: 100, col: [0.99, 0.48, 0.08], h: 2.00 }
        ];
      } else if (lvl <= 2) {
        slotDefs = [
          { label: 'x50',     type: 'mul',   val: 50,  col: [0.99, 0.54, 0.04], h: 0.78 },
          { label: 'x25',     type: 'mul',   val: 25,  col: [0.99, 0.70, 0.10], h: 0.96 },
          { label: 'x10',     type: 'mul',   val: 10,  col: [0.16, 0.56, 0.99], h: 1.28 },
          { label: '★ BONUS', type: 'bonus', val: 0,   col: [0.98, 0.24, 0.68], h: 1.25 },
          { label: 'x5',      type: 'mul',   val: 5,   col: [0.56, 0.38, 0.98], h: 1.50 },
          { label: 'x3',      type: 'mul',   val: 3,   col: [0.06, 0.80, 0.52], h: 1.68 },
          { label: 'x2',      type: 'mul',   val: 2,   col: [0.02, 0.76, 0.92], h: 1.82 },
          { label: '+10',     type: 'add',   val: 10,  col: [0.99, 0.48, 0.08], h: 1.68 }
        ];
      } else {
        slotDefs = [
          { label: 'x50',     type: 'mul',   val: 50,  col: [0.99, 0.54, 0.04], h: 0.76 },
          { label: 'x25',     type: 'mul',   val: 25,  col: [0.99, 0.70, 0.10], h: 0.94 },
          { label: '÷5',      type: 'div',   val: 5,   col: [0.96, 0.22, 0.26], h: 1.04 },
          { label: '★ BONUS', type: 'bonus', val: 0,   col: [0.98, 0.24, 0.68], h: 1.18 },
          { label: 'x10',     type: 'mul',   val: 10,  col: [0.16, 0.56, 0.99], h: 1.28 },
          { label: 'x5',      type: 'mul',   val: 5,   col: [0.56, 0.38, 0.98], h: 1.45 },
          { label: '-50',     type: 'sub',   val: 50,  col: [0.92, 0.24, 0.28], h: 1.26 },
          { label: 'x3',      type: 'mul',   val: 3,   col: [0.06, 0.80, 0.52], h: 1.60 },
          { label: 'x2',      type: 'mul',   val: 2,   col: [0.02, 0.76, 0.92], h: 1.72 },
          { label: '÷2',      type: 'div',   val: 2,   col: [0.96, 0.28, 0.28], h: 1.60 }
        ];
      }
      let topY = 8.4;
      const slots = slotDefs.map(sd => {
        const sObj = { ...sd, topY, botY: topY - sd.h, midY: topY - sd.h * 0.5 };
        topY -= sd.h;
        return sObj;
      });
      pillar = { x: pillarX, w: 3.4, d: 3.9, topY: 8.4, botY: topY, slots, hitSlot: null };

      knife.stuck = true;
      knife.stuckPlatform = platforms[0];
      knife.stuckOffX = 3.2;
      knife.stuckOffY = 0.78;
      knife.x = platforms[0].x + 3.2;
      knife.y = platforms[0].y + 0.78;
      knife.vx = 0;
      knife.vy = 0;
      knife.angle = -0.82;
      knife.rotVel = 0;
      knife.trail.length = 0;
      syncPrevBladeCoords();
      lastSafeCheckpoint = { plat: platforms[0], offX: 3.2 };
      camX = knife.x + 1.4;
      camY = knife.y + 3.2;

      updateHUD();
    }

    function flipKnife() {
      if (isShopOpen || waitingInterstitial || state === 'won' || state === 'lost') return;
      if (state === 'ready') state = 'playing';
      applyBladeBounds();

      knife.stuck = false;
      knife.stuckPlatform = null;
      knife.y += 0.22;
      knife.vx = 4.2 + Math.min(0.85, stage * 0.09);
      knife.vy = 10.8;
      knife.rotVel = -8.35;
      syncPrevBladeCoords();
      playAsmr('whoosh');
    }

    function spawnSplash(x, y, z, colRGB, count = 6) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2.4 + Math.random() * 5.0;
        if (particles.length >= 24) {
          particles.shift();
        }
        particles.push({
          x, y, z: z + (Math.random() - 0.5) * 0.7,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd + 2.4,
          vz: (Math.random() - 0.5) * 3.0,
          s: 0.13 + Math.random() * 0.12,
          col: colRGB,
          life: 0.48 + Math.random() * 0.22
        });
      }
    }

    function triggerSlice(p) {
      p.sliced = true;
      slicedCount++;
      comboCount++;
      shakeTimer = 0.06;

      const coinMult = Math.min(3, comboCount);
      const earnedCoins = p.coins * coinMult;
      const bonusPts = p.pts * Math.min(4, comboCount);
      score += bonusPts;
      stageCoins += earnedCoins;
      saveData.coins += earnedCoins;
      playAsmr((p.kind === 'cash_stack' || p.kind === 'gold_bar') ? 'coin' : 'slice', comboCount);
      updateHUD();

      const impactDir = knife.vy >= 0 ? 1 : 0.75;
      for (const side of [-1, 1]) {
        halves.push({
          kind: p.kind,
          side,
          x: p.x + side * 0.17,
          y: p.y + 0.14,
          z: side * 0.14,
          vx: knife.vx * 0.26 + side * (2.5 + Math.random() * 1.4),
          vy: (3.6 + Math.random() * 1.5) * impactDir,
          vz: side * (1.35 + Math.random() * 1.0),
          rx: 0, ry: p.rotY, rz: 0,
          rvx: side * 2.8, rvz: -side * 6.2,
          life: 1.35
        });
      }

      spawnSplash(p.x, p.y, 0, p.rgb || TINT_GOLD_SPARK, 7);
      spawnSplash(p.x, p.y + 0.18, 0.2, TINT_GOLD_SPARK, 3);
      // Zero floatTexts pushed: clean distraction-free slicing per user preference
    }

    function showResultOverlay(won, slot = null) {
      viewport.querySelectorAll('.game-over-overlay').forEach(el => el.remove());

      const preRound = Math.max(0, stageCoins);
      let multLabel = '';
      let finalTotal = preRound;

      if (won && slot) {
        if (slot.type === 'bonus') {
          playAsmr('coin');
          bonusTransitionTimer = setTimeout(() => {
            buildStage(stage, true);
          }, 700);
          return;
        }
        let deltaCoins = 0;
        if (slot.type === 'mul') {
          finalTotal = preRound * slot.val;
          deltaCoins = finalTotal - preRound;
          score += deltaCoins * 5;
          multLabel = `${preRound} × ${slot.label} = ${finalTotal} 🪙`;
        } else if (slot.type === 'add') {
          deltaCoins = slot.val;
          finalTotal = preRound + slot.val;
          score += slot.val * 5;
          multLabel = `${preRound} ${slot.label} = ${finalTotal} 🪙`;
        } else if (slot.type === 'sub') {
          const loss = Math.min(saveData.coins, slot.val);
          deltaCoins = -loss;
          finalTotal = Math.max(0, preRound - slot.val);
          multLabel = `${preRound} − ${slot.val} = ${finalTotal} 🪙`;
        } else if (slot.type === 'div') {
          const keep = Math.floor(preRound / slot.val);
          const loss = Math.min(saveData.coins, preRound - keep);
          deltaCoins = -loss;
          finalTotal = keep;
          multLabel = `${preRound} ÷ ${slot.val} = ${finalTotal} 🪙`;
        }
        saveData.coins = Math.max(0, saveData.coins + deltaCoins);
        saveData.stage = stage + 1;
        saveData.completedStages = (saveData.completedStages || 0) + 1;
        persistSave();
      } else if (bonusMode && !won) {
        saveData.stage = stage + 1;
        saveData.completedStages = (saveData.completedStages || 0) + 1;
        persistSave();
      } else {
        persistSave();
      }

      if (window.StorageModule) {
        window.StorageModule.saveHighScore(gameId, score);
        if (won || bonusMode) {
          window.StorageModule.recordWin(gameId, {
            score,
            stage: saveData.stage,
            absoluteCoins: saveData.coins
          });
        } else {
          window.StorageModule.recordLoss(gameId, {
            score,
            stage,
            absoluteCoins: saveData.coins
          });
        }
      }
      updateHUD();

      const overlay = document.createElement('div');
      overlay.id = 'sm-gameover-overlay';
      overlay.className = 'game-over-overlay';

      if (won || bonusMode) {
        const wasBonus = bonusMode;
        bonusMode = false;
        overlay.innerHTML = `
          <div class="game-over-card" dir="rtl">
            <div class="new-record-tag">${won ? `<span dir="ltr" style="display:inline-block;">${multLabel}</span>` : `★ مكافأة الذهب · +${preRound} 🪙`}</div>
            <h2 class="game-over-title" style="color: ${wasBonus ? '#f59e0b' : '#10b981'};">${wasBonus ? 'انتهت جولة المكافأة!' : 'أحسنت! تم اجتياز المسار'}</h2>
            <div class="game-over-score-row">
              <div class="go-stat"><span class="stat-lbl">ربح الجولة</span><span class="stat-num" style="color:#10b981;">${finalTotal} 🪙</span></div>
              <div class="go-stat"><span class="stat-lbl">رصيدك الحالي</span><span class="stat-num" style="color:#f59e0b;">${saveData.coins} 🪙</span></div>
            </div>
            <button class="stage-btn-primary restart-btn" id="sm-next-btn">التالي →</button>
          </div>
        `;
        viewport.appendChild(overlay);
        const nextBtn = overlay.querySelector('#sm-next-btn');
        nextBtn.onclick = () => {
          const advance = () => {
            waitingInterstitial = false;
            overlay.remove();
            stage++;
            buildStage(stage, false);
          };
          if (saveData.completedStages > 0 && saveData.completedStages % 3 === 0 && window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
            waitingInterstitial = true;
            nextBtn.disabled = true;
            window.ArcadeAds.showInterstitial({
              gameId,
              placement: 'slice_every_3_stages',
              onClose: advance
            });
          } else {
            advance();
          }
        };
      } else {
        const canBuy = saveData.coins >= CONTINUE_COIN_COST;
        overlay.innerHTML = `
          <div class="game-over-card" dir="rtl" style="max-width:348px;">
            <h2 class="game-over-title" style="color: #ef4444;margin:0;">⚔️ توقفت السكين!</h2>
            <div style="font-size:13px;font-weight:800;color:#fbbf24;">رصيدك الحالي: 🪙 ${saveData.coins}</div>
            <div style="display:flex;flex-direction:column;gap:8px;width:100%;margin-top:4px;">
              <button type="button" class="stage-btn-primary restart-btn" id="sm-buy-continue-btn" ${canBuy ? '' : 'disabled'}
                style="${canBuy ? 'background:linear-gradient(135deg,#f59e0b,#eab308);color:#0f172a;font-weight:800;' : 'background:#334155;color:#94a3b8;opacity:0.55;cursor:not-allowed;'}width:100%;">
                📍 استكمال من نفس النقطة (${CONTINUE_COIN_COST.toLocaleString()} 🪙)
              </button>
              <button type="button" class="stage-btn-secondary restart-btn" id="sm-ad-continue-btn"
                style="width:100%;background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#ffffff;border:none;font-weight:800;">
                🎬 شاهد إعلاناً للاستكمال من نفس النقطة
              </button>
              <button type="button" class="stage-btn-secondary restart-btn" id="sm-retry-btn"
                style="width:100%;font-weight:700;">
                ↻ إعادة المرحلة من البداية
              </button>
            </div>
            <div id="sm-ad-status" style="display:none;font-size:11px;color:#fca5a5;margin-top:2px;"></div>
          </div>
        `;
        viewport.appendChild(overlay);

        const statusEl = overlay.querySelector('#sm-ad-status');
        const buyBtn = overlay.querySelector('#sm-buy-continue-btn');
        const adBtn = overlay.querySelector('#sm-ad-continue-btn');
        const retryBtn = overlay.querySelector('#sm-retry-btn');

        if (buyBtn) {
          buyBtn.onclick = () => {
            if (saveData.coins < CONTINUE_COIN_COST) return;
            saveData.coins -= CONTINUE_COIN_COST;
            persistSave();
            continueFromCheckpoint();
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
              placement: 'slice_continue_checkpoint',
              rewardType: 'continue',
              amount: 1,
              onReward: continueFromCheckpoint,
              onUnavailable: onUnavail
            });
          };
        }

        if (retryBtn) {
          retryBtn.onclick = () => {
            overlay.remove();
            score = Math.max(0, score - stageCoins * 5);
            buildStage(stage, false);
          };
        }
      }
    }

    function openBladesShop() {
      isShopOpen = true;
      let lastUnlockedId = null;
      viewport.querySelectorAll('#sm-shop-overlay').forEach(el => el.remove());
      const overlay = document.createElement('div');
      overlay.id = 'sm-shop-overlay';
      overlay.className = 'ad-rescue-overlay';

      function getNextGachaCost() {
        const idx = Math.max(0, saveData.unlocked.length - 1);
        return GACHA_COSTS[Math.min(GACHA_COSTS.length - 1, idx)];
      }

      function renderShop() {
        const lockedBlades = BLADES.filter(b => !saveData.unlocked.includes(b.id));
        const gachaCost = getNextGachaCost();
        const canUnlockRandom = lockedBlades.length > 0 && saveData.coins >= gachaCost;
        overlay.innerHTML = `
          <div class="ad-rescue-card" style="max-width: 410px;">
            <div class="ad-rescue-badge" style="color:#f97316; border-color:#f97316; background:rgba(249,115,22,0.12);">⚔️ KNIFE SHOP (${saveData.unlocked.length}/9 UNLOCKED)</div>
            <h3 style="margin: 4px 0;">Cosmetic Knives & Trails</h3>
            <p style="margin:2px 0;">Coins: <strong style="color: #f59e0b;">${saveData.coins.toLocaleString()} 🪙</strong></p>
            ${lockedBlades.length > 0
              ? `<button class="stage-btn-primary" id="sm-gacha-btn" ${!canUnlockRandom ? 'disabled style="opacity:0.45;width:100%;margin:6px 0;"' : 'style="width:100%;margin:6px 0;background:linear-gradient(135deg,#f59e0b,#ec4899);"'}>🎲 Unlock Random Knife (${gachaCost.toLocaleString()} 🪙)</button>`
              : `<div style="font-weight:800;color:#10b981;margin:4px 0;">ALL 9 KNIVES UNLOCKED!</div>`
            }
            <div style="display:grid; grid-template-columns:1fr; gap:5px; width:100%; max-height:190px; overflow-y:auto; margin:4px 0;">
              ${BLADES.map(b => {
                const owned = saveData.unlocked.includes(b.id);
                const equipped = saveData.equipped === b.id;
                const isNew = lastUnlockedId === b.id;
                return `
                  <div style="background:${isNew ? 'rgba(245,158,11,0.20)' : 'rgba(249,115,22,0.08)'}; padding:6px 10px; border-radius:8px; display:flex; justify-content:space-between; align-items:center; ${isNew ? 'border:1px solid #f59e0b;' : ''}">
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span style="display:inline-block;width:15px;height:15px;border-radius:4px;background:${b.swatch};border:2px solid ${b.border};"></span>
                      <span style="font-weight:700; font-size:12.5px;">${b.name}${isNew ? ' ✨NEW!' : ''}</span>
                    </div>
                    ${equipped
                      ? `<span style="font-size:11px;font-weight:800;color:#10b981;">EQUIPPED</span>`
                      : owned
                        ? `<button class="stage-btn-primary sm-equip-btn" data-id="${b.id}" style="padding:4px 10px;font-size:11px;">Equip</button>`
                        : `<span style="font-size:11px;color:#94a3b8;font-weight:700;">🔒 LOCKED</span>`
                    }
                  </div>
                `;
              }).join('')}
            </div>
            <button class="stage-btn-secondary" id="sm-close-shop" style="width:100%;">إغلاق المتجر</button>
          </div>
        `;
        const gBtn = overlay.querySelector('#sm-gacha-btn');
        if (gBtn) {
          gBtn.onclick = () => {
            const pool = BLADES.filter(b => !saveData.unlocked.includes(b.id));
            const cost = getNextGachaCost();
            if (pool.length && saveData.coins >= cost) {
              const pick = pool[Math.floor(Math.random() * pool.length)];
              saveData.coins -= cost;
              saveData.unlocked.push(pick.id);
              saveData.equipped = pick.id;
              lastUnlockedId = pick.id;
              applyBladeBounds();
              persistSave();
              updateHUD();
              playAsmr('coin');
              renderShop();
            }
          };
        }
        overlay.querySelectorAll('.sm-equip-btn').forEach(btn => {
          btn.onclick = () => { saveData.equipped = btn.dataset.id; applyBladeBounds(); persistSave(); playAsmr('stick'); renderShop(); };
        });
        overlay.querySelector('#sm-close-shop').onclick = () => {
          isShopOpen = false;
          overlay.remove();
        };
      }

      renderShop();
      viewport.appendChild(overlay);
    }

    function stepKnifePhysics(sdt) {
      knife.vy -= 26.5 * sdt;
      knife.x += knife.vx * sdt;
      knife.y += knife.vy * sdt;
      knife.angle += knife.rotVel * sdt;

      const cosA = Math.cos(knife.angle);
      const sinA = Math.sin(knife.angle);
      const bladeStartX = knife.x + cosA * knife.bladeStart;
      const bladeStartY = knife.y + sinA * knife.bladeStart;
      const tipX = knife.x + cosA * knife.bladeLen;
      const tipY = knife.y + sinA * knife.bladeLen;

      const handleEndX = knife.x - cosA * knife.handleLen;
      const handleEndY = knife.y - sinA * knife.handleLen;
      const bolsterX = knife.x + cosA * Math.max(0.0, knife.bladeStart - 0.10);
      const bolsterY = knife.y + sinA * Math.max(0.0, knife.bladeStart - 0.10);

      const midX = (bladeStartX + tipX) * 0.5;
      const midY = (bladeStartY + tipY) * 0.5;
      const prevMidX = (knife.prevBladeStartX + knife.prevTipX) * 0.5;
      const prevMidY = (knife.prevBladeStartY + knife.prevTipY) * 0.5;

      // 1. Sharp metallic blade slices props (using current + swept path); blunt handle gently deflects
      for (let i = 0; i < props.length; i++) {
        const pr = props[i];
        if (pr.sliced) continue;
        if (Math.abs(pr.x - knife.x) > 2.6) continue;
        const bladeDist = pointToSegDist(pr.x, pr.y, bladeStartX, bladeStartY, tipX, tipY);
        const sweepDist = pointToSegDist(pr.x, pr.y, prevMidX, prevMidY, midX, midY);
        if (bladeDist <= pr.r * 0.92 + 0.05 || sweepDist <= pr.r * 0.80) {
          triggerSlice(pr);
          continue;
        }
        if (propBounceCooldown <= 0) {
          const handleDist = pointToSegDist(pr.x, pr.y, handleEndX, handleEndY, bolsterX, bolsterY);
          if (handleDist <= pr.r * 0.72) {
            propBounceCooldown = 0.25;
            knife.vx *= 0.72;
            knife.vy = Math.min(knife.vy, 1.4);
            knife.rotVel *= 0.68;
            playAsmr('handle');
            spawnSplash(bolsterX, bolsterY, 0, TINT_CREAM_SPARK, 3);
            break;
          }
        }
      }

      knife.prevBladeStartX = bladeStartX;
      knife.prevBladeStartY = bladeStartY;
      knife.prevTipX = tipX;
      knife.prevTipY = tipY;

      // 2. Pink/Purple Spike Hazards & Buzzsaws
      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        const sx = sp.plat.x + sp.offX;
        if (Math.abs(sx - knife.x) > 2.5) continue;
        const sy = sp.plat.y + (sp.offY || 0);
        if (pointToSegDist(sx, sy + 0.45, handleEndX, handleEndY, tipX, tipY) <= 0.84) {
          state = 'lost';
          shakeTimer = 0.22;
          playAsmr('fail');
          spawnSplash(sx, sy + 0.5, 0, TINT_PINK_SPARK, 12);
          showResultOverlay(false);
          return true;
        }
      }
      for (let i = 0; i < saws.length; i++) {
        const sw = saws[i];
        if (Math.abs(sw.x - knife.x) > 2.6) continue;
        if (pointToSegDist(sw.x, sw.y, handleEndX, handleEndY, tipX, tipY) <= sw.r + 0.14) {
          state = 'lost';
          shakeTimer = 0.22;
          playAsmr('fail');
          spawnSplash(sw.x, sw.y, 0, TINT_PINK_SPARK, 12);
          showResultOverlay(false);
          return true;
        }
      }

      // 2b. White Climbable Pillars / Walls
      for (let i = 0; i < barriers.length; i++) {
        const br = barriers[i];
        const bx = br.plat.x + br.offX;
        if (Math.abs(bx - knife.x) > 2.6) continue;
        const minX = bx - br.w * 0.5;
        const maxX = bx + br.w * 0.5;
        const minY = br.plat.y;
        const maxY = br.plat.y + br.h;
        const tipHit = tipX >= minX && tipX <= maxX && tipY >= minY && tipY <= maxY;
        const midHit = midX >= minX && midX <= maxX && midY >= minY && midY <= maxY;
        if (tipHit || midHit) {
          knife.stuck = true;
          knife.stuckPlatform = br.plat;
          comboCount = 0;
          knife.x = Math.min(knife.x, minX - cosA * (knife.bladeLen * 0.42));
          knife.y = Math.max(minY + 0.2, Math.min(maxY - 0.1, tipHit ? tipY - sinA * (knife.bladeLen * 0.42) : midY));
          knife.stuckOffX = knife.x - br.plat.x;
          knife.stuckOffY = knife.y - br.plat.y;
          knife.vx = 0;
          knife.vy = 0;
          knife.rotVel = 0;
          playAsmr('stick');
          spawnSplash(minX, knife.y, 0, TINT_WHITE_SPARK, 5);
          return true;
        }
        if (platformBounceCooldown <= 0 &&
            handleEndX >= minX - 0.1 && handleEndX <= maxX + 0.1 &&
            handleEndY >= minY && handleEndY <= maxY) {
          platformBounceCooldown = 0.22;
          knife.vx = -1.2;
          knife.vy = Math.min(knife.vy, 1.4);
          knife.rotVel = 3.2;
          knife.x -= 0.18;
          playAsmr('handle');
          spawnSplash(minX, knife.y, 0, TINT_WHITE_SPARK, 4);
          break;
        }
      }

      // 3. Finish-Line Multiplier Tower
      if (!knife.stuck && pillar) {
        if (tipX >= pillar.x && tipY <= pillar.topY && tipY >= pillar.botY) {
          let hitSlot = pillar.slots[pillar.slots.length - 1];
          for (const sl of pillar.slots) {
            if (tipY <= sl.topY && tipY >= sl.botY) {
              hitSlot = sl;
              break;
            }
          }
          pillar.hitSlot = hitSlot;
          knife.stuck = true;
          knife.vx = 0;
          knife.vy = 0;
          knife.rotVel = 0;
          knife.x = pillar.x - cosA * (knife.bladeLen * 0.62);
          state = 'won';
          playAsmr(hitSlot.type === 'sub' || hitSlot.type === 'div' ? 'fail' : 'coin');
          spawnSplash(pillar.x, tipY, 0, hitSlot.col, 12);
          showResultOverlay(true, hitSlot);
          return true;
        } else if (handleEndX >= pillar.x && handleEndY <= pillar.topY && handleEndY >= pillar.botY) {
          knife.vx = -1.4;
          knife.vy = 1.6;
          knife.rotVel = 3.2;
          knife.x = pillar.x + cosA * knife.handleLen - 0.18;
          playAsmr('handle');
        }
      }

      // 4. Platform Collisions & Checkpoint Recording
      if (!knife.stuck) {
        for (let i = 0; i < platforms.length; i++) {
          const pl = platforms[i];
          if (pl.x + pl.w < knife.x - 2.2 || pl.x > knife.x + 2.2) continue;
          if (tipX >= pl.x && tipX <= pl.x + pl.w && tipY <= pl.y + 0.06 && tipY >= pl.y - 0.95 && knife.vy < 0) {
            if (sinA < -0.16) {
              knife.stuck = true;
              knife.stuckPlatform = pl;
              comboCount = 0;
              knife.x = tipX - cosA * (knife.bladeLen * 0.56);
              knife.y = pl.y - sinA * (knife.bladeLen * 0.56);
              knife.stuckOffX = knife.x - pl.x;
              knife.stuckOffY = knife.y - pl.y;
              knife.vx = 0;
              knife.vy = 0;
              knife.rotVel = 0;
              if (isOffsetSafeOnPlatform(pl, knife.stuckOffX)) {
                lastSafeCheckpoint = { plat: pl, offX: Math.max(0.5, Math.min(pl.w - 0.6, knife.stuckOffX)) };
              }
              playAsmr('stick');
              spawnSplash(tipX, pl.y, 0, TINT_CREAM_SPARK, 4);
              return true;
            } else if (platformBounceCooldown <= 0) {
              platformBounceCooldown = 0.22;
              knife.vy = 2.8;
              knife.vx = 1.5;
              knife.rotVel = 4.2;
              knife.y = pl.y + 0.18;
              playAsmr('handle');
              break;
            }
          }
          if (platformBounceCooldown <= 0 && handleEndX >= pl.x && handleEndX <= pl.x + pl.w && handleEndY <= pl.y + 0.06 && handleEndY >= pl.y - 1.1 && knife.vy < 0) {
            platformBounceCooldown = 0.22;
            knife.vy = 3.0;
            knife.vx = 1.4;
            knife.rotVel = 4.5;
            knife.y = pl.y + 0.20;
            playAsmr('handle');
            break;
          }
        }
      }

      if (knife.y < -7.5) {
        state = 'lost';
        shakeTimer = 0.20;
        playAsmr('fail');
        showResultOverlay(false);
        return true;
      }

      return false;
    }

    function update(dt, nowSec) {
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.moveY > 0) p.y = p.baseY + Math.sin(nowSec * 1.9 + p.phase) * p.moveY;
        if (p.moveX > 0) {
          p.x = p.baseX + Math.sin(nowSec * 1.6 + p.phase) * p.moveX;
          if (p.hasHolder) p.holderX = p.x + p.offHolderX;
        }
      }
      for (let i = 0; i < saws.length; i++) {
        const sw = saws[i];
        sw.y = sw.baseY + Math.sin(nowSec * 2.4 + sw.phase) * sw.ampY;
      }
      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        if (sp.moveX > 0) sp.offX = sp.baseOffX + Math.sin(nowSec * 2.0 + sp.phase) * sp.moveX;
        if (sp.moveY > 0) sp.offY = Math.max(0, Math.sin(nowSec * 2.2 + sp.phase) * sp.moveY);
      }
      for (let i = 0; i < props.length; i++) {
        const prop = props[i];
        if (!prop.sliced && prop.plat) {
          prop.x = prop.plat.x + prop.offX;
          prop.y = prop.plat.y + prop.offY;
        }
      }

      if (shakeTimer > 0) shakeTimer -= dt;
      if (propBounceCooldown > 0) propBounceCooldown -= dt;
      if (platformBounceCooldown > 0) platformBounceCooldown -= dt;

      // Zero-allocation in-place array compaction for halves and particles
      for (let i = halves.length - 1; i >= 0; i--) {
        const h = halves[i];
        h.vy -= 22.0 * dt;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.z += h.vz * dt;
        h.rx += h.rvx * dt;
        h.rz += h.rvz * dt;
        h.life -= dt;
        if (h.life <= 0 || h.y <= -10) {
          halves[i] = halves[halves.length - 1];
          halves.pop();
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.vy -= 18.0 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          particles[i] = particles[particles.length - 1];
          particles.pop();
        }
      }

      for (let i = knife.trail.length - 1; i >= 0; i--) {
        knife.trail[i].life -= dt;
        if (knife.trail[i].life <= 0) {
          knife.trail.splice(i, 1);
        }
      }

      if (isShopOpen || waitingInterstitial || state !== 'playing') {
        if (knife.stuck && knife.stuckPlatform) {
          knife.x = knife.stuckPlatform.x + knife.stuckOffX;
          knife.y = knife.stuckPlatform.y + knife.stuckOffY;
        }
      } else if (knife.stuck && knife.stuckPlatform) {
        knife.x = knife.stuckPlatform.x + knife.stuckOffX;
        knife.y = knife.stuckPlatform.y + knife.stuckOffY;
      } else {
        const steps = dt > 0.015 ? 2 : 1;
        const sdt = dt / steps;
        for (let s = 0; s < steps; s++) {
          if (stepKnifePhysics(sdt)) break;
        }
        if (!knife.stuck && state === 'playing') {
          knife.trail.push({ x: knife.prevTipX, y: knife.prevTipY, life: 0.16 });
          if (knife.trail.length > 10) knife.trail.shift();
        }
      }

      const targetCamX = knife.x + 2.6;
      const targetCamY = Math.max(1.8, knife.y + 2.8);
      camX += (targetCamX - camX) * Math.min(1, dt * 7.2);
      camY += (targetCamY - camY) * Math.min(1, dt * 5.0);
    }

    // Batched WebGL drawer — skips redundant VBO binds & uniform uploads!
    let texBound = false;
    let lastBoundMesh = '';
    let lastUseTex = -1;
    let lastSkyMode = -1;

    function drawMesh(name, modelMat, tint = TINT_WHITE, spec = 0.25, emissive = 0.0, skyMode = 0) {
      const m = gpuMeshes[name];
      if (!m) return;
      mat3NormalFromMat4(normalMat3, modelMat);
      gl.uniformMatrix4fv(loc.uModel, false, modelMat);
      gl.uniformMatrix3fv(loc.uNormalMat, false, normalMat3);
      gl.uniform3f(loc.uTint, tint[0], tint[1], tint[2]);
      gl.uniform1f(loc.uSpec, spec);
      gl.uniform1f(loc.uEmissive, emissive);

      if (skyMode !== lastSkyMode) {
        gl.uniform1i(loc.uSkyMode, skyMode);
        lastSkyMode = skyMode;
      }
      const useTex = m.textured ? 1 : 0;
      if (useTex !== lastUseTex) {
        gl.uniform1i(loc.uUseTex, useTex);
        lastUseTex = useTex;
      }
      if (m.textured && !texBound) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, colormapTex);
        gl.uniform1i(loc.uTex, 0);
        texBound = true;
      }

      if (lastBoundMesh !== name) {
        gl.bindBuffer(gl.ARRAY_BUFFER, m.pb);
        gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.nb);
        gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.cb);
        gl.vertexAttribPointer(loc.aCol, 3, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.ub);
        gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);
        lastBoundMesh = name;
      }
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }

    function projectToScreen(wx, wy, wz) {
      const m = viewProjMat;
      const cx = m[0] * wx + m[4] * wy + m[8]  * wz + m[12];
      const cy = m[1] * wx + m[5] * wy + m[9]  * wz + m[13];
      const cw = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
      if (cw <= 0.1) return null;
      return {
        x: ((cx / cw) * 0.5 + 0.5) * W,
        y: (0.5 - (cy / cw) * 0.5) * H
      };
    }

    // Scratch sort array for grouping visible props by mesh kind (cuts VBO switches massively)
    const visProps = [];

    function render(nowSec = 0) {
      const theme = bonusMode
        ? BONUS_THEME
        : STAGE_THEMES[Math.floor((stage - 1) / 2) % STAGE_THEMES.length];
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(theme.skyBot[0], theme.skyBot[1], theme.skyBot[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const shakeX = shakeTimer > 0 ? (Math.random() - 0.5) * 0.16 : 0;
      const shakeY = shakeTimer > 0 ? (Math.random() - 0.5) * 0.16 : 0;

      const ex = camX - 1.6 + shakeX;
      const ey = camY + 0.8 + shakeY;
      const ez = 15.2;
      const tx = camX + 1.8;
      const ty = camY - 1.5;
      const tz = -0.3;

      const aspect = Math.max(0.42, W / Math.max(1, H));
      const smFovDeg = aspect < 1 ? Math.min(60, 42 + (1 - aspect) * 26) : 42;
      const smZoomPull = aspect < 1 ? (1 - aspect) * 4.2 : 0;
      mat4LookAt(viewMat, ex, ey, ez + smZoomPull, tx, ty, tz);
      mat4Perspective(projMat, smFovDeg * Math.PI / 180, aspect, 0.5, 130.0);
      mat4Multiply(viewProjMat, projMat, viewMat);

      gl.useProgram(prog);
      gl.enableVertexAttribArray(loc.aPos);
      gl.enableVertexAttribArray(loc.aNorm);
      gl.enableVertexAttribArray(loc.aCol);
      gl.enableVertexAttribArray(loc.aUv);
      texBound = false;
      lastBoundMesh = '';
      lastUseTex = -1;
      lastSkyMode = -1;

      gl.uniformMatrix4fv(loc.uViewProj, false, viewProjMat);
      gl.uniform3f(loc.uCamPos, ex, ey, ez);
      gl.uniform3f(loc.uSkyTop, theme.skyTop[0], theme.skyTop[1], theme.skyTop[2]);
      gl.uniform3f(loc.uSkyBot, theme.skyBot[0], theme.skyBot[1], theme.skyBot[2]);

      const minVisX = camX - 10.5;
      const maxVisX = camX + 14.5;

      // 1. Cheerful Azure Blue Sky Backdrop
      gl.depthMask(false);
      drawMesh('sky', mat4TRS(camX + 2, camY - 1, -28, 0, 0, 0, 1, 1, 1), TINT_WHITE, 0, 0, 1);
      gl.depthMask(true);

      // 2. Hills & Fluffy White Clouds (grouped by mesh!)
      for (let i = 0; i < bgHills.length; i++) {
        const h = bgHills[i];
        if (h.x < camX - 24 || h.x > camX + 30) continue;
        drawMesh('hill', mat4TRS(h.x, h.y, h.z, 0, 0, 0, h.sx, h.sy, 1.0), h.layer === 0 ? theme.hillA : theme.hillB, 0.04, 0.08);
      }

      for (let i = 0; i < clouds.length; i++) {
        const cl = clouds[i];
        if (cl.x < camX - 20 || cl.x > camX + 26) continue;
        drawMesh('cloud', mat4TRS(cl.x, cl.y, cl.z, 0, 0, 0, cl.w * 0.45, 0.85, 0.9), TINT_WHITE, 0.0, 0.42);
        drawMesh('cloud', mat4TRS(cl.x + cl.w * 0.28, cl.y - 0.12, cl.z, 0, 0, 0, cl.w * 0.32, 0.65, 0.8), TINT_WHITE, 0.0, 0.42);
      }

      // 3. ALL 'box' Geometry Batched Together (1 single VBO bind!)
      drawMesh('box', mat4TRS(camX + 4, -6.2, -6, 0, 0, 0, 75, 0.5, 30), theme.floorCol, 0.25, 0.10);

      for (let i = 0; i < platforms.length; i++) {
        const pl = platforms[i];
        if (pl.x + pl.w < minVisX || pl.x > maxVisX) continue;
        const cx = pl.x + pl.w * 0.5;
        const trimCol = (pl.moveY > 0 || pl.moveX > 0) ? TINT_TRIM_MOVE : theme.platTrim;
        drawMesh('box', mat4TRS(cx, pl.y - pl.h * 0.5 - 0.25, 0, 0, 0, 0, pl.w - 0.06, pl.h, pl.d - 0.10), theme.platPanel, 0.12, 0.02);
        drawMesh('box', mat4TRS(cx, pl.y - 0.15, 0, 0, 0, 0, pl.w + 0.12, 0.30, pl.d + 0.12), theme.platTop, 0.36, 0.06);
        drawMesh('box', mat4TRS(cx, pl.y - 0.36, 0, 0, 0, 0, pl.w + 0.06, 0.14, pl.d + 0.06), trimCol, 0.28, 0.14);
      }

      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        const sx = sp.plat.x + sp.offX;
        if (sx < minVisX || sx > maxVisX) continue;
        const sy = sp.plat.y + (sp.offY || 0);
        drawMesh('box', mat4TRS(sx, sy + 0.08, 0, 0, 0, 0, 2.25, 0.18, 2.2), TINT_SPIKE_BASE, 0.42, 0.18);
      }

      for (let i = 0; i < barriers.length; i++) {
        const br = barriers[i];
        const bx = br.plat.x + br.offX;
        if (bx < minVisX || bx > maxVisX) continue;
        const by = br.plat.y + br.h * 0.5;
        drawMesh('box', mat4TRS(bx, by, 0, 0, 0, 0, br.w, br.h, 2.7), TINT_BARRIER, 0.40, 0.06);
        drawMesh('box', mat4TRS(bx, br.plat.y + br.h - 0.14, 0, 0, 0, 0, br.w + 0.08, 0.24, 2.78), TINT_BARRIER_CAP, 0.45, 0.08);
      }

      if (pillar && pillar.x < maxVisX + 4 && pillar.x + pillar.w > minVisX) {
        const px = pillar.x + pillar.w * 0.5;
        drawMesh('box', mat4TRS(px, (pillar.topY + pillar.botY) * 0.5, -0.15, 0, 0, 0, pillar.w + 0.45, pillar.topY - pillar.botY + 0.6, pillar.d + 0.3), TINT_PILLAR_BACK, 0.22, 0.04);
        drawMesh('box', mat4TRS(px, pillar.topY + 0.35, 0, 0, 0, 0, pillar.w + 0.65, 0.45, pillar.d + 0.45), TINT_PILLAR_CROWN, 0.55, 0.14);
        for (let i = 0; i < pillar.slots.length; i++) {
          const sl = pillar.slots[i];
          const isHit = pillar.hitSlot === sl;
          drawMesh('box', mat4TRS(px, sl.midY, 0.06, 0, 0, 0, pillar.w, sl.h - 0.16, pillar.d), isHit ? TINT_PILLAR_HIT : sl.col, 0.38, isHit ? 0.36 : 0.10);
        }
      }

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        drawMesh('box', mat4TRS(pt.x, pt.y, pt.z, pt.life * 3, pt.life * 2, 0, pt.s, pt.s, pt.s), pt.col, 0.25, 0.20);
      }

      // 4. Pink Spikes & Buzzsaws
      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        const sx = sp.plat.x + sp.offX;
        if (sx < minVisX || sx > maxVisX) continue;
        const sy = sp.plat.y + (sp.offY || 0);
        for (let k = -1; k <= 1; k++) {
          drawMesh('spike', mat4TRS(sx + k * 0.62, sy + 0.16, 0.35, 0, 0.2, 0, 1, 1, 1), TINT_WHITE, 0.60, 0.20);
          drawMesh('spike', mat4TRS(sx + k * 0.62, sy + 0.16, -0.35, 0, 0.2, 0, 1, 1, 1), TINT_WHITE, 0.60, 0.20);
        }
      }

      for (let i = 0; i < saws.length; i++) {
        const sw = saws[i];
        if (sw.x < minVisX || sw.x > maxVisX) continue;
        drawMesh('saw', mat4TRS(sw.x, sw.y, 0, 0, 0, nowSec * 7.2, 1, 1, 1), TINT_WHITE, 0.68, 0.18);
      }

      // 5. Shadow Discs & Platform Holders
      for (let i = 0; i < platforms.length; i++) {
        const pl = platforms[i];
        if (!pl.hasHolder || pl.x + pl.w < minVisX || pl.x > maxVisX) continue;
        const holderH = (modelMeta[pl.holderKind] && modelMeta[pl.holderKind].topY) ? modelMeta[pl.holderKind].topY : 0.16;
        drawMesh('shadow_disc', mat4TRS(pl.holderX, pl.y + holderH + 0.015, 0, 0, 0, 0, 1.15, 1, 1.15), TINT_WHITE, 0, 0);
      }
      if (knife.stuck && knife.stuckPlatform) {
        drawMesh('shadow_disc', mat4TRS(knife.x + 0.45, knife.stuckPlatform.y + 0.02, 0, 0, 0, 0, 1.10, 1, 0.72), TINT_WHITE, 0, 0);
      }

      for (let i = 0; i < platforms.length; i++) {
        const pl = platforms[i];
        if (!pl.hasHolder || pl.x + pl.w < minVisX || pl.x > maxVisX) continue;
        drawMesh(pl.holderKind, mat4TRS(pl.holderX, pl.y + 0.01, 0, 0, 0, 0, 1, 1, 1), TINT_HOLDER, 0.22, 0);
      }

      // 6. Visible Sliceable Props (grouped by mesh kind!) & Cut Halves
      visProps.length = 0;
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (!p.sliced && p.x > minVisX && p.x < maxVisX) visProps.push(p);
      }
      visProps.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
      for (let i = 0; i < visProps.length; i++) {
        const p = visProps[i];
        drawMesh(p.kind + '_0', mat4TRS(p.x, p.y, p.z, 0, p.rotY, 0, 1, 1, 1), TINT_PROP, 0.36, 0.05);
      }

      for (let i = 0; i < halves.length; i++) {
        const h = halves[i];
        const suffix = h.side < 0 ? '_L' : '_R';
        drawMesh(h.kind + suffix, mat4TRS(h.x, h.y, h.z, h.rx, h.ry, h.rz, 1, 1, 1), TINT_PROP, 0.32, 0.05);
      }

      // 7. 3D Knife
      const blade = getBladeDef();
      drawMesh(blade.mesh, mat4TRS(knife.x, knife.y, knife.z, 0, 0, knife.angle, 1, 1, 1), blade.tint, 0.78, 0.06);

      // Minimal 2D Overlay (ONLY in-range pillar slot labels & blade trail; NO cut text or stage banner!)
      const needPillarLabels = pillar && pillar.x < maxVisX + 2 && pillar.x + pillar.w > minVisX;
      const needTrail = knife.trail.length > 1;
      if (hctx && (needPillarLabels || needTrail)) {
        hctx.clearRect(0, 0, W, H);
        if (needPillarLabels) {
          hctx.font = 'bold 17px sans-serif';
          hctx.textAlign = 'center';
          hctx.textBaseline = 'middle';
          for (let i = 0; i < pillar.slots.length; i++) {
            const sl = pillar.slots[i];
            const sp = projectToScreen(pillar.x + pillar.w * 0.5, sl.midY, pillar.d * 0.5 + 0.15);
            if (sp && sp.x > -40 && sp.x < W + 40) {
              hctx.fillStyle = 'rgba(0,0,0,0.45)';
              hctx.fillText(sl.label, sp.x + 1, sp.y + 1);
              hctx.fillStyle = pillar.hitSlot === sl ? '#0f172a' : '#ffffff';
              hctx.fillText(sl.label, sp.x, sp.y);
            }
          }
          hctx.textBaseline = 'alphabetic';
        }
        if (needTrail) {
          hctx.lineCap = 'round';
          for (let i = 1; i < knife.trail.length; i++) {
            const p0 = projectToScreen(knife.trail[i - 1].x, knife.trail[i - 1].y, 0.1);
            const p1 = projectToScreen(knife.trail[i].x, knife.trail[i].y, 0.1);
            if (!p0 || !p1) continue;
            const norm = Math.max(0, Math.min(1, knife.trail[i].life / 0.16));
            const stepIdx = Math.round(norm * 10);
            hctx.strokeStyle = trailStyleSteps[stepIdx] || '#ffffff';
            hctx.lineWidth = Math.max(1.5, norm * 8.5);
            hctx.beginPath();
            hctx.moveTo(p0.x, p0.y);
            hctx.lineTo(p1.x, p1.y);
            hctx.stroke();
          }
        }
      } else if (hctx) {
        hctx.clearRect(0, 0, W, H);
      }
    }

    function loop(now = performance.now()) {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      update(dt, now / 1000);
      render(now / 1000);
      animId = requestAnimationFrame(loop);
    }

    function handlePointerDown(e) {
      e.preventDefault();
      flipKnife();
    }

    function handleKeyDown(e) {
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'arrowup' || k === 'w') {
        lastNativeKeyMs = Date.now();
        e.preventDefault();
        if (!e.repeat) flipKnife();
      }
    }

    glCanvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    let smRo = null;
    if (typeof ResizeObserver === 'function') {
      smRo = new ResizeObserver(syncCanvasSize);
      smRo.observe(viewport);
    }
    const offSmVp = (window.MobileControls && typeof window.MobileControls.onViewportChange === 'function')
      ? window.MobileControls.onViewportChange(syncCanvasSize)
      : (() => { window.addEventListener('resize', syncCanvasSize); return () => window.removeEventListener('resize', syncCanvasSize); })();
    if (shopBtn) shopBtn.onclick = () => { shopBtn.blur(); openBladesShop(); };
    if (muteBtn) muteBtn.onclick = () => {
      muteBtn.blur();
      saveData.muted = !saveData.muted;
      persistSave(false);
      updateHUD();
    };
    if (restartBtn) restartBtn.onclick = () => {
      restartBtn.blur();
      score = Math.max(0, score - stageCoins * 5);
      buildStage(stage, false);
    };

    buildStage(stage, false);
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey: (key) => {
        if (Date.now() - lastNativeKeyMs < 40) return;
        const k = key.toLowerCase();
        if (k === ' ' || k === 'arrowup' || k === 'w') flipKnife();
      },
      destroy: () => {
        cancelAnimationFrame(animId);
        if (bonusTransitionTimer) clearTimeout(bonusTransitionTimer);
        if (asmrCtx) {
          asmrCtx.close().catch(() => {});
          asmrCtx = null;
        }
        glCanvas.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('keydown', handleKeyDown);
        if (smRo) smRo.disconnect();
        if (offSmVp) offSmVp();
        allBuffers.forEach(b => gl.deleteBuffer(b));
        allTextures.forEach(t => gl.deleteTexture(t));
        gl.deleteProgram(prog);
      },
      _debug: {
        getState: () => ({
          stage,
          completedStages: saveData.completedStages,
          coins: saveData.coins,
          stageCoins,
          score,
          slicedCount,
          comboCount,
          state,
          bonusMode,
          knife: { x: knife.x, y: knife.y, stuck: knife.stuck, trailLen: knife.trail.length },
          hasStageInHud: Boolean(container.querySelector('#sm-stage')),
          hasFloatTexts: false,
          theme: STAGE_THEMES[Math.floor((stage - 1) / 2) % STAGE_THEMES.length],
          themesCount: STAGE_THEMES.length,
          allThemesBlueSky: STAGE_THEMES.every(t => t.skyTop[2] > t.skyTop[0] && t.skyBot[2] > t.skyBot[0])
        }),
        giveCoins: (n) => {
          saveData.coins = Math.max(0, saveData.coins + n);
          persistSave();
          updateHUD();
        },
        slicePropAt: (idx = 0) => {
          const target = props[idx];
          if (!target || target.sliced) return false;
          triggerSlice(target);
          return true;
        },
        forceHandleBounceOnFirstProp: () => {
          const p = props.find(pr => !pr.sliced);
          if (!p) return false;
          knife.stuck = false;
          knife.angle = 0;
          knife.vx = 2.0;
          knife.vy = 0;
          knife.rotVel = 0;
          knife.x = p.x + 0.65; // strictly places wooden handle over p with blade clear ahead
          knife.y = p.y;
          syncPrevBladeCoords();
          propBounceCooldown = 0;
          state = 'playing';
          stepKnifePhysics(0.016);
          return true;
        },
        forceHitSpike: (spikeIdx = 0) => {
          const sp = spikes[spikeIdx];
          const sx = sp ? sp.plat.x + sp.offX : (platforms[1] ? platforms[1].x + 2 : 8);
          const sy = sp ? sp.plat.y + 0.45 : 0.45;
          knife.stuck = false;
          knife.x = sx;
          knife.y = sy;
          knife.angle = -0.3;
          state = 'playing';
          if (sp) {
            stepKnifePhysics(0.016);
          } else {
            knife.y = -8.0;
            stepKnifePhysics(0.016);
          }
        },
        forceClearStage: (slotIdx = 4) => {
          const sl = pillar.slots[Math.min(slotIdx, pillar.slots.length - 1)];
          pillar.hitSlot = sl;
          state = 'won';
          showResultOverlay(true, sl);
        },
        buildStage,
        stepFrame: (dt = 0.016) => {
          const t0 = performance.now();
          update(dt, t0 / 1000);
          render(t0 / 1000);
          return performance.now() - t0;
        }
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.SliceMasterGame = SliceMasterGame;
}
