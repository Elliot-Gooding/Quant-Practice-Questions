/* ============================================================================
   MARKET-MAKING GAME — THE RULES
   ----------------------------------------------------------------------------
   Pure rules and arithmetic: nothing here touches the page. view-market.js
   draws it, tests.html checks it, and it runs in Node as it is.

   THE GAME. Eight dice are rolled and hidden. You make a market in their total.
   Traders come one at a time, and before each one you name a bid and an ask. The
   trader buys one at your ask, sells you one at your bid, or walks away. After
   every third trader one die is turned over for everybody to see. At the end
   the dice are all shown and your position settles at the real total.

   TWO KINDS OF TRADER, and you are not told which is which:

     insider      has seen all eight dice. Buys if the total is above your ask,
                  sells if it is below your bid. Every trade they do costs you.
     uninformed   knows what you know, and has an opinion: the fair value on the
                  dice so far, plus a random amount of their own. Buys if that
                  is above your ask, sells if it is below your bid. On average
                  they pay you half your spread, and the wider you quote the
                  fewer of them trade.

   So a trade is news. Somebody buying makes a high total more likely, because
   they may be an insider. How much more likely is exact arithmetic, and belief()
   does it: Bayes' rule over every possible total.

   The numbers below are choices made for the game, not estimates of any real
   market. They were set by having the computer players play each other, so that
   the lesson shows. Average profit over 1,500 deals of each kind:

                    reads the trades    looks at the dice alone
     quiet               12.5                    7.9
     mixed               11.9                    0.7
     sharp                9.3                   -7.5
     not told            10.6                    1.5

   One game is mostly luck: profits vary by about 8 either side of the first
   column and 13 either side of the second.
   ========================================================================== */

