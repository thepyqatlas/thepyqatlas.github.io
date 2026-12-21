(function () {
  "use strict";
  // Upgrades every .tryit block into a tap-an-option question. Each block keeps its own state.

  // Safari on iPhone shows the pressed look of the CSS only when a touch listener exists.
  document.addEventListener("touchstart", function () {}, { passive: true });

  // Move focus without moving the page. Safari 14 ignores preventScroll, so put the page back.
  function focusQuiet(el) {
    const x = window.pageXOffset;
    const y = window.pageYOffset;
    el.focus({ preventScroll: true });
    if (window.pageXOffset !== x || window.pageYOffset !== y) window.scrollTo(x, y);
  }

  function setup(sec, n) {
    const right = sec.getAttribute("data-correct");
    const items = Array.from(sec.querySelectorAll("li[data-opt]"));
    const det = sec.querySelector("details.tryit-answer");
    const res = sec.querySelector(".tryit-result");
    const hint = sec.querySelector(".tryit-hint");
    const again = sec.querySelector(".tryit-again");
    if (!right || !det || !res || !again) return;
    const rightLi = items.filter(function (li) { return li.getAttribute("data-opt") === right; })[0];
    if (!rightLi) return;

    // A screen reader that lands on "Try again" also hears the result line.
    if (!res.id) res.id = "tryit-result-" + (n + 1);
    again.setAttribute("aria-describedby", res.id);

    const buttons = items.map(function (li) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tryit-opt";
      while (li.firstChild) b.appendChild(li.firstChild);
      li.appendChild(b);
      b.addEventListener("click", function () { lock(li); });
      return b;
    });

    function note(li, text) {
      const s = document.createElement("span");
      s.className = "vh tryit-sr";
      s.textContent = text;
      li.querySelector("button").appendChild(s);
    }

    // pick is the tapped li, or null when the answer was opened without choosing.
    function lock(pick) {
      if (sec.classList.contains("is-locked")) return;
      sec.classList.add("is-locked");
      buttons.forEach(function (b) { b.disabled = true; });
      items.forEach(function (li) {
        if (li === rightLi) {
          li.classList.add("is-correct");
          note(li, " correct answer");
        } else if (li === pick) {
          li.classList.add("is-pick");
          note(li, " your choice, not correct");
        } else {
          li.classList.add("is-muted");
        }
      });
      if (pick) {
        res.textContent = pick === rightLi ? "Correct." : "Not this one. The answer is " + right + ".";
      }
      det.open = true;
      if (hint) hint.hidden = true;
      again.hidden = false;
      focusQuiet(again);
    }

    // Look at the state now, not at who opened the answer.
    det.addEventListener("toggle", function () {
      if (sec.classList.contains("is-locked")) return;
      if (det.open) lock(null);
    });

    again.addEventListener("click", function () {
      sec.classList.remove("is-locked");
      items.forEach(function (li) {
        li.classList.remove("is-correct", "is-pick", "is-muted");
      });
      Array.from(sec.querySelectorAll(".tryit-sr")).forEach(function (s) {
        s.parentNode.removeChild(s);
      });
      buttons.forEach(function (b) { b.disabled = false; });
      det.open = false;
      res.textContent = "";
      if (hint) hint.hidden = false;
      again.hidden = true;
      focusQuiet(buttons[0]);
    });

    // From here on the CSS styles the buttons, not the bare list items.
    sec.classList.add("is-ready");
  }

  // A comma every 3 digits (the browser's own number formatting would group the Indian
  // way on some phones).
  function commas(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // The theme filter of the disease map page. Does nothing on pages without ul.themes.
  function setupThemes(list) {
    const chips = Array.from(list.querySelectorAll(".chip"));
    const status = document.querySelector(".themes-status");
    const tiers = Array.from(document.querySelectorAll("section.tier"));
    if (!chips.length) return;

    function chipFor(slug) {
      if (!slug) return null;
      return chips.filter(function (c) { return c.getAttribute("data-theme") === slug; })[0] || null;
    }

    // The slug of "#theme-<slug>" when one of the chips has it, else null.
    function slugFromHash() {
      const h = window.location.hash;
      if (h.indexOf("#theme-") !== 0) return null;
      const slug = h.slice(7);
      return chipFor(slug) ? slug : null;
    }

    // Show one theme; "" means all themes. Write the address only when asked to.
    function show(slug, write) {
      const chip = chipFor(slug);
      const all = !chip;
      let total = 0;
      tiers.forEach(function (tier) {
        let seen = 0;
        const boxes = Array.from(tier.querySelectorAll(".box[data-themes]"));
        boxes.forEach(function (box) {
          const words = " " + box.getAttribute("data-themes") + " ";
          const on = all || words.indexOf(" " + slug + " ") !== -1;
          box.parentNode.hidden = !on;
          if (on) seen += 1;
        });
        total += seen;
        tier.hidden = seen === 0;
        const n = tier.querySelector(".tier-n");
        if (n) {
          const all_n = n.getAttribute("data-n");
          n.textContent = all ? commas(all_n) : commas(seen) + " of " + commas(all_n);
        }
      });
      if (status) {
        // The line is on show only while a theme is on. A screen reader hears it either way.
        status.classList[all ? "add" : "remove"]("vh");
        const word = total === 1 ? " topic" : " topics";
        status.textContent = all
          ? "Showing all " + commas(total) + word + "."
          : "Showing " + commas(total) + word + " in " + chip.getAttribute("data-name") + ".";
      }
      chips.forEach(function (c) {
        const on = all ? !c.getAttribute("data-theme") : c === chip;
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (write) {
        try {
          const where = window.location.pathname + window.location.search;
          window.history.replaceState(null, "", all ? where : where + "#theme-" + slug);
        } catch (e) {
          // Some in-app browsers refuse this. The filter still works.
        }
      }
    }

    chips.forEach(function (chip) {
      const isLink = chip.tagName === "A";
      const slug = chip.getAttribute("data-theme") || "";
      chip.setAttribute("role", "button");
      chip.setAttribute("aria-pressed", "false");
      if (!isLink) chip.setAttribute("tabindex", "0");
      chip.addEventListener("click", function (e) {
        e.preventDefault();
        show(slug, true);
      });
      chip.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          show(slug, true);
        } else if (e.key === "Enter" && !isLink) {
          e.preventDefault();
          show(slug, true);
        }
      });
    });

    // Start: a theme in the address is shown at once; otherwise only the pressed state is set.
    const first = slugFromHash();
    if (first) {
      show(first, false);
    } else {
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", c.getAttribute("data-theme") ? "false" : "true");
      });
    }
    window.addEventListener("hashchange", function () {
      const slug = slugFromHash();
      if (slug) show(slug, false);
      else if (!window.location.hash) show("", false);
    });

    list.classList.add("is-ready");
  }

  // The filter of the subject map page. Does nothing on pages without .mapfilter.
  function setupMapFilter(root) {
    // Lower case, no accents, only a-z and 0-9 with single spaces. Used for the typed text and the rows.
    function plain(s) {
      let t = String(s).toLowerCase();
      if (t.normalize) t = t.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
      return t.replace(/[^a-z0-9]+/g, " ").replace(/^ | $/g, "");
    }
    const rows = Array.from(document.querySelectorAll(".maprow"));
    const total = rows.length;
    const texts = rows.map(function (row) {
      const name = row.querySelector(".maprow-name");
      const covers = row.querySelector(".maprow-covers");
      return plain((name ? name.textContent : "") + (covers ? " " + covers.textContent : ""));
    });
    const boxes = Array.from(document.querySelectorAll(".mapgroup, .mapchapter"));
    const input = document.getElementById("mapfilter-q");
    const chips = Array.from(root.querySelectorAll(".mapfilter-tiers button"));
    const status = root.querySelector(".mapfilter-status");
    const none = document.querySelector(".mapfilter-none");
    const wordsEl = none ? none.querySelector(".mapfilter-words") : null;
    const more = none ? none.querySelector(".mapfilter-more") : null;
    let tier = "";
    let timer = null;

    function apply() {
      const typed = input ? input.value.trim() : "";
      const q = plain(typed);
      const words = q ? q.split(" ") : [];
      let seen = 0;
      rows.forEach(function (row, i) {
        const on = (tier !== "red" || row.classList.contains("maprow--red")) &&
          words.every(function (w) { return texts[i].indexOf(w) !== -1; });
        row.hidden = !on;
        if (on) seen += 1;
      });
      boxes.forEach(function (box) {
        box.hidden = !Array.from(box.querySelectorAll(".maprow")).some(function (r) { return !r.hidden; });
      });
      const overview = document.getElementById("overview");
      if (overview) overview.hidden = !!(words.length || tier);
      if (status) status.textContent = "Showing " + commas(seen) + " of " + commas(total) + (total === 1 ? " topic" : " topics");
      if (none) {
        none.hidden = seen !== 0 || !typed;
        if (!none.hidden) {
          if (wordsEl) wordsEl.textContent = typed;
          if (more) more.setAttribute("href", "/search/?q=" + encodeURIComponent(typed));
        }
      }
    }

    if (input) {
      input.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(apply, 150);
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        tier = chip.getAttribute("data-tier") || "";
        chips.forEach(function (c) {
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        apply();
      });
    });

    // A row named in the address (#med-014) needs no script: rows are always open, and
    // the browser scrolls to the id by itself.
  }

  Array.from(document.querySelectorAll(".tryit")).forEach(setup);

  const themeList = document.querySelector(".themes");
  if (themeList) setupThemes(themeList);

  const mapFilter = document.querySelector(".mapfilter");
  if (mapFilter) setupMapFilter(mapFilter);
})();
