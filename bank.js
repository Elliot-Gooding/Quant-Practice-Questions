/* ============================================================================
   REGISTRIES
   ----------------------------------------------------------------------------
   QBank    — the question bank. Every file in questions/ calls QBank.add([...]).
   QFormats — test formats. formats.js calls QFormats.add([...]).
   QGenerators — question generators, for formats whose papers are made fresh
              each sitting rather than drawn from the bank (a mental-arithmetic
              sprint, say). gen-arithmetic.js calls QGenerators.add({...}).

   This file must load before either. There is no auto-discovery: file:// blocks
   fetch(), so a <script> tag in index.html is the only way to load a local file
   without a build step or a server.

   ----------------------------------------------------------------------------
   QUESTION SCHEMA

     id          required, unique string
     category    required
     difficulty  1 easy | 2 medium | 3 hard
     time        target seconds; the practice timer warns past this
     question    required; HTML, with LaTeX in $inline$ or $$display$$
     hint        optional
     solution    optional

   All of the following are OPTIONAL. A question without them is free-response
   and practice-only; it is silently skipped by test mode.

     options     array of strings, same HTML + LaTeX rules as the question text
     answer      0-based index into options, of the correct one
     tags        array of strings, e.g. ['linearity', 'bayes']. Finer-grained
                 than category, and filterable.
     source      which firm or assessment the question is modelled on

   A question can instead take a TYPED number (see
   questions/questions-five-rings.js). It has no options:

     numeric      { value, unit } — the true value, and the size of one step of
                  the precision the question asks for: 1 for "nearest integer",
                  0.01 for "2 decimal places". An answer is right when it is
                  less than one step away from the value.
     breakdown    optional; what the results table and the Stats tab call this
                  kind of question. Falls back to the category.

   Three more optional fields belong to free-response questions written for a
   spoken interview (see questions/questions-wincent.js). Practice ignores them;
   the mock interview on the Test tab is built on them.

     hints        array of clues, in the order an interviewer would give them.
                  `hint` should repeat the first.
     shortAnswer  the bare answer, shown for self-marking before the solution
     interview    { level, followUp, twist } — marks the question as the opening
                  problem of an interview block. `level` is 1, 2 or 3;
                  `followUp` is the id of the question asked once this one is
                  solved; `twist` is that follow-up as it would be put in the
                  room, leaning on the problem already on the table.

   Backslashes double inside backticks: \\frac, \\binom, \\sqrt.
   ========================================================================== */

