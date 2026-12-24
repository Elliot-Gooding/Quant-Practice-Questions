# Quant practice

A practice tool for quant trading interview questions. Static files, no build
step, no dependencies. Open `index.html` in a browser — `file://` is fine.

Five tabs:

| | |
|---|---|
| **Practice** | one question at a time, at random, in order, or only what you got wrong |
| **Test** | a timed mock paper under a firm's assessment format, typed or multiple choice, or a mock interview |
| **Market** | a market-making game: quote a bid and an ask to traders who may know more than you |
| **Stats** | what your history adds up to, a score trend for each paper, plus export/import/reset |
| **Bank** | the health of the question bank and what still needs writing |

KaTeX is loaded from a CDN. Offline, maths falls back to raw `$...$` text and
the footer says so; nothing else is affected.

## Adding questions

Put a file in `questions/`, have it call `QBank.add([...])`, and add one
`<script>` tag to `index.html` next to the others. That is the whole procedure.
There is no auto-discovery — `file://` blocks `fetch()`, so a script tag is the
only way to load a local file without a build step or a server.

```js
QBank.add([
  {
    id: "unique-slug",        // required, unique across every bank file
    category: "probability",  // required; new categories appear in the filter
    difficulty: 2,            // 1 easy, 2 medium, 3 hard
    time: 120,                // target seconds; the practice timer warns past it
    question: `text`,         // required; HTML, with LaTeX in $x$ or $$x$$
    hint: `text`,
    solution: `text`,

    // All optional. With options + answer the question becomes multiple
    // choice and can appear in a paper; without them it stays free-response
    // and the multiple-choice papers skip it.
    options: [`a`, `b`, `c`, `d`, `e`],
    answer: 2,                // 0-based index into options
    tags: ["bayes", "symmetry"],
    source: "Maven OA",
  },
]);
```

A question can take a typed number instead of options. Leave out `options` and
`answer`, and give it these; Practice then shows a box and marks it for you:

```js
    question: `What is $\\sqrt{2000}$, to 1 decimal place?`,
    numeric: { value: 44.72135955, unit: 0.1 },   // true value, and one step of
                                                  //   the precision asked for
    shortAnswer: `44.7`,                          // must start with the number
    breakdown: "roots",                           // optional; its name in the
                                                  //   results and on Stats
```

An answer is right when it is less than one `unit` from `value`. So "nearest
integer" takes the whole number either side of 44.72, while a question whose
answer is exactly 44 takes only 44.

Use backticks so you can write multi-line text and quotes freely, and **double
every backslash** inside them: `\\frac`, `\\binom`, `\\sqrt`.

Tags are printed above the question in Practice, so never tag a question with
the idea that solves it. The arithmetic bank tags only the number type and the
operation; the sequences carry no tags at all.

Option order in source does not matter — the app shuffles options every time a
question is shown, so repetition teaches the answer rather than its position.
Writing them in ascending order keeps the file readable.

## Test formats

A format is data, in `formats.js`. Nothing in the app knows which firm it is
running, so adding one is adding an object:

```js
{
  id: "maven-oa",
  name: "Maven Securities — Online Assessment",
  questionCount: 18,
  timeLimitSec: 30 * 60,
  optionCount: 5,                                    // eligibility is by this alone
  marking: { correct: 1, incorrect: -1, skipped: 0 },
  navigation: "free",                                // or "linear", forward only
  allowFlagging: true,
  categoryWeights: { probability: 10, logic: 8 },    // optional; must sum to questionCount
  note: `Shown on the start screen.`,
}
```

A question is eligible for a format when it has exactly `optionCount` options
and an in-range `answer`. Where there are not enough, the start screen offers a
shortened paper with the time scaled pro rata.

Five more optional fields say where a paper's questions come from and how
strictly it is sat:

```js
categories: ["sequences"],              // allow-list: draw only from these
excludeCategories: ["sequences"],       // block-list: draw from anything else
maxTime: 100,                           // leave out questions with a longer target time
generator: "arithmetic-sprint",         // make the paper fresh each sitting;
                                        //   the bank is not used at all
mustAnswer: true,                       // one at a time, no skipping, no going
                                        //   back: an answer is final and moves on
```

An interview is a different kind of sitting and has its own shape — blocks
instead of a question count, and no options, marking or navigation:

