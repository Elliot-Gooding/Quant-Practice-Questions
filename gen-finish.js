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
     Each piece returns { steps: [html], value }, and the kinds string them
     together.
     ======================================================================== */

  /* x times one digit in some decimal place: 0.76 × 0.5, 63 × 0.03, 14 × 30.
     Drops the decimal points, splits the number into its places, multiplies,
     and puts the point back. */
  function byDigit(x, digit, place) {
    const factor = digit * Math.pow(10, place), value = round(x * factor, 8);
    const sum = `${show(x)} \\times ${show(factor)}`;
    const bare = Number(show(x).replace(".", "").replace(/^0+/, "").replace(/0+$/, ""));
    if (digit === 1 || bare < 10) return { text: `$${sum} = ${show(value)}$`, value };
    const parts = String(bare).split("").map((ch, i, all) => Number(ch) * Math.pow(10, all.length - 1 - i) * digit).filter(Boolean);
    const whole = `$${bare} \\times ${digit} = ${parts.length > 1 ? parts.join(" + ") + " = " : ""}${bare * digit}$`;
    return { text: show(x) === String(bare) && place === 0 ? whole : `$${sum}$: ${whole}, so $${show(value)}$`, value };
  }

  /* The square of a multiple of 5, which costs nothing. */
  function easySquare(m) {
    const t = Math.floor(m / 10);
    return m % 10 === 5
      ? `$${m}^2$: ${t} times the next number up is $${t} \\times ${t + 1} = ${t * (t + 1)}$, then put 25 on the end: $${m}^2 = ${m * m}$`
      : `$${m}^2 = ${m * m}$, from $${t}^2 = ${t * t}$`;
  }

  function square(a) {
    if (a <= 25) return [`$${a}^2 = ${a * a}$, one to know by heart.`];
    if (a % 5 === 0) return [easySquare(a) + "."];
    const t = 5 * Math.round(a / 5), k = Math.abs(a - t), sign = a > t ? "+" : "-";
    return [easySquare(t) + ".",
      `$${a}^2 = (${t} ${sign} ${k})^2 = ${t * t} ${sign} 2 \\times ${t} \\times ${k} + ${k * k} = ${t * t} ${sign} ${2 * t * k} + ${k * k} = ${a * a}$.`];
  }

  /* Two whole numbers, by whichever of four ways is least work. */
  function product(a, b) {
    const value = a * b, both = [[a, b], [b, a]];
    const digit = both.filter(([x]) => x < 10)[0];
    if (digit) return { formula: "$a(b + c) = ab + ac$", steps: [byDigit(digit[1], digit[0], 0).text + "."], value };

    const ten = both.filter(([x]) => x % 10 === 0 && x <= 90)[0];
    if (ten) return { formula: "$a(b + c) = ab + ac$", steps: [byDigit(ten[1], ten[0] / 10, 1).text + "."], value };

    const five = both.filter(([x, y]) => x % 10 === 5 && x <= 45 && y % 2 === 0)[0];
    if (five) {
      const [x, y] = five;
      return { formula: "$ab = 2a \\times \\frac{b}{2}$", value, steps: [
        `${x} ends in 5 and ${y} is even, so double one and halve the other: $2 \\times ${x} = ${2 * x}$ and $${y} \\div 2 = ${y / 2}$.`,
        byDigit(y / 2, x / 5, 1).text + "."] };
    }

    const near = both.filter(([x]) => Math.abs(x - 10 * Math.round(x / 10)) <= 2)[0];
    if (near) {
      const [x, y] = near, t = 10 * Math.round(x / 10), off = Math.abs(x - t), down = x < t;
      const main = t === 100 ? { text: `$${y} \\times 100 = ${y * 100}$` } : byDigit(y, t / 10, 1);
      return { formula: down ? "$a(t - k) = at - ak$" : "$a(t + k) = at + ak$", value, steps: [
        `${x} is close to ${t}: write $${x} = ${t} ${down ? "-" : "+"} ${off}$.`,
        main.text + ".",
        `$${y} \\times ${off} = ${y * off}$.`,
        `${down ? "Take it off" : "Add it on"}: $${y * t} ${down ? "-" : "+"} ${y * off} = ${value}$.`] };
    }

    const mid = (a + b) / 2, k = Math.abs(a - b) / 2;
    if (Number.isInteger(mid) && mid % 5 === 0 && k <= 9)
      return { formula: "$(m - k)(m + k) = m^2 - k^2$", value, steps: [
        `The middle of ${a} and ${b} is ${mid}, and each is ${k} away from it.`,
        easySquare(mid) + ".",
        `$${k}^2 = ${k * k}$.`,
        `$${mid * mid} - ${k * k} = ${value}$.`] };

    const [x, y] = b % 10 <= a % 10 ? [a, b] : [b, a], tens = 10 * Math.floor(y / 10), units = y % 10;
    return { formula: "$a(b + c) = ab + ac$", value, steps: [
      `Split ${y} into ${tens} and ${units}.`,
      byDigit(x, tens / 10, 1).text + ".",
      byDigit(x, units, 0).text + ".",
      `Add them: $${x * tens} + ${x * units} = ${value}$.`] };
  }

  /* top / bottom to the nearest hundredth, by tenths and then hundredths. */
  function share(top, bottom) {
    const steps = [], tenth = bottom / 10, hundredth = bottom / 100;
    const t = Math.round(top / tenth), made = round(t * tenth, 6), left = round(top - made, 6);
    if (t) steps.push(`Tenths first. One tenth of ${bottom} is ${show(tenth)}. ${byDigit(tenth, t, 0).text}, ${
      !left ? `exactly ${top}` : `which is ${show(Math.abs(left))} ${left > 0 ? "short of" : "more than"} ${show(top)}`}. So $${show(t / 10)}$${left ? " to start" : ""}.`);
    if (!left) return { steps, value: t / 10 };
    const u = Math.round(Math.abs(left) / hundredth), value = round((10 * t + (left > 0 ? u : -u)) / 100, 2);
    steps.push(`${t ? "Now hundredths." : "It is under a tenth, so go straight to hundredths."} One hundredth of ${bottom} is ${show(hundredth)}. ${u
      ? `$${u} \\times ${show(hundredth)} = ${show(u * hundredth)}$ is the closest to ${show(Math.abs(left))}, so ${
        t ? `${left > 0 ? "add" : "take off"} $${show(u / 100)}$. $${show(t / 10)} ${left > 0 ? "+" : "-"} ${show(u / 100)} = ${show(value)}$` : `$${show(value)}$`}.`
      : `${show(Math.abs(left))} is less than half of that, so ignore it: $${show(value)}$.`}`);
    return { steps, value };
  }

  /* x × y for two decimals below 1, y having at most two places. */
  function decimals(x, y) {
    if (x >= 0.85 && x > y) { const t = x; x = y; y = t; }
    const steps = [];
    const bits = hundredths => [[Math.floor(hundredths / 10), -1], [hundredths % 10, -2]].filter(b => b[0]);
    if (y >= 0.85) {
      const off = Math.round(100 * (1 - y));
      const made = bits(off).map(([d, p]) => byDigit(x, d, p));
      steps.push(`${show(y)} is ${show(off / 100)} short of 1, so take ${show(off / 100)} of ${show(x)} off ${show(x)}.`);
      for (const m of made) steps.push(m.text + ".");
      const exact = made.reduce((v, m) => v - m.value, x), value = round(exact, 3);
      steps.push(`$${show(x)} - ${made.map(m => show(m.value)).join(" - ")} ${is(exact, value)}$.`);
      return { formula: "$x(1 - r) = x - xr$", steps, value };
    }
    const made = bits(Math.round(100 * y)).map(([d, p]) => byDigit(x, d, p));
    if (made.length > 1) steps.push(`Split ${show(y)} into ${bits(Math.round(100 * y)).map(([d, p]) => show(d * Math.pow(10, p))).join(" and ")}.`);
    for (const m of made) steps.push(m.text + ".");
    const exact = made.reduce((v, m) => v + m.value, 0), value = round(exact, 3);
    if (made.length > 1) steps.push(`Add them: $${made.map(m => show(m.value)).join(" + ")} ${is(exact, value)}$.`);
    return { formula: "$x(b + c) = xb + xc$", steps, value };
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
    const diff = Math.abs(a - b), up = a > b, part = share(diff, b), land = round(up ? 1 + part.value : 1 - part.value, 2);
    if (!part.value) return null;
    return { ask: `\\frac{${a}}{${b}}`, value: a / b, unit: 0.01, expr: `${a}/${b}`,
      formulas: [up ? "$\\frac{b + d}{b} = 1 + \\frac{d}{b}$" : "$\\frac{b - d}{b} = 1 - \\frac{d}{b}$"],
      steps: [
        `The top and bottom are close, so do not divide. Find the difference: $${Math.max(a, b)} - ${Math.min(a, b)} = ${diff}$.`,
        `So it is $1 ${up ? "+" : "-"} \\frac{${diff}}{${b}}$. Now find $\\frac{${diff}}{${b}}$.`,
        ...part.steps,
        `$1 ${up ? "+" : "-"} ${show(part.value)} = ${show(land)}$.`],
      land, sense: `the top is ${up ? "bigger" : "smaller"}, so the answer is ${up ? "above" : "below"} 1.` };
  }

  function pairs(r) {
    const n = r.int(14, 60), N = r.pick([365, 365, 216, 128]);
    const count = n * (n - 1) / 2, whole = Math.floor(count / N), rest = count - whole * N;
    if (n % 10 === 0 || !rest) return null;
    const even = n % 2 === 0 ? n : n - 1, odd = n % 2 === 0 ? n - 1 : n;
    const p = product(even / 2, odd), part = share(rest, N), land = round(whole + part.value, 2);
    return { ask: `\\binom{${n}}{2} \\times \\frac{1}{${N}}`, value: count / N, unit: 0.01, expr: `${n}*${n - 1}/2/${N}`,
      formulas: ["$\\binom{n}{2} = \\frac{n(n-1)}{2}$", p.formula],
      steps: [
        `$\\binom{${n}}{2} = \\frac{${n} \\times ${n - 1}}{2}$. Halve the even number: $${even} \\div 2 = ${even / 2}$, so it is $${even / 2} \\times ${odd}$.`,
        ...p.steps,
        whole ? `Now divide ${count} by ${N}. It goes in ${whole === 1 ? "once" : whole + " times"}: $${count} - ${
          whole === 1 ? "" : `${whole} \\times `}${N} = ${rest}$ left over. So it is $${whole} + \\frac{${rest}}{${N}}$.`
          : `Now divide by ${N}. ${count} is smaller than ${N}, so the answer is below 1.`,
        ...part.steps,
        ...(whole ? [`$${whole} + ${show(part.value)} = ${show(land)}$.`] : [])],
      land };
  }

  const DEALS = [[39, 51, 26, 50], [48, 52, 47, 51], [26, 52, 25, 51], [39, 52, 38, 51], [36, 52, 35, 51],
    [16, 52, 15, 51], [20, 52, 19, 51], [40, 52, 39, 51], [32, 52, 31, 51], [13, 51, 39, 50], [44, 52, 43, 51],
    [30, 50, 29, 49], [45, 50, 44, 49], [35, 40, 34, 39], [18, 30, 17, 29], [24, 36, 23, 35], [7, 12, 6, 11],
    [28, 36, 27, 35], [15, 20, 14, 19], [21, 27, 20, 26], [55, 60, 54, 59], [22, 25, 21, 24]];

  function cards(r) {
    const [a, b, c, d] = r.pick(DEALS), steps = [];
    function one(top, bottom, which) {
      const g = gcd(top, bottom), p = top / g, q = bottom / g;
      const cancel = g > 1 ? `Both parts of the ${which} fraction divide by ${g}: $\\frac{${top}}{${bottom}} = \\frac{${p}}{${q}}$.`
        : `The ${which} fraction, $\\frac{${top}}{${bottom}}$, does not cancel.`;
      const easy = { 2: 1, 4: 1, 5: 1, 10: 1 }[q];
      if (easy) { steps.push(`${cancel} That is $${show(p / q)}$.`); return p / q; }
      steps.push(`${cancel} Turn it into a decimal.`);
      const s = share(p, q);
      steps.push(...s.steps);
      return s.value;
    }
    const x = one(a, b, "first"), y = one(c, d, "second"), m = decimals(x, y);
    // Two figures each is what a head can multiply; keep only the deals where
    // that is close enough.
    if (Math.abs(m.value - a * c / (b * d)) > 0.0085) return null;
    steps.push(`Two figures each is enough for 2 decimal places. Now $${show(x)} \\times ${show(y)}$.`, ...m.steps);
    return { ask: `\\frac{${a}}{${b}} \\times \\frac{${c}}{${d}}`, value: a * c / (b * d), unit: 0.01, expr: `${a}/${b}*${c}/${d}`,
      formulas: ["$\\frac{kp}{kq} = \\frac{p}{q}$", m.formula], steps, land: m.value,
      sense: `both fractions are below 1, so the answer is smaller than either of them.` };
  }

  function divide(r) {
    const b = r.int(23, 97), a = r.int(Math.ceil(b * 0.15), Math.floor(b * 0.94));
    if (b % 10 === 0 || gcd(a, b) > 1) return null;
    const s = share(a, b);
    return { ask: `\\frac{${a}}{${b}}`, value: a / b, unit: 0.01, expr: `${a}/${b}`,
      formulas: ["$\\frac{a}{b} = g + \\frac{a - gb}{b}$ for any first guess $g$"], steps: s.steps, land: s.value };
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
    const chain = (list, f) => list.map((b, i) => (b[0] < 0 ? " - " : i ? " + " : "") + f(b)).join("");
    const used = round(bits.reduce((v, b) => v + b[0] * size(b), 0), 4);
    const made = bits.map(b => byDigit(k, b[1], b[2]));
    const exact = bits.reduce((v, b, i) => v + b[0] * made[i].value, 0), land = round(exact, unit === 1 ? 1 : 2);
    let i = 0;
    return { ask: `${k} \\times ${tex}`, value, unit, expr: `${k}*${expr}`,
      formulas: [`$${tex} \\approx ${show(used)}$, one to know by heart`, "$k(a + b) = ka + kb$"],
      steps: [
        `Break it into single digits: $${show(used)} = ${chain(bits, b => show(size(b)))}$.`,
        ...made.map(m => m.text + "."),
        `Put them together: $${chain(bits, () => show(made[i++].value))} ${is(exact, land)}$.`],
      land };
  }

  /* n, its log to 3 places, and how to get that log from log 2 and log 3 */
  const LOGS = [[1.2, 0.079, "\\log 3 + 2\\log 2 - 1 = 0.477 + 0.602 - 1"], [1.5, 0.176, "\\log 3 - \\log 2 = 0.477 - 0.301"],
    [2, 0.301], [2.5, 0.398, "1 - 2\\log 2 = 1 - 0.602"], [3, 0.477], [4, 0.602, "2\\log 2 = 2 \\times 0.301"],
    [5, 0.699, "1 - \\log 2 = 1 - 0.301"], [6, 0.778, "\\log 2 + \\log 3 = 0.301 + 0.477"], [7, 0.845],
    [8, 0.903, "3\\log 2 = 3 \\times 0.301"], [9, 0.954, "2\\log 3 = 2 \\times 0.477"]];

  function undoLog(r) {
    const x = r.int(5, 96) / 100;
    const [n, log, how] = LOGS.reduce((best, l) => Math.abs(l[1] - x) < Math.abs(best[1] - x) ? l : best);
    const gap = round(x - log, 3), size = Math.abs(gap), up = gap > 0;
    const two = round(2 * size, 4), three = round(0.3 * size, 4), extra = round(two + three, 3);
    if (!extra) return null;
    // n lots of the small change, n being a digit or one of 1.2, 1.5, 2.5
    const whole = Math.floor(n), rest = Math.round(10 * (n - whole)), exact = n * extra, change = round(exact, 2);
    const land = round(up ? n + change : n - change, 2);
    return { ask: `10^{${x}}`, value: Math.pow(10, x), unit: 0.1, expr: `10^${x}`,
      formulas: ["$10^{a + d} = 10^a \\times 10^d$", "$10^d \\approx 1 + 2.3d$ for small $d$, because $\\ln 10 = 2.3$"],
      steps: [
        `Find the nearest log you know: $\\log_{10} ${n} ${how ? `= ${how} ` : ""}= ${log}$${how ? "" : ", one to know by heart"}. So $10^{${log}} = ${n}$.`,
        `The gap: $${x} - ${log} = ${show(gap)}$. So $10^{${x}} = ${n} \\times 10^{${show(gap)}}$.`,
        `$2.3 \\times ${show(size)}$: $2 \\times ${show(size)} = ${show(two)}$ and $0.3 \\times ${show(size)} = ${show(three)}$, together $${
          show(two)} + ${show(three)} ${is(two + three, extra)}$. So $10^{${show(gap)}} \\approx 1 ${up ? "+" : "-"} ${show(extra)}$.`,
        rest
          ? `$${n} \\times ${show(extra)}$: $${whole} \\times ${show(extra)} = ${show(whole * extra)}$ and $0.${rest} \\times ${show(extra)} = ${
            show(0.1 * rest * extra)}$, together $${show(whole * extra)} + ${show(0.1 * rest * extra)} ${is(exact, change)}$.`
          : `$${n} \\times ${show(extra)} ${is(exact, change)}$.`,
        `$${n} ${up ? "+" : "-"} ${show(change)} = ${show(land)}$.`],
      land };
  }

  const EXPS = [[-3, 0.05], [-2.5, 0.082], [-2, 0.135], [-1.5, 0.223], [-1, 0.368], [-0.7, 0.497], [-0.5, 0.607],
    [0, 1], [0.5, 1.65], [0.7, 2.01], [1, 2.72], [1.5, 4.48], [2, 7.39]];

  function powerOfE(r) {
    const x = r.sign() < 0 ? -r.int(6, 300) / 100 : r.int(6, 210) / 100;
    const [at, val] = EXPS.reduce((best, l) => Math.abs(l[0] - x) < Math.abs(best[0] - x) ? l : best);
    const gap = round(x - at, 2), d = Math.abs(gap), up = gap > 0;
    if (!gap) return null;
    const unit = x < 0 ? 0.01 : 0.1;
    const sq = round(d * d, 4), half = round(sq / 2, 3), change = round(up ? d + half : d - half, 3);
    const steps = [];
    if (at) steps.push(`Split off the nearest power you know: $${show(x)} = ${show(at)} ${up ? "+" : "-"} ${show(d)}$. So $e^{${x}} = e^{${at}} \\times e^{${
      show(gap)}}$, and $e^{${at}} \\approx ${val}$ is one to know by heart.`);
    steps.push(`$${show(d)}^2 = ${show(sq)}$${d >= 0.1 ? ` (from $${Math.round(100 * d)}^2 = ${Math.round(1e4 * sq)}$)` : ""}, and half of it is $\\frac{${show(sq)}}{2} ${is(sq / 2, half)}$${
      half ? "" : ", small enough to leave out"}.`);
    const factor = round(up ? 1 + change : 1 - change, 3);
    steps.push(`$e^{${show(gap)}} \\approx 1 ${up ? "+" : "-"} ${show(d)}${half ? ` + ${show(half)}` : ""} = ${show(factor)}$.`);
    let land = factor;
    if (at) {
      // val × (1 ± change), the change one digit at a time
      const digits = [[Math.floor(change * 10 + 1e-9), -1], [Math.floor(change * 100 + 1e-9) % 10, -2], [Math.round(change * 1000) % 10, -3]].filter(b => b[0]);
      const made = digits.map(([g, p]) => byDigit(val, g, p));
      const exact = made.reduce((v, m) => up ? v + m.value : v - m.value, val);
      land = round(exact, unit === 0.01 ? 3 : 2);
      const sign = up ? " + " : " - ";
      steps.push(`Multiply: $${val} \\times ${show(factor)}$ is ${val} ${up ? "plus" : "minus"} $${val} \\times ${show(change)}$.`,
        ...made.map(m => m.text + "."),
        `$${val}${made.map(m => sign + show(m.value)).join("")} ${is(exact, land)}$.`);
    }
    return { ask: `e^{${x}}`, value: Math.exp(x), unit, expr: `exp(${x})`,
      formulas: [...(at ? ["$e^{a + d} = e^a \\times e^d$"] : []), "$e^d \\approx 1 + d + \\frac{d^2}{2}$ for small $d$"], steps, land };
  }

  function squareRoot(r) {
    const n = r.int(110, r.pick([999, 9500])), a = Math.round(Math.sqrt(n)), off = n - a * a, d = Math.abs(off), up = off > 0;
    if (!off || n % 100 === 0) return null;
    // One decimal place is wanted, so tenths are enough.
    const tenth = a / 5, t = Math.round(d / tenth), land = round(up ? a + t / 10 : a - t / 10, 1);
    return { ask: `\\sqrt{${n}}`, value: Math.sqrt(n), unit: 0.1, expr: `sqrt(${n})`,
      formulas: ["$\\sqrt{a^2 + d} \\approx a + \\frac{d}{2a}$", ...(a > 25 && a % 5 ? ["$(t \\pm k)^2 = t^2 \\pm 2tk + k^2$"] : [])],
      steps: [
        `Find the whole number whose square is nearest to ${n}. It is ${a}:`,
        ...square(a),
        `The gap: $${n} - ${a * a} = ${off}$, so $\\sqrt{${n}} \\approx ${a} ${up ? "+" : "-"} \\frac{${d}}{2 \\times ${a}} = ${a} ${up ? "+" : "-"} \\frac{${d}}{${2 * a}}$.`,
        `You only need 1 decimal place, so count tenths. One tenth of ${2 * a} is ${show(tenth)}, and ${t
          ? `$${t} \\times ${show(tenth)} = ${show(t * tenth)}$ is the closest to ${d}, so the correction is $${show(t / 10)}$`
          : `${d} is less than half of that, so there is nothing to correct`}.`,
        ...(t ? [`$${a} ${up ? "+" : "-"} ${show(t / 10)} = ${show(land)}$.`] : [])],
      land };
  }

  /* p, and the largest power of it worth doing in your head */
  const SMALL = [[0.6, 5], [0.65, 3], [0.7, 5], [0.75, 4], [0.8, 6], [0.85, 4], [0.9, 6], [0.92, 5], [0.95, 6]];

  function smallPower(r) {
    const [p, most] = r.pick(SMALL), n = r.int(3, most), x = round(1 - p, 2);
    const ways = n * (n - 1) / 2, next = n * (n - 1) * (n - 2) / 6 * x * x * x;
    const base = { ask: `${p}^${n}`, value: Math.pow(p, n), unit: 0.01, expr: `${p}^${n}`,
      sense: `every multiplication by ${p} makes it smaller, so the answer is below ${p}.` };

    // Close enough to 1: three terms of the binomial expansion will do.
    if (next < 0.006) {
      const sq = round(x * x, 4), first = round(n * x, 2), second = round(ways * sq, 4), exact = 1 - first + second, land = round(exact, 3);
      return Object.assign(base, { land,
        formulas: ["$(1 - x)^n \\approx 1 - nx + \\frac{n(n-1)}{2}x^2$"],
        steps: [
          `$${p} = 1 - ${show(x)}$, so $x = ${show(x)}$ and $n = ${n}$.`,
          `$nx = ${n} \\times ${show(x)} = ${show(first)}$.`,
          `$\\frac{n(n-1)}{2} = \\frac{${n} \\times ${n - 1}}{2} = ${ways}$.`,
          `$x^2 = ${show(x)}^2 = ${show(sq)}$, and $${ways} \\times ${show(sq)} = ${show(second)}$.`,
          `$1 - ${show(first)} + ${show(second)} ${is(exact, land)}$.`] });
    }

    // Otherwise multiply by p over and over, in whichever way is easiest for p.
    const steps = [], P = Math.round(100 * p);
    let at = round(p * p, 4);
    steps.push(P % 10 ? `Square it: ${easySquare(P)}, so $${p}^2 = ${show(at)}$.` : `Square it: $${P / 10}^2 = ${P * P / 100}$, so $${p}^2 = ${show(at)}$.`);
    if (at !== round(at, 3)) { steps.push(`Three figures is plenty: $${show(at)} \\approx ${show(round(at, 3))}$.`); at = round(at, 3); }
    let formula = "$p^n = p^{n-1} \\times p$";
    for (let k = 3; k <= n; k++) {
      let text, exact;
      if (p === 0.75) {
        const q = at / 4; exact = at - q;
        text = `take off a quarter. $${show(at)} \\div 4 = ${show(q)}$, and $${show(at)} - ${show(q)}`;
      } else if (p === 0.9) {
        exact = at * 0.9;
        text = `take off a tenth. $${show(at)} - ${show(at / 10)}`;
      } else if (p === 0.85) {
        exact = at * 0.85;
        text = `take off a tenth and then half as much again. A tenth is $${show(at / 10)}$ and half of that is $${show(at / 20)}$. $${
          show(at)} - ${show(at / 10)} - ${show(at / 20)}`;
      } else if (p === 0.65) {
        exact = at * 0.65;
        text = `take a half, a tenth, and half of that tenth: $${show(at / 2)}$, $${show(at / 10)}$ and $${show(at / 20)}$. $${
          show(at / 2)} + ${show(at / 10)} + ${show(at / 20)}`;
      } else {
        const m = byDigit(at, P / 10, -1); exact = m.value;
        const to = round(exact, 3);
        steps.push(`$${p}^${k}$: ${m.text}${to === exact ? "" : `, or about $${show(to)}$`}.`);
        at = to;
        continue;
      }
      const to = round(exact, 3);
      steps.push(`$${p}^${k}$: to multiply by ${p}, ${text} ${is(exact, to)}$.`);
      at = to;
    }
    if (p > 0.7 && p !== 0.8) formula += ", and $y \\times p = y - y(1 - p)$";
    return Object.assign(base, { land: at, formulas: [formula], steps });
  }

  const KINDS = [["two-digit ×", times], ["ratio near 1", nearOne], ["pairs over N", pairs], ["card fractions", cards],
    ["awkward ÷", divide], ["× a constant", constant], ["undo a log", undoLog], ["power of e", powerOfE],
    ["square root", squareRoot], ["small powers", smallPower]];

  /* ---- Making a paper ------------------------------------------------------------- */

  function tools(rand) {
    const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
    return { int, pick: list => list[int(0, list.length - 1)], sign: () => rand() < 0.5 ? -1 : 1 };
  }

  function working(m) {
    return `<div class="route">
      <p class="formula"><span class="label">${m.formulas.length > 1 ? "Formulas" : "Formula"}</span> ${
        m.formulas.map(f => `<span class="one">${f}</span>`).join("")}</p>
      <ol>${m.steps.map(s => `<li>${s}</li>`).join("")}</ol>
      <p>Type <b>${show(m.land)}</b>.${m.sense ? ` <span class="subtle">Check the size: ${m.sense}</span>` : ""}</p>
    </div>`;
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
        solution: working(m),
        check: { expr: m.expr },
      };
    });
  }

  return { id: "last-step", name: "Last steps of estimation questions", make };
})());
