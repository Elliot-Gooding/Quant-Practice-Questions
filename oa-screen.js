/* ============================================================================
   HACKERRANK MODE — the screens
   ----------------------------------------------------------------------------
   Draws a typed paper the way a sectioned HackerRank test is sat, so that the
   real one holds no surprises. view-typed.js runs the paper and keeps the clock;
   this file only draws. It is a practice screen with its own look: it carries
   none of HackerRank's branding and is not a copy of its artwork.

   WHAT IS COPIED, from HackerRank's candidate help pages (December 2026):
     - an instructions page first, with the duration in the bottom left corner,
       the test format, a declaration to tick, and Start Test;
     - light by default, with a switch to dark in the top right corner;
     - the question on the left and the answer on the right;
     - "Save & Proceed" saves the answer and moves on;
     - a section with a time limit cannot be reopened, and time left over in it
       is not carried forward;
     - an orange alert as time runs down, then a red one;
     - "Submit Test" ends it.

   WHAT IS REPORTED by people who have sat the Five Rings test: one question to
   a section, one minute each, and an answer not saved in time is lost.

   WHAT IS A GUESS, made on the strict side so that the habit is a safe one:
     - the cursor is not put in the box for you, and Enter does not save. Click
       the box, type, click the button;
     - when the alerts come. HackerRank says "the final few minutes" and "almost
       up", which cannot mean the same in a one-minute section. See ALERTS;
     - the row of section numbers down the left-hand side;
     - nothing comes between one section and the next. One candidate reported a
       pause of about ten seconds that ate into the minute.
   ========================================================================== */

const QOaScreen = (function () {

  const ALERTS = [[10, "now"], [20, "soon"]];      // seconds left, most urgent first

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
            <li>Type a number and click <b>Save &amp; Proceed</b> before the section ends. An answer you have
              typed but not saved is lost.</li>
            <li>The question says how precise to be. Decimals, fractions such as 5/36 and 3.2e7 are all read.</li>
          </ol>
          <label class="oa-agree"><input type="checkbox" id="oa-agree">
            <span>I will sit this in one go, on my own, with no calculator.</span></label>
          <button type="button" class="primary" id="oa-start" disabled>Start Test</button>
        </div>
      </div>`);
    const start = root.querySelector("#oa-start");
    root.querySelector("#oa-agree").addEventListener("change", e => { start.disabled = !e.target.checked; });
    start.addEventListener("click", on.start);
    root.querySelector("#oa-back").addEventListener("click", on.back);
  }

  /* on: { index, count, html, saved: [bool], save, submit } */
  function question(root, format, on) {
    const last = on.index === on.count - 1;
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
          <div id="qtext">${on.html}</div>
        </section>
        <section class="oa-answer">
          <form id="typed-form" autocomplete="off">
            <label for="typed-answer">Your answer</label>
            <input id="typed-answer" type="text" inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false">
            ${QApp.padKeys()}
            <p id="typed-message" class="warnc" role="status"></p>
            <div class="oa-foot"><button type="button" class="primary" id="oa-save">${last ? "Save &amp; Finish" : "Save &amp; Proceed"}</button></div>
          </form>
        </section>
      </div>`);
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

  return { brief, question, paint };
})();
