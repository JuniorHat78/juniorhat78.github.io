(function () {
  const root = document.documentElement;
  const canvas = document.getElementById("ca-canvas");
  const ctx = canvas.getContext("2d");

  const STEP = 7;
  const DOT = 5.6;
  let W = window.innerWidth;
  let H = window.innerHeight;
  let gw = 0;
  let gh = 0;
  let u = null;
  let v = null;
  let u2 = null;
  let v2 = null;
  let mouseDown = false;
  let lastMove = 0;

  function getThemeRGB() {
    const raw = getComputedStyle(root).getPropertyValue("--cell-rgb").trim();
    const parts = (raw || "234, 231, 225").split(",").map((n) => parseInt(n.trim(), 10));
    return parts.length === 3 ? parts : [234, 231, 225];
  }

  function drop(cx, cy, rad) {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy <= rad * rad) {
          const x = (cx + dx + gw) % gw;
          const y = (cy + dy + gh) % gh;
          const idx = y * gw + x;
          u[idx] = 0.5;
          v[idx] = 0.26 + Math.random() * 0.14;
        }
      }
    }
  }

  function step() {
    const Du = 0.16, Dv = 0.08, F = 0.037, k = 0.060;
    for (let y = 0; y < gh; y++) {
      const ym = ((y - 1 + gh) % gh) * gw;
      const y0 = y * gw;
      const yp = ((y + 1) % gh) * gw;
      for (let x = 0; x < gw; x++) {
        const xm = (x - 1 + gw) % gw;
        const xp = (x + 1) % gw;
        const i = y0 + x;
        const ui = u[i], vi = v[i];
        const lapU =
          0.2 * (u[y0 + xm] + u[y0 + xp] + u[ym + x] + u[yp + x]) +
          0.05 * (u[ym + xm] + u[ym + xp] + u[yp + xm] + u[yp + xp]) - ui;
        const lapV =
          0.2 * (v[y0 + xm] + v[y0 + xp] + v[ym + x] + v[yp + x]) +
          0.05 * (v[ym + xm] + v[ym + xp] + v[yp + xm] + v[yp + xp]) - vi;
        const uvv = ui * vi * vi;
        let nu = ui + (Du * lapU - uvv + F * (1 - ui));
        let nv = vi + (Dv * lapV + uvv - (F + k) * vi);
        u2[i] = nu < 0 ? 0 : nu > 1 ? 1 : nu;
        v2[i] = nv < 0 ? 0 : nv > 1 ? 1 : nv;
      }
    }
    const tu = u; u = u2; u2 = tu;
    const tv = v; v = v2; v2 = tv;
  }

  function init() {
    gw = Math.ceil(W / STEP);
    gh = Math.ceil(H / STEP);
    const n = gw * gh;
    u = new Float32Array(n).fill(1);
    v = new Float32Array(n).fill(0);
    u2 = new Float32Array(n);
    v2 = new Float32Array(n);

    const seeds = [
      [0.72, 0.44], [0.60, 0.68], [0.84, 0.24], [0.22, 0.22], [0.80, 0.78]
    ];
    for (const [fx, fy] of seeds) {
      drop(Math.floor(fx * gw), Math.floor(fy * gh), 4);
    }
    for (let i = 0; i < 150; i++) step();
  }

  function frame() {
    for (let s = 0; s < 2; s++) step();
    ctx.clearRect(0, 0, W, H);
    const [r, g, b] = getThemeRGB();
    const maxAlpha = root.dataset.theme === "light" ? 0.17 : 0.19;

    for (let y = 0; y < gh; y++) {
      const y0 = y * gw;
      const py = y * STEP;
      for (let x = 0; x < gw; x++) {
        const val = v[y0 + x];
        if (val > 0.05) {
          const norm = Math.min(1, (val - 0.05) / 0.35);
          const a = (Math.pow(norm, 1.55) * maxAlpha).toFixed(3);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
          ctx.fillRect(x * STEP, py, DOT, DOT);
        }
      }
    }
    window.requestAnimationFrame(frame);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    init();
  }

  window.HomeBG = { reseed: init };

  window.addEventListener("mousedown", (e) => {
    if (e.target.closest("a, button")) return;
    mouseDown = true;
    drop(Math.floor(e.clientX / STEP), Math.floor(e.clientY / STEP), 5);
  });
  window.addEventListener("mousemove", (e) => {
    if (!mouseDown) return;
    const now = performance.now();
    if (now - lastMove < 45) return;
    lastMove = now;
    drop(Math.floor(e.clientX / STEP), Math.floor(e.clientY / STEP), 3);
  }, { passive: true });
  window.addEventListener("mouseup", () => { mouseDown = false; });
  window.addEventListener("mouseleave", () => { mouseDown = false; });
  window.addEventListener("resize", resize);

  resize();
  window.requestAnimationFrame(frame);
})();
