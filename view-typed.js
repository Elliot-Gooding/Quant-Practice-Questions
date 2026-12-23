/* ============================================================================
   TYPED PAPER
   ----------------------------------------------------------------------------
   Sits a paper under a format that has a `typed` field (see formats.js): you
   type a number, and every question has its own clock. The Test view draws the
   questions, then hands the tab to this module until the paper is finished or
   abandoned.

   Three rules set it apart from the multiple-choice papers:

     - the clock restarts on every question. Finishing early buys nothing for
       the next one, and there is no going back;
     - an answer counts only once it is saved. Whatever is sitting in the box
       when the clock runs out is lost;
     - an answer does not have to be exact. It is right if it is less than one
       step of the precision asked for from the true value (QBank.markTyped).

   A lost answer scores nothing, like a skip, but it is remembered: the results
   say what it was and whether it would have been right, since forgetting to
   save is a mistake of a different kind from not knowing.

   A format with typed.showWorking is a drill: after every answer the clock
   stops and the quickest route is shown, and the next question waits for you.

   HACKERRANK MODE is the same paper behind a different screen (oa-screen.js):
   instructions first, then a full-window test with the question on one side and
   the answer on the other. It gives less help. Nothing puts the cursor in the
   box, Enter does not save, and leaving a question takes a second click while
   the clock runs.

   What is stored when it ends is an ordinary test record, so the Stats tab
   charts it like any other paper.
   ========================================================================== */