const QBank = (function () {

  const questions = [];
  const byId = new Map();

  // Load-time complaints (duplicate ids, malformed entries). Collected rather
  // than thrown so one bad question never blanks the page; the bank view and
  // the validator both read this.
  const problems = [];

  let legacyAbsorbed = false;

  function problem(kind, message, id) {
    problems.push({ kind, message, id: id || null });
  }

  /* Add an array of question objects. Called once per bank file. */
  function add(list) {
    if (!Array.isArray(list)) {
      problem("bad-call", "QBank.add() expects an array, got " + typeof list);
      return;
    }
    for (const q of list) {
      if (!q || typeof q !== "object") {
        problem("bad-question", "Skipped an entry that is not an object");
        continue;
      }
      if (!q.id) {
        problem("missing-id", "Skipped a question with no id: " +
          String(q.question || "").slice(0, 60));
        continue;
      }
      if (byId.has(q.id)) {
        problem("duplicate-id", "Duplicate id, kept the first: " + q.id, q.id);
        continue;
      }
      byId.set(q.id, q);
      questions.push(q);
    }
  }

  /* Back-compatibility: a bank file written the old way declares a bare global
     `const QUESTIONS = [...]` instead of calling add(). Only one such file can
     exist (a second would be a redeclaration SyntaxError), but a single one
     still works. Absorbed lazily, after every script has run. */
  function absorbLegacyGlobal() {
    if (legacyAbsorbed) return;
    legacyAbsorbed = true;
    let legacy;
    try { legacy = QUESTIONS; } catch (e) { return; }   // not declared anywhere
    if (Array.isArray(legacy) && legacy.length) add(legacy);
  }

  function all() {
    absorbLegacyGlobal();
    return questions;
  }

  function get(id) {
    absorbLegacyGlobal();
    return byId.get(id) || null;
  }

  function has(id) {
    absorbLegacyGlobal();
    return byId.has(id);
  }

  function size() {
    return all().length;
  }

  function categories() {
    return [...new Set(all().map(q => q.category).filter(Boolean))].sort();
  }

  /* Every distinct tag in the bank, with how many questions carry it. */
  function tags() {
    const counts = new Map();
    for (const q of all())
      if (Array.isArray(q.tags))
        for (const t of q.tags) counts.set(t, (counts.get(t) || 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([tag, count]) => ({ tag, count }));
  }

  /* filter({ category, difficulty, tags, ids })
     Every criterion is optional and they combine with AND. `tags` requires ALL
     of the listed tags, which is what makes stacking them useful. */
  function filter(opts) {
    const o = opts || {};
    const wantTags = Array.isArray(o.tags) ? o.tags.filter(Boolean) : [];
    const wantIds = o.ids ? new Set(o.ids) : null;
    return all().filter(q => {
      if (o.category && q.category !== o.category) return false;
      if (o.difficulty && String(q.difficulty) !== String(o.difficulty)) return false;
      if (wantIds && !wantIds.has(q.id)) return false;
      if (wantTags.length) {
        if (!Array.isArray(q.tags)) return false;
        for (const t of wantTags) if (!q.tags.includes(t)) return false;
      }
      return true;
    });
  }

  /* ---- Multiple choice -------------------------------------------------- */

  function isMultipleChoice(q) {
    return !!q && Array.isArray(q.options) && q.options.length > 0;
  }

  /* ---- Typed answers ------------------------------------------------------- */

  function isTyped(q) {
    return !!q && !isMultipleChoice(q) && !!q.numeric &&
      Number.isFinite(q.numeric.value) && q.numeric.unit > 0;
  }

  /* The number someone typed, or null if it is not one. Takes decimals,
     fractions (5/36), powers of ten (3.2e7), percentages (12%) and thousands
     commas (2,600,000). */
  function parseTyped(text) {
    const t = String(text === undefined || text === null ? "" : text)
      .replace(/[\s,\u202f]/g, "").replace(/\u2212/g, "-");
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?:\/(\d+\.?\d*|\.\d+))?(%)?$/i.exec(t);
    if (!m) return null;
    let v = Number(m[1]);
    if (m[2] !== undefined) v /= Number(m[2]);
    if (m[3]) v /= 100;
    return Number.isFinite(v) ? v : null;
  }

  /* Right when less than one step of the stated precision from the true value.
     The hair taken off the step keeps an answer exactly one step out wrong,
     whatever the floating point does. */
  function markTyped(q, value) {
    return value !== null && Math.abs(value - q.numeric.value) < q.numeric.unit * (1 - 1e-9);
  }

  /* Why a question cannot appear in a paper of this format, or null if it can.
     Shared by the test runner, the bank view and the validator, so all three
     agree on what "eligible" means. */
  function ineligibleReason(q, format) {
    // An interview format draws opening problems of the levels its blocks ask
    // for, each with a follow-up to go with it. Options never come into it.
    if (format.interview) {
      if (!isInterviewProblem(q)) return "not the opening problem of an interview block";
      if (!format.interview.blocks.some(b => b.level === q.interview.level))
        return "interview level " + q.interview.level + " is not one this format asks for";
      return null;
    }
    // A format can fence its pool by category: `categories` is an allow-list,
    // `excludeCategories` a block-list. Neither set means every category.
    if (Array.isArray(format.categories) && format.categories.indexOf(q.category) === -1)
      return "category \"" + q.category + "\" is not one this format draws from";
    if (Array.isArray(format.excludeCategories) && format.excludeCategories.indexOf(q.category) !== -1)
      return "category \"" + q.category + "\" is excluded from this format";
    if (format.maxTime && !(q.time <= format.maxTime))
      return "target time is over " + format.maxTime + " seconds";
    if (format.typed) return isTyped(q) ? null : "no typed answer";
    if (!isMultipleChoice(q)) return "no options";
    if (q.options.length !== format.optionCount)
      return "has " + q.options.length + " options, format needs " + format.optionCount;
    if (typeof q.answer !== "number" || !Number.isInteger(q.answer))
      return "no integer answer index";
    if (q.answer < 0 || q.answer >= q.options.length)
      return "answer index " + q.answer + " is out of range";
    return null;
  }

  /* ---- Interview problems --------------------------------------------------- */

  /* A free-response question that opens an interview block: it has a level, a
     short answer to mark against, and a follow-up that exists and has one too. */
  function isInterviewProblem(q) {
    if (!q || isMultipleChoice(q) || !q.interview || typeof q.interview !== "object") return false;
    if ([1, 2, 3].indexOf(q.interview.level) === -1 || !q.shortAnswer) return false;
    const next = byId.get(q.interview.followUp);
    return !!next && !isMultipleChoice(next) && !!next.shortAnswer;
  }

  function interviewProblems(level) {
    return all().filter(q => isInterviewProblem(q) && q.interview.level === level);
  }

  function isEligible(q, format) {
    return ineligibleReason(q, format) === null;
  }

  /* A generated format draws nothing from the bank, so nothing is eligible. */
  function eligible(format) {
    if (format.generator) return [];
    return all().filter(q => isEligible(q, format));
  }

  function getProblems() {
    absorbLegacyGlobal();
    return problems.slice();
  }

  return {
    add, all, get, has, size,
    categories, tags, filter,
    isMultipleChoice, isTyped, parseTyped, markTyped, isEligible, ineligibleReason, eligible,
    isInterviewProblem, interviewProblems,
    problems: getProblems,
  };
})();


