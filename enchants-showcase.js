/* ==========================================================================
   MYCHAL SMP — Custom Enchants Editorial Showcase
   - Authentic vanilla 26.3 block / item / Steve / HUD textures
   - Resource pack enchanted book sprites
   - Apple-style scroll-driven sticky stage (desktop), contained card (mobile)
   - Text-free scenes; enchant switch = instant snap + animated morph
   ========================================================================== */
(function () {
  'use strict';

  const ENCHANTS = {
    harvester:   { id: 'harvester',   accent: '#21DE00', maxLevel: 1, defaultLevel: 1, books: { 1: 'imgs/enchants/harvester_1.png?v=20270101_books_v3' } },
    delving:     { id: 'delving',     accent: '#f59e0b', maxLevel: 1, defaultLevel: 1, books: { 1: 'imgs/enchants/delving_1.png?v=20270101_books_v3' } },
    cleaving:    { id: 'cleaving',    accent: '#38bdf8', maxLevel: 1, defaultLevel: 1, books: { 1: 'imgs/enchants/cleaving_1.png?v=20270101_books_v3' } },
    dampening:   { id: 'dampening',   accent: '#818cf8', maxLevel: 3, defaultLevel: 3, books: { 1: 'imgs/enchants/dampening_1.png?v=20270101_books_v3', 2: 'imgs/enchants/dampening_1.png?v=20270101_books_v3', 3: 'imgs/enchants/dampening_1.png?v=20270101_books_v3' } },
    resurgence:  { id: 'resurgence',  accent: '#eab308', maxLevel: 1, defaultLevel: 1, books: { 1: 'imgs/enchants/resurgence_1.png?v=20270101_books_v3' } },
    second_wind: { id: 'second_wind', accent: '#22d3ee', maxLevel: 2, defaultLevel: 2, books: { 1: 'imgs/enchants/second_wind_1.png?v=20270101_books_v3', 2: 'imgs/enchants/second_wind_2.png?v=20270101_books_v3' } }
  };

  const ROMAN = ['', 'I', 'II', 'III'];
  const TRANSITION_MS = 480;

  // ==========================================================================
  // VANILLA 26.3 TEXTURE ATLAS & BIOME TINTING
  // ==========================================================================
  const V = 'imgs/enchants/vanilla/';
  const TEX_URLS = {
    axe: V + 'netherite_axe.png',
    pick: V + 'netherite_pickaxe.png',
    spear: V + 'netherite_spear.png',
    spearHand: V + 'netherite_spear_in_hand.png',
    elytra: V + 'elytra.png',
    totem: V + 'totem_of_undying.png',
    diamond: V + 'diamond.png',
    apple: V + 'apple.png',
    windCharge: V + 'wind_charge.png',
    steve: V + 'steve.png',
    oak_log: V + 'oak_log.png',
    oak_log_top: V + 'oak_log_top.png',
    oak_leaves: V + 'oak_leaves.png',
    oak_planks: V + 'oak_planks.png',
    grass_top: V + 'grass_block_top.png',
    grass_side: V + 'grass_block_side.png',
    grass_side_overlay: V + 'grass_block_side_overlay.png',
    dirt: V + 'dirt.png',
    stone: V + 'stone.png',
    deepslate: V + 'deepslate.png',
    deepslate_top: V + 'deepslate_top.png',
    deepslate_diamond_ore: V + 'deepslate_diamond_ore.png',
    end_stone: V + 'end_stone.png',
    end_stone_bricks: V + 'end_stone_bricks.png',
    purpur_block: V + 'purpur_block.png',
    purpur_pillar: V + 'purpur_pillar_side.png',
    purpur_pillar_top: V + 'purpur_pillar_top.png',
    firework_rocket: V + 'firework_rocket.png',
    obsidian: V + 'obsidian.png',
    chorus_plant: V + 'chorus_plant.png',
    chorus_flower: V + 'chorus_flower.png',
    crack2: V + 'destroy_stage_2.png',
    crack5: V + 'destroy_stage_5.png',
    crack8: V + 'destroy_stage_8.png',
    heart_container: V + 'heart_container.png',
    heart_full: V + 'heart_full.png',
    heart_half: V + 'heart_half.png',
    heart_absorbing: V + 'heart_absorbing_full.png',
    food_empty: V + 'food_empty.png',
    food_full: V + 'food_full.png',
    food_half: V + 'food_half.png',
    book_damp: 'imgs/enchants/dampening_1.png?v=20270101_books_v3',
    book_res: 'imgs/enchants/resurgence_1.png?v=20270101_books_v3',
    book_sw1: 'imgs/enchants/second_wind_1.png?v=20270101_books_v3',
    book_sw2: 'imgs/enchants/second_wind_2.png?v=20270101_books_v3'
  };

  const TEX = {};
  const COMPOSITED = {};

  function tintImage(img, hexColor) {
    if (!img || !img.complete || !img.naturalWidth) return null;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = hexColor;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0);
    return c;
  }

  function buildGrassSide() {
    const base = TEX.grass_side;
    const ov = TEX.grass_side_overlay;
    if (!base || !base.complete || !base.naturalWidth || !ov || !ov.complete || !ov.naturalWidth) return null;
    const tintedOv = tintImage(ov, '#79c05a');
    if (!tintedOv) return null;
    const c = document.createElement('canvas');
    c.width = base.naturalWidth;
    c.height = base.naturalHeight;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(base, 0, 0);
    g.drawImage(tintedOv, 0, 0);
    return c;
  }

  function getComposited(key) {
    if (COMPOSITED[key]) return COMPOSITED[key];
    let c = null;
    if (key === 'grass_top_tinted') c = tintImage(TEX.grass_top, '#79c05a');
    else if (key === 'grass_side_tinted') c = buildGrassSide();
    else if (key === 'oak_leaves_tinted') c = tintImage(TEX.oak_leaves, '#5ea83c');
    if (c) COMPOSITED[key] = c;
    return c;
  }

  function loadAllTextures(onAnyLoad) {
    Object.keys(TEX_URLS).forEach((k) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (typeof onAnyLoad === 'function') onAnyLoad();
      };
      img.src = TEX_URLS[k];
      TEX[k] = img;
    });
  }

  // ---- Math & Easing ----
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeOutQuart = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);
  const easeInCubic = (t) => Math.pow(clamp(t, 0, 1), 3);
  const easeSpringOut = easeOutQuart;

  function seededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // ==========================================================================
  // AFFINE-TEXTURE-MAPPED ISOMETRIC MINECRAFT VOXEL ENGINE
  // ==========================================================================
  function isoProject(gx, gy, gz, ox, oy, tileW, tileH) {
    return {
      x: ox + (gx - gz) * (tileW * 0.5),
      y: oy + (gx + gz) * (tileH * 0.5) - gy * (tileH * 1.06)
    };
  }

  function resolveBlockFaces(type) {
    switch (type) {
      case 'grass': {
        const side = getComposited('grass_side_tinted') || TEX.grass_side;
        return { top: getComposited('grass_top_tinted') || TEX.grass_top, left: side, right: side };
      }
      case 'log':
        return { top: TEX.oak_log_top, left: TEX.oak_log, right: TEX.oak_log };
      case 'leaves': {
        const lv = getComposited('oak_leaves_tinted') || TEX.oak_leaves;
        return { top: lv, left: lv, right: lv };
      }
      case 'planks':
        return { top: TEX.oak_planks, left: TEX.oak_planks, right: TEX.oak_planks };
      case 'stone':
        return { top: TEX.stone, left: TEX.stone, right: TEX.stone };
      case 'deepslate':
        return { top: TEX.deepslate_top, left: TEX.deepslate, right: TEX.deepslate };
      case 'diamond_ore':
        return { top: TEX.deepslate_diamond_ore, left: TEX.deepslate_diamond_ore, right: TEX.deepslate_diamond_ore };
      case 'end_stone':
        return { top: TEX.end_stone, left: TEX.end_stone, right: TEX.end_stone };
      case 'end_stone_bricks':
        return { top: TEX.end_stone_bricks, left: TEX.end_stone_bricks, right: TEX.end_stone_bricks };
      case 'purpur_block':
        return { top: TEX.purpur_block, left: TEX.purpur_block, right: TEX.purpur_block };
      case 'purpur_pillar':
        return { top: TEX.purpur_pillar_top, left: TEX.purpur_pillar, right: TEX.purpur_pillar };
      case 'obsidian':
        return { top: TEX.obsidian, left: TEX.obsidian, right: TEX.obsidian };
      case 'chorus':
        return { top: TEX.chorus_plant, left: TEX.chorus_plant, right: TEX.chorus_plant };
      case 'chorus_flower':
        return { top: TEX.chorus_flower, left: TEX.chorus_flower, right: TEX.chorus_flower };
      default:
        return { top: TEX.stone, left: TEX.stone, right: TEX.stone };
    }
  }

  function isReadySource(src) {
    if (!src) return false;
    if (src instanceof HTMLCanvasElement) return src.width > 0;
    return src.complete && src.naturalWidth > 0;
  }

  function drawFaceTex(ctx, src, a, b, c, d, e, f, shadeAlpha) {
    if (!isReadySource(src)) return;
    ctx.save();
    ctx.transform(a, b, c, d, e, f);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, 16, 16);
    if (shadeAlpha > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${shadeAlpha})`;
      ctx.fillRect(0, 0, 16, 16);
    }
    ctx.restore();
  }

  function drawTexturedIsoBlock(ctx, gx, gy, gz, ox, oy, tileW, tileH, type, opts = {}) {
    const scale = opts.scale ?? 1;
    const alpha = opts.alpha ?? 1;
    if (alpha <= 0.01 || scale <= 0.01) return;

    const faces = resolveBlockFaces(type);
    const p = isoProject(gx, gy, gz, ox, oy, tileW, tileH);
    const hw = (tileW * 0.5) * scale;
    const hh = (tileH * 0.5) * scale;
    const bh = (tileH * 1.06) * scale;
    const dy = (1 - scale) * bh * 0.5;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y + dy);

    // 1/15.82 instead of 1/16 bleeds each face by a hair so no seams show between faces
    const inv = 1 / 15.82;

    drawFaceTex(ctx, faces.top, hw * inv, hh * inv, -hw * inv, hh * inv, 0, -bh - hh, opts.darkShade ? 0.25 : 0);
    drawFaceTex(ctx, faces.left, hw * inv, hh * inv, 0, bh * inv, -hw, -bh, opts.darkShade ? 0.42 : 0.20);
    drawFaceTex(ctx, faces.right, hw * inv, -hh * inv, 0, bh * inv, 0, -bh + hh, opts.darkShade ? 0.56 : 0.38);

    if (opts.crack && opts.crack > 0.12) {
      const crackImg = opts.crack > 0.7 ? TEX.crack8 : opts.crack > 0.4 ? TEX.crack5 : TEX.crack2;
      if (isReadySource(crackImg)) {
        drawFaceTex(ctx, crackImg, hw * inv, hh * inv, -hw * inv, hh * inv, 0, -bh - hh, 0);
        drawFaceTex(ctx, crackImg, hw * inv, hh * inv, 0, bh * inv, -hw, -bh, 0);
        drawFaceTex(ctx, crackImg, hw * inv, -hh * inv, 0, bh * inv, 0, -bh + hh, 0);
      }
    }

    if (opts.tint || opts.outline) {
      ctx.beginPath();
      ctx.moveTo(0, -bh - hh);
      ctx.lineTo(hw, -bh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(0, hh);
      ctx.lineTo(-hw, 0);
      ctx.lineTo(-hw, -bh);
      ctx.closePath();
      if (opts.tint) {
        ctx.fillStyle = opts.tint;
        ctx.fill();
      }
      if (opts.outline) {
        ctx.strokeStyle = opts.outline;
        ctx.lineWidth = opts.outlineWidth || 1.35;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawPixelSprite(ctx, img, x, y, size, opts = {}) {
    if (!isReadySource(img)) return;
    ctx.save();
    ctx.globalAlpha = opts.alpha ?? 1;
    ctx.translate(Math.round(x), Math.round(y));
    if (opts.rotation) ctx.rotate(opts.rotation);
    if (opts.flipX) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    const w = opts.width || size;
    const h = opts.height || size;
    ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  // ==========================================================================
  // VANILLA STEVE (from steve.png, 64x64 skin atlas)
  // ==========================================================================
  function drawVanillaSteveFront(ctx, x, y, s, opts = {}) {
    const skin = TEX.steve;
    if (!isReadySource(skin)) return;
    const armSwing = opts.armSwing || 0;
    const legSwing = opts.legSwing || 0;

    ctx.save();
    ctx.globalAlpha = opts.alpha ?? 1;
    ctx.translate(x, y);
    if (opts.rotation) ctx.rotate(opts.rotation);
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    ctx.translate(-2 * s, 4 * s);
    ctx.rotate(legSwing);
    ctx.drawImage(skin, 4, 20, 4, 12, -2 * s, 0, 4 * s, 12 * s);
    ctx.restore();

    ctx.save();
    ctx.translate(2 * s, 4 * s);
    ctx.rotate(-legSwing);
    ctx.drawImage(skin, 20, 52, 4, 12, -2 * s, 0, 4 * s, 12 * s);
    ctx.restore();

    ctx.drawImage(skin, 20, 20, 8, 12, -4 * s, -8 * s, 8 * s, 12 * s);

    ctx.save();
    ctx.translate(-6 * s, -7 * s);
    ctx.rotate(opts.armsUp ? -2.45 + armSwing : armSwing);
    ctx.drawImage(skin, 44, 20, 4, 12, -2 * s, -1 * s, 4 * s, 12 * s);
    ctx.restore();

    ctx.save();
    ctx.translate(6 * s, -7 * s);
    ctx.rotate(opts.armsUp ? 2.45 - armSwing : -armSwing);
    ctx.drawImage(skin, 36, 52, 4, 12, -2 * s, -1 * s, 4 * s, 12 * s);
    ctx.restore();

    ctx.drawImage(skin, 8, 8, 8, 8, -4 * s, -16 * s, 8 * s, 8 * s);

    if (opts.heldItem && isReadySource(opts.heldItem)) {
      const iSize = 11 * s;
      ctx.drawImage(opts.heldItem, 4.5 * s, -3 * s, iSize, iSize);
    }
    ctx.restore();
  }

  function drawVanillaSteveSide(ctx, x, y, s, opts = {}) {
    const skin = TEX.steve;
    if (!isReadySource(skin)) return;
    const stride = opts.stride || 0;
    const armAngle = opts.armAngle || 0;

    ctx.save();
    ctx.globalAlpha = opts.alpha ?? 1;
    ctx.translate(x, y);
    if (opts.rotation) ctx.rotate(opts.rotation);
    ctx.imageSmoothingEnabled = false;

    if (opts.wearElytra && isReadySource(TEX.elytra)) {
      ctx.save();
      ctx.translate(-5.5 * s, -4.5 * s);
      ctx.rotate(-0.48);
      const ew = 15 * s;
      ctx.drawImage(TEX.elytra, -ew * 0.5, -ew * 0.5, ew, ew);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(0, 4 * s);
    ctx.rotate(-stride);
    ctx.drawImage(skin, 0, 20, 4, 12, -2 * s, 0, 4 * s, 12 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-2 * s, 0, 4 * s, 12 * s);
    ctx.restore();

    ctx.save();
    ctx.translate(0, -6.5 * s);
    ctx.rotate(-armAngle * 0.45);
    ctx.drawImage(skin, 40, 20, 4, 12, -2 * s, -1 * s, 4 * s, 12 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(-2 * s, -1 * s, 4 * s, 12 * s);
    ctx.restore();

    ctx.drawImage(skin, 16, 20, 4, 12, -2 * s, -8 * s, 4 * s, 12 * s);

    ctx.save();
    ctx.translate(0, 4 * s);
    ctx.rotate(stride);
    ctx.drawImage(skin, 0, 20, 4, 12, -2 * s, 0, 4 * s, 12 * s);
    ctx.restore();

    ctx.drawImage(skin, 0, 8, 8, 8, -4 * s, -16 * s, 8 * s, 8 * s);

    ctx.save();
    ctx.translate(0.5 * s, -6.5 * s);
    ctx.rotate(armAngle);
    ctx.drawImage(skin, 40, 20, 4, 12, -2 * s, -1 * s, 4 * s, 12 * s);

    if (opts.holdSpear && isReadySource(TEX.spearHand)) {
      ctx.save();
      ctx.translate(0.5 * s, 9 * s);
      ctx.rotate(-armAngle + Math.PI * 0.75);
      const spSize = 24 * s;
      ctx.drawImage(TEX.spearHand, -spSize * 0.5, -spSize * 0.5, spSize, spSize);
      ctx.restore();
    }
    ctx.restore();

    ctx.restore();
  }

  // ==========================================================================
  // VANILLA HUD (hearts & hunger)
  // ==========================================================================
  function drawVanillaHearts(ctx, x, y, count, filledHearts, opts = {}) {
    const size = opts.size || 18;
    const gap = opts.gap || 2;
    const absorbing = opts.absorbingCount || 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < count; i++) {
      const hx = Math.round(x + i * (size + gap));
      const hy = Math.round(y);
      if (isReadySource(TEX.heart_container)) ctx.drawImage(TEX.heart_container, hx, hy, size, size);
      const rem = filledHearts - i;
      if (rem >= 0.75 && isReadySource(TEX.heart_full)) {
        ctx.drawImage(TEX.heart_full, hx, hy, size, size);
      } else if (rem >= 0.25 && isReadySource(TEX.heart_half)) {
        ctx.drawImage(TEX.heart_half, hx, hy, size, size);
      }
      if (opts.savedFrom !== undefined && i >= opts.savedFrom && i < filledHearts) {
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(hx - 1, hy - 1, size + 2, size + 2);
      }
    }
    for (let j = 0; j < absorbing; j++) {
      const ax = Math.round(x + (count + j) * (size + gap));
      const ay = Math.round(y);
      if (isReadySource(TEX.heart_container)) ctx.drawImage(TEX.heart_container, ax, ay, size, size);
      if (isReadySource(TEX.heart_absorbing)) ctx.drawImage(TEX.heart_absorbing, ax, ay, size, size);
    }
    ctx.restore();
  }

  function drawVanillaHunger(ctx, x, y, count, filledFood, opts = {}) {
    const size = opts.size || 18;
    const gap = opts.gap || 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < count; i++) {
      const fx = Math.round(x + i * (size + gap));
      const fy = Math.round(y);
      if (isReadySource(TEX.food_empty)) ctx.drawImage(TEX.food_empty, fx, fy, size, size);
      const rem = filledFood - i;
      if (rem >= 0.75 && isReadySource(TEX.food_full)) {
        ctx.drawImage(TEX.food_full, fx, fy, size, size);
      } else if (rem >= 0.25 && isReadySource(TEX.food_half)) {
        ctx.drawImage(TEX.food_half, fx, fy, size, size);
      }
    }
    ctx.restore();
  }

  // Soft floor light that always fades to 0 before touching any canvas edge
  function drawStageGround(ctx, w, h, accentRgb, gridYRatio = 0.62) {
    const cx = w * 0.5;
    const cy = h * clamp(gridYRatio, 0.32, 0.68);
    const maxEdgeDist = Math.max(40, Math.min(cx, w - cx, cy, h - cy) * 0.96);
    const r = Math.min(Math.min(w, h) * 0.48, maxEdgeDist);
    const rg = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
    rg.addColorStop(0, `rgba(${accentRgb}, 0.13)`);
    rg.addColorStop(0.55, `rgba(${accentRgb}, 0.04)`);
    rg.addColorStop(1, `rgba(${accentRgb}, 0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }

  // ---- Particle Pool ----
  class ParticlePool {
    constructor() {
      this.items = [];
    }
    clear() {
      this.items.length = 0;
    }
    spawnBurst(x, y, count, opts = {}) {
      const colors = opts.colors || ['#ffffff'];
      for (let i = 0; i < count; i++) {
        const ang = (opts.angleMin ?? 0) + Math.random() * ((opts.angleMax ?? Math.PI * 2) - (opts.angleMin ?? 0));
        const spd = (opts.speedMin ?? 45) + Math.random() * ((opts.speedMax ?? 160) - (opts.speedMin ?? 45));
        this.items.push({
          x: x + (Math.random() - 0.5) * (opts.spread ?? 10),
          y: y + (Math.random() - 0.5) * (opts.spread ?? 10),
          vx: Math.cos(ang) * spd + (opts.vxBias ?? 0),
          vy: Math.sin(ang) * spd + (opts.vyBias ?? -40),
          gravity: opts.gravity ?? 340,
          drag: opts.drag ?? 0.96,
          size: (opts.sizeMin ?? 3) + Math.random() * ((opts.sizeMax ?? 6) - (opts.sizeMin ?? 3)),
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 0,
          maxLife: (opts.lifeMin ?? 0.45) + Math.random() * ((opts.lifeMax ?? 0.95) - (opts.lifeMin ?? 0.45)),
          shape: opts.shape || 'square',
          floorY: opts.floorY ?? null
        });
      }
    }
    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.items.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        const d = Math.pow(p.drag, dt * 60);
        p.vx *= d;
        p.vy *= d;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.floorY !== null && p.y > p.floorY) {
          p.y = p.floorY;
          p.vy *= -0.3;
          p.vx *= 0.72;
        }
      }
    }
    draw(ctx) {
      for (let i = 0; i < this.items.length; i++) {
        const p = this.items[i];
        const t = p.life / p.maxLife;
        const alpha = t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28;
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = p.color;
        if (p.shape === 'orb') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x - p.size * 0.14, p.y - p.size * 0.14, p.size * 0.18, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(Math.round(p.x - p.size * 0.5), Math.round(p.y - p.size * 0.5), Math.round(p.size), Math.round(p.size));
        }
        ctx.restore();
      }
    }
  }

  // ==========================================================================
  // SCENE 1: HARVESTER — oak tree felled bottom to top, leaves decay
  // ==========================================================================
  function createHarvesterScene() {
    const logs = [
      { x: 0, y: 0, z: 0, order: 0 },
      { x: 0, y: 1, z: 0, order: 1 },
      { x: 0, y: 2, z: 0, order: 2 },
      { x: 0, y: 3, z: 0, order: 3 },
      { x: 0, y: 4, z: 0, order: 4 },
      { x: 0, y: 5, z: 0, order: 5 },
      { x: 1, y: 4, z: 0, order: 6 },
      { x: 0, y: 4, z: -1, order: 7 }
    ];

    const leaves = [];
    const rand = seededRand(42);
    for (let lx = -2; lx <= 2; lx++) {
      for (let lz = -2; lz <= 2; lz++) {
        for (let ly = 4; ly <= 5; ly++) {
          if (Math.abs(lx) === 2 && Math.abs(lz) === 2 && (ly === 5 || rand() > 0.35)) continue;
          if (logs.some((b) => b.x === lx && b.y === ly && b.z === lz)) continue;
          const dist = Math.hypot(lx, lz) + (ly - 4) * 0.5;
          leaves.push({ x: lx, y: ly, z: lz, delay: dist * 0.24 + rand() * 0.16 });
        }
      }
    }
    for (let lx = -1; lx <= 1; lx++) {
      for (let lz = -1; lz <= 1; lz++) {
        if (Math.abs(lx) === 1 && Math.abs(lz) === 1) continue;
        leaves.push({ x: lx, y: 6, z: lz, delay: 0.72 + Math.hypot(lx, lz) * 0.2 });
      }
    }
    leaves.push({ x: 0, y: 7, z: 0, delay: 0.96 });

    const ground = [];
    for (let gx = -2; gx <= 2; gx++) {
      for (let gz = -2; gz <= 2; gz++) ground.push({ x: gx, y: -1, z: gz });
    }

    const poppedLogs = new Set();
    const poppedLeaves = new Set();
    const rings = [];

    return {
      duration: 6.4,
      reset() {
        poppedLogs.clear();
        poppedLeaves.clear();
        rings.length = 0;
      },
      render(ctx, w, h, t, dt, particles, shakeRef, _lvl, parallaxY) {
        drawStageGround(ctx, w, h, '33, 222, 0', 0.56);

        // Bounds: top leaf (0,7,0) = oy - 8.98*tileH, bottom dirt tip (2,-1,2) = oy + 3.56*tileH
        // Total height = 12.54*tileH = 6.27*tileW; horizontal width = 5*tileW
        const tileW = clamp(Math.min(w * 0.155, (h - 56) / 6.35), 28, 62);
        const tileH = tileW * 0.5;
        const ox = w * 0.5;
        const oy = h * 0.5 + 2.71 * tileH + parallaxY * 0.55;

        const inRegrow = t > 5.45;
        const regrow = inRegrow ? easeSpringOut((t - 5.45) / 0.85) : 1;
        if (inRegrow) {
          poppedLogs.clear();
          poppedLeaves.clear();
        }

        if (!inRegrow && t >= 1.15) {
          logs.forEach((b, idx) => {
            if (t >= 1.15 + b.order * 0.16 && !poppedLogs.has(idx)) {
              poppedLogs.add(idx);
              const p = isoProject(b.x, b.y, b.z, ox, oy, tileW, tileH);
              particles.spawnBurst(p.x, p.y - tileH * 0.5, idx === 0 ? 18 : 10, {
                colors: ['#9c7c4e', '#6b5134', '#523d26', '#b49260'],
                speedMin: 45,
                speedMax: idx === 0 ? 175 : 130,
                vyBias: -65,
                floorY: oy + tileH * 1.1
              });
              if (idx === 0) {
                shakeRef.value = Math.max(shakeRef.value, 5.0);
                rings.push({ x: p.x, y: p.y, r: tileW * 0.35, maxR: tileW * 2.5, life: 0, color: '#21DE00' });
              }
            }
          });
        }

        if (!inRegrow && t >= 2.35) {
          leaves.forEach((b, idx) => {
            if (t >= 2.35 + b.delay && !poppedLeaves.has(idx)) {
              poppedLeaves.add(idx);
              const p = isoProject(b.x, b.y, b.z, ox, oy, tileW, tileH);
              particles.spawnBurst(p.x, p.y - tileH * 0.4, 5, {
                colors: ['#5ea83c', '#79c05a', '#48882d', '#3a7023'],
                speedMin: 18,
                speedMax: 75,
                gravity: 110,
                vyBias: -15,
                lifeMin: 0.55,
                lifeMax: 1.1,
                floorY: oy + tileH * 1.15
              });
            }
          });
        }

        const drawList = [];
        ground.forEach((b) => drawList.push({ ...b, type: 'grass', scale: 1, alpha: 1 }));
        drawList.push({ x: 2, y: 0, z: -2, type: 'planks', scale: 1, alpha: 0.95 });

        logs.forEach((b, idx) => {
          if (inRegrow) {
            const sc = easeSpringOut(clamp(regrow * 1.4 - b.order * 0.06, 0, 1));
            drawList.push({ ...b, type: 'log', scale: sc, alpha: sc });
          } else if (!poppedLogs.has(idx)) {
            const crack = idx === 0 && t < 1.15 ? clamp(t / 1.1, 0, 1) : 0;
            drawList.push({
              ...b,
              type: 'log',
              scale: 1,
              alpha: 1,
              crack,
              outline: idx === 0 && t < 1.15 ? 'rgba(33, 222, 0, 0.72)' : null
            });
          }
        });

        leaves.forEach((b, idx) => {
          if (inRegrow) {
            const sc = easeSpringOut(clamp(regrow * 1.45 - 0.35 - b.delay * 0.12, 0, 1));
            drawList.push({ ...b, type: 'leaves', scale: sc, alpha: sc });
          } else if (!poppedLeaves.has(idx)) {
            const popT = 2.35 + b.delay;
            const shrink = t > popT - 0.16 ? clamp((popT - t) / 0.16, 0.25, 1) : 1;
            drawList.push({ ...b, type: 'leaves', scale: shrink, alpha: shrink });
          }
        });

        drawList.sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.y - b.y);
        for (let i = 0; i < drawList.length; i++) {
          const b = drawList[i];
          drawTexturedIsoBlock(ctx, b.x, b.y, b.z, ox, oy, tileW, tileH, b.type, {
            scale: b.scale,
            alpha: b.alpha,
            crack: b.crack,
            outline: b.outline
          });
        }

        for (let i = rings.length - 1; i >= 0; i--) {
          const rg = rings[i];
          rg.life += dt;
          const p = clamp(rg.life / 0.65, 0, 1);
          if (p >= 1) {
            rings.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.7;
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = 2 * (1 - p * 0.5);
          const rx = lerp(rg.r, rg.maxR, easeOutCubic(p));
          ctx.beginPath();
          ctx.ellipse(rg.x, rg.y, rx, rx * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (!inRegrow && t > 1.75 && t < 5.4) {
          const dropAlpha = t > 5.0 ? clamp((5.4 - t) / 0.4, 0, 1) : easeOutCubic(clamp((t - 1.75) / 0.4, 0, 1));
          const bob1 = Math.sin(t * 4.5) * 3.5;
          const bob2 = Math.sin(t * 4.5 + 1.8) * 3.5;
          drawTexturedIsoBlock(ctx, 0, 0, 0, ox - tileW * 0.52, oy + tileH * 0.25 + bob1, tileW * 0.36, tileH * 0.36, 'log', { alpha: dropAlpha });
          drawTexturedIsoBlock(ctx, 0, 0, 0, ox + tileW * 0.42, oy + tileH * 0.42 + bob2, tileW * 0.36, tileH * 0.36, 'log', { alpha: dropAlpha });
          if (t > 3.1) {
            const appAlpha = dropAlpha * easeOutCubic(clamp((t - 3.1) / 0.4, 0, 1));
            drawPixelSprite(ctx, TEX.apple, ox + tileW * 0.05, oy + tileH * 0.6 + bob1 * 0.8, clamp(tileW * 0.46, 20, 28), { alpha: appAlpha });
          }
        }

        if (t < 1.55) {
          const baseP = isoProject(0, 0, 0, ox, oy, tileW, tileH);
          const swing1 = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) : 0;
          const swing2 = t >= 0.55 && t < 1.15 ? Math.sin(((t - 0.55) / 0.6) * Math.PI) : 0;
          const swing = Math.max(swing1, swing2);
          const fadeOut = t > 1.2 ? clamp((1.55 - t) / 0.35, 0, 1) : 1;
          drawPixelSprite(
            ctx,
            TEX.axe,
            baseP.x - tileW * 0.82 + swing * tileW * 0.36,
            baseP.y - tileH * 0.72 - Math.sin(swing * Math.PI) * 14,
            clamp(tileW * 1.15, 48, 72),
            { rotation: -0.62 + swing * 1.15, alpha: fadeOut, flipX: true }
          );
        }
      }
    };
  }

  // ==========================================================================
  // SCENE 2: DELVING — 3x3 area mining
  // ==========================================================================
  function createDelvingScene() {
    const frontBlocks = [];
    const backBlocks = [];
    for (let x = -2; x <= 2; x++) {
      for (let y = 0; y <= 4; y++) {
        const isCenter3x3 = x >= -1 && x <= 1 && y >= 1 && y <= 3;
        const isOrigin = x === 0 && y === 2;
        const mat = y <= 1 ? 'deepslate' : 'stone';
        frontBlocks.push({ x, y, z: 0, isCenter3x3, isOrigin, mat });
        if (isCenter3x3) backBlocks.push({ x, y, z: -1, mat: 'deepslate' });
      }
    }

    const brokenSet = new Set();
    let waveRing = null;

    return {
      duration: 5.8,
      reset() {
        brokenSet.clear();
        waveRing = null;
      },
      render(ctx, w, h, t, dt, particles, shakeRef, _lvl, parallaxY) {
        drawStageGround(ctx, w, h, '245, 158, 11', 0.54);

        // Bounds: back top (-2,4,-1) = oy - 7.24*tileH, front bottom (2,0,0) = oy + 1.5*tileH
        const tileW = clamp(Math.min(w * 0.125, (h - 72) / 4.45), 32, 66);
        const tileH = tileW * 0.5;
        const ox = w * 0.5;
        const oy = h * 0.5 + 2.87 * tileH + parallaxY * 0.55;

        const inRefill = t > 4.6;
        const refillP = inRefill ? easeSpringOut((t - 4.6) / 1.0) : 1;
        if (inRefill) {
          brokenSet.clear();
          waveRing = null;
        }

        if (!inRefill && t >= 1.65) {
          frontBlocks.forEach((b, idx) => {
            if (!b.isCenter3x3) return;
            const manhattan = Math.abs(b.x) + Math.abs(b.y - 2);
            if (t >= 1.65 + manhattan * 0.055 && !brokenSet.has(idx)) {
              brokenSet.add(idx);
              const p = isoProject(b.x, b.y, b.z, ox, oy, tileW, tileH);
              particles.spawnBurst(p.x, p.y - tileH * 0.5, b.isOrigin ? 16 : 9, {
                colors: b.mat === 'deepslate'
                  ? ['#565966', '#3d3f48', '#f59e0b', '#c084fc']
                  : ['#8b8e94', '#6d7076', '#f59e0b', '#e9d5ff'],
                speedMin: 55,
                speedMax: 165,
                vyBias: -55,
                floorY: oy + tileH * 1.4
              });
              if (b.isOrigin) {
                shakeRef.value = Math.max(shakeRef.value, 5.5);
                waveRing = { x: p.x, y: p.y - tileH * 0.5, life: 0 };
              }
            }
          });
        }

        const sortedBack = [...backBlocks].sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.y - b.y);
        sortedBack.forEach((b) => {
          drawTexturedIsoBlock(ctx, b.x, b.y, b.z, ox, oy, tileW, tileH, b.mat, { alpha: 0.85, darkShade: true });
        });

        const sortedFront = frontBlocks
          .map((b, idx) => ({ ...b, idx }))
          .sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.y - b.y);

        const hl = !inRefill && t >= 0.45 && t < 1.85 ? easeOutCubic(clamp((t - 0.45) / 0.35, 0, 1)) : 0;

        sortedFront.forEach((b) => {
          if (b.isCenter3x3 && !inRefill && brokenSet.has(b.idx)) return;

          let scale = 1;
          let alpha = 1;
          if (b.isCenter3x3 && inRefill) {
            const delay = (Math.abs(b.x) + Math.abs(b.y - 2)) * 0.1;
            scale = easeSpringOut(clamp(refillP * 1.25 - delay, 0, 1));
            alpha = scale;
          }

          const crack = b.isOrigin && !inRefill && t >= 0.65 && t < 1.65 ? clamp((t - 0.65) / 0.95, 0, 1) : 0;
          const outline = b.isCenter3x3 && hl > 0.05
            ? (b.isOrigin ? `rgba(251, 191, 36, ${0.95 * hl})` : `rgba(245, 158, 11, ${0.55 * hl})`)
            : null;
          const tint = b.isCenter3x3 && hl > 0.05
            ? `rgba(245, 158, 11, ${(b.isOrigin ? 0.18 : 0.08) * hl})`
            : null;

          drawTexturedIsoBlock(ctx, b.x, b.y, b.z, ox, oy, tileW, tileH, b.mat, { scale, alpha, crack, outline, tint });
        });

        if (waveRing) {
          waveRing.life += dt;
          const p = clamp(waveRing.life / 0.55, 0, 1);
          if (p < 1) {
            ctx.save();
            ctx.globalAlpha = (1 - p) * 0.85;
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.4 * (1 - p * 0.5);
            ctx.beginPath();
            ctx.arc(waveRing.x, waveRing.y, lerp(14, tileW * 2.3, easeOutCubic(p)), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (t < 1.95) {
          const centerP = isoProject(0, 2, 0, ox, oy, tileW, tileH);
          const swing1 = t >= 0.6 && t < 1.12 ? Math.sin(((t - 0.6) / 0.52) * Math.PI) : 0;
          const swing2 = t >= 1.12 && t < 1.65 ? Math.sin(((t - 1.12) / 0.53) * Math.PI) : 0;
          const swing = Math.max(swing1, swing2);
          const fadeOut = t > 1.68 ? clamp((1.95 - t) / 0.27, 0, 1) : 1;
          drawPixelSprite(
            ctx,
            TEX.pick,
            centerP.x + tileW * 0.92 - swing * tileW * 0.42,
            centerP.y - tileH * 0.45 - Math.sin(swing * Math.PI) * 14,
            clamp(tileW * 1.15, 48, 72),
            { rotation: 0.42 - swing * 1.1, alpha: fadeOut }
          );
        }
      }
    };
  }

  // ==========================================================================
  // SCENE 3: CLEAVING — chain vein mining
  // ==========================================================================
  function createCleavingScene() {
    const vein = [
      { x: -1, y: 1, z: 1, hop: 0 },
      { x: -1, y: 2, z: 1, hop: 1 },
      { x: 0, y: 2, z: 1, hop: 2 },
      { x: 0, y: 2, z: 0, hop: 3 },
      { x: 1, y: 2, z: 0, hop: 4 },
      { x: 1, y: 3, z: 0, hop: 5 },
      { x: 1, y: 3, z: -1, hop: 6 },
      { x: 0, y: 3, z: -1, hop: 7 },
      { x: 0, y: 4, z: -1, hop: 8 },
      { x: -1, y: 3, z: 0, hop: 9 },
      { x: 2, y: 2, z: -1, hop: 10 }
    ];

    const hostRock = [];
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 1; z++) hostRock.push({ x, y: 0, z });
    }
    for (let x = -2; x <= 2; x++) {
      for (let y = 1; y <= 4; y++) {
        if (!vein.some((v) => v.x === x && v.y === y && v.z === -2)) hostRock.push({ x, y, z: -2 });
      }
    }

    const minedVein = new Set();
    const arcs = [];
    const diamondDrops = [];

    return {
      duration: 6.2,
      reset() {
        minedVein.clear();
        arcs.length = 0;
        diamondDrops.length = 0;
      },
      render(ctx, w, h, t, dt, particles, shakeRef, _lvl, parallaxY) {
        drawStageGround(ctx, w, h, '56, 189, 248', 0.55);

        // Bounds: back top (-2,4,-2) = oy - 7.80*tileH, front bottom (2,0,1) = oy + 2.0*tileH
        const tileW = clamp(Math.min(w * 0.12, (h - 72) / 4.95), 30, 62);
        const tileH = tileW * 0.5;
        const ox = w * 0.5;
        const oy = h * 0.5 + 2.9 * tileH + parallaxY * 0.55;

        const inRegen = t > 4.95;
        const regenP = inRegen ? easeSpringOut((t - 4.95) / 1.1) : 1;
        if (inRegen) {
          minedVein.clear();
          arcs.length = 0;
          diamondDrops.length = 0;
        }

        if (!inRegen && t >= 1.15) {
          vein.forEach((b, idx) => {
            if (t >= 1.15 + b.hop * 0.17 && !minedVein.has(idx)) {
              minedVein.add(idx);
              const p = isoProject(b.x, b.y, b.z, ox, oy, tileW, tileH);
              particles.spawnBurst(p.x, p.y - tileH * 0.5, 11, {
                colors: ['#38e8ff', '#b5f9ff', '#0ea5e9', '#484a54'],
                speedMin: 45,
                speedMax: 155,
                vyBias: -50,
                floorY: oy + tileH * 1.1
              });
              particles.spawnBurst(p.x, p.y - tileH * 0.5, 2, {
                colors: ['#a3e635', '#bef264', '#4ade80'],
                speedMin: 18,
                speedMax: 52,
                gravity: -55,
                vyBias: -35,
                sizeMin: 5,
                sizeMax: 7.5,
                lifeMin: 0.75,
                lifeMax: 1.25,
                shape: 'orb'
              });
              if (idx % 2 === 0) {
                diamondDrops.push({ x: p.x, y: p.y - tileH * 0.5, targetY: oy + tileH * 0.2 + (idx % 3) * 10, born: t });
              }
              if (idx === 0) {
                shakeRef.value = Math.max(shakeRef.value, 5.0);
              } else {
                const prev = vein[idx - 1];
                const prevP = isoProject(prev.x, prev.y, prev.z, ox, oy, tileW, tileH);
                arcs.push({ x1: prevP.x, y1: prevP.y - tileH * 0.5, x2: p.x, y2: p.y - tileH * 0.5, life: 0 });
              }
            }
          });
        }

        const drawList = [];
        hostRock.forEach((b) => drawList.push({ ...b, type: 'deepslate', scale: 1, alpha: b.z === -2 ? 0.58 : 0.94 }));

        vein.forEach((b, idx) => {
          if (inRegen) {
            const sc = easeSpringOut(clamp(regenP * 1.35 - b.hop * 0.04, 0, 1));
            drawList.push({ ...b, type: 'diamond_ore', scale: sc, alpha: sc });
          } else if (!minedVein.has(idx)) {
            const hopT = 1.15 + b.hop * 0.17;
            const imminent = t >= hopT - 0.17 && t < hopT ? clamp((t - (hopT - 0.17)) / 0.17, 0, 1) : 0;
            const crack = idx === 0 && t < 1.15 ? clamp(t / 1.1, 0, 1) : 0;
            drawList.push({
              ...b,
              type: 'diamond_ore',
              scale: 1,
              alpha: 1,
              crack,
              tint: imminent > 0.1 ? `rgba(56, 232, 255, ${0.28 * imminent})` : null,
              outline: imminent > 0.1 ? `rgba(56, 232, 255, ${0.9 * imminent})` : idx === 0 && t < 1.15 ? 'rgba(56, 232, 255, 0.85)' : null
            });
          }
        });

        drawList.sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.y - b.y);
        drawList.forEach((b) => {
          drawTexturedIsoBlock(ctx, b.x, b.y, b.z, ox, oy, tileW, tileH, b.type, {
            scale: b.scale,
            alpha: b.alpha,
            crack: b.crack,
            tint: b.tint,
            outline: b.outline
          });
        });

        diamondDrops.forEach((d, i) => {
          const age = clamp((t - d.born) / 0.45, 0, 1);
          const dy = lerp(d.y, d.targetY, easeOutCubic(age)) + Math.sin(t * 4.5 + i) * 3;
          const fade = t > 4.6 ? clamp((4.95 - t) / 0.35, 0, 1) : 1;
          drawPixelSprite(ctx, TEX.diamond, d.x, dy, clamp(tileW * 0.44, 18, 26), { alpha: fade });
        });

        for (let i = arcs.length - 1; i >= 0; i--) {
          const a = arcs[i];
          a.life += dt;
          const p = clamp(a.life / 0.55, 0, 1);
          if (p >= 1) {
            arcs.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.9;
          ctx.strokeStyle = '#38e8ff';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(a.x1, a.y1);
          ctx.lineTo((a.x1 + a.x2) * 0.5, (a.y1 + a.y2) * 0.5 - 6);
          ctx.lineTo(a.x2, a.y2);
          ctx.stroke();
          ctx.restore();
        }

        if (t < 1.45) {
          const p0 = isoProject(vein[0].x, vein[0].y, vein[0].z, ox, oy, tileW, tileH);
          const swing1 = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) : 0;
          const swing2 = t >= 0.55 && t < 1.15 ? Math.sin(((t - 0.55) / 0.6) * Math.PI) : 0;
          const swing = Math.max(swing1, swing2);
          const fadeOut = t > 1.18 ? clamp((1.45 - t) / 0.27, 0, 1) : 1;
          drawPixelSprite(
            ctx,
            TEX.pick,
            p0.x - tileW * 0.85 + swing * tileW * 0.36,
            p0.y - tileH * 0.6 - Math.sin(swing * Math.PI) * 12,
            clamp(tileW * 1.14, 46, 70),
            { rotation: -0.55 + swing * 1.15, alpha: fadeOut, flipX: true }
          );
        }
      }
    };
  }

  // ==========================================================================
  // SCENE 4: DAMPENING — 3D isometric End City tower collision + kinetic damper
  // ==========================================================================
  function createDampeningScene() {
    const stars = [];
    const rand = seededRand(41);
    for (let i = 0; i < 34; i++) {
      stars.push({
        x: rand(),
        y: rand() * 0.68,
        r: 1 + rand() * 1.3,
        speed: 0.4 + rand() * 0.7,
        phase: rand() * Math.PI * 2
      });
    }

    // 3D End City corner tower wall facing Steve's flight vector
    const towerBlocks = [];
    // Foundation ledge
    for (let z = -1; z <= 1; z++) {
      towerBlocks.push({ x: 0, y: 0, z, type: 'end_stone' });
      towerBlocks.push({ x: 1, y: 0, z, type: 'end_stone_bricks' });
    }
    // Tower body (y = 1..3): End Stone Bricks face + Purpur Pillar corner columns
    for (let y = 1; y <= 3; y++) {
      towerBlocks.push({ x: 0, y, z: -1, type: 'purpur_pillar' });
      towerBlocks.push({ x: 0, y, z: 0, type: 'end_stone_bricks', isImpact: y === 2 });
      towerBlocks.push({ x: 0, y, z: 1, type: 'purpur_pillar' });
      towerBlocks.push({ x: 1, y, z: -1, type: 'end_stone_bricks' });
      towerBlocks.push({ x: 1, y, z: 0, type: 'purpur_block' });
      towerBlocks.push({ x: 1, y, z: 1, type: 'end_stone_bricks' });
    }
    // Battlements crown (y = 4)
    towerBlocks.push({ x: 0, y: 4, z: -1, type: 'purpur_block' });
    towerBlocks.push({ x: 0, y: 4, z: 0, type: 'purpur_pillar' });
    towerBlocks.push({ x: 0, y: 4, z: 1, type: 'purpur_block' });
    towerBlocks.push({ x: 1, y: 4, z: -1, type: 'purpur_block' });
    towerBlocks.push({ x: 1, y: 4, z: 1, type: 'purpur_block' });

    towerBlocks.sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.y - b.y);

    let boosted = false;
    let impacted = false;
    const trails = [];

    return {
      duration: 5.8,
      reset() {
        boosted = false;
        impacted = false;
        trails.length = 0;
      },
      render(ctx, w, h, t, dt, particles, shakeRef, level, parallaxY) {
        drawStageGround(ctx, w, h, '129, 140, 248', 0.44);

        const reduction = level === 1 ? 0.50 : level === 2 ? 0.70 : 0.85;
        const ringCount = level === 1 ? 1 : level === 2 ? 2 : 3;
        const rawDamage = 8.0;
        const keptHearts = Number((10 - rawDamage * (1 - reduction)).toFixed(1));
        const impactT = 1.68;

        // Drifting End sky stars (move fast during flight, slow down after impact)
        const starShift = t < impactT ? easeInCubic(t / impactT) * 0.24 : 0.24 + (t - impactT) * 0.008;
        stars.forEach((s) => {
          const sx = ((s.x - starShift * s.speed) % 1 + 1) % 1;
          const tw = 0.18 + 0.42 * (0.5 + 0.5 * Math.sin(t * 2.4 + s.phase));
          ctx.fillStyle = `rgba(224, 231, 255, ${tw})`;
          ctx.fillRect(Math.round(sx * w), Math.round(s.y * h), Math.round(s.r), Math.round(s.r));
        });

        const padX = clamp(Math.round(w * 0.08), 18, 44);
        const heartSize = clamp(Math.floor((w - padX * 2) * 0.032), 14, 18);
        const iconS = heartSize + 8;
        const heartsStartX = padX + iconS + 14;
        const row2Y = Math.round(h - 38);
        const row1Y = Math.round(row2Y - 40);
        const availH = Math.max(160, row1Y - 46);

        const tileW = clamp(Math.min(w * 0.095, availH / 4.25), 26, 52);
        const tileH = tileW * 0.5;
        const ox = w * 0.69;
        const oy = availH * 0.5 + 2.4 * tileH + 14 + parallaxY * 0.45;

        // Exact isometric contact point on the front-left wall face at (0, 2, 0)
        const hitBlockP = isoProject(0, 2, 0, ox, oy, tileW, tileH);
        const wallFaceX = hitBlockP.x - tileW * 0.34;
        const wallFaceY = hitBlockP.y - tileH * 0.55;

        // Aerodynamic speed lines sweeping left during high-speed dive
        if (t < impactT + 0.25) {
          const speedAlpha = t < impactT ? clamp(t / 0.45, 0, 1) : clamp(1 - (t - impactT) / 0.25, 0, 1);
          ctx.save();
          ctx.strokeStyle = `rgba(199, 210, 254, ${0.14 * speedAlpha})`;
          ctx.lineWidth = 1.25;
          const dashOff = Math.min(t, impactT) * 440;
          for (let i = 0; i < 8; i++) {
            const span = Math.max(120, wallFaceX - 10);
            const lx = ((span - dashOff * (0.75 + (i % 3) * 0.25) - i * 95) % span + span) % span + 10;
            const ly = h * 0.12 + i * (h * 0.072);
            const len = 26 + (i % 3) * 18 + (t / impactT) * 20;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + len, ly + len * 0.12);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Render 3D Isometric End City tower
        const impactAge = t >= impactT ? t - impactT : -1;
        const wallFlash = impactAge >= 0 && impactAge < 0.75 ? 1 - easeOutCubic(impactAge / 0.75) : 0;

        towerBlocks.forEach((b) => {
          const opts = {};
          if (b.isImpact && wallFlash > 0.02) {
            opts.crack = wallFlash * 0.58;
            opts.tint = `rgba(129, 140, 248, ${(wallFlash * 0.34).toFixed(3)})`;
            opts.outline = `rgba(34, 211, 238, ${(wallFlash * 0.78).toFixed(3)})`;
            opts.outlineWidth = 1.5;
          } else if (b.x === 0 && wallFlash > 0.02) {
            opts.tint = `rgba(129, 140, 248, ${(wallFlash * 0.12).toFixed(3)})`;
          }
          drawTexturedIsoBlock(ctx, b.x, b.y, b.z, ox, oy, tileW, tileH, b.type, opts);
        });

        // Steve's flight path: swooping rocket-boosted glide -> cushioned damper rebound -> stable hover
        const startX = w * 0.11;
        const startY = h * 0.22 + parallaxY * 0.4;
        const impactX = wallFaceX - clamp(w * 0.048, 22, 34);
        const impactY = wallFaceY + 4;
        let px = startX;
        let py = startY;
        let tilt = 1.38;
        let steveScale = clamp(w * 0.0042, 2.2, 2.95);

        if (t < impactT) {
          const p = easeInCubic(t / impactT);
          px = lerp(startX, impactX, p);
          py = lerp(startY, impactY, p) + Math.sin(p * Math.PI) * 24;
          tilt = lerp(1.52, 1.24, p);

          if (t >= 0.22 && !boosted) {
            boosted = true;
            particles.spawnBurst(px - 18, py - 6, 18, {
              colors: ['#ffffff', '#fef08a', '#38bdf8', '#a5b4fc'],
              angleMin: Math.PI * 0.72,
              angleMax: Math.PI * 1.35,
              speedMin: 55,
              speedMax: 165,
              gravity: 35,
              vyBias: -10,
              sizeMin: 2.5,
              sizeMax: 5,
              lifeMin: 0.35,
              lifeMax: 0.7
            });
          }

          if (Math.random() < 0.85) {
            trails.push({
              x: px - 22,
              y: py + (Math.random() - 0.5) * 14,
              vx: -95 - Math.random() * 55,
              vy: -14 + (Math.random() - 0.5) * 18,
              life: 0,
              maxLife: 0.42 + Math.random() * 0.18,
              color: Math.random() < 0.35 ? 'rgba(254, 240, 138,' : Math.random() < 0.65 ? 'rgba(34, 211, 238,' : 'rgba(129, 140, 248,'
            });
          }
        } else {
          if (!impacted) {
            impacted = true;
            shakeRef.value = Math.max(shakeRef.value, 7.2 - reduction * 4.4);
            particles.spawnBurst(wallFaceX - 2, wallFaceY, 16 + ringCount * 8, {
              colors: ['#22d3ee', '#818cf8', '#e0f2fe', '#c084fc'],
              angleMin: Math.PI * 0.56,
              angleMax: Math.PI * 1.44,
              speedMin: 65,
              speedMax: 225,
              gravity: 95,
              vyBias: -15,
              sizeMin: 3,
              sizeMax: 5.5,
              lifeMin: 0.45,
              lifeMax: 0.95
            });
          }
          const rec = clamp((t - impactT) / 1.15, 0, 1);
          const hoverT = Math.max(0, t - impactT - 1.15);
          const rebound = lerp(w * 0.17, w * 0.085, reduction);
          px = lerp(impactX, impactX - rebound, easeSpringOut(rec));
          py = impactY + Math.sin(rec * Math.PI * 0.85) * 14 + Math.sin(hoverT * 3.4) * 4;
          tilt = lerp(0.62, 0.10, easeOutCubic(rec)) + Math.sin(hoverT * 3.4) * 0.04;
        }

        // Rocket & kinetic airflow trail
        for (let i = trails.length - 1; i >= 0; i--) {
          const tr = trails[i];
          tr.life += dt;
          if (tr.life >= tr.maxLife) {
            trails.splice(i, 1);
            continue;
          }
          tr.x += tr.vx * dt;
          tr.y += tr.vy * dt;
          const a = (1 - tr.life / tr.maxLife) * 0.65;
          ctx.fillStyle = `${tr.color} ${a.toFixed(3)})`;
          ctx.fillRect(Math.round(tr.x), Math.round(tr.y), Math.round(16 * (1 - tr.life / tr.maxLife)) + 3, 2);
        }

        // Subtle enchanted kinetic shield aura around Steve's Elytra
        if (t < impactT + 1.4) {
          const auraA = t < impactT
            ? (0.14 + reduction * 0.22) * clamp(t / 0.5, 0, 1)
            : (0.25 + reduction * 0.25) * clamp(1 - (t - impactT) / 1.4, 0, 1);
          const ag = ctx.createRadialGradient(px, py, 4, px, py, 32 + ringCount * 7);
          ag.addColorStop(0, `rgba(34, 211, 238, ${auraA.toFixed(3)})`);
          ag.addColorStop(0.55, `rgba(129, 140, 248, ${(auraA * 0.55).toFixed(3)})`);
          ag.addColorStop(1, 'rgba(129, 140, 248, 0)');
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.arc(px, py, 32 + ringCount * 7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Firework Rocket icon briefly flashing behind Steve on ignition boost
        if (t >= 0.16 && t < 0.85) {
          const rp = (t - 0.16) / 0.69;
          const ra = rp < 0.25 ? rp / 0.25 : 1 - (rp - 0.25) / 0.75;
          drawPixelSprite(ctx, TEX.firework_rocket, px - 28, py + 2, clamp(w * 0.048, 22, 30), {
            alpha: ra * 0.9,
            rotation: 0.95
          });
        }

        // Draw Steve in Elytra
        drawVanillaSteveSide(ctx, px, py, steveScale, {
          rotation: tilt,
          wearElytra: true,
          stride: t < impactT ? 0.1 : 0.24,
          armAngle: t < impactT ? -0.45 : 0.25
        });

        // Layered Kinetic Damper Cushion Barrier on Impact (scales visibly with Level I / II / III)
        if (impactAge >= 0 && impactAge < 1.65) {
          // Luminous translucent cushion lens right at the wall contact plane
          if (impactAge < 0.85) {
            const lensP = impactAge / 0.85;
            const compress = 1 - Math.sin(clamp(impactAge / 0.28, 0, 1) * Math.PI) * 0.26;
            const lensAlpha = (1 - easeOutCubic(lensP)) * (0.38 + reduction * 0.42);
            ctx.save();
            ctx.translate(wallFaceX - 4, wallFaceY);
            ctx.rotate(-0.18);
            ctx.scale(compress, 1);
            const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 46 + ringCount * 10);
            lg.addColorStop(0, `rgba(224, 242, 254, ${(lensAlpha * 0.95).toFixed(3)})`);
            lg.addColorStop(0.4, `rgba(34, 211, 238, ${(lensAlpha * 0.65).toFixed(3)})`);
            lg.addColorStop(0.75, `rgba(129, 140, 248, ${(lensAlpha * 0.35).toFixed(3)})`);
            lg.addColorStop(1, 'rgba(129, 140, 248, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.ellipse(0, 0, 16 + ringCount * 5, 48 + ringCount * 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Expanding kinetic shock-absorber arcs (1 / 2 / 3 layers based on level)
          for (let ring = 0; ring < ringCount; ring++) {
            const rp = clamp((impactAge - ring * 0.08) / 1.15, 0, 1);
            if (rp <= 0) continue;
            const rad = lerp(18, 86 + ring * 28, easeOutCubic(rp));
            ctx.save();
            ctx.globalAlpha = (1 - rp) * (0.85 - ring * 0.16);
            ctx.strokeStyle = ring === 0 ? '#22d3ee' : ring === 1 ? '#818cf8' : '#c084fc';
            ctx.lineWidth = 3.2 - ring * 0.7;
            ctx.beginPath();
            ctx.arc(wallFaceX - 2, wallFaceY, rad, Math.PI * 0.56, Math.PI * 1.44);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Bottom 2-Row Vanilla Heart Comparison (Plain Elytra vs. Dampening Book, zero text)
        const dmgP = t < impactT ? 0 : easeOutCubic(clamp((t - impactT) / 0.36, 0, 1));
        const rawHP = lerp(10, 10 - rawDamage, dmgP);
        const dampHP = lerp(10, keptHearts, dmgP);

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, row1Y - 14);
        ctx.lineTo(w - padX, row1Y - 14);
        ctx.stroke();
        ctx.restore();

        // Subtle hurt jitter on plain Elytra hearts right after impact
        const hurtShake = impactAge >= 0 && impactAge < 0.4 ? Math.sin(impactAge * 58) * (1 - impactAge / 0.4) * 2.5 : 0;

        drawPixelSprite(ctx, TEX.elytra, padX + iconS * 0.5, row1Y + heartSize * 0.5, iconS, { alpha: 0.5 });
        drawPixelSprite(ctx, TEX.book_damp, padX + iconS * 0.5, row2Y + heartSize * 0.5, iconS);

        drawVanillaHearts(ctx, heartsStartX, row1Y + hurtShake, 10, rawHP, { size: heartSize, gap: 2 });
        drawVanillaHearts(ctx, heartsStartX, row2Y, 10, dampHP, {
          size: heartSize,
          gap: 2,
          savedFrom: impactAge >= 0 ? (10 - rawDamage) : undefined
        });
      }
    };
  }

  // ==========================================================================
  // SCENE 5: RESURGENCE — End cliff fall -> Void -> Totem pop -> Chorus Island
  // ==========================================================================
  function createResurgenceScene() {
    const stars = [];
    const rand = seededRand(99);
    for (let i = 0; i < 46; i++) {
      stars.push({
        x: rand(),
        y: rand() * 0.78,
        r: 1 + rand() * 1.4,
        phase: rand() * Math.PI * 2
      });
    }

    const voidMotes = [];
    for (let i = 0; i < 20; i++) {
      voidMotes.push({
        x: 0.08 + rand() * 0.84,
        y: 0.55 + rand() * 0.45,
        speed: 0.08 + rand() * 0.14,
        size: 2 + rand() * 3,
        phase: rand() * Math.PI * 2
      });
    }

    // Starting End cliff edge at top-left (Steve leaps/slips off into the Void)
    const cliffBlocks = [
      { x: -1, y: 0, z: -1, type: 'end_stone' },
      { x: 0, y: 0, z: -1, type: 'end_stone' },
      { x: -1, y: 0, z: 0, type: 'end_stone' },
      { x: 0, y: 0, z: 0, type: 'end_stone' },
      { x: -1, y: -1, z: 0, type: 'end_stone' },
      { x: 0, y: -1, z: 0, type: 'end_stone' },
      { x: -1, y: 1, z: -1, type: 'chorus' }
    ].sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.y - b.y);

    // Exact spawnTemporaryChorusIsland() layout from Evoker/MyEnchants.java
    const islandBlocks = [
      { x: 0, y: -1, z: 0, type: 'end_stone', delay: 0.04 },
      { x: 1, y: -1, z: 0, type: 'end_stone', delay: 0.09 },
      { x: 0, y: -1, z: 1, type: 'end_stone', delay: 0.12 },
      { x: 0, y: 0, z: 0, type: 'end_stone', delay: 0.16 },
      { x: 1, y: 0, z: 0, type: 'end_stone', delay: 0.21 },
      { x: -1, y: 0, z: 0, type: 'end_stone', delay: 0.24 },
      { x: 0, y: 0, z: 1, type: 'end_stone', delay: 0.27 },
      { x: 0, y: 0, z: -1, type: 'end_stone', delay: 0.30 },
      { x: 1, y: 0, z: 1, type: 'end_stone', delay: 0.34 },
      { x: -1, y: 0, z: -1, type: 'end_stone', delay: 0.38 },
      { x: 1, y: 0, z: -1, type: 'end_stone', delay: 0.41 },
      { x: 0, y: 1, z: 0, type: 'chorus', delay: 0.50 },
      { x: 0, y: 2, z: 0, type: 'chorus', delay: 0.58 },
      { x: 0, y: 3, z: 0, type: 'chorus_flower', delay: 0.67 }
    ].sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.y - b.y);

    let triggeredTotem = false;
    let spawnedIslandBurst = false;
    let spawnedWarpIn = false;

    return {
      duration: 7.4,
      reset() {
        triggeredTotem = false;
        spawnedIslandBurst = false;
        spawnedWarpIn = false;
      },
      render(ctx, w, h, t, _dt, particles, shakeRef, _lvl, parallaxY) {
        const popT = 1.98;
        const islandT = 2.72;
        const fadeEnd = t > 6.65 ? clamp((7.4 - t) / 0.75, 0, 1) : 1;

        drawStageGround(ctx, w, h, t >= popT ? '234, 179, 8' : '168, 85, 247', 0.62);

        // Twinkling End starfield (drifts upward slightly during fall to emphasize plunge)
        const starLift = t < popT ? easeInCubic(clamp((t - 0.4) / (popT - 0.4), 0, 1)) * 0.22 : 0.22;
        stars.forEach((s) => {
          const sy = ((s.y - starLift) % 0.8 + 0.8) % 0.8;
          const tw = 0.18 + 0.44 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
          ctx.fillStyle = `rgba(226, 232, 240, ${tw})`;
          ctx.fillRect(Math.round(s.x * w), Math.round(sy * h), Math.round(s.r), Math.round(s.r));
        });

        // Deep End Void abyss gradient at bottom + rising dark-purple void motes
        const voidDanger = t >= 1.32 && t < popT + 0.25
          ? (t < popT ? easeInCubic((t - 1.32) / (popT - 1.32)) : clamp(1 - (t - popT) / 0.25, 0, 1))
          : 0;
        const abyssG = ctx.createLinearGradient(0, h * 0.58, 0, h);
        abyssG.addColorStop(0, 'rgba(10, 10, 12, 0)');
        abyssG.addColorStop(0.45, `rgba(88, 28, 135, ${(0.12 + voidDanger * 0.16).toFixed(3)})`);
        abyssG.addColorStop(0.76, `rgba(${Math.round(lerp(59, 185, voidDanger))}, ${Math.round(lerp(7, 20, voidDanger))}, ${Math.round(lerp(100, 48, voidDanger))}, ${(0.22 + voidDanger * 0.24).toFixed(3)})`);
        abyssG.addColorStop(1, 'rgba(10, 10, 12, 0)');
        ctx.fillStyle = abyssG;
        ctx.fillRect(0, h * 0.58, w, h * 0.42);

        // Rising void dust motes
        voidMotes.forEach((m) => {
          const my = 1 - ((t * m.speed + m.phase) % 0.44);
          const ma = Math.sin(((1 - my) / 0.44) * Math.PI) * 0.38 * fadeEnd;
          ctx.fillStyle = voidDanger > 0.35
            ? `rgba(248, 113, 113, ${(ma * 1.1).toFixed(3)})`
            : `rgba(192, 132, 252, ${ma.toFixed(3)})`;
          ctx.fillRect(Math.round(m.x * w), Math.round(my * h), Math.round(m.size), Math.round(m.size));
        });

        const tileW = clamp(Math.min(w * 0.10, (h - 108) / 4.1), 28, 56);
        const tileH = tileW * 0.5;

        // PHASE 1 (0.00 - 2.00s): Stepping off the End cliff & plunging into the Void
        if (t < popT + 0.12) {
          const fallT = clamp((t - 0.42) / (popT - 0.42), 0, 1);
          const camDrop = easeInCubic(fallT) * h * 0.52;
          const cliffAlpha = clamp(1 - fallT * 1.35, 0, 1);

          const cliffOx = w * 0.35;
          const cliffOy = h * 0.32 - camDrop + parallaxY * 0.4;

          if (cliffAlpha > 0.02) {
            cliffBlocks.forEach((b) => {
              drawTexturedIsoBlock(ctx, b.x, b.y, b.z, cliffOx, cliffOy, tileW * 0.9, tileH * 0.9, b.type, {
                alpha: cliffAlpha
              });
            });
          }

          // Steve runs off the edge and tumbles down into the abyss holding Totem of Undying
          const edgeP = isoProject(0.25, 1, 0.25, cliffOx, cliffOy, tileW * 0.9, tileH * 0.9);
          let sx = edgeP.x;
          let sy = edgeP.y - tileH * 0.85;
          let armsUp = false;
          let rot = 0;

          if (t < 0.42) {
            const stepP = t / 0.42;
            sx = lerp(edgeP.x - 18, w * 0.49, easeOutCubic(stepP));
            sy = lerp(edgeP.y - tileH * 0.85, edgeP.y - tileH * 1.05, Math.sin(stepP * Math.PI));
            rot = stepP * 0.12;
          } else {
            sx = lerp(w * 0.49, w * 0.5, easeOutCubic(fallT));
            sy = lerp(edgeP.y - tileH * 0.5, h * 0.83, easeInCubic(fallT));
            armsUp = true;
            rot = Math.sin(fallT * Math.PI * 2.2) * 0.16;
          }

          const steveAlpha = t > popT ? clamp(1 - (t - popT) / 0.12, 0, 1) : 1;
          const steveScale = clamp(w * 0.0038, 2.0, 2.7);

          // Soft golden glow around the enchanted Totem in Steve's hand
          const tg = ctx.createRadialGradient(sx + 16, sy + 2, 2, sx + 16, sy + 2, 26);
          tg.addColorStop(0, `rgba(250, 204, 21, ${(0.34 * steveAlpha).toFixed(3)})`);
          tg.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.arc(sx + 16, sy + 2, 26, 0, Math.PI * 2);
          ctx.fill();

          drawVanillaSteveFront(ctx, sx, sy, steveScale, {
            alpha: steveAlpha,
            rotation: rot,
            armsUp,
            armSwing: Math.sin(t * 16) * 0.22,
            legSwing: Math.sin(t * 15) * 0.24,
            heldItem: TEX.totem
          });
        }

        // PHASE 2 (1.98 - 3.15s): Totem of Undying Pop + Chorus Warp Pillar
        if (t >= popT && !triggeredTotem) {
          triggeredTotem = true;
          shakeRef.value = Math.max(shakeRef.value, 6.5);
          // Totem gold & emerald burst
          particles.spawnBurst(w * 0.5, h * 0.78, 36, {
            colors: ['#facc15', '#fef08a', '#21DE00', '#4ade80'],
            speedMin: 70,
            speedMax: 255,
            gravity: 115,
            vyBias: -110,
            sizeMin: 4,
            sizeMax: 7,
            lifeMin: 0.65,
            lifeMax: 1.25
          });
          // Portal & Dragon Breath burst (faithful to MyEnchants.java)
          particles.spawnBurst(w * 0.5, h * 0.78, 22, {
            colors: ['#c084fc', '#a855f7', '#e879f9'],
            speedMin: 40,
            speedMax: 175,
            gravity: -45,
            vyBias: -95,
            sizeMin: 3,
            sizeMax: 6,
            lifeMin: 0.7,
            lifeMax: 1.35
          });
        }

        if (t >= popT && t < 3.25) {
          const tp = clamp((t - popT) / 1.15, 0, 1);
          const cy = lerp(h * 0.78, h * 0.44, easeOutCubic(tp));

          // Vertical Chorus Warp Beam rising from the Void
          const beamAlpha = tp < 0.25 ? tp / 0.25 : clamp(1 - (tp - 0.25) / 0.75, 0, 1);
          const beamW = lerp(52, 16, tp);
          const bg = ctx.createLinearGradient(w * 0.5 - beamW, 0, w * 0.5 + beamW, 0);
          bg.addColorStop(0, 'rgba(168, 85, 247, 0)');
          bg.addColorStop(0.35, `rgba(168, 85, 247, ${(beamAlpha * 0.26).toFixed(3)})`);
          bg.addColorStop(0.5, `rgba(250, 204, 21, ${(beamAlpha * 0.42).toFixed(3)})`);
          bg.addColorStop(0.65, `rgba(168, 85, 247, ${(beamAlpha * 0.26).toFixed(3)})`);
          bg.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = bg;
          ctx.fillRect(w * 0.5 - beamW, h * 0.14, beamW * 2, h * 0.78);

          // Expanding gold + chorus concentric shockwaves
          ctx.save();
          ctx.globalAlpha = (1 - tp) * 0.85;
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(w * 0.5, cy, lerp(18, 138, easeOutCubic(tp)), 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(w * 0.5, cy, lerp(12, 102, easeOutCubic(tp)), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Iconic vanilla Totem pop
          const scale = tp < 0.32 ? easeSpringOut(tp / 0.32) * 1.15 : lerp(1.15, 1.48, (tp - 0.32) / 0.68);
          const alpha = tp < 0.58 ? 1 : clamp((1 - tp) / 0.42, 0, 1);
          drawPixelSprite(ctx, TEX.totem, w * 0.5, cy, clamp(w * 0.135, 64, 96) * scale, {
            rotation: Math.sin(tp * Math.PI * 2.2) * 0.22,
            alpha
          });
        }

        // PHASE 3 (2.72 - 7.40s): Temporary Chorus Island Materialization + Slow Falling Landing
        if (t >= islandT) {
          const ox = w * 0.5;
          const oy = h * 0.66 + parallaxY * 0.65;

          if (!spawnedIslandBurst && t >= islandT + 0.18) {
            spawnedIslandBurst = true;
            particles.spawnBurst(ox, oy - 12, 26, {
              colors: ['#c084fc', '#a855f7', '#e9d5ff', '#facc15'],
              speedMin: 35,
              speedMax: 135,
              gravity: -35,
              vyBias: -38,
              sizeMin: 3,
              sizeMax: 5.5,
              lifeMin: 0.75,
              lifeMax: 1.45
            });
          }

          // Materialize every voxel of the Chorus Island with spring pop & purple portal rim
          islandBlocks.forEach((b) => {
            const localT = clamp((t - islandT - b.delay) / 0.38, 0, 1);
            if (localT <= 0) return;
            const sc = easeSpringOut(localT) * fadeEnd;
            const rimA = clamp(1 - localT * 1.15, 0, 1) * fadeEnd;
            const rise = (1 - easeOutCubic(localT)) * 18;
            drawTexturedIsoBlock(ctx, b.x, b.y, b.z, ox, oy + rise, tileW, tileH, b.type, {
              scale: sc,
              alpha: sc,
              outline: rimA > 0.03 ? `rgba(192, 132, 252, ${(rimA * 0.85).toFixed(3)})` : null,
              outlineWidth: 1.4
            });
          });

          // Soft purple glow crowning the Chorus Flower once bloomed
          if (t >= islandT + 0.85) {
            const flowerP = isoProject(0, 3, 0, ox, oy, tileW, tileH);
            const flGlowA = clamp((t - islandT - 0.85) / 0.45, 0, 1) * fadeEnd * (0.28 + 0.08 * Math.sin(t * 4));
            const fg = ctx.createRadialGradient(flowerP.x, flowerP.y - tileH, 2, flowerP.x, flowerP.y - tileH, 42);
            fg.addColorStop(0, `rgba(216, 180, 254, ${flGlowA.toFixed(3)})`);
            fg.addColorStop(1, 'rgba(168, 85, 247, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(flowerP.x, flowerP.y - tileH, 42, 0, Math.PI * 2);
            ctx.fill();
          }

          // Steve warps above island & floats down gently with Slow Falling
          if (t >= 3.30) {
            const landP = clamp((t - 3.30) / 1.25, 0, 1);
            const standP = isoProject(1, 1, 0, ox, oy, tileW, tileH);
            const targetY = standP.y - tileH * 0.92;
            const py = lerp(targetY - 104, targetY, easeOutCubic(landP));
            const swayX = (1 - landP) * Math.sin((t - 3.30) * 6.5) * 9;

            if (!spawnedWarpIn) {
              spawnedWarpIn = true;
              particles.spawnBurst(standP.x, targetY - 96, 18, {
                colors: ['#c084fc', '#e9d5ff', '#facc15'],
                speedMin: 35,
                speedMax: 115,
                gravity: -20,
                vyBias: -15,
                lifeMin: 0.5,
                lifeMax: 1.0
              });
            }

            // Slow Falling golden-white feather rings drifting under Steve during descent
            if (landP < 0.98) {
              for (let r = 0; r < 2; r++) {
                const ringP = ((t - 3.30) * 1.4 + r * 0.5) % 1;
                ctx.save();
                ctx.globalAlpha = (1 - ringP) * (1 - landP) * 0.65 * fadeEnd;
                ctx.strokeStyle = r === 0 ? '#fef08a' : '#e9d5ff';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(standP.x + swayX, py + 24 + ringP * 24, 14 + ringP * 14, 6 + ringP * 5, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
            } else {
              // Subtle safe-ground shadow ring
              ctx.save();
              ctx.globalAlpha = fadeEnd * 0.35;
              ctx.fillStyle = '#000000';
              ctx.beginPath();
              ctx.ellipse(standP.x, targetY + 26, 14, 6, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            drawVanillaSteveFront(ctx, standP.x + swayX, py, clamp(w * 0.0036, 1.95, 2.55), {
              alpha: clamp((t - 3.30) / 0.2, 0, 1) * fadeEnd,
              armsUp: landP < 0.82,
              armSwing: landP < 0.82 ? Math.sin(t * 7) * 0.12 : Math.sin(t * 3) * 0.04,
              legSwing: landP < 0.82 ? Math.sin(t * 6) * 0.08 : 0
            });
          }
        }

        // Top-Left Vanilla Hearts HUD:
        // Falls to 0.5 heart in the Void -> Totem triggers Regeneration + 4 golden Absorption hearts!
        const heartSize = clamp(Math.floor(w * 0.029), 14, 17);
        if (t < popT) {
          const voidDrop = t < 1.32 ? 10 : lerp(10, 0.5, easeInCubic(clamp((t - 1.32) / (popT - 1.32), 0, 1)));
          const dangerJitter = t >= 1.45 ? Math.sin(t * 62) * 2.2 : 0;
          drawVanillaHearts(ctx, 20, 22 + dangerJitter, 10, voidDrop, { size: heartSize, gap: 2 });
        } else {
          const regenP = clamp((t - popT) / 2.8, 0, 1);
          const hp = lerp(1.0, 5.5, easeOutCubic(regenP));
          const absCount = Math.min(4, Math.floor(clamp((t - popT - 0.12) / 0.22, 0, 4.1)));
          ctx.save();
          ctx.globalAlpha = fadeEnd;
          drawVanillaHearts(ctx, 20, 22, 10, hp, { size: heartSize, gap: 2, absorbingCount: absCount });
          ctx.restore();
        }
      }
    };
  }

  // ==========================================================================
  // SCENE 6: SECOND WIND — spear lunges; two hunger rows, plain spear vs. book
  // ==========================================================================
  function createSecondWindScene() {
    const dashTimes = [0.65, 1.95, 3.25];
    const firedDashes = new Set();
    const windArcs = [];

    return {
      duration: 6.0,
      reset() {
        firedDashes.clear();
        windArcs.length = 0;
      },
      render(ctx, w, h, t, dt, particles, shakeRef, level, parallaxY) {
        drawStageGround(ctx, w, h, '34, 211, 238', 0.56);

        const reduction = level === 2 ? 0.50 : 0.25;

        const padX = clamp(Math.round(w * 0.08), 18, 44);
        const foodSize = clamp(Math.floor((w - padX * 2) * 0.033), 14, 18);
        const iconS = foodSize + 8;
        const foodStartX = padX + iconS + 14;
        const row2Y = Math.round(h - 38);
        const row1Y = Math.round(row2Y - 40);

        let dashIndex = 0;
        let dashBurst = 0;
        let px = w * 0.14;
        const stride = (w * 0.68) / 3;
        const laneY = Math.round(row1Y * 0.50) + parallaxY * 0.45;

        dashTimes.forEach((dt0, idx) => {
          if (t >= dt0) {
            dashIndex = idx + 1;
            const localP = clamp((t - dt0) / 0.45, 0, 1);
            px += stride * easeSpringOut(localP);
            if (localP < 1) dashBurst = Math.max(dashBurst, 1 - localP);
            if (!firedDashes.has(idx)) {
              firedDashes.add(idx);
              shakeRef.value = Math.max(shakeRef.value, 3.2);
              const burstX = w * 0.14 + idx * stride;
              windArcs.push({ x: burstX + 18, y: laneY, life: 0 });
              particles.spawnBurst(burstX + 12, laneY, 16, {
                colors: ['#22d3ee', '#67e8f9', '#ecfeff', '#0a67e5'],
                angleMin: Math.PI * 0.72,
                angleMax: Math.PI * 1.28,
                speedMin: 65,
                speedMax: 195,
                gravity: 20,
                vyBias: 0,
                lifeMin: 0.35,
                lifeMax: 0.75
              });
            }
          }
        });

        const floorY = Math.round(laneY + 42);
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(w * 0.08, floorY);
        ctx.lineTo(w * 0.92, floorY);
        ctx.stroke();
        for (let m = 0; m <= 3; m++) {
          const tx = Math.round(w * 0.14 + m * stride);
          ctx.fillStyle = m > 0 && m <= dashIndex ? 'rgba(34, 211, 238, 0.8)' : 'rgba(255,255,255,0.16)';
          ctx.fillRect(tx, floorY - 4, 1, 9);
        }
        ctx.restore();

        for (let i = windArcs.length - 1; i >= 0; i--) {
          const wa = windArcs[i];
          wa.life += dt;
          const p = clamp(wa.life / 0.65, 0, 1);
          if (p >= 1) {
            windArcs.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.8;
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2.4 * (1 - p * 0.4);
          const rx = wa.x + easeOutCubic(p) * stride * 0.78;
          ctx.beginPath();
          ctx.arc(rx, wa.y, 26 + p * 16, -Math.PI * 0.36, Math.PI * 0.36);
          ctx.stroke();
          ctx.restore();
          drawPixelSprite(ctx, TEX.windCharge, rx - 18, wa.y, 24, { alpha: (1 - p) * 0.75, rotation: p * 4 });
        }

        const steveScale = clamp(w * 0.0044, 2.3, 3.0);
        const lean = dashBurst > 0.05 ? 0.24 * dashBurst : 0.03;
        const lungeArm = dashBurst > 0.05 ? -1.45 : -1.15;

        if (dashBurst > 0.15) {
          drawVanillaSteveSide(ctx, px - 22 * dashBurst, laneY, steveScale, {
            alpha: 0.24 * dashBurst,
            rotation: lean,
            stride: 0.55 * dashBurst,
            armAngle: lungeArm,
            holdSpear: true
          });
        }

        drawVanillaSteveSide(ctx, px, laneY, steveScale, {
          rotation: lean,
          stride: dashBurst > 0.05 ? 0.58 * dashBurst : Math.sin(t * 2) * 0.06,
          armAngle: lungeArm,
          holdSpear: true
        });

        // Two hunger rows: plain spear (top) vs. spear with the enchanted book (bottom).
        let smoothDashes = 0;
        dashTimes.forEach((dt0) => {
          if (t >= dt0) smoothDashes += easeOutCubic(clamp((t - dt0) / 0.55, 0, 1));
        });
        const baseHunger = clamp(10 - smoothDashes * 2.2, 0, 10);
        const swHunger = clamp(10 - smoothDashes * 2.2 * (1 - reduction), 0, 10);

        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, row1Y - 14);
        ctx.lineTo(w - padX, row1Y - 14);
        ctx.stroke();
        ctx.restore();

        drawPixelSprite(ctx, TEX.spear, padX + iconS * 0.5, row1Y + foodSize * 0.5, iconS, { alpha: 0.5 });
        drawPixelSprite(ctx, level === 2 ? TEX.book_sw2 : TEX.book_sw1, padX + iconS * 0.5, row2Y + foodSize * 0.5, iconS);

        drawVanillaHunger(ctx, foodStartX, row1Y, 10, baseHunger, { size: foodSize, gap: 2 });
        drawVanillaHunger(ctx, foodStartX, row2Y, 10, swHunger, { size: foodSize, gap: 2 });
      }
    };
  }

  const SCENE_FACTORIES = {
    harvester: createHarvesterScene,
    delving: createDelvingScene,
    cleaving: createCleavingScene,
    dampening: createDampeningScene,
    resurgence: createResurgenceScene,
    second_wind: createSecondWindScene
  };

  // ==========================================================================
  // PIXEL-EXACT PILL POSITIONING (integer offsets)
  // ==========================================================================
  function positionExactPill(container, pill, btn, vertical = true) {
    if (!container || !pill || !btn) return;
    const w = Math.round(btn.offsetWidth);
    const h = Math.round(btn.offsetHeight);
    if (w === 0 || h === 0) return;

    const x = Math.round(btn.offsetLeft);
    const y = Math.round(btn.offsetTop);

    const first = !pill.dataset.exactPlaced;
    if (first) pill.style.transition = 'none';

    pill.style.width = `${w}px`;
    if (vertical) {
      pill.style.height = `${h}px`;
      pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    } else {
      pill.style.transform = `translate3d(${x}px, 0, 0)`;
    }

    if (first) {
      pill.dataset.exactPlaced = '1';
      void pill.offsetHeight;
      pill.style.transition = '';
    }
  }

  // ==========================================================================
  // CONTROLLER
  //  - Each visible scene is a "layer" (own scene state, particles, clock).
  //  - Switching enchant (or level) snaps immediately: the old layer keeps
  //    playing while it scales/blurs/fades out and the new one springs in.
  // ==========================================================================
  function initEnchantsShowcase() {
    const root = document.getElementById('custom-enchants');
    const canvas = document.getElementById('enchants-sim-canvas');
    const canvasWrap = document.getElementById('enchants-canvas-wrap');
    const selector = document.getElementById('enchants-selector');
    const selectorPill = document.getElementById('enchants-selector-pill');
    const chaptersWrap = document.getElementById('enchants-chapters');

    if (!root || !canvas || !canvasWrap || !selector || !chaptersWrap) return;

    const chapters = Array.from(chaptersWrap.querySelectorAll('.enchant-chapter'));
    const tabBtns = Array.from(selector.querySelectorAll('.enchants-tab-btn'));

    const ctx = canvas.getContext('2d');
    const supportsFilter = typeof ctx.filter === 'string';

    const makeBuffer = () => {
      const c = document.createElement('canvas');
      return { canvas: c, ctx: c.getContext('2d') };
    };
    const bufPrev = makeBuffer();
    const bufCur = makeBuffer();

    const levelsState = { harvester: 1, delving: 1, cleaving: 1, dampening: 3, resurgence: 1, second_wind: 2 };

    let activeId = 'harvester';
    let cur = null;
    let prev = null;
    let trans = null;
    let lastTs = 0;
    let rafId = null;
    let isInView = false;
    let cssW = 680;
    let cssH = 480;
    let dpr = 1;
    let parallaxY = 0;
    let programmaticScroll = false;
    let programmaticTimer = null;
    let headerRevealed = false;

    const isMobileMode = () => window.matchMedia('(max-width: 960px)').matches;
    const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function createLayer(id) {
      return {
        id,
        level: levelsState[id] || 1,
        scene: SCENE_FACTORIES[id](),
        elapsed: 0,
        particles: new ParticlePool(),
        shake: { value: 0 }
      };
    }

    function stepLayer(layer, dt) {
      layer.elapsed += dt;
      if (layer.elapsed >= layer.scene.duration) {
        layer.elapsed = 0;
        layer.particles.clear();
        layer.scene.reset();
      }
      layer.particles.update(dt);
      layer.shake.value = layer.shake.value > 0.1 ? layer.shake.value * Math.pow(0.82, dt * 60) : 0;
    }

    function drawLayer(layer, c, dt, timeOverride) {
      c.save();
      if (layer.shake.value > 0.1) {
        c.translate((Math.random() - 0.5) * layer.shake.value * 2, (Math.random() - 0.5) * layer.shake.value * 2);
      }
      const t = timeOverride !== undefined ? timeOverride : layer.elapsed;
      layer.scene.render(c, cssW, cssH, t, dt, layer.particles, layer.shake, layer.level, parallaxY);
      layer.particles.draw(c);
      c.restore();
    }

    function composite(buf, alpha, scale, ty, blur) {
      if (alpha <= 0.003) return;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(cssW / 2, cssH / 2 + ty);
      ctx.scale(scale, scale);
      ctx.translate(-cssW / 2, -cssH / 2);
      if (supportsFilter && blur > 0.2) ctx.filter = `blur(${blur.toFixed(2)}px)`;
      ctx.drawImage(buf.canvas, 0, 0, cssW, cssH);
      ctx.restore();
    }

    function resizeCanvas() {
      const rect = canvasWrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = Math.round(rect.width);
      cssH = Math.round(rect.height);
      [canvas, bufPrev.canvas, bufCur.canvas].forEach((c) => {
        c.width = Math.round(cssW * dpr);
        c.height = Math.round(cssH * dpr);
      });
      [ctx, bufPrev.ctx, bufCur.ctx].forEach((c) => c.setTransform(dpr, 0, 0, dpr, 0, 0));
    }

    function renderStatic() {
      ctx.clearRect(0, 0, cssW, cssH);
      drawLayer(cur, ctx, 0.016, cur.scene.duration * 0.48);
    }

    function startTransition(nextLayer) {
      if (prefersReducedMotion()) {
        cur = nextLayer;
        prev = null;
        trans = null;
        renderStatic();
        return;
      }
      // If a transition is already running, the outgoing layer starts at its current visibility.
      const baseAlpha = trans ? clamp(easeOutCubic(trans.p) * 1.25, 0, 1) : 1;
      prev = cur;
      cur = nextLayer;
      trans = { p: 0, baseAlpha };
    }

    function frame(ts) {
      if (!isInView || document.hidden) {
        rafId = null;
        return;
      }
      const homeTab = document.getElementById('tab-home');
      if (homeTab && !homeTab.classList.contains('active')) {
        rafId = null;
        return;
      }

      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      stepLayer(cur, dt);
      ctx.clearRect(0, 0, cssW, cssH);

      if (!trans) {
        drawLayer(cur, ctx, dt);
      } else {
        stepLayer(prev, dt);
        trans.p = clamp(trans.p + (dt * 1000) / TRANSITION_MS, 0, 1);
        const e = easeOutQuart(trans.p);

        bufPrev.ctx.clearRect(0, 0, cssW, cssH);
        bufCur.ctx.clearRect(0, 0, cssW, cssH);
        drawLayer(prev, bufPrev.ctx, dt);
        drawLayer(cur, bufCur.ctx, dt);

        const prevAlpha = trans.baseAlpha * (1 - clamp(e * 1.3, 0, 1));
        const curAlpha = clamp(e * 1.25, 0, 1);

        composite(bufPrev, prevAlpha, lerp(1, 0.9, e), lerp(0, -12, e), e * 7);
        composite(bufCur, curAlpha, lerp(1.08, 1, e), lerp(16, 0, e), (1 - e) * 9);

        if (trans.p >= 1) {
          trans = null;
          prev = null;
        }
      }

      rafId = requestAnimationFrame(frame);
    }

    function startLoop() {
      if (prefersReducedMotion()) {
        renderStatic();
        return;
      }
      if (!rafId && isInView && !document.hidden) {
        lastTs = 0;
        rafId = requestAnimationFrame(frame);
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    // ---- UI sync helpers ----
    function syncSelectorPill() {
      const btn = selector.querySelector('.enchants-tab-btn.active');
      if (btn) positionExactPill(selector, selectorPill, btn, true);
    }

    function syncChapterLevelPills() {
      chapters.forEach((ch) => {
        const sw = ch.querySelector('.enchant-chapter-lvl-switch');
        const pl = ch.querySelector('.enchant-chapter-lvl-pill');
        const activeBtn = sw && sw.querySelector('.enchant-level-btn.active');
        if (sw && pl && activeBtn) positionExactPill(sw, pl, activeBtn, false);
      });
    }

    function applyGlintMask(el, url) {
      if (!el) return;
      el.style.webkitMaskImage = `url("${url}")`;
      el.style.maskImage = `url("${url}")`;
    }

    function initChapterBookMasks() {
      chapters.forEach((ch) => {
        const cfg = ENCHANTS[ch.dataset.enchant];
        if (!cfg) return;
        const lvl = levelsState[cfg.id] || 1;
        applyGlintMask(ch.querySelector('.enchant-glint-layer[data-glint="book"]'), cfg.books[lvl] || cfg.books[1]);
      });
    }

    function updateLevelUI(id, lvl) {
      const cfg = ENCHANTS[id];
      if (!cfg || levelsState[id] === lvl) return;
      levelsState[id] = lvl;

      const ch = chaptersWrap.querySelector(`.enchant-chapter[data-enchant="${id}"]`);
      if (ch) {
        const bookUrl = cfg.books[lvl] || cfg.books[1];
        const bookImg = ch.querySelector('.enchant-chapter-book-img');
        const ttEnch = ch.querySelector('.mc-tt-ench');
        const effectNode = ch.querySelector('[data-dynamic-effect]');

        if (bookImg) bookImg.src = bookUrl;
        applyGlintMask(ch.querySelector('.enchant-glint-layer[data-glint="book"]'), bookUrl);
        if (ttEnch) ttEnch.textContent = `${ttEnch.dataset.name || ttEnch.textContent.replace(/\s+[IV]+$/, '')} ${ROMAN[lvl]}`;

        if (effectNode) {
          if (id === 'dampening') {
            const pct = lvl === 1 ? 50 : lvl === 2 ? 70 : 85;
            effectNode.textContent = `Pohlcuje kinetické poškození z nárazu Elytrou o ${pct} % (úroveň I: 50 %, II: 70 %, III: 85 %).`;
          } else if (id === 'second_wind') {
            const pct = lvl === 2 ? 50 : 25;
            effectNode.textContent = `Snižuje vyčerpání hladu během 1,5 s po Lunge výpadu kopím o ${pct} % (úroveň I: 25 %, II: 50 %).`;
          }
        }

        const sw = ch.querySelector('.enchant-chapter-lvl-switch');
        const pl = ch.querySelector('.enchant-chapter-lvl-pill');
        if (sw) {
          sw.querySelectorAll('.enchant-level-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.level) === lvl));
          const activeBtn = sw.querySelector('.enchant-level-btn.active');
          if (pl && activeBtn) positionExactPill(sw, pl, activeBtn, false);
        }
      }

      // Level change re-morphs the active scene so the new strength is visible straight away.
      if (id === activeId && cur) startTransition(createLayer(id));
    }

    const FOCUS_RATIO = 0.54;
    let wheelLockUntil = 0;

    function setActiveEnchant(id, opts = {}) {
      if (!ENCHANTS[id]) return;
      const changed = id !== activeId || !cur;
      activeId = id;

      root.style.setProperty('--enchant-accent', ENCHANTS[id].accent);

      tabBtns.forEach((btn) => {
        const match = btn.dataset.enchant === id;
        btn.classList.toggle('active', match);
        btn.setAttribute('aria-selected', match ? 'true' : 'false');
      });
      chapters.forEach((ch) => ch.classList.toggle('is-active', ch.dataset.enchant === id));
      syncSelectorPill();

      if (changed) {
        const layer = createLayer(id);
        if (!cur) {
          cur = layer;
          if (prefersReducedMotion()) renderStatic();
        } else {
          startTransition(layer);
        }
      }

      if (opts.scrollToChapter && !isMobileMode()) {
        const targetCh = chaptersWrap.querySelector(`.enchant-chapter[data-enchant="${id}"]`);
        if (targetCh) {
          programmaticScroll = true;
          const rect = targetCh.getBoundingClientRect();
          const targetTop = window.scrollY + rect.top + rect.height * 0.5 - window.innerHeight * FOCUS_RATIO;
          window.scrollTo({ top: Math.max(0, targetTop), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
          clearTimeout(programmaticTimer);
          programmaticTimer = setTimeout(() => { programmaticScroll = false; }, 460);
        }
      }
    }

    // ---- Scroll-driven active chapter (desktop) ----
    function handleScroll() {
      if (isMobileMode()) {
        parallaxY = 0;
        return;
      }

      if (!headerRevealed) {
        const header = root.querySelector('.enchants-editorial-head');
        if (header && header.getBoundingClientRect().top < window.innerHeight * 0.92) {
          header.classList.add('is-revealed');
          headerRevealed = true;
        }
      }

      const focusY = window.innerHeight * FOCUS_RATIO;
      let bestId = activeId;
      let bestDist = Infinity;
      let bestRect = null;

      chapters.forEach((ch) => {
        const r = ch.getBoundingClientRect();
        const dist = Math.abs(r.top + r.height * 0.5 - focusY);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = ch.dataset.enchant;
          bestRect = r;
        }
      });

      if (bestRect && !prefersReducedMotion()) {
        const norm = clamp((bestRect.top + bestRect.height * 0.5 - focusY) / (window.innerHeight * 0.6), -1, 1);
        parallaxY = norm * 12;
      } else {
        parallaxY = 0;
      }

      if (programmaticScroll) {
        clearTimeout(programmaticTimer);
        programmaticTimer = setTimeout(() => { programmaticScroll = false; }, 180);
        return;
      }

      if (bestId && bestId !== activeId) setActiveEnchant(bestId);
    }

    // ---- Instant 1-tick wheel snap between enchants (desktop) ----
    window.addEventListener('wheel', (e) => {
      if (isMobileMode() || !isInView) return;
      if (e.ctrlKey || e.metaKey) return;
      const homeTab = document.getElementById('tab-home');
      if (homeTab && !homeTab.classList.contains('active')) return;
      if (Math.abs(e.deltaY) < 4) return;

      const focusY = window.innerHeight * FOCUS_RATIO;
      const firstR = chapters[0].getBoundingClientRect();
      const lastR = chapters[chapters.length - 1].getBoundingClientRect();
      const firstCenter = firstR.top + firstR.height * 0.5;
      const lastCenter = lastR.top + lastR.height * 0.5;

      // Only engage while the chapter list spans the viewport focus zone
      if (firstR.top > focusY + 40 || lastR.bottom < focusY - 40) return;

      const dir = e.deltaY > 0 ? 1 : -1;
      const curIdx = Math.max(0, chapters.findIndex((c) => c.dataset.enchant === activeId));
      const curR = chapters[curIdx].getBoundingClientRect();
      const curCenter = curR.top + curR.height * 0.5;

      // Allow seamless free exit above Harvester or below Second Wind
      if (dir < 0 && curIdx <= 0 && firstCenter >= focusY - 24) return;
      if (dir > 0 && curIdx >= chapters.length - 1 && lastCenter <= focusY + 24) return;

      e.preventDefault();

      const now = performance.now();
      if (now < wheelLockUntil) return;

      // When scrolling into Harvester from above (or Second Wind from below),
      // settle squarely onto the entry chapter first instead of skipping past it!
      let targetIdx;
      let cooldown = 440;
      if (dir > 0 && curIdx === 0 && firstCenter > focusY + 52) {
        targetIdx = 0;
        cooldown = 580;
      } else if (dir < 0 && curIdx === chapters.length - 1 && lastCenter < focusY - 52) {
        targetIdx = chapters.length - 1;
        cooldown = 580;
      } else if (dir > 0 && curCenter > focusY + 95) {
        targetIdx = curIdx;
        cooldown = 480;
      } else if (dir < 0 && curCenter < focusY - 95) {
        targetIdx = curIdx;
        cooldown = 480;
      } else {
        targetIdx = clamp(curIdx + dir, 0, chapters.length - 1);
      }

      wheelLockUntil = now + cooldown;
      setActiveEnchant(chapters[targetIdx].dataset.enchant, { scrollToChapter: true });
    }, { passive: false });

    // ---- Fallback snap after scrollbar drag / touch ----
    let snapTimer = null;
    let touching = false;

    function snapToNearestChapter() {
      if (isMobileMode() || touching || !isInView || programmaticScroll) return;

      const focusY = window.innerHeight * FOCUS_RATIO;
      let bestIdx = -1;
      let bestDist = Infinity;
      chapters.forEach((ch, i) => {
        const r = ch.getBoundingClientRect();
        const d = r.top + r.height * 0.5 - focusY;
        if (Math.abs(d) < Math.abs(bestDist)) {
          bestDist = d;
          bestIdx = i;
        }
      });
      if (bestIdx < 0) return;

      const rect = chapters[bestIdx].getBoundingClientRect();
      if (Math.abs(bestDist) > rect.height * 0.5) return;
      if (Math.abs(bestDist) < 3) return;

      if (bestIdx === 0 && bestDist > 0) return;
      if (bestIdx === chapters.length - 1 && bestDist < 0) return;

      programmaticScroll = true;
      window.scrollTo({ top: window.scrollY + bestDist, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      clearTimeout(programmaticTimer);
      programmaticTimer = setTimeout(() => { programmaticScroll = false; }, 220);
    }

    function scheduleSnap() {
      clearTimeout(snapTimer);
      snapTimer = setTimeout(snapToNearestChapter, 120);
    }

    window.addEventListener('touchstart', () => { touching = true; }, { passive: true });
    window.addEventListener('touchend', () => {
      touching = false;
      scheduleSnap();
    }, { passive: true });
    window.addEventListener('touchcancel', () => {
      touching = false;
      scheduleSnap();
    }, { passive: true });

    let scrollTicking = false;
    window.addEventListener('scroll', () => {
      if (!isInView && headerRevealed) return;
      scheduleSnap();
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(() => {
          scrollTicking = false;
          handleScroll();
        });
      }
    }, { passive: true });

    // ---- Textures ----
    loadAllTextures(() => {
      if (prefersReducedMotion() && cur) requestAnimationFrame(renderStatic);
    });

    // ---- Events ----
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => setActiveEnchant(btn.dataset.enchant, { scrollToChapter: true }));
    });

    chapters.forEach((ch) => {
      ch.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const id = ch.dataset.enchant;
        if (id && id !== activeId && !isMobileMode()) setActiveEnchant(id, { scrollToChapter: true });
      });

      const chSwitch = ch.querySelector('.enchant-chapter-lvl-switch');
      if (chSwitch) {
        chSwitch.querySelectorAll('.enchant-level-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = ch.dataset.enchant;
            const lvl = Number(btn.dataset.level);
            if (!id || !lvl) return;
            if (id !== activeId) setActiveEnchant(id);
            updateLevelUI(id, lvl);
          });
        });
      }
    });

    // ---- Observers ----
    const onResize = () => {
      resizeCanvas();
      syncSelectorPill();
      syncChapterLevelPills();
      if (cur && prefersReducedMotion()) renderStatic();
    };

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(onResize);
      ro.observe(canvasWrap);
      ro.observe(selector);
    } else {
      window.addEventListener('resize', onResize);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(
        (entries) => {
          isInView = Boolean(entries[0] && entries[0].isIntersecting);
          if (isInView) {
            resizeCanvas();
            syncSelectorPill();
            syncChapterLevelPills();
            handleScroll();
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.02 }
      );
      io.observe(root);
    } else {
      isInView = true;
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop();
      else if (isInView) startLoop();
    });

    window.__syncEnchantsShowcase = function () {
      resizeCanvas();
      syncSelectorPill();
      syncChapterLevelPills();
      handleScroll();
      if (isInView) startLoop();
    };

    window.__focusEnchantShowcase = function (rawId) {
      const normalized = String(rawId || '').trim().toLowerCase().replace(/-/g, '_');
      resizeCanvas();
      if (ENCHANTS[normalized]) {
        setActiveEnchant(normalized, { scrollToChapter: true });
        if (isMobileMode()) {
          const navOffset = 84;
          const targetTop = Math.max(0, window.scrollY + root.getBoundingClientRect().top - navOffset);
          window.scrollTo({ top: targetTop, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      } else {
        const navOffset = 84;
        const targetTop = Math.max(0, window.scrollY + root.getBoundingClientRect().top - navOffset);
        window.scrollTo({ top: targetTop, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
      const header = root.querySelector('.enchants-editorial-head');
      if (header) header.classList.add('is-revealed');
      syncSelectorPill();
      syncChapterLevelPills();
      if (isInView) startLoop();
    };

    // ---- Init ----
    initChapterBookMasks();
    resizeCanvas();
    setActiveEnchant('harvester');
    requestAnimationFrame(() => {
      syncSelectorPill();
      syncChapterLevelPills();
      handleScroll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEnchantsShowcase);
  } else {
    initEnchantsShowcase();
  }
})();
