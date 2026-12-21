(function () {
  "use strict";
  // The disease graph (spec Section 6): a hand-written canvas force layout. No library.
  // Every handler and every frame runs inside try/catch; any error shows the list instead.

  const wrap = document.getElementById("graphwrap");
  if (!wrap) return;
  wrap.classList.add("is-on");

  // Physics (spec 6.4) and view limits (6.5, 6.6).
  const REPEL = 400, GRAVITY = 0.006, DAMPING = 0.85, COOLING = 0.03, VMAX = 40;
  const HUB_LEN = 40, HUB_STIFF = 0.1, REL_LEN = 90, REL_STIFF = 0.01;
  const KMIN = 0.25, KMAX = 4, HIT = 22, GRAB = 10, SLOP = 8, ANIM_MS = 150, PAD = 24;
  const TAU = Math.PI * 2;
  const FONT_HUB = '600 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const FONT_TOPIC = '500 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const TIERS = ["red", "orange", "yellow", "hub"];
  const LABEL_K = [0.9, 1.4, 1.9, 0]; // zoom from which a tier's labels may show (hub: always)
  const NONE = 0, PRESS = 1, DRAG = 2, PAN = 3, PINCH = 4;

  let canvas, ctx, box, card, cBadge, cKind, cTitle, cMeta, cOpen, bA, bB, bC, live, loading;
  let viewBtns = [], fitBtn = null, fpsEl = null, mqDark = null, mqMotion = null;
  let failed = false, booted = false, raf = 0, firstDrawn = false, dirty = true;
  let reduce = false, dark = false;
  const C = {};
  const FILL = ["", "", "", ""];

  // Graph state: typed arrays, made once (no allocation in the frame loops).
  let nodes = [], N = 0, E = 0;
  let X, Y, VX, VY, FX, FY, R, W, T, LW, SX, SY, SR, LIT, BOX, ORDER, GORD, ADJ0, ADJ;
  let EA, EB, EK, EL, ES, LBL = [];
  const G0 = new Int32Array(5);
  let alpha = 1, alphaTarget = 0, asleep = false, held = -1, sel = -1, aspect = 1, ticks = 0;

  // View: screen = graph * k + (tx, ty), in CSS pixels.
  let cssW = 0, cssH = 0, dpr = 1, k = 1, tx = 0, ty = 0, userMoved = false, turned = false;
  let fK = 1, fCX = 0, fCY = 0;
  let animOn = false, at0 = 0, ak0 = 1, ak1 = 1, acx0 = 0, acy0 = 0, acx1 = 0, acy1 = 0;

  // Pointers: at most two fingers.
  const PID = [-1, -1], PX = new Float64Array(2), PY = new Float64Array(2);
  let np = 0, mode = NONE, downX = 0, downY = 0, downNode = -1, lastX = 0, lastY = 0;
  let grabOK = false, grabX = 0, grabY = 0, pd0 = 1, pk0 = 1, pgx = 0, pgy = 0, EX = 0, EY = 0, hoverOn = false;
  let fN = 0, fT = 0, fWork = 0, curFont = "";

  function fail(err) {
    if (failed) return;
    failed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    wrap.classList.add("is-failed");
    const p = document.querySelector(".graph-failed");
    if (p) p.hidden = false;
    if (err && window.console) console.error(err);
  }

  function guard(fn) {
    return function (e) {
      if (failed) return;
      try { fn(e); } catch (err) { fail(err); }
    };
  }

  function clampK(v) { return v < KMIN ? KMIN : v > KMAX ? KMAX : v; }

  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }

  function asked(n) { return n === 1 ? "once" : n === 2 ? "twice" : n + " times"; }

  function idNum(id) {
    const m = /\d+/.exec(String(id));
    return m ? parseInt(m[0], 10) : 0;
  }

  // ---- Data ----

  function readData() {
    const m = /[?&]fake=(\d+)/.exec(location.search);
    if (m) return fakeData(Math.min(2000, Math.max(1, parseInt(m[1], 10))));
    const d = JSON.parse(document.getElementById("graph-data").textContent);
    if (!d || !d.nodes || !d.nodes.length || !d.edges) throw new Error("graph data");
    return d;
  }

  // Test aid ?fake=N: a made-up graph, the same on every visit (about 1.3 related lines per dot).
  function fakeData(n) {
    let s = 7;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    const hubs = Math.max(1, Math.round(n / 9)), out = { nodes: [], edges: [] }, seen = {};
    let i;
    for (i = 0; i < hubs; i++) {
      out.nodes.push({ id: "hub-" + i, kind: "hub", label: "Theme " + (i + 1), count: 0, url: "#" });
    }
    for (i = 0; i < n; i++) {
      const r = rnd(), c = r < 0.6 ? 1 : r < 0.85 ? 2 : 3 + Math.floor(rnd() * 3);
      out.nodes.push({ id: "F-" + i, kind: "topic", label: "Fake " + (i + 1),
        title: "Fake topic " + (i + 1), tier: TIERS[c > 2 ? 0 : 3 - c], count: c,
        asked: "", url: "#" });
      out.nodes[i % hubs].count++;
      out.edges.push(["F-" + i, "hub-" + (i % hubs), "hub"]);
    }
    for (i = 0; i < Math.round(n * 1.3); i++) {
      const a = Math.floor(rnd() * n);
      const b = rnd() < 0.7 ? (a + hubs * (1 + Math.floor(rnd() * 3))) % n : Math.floor(rnd() * n);
      const key = Math.min(a, b) + "-" + Math.max(a, b);
      if (a === b || seen[key]) continue;
      seen[key] = 1;
      out.edges.push(["F-" + a, "F-" + b, "related"]);
    }
    return out;
  }

  function build(d) {
    nodes = d.nodes;
    N = nodes.length;
    const idx = Object.create(null);
    X = new Float64Array(N); Y = new Float64Array(N); VX = new Float64Array(N);
    VY = new Float64Array(N); FX = new Float64Array(N); FY = new Float64Array(N);
    R = new Float64Array(N); W = new Float64Array(N); LW = new Float64Array(N);
    SX = new Float64Array(N); SY = new Float64Array(N); SR = new Float64Array(N);
    T = new Uint8Array(N); LIT = new Uint8Array(N); BOX = new Float64Array(4 * N + 4);
    let i, e, hubs = 0;
    for (i = 0; i < N; i++) {
      const n = nodes[i], c = +n.count || 0;
      idx[String(n.id)] = i;
      if (n.kind === "hub") {
        T[i] = 3; R[i] = 12; W[i] = 4; LBL[i] = String(n.label); hubs++;
      } else {
        const t = TIERS.indexOf(n.tier);
        T[i] = t >= 0 && t < 3 ? t : c >= 3 ? 0 : c === 2 ? 1 : 2;
        R[i] = c <= 1 ? 5 : c === 2 ? 7 : c === 3 ? 9 : c === 4 ? 10 : 11;
        W[i] = 1;
        LBL[i] = n.label + " \u00d7" + c;
      }
    }
    // Lines: keep only those whose two ends exist.
    const list = [];
    for (e = 0; e < d.edges.length; e++) {
      const a = idx[d.edges[e][0]], b = idx[d.edges[e][1]];
      if (a === undefined || b === undefined || a === b) continue;
      list.push(a, b, d.edges[e][2] === "hub" ? 0 : 1);
    }
    E = list.length / 3;
    EA = new Int32Array(E); EB = new Int32Array(E); EK = new Uint8Array(E);
    EL = new Float64Array(E); ES = new Float64Array(E);
    const deg = new Int32Array(N + 1), firstHub = new Int32Array(N).fill(-1);
    for (e = 0; e < E; e++) {
      EA[e] = list[3 * e]; EB[e] = list[3 * e + 1]; EK[e] = list[3 * e + 2];
      EL[e] = EK[e] ? REL_LEN : HUB_LEN;
      ES[e] = EK[e] ? REL_STIFF : HUB_STIFF;
      deg[EA[e]]++; deg[EB[e]]++;
      if (!EK[e]) {
        const tp = T[EA[e]] === 3 ? EB[e] : EA[e], hb = T[EA[e]] === 3 ? EA[e] : EB[e];
        if (firstHub[tp] < 0 && T[hb] === 3) firstHub[tp] = hb;
      }
    }
    // Neighbours of every dot (for the selected state).
    ADJ0 = new Int32Array(N + 1);
    for (i = 0; i < N; i++) ADJ0[i + 1] = ADJ0[i] + deg[i];
    ADJ = new Int32Array(ADJ0[N]);
    const fillAt = ADJ0.slice(0, N);
    for (e = 0; e < E; e++) { ADJ[fillAt[EA[e]]++] = EB[e]; ADJ[fillAt[EB[e]]++] = EA[e]; }
    // Start positions (6.5): themes on a circle from the top, clockwise; topics on a spiral.
    const spiral = new Int32Array(N + 1);
    let h = 0;
    for (i = 0; i < N; i++) {
      if (T[i] !== 3) continue;
      const ang = -Math.PI / 2 + TAU * h / hubs;
      X[i] = 150 * Math.cos(ang); Y[i] = 150 * Math.sin(ang); h++;
    }
    for (i = 0; i < N; i++) {
      if (T[i] === 3) continue;
      const f = firstHub[i], j = spiral[f < 0 ? N : f]++;
      const ang = j * 2.4, dist = 12 + 6 * Math.sqrt(j);
      X[i] = (f < 0 ? 0 : X[f]) + dist * Math.cos(ang);
      Y[i] = (f < 0 ? 0 : Y[f]) + dist * Math.sin(ang);
    }
    // Label order (6.3): themes, red, orange, yellow; higher count first, then ID order.
    const ord = [];
    for (i = 0; i < N; i++) ord.push(i);
    ord.sort(function (a, b) {
      const ta = T[a] === 3 ? -1 : T[a], tb = T[b] === 3 ? -1 : T[b];
      if (ta !== tb) return ta - tb;
      const ca = +nodes[a].count || 0, cb = +nodes[b].count || 0;
      if (ca !== cb) return cb - ca;
      return idNum(nodes[a].id) - idNum(nodes[b].id) || a - b;
    });
    ORDER = Int32Array.from(ord);
    // Dots grouped by colour so each colour is one path.
    GORD = new Int32Array(N);
    let q = 0, g;
    for (g = 0; g < 4; g++) {
      G0[g] = q;
      for (i = 0; i < N; i++) if (T[i] === g) GORD[q++] = i;
    }
    G0[4] = q;
  }

  // ---- Simulation (6.4): forces are summed, then one move per tick ----

  function tick() {
    let i, j, e;
    for (i = 0; i < N; i++) {
      FX[i] = -X[i] * GRAVITY * aspect;
      FY[i] = -Y[i] * GRAVITY / aspect;
    }
    for (i = 0; i < N; i++) {
      const xi = X[i], yi = Y[i], wi = W[i] * REPEL;
      for (j = i + 1; j < N; j++) {
        let dx = X[j] - xi, dy = Y[j] - yi, d = Math.sqrt(dx * dx + dy * dy);
        if (d === 0) { dx = 1; dy = 0; d = 1; }
        const dc = d < 8 ? 8 : d > 500 ? 500 : d;
        const f = wi * W[j] / (dc * dc * d);
        FX[i] -= f * dx; FY[i] -= f * dy; FX[j] += f * dx; FY[j] += f * dy;
      }
    }
    for (e = 0; e < E; e++) {
      const a = EA[e], b = EB[e], dx = X[b] - X[a], dy = Y[b] - Y[a];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d === 0) continue;
      const f = ES[e] * (d - EL[e]) / d;
      FX[a] += f * dx; FY[a] += f * dy; FX[b] -= f * dx; FY[b] -= f * dy;
    }
    for (i = 0; i < N; i++) {
      if (i === held) { VX[i] = 0; VY[i] = 0; continue; }
      let vx = (VX[i] + FX[i] * alpha) * DAMPING, vy = (VY[i] + FY[i] * alpha) * DAMPING;
      const s = vx * vx + vy * vy;
      if (s > VMAX * VMAX) { const m = VMAX / Math.sqrt(s); vx *= m; vy *= m; }
      VX[i] = vx; VY[i] = vy; X[i] += vx; Y[i] += vy;
    }
    // One pass that pushes overlapping dots apart (a held dot stays under the finger).
    for (i = 0; i < N; i++) {
      for (j = i + 1; j < N; j++) {
        let dx = X[j] - X[i], dy = Y[j] - Y[i];
        const min = R[i] + R[j] + 4, d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        let d = Math.sqrt(d2);
        if (d === 0) { dx = 1; dy = 0; d = 1; }
        const o = (min - d) / d;
        if (i === held) { X[j] += dx * o; Y[j] += dy * o; }
        else if (j === held) { X[i] -= dx * o; Y[i] -= dy * o; }
        else { X[i] -= dx * o / 2; Y[i] -= dy * o / 2; X[j] += dx * o / 2; Y[j] += dy * o / 2; }
      }
    }
    alpha += (alphaTarget - alpha) * COOLING;
    ticks++;
    if (alpha < 0.01 && held < 0 && alphaTarget === 0) asleep = true;
  }

  // ---- View ----

  function setView(kk, cx, cy) {
    k = clampK(kk);
    tx = cssW / 2 - cx * k;
    ty = cssH / 2 - cy * k;
    dirty = true;
  }

  // The box around all dots, 24 px more on every side, at most zoom 1.5 (6.5).
  function fitTarget() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, i;
    for (i = 0; i < N; i++) {
      if (X[i] - R[i] < x0) x0 = X[i] - R[i];
      if (X[i] + R[i] > x1) x1 = X[i] + R[i];
      if (Y[i] - R[i] < y0) y0 = Y[i] - R[i];
      if (Y[i] + R[i] > y1) y1 = Y[i] + R[i];
    }
    const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
    fK = clampK(Math.min((cssW - 2 * PAD) / bw, (cssH - 2 * PAD) / bh, 1.5));
    fCX = (x0 + x1) / 2;
    fCY = (y0 + y1) / 2;
  }

  function fit() {
    fitTarget();
    setView(fK, fCX, fCY);
    userMoved = false;
  }

  function animateTo(kk, cx, cy) {
    if (reduce) { animOn = false; setView(kk, cx, cy); wake(); return; }
    ak0 = k; ak1 = clampK(kk);
    acx0 = (cssW / 2 - tx) / k; acy0 = (cssH / 2 - ty) / k; acx1 = cx; acy1 = cy;
    at0 = performance.now();
    animOn = true;
    wake();
  }

  function stepAnim() {
    let p = (performance.now() - at0) / ANIM_MS;
    if (p >= 1) { p = 1; animOn = false; }
    const s = 1 - (1 - p) * (1 - p);
    setView(ak0 * Math.pow(ak1 / ak0, s), acx0 + (acx1 - acx0) * s, acy0 + (acy1 - acy0) * s);
  }

  function zoomButton(kind) {
    // While a zoom runs, the next step starts from its target (two quick presses: two steps).
    const cx = animOn ? acx1 : (cssW / 2 - tx) / k, cy = animOn ? acy1 : (cssH / 2 - ty) / k;
    if (kind === "fit") {
      fitTarget();
      animateTo(fK, fCX, fCY);
      userMoved = false;
    } else {
      animateTo((animOn ? ak1 : k) * (kind === "in" ? 1.4 : 1 / 1.4), cx, cy);
      userMoved = true;
    }
  }

  function zoomAt(px, py, f) {
    animOn = false;
    const gx = (px - tx) / k, gy = (py - ty) / k;
    k = clampK(k * f);
    tx = px - gx * k;
    ty = py - gy * k;
    userMoved = true;
    dirty = true;
    wake();
  }

  function setSize(w, h) {
    cssW = w; cssH = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + "px";
    dirty = true;
  }

  // Width change or rotation: resize. A small height change only (browser bars sliding):
  // keep the canvas as it is.
  function onResize() {
    if (!booted) { boot(); return; }
    canvas.style.height = "";
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const keep = !w || !h || (w === cssW && !turned && Math.abs(h - cssH) < 150);
    turned = false;
    if (keep) { canvas.style.height = cssH + "px"; return; }
    const cx = (cssW / 2 - tx) / k, cy = (cssH / 2 - ty) / k;
    setSize(w, h);
    if (userMoved) setView(k, cx, cy); else fit();
    wake();
  }

  // ---- Loop ----

  function wake() {
    if (raf || failed || !booted || document.hidden) return;
    fT = 0;
    raf = requestAnimationFrame(frame);
  }

  function frame() {
    raf = 0;
    if (failed) return;
    try {
      const t0 = fpsEl ? performance.now() : 0;
      if (animOn) stepAnim();
      if (!asleep) { tick(); dirty = true; }
      if (dirty) {
        dirty = false;
        draw();
        if (!firstDrawn) {
          firstDrawn = true;
          if (loading && loading.parentNode) loading.parentNode.removeChild(loading);
        }
      }
      if (fpsEl) fpsCount(t0);
      if ((!asleep || animOn) && !document.hidden) raf = requestAnimationFrame(frame);
    } catch (err) { fail(err); }
  }

  // Test aid ?fps=1: frames per second and work per frame (tick + draw), every half second.
  function fpsCount(t0) {
    const now = performance.now();
    fWork += now - t0; fN++;
    if (!fT) { fT = now; fN = 0; fWork = 0; return; }
    if (now - fT >= 500) {
      fpsEl.textContent = Math.round(fN * 1000 / (now - fT)) + " fps \u00b7 " +
        (fWork / fN).toFixed(1) + " ms";
      fN = 0; fWork = 0; fT = now;
    }
  }

  // ---- Drawing ----

  function draw() {
    const c = ctx, s = sel >= 0;
    let i, e;
    for (i = 0; i < N; i++) {
      SX[i] = X[i] * k + tx;
      SY[i] = Y[i] * k + ty;
      const r = R[i] * k;
      SR[i] = r < 3 ? 3 : r;
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, cssW, cssH);
    c.lineWidth = 1;
    c.strokeStyle = C.text;
    lines(0, s ? 0.18 * 0.15 : 0.18);
    lines(1, s ? 0.34 * 0.15 : 0.34);
    if (s) {
      c.globalAlpha = 1;
      c.strokeStyle = C.accent;
      c.lineWidth = 2;
      c.beginPath();
      for (e = 0; e < E; e++) {
        if (EA[e] !== sel && EB[e] !== sel) continue;
        c.moveTo(SX[EA[e]], SY[EA[e]]);
        c.lineTo(SX[EB[e]], SY[EB[e]]);
      }
      c.stroke();
      c.globalAlpha = 0.15;
      dots(0);
    }
    c.globalAlpha = 1;
    dots(1);
    if (s) {
      // A thin ring in the page colour, then the 3 px accent ring.
      c.beginPath();
      c.arc(SX[sel], SY[sel], SR[sel] + 1, 0, TAU);
      c.lineWidth = 2;
      c.strokeStyle = C.bg;
      c.stroke();
      c.beginPath();
      c.arc(SX[sel], SY[sel], SR[sel] + 3.5, 0, TAU);
      c.lineWidth = 3;
      c.strokeStyle = C.accent;
      c.stroke();
    }
    labels();
    c.globalAlpha = 1;
  }

  // Lines of one kind (0 theme, 1 related) as one path; lines of the selected dot are skipped.
  function lines(kind, a) {
    ctx.globalAlpha = a;
    ctx.beginPath();
    for (let e = 0; e < E; e++) {
      if (EK[e] !== kind || (sel >= 0 && (EA[e] === sel || EB[e] === sel))) continue;
      ctx.moveTo(SX[EA[e]], SY[EA[e]]);
      ctx.lineTo(SX[EB[e]], SY[EB[e]]);
    }
    ctx.stroke();
  }

  // pass 0: the dimmed dots; pass 1: the lit dots (all dots when nothing is selected).
  function dots(pass) {
    const s = sel >= 0;
    for (let g = 0; g < 4; g++) {
      let any = false;
      ctx.beginPath();
      for (let q = G0[g]; q < G0[g + 1]; q++) {
        const i = GORD[q], x = SX[i], y = SY[i], r = SR[i];
        if (s && (LIT[i] === 1) !== (pass === 1)) continue;
        if (x < -r || y < -r || x > cssW + r || y > cssH + r) continue;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
        any = true;
      }
      if (!any) continue;
      ctx.fillStyle = FILL[g];
      ctx.fill();
      if (g === 3) {
        if (dark) continue;
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = C.hubRing;
      } else {
        ctx.lineWidth = 1;
        ctx.strokeStyle = g === 2 && !dark ? C.yellowInk : C.bg;
      }
      ctx.stroke();
    }
  }

  // Labels (6.3): allowed by zoom, placed in priority order, skipped when boxes would touch.
  function labels() {
    const s = sel >= 0;
    let nb = 0, q, i;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.bg;
    ctx.fillStyle = C.text;
    ctx.globalAlpha = 1;
    ctx.font = curFont = FONT_HUB;
    if (s) {
      nb = place(sel, nb);
      for (q = 0; q < N; q++) {
        i = ORDER[q];
        if (LIT[i] && i !== sel) nb = place(i, nb);
      }
      ctx.globalAlpha = 0.15;
    }
    for (q = 0; q < N; q++) {
      i = ORDER[q];
      if (s && LIT[i]) continue;
      if (k < LABEL_K[T[i]]) continue;
      nb = place(i, nb);
    }
  }

  function place(i, nb) {
    const w = LW[i], y = SY[i] + SR[i] + 4;
    let x = SX[i];
    // A dot on screen keeps its whole label inside the canvas.
    if (x >= 0 && x <= cssW && SY[i] >= 0 && SY[i] <= cssH) {
      x = Math.min(Math.max(x, w / 2 + 2), cssW - w / 2 - 2);
    }
    const x0 = x - w / 2 - 2, x1 = x + w / 2 + 2, y0 = y - 2, y1 = y + 16;
    if (x1 < 0 || x0 > cssW || y1 < 0 || y0 > cssH) return nb;
    for (let b = 0; b < nb * 4; b += 4) {
      if (x0 <= BOX[b + 2] && x1 >= BOX[b] && y0 <= BOX[b + 3] && y1 >= BOX[b + 1]) return nb;
    }
    BOX[nb * 4] = x0; BOX[nb * 4 + 1] = y0; BOX[nb * 4 + 2] = x1; BOX[nb * 4 + 3] = y1;
    const f = T[i] === 3 ? FONT_HUB : FONT_TOPIC;
    if (curFont !== f) ctx.font = curFont = f; // ctx.font reads back rewritten
    ctx.strokeText(LBL[i], x, y);
    ctx.fillText(LBL[i], x, y);
    return nb + 1;
  }

  function measureLabels() {
    for (let i = 0; i < N; i++) {
      ctx.font = T[i] === 3 ? FONT_HUB : FONT_TOPIC;
      LW[i] = ctx.measureText(LBL[i]).width;
    }
  }

  function readColours() {
    const cs = getComputedStyle(document.documentElement);
    dark = !!(mqDark && mqDark.matches);
    function v(name, light, night) {
      const s = cs.getPropertyValue(name).trim();
      return s || (dark ? night : light);
    }
    C.bg = v("--bg", "#ffffff", "#111113");
    C.text = v("--text", "#1b1b1f", "#ededf0");
    C.accent = v("--accent", "#e8833a", "#e8833a");
    C.yellowInk = v("--yellow-ink", "#7d5c00", "#f2c94c");
    C.hubRing = v("--hub-ring", "#8b8f98", "#ffffff");
    FILL[0] = v("--red", "#e5484d", "#e5484d");
    FILL[1] = v("--orange", "#e8833a", "#e8833a");
    FILL[2] = v("--yellow", "#f2c94c", "#f2c94c");
    FILL[3] = v("--hub", "#ffffff", "#ffffff");
    dirty = true;
  }

  // ---- Selection ----

  function select(i) {
    sel = i;
    LIT.fill(0);
    LIT[i] = 1;
    let links = 0;
    for (let j = ADJ0[i]; j < ADJ0[i + 1]; j++) {
      if (!LIT[ADJ[j]] && T[ADJ[j]] !== 3) links++;
      LIT[ADJ[j]] = 1;
    }
    const n = nodes[i], c = +n.count || 0;
    if (T[i] === 3) {
      cBadge.hidden = true;
      cKind.hidden = false;
      cTitle.textContent = n.label;
      cMeta.textContent = plural(c, "topic");
      cOpen.textContent = "See these on the map ";
      live.textContent = "Theme " + n.label + ". " + plural(c, "topic") + ".";
    } else {
      cBadge.className = "badge badge--" + TIERS[T[i]];
      bA.textContent = "\u00d7" + c;
      bB.textContent = "asked " + asked(c);
      cBadge.hidden = false;
      cKind.hidden = true;
      cTitle.textContent = n.title;
      cMeta.textContent = "Asked (recall-based): " + n.asked;
      cOpen.textContent = "Open topic ";
      live.textContent = n.title + ". Asked " + asked(c) + ". " + plural(links, "linked topic") + ".";
    }
    cOpen.appendChild(bC);
    cOpen.setAttribute("href", n.url);
    card.hidden = false;
    dirty = true;
    wake();
  }

  function clearSel() {
    if (sel < 0) return;
    sel = -1;
    if (fitBtn && card.contains(document.activeElement)) fitBtn.focus();
    card.hidden = true;
    live.textContent = "";
    dirty = true;
    wake();
  }

  // #po-04 or #hub-metals: select that dot, zoom to at least 1.4, centre it. #list: List view.
  function readHash(atStart) {
    let h = location.hash.replace(/^#/, "");
    try { h = decodeURIComponent(h); } catch (err) { /* keep it as it is */ }
    h = h.toLowerCase();
    if (!h) return;
    if (h === "list") { if (!atStart) setList(true); return; }
    if (!booted) return;
    for (let i = 0; i < N; i++) {
      if (String(nodes[i].id).toLowerCase() !== h) continue;
      select(i);
      if (atStart) setView(Math.max(k, 1.4), X[i], Y[i]);
      else animateTo(Math.max(k, 1.4), X[i], Y[i]);
      userMoved = true;
      wake();
      return;
    }
  }

  function setList(on) {
    wrap.classList[on ? "add" : "remove"]("is-list");
    for (let i = 0; i < viewBtns.length; i++) {
      const isList = viewBtns[i].getAttribute("data-view") === "list";
      viewBtns[i].setAttribute("aria-pressed", isList === on ? "true" : "false");
    }
    if (!on) { onResize(); dirty = true; wake(); }
  }

  // ---- Touch and mouse (6.6) ----

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    EX = e.clientX - r.left;
    EY = e.clientY - r.top;
  }

  // The nearest dot within 22 px on screen (or within its own radius if that is bigger).
  function hit(px, py) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < N; i++) {
      const dx = X[i] * k + tx - px, dy = Y[i] * k + ty - py, d = dx * dx + dy * dy;
      const lim = Math.max(R[i] * k, HIT);
      if (d <= lim * lim && d < bd) { best = i; bd = d; }
    }
    return best;
  }

  function slot(id) { return PID[0] === id ? 0 : PID[1] === id ? 1 : -1; }

  function startPinch() {
    const dx = PX[1] - PX[0], dy = PY[1] - PY[0];
    pd0 = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    pk0 = k;
    pgx = ((PX[0] + PX[1]) / 2 - tx) / k;
    pgy = ((PY[0] + PY[1]) / 2 - ty) / k;
    mode = PINCH;
  }

  function release() {
    held = -1;
    alphaTarget = 0;
    wake();
  }

  function onDown(e) {
    // A lost pointerup and pointercancel must not leave a finger stuck: a new first finger resets.
    if (e.isPrimary && np !== 0) {
      np = 0; PID[0] = -1; PID[1] = -1; mode = NONE;
      if (held >= 0) release();
    }
    if ((e.pointerType === "mouse" && e.button !== 0) || np >= 2 || !booted) return;
    pos(e);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not needed to work */ }
    const s = np++;
    PID[s] = e.pointerId; PX[s] = EX; PY[s] = EY;
    animOn = false;
    if (np === 1) {
      mode = PRESS; downX = EX; downY = EY; downNode = hit(EX, EY);
      // A drag starts only near the dot itself (its radius + GRAB px); farther away it pans.
      grabOK = downNode >= 0 && Math.hypot(X[downNode] * k + tx - EX, Y[downNode] * k + ty - EY) <=
        Math.max(R[downNode] * k, 3) + GRAB;
    } else {
      if (held >= 0) release();
      startPinch();
    }
    if (e.pointerType === "mouse") e.preventDefault();
  }

  function onMove(e) {
    const s = slot(e.pointerId);
    if (s < 0) {
      if (e.pointerType === "mouse" && np === 0 && booted) {
        pos(e);
        const on = hit(EX, EY) >= 0;
        if (on !== hoverOn) { hoverOn = on; canvas.style.cursor = on ? "pointer" : ""; }
      }
      return;
    }
    pos(e);
    PX[s] = EX; PY[s] = EY;
    if (mode === PINCH) {
      const dx = PX[1] - PX[0], dy = PY[1] - PY[0];
      k = clampK(pk0 * Math.sqrt(dx * dx + dy * dy) / pd0);
      tx = (PX[0] + PX[1]) / 2 - pgx * k;
      ty = (PY[0] + PY[1]) / 2 - pgy * k;
      userMoved = true; dirty = true; wake();
      return;
    }
    if (mode === PRESS) {
      const dx = EX - downX, dy = EY - downY;
      if (dx * dx + dy * dy <= SLOP * SLOP) return;
      if (grabOK) {
        mode = DRAG; held = downNode;
        grabX = X[held] - (downX - tx) / k; grabY = Y[held] - (downY - ty) / k;
        alphaTarget = 0.3; asleep = false;
      } else {
        mode = PAN; lastX = downX; lastY = downY;
      }
    }
    if (mode === DRAG) {
      X[held] = (EX - tx) / k + grabX; Y[held] = (EY - ty) / k + grabY;
      VX[held] = 0; VY[held] = 0;
    } else if (mode === PAN) {
      tx += EX - lastX; ty += EY - lastY; lastX = EX; lastY = EY;
      userMoved = true;
    }
    dirty = true;
    wake();
  }

  function onUp(e) {
    const s = slot(e.pointerId);
    if (s < 0) return;
    const was = mode;
    if (s === 0) { PID[0] = PID[1]; PX[0] = PX[1]; PY[0] = PY[1]; }
    PID[1] = -1;
    np--;
    if (np === 1) { mode = PAN; lastX = PX[0]; lastY = PY[0]; return; }
    mode = NONE;
    if (was === DRAG) release();
    else if (was === PRESS && e.type === "pointerup") tap(downNode);
  }

  function tap(i) {
    if (i < 0) { clearSel(); return; }
    if (i === sel) {
      if (nodes[i].url) window.location.href = nodes[i].url;
      return;
    }
    select(i);
  }

  function onWheel(e) {
    e.preventDefault();
    if (!booted) return;
    pos(e);
    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 16;
    else if (e.deltaMode === 2) dy *= cssH;
    zoomAt(EX, EY, Math.exp(-dy * 0.0015));
  }

  function listen(mq, fn) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener("change", fn);
    else if (mq.addListener) mq.addListener(fn);
  }

  // ---- Start ----

  function boot() {
    if (booted || failed) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return; // the graph is hidden (List view): start when it is shown
    booted = true;
    setSize(w, h);
    aspect = Math.min(1.4, Math.max(0.7, Math.sqrt(h / w)));
    measureLabels();
    const max = reduce ? 300 : 60;
    for (let i = 0; i < max && !asleep; i++) tick();
    fit();
    readHash(true);
    dirty = true;
    wake();
  }

  try {
    canvas = wrap.querySelector(".graph-canvas");
    ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    if (!ctx) throw new Error("no canvas");
    box = wrap.querySelector(".graph");
    card = wrap.querySelector(".graph-card");
    cBadge = card.querySelector(".badge");
    cKind = card.querySelector(".graph-card-kind");
    cTitle = card.querySelector(".graph-card-title");
    cMeta = card.querySelector(".graph-card-meta");
    cOpen = card.querySelector(".graph-card-open");
    live = wrap.querySelector(".graph-live");
    loading = wrap.querySelector(".graph-loading");
    if (!cBadge || !cKind || !cTitle || !cMeta || !cOpen || !live) throw new Error("hooks");
    bA = document.createElement("span");
    bA.setAttribute("aria-hidden", "true");
    bB = document.createElement("span");
    bB.className = "vh";
    bC = document.createElement("span");
    bC.setAttribute("aria-hidden", "true");
    bC.textContent = "\u2192";
    cBadge.textContent = "";
    cBadge.appendChild(bA);
    cBadge.appendChild(bB);

    build(readData());
    if (window.matchMedia) {
      mqDark = window.matchMedia("(prefers-color-scheme: dark)");
      mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      reduce = mqMotion.matches;
    }
    readColours();
    canvas.style.touchAction = "none";

    if (/[?&]fps=1(&|$)/.test(location.search)) {
      fpsEl = document.createElement("div");
      fpsEl.className = "graph-fps";
      fpsEl.style.cssText = "position:absolute;left:4px;top:4px;z-index:3;padding:2px 6px;" +
        "font:12px monospace;background:rgba(0,0,0,.7);color:#fff;pointer-events:none";
      box.appendChild(fpsEl);
    }

    listen(mqDark, guard(function () { readColours(); wake(); }));
    listen(mqMotion, guard(function () { reduce = mqMotion.matches; }));
    canvas.addEventListener("pointerdown", guard(onDown));
    canvas.addEventListener("pointermove", guard(onMove));
    canvas.addEventListener("pointerup", guard(onUp));
    canvas.addEventListener("pointercancel", guard(onUp));
    canvas.addEventListener("lostpointercapture", guard(onUp));
    // No click after a touch: the card shown on pointerup must not take that click.
    canvas.addEventListener("touchend", guard(function (e) { e.preventDefault(); }), { passive: false });
    canvas.addEventListener("wheel", guard(onWheel), { passive: false });
    const zb = wrap.querySelectorAll("[data-zoom]");
    for (let i = 0; i < zb.length; i++) {
      if (zb[i].getAttribute("data-zoom") === "fit") fitBtn = zb[i];
      zb[i].addEventListener("click", guard(function (e) {
        if (booted) zoomButton(e.currentTarget.getAttribute("data-zoom"));
      }));
    }
    viewBtns = wrap.querySelectorAll("[data-view]");
    for (let i = 0; i < viewBtns.length; i++) {
      viewBtns[i].addEventListener("click", guard(function (e) {
        setList(e.currentTarget.getAttribute("data-view") === "list");
      }));
    }
    const close = card.querySelector(".graph-close");
    if (close) close.addEventListener("click", guard(clearSel));
    document.addEventListener("keydown", guard(function (e) {
      if (e.key === "Escape" || e.key === "Esc") clearSel();
    }));
    window.addEventListener("resize", guard(onResize));
    window.addEventListener("orientationchange", guard(function () {
      turned = true;
      setTimeout(guard(onResize), 250);
    }));
    window.addEventListener("hashchange", guard(function () { readHash(false); }));
    document.addEventListener("visibilitychange", guard(function () {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else {
        dirty = true;
        wake();
      }
    }));

    if (/^#list$/i.test(location.hash)) setList(true);
    boot();
  } catch (err) {
    fail(err);
  }
}());