const QFormats = (function () {

  const formats = [];
  const byId = new Map();
  const problems = [];

  const NAVIGATIONS = ["free", "linear"];

  function problem(message, id) {
    problems.push({ kind: "bad-format", message, id: id || null });
  }

  /* Reject a malformed format at load rather than letting the runner meet it
     later, when a missing optionCount would just silently match nothing. */
  function check(f) {
    if (!f || typeof f !== "object") return "not an object";
    if (!f.id) return "no id";
    if (byId.has(f.id)) return "duplicate id: " + f.id;
    if (!f.name) return "no name";
    // An interview format has blocks instead of a question count, and no
    // options, marking or navigation: its questions are free-response.
    if (f.interview !== undefined) {
      const blocks = f.interview && f.interview.blocks;
      if (!Array.isArray(blocks) || !blocks.length) return "interview.blocks must be a non-empty array";
      for (const b of blocks) {
        if (!b || [1, 2, 3].indexOf(b.level) === -1) return "every interview block needs a level of 1, 2 or 3";
        if (!(b.minutes > 0)) return "every interview block needs a positive number of minutes";
      }
      if (!(f.timeLimitSec > 0)) return "timeLimitSec must be a positive number";
      if (f.generator !== undefined) return "an interview format cannot also name a generator";
      return null;
    }
    if (!(f.questionCount > 0)) return "questionCount must be a positive number";
    if (!(f.timeLimitSec > 0)) return "timeLimitSec must be a positive number";
    // A typed format has a clock per question instead of options and
    // navigation. The total is stated too, for display and for the history, so
    // the two are not allowed to disagree.
    if (f.typed !== undefined) {
      if (!f.typed || !(f.typed.secondsPerQuestion > 0)) return "typed.secondsPerQuestion must be a positive number";
      if (f.timeLimitSec !== f.questionCount * f.typed.secondsPerQuestion)
        return "timeLimitSec must be questionCount x typed.secondsPerQuestion";
    }
    else if (!(f.optionCount >= 2)) return "optionCount must be at least 2";
    if (!f.marking || typeof f.marking !== "object") return "no marking object";
    for (const k of ["correct", "incorrect", "skipped"])
      if (typeof f.marking[k] !== "number") return "marking." + k + " must be a number";
    if (!f.typed && NAVIGATIONS.indexOf(f.navigation) === -1)
      return "navigation must be one of: " + NAVIGATIONS.join(", ");
    for (const k of ["categories", "excludeCategories"]) {
      if (f[k] === undefined) continue;
      if (!Array.isArray(f[k]) || !f[k].length || f[k].some(c => typeof c !== "string" || !c))
        return k + " must be a non-empty array of category names";
    }
    if (f.maxTime !== undefined && !(f.maxTime > 0)) return "maxTime must be a positive number of seconds";
    if (f.platform !== undefined && !(f.typed && f.platform === "hackerrank"))
      return "platform can only be \"hackerrank\", on a typed format";
    if (f.generator !== undefined && (typeof f.generator !== "string" || !f.generator))
      return "generator must be the id of a question generator";
    if (f.mustAnswer && f.navigation !== "linear")
      return "mustAnswer needs navigation: \"linear\"";
    if (f.categoryWeights) {
      const sum = Object.values(f.categoryWeights).reduce((a, b) => a + b, 0);
      if (sum !== f.questionCount)
        return "categoryWeights sum to " + sum + ", need " + f.questionCount;
    }
    return null;
  }

  function add(list) {
    if (!Array.isArray(list)) {
      problem("QFormats.add() expects an array, got " + typeof list);
      return;
    }
    for (const f of list) {
      const bad = check(f);
      if (bad) { problem(bad, f && f.id); continue; }
      byId.set(f.id, f);
      formats.push(f);
    }
  }

  return {
    add,
    all: () => formats,
    get: id => byId.get(id) || null,
    problems: () => problems.slice(),
  };
})();


