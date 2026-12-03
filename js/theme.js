/* =========================================================
   Cambio de tema día / noche
   - A día: lluvia lenta de uvas que tiñen la página a su paso
   - A noche: destello lunar que apaga la página
   Usa View Transitions cuando el navegador las tiene; si no,
   las mismas animaciones encima de un fundido de colores.
   ========================================================= */
(function () {
  "use strict";
  const root = document.documentElement;
  const KEY = "scopone_theme";
  let busy = false;

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const current = () => (root.dataset.theme === "night" ? "night" : "day");
  const save = (t) => { try { localStorage.setItem(KEY, t); } catch (e) { /* sin almacenamiento */ } };
  const setTheme = (t, opts = {}) => {
    root.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === "night" ? "#15100C" : "#3A271C";
    if (opts.save !== false) { save(t); delete root.dataset.auto; }
    document.dispatchEvent(new CustomEvent("theme:change", { detail: t }));
  };
  // Mientras el visitante no elija a mano, el tema sigue el día y la noche de Montalcino
  const isAuto = () => root.dataset.auto === "1";
  function romeIsNight() {
    const h = +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "numeric", hourCycle: "h23" }).format(new Date());
    return h < 7 || h >= 19;
  }
  function auto(isNight) {
    if (!isAuto() || busy) return;
    const want = isNight ? "night" : "day";
    if (current() !== want) setTheme(want, { save: false });
  }
  setInterval(() => auto(romeIsNight()), 10 * 60 * 1000);
  const supportsVT = () => typeof document.startViewTransition === "function";
  // Las animaciones sobre ::view-transition-* quedan ligadas a <html>: hay que cancelarlas
  // al terminar, o la siguiente transición heredaría su estado final.
  const track = (vt, anims) => vt.finished.finally(() => anims.forEach((a) => a.cancel()));

  /* ---------- Uvas ---------- */
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeInOut = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(",")})`; };

  // Sprites de grano en 12 tonos: de Sangiovese nocturno a uva dorada de día
  const STEPS = 12, SPR = 64;
  let sprites = null;
  function buildSprites() {
    sprites = [];
    for (let s = 0; s < STEPS; s++) {
      const k = s / (STEPS - 1);
      const c = document.createElement("canvas"); c.width = c.height = SPR;
      const g = c.getContext("2d");
      const r = SPR / 2 - 2;
      const grad = g.createRadialGradient(SPR * .38, SPR * .34, 2, SPR / 2, SPR / 2, r);
      grad.addColorStop(0, mix("#8A5A86", "#FFF6CF", k));
      grad.addColorStop(.45, mix("#4A2546", "#D9C26E", k));
      grad.addColorStop(1, mix("#1E0D1D", "#8C7A2E", k));
      g.fillStyle = grad;
      g.beginPath(); g.arc(SPR / 2, SPR / 2, r, 0, Math.PI * 2); g.fill();
      // pruina y brillo
      g.fillStyle = "rgba(255,255,255,.55)";
      g.beginPath(); g.ellipse(SPR * .36, SPR * .3, r * .22, r * .13, -.6, 0, Math.PI * 2); g.fill();
      sprites.push(c);
    }
  }

  function makeGrapes(W, H) {
    const small = W < 700;
    const n = small ? 22 : 44;
    const items = [];
    for (let i = 0; i < n; i++) {
      const cluster = Math.random() < (small ? .45 : .4);
      const size = cluster ? lerp(.7, 1.15, Math.random()) * (small ? .8 : 1) : lerp(7, 13, Math.random());
      const berries = [];
      if (cluster) {
        // racimo: filas que se estrechan hacia abajo
        const rows = [4, 4, 3, 3, 2, 1];
        rows.forEach((count, row) => {
          for (let b = 0; b < count; b++) {
            berries.push({ x: (b - (count - 1) / 2) * 15 + (Math.random() - .5) * 4, y: row * 13 + (Math.random() - .5) * 3, r: 8 + Math.random() * 2 });
          }
        });
      } else {
        berries.push({ x: 0, y: 0, r: size });
      }
      items.push({
        cluster, berries, scale: cluster ? size : 1,
        leaf: cluster && Math.random() < .55,
        x0: Math.random() * W,
        sway: lerp(8, 34, Math.random()), freq: lerp(.6, 1.4, Math.random()), phase: Math.random() * 6.28,
        rot0: (Math.random() - .5) * .6, spin: (Math.random() - .5) * 1.2,
        delay: Math.random() * 1400,
        dur: lerp(2600, 4400, Math.random()),
        y0: -lerp(60, 260, Math.random()),
        y1: H + 200
      });
    }
    return items;
  }

  function drawLeaf(g, k) {
    g.save();
    g.translate(-26, -18);
    g.rotate(-.5);
    g.fillStyle = mix("#26301E", "#8E9A4F", k);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(10, -16, 28, -14, 30, -2);
    g.bezierCurveTo(38, 2, 36, 16, 24, 18);
    g.bezierCurveTo(16, 26, 2, 20, 0, 0);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 8); g.stroke();
    g.restore();
  }

  // frontY(ms) indica por dónde va el borde del nuevo tema
  function runGrapes({ onDone, frontY }) {
    if (!sprites) buildSprites();
    const canvas = document.createElement("canvas");
    canvas.className = "fx-grapes";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext("2d");
    g.scale(dpr, dpr);
    const items = makeGrapes(W, H);
    const total = Math.max(...items.map((i) => i.delay + i.dur)) + 100;
    let start = null;

    function frame(now) {
      if (start === null) start = now;
      const t = now - start;
      g.clearRect(0, 0, W, H);
      const front = frontY(t);
      for (const it of items) {
        const p = (t - it.delay) / it.dur;
        if (p <= 0 || p >= 1) continue;
        const y = lerp(it.y0, it.y1, p * p * (1.6 - .6 * p)); // cae acelerando suave
        const x = it.x0 + Math.sin(t / 1000 * it.freq * 2 + it.phase) * it.sway;
        // el color cambia al cruzar el borde del nuevo tema
        const k = Math.max(0, Math.min(1, (front - y) / 160 + .5));
        const idx = Math.round(k * (STEPS - 1));
        g.save();
        g.translate(x, y);
        g.rotate(it.rot0 + it.spin * (t / 1000));
        g.scale(it.scale, it.scale);
        if (it.cluster) {
          g.strokeStyle = mix("#3A2A1A", "#7A5A32", k); g.lineWidth = 2.2; g.lineCap = "round";
          g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(3, -16, -2, -24); g.stroke();
          if (it.leaf) drawLeaf(g, k);
        }
        for (const b of it.berries) {
          const d = b.r * 2;
          g.drawImage(sprites[idx], b.x - b.r, b.y - b.r, d, d);
        }
        g.restore();
      }
      if (t < total) requestAnimationFrame(frame);
      else { canvas.remove(); onDone && onDone(); }
    }
    requestAnimationFrame(frame);
    return canvas;
  }

  /* ---------- A día: uvas ---------- */
  const DAY_MS = 3600;
  function frontFn(H) {
    return (t) => lerp(-H * .12, H * 1.12, easeInOut(Math.max(0, Math.min(1, (t - 250) / DAY_MS))));
  }

  function toDay() {
    const H = window.innerHeight, W = window.innerWidth;
    const front = frontFn(H);
    if (supportsVT()) {
      root.classList.add("vt-theme");
      const vt = document.startViewTransition(() => {
        setTheme("day");
        runGrapes({ frontY: (t) => front(t), onDone: () => { busy = false; } });
      });
      vt.ready.then(() => {
        // borde ondulado que baja siguiendo a las uvas
        const frames = [], N = 28, P = 18;
        for (let f = 0; f <= N; f++) {
          const t = 250 + (DAY_MS * f) / N;
          const fy = front(t);
          const pts = ["0px 0px", `${W}px 0px`];
          for (let i = P; i >= 0; i--) {
            const x = (W * i) / P;
            const wave = Math.sin(i * .9 + f * .55) * 26 + Math.sin(i * 2.3 - f * .3) * 10;
            pts.push(`${x.toFixed(1)}px ${(fy + wave).toFixed(1)}px`);
          }
          frames.push({ clipPath: `polygon(${pts.join(",")})` });
        }
        vt.finished.finally(() => root.classList.remove("vt-theme"));
        track(vt, [root.animate(frames, { duration: DAY_MS + 250, easing: "linear", fill: "both", pseudoElement: "::view-transition-new(root)" })]);
      }).catch(() => {});
    } else {
      runGrapes({ frontY: front, onDone: () => { busy = false; } });
      setTimeout(() => fade(() => setTheme("day")), 900);
    }
  }

  /* ---------- A noche: destello lunar ---------- */
  const NIGHT_MS = 2800;
  function lunarEl(origin) {
    const el = document.createElement("div");
    el.className = "fx-lunar";
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("--x", origin.x + "px");
    el.style.setProperty("--y", origin.y + "px");
    el.innerHTML = '<div class="fx-lunar__flash"></div><div class="fx-lunar__moon"></div>';
    return el;
  }

  function toNight(origin) {
    if (supportsVT()) {
      let el;
      root.classList.add("vt-theme");
      const vt = document.startViewTransition(() => {
        setTheme("night");
        el = lunarEl(origin);
        document.body.appendChild(el);
      });
      vt.ready.then(() => {
        track(vt, [root.animate(
          [{ filter: "brightness(1)", opacity: 1 }, { filter: "brightness(1.25)", opacity: 1, offset: .25 }, { filter: "brightness(1.9)", opacity: 1, offset: .4 }, { filter: "brightness(1.9)", opacity: 0, offset: .48 }, { opacity: 0 }],
          { duration: NIGHT_MS, fill: "both", pseudoElement: "::view-transition-old(root)" }),
        root.animate(
          [{ opacity: 0 }, { opacity: 0, offset: .44 }, { opacity: 1, filter: "brightness(1.5)", offset: .5 }, { opacity: 1, filter: "brightness(1)" }],
          { duration: NIGHT_MS, fill: "both", pseudoElement: "::view-transition-new(root)" })]);
      }).catch(() => {});
      vt.finished.finally(() => root.classList.remove("vt-theme"));
      setTimeout(() => { el && el.remove(); busy = false; }, NIGHT_MS + 150);
    } else {
      const el = lunarEl(origin);
      document.body.appendChild(el);
      setTimeout(() => setTheme("night"), NIGHT_MS * .42);
      setTimeout(() => { el.remove(); busy = false; }, NIGHT_MS + 150);
    }
  }

  function fade(fn) {
    document.body.classList.add("theme-fading");
    fn();
    setTimeout(() => document.body.classList.remove("theme-fading"), 1000);
  }

  function toggle(btn) {
    if (busy) return;
    const next = current() === "night" ? "day" : "night";
    if (reduceMotion()) { setTheme(next); return; }
    busy = true;
    const r = btn ? btn.getBoundingClientRect() : { left: window.innerWidth - 60, top: 20, width: 40, height: 40 };
    const origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    if (next === "day") toDay(); else toNight(origin);
    // por seguridad, nunca dejar el botón bloqueado
    setTimeout(() => { busy = false; root.classList.remove("vt-theme"); }, 7000);
  }

  window.ScoponeTheme = { toggle, current, set: setTheme, auto, isAuto };
})();
