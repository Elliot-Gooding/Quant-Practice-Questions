/* ============================================================================
   HACKERRANK MODE — the screens
   ----------------------------------------------------------------------------
   Draws a typed paper the way a sectioned HackerRank test is sat, so that the
   real one holds no surprises. view-typed.js runs the paper and keeps the clock;
   this file only draws. It is a practice screen with its own look: it carries
   none of HackerRank's branding and is not a copy of its artwork.

   DOCUMENTED, on HackerRank's help pages and release notes (December 2026):
     - instructions first, with the duration in the bottom left corner, then
       integrity guidelines to accept, then Start Test;
     - light by default, with a switch to dark in the top right corner;
     - the question on the left and the answer on the right. A fill-in answer is
       a blank that you click, marked "Enter a number";
     - "Save & Proceed" saves the answer and moves on;
     - since April 2026, a confirmation before you leave a section that cannot
       be reopened, one that points out unanswered sections when you submit, and
       a final one;
     - the employer can set a time limit for each section, forbid going back and
       stop spare time from carrying over;
     - an orange alert as time runs down, then a red one;
     - in Secure Mode, which is the employer's choice: full screen, a warning if
       you leave it or switch tabs, and no pasting. Every breach is logged.

   REPORTED by people who have sat the Five Rings test: 17 questions with a
   minute each; an answer not saved in time is lost; the camera is on; about ten
   seconds go on a forced pause before each question. Only one source has the
   pause, so it is a choice on the instructions page, off to begin with.

   DISPUTED: what happens to an answer typed but not saved when time runs out.
   HackerRank's help page says fill-in answers are saved for you. People who sat
   this test say theirs were lost. Here they are lost, because saving every time
   is right either way.

   GUESSED:
     - that each question is a section of its own, which is what would give it its
       own clock and so bring up the confirmation every time;
     - that the clock runs on behind the confirmation, and that the answer is
       safe once Save & Proceed has been clicked, whatever happens after;
     - that Enter does not save. If it does, nothing is lost by clicking;
     - when the alerts come. HackerRank says "the final few minutes" and "almost
       up", which cannot mean the same in a one-minute section. See ALERTS;
     - that Secure Mode is on. It can be switched off on the instructions page;
     - the wording of everything, and the row of section numbers.
   ========================================================================== */

