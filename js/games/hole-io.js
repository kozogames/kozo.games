/**
 * ArcadeNexus - Hole.io 3D (Continuous City Expansion & Retention Edition)
 * - Expanded 252x252 City Arena (6x6 Blocks) with rich props & 3 rotating City Styles per stage
 * - Continuous live prop & traffic population respawning so players can grow endlessly
 * - 30-second stage loop: Top 3 win (+20 / +15 / +10 gold coins), Rank 4+ loses
 * - Attempts system (No Hearts): when eaten during 30s, continue for 20 coins or Rewarded Ad Hook
 * - Pre-Game Lobby displaying saved coins, last rank, stage, max size & 11 Hole Shapes:
 *   1 Free Starter + 5 Skins @ 200 coins + 5 Varied-Shape Skins @ 250 coins
 *   Every paid skin supports a one-time -100 coin discount via Rewarded Ad Hook
 * - Interstitial Ad Hook placed cleanly between stage transitions
 */

const HoleIoGame = (function () {
  const STORAGE_KEY = 'arcadenexus_holeio_save';
  const STAGE_DURATION = 50.0;
  const REVIVE_COST = 20;
  const SKIN_DISCOUNT_AMOUNT = 100;
  const WORLD_HALF = 126;

  // 3 Rotating Distinct City Variants across continuous stages
  const CITY_STYLES = [
    {
      id: 'metro',
      nameEn: 'Metro Capital',
      nameAr: 'العاصمة الحديثة',
      clearBg: [0.06, 0.11, 0.09],
      groundTint: [0.85, 0.87, 0.90],
      roadTint: [0.22, 0.25, 0.28],
      parkTint: [0.30, 0.82, 0.44],
      plazaTint: [0.80, 0.83, 0.86],
      curbTint: [0.16, 0.24, 0.20],
      accentHue: '#22c55e'
    },
    {
      id: 'harbor',
      nameEn: 'Golden Harbor City',
      nameAr: 'مدينة الميناء الذهبية',
      clearBg: [0.10, 0.38, 0.52],
      groundTint: [0.95, 0.86, 0.68],
      roadTint: [0.28, 0.30, 0.32],
      parkTint: [0.40, 0.78, 0.38],
      plazaTint: [0.94, 0.76, 0.50],
      curbTint: [0.82, 0.46, 0.20],
      accentHue: '#f97316'
    },
    {
      id: 'verdant',
      nameEn: 'Sunset Park City',
      nameAr: 'مدينة الحدائق والغروب',
      clearBg: [0.09, 0.16, 0.12],
      groundTint: [0.78, 0.86, 0.72],
      roadTint: [0.21, 0.24, 0.22],
      parkTint: [0.22, 0.80, 0.42],
      plazaTint: [0.92, 0.65, 0.38],
      curbTint: [0.86, 0.46, 0.16],
      accentHue: '#f97316'
    }
  ];

  // 1 Free Default + 5 Skins @ 200 coins + 5 Distinct-Shape Skins @ 250 coins
  const SKINS = [
    {
      id: 'classic_cyan',
      name: 'Classic Vortex',
      nameAr: 'الدائرة الأساسية',
      price: 0,
      tierLabel: 'مجاني',
      mesh: 'rim_ring',
      shapeKind: 'circle',
      rim: [0.14, 0.68, 0.98],
      glow: [0.35, 0.85, 1.00],
      type: 'solid',
      swatch: '#0ea5e9'
    },
    // 5 Skins @ 200 Coins
    {
      id: 'ruby_blaze',
      name: 'Ruby Blaze',
      nameAr: 'الحمم الياقوتية',
      price: 200,
      tierLabel: '200 🪙',
      mesh: 'rim_ring',
      shapeKind: 'circle',
      rim: [0.96, 0.22, 0.28],
      glow: [1.00, 0.50, 0.35],
      type: 'fire',
      swatch: '#ef4444'
    },
    {
      id: 'emerald_pulse',
      name: 'Emerald Pulse',
      nameAr: 'النبض الزمردي',
      price: 200,
      tierLabel: '200 🪙',
      mesh: 'rim_double',
      shapeKind: 'double',
      rim: [0.10, 0.85, 0.48],
      glow: [0.35, 0.98, 0.70],
      type: 'pulse',
      swatch: '#10b981'
    },
    {
      id: 'solar_halo',
      name: 'Solar Halo',
      nameAr: 'الهالة الذهبية',
      price: 200,
      tierLabel: '200 🪙',
      mesh: 'rim_double',
      shapeKind: 'double',
      rim: [0.98, 0.76, 0.14],
      glow: [1.00, 0.92, 0.45],
      type: 'solar',
      swatch: '#f59e0b'
    },
    {
      id: 'amethyst_vortex',
      name: 'Galaxy Vortex',
      nameAr: 'دوامة المجرة',
      price: 200,
      tierLabel: '200 🪙',
      mesh: 'rim_ring',
      shapeKind: 'circle',
      rim: [0.64, 0.26, 0.98],
      glow: [0.32, 0.88, 1.00],
      type: 'vortex',
      swatch: '#8b5cf6'
    },
    {
      id: 'prism_rainbow',
      name: 'Prism Rainbow',
      nameAr: 'الطيف المتوهج',
      price: 200,
      tierLabel: '200 🪙',
      mesh: 'rim_ring',
      shapeKind: 'circle',
      rim: [1.00, 0.36, 0.76],
      glow: [0.30, 0.94, 1.00],
      type: 'rainbow',
      swatch: 'linear-gradient(135deg,#ef4444,#eab308,#22c55e,#3b82f6,#a855f7)'
    },
    // 5 Distinct Varied-Shape Skins @ 250 Coins
    {
      id: 'shape_star',
      name: 'Star Maw',
      nameAr: 'النجمة الحادة',
      price: 250,
      tierLabel: '250 🪙',
      mesh: 'rim_star',
      shapeKind: 'star',
      rim: [1.00, 0.82, 0.18],
      glow: [1.00, 0.96, 0.55],
      type: 'spin_shape',
      swatch: '#eab308'
    },
    {
      id: 'shape_hex',
      name: 'Cyber Hexagon',
      nameAr: 'السداسي التقني',
      price: 250,
      tierLabel: '250 🪙',
      mesh: 'rim_hex',
      shapeKind: 'hex',
      rim: [0.12, 0.88, 0.96],
      glow: [0.55, 0.98, 1.00],
      type: 'spin_shape',
      swatch: '#06b6d4'
    },
    {
      id: 'shape_gear',
      name: 'Titan Saw Gear',
      nameAr: 'الترس المسنن',
      price: 250,
      tierLabel: '250 🪙',
      mesh: 'rim_gear',
      shapeKind: 'gear',
      rim: [0.96, 0.44, 0.12],
      glow: [1.00, 0.72, 0.30],
      type: 'spin_shape',
      swatch: '#f97316'
    },
    {
      id: 'shape_teeth',
      name: 'Monster Jaws',
      nameAr: 'أنياب الوحش',
      price: 250,
      tierLabel: '250 🪙',
      mesh: 'rim_ring',
      extraMesh: 'teeth_ring',
      shapeKind: 'teeth',
      rim: [0.94, 0.18, 0.38],
      glow: [1.00, 0.96, 0.92],
      type: 'teeth',
      swatch: '#f43f5e'
    },
    {
      id: 'shape_crown',
      name: 'Diamond Crown',
      nameAr: 'التاج الماسي',
      price: 250,
      tierLabel: '250 🪙',
      mesh: 'rim_crown',
      shapeKind: 'crown',
      rim: [0.98, 0.78, 0.22],
      glow: [0.40, 0.95, 1.00],
      type: 'spin_shape',
      swatch: '#fbbf24'
    }
  ];

  const BOT_NAMES = ['VortexMax', 'VoidKing', 'ShadowMaw', 'TitanSink', 'CraterFox', 'PixelAbyss', 'MegaGulp', 'ApexPit'];

  function renderGoldCoinSVG(size = 18) {
    return `<svg viewBox="0 0 28 28" width="${size}" height="${size}" style="flex-shrink:0;vertical-align:middle;filter:drop-shadow(0 1px 3px rgba(245,158,11,0.45));">
      <defs>
        <linearGradient id="hioCoinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="55%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="12.5" fill="url(#hioCoinGrad)" stroke="#fef08a" stroke-width="1.6"/>
      <circle cx="14" cy="14" r="8.8" fill="none" stroke="#fef9c3" stroke-width="1.2" opacity="0.85"/>
      <path d="M14 8.5v11M11.3 11.2c0-1.1 1.2-1.9 2.7-1.9s2.7.8 2.7 1.9c0 1.4-2.7 1.8-2.7 1.8s2.7.5 2.7 2c0 1.2-1.2 2-2.7 2s-2.7-.8-2.7-2" fill="none" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
  }

  function renderShapeIconSVG(shapeKind, swatch) {
    const col = swatch.startsWith('linear') ? '#ec4899' : swatch;
    if (shapeKind === 'star') {
      return `<svg viewBox="0 0 36 36" width="28" height="28"><polygon points="18,2 22,12 33,13 24,20 27,31 18,25 9,31 12,20 3,13 14,12" fill="none" stroke="${col}" stroke-width="2.6"/><circle cx="18" cy="18" r="7" fill="#0f172a" stroke="${col}" stroke-width="1.8"/></svg>`;
    }
    if (shapeKind === 'hex') {
      return `<svg viewBox="0 0 36 36" width="28" height="28"><polygon points="18,3 31,10.5 31,25.5 18,33 5,25.5 5,10.5" fill="none" stroke="${col}" stroke-width="2.8"/><circle cx="18" cy="18" r="8" fill="#0f172a" stroke="${col}" stroke-width="1.6"/></svg>`;
    }
    if (shapeKind === 'gear') {
      return `<svg viewBox="0 0 36 36" width="28" height="28"><circle cx="18" cy="18" r="11" fill="#0f172a" stroke="${col}" stroke-width="4" stroke-dasharray="4 2.5"/><circle cx="18" cy="18" r="7.5" fill="#0f172a"/></svg>`;
    }
    if (shapeKind === 'teeth') {
      return `<svg viewBox="0 0 36 36" width="28" height="28"><circle cx="18" cy="18" r="12.5" fill="#0f172a" stroke="${col}" stroke-width="3"/><polygon points="18,6 20,12 16,12" fill="#fff"/><polygon points="18,30 20,24 16,24" fill="#fff"/><polygon points="6,18 12,16 12,20" fill="#fff"/><polygon points="30,18 24,16 24,20" fill="#fff"/></svg>`;
    }
    if (shapeKind === 'crown') {
      return `<svg viewBox="0 0 36 36" width="28" height="28"><polygon points="6,25 8,11 14,17 18,8 22,17 28,11 30,25" fill="none" stroke="${col}" stroke-width="2.4"/><circle cx="18" cy="21" r="6" fill="#0f172a" stroke="#38bdf8" stroke-width="1.8"/></svg>`;
    }
    if (shapeKind === 'double') {
      return `<svg viewBox="0 0 36 36" width="28" height="28"><circle cx="18" cy="18" r="13" fill="none" stroke="${col}" stroke-width="2.2"/><circle cx="18" cy="18" r="8.5" fill="#0f172a" stroke="${col}" stroke-width="2.2"/></svg>`;
    }
    return `<svg viewBox="0 0 36 36" width="28" height="28"><circle cx="18" cy="18" r="11.5" fill="#0f172a" stroke="${col}" stroke-width="4"/></svg>`;
  }

  const _trs = new Float32Array(16);
  function mat4Create() {
    return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  }
  function mat4Mul(out, a, b) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c*4], b1 = b[c*4+1], b2 = b[c*4+2], b3 = b[c*4+3];
      out[c*4]   = a[0]*b0 + a[4]*b1 + a[8]*b2  + a[12]*b3;
      out[c*4+1] = a[1]*b0 + a[5]*b1 + a[9]*b2  + a[13]*b3;
      out[c*4+2] = a[2]*b0 + a[6]*b1 + a[10]*b2 + a[14]*b3;
      out[c*4+3] = a[3]*b0 + a[7]*b1 + a[11]*b2 + a[15]*b3;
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
    if (Math.hypot(xx, xy, xz) < 1e-5) { xx = 1; xy = 0; xz = 0; }
    const xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    out[0] = xx; out[4] = xy; out[8]  = xz; out[12] = -(xx*ex + xy*ey + xz*ez);
    out[1] = yx; out[5] = yy; out[9]  = yz; out[13] = -(yx*ex + yy*ey + yz*ez);
    out[2] = zx; out[6] = zy; out[10] = zz; out[14] = -(zx*ex + zy*ey + zz*ez);
    out[3] = 0;  out[7] = 0;  out[11] = 0;  out[15] = 1;
    return out;
  }
  function mat4TRS(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);
    _trs[0]  = (cy * cz + syr * sxr * szr) * sx;
    _trs[1]  = (cx * szr) * sx;
    _trs[2]  = (-syr * cz + cy * sxr * szr) * sx;
    _trs[3]  = 0;
    _trs[4]  = (-cy * szr + syr * sxr * cz) * sy;
    _trs[5]  = (cx * cz) * sy;
    _trs[6]  = (syr * szr + cy * sxr * cz) * sy;
    _trs[7]  = 0;
    _trs[8]  = (syr * cx) * sz;
    _trs[9]  = (-sxr) * sz;
    _trs[10] = (cy * cx) * sz;
    _trs[11] = 0;
    _trs[12] = tx;
    _trs[13] = ty;
    _trs[14] = tz;
    _trs[15] = 1;
    return _trs;
  }
  function mat3Normal(out, m) {
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (!det) return out;
    det = 1.0 / det;
    out[0] = b01 * det; out[1] = (-a22*a01 + a02*a21) * det; out[2] = (a12*a01 - a02*a11) * det;
    out[3] = b11 * det; out[4] = (a22*a00 - a02*a20) * det;  out[5] = (-a12*a00 + a02*a10) * det;
    out[6] = b21 * det; out[7] = (-a21*a00 + a01*a20) * det; out[8] = (a11*a00 - a01*a10) * det;
    return out;
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function makeSoupBuilder() {
    const pos = [], norm = [], col = [], uv = [];
    function addBox(cx, cy, cz, w, h, d, rgb) {
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const faces = [
        [[-hw,-hh,hd],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd], [0,0,1]],
        [[hw,-hh,-hd],[-hw,-hh,-hd],[-hw,hh,-hd],[hw,hh,-hd], [0,0,-1]],
        [[-hw,hh,hd],[hw,hh,hd],[hw,hh,-hd],[-hw,hh,-hd], [0,1,0]],
        [[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd], [0,-1,0]],
        [[hw,-hh,hd],[hw,-hh,-hd],[hw,hh,-hd],[hw,hh,hd], [1,0,0]],
        [[-hw,-hh,-hd],[-hw,-hh,hd],[-hw,hh,hd],[-hw,hh,-hd], [-1,0,0]]
      ];
      for (const f of faces) {
        for (const k of [0,1,2,0,2,3]) {
          pos.push(f[k][0] + cx, f[k][1] + cy, f[k][2] + cz);
          norm.push(f[4][0], f[4][1], f[4][2]);
          col.push(rgb[0], rgb[1], rgb[2]);
          uv.push(0.5, 0.5);
        }
      }
    }
    function addCone(cx, cy, cz, rBot, rTop, h, segs, rgb) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const y0 = cy, y1 = cy + h;
        const slopeY = (rBot - rTop) / h;
        const nLen = Math.hypot(1, slopeY) || 1;
        const ny = slopeY / nLen, nr = 1 / nLen;
        const verts = [
          [cx + c0*rBot, y0, cz + s0*rBot, c0*nr, ny, s0*nr],
          [cx + c1*rBot, y0, cz + s1*rBot, c1*nr, ny, s1*nr],
          [cx + c1*rTop, y1, cz + s1*rTop, c1*nr, ny, s1*nr],
          [cx + c0*rTop, y1, cz + s0*rTop, c0*nr, ny, s0*nr]
        ];
        for (const k of [0,1,2,0,2,3]) {
          pos.push(verts[k][0], verts[k][1], verts[k][2]);
          norm.push(verts[k][3], verts[k][4], verts[k][5]);
          col.push(rgb[0], rgb[1], rgb[2]);
          uv.push(0.5, 0.5);
        }
        if (rTop > 0.01) {
          pos.push(cx, y1, cz, cx + c1*rTop, y1, cz + s1*rTop, cx + c0*rTop, y1, cz + s0*rTop);
          for (let q = 0; q < 3; q++) { norm.push(0,1,0); col.push(rgb[0], rgb[1], rgb[2]); uv.push(0.5, 0.5); }
        }
      }
    }
    function addRotatedBox(cx, cy, cz, w, h, d, ry, rgb) {
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const cr = Math.cos(ry), sr = Math.sin(ry);
      function rot(x, z) { return [x * cr + z * sr, -x * sr + z * cr]; }
      const faces = [
        [[-hw,-hh,hd],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd], [0,0,1]],
        [[hw,-hh,-hd],[-hw,-hh,-hd],[-hw,hh,-hd],[hw,hh,-hd], [0,0,-1]],
        [[-hw,hh,hd],[hw,hh,hd],[hw,hh,-hd],[-hw,hh,-hd], [0,1,0]],
        [[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd], [0,-1,0]],
        [[hw,-hh,hd],[hw,-hh,-hd],[hw,hh,-hd],[hw,hh,hd], [1,0,0]],
        [[-hw,-hh,-hd],[-hw,-hh,hd],[-hw,hh,hd],[-hw,hh,-hd], [-1,0,0]]
      ];
      for (const f of faces) {
        const [nx, nz] = rot(f[4][0], f[4][2]);
        for (const k of [0,1,2,0,2,3]) {
          const [px, pz] = rot(f[k][0], f[k][2]);
          pos.push(px + cx, f[k][1] + cy, pz + cz);
          norm.push(nx, f[4][1], nz);
          col.push(rgb[0], rgb[1], rgb[2]);
          uv.push(0.5, 0.5);
        }
      }
    }
    function build() {
      return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: pos.length / 3 };
    }
    return { addBox, addCone, addRotatedBox, build };
  }

  function makeDiscSoup(segs = 32, y = 0, rgb = [255, 255, 255]) {
    const pos = [], norm = [], col = [], uv = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      pos.push(0, y, 0, Math.cos(a1), y, Math.sin(a1), Math.cos(a0), y, Math.sin(a0));
      for (let q = 0; q < 3; q++) { norm.push(0,1,0); col.push(rgb[0], rgb[1], rgb[2]); uv.push(0.5, 0.5); }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function makePitCylinderSoup(segs = 32, depth = 22) {
    const pos = [], norm = [], col = [], uv = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const v = [
        [c0,  0, s0, -c0, 0, -s0, 32, 34, 42],
        [c0, -depth, s0, -c0, 0, -s0, 6, 7, 11],
        [c1, -depth, s1, -c1, 0, -s1, 6, 7, 11],
        [c1,  0, s1, -c1, 0, -s1, 32, 34, 42]
      ];
      for (const k of [0,1,2,0,2,3]) {
        pos.push(v[k][0], v[k][1], v[k][2]);
        norm.push(v[k][3], v[k][4], v[k][5]);
        col.push(v[k][6], v[k][7], v[k][8]);
        uv.push(0.5, 0.5);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function makeExtrudedRing(segs, innerFn, outerFn, h) {
    const pos = [], norm = [], col = [], uv = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const ir0 = innerFn(i, a0), ir1 = innerFn(i + 1, a1);
      const or0 = outerFn(i, a0), or1 = outerFn(i + 1, a1);
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);

      const topVerts = [
        [c0 * ir0, h, s0 * ir0],
        [c1 * ir1, h, s1 * ir1],
        [c1 * or1, h, s1 * or1],
        [c0 * or0, h, s0 * or0]
      ];
      for (const k of [0,1,2,0,2,3]) {
        pos.push(topVerts[k][0], topVerts[k][1], topVerts[k][2]);
        norm.push(0, 1, 0);
        col.push(255, 255, 255);
        uv.push(0.5, 0.5);
      }
      const side = [
        [c0 * or0, 0, s0 * or0, c0, 0, s0],
        [c1 * or1, 0, s1 * or1, c1, 0, s1],
        [c1 * or1, h, s1 * or1, c1, 0, s1],
        [c0 * or0, h, s0 * or0, c0, 0, s0]
      ];
      for (const k of [0,1,2,0,2,3]) {
        pos.push(side[k][0], side[k][1], side[k][2]);
        norm.push(side[k][3], side[k][4], side[k][5]);
        col.push(210, 215, 225);
        uv.push(0.5, 0.5);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Uint8Array(col), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function makeRimRingSoup(segs = 36, innerR = 0.98, outerR = 1.15, h = 0.08) {
    return makeExtrudedRing(segs, () => innerR, () => outerR, h);
  }

  function makeDoubleRingSoup() {
    const b = makeSoupBuilder();
    const r1 = makeExtrudedRing(36, () => 0.97, () => 1.10, 0.08);
    const r2 = makeExtrudedRing(36, () => 1.19, () => 1.29, 0.06);
    const pos = new Float32Array(r1.pos.length + r2.pos.length);
    const norm = new Float32Array(r1.norm.length + r2.norm.length);
    const col = new Uint8Array(r1.col.length + r2.col.length);
    const uv = new Float32Array(r1.uv.length + r2.uv.length);
    pos.set(r1.pos); pos.set(r2.pos, r1.pos.length);
    norm.set(r1.norm); norm.set(r2.norm, r1.norm.length);
    col.set(r1.col); col.set(r2.col, r1.col.length);
    uv.set(r1.uv); uv.set(r2.uv, r1.uv.length);
    void b;
    return { pos, norm, col, uv, count: r1.count + r2.count };
  }

  function makeStarRingSoup(points = 8) {
    return makeExtrudedRing(
      points * 2,
      () => 0.99,
      (idx) => (idx % 2 === 0 ? 1.44 : 1.07),
      0.11
    );
  }

  function makePolygonRingSoup(sides = 6) {
    // Inscribed radius >= 0.99 for hexagon -> vertex radius = 1.145
    return makeExtrudedRing(sides, () => 1.14, () => 1.38, 0.12);
  }

  function makeGearRingSoup(cogs = 12) {
    const b = makeSoupBuilder();
    const base = makeExtrudedRing(cogs * 2, () => 0.98, () => 1.15, 0.10);
    for (let i = 0; i < cogs; i++) {
      const a = (i / cogs) * Math.PI * 2;
      b.addRotatedBox(Math.cos(a) * 1.24, 0.06, Math.sin(a) * 1.24, 0.22, 0.12, 0.24, -a, [245, 245, 250]);
    }
    const teeth = b.build();
    const pos = new Float32Array(base.pos.length + teeth.pos.length);
    const norm = new Float32Array(base.norm.length + teeth.norm.length);
    const col = new Uint8Array(base.col.length + teeth.col.length);
    const uv = new Float32Array(base.uv.length + teeth.uv.length);
    pos.set(base.pos); pos.set(teeth.pos, base.pos.length);
    norm.set(base.norm); norm.set(teeth.norm, base.norm.length);
    col.set(base.col); col.set(teeth.col, base.col.length);
    uv.set(base.uv); uv.set(teeth.uv, base.uv.length);
    return { pos, norm, col, uv, count: base.count + teeth.count };
  }

  function makeCrownRingSoup(gems = 8) {
    const b = makeSoupBuilder();
    const base = makeExtrudedRing(32, () => 0.98, () => 1.17, 0.10);
    for (let i = 0; i < gems; i++) {
      const a = (i / gems) * Math.PI * 2;
      const gx = Math.cos(a) * 1.08;
      const gz = Math.sin(a) * 1.08;
      b.addCone(gx, 0.08, gz, 0.14, 0.02, 0.34, 4, [255, 215, 70]);
      b.addBox(gx, 0.22, gz, 0.11, 0.12, 0.11, [80, 230, 255]);
    }
    const sp = b.build();
    const pos = new Float32Array(base.pos.length + sp.pos.length);
    const norm = new Float32Array(base.norm.length + sp.norm.length);
    const col = new Uint8Array(base.col.length + sp.col.length);
    const uv = new Float32Array(base.uv.length + sp.uv.length);
    pos.set(base.pos); pos.set(sp.pos, base.pos.length);
    norm.set(base.norm); norm.set(sp.norm, base.norm.length);
    col.set(base.col); col.set(sp.col, base.col.length);
    uv.set(base.uv); uv.set(sp.uv, base.uv.length);
    return { pos, norm, col, uv, count: base.count + sp.count };
  }

  function makeTeethRingSoup(teethCount = 12) {
    const b = makeSoupBuilder();
    for (let i = 0; i < teethCount; i++) {
      const a = (i / teethCount) * Math.PI * 2;
      b.addCone(Math.cos(a) * 0.98, 0.02, Math.sin(a) * 0.98, 0.14, 0.01, 0.26, 4, [255, 252, 245]);
    }
    return b.build();
  }

  function create(container) {
    const gameId = 'hole-io';

    let saveData = {
      totalSwallows: 0,
      wins: 0,
      losses: 0,
      stage: 1,
      lastRank: 0,
      highScore: 0,
      maxRadius: 1.18,
      maxLevel: 1,
      skin: 'classic_cyan',
      ownedSkins: ['classic_cyan'],
      discountedSkins: {},
      muted: false
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          const owned = Array.isArray(p.ownedSkins) ? p.ownedSkins.filter(id => SKINS.some(s => s.id === id)) : ['classic_cyan'];
          if (!owned.includes('classic_cyan')) owned.unshift('classic_cyan');
          saveData = {
            totalSwallows: Number(p.totalSwallows) || 0,
            wins: Number(p.wins) || 0,
            losses: Number(p.losses) || 0,
            stage: Math.max(1, Number(p.stage) || 1),
            lastRank: Math.max(0, Number(p.lastRank) || 0),
            highScore: Math.max(0, Number(p.highScore) || 0),
            maxRadius: Math.max(1.18, Number(p.maxRadius) || 1.18),
            maxLevel: Math.max(1, Number(p.maxLevel) || 1),
            skin: owned.includes(p.skin) ? p.skin : 'classic_cyan',
            ownedSkins: owned,
            discountedSkins: (p.discountedSkins && typeof p.discountedSkins === 'object') ? p.discountedSkins : {},
            muted: Boolean(p.muted)
          };
        }
      }
    } catch (_) {}

    function persistSave() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getStoredCoins() {
      if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
        return window.StorageModule.getGameProgress(gameId).coins || 0;
      }
      return 0;
    }

    function getStoredHighScore() {
      const smHigh = (window.StorageModule && typeof window.StorageModule.getHighScore === 'function')
        ? (window.StorageModule.getHighScore(gameId) || 0)
        : 0;
      return Math.max(saveData.highScore || 0, smHigh);
    }

    function earnStoredCoins(amount) {
      if (amount <= 0) return getStoredCoins();
      if (window.StorageModule && typeof window.StorageModule.addGameCoins === 'function') {
        return window.StorageModule.addGameCoins(gameId, amount).coins;
      }
      return 0;
    }

    function spendStoredCoins(cost) {
      if (window.StorageModule && typeof window.StorageModule.spendGameCoins === 'function') {
        return window.StorageModule.spendGameCoins(gameId, cost);
      }
      return { ok: false, progress: { coins: 0 } };
    }

    function currentCityStyle() {
      return CITY_STYLES[(saveData.stage - 1) % CITY_STYLES.length];
    }

    // Dynamic Web Audio API Synthesizer
    let audioCtx = null;
    function unlockAudio() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    }
    let lastPopTime = 0;
    let rapidCombo = 0;
    function playSfx(kind, tier = 1) {
      if (saveData.muted || !audioCtx) return;
      const t = audioCtx.currentTime;
      try {
        if (kind === 'swallow') {
          if (t - lastPopTime < 0.35) rapidCombo = Math.min(12, rapidCombo + 1);
          else rapidCombo = 0;
          lastPopTime = t;
          if (tier <= 1) {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'sine';
            const f = 440 * Math.pow(1.06, rapidCombo);
            osc.frequency.setValueAtTime(f, t);
            osc.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.06);
            g.gain.setValueAtTime(0.10, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.09);
          } else if (tier <= 3) {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(240, t);
            osc.frequency.exponentialRampToValueAtTime(95, t + 0.14);
            g.gain.setValueAtTime(0.15, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.16);
          } else {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(135, t);
            osc.frequency.exponentialRampToValueAtTime(42, t + 0.34);
            g.gain.setValueAtTime(0.18, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + 0.37);
          }
        } else if (kind === 'sizeup') {
          [392, 523.25, 659.25, 784].forEach((f, idx) => {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'triangle';
            const st = t + idx * 0.05;
            osc.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.11, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(st); osc.stop(st + 0.19);
          });
        } else if (kind === 'devour') {
          [261.6, 392, 523.25].forEach((f, idx) => {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'sine';
            const st = t + idx * 0.06;
            osc.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.15, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(st); osc.stop(st + 0.23);
          });
        } else if (kind === 'coin') {
          [784, 1046.5].forEach((f, idx) => {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'sine';
            const st = t + idx * 0.06;
            osc.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.12, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(st); osc.stop(st + 0.17);
          });
        } else if (kind === 'tick') {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(980, t);
          g.gain.setValueAtTime(0.07, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
          osc.connect(g); g.connect(audioCtx.destination);
          osc.start(t); osc.stop(t + 0.06);
        } else if (kind === 'end') {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'triangle';
            const st = t + idx * 0.08;
            osc.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.13, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
            osc.connect(g); g.connect(audioCtx.destination);
            osc.start(st); osc.stop(st + 0.29);
          });
        }
      } catch (_) {}
    }

    container.innerHTML = `
      <div class="active-game-container hole-io-container">
        <div class="game-hud-bar" style="background:linear-gradient(90deg,#122117,#1e2a1d);color:#f8fafc;border-bottom:2px solid rgba(249,115,22,0.45);">
          <div class="hud-item"><span class="hud-label" style="color:#a7f3d0;">STAGE</span><span class="hud-val" style="color:#fb923c;" id="hio-stage">Stage ${saveData.stage}</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#a7f3d0;">TIME</span><span class="hud-val" style="color:#fbbf24;" id="hio-timer">0:50</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#a7f3d0;">RANK</span><span class="hud-val" style="color:#4ade80;" id="hio-rank">#1</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#a7f3d0;">SIZE</span><span class="hud-val" style="color:#34d399;" id="hio-lvl">LV 1</span></div>
          <div class="hud-item"><span class="hud-label" style="color:#a7f3d0;">COINS</span><span class="hud-val" style="color:#fbbf24;" id="hio-coins">🪙 ${getStoredCoins()}</span></div>
          <div class="hud-item" style="gap:4px;">
            <button class="hud-restart-btn" style="color:#fb923c;background:rgba(249,115,22,0.14);border-color:rgba(249,115,22,0.42);" id="hio-lobby-btn" title="اختيار الأشكال">🎨 الأشكال</button>
            <button class="hud-restart-btn" style="color:#f8fafc;background:rgba(34,197,94,0.16);border-color:rgba(34,197,94,0.35);" id="hio-mute-btn" title="Toggle Audio">${saveData.muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" style="color:#f8fafc;background:rgba(34,197,94,0.16);border-color:rgba(34,197,94,0.35);" id="hio-restart-btn" title="Restart Stage">↻ جديد</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="hio-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#hio-viewport');
    const stageEl = container.querySelector('#hio-stage');
    const timerEl = container.querySelector('#hio-timer');
    const rankEl = container.querySelector('#hio-rank');
    const lvlEl = container.querySelector('#hio-lvl');
    const coinsEl = container.querySelector('#hio-coins');
    const lobbyBtn = container.querySelector('#hio-lobby-btn');
    const muteBtn = container.querySelector('#hio-mute-btn');
    const restartBtn = container.querySelector('#hio-restart-btn');

    let W = 720;
    let H = 450;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const stack = document.createElement('div');
    stack.style.cssText = 'position:relative; width:100%; height:100%; touch-action:none;';
    viewport.appendChild(stack);

    const glCanvas = document.createElement('canvas');
    glCanvas.className = 'engine-canvas hole-canvas';
    glCanvas.style.cssText = 'width:100%; height:100%; display:block; border-radius:10px; cursor:crosshair; touch-action:none;';
    stack.appendChild(glCanvas);

    const hudCanvas = document.createElement('canvas');
    hudCanvas.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; pointer-events:none; border-radius:10px;';
    stack.appendChild(hudCanvas);
    const hctx = hudCanvas.getContext('2d');

    function syncCanvasSize() {
      const rect = viewport.getBoundingClientRect();
      const nw = Math.max(240, Math.round(rect.width || viewport.clientWidth || 720));
      const nh = Math.max(200, Math.round(rect.height || viewport.clientHeight || 450));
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

    const gl = glCanvas.getContext('webgl', { antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' }) ||
               glCanvas.getContext('experimental-webgl', { antialias: true, stencil: true, alpha: false });
    if (!gl) {
      viewport.innerHTML = `<div style="padding:2rem;text-align:center;color:#ef4444;"><h3>WebGL Not Available</h3></div>`;
      return { handleKey: () => {}, destroy: () => {} };
    }

    function compileShader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('HIO Shader:', gl.getShaderInfoLog(s));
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

    const FS = `
      precision mediump float;
      varying vec3 vNorm;
      varying vec3 vCol;
      varying vec2 vUv;
      varying vec3 vWorld;
      uniform sampler2D uTex;
      uniform int uUseTex;
      uniform vec3 uTint;
      uniform float uEmissive;
      uniform float uClipBelow;
      void main() {
        if (uClipBelow < 0.5 && vWorld.y < -0.35) discard;
        vec3 N = normalize(vNorm);
        vec3 L = normalize(vec3(0.48, 0.86, 0.50));
        float diff = max(dot(N, L), 0.0);
        float hemi = N.y * 0.5 + 0.5;
        vec3 amb = mix(vec3(0.32, 0.36, 0.44), vec3(0.64, 0.68, 0.74), hemi);
        vec3 albedo = (uUseTex == 1) ? texture2D(uTex, vUv).rgb : vCol;
        vec3 base = max(albedo * uTint, vec3(0.0));
        vec3 col = base * (amb + vec3(0.75, 0.72, 0.68) * diff + vec3(uEmissive));
        float pitDark = clamp((-vWorld.y) / 6.0, 0.0, 1.0);
        col = mix(col, vec3(0.03, 0.04, 0.07), pitDark * 0.85);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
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
      uEmissive: gl.getUniformLocation(prog, 'uEmissive'),
      uClipBelow: gl.getUniformLocation(prog, 'uClipBelow')
    };

    const gpuMeshes = {};
    const allBuffers = [];
    const allTextures = [];

    function uploadSoup(name, soup, texKey = null) {
      const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, soup.pos, gl.STATIC_DRAW);
      const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, soup.norm, gl.STATIC_DRAW);
      const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, soup.col, gl.STATIC_DRAW);
      const ub = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.bufferData(gl.ARRAY_BUFFER, soup.uv, gl.STATIC_DRAW);
      allBuffers.push(pb, nb, cb, ub);
      gpuMeshes[name] = { pb, nb, cb, ub, count: soup.count, texKey };
    }

    // Core Hole & Varied Skin Rim Shapes
    uploadSoup('disc', makeDiscSoup(30, 0, [255, 255, 255]));
    uploadSoup('pit_wall', makePitCylinderSoup(30, 22));
    uploadSoup('rim_ring', makeRimRingSoup(36, 0.96, 1.15, 0.08));
    uploadSoup('rim_double', makeDoubleRingSoup());
    uploadSoup('rim_star', makeStarRingSoup(8));
    uploadSoup('rim_hex', makePolygonRingSoup(6));
    uploadSoup('rim_gear', makeGearRingSoup(12));
    uploadSoup('rim_crown', makeCrownRingSoup(8));
    uploadSoup('teeth_ring', makeTeethRingSoup(12));
    uploadSoup('box', (() => { const b = makeSoupBuilder(); b.addBox(0, 0.5, 0, 1, 1, 1, [255, 255, 255]); return b.build(); })());
    uploadSoup('ground_quad', (() => { const b = makeSoupBuilder(); b.addBox(0, -0.05, 0, 1, 0.1, 1, [255, 255, 255]); return b.build(); })());

    // Detailed City Props & Vehicles
    uploadSoup('cone', (() => { const b = makeSoupBuilder(); b.addBox(0,0.06,0,0.55,0.12,0.55,[255,115,22]); b.addCone(0,0.12,0,0.22,0.05,0.75,8,[249,115,22]); b.addCone(0,0.36,0,0.16,0.11,0.22,8,[255,255,255]); return b.build(); })());
    uploadSoup('person', (() => { const b = makeSoupBuilder(); b.addBox(-0.08,0.25,0,0.12,0.5,0.14,[51,65,85]); b.addBox(0.08,0.25,0,0.12,0.5,0.14,[51,65,85]); b.addBox(0,0.72,0,0.34,0.48,0.20,[255,255,255]); b.addBox(0,1.12,0,0.26,0.26,0.26,[253,213,177]); return b.build(); })());
    uploadSoup('hydrant', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.24,0.22,0.72,8,[239,68,68]); b.addCone(0,0.72,0,0.27,0.14,0.2,8,[220,38,38]); b.addBox(0,0.5,0,0.62,0.16,0.16,[226,232,240]); return b.build(); })());
    uploadSoup('trashbin', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.28,0.34,0.85,8,[34,197,94]); b.addCone(0,0.85,0,0.36,0.30,0.12,8,[22,163,74]); return b.build(); })());
    uploadSoup('mailbox', (() => { const b = makeSoupBuilder(); b.addBox(0,0.35,0,0.16,0.7,0.16,[71,85,105]); b.addBox(0,0.86,0,0.44,0.42,0.56,[37,99,235]); b.addBox(0,0.92,0.29,0.28,0.06,0.04,[248,250,252]); return b.build(); })());
    uploadSoup('flowerbed', (() => { const b = makeSoupBuilder(); b.addBox(0,0.18,0,1.1,0.36,0.72,[146,64,14]); b.addBox(0,0.40,0,0.96,0.16,0.58,[34,197,94]); b.addBox(-0.26,0.52,0,0.20,0.20,0.20,[244,63,94]); b.addBox(0.05,0.54,0.08,0.20,0.22,0.20,[250,204,21]); b.addBox(0.30,0.52,-0.06,0.20,0.18,0.20,[168,85,247]); return b.build(); })());
    uploadSoup('lamp', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.12,0.08,2.7,6,[71,85,105]); b.addBox(0.28,2.68,0,0.65,0.12,0.18,[100,116,139]); b.addBox(0.48,2.56,0,0.26,0.10,0.16,[254,240,138]); return b.build(); })());
    uploadSoup('trafficlight', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.14,0.10,3.1,6,[51,65,85]); b.addBox(0,2.75,0,0.36,0.85,0.36,[30,41,59]); b.addBox(0,3.02,0.19,0.16,0.16,0.06,[239,68,68]); b.addBox(0,2.76,0.19,0.16,0.16,0.06,[250,204,21]); b.addBox(0,2.50,0.19,0.16,0.16,0.06,[34,197,94]); return b.build(); })());
    uploadSoup('bench', (() => { const b = makeSoupBuilder(); b.addBox(0,0.38,0,1.4,0.12,0.55,[180,83,9]); b.addBox(0,0.72,-0.22,1.4,0.45,0.1,[146,64,14]); b.addBox(-0.55,0.18,0,0.12,0.36,0.5,[51,65,85]); b.addBox(0.55,0.18,0,0.12,0.36,0.5,[51,65,85]); return b.build(); })());
    uploadSoup('bush', (() => { const b = makeSoupBuilder(); b.addBox(0,0.38,0,0.95,0.75,0.95,[34,197,94]); b.addBox(0.25,0.6,0.2,0.65,0.65,0.65,[74,222,128]); return b.build(); })());
    uploadSoup('rock', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.65,0.42,0.55,6,[148,163,184]); b.addBox(0.2,0.25,0.1,0.55,0.45,0.5,[100,116,139]); return b.build(); })());
    uploadSoup('tree_pine', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.25,0.20,1.2,6,[120,53,15]); b.addCone(0,1.0,0,1.15,0.08,1.5,7,[22,163,74]); b.addCone(0,1.9,0,0.88,0.05,1.4,7,[34,197,94]); b.addCone(0,2.7,0,0.58,0.02,1.1,7,[74,222,128]); return b.build(); })());
    uploadSoup('tree_oak', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.28,0.22,1.4,6,[120,53,15]); b.addBox(0,2.1,0,1.75,1.45,1.75,[34,197,94]); b.addBox(0.3,2.5,-0.2,1.25,1.15,1.25,[74,222,128]); return b.build(); })());
    uploadSoup('palm_tree', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,0.24,0.16,2.8,6,[146,64,14]); b.addBox(0.8,2.8,0,1.6,0.22,0.5,[34,197,94]); b.addBox(-0.8,2.7,0,1.6,0.22,0.5,[22,163,74]); b.addBox(0,2.8,0.8,0.5,0.22,1.6,[74,222,128]); b.addBox(0,2.7,-0.8,0.5,0.22,1.6,[34,197,94]); return b.build(); })());
    uploadSoup('car', (() => { const b = makeSoupBuilder(); b.addBox(0,0.42,0,1.35,0.52,2.45,[255,255,255]); b.addBox(0,0.88,-0.1,1.15,0.44,1.30,[224,242,254]); b.addBox(-0.68,0.22,0.75,0.16,0.44,0.44,[30,41,59]); b.addBox(0.68,0.22,0.75,0.16,0.44,0.44,[30,41,59]); b.addBox(-0.68,0.22,-0.75,0.16,0.44,0.44,[30,41,59]); b.addBox(0.68,0.22,-0.75,0.16,0.44,0.44,[30,41,59]); return b.build(); })());
    uploadSoup('taxi', (() => { const b = makeSoupBuilder(); b.addBox(0,0.42,0,1.35,0.52,2.45,[250,204,21]); b.addBox(0,0.88,-0.1,1.15,0.44,1.30,[224,242,254]); b.addBox(0,1.18,-0.1,0.48,0.16,0.22,[248,250,252]); b.addBox(-0.68,0.22,0.75,0.16,0.44,0.44,[30,41,59]); b.addBox(0.68,0.22,0.75,0.16,0.44,0.44,[30,41,59]); b.addBox(-0.68,0.22,-0.75,0.16,0.44,0.44,[30,41,59]); b.addBox(0.68,0.22,-0.75,0.16,0.44,0.44,[30,41,59]); return b.build(); })());
    uploadSoup('truck', (() => { const b = makeSoupBuilder(); b.addBox(0,0.55,1.0,1.5,0.9,1.2,[239,68,68]); b.addBox(0,0.85,1.15,1.36,0.42,0.6,[186,230,253]); b.addBox(0,1.0,-0.75,1.65,1.45,2.5,[248,250,252]); b.addBox(-0.78,0.28,1.1,0.18,0.55,0.55,[30,41,59]); b.addBox(0.78,0.28,1.1,0.18,0.55,0.55,[30,41,59]); b.addBox(-0.78,0.28,-1.2,0.18,0.55,0.55,[30,41,59]); b.addBox(0.78,0.28,-1.2,0.18,0.55,0.55,[30,41,59]); return b.build(); })());
    uploadSoup('bus', (() => { const b = makeSoupBuilder(); b.addBox(0,0.95,0,1.55,1.45,4.2,[250,204,21]); b.addBox(0,1.2,0,1.60,0.55,3.5,[186,230,253]); b.addBox(-0.78,0.3,1.3,0.18,0.58,0.58,[30,41,59]); b.addBox(0.78,0.3,1.3,0.18,0.58,0.58,[30,41,59]); b.addBox(-0.78,0.3,-1.3,0.18,0.58,0.58,[30,41,59]); b.addBox(0.78,0.3,-1.3,0.18,0.58,0.58,[30,41,59]); return b.build(); })());
    uploadSoup('container', (() => { const b = makeSoupBuilder(); b.addBox(0,0.8,0,1.9,1.6,3.4,[249,115,22]); b.addBox(0,1.65,0,1.8,0.12,3.2,[234,88,12]); return b.build(); })());
    uploadSoup('cafe', (() => { const b = makeSoupBuilder(); b.addBox(0,1.2,0,3.2,2.4,2.8,[254,243,199]); b.addBox(0,2.5,0,3.4,0.3,3.0,[180,83,9]); b.addBox(0,1.6,1.65,3.1,0.45,0.95,[239,68,68]); b.addBox(-0.75,0.75,1.42,1.1,1.0,0.1,[186,230,253]); b.addBox(0.75,0.75,1.42,0.9,1.4,0.1,[120,53,15]); return b.build(); })());
    uploadSoup('fountain', (() => { const b = makeSoupBuilder(); b.addCone(0,0,0,2.6,2.8,0.55,12,[226,232,240]); b.addCone(0,0.42,0,2.35,2.35,0.16,12,[56,189,248]); b.addCone(0,0.45,0,0.55,0.35,1.3,8,[203,213,225]); b.addCone(0,1.6,0,1.0,1.1,0.22,10,[56,189,248]); return b.build(); })());
    uploadSoup('billboard', (() => { const b = makeSoupBuilder(); b.addCone(-0.9,0,0,0.18,0.16,2.6,6,[71,85,105]); b.addCone(0.9,0,0,0.18,0.16,2.6,6,[71,85,105]); b.addBox(0,2.95,0,3.4,1.6,0.24,[30,41,59]); b.addBox(0,2.95,0.14,3.1,1.3,0.06,[56,189,248]); return b.build(); })());

    // Upload compiled Kenney 3D Buildings & Colormaps (assets/models/hole-models.js)
    const modelPack = window.HOLE_MODELS || { textures: {}, meshes: {} };
    const meshMeta = {};
    const packTextures = {};
    for (const key of ['ind', 'mod']) {
      const tex = gl.createTexture();
      allTextures.push(tex);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      if (modelPack.textures && modelPack.textures[key]) {
        const img = new Image();
        img.onload = () => {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        };
        img.src = modelPack.textures[key];
      }
      packTextures[key] = tex;
    }
    for (const [name, raw] of Object.entries(modelPack.meshes || {})) {
      const pBytes = b64ToBytes(raw.p);
      const nBytes = b64ToBytes(raw.n);
      const uBytes = b64ToBytes(raw.u);
      const col = new Uint8Array(raw.c * 3);
      col.fill(255);
      uploadSoup('k_' + name, {
        pos: new Float32Array(pBytes.buffer),
        norm: new Float32Array(nBytes.buffer),
        col,
        uv: new Float32Array(uBytes.buffer),
        count: raw.c
      }, raw.tex || 'mod');
      meshMeta['k_' + name] = { w: raw.w, h: raw.h, d: raw.d };
    }

    const viewMat = mat4Create();
    const projMat = mat4Create();
    const viewProjMat = mat4Create();
    const normalMat3 = new Float32Array(9);

    let state = 'lobby'; // 'lobby' | 'playing' | 'eaten' | 'ended'
    let timeLeft = STAGE_DURATION;
    let lastSecondTick = STAGE_DURATION;
    let shakeTimer = 0;
    let respawnCheckTimer = 0;
    let animId = null;
    let lastTime = performance.now();
    let camX = 0, camY = 30, camZ = 22;

    let holes = [];
    let player = null;
    let props = [];
    let roads = [];
    let parks = [];
    let plazas = [];
    let floatTexts = [];
    let ripples = [];
    let isModalOpen = false;
    let seedCounter = 1;

    const inputState = {
      keys: { w: false, a: false, s: false, d: false, up: false, down: false, left: false, right: false },
      mouseDown: false,
      mouseActive: false,
      mouseNX: 0,
      mouseNY: 0,
      joyActive: false,
      joyId: null,
      joyOriginX: 0,
      joyOriginY: 0,
      joyCurX: 0,
      joyCurY: 0
    };
    const nativeHeldKeys = new Set();
    const virtualKeyTimers = {};

    function resetInputs() {
      Object.keys(inputState.keys).forEach(k => { inputState.keys[k] = false; });
      inputState.mouseDown = false;
      inputState.mouseActive = false;
      inputState.mouseNX = 0;
      inputState.mouseNY = 0;
      inputState.joyActive = false;
      inputState.joyId = null;
      nativeHeldKeys.clear();
      Object.keys(virtualKeyTimers).forEach(k => {
        clearTimeout(virtualKeyTimers[k]);
        delete virtualKeyTimers[k];
      });
      if (player) { player.vx = 0; player.vz = 0; }
    }

    function radiusFromScore(sc) {
      return 1.18 + Math.pow(Math.max(0, sc), 0.45) * 0.27;
    }
    function levelFromRadius(r) {
      return 1 + Math.floor(Math.max(0, r - 1.18) / 0.85);
    }

    const roadPositions = [-84, -42, 0, 42, 84];
    const blockCenters = [-105, -63, -21, 21, 63, 105];
    const carColors = [[0.94,0.26,0.26],[0.22,0.52,0.96],[0.98,0.78,0.14],[0.96,0.96,0.98],[0.14,0.76,0.52],[0.66,0.34,0.96]];

    const PROC_BOX_DIMS = {
      car: { w: 1.38, d: 2.48 },
      taxi: { w: 1.38, d: 2.48 },
      truck: { w: 1.68, d: 3.72 },
      bus: { w: 1.64, d: 4.24 },
      container: { w: 1.94, d: 3.44 },
      cafe: { w: 3.42, d: 3.04 },
      billboard: { w: 3.44, d: 0.90 }
    };

    function addProp(spec) {
      const sc = spec.scale || 1;
      const boxInfo = meshMeta[spec.kind] || PROC_BOX_DIMS[spec.kind] || null;
      const hw = boxInfo ? Math.max(boxInfo.w * 0.5 * sc, 0.35) : 0;
      const hd = boxInfo ? Math.max(boxInfo.d * 0.5 * sc, 0.35) : 0;
      const boundR = boxInfo ? Math.hypot(hw, hd) : spec.radius;
      props.push({
        kind: spec.kind,
        x: spec.x, y: 0, z: spec.z,
        rx: 0, ry: spec.ry || 0, rz: 0,
        vx: 0, vy: 0, vz: 0, arx: 0, arz: 0,
        scale: sc,
        hw, hd, boundR,
        isBox: Boolean(boxInfo),
        spawnScale: spec.animateIn ? 0.1 : 1.0,
        tint: spec.tint || [1, 1, 1],
        radius: spec.radius,
        height: spec.height,
        tier: spec.tier,
        pts: spec.pts,
        falling: false,
        swallowHole: null,
        dyn: spec.dyn || null
      });
    }

    function createSidewalkOrParkProp(cx, cz, cityId, randVal, idxSeed) {
      const offX = (Math.sin(idxSeed * 19.3) * 0.5) * 26;
      const offZ = (Math.cos(idxSeed * 31.7) * 0.5) * 26;
      const px = cx + offX;
      const pz = cz + offZ;
      if (randVal < 0.28) {
        return { kind: 'person', x: px, z: pz, ry: randVal * 6.28, scale: 1, tint: carColors[idxSeed % carColors.length], radius: 0.45, height: 1.3, tier: 1, pts: 1, dyn: { type: 'walk', phase: randVal * 6, ox: px, oz: pz, angle: randVal * 6.28 } };
      } else if (randVal < 0.43) {
        return { kind: 'cone', x: px, z: pz, radius: 0.42, height: 0.9, tier: 1, pts: 1 };
      } else if (randVal < 0.56) {
        return { kind: 'hydrant', x: px, z: pz, radius: 0.48, height: 0.95, tier: 1, pts: 2 };
      } else if (randVal < 0.69) {
        return { kind: 'trashbin', x: px, z: pz, radius: 0.50, height: 1.0, tier: 1, pts: 2 };
      } else if (randVal < 0.81) {
        return { kind: 'mailbox', x: px, z: pz, radius: 0.46, height: 1.1, tier: 1, pts: 2 };
      } else if (randVal < 0.92) {
        return { kind: 'flowerbed', x: px, z: pz, radius: 0.62, height: 0.7, tier: 1, pts: 3 };
      }
      return { kind: cityId === 'verdant' ? 'trafficlight' : 'lamp', x: px, z: pz, radius: 0.72, height: 2.9, tier: 2, pts: 4 };
    }

    function buildWorld() {
      const city = currentCityStyle();
      props = [];
      roads = [];
      parks = [];
      plazas = [];
      floatTexts = [];
      ripples = [];
      seedCounter = 1;

      function rand(s) {
        const x = Math.sin(s * 127.1 + 31.7) * 43758.5453;
        return x - Math.floor(x);
      }

      for (const rPos of roadPositions) {
        roads.push({ axis: 'x', pos: rPos, width: 10 });
        roads.push({ axis: 'z', pos: rPos, width: 10 });
      }

      // Dynamic vehicles across all 5x5 avenues (cars, taxis, trucks, buses)
      for (let idx = 0; idx < roadPositions.length; idx++) {
        const rp = roadPositions[idx];
        for (let k = -4; k <= 4; k++) {
          const vMod = Math.abs(k + idx) % 4;
          const vKind = vMod === 0 ? 'car' : vMod === 1 ? 'taxi' : vMod === 2 ? 'truck' : 'bus';
          const dirX = (k % 2 === 0) ? 1 : -1;
          addProp({
            kind: vKind,
            x: k * 25 + idx * 4,
            z: rp + dirX * 2.4,
            ry: dirX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
            scale: 1,
            tint: vKind === 'car' ? carColors[(idx + k + 12) % carColors.length] : [1, 1, 1],
            radius: vKind === 'bus' ? 2.15 : vKind === 'truck' ? 1.85 : 1.35,
            height: vKind === 'bus' ? 2.1 : 1.5,
            tier: vKind === 'bus' || vKind === 'truck' ? 3 : 2,
            pts: vKind === 'bus' ? 14 : vKind === 'truck' ? 10 : 6,
            dyn: { type: 'roadX', speed: (vKind === 'bus' ? 6.8 : 9.6) * dirX, bound: WORLD_HALF - 8 }
          });

          const dirZ = (k % 2 === 0) ? -1 : 1;
          addProp({
            kind: vKind,
            x: rp + dirZ * 2.4,
            z: k * 24 - idx * 3,
            ry: dirZ > 0 ? 0 : Math.PI,
            scale: 1,
            tint: vKind === 'car' ? carColors[(idx + k + 15) % carColors.length] : [1, 1, 1],
            radius: vKind === 'bus' ? 2.15 : vKind === 'truck' ? 1.85 : 1.35,
            height: vKind === 'bus' ? 2.1 : 1.5,
            tier: vKind === 'bus' || vKind === 'truck' ? 3 : 2,
            pts: vKind === 'bus' ? 14 : vKind === 'truck' ? 10 : 6,
            dyn: { type: 'roadZ', speed: (vKind === 'bus' ? 6.8 : 9.2) * dirZ, bound: WORLD_HALF - 8 }
          });
        }
      }

      // Traffic lights at key intersections
      for (let ix = 1; ix <= 3; ix++) {
        for (let iz = 1; iz <= 3; iz++) {
          addProp({ kind: 'trafficlight', x: roadPositions[ix] + 5.8, z: roadPositions[iz] + 5.8, radius: 0.72, height: 3.1, tier: 2, pts: 5 });
        }
      }

      // 6x6 Detailed City Blocks matching rotating City Style
      for (let bx = 0; bx < blockCenters.length; bx++) {
        for (let bz = 0; bz < blockCenters.length; bz++) {
          const cx = blockCenters[bx], cz = blockCenters[bz];
          const isPark = ((bx + bz) % 5 === 1) || (bx === 2 && bz === 2);
          const isPlaza = ((bx === 3 && bz === 3) || (bx === 2 && bz === 3) || (bx === 3 && bz === 2));

          // Dense Sidewalk Details around every block perimeter
          for (let p = 0; p < 10; p++) {
            seedCounter++;
            const edge = p % 4;
            const tOff = -14.5 + rand(seedCounter) * 29;
            const px = edge < 2 ? cx + tOff : cx + (edge === 2 ? -15.8 : 15.8);
            const pz = edge < 2 ? cz + (edge === 0 ? -15.8 : 15.8) : cz + tOff;
            const r = rand(seedCounter + 77);
            if (r < 0.28) addProp({ kind: 'person', x: px, z: pz, ry: rand(seedCounter + 9) * 6.28, tint: carColors[p % carColors.length], radius: 0.45, height: 1.3, tier: 1, pts: 1, dyn: { type: 'walk', phase: rand(seedCounter) * 6, ox: px, oz: pz, angle: rand(seedCounter) * 6.28 } });
            else if (r < 0.44) addProp({ kind: 'cone', x: px, z: pz, radius: 0.42, height: 0.9, tier: 1, pts: 1 });
            else if (r < 0.58) addProp({ kind: 'hydrant', x: px, z: pz, radius: 0.48, height: 0.95, tier: 1, pts: 2 });
            else if (r < 0.72) addProp({ kind: 'trashbin', x: px, z: pz, radius: 0.50, height: 1.0, tier: 1, pts: 2 });
            else if (r < 0.84) addProp({ kind: 'mailbox', x: px, z: pz, radius: 0.46, height: 1.1, tier: 1, pts: 2 });
            else if (r < 0.93) addProp({ kind: 'flowerbed', x: px, z: pz, radius: 0.62, height: 0.7, tier: 1, pts: 3 });
            else addProp({ kind: 'lamp', x: px, z: pz, radius: 0.72, height: 2.8, tier: 2, pts: 4 });
          }

          if (isPark) {
            parks.push({ cx, cz, w: 30, d: 30 });
            for (let t = 0; t < 16; t++) {
              seedCounter++;
              const tx = cx - 12 + rand(seedCounter + 3) * 24;
              const tz = cz - 12 + rand(seedCounter + 5) * 24;
              const pick = rand(seedCounter + 11);
              if (pick < 0.24) addProp({ kind: 'bush', x: tx, z: tz, radius: 0.75, height: 1.0, tier: 1, pts: 3 });
              else if (pick < 0.38) addProp({ kind: 'flowerbed', x: tx, z: tz, radius: 0.62, height: 0.7, tier: 1, pts: 3 });
              else if (pick < 0.52) addProp({ kind: 'bench', x: tx, z: tz, ry: rand(seedCounter) * 3.14, radius: 0.85, height: 0.9, tier: 2, pts: 4 });
              else if (pick < 0.66) addProp({ kind: 'rock', x: tx, z: tz, radius: 0.70, height: 0.8, tier: 1, pts: 3 });
              else if (pick < 0.84) addProp({ kind: city.id === 'harbor' ? 'palm_tree' : 'tree_pine', x: tx, z: tz, scale: 1.1, radius: 1.32, height: 3.9, tier: 2, pts: 8 });
              else addProp({ kind: city.id === 'harbor' ? 'palm_tree' : 'tree_oak', x: tx, z: tz, scale: 1.05, radius: 1.42, height: 3.6, tier: 2, pts: 8 });
            }
          } else if (isPlaza) {
            plazas.push({ cx, cz, w: 30, d: 30 });
            addProp({ kind: 'fountain', x: cx, z: cz - 6, scale: 1.0, radius: 2.6, height: 2.0, tier: 3, pts: 26 });
            for (let c = 0; c < 4; c++) {
              addProp({ kind: c % 2 ? 'taxi' : 'car', x: cx - 10 + c * 6.5, z: cz + 9, tint: carColors[(c + bx) % carColors.length], radius: 1.35, height: 1.4, tier: 2, pts: 6 });
            }
            if (bx === 3 && bz === 3) {
              const landmark = city.id === 'metro' ? 'k_city_hall' : city.id === 'harbor' ? 'k_watertower' : 'k_windmill';
              addProp({
                kind: landmark, x: cx, z: cz + 1,
                scale: landmark === 'k_city_hall' ? 12.5 : 8.5,
                tint: city.id === 'verdant' ? [0.82, 0.98, 0.86] : [1, 1, 1],
                radius: landmark === 'k_city_hall' ? 5.6 : 3.6,
                height: landmark === 'k_city_hall' ? 10.5 : 18.0,
                tier: 5, pts: 160
              });
            }
          } else {
            const distFromCenter = Math.hypot(cx, cz);
            const tintPalette = city.id === 'harbor'
              ? [1.0, 0.90, 0.78]
              : city.id === 'verdant'
                ? [0.88, 0.98, 0.84]
                : [1.0, 0.96, 0.96];

            if (distFromCenter < 75 || ((bx + bz) % 2 === 0)) {
              const bKeys = city.id === 'harbor'
                ? ['k_ind_h', 'k_ind_k', 'k_tower_b', 'k_house_a', 'k_tower_a']
                : city.id === 'verdant'
                  ? ['k_tower_d', 'k_tower_c', 'k_ind_f', 'k_tower_a', 'k_watertower']
                  : ['k_tower_d', 'k_tower_c', 'k_tower_a', 'k_tower_b', 'k_ind_f'];
              const mainK = bKeys[(bx + bz + saveData.stage) % bKeys.length];
              const isGiant = (mainK === 'k_tower_d' || mainK === 'k_ind_f');
              const sc = isGiant ? 10.8 : 8.6;
              addProp({
                kind: mainK, x: cx - 5, z: cz - 4, scale: sc,
                tint: tintPalette,
                radius: sc * 0.48, height: (meshMeta[mainK]?.h || 2.0) * sc,
                tier: isGiant ? 5 : 4, pts: isGiant ? 130 : 72
              });
              const medK = ['k_house_a', 'k_house_b', 'k_house_c', 'k_ind_h'][(bx * 3 + bz) % 4];
              const mSc = 6.8;
              addProp({
                kind: medK, x: cx + 7, z: cz + 6, scale: mSc,
                tint: city.id === 'harbor' ? [1.0, 0.84, 0.70] : [0.94, 0.90, 1.0],
                radius: mSc * 0.44, height: (meshMeta[medK]?.h || 1.0) * mSc,
                tier: 3, pts: 34
              });
              addProp({ kind: (bx + bz) % 2 ? 'cafe' : 'billboard', x: cx - 7, z: cz + 8, radius: 1.6, height: 3.2, tier: 3, pts: 18 });
              addProp({ kind: city.id === 'harbor' ? 'palm_tree' : 'tree_oak', x: cx + 8, z: cz - 7, radius: 1.4, height: 3.6, tier: 2, pts: 8 });
            } else {
              const houses = ['k_house_a', 'k_house_b', 'k_house_c'];
              for (let h = 0; h < 2; h++) {
                const hk = houses[(bx + h + saveData.stage) % 3];
                const hs = 6.0;
                addProp({
                  kind: hk, x: cx + (h === 0 ? -6.5 : 6.5), z: cz - 5, scale: hs,
                  tint: tintPalette,
                  radius: hs * 0.42, height: (meshMeta[hk]?.h || 0.9) * hs,
                  tier: 3, pts: 26
                });
              }
              addProp({ kind: 'cafe', x: cx, z: cz + 6.5, radius: 1.7, height: 2.8, tier: 3, pts: 18 });
              addProp({ kind: 'container', x: cx - 7.5, z: cz + 7.5, radius: 1.35, height: 1.6, tier: 2, pts: 9 });
              addProp({ kind: 'car', x: cx + 8, z: cz + 7, tint: carColors[(bx + bz) % carColors.length], radius: 1.35, height: 1.4, tier: 2, pts: 6 });
            }
          }
        }
      }
    }

    // Continuous Prop & Traffic Spawner so items never run out during play
    function maintainWorldPopulation() {
      const city = currentCityStyle();
      let t1 = 0, t23 = 0, t45 = 0;
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (p.falling) continue;
        if (p.tier <= 1) t1++;
        else if (p.tier <= 3) t23++;
        else t45++;
      }

      function safeCoords(minDistFromHoles) {
        for (let attempt = 0; attempt < 6; attempt++) {
          const rx = (Math.random() - 0.5) * (WORLD_HALF * 1.78);
          const rz = (Math.random() - 0.5) * (WORLD_HALF * 1.78);
          let clear = true;
          for (const h of holes) {
            if (!h.alive) continue;
            if (Math.hypot(rx - h.x, rz - h.z) < h.r + minDistFromHoles) { clear = false; break; }
          }
          if (clear) return { x: rx, z: rz };
        }
        return null;
      }

      // Replenish small starter props continuously (pedestrians, cones, bins, hydrants, mailboxes, flowers)
      const needT1 = Math.min(10, Math.max(0, 175 - t1));
      for (let k = 0; k < needT1; k++) {
        const pt = safeCoords(4.0);
        if (!pt) continue;
        seedCounter++;
        const spec = createSidewalkOrParkProp(pt.x * 0.9, pt.z * 0.9, city.id, Math.random() * 0.91, seedCounter);
        spec.x = pt.x; spec.z = pt.z; spec.animateIn = true;
        addProp(spec);
      }

      // Replenish medium props & moving vehicles
      const needT23 = Math.min(6, Math.max(0, 120 - t23));
      for (let k = 0; k < needT23; k++) {
        if (Math.random() < 0.45) {
          const rp = roadPositions[Math.floor(Math.random() * roadPositions.length)];
          const onX = Math.random() < 0.5;
          const dir = Math.random() < 0.5 ? 1 : -1;
          const vKind = ['car', 'taxi', 'truck', 'bus'][Math.floor(Math.random() * 4)];
          addProp({
            kind: vKind,
            x: onX ? -(WORLD_HALF - 10) * dir : rp + dir * 2.4,
            z: onX ? rp + dir * 2.4 : -(WORLD_HALF - 10) * dir,
            ry: onX ? (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) : (dir > 0 ? 0 : Math.PI),
            tint: vKind === 'car' ? carColors[Math.floor(Math.random() * carColors.length)] : [1, 1, 1],
            radius: vKind === 'bus' ? 2.15 : vKind === 'truck' ? 1.85 : 1.35,
            height: vKind === 'bus' ? 2.1 : 1.5,
            tier: vKind === 'bus' || vKind === 'truck' ? 3 : 2,
            pts: vKind === 'bus' ? 14 : vKind === 'truck' ? 10 : 6,
            animateIn: true,
            dyn: { type: onX ? 'roadX' : 'roadZ', speed: (vKind === 'bus' ? 6.8 : 9.4) * dir, bound: WORLD_HALF - 8 }
          });
        } else {
          const pt = safeCoords(6.0);
          if (!pt) continue;
          const medKinds = [
            { kind: city.id === 'harbor' ? 'palm_tree' : 'tree_pine', radius: 1.35, height: 3.9, tier: 2, pts: 8 },
            { kind: 'container', radius: 1.35, height: 1.6, tier: 2, pts: 9 },
            { kind: 'cafe', radius: 1.7, height: 2.8, tier: 3, pts: 18 },
            { kind: 'k_house_a', scale: 6.0, radius: 2.5, height: 5.4, tier: 3, pts: 26 }
          ];
          const pick = medKinds[Math.floor(Math.random() * medKinds.length)];
          addProp({ ...pick, x: pt.x, z: pt.z, animateIn: true });
        }
      }

      // Replenish giant buildings & skyscrapers so mega-sized holes always have targets
      const needT45 = Math.min(3, Math.max(0, 44 - t45));
      for (let k = 0; k < needT45; k++) {
        const bx = blockCenters[Math.floor(Math.random() * blockCenters.length)];
        const bz = blockCenters[Math.floor(Math.random() * blockCenters.length)];
        const pt = { x: bx + (Math.random() - 0.5) * 14, z: bz + (Math.random() - 0.5) * 14 };
        let blocked = false;
        for (const h of holes) {
          if (h.alive && Math.hypot(pt.x - h.x, pt.z - h.z) < h.r + 7.5) { blocked = true; break; }
        }
        if (blocked) continue;
        const bKey = ['k_tower_a', 'k_tower_b', 'k_tower_c', 'k_tower_d', 'k_ind_f'][Math.floor(Math.random() * 5)];
        const isGiant = (bKey === 'k_tower_d' || bKey === 'k_ind_f');
        const sc = isGiant ? 10.6 : 8.5;
        addProp({
          kind: bKey, x: pt.x, z: pt.z, scale: sc,
          radius: sc * 0.48, height: (meshMeta[bKey]?.h || 2.0) * sc,
          tier: isGiant ? 5 : 4, pts: isGiant ? 130 : 72,
          animateIn: true
        });
      }
    }

    // Enforce strict solid-barrier collision so a hole CANNOT pass underneath
    // any object that is larger than its current swallow capacity.
    function resolveHoleObstructions(h) {
      if (!h || !h.alive) return;
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (p.falling) continue;
        if (h.r >= p.radius * 0.96) continue;

        const maxR = h.r + p.boundR + 0.15;
        const dx = h.x - p.x;
        const dz = h.z - p.z;
        if (Math.abs(dx) > maxR || Math.abs(dz) > maxR) continue;

        if (p.isBox) {
          const cr = Math.cos(p.ry);
          const sr = Math.sin(p.ry);
          const lx = dx * cr - dz * sr;
          const lz = dx * sr + dz * cr;
          const cx = Math.max(-p.hw, Math.min(p.hw, lx));
          const cz = Math.max(-p.hd, Math.min(p.hd, lz));
          const offX = lx - cx;
          const offZ = lz - cz;
          const dist = Math.hypot(offX, offZ);

          if (dist < h.r) {
            let nlx = 0, nlz = 0;
            let pen = 0;
            if (dist > 0.0001) {
              nlx = offX / dist;
              nlz = offZ / dist;
              pen = h.r - dist;
            } else {
              // Hole center penetrated inside box footprint: eject along nearest face
              const toX = p.hw - Math.abs(lx);
              const toZ = p.hd - Math.abs(lz);
              if (toX < toZ) {
                nlx = lx >= 0 ? 1 : -1;
                pen = toX + h.r;
              } else {
                nlz = lz >= 0 ? 1 : -1;
                pen = toZ + h.r;
              }
            }
            const wx = nlx * cr + nlz * sr;
            const wz = -nlx * sr + nlz * cr;
            h.x = Math.max(-WORLD_HALF + h.r, Math.min(WORLD_HALF - h.r, h.x + wx * pen));
            h.z = Math.max(-WORLD_HALF + h.r, Math.min(WORLD_HALF - h.r, h.z + wz * pen));
            const vn = h.vx * wx + h.vz * wz;
            if (vn < 0) {
              h.vx -= vn * wx;
              h.vz -= vn * wz;
            }
          }
        } else {
          const solidR = Math.max(p.radius * 0.96, 0.35);
          const minSep = h.r + solidR;
          const dist = Math.hypot(dx, dz);
          if (dist < minSep) {
            const nx = dist > 0.0001 ? dx / dist : 1;
            const nz = dist > 0.0001 ? dz / dist : 0;
            const pen = minSep - dist;
            h.x = Math.max(-WORLD_HALF + h.r, Math.min(WORLD_HALF - h.r, h.x + nx * pen));
            h.z = Math.max(-WORLD_HALF + h.r, Math.min(WORLD_HALF - h.r, h.z + nz * pen));
            const vn = h.vx * nx + h.vz * nz;
            if (vn < 0) {
              h.vx -= vn * nx;
              h.vz -= vn * nz;
            }
          }
        }
      }
    }

    function findSafeOpenSpot(holeR, preferredX = null, preferredZ = null) {
      const roadSpots = [-84, -42, 0, 42, 84];
      for (let attempt = 0; attempt < 24; attempt++) {
        const tx = (attempt === 0 && preferredX !== null)
          ? preferredX
          : (attempt < 10 ? roadSpots[attempt % roadSpots.length] : (Math.random() - 0.5) * 180);
        const tz = (attempt === 0 && preferredZ !== null)
          ? preferredZ
          : (attempt < 10 ? (Math.random() - 0.5) * 160 : roadSpots[attempt % roadSpots.length]);
        const hitsProp = props.some(p => !p.falling && holeR < p.radius * 0.96 && Math.hypot(tx - p.x, tz - p.z) < holeR + p.boundR + 1.2);
        const hitsHole = holes.some(other => other.alive && Math.hypot(tx - other.x, tz - other.z) < holeR + other.r + 12);
        if (!hitsProp && !hitsHole) return { x: tx, z: tz };
      }
      return { x: preferredX !== null ? preferredX : 0, z: preferredZ !== null ? preferredZ : -42 };
    }

    function spawnHoles() {
      holes = [];
      const spawns = [
        { x: -42, z: -21 }, { x: -42, z: 21 }, { x: 0, z: -42 }, { x: 42, z: -42 },
        { x: -84, z: 42 },  { x: 0, z: 42 },   { x: 42, z: 21 },  { x: 84, z: -21 }
      ];
      const pSkin = SKINS.find(s => s.id === saveData.skin) || SKINS[0];
      const pSpot = findSafeOpenSpot(1.18, spawns[0].x, spawns[0].z);
      player = {
        id: 'player', name: 'YOU', isPlayer: true,
        x: pSpot.x, z: pSpot.z, vx: 0, vz: 0,
        r: 1.18, targetR: 1.18, level: 1, score: 0, kills: 0,
        skin: pSkin, alive: true, invulnTimer: 3.5, respawnTimer: 0, pulseTimer: 0,
        trail: []
      };
      holes.push(player);
      resolveHoleObstructions(player);

      for (let i = 0; i < 7; i++) {
        const sp = spawns[(i + 1) % spawns.length];
        const bSpot = findSafeOpenSpot(1.18, sp.x, sp.z);
        const bSkin = SKINS[(i + 1) % SKINS.length];
        const bot = {
          id: 'bot_' + i,
          name: BOT_NAMES[i % BOT_NAMES.length],
          isPlayer: false,
          x: bSpot.x, z: bSpot.z, vx: 0, vz: 0,
          r: 1.18, targetR: 1.18, level: 1, score: 0, kills: 0,
          skin: bSkin, alive: true, invulnTimer: 3.5, respawnTimer: 0, pulseTimer: 0,
          aiTimer: 0, aiDirX: Math.cos(i), aiDirZ: Math.sin(i),
          trail: []
        };
        holes.push(bot);
        resolveHoleObstructions(bot);
      }
      camX = player.x;
      camY = 24;
      camZ = player.z + 16;
    }

    function clearOverlays() {
      viewport.querySelectorAll('.game-over-overlay, #hio-lobby-overlay, #hio-shapes-overlay, #hio-eaten-overlay').forEach(el => el.remove());
    }

    function updateHUD() {
      const city = currentCityStyle();
      if (stageEl) stageEl.textContent = `Stage ${saveData.stage} · ${city.nameEn}`;
      const sec = Math.ceil(Math.max(0, timeLeft));
      if (timerEl) {
        timerEl.textContent = `0:${String(sec).padStart(2, '0')}`;
        timerEl.style.color = sec <= 7 ? '#f43f5e' : '#fbbf24';
      }
      if (rankEl && holes.length && player) {
        const sorted = [...holes].sort((a, b) => (b.score - a.score) || (b.alive - a.alive));
        const r = sorted.indexOf(player) + 1;
        rankEl.textContent = `#${r} / ${holes.length}`;
        rankEl.style.color = r <= 3 ? '#10b981' : '#f87171';
      }
      if (lvlEl && player) lvlEl.textContent = `LV ${player.level} (${(player.r * 2).toFixed(1)}m)`;
      if (coinsEl) coinsEl.textContent = `🪙 ${getStoredCoins()}`;
      if (muteBtn) muteBtn.textContent = saveData.muted ? '🔇' : '🔊';
    }

    // 1) Clean Main Screen immediately on opening Hole.io:
    //    - Top-right mini stats: Gold coin icon + coins, below it Last Rank, below it High Score
    //    - Center: Game title + two main buttons ("ابدأ اللعب" & "اختيار الأشكال")
    function showLobby() {
      isModalOpen = true;
      state = 'lobby';
      clearOverlays();
      buildWorld();
      spawnHoles();
      updateHUD();

      const coins = getStoredCoins();
      const city = currentCityStyle();
      const lastRankText = saveData.lastRank > 0 ? `#${saveData.lastRank}` : 'جديد';
      const bestScore = getStoredHighScore();

      const overlay = document.createElement('div');
      overlay.id = 'hio-lobby-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.style.cssText = 'padding:12px;background:radial-gradient(circle at 50% 45%, rgba(22,38,28,0.82), rgba(13,22,17,0.92));overflow-y:auto;';

      overlay.innerHTML = `
        <div style="position:relative;width:100%;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;" dir="rtl">
          <!-- Top-Right Corner Compact Stats List -->
          <div id="hio-top-right-stats" style="align-self:flex-start;background:rgba(19,33,24,0.92);border:1.5px solid rgba(249,115,22,0.6);border-radius:12px;padding:8px 12px;display:flex;flex-direction:column;gap:4px;text-align:right;min-width:148px;box-shadow:0 8px 22px rgba(0,0,0,0.38);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:800;color:#fef08a;border-bottom:1px solid rgba(249,115,22,0.22);padding-bottom:4px;">
              <span style="display:inline-flex;align-items:center;gap:5px;">
                ${renderGoldCoinSVG(18)}
                <span style="color:#fbbf24;font-size:13px;" id="hio-main-coins">${coins}</span>
              </span>
              <span style="font-size:11px;color:#fed7aa;font-weight:600;">العملات</span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;">
              <span style="color:#bbf7d0;">آخر ترتيب:</span>
              <strong style="color:#4ade80;font-size:12px;" id="hio-main-rank">${lastRankText}</strong>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;">
              <span style="color:#fed7aa;">أعلى سكور:</span>
              <strong style="color:#fb923c;font-size:12px;" id="hio-main-best">${bestScore}</strong>
            </div>
          </div>

          <!-- Center Title & Two Primary Action Buttons -->
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;max-width:460px;padding:18px 24px;border-radius:18px;background:rgba(18,32,23,0.78);border:1.5px solid rgba(34,197,94,0.35);box-shadow:0 14px 36px rgba(0,0,0,0.42);">
            <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:700;color:#bbf7d0;background:rgba(34,197,94,0.16);border:1px solid rgba(34,197,94,0.42);">
              المرحلة ${saveData.stage} · ${city.nameAr}
            </div>

            <h1 style="margin:0;font-size:44px;font-weight:900;letter-spacing:2px;line-height:1.05;background:linear-gradient(135deg,#fb923c 0%,#facc15 45%,#4ade80 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 3px 10px rgba(249,115,22,0.28));">
              HOLE.IO
            </h1>

            <p style="margin:0;font-size:12px;color:#d1fae5;opacity:0.9;">
              التهم المدينة خلال <strong>50 ثانية</strong> واحتل المراكز الـ 3 الأولى
            </p>

            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;width:100%;margin-top:6px;">
              <button type="button" id="hio-lobby-play" style="flex:1;min-width:165px;padding:12px 22px;border:none;border-radius:12px;font-size:15px;font-weight:800;color:#ffffff;background:linear-gradient(135deg,#22c55e,#15803d);box-shadow:0 6px 18px rgba(34,197,94,0.38);cursor:pointer;">
                ▶ ابدأ اللعب
              </button>
              <button type="button" id="hio-open-shapes" style="flex:1;min-width:165px;padding:12px 22px;border:none;border-radius:12px;font-size:15px;font-weight:800;color:#ffffff;background:linear-gradient(135deg,#f97316,#ea580c);box-shadow:0 6px 18px rgba(249,115,22,0.38);cursor:pointer;">
                🎨 اختيار الأشكال
              </button>
            </div>
          </div>
        </div>
      `;

      overlay.querySelector('#hio-lobby-play').onclick = () => {
        unlockAudio();
        isModalOpen = false;
        overlay.remove();
        startMatch();
      };

      overlay.querySelector('#hio-open-shapes').onclick = () => {
        overlay.remove();
        showShapesScreen();
      };

      viewport.appendChild(overlay);
    }

    // 2) Separate Shapes Shop & Selection Screen (opened via "اختيار الأشكال")
    function showShapesScreen() {
      isModalOpen = true;
      if (state === 'playing') state = 'lobby';
      clearOverlays();
      updateHUD();

      const overlay = document.createElement('div');
      overlay.id = 'hio-shapes-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.style.cssText = 'padding:8px;background:rgba(14,24,18,0.88);overflow-y:auto;';

      function renderShapes() {
        const coins = getStoredCoins();
        overlay.innerHTML = `
          <div class="ad-rescue-card" style="max-width:650px;width:96%;max-height:94%;overflow-y:auto;overflow-x:hidden;padding:12px 14px;gap:10px;text-align:right;background:linear-gradient(165deg,#132219,#1e2a1b);color:#f8fafc;border:1.5px solid rgba(249,115,22,0.48);" dir="rtl">
            <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px;flex-wrap:wrap;border-bottom:1px solid rgba(34,197,94,0.25);padding-bottom:8px;">
              <button type="button" id="hio-shapes-back" style="padding:7px 14px;border-radius:9px;border:1px solid rgba(34,197,94,0.5);background:rgba(34,197,94,0.16);color:#86efac;font-size:12px;font-weight:700;cursor:pointer;">
                → رجوع
              </button>
              <div style="font-size:15px;font-weight:800;color:#fed7aa;">🎨 اختيار أشكال الحفرة</div>
              <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:rgba(249,115,22,0.16);border:1px solid rgba(249,115,22,0.45);font-size:13px;font-weight:800;color:#fbbf24;">
                ${renderGoldCoinSVG(16)}
                <span>${coins}</span>
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;width:100%;font-size:11px;color:#bbf7d0;">
              <span>5 أشكال بـ 200 عملة + 5 أشكال هندسية بـ 250 عملة (خصم إعلان -100 مرة واحدة)</span>
              <span id="hio-shop-msg" style="color:#fb923c;font-weight:700;"></span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;width:100%;max-height:265px;overflow-y:auto;overflow-x:hidden;padding:2px;">
              ${SKINS.map(sk => {
                const owned = saveData.ownedSkins.includes(sk.id);
                const equipped = saveData.skin === sk.id;
                const discounted = Boolean(saveData.discountedSkins[sk.id]);
                const effPrice = Math.max(0, sk.price - (discounted ? SKIN_DISCOUNT_AMOUNT : 0));
                const canAfford = coins >= effPrice;
                return `
                  <div style="display:flex;flex-direction:column;justify-content:space-between;gap:6px;padding:8px;border-radius:10px;border:2px solid ${equipped ? '#22c55e' : owned ? 'rgba(34,197,94,0.42)' : 'rgba(249,115,22,0.28)'};background:${equipped ? 'rgba(34,197,94,0.18)' : 'rgba(17,29,21,0.78)'};">
                    <div style="display:flex;align-items:center;gap:7px;">
                      <div style="flex-shrink:0;">${renderShapeIconSVG(sk.shapeKind, sk.swatch)}</div>
                      <div style="min-width:0;">
                        <div style="font-size:11px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sk.nameAr}</div>
                        <div style="font-size:10px;color:${owned ? '#4ade80' : '#fbbf24'};">${owned ? (equipped ? '✓ مُجهّز' : 'مملوك') : (discounted ? `<del style="opacity:0.6;">${sk.price}</del> ${effPrice} 🪙` : sk.tierLabel)}</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:4px;">
                      ${owned ? `
                        <button type="button" class="hio-equip-btn" data-id="${sk.id}" style="flex:1;padding:5px 6px;font-size:10px;font-weight:800;border:none;border-radius:7px;cursor:${equipped ? 'default' : 'pointer'};background:${equipped ? 'rgba(34,197,94,0.25)' : 'linear-gradient(135deg,#22c55e,#16a34a)'};color:${equipped ? '#86efac' : '#ffffff'};" ${equipped ? 'disabled' : ''}>
                          ${equipped ? '✓ مُختار' : 'تجهيز'}
                        </button>
                      ` : `
                        <button type="button" class="hio-buy-btn" data-id="${sk.id}" style="flex:1;padding:5px 6px;font-size:10px;font-weight:800;border:none;border-radius:7px;background:${canAfford ? 'linear-gradient(135deg,#f97316,#ea580c)' : '#29352c'};color:${canAfford ? '#ffffff' : '#94a3b8'};opacity:${canAfford ? '1' : '0.65'};cursor:${canAfford ? 'pointer' : 'not-allowed'};" ${canAfford ? '' : 'disabled'}>
                          شراء ${effPrice}
                        </button>
                        <button type="button" class="hio-disc-btn" data-id="${sk.id}" style="padding:5px 6px;font-size:10px;font-weight:700;border-radius:7px;background:${discounted ? '#1c2920' : 'rgba(34,197,94,0.16)'};color:${discounted ? '#64748b' : '#4ade80'};border:1px solid ${discounted ? 'rgba(100,116,139,0.3)' : 'rgba(34,197,94,0.5)'};cursor:${discounted ? 'not-allowed' : 'pointer'};" ${discounted ? 'disabled title="تم استخدام خصم الإعلان لهذا الشكل"' : 'title="شاهد إعلاناً لتخفيض السعر 100 عملة مرة واحدة"'}>
                          ${discounted ? '✓ -100' : '🎬 -100'}
                        </button>
                      `}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;

        const msgEl = overlay.querySelector('#hio-shop-msg');
        overlay.querySelector('#hio-shapes-back').onclick = () => {
          overlay.remove();
          showLobby();
        };

        overlay.querySelectorAll('.hio-equip-btn').forEach(btn => {
          btn.onclick = () => {
            saveData.skin = btn.dataset.id;
            if (player) player.skin = SKINS.find(s => s.id === saveData.skin) || SKINS[0];
            persistSave();
            playSfx('coin');
            renderShapes();
          };
        });

        overlay.querySelectorAll('.hio-buy-btn').forEach(btn => {
          btn.onclick = () => {
            const sk = SKINS.find(s => s.id === btn.dataset.id);
            if (!sk || saveData.ownedSkins.includes(sk.id)) return;
            const cost = Math.max(0, sk.price - (saveData.discountedSkins[sk.id] ? SKIN_DISCOUNT_AMOUNT : 0));
            const spent = spendStoredCoins(cost);
            if (!spent.ok) {
              if (msgEl) msgEl.textContent = 'العملات غير كافية!';
              return;
            }
            saveData.ownedSkins.push(sk.id);
            saveData.skin = sk.id;
            if (player) player.skin = sk;
            persistSave();
            updateHUD();
            playSfx('sizeup');
            renderShapes();
          };
        });

        overlay.querySelectorAll('.hio-disc-btn').forEach(btn => {
          btn.onclick = () => {
            const id = btn.dataset.id;
            if (saveData.discountedSkins[id]) return;
            const applyDiscount = () => {
              saveData.discountedSkins[id] = true;
              persistSave();
              playSfx('coin');
              renderShapes();
            };
            if (!window.ArcadeAds) {
              if (msgEl) msgEl.textContent = 'بانتظار ربط مزود الإعلانات';
              return;
            }
            window.ArcadeAds.showRewarded({
              gameId,
              placement: `skin_discount_${id}`,
              rewardType: 'skin_discount',
              amount: SKIN_DISCOUNT_AMOUNT,
              onReward: applyDiscount,
              onUnavailable: () => {
                if (msgEl) msgEl.textContent = 'بانتظار ربط مزود الإعلانات (-100)';
              }
            });
          };
        });
      }

      renderShapes();
      viewport.appendChild(overlay);
    }

    function startMatch() {
      clearOverlays();
      resetInputs();
      isModalOpen = false;
      timeLeft = STAGE_DURATION;
      lastSecondTick = STAGE_DURATION;
      shakeTimer = 0;
      respawnCheckTimer = 0;
      buildWorld();
      spawnHoles();
      state = 'playing';
      updateHUD();
    }

    // Attempts System (No Hearts!): When eaten inside the 50s match
    function showEatenAttemptModal(eaterName) {
      if (state !== 'playing') return;
      state = 'eaten';
      resetInputs();
      clearOverlays();

      const coins = getStoredCoins();
      const canPay = coins >= REVIVE_COST;

      const overlay = document.createElement('div');
      overlay.id = 'hio-eaten-overlay';
      overlay.className = 'ad-rescue-overlay';
      overlay.innerHTML = `
        <div class="ad-rescue-card" style="max-width:360px;text-align:center;background:linear-gradient(160deg,#132219,#1e2a1b);color:#f8fafc;border:1.5px solid rgba(249,115,22,0.55);" dir="rtl">
          <div class="ad-rescue-badge" style="color:#fb923c;border-color:#f97316;background:rgba(249,115,22,0.16);">⚠️ محاولة مهدورة!</div>
          <h3 style="margin:6px 0 4px;color:#fff;">تم ابتلاعك بواسطة ${eaterName}!</h3>
          <p style="font-size:12px;color:#d1fae5;margin:0 0 10px;">متبقي <strong>${Math.ceil(timeLeft)} ثانية</strong> على نهاية المرحلة — يمكنك استكمال نفس المرحلة الآن:</p>
          <div style="display:flex;flex-direction:column;gap:8px;width:100%;">
            <button type="button" id="hio-cont-coins" ${canPay ? '' : 'disabled'} style="width:100%;padding:10px 14px;border:none;border-radius:9px;font-weight:800;font-size:12px;background:${canPay ? 'linear-gradient(135deg,#f97316,#ea580c)' : '#29352c'};color:${canPay ? '#ffffff' : '#94a3b8'};cursor:${canPay ? 'pointer' : 'not-allowed'};">
              🪙 استكمال اللعب مقابل ${REVIVE_COST} عملة (لديك: ${coins})
            </button>
            <button type="button" id="hio-cont-ad" style="width:100%;padding:9px 14px;border-radius:9px;font-weight:700;font-size:12px;background:rgba(34,197,94,0.18);color:#4ade80;border:1px solid rgba(34,197,94,0.55);cursor:pointer;">
              🎬 شاهد إعلان فيديو للاستكمال مجاناً
            </button>
            <button type="button" id="hio-giveup" style="width:100%;padding:8px 14px;border-radius:9px;font-weight:600;font-size:12px;background:rgba(15,25,18,0.65);color:#cbd5e1;border:1px solid rgba(148,163,184,0.28);cursor:pointer;">
              ✕ إنهاء المرحلة (تسجيل خسارة)
            </button>
          </div>
          <div id="hio-eaten-ad-msg" style="display:none;font-size:11px;color:#fed7aa;margin-top:8px;"></div>
        </div>
      `;
      viewport.appendChild(overlay);

      const adMsg = overlay.querySelector('#hio-eaten-ad-msg');
      function resumeAttempt() {
        overlay.remove();
        resetInputs();
        const safe = findSafeOpenSpot(Math.max(1.18, player.r));
        player.alive = true;
        player.x = safe.x;
        player.z = safe.z;
        player.invulnTimer = 2.6;
        resolveHoleObstructions(player);
        state = 'playing';
        floatTexts.push({ x: player.x, y: 2.5, z: player.z, text: 'RESPAWNED!', color: '#38bdf8', life: 1.4 });
        updateHUD();
      }

      overlay.querySelector('#hio-cont-coins').onclick = () => {
        const res = spendStoredCoins(REVIVE_COST);
        if (!res.ok) return;
        playSfx('coin');
        resumeAttempt();
      };

      overlay.querySelector('#hio-cont-ad').onclick = () => {
        if (!window.ArcadeAds) {
          adMsg.textContent = 'بانتظار ربط مزود الإعلانات (Ad SDK Hook Ready)';
          adMsg.style.display = 'block';
          return;
        }
        window.ArcadeAds.showRewarded({
          gameId,
          placement: 'hole_eaten_continue',
          rewardType: 'continue_attempt',
          amount: 1,
          onReward: () => {
            playSfx('sizeup');
            resumeAttempt();
          },
          onUnavailable: () => {
            adMsg.textContent = 'بانتظار ربط مزود الإعلانات (Ad SDK Hook Ready)';
            adMsg.style.display = 'block';
          }
        });
      };

      overlay.querySelector('#hio-giveup').onclick = () => {
        overlay.remove();
        endMatch(true);
      };
    }

    function endMatch(forcedLoss = false) {
      if (state === 'ended') return;
      state = 'ended';
      resetInputs();
      playSfx('end');
      clearOverlays();

      const sorted = [...holes].sort((a, b) => (b.score - a.score) || (b.alive - a.alive));
      let rank = sorted.indexOf(player) + 1;
      if (forcedLoss && rank <= 3) rank = 4;

      const isWin = !forcedLoss && rank <= 3;
      const prizeCoins = !isWin ? 0 : (rank === 1 ? 20 : rank === 2 ? 15 : 10);

      saveData.lastRank = rank;
      if (player.score > saveData.highScore) saveData.highScore = player.score;
      if (player.r > saveData.maxRadius) saveData.maxRadius = player.r;
      if (player.level > saveData.maxLevel) saveData.maxLevel = player.level;
      if (isWin) {
        saveData.wins++;
        saveData.stage++;
      } else {
        saveData.losses++;
      }
      persistSave();

      if (window.StorageModule) {
        window.StorageModule.saveHighScore(gameId, player.score);
        if (isWin) {
          window.StorageModule.recordWin(gameId, {
            score: player.score,
            stage: saveData.stage,
            coinsEarned: prizeCoins
          });
        } else {
          window.StorageModule.recordLoss(gameId, {
            score: player.score,
            stage: saveData.stage,
            coinsEarned: 0
          });
        }
      }
      updateHUD();

      const rankBadge = rank === 1 ? '🥇 المركز الأول' : rank === 2 ? '🥈 المركز الثاني' : rank === 3 ? '🥉 المركز الثالث' : `#${rank} خارج المراكز الثلاثة`;
      const nextCity = currentCityStyle();

      const overlay = document.createElement('div');
      overlay.className = 'game-over-overlay';
      overlay.innerHTML = `
        <div class="game-over-card" style="max-width:380px;background:linear-gradient(160deg,#132219,#1e2a1b);color:#f8fafc;border:1.5px solid rgba(249,115,22,0.5);" dir="rtl">
          <div class="new-record-tag" style="color:${isWin ? '#4ade80' : '#fb923c'};">${rankBadge}</div>
          <h2 class="game-over-title" style="color:${isWin ? '#4ade80' : '#fb923c'};margin:4px 0;">
            ${isWin ? `🎉 فوز! +${prizeCoins} عملة ذهبية` : '❌ خسارة الجولة'}
          </h2>
          <div style="font-size:11px;color:#d1fae5;margin-bottom:6px;">
            ${isWin ? `المرحلة القادمة: <strong>${nextCity.nameAr}</strong> (إعلان قصير بين المراحل)` : 'احتل أحد المراكز الثلاثة الأولى خلال 50 ثانية للفوز!'}
          </div>
          <div class="game-over-score-row">
            <div class="go-stat"><span class="stat-lbl">النقاط</span><span class="stat-num" style="color:#fb923c;">${player.score}</span></div>
            <div class="go-stat"><span class="stat-lbl">الجائزة</span><span class="stat-num" style="color:#fbbf24;">+${prizeCoins} 🪙</span></div>
            <div class="go-stat"><span class="stat-lbl">الرصيد</span><span class="stat-num" style="color:#4ade80;">🪙 ${getStoredCoins()}</span></div>
          </div>
          <div style="font-size:11px;color:#bbf7d0;margin-bottom:8px;">أعلى سكور: ${getStoredHighScore()} · أقصى حجم: LV ${saveData.maxLevel}</div>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;width:100%;">
            <button type="button" id="hio-next-or-retry" style="flex:1;padding:10px 14px;border:none;border-radius:9px;font-weight:800;font-size:13px;background:linear-gradient(135deg,#22c55e,#16a34a);color:#ffffff;cursor:pointer;">
              ${isWin ? `▶ المرحلة ${saveData.stage} →` : '↻ أعد المحاولة (50 ث)'}
            </button>
            <button type="button" id="hio-go-lobby" style="padding:10px 14px;border-radius:9px;font-weight:700;font-size:12px;background:linear-gradient(135deg,#f97316,#ea580c);color:#ffffff;border:none;cursor:pointer;">🏠 الرئيسية</button>
          </div>
        </div>
      `;
      viewport.appendChild(overlay);

      // Interstitial Ad Placement between stages (ready for Ad Network SDK)
      overlay.querySelector('#hio-next-or-retry').onclick = () => {
        unlockAudio();
        if (window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
          window.ArcadeAds.showInterstitial({
            gameId,
            placement: isWin ? 'between_stages' : 'between_stages_retry',
            onClose: () => startMatch()
          });
        } else {
          startMatch();
        }
      };

      overlay.querySelector('#hio-go-lobby').onclick = () => {
        overlay.remove();
        showLobby();
      };
    }

    function awardSwallow(hole, pts, tier, x, z) {
      hole.score += pts;
      hole.targetR = radiusFromScore(hole.score);
      const newLvl = levelFromRadius(hole.targetR);
      if (newLvl > hole.level) {
        hole.level = newLvl;
        hole.pulseTimer = 0.65;
        ripples.push({ x: hole.x, z: hole.z, r: hole.r, maxR: hole.r * 1.9, col: hole.skin.glow, life: 0.5 });
        if (hole.isPlayer) {
          playSfx('sizeup');
          floatTexts.push({ x: hole.x, y: 2.2, z: hole.z, text: `SIZE UP! LV ${newLvl}`, color: '#fde047', life: 1.2 });
        }
      }
      if (hole.isPlayer) {
        saveData.totalSwallows++;
        if (hole.targetR > saveData.maxRadius) saveData.maxRadius = hole.targetR;
        if (hole.level > saveData.maxLevel) saveData.maxLevel = hole.level;
        playSfx('swallow', tier);
        if (tier >= 4) shakeTimer = 0.18;
        floatTexts.push({ x, y: 1.4, z, text: `+${pts}`, color: tier >= 4 ? '#facc15' : '#ffffff', life: 0.8 });
      }
    }

    function updateAI(bot, dt) {
      bot.aiTimer -= dt;
      if (bot.aiTimer <= 0) {
        bot.aiTimer = 0.22;
        let threat = null, threatDist = 22;
        let prey = null, preyDist = 26;
        for (const other of holes) {
          if (other === bot || !other.alive || other.invulnTimer > 0) continue;
          const d = Math.hypot(other.x - bot.x, other.z - bot.z);
          if (other.r >= bot.r * 1.15 && d < threatDist) { threat = other; threatDist = d; }
          else if (bot.r >= Math.max(1.9, other.r * 1.18) && d < preyDist) { prey = other; preyDist = d; }
        }
        if (threat) {
          const d = threatDist || 1;
          bot.aiDirX = (bot.x - threat.x) / d;
          bot.aiDirZ = (bot.z - threat.z) / d;
        } else if (prey) {
          const d = preyDist || 1;
          bot.aiDirX = (prey.x - bot.x) / d;
          bot.aiDirZ = (prey.z - bot.z) / d;
        } else {
          let bestX = 0, bestZ = 0, bestScore = -1e9;
          for (let i = 0; i < props.length; i += 2) {
            const p = props[i];
            if (p.falling || bot.r < p.radius * 1.05) continue;
            const d = Math.hypot(p.x - bot.x, p.z - bot.z);
            const sc = p.pts * 1.8 - d * 0.85;
            if (sc > bestScore) { bestScore = sc; bestX = p.x; bestZ = p.z; }
          }
          if (bestScore > -1e8) {
            const dx = bestX - bot.x, dz = bestZ - bot.z, dl = Math.hypot(dx, dz) || 1;
            bot.aiDirX = dx / dl;
            bot.aiDirZ = dz / dl;
          }
        }
      }
      const speed = 13.4 + Math.min(4.2, bot.r * 0.36);
      bot.vx = bot.aiDirX * speed;
      bot.vz = bot.aiDirZ * speed;
    }

    function update(dt, nowSec) {
      if (state === 'lobby') {
        // Gentle orbital preview of the city behind lobby overlay
        camX = Math.sin(nowSec * 0.22) * 32;
        camY = 34;
        camZ = Math.cos(nowSec * 0.22) * 32 + 18;
        return;
      }
      if (state !== 'playing' || isModalOpen) return;

      timeLeft -= dt;
      const secInt = Math.ceil(timeLeft);
      if (secInt <= 7 && secInt > 0 && secInt < lastSecondTick) {
        lastSecondTick = secInt;
        playSfx('tick');
      }
      if (timeLeft <= 0) {
        timeLeft = 0;
        endMatch(false);
        return;
      }
      if (shakeTimer > 0) shakeTimer -= dt;

      // Continuous world item generation
      respawnCheckTimer += dt;
      if (respawnCheckTimer >= 0.45) {
        respawnCheckTimer = 0;
        maintainWorldPopulation();
      }

      // Update Hole Movement (Player + AI)
      for (const h of holes) {
        if (!h.alive) {
          if (!h.isPlayer && h.respawnTimer > 0) {
            h.respawnTimer -= dt;
            if (h.respawnTimer <= 0) {
              h.score = Math.max(0, Math.floor(h.score * 0.6));
              h.targetR = radiusFromScore(h.score);
              h.r = h.targetR;
              h.level = levelFromRadius(h.targetR);
              const safe = findSafeOpenSpot(h.r);
              h.alive = true;
              h.x = safe.x;
              h.z = safe.z;
              h.invulnTimer = 2.0;
              resolveHoleObstructions(h);
            }
          }
          continue;
        }

        if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);
        h.r += (h.targetR - h.r) * Math.min(1, dt * 7.2);
        if (h.pulseTimer > 0) h.pulseTimer -= dt;

        if (h.isPlayer) {
          let mx = 0, mz = 0;
          if (inputState.keys.a || inputState.keys.left) mx -= 1;
          if (inputState.keys.d || inputState.keys.right) mx += 1;
          if (inputState.keys.w || inputState.keys.up) mz -= 1;
          if (inputState.keys.s || inputState.keys.down) mz += 1;
          if (mx === 0 && mz === 0 && floatStick) {
            const jv = floatStick.getVector();
            if (jv.active && jv.strength > 0.05) {
              const jl = Math.hypot(jv.x, jv.y) || 1;
              mx = jv.x / jl;
              mz = jv.y / jl;
            }
          }
          if (mx === 0 && mz === 0 && inputState.joyActive) {
            const jx = inputState.joyCurX - inputState.joyOriginX;
            const jy = inputState.joyCurY - inputState.joyOriginY;
            const jl = Math.hypot(jx, jy);
            if (jl > 8) { mx = jx / jl; mz = jy / jl; }
          } else if (mx === 0 && mz === 0 && inputState.mouseDown && inputState.mouseActive) {
            const ml = Math.hypot(inputState.mouseNX, inputState.mouseNY);
            if (ml > 0.05) { mx = inputState.mouseNX / ml; mz = inputState.mouseNY / ml; }
          }
          const ml = Math.hypot(mx, mz);
          const speed = 20.5 + Math.min(7.5, h.r * 0.65);
          if (ml > 0.01) {
            const targetVx = (mx / ml) * speed;
            const targetVz = (mz / ml) * speed;
            const accel = Math.min(1, dt * 16.0);
            h.vx += (targetVx - h.vx) * accel;
            h.vz += (targetVz - h.vz) * accel;
          } else {
            const damp = Math.pow(0.001, dt);
            h.vx *= damp;
            h.vz *= damp;
            if (Math.hypot(h.vx, h.vz) < 0.08) { h.vx = 0; h.vz = 0; }
          }
        } else {
          updateAI(h, dt);
        }

        h.x = Math.max(-WORLD_HALF + h.r, Math.min(WORLD_HALF - h.r, h.x + h.vx * dt));
        h.z = Math.max(-WORLD_HALF + h.r, Math.min(WORLD_HALF - h.r, h.z + h.vz * dt));

        if (h.skin.type !== 'solid' && (Math.hypot(h.vx, h.vz) > 3.0) && Math.random() < 0.4) {
          h.trail.push({ x: h.x, z: h.z, r: h.r * 0.78, life: 0.42 });
          if (h.trail.length > 10) h.trail.shift();
        }
        for (const tr of h.trail) tr.life -= dt;
        h.trail = h.trail.filter(tr => tr.life > 0);
      }

      // Rival Hole vs Rival Hole Swallowing
      for (let i = 0; i < holes.length; i++) {
        const a = holes[i];
        if (!a.alive) continue;
        for (let j = 0; j < holes.length; j++) {
          if (i === j) continue;
          const b = holes[j];
          if (!b.alive || b.invulnTimer > 0) continue;
          if (a.r >= b.r * 1.15) {
            const d = Math.hypot(a.x - b.x, a.z - b.z);
            if (d < a.r * 0.72) {
              b.alive = false;
              a.kills++;
              const bonus = Math.max(40, Math.round(b.score * 0.35));
              awardSwallow(a, bonus, 5, b.x, b.z);
              if (b.isPlayer) {
                playSfx('swallow', 5);
                showEatenAttemptModal(a.name);
                return;
              } else {
                b.respawnTimer = 3.0;
                if (a.isPlayer) {
                  playSfx('devour');
                  floatTexts.push({ x: a.x, y: 2.8, z: a.z, text: `DEVOURED ${b.name}! +${bonus}`, color: '#38bdf8', life: 1.4 });
                }
              }
            }
          }
        }
      }

      // 3D Cutout Gravity & Solid Obstruction Physics for All City Props
      for (let i = props.length - 1; i >= 0; i--) {
        const p = props[i];
        if (p.spawnScale < 1.0) p.spawnScale = Math.min(1.0, p.spawnScale + dt * 3.0);

        if (!p.falling) {
          if (p.dyn) {
            if (p.dyn.type === 'roadX') {
              p.x += p.dyn.speed * dt;
              if (p.x > p.dyn.bound) p.x = -p.dyn.bound;
              else if (p.x < -p.dyn.bound) p.x = p.dyn.bound;
            } else if (p.dyn.type === 'roadZ') {
              p.z += p.dyn.speed * dt;
              if (p.z > p.dyn.bound) p.z = -p.dyn.bound;
              else if (p.z < -p.dyn.bound) p.z = p.dyn.bound;
            } else if (p.dyn.type === 'walk') {
              p.dyn.angle += Math.sin(nowSec * 0.8 + p.dyn.phase) * 1.4 * dt;
              p.x += Math.cos(p.dyn.angle) * 2.2 * dt;
              p.z += Math.sin(p.dyn.angle) * 2.2 * dt;
              if (Math.abs(p.x - p.dyn.ox) > 9 || Math.abs(p.z - p.dyn.oz) > 9) p.dyn.angle += Math.PI * 0.75;
              p.ry = -p.dyn.angle + Math.PI * 0.5;
            }
          }

          for (const h of holes) {
            if (!h.alive) continue;
            const dx = p.x - h.x;
            const dz = p.z - h.z;
            const maxCheck = h.r + p.radius + 0.5;
            if (Math.abs(dx) > maxCheck || Math.abs(dz) > maxCheck) continue;
            const d = Math.hypot(dx, dz);

            if (h.r >= p.radius * 0.96) {
              if (d < h.r * 1.02) {
                p.falling = true;
                p.scored = false;
                p.swallowHole = h;
                p.vx = (h.x - p.x) * 6.5;
                p.vz = (h.z - p.z) * 6.5;
                p.vy = -6.0;
                p.arx = (dz / (d || 1)) * 3.0;
                p.arz = -(dx / (d || 1)) * 3.0;
                break;
              } else if (d < h.r + p.radius * 0.55 && !p.dyn) {
                const pull = 7.5 * dt / (d || 1);
                p.x -= dx * pull;
                p.z -= dz * pull;
              }
            }
          }
        } else {
          const sh = p.swallowHole;
          p.vy -= 58.0 * dt;
          if (sh && sh.alive) {
            p.x += (sh.x - p.x) * Math.min(1, 12.0 * dt);
            p.z += (sh.z - p.z) * Math.min(1, 12.0 * dt);
          }
          p.y += p.vy * dt;
          p.rx += p.arx * dt;
          p.rz += p.arz * dt;

          if (!p.scored && p.y < -0.55) {
            p.scored = true;
            if (sh && sh.alive) awardSwallow(sh, p.pts, p.tier, sh.x, sh.z);
          }
          if (p.y < -(p.height + 1.2)) {
            props.splice(i, 1);
          }
        }
      }

      // Two-pass solid obstruction solver guarantees holes never pass underneath oversized objects
      for (let pass = 0; pass < 2; pass++) {
        for (const h of holes) {
          resolveHoleObstructions(h);
        }
      }

      for (const ft of floatTexts) { ft.y += 2.2 * dt; ft.life -= dt; }
      floatTexts = floatTexts.filter(ft => ft.life > 0);
      for (const rp of ripples) { rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 6); rp.life -= dt; }
      ripples = ripples.filter(rp => rp.life > 0);

      // Smooth Dynamic Zoom-Out Camera with Portrait Aspect (aspect < 1) Field-of-View Correction
      const aspect = Math.max(0.42, W / Math.max(1, H));
      const portraitScale = aspect < 1 ? Math.min(1.88, 1.0 / Math.pow(aspect, 0.78)) : 1.0;
      const zoomR = Math.max(1.2, player.r);
      const targetCamX = player.x;
      const targetCamY = (13.0 + zoomR * 9.8) * portraitScale;
      const targetCamZ = player.z + (8.5 + zoomR * 6.4) * portraitScale;
      const lerpFast = 1 - Math.exp(-7.2 * dt);
      const lerpZoom = 1 - Math.exp(-5.0 * dt);
      camX += (targetCamX - camX) * lerpFast;
      camY += (targetCamY - camY) * lerpZoom;
      camZ += (targetCamZ - camZ) * lerpFast;

      updateHUD();
    }

    let texBoundKey = null;
    function drawMesh(name, modelMat, tint = [1,1,1], emissive = 0.0, clipBelow = 1.0) {
      const m = gpuMeshes[name];
      if (!m) return;
      mat3Normal(normalMat3, modelMat);
      gl.uniformMatrix4fv(loc.uModel, false, modelMat);
      gl.uniformMatrix3fv(loc.uNormalMat, false, normalMat3);
      gl.uniform3f(loc.uTint, tint[0], tint[1], tint[2]);
      gl.uniform1f(loc.uEmissive, emissive);
      gl.uniform1f(loc.uClipBelow, clipBelow);
      gl.uniform1i(loc.uUseTex, m.texKey ? 1 : 0);

      if (m.texKey && texBoundKey !== m.texKey) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, packTextures[m.texKey]);
        gl.uniform1i(loc.uTex, 0);
        texBoundKey = m.texKey;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, m.pb);
      gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nb);
      gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.cb);
      gl.vertexAttribPointer(loc.aCol, 3, gl.UNSIGNED_BYTE, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.ub);
      gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }

    function projectToScreen(wx, wy, wz) {
      const m = viewProjMat;
      const cx = m[0]*wx + m[4]*wy + m[8]*wz  + m[12];
      const cy = m[1]*wx + m[5]*wy + m[9]*wz  + m[13];
      const cw = m[3]*wx + m[7]*wy + m[11]*wz + m[15];
      if (cw <= 0.1) return null;
      return { x: ((cx / cw) * 0.5 + 0.5) * W, y: (0.5 - (cy / cw) * 0.5) * H };
    }

    function render(nowSec = 0) {
      const city = currentCityStyle();
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.STENCIL_TEST);
      gl.clearStencil(0);
      gl.clearColor(city.clearBg[0], city.clearBg[1], city.clearBg[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

      const shakeX = shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
      const shakeZ = shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
      const ex = camX + shakeX, ey = camY, ez = camZ + shakeZ;
      const tx = camX, ty = 0, tz = camZ - (ey * 0.65);

      const aspect = Math.max(0.42, W / Math.max(1, H));
      const fovDeg = aspect < 1 ? Math.min(62, 44 + (1 - aspect) * 26) : 44;
      mat4LookAt(viewMat, ex, ey, ez, tx, ty, tz);
      mat4Perspective(projMat, fovDeg * Math.PI / 180, aspect, 1.0, 360.0);
      mat4Mul(viewProjMat, projMat, viewMat);

      gl.useProgram(prog);
      gl.enableVertexAttribArray(loc.aPos);
      gl.enableVertexAttribArray(loc.aNorm);
      gl.enableVertexAttribArray(loc.aCol);
      gl.enableVertexAttribArray(loc.aUv);
      texBoundKey = null;
      gl.uniformMatrix4fv(loc.uViewProj, false, viewProjMat);

      // PASS 1: Stamp live Hole discs into Stencil Buffer
      gl.colorMask(false, false, false, false);
      gl.depthMask(false);
      gl.stencilFunc(gl.ALWAYS, 1, 0xff);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      for (const h of holes) {
        if (!h.alive) continue;
        drawMesh('disc', mat4TRS(h.x, 0.01, h.z, 0, 0, 0, h.r, 1, h.r), [1, 1, 1], 0, 1.0);
      }

      // PASS 2: Draw City Ground, Roads, Crosswalks, Parks & Plazas where Stencil == 0
      gl.colorMask(true, true, true, true);
      gl.depthMask(true);
      gl.stencilFunc(gl.EQUAL, 0, 0xff);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);

      drawMesh('ground_quad', mat4TRS(0, -0.02, 0, 0, 0, 0, WORLD_HALF * 2, 1, WORLD_HALF * 2), city.groundTint, 0.02, 1.0);

      for (const r of roads) {
        if (r.axis === 'x') {
          drawMesh('ground_quad', mat4TRS(0, 0.01, r.pos, 0, 0, 0, WORLD_HALF * 2, 1, r.width), city.roadTint, 0.0, 1.0);
          for (let dash = -114; dash <= 114; dash += 8) {
            drawMesh('ground_quad', mat4TRS(dash, 0.02, r.pos, 0, 0, 0, 4.0, 1, 0.36), [0.96, 0.98, 1.0], 0.1, 1.0);
          }
        } else {
          drawMesh('ground_quad', mat4TRS(r.pos, 0.012, 0, 0, 0, 0, r.width, 1, WORLD_HALF * 2), city.roadTint, 0.0, 1.0);
          for (let dash = -114; dash <= 114; dash += 8) {
            drawMesh('ground_quad', mat4TRS(r.pos, 0.022, dash, 0, 0, 0, 0.36, 1, 4.0), [0.96, 0.98, 1.0], 0.1, 1.0);
          }
        }
      }
      for (const pk of parks) {
        drawMesh('ground_quad', mat4TRS(pk.cx, 0.015, pk.cz, 0, 0, 0, pk.w, 1, pk.d), city.parkTint, 0.05, 1.0);
      }
      for (const pz of plazas) {
        drawMesh('ground_quad', mat4TRS(pz.cx, 0.016, pz.cz, 0, 0, 0, pz.w, 1, pz.d), city.plazaTint, 0.04, 1.0);
      }

      // City Perimeter Curbs
      drawMesh('box', mat4TRS(0, 0, -WORLD_HALF, 0, 0, 0, WORLD_HALF * 2, 1.4, 1.6), city.curbTint, 0.06, 1.0);
      drawMesh('box', mat4TRS(0, 0, WORLD_HALF, 0, 0, 0, WORLD_HALF * 2, 1.4, 1.6), city.curbTint, 0.06, 1.0);
      drawMesh('box', mat4TRS(-WORLD_HALF, 0, 0, 0, 0, 0, 1.6, 1.4, WORLD_HALF * 2), city.curbTint, 0.06, 1.0);
      drawMesh('box', mat4TRS(WORLD_HALF, 0, 0, 0, 0, 0, 1.6, 1.4, WORLD_HALF * 2), city.curbTint, 0.06, 1.0);

      // PASS 3: Pit Interiors, Custom Skin Shapes, and All Standing + Falling Props
      gl.disable(gl.STENCIL_TEST);

      for (const h of holes) {
        if (!h.alive) continue;
        drawMesh('pit_wall', mat4TRS(h.x, 0.0, h.z, 0, 0, 0, h.r, 1, h.r), [1, 1, 1], 0.0, 1.0);
        drawMesh('disc', mat4TRS(h.x, -16.0, h.z, 0, 0, 0, h.r, 1, h.r), [0.02, 0.02, 0.04], 0.0, 1.0);

        let rimTint = h.skin.rim;
        let spin = 0;
        if (h.skin.type === 'rainbow') {
          rimTint = [0.55 + 0.45 * Math.sin(nowSec * 3), 0.55 + 0.45 * Math.sin(nowSec * 3 + 2.1), 0.55 + 0.45 * Math.sin(nowSec * 3 + 4.2)];
          spin = nowSec * 2.5;
        } else if (h.skin.type === 'fire') {
          rimTint = [1.0, 0.42 + 0.35 * Math.sin(nowSec * 8), 0.12];
          spin = -nowSec * 3.0;
        } else if (h.skin.type === 'vortex' || h.skin.type === 'spin_shape') {
          spin = nowSec * 2.2;
        } else if (h.skin.type === 'pulse' || h.skin.type === 'solar') {
          rimTint = [
            Math.min(1, h.skin.rim[0] * (0.9 + 0.2 * Math.sin(nowSec * 5))),
            Math.min(1, h.skin.rim[1] * (0.9 + 0.2 * Math.sin(nowSec * 5))),
            Math.min(1, h.skin.rim[2] * (0.9 + 0.2 * Math.sin(nowSec * 5)))
          ];
        }

        const invFlash = h.invulnTimer > 0 && Math.floor(nowSec * 12) % 2 === 0;
        const pulseScale = h.pulseTimer > 0 ? 1.0 + Math.sin(h.pulseTimer * 18) * 0.14 : 1.0;
        const rimMeshName = h.skin.mesh || 'rim_ring';
        drawMesh(rimMeshName, mat4TRS(h.x, 0.02, h.z, 0, spin, 0, h.r * pulseScale, 1, h.r * pulseScale), invFlash ? [1, 1, 1] : rimTint, invFlash ? 0.6 : 0.32, 0.0);

        if (h.skin.extraMesh) {
          drawMesh(h.skin.extraMesh, mat4TRS(h.x, 0.02, h.z, 0, nowSec * 1.6, 0, h.r * 0.98, 1, h.r * 0.98), [1, 1, 1], 0.20, 0.0);
        }
        for (const tr of h.trail) {
          const sc = tr.r * (tr.life / 0.42);
          drawMesh('rim_ring', mat4TRS(tr.x, 0.015, tr.z, 0, 0, 0, sc, 0.5, sc), h.skin.glow, 0.3, 0.0);
        }
      }

      for (const rp of ripples) {
        drawMesh('rim_ring', mat4TRS(rp.x, 0.03, rp.z, 0, 0, 0, rp.r, 0.5, rp.r), rp.col, 0.5, 0.0);
      }

      const viewRad = camY * 2.0 + 24;
      for (const p of props) {
        if (Math.abs(p.x - camX) > viewRad || Math.abs(p.z - (camZ - camY * 0.6)) > viewRad) continue;
        const sc = p.scale * p.spawnScale;
        drawMesh(p.kind, mat4TRS(p.x, p.y, p.z, p.rx, p.ry, p.rz, sc, sc, sc), p.tint, 0.05, p.falling ? 0.0 : 1.0);
      }

      // PASS 4: 2D HUD Canvas
      hctx.clearRect(0, 0, W, H);
      if (state === 'lobby') return;

      const sorted = [...holes].sort((a, b) => b.score - a.score);
      const leader = sorted[0];

      hctx.textAlign = 'center';
      for (const h of holes) {
        if (!h.alive) continue;
        const sp = projectToScreen(h.x, 0.5, h.z);
        if (sp && sp.x > -30 && sp.x < W + 30 && sp.y > -30 && sp.y < H + 30) {
          hctx.font = h.isPlayer ? 'bold 12px sans-serif' : '600 11px sans-serif';
          hctx.fillStyle = 'rgba(0,0,0,0.65)';
          hctx.fillText(h.invulnTimer > 0 && h.isPlayer ? '🛡️ YOU' : h.name, sp.x + 1, sp.y + 1);
          hctx.fillStyle = h.isPlayer ? '#fde047' : '#ffffff';
          hctx.fillText(h.invulnTimer > 0 && h.isPlayer ? '🛡️ YOU' : h.name, sp.x, sp.y);
          if (h === leader) {
            hctx.font = '16px sans-serif';
            hctx.fillText('👑', sp.x, sp.y - 16);
          }
        } else if (!h.isPlayer && (h === leader || h === sorted[1] || h === sorted[2])) {
          const dx = h.x - player.x, dz = h.z - player.z;
          const ang = Math.atan2(dz, dx);
          const ax = W * 0.5 + Math.cos(ang) * (W * 0.44);
          const ay = H * 0.5 + Math.sin(ang) * (H * 0.42);
          hctx.save();
          hctx.translate(ax, ay);
          hctx.rotate(ang);
          hctx.fillStyle = h === leader ? '#facc15' : '#f87171';
          hctx.beginPath();
          hctx.moveTo(9, 0); hctx.lineTo(-6, -6); hctx.lineTo(-6, 6); hctx.closePath();
          hctx.fill();
          hctx.restore();
        }
      }

      for (const ft of floatTexts) {
        const sp = projectToScreen(ft.x, ft.y, ft.z);
        if (sp) {
          hctx.globalAlpha = Math.min(1, ft.life * 1.4);
          hctx.font = 'bold 15px sans-serif';
          hctx.fillStyle = 'rgba(0,0,0,0.65)';
          hctx.fillText(ft.text, sp.x + 1, sp.y + 1);
          hctx.fillStyle = ft.color;
          hctx.fillText(ft.text, sp.x, sp.y);
        }
      }
      hctx.globalAlpha = 1;

      // Top-Right Top-5 Live Leaderboard (responsive width for narrow portrait phones)
      const top5 = sorted.slice(0, 5);
      const lbW = Math.min(164, Math.floor(W * 0.44));
      hctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      hctx.beginPath();
      hctx.roundRect(W - lbW - 10, 10, lbW, 24 + top5.length * 18, 8);
      hctx.fill();
      hctx.font = 'bold 10px sans-serif';
      hctx.textAlign = 'left';
      hctx.fillStyle = '#94a3b8';
      hctx.fillText('TOP 3 WIN COINS', W - lbW - 2, 24);
      top5.forEach((h, idx) => {
        const yRow = 41 + idx * 18;
        hctx.font = h.isPlayer ? 'bold 11px sans-serif' : '11px sans-serif';
        hctx.fillStyle = h.isPlayer ? '#fde047' : idx < 3 ? '#34d399' : '#f8fafc';
        hctx.textAlign = 'left';
        hctx.fillText(`${idx + 1}. ${h.name}${!h.alive ? ' ✕' : ''}`, W - lbW - 2, yRow);
        hctx.textAlign = 'right';
        hctx.fillText(String(h.score), W - 16, yRow);
      });

      // Top-Left Next Size Progress Bar
      if (player) {
        const prevR = 1.18 + (player.level - 1) * 0.85;
        const progFrac = Math.max(0, Math.min(1, (player.r - prevR) / 0.85));
        const barBoxW = Math.min(152, Math.floor(W * 0.42));
        hctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        hctx.beginPath();
        hctx.roundRect(10, 10, barBoxW, 34, 8);
        hctx.fill();
        hctx.font = 'bold 10px sans-serif';
        hctx.textAlign = 'left';
        hctx.fillStyle = '#e2e8f0';
        hctx.fillText(`LV ${player.level} · NEXT SIZE`, 18, 23);
        hctx.fillStyle = 'rgba(255,255,255,0.18)';
        hctx.fillRect(18, 29, barBoxW - 16, 7);
        hctx.fillStyle = '#10b981';
        hctx.fillRect(18, 29, (barBoxW - 16) * progFrac, 7);
      }

      if (inputState.joyActive && !floatStick) {
        hctx.strokeStyle = 'rgba(255,255,255,0.45)';
        hctx.lineWidth = 2;
        hctx.beginPath();
        hctx.arc(inputState.joyOriginX, inputState.joyOriginY, 34, 0, Math.PI * 2);
        hctx.stroke();
        const dx = inputState.joyCurX - inputState.joyOriginX;
        const dy = inputState.joyCurY - inputState.joyOriginY;
        const d = Math.hypot(dx, dy);
        const cap = Math.min(28, d);
        const kx = d > 0 ? inputState.joyOriginX + (dx / d) * cap : inputState.joyOriginX;
        const ky = d > 0 ? inputState.joyOriginY + (dy / d) * cap : inputState.joyOriginY;
        hctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
        hctx.beginPath();
        hctx.arc(kx, ky, 15, 0, Math.PI * 2);
        hctx.fill();
      }
    }

    function loop(now = performance.now()) {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      update(dt, now / 1000);
      render(now / 1000);
      animId = requestAnimationFrame(loop);
    }

    function toCanvasCoords(clientX, clientY) {
      const rect = glCanvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / (rect.width || 1)) * W,
        y: ((clientY - rect.top) / (rect.height || 1)) * H
      };
    }
    const floatStick = (window.MobileControls && typeof window.MobileControls.attachJoystick === 'function')
      ? window.MobileControls.attachJoystick(glCanvas, {
          overlayHost: stack,
          deadzone: 0.12,
          maxRadius: 42,
          filter: () => state === 'playing' && !isModalOpen,
          onStart: () => unlockAudio()
        })
      : null;

    let hioRo = null;
    if (typeof ResizeObserver === 'function') {
      hioRo = new ResizeObserver(syncCanvasSize);
      hioRo.observe(viewport);
    }
    const offViewportChange = (window.MobileControls && typeof window.MobileControls.onViewportChange === 'function')
      ? window.MobileControls.onViewportChange(syncCanvasSize)
      : (() => { window.addEventListener('resize', syncCanvasSize); return () => window.removeEventListener('resize', syncCanvasSize); })();

    function handlePointerDown(e) {
      unlockAudio();
      if (state !== 'playing') return;
      if (e.pointerType === 'touch') {
        if (floatStick) return; // Handled smoothly by MobileControls floating virtual joystick
        const pt = toCanvasCoords(e.clientX, e.clientY);
        inputState.joyActive = true;
        inputState.joyId = e.pointerId;
        inputState.joyOriginX = pt.x;
        inputState.joyOriginY = pt.y;
        inputState.joyCurX = pt.x;
        inputState.joyCurY = pt.y;
      } else {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        inputState.mouseDown = true;
        inputState.mouseActive = true;
        inputState.mouseNX = (pt.x - W * 0.5) / (W * 0.5);
        inputState.mouseNY = (pt.y - H * 0.5) / (H * 0.5);
      }
    }
    function handlePointerMove(e) {
      if (state !== 'playing') return;
      if (inputState.joyActive && e.pointerId === inputState.joyId) {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        inputState.joyCurX = pt.x;
        inputState.joyCurY = pt.y;
      } else if (e.pointerType !== 'touch' && inputState.mouseDown) {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        inputState.mouseActive = true;
        inputState.mouseNX = (pt.x - W * 0.5) / (W * 0.5);
        inputState.mouseNY = (pt.y - H * 0.5) / (H * 0.5);
      }
    }
    function handlePointerUp(e) {
      if (e.pointerId === inputState.joyId) {
        inputState.joyActive = false;
        inputState.joyId = null;
      }
      if (e.pointerType !== 'touch') {
        inputState.mouseDown = false;
        inputState.mouseActive = false;
      }
    }
    function handlePointerLeave() {
      inputState.mouseDown = false;
      inputState.mouseActive = false;
    }
    function setKey(key, down) {
      const k = String(key || '').toLowerCase();
      if (k === 'w') inputState.keys.w = down;
      if (k === 's') inputState.keys.s = down;
      if (k === 'a') inputState.keys.a = down;
      if (k === 'd') inputState.keys.d = down;
      if (k === 'arrowup') inputState.keys.up = down;
      if (k === 'arrowdown') inputState.keys.down = down;
      if (k === 'arrowleft') inputState.keys.left = down;
      if (k === 'arrowright') inputState.keys.right = down;
    }
    let lastNativeKeyMs = 0;
    function handleKeyDown(e) {
      lastNativeKeyMs = Date.now();
      unlockAudio();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      const k = String(e.key || '').toLowerCase();
      nativeHeldKeys.add(k);
      if (virtualKeyTimers[k]) { clearTimeout(virtualKeyTimers[k]); delete virtualKeyTimers[k]; }
      setKey(k, true);
    }
    function handleKeyUp(e) {
      const k = String(e.key || '').toLowerCase();
      nativeHeldKeys.delete(k);
      if (virtualKeyTimers[k]) { clearTimeout(virtualKeyTimers[k]); delete virtualKeyTimers[k]; }
      setKey(k, false);
    }

    glCanvas.addEventListener('pointerdown', handlePointerDown);
    glCanvas.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('blur', resetInputs);
    glCanvas.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    if (lobbyBtn) lobbyBtn.onclick = () => { lobbyBtn.blur(); resetInputs(); showShapesScreen(); };
    if (muteBtn) muteBtn.onclick = () => {
      muteBtn.blur();
      saveData.muted = !saveData.muted;
      persistSave();
      updateHUD();
    };
    if (restartBtn) restartBtn.onclick = () => { restartBtn.blur(); unlockAudio(); startMatch(); };

    // Open in Pre-Game Lobby showing coins, last rank, high score & two primary actions
    showLobby();
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);

    return {
      handleKey: (key) => {
        const k = String(key || '').toLowerCase();
        if (Date.now() - lastNativeKeyMs < 80 || nativeHeldKeys.has(k)) return;
        unlockAudio();
        setKey(k, true);
        if (virtualKeyTimers[k]) clearTimeout(virtualKeyTimers[k]);
        virtualKeyTimers[k] = setTimeout(() => {
          if (!nativeHeldKeys.has(k)) setKey(k, false);
          delete virtualKeyTimers[k];
        }, 160);
      },
      destroy: () => {
        cancelAnimationFrame(animId);
        resetInputs();
        if (floatStick) floatStick.destroy();
        if (hioRo) hioRo.disconnect();
        if (offViewportChange) offViewportChange();
        if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
        glCanvas.removeEventListener('pointerdown', handlePointerDown);
        glCanvas.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
        window.removeEventListener('blur', resetInputs);
        glCanvas.removeEventListener('pointerleave', handlePointerLeave);
        window.removeEventListener('keydown', handleKeyDown, true);
        window.removeEventListener('keyup', handleKeyUp, true);
        allBuffers.forEach(b => gl.deleteBuffer(b));
        allTextures.forEach(t => gl.deleteTexture(t));
        gl.deleteProgram(prog);
      }
    };
  }

  return { create };
})();

if (typeof window !== 'undefined') {
  window.HoleIoGame = HoleIoGame;
}
