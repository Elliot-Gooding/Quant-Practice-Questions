/* ============================================================================
   TEST FORMATS
   ----------------------------------------------------------------------------
   A test format is pure data. The test runner reads these fields and nothing
   else — no format id appears anywhere in the app logic — so adding a firm is
   adding an object to this file.

     id             unique slug
     name           shown in the format picker
     questionCount  how many questions the paper has
     timeLimitSec   total time for the whole paper
     optionCount    multiple-choice options per question; a question is only
                    eligible for this format if it has exactly this many
     marking        { correct, incorrect, skipped } points
     navigation     'free'   — jump between questions, review screen before submit
                    'linear' — forward only, no going back
     allowFlagging  whether questions can be flagged for review
     categoryWeights  optional { category: count } — how many questions to draw
                    from each category. Must sum to questionCount. Omit it and
                    the paper is drawn from all eligible questions at random.
     note           optional; shown on the start screen

   A few more optional fields decide WHERE a paper's questions come from and
   how strictly it is sat:

     categories     allow-list: draw only from these categories
     excludeCategories  block-list: draw from anything but these
     maxTime        draw only questions whose target time is at most this many
                    seconds. Keeps long problems out of a fast paper.
     generator      id of a generator (see gen-arithmetic.js). The paper is made
                    fresh every sitting and the bank is not used at all.
     mustAnswer     true — one question at a time, no skipping and no going
                    back: choosing an option is final and moves straight on.
                    Needs navigation: 'linear'. Questions never reached score
                    marking.skipped.

   An INTERVIEW format is a different kind of sitting — spoken-style problems
   with no options, which you mark yourself — and has its own shape:

     interview      { blocks: [{ level, minutes }, ...] }. One opening problem
                    of that level is drawn for each block, with its follow-up.
                    A block whose opening problem you do not solve ends the
                    interview. `minutes` is a guide shown beside the block, not
                    a limit; timeLimitSec is the only clock that stops you.
                    questionCount, optionCount, marking and navigation are not
                    used and can be left out.

   A TYPED format is a paper whose answers are typed numbers, with a separate
   clock for each question instead of one for the paper (view-typed.js):

     typed          { secondsPerQuestion, showWorking }. The clock restarts on every
                    question; time left over is not carried forward, and an
                    answer typed but not saved when it runs out is lost.
                    timeLimitSec must equal questionCount x secondsPerQuestion.
                    optionCount, navigation and allowFlagging are not used.
                    showWorking makes it a drill: after each answer it stops
                    the clock and shows the quickest route before moving on.
     sheet          optional HTML; facts to learn, folded away on the start
                    screen.
     platform       optional, "hackerrank": the real test is sat there, so the
                    start screen also offers HackerRank mode (oa-screen.js).
   ========================================================================== */

