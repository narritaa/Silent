import { clamp, lerp } from './math.js';

/**
 * Dedicated 2.5D Anime VFX Particle & Screen-Effect System.
 * Supports crisp manga/anime combat effects (smear arcs, starbursts, shockwave rings,
 * directional sparks, parry shields, anger pops) and romantic/emotional particles
 * (spinning sakura petals, kirakira sparkles, glowing hearts, warm auras).
 */
export class VFXSystem {
  constructor() {
    this.particles = [];
    this._ambientAcc = 0;
    this.maxParticles = 220;
  }

  clear() {
    this.particles.length = 0;
    this._ambientAcc = 0;
    return this;
  }

  /**
   * Spawn a single VFX particle/effect. Automatically fills sensible defaults per `kind`.
   */
  spawn(vfxObj = {}) {
    if (!vfxObj || !vfxObj.kind) return null;
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }

    const kind = vfxObj.kind;
    const defaultsByKind = {
      arc: {
        r: 44,
        startAngle: -0.9,
        endAngle: 0.9,
        thickness: 10,
        col: '#fff6f0',
        glowCol: '#ff7597',
        max: 0.2
      },
      starburst: {
        r: 10,
        maxR: 54,
        points: 10,
        innerRatio: 0.28,
        rot: Math.random() * Math.PI * 2,
        col: '#fff3b0',
        strokeCol: '#ff4d7d',
        max: 0.24
      },
      ring: {
        r: 8,
        maxR: 48,
        lineWidth: 2.8,
        col: '#ff6b8b',
        max: 0.28
      },
      spark: {
        vx: 0,
        vy: 0,
        drag: 0.9,
        gravity: 90,
        size: 2.5,
        col: '#ffd97d',
        max: 0.28
      },
      shield: {
        r: 14,
        maxR: 54,
        dirX: 1,
        col: '#5ce1ff',
        coreCol: '#dffaff',
        max: 0.34
      },
      anger: {
        size: 11,
        rot: (Math.random() - 0.5) * 0.4,
        col: '#ff3b5c',
        max: 0.85
      },
      petal: {
        vx: (Math.random() - 0.5) * 24,
        vy: 18 + Math.random() * 18,
        size: 5 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3.2,
        swayAmp: 12 + Math.random() * 14,
        swayFreq: 2.2 + Math.random() * 1.6,
        flipSpeed: 3.4 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        col: '#ffb7d5',
        col2: '#ffe6f1',
        max: 2.8 + Math.random() * 1.4
      },
      sparkle: {
        vx: (Math.random() - 0.5) * 14,
        vy: -10 - Math.random() * 16,
        size: 6 + Math.random() * 5,
        rot: Math.random() * Math.PI * 0.5,
        twinkleFreq: 6 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        col: '#fff4b8',
        col2: '#ffffff',
        max: 1.05 + Math.random() * 0.55
      },
      heart: {
        vx: (Math.random() - 0.5) * 14,
        vy: -26 - Math.random() * 16,
        size: 7 + Math.random() * 4.5,
        swayAmp: 10 + Math.random() * 8,
        swayFreq: 3.2 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        col: '#ff6fa3',
        glowCol: 'rgba(255, 132, 178, 0.45)',
        max: 1.5 + Math.random() * 0.6
      },
      aura: {
        r: 42,
        maxR: 92,
        col: '#ffb3d1',
        col2: '#ffd98e',
        alpha: 0.42,
        max: 1.45
      }
    };

