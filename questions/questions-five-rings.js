/* ============================================================================
   FIVE RINGS-STYLE ESTIMATION QUESTIONS
   ----------------------------------------------------------------------------
   Written for the Five Rings trading assessment: a typed answer inside one
   minute, with the precision wanted stated in the question. Most cannot be
   worked out exactly in the time, which is the point — the solution shows the
   shortcut that gets close enough. They are practice questions in that style,
   not a record of what Five Rings asks. Plain multiplication is left out on
   purpose; the Flow file covers it.

   Each question has a typed answer instead of options:

     numeric      { value, unit } — the true value, and the size of one step of
                  the precision asked for ("nearest integer" is 1, "2 decimal
                  places" is 0.01). An answer counts if it is less than one
                  step from the true value, so a whole-number answer has to be
                  exact while an estimate has a little room either way.
     shortAnswer  the answer as you would write it; its first number is marked
                  against `numeric` by the validator.

   The kinds are weighted in formats.js, and there are exactly five papers'
   worth: 30 estimation, 10 each of calculus, geometry, number theory,
   combinatorics and probability, and 5 expected value.

   Every value was computed by machine before this file was written — exact
   integers and fractions, enumeration, or numerical integration.
   ========================================================================== */

QBank.add([

  /* ---- Estimation: logs and factorials --------------------------------------- */

  {
    id: "log-of-fifty-factorial", category: "estimation", breakdown: "logs and factorials", difficulty: 3,
    question: `What is $\\log_{10}(50!)$, to the nearest integer?`,
    numeric: { value: 64.48307487, unit: 1 },
    shortAnswer: `64 (more exactly 64.48)`,
    hint: `Stirling: $n! \\approx \\left(\\frac{n}{e}\\right)^n \\sqrt{2\\pi n}$. Take logs of each piece.`,
    solution: `<p>$\\frac{50}{e} \\approx 18.4$, and $\\log_{10} 18.4 \\approx 1.265$, so the main piece is $50 \\times 1.265 \\approx 63.2$.</p>
      <p>The square root adds $\\tfrac12 \\log_{10} 314 \\approx 1.25$. Total <b>64.5</b>. Leaving the square root out gives 63.2, which is too low.</p>`,
  },
  {
    id: "geometric-mean-to-fifty", category: "estimation", breakdown: "logs and factorials", difficulty: 3,
    question: `What is the geometric mean of $1, 2, 3, \\dots, 50$, to the nearest integer?`,
    numeric: { value: 19.48325423, unit: 1 },
    shortAnswer: `19 (more exactly 19.48)`,
    hint: `It is $(50!)^{1/50}$. What does Stirling leave after a 50th root?`,
    solution: `<p>The 50th root of $\\left(\\frac{50}{e}\\right)^{50}\\sqrt{100\\pi}$ is $\\frac{50}{e} \\times 314^{1/100}$.</p>
      <p>$\\frac{50}{e} \\approx 18.4$ and $314^{0.01} = e^{0.0575} \\approx 1.06$, giving <b>19.5</b>. Worth keeping: the geometric mean of 1 to $n$ is a little over $n/e$.</p>`,
  },
  {
    id: "log-two-of-a-million", category: "estimation", breakdown: "logs and factorials", difficulty: 1,
    question: `What is $\\log_2(1{,}000{,}000)$, to 1 decimal place?`,
    numeric: { value: 19.93156857, unit: 0.1 },
    shortAnswer: `19.9 (more exactly 19.93)`,
    hint: `$2^{10} = 1024$. How far over a million is its square?`,
    solution: `<p>$2^{20} \\approx 1.049$ million, about 4.9% too big. Each 1% is worth $\\frac{0.01}{\\ln 2} \\approx 0.0144$ in $\\log_2$, so take off about 0.07: <b>19.93</b>.</p>`,
  },
  {
    id: "log-two-central-binomial", category: "estimation", breakdown: "logs and factorials", difficulty: 3,
    question: `What is $\\log_2 \\binom{100}{50}$, to the nearest integer?`,
    numeric: { value: 96.34871716, unit: 1 },
    shortAnswer: `96 (more exactly 96.35)`,
    hint: `All the binomials in that row add up to $2^{100}$. What share does the middle one take?`,
    solution: `<p>The middle one takes the chance of exactly 50 heads in 100 flips, about $\\frac{1}{\\sqrt{50\\pi}} \\approx \\frac{1}{12.5}$.</p>
      <p>$\\log_2 12.5 \\approx 3.65$, so the answer is $100 - 3.65 =$ <b>96.35</b>.</p>`,
  },
  {
    id: "two-power-overtakes-three-power", category: "estimation", breakdown: "logs and factorials", difficulty: 2,
    question: `What is the smallest whole number $n$ for which $2^n > 3^{50}$?`,
    numeric: { value: 80, unit: 1 },
    shortAnswer: `80`,
    hint: `You need $n > 50\\log_2 3$.`,
    solution: `<p>$\\log_2 3 = \\frac{0.4771}{0.3010} \\approx 1.585$, and $50 \\times 1.585 = 79.25$, so $n =$ <b>80</b>.</p>`,
  },
  {
    id: "log-three-of-a-thousand", category: "estimation", breakdown: "logs and factorials", difficulty: 2,
    question: `What is $\\log_3 1000$, to 1 decimal place?`,
    numeric: { value: 6.28770982, unit: 0.1 },
    shortAnswer: `6.3 (more exactly 6.29)`,
    hint: `Change to base 10. You should know $\\log_{10} 3$ cold.`,
    solution: `<p>$\\frac{3}{\\log_{10} 3} = \\frac{3}{0.477} \\approx$ <b>6.29</b>. Sanity check: $3^6 = 729$, so it is a bit over 6.</p>`,
  },
  {
    id: "factorial-past-ten-billion", category: "estimation", breakdown: "logs and factorials", difficulty: 2,
    question: `What is the smallest $n$ for which $n!$ is more than $10^{10}$?`,
    numeric: { value: 14, unit: 1 },
    shortAnswer: `14`,
    hint: `Start from $10! \\approx 3.6$ million and keep one or two figures.`,
    solution: `<p>$10! \\approx 3.6 \\times 10^6$, $11! \\approx 4.0 \\times 10^7$, $12! \\approx 4.8 \\times 10^8$, $13! \\approx 6.2 \\times 10^9$, $14! \\approx 8.7 \\times 10^{10}$. So <b>14</b>.</p>`,
  },
  {
    id: "three-logs-added", category: "estimation", breakdown: "logs and factorials", difficulty: 2,
    question: `What is $\\log_2 3 + \\log_2 5 + \\log_2 7$, to 1 decimal place?`,
    numeric: { value: 6.71424552, unit: 0.1 },
    shortAnswer: `6.7 (more exactly 6.71)`,
    hint: `Combine them into one log before estimating anything.`,
    solution: `<p>It is $\\log_2 105$, and $128 = 2^7$ is close by. $\\frac{105}{128} \\approx 0.82$, whose natural log is about $-0.2$; divide by 0.693 to get $-0.29$.</p>
      <p>So $7 - 0.29 =$ <b>6.71</b>.</p>`,
  },
  {
    id: "product-of-fifty-odd-numbers", category: "estimation", breakdown: "logs and factorials", difficulty: 3,
    question: `What is $\\log_{10}(1 \\times 3 \\times 5 \\times \\cdots \\times 99)$, to the nearest integer?`,
    numeric: { value: 78.43542900, unit: 1 },
    shortAnswer: `78 (more exactly 78.44)`,
    hint: `The product is $\\frac{100!}{2^{50}\\, 50!}$. Put Stirling into the top and the bottom and see what cancels.`,
    solution: `<p>Almost everything cancels, leaving $\\sqrt{2}\\left(\\frac{100}{e}\\right)^{50}$.</p>
      <p>$\\log_{10} 36.8 \\approx 1.566$, times 50 is 78.3, and $\\log_{10}\\sqrt2 = 0.15$. Total <b>78.4</b>.</p>`,
  },
  {
    id: "x-to-the-x-is-a-thousand", category: "estimation", breakdown: "logs and factorials", difficulty: 2,
    question: `Solve $x^x = 1000$ for $x$, to 1 decimal place.`,
    numeric: { value: 4.55553571, unit: 0.1 },
    shortAnswer: `4.6 (more exactly 4.56)`,
    hint: `Take $\\log_{10}$: you need $x \\log_{10} x = 3$. Try a value between 4 and 5.`,
    solution: `<p>At 4.5: $4.5 \\times 0.653 = 2.94$. At 4.6: $4.6 \\times 0.663 = 3.05$. Halfway between is <b>4.55</b>, so either 4.5 or 4.6 is close enough.</p>`,
  },

  /* ---- Estimation: roots -------------------------------------------------------- */

  {
    id: "root-of-two-thousand", category: "estimation", breakdown: "roots", difficulty: 1,
    question: `What is $\\sqrt{2000}$, to 1 decimal place?`,
    numeric: { value: 44.72135955, unit: 0.1 },
    shortAnswer: `44.7 (more exactly 44.72)`,
    hint: `Find the nearest perfect square and correct by the gap over twice the root.`,
    solution: `<p>$45^2 = 2025$, which is 25 too big. The correction is $\\frac{25}{2 \\times 45} \\approx 0.28$, so $45 - 0.28 =$ <b>44.72</b>.</p>`,
  },
  {
    id: "cube-root-of-a-hundred", category: "estimation", breakdown: "roots", difficulty: 2,
    question: `What is $\\sqrt[3]{100}$, to 2 decimal places?`,
    numeric: { value: 4.64158883, unit: 0.01 },
    shortAnswer: `4.64`,
    hint: `Either cube 4.6 and correct, or write it as $10^{2/3}$.`,
    solution: `<p>$4.6^3 = 97.3$, short by 2.7. The slope of $x^3$ there is $3 \\times 4.6^2 \\approx 63.5$, so add $\\frac{2.7}{63.5} \\approx 0.04$: <b>4.64</b>.</p>
      <p>This one is worth remembering: $10^{2/3} \\approx 4.64$ and $10^{1/3} \\approx 2.15$.</p>`,
  },
  {
    id: "hundredth-root-of-a-hundred", category: "estimation", breakdown: "roots", difficulty: 2,
    question: `What is the 100th root of 100, to 3 decimal places?`,
    numeric: { value: 1.04712855, unit: 0.001 },
    shortAnswer: `1.047`,
    hint: `Write it as $e^{(\\ln 100)/100}$ and use $e^x \\approx 1 + x + \\frac{x^2}{2}$.`,
    solution: `<p>$\\ln 100 = 4.605$, so the exponent is 0.04605. Then $1 + 0.04605 + 0.00106 =$ <b>1.0471</b>. The squared term matters at this precision.</p>`,
  },
  {
    id: "root-of-one-point-one", category: "estimation", breakdown: "roots", difficulty: 1,
    question: `What is $\\sqrt{1.1}$, to 3 decimal places?`,
    numeric: { value: 1.04880885, unit: 0.001 },
    shortAnswer: `1.049`,
    hint: `$\\sqrt{1+x} \\approx 1 + \\frac{x}{2} - \\frac{x^2}{8}$.`,
    solution: `<p>$1 + 0.05 - \\frac{0.01}{8} = 1.04875 \\approx$ <b>1.049</b>. Stopping at 1.05 is just outside the precision asked for.</p>`,
  },
  {
    id: "two-roots-nearly-cancel", category: "estimation", breakdown: "roots", difficulty: 2,
    question: `What is $\\sqrt{101} - \\sqrt{99}$, to 3 decimal places?`,
    numeric: { value: 0.10000125, unit: 0.001 },
    shortAnswer: `0.100`,
    hint: `Do not work out each root. Multiply top and bottom by their sum.`,
    solution: `<p>$\\sqrt{101} - \\sqrt{99} = \\frac{101 - 99}{\\sqrt{101} + \\sqrt{99}} \\approx \\frac{2}{20} =$ <b>0.100</b>.</p>`,
  },
  {
    id: "root-inside-a-root", category: "estimation", breakdown: "roots", difficulty: 1,
    question: `What is $\\sqrt{20 + \\sqrt{20 + \\sqrt{20 + \\cdots}}}$, with the pattern going on for ever?`,
    numeric: { value: 5, unit: 1 },
    shortAnswer: `5`,
    hint: `Call the whole thing $x$. Where does $x$ appear inside itself?`,
    solution: `<p>$x = \\sqrt{20 + x}$, so $x^2 - x - 20 = 0 = (x-5)(x+4)$. It is positive, so <b>5</b>.</p>`,
  },
  {
    id: "fifth-root-of-a-thousand", category: "estimation", breakdown: "roots", difficulty: 2,
    question: `What is $\\sqrt[5]{1000}$, to 2 decimal places?`,
    numeric: { value: 3.98107171, unit: 0.01 },
    shortAnswer: `3.98`,
    hint: `It is $10^{0.6}$. Which number has a base-10 log very near 0.6?`,
    solution: `<p>$\\log_{10} 4 = 0.602$, so $10^{0.6}$ is 4 pulled down by a factor $10^{-0.00206}$, which is about $1 - 0.0047$.</p>
      <p>$4 \\times 0.9953 =$ <b>3.98</b>.</p>`,
  },
  {
    id: "long-thin-right-triangle", category: "estimation", breakdown: "roots", difficulty: 1,
    question: `A right-angled triangle has short sides 100 and 15. How long is the hypotenuse, to 1 decimal place?`,
    numeric: { value: 101.11874208, unit: 0.1 },
    shortAnswer: `101.1`,
    hint: `When one side is much shorter, the hypotenuse is $a + \\frac{b^2}{2a}$, nearly.`,
    solution: `<p>$100 + \\frac{225}{200} = 101.125$, so <b>101.1</b>.</p>`,
  },

  /* ---- Estimation: powers and growth ----------------------------------------------- */

  {
    id: "three-percent-forty-times", category: "estimation", breakdown: "powers and growth", difficulty: 2,
    question: `What is $1.03^{40}$, to 1 decimal place?`,
    numeric: { value: 3.26203779, unit: 0.1 },
    shortAnswer: `3.3 (more exactly 3.26)`,
    hint: `$\\ln(1+x) \\approx x - \\frac{x^2}{2}$. The second term matters here.`,
    solution: `<p>$\\ln 1.03 \\approx 0.03 - 0.00045 = 0.02955$, times 40 is 1.18. $e^{1.18} = e \\times e^{0.18} \\approx 2.718 \\times 1.197 \\approx$ <b>3.25</b>.</p>
      <p>Using plain $0.03 \\times 40 = 1.2$ gives 3.32: near enough to count here, but it eats most of your margin.</p>`,
  },
  {
    id: "two-percent-off-fifty-times", category: "estimation", breakdown: "powers and growth", difficulty: 2,
    question: `What is $0.98^{50}$, to 2 decimal places?`,
    numeric: { value: 0.36416968, unit: 0.01 },
    shortAnswer: `0.36`,
    hint: `Compare with $\\left(1 - \\frac1n\\right)^n \\approx \\frac1e$.`,
    solution: `<p>$\\ln 0.98 \\approx -0.0202$, times 50 is $-1.01$. $\\frac1e \\approx 0.368$, and another 1% off gives <b>0.364</b>.</p>`,
  },
  {
    id: "three-halves-tenth-power", category: "estimation", breakdown: "powers and growth", difficulty: 2,
    question: `What is $1.5^{10}$, to the nearest integer?`,
    numeric: { value: 57.66503906, unit: 1 },
    shortAnswer: `58 (more exactly 57.7)`,
    hint: `Square your way there: get $1.5^5$ first.`,
    solution: `<p>$1.5^2 = 2.25$, $1.5^4 \\approx 5.06$, $1.5^5 \\approx 7.6$, and $7.6^2 \\approx$ <b>57.8</b>. Fewer steps means less rounding error.</p>`,
  },
  {
    id: "tenth-root-of-two", category: "estimation", breakdown: "powers and growth", difficulty: 2,
    question: `A price doubles in 10 years, growing at the same rate every year. By what factor does it grow each year, to 3 decimal places?`,
    numeric: { value: 1.07177346, unit: 0.001 },
    shortAnswer: `1.072`,
    hint: `$2^{0.1} = e^{0.1 \\ln 2}$.`,
    solution: `<p>$0.1 \\times 0.6931 = 0.0693$, and $1 + 0.0693 + \\frac{0.0693^2}{2} = 1 + 0.0693 + 0.0024 =$ <b>1.0717</b>. The rule of 72 would say 7.2%.</p>`,
  },
  {
    id: "seven-to-the-seventh", category: "estimation", breakdown: "powers and growth", difficulty: 1,
    question: `What is $7^7$, to 1 significant figure?`,
    numeric: { value: 823543, unit: 100000 },
    shortAnswer: `800,000 (exactly 823,543)`,
    hint: `$7^2$ is nearly 50.`,
    solution: `<p>$7^6 = 49^3$, about 6% below $50^3 = 125{,}000$, so roughly 117,500. Times 7 is about 823,000: <b>800,000</b>.</p>`,
  },
  {
    id: "e-to-the-fifth", category: "estimation", breakdown: "powers and growth", difficulty: 1,
    question: `What is $e^5$, to the nearest 10?`,
    numeric: { value: 148.41315910, unit: 10 },
    shortAnswer: `150 (more exactly 148.4)`,
    hint: `$e^3$ is very close to a round number.`,
    solution: `<p>$e^3 \\approx 20.1$ and $e^2 \\approx 7.39$, so $e^5 \\approx 148.5$: <b>150</b>. Remember $e^3 \\approx 20$ and $e^{2.3} \\approx 10$.</p>`,
  },
  {
    id: "years-to-triple", category: "estimation", breakdown: "powers and growth", difficulty: 2,
    question: `Money grows at 4% a year, compounded yearly. How many years does it take to triple, to the nearest integer?`,
    numeric: { value: 28.01102276, unit: 1 },
    shortAnswer: `28`,
    hint: `The rule of 72 is for doubling. What plays the part of $\\ln 2$ here?`,
    solution: `<p>$\\frac{\\ln 3}{\\ln 1.04} \\approx \\frac{1.0986}{0.0392} \\approx$ <b>28</b>. As a rule of thumb, tripling takes about $\\frac{112}{r}$ years at $r$%.</p>`,
  },
  {
    id: "ninety-percent-until-one-percent", category: "estimation", breakdown: "powers and growth", difficulty: 2,
    question: `A filter lets 90% of the light through. What is the smallest number of filters, one behind another, that lets through less than 1%?`,
    numeric: { value: 44, unit: 1 },
    shortAnswer: `44`,
    hint: `You need $n \\times (-\\ln 0.9) > \\ln 100$.`,
    solution: `<p>$\\ln 100 = 4.605$ and $-\\ln 0.9 \\approx 0.10536$, so $n > 43.7$: <b>44</b>.</p>
      <p>Using 0.1 for $-\\ln 0.9$ gives 47, which is wrong; $x + \\frac{x^2}{2} = 0.105$ is good enough.</p>`,
  },
  {
    id: "root-two-to-the-fifteenth", category: "estimation", breakdown: "powers and growth", difficulty: 1,
    question: `What is $(\\sqrt2)^{15}$, to the nearest integer?`,
    numeric: { value: 181.01933598, unit: 1 },
    shortAnswer: `181`,
    hint: `Pull out the whole powers of 2 first.`,
    solution: `<p>$2^{7.5} = 128\\sqrt2 = 128 + 128 \\times 0.4142 \\approx 128 + 53 =$ <b>181</b>.</p>`,
  },

  /* ---- Estimation: quick approximations ------------------------------------------------ */

  {
    id: "thirty-seven-over-fifty-three", category: "estimation", breakdown: "quick approximations", difficulty: 1,
    question: `What is $\\frac{37}{53}$ as a decimal, to 3 decimal places?`,
    numeric: { value: 0.69811321, unit: 0.001 },
    shortAnswer: `0.698`,
    hint: `Which easy decimal times 53 is almost exactly 37?`,
    solution: `<p>$0.7 \\times 53 = 37.1$, over by 0.1. Take off $\\frac{0.1}{53} \\approx 0.0019$: <b>0.698</b>. Guess, then divide only the small error.</p>`,
  },
  {
    id: "pi-cubed", category: "estimation", breakdown: "quick approximations", difficulty: 1,
    question: `What is $\\pi^3$, to the nearest integer?`,
    numeric: { value: 31.00627668, unit: 1 },
    shortAnswer: `31`,
    hint: `$\\pi^2$ is just under 10. By how much?`,
    solution: `<p>$\\pi^2 \\approx 9.87$, which is 1.3% below 10. So $\\pi^3$ is 1.3% below 31.4: <b>31.0</b>.</p>`,
  },
  {
    id: "seconds-in-a-year", category: "estimation", breakdown: "quick approximations", difficulty: 1,
    question: `How many seconds are there in 365 days, to 2 significant figures?`,
    numeric: { value: 31536000, unit: 1000000 },
    shortAnswer: `32,000,000 (exactly 31,536,000)`,
    hint: `There is a well-known coincidence with $\\pi$.`,
    solution: `<p>A year is about $\\pi \\times 10^7$ seconds, or 31.4 million; the exact figure is 31,536,000. Either way it is close enough to <b>32,000,000</b>. You can type <code>3.2e7</code>.</p>`,
  },

  /* ---- Calculus: sums, integrals, slopes --------------------------------------------------- */

  {
    id: "length-of-a-parabola", category: "calculus", breakdown: "sums and integrals", difficulty: 3,
    question: `How long is the curve $y = x^2$ from $x = 0$ to $x = 3$, to 1 decimal place?`,
    numeric: { value: 9.74708876, unit: 0.1 },
    shortAnswer: `9.7 (more exactly 9.75)`,
    hint: `Do not integrate. Join up the points at $x = 0, 1, 2, 3$ with straight lines.`,
    solution: `<p>The three chords are $\\sqrt2$, $\\sqrt{10}$ and $\\sqrt{26}$, or $1.41 + 3.16 + 5.10 = 9.67$. A chord is always a little shorter than its curve, so nudge up: <b>9.7</b>.</p>
      <p>One straight line from end to end gives $\\sqrt{90} = 9.49$, which is a quick lower bound for any question like this.</p>`,
  },
  {
    id: "harmonic-sum-to-a-hundred", category: "calculus", breakdown: "sums and integrals", difficulty: 2,
    question: `What is $1 + \\frac12 + \\frac13 + \\cdots + \\frac{1}{100}$, to 1 decimal place?`,
    numeric: { value: 5.18737752, unit: 0.1 },
    shortAnswer: `5.2 (more exactly 5.19)`,
    hint: `It tracks $\\ln n$ plus a constant you should know.`,
    solution: `<p>$H_n \\approx \\ln n + 0.577$. Here $4.605 + 0.577 =$ <b>5.18</b>.</p>`,
  },
  {
    id: "sum-of-a-hundred-roots", category: "calculus", breakdown: "sums and integrals", difficulty: 3,
    question: `What is $\\sqrt1 + \\sqrt2 + \\sqrt3 + \\cdots + \\sqrt{100}$, to the nearest integer?`,
    numeric: { value: 671.46294710, unit: 1 },
    shortAnswer: `671 (more exactly 671.46)`,
    hint: `Integrate $\\sqrt x$ from 0 to 100, then correct by half the last term.`,
    solution: `<p>$\\int_0^{100}\\sqrt x\\,dx = \\frac23 \\times 1000 = 666.7$. The sum sits above the integral by about half the last term, 5: <b>671.7</b>, close enough to 671 or 672.</p>
      <p>The integral on its own misses by nearly 5, so always add the half-term.</p>`,
  },
  {
    id: "bell-curve-to-one", category: "calculus", breakdown: "sums and integrals", difficulty: 2,
    question: `What is $\\int_0^1 e^{-x^2}\\,dx$, to 2 decimal places?`,
    numeric: { value: 0.74682413, unit: 0.01 },
    shortAnswer: `0.75`,
    hint: `Expand $e^{-x^2}$ as a series and integrate term by term.`,
    solution: `<p>$1 - \\frac13 + \\frac1{10} - \\frac1{42} + \\cdots = 1 - 0.333 + 0.1 - 0.024 = 0.743$, and the next term adds 0.005: <b>0.747</b>.</p>`,
  },
  {
    id: "area-under-sine-squared", category: "calculus", breakdown: "sums and integrals", difficulty: 1,
    question: `What is $\\int_0^{\\pi} \\sin^2 x\\,dx$, to 2 decimal places?`,
    numeric: { value: 1.57079633, unit: 0.01 },
    shortAnswer: `1.57`,
    hint: `What do $\\sin^2$ and $\\cos^2$ add up to, and how do their averages compare?`,
    solution: `<p>They add to 1 and are the same shape shifted along, so each averages $\\frac12$ over $0$ to $\\pi$. Area $\\frac{\\pi}{2} =$ <b>1.57</b>.</p>`,
  },
  {
    id: "tail-of-inverse-squares", category: "calculus", breakdown: "sums and integrals", difficulty: 3,
    question: `What is $\\frac{1}{11^2} + \\frac{1}{12^2} + \\frac{1}{13^2} + \\cdots$, going on for ever, to 3 decimal places?`,
    numeric: { value: 0.09516634, unit: 0.001 },
    shortAnswer: `0.095`,
    hint: `Compare with $\\int \\frac{dx}{x^2}$, and think about where that integral should start.`,
    solution: `<p>Each term is close to the area over a strip one wide centred on it, so start the integral at 10.5: $\\frac{1}{10.5} =$ <b>0.0952</b>.</p>
      <p>Starting at 10 gives 0.1 and starting at 11 gives 0.091; both are outside the precision asked for.</p>`,
  },
  {
    id: "largest-x-to-the-one-over-x", category: "calculus", breakdown: "sums and integrals", difficulty: 2,
    question: `What is the largest value of $x^{1/x}$ for positive $x$, to 2 decimal places?`,
    numeric: { value: 1.44466786, unit: 0.01 },
    shortAnswer: `1.44`,
    hint: `Maximise the log, $\\frac{\\ln x}{x}$.`,
    solution: `<p>$\\frac{\\ln x}{x}$ peaks at $x = e$, where it is $\\frac1e = 0.368$. Then $e^{0.368} \\approx 1 + 0.368 + 0.068 + 0.008 =$ <b>1.444</b>.</p>
      <p>Quick check from below: $3^{1/3} = 1.442$.</p>`,
  },
  {
    id: "cosine-meets-x", category: "calculus", breakdown: "sums and integrals", difficulty: 2,
    question: `Solve $\\cos x = x$, with $x$ in radians, to 2 decimal places.`,
    numeric: { value: 0.73908513, unit: 0.01 },
    shortAnswer: `0.74`,
    hint: `Compare with $x = \\frac{\\pi}{4}$, where you know the cosine, and correct once.`,
    solution: `<p>At $x = 0.785$ the cosine is 0.707, so $x$ is too big by 0.078. The gap $x - \\cos x$ changes at rate $1 + \\sin x \\approx 1.7$, so step back $\\frac{0.078}{1.7} \\approx 0.046$: <b>0.739</b>.</p>`,
  },
  {
    id: "area-under-one-over-x", category: "calculus", breakdown: "sums and integrals", difficulty: 1,
    question: `What is the area under $y = \\frac1x$ between $x = 5$ and $x = 40$, to 2 decimal places?`,
    numeric: { value: 2.07944154, unit: 0.01 },
    shortAnswer: `2.08`,
    hint: `Only the ratio of the ends matters.`,
    solution: `<p>$\\ln\\frac{40}{5} = \\ln 8 = 3\\ln 2 = 3 \\times 0.693 =$ <b>2.08</b>.</p>`,
  },
  {
    id: "sine-of-thirty-one-degrees", category: "calculus", breakdown: "sums and integrals", difficulty: 2,
    question: `What is $\\sin 31^\\circ$, to 3 decimal places?`,
    numeric: { value: 0.51503807, unit: 0.001 },
    shortAnswer: `0.515`,
    hint: `Start at $30^\\circ$ and use the slope. One degree is how many radians?`,
    solution: `<p>One degree is 0.01745 radians and the slope at $30^\\circ$ is $\\cos 30^\\circ = 0.866$. So $0.5 + 0.866 \\times 0.01745 =$ <b>0.5151</b>.</p>`,
  },

  /* ---- Geometry ------------------------------------------------------------------------------- */

  {
    id: "two-discs-overlap", category: "geometry", breakdown: "geometry", difficulty: 3,
    question: `Two circles of radius 1 each pass through the other's centre. What is the area of the overlap, to 2 decimal places?`,
    numeric: { value: 1.22836970, unit: 0.01 },
    shortAnswer: `1.23`,
    hint: `Split the overlap down the middle. What angle does each half cut off at its circle's centre?`,
    solution: `<p>The two centres and a crossing point make an equilateral triangle, so each half is a $120^\\circ$ sector minus a triangle: $\\frac{\\pi}{3} - \\frac{\\sqrt3}{4} = 1.047 - 0.433 = 0.614$. Doubled: <b>1.23</b>.</p>`,
  },
  {
    id: "longest-rod-in-a-room", category: "geometry", breakdown: "geometry", difficulty: 1,
    question: `A room is 12 m long, 9 m wide and 8 m high. How long is the longest straight rod that fits in it, in metres?`,
    numeric: { value: 17, unit: 1 },
    shortAnswer: `17`,
    hint: `Do the floor first, then stand it up. Look for familiar triples.`,
    solution: `<p>The floor's diagonal is 15 (9-12-15), and 8-15-17 finishes it: <b>17</b>.</p>`,
  },
  {
    id: "hexagon-of-side-ten", category: "geometry", breakdown: "geometry", difficulty: 1,
    question: `What is the area of a regular hexagon with side 10, to the nearest integer?`,
    numeric: { value: 259.80762114, unit: 1 },
    shortAnswer: `260 (more exactly 259.8)`,
    hint: `It is six equilateral triangles.`,
    solution: `<p>Each triangle is $\\frac{\\sqrt3}{4} \\times 100 = 43.3$, and six of them make $150\\sqrt3 = 150 \\times 1.732 =$ <b>259.8</b>.</p>`,
  },
  {
    id: "ball-ten-across", category: "geometry", breakdown: "geometry", difficulty: 1,
    question: `What is the volume of a ball of diameter 10, to the nearest 10?`,
    numeric: { value: 523.59877560, unit: 10 },
    shortAnswer: `520 (more exactly 523.6)`,
    hint: `What fraction of the box it just fits in does a ball fill?`,
    solution: `<p>$\\frac43\\pi r^3 = \\frac{\\pi}{6} d^3$, so a ball fills $\\frac{\\pi}{6} \\approx 52.4$% of its box. The box is 1000, so <b>524</b>, or 520 to the nearest 10.</p>`,
  },
  {
    id: "corner-of-a-fifteen-gon", category: "geometry", breakdown: "geometry", difficulty: 1,
    question: `How many degrees is each interior angle of a regular 15-sided polygon?`,
    numeric: { value: 156, unit: 1 },
    shortAnswer: `156`,
    hint: `The outside angles are easier: they always add up to one full turn.`,
    solution: `<p>Each exterior angle is $\\frac{360}{15} = 24$, so the interior angle is $180 - 24 =$ <b>156</b>.</p>`,
  },
  {
    id: "triangle-inside-a-circle", category: "geometry", breakdown: "geometry", difficulty: 2,
    question: `An equilateral triangle has its corners on a circle of radius 10. What is its area, to the nearest integer?`,
    numeric: { value: 129.90381057, unit: 1 },
    shortAnswer: `130 (more exactly 129.9)`,
    hint: `Join the centre to the corners: three equal triangles with a $120^\\circ$ angle.`,
    solution: `<p>Each is $\\frac12 \\times 10 \\times 10 \\times \\sin 120^\\circ = 50 \\times 0.866 = 43.3$, so the total is <b>129.9</b>. That is exactly half the regular hexagon in the same circle.</p>`,
  },
  {
    id: "same-perimeter-circle-and-square", category: "geometry", breakdown: "geometry", difficulty: 2,
    question: `A circle and a square have the same perimeter. What is the circle's area divided by the square's area, to 2 decimal places?`,
    numeric: { value: 1.27323954, unit: 0.01 },
    shortAnswer: `1.27`,
    hint: `Fix the perimeter at $2\\pi$, so the circle has radius 1.`,
    solution: `<p>The circle has area $\\pi$. The square has side $\\frac{\\pi}{2}$ and area $\\frac{\\pi^2}{4}$. The ratio is $\\frac{4}{\\pi} =$ <b>1.273</b>.</p>`,
  },
  {
    id: "triangle-thirteen-fourteen-fifteen", category: "geometry", breakdown: "geometry", difficulty: 1,
    question: `What is the area of a triangle with sides 13, 14 and 15?`,
    numeric: { value: 84, unit: 1 },
    shortAnswer: `84`,
    hint: `Drop a height onto the side of 14. It splits the triangle into two you know.`,
    solution: `<p>It is a 5-12-13 and a 9-12-15 back to back, so the height is 12 and the area is $\\frac12 \\times 14 \\times 12 =$ <b>84</b>. Heron gives the same: $\\sqrt{21 \\cdot 8 \\cdot 7 \\cdot 6}$.</p>`,
  },
  {
    id: "how-far-is-the-horizon", category: "geometry", breakdown: "geometry", difficulty: 2,
    question: `Your eye is 100 m above a calm sea. Taking the Earth as a ball of radius 6400 km, how far away is the horizon, to the nearest kilometre?`,
    numeric: { value: 35.77722739, unit: 1 },
    shortAnswer: `36 (more exactly 35.8)`,
    hint: `The line of sight touches the Earth at a right angle to the radius there.`,
    solution: `<p>$d^2 = (R+h)^2 - R^2 \\approx 2Rh = 2 \\times 6400 \\times 0.1 = 1280$, and $\\sqrt{1280} \\approx$ <b>35.8</b> ($36^2 = 1296$). Keep $h$ in kilometres.</p>`,
  },
  {
    id: "cube-from-its-surface", category: "geometry", breakdown: "geometry", difficulty: 2,
    question: `A cube has a total surface area of 100. What is its volume, to the nearest integer?`,
    numeric: { value: 68.04138174, unit: 1 },
    shortAnswer: `68`,
    hint: `Find one face, then its side.`,
    solution: `<p>One face is $\\frac{100}{6} = 16.67$, so the side is $\\sqrt{16.67} \\approx 4 + \\frac{0.67}{8} = 4.08$. Volume $16.67 \\times 4.08 \\approx$ <b>68</b>.</p>`,
  },

  /* ---- Number theory ------------------------------------------------------------------------------ */

  {
    id: "primes-below-ten-thousand", category: "number theory", breakdown: "primes and digits", difficulty: 3,
    question: `How many prime numbers are there below 10,000, to the nearest 100?`,
    numeric: { value: 1229, unit: 100 },
    shortAnswer: `1200 (exactly 1229)`,
    hint: `$\\frac{n}{\\ln n}$ runs low. A small change to the bottom fixes most of it.`,
    solution: `<p>$\\ln 10^4 = 9.21$. The plain estimate $\\frac{10000}{9.21} = 1086$ is too low; $\\frac{n}{\\ln n - 1} = \\frac{10000}{8.21} \\approx$ <b>1218</b> is much better.</p>
      <p>Exact counts worth knowing: 25 below 100, 168 below 1000, 1229 below 10,000.</p>`,
  },
  {
    id: "primes-with-a-three", category: "number theory", breakdown: "primes and digits", difficulty: 2,
    question: `How many of the prime numbers below 100 contain the digit 3?`,
    numeric: { value: 9, unit: 1 },
    shortAnswer: `9`,
    hint: `Do the ones ending in 3, then the thirties, and watch for anything counted twice.`,
    solution: `<p>Ending in 3: 3, 13, 23, 43, 53, 73, 83 (33, 63 and 93 are multiples of 3). In the thirties: 31, 37. That is $7 + 2 =$ <b>9</b>.</p>`,
  },
  {
    id: "divisors-of-ten-factorial", category: "number theory", breakdown: "primes and digits", difficulty: 2,
    question: `How many positive divisors does $10!$ have?`,
    numeric: { value: 270, unit: 1 },
    shortAnswer: `270`,
    hint: `Write $10!$ as a product of primes, then add 1 to each power.`,
    solution: `<p>$10! = 2^8 \\cdot 3^4 \\cdot 5^2 \\cdot 7$. So $9 \\times 5 \\times 3 \\times 2 =$ <b>270</b>.</p>`,
  },
  {
    id: "one-to-nine-mod-eleven", category: "number theory", breakdown: "primes and digits", difficulty: 2,
    question: `What is the remainder when 123,456,789 is divided by 11?`,
    numeric: { value: 5, unit: 1 },
    shortAnswer: `5`,
    hint: `$10 \\equiv -1 \\pmod{11}$, so the digits alternate in sign, starting from the units.`,
    solution: `<p>$9 - 8 + 7 - 6 + 5 - 4 + 3 - 2 + 1 =$ <b>5</b>.</p>`,
  },
  {
    id: "smallest-with-ten-divisors", category: "number theory", breakdown: "primes and digits", difficulty: 2,
    question: `What is the smallest positive integer with exactly 10 positive divisors?`,
    numeric: { value: 48, unit: 1 },
    shortAnswer: `48`,
    hint: `The divisor count is a product of (power + 1). How can that product be 10?`,
    solution: `<p>Either 10 on its own, $2^9 = 512$, or $5 \\times 2$, which is smallest as $2^4 \\times 3 =$ <b>48</b>.</p>`,
  },
  {
    id: "squares-in-the-second-thousand", category: "number theory", breakdown: "primes and digits", difficulty: 1,
    question: `How many perfect squares are there between 1000 and 2000?`,
    numeric: { value: 13, unit: 1 },
    shortAnswer: `13`,
    hint: `Take the square root of each end.`,
    solution: `<p>$\\sqrt{1000} \\approx 31.6$ and $\\sqrt{2000} \\approx 44.7$, so the roots run from 32 to 44: $44 - 31 =$ <b>13</b>.</p>`,
  },
  {
    id: "digit-sum-just-below-a-power", category: "number theory", breakdown: "primes and digits", difficulty: 2,
    question: `What do the digits of $10^{20} - 20$ add up to?`,
    numeric: { value: 170, unit: 1 },
    shortAnswer: `170`,
    hint: `Try $10^4 - 20$ and see the pattern.`,
    solution: `<p>$10^4 - 20 = 9980$. In the same way $10^{20} - 20$ is eighteen 9s, then 8, then 0: $162 + 8 =$ <b>170</b>.</p>`,
  },
  {
    id: "highest-common-factor-by-remainders", category: "number theory", breakdown: "primes and digits", difficulty: 1,
    question: `What is the highest common factor of 1071 and 462?`,
    numeric: { value: 21, unit: 1 },
    shortAnswer: `21`,
    hint: `Replace the bigger number by its remainder and repeat.`,
    solution: `<p>$1071 - 2 \\times 462 = 147$. $462 - 3 \\times 147 = 21$. And 21 divides 147, so the answer is <b>21</b>. No factorising needed.</p>`,
  },
  {
    id: "a-kilobyte-in-base-three", category: "number theory", breakdown: "primes and digits", difficulty: 1,
    question: `How many digits does 1024 have when it is written in base 3?`,
    numeric: { value: 7, unit: 1 },
    shortAnswer: `7`,
    hint: `Which powers of 3 does it lie between?`,
    solution: `<p>$3^6 = 729 \\le 1024 < 2187 = 3^7$. The top place is $3^6$, and there are places 0 to 6, so <b>7</b> digits.</p>`,
  },
  {
    id: "factorial-divisible-by-a-thousand", category: "number theory", breakdown: "primes and digits", difficulty: 1,
    question: `What is the smallest $n$ for which $n!$ is divisible by 1000?`,
    numeric: { value: 15, unit: 1 },
    shortAnswer: `15`,
    hint: `$1000 = 2^3 \\times 5^3$. Which prime is scarcer?`,
    solution: `<p>You need three 5s, and they arrive at 5, 10 and 15. The 2s are there long before. So <b>15</b>.</p>`,
  },

  /* ---- Counting ----------------------------------------------------------------------------------------- */

  {
    id: "digits-on-the-page-numbers", category: "combinatorics", breakdown: "counting", difficulty: 1,
    question: `A book's pages are numbered from 1 to 350. How many digits are printed in the page numbers altogether?`,
    numeric: { value: 942, unit: 1 },
    shortAnswer: `942`,
    hint: `Take one-, two- and three-digit pages separately, and count the last group carefully.`,
    solution: `<p>$9 \\times 1 + 90 \\times 2 + 251 \\times 3 = 9 + 180 + 753 =$ <b>942</b>. Pages 100 to 350 are 251 pages, not 250.</p>`,
  },
  {
    id: "ten-steps-ones-and-twos", category: "combinatorics", breakdown: "counting", difficulty: 1,
    question: `You climb a flight of 10 steps, taking either 1 or 2 steps at a time. In how many different ways can you do it?`,
    numeric: { value: 89, unit: 1 },
    shortAnswer: `89`,
    hint: `Your last move was a 1 or a 2. What does that say about the count for 10?`,
    solution: `<p>Ways(10) = ways(9) + ways(8), so it is Fibonacci: 1, 2, 3, 5, 8, 13, 21, 34, 55, <b>89</b>.</p>`,
  },
  {
    id: "six-people-in-pairs", category: "combinatorics", breakdown: "counting", difficulty: 1,
    question: `In how many ways can 6 people be split into 3 pairs?`,
    numeric: { value: 15, unit: 1 },
    shortAnswer: `15`,
    hint: `Pick a person. How many partners could they have? Then do the same with whoever is left.`,
    solution: `<p>$5 \\times 3 \\times 1 =$ <b>15</b>. The pairs are not labelled, so $\\binom62\\binom42 = 90$ counts each split $3! = 6$ times.</p>`,
  },
  {
    id: "rearranging-level", category: "combinatorics", breakdown: "counting", difficulty: 1,
    question: `How many different arrangements are there of the letters of the word LEVEL?`,
    numeric: { value: 30, unit: 1 },
    shortAnswer: `30`,
    hint: `Which letters repeat?`,
    solution: `<p>$\\frac{5!}{2!\\,2!} = \\frac{120}{4} =$ <b>30</b>, for the two Ls and the two Es.</p>`,
  },
  {
    id: "three-falling-digits", category: "combinatorics", breakdown: "counting", difficulty: 2,
    question: `How many three-digit numbers have each digit smaller than the one before it, as in 741?`,
    numeric: { value: 120, unit: 1 },
    shortAnswer: `120`,
    hint: `Once you have chosen three different digits, how many orders work?`,
    solution: `<p>Exactly one order works for each set of three digits, and it can never start with 0. So $\\binom{10}{3} =$ <b>120</b>.</p>`,
  },
  {
    id: "two-who-will-not-sit-together", category: "combinatorics", breakdown: "counting", difficulty: 1,
    question: `Five people sit in a row. Two of them refuse to sit next to each other. How many seatings are possible?`,
    numeric: { value: 72, unit: 1 },
    shortAnswer: `72`,
    hint: `Count the seatings where they are together, and take them away.`,
    solution: `<p>Together, they act as one block with two orders: $2 \\times 4! = 48$. So $120 - 48 =$ <b>72</b>.</p>`,
  },
  {
    id: "four-planes-cut-space", category: "combinatorics", breakdown: "counting", difficulty: 3,
    question: `What is the largest number of regions that 4 planes can cut three-dimensional space into?`,
    numeric: { value: 15, unit: 1 },
    shortAnswer: `15`,
    hint: `The new plane is itself cut up by the lines where it meets the others. Each piece of it splits one region in two.`,
    solution: `<p>Three planes make 8 regions. The fourth meets them in 3 lines, and 3 lines cut a plane into at most 7 pieces, so it adds 7: <b>15</b>.</p>
      <p>In general it is $\\binom n0 + \\binom n1 + \\binom n2 + \\binom n3$.</p>`,
  },
  {
    id: "five-letters-all-wrong", category: "combinatorics", breakdown: "counting", difficulty: 2,
    question: `In how many ways can 5 letters go into 5 addressed envelopes so that every letter is in the wrong one?`,
    numeric: { value: 44, unit: 1 },
    shortAnswer: `44`,
    hint: `The share of arrangements with nothing in its place settles very quickly to $\\frac1e$.`,
    solution: `<p>$\\frac{5!}{e} = \\frac{120}{2.718} = 44.1$, and the count is always the nearest whole number: <b>44</b>.</p>`,
  },
  {
    id: "number-of-poker-hands", category: "combinatorics", breakdown: "counting", difficulty: 3,
    question: `How many different 5-card hands can be dealt from a 52-card deck, to 2 significant figures?`,
    numeric: { value: 2598960, unit: 100000 },
    shortAnswer: `2,600,000 (exactly 2,598,960)`,
    hint: `Cancel the 120 before multiplying anything.`,
    solution: `<p>$\\frac{52 \\cdot 51 \\cdot 50 \\cdot 49 \\cdot 48}{120}$: take $\\frac{48 \\cdot 50}{120} = 20$, leaving $20 \\times 52 \\times 51 \\times 49$.</p>
      <p>$51 \\times 49 = 2499$, so it is $20 \\times 52 \\times 2500 =$ <b>2.6 million</b>. You can type <code>2.6e6</code>.</p>`,
  },
  {
    id: "triangles-in-a-triangle", category: "combinatorics", breakdown: "counting", difficulty: 3,
    question: `A big equilateral triangle of side 4 is ruled into 16 small triangles of side 1. How many triangles of every size are there in the picture?`,
    numeric: { value: 27, unit: 1 },
    shortAnswer: `27`,
    hint: `Count by size, and count the upside-down ones separately.`,
    solution: `<p>Upright: $10 + 6 + 3 + 1 = 20$ for sides 1, 2, 3, 4. Upside down: 6 of side 1 and just 1 of side 2. Total <b>27</b>.</p>`,
  },

  /* ---- Probability ---------------------------------------------------------------------------------------- */

  {
    id: "ten-people-share-a-birthday", category: "probability", breakdown: "probability", difficulty: 2,
    question: `What is the probability that at least two of 10 people share a birthday, to 2 decimal places? Ignore leap years.`,
    numeric: { value: 0.11694818, unit: 0.01 },
    shortAnswer: `0.12`,
    hint: `How many pairs are there? Each matches with probability $\\frac{1}{365}$.`,
    solution: `<p>There are 45 pairs, so about $\\frac{45}{365} = 0.123$ matches on average, and the chance of at least one is $1 - e^{-0.123} =$ <b>0.116</b>.</p>`,
  },
  {
    id: "exactly-fifty-heads", category: "probability", breakdown: "probability", difficulty: 2,
    question: `A fair coin is flipped 100 times. What is the probability of exactly 50 heads, to 3 decimal places?`,
    numeric: { value: 0.07958924, unit: 0.001 },
    shortAnswer: `0.080`,
    hint: `It is the peak height of a normal curve. What is the standard deviation?`,
    solution: `<p>The peak is $\\frac{0.399}{\\sigma}$ with $\\sigma = 5$: <b>0.0798</b>. In general the middle outcome of $2m$ flips has probability about $\\frac{1}{\\sqrt{\\pi m}}$.</p>`,
  },
  {
    id: "three-dice-sixteen-or-more", category: "probability", breakdown: "probability", difficulty: 2,
    question: `Three fair dice are rolled. What is the probability that the total is 16 or more? Give a fraction, or 3 decimal places.`,
    numeric: { value: 0.0462962963, unit: 0.001 },
    shortAnswer: `5/108, or 0.046`,
    hint: `Count how far short of 18 you can fall.`,
    solution: `<p>Totals of 18, 17 and 16 can be made in 1, 3 and 6 ways: $\\frac{10}{216} = \\frac{5}{108} \\approx$ <b>0.046</b>.</p>`,
  },
  {
    id: "ten-dice-near-the-middle", category: "probability", breakdown: "probability", difficulty: 3,
    question: `Ten fair dice are rolled. What is the probability that the total is between 30 and 40, both included, to 2 decimal places?`,
    numeric: { value: 0.6869922781, unit: 0.01 },
    shortAnswer: `0.69`,
    hint: `One die has variance $\\frac{35}{12}$. How many standard deviations either side of 35 does the range reach?`,
    solution: `<p>The variance is $10 \\times 2.92 = 29.2$, so $\\sigma = 5.4$. Including both ends, the range is $35 \\pm 5.5$, just over one standard deviation. One standard deviation is 0.68, so <b>0.69</b>.</p>`,
  },
  {
    id: "three-cards-three-suits", category: "probability", breakdown: "probability", difficulty: 2,
    question: `Three cards are dealt from a standard deck. What is the probability that all three are of different suits? Give a fraction, or 3 decimal places.`,
    numeric: { value: 0.3976470588, unit: 0.001 },
    shortAnswer: `169/425, or 0.398`,
    hint: `Deal them one at a time. The first card does not matter.`,
    solution: `<p>$\\frac{39}{51} \\times \\frac{26}{50} = 0.765 \\times 0.52 =$ <b>0.398</b>.</p>`,
  },
  {
    id: "ninety-quiet-minutes", category: "probability", breakdown: "probability", difficulty: 1,
    question: `Orders arrive at random at an average of 2 an hour. What is the probability that none arrive in the next 90 minutes, to 3 decimal places?`,
    numeric: { value: 0.0497870684, unit: 0.001 },
    shortAnswer: `0.050`,
    hint: `How many do you expect in 90 minutes? The chance of none is $e$ to the minus that.`,
    solution: `<p>You expect 3, so the chance of none is $e^{-3} \\approx \\frac{1}{20.1} =$ <b>0.050</b>.</p>`,
  },
  {
    id: "four-dice-all-different", category: "probability", breakdown: "probability", difficulty: 1,
    question: `Four fair dice are rolled. What is the probability that all four numbers are different? Give a fraction, or 3 decimal places.`,
    numeric: { value: 0.2777777778, unit: 0.001 },
    shortAnswer: `5/18, or 0.278`,
    hint: `Roll them one at a time and cancel as you go.`,
    solution: `<p>$\\frac56 \\times \\frac46 \\times \\frac36 = \\frac{60}{216} = \\frac{5}{18} =$ <b>0.278</b>.</p>`,
  },
  {
    id: "largest-of-five-below-point-eight", category: "probability", breakdown: "probability", difficulty: 1,
    question: `Five numbers are drawn at random between 0 and 1. What is the probability that the largest is below 0.8, to 3 decimal places?`,
    numeric: { value: 0.32768, unit: 0.001 },
    shortAnswer: `0.328`,
    hint: `If the largest is below 0.8, what does that say about the others?`,
    solution: `<p>All five must be below 0.8: $0.8^5 = 0.64 \\times 0.64 \\times 0.8 = 0.4096 \\times 0.8 =$ <b>0.328</b>. As a check, $0.8^5 = \\frac{2^{15}}{10^5}$.</p>`,
  },
  {
    id: "another-six-among-three-dice", category: "probability", breakdown: "probability", difficulty: 2,
    question: `Three fair dice are rolled and at least one shows a six. What is the probability that at least two do? Give a fraction, or 3 decimal places.`,
    numeric: { value: 0.1758241758, unit: 0.001 },
    shortAnswer: `16/91, or 0.176`,
    hint: `Count outcomes out of 216 for each event, then divide.`,
    solution: `<p>At least one six: $216 - 125 = 91$. At least two: $3 \\times 5 + 1 = 16$. So $\\frac{16}{91} =$ <b>0.176</b>.</p>`,
  },
  {
    id: "one-in-twenty-twenty-times", category: "probability", breakdown: "probability", difficulty: 2,
    question: `Something has a 5% chance of happening each day. What is the probability that it happens at least once in 20 days, to 2 decimal places?`,
    numeric: { value: 0.6415140776, unit: 0.01 },
    shortAnswer: `0.64`,
    hint: `The chance of a miss every day is close to $\\frac1e$, but not equal to it.`,
    solution: `<p>$\\ln 0.95 \\approx -0.0513$, times 20 is $-1.026$, so the chance of none is $0.368 \\times 0.974 = 0.358$. That leaves <b>0.64</b>.</p>
      <p>Plain $1 - \\frac1e = 0.632$ is close enough as well.</p>`,
  },

  /* ---- Expected value ------------------------------------------------------------------------------------------- */

  {
    id: "highest-of-three-dice", category: "expected value", breakdown: "expected value", difficulty: 2,
    question: `Three fair dice are rolled. What is the expected value of the highest, to 2 decimal places?`,
    numeric: { value: 4.9583333333, unit: 0.01 },
    shortAnswer: `4.96`,
    hint: `The highest is at most $k$ with probability $\\left(\\frac k6\\right)^3$. Add up the chances of beating each $k$.`,
    solution: `<p>$6 - \\frac{1 + 8 + 27 + 64 + 125}{216} = 6 - \\frac{225}{216} =$ <b>4.96</b>. The sum of cubes up to 5 is $15^2$, which saves the adding.</p>`,
  },
  {
    id: "gap-between-two-dice", category: "expected value", breakdown: "expected value", difficulty: 2,
    question: `Two fair dice are rolled. What is the expected value of the higher minus the lower, to 2 decimal places? A double counts as 0.`,
    numeric: { value: 1.9444444444, unit: 0.01 },
    shortAnswer: `1.94`,
    hint: `Gaps of 1, 2, 3, 4, 5 come up in 10, 8, 6, 4 and 2 ways.`,
    solution: `<p>$\\frac{10 + 16 + 18 + 16 + 10}{36} = \\frac{70}{36} =$ <b>1.94</b>.</p>`,
  },
  {
    id: "birthday-pairs-in-a-class", category: "expected value", breakdown: "expected value", difficulty: 1,
    question: `There are 28 people in a class. What is the expected number of pairs who share a birthday, to 2 decimal places? Ignore leap years.`,
    numeric: { value: 1.0356164384, unit: 0.01 },
    shortAnswer: `1.04`,
    hint: `Count the pairs. Expected values add up even though the pairs overlap.`,
    solution: `<p>$\\binom{28}{2} = 378$ pairs, each matching with probability $\\frac{1}{365}$: $\\frac{378}{365} =$ <b>1.04</b>.</p>`,
  },
  {
    id: "how-far-after-a-hundred-steps", category: "expected value", breakdown: "expected value", difficulty: 3,
    question: `You take 100 steps along a line, each one forwards or backwards on a fair coin flip. What is your expected distance from where you started, to the nearest integer?`,
    numeric: { value: 7.9589238739, unit: 1 },
    shortAnswer: `8 (more exactly 7.96)`,
    hint: `The position is close to normal with standard deviation 10. The average size of a normal is not its standard deviation.`,
    solution: `<p>For a normal, the mean distance from the centre is $\\sigma\\sqrt{\\frac{2}{\\pi}} \\approx 0.8\\sigma$. With $\\sigma = \\sqrt{100} = 10$ that is <b>8</b>.</p>`,
  },
  {
    id: "neighbouring-red-cards", category: "expected value", breakdown: "expected value", difficulty: 2,
    question: `A standard deck is shuffled and dealt out in a row. What is the expected number of places where two red cards are next to each other, to 1 decimal place?`,
    numeric: { value: 12.5, unit: 0.1 },
    shortAnswer: `12.5`,
    hint: `Look at one pair of neighbouring places. What is the chance that both are red?`,
    solution: `<p>There are 51 neighbouring places, each red-red with probability $\\frac12 \\times \\frac{25}{51}$. The 51 cancels: $\\frac{25}{2} =$ <b>12.5</b>.</p>`,
  },

// Everything in this file is a one-minute question, so say so once.
].map(q => Object.assign({ time: 60, tags: ["five rings"], source: "Five Rings style" }, q)));
