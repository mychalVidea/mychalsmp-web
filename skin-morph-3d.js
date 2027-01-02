/* ==========================================================================
   MYCHAL SMP — Native WebGL 3D Minecraft Skin Morph, 3D Vanilla Netherite Sword
   & Minecraft Fireworks Engine
   - Real hardware WebGL Z-buffer (zero seams, pixel-perfect NEAREST textures)
   - Full 64x64 skin + outer layers (Hat, Jacket, Sleeves, Pants) via minotar.net
   - Real vanilla imgs/netherite_sword.png extruded into a 3D Minecraft item
   - Network Curve cubic-bezier(.05, 1, 1, .55) 3s charge ring + card lean/hit
   - Minecraft Firework Rockets & pixel explosions for SMP+ and higher
   ========================================================================== */
(() => {
  'use strict';

  const HOVER_CHARGE_MS = 3000;
  const MORPH_IN_MS = 620;
  const LEAN_PHASE_MS = 1150;
  const SHOWCASE_MS = 4500;
  const MORPH_OUT_MS = 620;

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
  // 1. INJECT CSS (CHARGE RING + CARD PHYSICS)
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
      stroke-width: 2.6;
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
      transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 260ms ease !important;
      box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.2), 0 0 0 1px rgba(10, 103, 229, 0.5), 0 12px 30px rgba(10, 103, 229, 0.2) !important;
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
  // 2. PROCEDURAL WEB AUDIO SFX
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
      const bufSize = Math.floor(ctx.sampleRate * 0.13);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.6);
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.12);
      filter.Q.value = 1.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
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
      osc.frequency.exponentialRampToValueAtTime(940, now + 0.22);
      gain.gain.setValueAtTime(0.024, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.24);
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
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2.2);
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(980, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.22);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      noise.start(now);
    } catch {}
  }

  // ==========================================
  // 3. IMAGE LOADERS (REAL SKIN + VANILLA SWORD)
  // ==========================================
  const skinImgCache = new Map();
  let swordImgPromise = null;

  function loadCorsImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed: ' + url));
      img.src = url;
    });
  }

  function loadPlayerSkinImage(nick) {
    const key = String(nick || 'MHF_Steve').trim().toLowerCase();
    if (skinImgCache.has(key)) return Promise.resolve(skinImgCache.get(key));

    const enc = encodeURIComponent(nick || 'MHF_Steve');
    // minotar.net vrací reálný skin hráče (s CORS *), mc-heads jako záloha
    return loadCorsImage(`https://minotar.net/skin/${enc}`)
      .catch(() => loadCorsImage(`https://mc-heads.net/skin/${enc}`))
      .then((img) => {
        // Normalizovat na 64x64 canvas (podpora i pro 64x32 legacy skiny)
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        const isLegacy = img.height === 32;
        g.drawImage(img, 0, 0, img.width, img.height, 0, 0, 64, isLegacy ? 32 : 64);
        if (isLegacy) {
          // Kopírovat pravou ruku/nohu do levých slotů pro 64x32 skiny
          g.drawImage(c, 40, 16, 16, 16, 32, 48, 16, 16);
          g.drawImage(c, 0, 16, 16, 16, 16, 48, 16, 16);
        }
        skinImgCache.set(key, c);
        return c;
      })
      .catch(() => null);
  }

  function loadVanillaSwordImage() {
    if (!swordImgPromise) {
      swordImgPromise = loadCorsImage('imgs/netherite_sword.png?v=20261206').catch(() => null);
    }
    return swordImgPromise;
  }

  // ==========================================
  // 4. MINIMAL 4x4 MATRIX MATH FOR WEBGL
  // ==========================================
  const M4 = {
    identity: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
    multiply(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          o[c * 4 + r] =
            a[0 * 4 + r] * b[c * 4 + 0] +
            a[1 * 4 + r] * b[c * 4 + 1] +
            a[2 * 4 + r] * b[c * 4 + 2] +
            a[3 * 4 + r] * b[c * 4 + 3];
        }
      }
      return o;
    },
    perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ]);
    },
    translate(x, y, z) {
      return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
    },
    scale(x, y, z) {
      return new Float32Array([x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]);
    },
    rotX(a) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]);
    },
    rotY(a) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]);
    },
    rotZ(a) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]);
    }
  };

  // ==========================================
  // 5. WEBGL GEOMETRY BUILDERS (MINECRAFT BOX + 3D EXTRUDED VANILLA SWORD)
  // ==========================================
  function pushQuad(pos, norm, uv, p0, p1, p2, p3, n, u0, v0, u1, v1) {
    // Two triangles: (p0, p1, p2) and (p0, p2, p3)
    const verts = [
      [p0, u0, v0], [p1, u1, v0], [p2, u1, v1],
      [p0, u0, v0], [p2, u1, v1], [p3, u0, v1]
    ];
    for (const [p, u, v] of verts) {
      pos.push(p[0], p[1], p[2]);
      norm.push(n[0], n[1], n[2]);
      uv.push(u, v);
    }
  }

  function createMinecraftBoxGeometry(w, h, d, texX, texY, ox = 0, oy = 0, oz = 0, inflate = 0) {
    const pos = [], norm = [], uv = [];
    const tw = 64, th = 64;
    const hw = w / 2 + inflate, hh = h / 2 + inflate, hd = d / 2 + inflate;

    const x0 = ox - hw, x1 = ox + hw;
    const y0 = oy - hh, y1 = oy + hh; // +Y is UP in WebGL!
    const z0 = oz - hd, z1 = oz + hd; // +Z is FRONT (facing camera)

    // UV helper (Minecraft skin Y=0 is top)
    const faceUV = (ux, uy, uw, uh) => [ux / tw, uy / th, (ux + uw) / tw, (uy + uh) / th];

    // Front (+Z): (texX + d, texY + d, w, h)
    let [u0, v0, u1, v1] = faceUV(texX + d, texY + d, w, h);
    pushQuad(pos, norm, uv, [x0,y1,z1], [x1,y1,z1], [x1,y0,z1], [x0,y0,z1], [0,0,1], u0, v0, u1, v1);

    // Back (-Z): (texX + d + w + d, texY + d, w, h)
    [u0, v0, u1, v1] = faceUV(texX + d + w + d, texY + d, w, h);
    pushQuad(pos, norm, uv, [x1,y1,z0], [x0,y1,z0], [x0,y0,z0], [x1,y0,z0], [0,0,-1], u0, v0, u1, v1);

    // Top (+Y): (texX + d, texY, w, d)
    [u0, v0, u1, v1] = faceUV(texX + d, texY, w, d);
    pushQuad(pos, norm, uv, [x0,y1,z0], [x1,y1,z0], [x1,y1,z1], [x0,y1,z1], [0,1,0], u0, v0, u1, v1);

    // Bottom (-Y): (texX + d + w, texY, w, d)
    [u0, v0, u1, v1] = faceUV(texX + d + w, texY, w, d);
    pushQuad(pos, norm, uv, [x0,y0,z1], [x1,y0,z1], [x1,y0,z0], [x0,y0,z0], [0,-1,0], u0, v0, u1, v1);

    // Right (-X from viewer's perspective): (texX, texY + d, d, h)
    [u0, v0, u1, v1] = faceUV(texX, texY + d, d, h);
    pushQuad(pos, norm, uv, [x0,y1,z0], [x0,y1,z1], [x0,y0,z1], [x0,y0,z0], [-1,0,0], u0, v0, u1, v1);

    // Left (+X from viewer's perspective): (texX + d + w, texY + d, d, h)
    [u0, v0, u1, v1] = faceUV(texX + d + w, texY + d, d, h);
    pushQuad(pos, norm, uv, [x1,y1,z1], [x1,y1,z0], [x1,y0,z0], [x1,y0,z1], [1,0,0], u0, v0, u1, v1);

    return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  // Extrudes the real 16x16 vanilla netherite_sword.png into a genuine 3D thick Minecraft item!
  function createExtrudedItemGeometry(img, itemSize = 14.5, thickness = 1.0) {
    const pos = [], norm = [], uv = [];
    const c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, 16, 16);
    const data = g.getImageData(0, 0, 16, 16).data;
    const solid = (x, y) => x >= 0 && x < 16 && y >= 0 && y < 16 && data[(y * 16 + x) * 4 + 3] > 20;

    const px = itemSize / 16;
    const ht = thickness / 2;
    // Place sword in the YZ plane extending forward (+Z) and up (+Y) from handle at (0, 0, 0)
    // Texture: (0, 15) = hilt bottom-left -> (z=0, y=0); (15, 0) = tip top-right -> (z=+itemSize, y=+itemSize)
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (!solid(x, y)) continue;
        const z0 = x * px;
        const z1 = (x + 1) * px;
        const y1 = (16 - y) * px;
        const y0 = (15 - y) * px;
        const u0 = x / 16, u1 = (x + 1) / 16;
        const v0 = y / 16, v1 = (y + 1) / 16;

        // Right side (+X) & Left side (-X) of the blade
        pushQuad(pos, norm, uv, [ht,y1,z0], [ht,y1,z1], [ht,y0,z1], [ht,y0,z0], [1,0,0], u0, v0, u1, v1);
        pushQuad(pos, norm, uv, [-ht,y1,z1], [-ht,y1,z0], [-ht,y0,z0], [-ht,y0,z1], [-1,0,0], u1, v0, u0, v1);

        // Extruded rim walls where neighbor pixel is transparent!
        if (!solid(x, y - 1)) pushQuad(pos, norm, uv, [-ht,y1,z0], [ht,y1,z0], [ht,y1,z1], [-ht,y1,z1], [0,1,0], u0, v0, u1, v1);
        if (!solid(x, y + 1)) pushQuad(pos, norm, uv, [-ht,y0,z1], [ht,y0,z1], [ht,y0,z0], [-ht,y0,z0], [0,-1,0], u0, v0, u1, v1);
        if (!solid(x + 1, y)) pushQuad(pos, norm, uv, [ht,y1,z1], [-ht,y1,z1], [-ht,y0,z1], [ht,y0,z1], [0,0,1], u0, v0, u1, v1);
        if (!solid(x - 1, y)) pushQuad(pos, norm, uv, [-ht,y1,z0], [ht,y1,z0], [ht,y0,z0], [-ht,y0,z0], [0,0,-1], u0, v0, u1, v1);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  // ==========================================
  // 6. WEBGL RENDERER CLASS
  // ==========================================
  class MinecraftWebGLRenderer {
    constructor(canvas, skinCanvas, swordImg) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
      if (!gl) throw new Error('WebGL unavailable');
      this.gl = gl;

      const vsSrc = `
        attribute vec3 aPos;
        attribute vec3 aNorm;
        attribute vec2 aUv;
        uniform mat4 uMvp;
        uniform mat4 uModel;
        varying vec2 vUv;
        varying vec3 vNorm;
        void main() {
          gl_Position = uMvp * vec4(aPos, 1.0);
          vUv = aUv;
          vNorm = normalize(mat3(uModel) * aNorm);
        }
      `;
      const fsSrc = `
        precision mediump float;
        uniform sampler2D uTex;
        uniform float uGlintTime;
        varying vec2 vUv;
        varying vec3 vNorm;
        void main() {
          vec4 tex = texture2D(uTex, vUv);
          if (tex.a < 0.1) discard;
          vec3 lightDir = normalize(vec3(0.45, 0.75, 0.65));
          float diff = max(dot(normalize(vNorm), lightDir), 0.0);
          float shade = 0.68 + 0.36 * diff;
          vec3 col = tex.rgb * shade;
          if (uGlintTime > 0.0) {
            float wave = sin((vUv.x + vUv.y) * 14.0 - uGlintTime * 5.0);
            float glint = smoothstep(0.65, 1.0, wave) * 0.28;
            col += vec3(0.68, 0.35, 0.98) * glint;
          }
          gl_FragColor = vec4(col, tex.a);
        }
      `;

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      this.prog = prog;

      this.locPos = gl.getAttribLocation(prog, 'aPos');
      this.locNorm = gl.getAttribLocation(prog, 'aNorm');
      this.locUv = gl.getAttribLocation(prog, 'aUv');
      this.uMvp = gl.getUniformLocation(prog, 'uMvp');
      this.uModel = gl.getUniformLocation(prog, 'uModel');
      this.uGlint = gl.getUniformLocation(prog, 'uGlintTime');

      this.skinTex = this.uploadTexture(skinCanvas);
      this.swordTex = swordImg ? this.uploadTexture(swordImg) : null;

      // Build all Minecraft body parts (base + 2nd outer skin layer!)
      this.parts = {
        head: this.uploadMesh(createMinecraftBoxGeometry(8, 8, 8, 0, 0, 0, 4, 0, 0)),
        hat: this.uploadMesh(createMinecraftBoxGeometry(8, 8, 8, 32, 0, 0, 4, 0, 0.42)),
        body: this.uploadMesh(createMinecraftBoxGeometry(8, 12, 4, 16, 16, 0, 0, 0, 0)),
        jacket: this.uploadMesh(createMinecraftBoxGeometry(8, 12, 4, 16, 32, 0, 0, 0, 0.28)),
        rArm: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 40, 16, 0, -4, 0, 0)),
        rSleeve: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 40, 32, 0, -4, 0, 0.26)),
        lArm: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 32, 48, 0, -4, 0, 0)),
        lSleeve: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 48, 48, 0, -4, 0, 0.26)),
        rLeg: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 0, 16, 0, -6, 0, 0)),
        rPants: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 0, 32, 0, -6, 0, 0.26)),
        lLeg: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 16, 48, 0, -6, 0, 0)),
        lPants: this.uploadMesh(createMinecraftBoxGeometry(4, 12, 4, 0, 48, 0, -6, 0, 0.26)),
        sword: swordImg ? this.uploadMesh(createExtrudedItemGeometry(swordImg, 15.5, 1.0)) : null
      };

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }

    uploadTexture(source) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      return tex;
    }

    uploadMesh(geo) {
      const gl = this.gl;
      const makeBuf = (arr) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        return b;
      };
      return { pos: makeBuf(geo.pos), norm: makeBuf(geo.norm), uv: makeBuf(geo.uv), count: geo.count };
    }

    drawMesh(mesh, modelMat, vpMat, tex, glintTime = 0) {
      if (!mesh || !tex) return;
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniformMatrix4fv(this.uModel, false, modelMat);
      gl.uniformMatrix4fv(this.uMvp, false, M4.multiply(vpMat, modelMat));
      gl.uniform1f(this.uGlint, glintTime);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pos);
      gl.enableVertexAttribArray(this.locPos);
      gl.vertexAttribPointer(this.locPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.norm);
      gl.enableVertexAttribArray(this.locNorm);
      gl.vertexAttribPointer(this.locNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uv);
      gl.enableVertexAttribArray(this.locUv);
      gl.vertexAttribPointer(this.locUv, 2, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }

    render(pose) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = this.canvas.width / Math.max(1, this.canvas.height);
      const proj = M4.perspective((38 * Math.PI) / 180, aspect, 0.5, 400);
      const view = M4.translate(0, -1, -68);
      const vp = M4.multiply(proj, view);

      let root = M4.identity();
      root = M4.multiply(root, M4.translate(0, pose.yOffset || 0, 0));
      root = M4.multiply(root, M4.scale(pose.scale, pose.scale, pose.scale));
      root = M4.multiply(root, M4.rotY(pose.rotY));
      root = M4.multiply(root, M4.rotX(pose.rotX));

      const m = pose.morph;
      // Head sits at y = +6 when fully unfolded, y = 0 when folded into 2D avatar
      let headMat = M4.multiply(root, M4.translate(0, 6 * m, 0));
      if (pose.headYaw) headMat = M4.multiply(headMat, M4.rotY(pose.headYaw));
      if (pose.headPitch) headMat = M4.multiply(headMat, M4.rotX(pose.headPitch));
      this.drawMesh(this.parts.head, headMat, vp, this.skinTex, 0);
      this.drawMesh(this.parts.hat, headMat, vp, this.skinTex, 0);

      if (m > 0.05) {
        const ls = Math.min(1, (m - 0.05) / 0.95);
        const bodyMat = M4.multiply(root, M4.multiply(M4.translate(0, 6 * m - 6 * ls, 0), M4.scale(ls, ls, ls)));
        this.drawMesh(this.parts.body, bodyMat, vp, this.skinTex, 0);
        this.drawMesh(this.parts.jacket, bodyMat, vp, this.skinTex, 0);

        const shoulderY = 6 * m - 2 * ls;

        // Right Arm (-X side) + 3D Vanilla Netherite Sword!
        let rArmMat = M4.multiply(root, M4.translate(-6 * ls, shoulderY, 0));
        rArmMat = M4.multiply(rArmMat, M4.rotX(pose.rArmPitch));
        rArmMat = M4.multiply(rArmMat, M4.rotZ(pose.rArmRoll));
        rArmMat = M4.multiply(rArmMat, M4.scale(ls, ls, ls));
        this.drawMesh(this.parts.rArm, rArmMat, vp, this.skinTex, 0);
        this.drawMesh(this.parts.rSleeve, rArmMat, vp, this.skinTex, 0);

        if (this.parts.sword && this.swordTex) {
          // Pravý Minecraft 3rd-person úchop: jílec v dlani (-9.2), čepel míří DOPŘEDU (+Z) a mírně ven od těla
          let swMat = M4.multiply(rArmMat, M4.translate(-0.4, -9.2, 2.2));
          swMat = M4.multiply(swMat, M4.rotX(0.42));
          swMat = M4.multiply(swMat, M4.rotY(-0.12));
          this.drawMesh(this.parts.sword, swMat, vp, this.swordTex, pose.glintTime);
        }

        // Left Arm (+X side)
        let lArmMat = M4.multiply(root, M4.translate(6 * ls, shoulderY, 0));
        lArmMat = M4.multiply(lArmMat, M4.rotX(pose.lArmPitch));
        lArmMat = M4.multiply(lArmMat, M4.rotZ(pose.lArmRoll));
        lArmMat = M4.multiply(lArmMat, M4.scale(ls, ls, ls));
        this.drawMesh(this.parts.lArm, lArmMat, vp, this.skinTex, 0);
        this.drawMesh(this.parts.lSleeve, lArmMat, vp, this.skinTex, 0);

        // Right & Left Legs
        const hipY = 6 * m - 12 * ls;
        let rLegMat = M4.multiply(root, M4.translate(-2 * ls, hipY, 0));
        rLegMat = M4.multiply(rLegMat, M4.rotX(pose.rLegPitch));
        rLegMat = M4.multiply(rLegMat, M4.rotZ(pose.rLegRoll));
        rLegMat = M4.multiply(rLegMat, M4.scale(ls, ls, ls));
        this.drawMesh(this.parts.rLeg, rLegMat, vp, this.skinTex, 0);
        this.drawMesh(this.parts.rPants, rLegMat, vp, this.skinTex, 0);

        let lLegMat = M4.multiply(root, M4.translate(2 * ls, hipY, 0));
        lLegMat = M4.multiply(lLegMat, M4.rotX(pose.lLegPitch));
        lLegMat = M4.multiply(lLegMat, M4.rotZ(pose.lLegRoll));
        lLegMat = M4.multiply(lLegMat, M4.scale(ls, ls, ls));
        this.drawMesh(this.parts.lLeg, lLegMat, vp, this.skinTex, 0);
        this.drawMesh(this.parts.lPants, lLegMat, vp, this.skinTex, 0);
      }
    }
  }

  // ==========================================
  // 7. MINECRAFT FIREWORKS & SWEEP FX OVERLAY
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
        vy: -7.8 - Math.random() * 2.4,
        targetY,
        colorA: colorA || FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)],
        colorB: colorB || '#ffffff',
        age: 0
      });
    }

    spawnBurst(x, y, colorA, colorB) {
      playFireworkBlastSfx();
      const count = 48;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = 1.6 + Math.random() * 4.5;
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
      for (let i = 0; i < 12; i++) {
        const ang = (Math.random() - 0.5) * Math.PI * 1.1;
        const sp = 2.0 + Math.random() * 3.2;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 26,
          y: cy + (Math.random() - 0.5) * 18,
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
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.x += r.vx; r.y += r.vy; r.vy *= 0.985; r.age++;
        this.particles.push({
          x: r.x + (Math.random() - 0.5) * 3, y: r.y + 4,
          vx: (Math.random() - 0.5) * 0.6, vy: 0.7 + Math.random() * 0.6,
          size: 3, color: Math.random() > 0.4 ? '#fde68a' : '#ffffff',
          life: 0.75, decay: 0.06, twinkle: false
        });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(r.x - 2, r.y - 5, 4, 8);
        ctx.fillStyle = r.colorA;
        ctx.fillRect(r.x - 2, r.y - 5, 4, 3);
        if (r.y <= r.targetY || r.age > 34) {
          this.spawnBurst(r.x, r.y, r.colorA, r.colorB);
          this.rockets.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.94; p.vy = p.vy * 0.94 + 0.09;
        p.life -= p.decay;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        if (p.twinkle && p.life < 0.45 && Math.floor(p.life * 32) % 2 === 0) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
        ctx.restore();
      }

      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const s = this.slashes[i];
        s.life -= 0.065;
        if (s.life <= 0) { this.slashes.splice(i, 1); continue; }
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
  // 8. HOVER CONTROLLER & MORPH SESSION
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

    // Preload real skin + vanilla Netherite sword immediately during 3s hover!
    loadPlayerSkinImage(nick);
    loadVanillaSwordImage();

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
    const [skinCanvas, swordImg] = await Promise.all([loadPlayerSkinImage(nick), loadVanillaSwordImage()]);
    if (!skinCanvas || !document.body.contains(img)) return;

    const card = img.closest('.vote-top-item, .player-card, .leaderboard-row, .lb-row, .stat-card');
    if (card) {
      card.classList.add('mc-morph-card-active');
      if (isVip) card.classList.add('is-vip');
    }

    // Dedicated HiDPI WebGL Canvas for the 3D character (260x280 centered on character)
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const glW = 260, glH = 280;
    const glCanvas = document.createElement('canvas');
    glCanvas.width = Math.floor(glW * dpr);
    glCanvas.height = Math.floor(glH * dpr);
    glCanvas.style.cssText = `position:fixed;width:${glW}px;height:${glH}px;z-index:9998;pointer-events:none;filter:drop-shadow(0 12px 18px rgba(0,0,0,0.45));`;
    document.body.appendChild(glCanvas);

    let renderer;
    try {
      renderer = new MinecraftWebGLRenderer(glCanvas, skinCanvas, swordImg);
    } catch {
      glCanvas.remove();
      if (card) card.classList.remove('mc-morph-card-active', 'is-vip');
      return;
    }

    // Full-screen 2D Canvas overlay for Minecraft Fireworks & Sweep Slash arcs
    const fxCanvas = document.createElement('canvas');
    fxCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;pointer-events:none;';
    fxCanvas.width = Math.floor(window.innerWidth * dpr);
    fxCanvas.height = Math.floor(window.innerHeight * dpr);
    const fxCtx = fxCanvas.getContext('2d');
    fxCtx.scale(dpr, dpr);
    document.body.appendChild(fxCanvas);

    const hitbox = document.createElement('div');
    hitbox.style.cssText = 'position:fixed;z-index:10000;cursor:pointer;border-radius:var(--radius-control);corner-shape:var(--corner-shape,squircle);';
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
    const fireworkTimes = isVip ? [600, 1300, 2100, 2900] : [];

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
      fx.spawnSlash(rect.left + rect.width * 0.52, rect.top + rect.height * 0.52, 58, Math.random() > 0.5);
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
      const actionT = showElapsed / 1000; // 0.0s .. 4.5s
      const isLeaning = phase === 'showcase' && showElapsed < 1100;
      const leanBlend = isLeaning ? Math.sin((showElapsed / 1100) * Math.PI) : 0;

      if (card) card.classList.toggle('mc-morph-card-lean', isLeaning && leanBlend > 0.2);

      // Přirozené stání na horní hraně karty + živé kroky, doskok a výskok při otočce
      const baseScale = Math.max(0.45, rect.width / 46);
      const targetScale = 1.05;
      const scale = baseScale + (targetScale - baseScale) * m;
      const standCy = Math.max(125, cardRect.top - 78);

      let stepX = 0;
      let jumpY = 0;
      let rotY = 0;
      let rotX = 0;
      let headYaw = 0;
      let headPitch = 0;

      // Poznámka ke znaménkům v M4.rotX: záporné rotX zvedá ruku/nohu DOPŘEDU (+Z)!
      const breathe = Math.sin(elapsed * 0.0045);
      let rArmPitch = -0.35 * m + breathe * 0.04;
      let rArmRoll = -0.08 * m - breathe * 0.03;
      let lArmPitch = breathe * 0.04;
      let lArmRoll = 0.08 * m + breathe * 0.03;
      let rLegPitch = 0, rLegRoll = 0;
      let lLegPitch = 0, lLegRoll = 0;

      const mouseBiasX = Math.max(-0.38, Math.min(0.38, (mouseX - headCx) / 360));
      const mouseBiasY = Math.max(-0.22, Math.min(0.22, (mouseY - standCy) / 360));

      if (phase === 'in') {
        // Vyskočení z 2D hlavy s lehkým obloučkem a dopadem na kartu
        jumpY = -Math.sin(m * Math.PI) * 18;
        rotY = m * 0.25;
        rotX = Math.sin(m * Math.PI) * 0.12;
        rArmPitch = -0.65 * m;
        lArmPitch = -0.4 * Math.sin(m * Math.PI);
      } else if (phase === 'showcase') {
        if (actionT < 1.1) {
          // 1. Přirozené rozhlédnutí + opření levou rukou o kartu + tasení Netherite meče
          const t = actionT / 1.1;
          stepX = Math.sin(t * Math.PI) * 6;
          jumpY = leanBlend * 4;
          rotY = 0.25 + Math.sin(t * Math.PI) * 0.18 + mouseBiasX * 0.3;
          rotX = 0.12 * leanBlend;
          headYaw = Math.sin(t * Math.PI * 2) * 0.35 + mouseBiasX * 0.65;
          headPitch = -0.06 + mouseBiasY * 0.45;
          lArmPitch = -0.45 * leanBlend;
          lArmRoll = 0.48 * leanBlend;
          rArmPitch = -0.35 - 0.55 * easeInOutCubic(t);
          rArmRoll = -0.14;
          rLegPitch = -0.14 * leanBlend;
          lLegPitch = 0.16 * leanBlend;
        } else if (actionT < 2.15) {
          // 2. Krok do strany + prudký seknutý úder Netherite mečem s torzí těla!
          const t = (actionT - 1.1) / 1.05;
          stepX = Math.sin(t * Math.PI) * 14;
          const stride = Math.sin(t * Math.PI * 2) * 0.45;
          rLegPitch = stride;
          lLegPitch = -stride;
          lArmPitch = -stride * 0.7;

          if (t < 0.35) {
            // Nápřah
            const w = easeInOutCubic(t / 0.35);
            rotY = 0.25 - w * 0.55;
            rArmPitch = -0.9 - w * 1.15; // vysoko nad hlavu dopředu (-2.05)
            rArmRoll = -0.22 * w;
          } else if (t < 0.65) {
            // Rychlý švih dolů + zásah karty
            const s = (t - 0.35) / 0.30;
            if (lastSwingIdx < 1) {
              lastSwingIdx = 1;
              playSwordSlashSfx();
              triggerCardHitRecoil();
              fx.spawnSlash(headCx + 24, cardRect.top - 22, 58, false);
            }
            rotY = -0.30 + easeOutExpo(s) * 0.85;
            rotX = Math.sin(s * Math.PI) * 0.18;
            rArmPitch = -2.05 + easeOutExpo(s) * 1.75; // dolů před sebe (-0.30)
            rArmRoll = -0.22 + s * 0.38;
          } else {
            // Plynulý návrat do střehu
            const r = (t - 0.65) / 0.35;
            rotY = 0.55 - r * 0.35;
            rArmPitch = -0.30 - r * 0.45;
            rArmRoll = 0.16 - r * 0.28;
          }
          headYaw = -rotY * 0.45 + mouseBiasX * 0.4;
          headPitch = mouseBiasY * 0.35;
        } else if (actionT < 3.25) {
          // 3. Jeden svižný akční výskok s 360° otočkou a kritickým sekem (žádné tupé točení dokola!)
          const t = (actionT - 2.15) / 1.10;
          const spin = easeInOutCubic(t);
          jumpY = -Math.sin(t * Math.PI) * 28;
          rotY = 0.20 + spin * Math.PI * 2;
          rotX = Math.sin(t * Math.PI) * 0.14;
          rArmPitch = -1.65 + Math.sin(t * Math.PI) * 0.95;
          rArmRoll = -0.32;
          lArmPitch = -0.55 * Math.sin(t * Math.PI);
          lArmRoll = 0.35 * Math.sin(t * Math.PI);
          rLegPitch = -0.35 * Math.sin(t * Math.PI);
          lLegPitch = 0.35 * Math.sin(t * Math.PI);

          if (t >= 0.48 && lastSwingIdx < 2) {
            lastSwingIdx = 2;
            playSwordSlashSfx();
            triggerCardHitRecoil();
            fx.spawnSlash(headCx - 16, cardRect.top - 28, 62, true);
          }
        } else {
          // 4. Vítězný postoj směrem k uživateli — zvednutý meč, sledování kurzoru, kývnutí
          const t = Math.min(1, (actionT - 3.25) / 1.25);
          rotY = 0.20 + mouseBiasX * 0.45;
          rotX = -0.04;
          headYaw = mouseBiasX * 0.65;
          headPitch = Math.sin(t * Math.PI * 2) * 0.08 + mouseBiasY * 0.4;
          rArmPitch = -1.25 + Math.sin(t * Math.PI * 2) * 0.12;
          rArmRoll = -0.22;
          lArmPitch = -0.12 + breathe * 0.05;
          lArmRoll = 0.12;
          rLegPitch = -0.06;
          lLegPitch = 0.06;
        }

        // Manuální kliknutí uživatele na postavu = okamžitý extra úder
        if (now < manualSwingEnd) {
          const mp = 1 - (manualSwingEnd - now) / 380;
          rArmPitch = -2.05 + Math.sin(mp * Math.PI) * 1.85;
          rArmRoll = -0.35 + Math.sin(mp * Math.PI) * 0.5;
          rotX = Math.sin(mp * Math.PI) * 0.16;
        }

        while (fireworksLaunched < fireworkTimes.length && showElapsed >= fireworkTimes[fireworksLaunched]) {
          const side = fireworksLaunched % 2 === 0 ? -1 : 1;
          const fxX = headCx + side * (58 + Math.random() * 44);
          const fxY = cardRect.top + 4;
          const targetY = Math.max(48, standCy - 95 - Math.random() * 65);
          const cA = FIREWORK_PALETTE[fireworksLaunched % FIREWORK_PALETTE.length];
          const cB = FIREWORK_PALETTE[(fireworksLaunched + 2) % FIREWORK_PALETTE.length];
          fx.spawnRocket(fxX, fxY, targetY, cA, cB);
          fireworksLaunched++;
        }
      } else {
        // Plynulé srovnání na 0° a zasunutí zpět do 2D hlavy
        const outT = Math.min(1, (now - morphOutStart) / MORPH_OUT_MS);
        const k = 1 - easeInOutCubic(outT);
        rotY = 0.20 * k;
        rotX = -0.04 * k;
        rArmPitch = -0.65 * k;
        jumpY = -Math.sin(outT * Math.PI) * 12;
      }

      const cx = headCx + stepX * m;
      const cy = headCy + (standCy - headCy) * m + jumpY;

      glCanvas.style.left = `${cx - glW / 2}px`;
      glCanvas.style.top = `${cy - glH / 2}px`;
      hitbox.style.left = `${cx - 58}px`;
      hitbox.style.top = `${cy - 78}px`;
      hitbox.style.width = '116px';
      hitbox.style.height = '168px';
      hitbox.style.pointerEvents = phase === 'showcase' ? 'auto' : 'none';

      if (now < totalEnd) {
        renderer.render({
          scale,
          morph: m,
          rotY,
          rotX,
          yOffset: 0,
          headYaw,
          headPitch,
          rArmPitch,
          rArmRoll,
          lArmPitch,
          lArmRoll,
          rLegPitch,
          rLegRoll,
          lLegPitch,
          lLegRoll,
          glintTime: elapsed / 1000
        });
      } else {
        glCanvas.style.display = 'none';
      }

      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      fx.updateAndDraw(fxCtx);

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
        glCanvas.remove();
        fxCanvas.remove();
        activeSession = null;
      }
    }

    requestAnimationFrame(frame);
  }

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
