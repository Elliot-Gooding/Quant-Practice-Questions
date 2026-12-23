/* ============================================================================
   APP SHELL
   ----------------------------------------------------------------------------
   Tabs, hash routing, the shared keyboard handler, and the few helpers every
   view needs. Views register themselves:

     QApp.register({
       name:    "practice",          // also the #hash
       title:   "Practice",          // tab label
       wide:    false,               // widen the page for tables and grids
       mount(root) {},               // render into <main>
       unmount() {},                 // stop timers, drop listeners
       onKey(e) {},                  // return true if the key was handled
       canLeave() {},                // return a confirm message to block a switch
     });

   To add questions, edit a file in questions/, not this file.
   ========================================================================== */

const QApp = (function () {

  const views = [];
  let active = null;
  let started = false;

  const root = () => document.getElementById("view");

  function register(view) {
    views.push(view);
    if (started) renderTabs();
  }

  function find(name) {
    return views.filter(v => v.name === name)[0] || null;
  }

  /* ---- Routing ------------------------------------------------------------ */

  function currentHash() {
    return (location.hash || "").replace(/^#/, "");
  }

  function go(name, opts) {
    const view = find(name) || views[0];
    if (!view) return;
    if (active === view && !(opts && opts.force)) return;

    // A view can refuse to be left — a test in progress, for instance.
    if (active && active !== view && typeof active.canLeave === "function") {
      const message = active.canLeave();
      if (message && !window.confirm(message)) {
        // Put the hash back without re-entering the router.
        suppressHashChange = true;
        location.hash = "#" + active.name;
        return;
      }
    }

    if (active && typeof active.unmount === "function") active.unmount();

    active = view;
    document.body.classList.toggle("wide", !!view.wide);
    setStatus("");
    root().innerHTML = "";
    renderTabs();
    view.mount(root());
    toTop();

    if (currentHash() !== view.name) {
      suppressHashChange = true;
      location.hash = "#" + view.name;
    }
  }

  /* Re-render the current view in place, e.g. after a filter change. */
  function refresh() {
    if (!active) return;
    if (typeof active.unmount === "function") active.unmount();
    setStatus("");
    root().innerHTML = "";
    active.mount(root());
  }

  /* Put a mark on a tab, to say that something there needs attention. */
  const flagged = {};
  function flag(name, reason) {
    if ((flagged[name] || "") === (reason || "")) return;
    flagged[name] = reason || "";
    renderTabs();
  }

  let suppressHashChange = false;

  function onHashChange() {
    if (suppressHashChange) { suppressHashChange = false; return; }
    go(currentHash() || views[0].name);
  }

  function renderTabs() {
    const tabs = document.getElementById("tabs");
    if (!tabs) return;
    tabs.innerHTML = views.map(v =>
      `<a href="#${v.name}"${active === v ? ' aria-current="page"' : ""}>${v.title}${
        flagged[v.name] ? `<span class="flag" role="img" aria-label="${escapeHtml(flagged[v.name])}" title="${escapeHtml(flagged[v.name])}"></span>` : ""}</a>`
    ).join("");
  }

  /* ---- Keyboard ------------------------------------------------------------ */

  /* One listener for the whole app; the active view gets first refusal. Keys are
     ignored while a form control has focus so that typing in a filter box does
     not fire shortcuts. */
  function onKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || e.target.isContentEditable) return;
    if (active && typeof active.onKey === "function" && active.onKey(e)) e.preventDefault();
  }

  /* ---- Shared helpers ------------------------------------------------------ */

  const DIFFICULTY_NAMES = { 1: "easy", 2: "medium", 3: "hard" };

  function fmtClock(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function fmtMs(ms) {
    return ms === null || ms === undefined ? "—" : fmtClock(ms / 1000);
  }

  function pct(x) {
    return x === null || x === undefined ? "—" : Math.round(x * 100) + "%";
  }

  /* KaTeX is the one external dependency. If the CDN is unreachable the maths
     stays as raw $...$ text, which is readable, and the footer says so. */
  function katexReady() {
    return typeof window.renderMathInElement === "function";
  }

  function renderMath(node) {
    if (!node || !katexReady()) return;
    try {
      window.renderMathInElement(node, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$",  right: "$",  display: false },
        ],
        throwOnError: false,
      });
    } catch (e) {
      /* A malformed expression should never take the page down. */
    }
    fitMath(node);
  }

  /* ---- Small screens ------------------------------------------------------- */

  /* The same query as the phone block in index.html. Only for the few things
     CSS cannot do; layout belongs there. */
  const PHONE = "(max-width: 640px), (max-height: 480px) and (pointer: coarse)";
  const phone = () => window.matchMedia(PHONE).matches;

  /* KaTeX never breaks inside a fraction or a bracket, so a long formula can be
     wider than a phone. Mark the ones that are, and the stylesheet lets them
     scroll sideways on their own. Text that is hidden has no width to measure,
     so call this again when a hint, a solution or a <details> is opened. */
  function fitMath(node) {
    if (!node) return;
    const inline = [...node.querySelectorAll(".katex")].filter(k => !k.closest(".katex-display"));
    for (const k of inline) k.classList.remove("wide");
    const wide = inline.filter(k => {
      let box = k.parentElement;
      while (box && getComputedStyle(box).display.startsWith("inline")) box = box.parentElement;
      if (!box || !box.clientWidth) return false;
      const css = getComputedStyle(box);
      const room = box.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
      return [...k.querySelectorAll(".base")].some(b => b.offsetWidth > room + 1);
    });
    for (const k of wide) k.classList.add("wide");
  }

  /* Bring a new question or screen into view from its top. After a long
     solution the page is scrolled well down, and the next question would
     otherwise open somewhere in its middle. */
  function toTop() {
    const node = root();
    if (node && node.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
  }

  /* Draw the same screen again without losing the reader's place. */
  function inPlace(draw) {
    const y = window.scrollY;
    draw();
    if (window.scrollY !== y) window.scrollTo(0, y);
  }

  /* A phone's number pad has digits and a point, and nothing else an answer may
     need. These keys sit above it; the stylesheet hides them where there is a
     real keyboard. */
  const PAD_KEYS = [["-", "\u2212", "minus"], ["/", "/", "over, for a fraction"], ["e", "\u00d710\u207f", "times ten to the power"]];

  function padKeys() {
    return `<div class="padkeys">${PAD_KEYS.map(([ch, face, name]) =>
      `<button type="button" data-pad="${ch}" aria-label="${name}">${face}</button>`).join("")}</div>`;
  }

  function wirePad(form, input) {
    // Pressing a button would take the focus, and the on-screen keyboard would
    // drop and come back. Leave the focus where it is.
    form.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault(); });
    for (const button of form.querySelectorAll("[data-pad]"))
      button.addEventListener("click", () => {
        if (input.disabled) return;
        input.focus();
        input.setRangeText(button.dataset.pad, input.selectionStart, input.selectionEnd, "end");
      });
  }

  function setStatus(html) {
    const bits = [];
    if (html) bits.push(html);
    if (!QStore.persistent)
      bits.push('<span class="warnc">Progress is not being saved — this browser is blocking local storage.</span>');
    if (!katexReady())
      bits.push("Maths is showing as raw $...$: the KaTeX CDN did not load.");
    document.getElementById("status").innerHTML = bits.join("<br>");
  }

  function difficultyName(d) {
    return DIFFICULTY_NAMES[d] || (d ? String(d) : "");
  }

  /* The small print of a test format on the start screen. Written out where
     there is room; on a phone it is folded, or finding the paper you want
     means scrolling past every other paper's notes. */
  function aboutNote(f) {
    return f.note ? `<details class="about"${phone() ? "" : " open"}>
      <summary class="subtle">About this ${f.interview ? "interview" : "paper"}</summary>
      <p class="subtle">${f.note}</p></details>` : "";
  }

  /* Metadata line above a question: category, difficulty, tags, source. */
  function metaLine(q, right) {
    const bits = [q.category];
    if (q.difficulty) bits.push(difficultyName(q.difficulty));
    if (q.source) bits.push(q.source);
    const tags = Array.isArray(q.tags) && q.tags.length
      ? ` <span class="tags">${q.tags.join(" · ")}</span>` : "";
    return `<div class="meta"><span>${bits.join(" · ")}${tags}</span>` +
      `<span id="timer" class="timer">${right || ""}</span></div>`;
  }

  /* Fisher-Yates, optionally seeded so a test paper can be rebuilt exactly as
     it was sat. */
  function shuffle(array, seed) {
    const a = array.slice();
    const rand = seed === undefined ? Math.random : mulberry32(seed);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }

  /* ---- Boot ---------------------------------------------------------------- */

  function start() {
    started = true;
    window.addEventListener("hashchange", onHashChange);
    // Turning the phone changes what fits; opening a <details> reveals maths
    // that could not be measured while it was folded away.
    let resizing = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizing);
      resizing = setTimeout(() => fitMath(root()), 150);
    });
    document.addEventListener("toggle", e => { if (e.target.open) fitMath(e.target); }, true);
    document.addEventListener("keydown", onKeyDown);
    // KaTeX is loaded with defer, so it has not run yet at the point this
    // inline call is made. Wait for DOMContentLoaded, which fires after
    // deferred scripts, or the first question's maths renders as raw text.
    const boot = () => go(currentHash() || (views[0] && views[0].name));
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }

  return {
    register, go, refresh, start, setStatus, flag,
    current: () => active && active.name,
    fmtClock, fmtMs, pct, renderMath, katexReady,
    phone, fitMath, toTop, inPlace, padKeys, wirePad,
    difficultyName, metaLine, aboutNote, shuffle, mulberry32, escapeHtml,
    DIFFICULTY_NAMES,
    views: () => views,
  };
})();