const QMarket = (function () {

  const DICE = 8;
  const TURNS = 24;
  const REVEAL_EVERY = 3;       // traders between one die and the next
  const TICK = 0.5;
  const LIMIT = 6;              // most you may hold, long or short
  const MAX_WIDTH = 3;          // widest quote allowed, ask minus bid
  const SPREAD_OF_OPINION = 1.2; // scale of an uninformed trader's own opinion

  const LOW = DICE, HIGH = 6 * DICE;

  /* share: how likely each trader is to be an insider. `mix` lists the shares a
     market might have; with more than one, the player is not told which it is. */
  const LEVELS = [
    { id: "quiet", name: "Quiet", mix: [0.15], about: "about 1 trader in 7 is an insider" },
    { id: "mixed", name: "Mixed", mix: [0.3], about: "3 traders in 10 are insiders" },
    { id: "sharp", name: "Sharp", mix: [0.5], about: "half the traders are insiders" },
    { id: "hidden", name: "Not told", mix: [0.1, 0.3, 0.5], about: "1, 3 or 5 traders in 10 are insiders; you find out which at the end" },
  ];

  const level = id => LEVELS.filter(l => l.id === id)[0] || null;

  /* ---- Odds of the total ----------------------------------------------------- */

  /* ways[n][s]: how many of the 6^n rolls of n dice add up to s. */
  const ways = [[1]];
  for (let n = 1; n <= DICE; n++) {
    ways[n] = new Array(6 * n + 1).fill(0);
    for (let s = 0; s < ways[n - 1].length; s++)
      for (let k = 1; k <= 6; k++) ways[n][s + k] += ways[n - 1][s];
  }

  const sum = list => list.reduce((a, b) => a + b, 0);

  /* What the total is worth on the dice anybody can see. */
  const fair = shown => sum(shown) + 3.5 * (DICE - shown.length);

  /* Chance that an uninformed trader's opinion is above x (logistic). */
  const above = (x, centre) => 1 / (1 + Math.exp((x - centre) / SPREAD_OF_OPINION));

  /* ---- What a trader does ------------------------------------------------------ */

  /* A side of the quote is off once trading on it would break the limit. */
  const offers = position => position > -LIMIT;     // you can still sell
  const bids = position => position < LIMIT;        // you can still buy

  function act(value, quote, position) {
    if (value > quote.ask && offers(position)) return "buy";
    if (value < quote.bid && bids(position)) return "sell";
    return "pass";
  }

  /* How likely each kind of trader is to do what this one did. */
  const insiderOdds = (total, turn) => act(total, turn.quote, turn.held) === turn.action ? 1 : 0;

  function uninformedOdds(turn) {
    const buy = offers(turn.held) ? above(turn.quote.ask, turn.fair) : 0;
    const sell = bids(turn.held) ? 1 - above(turn.quote.bid, turn.fair) : 0;
    return turn.action === "buy" ? buy : turn.action === "sell" ? sell : 1 - buy - sell;
  }

  /* ---- Belief ---------------------------------------------------------------------- */

  /* The chance of every total, given the dice on the table and what every trader
     so far has done. Returns { mean, odds, share }: odds[t] is the chance that
     the total is t, and share the likely proportion of insiders.

     The dice and the trades can be taken separately. A trader's choice depends
     on the hidden dice only through the total, so the chance of a total is its
     chance on the visible dice, times the chance of each trade if that were the
     total. */
  function belief(mix, shown, turns) {
    const seen = sum(shown), left = DICE - shown.length;
    const odds = new Array(HIGH + 1).fill(0);
    let all = 0, shares = 0;
    for (const share of mix)
      for (let t = seen + left; t <= seen + 6 * left; t++) {
        let p = ways[left][t - seen] || 0;
        for (const turn of turns) p *= share * insiderOdds(t, turn) + (1 - share) * uninformedOdds(turn);
        odds[t] += p;
        all += p;
        shares += p * share;
      }
    for (let t = 0; t <= HIGH; t++) odds[t] /= all;
    return { odds, share: shares / all, mean: odds.reduce((m, p, t) => m + p * t, 0) };
  }

  /* The quote that makes the most, on average, out of the next trader. */
  function bestQuote(view, position, shown) {
    const centre = fair(shown);
    const asks = [], bidsAt = [];
    for (let x = LOW - 1; x <= HIGH + 1; x += TICK) {
      let ask = 0, bid = 0;
      for (let t = LOW; t <= HIGH; t++) {
        const p = view.odds[t];
        if (!p) continue;
        ask += p * (view.share * (t > x ? 1 : 0) + (1 - view.share) * above(x, centre)) * (x - t);
        bid += p * (view.share * (t < x ? 1 : 0) + (1 - view.share) * (1 - above(x, centre))) * (t - x);
      }
      asks.push({ x, worth: offers(position) ? ask : 0 });
      bidsAt.push({ x, worth: bids(position) ? bid : 0 });
    }
    let best = null;
    for (const b of bidsAt) for (const a of asks) {
      if (a.x <= b.x || a.x - b.x > MAX_WIDTH) continue;
      const worth = a.worth + b.worth;
      if (!best || worth > best.worth + 1e-9) best = { bid: b.x, ask: a.x, worth };
    }
    return { bid: best.bid, ask: best.ask };
  }

  /* ---- A game ------------------------------------------------------------------------- */

  /* Everything that luck decides is decided here, before the first quote: the
     dice, who comes, and each uninformed trader's opinion. So the same deal can
     be played again by somebody else, and the results compared fairly. */
  function deal(levelId, random) {
    const rand = random || Math.random;
    const l = level(levelId);
    const share = l.mix[Math.floor(rand() * l.mix.length)];
    const traders = [];
    for (let i = 0; i < TURNS; i++) {
      const u = Math.min(1 - 1e-9, Math.max(1e-9, rand()));
      traders.push({ insider: rand() < share, opinion: SPREAD_OF_OPINION * Math.log(u / (1 - u)) });
    }
    return { level: levelId, share, dice: Array.from({ length: DICE }, () => 1 + Math.floor(rand() * 6)), traders };
  }

  function begin(cards) {
    return { deal: cards, total: sum(cards.dice), turns: [], position: 0, cash: 0 };
  }

  const shownAt = turn => Math.min(DICE, Math.floor(turn / REVEAL_EVERY));
  const shown = game => game.deal.dice.slice(0, shownAt(Math.min(game.turns.length, TURNS - 1)));
  const over = game => game.turns.length >= TURNS;

  /* Why a quote cannot stand, or "" if it can. */
  function wrong(quote) {
    if (!quote || !Number.isFinite(quote.bid) || !Number.isFinite(quote.ask)) return "Both prices must be numbers.";
    if (quote.bid % TICK || quote.ask % TICK) return "Prices go up in halves.";
    if (quote.ask <= quote.bid) return "Your ask must be above your bid.";
    if (quote.ask - quote.bid > MAX_WIDTH) return `Your ask can be at most ${MAX_WIDTH} above your bid.`;
    return "";
  }

  /* The next trader meets this quote. */
  function play(game, quote) {
    if (over(game) || wrong(quote)) return null;
    const trader = game.deal.traders[game.turns.length];
    const table = shown(game), centre = fair(table);
    const turn = {
      quote: { bid: quote.bid, ask: quote.ask },
      fair: centre,
      seen: table.length,
      held: game.position,
      insider: trader.insider,
      action: act(trader.insider ? game.total : centre + trader.opinion, quote, game.position),
    };
    if (turn.action === "buy") { game.position--; game.cash += quote.ask; }
    if (turn.action === "sell") { game.position++; game.cash -= quote.bid; }
    game.turns.push(turn);
    return turn;
  }

  /* What a trade made you, once the total is known. */
  const made = (game, turn) =>
    turn.action === "buy" ? turn.quote.ask - game.total :
    turn.action === "sell" ? game.total - turn.quote.bid : 0;

  const profit = game => game.cash + game.position * game.total;

  /* Profit so far, holding what you hold at the value on the visible dice. */
  const marked = game => game.cash + game.position * fair(shown(game));

  /* The same deal, played by a computer. Both know how many insiders to expect
     and quote for the most profit from the next trader. The only difference is
     that one learns from the trades and the other looks at the dice alone. */
  function rival(cards, reads) {
    const game = begin(cards), mix = level(cards.level).mix;
    while (!over(game)) {
      const table = shown(game);
      play(game, bestQuote(belief(mix, table, reads ? game.turns : []), game.position, table));
    }
    return game;
  }

  /* ---- Looking back ---------------------------------------------------------------------- */

  function review(game) {
    const mix = level(game.deal.level).mix;
    const split = { insider: { trades: 0, made: 0 }, uninformed: { trades: 0, made: 0 } };
    const path = [];
    let mostHeld = 0;
    game.turns.forEach((turn, i) => {
      const table = game.deal.dice.slice(0, turn.seen);
      const before = belief(mix, table, game.turns.slice(0, i)), after = belief(mix, table, game.turns.slice(0, i + 1));
      const kind = turn.insider ? "insider" : "uninformed";
      if (turn.action !== "pass") { split[kind].trades++; split[kind].made += made(game, turn); }
      mostHeld = Math.max(mostHeld, Math.abs(turn.held));
      path.push({ before: before.mean, after: after.mean, made: made(game, turn) });
    });
    mostHeld = Math.max(mostHeld, Math.abs(game.position));

    /* After a trade, did the price move the way the trade went? Measured against
       the value on the dice, so that a die turned over in between does not count
       as a move of yours. */
    const moves = [];
    for (let i = 0; i + 1 < game.turns.length; i++) {
      const a = game.turns[i], b = game.turns[i + 1];
      if (a.action === "pass") continue;
      const way = a.action === "buy" ? 1 : -1;
      const lean = t => (t.quote.bid + t.quote.ask) / 2 - t.fair;
      moves.push({ yours: way * (lean(b) - lean(a)), news: way * (path[i].after - path[i].before) });
    }
    const mean = key => moves.length ? sum(moves.map(m => m[key])) / moves.length : 0;
    return {
      profit: profit(game), split, path, mostHeld,
      moves: { n: moves.length, yours: mean("yours"), news: mean("news") },
      share: belief(mix, game.deal.dice.slice(0, shownAt(TURNS - 1)), game.turns).share,
    };
  }

  return {
    DICE, TURNS, REVEAL_EVERY, TICK, LIMIT, MAX_WIDTH, LEVELS,
    level, fair, belief, bestQuote, deal, begin, shown, over, wrong, play, made, profit, marked, rival, review,
  };
})();

if (typeof module !== "undefined") module.exports = QMarket;
