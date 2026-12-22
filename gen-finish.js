/* ============================================================================
   GENERATOR — LAST STEPS
   ----------------------------------------------------------------------------
   Makes the end of an estimation question: the method is already done and what
   is left is a calculation to land in your head. "28 people, so 28C2 / 365" is
   the easy half of a birthday question; 14 x 27 / 365 is the half this drills.

   Ten kinds, equally often:

     two-digit ×        14 × 27
     ratio near 1       378 / 365
     pairs over N       28C2 × 1/365
     card fractions     39/51 × 26/50
     awkward ÷          37 / 53
     × a constant       45 ln 2
     undo a log         10^0.34
     power of e         e^−0.41
     square root        √1280
     small powers       0.85^4

   Answers are typed, to a stated precision, and marked like any other typed
   question (numeric: { value, unit }).

   Every solution is a ROUTE, not just an answer: the steps to take, with the
   rounding you would do in your head. The bold number at the end is what that
   rounded route arrives at, not the exact value, and validate.js insists it
   would be marked right. So a shortcut that is too rough to use is an error.

   Each question carries check = { expr }, which validate.js works out again
   with its own parser.
   ========================================================================== */

QGenerators.add((function () {

  const fix = (x, d) => x.toFixed(d);
  /* As few decimals as say it exactly, up to d. */
  const short = (x, d) => String(Number(x.toFixed(d)));
  const round = (x, d) => Number(x.toFixed(d));
  const PLACES = { 1: "nearest integer", 0.1: "1 decimal place", 0.01: "2 decimal places" };

  function gcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a; }

  /* ---- The kinds. Each returns { ask, value, unit, expr, route, land }:
     `ask` is the expression in LaTeX, `route` the working, `land` the number the
     route ends on. Return null to have another go with new numbers.            */

  function times(r) {
    const a = r.int(12, 49), b = r.int(12, 99);
    if (a % 10 === 0 || b % 10 === 0 || a === b) return null;
    const value = a * b;
    const near = [[a, b], [b, a]].filter(([x]) => Math.abs(x - 10 * Math.round(x / 10)) <= 2)[0];
    const five = [[a, b], [b, a]].filter(([x, y]) => x % 10 === 5 && y % 2 === 0)[0];
    const mid = (a + b) / 2, k = Math.abs(a - b) / 2;
    let route;
    if (five) {
      const [x, y] = five;
      route = `Double one and halve the other: $${2 * x} \\times ${y / 2}$.`;
    } else if (near) {
      const [x, y] = near, ten = 10 * Math.round(x / 10), off = Math.abs(x - ten);
      route = `$${y} \\times ${ten} = ${y * ten}$, then ${x < ten ? "take off" : "add"} $${off} \\times ${y} = ${off * y}$.`;
    } else if (Number.isInteger(mid) && mid % 5 === 0 && k <= 9) {
      route = `They are ${k} either side of ${mid}: $${mid}^2 - ${k}^2 = ${mid * mid} - ${k * k}$.`;
    } else {
      const tens = 10 * Math.floor(b / 10), units = b % 10;
      route = `$${a} \\times ${tens} = ${a * tens}$ and $${a} \\times ${units} = ${a * units}$.`;
    }
    return { ask: `${a} \\times ${b}`, value, unit: 1, expr: `${a}*${b}`, route, land: String(value), exact: true };
  }

  function nearOne(r) {
    const b = r.int(130, 990), a = b + r.sign() * Math.round(b * r.int(20, 140) / 1000);
    if (b % 50 === 0 || a === b) return null;
    const diff = Math.abs(a - b), pct = round(100 * diff / b, 1);
    return {
      ask: `\\frac{${a}}{${b}}`, value: a / b, unit: 0.01, expr: `${a}/${b}`,
      route: `Do not divide. The top is ${diff} ${a > b ? "more" : "less"} than the bottom, and 1% of ${b} is ${
        short(b / 100, 1)}, so that is about ${short(pct, 1)}%.`,
      land: fix(a > b ? 1 + pct / 100 : 1 - pct / 100, 3),
    };
  }

  function pairs(r) {
    const n = r.int(14, 60), N = r.pick([365, 365, 216, 128]);
    const count = n * (n - 1) / 2, whole = Math.floor(count / N), rest = count - whole * N;
    if (n % 10 === 0 || !rest) return null;
    const even = n % 2 === 0 ? n : n - 1, odd = n % 2 === 0 ? n - 1 : n;
    const part = round(rest / N, 2);
    return {
      ask: `\\binom{${n}}{2} \\times \\frac{1}{${N}}`, value: count / N, unit: 0.01, expr: `${n}*${n - 1}/2/${N}`,
      route: `Halve the even one: $${even / 2} \\times ${odd} = ${count}$. ${whole
        ? `${N} goes in ${whole === 1 ? "once" : whole + " times"} with ${rest} left over, and`
        : `Then`} $\\frac{${rest}}{${N}} \\approx ${fix(part, 2)}$.`,
      land: fix(whole + part, 2),
    };
  }

  const DEALS = [[39, 51, 26, 50], [48, 52, 47, 51], [26, 52, 25, 51], [39, 52, 38, 51], [36, 52, 35, 51],
    [16, 52, 15, 51], [20, 52, 19, 51], [40, 52, 39, 51], [32, 52, 31, 51], [13, 51, 39, 50], [44, 52, 43, 51],
    [30, 50, 29, 49], [45, 50, 44, 49], [35, 40, 34, 39], [18, 30, 17, 29], [24, 36, 23, 35], [7, 12, 6, 11],
    [28, 36, 27, 35], [15, 20, 14, 19], [21, 27, 20, 26], [55, 60, 54, 59], [22, 25, 21, 24]];

  function cards(r) {
    const [a, b, c, d] = r.pick(DEALS);
    const lower = (x, y) => { const g = gcd(x, y); return [x / g, y / g]; };
    const [p, q] = lower(a, b), [s, t] = lower(c, d);
    const x = round(a / b, 2), y = round(c / d, 2);
    const cancelled = p !== a || s !== c;
    // Two figures each is what a head can multiply; keep only deals where that
    // is close enough.
    if (Math.abs(x * y - a * c / (b * d)) > 0.008) return null;
    return {
      ask: `\\frac{${a}}{${b}} \\times \\frac{${c}}{${d}}`, value: a * c / (b * d), unit: 0.01, expr: `${a}/${b}*${c}/${d}`,
      route: `${cancelled ? `Cancel first: $\\frac{${p}}{${q}} \\times \\frac{${s}}{${t}}$. Then two` : "Two"} figures each is enough: $${
        fix(x, 2)} \\times ${fix(y, 2)}$.`,
      land: fix(x * y, 3),
    };
  }

  function divide(r) {
    const b = r.int(23, 97), a = r.int(Math.ceil(b * 0.15), Math.floor(b * 0.94));
    if (b % 10 === 0 || gcd(a, b) > 1) return null;
    const guess = round(a / b, 1), made = round(guess * b, 1), off = round(a - made, 1);
    if (!off) return null;
    const fixup = round(Math.abs(off) / b, 2);
    return {
      ask: `\\frac{${a}}{${b}}`, value: a / b, unit: 0.01, expr: `${a}/${b}`,
      route: `Try ${guess}: $${guess} \\times ${b} = ${short(made, 1)}$, which is ${short(Math.abs(off), 1)} too ${
        off > 0 ? "small" : "big"}. Divide only that: $\\frac{${short(Math.abs(off), 1)}}{${b}} \\approx ${fix(fixup, 2)}$.`,
      land: fix(off > 0 ? guess + fixup : guess - fixup, 2),
    };
  }

  /* name, an easy number close by, and what is left over */
  const CONSTANTS = [
    ["\\sqrt2", "sqrt(2)", 1.4, 0.014], ["\\sqrt3", "sqrt(3)", 1.7, 0.032], ["\\sqrt5", "sqrt(5)", 2.2, 0.036],
    ["\\sqrt{10}", "sqrt(10)", 3.2, -0.038], ["\\pi", "3.141592653589793", 3, 0.142], ["e", "exp(1)", 2.7, 0.018],
    ["\\ln 2", "ln(2)", 0.7, -0.007], ["\\ln 3", "ln(3)", 1.1, -0.0014], ["\\ln 10", "ln(10)", 2.3, 0.0026],
    ["\\log_{10} 2", "ln(2)/ln(10)", 0.3, 0.001], ["\\log_{10} 3", "ln(3)/ln(10)", 0.48, -0.003]];
  const TRUE = { "\\sqrt2": Math.SQRT2, "\\sqrt3": Math.sqrt(3), "\\sqrt5": Math.sqrt(5), "\\sqrt{10}": Math.sqrt(10),
    "\\pi": Math.PI, "e": Math.E, "\\ln 2": Math.LN2, "\\ln 3": Math.log(3), "\\ln 10": Math.LN10,
    "\\log_{10} 2": Math.log10(2), "\\log_{10} 3": Math.log10(3) };

  function constant(r) {
    const [tex, expr, easy, left] = r.pick(CONSTANTS), k = r.int(12, 95);
    if (k % 10 === 0) return null;
    const value = k * TRUE[tex], unit = value >= 20 ? 1 : 0.1, d = unit === 1 ? 1 : 2;
    const main = round(k * easy, 2), extra = round(k * Math.abs(left), d);
    return {
      ask: `${k} \\times ${tex}`, value, unit, expr: `${k}*${expr}`,
      route: `Take $${tex}$ as ${easy} ${left > 0 ? "plus" : "minus"} ${Math.abs(left)}. $${k} \\times ${easy} = ${
        short(main, 2)}$, ${left > 0 ? "plus" : "minus"} about ${short(extra, d)}.`,
      land: fix(left > 0 ? main + extra : main - extra, d),
    };
  }

  const LOGS = [[1, 0], [1.5, 0.176], [2, 0.301], [2.5, 0.398], [3, 0.477], [4, 0.602], [5, 0.699], [6, 0.778],
    [7, 0.845], [8, 0.903], [9, 0.954]];

  function undoLog(r) {
    const x = r.int(5, 96) / 100;
    const [n, log] = LOGS.reduce((best, l) => Math.abs(l[1] - x) < Math.abs(best[1] - x) ? l : best);
    const gap = round(x - log, 3), scale = round(1 + 2.3 * gap, 3);
    return {
      ask: `10^{${x}}`, value: Math.pow(10, x), unit: 0.1, expr: `10^${x}`,
      route: n === 1
        ? `Close to 0, $10^x \\approx 1 + 2.3x + 2.6x^2$. Here that is $1 + ${short(2.3 * x, 3)} + ${short(2.6 * x * x, 3)}$.`
        : `$\\log_{10} ${n} = ${log}$, which is ${Math.abs(gap)} too ${gap > 0 ? "small" : "big"}. Multiply ${n} by $1 ${
          gap > 0 ? "+" : "-"} 2.3 \\times ${Math.abs(gap)} = ${scale}$.`,
      land: fix(n === 1 ? 1 + 2.3 * x + 2.6 * x * x : n * scale, 2),
    };
  }

  const EXPS = [[-3, 0.05], [-2.5, 0.082], [-2, 0.135], [-1.5, 0.223], [-1, 0.368], [-0.7, 0.497], [-0.5, 0.607],
    [0, 1], [0.5, 1.65], [0.7, 2.01], [1, 2.72], [1.5, 4.48], [2, 7.39]];

  function powerOfE(r) {
    const x = r.sign() < 0 ? -r.int(6, 300) / 100 : r.int(6, 210) / 100;
    const [at, val] = EXPS.reduce((best, l) => Math.abs(l[0] - x) < Math.abs(best[0] - x) ? l : best);
    const gap = round(x - at, 2);
    if (!gap) return null;
    const unit = x < 0 ? 0.01 : 0.1, scale = round(1 + gap + gap * gap / 2, 3);
    return {
      ask: `e^{${x}}`, value: Math.exp(x), unit, expr: `exp(${x})`,
      route: at === 0
        ? `$1 ${x < 0 ? "-" : "+"} ${Math.abs(x)} + \\frac{${Math.abs(x)}^2}{2}$, and stop there.`
        : `$e^{${at}} \\approx ${val}$. The other $${gap}$ multiplies it by $1 ${gap < 0 ? "-" : "+"} ${Math.abs(gap)}${
          gap * gap / 2 >= 0.0005 ? ` + ${short(gap * gap / 2, 3)}` : ""} \\approx ${scale}$.`,
      land: fix(val * scale, unit === 0.01 ? 3 : 2),
    };
  }

  function squareRoot(r) {
    const n = r.int(110, r.pick([999, 9500])), a = Math.round(Math.sqrt(n)), off = n - a * a;
    if (!off || n % 100 === 0) return null;
    const step = round(Math.abs(off) / (2 * a), 2);
    if (!step) return null;
    return {
      ask: `\\sqrt{${n}}`, value: Math.sqrt(n), unit: 0.1, expr: `sqrt(${n})`,
      route: `$${a}^2 = ${a * a}$, which is ${Math.abs(off)} too ${off > 0 ? "small" : "big"}. Correct by $\\frac{${
        Math.abs(off)}}{2 \\times ${a}} \\approx ${short(step, 2)}$.`,
      land: fix(off > 0 ? a + step : a - step, 2),
    };
  }

  function smallPower(r) {
    const is = (exact, rounded) => Math.abs(exact - rounded) < 1e-9 ? "=" : "\\approx";
    const p = r.pick([0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.92, 0.95]), n = r.int(3, 6);
    const two = round(p * p, 3), four = round(two * two, 3), three = round(two * p, 3);
    const steps = { 3: [`$${p}^2 ${is(p * p, two)} ${two}$, then times ${p}.`, two * p],
      4: [`Square twice: $${p}^2 ${is(p * p, two)} ${two}$, then $${two}^2$.`, two * two],
      5: [`$${p}^2 ${is(p * p, two)} ${two}$, squared again is about ${four}, then times ${p}.`, four * p],
      6: [`Cube it, then square: $${p}^3 \\approx ${two} \\times ${p} \\approx ${three}$, then $${three}^2$.`, three * three] }[n];
    return {
      ask: `${p}^${n}`, value: Math.pow(p, n), unit: 0.01, expr: `${p}^${n}`,
      route: steps[0], land: fix(steps[1], 3),
    };
  }

  const KINDS = [["two-digit ×", times], ["ratio near 1", nearOne], ["pairs over N", pairs], ["card fractions", cards],
    ["awkward ÷", divide], ["× a constant", constant], ["undo a log", undoLog], ["power of e", powerOfE],
    ["square root", squareRoot], ["small powers", smallPower]];

  /* ---- Making a paper ------------------------------------------------------------- */

  function tools(rand) {
    const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
    return { int, pick: list => list[int(0, list.length - 1)], sign: () => rand() < 0.5 ? -1 : 1 };
  }

  function make(count, rand) {
    const r = tools(rand || Math.random), asked = new Set(), out = [];
    // Deal the kinds round in turn from a random start, so any length is as
    // even as it can be, then shuffle.
    const start = r.int(0, KINDS.length - 1);
    for (let i = 0; i < count; i++) {
      const [name, build] = KINDS[(start + i) % KINDS.length];
      let made = null;
      while (!made || asked.has(made.ask)) made = build(r);
      asked.add(made.ask);
      out.push({ name, made });
    }
    for (let i = out.length - 1; i > 0; i--) {
      const j = r.int(0, i), t = out[i];
      out[i] = out[j]; out[j] = t;
    }
    return out.map(({ name, made: m }, i) => {
      const d = { 1: 0, 0.1: 1, 0.01: 2 }[m.unit];
      const answer = Math.abs(m.value).toFixed(d);
      return {
        id: "last-step-" + (i + 1), generated: true,
        category: "last steps", breakdown: name, difficulty: 1, time: 40,
        question: m.exact ? `$${m.ask}$` : `$${m.ask}$ <span class="to">to ${m.unit === 1 ? "the " : ""}${PLACES[m.unit]}</span>`,
        numeric: { value: m.value, unit: m.unit },
        shortAnswer: m.exact ? answer : `${answer} (${m.value.toFixed(d + 2)}…)`,
        solution: `<p>${m.route} That gives <b>${m.land}</b>.</p>`,
        check: { expr: m.expr },
      };
    });
  }

  return { id: "last-step", name: "Last steps of estimation questions", make };
})());
