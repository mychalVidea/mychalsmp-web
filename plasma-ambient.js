/**
 * MYCHAL SMP Web — Ambient Volumetric Plasma & Interactive Join Deck Engine
 * 1) SMPClient subpage (#tab-launcher): fixed-anchor orbital plasma + mist dispersion + 1s cooldown emerald surge
 * 2) Join guide (#tab-join): interactive 4-step showcase + volumetric plasma that leaps cleanly from element to element
 */

(function () {
  'use strict';

  const LERP_RGB = (a, b, m) => [
    Math.round(a[0] + (b[0] - a[0]) * m),
    Math.round(a[1] + (b[1] - a[1]) * m),
    Math.round(a[2] + (b[2] - a[2]) * m)
  ];

  const SPECULAR_SELECTOR = [
    '.launcher-hub-card',
    '.launcher-feature-card',
    '.os-step-card',
    '.os-terminal-box',
    '.btn-launcher-download',
    '.btn-launcher-secondary',
    '.btn-term-copy',
    '.join-rail-step',
    '.join-preview-stage'
  ].join(', ');

  const MIST_PARTICLE_COUNT = 42;
  const JOIN_MIST_COUNT = 26;
  const SURGE_COOLDOWN_MS = 1000;

  const JOIN_STEPS_DATA = [
    {
      title: 'Hlavní menu',
      src: 'imgs/screenshot/multiplayer.png',
      alt: 'Otevření Multiplayeru v Minecraftu',
      hint: 'Klikni na Hra více hráčů / Multiplayer'
    },
    {
      title: 'Výběr serveru',
      src: 'imgs/screenshot/addsrvr.png',
      alt: 'Tlačítko Přidat server',
      hint: 'Dole v liště vyber Přidat server / Add Server'
    },
    {
      title: 'Nastavení připojení',
      src: 'imgs/screenshot/nameippack.png',
      alt: 'Nastavení IP adresy a textur',
      hint: 'Zadej mychalsmp.net a povol Server Resource Packs'
    },
    {
      title: 'Herní přihlášení',
      src: 'imgs/screenshot/registerhesloheslo.png',
      alt: 'Registrace v chatu serveru',
      hint: 'Originálka jde automaticky, warez zadá /register'
    }
  ];

  function wrapAngleDiff(fromAngle, toAngle) {
    let diff = (toAngle - fromAngle) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  function smoothstep01(x) {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  }

  function createMistParticles(count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2;
      const radialSeed = ((i * 37) % 100) / 100;
      const sizeSeed = ((i * 53) % 100) / 100;
      list.push({
        angle: baseAngle,
        speed: (i % 3 === 0 ? -1 : 1) * (0.28 + radialSeed * 0.42),
        radialOffset: (radialSeed - 0.5) * 22,
        size: 10 + sizeSeed * 14,
        phase: i * 1.17,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        scatterHeat: 0
      });
    }
    return list;
  }

  let launcherSection = null;
  let launcherCanvas = null;
  let inst = null;

  let joinSection = null;
  let joinCanvas = null;
  let joinState = null;

  let rafId = null;
  let lastFrameMs = 0;
  let reducedMotionQuery = null;
  let activeSpecularEls = new Set();

  function isReducedMotion() {
    if (!reducedMotionQuery && typeof window.matchMedia === 'function') {
      reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    }
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function clearAllSpecularStates() {
    activeSpecularEls.forEach((el) => {
      if (el && el.style) {
        el.style.removeProperty('--hover-alpha');
      }
    });
    activeSpecularEls.clear();
  }

  function updateSpecularTracking(rootEl, e) {
    if (!rootEl || isReducedMotion()) return;
    const x = e.clientX;
    const y = e.clientY;
    const nextActive = new Set();

    let cursorNode = e.target && typeof e.target.closest === 'function' ? e.target.closest(SPECULAR_SELECTOR) : null;
    while (cursorNode && rootEl.contains(cursorNode)) {
      const rect = cursorNode.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cursorNode.style.setProperty('--mx', `${(x - rect.left).toFixed(1)}px`);
        cursorNode.style.setProperty('--my', `${(y - rect.top).toFixed(1)}px`);
        cursorNode.style.setProperty('--hover-alpha', '1');
        nextActive.add(cursorNode);
      }
      const parent = cursorNode.parentElement;
      cursorNode = parent && typeof parent.closest === 'function' ? parent.closest(SPECULAR_SELECTOR) : null;
    }

    activeSpecularEls.forEach((prevEl) => {
      if (!nextActive.has(prevEl) && prevEl && prevEl.style) {
        prevEl.style.setProperty('--hover-alpha', '0');
      }
    });
    activeSpecularEls = nextActive;
  }

  function triggerEmeraldSurge(durationMs = 2100, burstCanvasX = null, burstCanvasY = null) {
    if (!inst) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (inst.lastSurgeTriggeredAt > 0 && now - inst.lastSurgeTriggeredAt < SURGE_COOLDOWN_MS) {
      return false;
    }

    inst.lastSurgeTriggeredAt = now;
    inst.surgeUntilMs = now + durationMs;
    inst.pulseRadius = 0;
    inst.pulseAlpha = 0.42;

    const originX = burstCanvasX !== null ? burstCanvasX : inst.canvas.width * 0.5;
    const originY = burstCanvasY !== null ? burstCanvasY : inst.canvas.height * 0.5;
    const cx = inst.canvas.width * 0.5;
    const cy = inst.canvas.height * 0.5;
    const scale = Math.min(inst.canvas.width, inst.canvas.height) / 370;

    for (let i = 0; i < inst.particles.length; i++) {
      const p = inst.particles[i];
      const px = cx + Math.cos(p.angle) * (90 * scale + p.radialOffset * scale) + p.dx;
      const py = cy + Math.sin(p.angle) * (90 * scale + p.radialOffset * scale) + p.dy;
      const dx = px - originX;
      const dy = py - originY;
      const len = Math.max(14, Math.hypot(dx, dy));
      p.vx += (dx / len) * (82 * scale);
      p.vy += (dy / len) * (82 * scale);
      p.scatterHeat = Math.min(1, p.scatterHeat + 0.45);
    }

    ensureLoopRunning();
    return true;
  }

  function triggerJoinEmeraldSurge(durationMs = 1900) {
    if (!joinState) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (joinState.lastSurgeTriggeredAt > 0 && now - joinState.lastSurgeTriggeredAt < SURGE_COOLDOWN_MS) {
      return false;
    }
    joinState.lastSurgeTriggeredAt = now;
    joinState.surgeUntilMs = now + durationMs;
    joinState.hopEnergy = Math.min(1.4, joinState.hopEnergy + 0.9);
    ensureLoopRunning();
    return true;
  }

  function renderLauncherPlasmaFrame(state, nowMs, dtSec) {
    if (!state || !state.canvas) return;
    const ctx = state.canvas.getContext('2d');
    if (!ctx) return;

    const w = state.canvas.width;
    const h = state.canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const scale = Math.min(w, h) / 370;

    const focusFactor = 1 - Math.exp(-dtSec * 4.5);
    const angleFactor = 1 - Math.exp(-dtSec * 3.8);

    state.velocity *= Math.exp(-dtSec * 3.6);
    state.smoothVelocity += (state.velocity - state.smoothVelocity) * (1 - Math.exp(-dtSec * 5.2));
    state.smoothFocus += (state.targetFocus - state.smoothFocus) * focusFactor;
    state.smoothAngle += wrapAngleDiff(state.smoothAngle, state.targetAngle) * angleFactor;

    const surgeActive = state.surgeUntilMs > nowMs ? 1 : 0;
    const desiredEmerald = surgeActive > 0 ? 1 : state.targetEmerald;
    const morphRate = desiredEmerald > state.rawEmerald ? 2.8 : 1.45;
    state.rawEmerald += (desiredEmerald - state.rawEmerald) * (1 - Math.exp(-dtSec * morphRate));
    const emeraldMix = smoothstep01(state.rawEmerald);

    state.orbitPhase += dtSec * (0.74 + state.smoothVelocity * 0.95 + emeraldMix * 0.34);
    const t = state.orbitPhase;

    const focusGain = 0.86 + state.smoothFocus * 0.24 + Math.min(0.2, state.smoothVelocity * 0.16) + emeraldMix * 0.08;

    const cPrimary = LERP_RGB([10, 103, 229], [33, 222, 0], emeraldMix);
    const cSecondary = LERP_RGB([56, 189, 248], [134, 239, 172], emeraldMix);
    const cDeep = LERP_RGB([29, 78, 216], [16, 185, 129], emeraldMix);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const clouds = [
      { rgb: cPrimary, angle: t * 0.72 + 0.4, orbit: 76 * scale, radius: 64 * scale, alpha: 0.48 * focusGain },
      { rgb: cDeep, angle: t * 0.5 + 2.5, orbit: 79 * scale, radius: 64 * scale, alpha: 0.40 * focusGain },
      { rgb: cSecondary, angle: -t * 0.6 + 4.3, orbit: 76 * scale, radius: 56 * scale, alpha: 0.38 * focusGain },
      {
        rgb: [33, 222, 0],
        angle: state.smoothAngle,
        orbit: 74 * scale,
        radius: 54 * scale,
        alpha: 0.05 + emeraldMix * 0.38
      }
    ];

    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      if (cl.alpha <= 0.01) continue;
      const bx = cx + Math.cos(cl.angle) * cl.orbit;
      const by = cy + Math.sin(cl.angle) * cl.orbit;
      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, cl.radius);
      const [rC, gC, bC] = cl.rgb;
      grad.addColorStop(0, `rgba(${rC}, ${gC}, ${bC}, ${cl.alpha.toFixed(3)})`);
      grad.addColorStop(0.46, `rgba(${rC}, ${gC}, ${bC}, ${(cl.alpha * 0.42).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rC}, ${gC}, ${bC}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, cl.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const hasCursor = state.hovering && Number.isFinite(state.pointerCanvasX) && Number.isFinite(state.pointerCanvasY);
    const cursorWeight = state.hovering ? 0.52 : 0.14;
    const steeredHead = state.smoothAngle + t * 0.32;
    const ribbons = [
      { rgb: cPrimary, headAngle: t * 0.92, r: 90 * scale, span: 4.4, width: 25 * scale, alpha: 0.39 * focusGain, wobble: 5.0 * scale },
      { rgb: cSecondary, headAngle: -t * 0.68 + 1.9, r: 92 * scale, span: 3.1, width: 19 * scale, alpha: 0.46 * focusGain, wobble: 4.6 * scale },
      {
        rgb: LERP_RGB([186, 230, 253], [187, 247, 208], emeraldMix),
        headAngle: steeredHead * cursorWeight + (t * 1.18) * (1 - cursorWeight),
        r: 90 * scale,
        span: 2.1,
        width: 11 * scale,
        alpha: (0.48 + state.smoothFocus * 0.22) * focusGain,
        wobble: 3.0 * scale
      },
      {
        rgb: [255, 255, 255],
        headAngle: steeredHead * (cursorWeight * 1.1) + (t * 1.18 + 0.32) * (1 - cursorWeight * 1.1),
        r: 90 * scale,
        span: 1.2,
        width: 7 * scale,
        alpha: 0.60 + state.smoothFocus * 0.22,
        wobble: 2.2 * scale
      }
    ];

    const segs = 24;
    const cursorFromCenter = hasCursor ? Math.hypot(state.pointerCanvasX - cx, state.pointerCanvasY - cy) : 9999;
    const cursorTheta = hasCursor ? Math.atan2(state.pointerCanvasY - cy, state.pointerCanvasX - cx) : 0;

    ctx.lineCap = 'round';
    for (let i = 0; i < ribbons.length; i++) {
      const rb = ribbons[i];
      if (rb.alpha <= 0.01) continue;
      const [rCol, gCol, bCol] = rb.rgb;

      for (let s = 0; s < segs; s++) {
        const f0 = s / segs;
        const f1 = (s + 1) / segs;
        const a0 = rb.headAngle - (1 - f0) * rb.span;
        const a1 = rb.headAngle - (1 - f1) * rb.span;
        const midA = (a0 + a1) * 0.5;

        let localDisperse = 0;
        if (hasCursor && Math.abs(cursorFromCenter - rb.r) < 88 * scale) {
          const angDist = Math.abs(wrapAngleDiff(midA, cursorTheta));
          if (angDist < 0.85) {
            const k = (1 - angDist / 0.85) * (1 - Math.abs(cursorFromCenter - rb.r) / (88 * scale));
            localDisperse = Math.sin(k * Math.PI * 0.5) * 12 * scale;
          }
        }

        const rad = rb.r + Math.sin(midA * 2 + t * 1.85 + i) * rb.wobble + localDisperse;
        const env = Math.sin(f1 * Math.PI * 0.9);

        ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(rb.alpha * env).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, rb.width * (0.3 + env * 0.78) + localDisperse * 0.3);
        ctx.beginPath();
        ctx.arc(cx, cy, rad, a0, a1);
        ctx.stroke();
      }
    }

    const disperseRadius = 82 * scale;
    const maxOffset = 44 * scale;
    const springK = 14.5;
    const damping = Math.exp(-dtSec * 5.4);

    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      p.angle += p.speed * dtSec * (1 + emeraldMix * 0.36);
      const baseR = (86 + p.radialOffset) * scale + Math.sin(t * 1.6 + p.phase) * (4.0 * scale);
      const homeX = cx + Math.cos(p.angle) * baseR;
      const homeY = cy + Math.sin(p.angle) * baseR;

      const curX = homeX + p.dx;
      const curY = homeY + p.dy;

      if (hasCursor) {
        const offX = curX - state.pointerCanvasX;
        const offY = curY - state.pointerCanvasY;
        const dist = Math.hypot(offX, offY);
        if (dist < disperseRadius && dist > 0.5) {
          const strength = 1 - dist / disperseRadius;
          const force = strength * strength * (310 * scale) * (1 + state.smoothVelocity * 0.8);
          const nx = offX / dist;
          const ny = offY / dist;
          p.vx += (nx * force - ny * force * 0.28) * dtSec;
          p.vy += (ny * force + nx * force * 0.28) * dtSec;
          p.scatterHeat = Math.min(1, p.scatterHeat + strength * dtSec * 4.0);
        }
      }

      p.vx = (p.vx - p.dx * springK * dtSec) * damping;
      p.vy = (p.vy - p.dy * springK * dtSec) * damping;
      p.dx += p.vx * dtSec;
      p.dy += p.vy * dtSec;

      const offsetDist = Math.hypot(p.dx, p.dy);
      if (offsetDist > maxOffset) {
        const ratio = maxOffset / offsetDist;
        p.dx *= ratio;
        p.dy *= ratio;
        p.vx *= 0.65;
        p.vy *= 0.65;
      }

      p.scatterHeat *= Math.exp(-dtSec * 2.4);

      const finalX = homeX + p.dx;
      const finalY = homeY + p.dy;
      const mistRgb = LERP_RGB(cSecondary, [255, 255, 255], Math.min(0.6, p.scatterHeat * 0.5));
      const mistAlpha = (0.26 + p.scatterHeat * 0.36 + emeraldMix * 0.14) * focusGain;
      const mistRad = p.size * scale * (1 + p.scatterHeat * 0.45);

      const pGrad = ctx.createRadialGradient(finalX, finalY, 0, finalX, finalY, mistRad);
      pGrad.addColorStop(0, `rgba(${mistRgb[0]}, ${mistRgb[1]}, ${mistRgb[2]}, ${mistAlpha.toFixed(3)})`);
      pGrad.addColorStop(1, `rgba(${mistRgb[0]}, ${mistRgb[1]}, ${mistRgb[2]}, 0)`);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(finalX, finalY, mistRad, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.pulseAlpha > 0.01) {
      state.pulseRadius = Math.min(82 * scale, state.pulseRadius + dtSec * (165 * scale));
      state.pulseAlpha *= Math.exp(-dtSec * 4.2);
      ctx.strokeStyle = `rgba(33, 222, 0, ${state.pulseAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(2, 12 * scale * state.pulseAlpha);
      ctx.beginPath();
      ctx.arc(cx, cy, 74 * scale + state.pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
    state.renderedStatic = true;
    state.lastTimeMs = nowMs;
  }

  function syncJoinCanvasBitmapSize(state) {
    if (!state || !state.canvas) return;
    const rect = state.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const desiredW = Math.max(320, Math.min(720, Math.round(rect.width * 0.56)));
    const desiredH = Math.max(240, Math.min(540, Math.round(rect.height * 0.56)));
    if (Math.abs(state.canvas.width - desiredW) > 6 || Math.abs(state.canvas.height - desiredH) > 6) {
      state.canvas.width = desiredW;
      state.canvas.height = desiredH;
      state.needsTargetSnap = true;
    }
  }

  function computeJoinTargetRectInCanvas(state) {
    if (!state || !state.canvas || !state.targetEl) return;
    const canvasRect = state.canvas.getBoundingClientRect();
    const targetRect = state.targetEl.getBoundingClientRect();
    if (canvasRect.width <= 0 || canvasRect.height <= 0 || targetRect.width <= 0) return;

    const sx = state.canvas.width / canvasRect.width;
    const sy = state.canvas.height / canvasRect.height;

    const tx = (targetRect.left + targetRect.width * 0.5 - canvasRect.left) * sx;
    const ty = (targetRect.top + targetRect.height * 0.5 - canvasRect.top) * sy;
    const tr = Math.max(36, Math.min(92, Math.min(targetRect.width * sx, targetRect.height * sy) * 0.62));

    if (state.needsTargetSnap || !state.hasPos) {
      state.curX = tx;
      state.curY = ty;
      state.prevX = tx;
      state.prevY = ty;
      state.curR = tr;
      state.hasPos = true;
      state.needsTargetSnap = false;
    }

    state.targetX = tx;
    state.targetY = ty;
    state.targetR = tr;
  }

  function renderJoinHoppingPlasmaFrame(state, nowMs, dtSec) {
    if (!state || !state.canvas) return;
    syncJoinCanvasBitmapSize(state);
    computeJoinTargetRectInCanvas(state);
    if (!state.hasPos) return;

    const ctx = state.canvas.getContext('2d');
    if (!ctx) return;

    const w = state.canvas.width;
    const h = state.canvas.height;

    const prevX = state.curX;
    const prevY = state.curY;
    const hopFactor = 1 - Math.exp(-dtSec * 10.5);
    state.curX += (state.targetX - state.curX) * hopFactor;
    state.curY += (state.targetY - state.curY) * hopFactor;
    state.curR += (state.targetR - state.curR) * (1 - Math.exp(-dtSec * 8.0));

    const moveDist = Math.hypot(state.curX - prevX, state.curY - prevY);
    const instantHop = Math.min(1.3, (moveDist / Math.max(0.008, dtSec)) / 420);
    state.hopEnergy = Math.max(instantHop, state.hopEnergy * Math.exp(-dtSec * 3.8));
    state.trailX = prevX + (state.curX - prevX) * 0.15;
    state.trailY = prevY + (state.curY - prevY) * 0.15;

    const surgeActive = state.surgeUntilMs > nowMs ? 1 : 0;
    const desiredEmerald = surgeActive > 0 ? 1 : 0;
    const morphRate = desiredEmerald > state.rawEmerald ? 3.2 : 1.5;
    state.rawEmerald += (desiredEmerald - state.rawEmerald) * (1 - Math.exp(-dtSec * morphRate));
    const emeraldMix = smoothstep01(state.rawEmerald);

    state.orbitPhase += dtSec * (0.85 + state.hopEnergy * 1.45 + emeraldMix * 0.35);
    const t = state.orbitPhase;
    const scale = state.curR / 58;

    const cPrimary = LERP_RGB([10, 103, 229], [33, 222, 0], emeraldMix);
    const cSecondary = LERP_RGB([56, 189, 248], [134, 239, 172], emeraldMix);
    const cDeep = LERP_RGB([29, 78, 216], [16, 185, 129], emeraldMix);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Kinetic trail streak when leaping from element to element
    const vx = state.targetX - state.curX;
    const vy = state.targetY - state.curY;
    const remDist = Math.hypot(vx, vy);
    if (remDist > 4 || state.hopEnergy > 0.08) {
      const tailLen = Math.min(115, 24 + remDist * 0.45 + state.hopEnergy * 45);
      const ang = remDist > 2 ? Math.atan2(vy, vx) : state.lastHopAngle;
      state.lastHopAngle = ang;
      const tailX = state.curX - Math.cos(ang) * tailLen;
      const tailY = state.curY - Math.sin(ang) * tailLen;

      const streakGrad = ctx.createLinearGradient(tailX, tailY, state.curX, state.curY);
      streakGrad.addColorStop(0, `rgba(${cSecondary[0]}, ${cSecondary[1]}, ${cSecondary[2]}, 0)`);
      streakGrad.addColorStop(0.55, `rgba(${cPrimary[0]}, ${cPrimary[1]}, ${cPrimary[2]}, ${(0.35 * Math.min(1, state.hopEnergy + 0.25)).toFixed(3)})`);
      streakGrad.addColorStop(1, `rgba(${cSecondary[0]}, ${cSecondary[1]}, ${cSecondary[2]}, ${(0.62 * Math.min(1, state.hopEnergy + 0.3)).toFixed(3)})`);

      ctx.strokeStyle = streakGrad;
      ctx.lineWidth = Math.max(8, 28 * scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(state.curX, state.curY);
      ctx.stroke();
    }

    // 2. Orbiting volumetric plasma clouds hugging active card
    const gain = 0.85 + Math.min(0.45, state.hopEnergy * 0.35);
    const clouds = [
      { rgb: cPrimary, angle: t * 0.8, orbit: 34 * scale, radius: 58 * scale, alpha: 0.46 * gain },
      { rgb: cDeep, angle: t * 0.55 + 2.2, orbit: 40 * scale, radius: 56 * scale, alpha: 0.38 * gain },
      { rgb: cSecondary, angle: -t * 0.7 + 4.1, orbit: 36 * scale, radius: 48 * scale, alpha: 0.38 * gain }
    ];

    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      const bx = state.curX + Math.cos(cl.angle) * cl.orbit;
      const by = state.curY + Math.sin(cl.angle) * cl.orbit;
      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, cl.radius);
      const [rC, gC, bC] = cl.rgb;
      grad.addColorStop(0, `rgba(${rC}, ${gC}, ${bC}, ${cl.alpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(${rC}, ${gC}, ${bC}, ${(cl.alpha * 0.4).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rC}, ${gC}, ${bC}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, cl.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Responsive crescent arc orbiting around active element
    const segs = 18;
    ctx.lineCap = 'round';
    const ringRibbons = [
      { rgb: cSecondary, headAngle: t * 1.15, r: 48 * scale, span: 3.1, width: 12 * scale, alpha: 0.5 * gain },
      { rgb: [224, 242, 254], headAngle: -t * 0.9 + 1.4, r: 50 * scale, span: 1.7, width: 7 * scale, alpha: 0.58 * gain }
    ];
    for (let i = 0; i < ringRibbons.length; i++) {
      const rb = ringRibbons[i];
      const [rCol, gCol, bCol] = rb.rgb;
      for (let s = 0; s < segs; s++) {
        const f0 = s / segs;
        const f1 = (s + 1) / segs;
        const a0 = rb.headAngle - (1 - f0) * rb.span;
        const a1 = rb.headAngle - (1 - f1) * rb.span;
        const env = Math.sin(f1 * Math.PI * 0.9);
        ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(rb.alpha * env).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, rb.width * (0.35 + env * 0.7));
        ctx.beginPath();
        ctx.arc(state.curX, state.curY, rb.r, a0, a1);
        ctx.stroke();
      }
    }

    // 4. Trailing plasma mist particles chasing the jumping target with spring inertia
    const springK = 24;
    const damping = Math.exp(-dtSec * 6.5);
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      p.angle += p.speed * dtSec * (1.2 + state.hopEnergy * 0.8);
      const homeX = state.curX + Math.cos(p.angle) * (46 + p.radialOffset * 0.5) * scale;
      const homeY = state.curY + Math.sin(p.angle) * (44 + p.radialOffset * 0.5) * scale;

      if (!p.inited) {
        p.px = homeX;
        p.py = homeY;
        p.inited = true;
      }

      const dx = homeX - p.px;
      const dy = homeY - p.py;
      p.vx = (p.vx + dx * springK * dtSec) * damping;
      p.vy = (p.vy + dy * springK * dtSec) * damping;
      p.px += p.vx * dtSec;
      p.py += p.vy * dtSec;

      const rad = (7 + (i % 5) * 2.2) * scale;
      const pAlpha = (0.24 + state.hopEnergy * 0.2) * gain;
      const pGrad = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, rad);
      pGrad.addColorStop(0, `rgba(${cSecondary[0]}, ${cSecondary[1]}, ${cSecondary[2]}, ${pAlpha.toFixed(3)})`);
      pGrad.addColorStop(1, `rgba(${cSecondary[0]}, ${cSecondary[1]}, ${cSecondary[2]}, 0)`);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(p.px, p.py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    state.renderedStatic = true;
  }

  function hasAnyActiveRenderable() {
    if (document.hidden) return false;
    const launcherReady = Boolean(inst && inst.tabActive && inst.visible);
    const joinReady = Boolean(joinState && joinState.tabActive && joinState.visible);
    return launcherReady || joinReady;
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick(nowMs) {
    if (!hasAnyActiveRenderable()) {
      rafId = null;
      return;
    }
    const dtSec = lastFrameMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000)) : 0.016;
    lastFrameMs = nowMs;

    const reduced = isReducedMotion();
    if (inst && inst.tabActive && inst.visible) {
      if (!reduced || !inst.renderedStatic) {
        renderLauncherPlasmaFrame(inst, nowMs, dtSec);
      }
    }
    if (joinState && joinState.tabActive && joinState.visible) {
      if (!reduced || !joinState.renderedStatic) {
        renderJoinHoppingPlasmaFrame(joinState, nowMs, dtSec);
      }
    }

    if (reduced) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function ensureLoopRunning() {
    if (!hasAnyActiveRenderable()) {
      stopLoop();
      return;
    }
    if (isReducedMotion()) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (inst && inst.tabActive && inst.visible && !inst.renderedStatic) {
        renderLauncherPlasmaFrame(inst, now, 0.016);
      }
      if (joinState && joinState.tabActive && joinState.visible && !joinState.renderedStatic) {
        renderJoinHoppingPlasmaFrame(joinState, now, 0.016);
      }
      stopLoop();
      return;
    }
    if (rafId === null) {
      lastFrameMs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function syncAmbientPlasmaTabs(activeTabName) {
    if (inst && launcherSection) {
      inst.tabActive = typeof activeTabName === 'string'
        ? activeTabName === 'launcher'
        : launcherSection.classList.contains('active');
      if (!inst.tabActive) {
        inst.hovering = false;
        inst.pointerCanvasX = null;
        inst.pointerCanvasY = null;
        inst.targetFocus = 0;
        inst.targetEmerald = 0;
        inst.surgeUntilMs = 0;
      }
    }

    if (joinState && joinSection) {
      joinState.tabActive = typeof activeTabName === 'string'
        ? activeTabName === 'join'
        : joinSection.classList.contains('active');
      if (joinState.tabActive) {
        joinState.needsTargetSnap = true;
      } else {
        joinState.surgeUntilMs = 0;
      }
    }

    clearAllSpecularStates();
    ensureLoopRunning();
  }

  function mapClientToCanvas(canvasEl, clientX, clientY) {
    if (!canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: (clientX - rect.left) * (canvasEl.width / rect.width),
      y: (clientY - rect.top) * (canvasEl.height / rect.height)
    };
  }

  function initJoinGuideShowcase() {
    joinSection = document.getElementById('tab-join');
    joinCanvas = document.getElementById('joinPlasmaCanvas');
    if (!joinSection || !joinCanvas) return;

    const railSteps = Array.from(joinSection.querySelectorAll('.join-rail-step[data-join-step]'));
    const previewStage = document.getElementById('joinPreviewStage');
    const previewImg = document.getElementById('joinShowcaseImg');
    const previewTitle = document.getElementById('joinPreviewTitle');
    const previewCounter = document.getElementById('joinPreviewCounter');
    const previewHint = document.getElementById('joinPreviewHint');
    const previewViewport = document.getElementById('joinPreviewViewport');
    const btnPrev = document.getElementById('btnJoinPrevStep');
    const btnNext = document.getElementById('btnJoinNextStep');

    if (railSteps.length === 0) return;

    joinState = {
      canvas: joinCanvas,
      section: joinSection,
      visible: true,
      tabActive: joinSection.classList.contains('active'),
      activeIdx: 0,
      targetEl: railSteps[0],
      hasPos: false,
      needsTargetSnap: true,
      curX: 0,
      curY: 0,
      prevX: 0,
      prevY: 0,
      curR: 60,
      targetX: 0,
      targetY: 0,
      targetR: 60,
      hopEnergy: 0,
      lastHopAngle: 0,
      orbitPhase: 0.4,
      rawEmerald: 0,
      surgeUntilMs: 0,
      lastSurgeTriggeredAt: 0,
      particles: createMistParticles(JOIN_MIST_COUNT),
      renderedStatic: false
    };

    const setActiveJoinStep = (idx, hopToEl = null) => {
      const count = JOIN_STEPS_DATA.length;
      const safeIdx = ((idx % count) + count) % count;
      joinState.activeIdx = safeIdx;

      railSteps.forEach((el, i) => {
        const isCurrent = i === safeIdx;
        el.classList.toggle('is-active', isCurrent);
        el.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });

      const stepInfo = JOIN_STEPS_DATA[safeIdx];
      if (previewTitle) previewTitle.textContent = stepInfo.title;
      if (previewCounter) previewCounter.textContent = `0${safeIdx + 1} / 0${count}`;
      if (previewHint) previewHint.textContent = stepInfo.hint;
      if (previewImg) {
        if (previewImg.getAttribute('src') !== stepInfo.src) {
          previewImg.classList.add('is-switching');
          previewImg.src = stepInfo.src;
          previewImg.alt = stepInfo.alt;
          requestAnimationFrame(() => previewImg.classList.remove('is-switching'));
        }
      }

      const nextTarget = hopToEl || railSteps[safeIdx];
      if (nextTarget && nextTarget !== joinState.targetEl) {
        joinState.targetEl = nextTarget;
        joinState.hopEnergy = Math.min(1.3, joinState.hopEnergy + 0.72);
      }
      ensureLoopRunning();
    };

    railSteps.forEach((stepEl) => {
      const idx = Number(stepEl.getAttribute('data-join-step') || 0);
      stepEl.addEventListener('pointerenter', () => {
        setActiveJoinStep(idx, stepEl);
      }, { passive: true });
      stepEl.addEventListener('click', () => {
        setActiveJoinStep(idx, stepEl);
      });
      stepEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActiveJoinStep(idx, stepEl);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = (idx + 1) % JOIN_STEPS_DATA.length;
          setActiveJoinStep(next, railSteps[next]);
          railSteps[next].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = (idx - 1 + JOIN_STEPS_DATA.length) % JOIN_STEPS_DATA.length;
          setActiveJoinStep(prev, railSteps[prev]);
          railSteps[prev].focus();
        }
      });
    });

    if (previewStage) {
      previewStage.addEventListener('pointerenter', () => {
        if (joinState) {
          joinState.targetEl = previewStage;
          joinState.hopEnergy = Math.min(1.2, joinState.hopEnergy + 0.65);
          ensureLoopRunning();
        }
      }, { passive: true });
      previewStage.addEventListener('pointerleave', () => {
        if (joinState) {
          joinState.targetEl = railSteps[joinState.activeIdx] || railSteps[0];
          joinState.hopEnergy = Math.min(1.2, joinState.hopEnergy + 0.5);
        }
      }, { passive: true });
    }

    if (previewViewport) {
      previewViewport.addEventListener('click', () => {
        const current = JOIN_STEPS_DATA[joinState.activeIdx];
        if (current && typeof window.openLightbox === 'function') {
          window.openLightbox(current.src);
        }
      });
    }

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        const nextIdx = joinState.activeIdx - 1;
        setActiveJoinStep(nextIdx, railSteps[(nextIdx + JOIN_STEPS_DATA.length) % JOIN_STEPS_DATA.length]);
      });
    }

    if (btnNext) {
      btnNext.addEventListener('click', () => {
        const nextIdx = joinState.activeIdx + 1;
        setActiveJoinStep(nextIdx, railSteps[nextIdx % JOIN_STEPS_DATA.length]);
      });
    }

    joinSection.addEventListener('pointermove', (e) => {
      if (!joinState || !joinState.tabActive || document.hidden) return;
      updateSpecularTracking(joinSection, e);
    }, { passive: true });

    joinSection.addEventListener('pointerleave', () => {
      clearAllSpecularStates();
    }, { passive: true });

    joinSection.addEventListener('pointerdown', (e) => {
      if (!joinState || !joinState.tabActive || document.hidden) return;
      const copyTrigger = e.target && typeof e.target.closest === 'function'
        ? e.target.closest('.join-quick-ip-address, .join-inline-copy-btn, .join-mini-cmd')
        : null;
      if (copyTrigger) {
        triggerJoinEmeraldSurge(1900);
      }
    }, { passive: true });
  }

  function initAmbientPlasma() {
    if (!inst) {
      launcherSection = document.getElementById('tab-launcher');
      launcherCanvas = document.getElementById('launcherPlasmaCanvas');
      if (launcherSection && launcherCanvas && launcherCanvas.getContext('2d', { alpha: true })) {
        inst = {
          canvas: launcherCanvas,
          section: launcherSection,
          visible: true,
          tabActive: launcherSection.classList.contains('active'),
          hovering: false,
          pointerCanvasX: null,
          pointerCanvasY: null,
          lastNormX: 0,
          lastNormY: 0,
          velocity: 0,
          smoothVelocity: 0,
          targetFocus: 0,
          smoothFocus: 0,
          targetEmerald: 0,
          rawEmerald: 0,
          targetAngle: -Math.PI * 0.35,
          smoothAngle: -Math.PI * 0.35,
          orbitPhase: 0.8,
          lastSurgeTriggeredAt: 0,
          surgeUntilMs: 0,
          pulseRadius: 0,
          pulseAlpha: 0,
          particles: createMistParticles(MIST_PARTICLE_COUNT),
          lastTimeMs: 0,
          renderedStatic: false
        };

        launcherSection.addEventListener('pointermove', (e) => {
          if (!inst.tabActive || document.hidden) return;
          updateSpecularTracking(launcherSection, e);

          const mapped = mapClientToCanvas(launcherCanvas, e.clientX, e.clientY);
          if (!mapped) return;

          inst.pointerCanvasX = mapped.x;
          inst.pointerCanvasY = mapped.y;

          const nx = Math.max(-1, Math.min(1, (mapped.x / launcherCanvas.width) * 2 - 1));
          const ny = Math.max(-1, Math.min(1, (mapped.y / launcherCanvas.height) * 2 - 1));
          const dx = nx - inst.lastNormX;
          const dy = ny - inst.lastNormY;
          inst.lastNormX = nx;
          inst.lastNormY = ny;

          inst.hovering = true;
          inst.velocity = Math.min(1.25, inst.velocity + Math.hypot(dx, dy) * 4.5);
          if (Math.hypot(nx, ny) > 0.06) {
            inst.targetAngle = Math.atan2(ny, nx);
          }

          const hoverBtn = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('.btn-launcher-download, .btn-term-copy, .os-nav-tab')
            : null;
          if (hoverBtn) {
            inst.targetFocus = 1;
            inst.targetEmerald = hoverBtn.classList.contains('btn-launcher-download') ? 0.14 : (hoverBtn.classList.contains('copied') ? 0.65 : 0.04);
          } else {
            inst.targetFocus = 0.32;
            inst.targetEmerald = 0;
          }
        }, { passive: true });

        launcherSection.addEventListener('pointerleave', () => {
          inst.hovering = false;
          inst.pointerCanvasX = null;
          inst.pointerCanvasY = null;
          inst.targetFocus = 0;
          inst.targetEmerald = 0;
          clearAllSpecularStates();
        }, { passive: true });

        launcherSection.addEventListener('pointerdown', (e) => {
          if (!inst.tabActive || document.hidden) return;
          const actionBtn = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('.btn-launcher-download, .btn-term-copy')
            : null;
          const interactiveEl = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('button, a, input, select, textarea, code')
            : null;

          const mapped = mapClientToCanvas(launcherCanvas, e.clientX, e.clientY);
          if (actionBtn) {
            triggerEmeraldSurge(2200, mapped ? mapped.x : null, mapped ? mapped.y : null);
          } else if (!interactiveEl && mapped) {
            const distFromCenter = Math.hypot(mapped.x - launcherCanvas.width * 0.5, mapped.y - launcherCanvas.height * 0.5);
            if (distFromCenter < launcherCanvas.width * 0.42) {
              triggerEmeraldSurge(2000, mapped.x, mapped.y);
            }
          }
        }, { passive: true });
      }
    }

    if (!joinState) {
      initJoinGuideShowcase();
    }

    if (typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (inst && entry.target === launcherCanvas) {
            inst.visible = entry.isIntersecting;
          }
          if (joinState && entry.target === joinCanvas) {
            joinState.visible = entry.isIntersecting;
          }
        }
        ensureLoopRunning();
      }, { rootMargin: '140px 0px' });

      if (launcherCanvas) io.observe(launcherCanvas);
      if (joinCanvas) io.observe(joinCanvas);
    }

    if (!window.__plasmaGlobalListenersBound) {
      window.__plasmaGlobalListenersBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopLoop();
        } else {
          ensureLoopRunning();
        }
      });

      window.addEventListener('resize', () => {
        if (joinState) joinState.needsTargetSnap = true;
      }, { passive: true });

      if (typeof window.matchMedia === 'function') {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        reducedMotionQuery = mq;
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', () => {
            if (inst) inst.renderedStatic = false;
            if (joinState) joinState.renderedStatic = false;
            ensureLoopRunning();
          });
        }
      }
    }

    syncAmbientPlasmaTabs();
  }

  window.initAmbientPlasma = initAmbientPlasma;
  window.syncAmbientPlasmaTabs = syncAmbientPlasmaTabs;
  window.triggerLauncherPlasmaEmerald = triggerEmeraldSurge;
  window.triggerJoinPlasmaEmerald = triggerJoinEmeraldSurge;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAmbientPlasma);
  } else {
    initAmbientPlasma();
  }
})();