QFormats.add([

  {
    id: "maven-oa",
    name: "Maven Securities — Online Assessment",
    questionCount: 18,
    timeLimitSec: 30 * 60,
    optionCount: 5,
    marking: { correct: 1, incorrect: -1, skipped: 0 },
    navigation: "free",
    allowFlagging: true,
    note: `18 questions in 30 minutes. A wrong answer costs a mark, a skip costs
      nothing — so only answer when you can beat a 1-in-5 guess. No calculator,
      no paper.`,

    // The Flow-style drill categories are 4-option today, so this is a guard
    // rather than a filter: it keeps a Maven paper a Maven paper if they ever
    // gain a fifth option.
    excludeCategories: ["mental arithmetic", "sequences", "equations", "cube nets"],

    // categoryWeights deliberately omitted. 130 of the 191 questions in the
    // bank sit in the single category "probability", so weighting by category
    // would fail to fill a paper for no useful reason. Add weights once the
    // bank carries finer-grained categories or tags.
  },

  /* ------------------------------------------------------------------------
     FLOW TRADERS — numerical test (trading roles). Two separate papers.

     Researched November 2026. Flow's own graduate page says only that the
     numerical test "evaluates mental math and sequences". The numbers below
     are the ones published by Trading Interview, which hosts the assessment:

       maths      60 questions in 6 minutes, multiple choice, one at a time,
                  no skipping and no going back. +1 right, -1 wrong, 0 for
                  anything not reached. Integers, decimals and fractions.
       sequences  26 questions in 25 minutes, multiple choice, free
                  navigation. +1 right, -1 wrong, 0 skipped. Number series:
                  find the rule, give the next term.

     NOT confirmed by the host, so treat as best available:
       - four options per question. Two third-party prep sites say four for the
         maths test; nobody states it for sequences, where four is an assumption.
       - no pass mark is published. Reports range from about 60% to 70% of the
         points; one candidate reported advancing on 55 right out of 60.
       - older and regional versions exist: 75 in 10 minutes (typed answers,
         Flow's own old test page), 75 or 80 in 8. If your invitation states a
         different length, change questionCount and timeLimitSec to match.
     --------------------------------------------------------------------- */

  {
    id: "flow-math",
    name: "Flow Traders maths test — 60 in 6",
    questionCount: 60,
    timeLimitSec: 6 * 60,
    optionCount: 4,
    marking: { correct: 1, incorrect: -1, skipped: 0 },
    navigation: "linear",
    mustAnswer: true,
    allowFlagging: false,
    generator: "arithmetic-sprint",
    note: `60 questions in 6 minutes — six seconds each. One at a time: picking
      an option is final and moves you on, and you cannot skip. A wrong answer
      costs a mark; a question you never reach costs nothing, so a sure answer
      slowly beats a guess quickly. No calculator. The questions are modelled
      on the host's own practice test; the ones written with * are for
      estimating, not working out. Four options is the reported count, not a
      confirmed one.`,
  },

  {
    id: "flow-sequences",
    name: "Flow Traders sequences test — 26 in 25",
    questionCount: 26,
    timeLimitSec: 25 * 60,
    optionCount: 4,
    marking: { correct: 1, incorrect: -1, skipped: 0 },
    navigation: "free",
    allowFlagging: true,
    generator: "number-series",
    note: `26 number series in 25 minutes: find the rule, pick the next term.
      Free navigation, so bank the quick ones and come back. A wrong answer
      costs a mark and a skip costs nothing — leave it blank unless you have
      found a rule that fits every term. Pen and paper are allowed, a
      calculator is not. Easier series come first here; the real order is not
      published. Four options is an assumption; the host does not say.`,
  },

  /* ------------------------------------------------------------------------
     MAKO — aptitude test. Researched December 2026.

     From a sitting in November 2026, and matching what prep sites say:
       - 37 multiple-choice questions in 15 minutes, one clock, no calculator.
       - one at a time: an answer is locked once you move on.
       - mental arithmetic, small integer equations, number sequences, quick
         probability, logic and cube nets.

     NOT published by Mako, so the choices here are judgements:
       - no penalty for a wrong answer. Prep sites say so.
       - five options a question. Prep sites disagree between four and five.
       - the mix of topics, set by categoryWeights below.

     Harder than the real test on purpose. The arithmetic, equations, sequences
     and nets are in questions-mako.js, enough for three papers with none
     repeated; maxTime lets in only the quicker of the bank's other questions.
     --------------------------------------------------------------------- */

  {
    id: "mako-aptitude",
    name: "Mako aptitude test, harder — 37 in 15",
    questionCount: 37,
    timeLimitSec: 15 * 60,
    optionCount: 5,
    marking: { correct: 1, incorrect: 0, skipped: 0 },
    navigation: "linear",
    mustAnswer: true,
    allowFlagging: false,
    maxTime: 100,
    categoryWeights: {
      "mental arithmetic": 8, "sequences": 8, "equations": 7, "cube nets": 4,
      "logic": 3, "probability": 3, "number theory": 2, "combinatorics": 2,
    },
    note: `37 questions in 15 minutes, about 24 seconds each. Picking an option is final and
      moves you on. A wrong answer costs nothing, so guess and move on once a question passes
      40 seconds. No calculator. The length and rules follow the real test, but these questions
      are harder on purpose, so expect a lower score here.`,
  },

  /* ------------------------------------------------------------------------
     WINCENT — first quant interview. Researched November 2026.

     From the invitation Wincent sends, and its own careers pages:
       - 45 minutes online with one of the quant team, on problems "slightly
         more complex" than the online test.
       - three blocks of progressively harder questions. You reach the next
         block only by correctly solving the question(s) of the one before, so
         the interview lasts anywhere from 10 to 45 minutes.
       - they are watching how you work with clues, your approach, and how you
         react; reasoning aloud counts for more than a fast answer.
       - topics: probability, expected value, combinatorics, logic puzzles,
         mental maths. Candidates report problems read aloud over a video call.

     NOT published, so the numbers below are judgements:
       - how many questions a block has. Here: one problem and one follow-up.
       - whether the follow-up gates the next block. Here only the opening
         problem does.
       - how long a block lasts. 10 / 15 / 20 minutes is a guide that adds up
         to 45; only the 45-minute clock stops you.
       - whether a problem solved only after clues still counts. Here it does,
         and the clues you took are recorded.
     --------------------------------------------------------------------- */

  {
    id: "wincent-interview",
    name: "Wincent quant interview — three gated blocks",
    timeLimitSec: 45 * 60,
    interview: {
      blocks: [
        { level: 1, minutes: 10 },
        { level: 2, minutes: 15 },
        { level: 3, minutes: 20 },
      ],
    },
    note: `Three blocks, each harder than the last: one problem, then a follow-up
      that changes it. Talk your reasoning through out loud, as you would to
      the interviewer, and ask for a clue when you are stuck rather than
      sitting in silence — how you use clues is part of what they watch. You
      mark yourself against the answer. Miss a block's opening problem and the
      interview ends there, as the real one would.`,
  },

  /* ------------------------------------------------------------------------
     FIVE RINGS — trading online assessment. Researched December 2026.

     From the invitation itself: HackerRank, called "Quant Trading Screen
     (2026-2027)", 17 minutes, one sitting, cannot be paused.

     Consistently reported by candidates and prep sites for the 2026 and 2027
     cycles, but not published by Five Rings:
       - 17 questions, each with its own fixed minute. The clock restarts on
         every question, so finishing early buys nothing. (19 up to 2025.)
       - you type a number; there are no options.
       - you must press "Save and proceed" before the minute is up. An answer
         typed but not saved is lost.
       - the precision wanted is stated in the question, and an answer near
         enough at that precision counts.
       - no calculator. No coding and no finance.
       - topics: mental maths, estimation (logs, roots, powers), counting,
         number theory, geometry, calculus, some probability.

     Uncertain, so the choices here are judgements:
       - how near is near enough. Less than one step of the stated precision is
         the rule one prep site uses in its replica.
       - no penalty for a wrong answer. Reported, never confirmed.
       - the mix of topics, set by categoryWeights below.
       - one report has about ten seconds lost to a forced pause at the start of
         each question. If yours does that, practise with secondsPerQuestion 50
         and timeLimitSec 17 * 50.
       - no pass mark is published.
     --------------------------------------------------------------------- */

  {
    id: "five-rings-oa",
    name: "Five Rings trading screen — 17 in 17",
    questionCount: 17,
    timeLimitSec: 17 * 60,
    typed: { secondsPerQuestion: 60 },
    platform: "hackerrank",
    marking: { correct: 1, incorrect: 0, skipped: 0 },
    categoryWeights: {
      "estimation": 6, "calculus": 2, "geometry": 2, "number theory": 2,
      "combinatorics": 2, "probability": 2, "expected value": 1,
    },
    note: `17 questions with a fixed minute each. Type a number and save it before the
      minute is up: an unsaved answer is lost, spare seconds are not carried over, and you
      cannot go back. The question says how precise to be, and anything less than one step
      of that precision away counts. No penalty for a wrong answer, so always save a guess.
      No calculator.`,
    sheet: `
      <p>Base-10 logs: $\\log 2 = 0.301$, $\\log 3 = 0.477$, $\\log 7 = 0.845$.</p>
      <p>Natural logs: $\\ln 2 = 0.693$, $\\ln 3 = 1.099$, $\\ln 10 = 2.303$.</p>
      <p>$e \\approx 2.718$, $e^3 \\approx 20.1$, $\\frac1e \\approx 0.368$, $\\pi^2 \\approx 9.87$.</p>
      <p>$\\sqrt2 = 1.414$, $\\sqrt3 = 1.732$, $\\sqrt5 = 2.236$, $\\sqrt{10} = 3.162$, $2^{10} = 1024$.</p>
      <p>Close to zero: $\\ln(1+x) \\approx x - \\frac{x^2}{2}$, $e^x \\approx 1 + x + \\frac{x^2}{2}$,
        $\\sqrt{1+x} \\approx 1 + \\frac{x}{2} - \\frac{x^2}{8}$.</p>
      <p>Square roots: $\\sqrt{a^2 + d} \\approx a + \\frac{d}{2a}$.
        Factorials: $\\ln n! \\approx n\\ln n - n + \\frac12\\ln(2\\pi n)$.</p>
      <p>Middle binomial: $\\binom{2m}{m} \\approx \\frac{4^m}{\\sqrt{\\pi m}}$.
        Harmonic sum: $1 + \\frac12 + \\cdots + \\frac1n \\approx \\ln n + 0.577$.</p>
      <p>Primes: 25 below 100, 168 below 1000, 1229 below 10,000; otherwise about $\\frac{n}{\\ln n - 1}$.</p>
      <p>One die: mean 3.5, variance $\\frac{35}{12}$. Within 1, 2, 3 standard deviations: 68%, 95%, 99.7%.
        Average distance of a normal from its mean: $0.8\\sigma$.</p>`,
  },

  /* ------------------------------------------------------------------------
     LAST STEPS — a drill, not a firm's paper. For when you can see the method
     and run out of time landing the number. A minute has to cover reading,
     spotting the method and working it out, so 40 seconds is a generous share
     for this part; bring secondsPerQuestion (and timeLimitSec, 20 times it)
     down to 25 or so as it gets comfortable.
     --------------------------------------------------------------------- */

  {
    id: "last-steps",
    name: "Finish the sum — last-step drill",
    questionCount: 20,
    timeLimitSec: 20 * 40,
    typed: { secondsPerQuestion: 40, showWorking: true },
    marking: { correct: 1, incorrect: 0, skipped: 0 },
    generator: "last-step",
    note: `The method is done; land the number. One or two each of fourteen kinds: two-digit
      products, ratios near 1, pairs over 365, drawing two, adding fractions, awkward divisions,
      multiples of constants, taking and undoing logs, powers of $e$, square and cube roots,
      standard deviations and small powers. The quickest route is shown after
      every answer, with the clock stopped. Only the two-digit products have to be exact, so
      round hard everywhere else.`,
  },

  /* ------------------------------------------------------------------------
     The two formats below are ILLUSTRATIVE. They exist to prove the runner is
     data-driven — note that they exercise four options rather than five, no
     negative marking, and linear navigation. The numbers are plausible, not
     researched: correct them against the real assessments before relying on
     them as practice.
     --------------------------------------------------------------------- */

  {
    id: "optiver-style",
    name: "Optiver-style pattern round (illustrative)",
    questionCount: 20,
    timeLimitSec: 20 * 60,
    optionCount: 4,
    marking: { correct: 1, incorrect: 0, skipped: 0 },
    navigation: "free",
    allowFlagging: true,
    // Still unresearched, so still empty: without this the four-option Flow
    // drill questions would quietly fill it and make it look ready.
    excludeCategories: ["mental arithmetic", "sequences", "equations", "cube nets"],
    note: `No penalty for a wrong answer, so never leave one blank. Illustrative
      numbers — check them against the real assessment.`,
  },

  {
    id: "imc-style",
    name: "IMC-style numerical round (illustrative)",
    questionCount: 15,
    timeLimitSec: 15 * 60,
    optionCount: 5,
    marking: { correct: 1, incorrect: 0, skipped: 0 },
    navigation: "linear",
    allowFlagging: false,
    excludeCategories: ["mental arithmetic", "sequences", "equations", "cube nets"],
    note: `Forward only — once you move on you cannot come back. Illustrative
      numbers — check them against the real assessment.`,
  },

]);