const QTyped = (function () {

  const WARN_AT = 0.25;         // the clock turns amber inside the last quarter

  let root = null;
  let format = null;
  let run = null;
  let stage = "idle";           // idle | brief | running | working | results
  let ticker = null;
  let onExit = null;

  /* A generated question lives only in the run that made it. */
  function find(qid) {
    return (run && run.made.get(qid)) || QBank.get(qid);
  }

  /* ---- Start-screen panel, rendered by the Test view ------------------------- */

  function row(f) {
    const pool = QBank.eligible(f);
    const attempted = QStore.attemptedIds();
    const fresh = pool.filter(q => !attempted.has(q.id)).length;
    const short = Math.max(0, f.questionCount - pool.length);
    const m = f.marking;
    const name = f.name.split(" — ")[0];
    const generated = !!f.generator, ready = generated ? !!QGenerators.get(f.generator) : !short;
    return `
      <div class="panel">
        <div class="meta"><span>${f.name}</span><span class="timer">${Math.round(f.timeLimitSec / 60)} min</span></div>
        <p class="subtle">
          ${f.questionCount} questions &middot; typed answers &middot;
          ${f.typed.secondsPerQuestion} seconds each, on a separate clock &middot;
          ${m.correct > 0 ? "+" + m.correct : m.correct} correct, ${m.incorrect} wrong, ${m.skipped} skipped &middot;
          forward only
        </p>
        ${QApp.aboutNote(f)}
        ${f.sheet ? `<details class="sheet"><summary class="subtle">Numbers and shortcuts to know cold</summary>
          <div class="detail">${f.sheet}</div></details>` : ""}
        <p class="subtle">${generated ? (ready
          ? "New numbers every sitting, and nothing repeated from your last hundred sittings."
          : `<span class="warnc">The generator "${QApp.escapeHtml(f.generator)}" is not loaded — check the script tags in index.html.</span>`)
          : `${pool.length} questions in the bank fit this paper${
          short ? ` — <span class="warnc">${short} short of a full one</span>` : ""}.${
          pool.length ? ` ${fresh === 0
            ? "You have attempted all of them; this paper will repeat."
            : fresh + " not attempted yet, and a paper takes those first."}` : ""}`}</p>
        <nav class="actions">
          ${generated ? `<button class="primary" data-start="${f.id}"${ready ? "" : " disabled"}>Start ${name}</button>`
            : !pool.length ? `<button disabled>Not enough questions yet</button>`
            : short ? `<button data-short="${f.id}">Start a shortened paper (${pool.length} questions)</button>`
            : `<button class="primary" data-start="${f.id}">Start ${name}</button>`}
          ${f.platform === "hackerrank" && ready ? `<button data-hackerrank="${f.id}">HackerRank mode</button>` : ""}
        </nav>
      </div>`;
  }

  /* ---- Running ------------------------------------------------------------------ */

  function start(fmt, node, questions, exit, hackerrank) {
    if (!questions.length) return false;
    root = node;
    format = fmt;
    onExit = exit || null;
    const now = Date.now();
    run = {
      id: "t" + now.toString(36),
      formatId: fmt.id,
      formatName: fmt.name,
      startedAt: now,
      endedAt: null,
      limitMs: fmt.typed.secondsPerQuestion * 1000,
      hackerrank: !!hackerrank,
      cursor: 0,
      openedAt: now,              // when the question on screen appeared
      made: new Map(questions.filter(q => q.generated).map(q => [q.id, q])),
      items: questions.map(q => ({
        qid: q.id,
        value: null,              // the number saved, or null
        text: "",                 // it, as typed
        lost: null,               // what was in the box when the clock ran out
        reached: false,
        timeMs: 0,
      })),
    };
    if (run.hackerrank) { stage = "brief"; render(); }
    else begin();
    return true;
  }

  /* opts, from the instructions page of HackerRank mode:
       pauseMs   how much of every question goes by before it can be read */
  function begin(opts) {
    run.pauseMs = (opts && opts.pauseMs) || 0;
    run.startedAt = run.openedAt = Date.now();
    run.items[0].reached = true;
    run.waiting = run.pauseMs > 0;
    stage = "running";
    ticker = setInterval(tick, 200);
    render();
  }

  const current = () => run.items[run.cursor];
  const box = () => root && root.querySelector("#typed-answer");

  function leftMs() {
    return run.openedAt + run.limitMs - Date.now();
  }

  /* The clock does not wait for the page: if the tab was in the background for
     several minutes, several questions have gone, as they would have in the
     real thing. Hence a loop, and hence opening each question at the moment
     the one before it expired rather than now. */
  function tick() {
    if (stage !== "running") return;
    let moved = false;
    while (stage === "running" && leftMs() <= 0) {
      const item = current(), node = box();
      if (!moved && node && node.value.trim() && item.value === null) item.lost = node.value.trim();
      item.timeMs = run.limitMs;
      moved = true;
      if (format.typed.showWorking) { stage = "working"; return render(); }
      advance(run.openedAt + run.limitMs);
    }
    if (stage !== "running") return;
    if (run.waiting && Date.now() - run.openedAt >= run.pauseMs) { run.waiting = false; moved = true; }
    if (moved) render();
    else paintClock();
  }

  function advance(at) {
    if (run.cursor === run.items.length - 1) return finish();
    run.cursor++;
    run.openedAt = at;
    run.waiting = Date.now() - at < run.pauseMs;
    current().reached = true;
  }

  function save() {
    if (stage !== "running") return;
    tick();                                   // the minute may be up already
    if (stage !== "running") return;
    const node = box();
    if (!node) return;
    const text = node.value.trim();
    if (run.hackerrank) return saveThenAsk(text);
    if (!text) return say("Type a number first, or skip.");
    const value = QBank.parseTyped(text);
    if (value === null) return say("That does not read as a number. Try 12.5, 5/36 or 3.2e7.");
    current().value = value;
    current().text = text;
    leave();
  }

  /* HackerRank mode. The click on Save & Proceed saves; moving on is a second
     decision, and the clock does not wait for it. */
  function saveThenAsk(text) {
    if (run.waiting) return;
    const value = text ? QBank.parseTyped(text) : null;
    if (text && value === null) return say("That does not read as a number.");
    current().value = value;
    current().text = text;
    QOaScreen.askToMoveOn(root, {
      number: run.cursor + 1, last: run.cursor === run.items.length - 1, empty: !text,
      unanswered: run.items.filter(i => i.value === null).length,
      yes: () => { if (stage === "running") leave(); },
    });
  }

  function skip() {
    if (stage === "running") leave();
  }

  function leave() {
    current().timeMs = Math.min(run.limitMs, Date.now() - run.openedAt);
    if (format.typed.showWorking) { stage = "working"; return render(); }
    advance(Date.now());
    if (stage === "running") render();
  }

  /* On from the working, with a fresh clock. */
  function next() {
    if (stage !== "working") return;
    stage = "running";
    advance(Date.now());
    if (stage === "running") render();
  }

  function say(message) {
    const node = root.querySelector("#typed-message");
    if (node) node.textContent = message;
    const input = box();
    if (input) input.focus();
  }

  function paintClock() {
    const node = root && root.querySelector("#countdown");
    if (!node) return;
    const left = Math.max(0, leftMs());
    if (run.hackerrank) QOaScreen.paint(root, left / 1000);
    node.textContent = QApp.fmtClock(Math.ceil(left / 1000));
    node.classList.toggle("warn", left > 0 && left <= run.limitMs * WARN_AT);
    const bar = root.querySelector("#fuse");
    if (bar) bar.style.width = (100 * left / run.limitMs) + "%";
  }

  /* ---- Finishing ------------------------------------------------------------------- */

  function outcomeOf(item) {
    if (item.value === null) return "skipped";
    return QBank.markTyped(find(item.qid), item.value) ? "correct" : "wrong";
  }

  /* Would the answer that was never saved have been right? */
  function lostRight(item) {
    return item.lost !== null && QBank.markTyped(find(item.qid), QBank.parseTyped(item.lost));
  }

  const kindOf = q => q.breakdown || q.category;

  function finish() {
    if (stage !== "running" && stage !== "working") return;
    if (ticker) clearInterval(ticker);
    ticker = null;
    run.endedAt = Date.now();
    if (run.hackerrank) run.left = QOaScreen.end();

    const m = format.marking;
    const counts = { correct: 0, wrong: 0, skipped: 0 };
    for (const item of run.items) counts[outcomeOf(item)]++;
    run.counts = counts;
    run.score = counts.correct * m.correct + counts.wrong * m.incorrect + counts.skipped * m.skipped;
    run.max = run.items.length * m.correct;

    // Questions never reached have not been seen, so they stay fresh.
    // Generated ones are never seen again, so there is nothing to remember.
    for (const item of run.items) if (item.reached && !run.made.has(item.qid))
      QStore.recordAttempt({
        qid: item.qid, mode: "test", outcome: outcomeOf(item), answered: null,
        timeMs: item.timeMs, hintUsed: false, solutionShown: false, testId: run.id,
      });

    QStore.recordTest({
      id: run.id,
      formatId: run.formatId,
      formatName: run.formatName,
      startedAt: run.startedAt,
      endedAt: run.endedAt,
      timeLimitSec: run.items.length * run.limitMs / 1000,
      questionCount: run.items.length,
      score: run.score,
      max: run.max,
      counts,
      autoSubmitted: false,
      generated: run.made.size > 0,
      hackerrank: run.hackerrank,
      items: run.items.map(i => ({
        qid: i.qid, answered: null, typed: i.value, lost: i.lost, outcome: outcomeOf(i),
        timeMs: i.timeMs, flagged: false, kind: kindOf(find(i.qid)),
      })),
    });

    stage = "results";
    render();
    QApp.toTop();
  }

  /* ---- Rendering ------------------------------------------------------------------------ */

  function render() {
    if (!root || !run) return;
    if (stage === "brief") renderBrief();
    else if (stage === "running") run.hackerrank ? renderHackerrank() : renderRunning();
    else if (stage === "working") renderWorking();
    else if (stage === "results") renderResults();
  }

  /* The next question on the same form. Replacing the box would close a phone's
     keyboard, and a page may not open it again by itself when the clock, not a
     tap, has moved things on. */
  function nextOnForm(q) {
    const node = box();
    if (!node || !root.querySelector("#typed-count")) return false;
    root.querySelector("#typed-count").textContent = place();
    root.querySelector("#qtext").innerHTML = q.question;
    root.querySelector("#typed-message").textContent = "";
    node.value = "";
    return true;
  }

  const place = () => `Question ${run.cursor + 1} of ${run.items.length}`;

  function renderRunning() {
    const q = find(current().qid);
    if (nextOnForm(q)) {
      QApp.renderMath(root.querySelector("#qtext"));
      paintClock();
      QApp.toTop();
      box().focus();
      return;
    }
    root.innerHTML = `
      <div class="controls testbar">
        <span class="long">${format.name}</span>
        <span class="spacer"></span>
        <span id="typed-count">${place()}</span>
        <span id="countdown" class="timer"></span>
      </div>
      <div class="panel typed">
        <div class="fuse"><i id="fuse"></i></div>
        <div id="qtext">${q.question}</div>
        <form id="typed-form" autocomplete="off">
          <input id="typed-answer" type="text" inputmode="decimal" enterkeyhint="go" autocomplete="off" autocapitalize="off"
            spellcheck="false" aria-label="Your answer" placeholder="your answer">
          <button type="submit" class="primary">Save<span class="long"> and proceed</span></button>
          ${QApp.padKeys()}
        </form>
        <p id="typed-message" class="warnc" role="status"></p>
      </div>
      <nav class="actions">
        <button id="typed-skip">Skip</button>
        <button id="typed-end" class="right">End the test now</button>
      </nav>`;
    QApp.renderMath(root.querySelector("#qtext"));
    QApp.wirePad(root.querySelector("#typed-form"), box());
    root.querySelector("#typed-form").addEventListener("submit", e => { e.preventDefault(); save(); });
    root.querySelector("#typed-skip").addEventListener("click", skip);
    root.querySelector("#typed-end").addEventListener("click", () => {
      const left = run.items.length - run.cursor;
      if (window.confirm("End the test with " + left + " question(s) unanswered?")) finish();
    });
    paintClock();
    QApp.toTop();
    box().focus();
    QApp.setStatus("<span class=\"keys\"><kbd>Enter</kbd> saves and moves on. </span>Decimals, fractions such as 5/36 and 3.2e7 are all read.");
  }

  function renderBrief() {
    QOaScreen.brief(root, format, { start: begin, back: leaveToTests });
    QApp.setStatus("");
  }

  function renderHackerrank() {
    const q = find(current().qid);
    QOaScreen.question(root, format, {
      index: run.cursor, count: run.items.length, html: q.question,
      saved: run.items.map(i => i.value !== null),
      waiting: run.waiting,
      typed: current().text,
      save,
      submit: () => QOaScreen.askToSubmit(root, {
        unanswered: run.items.filter(i => i.value === null).length, yes: finish,
      }),
    });
    paintClock();
  }

  function renderWorking() {
    const item = current(), q = find(item.qid), outcome = outcomeOf(item);
    const last = run.cursor === run.items.length - 1;
    root.innerHTML = `
      <div class="controls testbar">
        <span class="long">${format.name}</span>
        <span class="spacer"></span>
        <span>${place()}</span>
        <span class="timer">${QApp.fmtMs(item.timeMs)}</span>
      </div>
      <div class="panel typed working">
        <div id="qtext">${q.question}</div>
        <p class="yours">${item.lost !== null
          ? `<span class="warnc">Out of time.</span> You had typed ${QApp.escapeHtml(item.lost)}${lostRight(item) ? ", which would have been right" : ""}.`
          : item.value === null
            ? `<span class="warnc">${item.timeMs >= run.limitMs ? "Out of time" : "Skipped"}.</span>`
            : `<span class="${outcome === "correct" ? "good" : "bad"}">${outcome === "correct" ? "Right" : "Not close enough"}.</span>
               You said ${QApp.escapeHtml(item.text)}.`}
          Answer: ${q.shortAnswer}</p>
        <section class="reveal open"><div class="label">Quickest route, step by step</div><div>${q.solution}</div></section>
      </div>
      <nav class="actions dock">
        <button id="typed-next" class="primary">${last ? "See the results" : "Next question"} <kbd>Enter</kbd></button>
        ${last ? "" : `<button id="typed-end" class="right">End the drill<span class="long"> now</span></button>`}
      </nav>`;
    QApp.renderMath(root.querySelector(".typed"));
    root.querySelector("#typed-next").addEventListener("click", next);
    root.querySelector("#typed-next").focus({ preventScroll: QApp.phone() });
    QApp.toTop();
    const end = root.querySelector("#typed-end");
    if (end) end.addEventListener("click", finish);
    QApp.setStatus("The clock is stopped. Take as long as you like over the working.");
  }

  function renderResults() {
    const lost = run.items.filter(i => i.lost !== null);
    const wouldHave = lost.filter(lostRight).length;
    const guessable = run.items.filter(i => i.reached && i.value === null && i.lost === null).length;
    const saved = run.items.filter(i => i.value !== null);
    const avg = saved.length ? saved.reduce((t, i) => t + i.timeMs, 0) / saved.length / 1000 : null;

    const rows = run.items.map((item, i) => {
      const q = find(item.qid);
      const outcome = outcomeOf(item);
      const label = !item.reached ? `<span class="subtle">not reached</span>`
        : item.lost !== null ? `<span class="warnc">not saved</span>`
        : `<span class="${outcome === "correct" ? "good" : outcome === "wrong" ? "bad" : "subtle"}">${outcome}</span>`;
      return `
        <tr>
          <td class="num">${i + 1}</td>
          <td>${label}</td>
          <td class="num">${QApp.escapeHtml(item.value !== null ? item.text : item.lost !== null ? item.lost : "—")}</td>
          <td class="num">${item.reached ? q.shortAnswer.split(" (")[0] : "—"}</td>
          <td class="num">${item.reached ? QApp.fmtMs(item.timeMs) : "—"}</td>
        </tr>
        ${item.reached ? `<tr class="more"><td></td><td colspan="4">
          <details>
            <summary class="subtle">${kindOf(q)} — show<span class="long"> the question and</span> solution</summary>
            <div class="detail">
              <div class="qtext">${q.question}</div>
              <section class="reveal"><div class="label">Answer</div>${q.shortAnswer}</section>
              <section class="reveal"><div class="label">Solution</div>${q.solution}</section>
            </div>
          </details>
        </td></tr>` : ""}`;
    }).join("");

    root.innerHTML = `
      <div class="panel">
        <div class="meta"><span>${run.formatName}</span><span>${QApp.fmtMs(run.endedAt - run.startedAt)}</span></div>
        <h2>${run.score} out of ${run.max}</h2>
        <p class="subtle">
          <span class="good">${run.counts.correct} correct</span> &middot;
          <span class="bad">${run.counts.wrong} wrong</span> &middot;
          ${run.counts.skipped} with nothing saved${avg === null ? "" : ` &middot; ${avg.toFixed(0)}s per saved answer`}
        </p>
        ${run.left ? `<p class="subtle"><span class="warnc">You left the test ${run.left === 1 ? "once" : run.left + " times"}.</span>
          On a monitored test the employer would see that.</p>` : ""}
        ${lost.length ? `<p class="subtle"><span class="warnc">${lost.length} answer${lost.length === 1 ? " was" : "s were"}
          typed but not saved in time</span>${wouldHave ? `, and ${wouldHave} would have been right` : ""}.</p>` : ""}
        ${guessable && format.marking.incorrect >= 0 ? `<p class="subtle">${guessable} question${guessable === 1 ? "" : "s"}
          went by with no guess. A wrong answer costs nothing, so save something every time.</p>` : ""}
      </div>
      ${kindPanel()}
      <div class="panel">
        <table class="rows results typed-results">
          <thead><tr><th class="num">#</th><th>result</th><th class="num">you</th>
            <th class="num">answer</th><th class="num">time</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <nav class="actions">
        <button id="typed-again" class="primary">Sit another</button>
        <button id="typed-stats" class="right">See the dashboard</button>
      </nav>`;

    for (const details of root.querySelectorAll("details"))
      details.addEventListener("toggle", () => {
        if (details.open && !details.dataset.rendered) {
          details.dataset.rendered = "1";
          QApp.renderMath(details);
        }
      });
    root.querySelector("#typed-again").addEventListener("click", leaveToTests);
    root.querySelector("#typed-stats").addEventListener("click", () => QApp.go("stats"));
    QApp.setStatus(run.made.size
      ? "This sitting is on the Stats tab, where the table shows which kind is slowest. Its questions were made for it and will not come up again."
      : "Every question you reached is in your history, so the ones you missed come round again in review mode.");
  }

  function kindPanel() {
    const groups = new Map();
    for (const item of run.items) {
      if (!item.reached) continue;
      const kind = kindOf(find(item.qid));
      const g = groups.get(kind) || { n: 0, correct: 0, ms: 0 };
      g.n++;
      if (outcomeOf(item) === "correct") g.correct++;
      g.ms += item.timeMs;
      groups.set(kind, g);
    }
    if (groups.size < 2) return "";
    return `
      <div class="panel">
        <h2>Where the marks went</h2>
        <table>
          <thead><tr><th>kind</th><th class="num">asked</th><th class="num">right</th><th class="num">avg time</th></tr></thead>
          <tbody>${[...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([kind, g]) => `<tr>
            <td>${kind}</td><td class="num">${g.n}</td>
            <td class="num ${g.correct === g.n ? "good" : g.correct ? "" : "bad"}">${g.correct}</td>
            <td class="num">${(g.ms / g.n / 1000).toFixed(0)}s</td></tr>`).join("")}</tbody>
        </table>
      </div>`;
  }

  /* ---- What the Test view needs to know --------------------------------------------------- */

  function leaveToTests() {
    const exit = onExit;
    QOaScreen.end();
    stage = "idle";
    run = null;
    if (exit) exit();
  }

  function resume(node) {
    if (stage !== "results" || !run) { stage = "idle"; run = null; return false; }
    root = node;
    render();
    return true;
  }

  function unmount() {
    if (ticker) clearInterval(ticker);
    QOaScreen.end();
    ticker = null;
    root = null;
  }

  function inProgress() {
    return stage === "running" || stage === "working";
  }

  /* The box normally has the focus and takes its own keys. This catches a digit
     typed after clicking somewhere else. */
  function onKey(e) {
    if (stage === "working") {
      if (e.key !== "Enter" && e.key !== "n") return false;
      if (!e.repeat) next();                  // not the tail of the Enter that saved
      return true;
    }
    if (run && run.hackerrank && (stage === "running" || stage === "brief")) return false;
    if (stage !== "running" || !/^[\d.\-]$/.test(e.key)) return false;
    const node = box();
    if (!node) return false;
    node.focus();
    node.value += e.key;
    return true;
  }

  return {
    row, start, resume, unmount, inProgress, onKey,
    leaveMessage: "A test is in progress. Leave and abandon it?",
    // for tests.html
    state: () => ({ stage, run }),
    tick,
  };
})();
