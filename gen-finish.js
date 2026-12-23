/* ============================================================================
   GENERATOR — LAST STEPS
   ----------------------------------------------------------------------------
   Makes the end of an estimation question: the method is already done and what
   is left is a calculation to land in your head. "28 people, so 28C2 / 365" is
   the easy half of a birthday question; 14 x 27 / 365 is the half this drills.

   Fourteen kinds, dealt round evenly:

     two-digit ×        14 × 27
     ratio near 1       378 / 365
     pairs over N       28C2 × 1/365
     draw two           39/51 × 26/50, or 13/52 × 13/51
     add fractions      3/7 + 2/9
     awkward ÷          37 / 53
     × a constant       45 ln 2
     undo a log         10^0.347, 10^1.34 or 10^−0.66
     take a log         log 5800 or ln 5800
     power of e         e^−0.41
     square root        √1280
     cube root          ∛450
     std deviation      √(180 × 1/6 × 5/6)
     small powers       0.85^4, 1.03^7, (5/6)^4 or 1 − (5/6)^4

   NOT REPEATING. Every kind can make at least 400 different questions, and
   make() takes a set of the ones asked lately (QStore keeps the list) and
   steers round it. audit() at the bottom counts the pools; tests.html holds
   them to that 400.

   Answers are typed, to a stated precision, and marked like any other typed
   question (numeric: { value, unit }).

   THE WORKING. Every solution names the formula it uses and then goes one step
   at a time, down to products of a number and a single digit. It uses the
   rounding you would do in your head, so the bold number at the end is what the
   rounded steps arrive at, not the exact value. validate.js insists on two
   things: that number would be marked right, and every sum shown on the way
   (each "=" and "≈" between plain numbers) is true.

   Each question carries check = { expr }, which validate.js works out again
   with its own parser.
   ========================================================================== */

