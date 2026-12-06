/* ==========================================================================
   MYCHAL SMP — 3D Skin Morph, Netherite Sword & Minecraft Fireworks Engine
   Zero-dependency, 60fps HiDPI 3D voxel renderer triggered after 3s hover
   on any player head (mc-heads.net/avatar/*).
   ========================================================================== */
(() => {
  'use strict';

  const HOVER_CHARGE_MS = 3000;
  const MORPH_IN_MS = 650;
  const LEAN_PHASE_MS = 1200;
  const SHOWCASE_MS = 4500;
  const MORPH_OUT_MS = 650;

  // Global SMP+ (and higher) nick set populated from /api/stats
  window.__mychalSmpPlusNicks = window.__mychalSmpPlusNicks || new Set(['mychalvidea']);

  function isSmpPlusOrHigher(nick) {
    if (!nick) return false;
    const clean = String(nick).trim().toLowerCase();
    if (clean === 'mychalvidea') return true;
    const set = window.__mychalSmpPlusNicks;
    if (set instanceof Set) return set.has(clean);
    if (Array.isArray(set)) return set.includes(clean);
    return false;
  }

  function extractNickFromAvatarImg(img) {
    if (!img || img.tagName !== 'IMG') return null;
    const src = img.getAttribute('src') || '';
    const m = src.match(/mc-heads\.net\/avatar\/([^/?#]+)/i);
    if (!m || !m[1]) return null;
    const decoded = decodeURIComponent(m[1]).trim();
    if (!decoded || decoded.toLowerCase() === 'mhf_steve' || decoded.toLowerCase() === 'steve') {
      const alt = (img.getAttribute('alt') || '').trim();
      if (alt && /^[a-zA-Z0-9_.\-]{2,20}$/.test(alt)) return alt;
    }
    return decoded;
  }

  // ==========================================
  // 1. INJECT SUBTLE CHARGE RING & IMPACT CSS
  // ==========================================
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .mc-morph-ring-overlay {
      position: fixed;
      pointer-events: none;
      z-index: 9997;
      transform: translate3d(0, 0, 0);
      transition: opacity 160ms ease;
    }
    .mc-morph-ring-overlay svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .mc-morph-ring-track {
      fill: none;
      stroke: rgba(255, 255, 255, 0.14);
      stroke-width: 2.5;
    }
    .mc-morph-ring-fill {
      fill: none;
      stroke: #0a67e5;
      stroke-width: 2.8;
      stroke-linecap: round;
      transform: rotate(-90deg);
      transform-origin: center;
      filter: drop-shadow(0 0 5px rgba(10, 103, 229, 0.78));
      transition: stroke-dashoffset 3000ms cubic-bezier(.05, 1, 1, .55);
    }
    .mc-morph-ring-fill.is-vip {
      stroke: #21DE00;
      filter: drop-shadow(0 0 6px rgba(33, 222, 0, 0.8));
    }
    .mc-morph-card-active {
      transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 260ms ease, border-color 260ms ease !important;
      box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.22), 0 0 0 1px rgba(10, 103, 229, 0.5), 0 12px 30px rgba(10, 103, 229, 0.2) !important;
    }
    .mc-morph-card-active.is-vip {
      box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.24), 0 0 0 1px rgba(33, 222, 0, 0.5), 0 12px 32px rgba(33, 222, 0, 0.18) !important;
    }
    .mc-morph-card-lean {
      transform: translateY(3px) rotate(-0.45deg) !important;
    }
    .mc-morph-card-hit {
      transform: translateY(4px) scale(0.982) !important;
    }
  `;
  document.head.appendChild(styleEl);

  // ==========================================
  // 2. CRISP PROCEDURAL MINECRAFT AUDIO SFX
  // ==========================================
  let audioCtx = null;
  function getAudioCtx() {
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch { return null; }
  }

  function playSwordSlashSfx() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const bufSize = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.6);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.13);
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } catch {}
  }

  function playFireworkLaunchSfx() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.22);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {}
  }

  function playFireworkBlastSfx() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const bufSize = Math.floor(ctx.sampleRate * 0.22);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2.2);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.22);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } catch {}
  }

  // ==========================================
  // 3. PIXEL-ART NETHERITE SWORD TEXTURE (16x16)
  // ==========================================
  function createNetheriteSwordCanvas() {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const g = c.getContext('2d');
    const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };

    // Authentic high-contrast enchanted Netherite palette (readable on dark obsidian bg)
    const edge = '#1e1924';
    const mid = '#595062';
    const hi = '#9588a4';
    const glint = '#d8b4fe';
    const guard = '#3a3142';
    const guardHi = '#7b6c8a';
    const wood = '#8c5a2b';
    const woodDk = '#573619';

    // Diagonal blade from (14,1) down-left to (5,10)
    P(14, 1, '#f3e8ff'); P(13, 1, hi); P(14, 2, hi); P(12, 1, edge); P(14, 3, edge);
    for (let i = 0; i < 8; i++) {
      const bx = 13 - i;
      const by = 2 + i;
      P(bx, by, i % 2 === 0 ? glint : hi);
      P(bx - 1, by, mid);
      P(bx, by + 1, mid);
      P(bx - 1, by - 1, edge);
      P(bx + 1, by + 1, edge);
      P(bx + 1, by - 1, hi);
    }
    // Crossguard
    P(2, 8, edge); P(3, 9, guardHi); P(4, 9, guardHi); P(5, 10, guard); P(6, 11, guardHi); P(7, 12, edge);
    P(4, 10, guard); P(5, 11, guard); P(3, 10, edge); P(5, 12, edge);
    // Handle & pommel
    P(3, 12, wood); P(2, 13, woodDk); P(3, 11, wood);
    P(1, 14, guardHi); P(1, 13, edge); P(2, 14, edge); P(0, 15, edge);
    return c;
  }
  const NETHERITE_SWORD_CANVAS = createNetheriteSwordCanvas();

  // ==========================================
  // 4. SKIN TEXTURE LOADER & FACE SLICER
  // ==========================================
  const skinCache = new Map();

  function sliceFace(skinCanvas, sx, sy, sw, sh, flipX = false) {
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (flipX) {
      ctx.translate(sw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(skinCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
    return c;
  }

  function hasNonEmptyPixels(faceCanvas) {
    try {
      const ctx = faceCanvas.getContext('2d');
      const d = ctx.getImageData(0, 0, faceCanvas.width, faceCanvas.height).data;
      for (let i = 3; i < d.length; i += 4) {
        if (d[i] > 20) return true;
      }
    } catch {}
    return false;
  }

  function buildSkinAtlas(img) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const isLegacy = img.height === 32;
    ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, 64, isLegacy ? 32 : 64);

    const makeBoxFaces = (x, y, w, h, d) => ({
      front: sliceFace(c, x + d, y + d, w, h),
      back: sliceFace(c, x + d + w + d, y + d, w, h),
      top: sliceFace(c, x + d, y, w, d),
      bottom: sliceFace(c, x + d + w, y, w, d),
      right: sliceFace(c, x, y + d, d, h),
      left: sliceFace(c, x + d + w, y + d, d, h)
    });

    const head = makeBoxFaces(0, 0, 8, 8, 8);
    const hatRaw = makeBoxFaces(32, 0, 8, 8, 8);
    const hasHat = Object.values(hatRaw).some(hasNonEmptyPixels);
    const body = makeBoxFaces(16, 16, 8, 12, 4);
    const rightArm = makeBoxFaces(40, 16, 4, 12, 4);
    const leftArm = isLegacy ? rightArm : makeBoxFaces(32, 48, 4, 12, 4);
    const rightLeg = makeBoxFaces(0, 16, 4, 12, 4);
    const leftLeg = isLegacy ? rightLeg : makeBoxFaces(16, 48, 4, 12, 4);

    return { head, hat: hasHat ? hatRaw : null, body, rightArm, leftArm, rightLeg, leftLeg };
  }

  function loadPlayerSkinAtlas(nick) {
    const key = String(nick || 'MHF_Steve').toLowerCase();
    if (skinCache.has(key)) return Promise.resolve(skinCache.get(key));

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const atlas = buildSkinAtlas(img);
          skinCache.set(key, atlas);
          resolve(atlas);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = `https://mc-heads.net/skin/${encodeURIComponent(nick || 'MHF_Steve')}`;
    });
  }

  // ==========================================
  // 5. 3D VOXEL PROJECTION & TEXTURED QUAD DRAW
  // ==========================================
  function rotPoint(x, y, z, rx, ry, rz) {
    let x1 = x, y1 = y, z1 = z;
    if (rx) {
      const c = Math.cos(rx), s = Math.sin(rx);
      const ny = y1 * c - z1 * s;
      const nz = y1 * s + z1 * c;
      y1 = ny; z1 = nz;
    }
    if (rz) {
      const c = Math.cos(rz), s = Math.sin(rz);
      const nx = x1 * c - y1 * s;
      const ny = x1 * s + y1 * c;
      x1 = nx; y1 = ny;
    }
    if (ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      const nx = x1 * c + z1 * s;
      const nz = -x1 * s + z1 * c;
      x1 = nx; z1 = nz;
    }
    return [x1, y1, z1];
  }

  function drawQuadTriangle(ctx, img, p0, p1, p2, a, b, c, d, e, f) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  function drawTexturedQuad(ctx, img, pts, shadeAlpha) {
    const w = img.width || 1;
    const h = img.height || 1;
    const [p0, p1, p2, p3] = pts;

    // Triangle 1: (0,0)->p0, (w,0)->p1, (w,h)->p2
    drawQuadTriangle(
      ctx, img, p0, p1, p2,
      (p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w,
      (p2[0] - p1[0]) / h, (p2[1] - p1[1]) / h,
      p0[0], p0[1]
    );
    // Triangle 2: (0,0)->p0, (w,h)->p2, (0,h)->p3
    drawQuadTriangle(
      ctx, img, p0, p2, p3,
      (p2[0] - p3[0]) / w, (p2[1] - p3[1]) / w,
      (p3[0] - p0[0]) / h, (p3[1] - p0[1]) / h,
      p0[0], p0[1]
    );

    if (shadeAlpha > 0.005) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = `rgba(0, 0, 0, ${shadeAlpha})`;
      ctx.fill();
      ctx.restore();
    }
  }

  function buildBoxQuads(outList, faces, size, pivotOffset, worldPos, localRot, charRot, cam, isOverlay = false) {
    const [w, h, d] = size;
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const [ox, oy, oz] = pivotOffset;
    const [wx, wy, wz] = worldPos;
    const [lrx, lry, lrz] = localRot;
    const [crx, cry] = charRot;

    const corners = [
      [-hw + ox, -hh + oy,  hd + oz], // 0: front-top-left
      [ hw + ox, -hh + oy,  hd + oz], // 1: front-top-right
      [ hw + ox,  hh + oy,  hd + oz], // 2: front-bot-right
      [-hw + ox,  hh + oy,  hd + oz], // 3: front-bot-left
      [-hw + ox, -hh + oy, -hd + oz], // 4: back-top-left
      [ hw + ox, -hh + oy, -hd + oz], // 5: back-top-right
      [ hw + ox,  hh + oy, -hd + oz], // 6: back-bot-right
      [-hw + ox,  hh + oy, -hd + oz]  // 7: back-bot-left
    ].map(([x, y, z]) => {
      const [lx, ly, lz] = rotPoint(x, y, z, lrx, lry, lrz);
      const [gx, gy, gz] = rotPoint(lx + wx, ly + wy, lz + wz, crx, cry, 0);
      const depth = cam.fov / (cam.fov - gz);
      return [cam.cx + gx * depth * cam.scale, cam.cy + gy * depth * cam.scale, gz];
    });

    const defs = [
      { idx: [0, 1, 2, 3], img: faces.front,  shade: 0.04 },
      { idx: [5, 4, 7, 6], img: faces.back,   shade: 0.14 },
      { idx: [4, 5, 1, 0], img: faces.top,    shade: 0.00 },
      { idx: [3, 2, 6, 7], img: faces.bottom, shade: 0.30 },
      { idx: [4, 0, 3, 7], img: faces.right,  shade: 0.20 },
      { idx: [1, 5, 6, 2], img: faces.left,   shade: 0.16 }
    ];

    for (const f of defs) {
      if (!f.img) continue;
      const p = f.idx.map(i => corners[i]);
      // Back-face culling in screen space (signed area)
      const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);
      if (!isOverlay && area <= 0) continue;
      const avgZ = (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4 + (isOverlay ? 0.35 : 0);
      outList.push({ pts: p, img: f.img, z: avgZ, shade: f.shade });
    }
  }

  function buildSwordQuad(outList, armWorldPos, armLocalRot, charRot, cam, swordScale) {
    if (swordScale <= 0.02) return;
    const s = 19.0 * swordScale;
    const [wx, wy, wz] = armWorldPos;
    const [lrx, lry, lrz] = armLocalRot;
    const [crx, cry] = charRot;

    // Blade extends forward (+Z) and up (-Y) from the bottom of the right hand
    // Texture: tip is top-right (u=w,v=0), hilt is bottom-left (u=0,v=h)
    const localPts = [
      [0, 11.5 - s, 1.5],     // p0 (0,0): top-back
      [0, 11.5 - s, 1.5 + s], // p1 (w,0): tip (top-front)
      [0, 11.5,     1.5 + s], // p2 (w,h): bottom-front
      [0, 11.5,     1.5]      // p3 (0,h): hilt (bottom-back)
    ];
    const pts = localPts.map(([x, y, z]) => {
      const [lx, ly, lz] = rotPoint(x, y, z, lrx, lry, lrz);
      const [gx, gy, gz] = rotPoint(lx + wx, ly + wy, lz + wz, crx, cry, 0);
      const depth = cam.fov / (cam.fov - gz);
      return [cam.cx + gx * depth * cam.scale, cam.cy + gy * depth * cam.scale, gz];
    });
    const avgZ = (pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2]) / 4 + 1.2;
    outList.push({ pts, img: NETHERITE_SWORD_CANVAS, z: avgZ, shade: 0 });
  }

  // ==========================================
  // 6. MINECRAFT FIREWORKS & SLASH PARTICLES
  // ==========================================
  const FIREWORK_PALETTE = ['#0a67e5', '#21DE00', '#38bdf8', '#facc15', '#a855f7', '#f472b6', '#ffffff'];

  class EffectsSystem {
    constructor() {
      this.rockets = [];
      this.particles = [];
      this.slashes = [];
    }

    spawnRocket(x, y, targetY, colorA, colorB) {
      playFireworkLaunchSfx();
      this.rockets.push({
        x, y,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -7.5 - Math.random() * 2.5,
        targetY,
        colorA: colorA || FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)],
        colorB: colorB || '#ffffff',
        age: 0
      });
    }

    spawnBurst(x, y, colorA, colorB) {
      playFireworkBlastSfx();
      const count = 46;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = 1.6 + Math.random() * 4.4;
        this.particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: Math.random() > 0.4 ? 4 : 3,
          color: Math.random() > 0.35 ? colorA : colorB,
          life: 1,
          decay: 0.015 + Math.random() * 0.012,
          twinkle: Math.random() > 0.35
        });
      }
    }

    spawnSlash(cx, cy, radius, flip) {
      this.slashes.push({ cx, cy, radius, flip, life: 1 });
      // Enchanted Netherite crit sparks
      for (let i = 0; i < 12; i++) {
        const ang = (Math.random() - 0.5) * Math.PI * 1.1;
        const sp = 2.0 + Math.random() * 3.2;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * sp * (flip ? -1 : 1),
          vy: Math.sin(ang) * sp - 1.2,
          size: 3.5,
          color: i % 2 === 0 ? '#c084fc' : '#e2e8f0',
          life: 1,
          decay: 0.045 + Math.random() * 0.02,
          twinkle: false
        });
      }
    }

    updateAndDraw(ctx) {
      // Rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy *= 0.985;
        r.age++;

        // Sparkle trail
        this.particles.push({
          x: r.x + (Math.random() - 0.5) * 3,
          y: r.y + 4,
          vx: (Math.random() - 0.5) * 0.6,
          vy: 0.7 + Math.random() * 0.6,
          size: 3,
          color: Math.random() > 0.4 ? '#fde68a' : '#ffffff',
          life: 0.75,
          decay: 0.06,
          twinkle: false
        });

        // Draw rocket pixel body
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(r.x - 2, r.y - 5, 4, 8);
        ctx.fillStyle = r.colorA;
        ctx.fillRect(r.x - 2, r.y - 5, 4, 3);

        if (r.y <= r.targetY || r.age > 34) {
          this.spawnBurst(r.x, r.y, r.colorA, r.colorB);
          this.rockets.splice(i, 1);
        }
      }

      // Square Minecraft particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.09;
        p.life -= p.decay;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.twinkle && p.life < 0.45 && Math.floor(p.life * 32) % 2 === 0) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
        ctx.restore();
      }

      // Crescent Netherite sweep arcs
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const s = this.slashes[i];
        s.life -= 0.065;
        if (s.life <= 0) {
          this.slashes.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(s.cx, s.cy);
        if (s.flip) ctx.scale(-1, 1);
        ctx.globalAlpha = s.life * 0.9;
        ctx.strokeStyle = '#d8b4fe';
        ctx.lineWidth = 4 * s.life;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (1.15 - s.life * 0.2), -0.95, 0.85);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8 * s.life;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (1.12 - s.life * 0.2), -0.75, 0.65);
        ctx.stroke();
        ctx.restore();
      }
    }

    hasActive() {
      return this.rockets.length > 0 || this.particles.length > 0 || this.slashes.length > 0;
    }
  }

  // ==========================================
  // 7. MAIN HOVER CONTROLLER & MORPH SESSION
  // ==========================================
  let activeSession = null;
  let hoverTarget = null;
  let hoverStart = 0;
  let chargeRaf = null;
  let chargeOverlay = null;
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;

  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  }, { passive: true });

  function removeChargeOverlay() {
    if (chargeRaf) { cancelAnimationFrame(chargeRaf); chargeRaf = null; }
    if (chargeOverlay) { chargeOverlay.remove(); chargeOverlay = null; }
  }

  function startChargeOnImg(img) {
    if (activeSession) return;
    const nick = extractNickFromAvatarImg(img);
    if (!nick) return;

    removeChargeOverlay();
    hoverTarget = img;
    hoverStart = performance.now();
    const vip = isSmpPlusOrHigher(nick);

    // Preload skin texture immediately during the 3s hover so morph is 0ms lag!
    loadPlayerSkinAtlas(nick);

    const ring = document.createElement('div');
    ring.className = 'mc-morph-ring-overlay';
    const r = 18;
    const circ = 2 * Math.PI * r;
    ring.innerHTML = `
      <svg viewBox="0 0 44 44">
        <circle class="mc-morph-ring-track" cx="22" cy="22" r="${r}"></circle>
        <circle class="mc-morph-ring-fill${vip ? ' is-vip' : ''}" cx="22" cy="22" r="${r}"
          stroke-dasharray="${circ}" stroke-dashoffset="${circ}"></circle>
      </svg>
    `;
    document.body.appendChild(ring);
    chargeOverlay = ring;
    const fillEl = ring.querySelector('.mc-morph-ring-fill');

    // Trigger exact AGENTS.md Network Curve: cubic-bezier(.05, 1, 1, .55)
    if (fillEl) {
      void fillEl.getBoundingClientRect();
      fillEl.style.strokeDashoffset = '0';
    }

    const tick = (now) => {
      if (hoverTarget !== img || !document.body.contains(img)) {
        removeChargeOverlay();
        return;
      }
      const rect = img.getBoundingClientRect();
      const pad = 5;
      ring.style.left = `${rect.left - pad}px`;
      ring.style.top = `${rect.top - pad}px`;
      ring.style.width = `${rect.width + pad * 2}px`;
      ring.style.height = `${rect.height + pad * 2}px`;

      if (now - hoverStart >= HOVER_CHARGE_MS) {
        removeChargeOverlay();
        launch3DSkinMorph(img, nick, vip);
        return;
      }
      chargeRaf = requestAnimationFrame(tick);
    };
    chargeRaf = requestAnimationFrame(tick);
  }

  async function launch3DSkinMorph(img, nick, isVip) {
    if (activeSession) return;
    const atlas = await loadPlayerSkinAtlas(nick);
    if (!atlas || !document.body.contains(img)) return;

    const card = img.closest('.vote-top-item, .player-card, .leaderboard-row, .lb-row, .stat-card');
    if (card) {
      card.classList.add('mc-morph-card-active');
      if (isVip) card.classList.add('is-vip');
    }

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9998;pointer-events:none;filter:drop-shadow(0 0 10px rgba(255,255,255,0.16));';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    document.body.appendChild(canvas);

    // Interactive invisible click hitbox over the 3D character for bonus slashes/fireworks
    const hitbox = document.createElement('div');
    hitbox.style.cssText = 'position:fixed;z-index:9999;cursor:pointer;border-radius:16px;';
    hitbox.title = isVip ? `${nick} (SMP+) — klikni pro extra úder a rachejtli!` : `${nick} — klikni pro extra úder mečem!`;
    document.body.appendChild(hitbox);

    const prevOpacity = img.style.opacity;
    img.style.opacity = '0';

    const fx = new EffectsSystem();
    const startTime = performance.now();
    let endShowcaseAt = startTime + MORPH_IN_MS + SHOWCASE_MS;
    let lastSwingIdx = -1;
    let manualSwingEnd = 0;
    let fireworksLaunched = 0;
    const fireworkTimes = isVip ? [650, 1350, 2150, 2950] : [];

    function triggerCardHitRecoil() {
      if (!card) return;
      card.classList.add('mc-morph-card-hit');
      setTimeout(() => card.classList.remove('mc-morph-card-hit'), 150);
    }

    hitbox.addEventListener('click', (e) => {
      e.stopPropagation();
      const now = performance.now();
      manualSwingEnd = now + 380;
      endShowcaseAt = Math.max(endShowcaseAt, now + 1800);
      playSwordSlashSfx();
      triggerCardHitRecoil();
      const rect = hitbox.getBoundingClientRect();
      fx.spawnSlash(rect.left + rect.width * 0.52, rect.top + rect.height * 0.45, 58, Math.random() > 0.5);
      if (isVip) {
        const colA = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
        fx.spawnRocket(rect.left + rect.width * (0.2 + Math.random() * 0.6), rect.top + 30, Math.max(50, rect.top - 95 - Math.random() * 60), colA, '#ffffff');
      }
    });

    activeSession = { cancel: false };

    const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function frame(now) {
      const elapsed = now - startTime;
      const morphOutStart = endShowcaseAt;
      const totalEnd = morphOutStart + MORPH_OUT_MS;

      const rect = img.getBoundingClientRect();
      const cardRect = card ? card.getBoundingClientRect() : rect;
      const headCx = rect.left + rect.width / 2;
      const headCy = rect.top + rect.height / 2;
      const baseHeadScale = Math.max(2.6, rect.width / 8); // 8 voxel units = 2D avatar width

      // Compute continuous morph parameter m in [0..1]
      let m = 1;
      let phase = 'showcase';
      if (elapsed < MORPH_IN_MS) {
        phase = 'in';
        m = easeOutExpo(elapsed / MORPH_IN_MS);
      } else if (now >= morphOutStart) {
        phase = 'out';
        const outT = Math.min(1, (now - morphOutStart) / MORPH_OUT_MS);
        m = 1 - easeInOutCubic(outT);
      }

      const showElapsed = Math.max(0, now - (startTime + MORPH_IN_MS));
      const isLeaning = phase === 'showcase' && showElapsed < LEAN_PHASE_MS;
      const leanBlend = isLeaning ? Math.sin((showElapsed / LEAN_PHASE_MS) * Math.PI) : 0;
      const actionElapsed = Math.max(0, showElapsed - LEAN_PHASE_MS);
      const actionT = actionElapsed / 1000;

      if (card) {
        card.classList.toggle('mc-morph-card-lean', isLeaning && leanBlend > 0.2);
      }

      // Stand physically ON TOP of the card's top border, then hop slightly during sword combo
      const targetScale = 5.4;
      const scale = baseHeadScale + (targetScale - baseHeadScale) * m;
      const standCy = Math.max(118, cardRect.top - 17.5 * targetScale);
      const hopY = (phase === 'showcase' && !isLeaning) ? -Math.abs(Math.sin(actionT * 2.6)) * 16 * m : 0;
      const leanDropY = leanBlend * 5;
      const cx = headCx + leanBlend * 8;
      const cy = headCy + (standCy - headCy) * m + hopY + leanDropY;

      // Update hitbox position
      hitbox.style.left = `${cx - 58}px`;
      hitbox.style.top = `${cy - 78}px`;
      hitbox.style.width = '116px';
      hitbox.style.height = '168px';
      hitbox.style.pointerEvents = phase === 'showcase' ? 'auto' : 'none';

      // Continuous rotation: lean & inspect cursor first, then dynamic 360° spin, then smooth unwind to 0°
      let rotY = 0;
      let rotX = 0;
      const mouseBiasX = Math.max(-0.28, Math.min(0.28, (mouseX - cx) / 420));
      const mouseBiasY = Math.max(-0.18, Math.min(0.18, (mouseY - cy) / 420));
      if (phase === 'in') {
        rotY = m * 0.42;
        rotX = -0.06 * m;
      } else if (phase === 'showcase') {
        if (isLeaning) {
          rotY = 0.42 + mouseBiasX * 0.8;
          rotX = 0.14 * leanBlend - mouseBiasY * 0.3;
        } else {
          rotY = 0.42 + actionT * 2.35 + mouseBiasX * 0.5;
          rotX = -0.08 - mouseBiasY * 0.5;
        }
      } else {
        const totalActionT = Math.max(0, (morphOutStart - (startTime + MORPH_IN_MS + LEAN_PHASE_MS)) / 1000);
        const endRot = 0.42 + totalActionT * 2.35;
        const nearestFront = Math.round(endRot / (Math.PI * 2)) * Math.PI * 2;
        const outT = Math.min(1, (now - morphOutStart) / MORPH_OUT_MS);
        rotY = endRot + (nearestFront - endRot) * easeInOutCubic(outT);
        rotX = -0.06 * m;
      }

      // Right arm (Netherite Sword) + Left arm (plants/leans on card edge during lean phase!)
      let swingPitch = -0.35 * m;
      let swingRoll = 0.16 * m;
      let leftArmPitch = 0;
      let leftArmRoll = -0.10 * m;

      if (phase === 'showcase') {
        if (isLeaning) {
          // Left arm reaches down and plants onto the card edge while right arm draws Netherite sword up!
          leftArmPitch = -0.52 * leanBlend;
          leftArmRoll = -0.62 * leanBlend;
          swingPitch = -0.95 * leanBlend - 0.25;
          swingRoll = 0.22 * leanBlend;
        } else {
          const swingPeriod = 840;
          const swingIdx = Math.floor(actionElapsed / swingPeriod);
          const swingPhase = (actionElapsed % swingPeriod) / swingPeriod;

          if (swingIdx !== lastSwingIdx && swingIdx >= 0) {
            lastSwingIdx = swingIdx;
            playSwordSlashSfx();
            triggerCardHitRecoil();
            fx.spawnSlash(cx + Math.cos(rotY) * 28, cardRect.top - 18, 58, swingIdx % 2 === 1);
          }

          if (now < manualSwingEnd) {
            const mp = 1 - (manualSwingEnd - now) / 380;
            swingPitch = -1.75 + Math.sin(mp * Math.PI) * 2.45;
            swingRoll = 0.45 * Math.sin(mp * Math.PI);
          } else if (swingPhase < 0.44) {
            const sp = swingPhase / 0.44;
            swingPitch = -1.55 + Math.sin(sp * Math.PI) * 2.25;
            swingRoll = 0.36 * Math.sin(sp * Math.PI);
          } else {
            swingPitch = -0.45 + Math.sin(actionElapsed * 0.007) * 0.14;
          }
        }

        // Launch Minecraft Fireworks around SMP+ players!
        while (fireworksLaunched < fireworkTimes.length && showElapsed >= fireworkTimes[fireworksLaunched]) {
          const side = fireworksLaunched % 2 === 0 ? -1 : 1;
          const fxX = cx + side * (58 + Math.random() * 44);
          const fxY = cardRect.top + 4;
          const targetY = Math.max(48, cy - 95 - Math.random() * 65);
          const cA = FIREWORK_PALETTE[fireworksLaunched % FIREWORK_PALETTE.length];
          const cB = FIREWORK_PALETTE[(fireworksLaunched + 2) % FIREWORK_PALETTE.length];
          fx.spawnRocket(fxX, fxY, targetY, cA, cB);
          fireworksLaunched++;
        }
      }

      // Clear & draw
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Ground contact shadow right on top of the card edge
      if (m > 0.08) {
        const shadowY = cardRect.top + 1;
        const heightFactor = Math.max(0.55, 1 + hopY / 60);
        ctx.save();
        ctx.globalAlpha = 0.42 * m * heightFactor;
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(cx, shadowY, 9.5 * scale * m * heightFactor, 2.8 * scale * m * heightFactor, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Build all 3D voxel limbs (head stays centered at origin when m=0, body unfolds smoothly!)
      const quads = [];
      const cam = { cx, cy, fov: 220, scale };
      const charRot = [rotX, rotY];
      const walkWave = (phase === 'showcase' && !isLeaning) ? Math.sin(actionElapsed * 0.009) * 0.44 * m : 0;
      const headLookRot = isLeaning ? [mouseBiasY * 0.45, mouseBiasX * 0.75, 0] : [0, 0, 0];

      // Head (lifts upward as body unfolds beneath it; tracks cursor while leaning!)
      const headY = -10 * m;
      buildBoxQuads(quads, atlas.head, [8, 8, 8], [0, 0, 0], [0, headY, 0], headLookRot, charRot, cam, false);
      if (atlas.hat) {
        buildBoxQuads(quads, atlas.hat, [8.6, 8.6, 8.6], [0, 0, 0], [0, headY, 0], headLookRot, charRot, cam, true);
      }

      // Torso, Arms, Legs & Netherite Sword unfold seamlessly from behind head
      if (m > 0.06) {
        const limbScale = Math.min(1, (m - 0.06) / 0.94);
        const bodyH = 12 * limbScale;
        const bodyY = headY + 4 + bodyH / 2;
        buildBoxQuads(quads, atlas.body, [8 * limbScale, bodyH, 4 * limbScale], [0, 0, 0], [0, bodyY, 0], [0, 0, 0], charRot, cam, false);

        // Right Arm (holds glowing enchanted Netherite Sword)
        const armPivotY = headY + 4.5;
        const rArmRot = [swingPitch, 0, swingRoll];
        buildBoxQuads(quads, atlas.rightArm, [4 * limbScale, 12 * limbScale, 4 * limbScale], [0, 5.5 * limbScale, 0], [-6 * limbScale, armPivotY, 0], rArmRot, charRot, cam, false);
        buildSwordQuad(quads, [-6 * limbScale, armPivotY, 0], rArmRot, charRot, cam, limbScale);

        // Left Arm (plants onto card edge while leaning, swings naturally during combo)
        const lArmRot = isLeaning ? [leftArmPitch, 0, leftArmRoll] : [-walkWave, 0, -0.10 * limbScale];
        buildBoxQuads(quads, atlas.leftArm, [4 * limbScale, 12 * limbScale, 4 * limbScale], [0, 5.5 * limbScale, 0], [6 * limbScale, armPivotY, 0], lArmRot, charRot, cam, false);

        // Right & Left Legs (crossed/relaxed stance when leaning on card, dynamic stride during spin)
        const legPivotY = headY + 4 + bodyH;
        const rLegRot = isLeaning ? [0.18 * leanBlend, 0, 0.08 * leanBlend] : [walkWave, 0, 0];
        const lLegRot = isLeaning ? [-0.22 * leanBlend, 0, -0.06 * leanBlend] : [-walkWave, 0, 0];
        buildBoxQuads(quads, atlas.rightLeg, [4 * limbScale, 12 * limbScale, 4 * limbScale], [0, 6 * limbScale, 0], [-2 * limbScale, legPivotY, 0], rLegRot, charRot, cam, false);
        buildBoxQuads(quads, atlas.leftLeg, [4 * limbScale, 12 * limbScale, 4 * limbScale], [0, 6 * limbScale, 0], [2 * limbScale, legPivotY, 0], lLegRot, charRot, cam, false);
      }

      // Painter's algorithm sort (back-to-front)
      quads.sort((a, b) => a.z - b.z);
      for (const q of quads) {
        drawTexturedQuad(ctx, q.img, q.pts, q.shade);
      }

      // Draw Minecraft Fireworks & Netherite Slash FX on top
      fx.updateAndDraw(ctx);

      if (now < totalEnd || fx.hasActive()) {
        if (now >= totalEnd && img.style.opacity === '0') {
          img.style.opacity = prevOpacity;
          if (card) card.classList.remove('mc-morph-card-active', 'is-vip', 'mc-morph-card-hit', 'mc-morph-card-lean');
          hitbox.remove();
        }
        requestAnimationFrame(frame);
      } else {
        img.style.opacity = prevOpacity;
        if (card) card.classList.remove('mc-morph-card-active', 'is-vip', 'mc-morph-card-hit', 'mc-morph-card-lean');
        hitbox.remove();
        canvas.remove();
        activeSession = null;
      }
    }

    requestAnimationFrame(frame);
  }

  // Global delegated hover listeners for EVERY player head on the website
  document.addEventListener('pointerover', (e) => {
    const img = e.target && e.target.closest ? e.target.closest('img[src*="mc-heads.net/avatar/"]') : null;
    if (!img || img === hoverTarget) return;
    startChargeOnImg(img);
  });

  document.addEventListener('pointerout', (e) => {
    if (!hoverTarget) return;
    const img = e.target && e.target.closest ? e.target.closest('img[src*="mc-heads.net/avatar/"]') : null;
    if (img === hoverTarget) {
      hoverTarget = null;
      removeChargeOverlay();
    }
  });
})();
