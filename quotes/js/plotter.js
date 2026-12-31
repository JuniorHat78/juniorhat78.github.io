// Deterministic generative pen-plotter engine — 6 distinct archival mathematical families:
//   0: clifford   — Clifford strange attractor (silk chaotic filaments)
//   1: dejong     — Peter de Jong strange attractor (gossamer nebula shells)
//   2: astrolabe  — Harmonic epicycle / observatory geometry
//   3: flowfield  — Curl-noise fluid ink engraving streamlines
//   4: contours   — Multi-pole gravitational / topographic isolines
//   5: mira       — Gumowski-Mira mythic wing / crystalline orbit attractor

(function () {
  function fnv1a(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CLIFFORD_PRESETS = [
    [-1.4, 1.6, 1.0, 0.7],
    [-1.7, 1.8, -0.9, -0.4],
    [1.5, -1.8, 1.6, 0.9],
    [-1.8, -2.0, -0.5, -0.9],
    [1.7, 1.7, 0.6, 1.2],
    [-1.3, -1.3, -1.8, -1.9],
    [-1.6, 1.5, -1.2, 0.8],
    [1.9, -1.4, 1.1, -1.3],
  ];

  const DEJONG_PRESETS = [
    [1.4, -2.3, 2.4, -2.1],
    [2.01, -2.53, 1.61, -0.33],
    [-2.7, -0.09, -0.86, -2.2],
    [-0.827, -1.637, 1.659, -0.943],
    [-2.24, 0.43, -0.65, -2.43],
    [1.641, 1.902, 0.316, 1.525],
    [-2.0, -2.0, -1.2, 2.0],
    [0.97, -1.9, 1.38, -1.5],
  ];

  const MIRA_PRESETS = [
    [-0.48, 0.008, 0.05, 0.0, 12.0],
    [-0.70, 0.008, 0.05, 0.0, 8.0],
    [-0.31, 0.008, 0.05, 0.0, 10.0],
    [0.26, 0.008, 0.05, 0.0, 6.0],
    [-0.80, 0.008, 0.05, 0.0, 5.0],
    [-0.18, 0.008, 0.05, 0.0, 11.0],
  ];

  const MODE_NAMES = [
    "clifford",
    "dejong",
    "astrolabe",
    "lorenz",
    "flowfield",
    "poincare",
    "contours",
    "mira",
  ];

  class QuotePlotter {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.rafId = null;
      this.lastArgs = null;
      this.resize();
      window.addEventListener("resize", () => {
        this.resize();
        if (this.lastArgs) this.plot(...this.lastArgs);
      });
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    getInk(alpha) {
      const rgb =
        getComputedStyle(document.documentElement)
          .getPropertyValue("--ink-rgb")
          .trim() || "234, 231, 225";
      return `rgba(${rgb}, ${alpha})`;
    }

    cancel() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    plot(textKey, quoteIndex = 0, forcedMode = null) {
      this.cancel();
      this.lastArgs = [textKey, quoteIndex, forcedMode];
      const seed = fnv1a(textKey);
      const rng = mulberry32(seed);

      // Stratified mode assignment so adjacent quotes never repeat the same family
      const modeIdx =
        forcedMode !== null
          ? ((forcedMode % MODE_NAMES.length) + MODE_NAMES.length) % MODE_NAMES.length
          : quoteIndex % MODE_NAMES.length;
      const modeName = MODE_NAMES[modeIdx];
      const presetSlot = Math.floor(quoteIndex / MODE_NAMES.length);

      this.ctx.clearRect(0, 0, this.w, this.h);

      const cx = this.w * (this.w > 860 ? 0.69 : 0.52);
      const cy = this.h * 0.5;
      const scale = Math.min(this.w, this.h) * (this.w > 860 ? 0.43 : 0.38);

      if (modeIdx === 0) this.drawClifford(rng, presetSlot, cx, cy, scale);
      else if (modeIdx === 1) this.drawDeJong(rng, presetSlot, cx, cy, scale);
      else if (modeIdx === 2) this.drawAstrolabe(rng, cx, cy, scale);
      else if (modeIdx === 3) this.drawLorenz(rng, cx, cy, scale);
      else if (modeIdx === 4) this.drawFlowField(rng, cx, cy, scale);
      else if (modeIdx === 5) this.drawPoincare(rng, cx, cy, scale);
      else if (modeIdx === 6) this.drawContours(rng, cx, cy, scale);
      else this.drawMira(rng, presetSlot, cx, cy, scale);

      return {
        mode: modeName,
        modeIdx,
        hex: "0x" + seed.toString(16).toUpperCase().padStart(8, "0"),
      };
    }

    drawClifford(rng, slot, cx, cy, scale) {
      const base = CLIFFORD_PRESETS[slot % CLIFFORD_PRESETS.length];
      const a = base[0] + (rng() - 0.5) * 0.1;
      const b = base[1] + (rng() - 0.5) * 0.1;
      const c = base[2] + (rng() - 0.5) * 0.1;
      const d = base[3] + (rng() - 0.5) * 0.1;
      const rot = rng() * Math.PI * 2;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      let x = (rng() - 0.5) * 0.2;
      let y = (rng() - 0.5) * 0.2;
      for (let i = 0; i < 80; i++) {
        const nx = Math.sin(a * y) + c * Math.cos(a * x);
        const ny = Math.sin(b * x) + d * Math.cos(b * y);
        x = nx;
        y = ny;
      }

      const total = 85000;
      const perFrame = 2200;
      let drawn = 0;
      const s = scale * 0.43;

      const step = () => {
        this.ctx.fillStyle = this.getInk(0.11);
        for (let i = 0; i < perFrame && drawn < total; i++, drawn++) {
          const nx = Math.sin(a * y) + c * Math.cos(a * x);
          const ny = Math.sin(b * x) + d * Math.cos(b * y);
          x = nx;
          y = ny;
          const rx = x * cosR - y * sinR;
          const ry = x * sinR + y * cosR;
          this.ctx.fillRect(cx + rx * s, cy + ry * s, 1.0, 1.0);
        }
        if (drawn < total) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }

    drawDeJong(rng, slot, cx, cy, scale) {
      const base = DEJONG_PRESETS[slot % DEJONG_PRESETS.length];
      const a = base[0] + (rng() - 0.5) * 0.08;
      const b = base[1] + (rng() - 0.5) * 0.08;
      const c = base[2] + (rng() - 0.5) * 0.08;
      const d = base[3] + (rng() - 0.5) * 0.08;
      const rot = rng() * Math.PI * 2;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      let x = (rng() - 0.5) * 0.2;
      let y = (rng() - 0.5) * 0.2;
      for (let i = 0; i < 80; i++) {
        const nx = Math.sin(a * y) - Math.cos(b * x);
        const ny = Math.sin(c * x) - Math.cos(d * y);
        x = nx;
        y = ny;
      }

      const total = 90000;
      const perFrame = 2200;
      let drawn = 0;
      const s = scale * 0.45;

      const step = () => {
        this.ctx.fillStyle = this.getInk(0.10);
        for (let i = 0; i < perFrame && drawn < total; i++, drawn++) {
          const nx = Math.sin(a * y) - Math.cos(b * x);
          const ny = Math.sin(c * x) - Math.cos(d * y);
          x = nx;
          y = ny;
          const rx = x * cosR - y * sinR;
          const ry = x * sinR + y * cosR;
          this.ctx.fillRect(cx + rx * s, cy + ry * s, 1.0, 1.0);
        }
        if (drawn < total) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }

    drawMira(rng, slot, cx, cy, scale) {
      const [mu, alpha, sigma, x0, y0] = MIRA_PRESETS[slot % MIRA_PRESETS.length];
      const f = (u) => mu * u + (2 * (1 - mu) * u * u) / (1 + u * u);
      const rot = rng() * Math.PI * 2;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      let x = x0 + (rng() - 0.5) * 0.6;
      let y = y0 + (rng() - 0.5) * 0.6;
      let maxR = 1;
      // Probe bounding radius
      let tx = x, ty = y;
      for (let i = 0; i < 4000; i++) {
        const nx = ty + alpha * (1 - sigma * ty * ty) * ty + f(tx);
        const ny = -tx + f(nx);
        tx = nx;
        ty = ny;
        const r = Math.hypot(tx, ty);
        if (r > maxR && r < 200) maxR = r;
      }

      const s = (scale * 0.95) / Math.max(maxR, 1);
      const total = 65000;
      const perFrame = 1800;
      let drawn = 0;

      const step = () => {
        this.ctx.fillStyle = this.getInk(0.14);
        for (let i = 0; i < perFrame && drawn < total; i++, drawn++) {
          const nx = y + alpha * (1 - sigma * y * y) * y + f(x);
          const ny = -x + f(nx);
          x = nx;
          y = ny;
          const rx = x * cosR - y * sinR;
          const ry = x * sinR + y * cosR;
          this.ctx.fillRect(cx + rx * s, cy + ry * s, 1.0, 1.0);
        }
        if (drawn < total) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }

    drawAstrolabe(rng, cx, cy, scale) {
      const f1 = 2 + Math.floor(rng() * 5);
      const f2 = f1 + 1 + Math.floor(rng() * 5);
      const ratio = 0.25 + rng() * 0.36;
      const phase = rng() * Math.PI * 2;
      const rings = 4 + Math.floor(rng() * 3);

      this.ctx.strokeStyle = this.getInk(0.06);
      this.ctx.lineWidth = 0.8;
      for (let r = 1; r <= rings; r++) {
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, (scale * r) / rings, 0, Math.PI * 2);
        this.ctx.stroke();
      }
      this.ctx.beginPath();
      this.ctx.moveTo(cx - scale * 1.1, cy);
      this.ctx.lineTo(cx + scale * 1.1, cy);
      this.ctx.moveTo(cx, cy - scale * 1.1);
      this.ctx.lineTo(cx, cy + scale * 1.1);
      this.ctx.stroke();

      const total = 2800;
      const perFrame = 40;
      let i = 0;
      let prevX = null;
      let prevY = null;

      const step = () => {
        this.ctx.strokeStyle = this.getInk(0.18);
        this.ctx.lineWidth = 0.75;
        this.ctx.beginPath();
        for (let k = 0; k < perFrame && i <= total; k++, i++) {
          const t = (i / total) * Math.PI * 26;
          const decay = Math.exp(-0.00026 * i);
          const px =
            cx +
            scale *
              decay *
              ((1 - ratio) * Math.cos(f1 * t * 0.1) +
                ratio * Math.cos(f2 * t * 0.1 + phase));
          const py =
            cy +
            scale *
              decay *
              ((1 - ratio) * Math.sin(f1 * t * 0.1) -
                ratio * Math.sin(f2 * t * 0.1 + phase));
          if (prevX !== null) {
            this.ctx.moveTo(prevX, prevY);
            this.ctx.lineTo(px, py);
          }
          prevX = px;
          prevY = py;
        }
        this.ctx.stroke();
        if (i <= total) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }

    drawFlowField(rng, cx, cy, scale) {
      const freq1 = 0.002 + rng() * 0.002;
      const freq2 = 0.0028 + rng() * 0.0022;
      const p1 = rng() * 10;
      const p2 = rng() * 10;
      const swirl = 1.8 + rng() * 2.4;

      const angleAt = (x, y) => {
        const dx = (x - cx) / scale;
        const dy = (y - cy) / scale;
        const n =
          Math.sin(x * freq1 + p1) * Math.cos(y * freq2 + p2) +
          0.5 * Math.cos((x + y) * freq1 * 1.4 - p1);
        return n * swirl + Math.atan2(dy, dx) * 0.35;
      };

      const particles = [];
      for (let i = 0; i < 280; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * scale * 1.25;
        particles.push({
          x: cx + Math.cos(ang) * rad,
          y: cy + Math.sin(ang) * rad,
          steps: 55 + Math.floor(rng() * 75),
          done: 0,
        });
      }

      const step = () => {
        let active = false;
        this.ctx.strokeStyle = this.getInk(0.14);
        this.ctx.lineWidth = 0.75;
        this.ctx.beginPath();
        for (const pt of particles) {
          if (pt.done >= pt.steps) continue;
          active = true;
          for (let sub = 0; sub < 2 && pt.done < pt.steps; sub++, pt.done++) {
            const ang = angleAt(pt.x, pt.y);
            const nx = pt.x + Math.cos(ang) * 2.8;
            const ny = pt.y + Math.sin(ang) * 2.8;
            this.ctx.moveTo(pt.x, pt.y);
            this.ctx.lineTo(nx, ny);
            pt.x = nx;
            pt.y = ny;
          }
        }
        this.ctx.stroke();
        if (active) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }

    drawContours(rng, cx, cy, scale) {
      const lobes1 = 2 + Math.floor(rng() * 4);
      const lobes2 = lobes1 + 1 + Math.floor(rng() * 4);
      const amp1 = 0.06 + rng() * 0.1;
      const amp2 = 0.03 + rng() * 0.06;
      const ph1 = rng() * Math.PI * 2;
      const ph2 = rng() * Math.PI * 2;
      const numRings = 38;
      let ringIdx = 0;

      const step = () => {
        this.ctx.strokeStyle = this.getInk(0.13);
        this.ctx.lineWidth = 0.75;
        for (let k = 0; k < 2 && ringIdx < numRings; k++, ringIdx++) {
          const baseR = scale * (0.12 + (ringIdx / numRings) * 1.05);
          const drift = ringIdx * 0.09;
          this.ctx.beginPath();
          const segs = 220;
          for (let s = 0; s <= segs; s++) {
            const theta = (s / segs) * Math.PI * 2;
            const warp =
              1 +
              amp1 * Math.sin(lobes1 * theta + ph1 + drift) +
              amp2 * Math.cos(lobes2 * theta + ph2 - drift * 0.7);
            const r = baseR * warp;
            const px = cx + Math.cos(theta) * r;
            const py = cy + Math.sin(theta) * r;
            if (s === 0) this.ctx.moveTo(px, py);
            else this.ctx.lineTo(px, py);
          }
          this.ctx.closePath();
          this.ctx.stroke();
        }
        if (ringIdx < numRings) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }

    drawLorenz(rng, cx, cy, scale) {
      const sigma = 10.0;
      const rho = 26.5 + rng() * 3.5;
      const beta = 8.0 / 3.0;
      const dt = 0.0055;

      // Seeded 3D viewing rotation
      const yaw = rng() * Math.PI * 2;
      const pitch = 0.25 + rng() * 0.9;
      const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);

      let x = 0.1 + (rng() - 0.5) * 0.5;
      let y = 0.0;
      let z = 0.0;

      // Burn-in onto attractor
      for (let i = 0; i < 600; i++) {
        const dx = sigma * (y - x);
        const dy = x * (rho - z) - y;
        const dz = x * y - beta * z;
        x += dx * dt;
        y += dy * dt;
        z += dz * dt;
      }

      const project = (px, py, pz) => {
        const cz = pz - rho + 4;
        const rx = px * cyaw - py * syaw;
        const ry = px * syaw + py * cyaw;
        const fy = ry * cp - cz * sp;
        const s = scale * 0.038;
        return [cx + rx * s, cy + fy * s];
      };

      const total = 9500;
      const perFrame = 95;
      let drawn = 0;
      let [prevX, prevY] = project(x, y, z);

      const step = () => {
        this.ctx.strokeStyle = this.getInk(0.17);
        this.ctx.lineWidth = 0.75;
        this.ctx.beginPath();
        for (let k = 0; k < perFrame && drawn < total; k++, drawn++) {
          const dx = sigma * (y - x);
          const dy = x * (rho - z) - y;
          const dz = x * y - beta * z;
          x += dx * dt;
          y += dy * dt;
          z += dz * dt;
          const [nx, ny] = project(x, y, z);
          this.ctx.moveTo(prevX, prevY);
          this.ctx.lineTo(nx, ny);
          prevX = nx;
          prevY = ny;
        }
        this.ctx.stroke();
        if (drawn < total) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }

    drawPoincare(rng, cx, cy, scale) {
      const R = scale * 0.96;
      const p = 5 + Math.floor(rng() * 4); // rotational symmetry order (5..8)
      const rot0 = rng() * Math.PI * 2;

      // Outer horizon circle
      this.ctx.strokeStyle = this.getInk(0.14);
      this.ctx.lineWidth = 0.9;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, R, 0, Math.PI * 2);
      this.ctx.stroke();

      // Build hyperbolic geodesic arcs orthogonal to the unit disk
      const arcs = [];
      const layers = [
        { count: p, span: (Math.PI * 2) / p * 1.15, offset: 0 },
        { count: p * 2, span: (Math.PI * 2) / (p * 2) * 1.35, offset: Math.PI / p },
        { count: p * 4, span: (Math.PI * 2) / (p * 4) * 1.55, offset: Math.PI / (p * 2) },
        { count: p * 8, span: (Math.PI * 2) / (p * 8) * 1.65, offset: Math.PI / (p * 4) },
      ];

      for (const layer of layers) {
        for (let i = 0; i < layer.count; i++) {
          const mid = rot0 + layer.offset + (i / layer.count) * Math.PI * 2;
          const half = Math.min(layer.span * 0.5, Math.PI * 0.44);
          const a1 = mid - half;
          const a2 = mid + half;
          // Circle orthogonal to unit disk passing through e^{i a1} and e^{i a2}
          const dist = R / Math.cos(half);
          const ocx = cx + Math.cos(mid) * dist;
          const ocy = cy + Math.sin(mid) * dist;
          const orad = R * Math.tan(half);
          const startAng = Math.atan2(cy + Math.sin(a1) * R - ocy, cx + Math.cos(a1) * R - ocx);
          const endAng = Math.atan2(cy + Math.sin(a2) * R - ocy, cx + Math.cos(a2) * R - ocx);
          arcs.push({ ocx, ocy, orad, startAng, endAng });
        }
      }

      let idx = 0;
      const step = () => {
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, R, 0, Math.PI * 2);
        this.ctx.clip();

        this.ctx.strokeStyle = this.getInk(0.15);
        this.ctx.lineWidth = 0.75;
        for (let k = 0; k < 3 && idx < arcs.length; k++, idx++) {
          const a = arcs[idx];
          // Choose the shorter arc inside the disk
          let diff = a.endAng - a.startAng;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.ctx.beginPath();
          this.ctx.arc(a.ocx, a.ocy, a.orad, a.startAng, a.startAng + diff, diff < 0);
          this.ctx.stroke();
        }
        this.ctx.restore();

        if (idx < arcs.length) this.rafId = requestAnimationFrame(step);
        else this.rafId = null;
      };
      this.rafId = requestAnimationFrame(step);
    }
  }

  window.QuotePlotter = QuotePlotter;
})();