```js
{
  id: "wincent-interview",
  name: "Wincent quant interview — three gated blocks",
  timeLimitSec: 45 * 60,
  interview: { blocks: [{ level: 1, minutes: 10 }, { level: 2, minutes: 15 }, { level: 3, minutes: 20 }] },
}
```

It draws one free-response problem of each block's level; see [Wincent](#wincent).

A paper of typed answers has a clock for each question instead of one for the
paper, and no options or navigation; see [Five Rings](#five-rings):

```js
{
  id: "five-rings-oa",
  name: "Five Rings trading screen — 17 in 17",
  questionCount: 17,
  timeLimitSec: 17 * 60,                 // must be questionCount x the line below
  typed: { secondsPerQuestion: 60 },
  marking: { correct: 1, incorrect: 0, skipped: 0 },
  sheet: `<p>Facts to learn, folded away on the start screen.</p>`,
}
```

Add `showWorking: true` inside `typed` and it becomes a drill: after each answer
the clock stops and the quickest route is shown before the next question. A
typed format can name a `generator` too, as the last-step drill does.

The Optiver and IMC formats that ship are **illustrative** — plausible numbers,
not researched. Correct them before relying on them.

## Mako

**Mako aptitude test, harder** is 37 questions in 15 minutes, multiple choice, one
at a time with no going back. The length, the rules and the topics follow a sitting
in November 2026. The questions are harder than the real ones on purpose.

| | questions | from |
|---|---|---|
| mental arithmetic, sequences, equations, cube nets | 8, 8, 7, 4 | `questions-mako.js` |
| logic, probability, number theory, combinatorics | 3, 3, 2, 2 | the rest of the bank, target time 100 seconds or less |

`questions-mako.js` holds three papers' worth, and questions you have not seen come
first, so the first three sittings repeat none of it. Mako does not publish the mix
of topics, the number of options (five here) or the marking (no penalty here).

## Flow Traders

Flow's numerical test for trading roles is two separate papers, and both are on
the Test tab.

| | maths test | sequences test |
|---|---|---|
| length | 60 questions, 6 minutes | 26 questions, 25 minutes |
| content | integers, decimals, fractions; + − × ÷ | number series: give the next term |
| navigation | one at a time, no skipping, no going back | free; skip and return |
| marking | +1 right, −1 wrong, 0 not reached | +1 right, −1 wrong, 0 skipped |
| questions here | generated fresh every sitting | generated fresh every sitting |

Those figures are the ones published by Trading Interview, which hosts the
assessment (researched November 2026). Flow's own careers page says only that
the test covers mental math and sequences. Three things are **not** confirmed
and are flagged as such in `formats.js`:

- **Four options per question.** Two prep sites report four for the maths test.
  Nothing public states the count for sequences; four is an assumption.
- **The pass mark.** None is published. Reports run from about 60% to 70% of
  the marks.
- **Which version you get.** Older and regional versions are reported as 75 in
  10 minutes (typed answers), and 75 or 80 in 8. If your invitation states a
  length, change `questionCount` and `timeLimitSec` in `formats.js` to match.

The maths paper comes from `gen-arithmetic.js`, not the bank: sixty new
questions each time, so there is nothing to memorise. Its question kinds, wording
and difficulty are modelled on 55 questions copied from a sitting of the host's
own practice test (November 2026), in the proportions seen there:

| kind | example |
|---|---|
| whole numbers + − | `863 − 339 = ?` |
| two-digit × | `47 × 43 = ?` |
| missing whole number | `49 × ? = 343`, `52 ÷ ? = 65` |
| missing decimal | `4.9 ÷ ? = 0.7`, `? × 0.12 = 18` |
| decimals | `5.6 × 0.8 = ?`, `0.55 − 0.026 = ?` |
| decimal × decimal | `10.7 * 13.2 = ?` |
| three-way × | `0.6 * 70 * 5,000 = ?` |
| percentages | `36 is …% of 80` |
| fractions | `12/32 + 15/16 = ?`, `15 ÷ 5/6 = ?` |
| missing fraction | `7/9 − ? = 5/18` |

Most are a times-table fact or a short sum with the decimal point moved or one
number hidden. The two kinds written with `*` are the slow ones, and their wrong
options are spaced about a tenth of the answer apart so that an estimate settles
them. The answer options were not part of what was copied, so they are a guess:
four of them, the wrong ones built from common slips (a decimal point a place
out, a digit changed, the wrong operation), with the right answer as likely to
be the smallest option as the largest.

An earlier version of this generator was written from public descriptions alone
and was much harder than the real thing. Sittings recorded before the change
are still on the Stats tab under their old kinds; they are not comparable.

Generated questions are not written to the per-question history — they are
never seen again — but the paper is, with a breakdown by kind on the results
screen. To guard against a double-click answering a question you have not read,
an answer within a quarter of a second of the question appearing is ignored.

`questions-flow-arithmetic.js` is the companion to that paper, for the Practice
tab: 127 questions, each one a different mental-arithmetic technique, with the
hint naming the shortcut and the solution working it. Learn the moves there,
drill them on the generated paper.

The sequences paper comes from `gen-sequences.js`: 27 rule families (constant
and changing differences, ratios, recurrences, two rules interleaved or taking
turns, digit tricks, primes and powers), each used at most twice in a paper and
given new numbers every time. Three things hold for every generated series:

- the terms shown and the answer come from the same rule;
- exactly one option is right, and no option repeats a term already shown;
- **no simpler reading gives a different answer.** Before a series is used, a
  set of standard rival rules — constant differences to the third level, a
  constant ratio, "times m plus c", sums and products of earlier terms, two
  interleaved series, two steps taking turns — is fitted to the terms shown,
  and the series is discarded if any rival fits them all but predicts
  something else.

Easier families come first and harder ones last. That ordering is a choice made
here; the real paper's order is not published.

`questions-flow-sequences.js` is the Practice-tab companion: 48 worked series,
each with a different rule, a hint and a solution. The timed paper does not draw
on it. The last 18 use rules that are not among the generated paper's families
either — rules on digits, on positions, or on more than one earlier term.

### Tracking the timed papers

Each paper you have sat gets a panel on the Stats tab: the score at every
sitting as a line, the latest and best scores, and a table of accuracy and
seconds per answer by kind of question (`decimals ÷`, `fractions −`,
`recurrences` …) for the last five sittings beside the all-time figures. Under
the table it names the kind that is currently least accurate and the one that
is slowest, which is usually where the next few marks are.

## Wincent

The **Wincent quant interview** on the Test tab is a mock of Wincent's first
quant interview, not a paper. What is known about the real one, from the
invitation Wincent sends and its careers pages:

- 45 minutes online with one of the quant team, on problems "slightly more
  complex" than the online test.
- Three blocks of progressively harder questions. You reach the next block only
  by solving the one before, so it lasts anywhere from 10 to 45 minutes.
- They watch how you work with clues and how you reason aloud; a fast answer
  matters less.
- Probability, expected value, combinatorics, logic and mental maths.

How the mock runs:

- One problem per block, at levels easy, medium and hard, then a **follow-up**
  that changes the problem you have just solved.
- No options. **Ask for a clue** whenever you are stuck; clues come one at a
  time, in the order an interviewer would give them, and the number you took is
  recorded.
- **Check my answer** shows the bare answer, and you mark yourself. Say your
  answer out loud first.
- Miss a block's opening problem and the interview ends there. You can carry on
  for practice, but nothing after that point is scored.
- The 45-minute clock is the only one that stops you. The time beside each block
  (10, 15 and 20 minutes) is a guide.
- The results give every problem with its answer, full solution and clues, and
  the mock gets a panel on the Stats tab: parts solved out of six at each
  sitting, with accuracy and time by block.

Not published by Wincent, so decided here: one problem and one follow-up per
block; only the opening problem gates the next block; a problem solved after
clues still counts. Change `formats.js` if your interviewer says otherwise.

The problems are in `questions/questions-wincent.js`: 60 pairs, twenty at each
level. They are written in the style of the interview and are not a record of
what Wincent asks; two are modelled on problems candidates have reported. All
120 questions are also ordinary free-response questions in Practice — filter by
the tag `interview` to work through them — and none can be drawn into a
multiple-choice paper. A mock takes problems you have not attempted first, so
practising them one by one uses up fresh material for the mock.

To add a problem, write two free-response questions, give both a `shortAnswer`
and a `hints` array, and put `interview: { level, followUp, twist }` on the
first. `node validate.js` checks the link.

## Five Rings

The **Five Rings trading screen** on the Test tab is a mock of the online
assessment for the trading internship (researched December 2026).

| | |
|---|---|
| length | 17 questions, 17 minutes |
| clock | one fixed minute per question; spare seconds are not carried over |
| answers | typed; you must save before the minute is up or the answer is lost |
| precision | stated in the question; close enough at that precision counts |
| navigation | forward only |
| marking | +1 right, 0 wrong, 0 skipped — so always save a guess |
| allowed | no calculator |

Only the platform (HackerRank), the 17 minutes and the single sitting come from
the invitation. The rest is what candidates and prep sites consistently report
for the 2026 and 2027 cycles. These points are less certain:

- **How close is close enough.** The mock takes anything less than one step of
  the stated precision away from the true value. That is the rule one prep
  site's replica uses; the real tolerance is not published.
- **No penalty for a wrong answer.** Reported, not confirmed.
- **The mix of topics.** Reports name mental maths, estimation, logs, powers,
  counting, number theory, geometry, calculus and some probability, but no
  proportions. The mix here is a judgement: 6 estimation, 2 each of calculus,
  geometry, number theory, counting and probability, 1 expected value.
- **A pause before each question.** One report has about ten seconds of every
  minute lost this way. To practise for that, set `secondsPerQuestion` to 50 and
  `timeLimitSec` to `17 * 50` in `formats.js`.
- **The pass mark.** None is published.

The results show which answers were typed but never saved and whether they would
have been right, since that is a different mistake from not knowing.

The questions are in `questions/questions-five-rings.js`. They are written in
the style of the test and are not a record of what Five Rings asks. Most cannot
be worked out exactly in a minute; the solution shows the shortcut that gets
close enough. Plain multiplication is left out, since the Flow file covers it. A
paper takes questions you have not attempted first, so there are ten papers
before anything repeats. To work through them one at a time, filter Practice
by the tag `five rings`.

### HackerRank mode

The real test is sat on HackerRank, so the Five Rings panel has a second button
that runs the same paper on a screen that behaves like HackerRank's:

- instructions and integrity guidelines to accept, then the question on the left
  and a blank to click on the right;
- **Save & Proceed**, then a confirmation, because the section cannot be
  reopened. The clock runs on behind it, so allow a second or two;
- an orange and then a red alert as the minute runs down;
- full screen, no pasting, and a warning if you leave the window. The results say
  how often you did. This can be switched off;
- optionally, the ten-second pause before each question that one source reports.

Nothing puts the cursor in the box and Enter does not save. The Stats tab treats
it like any other sitting.

It is not a pixel copy and carries no HackerRank branding. `oa-screen.js` lists
what is documented by HackerRank, what candidates report, what is disputed and
what is a guess. To offer it on another typed format, add `platform: "hackerrank"`.

### The last-step drill

**Finish the sum** on the Test tab is for when you can see the method and run
out of time landing the number. It is twenty calculations at 40 seconds each,
one or two of every kind, with new numbers every sitting:

| kind | example | to |
|---|---|---|
| two-digit × | `14 × 27` | exactly |
| ratio near 1 | `378 / 365` | 2 decimal places |
| pairs over N | `28C2 × 1/365` | 2 decimal places |
| draw two | `39/51 × 26/50`, `13/52 × 13/51` | 2 decimal places |
| add fractions | `3/7 + 2/9` | 2 decimal places |
| awkward ÷ | `37 / 53` | 2 decimal places |
| × a constant | `45 ln 2` | nearest integer or 1 decimal place |
| undo a log | `10^0.347`, `10^1.34`, `10^−0.66` | nearest integer to 2 decimal places |
| take a log | `log 5800`, `ln 5800` | 1 or 2 decimal places |
| power of e | `e^−0.41` | 1 or 2 decimal places |
| square root | `√1280` | 1 decimal place |
| cube root | `∛450` | 1 decimal place |
| std deviation | `√(180 × 1/6 × 5/6)` | 1 decimal place |
| small powers | `0.85^4`, `1.03^7`, `(5/6)^4`, `1 − (5/6)^4` | 2 decimal places |

Every kind can make at least 400 different questions, and the last 2000 asked are
remembered and avoided, so nothing comes back for a hundred sittings. The list is
kept with the rest of your history and goes into an export.

After every answer it stops the clock and shows the quickest route: the formula
it uses, then one step at a time, down to a number times a single digit, with
the rounding you would do in your head. `gen-finish.js` makes the questions.
`validate.js` works each one out again, checks that the rounded route lands
close enough to be marked right, and checks that every sum written in the
working is true. The Stats tab shows which kind is slowest. When
40 seconds is comfortable, bring `secondsPerQuestion` down in `formats.js`, and
`timeLimitSec` with it.

## Market

A game about adverse selection, the part of market making that a one-line
question cannot show. Eight dice are hidden and you make a market in their
total. Twenty-four traders come one at a time; before each, you name a bid and
an ask. After every third trader a die is turned over.

- **Insiders** have seen all the dice. They buy only if the total is above your
  ask and sell only if it is below your bid, so every trade with one costs you.
- **Uninformed traders** go by the value on the visible dice plus a random
  opinion of their own. On average they pay you half your spread.

You are not told which is which, so every trade is news: a buyer makes a high
total more likely. Your ask can be at most 3 above your bid and you can hold at
most 6, long or short. There are four markets, by how many traders are insiders.

Afterwards the page shows who was an insider, what each kind of trader made or
cost you, what the total was worth after each trade, and what two computer
players made **on the same deal**: one learns from every trade by Bayes' rule,
the other looks at the dice alone. Averages over 1,500 deals each:

| market | insiders | learns from trades | dice alone |
|---|---|---|---|
| Quiet | 15% | +12.5 | +7.9 |
| Mixed | 30% | +11.9 | +0.7 |
| Sharp | 50% | +9.3 | −7.5 |
| Not told | 10, 30 or 50% | +10.6 | +1.5 |

One game varies by about 10 either way, so judge by the average under *Your
games*. Playing the same deal again is not recorded, because you know the total.

The rules are choices made for the game and are not fitted to any real market.
`market.js` holds them and all the arithmetic, and touches no page elements;
`view-market.js` draws it.

## Validating

```
node validate.js                # all issues
node validate.js --errors-only
node validate.js --json
```

Exits non-zero on any error, so it can go straight into a pre-commit hook. It
reports duplicate ids, missing required fields, out-of-range answers, option
counts that match no format, unbalanced `$` delimiters, and any `questions/*.js`
with no `<script>` tag in `index.html`. It finishes with counts by category and
difficulty and how close each format is to a full paper.

It also makes 50 whole papers with every generator and re-marks each question
from scratch — its own parser and its own exact fractions, sharing no code with
the generator — failing if any keyed answer is not the true value or if any
question has other than exactly one correct option. Sequence questions are
re-marked from a second, separately written implementation of each rule family.

The Bank tab runs the identical checks in the browser — both read
`validate-core.js`, so they cannot drift apart.

## Keyboard

| key | |
|---|---|
| `0`–`9` `.` `-` | start typing an answer, on a question that takes a number; `Enter` checks or saves it |
| `n` | next question |
| `p` `←` `→` | previous / move (sequential practice, free-navigation tests) |
| `1`–`8` | choose an option (on an answer-is-final paper this also moves on) |
| `0` `Backspace` | clear the answer (test mode) |
| `h` `s` | hint / solution |
| `g` `m` | self-grade a free-response question: got it / missed it |
| `f` | flag for review (test mode) |
| `r` | review screen, or submit on a linear paper |
| `b` | back to the paper from the review screen |
| `↑` `↓` `Enter` | market game: move both prices by a half; quote |
| `c` `a` | mock interview: ask for a clue / check my answer |
| `y` `n` | mock interview: I had it / I did not |

## On a phone

The same page, laid out for a thumb. Two media queries at the end of the styles
in `index.html` do nearly all of it: one for touch (no keyboard hints, no hover),
one for small screens, upright or on their side. What differs:

- Previous, Hint, Solution and Next (or Flag and Next in a test) sit in a fixed
  row at the bottom, and a test's clock stays at the top as you scroll.
- The category, difficulty and tag filters are behind the **Filters** button,
  and each paper's notes are behind **About this paper**.
- Typed answers bring up the number pad, with `−`, `/` and `×10ⁿ` above it. The
  keyboard stays up from one question to the next.
- A formula too wide for the screen scrolls sideways by itself. `QApp.fitMath()`
  finds those; call it after revealing maths that was hidden.

Practice history is kept by each browser separately. To share it, see
[Syncing devices](#syncing-devices).

## Syncing devices

**Stats → Set up sync** keeps the history on your phone and your laptop in step.
It is optional and personal: someone who has not linked anything keeps their
history in their own browser, and their page never contacts GitHub's API.

The shared copy is `history.json` in a **private** GitHub repository of your own.
The page walks you through making the repository and a key for it, then shows a
code for your phone to scan.

- **Who can touch it.** Only a device with the key. The key should be a
  fine-grained token for that one repository with *Contents: read and write*;
  classic tokens are refused. It stays in the browser's `localStorage`, and is not
  in exports, the synced file or this code. Nothing is sent to a public repository.
- **Merging.** Attempts, tests and market games from every device are joined. *In order* carries
  on from wherever you moved last. Filters and other settings stay per device.
- **Erase all progress** erases on every linked device. The repository keeps old
  versions, so a mistake can be undone from its commit history.
- **A lost phone.** Delete the key on GitHub under Settings → Developer settings →
  Personal access tokens, then link again with a new one.
- **The key expires** after a year. The Stats tab gets an amber dot when syncing
  has stopped, and says why.

`sync.js` talks to GitHub; `QStore.snapshot()` and `QStore.absorb()` do the
merging. `vendor/qrcode.js` draws the code (qrcode-generator 2.0.4, MIT).

## What gets recorded

An attempt is recorded when you answer a multiple-choice or typed question, self-grade,
or read the solution. Pressing next without doing any of those records nothing,
so browsing the bank does not fill review mode with questions you never tried.

Free-response questions cannot be graded by the app, so `g`/`m` is how anything
becomes right or wrong. Reading a solution without self-grading is recorded as
*ungraded*: it counts as seen but never as right or wrong.

Review mode serves anything whose **most recent** attempt was wrong, was
skipped, or went over the target time — so fixing a question retires it.

## Your data

Unless you [sync your devices](#syncing-devices), everything lives in this
browser's `localStorage`, for this folder, and nowhere else. Moving the folder, clearing site data or switching browser loses it.
Export from the Stats tab now and again. Import merges by default rather than
replacing.

A test paper in progress lives in memory only: navigating away asks first, but
reloading the page loses it.

## Files

```
index.html           shell: styles, tab bar, script tags
bank.js              QBank, QFormats and QGenerators registries, and the question schema
formats.js           the test formats
gen-arithmetic.js    generator for the mental-arithmetic sprint paper
gen-sequences.js     generator for the number-series paper
gen-finish.js        generator for the last-step drill
market.js            the market-making game: rules, odds and the computer players
store.js             attempt history, stats, export/import
validate-core.js     the validation rules, shared by the CLI and the Bank tab
validate.js          node CLI over those rules
app.js               routing, keyboard, shared helpers
view-practice.js     ┐
view-test.js         │ one file per tab; each registers itself with QApp
view-interview.js    │ the mock interview, run inside the Test tab
view-typed.js        │ a paper of typed answers, run inside the Test tab
view-market.js       │ the market-making game
view-stats.js        │
view-bank.js         ┘
questions/           the bank, 860 questions, one file per kind:
                       questions.js                  130 probability, free response
                       questions-maven.js            61 five-option questions, Maven style
                       questions-quant-oa.js         123 more five-option questions across
                                                     probability, expected value, conditional
                                                     probability, logic, number sense,
                                                     counting and market making
                       questions-mako.js             81 five-option questions for the Mako paper:
                                                     arithmetic, equations, sequences, cube nets
                       questions-flow-arithmetic.js  127 mental-arithmetic techniques
                       questions-flow-sequences.js   48 worked number series
                       questions-wincent.js          120 free-response interview problems:
                                                     60 opening problems, each with a follow-up
                       questions-five-rings.js       170 one-minute questions with typed answers
tests.html           open it in a browser; it runs ~410 self checks and says
                     what failed. Uses a separate storage key, so it cannot
                     touch real practice history.
```