    const def = defaultsByKind[kind] || { max: 0.5, col: '#ffffff' };
    const max = vfxObj.max ?? vfxObj.life ?? def.max ?? 0.5;
    const p = {
      ...def,
      ...vfxObj,
      x: vfxObj.x ?? 0,
      y: vfxObj.y ?? 0,
      life: vfxObj.life ?? max,
      max,
      age: 0
    };
    this.particles.push(p);
    return p;
  }

  /**
   * Spawn a complete anime impact burst (starburst, ring, directional sparks).
   */
  burstImpact(x, y, power = 0.9, dirX = 1, col = '#ff6b8b') {
    const pow = clamp(power, 0.3, 1.6);
    this.spawn({
      kind: 'starburst',
      x,
      y,
      r: 8,
      maxR: 54 * pow,
      points: 10,
      col: '#fff6c2',
      strokeCol: col,
      max: 0.22
    });
    this.spawn({
      kind: 'ring',
      x,
      y,
      r: 8,
      maxR: 48 * pow,
      col,
      max: 0.28
    });
    const count = Math.round(7 + 5 * pow);
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * Math.PI * 1.45;
      const baseAng = dirX >= 0 ? 0 : Math.PI;
      const ang = i < count * 0.6 ? baseAng + spread : (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = (110 + Math.random() * 170) * pow;
      this.spawn({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        col: i % 2 ? '#ffd97d' : '#ff8fa6',
        size: 2.2 + Math.random() * 1.4,
        max: 0.24 + Math.random() * 0.1
      });
    }
  }

  /**
   * Spawn a romantic/emotional burst tailored to affectionate anime moments.
   */
  burstAffection(x, y, type = 'hug') {
    if (type === 'hug' || type === 'lean_shoulder') {
      this.spawn({ kind: 'aura', x, y: y - 16, r: 46, maxR: 105, col: '#ff9ec4', col2: '#ffe1a8', max: 1.6 });
      for (let i = 0; i < 6; i++) {
        this.spawn({
          kind: 'heart',
          x: x + (Math.random() - 0.5) * 56,
          y: y - 10 + (Math.random() - 0.5) * 32,
          size: 6 + Math.random() * 4.5,
          vy: -24 - Math.random() * 18
        });
      }
      if (type === 'hug') {
        for (let i = 0; i < 6; i++) {
          this.spawn({
            kind: 'petal',
            x: x + (Math.random() - 0.5) * 90,
            y: y - 55 - Math.random() * 35,
            vx: 14 + Math.random() * 20,
            vy: 18 + Math.random() * 16
          });
        }
      }
    } else if (type === 'confess') {
      this.spawn({ kind: 'aura', x, y: y - 12, r: 52, maxR: 118, col: '#ffb3d6', col2: '#fff0b8', max: 1.9 });
      for (let i = 0; i < 14; i++) {
        this.spawn({
          kind: 'petal',
          x: x + (Math.random() - 0.5) * 140,
          y: y - 75 - Math.random() * 55,
          vx: 18 + Math.random() * 28,
          vy: 16 + Math.random() * 20
        });
      }
      for (let i = 0; i < 8; i++) {
        this.spawn({
          kind: 'sparkle',
          x: x + (Math.random() - 0.5) * 90,
          y: y - 20 + (Math.random() - 0.5) * 70,
          col: i % 2 ? '#fff4b8' : '#ffd1e8'
        });
      }
    } else if (type === 'hold_hands') {
      this.spawn({ kind: 'aura', x, y, r: 28, maxR: 70, col: '#ffd2e4', col2: '#ffe7a3', alpha: 0.45, max: 1.4 });
      for (let i = 0; i < 8; i++) {
        this.spawn({
          kind: 'sparkle',
          x: x + (Math.random() - 0.5) * 44,
          y: y + (Math.random() - 0.5) * 34,
          col: i % 2 ? '#fff4b8' : '#ffb8d9'
        });
      }
      this.spawn({ kind: 'heart', x, y: y - 8, size: 8.5 });
    } else if (type === 'comfort') {
      this.spawn({ kind: 'aura', x, y: y - 10, r: 40, maxR: 92, col: '#ffe29a', col2: '#ffc9de', alpha: 0.4, max: 1.5 });
      for (let i = 0; i < 9; i++) {
        this.spawn({
          kind: 'sparkle',
          x: x + (Math.random() - 0.5) * 68,
          y: y - 16 + (Math.random() - 0.5) * 58,
          col: '#ffe89e'
        });
      }
    }
  }

  /**
   * Advance all active VFX particles and optionally emit ambient sakura petals & sparkles.
   */
  step(dt, ambient = false, bounds = null) {
    if (ambient && dt > 0) {
      this._ambientAcc += dt;
      const interval = 0.24;
      while (this._ambientAcc >= interval) {
        this._ambientAcc -= interval;
        const cx = bounds?.cx ?? 0;
        const cy = bounds?.cy ?? 90;
        const spanW = bounds?.w ?? 360;
        const spanH = bounds?.h ?? 280;
        if (Math.random() < 0.65) {
          this.spawn({
            kind: 'petal',
            x: cx + (Math.random() - 0.5) * spanW * 1.1,
            y: cy - spanH * 0.52 - Math.random() * 20,
            vx: 10 + Math.random() * 16,
            vy: 20 + Math.random() * 14,
            size: 4.5 + Math.random() * 3,
            max: 3.4 + Math.random() * 1.4
          });
        } else {
          this.spawn({
            kind: 'sparkle',
            x: cx + (Math.random() - 0.5) * spanW,
            y: cy + (Math.random() - 0.5) * spanH * 0.8,
            vx: (Math.random() - 0.5) * 8,
            vy: -8 - Math.random() * 10,
            size: 5 + Math.random() * 4.5,
            col: Math.random() < 0.5 ? '#fff4b8' : '#ffd8ea',
            max: 1.2 + Math.random() * 0.6
          });
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const v = this.particles[i];
      v.life -= dt;
      v.age = (v.age || 0) + dt;
      if (v.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      const p = 1 - clamp(v.life / v.max, 0, 1);

      if (v.kind === 'ring' || v.kind === 'shield' || v.kind === 'aura') {
        const ease = 1 - Math.pow(1 - p, 2.5);
        v.r = lerp(v.r0 ?? (v.kind === 'aura' ? 32 : 8), v.maxR, ease);
        if (v.r0 === undefined) v.r0 = v.r;
      } else if (v.kind === 'starburst') {
        const ease = 1 - Math.pow(2, -10 * p);
        v.r = lerp(v.r0 ?? 8, v.maxR, ease);
        if (v.r0 === undefined) v.r0 = v.r;
      } else if (v.kind === 'spark') {
        const damp = Math.pow(v.drag ?? 0.9, dt * 60);
        v.vx *= damp;
        v.vy = v.vy * damp + (v.gravity ?? 0) * dt;
        v.x += v.vx * dt;
        v.y += v.vy * dt;
      } else if (v.kind === 'petal') {
        v.x += (v.vx + Math.sin(v.age * (v.swayFreq || 2.5) + (v.phase || 0)) * (v.swayAmp || 14)) * dt;
        v.y += v.vy * dt;
        v.rot += (v.vRot || 2) * dt;
      } else if (v.kind === 'sparkle') {
        v.x += (v.vx || 0) * dt;
        v.y += (v.vy || 0) * dt;
      } else if (v.kind === 'heart') {
        v.x += (v.vx + Math.sin(v.age * (v.swayFreq || 3) + (v.phase || 0)) * (v.swayAmp || 10)) * dt;
        v.y += v.vy * dt;
      } else if (v.kind === 'anger') {
        v.y -= 8 * dt;
      }
    }
  }

  /**
   * Render all particles, or filter by layer ('back' for soft auras, 'front' for all crisp foreground VFX).
   */
  render(ctx, lwScale = 1, layer = 'all') {
    for (const v of this.particles) {
      const isBack = v.kind === 'aura';
      if (layer === 'back' && !isBack) continue;
      if (layer === 'front' && isBack) continue;

      const tNorm = clamp(v.life / v.max, 0, 1);
      const p = 1 - tNorm;
      ctx.save();

      if (v.kind === 'aura') {
        const fade = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * tNorm;
        const rad = Math.max(4, v.r || 60);
        const g = ctx.createRadialGradient(v.x, v.y, rad * 0.08, v.x, v.y, rad);
        g.addColorStop(0, _hexToRgba(v.col2 || '#ffe5a3', (v.alpha ?? 0.42) * fade));
        g.addColorStop(0.55, _hexToRgba(v.col || '#ffb3d1', (v.alpha ?? 0.42) * 0.65 * fade));
        g.addColorStop(1, _hexToRgba(v.col || '#ffb3d1', 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(v.x, v.y, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (v.kind === 'ring') {
        ctx.globalAlpha = tNorm;
        ctx.strokeStyle = v.col || '#ff6b8b';
        ctx.lineWidth = (v.lineWidth ?? 2.6) * (0.4 + 0.6 * tNorm) * lwScale;
        ctx.beginPath();
        ctx.arc(v.x, v.y, Math.max(1, v.r), 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.kind === 'arc') {
        ctx.globalAlpha = clamp(tNorm * 1.25, 0, 1);
        const r = v.r || 44;
        const a0 = v.startAngle ?? -0.9;
        const a1 = v.endAngle ?? 0.9;
        const thick = (v.thickness ?? 10) * (0.35 + 0.65 * tNorm);
        const midA = (a0 + a1) * 0.5;
        // Outer soft glow arc
        ctx.strokeStyle = v.glowCol || '#ff7597';
        ctx.lineWidth = thick * 1.35 * lwScale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(v.x, v.y, r, a0, a1, !!v.ccw);
        ctx.stroke();
        // Tapered bright anime smear crescent
        const rOut = r + thick * 0.48;
        const rIn = Math.max(2, r - thick * 0.48);
        ctx.fillStyle = v.col || '#fff6f0';
        ctx.beginPath();
        ctx.arc(v.x, v.y, rOut, a0, a1, !!v.ccw);
        ctx.arc(v.x, v.y, rIn, a1, a0, !v.ccw);
        ctx.closePath();
        ctx.fill();
        // Subtle inner glint at arc apex
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(v.x + Math.cos(midA) * r, v.y + Math.sin(midA) * r, Math.max(1.5, thick * 0.25), 0, Math.PI * 2);
        ctx.fill();
      } else if (v.kind === 'starburst') {
        ctx.globalAlpha = clamp(tNorm * 1.3, 0, 1);
        const pts = v.points || 10;
        const outerR = Math.max(4, v.r || 42);
        const innerR = outerR * (v.innerRatio ?? 0.28);
        ctx.translate(v.x, v.y);
        ctx.rotate(v.rot || 0);
        ctx.beginPath();
        for (let i = 0; i < pts * 2; i++) {
          const rad = i % 2 === 0 ? outerR : innerR;
          const ang = (i / (pts * 2)) * Math.PI * 2;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = v.col || '#fff3b0';
        ctx.fill();
        if (v.strokeCol) {
          ctx.strokeStyle = v.strokeCol;
          ctx.lineWidth = 1.8 * lwScale;
          ctx.stroke();
        }
      } else if (v.kind === 'spark') {
        ctx.globalAlpha = tNorm;
        const spd = Math.hypot(v.vx || 0, v.vy || 0);
        if (spd > 20) {
          const nx = v.vx / spd;
          const ny = v.vy / spd;
          const tail = Math.min(26, spd * 0.085) * tNorm;
          ctx.strokeStyle = v.col || '#ffd97d';
          ctx.lineWidth = (v.size ?? 2.4) * lwScale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(v.x - nx * tail, v.y - ny * tail);
          ctx.lineTo(v.x + nx * 2, v.y + ny * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = v.col || '#ffd97d';
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.size ?? 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (v.kind === 'shield') {
        ctx.globalAlpha = tNorm;
        const rad = Math.max(8, v.r || 36);
        const facing = (v.dirX ?? 1) >= 0 ? 0 : Math.PI;
        ctx.strokeStyle = v.col || '#5ce1ff';
        ctx.lineWidth = 4.2 * tNorm * lwScale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(v.x, v.y, rad, facing - 1.05, facing + 1.05);
        ctx.stroke();

        ctx.strokeStyle = v.coreCol || '#dffaff';
        ctx.lineWidth = 2.0 * tNorm * lwScale;
        ctx.beginPath();
        ctx.arc(v.x, v.y, rad * 0.78, facing - 0.85, facing + 0.85);
        ctx.stroke();

        // Crisp anime parry cross-flare
        ctx.translate(v.x + Math.cos(facing) * rad * 0.85, v.y);
        const fl = 14 * tNorm;
        ctx.beginPath();
        ctx.moveTo(-fl, 0);
        ctx.lineTo(fl, 0);
        ctx.moveTo(0, -fl * 1.2);
        ctx.lineTo(0, fl * 1.2);
        ctx.stroke();
      } else if (v.kind === 'anger') {
        const fade = Math.min(1, tNorm * 3);
        const pulse = 1 + Math.sin((v.age || 0) * 20) * 0.12;
        const s = (v.size || 11) * pulse;
        ctx.globalAlpha = fade;
        ctx.translate(v.x, v.y);
        ctx.rotate(v.rot || 0);
        ctx.strokeStyle = v.col || '#ff3b5c';
        ctx.lineWidth = 2.2 * lwScale;
        ctx.lineCap = 'round';
        const o = s * 0.28;
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          ctx.beginPath();
          ctx.moveTo(sx * o, sy * s);
          ctx.quadraticCurveTo(sx * o, sy * o, sx * s, sy * o);
          ctx.stroke();
        }
      } else if (v.kind === 'petal') {
        const fade = Math.min(1, p * 5) * Math.min(1, tNorm * 2.5);
        const tumble = Math.cos((v.age || 0) * (v.flipSpeed || 4) + (v.phase || 0));
        const s = v.size || 6;
        ctx.globalAlpha = fade * 0.92;
        ctx.translate(v.x, v.y);
        ctx.rotate(v.rot || 0);
        ctx.scale(1, clamp(Math.abs(tumble), 0.32, 1));
        ctx.fillStyle = v.col || '#ffb7d5';
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s * 0.85, -s * 0.55, s * 0.8, s * 0.55, 0, s * 0.9);
        ctx.bezierCurveTo(-s * 0.8, s * 0.55, -s * 0.85, -s * 0.55, 0, -s);
        ctx.fill();
        ctx.fillStyle = v.col2 || '#ffe6f1';
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.25, s * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (v.kind === 'sparkle') {
        const fade = Math.min(1, p * 5) * Math.min(1, tNorm * 2.2);
        const tw = 0.45 + 0.55 * Math.abs(Math.sin((v.age || 0) * (v.twinkleFreq || 7) + (v.phase || 0)));
        const s = (v.size || 8) * tw;
        const inner = s * 0.24;
        ctx.globalAlpha = fade;
        ctx.translate(v.x, v.y);
        ctx.rotate(v.rot || 0);
        ctx.fillStyle = v.col || '#fff4b8';
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(inner, -inner, s, 0);
        ctx.quadraticCurveTo(inner, inner, 0, s);
        ctx.quadraticCurveTo(-inner, inner, -s, 0);
        ctx.quadraticCurveTo(-inner, -inner, 0, -s);
        ctx.fill();
        ctx.fillStyle = v.col2 || '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, s * 0.16), 0, Math.PI * 2);
        ctx.fill();
      } else if (v.kind === 'heart') {
        const pop = Math.min(1, p * 5.5);
        const fade = Math.min(1, tNorm * 2.2);
        const s = (v.size || 8.5) * (0.65 + 0.35 * pop);
        ctx.globalAlpha = fade * 0.95;
        ctx.translate(v.x, v.y);
        // Soft radial glow
        const hg = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 1.9);
        hg.addColorStop(0, v.glowCol || 'rgba(255, 132, 178, 0.45)');
        hg.addColorStop(1, 'rgba(255, 132, 178, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.9, 0, Math.PI * 2);
        ctx.fill();
        // Heart silhouette
        ctx.fillStyle = v.col || '#ff6fa3';
        ctx.beginPath();
        ctx.moveTo(0, s * 0.32);
        ctx.bezierCurveTo(s * 0.05, -s * 0.25, s * 1.05, -s * 0.35, s * 0.95, s * 0.25);
        ctx.bezierCurveTo(s * 0.85, s * 0.72, s * 0.2, s * 0.95, 0, s * 1.12);
        ctx.bezierCurveTo(-s * 0.2, s * 0.95, -s * 0.85, s * 0.72, -s * 0.95, s * 0.25);
        ctx.bezierCurveTo(-s * 1.05, -s * 0.35, -s * 0.05, -s * 0.25, 0, s * 0.32);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}

function _hexToRgba(hex, alpha) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) {
    return `rgba(255, 179, 209, ${clamp(alpha, 0, 1)})`;
  }
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return `rgba(255, 179, 209, ${clamp(alpha, 0, 1)})`;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}