const QOaScreen = (function () {

  const ALERTS = [[10, "now"], [20, "soon"]];      // seconds left, most urgent first

  const PAUSE_MS = 10000;

  /* Secure Mode, while a test is running: { full, away, left, message } */
  let guard = null;

  const isDark = () => QStore.prefs().oaDark === true;

  function top(format, extra) {
    return `
      <div class="oa-top">
        <span class="oa-name">${format.name.split(" — ")[0]}</span>
        <span class="oa-tag">practice</span>
        ${extra}
        <button type="button" id="oa-theme"></button>
      </div>`;
  }

  /* Put the page up and make the light/dark switch work. */
  function show(root, html) {
    root.innerHTML = `<div class="oa">${html}</div>`;
    const page = root.querySelector(".oa"), button = root.querySelector("#oa-theme");
    const paintTheme = () => {
      page.dataset.theme = isDark() ? "dark" : "light";
      button.textContent = isDark() ? "Light" : "Dark";
      button.setAttribute("aria-label", "Switch to the " + (isDark() ? "light" : "dark") + " theme");
    };
    button.addEventListener("click", () => { QStore.setPref("oaDark", !isDark()); paintTheme(); });
    paintTheme();
  }

  const inWords = seconds => seconds % 60 ? seconds + " seconds" : seconds === 60 ? "1 minute" : seconds / 60 + " minutes";

  /* ---- Secure Mode ------------------------------------------------------------ */

  const canFill = () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
  /* On unless you have said otherwise, except on a phone. */
  const wantsFull = () => QStore.prefs().oaFull === undefined ? !QApp.phone() : !!QStore.prefs().oaFull;

  function watch(full) {
    end();
    guard = { full: false, away: false, left: 0, message: "" };
    document.addEventListener("fullscreenchange", onFill);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("blur", onAway);
    window.addEventListener("focus", onBack);
    if (full) fill();
  }

  function fill() {
    const mine = guard;
    document.documentElement.requestFullscreen().then(() => {
      if (guard === mine && mine) { mine.full = true; if (mine.message === FULL) mine.message = ""; paintGuard(); }
    }, () => { if (guard === mine && mine) { mine.full = false; mine.message = ""; paintGuard(); } });
  }

  const FULL = "This test has to be taken in full screen.", AWAY = "You left the test window. That has been recorded.";

  function onFill() {
    if (!guard || !guard.full || document.fullscreenElement) return;
    guard.left++;
    guard.message = FULL;
    paintGuard();
  }
  const onVisible = () => document.hidden ? onAway() : onBack();
  function onAway() {
    if (!guard || guard.away) return;
    guard.away = true;                  // a tab switch is a blur and a hide: count it once
    guard.left++;
  }
  function onBack() {
    if (!guard || !guard.away || document.hidden) return;
    guard.away = false;
    if (!guard.message) guard.message = AWAY;
    paintGuard();
  }

  function paintGuard() {
    const veil = document.querySelector(".oa-veil.guard");
    if (!veil) return;
    veil.hidden = !guard || !guard.message;
    if (veil.hidden) return;
    veil.querySelector("p").textContent = guard.message + " The clock is still running.";
    const button = veil.querySelector("button");
    button.textContent = guard.message === FULL ? "Return to full screen" : "Back to the test";
    button.focus();
  }

  function guardClick() {
    if (!guard) return;
    if (guard.message === FULL) return fill();
    guard.message = guard.full && !document.fullscreenElement ? FULL : "";
    paintGuard();
  }

  /* Stop watching; how many times the test was left. */
  function end() {
    const left = guard ? guard.left : 0, full = guard && guard.full;
    guard = null;
    document.removeEventListener("fullscreenchange", onFill);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("blur", onAway);
    window.removeEventListener("focus", onBack);
    if (full && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    return left;
  }

  /* ---- Confirmations ------------------------------------------------------------ */

  function ask(root, text, yesLabel, yes) {
    const veil = root.querySelector("#oa-ask");
    veil.innerHTML = `<div class="oa-dialog" role="alertdialog" aria-modal="true" aria-labelledby="oa-ask-text">
      <p id="oa-ask-text">${text}</p>
      <div><button type="button" id="oa-no">Stay here</button><button type="button" class="primary" id="oa-yes">${yesLabel}</button></div></div>`;
    veil.hidden = false;
    veil.querySelector("#oa-no").addEventListener("click", () => { veil.hidden = true; veil.innerHTML = ""; });
    veil.querySelector("#oa-yes").addEventListener("click", yes);
    veil.querySelector("#oa-yes").focus();
  }

  const missing = n => n ? `${n} section${n === 1 ? " has" : "s have"} no answer. ` : "";

  function askToMoveOn(root, o) {
    if (o.last) return ask(root, `${missing(o.unanswered)}Once you submit the test you cannot change it.`, "Submit Test", o.yes);
    ask(root, `${o.empty ? "You have not answered this section. " : ""}You cannot come back to section ${o.number} once you leave it.`,
      "Continue", o.yes);
  }

  function askToSubmit(root, o) {
    ask(root, `${missing(o.unanswered)}Once you submit the test you cannot change it.`, "Submit Test", o.yes);
  }

  /* ---- Screens -------------------------------------------------------------------- */

  function brief(root, format, on) {
    const each = inWords(format.typed.secondsPerQuestion);
    show(root, `
      ${top(format, `<span class="oa-clock"></span><button type="button" id="oa-back">Back</button>`)}
      <div class="oa-brief">
        <div class="oa-side">
          <h2>${format.name.split(" — ")[0]}</h2>
          <p class="subtle">A practice paper on this site. Nothing is sent to anyone.</p>
          <dl>
            <div><dt>Test duration</dt><dd>${inWords(format.timeLimitSec)}</dd></div>
            <div><dt>Questions</dt><dd>${format.questionCount}</dd></div>
          </dl>
        </div>
        <div class="oa-main">
          <h2>Instructions</h2>
          <ol>
            <li>The test is timed and cannot be paused once it has started.</li>
            <li>There are ${format.questionCount} sections with one question in each. Every section has ${each}.</li>
            <li>You cannot go back to a section, and time left over is not added to the next.</li>
            <li>Click the blank, type a number and click <b>Save &amp; Proceed</b> before the section ends. An
              answer you have typed but not saved is lost.</li>
            <li>You are asked to confirm before you leave a section. The clock does not stop for that.</li>
            <li>The question says how precise to be. Prefer a plain decimal: fractions such as 5/36 are read
              here, but that the real test takes them is not confirmed.</li>
          </ol>
          <h2>Integrity guidelines</h2>
          <ul>
            <li>Stay in the test window. Leaving it is recorded.</li>
            <li>No help, no calculator, no pasting.</li>
          </ul>
          <fieldset class="oa-opts">
            <legend>For this practice</legend>
            <label class="oa-agree"${canFill() ? "" : " hidden"}><input type="checkbox" id="oa-full"${wantsFull() ? " checked" : ""}>
              <span>Full screen, with a warning if I leave it</span></label>
            <label class="oa-agree"><input type="checkbox" id="oa-pause"${QStore.prefs().oaPause ? " checked" : ""}>
              <span>Lose the first ten seconds of every question to a pause, as one candidate reported</span></label>
          </fieldset>
          <label class="oa-agree"><input type="checkbox" id="oa-agree">
            <span>I have read the guidelines and will keep to them.</span></label>
          <button type="button" class="primary" id="oa-start" disabled>Start Test</button>
        </div>
      </div>`);
    const start = root.querySelector("#oa-start");
    root.querySelector("#oa-agree").addEventListener("change", e => { start.disabled = !e.target.checked; });
    start.addEventListener("click", () => {
      const full = canFill() && root.querySelector("#oa-full").checked, pause = root.querySelector("#oa-pause").checked;
      if (canFill()) QStore.setPref("oaFull", full);
      QStore.setPref("oaPause", pause);
      watch(full);
      on.start({ pauseMs: pause ? PAUSE_MS : 0 });
    });
    root.querySelector("#oa-back").addEventListener("click", on.back);
  }

  /* on: { index, count, html, saved: [bool], waiting, typed, save, submit } */
  function question(root, format, on) {
    const rail = on.saved.map((saved, i) => {
      const state = i >= on.index ? "" : saved ? "saved" : "missed";
      const said = i === on.index ? "current" : i > on.index ? "not open yet" : saved ? "answer saved" : "nothing saved";
      return `<li data-state="${state}"${i === on.index ? ` aria-current="step"` : ""} title="Section ${i + 1}: ${said}">${i + 1}</li>`;
    }).join("");
    show(root, `
      ${top(format, `<span class="oa-clock" role="timer"><b id="countdown"></b><span>left in this section</span></span>
        <button type="button" id="oa-submit">Submit Test</button>`)}
      <div class="oa-alert" id="oa-alert" data-level="" role="status">&nbsp;</div>
      <div class="oa-body">
        <ol class="oa-rail" aria-label="Sections">${rail}</ol>
        <section class="oa-question" aria-label="Question">
          <h2 id="typed-count">Question ${on.index + 1} of ${on.count}</h2>
          <div id="qtext"${on.waiting ? ` class="oa-wait"` : ""}>${on.waiting ? "The next section is loading." : on.html}</div>
        </section>
        <section class="oa-answer">
          <form id="typed-form" autocomplete="off">
            <label for="typed-answer">Your answer</label>
            <input id="typed-answer" type="text" inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Enter a number"${on.waiting ? " disabled" : ""}>
            ${QApp.padKeys()}
            <p id="typed-message" class="warnc" role="status"></p>
            <div class="oa-foot"><button type="button" class="primary" id="oa-save"${on.waiting ? " disabled" : ""}>Save &amp; Proceed</button></div>
          </form>
        </section>
      </div>
      <div class="oa-veil" id="oa-ask" hidden></div>
      <div class="oa-veil guard" hidden><div class="oa-dialog" role="alertdialog" aria-modal="true" aria-label="Warning">
        <p></p><div><button type="button" class="primary"></button></div></div></div>`);
    root.querySelector(".oa-veil.guard button").addEventListener("click", guardClick);
    paintGuard();
    root.querySelector("#typed-answer").value = on.typed || "";
    root.querySelector("#typed-answer").addEventListener("paste", e => e.preventDefault());
    QApp.renderMath(root.querySelector("#qtext"));
    const form = root.querySelector("#typed-form");
    QApp.wirePad(form, root.querySelector("#typed-answer"));
    form.addEventListener("submit", e => e.preventDefault());        // Enter does nothing
    root.querySelector("#oa-save").addEventListener("click", on.save);
    root.querySelector("#oa-submit").addEventListener("click", on.submit);
    const strip = root.querySelector(".oa-rail"), here = strip.children[on.index];
    strip.scrollLeft = here.offsetLeft - strip.clientWidth / 2;
    strip.scrollTop = here.offsetTop - strip.clientHeight / 2;
  }

  /* The clock itself is painted by view-typed.js; this adds the alerts. */
  function paint(root, seconds) {
    const node = root.querySelector("#oa-alert");
    if (!node) return;
    const hit = ALERTS.filter(([from]) => seconds <= from)[0], level = hit ? hit[1] : "";
    if (node.dataset.level === level) return;
    node.dataset.level = level;
    node.textContent = !hit ? "\u00a0" : hit[1] === "now"
      ? "Time is almost up. Save your answer now."
      : "Less than " + hit[0] + " seconds left in this section.";
  }

  return { brief, question, paint, askToMoveOn, askToSubmit, end };
})();