/* ============================================================================
   GENERATORS
   ----------------------------------------------------------------------------
   A generator makes multiple-choice questions on demand. A format that names
   one (format.generator = its id) gets a brand new paper every sitting and
   never touches the bank. A generator is:

     id      unique slug, referenced from formats.js
     name    shown in the Bank view
     make(count, rand)
             returns `count` question objects in the bank's own schema (id,
             category, question, options, answer, solution ...). `rand` is an
             optional () => [0,1) source so a paper can be reproduced.
     remember(question)
             optional. A short string that identifies the question. If present,
             the ones asked lately are kept and passed to make() as a third
             argument, a Set to steer clear of.

   A generator for a TYPED format (gen-finish.js) makes typed questions instead:
   numeric, shortAnswer and solution, with check = { expr } to work out again.

   Each multiple-choice question also carries
     check   { expr, value, options } — the sum as plain text, the keyed value,
             and each option's value, so an independent evaluator can re-mark
             it. validate.js and tests.html both do exactly that.
   ========================================================================== */

const QGenerators = (function () {

  const generators = [];
  const byId = new Map();
  const problems = [];

  function add(g) {
    const bad = !g || typeof g !== "object" ? "not an object"
      : !g.id ? "no id"
      : byId.has(g.id) ? "duplicate id: " + g.id
      : typeof g.make !== "function" ? "no make(count) function"
      : null;
    if (bad) { problems.push({ kind: "bad-generator", message: bad, id: g && g.id || null }); return; }
    byId.set(g.id, g);
    generators.push(g);
  }

  return {
    add,
    all: () => generators,
    get: id => byId.get(id) || null,
    problems: () => problems.slice(),
  };
})();


/* Node (validate.js) loads this file with require(); browsers ignore it. */
if (typeof module !== "undefined" && module.exports) module.exports = { QBank, QFormats, QGenerators };