QGenerators.add((function () {

  const PLACES = { 1: "nearest integer", 0.1: "1 decimal place", 0.01: "2 decimal places" };

  const round = (x, d) => Number(x.toFixed(d));
  /* A number as you would write it: no float dust, no trailing zeros. */
  const show = x => String(Number(x.toFixed(6)));
  /* "= 0.38" when the rounding changed nothing, "= 0.3825 \\approx 0.38" when
     it did, so the rounding is always a step of its own. */
  const is = (exact, rounded) => Math.abs(exact - rounded) < 1e-9 ? "= " + show(rounded)
    : "= " + show(exact) + " \\approx " + show(rounded);

  function gcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a; }

  /* ==========================================================================
     THE WORKING, IN PIECES
     A step is one line you could say out loud:

       tag     a word or two for what you are doing
       sum     the one calculation, in LaTeX
       note    optional small print: how to do that calculation, or why
       result  optional; what the step adds to the answer, shown at the side

     Pieces return lists of steps, and the kinds string them together.
     ======================================================================== */

  const step = (tag, sum, note, result) => ({ tag, sum, note: note || "", result: result === undefined ? "" : String(result) });

  /* x times one digit in some decimal place: 0.76 × 0.5, 63 × 0.03, 14 × 30.
     The small print drops the decimal points, splits the number into its places
     and multiplies. */
  function byDigit(x, digit, place) {
    const factor = digit * Math.pow(10, place), value = round(x * factor, 8);
    const bare = Number(show(x).replace(".", "").replace(/^0+/, "").replace(/0+$/, ""));
    const parts = String(bare).split("").map((ch, i, all) => Number(ch) * Math.pow(10, all.length - 1 - i) * digit).filter(Boolean);
    const easy = digit === 1 || bare < 10 || parts.length < 2;
    const sum = `${show(x)} \\times ${show(factor)} = ${show(value)}`;
    return { sum, value, note: easy ? "" : `$${bare} \\times ${digit} = ${parts.join(" + ")} = ${bare * digit}$` };
  }
  const multiply = (m, tag, result) => step(tag || "Multiply", m.sum, m.note, result);

  /* How to square a multiple of 5, which costs nothing. */
  function squareNote(m) {
    const t = Math.floor(m / 10);
    return m % 10 === 5 ? `$${t} \\times ${t + 1} = ${t * (t + 1)}$, then 25 on the end` : `$${t}^2 = ${t * t}$, then two noughts`;
  }

  function square(a, tag) {
    if (a <= 25) return [step(tag, `${a}^2 = ${a * a}`, "know this one by heart")];
    if (a % 5 === 0) return [step(tag, `${a}^2 = ${a * a}`, squareNote(a))];
    const t = 5 * Math.round(a / 5), k = Math.abs(a - t), sign = a > t ? "+" : "-";
    return [step(tag, `${a}^2 = (${t} ${sign} ${k})^2 = ${t * t} ${sign} ${2 * t * k} + ${k * k} = ${a * a}`,
      `$${t}^2 = ${t * t}$ and $2 \\times ${t} \\times ${k} = ${2 * t * k}$`)];
  }

  /* Two whole numbers, by whichever of four ways is least work. */
  function product(a, b) {
    const value = a * b, both = [[a, b], [b, a]], split = "$a(b + c) = ab + ac$";
    const digit = both.filter(([x]) => x < 10)[0];
    if (digit) return { formula: split, value, steps: [multiply(byDigit(digit[1], digit[0], 0))] };

    const ten = both.filter(([x]) => x % 10 === 0 && x <= 90)[0];
    if (ten) return { formula: split, value, steps: [multiply(byDigit(ten[1], ten[0] / 10, 1))] };

    const five = both.filter(([x, y]) => x % 10 === 5 && x <= 45 && y % 2 === 0)[0];
    if (five) {
      const [x, y] = five;
      return { formula: "$ab = 2a \\times \\frac{b}{2}$", value, steps: [
        step("Double, halve", `${x} \\times ${y} = ${2 * x} \\times ${y / 2}`, `double ${x}, halve ${y}`),
        multiply(byDigit(y / 2, x / 5, 1))] };
    }

    const near = both.filter(([x]) => Math.abs(x - 10 * Math.round(x / 10)) <= 2)[0];
    if (near) {
      const [x, y] = near, t = 10 * Math.round(x / 10), off = Math.abs(x - t), down = x < t, sign = down ? "-" : "+";
      return { formula: down ? "$a(t - k) = at - ak$" : "$a(t + k) = at + ak$", value, steps: [
        step("Round", `${y} \\times ${x} = ${y} \\times ${t} ${sign} ${y} \\times ${off}`, `${x} is ${off} ${down ? "below" : "above"} ${t}`),
        multiply(t === 100 ? { sum: `${y} \\times 100 = ${y * 100}`, note: "" } : byDigit(y, t / 10, 1)),
        multiply(byDigit(y, off, 0)),
        step(down ? "Take off" : "Add", `${y * t} ${sign} ${y * off} = ${value}`)] };
    }

    const mid = (a + b) / 2, k = Math.abs(a - b) / 2;
    if (Number.isInteger(mid) && mid % 5 === 0 && k <= 9)
      return { formula: "$(m - k)(m + k) = m^2 - k^2$", value, steps: [
        step("Middle", `${a} \\times ${b} = ${mid}^2 - ${k}^2`, `${mid} is halfway, and each is ${k} away`),
        step("Square", `${mid}^2 = ${mid * mid}`, squareNote(mid)),
        step("Take off", `${mid * mid} - ${k * k} = ${value}`)] };

    const [x, y] = b % 10 <= a % 10 ? [a, b] : [b, a], tens = 10 * Math.floor(y / 10), units = y % 10;
    return { formula: split, value, steps: [
      step("Split", `${x} \\times ${y} = ${x} \\times ${tens} + ${x} \\times ${units}`),
      multiply(byDigit(x, tens / 10, 1)),
      multiply(byDigit(x, units, 0)),
      step("Add", `${x * tens} + ${x * units} = ${value}`)] };
  }

  /* The same, squeezed into one line of small print. */
  function productNote(a, b) {
    if (a < b) { const t = a; a = b; b = t; }
    if (b === 1) return "";
    if (b < 10) return byDigit(a, b, 0).note;
    const tens = 10 * Math.floor(b / 10), units = b % 10;
    return units ? `$${a} \\times ${b} = ${a * tens} + ${a * units} = ${a * b}$` : "";
  }

  /* top / bottom to the nearest hundredth, by tenths and then hundredths. With
     `base` it is added to (or, with sign -1, taken from) a number you already
     have, so the last line does all the adding at once. */
  function share(top, bottom, base, sign) {
    const steps = [], tenth = bottom / 10, hundredth = bottom / 100, s = sign || 1;
    const t = Math.round(top / tenth), left = round(top - t * tenth, 6), gap = show(Math.abs(left));
    const bits = [], mark = v => (v < 0 ? "-" : "+") + show(Math.abs(v));
    if (t) {
      const m = byDigit(tenth, t, 0);
      steps.push(step("Tenths", m.sum, `a tenth of ${bottom} is ${show(tenth)}. ${show(m.value)} is ${
        left ? `${gap} ${left > 0 ? "less" : "more"} than ${show(top)}` : `exactly ${show(top)}`}`, base === undefined ? show(t / 10) : mark(s * t / 10)));
      bits.push(s * t / 10);
    }
    if (left) {
      const u = Math.round(Math.abs(left) / hundredth), way = left > 0 ? 1 : -1;
      if (u) {
        steps.push(step("Hundredths", `${show(hundredth)} \\times ${u} = ${show(u * hundredth)}`,
          `a hundredth of ${bottom} is ${show(hundredth)}. ${show(u * hundredth)} is the closest to ${gap}`,
          t || base !== undefined ? mark(s * way * u / 100) : show(u / 100)));
        bits.push(s * way * u / 100);
      } else steps.push(step("Hundredths", "", `a hundredth of ${bottom} is ${show(hundredth)}. ${gap} is under half of that, so ignore it`, "+0"));
    }
    const all = base === undefined ? bits : [base, ...bits], value = round(all.reduce((v, b) => v + b, 0), 2);
    if (all.length > 1) steps.push(step("Together", `${all.map((v, i) => i ? `${v < 0 ? "- " : "+ "}${show(Math.abs(v))}` : show(v)).join(" ")} = ${show(value)}`));
    return { steps, value };
  }

  /* ==========================================================================
     THE KINDS
     Each returns { ask, value, unit, expr, formulas, steps, land, sense }:
     `ask` is the calculation in LaTeX, `land` the number the steps end on, and
     `sense` an optional check of its size. null means try again with new
     numbers.
     ======================================================================== */

  function times(r) {
    const a = r.int(12, 49), b = r.int(12, 99);
    if (a % 10 === 0 || b % 10 === 0 || a === b) return null;
    const p = product(a, b);
    return { ask: `${a} \\times ${b}`, value: p.value, unit: 1, expr: `${a}*${b}`, exact: true,
      formulas: [p.formula], steps: p.steps, land: p.value };
  }

  function nearOne(r) {
    const b = r.int(130, 990), a = b + r.sign() * Math.round(b * r.int(20, 140) / 1000);
    if (b % 50 === 0 || a === b) return null;
    const diff = Math.abs(a - b), up = a > b, sign = up ? "+" : "-", part = share(diff, b, 1, up ? 1 : -1);
    if (part.value === 1) return null;
    return { ask: `\\frac{${a}}{${b}}`, value: a / b, unit: 0.01, expr: `${a}/${b}`,
      formulas: [`$\\frac{b ${sign} d}{b} = 1 ${sign} \\frac{d}{b}$`],
      steps: [step("Compare", `\\frac{${a}}{${b}} = 1 ${sign} \\frac{${diff}}{${b}}`, `the gap is $${Math.max(a, b)} - ${Math.min(a, b)} = ${diff}$`), ...part.steps],
      land: part.value, sense: `the top is ${up ? "bigger" : "smaller"}, so it is ${up ? "above" : "below"} 1` };
  }

  /* What a pair might be spread over: years, dice, coins, decks, grids. */
  const SPACES = [52, 64, 128, 144, 169, 216, 225, 250, 256, 343, 400, 512, 625, 729, 1296];

  function pairs(r) {
    const n = r.int(9, 75), N = r.sign() < 0 ? 365 : r.pick(SPACES);
    // Just short of a whole number is easier counted down from it.
    const count = n * (n - 1) / 2, down = (count % N) / N >= 0.9;
    const whole = Math.floor(count / N) + (down ? 1 : 0), rest = Math.abs(count - whole * N);
    if (n % 10 === 0 || !rest || count / N < 0.04 || count / N > 20) return null;
    const half = (n % 2 === 0 ? n : n - 1) / 2, odd = n % 2 === 0 ? n - 1 : n;
    const p = product(half, odd), part = whole ? share(rest, N, whole, down ? -1 : 1) : share(rest, N);
    return { ask: `\\binom{${n}}{2} \\times \\frac{1}{${N}}`, value: count / N, unit: 0.01, expr: `${n}*${n - 1}/2/${N}`,
      formulas: ["$\\binom{n}{2} = \\frac{n(n-1)}{2}$", p.formula],
      steps: [
        { part: `Count the pairs` },
        step("Halve", `\\binom{${n}}{2} = \\frac{${n} \\times ${n - 1}}{2} = ${half} \\times ${odd}`, `halve the even one: $${2 * half} \\div 2 = ${half}$`),
        ...p.steps,
        { part: `Divide ${count} by ${N}` },
        ...(whole ? [step("Whole", `${N} \\times ${whole} = ${N * whole}`, down
          ? `$${N * whole} - ${count} = ${rest}$ too many` : `$${count} - ${N * whole} = ${rest}$ left over`, whole)] : []),
        ...part.steps],
      land: part.value };
  }

  /* Two draws without replacement, from a deck about half the time: both of one
     sort (39/51 × 38/50) or one of each (13/52 × 26/51). */
  function deal(r) {
    const N = r.sign() < 0 ? r.pick([52, 52, 51, 50]) : r.int(9, 60), a = r.int(2, N - 1);
    return r.int(1, 3) < 3 ? [a, N, a - 1, N - 1] : [a, N, r.int(2, Math.max(2, N - a)), N - 1];
  }

  function cards(r) {
    const [a, b, c, d] = deal(r), steps = [], now = [a, b, c, d];
    const size = a * c / (b * d);
    if (c > d || size < 0.04 || size > 0.94) return null;
    const both = v => `\\frac{${v[0]}}{${v[1]}} \\times \\frac{${v[2]}}{${v[3]}}`;
    // Any top with any bottom: each fraction with itself, then crosswise.
    for (const [top, bottom] of [[0, 1], [2, 3], [2, 1], [0, 3]]) {
      const g = gcd(now[top], now[bottom]);
      if (g === 1) continue;
      const before = both(now), was = [now[top], now[bottom]];
      now[top] /= g; now[bottom] /= g;
      steps.push(step("Cancel", `${before} = ${both(now)}`, `${was[0]} and ${was[1]} both divide by ${g}`));
    }
    const top = now[0] * now[2], bottom = now[1] * now[3];
    // Something has to cancel, and what is left has to be a sane division.
    if (!steps.length || bottom > 700) return null;
    const notes = [productNote(now[0], now[2]), productNote(now[1], now[3])].filter(Boolean);
    steps.push(step("Multiply", `${both(now)} = \\frac{${top}}{${bottom}}`, notes.join(" and ")));
    const s = share(top, bottom);
    steps.push({ part: `Divide ${top} by ${bottom}` }, ...s.steps);
    return { ask: both([a, b, c, d]), value: a * c / (b * d), unit: 0.01, expr: `${a}/${b}*${c}/${d}`,
      formulas: ["$\\frac{a}{b} \\times \\frac{c}{d} = \\frac{ac}{bd}$, cancelling any top with any bottom first"], steps, land: s.value,
      sense: `both fractions are below 1, so it is smaller than either` };
  }

  function addFractions(r) {
    const b = r.int(3, 13), d = r.int(3, 13), a = r.int(1, b - 1), c = r.int(1, d - 1);
    if (b === d || gcd(a, b) > 1 || gcd(c, d) > 1) return null;
    const bottom = b * d / gcd(b, d), up = r.sign() > 0, sign = up ? "+" : "-";
    const x = a * bottom / b, y = c * bottom / d, top = up ? x + y : x - y;
    if (top / bottom < 0.04 || top / bottom > 0.94) return null;
    const ask = `\\frac{${a}}{${b}} ${sign} \\frac{${c}}{${d}}`, s = share(top, bottom);
    return { ask, value: top / bottom, unit: 0.01, expr: `${a}/${b}${sign}${c}/${d}`,
      formulas: [`$\\frac{a}{b} ${sign} \\frac{c}{d} = \\frac{ad ${sign} bc}{bd}$, or a smaller bottom if both go into one`],
      steps: [
        step("Same bottom", `${ask} = \\frac{${x}}{${bottom}} ${sign} \\frac{${y}}{${bottom}}`,
          `$${a} \\times ${bottom / b} = ${x}$ and $${c} \\times ${bottom / d} = ${y}$`),
        step(up ? "Add" : "Take off", `${x} ${sign} ${y} = ${top}`),
        { part: `Divide ${top} by ${bottom}` }, ...s.steps],
      land: s.value };
  }

  function divide(r) {
    const b = r.int(23, 97), a = r.int(Math.ceil(b * 0.15), Math.floor(b * 0.94));
    if (b % 10 === 0 || gcd(a, b) > 1) return null;
    const s = share(a, b);
    return { ask: `\\frac{${a}}{${b}}`, value: a / b, unit: 0.01, expr: `${a}/${b}`,
      formulas: [`count how many tenths of ${b} make ${a}, then how many hundredths`], steps: s.steps, land: s.value };
  }

  /* Each constant as a sum of single digits, rounded no more than it can bear. */
  const CONSTANTS = [
    { tex: "\\sqrt2", expr: "sqrt(2)", bits: [[1, 1, 0], [1, 4, -1], [1, 1, -2], [1, 4, -3]] },
    { tex: "\\sqrt3", expr: "sqrt(3)", bits: [[1, 1, 0], [1, 7, -1], [1, 3, -2]] },
    { tex: "\\sqrt5", expr: "sqrt(5)", bits: [[1, 2, 0], [1, 2, -1], [1, 4, -2]] },
    { tex: "\\sqrt{10}", expr: "sqrt(10)", bits: [[1, 3, 0], [1, 2, -1], [-1, 4, -2]] },
    { tex: "\\pi", expr: "3.141592653589793", bits: [[1, 3, 0], [1, 1, -1], [1, 4, -2]] },
    { tex: "e", expr: "exp(1)", bits: [[1, 2, 0], [1, 7, -1], [1, 2, -2]] },
    { tex: "\\ln 2", expr: "ln(2)", bits: [[1, 7, -1], [-1, 7, -3]] },
    { tex: "\\ln 3", expr: "ln(3)", bits: [[1, 1, 0], [1, 1, -1], [-1, 1, -3]] },
    { tex: "\\ln 10", expr: "ln(10)", bits: [[1, 2, 0], [1, 3, -1], [1, 3, -3]] },
    { tex: "\\log_{10} 2", expr: "ln(2)/ln(10)", bits: [[1, 3, -1], [1, 1, -3]] },
    { tex: "\\log_{10} 3", expr: "ln(3)/ln(10)", bits: [[1, 5, -1], [-1, 2, -2], [-1, 3, -3]] },
  ];
  const TRUE = { "\\sqrt2": Math.SQRT2, "\\sqrt3": Math.sqrt(3), "\\sqrt5": Math.sqrt(5), "\\sqrt{10}": Math.sqrt(10),
    "\\pi": Math.PI, "e": Math.E, "\\ln 2": Math.LN2, "\\ln 3": Math.log(3), "\\ln 10": Math.LN10,
    "\\log_{10} 2": Math.log10(2), "\\log_{10} 3": Math.log10(3) };

  function constant(r) {
    const { tex, expr, bits } = r.pick(CONSTANTS), k = r.int(12, 95);
    if (k % 10 === 0) return null;
    const value = k * TRUE[tex], unit = value >= 20 ? 1 : 0.1;
    const size = b => b[1] * Math.pow(10, b[2]);
    const chain = f => bits.map((b, i) => (b[0] < 0 ? " - " : i ? " + " : "") + f(i)).join("");
    const used = round(bits.reduce((v, b) => v + b[0] * size(b), 0), 4);
    const made = bits.map(b => byDigit(k, b[1], b[2]));
    const exact = bits.reduce((v, b, i) => v + b[0] * made[i].value, 0), land = round(exact, unit === 1 ? 1 : 2);
    return { ask: `${k} \\times ${tex}`, value, unit, expr: `${k}*${expr}`,
      formulas: [`$${tex} \\approx ${show(used)}$ (know this by heart)`, "$k(a + b) = ka + kb$"],
      steps: [
        step("Split", `${show(used)} = ${chain(i => show(size(bits[i])))}`),
        ...made.map((m, i) => multiply(m, "Multiply", (bits[i][0] < 0 ? "-" : i ? "+" : "") + show(m.value))),
        step("Together", `${chain(i => show(made[i].value))} ${is(exact, land)}`)],
      land };
  }

  /* n, its log to 3 places, and how to get that log from log 2 and log 3 */
  const LOGS = [[1.2, 0.079, "$\\log 3 + 2\\log 2 - 1$, where $0.477 + 0.602 - 1 = 0.079$"], [1.5, 0.176, "$\\log 3 - \\log 2$, where $0.477 - 0.301 = 0.176$"],
    [2, 0.301], [2.5, 0.398, "$1 - 2\\log 2$, where $1 - 0.602 = 0.398$"], [3, 0.477], [4, 0.602, "$2\\log 2$, where $2 \\times 0.301 = 0.602$"],
    [5, 0.699, "$1 - \\log 2$, where $1 - 0.301 = 0.699$"], [6, 0.778, "$\\log 2 + \\log 3$, where $0.301 + 0.477 = 0.778$"], [7, 0.845],
    [8, 0.903, "$3\\log 2$, where $3 \\times 0.301 = 0.903$"], [9, 0.954, "$2\\log 3$, where $2 \\times 0.477 = 0.954$"]];

  const nearestLog = x => LOGS.reduce((best, l) => Math.abs(l[1] - x) < Math.abs(best[1] - x) ? l : best);

  function undoLog(r) {
    // Two places or three, and a whole number of tens to put back at the end.
    const x = r.sign() < 0 ? r.int(5, 96) / 100 : r.int(50, 965) / 1000, tens = r.pick([0, 0, 1, -1]);
    const [n, log, how] = nearestLog(x);
    const gap = round(x - log, 3), size = Math.abs(gap), up = gap > 0, sign = up ? "+" : "-";
    const two = round(2 * size, 4), three = round(0.3 * size, 4), extra = round(two + three, 3);
    if (!extra) return null;
    const whole = Math.floor(n), rest = Math.round(10 * (n - whole)), exact = n * extra, change = round(exact, 2);
    const before = round(up ? n + change : n - change, 2), land = round(before * Math.pow(10, tens), 3);
    const power = round(x + tens, 3), unit = { "-1": 0.01, 0: 0.1, 1: 1 }[tens];
    return { ask: `10^{${power}}`, value: Math.pow(10, power), unit, expr: `10^${power}`,
      formulas: ["$10^{a + d} = 10^a \\times 10^d$", "$10^d \\approx 1 + 2.3d$ for small $d$, because $\\ln 10 = 2.3$"],
      steps: [
        ...(tens ? [step("Whole part", `10^{${power}} = 10^{${x}} ${tens > 0 ? "\\times" : "\\div"} 10`,
          `$${power} = ${x} ${tens > 0 ? "+" : "-"} 1$, so put the 10 back at the end`)] : []),
        step("Nearest log", `\\log_{10} ${n} = ${log}`, how || "know this one by heart"),
        step("Gap", `${x} - ${log} = ${show(gap)}`, `so $10^{${x}} = ${n} \\times 10^{${show(gap)}}$`),
        step("Times 2.3", `2.3 \\times ${show(size)} ${is(two + three, extra)}`, `$2 \\times ${show(size)} = ${show(two)}$ and $0.3 \\times ${show(size)} = ${show(three)}$`),
        step("So", `10^{${show(gap)}} \\approx 1 ${sign} ${show(extra)}`),
        step("Multiply", `${n} \\times ${show(extra)} ${is(exact, change)}`,
          rest ? `$${whole} \\times ${show(extra)} = ${show(whole * extra)}$ and $0.${rest} \\times ${show(extra)} = ${show(0.1 * rest * extra)}$` : ""),
        step(up ? "Add" : "Take off", `${n} ${sign} ${show(change)} = ${show(before)}`),
        ...(tens ? [step("Put back", `${show(before)} ${tens > 0 ? "\\times" : "\\div"} 10 = ${show(land)}`)] : [])],
      land };
  }

  /* The other way round: the log of a number with two figures and some noughts. */
  function takeLog(r) {
    const lead = r.int(11, 99) / 10, k = r.int(1, 6), N = Math.round(lead * Math.pow(10, k)), natural = r.sign() < 0;
    const [n, log, how] = [[1, 0, "the log of 1 is 0"], ...LOGS, [10, 1, "the log of 10 is 1"]].reduce((best, l) => Math.abs(lead / l[0] - 1) < Math.abs(lead / best[0] - 1) ? l : best);
    const off = round(lead - n, 1), size = Math.abs(off), up = off > 0, sign = up ? "+" : "-";
    const part = round(size / n, 3), exact = 0.43 * part, fix = round(exact, 3);
    const ten = round(k + log + (up ? fix : -fix), 3), name = String(N).replace(/\B(?=(\d{3})+$)/g, "{,}");
    const short = round(ten, 2), twice = round(2 * short, 3), third = round(0.3 * short, 3), land = natural ? round(twice + third, 2) : ten;
    return { ask: `${natural ? "\\ln" : "\\log_{10}"} ${name}`, value: natural ? Math.log(N) : Math.log10(N), unit: natural ? 0.1 : 0.01,
      expr: natural ? `ln(${N})` : `ln(${N})/ln(10)`,
      formulas: ["$\\log(a \\times 10^k) = k + \\log a$", ...(off ? ["$\\log_{10}(1 + d) \\approx 0.43d$ for small $d$"] : []),
        ...(natural ? ["$\\ln x = 2.3 \\log_{10} x$"] : [])],
      steps: [
        step("Size", `${N} = ${lead} \\times ${Math.pow(10, k)}`, `so the log is $${k} + \\log_{10} ${lead}$`, k),
        step("Nearest log", `\\log_{10} ${n} = ${log}`, how || "know this one by heart", "+" + log),
        ...(off ? [
          step("Gap", `\\frac{${lead}}{${n}} = 1 ${sign} \\frac{${show(size)}}{${n}}`, `$${lead}$ is ${show(size)} ${up ? "above" : "below"} ${n}`),
          step("Divide", `\\frac{${show(size)}}{${n}} \\approx ${show(part)}`),
          step("Times 0.43", `0.43 \\times ${show(part)} ${is(exact, fix)}`, "", (up ? "+" : "-") + show(fix))] : []),
        step("Together", `${k} + ${log}${off ? ` ${sign} ${show(fix)}` : ""} = ${show(ten)}`),
        ...(natural ? [step("Times 2.3", `2.3 \\times ${show(short)} ${is(twice + third, land)}`,
          `$2 \\times ${show(short)} = ${show(twice)}$ and $0.3 \\times ${show(short)} = ${show(third)}$`)] : [])],
      land };
  }

  const EXPS = [[-3, 0.05], [-2.5, 0.082], [-2, 0.135], [-1.5, 0.223], [-1, 0.368], [-0.7, 0.497], [-0.5, 0.607],
    [0, 1], [0.5, 1.65], [0.7, 2.01], [1, 2.72], [1.5, 4.48], [2, 7.39]];

  function powerOfE(r) {
    const x = r.sign() < 0 ? -r.int(6, 300) / 100 : r.int(6, 210) / 100;
    const [at, val] = EXPS.reduce((best, l) => Math.abs(l[0] - x) < Math.abs(best[0] - x) ? l : best);
    const gap = round(x - at, 2), d = Math.abs(gap), up = gap > 0, sign = up ? "+" : "-";
    if (!gap) return null;
    const unit = x < 0 ? 0.01 : 0.1;
    // Two places in the multiplier is all the answer can feel, unless the
    // multiplier is the answer.
    const sq = round(d * d, 4), half = round(sq / 2, 3), full = up ? 1 + d + half : 1 - d + half;
    const factor = round(full, at ? 2 : 3), change = round(Math.abs(factor - 1), 3), steps = [];
    if (at) steps.push(
      step("Split", `e^{${x}} = e^{${at}} \\times e^{${show(gap)}}`, `$e^{${at}} \\approx ${val}$, know this one by heart`));
    steps.push(
      step("Square", `${show(d)}^2 = ${show(sq)}`, d >= 0.1 ? `$${Math.round(100 * d)}^2 = ${Math.round(1e4 * sq)}$` : ""),
      step("Halve", `\\frac{${show(sq)}}{2} ${is(sq / 2, half)}`, half ? "" : "small enough to leave out"),
      step("So", `e^{${show(gap)}} \\approx 1 ${sign} ${show(d)}${half ? ` + ${show(half)}` : ""} ${is(full, factor)}`));
    let land = factor;
    if (at) {
      // val × (1 ± change), the change one digit at a time
      const digits = [[Math.floor(change * 10 + 1e-9), -1], [Math.round(change * 100) % 10, -2]].filter(b => b[0]);
      const made = digits.map(([g, p]) => byDigit(val, g, p));
      const exact = made.reduce((v, m) => up ? v + m.value : v - m.value, val);
      land = round(exact, unit === 0.01 ? 3 : 2);
      steps.push({ part: `Multiply ${val} by ${show(factor)}, which is ${val} ${up ? "plus" : "minus"} ${show(change)} of it` },
        ...made.map(m => multiply(m, "Multiply", (up ? "+" : "-") + show(m.value))),
        step("Together", `${val}${made.map(m => ` ${sign} ${show(m.value)}`).join("")} ${is(exact, land)}`));
    }
    return { ask: `e^{${x}}`, value: Math.exp(x), unit, expr: `exp(${x})`,
      formulas: [...(at ? ["$e^{a + d} = e^a \\times e^d$"] : []), "$e^d \\approx 1 + d + \\frac{d^2}{2}$ for small $d$"], steps, land };
  }

  /* d / bottom in tenths, added to or taken off a: how a root is finished. */
  function inTenths(a, d, bottom, up) {
    const tenth = bottom / 10, t = Math.round(d / tenth), sign = up ? "+" : "-", land = round(up ? a + t / 10 : a - t / 10, 1);
    return { land, steps: t ? [
      step("Tenths", `${show(tenth)} \\times ${t} = ${show(t * tenth)}`, `a tenth of ${bottom} is ${show(tenth)}. ${show(t * tenth)} is the closest to ${d}`, (up ? "+" : "-") + show(t / 10)),
      step(up ? "Add" : "Take off", `${a} ${sign} ${show(t / 10)} = ${show(land)}`)]
      : [step("Tenths", "", `a tenth of ${bottom} is ${show(tenth)}. ${d} is under half of that, so ignore it`, "+0")] };
  }

  const ROOT = "$\\sqrt{a^2 + d} \\approx a + \\frac{d}{2a}$";

  /* The square root of a whole number that is not a square, to 1 decimal place. */
  function rootSteps(n) {
    const a = Math.round(Math.sqrt(n)), off = n - a * a, d = Math.abs(off), up = off > 0;
    if (!off) return null;
    const end = inTenths(a, d, 2 * a, up);
    return { land: end.land, steps: [
      ...square(a, "Nearest square"),
      step("Gap", `${n} - ${a * a} = ${off}`),
      step("Correction", `\\frac{${d}}{2 \\times ${a}} = \\frac{${d}}{${2 * a}}`, `${up ? "add" : "take off"} this, because ${a * a} is too ${up ? "small" : "big"}`),
      ...end.steps] };
  }

  function squareRoot(r) {
    const n = r.int(110, r.pick([999, 9500])), root = rootSteps(n);
    if (!root || n % 100 === 0) return null;
    return { ask: `\\sqrt{${n}}`, value: Math.sqrt(n), unit: 0.1, expr: `sqrt(${n})`,
      formulas: [ROOT], steps: root.steps, land: root.land };
  }

  function cubeRoot(r) {
    const n = r.int(100, 2100), a = Math.round(Math.cbrt(n)), off = n - a * a * a, d = Math.abs(off), up = off > 0;
    if (!off) return null;
    const end = inTenths(a, d, 3 * a * a, up);
    return { ask: `\\sqrt[3]{${n}}`, value: Math.cbrt(n), unit: 0.1, expr: `${n}^(1/3)`,
      formulas: ["$\\sqrt[3]{a^3 + d} \\approx a + \\frac{d}{3a^2}$"],
      steps: [
        step("Nearest cube", `${a}^3 = ${a * a * a}`, a <= 10 ? "know the cubes up to 10 by heart" : `$${a}^2 = ${a * a}$, then times ${a}`),
        step("Gap", `${n} - ${a * a * a} = ${off}`),
        step("Correction", `\\frac{${d}}{3 \\times ${a * a}} = \\frac{${d}}{${3 * a * a}}`, `${up ? "add" : "take off"} this, because ${a * a * a} is too ${up ? "small" : "big"}`),
        ...end.steps],
      land: end.land };
  }

  /* p as a fraction; the variance n p (1 - p) is kept whole */
  const CHANCES = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [1, 6], [1, 8], [3, 8], [1, 10], [3, 10]];

  function deviation(r) {
    const [p, q] = r.pick(CHANCES), m = r.int(3, 140), n = m * q * q, odds = p * (q - p), v = m * odds;
    if (n > 9000 || v < 20 || v > 2600) return null;
    const root = rootSteps(v);
    if (!root) return null;
    return { ask: `\\sqrt{${n} \\times \\frac{${p}}{${q}} \\times \\frac{${q - p}}{${q}}}`, value: Math.sqrt(v), unit: 0.1, expr: `sqrt(${n}*${p}/${q}*${q - p}/${q})`,
      formulas: ["the standard deviation of a count is $\\sqrt{np(1 - p)}$", ROOT],
      steps: [
        { part: "Find the variance" },
        step("Fractions", `\\frac{${p}}{${q}} \\times \\frac{${q - p}}{${q}} = \\frac{${odds}}{${q * q}}`),
        step("Divide", `\\frac{${n}}{${q * q}} = ${m}`),
        ...(odds > 1 ? [multiply(odds < 10 ? byDigit(m, odds, 0)
          : { sum: `${m} \\times ${odds} = ${v}`, note: productNote(m, odds) })] : []),
        { part: `Square root of ${v}` }, ...root.steps],
      land: root.land };
  }

  /* 1 − (what the steps came to), for the chance of at least one. */
  function fromOne(m) {
    const land = round(1 - m.land, 3);
    return Object.assign(m, { ask: `1 - ${m.ask}`, value: 1 - m.value, expr: `1-${m.expr}`, land,
      steps: [...m.steps, step("From 1", `1 - ${show(m.land)} = ${show(land)}`, "at least one, as 1 minus none")],
      sense: "" });
  }

  function smallPower(r) {
    const type = r.int(1, 5);
    const m = type <= 2 ? powerNearOne(r) : type === 3 ? powerByHand(r) : powerOfFraction(r);
    // Half the ones below 1 are asked as "at least one".
    return m && (m.value < 1 && r.sign() < 0 ? fromOne(m) : m);
  }

  /* 0.96^8 and 1.03^7: three terms of the binomial expansion will do. */
  function powerNearOne(r) {
    const x = r.int(1, 15) / 100, n = r.int(3, 20), up = r.sign() > 0, sign = up ? "+" : "-", p = round(up ? 1 + x : 1 - x, 2);
    const ways = n * (n - 1) / 2;
    if (n * (n - 1) * (n - 2) / 6 * x * x * x > 0.006 || n * x < 0.05) return null;
    const sq = round(x * x, 4), first = round(n * x, 2), second = round(ways * sq, 4);
    const exact = (up ? 1 + first : 1 - first) + second, land = round(exact, 3);
    return { ask: `${p}^{${n}}`, value: Math.pow(p, n), unit: 0.01, expr: `${p}^${n}`, land,
      sense: up ? `it grows every time, so it is above ${p}` : `every multiplication by ${p} makes it smaller, so it is below ${p}`,
      formulas: [`$(1 ${sign} x)^n \\approx 1 ${sign} nx + \\frac{n(n-1)}{2}x^2$`],
      steps: [
        step("Rewrite", `${p} = 1 ${sign} ${show(x)}`, `so $x = ${show(x)}$ and $n = ${n}$`),
        step("$nx$", `${n} \\times ${show(x)} = ${show(first)}`, "", (up ? "+" : "-") + show(first)),
        step("$x^2$", `${show(x)}^2 = ${show(sq)}`),
        step("$\\frac{n(n-1)}{2}$", `\\frac{${n} \\times ${n - 1}}{2} = ${ways}`),
        step("Multiply", `${ways} \\times ${show(sq)} = ${show(second)}`, "", "+" + show(second)),
        step("Together", `1 ${sign} ${show(first)} + ${show(second)} ${is(exact, land)}`)] };
  }

  /* 0.65^4: multiply by p over and over, in whichever way is easiest for p. */
  const TIMES = {
    0.35: [y => [y / 4, y / 10], () => `times 0.35 is a quarter and a tenth`],
    0.45: [y => [y / 2, -y / 20], () => `times 0.45 is a half, less a twentieth`],
    0.55: [y => [y / 2, y / 20], () => `times 0.55 is a half and a twentieth`],
    0.65: [y => [y / 2, y / 10, y / 20], () => `times 0.65 is a half, a tenth, and half that tenth`],
    0.75: [y => [y, -y / 4], y => `times 0.75 is take off a quarter: $${show(y)} \\div 4 ${is(y / 4, y / 4)}$`],
    0.85: [y => [y, -y / 10, -y / 20], () => `times 0.85 is take off a tenth, then half as much again`],
    0.9: [y => [y, -y / 10], () => `times 0.9 is take off a tenth`],
    0.95: [y => [y, -y / 20], () => `times 0.95 is take off half of a tenth`],
  };

  function powerByHand(r) {
    const P = 5 * r.int(6, 19), p = P / 100, n = r.int(3, 7), value = Math.pow(p, n);
    if (value < 0.04 || (P > 88 && n < 5) || P === 50) return null;
    const sq = round(p * p, 4), ways = TIMES[p];
    let at = round(sq, 3);
    const steps = [step(`$${p}^2$`, `${p}^2 ${is(sq, at)}`, P % 10 ? `$${P}^2$ is ${squareNote(P)}` : `$${P / 10}^2 = ${P * P / 100}$`, show(at))];
    for (let k = 3; k <= n; k++) {
      let exact, sum, note;
      if (ways) {
        const bits = ways[0](at);
        exact = bits.reduce((v, b) => v + b, 0);
        sum = bits.map((b, i) => (i ? (b < 0 ? "- " : "+ ") : "") + show(Math.abs(b))).join(" ");
        note = ways[1](at);
      } else {
        const m = byDigit(at, P / 10, -1);
        exact = m.value; sum = `${show(at)} \\times ${p}`; note = m.note;
      }
      const to = round(exact, 3);
      steps.push(step(`$${p}^${k}$`, `${sum} ${is(exact, to)}`, note, show(to)));
      at = to;
    }
    return { ask: `${p}^{${n}}`, value, unit: 0.01, expr: `${p}^${n}`, land: at, steps,
      formulas: ["$p^n = p^{n-1} \\times p$"], sense: `every multiplication by ${p} makes it smaller, so it is below ${p}` };
  }

  /* (5/6)^4: no six in four rolls. */
  function powerOfFraction(r) {
    const b = r.int(3, 13), a = r.int(1, b - 1), n = r.int(2, 6), top = Math.pow(a, n), bottom = Math.pow(b, n);
    if (gcd(a, b) > 1 || bottom > 2200 || (n === 2 && b < 7) || top / bottom < 0.04 || top / bottom > 0.94) return null;
    const climb = (x, tag) => {
      const run = [x];
      while (run.length < n) run.push(run[run.length - 1] * x);
      return step(tag, `${x}^${n} = ${run[n - 1]}`, x > 1 && n > 2 ? `$${run.join("$, $")}$` : "");
    };
    const s = share(top, bottom);
    return { ask: `\\left(\\frac{${a}}{${b}}\\right)^{${n}}`, value: top / bottom, unit: 0.01, expr: `(${a}/${b})^${n}`,
      formulas: ["$\\left(\\frac{a}{b}\\right)^n = \\frac{a^n}{b^n}$"],
      steps: [climb(a, "Top"), climb(b, "Bottom"), { part: `Divide ${top} by ${bottom}` }, ...s.steps],
      land: s.value, sense: `every multiplication by the fraction makes it smaller` };
  }

  const KINDS = [["two-digit ×", times], ["ratio near 1", nearOne], ["pairs over N", pairs], ["draw two", cards],
    ["add fractions", addFractions], ["awkward ÷", divide], ["× a constant", constant], ["undo a log", undoLog], ["take a log", takeLog],
    ["power of e", powerOfE], ["square root", squareRoot], ["cube root", cubeRoot], ["std deviation", deviation], ["small powers", smallPower]];

  /* A question to put in a paper: one whose shortcut really does land close
     enough, with room to spare. */
  function draw(build, r) {
    for (;;) {
      const m = build(r);
      if (m && Math.abs(m.land - m.value) < 0.75 * m.unit) return m;
    }
  }

  /* ---- Making a paper ------------------------------------------------------------- */

  function tools(rand) {
    const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
    return { int, pick: list => list[int(0, list.length - 1)], sign: () => rand() < 0.5 ? -1 : 1 };
  }

  function working(m) {
    const rows = m.steps.map(x => x.part
      ? `<li class="part">${x.part}</li>`
      : `<li><span class="tag">${x.tag}</span><span class="does">${x.sum ? `<span class="sum">$${x.sum}$</span>` : ""}${
        x.note ? `<span class="note">${x.note}</span>` : ""}</span><span class="result">${x.result.replace("-", "\u2212")}</span></li>`).join("");
    return `<div class="route">
      <div class="formula">${m.formulas.map(f => `<div>${f}</div>`).join("")}</div>
      <ol class="steps">${rows}</ol>
      <p class="land">Type <b>${show(m.land)}</b>${m.sense ? `<span class="note">Size check: ${m.sense}.</span>` : ""}</p>
    </div>`;
  }

  /* `avoid` is a Set of check.expr from earlier papers. It is a strong wish and
     not a rule: after a few hundred tries a repeat is better than a hang. */
  function make(count, rand, avoid) {
    const r = tools(rand || Math.random), asked = new Set(), out = [];
    const mix = list => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = r.int(0, i), t = list[i];
        list[i] = list[j]; list[j] = t;
      }
      return list;
    };
    // Deal the kinds round in turn, in a new order each time, so any length is
    // as even as it can be.
    const kinds = mix(KINDS.slice());
    for (let i = 0; i < count; i++) {
      const [name, build] = kinds[i % kinds.length];
      let made = draw(build, r);
      for (let tries = 0; asked.has(made.expr) || (avoid && avoid.has(made.expr) && tries < 400); tries++) made = draw(build, r);
      asked.add(made.expr);
      out.push({ name, made });
    }
    mix(out);
    return out.map(({ name, made: m }, i) => {
      const d = { 1: 0, 0.1: 1, 0.01: 2 }[m.unit];
      const answer = Math.abs(m.value).toFixed(d);
      return {
        id: "last-step-" + (i + 1), generated: true,
        category: "last steps", breakdown: name, difficulty: 1, time: 40,
        question: m.exact ? `$${m.ask}$` : `$${m.ask}$ <span class="to">to ${m.unit === 1 ? "the " : ""}${PLACES[m.unit]}</span>`,
        numeric: { value: m.value, unit: m.unit },
        shortAnswer: m.exact ? answer : `${answer} (${m.value.toFixed(d + 2)}…)`,
        solution: working(m),
        check: { expr: m.expr },
      };
    });
  }

  /* How many different questions turn up for each kind in `tries` attempts. */
  function audit(tries, rand) {
    const r = tools(rand || Math.random);
    return KINDS.map(([name, build]) => {
      const seen = new Set();
      for (let i = 0; i < tries; i++) seen.add(draw(build, r).expr);
      return { name, distinct: seen.size };
    });
  }

  return { id: "last-step", name: "Last steps of estimation questions", make, audit, remember: q => q.check.expr };
})());
