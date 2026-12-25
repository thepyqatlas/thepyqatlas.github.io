/* ECG Atlas: words, simulated strips and page code. */
(function (root) {
  var MAP = {
    svt: { id: "MED-001", name: "Supraventricular arrhythmias", tier: "red", count: 13 },
    va: { id: "MED-002", name: "Ventricular arrhythmias & arrest", tier: "red", count: 11 },
    hb: { id: "MED-004", name: "Heart block & syncope", tier: "red", count: 7 },
    tdp: { id: "MED-005", name: "Torsades, long QT & Brugada", tier: "orange", count: 5 },
    hypok: { id: "MED-092", name: "Hypokalaemia & potassium weakness", tier: "orange", count: 5 },
    hyperk: { id: "MED-094", name: "Hyperkalaemia", tier: "orange", count: 4 }
  };
  /* what the dot colours mean on the Medicine map (its TIER_CUTOFFS: red 6, orange 3) */
  var tiers = { red: "asked 6 or more times", orange: "asked 3 to 5 times" };
  var groups = [
    { name: "Start here", ids: ["normal"] },
    { name: "From above the ventricles", ids: ["af", "flutter", "psvt", "mat"] },
    { name: "Wide beats, from the ventricles", ids: ["vt", "torsades", "bigeminy"] },
    { name: "Dropped beats", ids: ["mobitz1", "mobitz2"] },
    { name: "Potassium", ids: ["hyperk", "hypok"] }
  ];
  var items = {
    normal: { title: "Normal sinus rhythm", short: "Normal",
      spot: "Regular, and every QRS has an upright P wave before it at the same distance.",
      clue: "PR 120 to 200 ms, QRS under 120 ms. Compare every other strip with this one.",
      trap: "", asked: null, map: null },
    af: { title: "Atrial fibrillation", short: "AF",
      spot: "Irregularly irregular, with no P waves.",
      clue: "The gaps between beats keep changing unpredictably, and the baseline only quivers.",
      trap: "Multifocal atrial tachycardia is irregular too, but there you can see P waves.",
      asked: { label: "AF", count: 8,
        list: ["INI-CET 2021", "INI-CET 2021", "NEET PG 2021", "INI-CET 2022", "NEET PG 2022", "INI-CET 2024", "NEET PG 2024", "NEET PG 2024"] }, map: MAP.svt },
    flutter: { title: "Atrial flutter (typical)", short: "Flutter",
      spot: "Sawtooth waves at about 300 a minute, with no flat baseline between them.",
      clue: "Count the teeth: here 4 flutter waves for each QRS (4:1), so the pulse is about 75.",
      trap: "In 2:1 flutter the rate is about 150 and the teeth are easy to miss. Atypical flutter may not show this sawtooth, or a rate near 300.",
      asked: { label: "telling fast rhythms apart", count: 2,
        list: ["NEET PG 2019", "NEET PG 2024"] }, map: MAP.svt },
    psvt: { title: "PSVT (typical AVNRT)", short: "PSVT",
      spot: "Fast, narrow and perfectly regular, with no clear P wave before the QRS.",
      clue: "This strip shows typical AVNRT, one type of PSVT. The P wave starts within 80 ms of the start of the QRS, so it merges with its end and looks like a small S wave (pseudo S). Don't count the dip as part of the QRS.",
      trap: "Sinus tachycardia is also narrow and regular, but it has a normal P wave before each QRS.",
      asked: { label: "SVT and its treatment", count: 8,
        list: ["AIIMS 2017", "AIIMS 2019", "NEET PG 2019", "AIIMS 2020", "NEET PG 2020", "INI-CET 2022", "INI-CET 2024", "NEET PG 2024"] }, map: MAP.svt },
    mat: { title: "Multifocal atrial tachycardia", short: "MAT",
      spot: "Fast and irregular, with at least 3 different P wave shapes in one lead.",
      clue: "Look only at the P waves: tall, small, notched, inverted. Think of COPD, and of theophylline.",
      trap: "It looks like AF at first glance. AF has no P waves at all.",
      asked: { label: "multifocal atrial tachycardia", count: 2,
        list: ["AIIMS 2018", "AIIMS 2019"] }, map: MAP.svt },
    vt: { title: "Ventricular tachycardia", short: "VT",
      spot: "Fast, wide and regular. P waves, when visible, are usually not linked to the QRS.",
      clue: "QRS is over 120 ms (3 small squares). Here it is about 160 ms.",
      caution: "You may not see any P waves at all, and they are hard to see on this strip too. That does not rule out VT.",
      trap: "Don't call it SVT with bundle branch block and give verapamil. Treat it as VT until proven otherwise.",
      asked: { label: "VT with a pulse", count: 2,
        list: ["AIIMS 2017", "NEET PG 2022"] }, map: MAP.va },
    torsades: { title: "Torsades de pointes", short: "Torsades",
      spot: "Wide QRS complexes that grow, shrink and twist around the baseline.",
      clue: "Look just before the run: the QT is long, and an early beat lands on the T wave.",
      trap: "No pulse or unstable: defibrillate at once (unsynchronised shock), then give IV magnesium. Stable: give IV magnesium first, even if the serum level is normal. Stop drugs that prolong the QT.",
      asked: { label: "torsades", count: 2,
        list: ["AIIMS 2019", "INI-CET 2023"] }, map: MAP.tdp },
    bigeminy: { title: "Ventricular bigeminy", short: "Bigeminy",
      spot: "Beats come in pairs: one normal, then one early and wide.",
      clue: "The wide beat has no P wave before it, and a pause usually follows it.",
      trap: "One ectopic after every two normal beats is trigeminy, not bigeminy.",
      asked: { label: "ventricular bigeminy", count: 1,
        list: ["AIIMS 2017"] }, map: MAP.va },
    mobitz1: { title: "Mobitz I (Wenckebach)", short: "Mobitz I",
      spot: "The PR gets longer and longer, then a QRS is dropped.",
      clue: "Compare the PR just before the dropped beat with the PR just after it. After is shorter.",
      trap: "In a 2:1 block you can't tell Mobitz I from II by the PR.",
      asked: { label: "Mobitz I and II together (the same 2 as on the Mobitz II card)", count: 2,
        list: ["INI-CET 2022", "INI-CET 2023"] }, map: MAP.hb },
    mobitz2: { title: "Mobitz II", short: "Mobitz II",
      spot: "The PR stays the same, then a QRS vanishes without warning.",
      clue: "Every PR you can measure is equal. The QRS is often wide, as it is here.",
      trap: "The fault is below the AV node, so it can suddenly become complete heart block.",
      asked: { label: "Mobitz I and II together (the same 2 as on the Mobitz I card)", count: 2,
        list: ["INI-CET 2022", "INI-CET 2023"] }, map: MAP.hb },
    hyperk: { title: "Hyperkalaemia", short: "High K",
      spot: "Tall, narrow, pointed T waves.",
      clue: "The P waves are already getting flat. Later they can vanish and the QRS can widen, but the changes may not follow this order.",
      trap: "A normal ECG does not rule out dangerous hyperkalaemia.",
      asked: { label: "hyperkalaemia and its ECG signs", count: 3,
        list: ["INI-CET 2023", "NEET PG 2023", "NEET PG 2024"] }, map: MAP.hyperk },
    hypok: { title: "Hypokalaemia", short: "Low K",
      spot: "Flat T waves, followed by a clear U wave.",
      clue: "The ST segment sags a little, and the bump after the flat T is the U wave.",
      trap: "A U wave joined to the T wave can look like a long QT.",
      asked: { label: "hypokalaemia and its ECG signs", count: 3,
        list: ["NEET PG 2018", "NEET PG 2019", "NEET PG 2022"] }, map: MAP.hypok }
  };
  var api = { groups: groups, items: items, tiers: tiers };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ECG_CONTENT = api;
})(typeof window !== "undefined" ? window : globalThis);
/* Waveforms for the 12 lead II strips. Everything is simulated from smooth shapes; no recorded or
   copied ECG. Deterministic: no random numbers. Times in seconds, voltages in mV.
   Extra to the contract: a beat may carry u:{on,peak,off} (hypok). In psvt, beat.p is the
   retrograde P that follows the QRS. A blocked P is a beat with qrs:null and t:null. */
