/* ============================================================================
   ATTEMPT TRACKING
   ----------------------------------------------------------------------------
   Everything the app remembers between sessions, in localStorage under one key.

     attempts   one record per question attempted, in time order
     tests      one record per completed test paper
     games      one record per finished market-making game
     cursors    where sequential practice had got to, per filter
     prefs      last-used mode and filters
     asked      what each generator has asked lately, so that it can avoid it
     cursorAt   when each cursor last moved, so that devices agree on the newest
     askedNew   the part of `asked` that other devices have not been sent
     erased     { n, at }: how often everything has been erased, and when last

   sync.js can keep several devices in step through snapshot() and absorb().

   localStorage on file:// is per-file and easy to lose (clearing site data, a
   different browser, moving the folder). Nothing here assumes it survives:
   every read is guarded, and if storage is unavailable the app runs on an
   in-memory copy with QStore.persistent === false so the UI can say so.

   Export early, export often — QStore.exportJSON().
   ========================================================================== */

const QStore = (function () {

  // Chrome shares localStorage across file:// pages, so tests.html sets
  // window.QSTORE_KEY before loading this file and works in its own sandbox
  // rather than destroying real practice history.
  const KEY = (typeof window !== "undefined" && window.QSTORE_KEY) || "quant-practice:v1";
  const SCHEMA = 1;

  // Attempts are tiny, but this runs for years on a 5MB budget. Oldest go first.
  const MAX_ATTEMPTS = 20000;

  // Per generator. The last-step drill asks 20 a sitting, two or so of a kind,
  // so this is a hundred sittings. It has to stay well inside the smallest pool
  // of any one kind (about 400), and 2000 over 14 kinds is 143 of each.
  const MAX_ASKED = 2000;

  const OUTCOMES = ["correct", "wrong", "skipped", "ungraded"];

  function blank() {
    return { schema: SCHEMA, attempts: [], tests: [], games: [], cursors: {}, prefs: {}, asked: {},
      cursorAt: {}, askedNew: {}, erased: { n: 0, at: 0 } };
  }

  let persistent = true;
  let data = load();

  function load() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(KEY);
    } catch (e) {
      persistent = false;          // private window, blocked site data, etc.
      return blank();
    }
    if (!raw) return blank();
    try {
      return migrate(JSON.parse(raw));
    } catch (e) {
      // Corrupt payload. Keep a copy rather than silently destroying it: the
      // user may want to pick it apart by hand.
      try { window.localStorage.setItem(KEY + ":corrupt:" + Date.now(), raw); } catch (e2) {}
      return blank();
    }
  }

  /* Older payloads get filled in rather than discarded. */
  function migrate(d) {
    if (!d || typeof d !== "object") return blank();
    const out = blank();
    if (Array.isArray(d.attempts)) out.attempts = d.attempts.filter(isAttempt);
    if (Array.isArray(d.tests)) out.tests = d.tests.filter(t => t && t.id);
    if (Array.isArray(d.games)) out.games = d.games.filter(g => g && g.id && Number.isFinite(g.profit));
    if (d.cursors && typeof d.cursors === "object") out.cursors = d.cursors;
    if (d.prefs && typeof d.prefs === "object") out.prefs = d.prefs;
    if (d.cursorAt && typeof d.cursorAt === "object") out.cursorAt = d.cursorAt;
    for (const field of ["asked", "askedNew"])
      if (d[field] && typeof d[field] === "object")
        for (const id of Object.keys(d[field]))
          if (Array.isArray(d[field][id])) out[field][id] = d[field][id].filter(k => typeof k === "string").slice(-MAX_ASKED);
    // Saved before devices could be synced: nothing has been sent anywhere.
    if (!d.askedNew) out.askedNew = JSON.parse(JSON.stringify(out.asked));
    if (d.erased && d.erased.n >= 0 && d.erased.at >= 0) out.erased = { n: d.erased.n, at: d.erased.at };
    return out;
  }

  function isAttempt(a) {
    return a && typeof a === "object" && typeof a.qid === "string" &&
      OUTCOMES.indexOf(a.outcome) !== -1;
  }

  const watchers = [];

  /* Everything that records something ends here. */
  function save() {
    store();
    for (const fn of watchers) fn();
  }

  function store() {
    if (data.attempts.length > MAX_ATTEMPTS)
      data.attempts = data.attempts.slice(-MAX_ATTEMPTS);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
      persistent = true;
    } catch (e) {
      persistent = false;          // quota exceeded, or storage blocked
    }
  }

  /* ---- Recording ---------------------------------------------------------- */

  /* recordAttempt({ qid, mode, outcome, answered, timeMs, hintUsed, solutionShown, testId })

       mode      'practice' | 'review' | 'test'
       outcome   'correct'  — multiple choice marked right, or self-graded right
                 'wrong'    — marked wrong, either way
                 'skipped'  — moved on without answering
                 'ungraded' — free-response where the solution was read but not
                              self-graded. Counts as seen, never as right or
                              wrong, so idly reading solutions cannot flatter
                              or damage the accuracy figures.
       answered  option index, or null
       timeMs    time on the question                                          */
  /* Timestamps are not unique — two attempts on the same question can land in
     the same millisecond — so every record carries its own id, which is what
     import de-duplicates on. */
  let seq = 0;
  function newId() {
    return Date.now().toString(36) + "-" + (seq++).toString(36) + "-" +
      Math.random().toString(36).slice(2, 6);
  }

  function recordAttempt(a) {
    const rec = {
      id: a.id || newId(),
      qid: String(a.qid),
      ts: a.ts || Date.now(),
      mode: a.mode || "practice",
      outcome: OUTCOMES.indexOf(a.outcome) === -1 ? "ungraded" : a.outcome,
      answered: typeof a.answered === "number" ? a.answered : null,
      timeMs: Math.max(0, Math.round(a.timeMs || 0)),
      hintUsed: !!a.hintUsed,
      solutionShown: !!a.solutionShown,
      testId: a.testId || null,
    };
    data.attempts.push(rec);
    save();
    return rec;
  }

  /* recordTest(run) — one completed paper. The per-question attempts are
     recorded separately by the runner, tagged with this run's testId. */
  function recordTest(run) {
    data.tests.push(run);
    save();
    return run;
  }

  /* recordGame({ level, profit, reads, ignores, startedAt, endedAt })
     One finished market-making game: what you made, and what the two computer
     players made on the same deal. */
  function recordGame(g) {
    const rec = Object.assign({ id: newId() }, g);
    data.games.push(rec);
    save();
    return rec;
  }

  /* ---- Reading ------------------------------------------------------------ */

  function attempts() { return data.attempts; }
  function tests() { return data.tests; }
  function games() { return data.games; }

  function attemptsFor(qid) {
    return data.attempts.filter(a => a.qid === qid);
  }

  function attemptedIds() {
    return new Set(data.attempts.map(a => a.qid));
  }

  function median(nums) {
    if (!nums.length) return null;
    const s = nums.slice().sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
  }

  /* Per-question history. `question` is optional; pass it to get the
     time-versus-target figures. */
  function questionStats(qid, question) {
    const list = attemptsFor(qid);
    if (!list.length) {
      return { qid, seen: 0, correct: 0, wrong: 0, skipped: 0, ungraded: 0,
        graded: 0, accuracy: null, medianTimeMs: null, lastTs: null,
        last: null, hintRate: null, targetMs: null, timeRatio: null };
    }
    const count = o => list.filter(a => a.outcome === o).length;
    const correct = count("correct");
    const wrong = count("wrong");
    const graded = correct + wrong;
    const medianTimeMs = median(list.map(a => a.timeMs).filter(t => t > 0));
    const targetMs = question && question.time ? question.time * 1000 : null;

    return {
      qid,
      seen: list.length,
      correct,
      wrong,
      skipped: count("skipped"),
      ungraded: count("ungraded"),
      graded,
      accuracy: graded ? correct / graded : null,
      medianTimeMs,
      lastTs: list[list.length - 1].ts,
      last: list[list.length - 1],
      hintRate: list.filter(a => a.hintUsed).length / list.length,
      targetMs,
      timeRatio: targetMs && medianTimeMs ? medianTimeMs / targetMs : null,
    };
  }

  /* Should this question come back round in review mode?

     Based on the most recent attempt only, so that fixing a question actually
     retires it — otherwise anything once got wrong would haunt the list. */
  function needsReview(question) {
    const list = attemptsFor(question.id);
    if (!list.length) return false;
    const last = list[list.length - 1];
    if (last.outcome === "wrong" || last.outcome === "skipped") return true;
    if (question.time && last.timeMs > question.time * 1000) return true;
    return false;
  }

  function reviewSet(questions) {
    return questions.filter(needsReview);
  }

  /* ---- Aggregates for the dashboard --------------------------------------- */

  function overallStats(questions) {
    const seenIds = attemptedIds();
    const stats = questions.map(q => ({ q, s: questionStats(q.id, q) }));
    const touched = stats.filter(x => x.s.seen > 0);

    const group = keyOf => {
      const buckets = {};
      for (const { q, s } of stats) {
        const key = keyOf(q);
        const b = buckets[key] || (buckets[key] = { total: 0, attempted: 0, correct: 0, graded: 0 });
        b.total++;
        if (s.seen) b.attempted++;
        b.correct += s.correct;
        b.graded += s.graded;
      }
      for (const b of Object.values(buckets))
        b.accuracy = b.graded ? b.correct / b.graded : null;
      return buckets;
    };

    const graded = touched.filter(x => x.s.graded > 0);

    return {
      bankSize: questions.length,
      attempted: questions.filter(q => seenIds.has(q.id)).length,
      totalAttempts: data.attempts.length,
      byCategory: group(q => q.category || "(none)"),
      byDifficulty: group(q => q.difficulty || "unset"),

      // Most reliably wrong: lowest accuracy first, then most-attempted, so a
      // question missed three times out of three outranks one missed once.
      weakest: graded
        .filter(x => x.s.accuracy !== null && x.s.accuracy < 1)
        .sort((a, b) => (a.s.accuracy - b.s.accuracy) || (b.s.graded - a.s.graded))
        .slice(0, 20),

      // Slowest relative to each question's own target time.
      slowest: touched
        .filter(x => x.s.timeRatio !== null && x.s.timeRatio > 1)
        .sort((a, b) => b.s.timeRatio - a.s.timeRatio)
        .slice(0, 20),

      reviewCount: reviewSet(questions).length,
    };
  }

  /* ---- Sequential cursors -------------------------------------------------- */

  /* One cursor per filter combination, so switching category and back does not
     lose your place in either. */
  function cursorKey(filters) {
    const f = filters || {};
    return [f.category || "*", f.difficulty || "*", (f.tags || []).slice().sort().join("+") || "*"].join("|");
  }

  function getCursor(filters) {
    return data.cursors[cursorKey(filters)] || 0;
  }

  function setCursor(filters, index) {
    const key = cursorKey(filters);
    // Being at the start, or where you already were, is not a move: opening the
    // page here must not outrank the place another device has reached.
    if ((data.cursors[key] || 0) === index) return;
    data.cursors[key] = index;
    data.cursorAt[key] = Date.now();
    save();
  }

  /* ---- Preferences ---------------------------------------------------------- */

  function prefs() { return data.prefs; }

  function setPref(key, value) {
    data.prefs[key] = value;
    store();                       // each device keeps its own
  }

  /* ---- Generated questions asked lately -------------------------------------- */

  function askedLately(generatorId) {
    return new Set(data.asked[generatorId] || []);
  }

  /* Newest last, each once, oldest dropped first. */
  function noteAsked(generatorId, keys) {
    const fresh = new Set(keys);
    for (const list of [data.asked, data.askedNew])
      list[generatorId] = (list[generatorId] || []).filter(k => !fresh.has(k)).concat([...fresh]).slice(-MAX_ASKED);
    save();
  }

  /* ---- Export / import / reset ---------------------------------------------- */

  function exportJSON() {
    return JSON.stringify({
      schema: SCHEMA,
      exportedAt: new Date().toISOString(),
      attempts: data.attempts,
      tests: data.tests,
      games: data.games,
      cursors: data.cursors,
      prefs: data.prefs,
      asked: data.asked,
    }, null, 2);
  }

  /* Records written before attempt ids existed fall back to their contents. */
  const fingerprint = a => a.id || [a.qid, a.ts, a.outcome, a.timeMs, a.mode].join("|");

  /* importJSON(text, { merge })
       merge true   add to what is here, skipping records already present
       merge false  replace everything
     Returns { ok, added, skipped, error }. Never throws, and never touches the
     stored data unless the payload parses. */
  function importJSON(text, opts) {
    const merge = !opts || opts.merge !== false;
    let incoming;
    try {
      incoming = JSON.parse(text);
    } catch (e) {
      return { ok: false, error: "That is not valid JSON." };
    }
    if (!incoming || typeof incoming !== "object" || !Array.isArray(incoming.attempts))
      return { ok: false, error: "No attempts array — is this a practice export?" };

    const clean = migrate(incoming);

    if (!merge) {
      const added = clean.attempts.length;
      clean.erased = data.erased;
      data = clean;
      save();
      return { ok: true, added, skipped: 0, replaced: true };
    }

    const have = new Set(data.attempts.map(fingerprint));
    let added = 0, skipped = 0;
    for (const a of clean.attempts) {
      if (have.has(fingerprint(a))) { skipped++; continue; }
      have.add(fingerprint(a));
      data.attempts.push(a);
      added++;
    }
    data.attempts.sort((a, b) => a.ts - b.ts);

    const haveTests = new Set(data.tests.map(t => t.id));
    for (const t of clean.tests) if (!haveTests.has(t.id)) data.tests.push(t);
    joinGames(clean.games);

    Object.assign(data.cursors, clean.cursors);
    for (const key of Object.keys(clean.cursors)) data.cursorAt[key] = Date.now();
    // What was asked here counts as the more recent.
    for (const id of Object.keys(clean.asked)) {
      const here = data.asked[id] || [], mine = new Set(here);
      data.asked[id] = clean.asked[id].filter(k => !mine.has(k)).concat(here).slice(-MAX_ASKED);
      data.askedNew[id] = data.asked[id].slice();
    }
    save();
    return { ok: true, added, skipped, replaced: false };
  }

  function joinGames(list) {
    const have = new Set(data.games.map(g => g.id));
    for (const g of list) if (!have.has(g.id)) data.games.push(g);
    data.games.sort(byTestTime);
  }

  /* ---- Several devices --------------------------------------------------------- */

  const byTime = (a, b) => a.ts - b.ts || (fingerprint(a) < fingerprint(b) ? -1 : 1);
  const testTime = t => t.endedAt || t.startedAt || 0;
  const byTestTime = (a, b) => testTime(a) - testTime(b) || (a.id < b.id ? -1 : 1);
  const sorted = o => Object.keys(o).sort().reduce((out, k) => { out[k] = o[k]; return out; }, {});

  /* What the devices share, written so that two that agree write the same text.
     Preferences are left out: each device keeps its own. */
  function snapshot() {
    return {
      text: JSON.stringify({
        schema: SCHEMA,
        erased: { n: data.erased.n, at: data.erased.at },
        attempts: data.attempts.slice().sort(byTime).slice(-MAX_ATTEMPTS),
        tests: data.tests.slice().sort(byTestTime),
        games: data.games.slice().sort(byTestTime),
        cursors: sorted(data.cursors),
        cursorAt: sorted(data.cursorAt),
        asked: sorted(data.asked),
      }),
      askedNew: JSON.parse(JSON.stringify(data.askedNew)),
    };
  }

  /* The other devices now have what was in this snapshot. */
  function settled(shot) {
    for (const id of Object.keys(shot.askedNew)) {
      const sent = new Set(shot.askedNew[id]);
      data.askedNew[id] = (data.askedNew[id] || []).filter(k => !sent.has(k));
    }
    store();
  }

  /* Take in another device's snapshot. Attempts, tests and games are joined. The place
     reached in "in order" is whichever moved last. If one side has erased
     everything more recently, the other side's records from before that go too.
     Returns { ok, changed }; what does not parse is refused and changes nothing.

     { join: true } is for the first meeting, when a device is linked: whatever
     either side erased in its own past is its own business, so nothing goes. */
  function absorb(text, opts) {
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { ok: false }; }
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.attempts) || !Array.isArray(raw.tests)) return { ok: false };
    const theirs = migrate(raw), before = snapshot().text;

    if (opts && opts.join) data.erased = theirs.erased;
    const ahead = theirs.erased.n - data.erased.n || theirs.erased.at - data.erased.at;
    if (ahead) {
      const old = ahead > 0 ? data : theirs, since = (ahead > 0 ? theirs : data).erased;
      old.attempts = old.attempts.filter(a => a.ts > since.at);
      old.tests = old.tests.filter(t => testTime(t) > since.at);
      old.games = old.games.filter(g => testTime(g) > since.at);
      for (const key of Object.keys(old.cursors))
        if (!(old.cursorAt[key] > since.at)) { delete old.cursors[key]; delete old.cursorAt[key]; }
      old.asked = {};
      if (ahead > 0) { data.askedNew = {}; data.erased = theirs.erased; }
    }

    const have = new Set(data.attempts.map(fingerprint));
    for (const a of theirs.attempts) if (!have.has(fingerprint(a))) data.attempts.push(a);
    data.attempts.sort(byTime);
    const haveTests = new Set(data.tests.map(t => t.id));
    for (const t of theirs.tests) if (!haveTests.has(t.id)) data.tests.push(t);
    data.tests.sort(byTestTime);
    joinGames(theirs.games);

    for (const key of Object.keys(theirs.cursors))
      if (data.cursors[key] === undefined || (theirs.cursorAt[key] || 0) > (data.cursorAt[key] || 0)) {
        data.cursors[key] = theirs.cursors[key];
        data.cursorAt[key] = theirs.cursorAt[key] || 0;
      }

    // Theirs, then whatever was asked here since the last sync.
    for (const id of new Set([...Object.keys(theirs.asked), ...Object.keys(data.asked)])) {
      const fresh = data.askedNew[id] || [], mine = new Set(fresh);
      data.asked[id] = (theirs.asked[id] || []).filter(k => !mine.has(k)).concat(fresh).slice(-MAX_ASKED);
    }
    store();
    return { ok: true, changed: snapshot().text !== before };
  }

  function reset() {
    const erased = { n: data.erased.n + 1, at: Date.now() };
    data = blank();
    data.erased = erased;
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    save();
  }

  return {
    recordAttempt, recordTest, recordGame,
    attempts, tests, games, attemptsFor, attemptedIds,
    questionStats, needsReview, reviewSet, overallStats,
    getCursor, setCursor, cursorKey,
    prefs, setPref,
    askedLately, noteAsked,
    exportJSON, importJSON, reset,
    snapshot, settled, absorb,
    onChange: fn => watchers.push(fn),
    get persistent() { return persistent; },
    OUTCOMES,
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = { QStore };
