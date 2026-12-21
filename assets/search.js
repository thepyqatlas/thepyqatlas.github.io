/* PYQ Atlas finder: runs on /search/ only (spec 4.9 and Section 7). */
(function () {
  "use strict";
  var doc = document;
  var input = doc.getElementById("q");
  var statusEl = doc.getElementById("finder-status");
  var resultsEl = doc.getElementById("results");
  if (!input || !statusEl || !resultsEl) { return; }
  var startEl = doc.getElementById("finder-start");
  var browseEl = doc.getElementById("finder-browse");
  var LQ = "\u201c", RQ = "\u201d", ELL = "\u2026", SEP = " \u203a ";
  var T_LOAD = "Loading the search index " + ELL;
  var T_ERR = "Could not load the search index. Check your connection and reload.";
  var LABELS = ["Answer: ", "Fact: ", "Fact: ", "Fact: ", "Trap: "];
  var NOTE_PTS = [3, 2, 2, 2, 2];
  var TIER_PTS = { red: 3, orange: 2, yellow: 1 };
  var HEADS = ["Diseases and subjects", "Topics", "On the subject maps"];
  var MARKS = /[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]/g;

  var entries = null;   // the cleaned index, once the names file is in
  var byId = {}, notesData = null;
  var failed = false, slow = false;
  var notesState = 0;   // 0 not asked, 1 loading, 2 in, 3 failed
  var timer = 0;

  // Clean-up of spec 7.4: lower case, no accents, only a-z 0-9, single spaces.
  function clean(s) {
    return String(s || "").toLowerCase().normalize("NFKD").replace(MARKS, "")
      .replace(/[^a-z0-9]+/g, " ").trim();
  }

  // Same clean-up, keeping for each cleaned character its place in the original.
  function cleanMap(s) {
    var t = "", st = [], en = [], gap = true, i, k, c, ch;
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i).toLowerCase().normalize("NFKD").replace(MARKS, "");
      if (!c && st.length) { en[en.length - 1] = i + 1; }
      for (k = 0; k < c.length; k++) {
        ch = c.charAt(k);
        if (/[a-z0-9]/.test(ch)) { gap = false; }
        else if (gap) { continue; }
        else { gap = true; ch = " "; }
        t += ch; st.push(i); en.push(i + 1);
      }
    }
    if (gap && t) { t = t.slice(0, -1); }
    return t === clean(s) ? { t: t, st: st, en: en } : null;
  }

  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function plural(n, w) { return num(n) + " " + w + (n === 1 ? "" : "s"); }
  function pad(s) { return " " + clean(s); }
  function show(el, on) { if (el) { el.hidden = !on; } }
  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) { e.className = cls; }
    if (text) { e.textContent = text; }
    return e;
  }

  // 2 = found at the start of a word, 1 = found elsewhere, 0 = not found.
  function hit(padded, w) {
    if (padded.indexOf(" " + w) >= 0) { return 2; }
    return padded.indexOf(w) >= 0 ? 1 : 0;
  }

  function build(data) {
    var list = [], ds = data.diseases || [], ss = data.subjects || [];
    function add(grp, x, url, meta, others, j, covers) {
      var e = { grp: grp, n: x.n, u: url, meta: meta, r: x.r || "", c: x.c || x.t || 0,
        cn: pad(x.n), co: others.map(pad), cj: pad(j), k: covers || "", nt: null };
      list.push(e);
      return e;
    }
    function counts(x) {
      return plural(x.t || 0, "topic") + " \u00b7 " + plural(x.q || 0, "question");
    }
    ds.forEach(function (x) { add(0, x, x.u, counts(x), [], ""); });
    ss.forEach(function (x) { add(0, x, x.u, counts(x), [], ""); });
    data.topics.forEach(function (x) {
      var d = ds[x.d] || {};
      var e = add(1, x, d.u + String(x.i).toLowerCase() + "/",
        [d.n, x.h].filter(Boolean).join(SEP),
        [x.s, x.h, d.n, x.i, clean(x.i).replace(/ /g, "")], x.j);
      byId[x.i] = e;
    });
    (data.maptopics || []).forEach(function (x) {
      var s = ss[x.d] || {};
      add(2, x, s.u + "#" + String(x.i).toLowerCase(),
        [s.n, x.p, x.g].filter(Boolean).join(SEP), [x.k, x.g, x.p], x.j, x.k);
    });
    return list;
  }

  // Notes may come in before the names: they wait in notesData until both are here.
  function addNotes() {
    var all = (notesData && notesData.notes) || {};
    if (!entries) { return; }
    Object.keys(all).forEach(function (id) {
      var e = byId[id], arr = all[id];
      if (e && arr && arr.map) {
        e.no = arr;
        e.nt = arr.map(pad);
      }
    });
  }

  function getJson(p) {
    return p.then(function (r) {
      if (!r.ok) { throw new Error("HTTP " + r.status); }
      return r.json();
    });
  }

  function needNotes() {
    if (notesState) { return; }
    notesState = 1;
    getJson(fetch("/assets/search-notes.json")).then(function (data) {
      notesData = data;
      addNotes();
      notesState = 2;
    }).catch(function () { notesState = 3; }).then(function () {
      if (entries) { run(); }
    });
  }

  // Score one entry (spec 7.4). Returns null when a word is not found anywhere.
  function score(e, words, phrase) {
    var total = 0, note = -1, nw = "", i, j, w, best, h, inMain, f;
    for (i = 0; i < words.length; i++) {
      w = words[i];
      h = hit(e.cn, w);
      best = h ? (h === 2 ? 12 : 6) : 0;
      for (j = 0; j < e.co.length; j++) {
        h = hit(e.co[j], w);
        if (h) { best = Math.max(best, h === 2 ? 8 : 4); }
      }
      if (e.cj.indexOf(w) >= 0) { best = Math.max(best, 2); }
      inMain = best > 0;
      f = -1;
      if (e.nt) {
        for (j = 0; j < e.nt.length; j++) {
          if (e.nt[j].indexOf(w) >= 0) {
            best = Math.max(best, NOTE_PTS[j]);
            if (f < 0) { f = j; }
          }
        }
      }
      if (!best) { return null; }
      if (!inMain && note < 0) { note = f; nw = w; }
      total += best;
    }
    if (e.cn.indexOf(phrase) >= 0) { total += 15; }
    total += TIER_PTS[e.r] || 0;
    if (e.grp === 0) { total += 20; }
    return { e: e, s: total, note: note, w: nw };
  }

  function order(a, b) {
    if (a.s !== b.s) { return b.s - a.s; }
    if (a.e.c !== b.e.c) { return b.e.c - a.e.c; }
    var x = a.e.cn, y = b.e.cn;
    if (x === y) { x = a.e.n; y = b.e.n; }
    return x < y ? -1 : (x > y ? 1 : 0);
  }

  // Text with <mark> around every place a word is found; plain text if mapping fails.
  function marked(parent, text, words) {
    var m = cleanMap(text), ranges = [], i, w, at, out = [], last = 0, a, b;
    if (m) {
      for (i = 0; i < words.length; i++) {
        w = words[i];
        at = m.t.indexOf(w);
        while (at >= 0) {
          ranges.push([m.st[at], m.en[at + w.length - 1]]);
          at = m.t.indexOf(w, at + 1);
        }
      }
      ranges.sort(function (p, q) { return p[0] - q[0]; });
      ranges.forEach(function (r) {
        var top = out[out.length - 1];
        if (top && r[0] <= top[1]) { top[1] = Math.max(top[1], r[1]); }
        else { out.push([r[0], r[1]]); }
      });
    }
    for (i = 0; i < out.length; i++) {
      a = out[i][0]; b = out[i][1];
      if (a > last) { parent.appendChild(doc.createTextNode(text.slice(last, a))); }
      parent.appendChild(el("mark", "", text.slice(a, b)));
      last = b;
    }
    if (last < text.length) { parent.appendChild(doc.createTextNode(text.slice(last))); }
  }

  // Up to 120 characters around the first hit of w, cut at whole words.
  function excerpt(text, w) {
    var m = cleanMap(text), at = 0, s, end, sp;
    if (text.length <= 120) { return text; }
    if (m && m.t.indexOf(w) >= 0) { at = m.st[m.t.indexOf(w)]; }
    s = Math.max(0, Math.min(at - 40, text.length - 120));
    end = s + 120;
    if (s > 0 && text.charAt(s - 1) !== " ") {
      sp = text.indexOf(" ", s) + 1;
      if (sp && sp <= at) { s = sp; }
    }
    if (end < text.length) {
      sp = text.lastIndexOf(" ", end);
      if (sp > at) { end = sp; }
    } else { end = text.length; }
    return (s > 0 ? ELL : "") + text.slice(s, end).trim() + (end < text.length ? ELL : "");
  }

  function item(r, words) {
    var e = r.e, li = el("li"), a = el("a", "result"), top = el("span", "result-top");
    var nameEl = el("span", "result-name"), b, line, txt;
    a.href = e.u;
    if (e.grp) {
      b = el("span", "badge badge--" + e.r);
      b.appendChild(el("span", "", "\u00d7" + num(e.c))).setAttribute("aria-hidden", "true");
      b.appendChild(el("span", "vh", "asked " +
        (e.c === 1 ? "once" : e.c === 2 ? "twice" : num(e.c) + " times") + ", "));
      top.appendChild(b);
    }
    marked(nameEl, e.n, words);
    top.appendChild(nameEl);
    a.appendChild(top);
    line = a.appendChild(el("span", "result-meta"));
    marked(line, e.meta, e.grp ? words : []);
    if (e.grp === 1 && r.note >= 0) {
      txt = excerpt(e.no[r.note], r.w);
      line = el("span", "result-note", LABELS[r.note]);
      marked(line, txt, words);
      a.appendChild(line);
    } else if (e.grp === 2 && e.k && words.some(function (w) {
      return e.co[0].indexOf(w) >= 0;
    })) {
      line = el("span", "result-note");
      marked(line, e.k, words);
      a.appendChild(line);
    }
    li.appendChild(a);
    return li;
  }

  function group(list, g, words) {
    var sec = el("section", "results-group"), ul = el("ul", "result-list"), more;
    var cap = Math.min(list.length, 200);
    function fill(from, to) {
      for (var i = from; i < to; i++) { ul.appendChild(item(list[i], words)); }
    }
    sec.appendChild(el("h2", "", HEADS[g] + " (" + num(list.length) + ")"));
    ul.setAttribute("role", "list");
    sec.appendChild(ul);
    fill(0, Math.min(cap, 20));
    if (cap > 20) {
      more = el("button", "btn btn--secondary results-more", "Show all " + num(cap));
      more.type = "button";
      more.addEventListener("click", function () {
        fill(20, cap);
        sec.removeChild(more);
        var link = ul.children[20] && ul.children[20].querySelector("a");
        if (link) { link.focus(); }
      });
      sec.appendChild(more);
    }
    return sec;
  }

  function say(text) {
    if (statusEl.textContent !== text) { statusEl.textContent = text; }
  }

  function run() {
    var raw = input.value.replace(/\s+/g, " ").trim();
    var words = clean(raw).split(" ").filter(Boolean).slice(0, 6);
    var empty = words.join("").length < 2, groups = [[], [], []], total = 0, i, r;
    clearTimeout(timer);
    try {
      history.replaceState(history.state, "",
        raw ? "/search/?q=" + encodeURIComponent(raw) : "/search/");
    } catch (err) { /* address not changeable here: ignore */ }
    while (resultsEl.firstChild) { resultsEl.removeChild(resultsEl.firstChild); }
    show(startEl, empty && !failed);
    if (failed) { say(T_ERR); show(browseEl, true); return; }
    if (raw.length >= 2) { needNotes(); }
    if (empty || !entries) {
      say(entries || !slow ? "" : T_LOAD);
      show(browseEl, empty);
      return;
    }
    for (i = 0; i < entries.length; i++) {
      r = score(entries[i], words, words.join(" "));
      if (r) { groups[r.e.grp].push(r); total++; }
    }
    if (!total) {
      if (notesState === 1) { say(T_LOAD); show(browseEl, false); return; }
      say("No results for " + LQ + raw + RQ + ". Check the spelling or try a shorter word.");
      show(browseEl, true);
      return;
    }
    say(plural(total, "result") + " for " + LQ + raw + RQ);
    show(browseEl, false);
    for (i = 0; i < 3; i++) {
      if (groups[i].length) {
        groups[i].sort(order);
        resultsEl.appendChild(group(groups[i], i, words));
      }
    }
  }

  function later() {
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  }

  input.addEventListener("input", later);
  if (input.form) {
    input.form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      input.blur();
      run();
    });
  }
  if (startEl) {
    Array.prototype.forEach.call(startEl.querySelectorAll("[data-q]"), function (b) {
      b.addEventListener("click", function () {
        input.value = b.getAttribute("data-q");
        run();
      });
    });
  }

  var given = "";
  try { given = new URLSearchParams(location.search).get("q") || ""; } catch (err) { given = ""; }
  if (given) { input.value = given; needNotes(); }
  input.focus();
  setTimeout(function () { slow = true; if (!entries && !failed) { run(); } }, 300);
  getJson(fetch("/assets/search-names.json")).then(function (data) {
    entries = build(data);
    addNotes();
  }).catch(function () { failed = true; }).then(run);
  run();
}());