(function (root) {
  var FS = 500;
  var PI = Math.PI;

  /* ---------- building blocks ---------- */

  function Strip(duration) {
    this.duration = duration;
    this.n = Math.round(duration * FS);
    this.y = new Float64Array(this.n);
    this.beats = [];
  }
  /* Adds fn over [a, b], wrapping round the loop, so the loop has no seam. */
  Strip.prototype.add = function (a, b, fn) {
    var i, n = this.n;
    for (i = Math.ceil(a * FS); i <= Math.floor(b * FS); i++) this.y[((i % n) + n) % n] += fn(i / FS);
  };
  /* A component that already repeats exactly once per loop. */
  Strip.prototype.addPeriodic = function (fn) {
    for (var i = 0; i < this.n; i++) this.y[i] += fn(i / FS);
  };

  /* Where a raised-cosine half reaches 5% of its height (fraction of its length). */
  var FOOT = Math.acos(0.9) / PI;

  /* Rounded wave (P, T, U). on/off are where it visibly (5% of height) leaves and rejoins
     the line; rise and fall may differ. */
  function wave(s, on, peak, off, amp) {
    var rise = (peak - on) / (1 - FOOT), fall = (off - peak) / (1 - FOOT);
    s.add(peak - rise, peak + fall, function (t) {
      var x = t < peak ? (peak - t) / rise : (t - peak) / fall;
      return x >= 1 ? 0 : amp * (1 + Math.cos(PI * x)) / 2;
    });
    return { on: on, peak: peak, off: off };
  }

  /* Monotone cubic (Fritsch-Carlson) through [u, value] points, flat at both ends: smooth,
     no overshoot, peaks exactly at the points. */
  function spline(pts) {
    var n = pts.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
    for (i = 0; i < n; i++) {
      if (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0) m[i] = 0;
      else {
        var h0 = pts[i][0] - pts[i - 1][0], h1 = pts[i + 1][0] - pts[i][0];
        var w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    return function (u) {
      if (u <= pts[0][0] || u >= pts[n - 1][0]) return 0;
      var k = 0;
      while (u > pts[k + 1][0]) k++;
      var h = pts[k + 1][0] - pts[k][0], x = (u - pts[k][0]) / h, x2 = x * x, x3 = x2 * x;
      return (2 * x3 - 3 * x2 + 1) * pts[k][1] + (x3 - 2 * x2 + x) * h * m[k] +
             (-2 * x3 + 3 * x2) * pts[k + 1][1] + (x3 - x2) * h * m[k + 1];
    };
  }

  /* A shaped complex (QRS, notched P) stretched so that the first and last points above 5% of
     its biggest deflection fall exactly at on and off. */
  function shaped(s, pts, on, width, scale) {
    var f = spline(pts), N = 4000, i, max = 0, imax = 0, first = -1, last = 0, v;
    for (i = 0; i <= N; i++) {
      v = Math.abs(f(i / N));
      if (v > max) { max = v; imax = i; }
    }
    for (i = 0; i <= N; i++) {
      if (Math.abs(f(i / N)) >= 0.05 * max) { if (first < 0) first = i; last = i; }
    }
    var u0 = first / N, k = width / (last / N - u0), a = on - u0 * k, amp = scale || 1;
    s.add(a, a + k, function (t) { return amp * f((t - a) / k); });
    return { on: on, peak: a + (imax / N) * k, off: on + width };
  }

  /* ---------- shapes (u from 0 to 1, mV) ---------- */

  var QRS_NARROW = [[0, 0], [0.16, -0.09], [0.47, 1.1], [0.68, -0.24], [0.84, -0.035], [1, 0]];
  var QRS_PSVT = [[0, 0], [0.46, 1.15], [0.76, 0.02], [1, 0]];
  var QRS_PVC = [[0, 0], [0.10, -0.14], [0.38, 1.55], [0.52, 1.15], [0.60, 1.2], [0.82, 0.12], [1, 0]];
  var QRS_VT = [[0, 0], [0.37, 1.2], [0.50, 0.95], [0.58, 1.0], [0.84, 0.1], [1, 0]];
  var QRS_MOBITZ2 = [[0, 0], [0.12, -0.08], [0.33, 0.95], [0.46, 0.55], [0.57, 0.72], [0.77, -0.32], [1, 0]];
  var QRS_HYPERK = [[0, 0], [0.13, -0.08], [0.41, 0.92], [0.68, -0.3], [1, 0]];
  var P_NOTCHED = [[0, 0], [0.27, 0.16], [0.50, 0.075], [0.73, 0.15], [1, 0]];

  /* One ordinary conducted beat. o: pr, qrs width, shape, p {amp,width}, t {amp,on,peak,off} (from QRS onset). */
  function beat(s, on, o) {
    var p = null, q, t = null;
    if (o.p) p = wave(s, on - o.pr, on - o.pr + o.p.width / 2, on - o.pr + o.p.width, o.p.amp);
    q = shaped(s, o.shape || QRS_NARROW, on, o.qrs);
    if (o.t) t = wave(s, on + o.t.on, on + o.t.peak, on + o.t.off, o.t.amp);
    var b = { kind: o.kind || "sinus", p: p, qrs: q, t: t };
    s.beats.push(b);
    return b;
  }

  /* ---------- marks ---------- */

  function span(t0, t1, label, lane) { return { t0: t0, t1: t1, label: label, lane: lane, kind: "span" }; }
  function point(t, label, lane) { return { t0: t, t1: t, label: label, lane: lane, kind: "point" }; }
  function zone(t0, t1, label, lane) { return { t0: t0, t1: t1, label: label, lane: lane, kind: "zone" }; }
  function ms(sec) { return Math.round(sec * 100) * 10; }
  function rrSpan(a, b, lane) { return span(a.qrs.peak, b.qrs.peak, ms(b.qrs.peak - a.qrs.peak) + " ms", lane); }

  /* Ventricular rate over the whole loop. */
  function rateOf(s) {
    var n = s.beats.filter(function (b) { return b.qrs; }).length;
    return Math.round(n * 60 / s.duration);
  }
  function facts(rate, rhythm, pr, qrs) { return { rate: String(rate), rhythm: rhythm, pr: pr, qrs: qrs }; }

  /* ---------- the strips ---------- */

  var make = {};

  make.normal = function () {
    var s = new Strip(8), k, b;
    for (k = 0; k < 10; k++) {
      beat(s, 0.30 + 0.8 * k, { pr: 0.16, qrs: 0.09, p: { amp: 0.15, width: 0.10 },
        t: { amp: 0.30, on: 0.160, peak: 0.290, off: 0.380 } });
    }
    b = s.beats;
    return { s: s, view: 5.6,
      facts: facts(rateOf(s), "Regular", ms(b[0].qrs.on - b[0].p.on) + " ms", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: [
        span(b[2].p.on, b[2].qrs.on, "PR " + ms(b[2].qrs.on - b[2].p.on) + " ms", 0),
        span(b[2].qrs.on, b[2].qrs.off, "QRS " + ms(b[2].qrs.off - b[2].qrs.on) + " ms", 1),
        span(b[2].qrs.on, b[2].t.off, "QT " + ms(b[2].t.off - b[2].qrs.on) + " ms", 2),
        point(b[4].p.peak, "P", 0),
        point(b[4].t.peak, "T", 0)
      ] };
  };

  make.af = function () {
    var rr = [0.52, 0.76, 0.64, 0.44, 0.59, 0.85, 0.70, 0.49, 0.42, 0.66, 0.72, 0.46, 0.53, 0.62];
    var D = 8.4, s = new Strip(D), on = 0.20, i;
    for (i = 0; i < rr.length; i++) {
      beat(s, on, { kind: "atrial", qrs: 0.09, t: { amp: 0.20, on: 0.130, peak: 0.235, off: 0.315 } });
      on += rr[i];
    }
    /* f waves: wandering frequency and size, whole cycles per loop, about 350 to 490 a minute */
    var w = 2 * PI / D;
    /* the quiver is faded out under each QRS so the QRS edges stay readable */
    function underQRS(t) {
      var k = 0;
      s.beats.forEach(function (b) {
        var d = Math.max(b.qrs.on - t, t - b.qrs.off);          /* seconds outside the QRS */
        d = Math.min(d, Math.abs(d - D));
        if (d < 0.05) k = Math.max(k, d <= 0.01 ? 1 : (1 + Math.cos(PI * (d - 0.01) / 0.04)) / 2);
      });
      return k;
    }
    s.addPeriodic(function (t) {
      var phase = w * 58 * t + 0.8 * Math.sin(w * 5 * t) + 0.45 * Math.sin(w * 13 * t + 1.1);
      var amp = 0.052 + 0.007 * Math.sin(w * 11 * t + 0.4) + 0.004 * Math.sin(w * 3 * t + 2);
      return (1 - 0.75 * underQRS(t)) * (amp * (Math.sin(phase) + 0.15 * Math.sin(2 * phase + 0.9)) +
             0.006 * Math.sin(w * 67 * t + 2.2));
    });
    var b = s.beats;
    return { s: s, view: 5.6,
      facts: facts("About " + rateOf(s), "Irregularly irregular", "No P wave", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: [
        rrSpan(b[1], b[2], 0),
        rrSpan(b[2], b[3], 1),
        rrSpan(b[3], b[4], 0),
        rrSpan(b[4], b[5], 1),
        zone(b[5].t.off, b[6].qrs.on, "No P wave", 2)
      ] };
  };

  /* One flutter cycle: a sawtooth (long fall, short rise) smoothed, 0.25 mV top to bottom. */
  function flutterWave() {
    var N = 1000, fall = 0.68, sigma = 0.03, raw = [], out = [], i, j, lo = 1e9, hi = -1e9;
    for (i = 0; i < N; i++) {
      var u = i / N;
      /* slight curve on the way down, as in real teeth */
      raw[i] = u < fall ? 1 - Math.pow(u / fall, 1.15) : (u - fall) / (1 - fall);
    }
    var half = Math.round(3 * sigma * N), g = [], sum = 0;
    for (j = -half; j <= half; j++) { g.push(Math.exp(-0.5 * Math.pow(j / (sigma * N), 2))); sum += g[g.length - 1]; }
    for (i = 0; i < N; i++) {
      var v = 0;
      for (j = -half; j <= half; j++) v += g[j + half] * raw[(i + j + N) % N];
      out[i] = v / sum;
      lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]);
    }
    var trough = 0;
    for (i = 0; i < N; i++) { out[i] = (out[i] - lo) / (hi - lo) * 0.25 - 0.18; if (out[i] < out[trough]) trough = i; }
    return {
      trough: trough / N,
      at: function (u) {
        var x = (u - Math.floor(u)) * N, k = Math.floor(x), f = x - k;
        return out[k % N] * (1 - f) + out[(k + 1) % N] * f;
      }
    };
  }

  make.flutter = function () {
    var s = new Strip(8), k, F = 0.2, saw = flutterWave(), shift = 0.06;
    s.addPeriodic(function (t) { return saw.at((t - shift) / F); });
    var tooth = shift + saw.trough * F;            /* first trough in the loop */
    for (k = 0; k < 10; k++) {
      /* each QRS starts 75 ms after a tooth, so no tooth is hidden under it */
      beat(s, tooth + 0.075 + 0.8 * k, { kind: "atrial", qrs: 0.09,
        t: { amp: 0.07, on: 0.150, peak: 0.250, off: 0.340 } });
    }
    var b = s.beats, marks = [], i;
    for (i = 1; i <= 4; i++) marks.push(point(tooth + 0.8 * 1 + 0.2 * i, String(i), 0));
    marks.push(span(b[3].qrs.peak, b[4].qrs.peak, "4 waves : 1 QRS", 1));
    return { s: s, view: 5.6,
      facts: facts(rateOf(s), "Regular (4:1)", "No true PR", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: marks };
  };

  make.psvt = function () {
    var s = new Strip(8), k, RR = 1 / 3;
    for (k = 0; k < 24; k++) {
      var on = 0.10 + RR * k;
      var q = shaped(s, QRS_PSVT, on, 0.084);
      /* retrograde P: starts 70 ms after the QRS starts (RP under 80 ms), so it overlaps the end
         of the QRS and looks like an S wave */
      var p = wave(s, on + 0.070, on + 0.097, on + 0.127, -0.16);
      var t = wave(s, on + 0.165, on + 0.232, on + 0.285, 0.24);
      s.beats.push({ kind: "atrial", p: p, qrs: q, t: t });
    }
    var b = s.beats;
    return { s: s, view: 5,
      facts: facts(rateOf(s), "Regular", "Not seen", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: [
        rrSpan(b[2], b[3], 0),
        rrSpan(b[3], b[4], 1),
        span(b[7].qrs.on, b[7].p.on, "RP " + ms(b[7].p.on - b[7].qrs.on) + " ms", 1),
        point(b[7].p.peak, "Hidden P", 0),
        span(b[10].qrs.on, b[10].qrs.off, "QRS " + ms(b[10].qrs.off - b[10].qrs.on) + " ms", 1)
      ] };
  };

  make.mat = function () {
    /* [RR before this beat, P shape, PR] */
    var list = [
      [0.55, "usual", 0.16], [0.50, "tall", 0.16], [0.46, "inverted", 0.12], [0.62, "notched", 0.20],
      [0.47, "small", 0.13], [0.56, "usual", 0.17], [0.44, "inverted", 0.12], [0.58, "tall", 0.18],
      [0.49, "small", 0.14], [0.66, "notched", 0.19], [0.45, "tall", 0.13], [0.53, "usual", 0.15],
      [0.43, "small", 0.12], [0.60, "notched", 0.20], [0.48, "inverted", 0.14], [0.51, "tall", 0.17]
    ];
    var P = {
      usual: { amp: 0.14, width: 0.095 }, tall: { amp: 0.29, width: 0.09 },
      small: { amp: 0.065, width: 0.08 }, inverted: { amp: -0.15, width: 0.085 },
      notched: { width: 0.14 }
    };
    var D = 0, i;
    for (i = 0; i < list.length; i++) D += list[i][0];
    D = Math.round(D * FS) / FS;
    var s = new Strip(D), on = 0.25, shapes = [];
    for (i = 0; i < list.length; i++) {
      var name = list[i][1], pr = list[i][2], p;
      if (i) on += list[i][0];
      if (name === "notched") {
        var pk = shaped(s, P_NOTCHED, on - pr, P.notched.width);
        p = { on: pk.on, peak: pk.peak, off: pk.off };
      } else {
        p = wave(s, on - pr, on - pr + P[name].width / 2, on - pr + P[name].width, P[name].amp);
      }
      var b0 = beat(s, on, { kind: "atrial", qrs: 0.08, t: { amp: 0.22, on: 0.110, peak: 0.195, off: 0.265 } });
      b0.p = p;
      b0.shape = name;
      shapes.push(name);
    }
    var b = s.beats, marks = [], seen = {}, n = 0;
    for (i = 1; i < b.length && n < 4; i++) {
      if (shapes[i] === "usual" || seen[shapes[i]]) continue;
      seen[shapes[i]] = 1; n++;
      marks.push(point(b[i].p.peak, "P" + n, 0));
    }
    return { s: s, view: 5.6,
      facts: facts("About " + rateOf(s), "Irregular", "Varies", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: marks };
  };

  make.vt = function () {
    var s = new Strip(6), k, RR = 6 / 17;           /* 17 beats in 6 s = 170 a minute */
    for (k = 0; k < 17; k++) {
      var on = 0.08 + RR * k;
      var q = shaped(s, QRS_VT, on, 0.16);
      var t = wave(s, q.off + 0.002, on + 0.258, on + 0.350, -0.42);
      s.beats.push({ kind: "vt", p: null, qrs: q, t: t });
    }
    /* P waves marching on their own, 80 a minute, not linked to the QRS */
    for (k = 0; k < 8; k++) wave(s, 0.20 + 0.75 * k, 0.245 + 0.75 * k, 0.29 + 0.75 * k, 0.075);
    var b = s.beats;
    return { s: s, view: 5,
      facts: facts(rateOf(s), "Regular", "No link", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: [
        span(b[3].qrs.on, b[3].qrs.off, "QRS " + ms(b[3].qrs.off - b[3].qrs.on) + " ms", 0),
        rrSpan(b[6], b[7], 1),
        rrSpan(b[7], b[8], 2)
      ] };
  };

  make.torsades = function () {
    var D = 7.2, s = new Strip(D), k;
    var o = { pr: 0.16, qrs: 0.09, p: { amp: 0.14, width: 0.10 },
      t: { amp: 0.32, on: 0.270, peak: 0.440, off: 0.580 } };
    beat(s, 0.40, o);
    beat(s, 1.40, o);

    /* the run: starts on the second T wave, 220 a minute, twisting round the line */
    var start = 1.80, end = 5.95, F = 220 / 60, lead = 0.30, half = 1.20;
    function ramp(x) { return x <= 0 ? 0 : x >= 1 ? 1 : (1 - Math.cos(PI * x)) / 2; }
    function env(t) { return ramp((t - start) / 0.13) * ramp((end - t) / 0.40); }
    function axis(t) { return Math.sin(PI * (t - start) / half + 0.27 * PI); }   /* -1 down, +1 up */
    function phase(t) { return F * (t - start) - lead + 0.035 * Math.sin(2 * PI * (t - start) / 0.9); }
    function volts(t) {
      var c = 2 * PI * phase(t), a = axis(t);
      var peaked = (Math.cos(c) + 0.35 * Math.cos(2 * c) + 0.10 * Math.cos(3 * c)) / 1.45;
      var size = 1.35 + 0.12 * Math.sin(2 * PI * (t - start) / 1.7);
      return env(t) * size * (Math.sign(a) * Math.pow(Math.abs(a), 0.8) * peaked +
                              0.22 * (1 - a * a) * Math.sin(c) + 0.10 * a);
    }
    s.add(start, end, volts);

    /* one beat per cycle: its peak is the biggest deflection in that cycle */
    var n = 0, from = start;
    while (from < end - 0.2) {
      var to = from;
      while (to < end && Math.floor(phase(to) + 0.5) === Math.floor(phase(from) + 0.5)) to += 0.001;
      var peak = from, t;
      for (t = from; t < to; t += 0.001) if (Math.abs(volts(t)) > Math.abs(volts(peak))) peak = t;
      if (Math.abs(volts(peak)) > 0.15) {
        s.beats.push({ kind: n ? "tdp" : "pvc", p: null, qrs: { on: from, peak: peak, off: to }, t: null });
        n++;
      }
      from = to + 0.001;
    }

    /* first stretch of clearly upward and clearly downward complexes */
    var b = s.beats, run = b.slice(2);
    function stretch(sign, after) {
      var got = [], i;
      for (i = 0; i < run.length; i++) {
        var ok = run[i].qrs.on >= after && sign * volts(run[i].qrs.peak) > 0.7;
        if (ok) got.push(run[i]);
        else if (got.length) break;
      }
      return got;
    }
    var up = stretch(1, start), down = stretch(-1, up[up.length - 1].qrs.off);
    return { s: s, view: 6.5,
      facts: facts("About " + Math.round(F * 60), "Twisting run", "Sinus 160 ms", "Wide"),
      marks: [
        span(b[0].qrs.on, b[0].t.off, "Long QT", 0),
        point(run[0].qrs.peak, "Early beat", 1),
        zone(up[0].qrs.on, up[up.length - 1].qrs.off, "Points up", 2),
        zone(down[0].qrs.on, down[down.length - 1].qrs.off, "Points down", 2)
      ] };
  };

  make.bigeminy = function () {
    var s = new Strip(8), k;
    for (k = 0; k < 5; k++) {
      var on = 0.30 + 1.6 * k;
      beat(s, on, { pr: 0.16, qrs: 0.09, p: { amp: 0.15, width: 0.10 },
        t: { amp: 0.28, on: 0.150, peak: 0.270, off: 0.355 } });
      var q = shaped(s, QRS_PVC, on + 0.44, 0.155);
      var t = wave(s, q.off + 0.020, q.off + 0.190, q.off + 0.300, -0.50);
      s.beats.push({ kind: "pvc", p: null, qrs: q, t: t });
    }
    var b = s.beats;
    return { s: s, view: 5.6,
      facts: facts(rateOf(s), "In pairs", ms(b[0].qrs.on - b[0].p.on) + " ms",
        ms(b[0].qrs.off - b[0].qrs.on) + " / " + ms(b[1].qrs.off - b[1].qrs.on) + " ms"),
      marks: [
        point(b[0].qrs.peak, "Normal", 0),
        point(b[1].qrs.peak, "Ectopic", 1),
        point(b[2].qrs.peak, "Normal", 0),
        point(b[3].qrs.peak, "Ectopic", 1),
        span(b[3].qrs.peak, b[4].qrs.peak, "Pause", 2)
      ] };
  };

  /* 4:3 block. prs: PR of the three conducted P waves; the fourth P is blocked. */
  function blocked(prs, width, shape, tWave) {
    var s = new Strip(9), g, i, PP = 0.75;
    for (g = 0; g < 3; g++) {
      for (i = 0; i < 4; i++) {
        var pOn = 0.12 + PP * (4 * g + i);
        if (i < 3) {
          beat(s, pOn + prs[i], { pr: prs[i], qrs: width, shape: shape, p: { amp: 0.15, width: 0.10 }, t: tWave });
        } else {
          s.beats.push({ kind: "sinus", p: wave(s, pOn, pOn + 0.05, pOn + 0.10, 0.15), qrs: null, t: null });
        }
      }
    }
    return s;
  }
  function prOf(b) { return ms(b.qrs.on - b.p.on); }
  function blockMarks(s) {
    var b = s.beats, out = [], i;
    for (i = 0; i < 3; i++) out.push(span(b[i].p.on, b[i].qrs.on, "PR " + prOf(b[i]) + " ms", i % 2));
    out.push(zone(b[3].p.on - 0.04, b[3].p.on + 0.46, "Dropped QRS", 2));
    out.push(span(b[4].p.on, b[4].qrs.on, "PR " + prOf(b[4]) + " ms", 1));
    return out;
  }

  make.mobitz1 = function () {
    var s = blocked([0.18, 0.27, 0.32], 0.09, QRS_NARROW, { amp: 0.28, on: 0.150, peak: 0.270, off: 0.355 });
    var b = s.beats;
    return { s: s, view: 6,
      facts: facts(rateOf(s), "Grouped (4:3)", "Lengthens", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: blockMarks(s) };
  };

  make.mobitz2 = function () {
    var s = blocked([0.16, 0.16, 0.16], 0.13, QRS_MOBITZ2, { amp: -0.24, on: 0.190, peak: 0.310, off: 0.410 });
    var b = s.beats;
    return { s: s, view: 6,
      facts: facts(rateOf(s), "Dropped beats", "Fixed " + prOf(b[0]) + " ms", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: blockMarks(s) };
  };

  make.hyperk = function () {
    var s = new Strip(8), k, E = 0.13, P = 1.5;
    /* tented T: straight-ish hollow flanks and a small rounded tip, symmetrical */
    function tent(peak, halfBase, amp) {
      var top = Math.sqrt(1 + E * E);
      s.add(peak - halfBase, peak + halfBase, function (t) {
        var x = (t - peak) / halfBase;
        return Math.abs(x) >= 1 ? 0 : amp * Math.pow((top - Math.sqrt(x * x + E * E)) / (top - E), P);
      });
      /* visible (5%) ends */
      var r = top - (top - E) * Math.pow(0.05, 1 / P), w = halfBase * Math.sqrt(r * r - E * E);
      return { on: peak - w, peak: peak, off: peak + w };
    }
    for (k = 0; k < 10; k++) {
      var on = 0.32 + 0.8 * k;
      var b0 = beat(s, on, { pr: 0.20, qrs: 0.11, shape: QRS_HYPERK, p: { amp: 0.05, width: 0.11 } });
      b0.t = tent(on + 0.265, 0.115, 1.15);
    }
    var b = s.beats;
    return { s: s, view: 5.6,
      facts: facts(rateOf(s), "Regular", ms(b[0].qrs.on - b[0].p.on) + " ms", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: [
        point(b[2].t.peak, "Tall T", 0),
        point(b[3].p.peak, "Flat P", 1)
      ] };
  };

  make.hypok = function () {
    var s = new Strip(8), k;
    for (k = 0; k < 10; k++) {
      var on = 0.30 + 0.8 * k;
      var b0 = beat(s, on, { pr: 0.16, qrs: 0.09, p: { amp: 0.22, width: 0.10 } });
      /* sagging ST: leaves the line slowly after the QRS, deepest in the middle */
      wave(s, on + 0.110, on + 0.190, on + 0.270, -0.115);
      b0.t = wave(s, on + 0.258, on + 0.310, on + 0.362, 0.06);
      b0.u = wave(s, on + 0.375, on + 0.455, on + 0.555, 0.21);
    }
    var b = s.beats;
    return { s: s, view: 5.6,
      facts: facts(rateOf(s), "Regular", ms(b[0].qrs.on - b[0].p.on) + " ms", ms(b[0].qrs.off - b[0].qrs.on) + " ms"),
      marks: [
        zone(b[1].qrs.off, b[1].t.on, "ST sags", 2),
        point(b[2].t.peak, "Flat T", 0),
        point(b[2].u.peak, "U wave", 1),
        point(b[3].p.peak, "P", 0)
      ] };
  };

  /* ---------- public ---------- */

  var ids = ["normal", "af", "flutter", "psvt", "mat", "vt", "torsades", "bigeminy", "mobitz1", "mobitz2", "hyperk", "hypok"];
  var cache = {};

  function get(id) {
    if (cache[id]) return cache[id];
    if (ids.indexOf(id) < 0) throw new Error("Unknown ECG strip: " + id);
    var m = make[id](), s = m.s, n = s.n;
    var samples = new Float32Array(s.y);
    function at(t) {
      var x = t * FS % n;
      if (x < 0) x += n;
      var i = Math.floor(x), f = x - i;
      return samples[i % n] * (1 - f) + samples[(i + 1) % n] * f;
    }
    cache[id] = { id: id, fs: FS, duration: s.duration, view: m.view, samples: samples, at: at,
      beats: s.beats, facts: m.facts, marks: m.marks };
    return cache[id];
  }

  /* ---------- the clue on the beats that are on the screen ---------- */

  /* After this many seconds the same marks are true again. AF and MAT never repeat inside the
     loop, so their marks are made from the beats on the screen instead. */
  var REPEAT = { normal: 0.8, flutter: 0.8, psvt: 1 / 3, vt: 6 / 17, torsades: 7.2, bigeminy: 1.6,
    mobitz1: 3, mobitz2: 3, hyperk: 0.8, hypok: 0.8 };
  var EDGE = 0.05;

  function shiftWave(w, d) { return w && { on: w.on + d, peak: w.peak + d, off: w.off + d }; }

  /* Whole beats between two times on the endless clock. */
  function beatsBetween(e, a, b) {
    var out = [], k;
    for (k = Math.floor(a / e.duration) - 1; k <= Math.ceil(b / e.duration); k++) {
      e.beats.forEach(function (x) {
        var d = k * e.duration;
        var y = { shape: x.shape, p: shiftWave(x.p, d), qrs: shiftWave(x.qrs, d), t: shiftWave(x.t, d) };
        if (Math.min(y.p ? y.p.on : y.qrs.on, y.qrs.on) >= a && y.qrs.off <= b) out.push(y);
      });
    }
    return out.sort(function (x, y) { return x.qrs.on - y.qrs.on; });
  }

  function marksAF(list, keep) {
    var i, first = 0, best = null, out = [];
    while (first < list.length - 5 && list[first].qrs.on < keep[0]) first++;
    for (i = 0; i < 4; i++) out.push(rrSpan(list[first + i], list[first + i + 1], i % 2));
    for (i = 0; i < list.length - 1; i++) {
      if (i >= first && i < first + 4) continue;
      var gap = list[i + 1].qrs.on - list[i].t.off;
      if (!best || gap > best[1] - best[0]) best = [list[i].t.off, list[i + 1].qrs.on];
    }
    if (best) out.push(zone(best[0], best[1], "No P wave", 2));
    return out;
  }

  function marksMAT(list, keep) {
    var seen = {}, got = [];
    function inKeep(b) { return b.p.on >= keep[0] && b.qrs.off <= keep[1]; }
    list.filter(inKeep).concat(list.filter(function (b) { return !inKeep(b); })).forEach(function (b) {
      if (b.shape === "usual" || seen[b.shape]) return;
      seen[b.shape] = 1;
      got.push(b);
    });
    got.sort(function (a, b) { return a.p.peak - b.p.peak; });
    return got.map(function (b, i) { return point(b.p.peak, "P" + (i + 1), 0); });
  }

  /* The sweep shows two pieces: the new one, left of the pen, and the old one, right of it. The
     bigger piece stays where it is and the rhythm is carried on across the rest. Returns
     { start: time at the left edge, keep: [from, to] times that did not move, marks }. */
  function clueAt(id, clock, view) {
    var e = get(id), into = clock % view, base = clock - into, keep;
    if (clock === 0) keep = [0, view];           /* not started yet: a still picture from 0 */
    else if (into >= view / 2) keep = [base, clock];
    else { base -= view; keep = [base + into, base + view]; }
    if (id === "af" || id === "mat") {
      var list = beatsBetween(e, base + EDGE, base + view - EDGE);
      return { start: base, keep: keep, marks: (id === "af" ? marksAF : marksMAT)(list, keep) };
    }
    var lo = Infinity, hi = -Infinity, U = REPEAT[id], k, best = null;
    e.marks.forEach(function (m) { lo = Math.min(lo, m.t0); hi = Math.max(hi, m.t1); });
    for (k = Math.floor((base - hi) / U) - 1; k <= Math.ceil((base + view - lo) / U) + 1; k++) {
      var a = lo + k * U, b = hi + k * U;
      /* slide the picture only as far as it takes to fit every mark */
      var start = Math.min(a - EDGE, Math.max(b + EDGE - view, base));
      var slide = Math.abs(start - base);
      var over = Math.max(0, Math.min(b, keep[1]) - Math.max(a, keep[0]));
      if (!best || slide < best.slide - 1e-6 || (slide < best.slide + 1e-6 && over >= best.over)) {
        best = { slide: slide, over: over, start: start, d: k * U };
      }
    }
    return { start: best.start, keep: keep, marks: e.marks.map(function (m) {
      return { t0: m.t0 + best.d, t1: m.t1 + best.d, label: m.label, lane: m.lane, kind: m.kind };
    }) };
  }

  var api = { ids: ids, get: get, clueAt: clueAt };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ECG_ENGINE = api;
})(typeof window !== "undefined" ? window : globalThis);
/* Page, cards and strip drawing for the ECG Atlas. */
(function () {
  "use strict";
  var content = window.ECG_CONTENT;
  var engine = window.ECG_ENGINE;
  var FONT = '600 12px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  var HEAD = 18;   // room for "II" and "25 mm/s"
  var ROW = 23;    // one row of mark labels
  var GAP = 4;     // least space between two labels
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var dark = window.matchMedia("(prefers-color-scheme: dark)");
  var cards = [];
  var raf = 0, last = null, colours = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function plural(n) { return n + (n === 1 ? " question" : " questions"); }

  function collapse(list) {
    var order = [], n = {};
    list.forEach(function (y) {
      if (!n[y]) { order.push(y); n[y] = 0; }
      n[y] += 1;
    });
    return order.map(function (y) { return n[y] > 1 ? y + " \u00d7" + n[y] : y; });
  }

  function lead(p, label, text) {
    p.appendChild(el("strong", "", label));
    p.appendChild(document.createTextNode(" " + text));
    return p;
  }

  function buildJump() {
    var nav = document.getElementById("jump");
    content.groups.forEach(function (g) {
      var box = el("div", "jump-group");
      box.appendChild(el("h2", "", g.name));
      var ul = el("ul", "chips");
      g.ids.forEach(function (id) {
        var li = el("li");
        var a = el("a", "chip", content.items[id].short);
        a.href = "#strip-" + id;
        // scroll by hand: a plain "#" link can reload the page inside some frames
        a.addEventListener("click", function (e) {
          e.preventDefault();
          var t = document.getElementById("strip-" + id);
          t.scrollIntoView();
          t.focus({ preventScroll: true });
        });
        li.appendChild(a);
        ul.appendChild(li);
      });
      box.appendChild(ul);
      nav.appendChild(box);
    });
  }

  function buildCard(id) {
    var item = content.items[id];
    var strip = engine.get(id);
    var root = el("section", "card");
    root.id = "strip-" + id;
    root.tabIndex = -1;
    root.appendChild(el("h2", "", item.title));

    var canvas = el("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", item.title + ". " + item.spot);
    root.appendChild(canvas);

    var controls = el("div", "controls");
    function button(text, cls) {
      var b = el("button", cls, text);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      controls.appendChild(b);
      return b;
    }
    var pause = button("Pause", "pause-btn");
    var slow = button("Slow", "slow-btn");
    var clue = button("Show the clue", "clue-btn");
    root.appendChild(controls);

    var facts = el("dl", "facts");
    [["Rate", "rate"], ["Rhythm", "rhythm"], ["PR", "pr"], ["QRS", "qrs"]].forEach(function (f) {
      var d = el("div");
      d.appendChild(el("dt", "", f[0]));
      d.appendChild(el("dd", "", String(strip.facts[f[1]])));
      facts.appendChild(d);
    });
    root.appendChild(facts);

    root.appendChild(lead(el("p", "spot"), "How to spot it", item.spot));
    if (item.caution) root.appendChild(lead(el("p", "caution"), "Caution", item.caution));

    var more = el("div", "clue");
    more.hidden = true;
    more.appendChild(el("p", "", item.clue));
    if (item.trap) more.appendChild(lead(el("p", "trap"), "Watch out", item.trap));
    root.appendChild(more);

    if (item.asked) {
      var exam = el("div", "exam");
      exam.appendChild(el("h3", "", "On the exam"));
      exam.appendChild(el("p", "", plural(item.asked.count) + " on " + item.asked.label));
      var ul = el("ul", "chips");
      collapse(item.asked.list).forEach(function (y) {
        var li = el("li");
        li.appendChild(el("span", "chip", y));
        ul.appendChild(li);
      });
      exam.appendChild(ul);
      root.appendChild(exam);
    }
    if (item.map) {
      var m = el("p", "maptopic");
      var dot = el("span", "dot dot--" + item.map.tier);
      dot.setAttribute("aria-hidden", "true");
      m.appendChild(dot);
      m.appendChild(document.createTextNode("Medicine map topic: " + item.map.name + ". "
        + item.map.tier.charAt(0).toUpperCase() + item.map.tier.slice(1) + " dot: " + content.tiers[item.map.tier] + "."));
      root.appendChild(m);
    }

    var min = Infinity, max = -Infinity;
    for (var i = 0; i < strip.samples.length; i++) {
      var v = strip.samples[i];
      if (v < min) min = v;
      if (v > max) max = v;
    }

    var card = {
      id: id, strip: strip, root: root, canvas: canvas, ctx: canvas.getContext("2d"),
      pauseBtn: pause, slowBtn: slow, clueBtn: clue, more: more,
      min: min, max: max,
      clock: 0, paused: reduce.matches, still: reduce.matches, slow: false, clue: false,
      visible: false, grid: null, geo: null, shown: null
    };

    pause.addEventListener("click", function () {
      if (card.clue) { setClue(card, false); card.paused = false; }
      else card.paused = !card.paused;
      if (!card.paused && card.still) {
        // start the sweep over the picture that is already on screen
        card.still = false;
        card.clock = card.geo.seconds;
      }
      refresh(card);
    });
    slow.addEventListener("click", function () {
      card.slow = !card.slow;
      slow.setAttribute("aria-pressed", String(card.slow));
    });
    clue.addEventListener("click", function () {
      setClue(card, !card.clue);
      refresh(card);
    });
    syncPause(card);
    return card;
  }

  function setClue(card, on) {
    card.clue = on;
    if (on) aim(card);
    card.more.hidden = !on;
    card.clueBtn.setAttribute("aria-pressed", String(on));
    card.clueBtn.textContent = on ? "Hide the clue" : "Show the clue";
  }

  function syncPause(card) {
    var frozen = card.paused || card.clue;
    card.pauseBtn.textContent = frozen ? "Play" : "Pause";
    card.pauseBtn.setAttribute("aria-pressed", String(frozen));
  }

  function refresh(card) {
    syncPause(card);
    draw(card);
    wake();
  }

  /* ---------- geometry ---------- */

  function value(card, t) {
    var d = card.strip.duration;
    return card.strip.at(((t % d) + d) % d);
  }

  // highest or lowest point of the trace close to a time, so arrows stop short of it
  function near(card, t, pxs, pick) {
    var v = value(card, t);
    for (var dx = -2; dx <= 2; dx++) v = pick(v, value(card, t + dx / pxs));
    return v;
  }

  // Mark the beats that are on the screen when the clue is tapped.
  function aim(card) {
    var g = card.geo;
    if (!g) return;
    card.shown = engine.clueAt(card.id, card.clock, g.seconds);
    g.marks = placeMarks(card, g.W, g.pxs, card.shown);
    if (rowsOf(g.marks, "up") > g.up || rowsOf(g.marks, "down") > g.down) layout(card);
  }

  function rowsOf(marks, side) {
    return marks.reduce(function (n, p) { return p.side === side ? Math.max(n, p.row + 1) : n; }, 0);
  }

  // Put every label in a row clear of the trace, the edges and the other labels.
  function placeMarks(card, W, pxs, shown) {
    var ctx = card.ctx;
    ctx.font = FONT;
    var rows = { up: [], down: [] };
    var marks = shown.marks.slice().sort(function (a, b) {
      return (a.lane - b.lane) || (a.t0 - b.t0);
    });
    return marks.map(function (m) {
      var x0 = (m.t0 - shown.start) * pxs, x1 = (m.t1 - shown.start) * pxs;
      var w = Math.ceil(ctx.measureText(m.label).width);
      var mid = m.kind === "point" ? x0 : (x0 + x1) / 2;
      var side = m.kind === "point" && value(card, m.t0) < -0.05 ? "down" : "up";
      var list = rows[side];
      var reach = m.kind === "point" ? w / 2 : Math.max(w / 2, (x1 - x0) / 2);
      function clamp(x) { return Math.max(3, Math.min(W - 3 - w, x)); }
      for (var r = 0; ; r++) {
        var row = list[r] || (list[r] = []);
        for (var s = 0; s <= reach; s++) {
          var tries = s ? [mid - w / 2 - s, mid - w / 2 + s] : [mid - w / 2];
          for (var k = 0; k < tries.length; k++) {
            var L = clamp(tries[k]), R = L + w;
            var clash = row.some(function (o) {
              if (L < o.R + GAP && R + GAP > o.L) return true;
              // nor may one bracket run into another, or under another mark's label
              if (o.kind === "span" && L < o.x1 - 2 && R > o.x0 + 2) return true;
              if (m.kind !== "span") return false;
              if (x0 < o.R - 2 && x1 > o.L + 2) return true;
              return o.kind === "span" && Math.min(x1, o.x1) - Math.max(x0, o.x0) > 1;
            });
            if (!clash) {
              var placed = { kind: m.kind, label: m.label, t0: m.t0, t1: m.t1, x0: x0, x1: x1, L: L, R: R, row: r, side: side };
              row.push(placed);
              return placed;
            }
          }
        }
      }
    });
  }

  function layout(card) {
    var W = card.canvas.clientWidth;
    if (!W) return;
    var strip = card.strip;
    var seconds = window.innerWidth < 600 ? strip.view : Math.max(strip.view, Math.min(8, strip.duration));
    var mm = W / (25 * seconds);
    var pxs = W / seconds;
    var pxmv = 10 * mm;
    // leave room for the labels wherever the strip is stopped, so the page never jumps
    var up = 0, down = 0, marks = [];
    function room(shown) {
      var placed = placeMarks(card, W, pxs, shown);
      up = Math.max(up, rowsOf(placed, "up"));
      down = Math.max(down, rowsOf(placed, "down"));
      return placed;
    }
    for (var c = 0; c < 24; c++) room(engine.clueAt(card.id, c * 0.37 * seconds, seconds));
    if (card.clue) {
      card.shown = engine.clueAt(card.id, card.clock, seconds);
      marks = room(card.shown);
    }
    var traceH = (card.max - card.min) * pxmv;
    var pad = 7;
    var H = HEAD + up * ROW + pad + traceH + pad + down * ROW + 5;
    var extra = Math.max(0, 120 - H);
    H = Math.ceil(H + extra);
    var top = HEAD + up * ROW + pad + extra / 2;   // y of the highest sample
    var dpr = window.devicePixelRatio || 1;
    card.canvas.style.height = H + "px";
    card.canvas.width = Math.round(W * dpr);
    card.canvas.height = Math.round(H * dpr);
    card.geo = {
      W: W, H: H, dpr: dpr, seconds: seconds, mm: mm, pxs: pxs, pxmv: pxmv,
      zero: top + card.max * pxmv, top: top - pad, bottom: top + traceH + pad, marks: marks, up: up, down: down
    };
    card.grid = paper(card.geo);
  }

  function paper(g) {
    var c = document.createElement("canvas");
    c.width = Math.round(g.W * g.dpr);
    c.height = Math.round(g.H * g.dpr);
    var x = c.getContext("2d");
    x.scale(g.dpr, g.dpr);
    x.fillStyle = colours.paper;
    x.fillRect(0, 0, g.W, g.H);
    function lines(every, colour) {
      x.beginPath();
      var step = g.mm * every, i, p;
      for (i = 0; i * step <= g.W; i++) { p = i * step; x.moveTo(p, 0); x.lineTo(p, g.H); }
      var start = g.zero % step;   // a line falls on the baseline
      for (i = 0; start + i * step <= g.H; i++) { p = start + i * step; x.moveTo(0, p); x.lineTo(g.W, p); }
      x.strokeStyle = colour;
      x.lineWidth = every === 1 ? 0.5 : 0.8;
      x.stroke();
    }
    lines(1, colours.small);
    lines(5, colours.big);
    return c;
  }

  /* ---------- drawing ---------- */

  function trace(card, from, to, start) {
    // draws x from..to, where x = 0 is at time `start`
    var g = card.geo, ctx = card.ctx;
    if (to - from <= 0.5) return;
    var dt = 1 / card.strip.fs;
    var t = from / g.pxs, end = to / g.pxs;
    ctx.beginPath();
    ctx.moveTo(from, g.zero - value(card, start + t) * g.pxmv);
    for (t += dt; t < end; t += dt) ctx.lineTo(t * g.pxs, g.zero - value(card, start + t) * g.pxmv);
    ctx.lineTo(to, g.zero - value(card, start + end) * g.pxmv);
    ctx.stroke();
  }

  function zones(card) {
    var g = card.geo, ctx = card.ctx;
    g.marks.forEach(function (p) {
      if (p.kind !== "zone") return;
      var y = g.top - (p.row + 1) * ROW + 15;
      ctx.fillStyle = colours.zone;
      ctx.fillRect(p.x0, y, p.x1 - p.x0, g.bottom - y);
      ctx.strokeStyle = colours.accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x0 + 0.5, y + 0.5, Math.max(0, p.x1 - p.x0 - 1), g.bottom - y - 1);
    });
  }

  // a vertical line that breaks wherever it would run through a label
  function vline(card, x, from, to, dash) {
    var g = card.geo, ctx = card.ctx;
    var a = Math.min(from, to), b = Math.max(from, to);
    var cuts = g.marks.map(function (p) {
      if (x < p.L - 2 || x > p.R + 2) return null;
      var y = p.side === "up" ? g.top - (p.row + 1) * ROW : g.bottom + p.row * ROW;
      return [y, y + 15];
    }).filter(Boolean).sort(function (c, d) { return c[0] - d[0]; });
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    cuts.forEach(function (c) {
      if (c[1] <= a || c[0] >= b) return;
      if (c[0] > a) { ctx.moveTo(x, a); ctx.lineTo(x, c[0]); }
      a = c[1];
    });
    if (b > a) { ctx.moveTo(x, a); ctx.lineTo(x, b); }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function head(ctx, x, y, dir) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3.5, y - 5 * dir);
    ctx.lineTo(x + 3.5, y - 5 * dir);
    ctx.closePath();
    ctx.fill();
  }

  function overlay(card) {
    var g = card.geo, ctx = card.ctx;
    ctx.strokeStyle = colours.accent;
    ctx.fillStyle = colours.accent;
    ctx.lineWidth = 1.3;
    g.marks.forEach(function (p) {
      var rowTop = p.side === "up" ? g.top - (p.row + 1) * ROW : g.bottom + p.row * ROW;
      if (p.kind === "span") {
        var y = rowTop + 17;
        ctx.beginPath();
        ctx.moveTo(p.x0 + 0.5, y + 4);
        ctx.lineTo(p.x0 + 0.5, y);
        ctx.lineTo(p.x1 - 0.5, y);
        ctx.lineTo(p.x1 - 0.5, y + 4);
        ctx.stroke();
        [[p.t0, p.x0 + 0.5], [p.t1, p.x1 - 0.5]].forEach(function (e) {
          var stop = g.zero - near(card, e[0], g.pxs, Math.max) * g.pxmv - 2;
          if (stop > y + 4) vline(card, e[1], y + 4, stop, [2, 3]);
        });
      } else if (p.kind === "point") {
        var up = p.side === "up";
        var v = near(card, p.t0, g.pxs, up ? Math.max : Math.min);
        var tip = g.zero - v * g.pxmv + (up ? -3 : 3);
        var x = Math.max(4, Math.min(g.W - 4, p.x0));
        vline(card, x, up ? rowTop + 15 : rowTop, up ? tip - 3 : tip + 3);
        head(ctx, x, tip, up ? 1 : -1);
      }
    });
    ctx.font = FONT;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.lineJoin = "round";
    g.marks.forEach(function (p) {
      var rowTop = p.side === "up" ? g.top - (p.row + 1) * ROW : g.bottom + p.row * ROW;
      ctx.strokeStyle = colours.paper;
      ctx.lineWidth = 3;
      ctx.strokeText(p.label, p.L, rowTop + 8);
      ctx.fillStyle = colours.accent;
      ctx.fillText(p.label, p.L, rowTop + 8);
    });
  }

  function draw(card) {
    if (!card.visible || !card.geo) return;
    var g = card.geo, ctx = card.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(card.grid, 0, 0);
    ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    if (card.clue) zones(card);
    ctx.strokeStyle = colours.trace;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (card.clue || card.still) {
      trace(card, 0, g.W, card.clue ? card.shown.start : 0);
    } else {
      var into = card.clock % g.seconds;
      var startNow = card.clock - into;
      var pen = into * g.pxs;
      var gap = 14;
      trace(card, 0, pen, startNow);
      trace(card, pen + gap, g.W, startNow - g.seconds);
      if (pen + gap > g.W) {   // the gap carries on at the left edge
        ctx.drawImage(card.grid, 0, 0, (pen + gap - g.W) * g.dpr, card.grid.height, 0, 0, pen + gap - g.W, g.H);
      }
      ctx.beginPath();
      ctx.arc(pen, g.zero - value(card, card.clock) * g.pxmv, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = colours.trace;
      ctx.fill();
    }
    if (card.clue) overlay(card);
    ctx.font = FONT;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3;
    ctx.strokeStyle = colours.paper;
    ctx.fillStyle = colours.muted;
    [["II", 5, "left"], ["25 mm/s", g.W - 5, "right"]].forEach(function (l) {
      ctx.textAlign = l[2];
      ctx.strokeText(l[0], l[1], 10);
      ctx.fillText(l[0], l[1], 10);
    });
  }

  /* ---------- one loop for the page ---------- */

  function moving(c) { return c.visible && !c.paused && !c.clue; }

  function tick(now) {
    raf = 0;
    var dt = last === null ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    var any = false;
    cards.forEach(function (c) {
      if (!moving(c)) return;
      any = true;
      c.clock += dt * (c.slow ? 0.4 : 1);
      draw(c);
    });
    if (any) wake();
    else last = null;
  }

  function wake() {
    if (!raf && !document.hidden && cards.some(moving)) raf = window.requestAnimationFrame(tick);
  }

  function readColours() {
    var s = window.getComputedStyle(document.documentElement);
    function v(n) { return s.getPropertyValue(n).trim(); }
    colours = {
      paper: v("--paper"), small: v("--grid-small"), big: v("--grid-big"), trace: v("--trace"),
      accent: v("--accent-ink"), zone: v("--zone"), muted: v("--muted")
    };
  }

  function redrawAll() {
    readColours();
    cards.forEach(function (c) { layout(c); draw(c); });
    wake();
  }

  function listen(query, fn) {
    if (query.addEventListener) query.addEventListener("change", fn);
    else query.addListener(fn);
  }

  function start() {
    buildJump();
    var box = document.getElementById("cards");
    content.groups.forEach(function (g) {
      g.ids.forEach(function (id) {
        var c = buildCard(id);
        cards.push(c);
        box.appendChild(c.root);
      });
    });
    readColours();
    cards.forEach(layout);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        cards.forEach(function (c) {
          if (c.canvas !== e.target) return;
          c.visible = e.isIntersecting;
          draw(c);
        });
      });
      wake();
    });
    cards.forEach(function (c) { io.observe(c.canvas); });

    var pending = 0, width = window.innerWidth, ratio = window.devicePixelRatio;
    window.addEventListener("resize", function () {
      if (pending) return;
      pending = window.requestAnimationFrame(function () {
        pending = 0;
        // phones fire resize when the address bar moves; only width or zoom matter
        if (window.innerWidth === width && window.devicePixelRatio === ratio) return;
        width = window.innerWidth;
        ratio = window.devicePixelRatio;
        redrawAll();
      });
    });
    listen(dark, redrawAll);
    listen(reduce, function () {
      if (!reduce.matches) return;
      cards.forEach(function (c) { c.paused = true; c.still = true; syncPause(c); draw(c); });
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        window.cancelAnimationFrame(raf);
        raf = 0;
        last = null;
      } else wake();
    });
  }

  start();
})();
