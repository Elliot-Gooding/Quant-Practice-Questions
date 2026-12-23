/* ============================================================================
   MARKET VIEW
   ----------------------------------------------------------------------------
   The market-making game. market.js has the rules and all the arithmetic; this
   file draws it. Three screens: choosing a market, quoting, and looking back.

   A game in progress lives in memory only, like a test. A finished one is
   recorded with QStore.recordGame, and the choosing screen lists the last few.

   While you play, nothing says who was an insider or what the trades imply:
   working that out is the game. Looking back shows both, trader by trader, with
   what two computer players made on the same deal.
   ========================================================================== */

QApp.register((function () {

  let root = null;
  let stage = "choose";         // choose | playing | back
  let game = null;
  let quote = null;             // what the two price boxes say
  let startedAt = 0;
  let again = false;            // a deal seen before, so it does not count
  let result = null;            // { review, reads, ignores } once it is over

  const HISTORY = 10;           // finished games listed

  /* ---- Words and numbers -------------------------------------------------------- */

  const num = x => (Math.round(x * 10) / 10).toFixed(1).replace("-", "\u2212");
  const signed = x => (Math.round(x * 10) > 0 ? "+" : "") + num(x);
  const tone = x => Math.round(x * 10) > 0 ? "good" : Math.round(x * 10) < 0 ? "bad" : "";
  const money = x => `<span class="${tone(x)}">${signed(x)}</span>`;
  const holding = p => p === 0 ? "none" : p > 0 ? "+" + p : "\u2212" + -p;

  /* What the trader did, from your side of the trade. */
  const event = turn =>
    turn.action === "buy" ? `bought at ${num(turn.quote.ask)}, so you <b>sold</b> one`
    : turn.action === "sell" ? `sold at ${num(turn.quote.bid)}, so you <b>bought</b> one`
    : "walked away";

  /* ---- Choosing ------------------------------------------------------------------- */

  function renderChoose() {
    const last = QStore.prefs().market;
    const chosen = QMarket.level(last) ? last : "mixed";
    root.innerHTML = `
      <div class="panel">
        <h2>Make a market in ${QMarket.DICE} hidden dice</h2>
        <p>Name a price to buy at and a price to sell at. ${QMarket.TURNS} traders come one at a time and each may trade
          one with you. At the end your position settles at the total of the dice.</p>
        <ul class="rules">
          <li><b>Insiders</b> have seen every die. They trade only when your price is wrong.</li>
          <li><b>Everyone else</b> is guessing. They pay you your spread, on average.</li>
          <li>You are never told who is who. After every third trader, one die is turned over.</li>
          <li>Your ask can be at most ${QMarket.MAX_WIDTH} above your bid, and you can hold at most ${QMarket.LIMIT}, long or short.</li>
        </ul>
        <fieldset class="market-levels"><legend class="subtle">Which market?</legend>
          ${QMarket.LEVELS.map(l => `
            <label class="option"><input type="radio" name="market-level" value="${l.id}"${l.id === chosen ? " checked" : ""}>
              <span class="text"><b>${l.name}</b><br><span class="subtle">${l.about}</span></span></label>`).join("")}
        </fieldset>
        <nav class="actions dock"><button id="market-start" class="primary">Open the market</button></nav>
      </div>
      ${historyPanel()}`;
    root.querySelector("#market-start").addEventListener("click", () =>
      start(root.querySelector("[name=market-level]:checked").value));
    QApp.setStatus("");
  }

  function historyPanel() {
    const games = QStore.games();
    if (!games.length) return "";
    const rows = games.slice(-HISTORY).reverse().map(g => {
      const l = QMarket.level(g.level);
      return `<tr>
        <td>${l ? l.name : "Other"}<span class="subtle long"> &middot; ${new Date(g.startedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</span></td>
        <td class="num">${money(g.profit)}</td><td class="num subtle">${signed(g.reads)}</td><td class="num subtle">${signed(g.ignores)}</td></tr>`;
    }).join("");
    const mean = key => games.reduce((s, g) => s + g[key], 0) / games.length;
    return `
      <div class="panel">
        <h2>Your games</h2>
        <table><thead><tr><th>market</th><th class="num">you</th><th class="num">reads trades</th><th class="num">dice alone</th></tr></thead>
          <tbody>${rows}</tbody>
          ${games.length > 1 ? `<tfoot><tr><td>Average of ${games.length === 2 ? "both" : "all " + games.length}</td>
            <td class="num">${money(mean("profit"))}</td><td class="num subtle">${signed(mean("reads"))}</td><td class="num subtle">${signed(mean("ignores"))}</td></tr></tfoot>` : ""}
        </table>
        <p class="subtle">The last two columns are computer players on the same deals: one learns from every trade,
          the other looks at the dice alone. One game is mostly luck, so go by the average.</p>
      </div>`;
  }

  /* ---- Playing ---------------------------------------------------------------------- */

  function start(levelId, cards, repeat) {
    again = !!repeat;
    QStore.setPref("market", levelId);
    game = QMarket.begin(cards || QMarket.deal(levelId));
    const middle = QMarket.fair([]);
    quote = { bid: middle - 1.5, ask: middle + 1.5 };
    startedAt = Date.now();
    result = null;
    stage = "playing";
    render();
    QApp.toTop();
  }

  /* Move the prices. They can never cross or drift too far apart: the side you
     did not touch gives way. */
  function move(bid, ask) {
    if (stage !== "playing") return;
    const { TICK, MAX_WIDTH, DICE } = QMarket, low = DICE - 2, high = 6 * DICE + 2;
    const next = { bid: quote.bid + bid, ask: quote.ask + ask };
    if (bid && !ask) next.ask = Math.min(Math.max(next.ask, next.bid + TICK), next.bid + MAX_WIDTH);
    if (ask && !bid) next.bid = Math.max(Math.min(next.bid, next.ask - TICK), next.ask - MAX_WIDTH);
    if (next.bid < low || next.ask > high) return;
    quote = next;
    paintQuote();
  }

  function paintQuote() {
    root.querySelector("#market-bid").textContent = num(quote.bid);
    root.querySelector("#market-ask").textContent = num(quote.ask);
    root.querySelector("#market-width").textContent = num(quote.ask - quote.bid);
    root.querySelector("#market-quote .price").textContent = num(quote.bid) + " / " + num(quote.ask);
  }

  function send() {
    if (stage !== "playing" || !QMarket.play(game, quote)) return;
    if (QMarket.over(game)) return finish();
    QApp.inPlace(render);          // the buttons stay under your thumb
  }

  function dieHtml(face, fresh) {
    return `<li class="${face ? "seen" : ""}${fresh ? " fresh" : ""}">${face || "?"}</li>`;
  }

  function renderPlaying() {
    const table = QMarket.shown(game), done = game.turns.length, last = game.turns[done - 1];
    const fresh = last && table.length > last.seen;
    const limit = game.position >= QMarket.LIMIT ? "You hold the most allowed, so nobody can sell to you until you sell some."
      : game.position <= -QMarket.LIMIT ? "You are short the most allowed, so nobody can buy from you until you buy some back." : "";
    const until = QMarket.REVEAL_EVERY - done % QMarket.REVEAL_EVERY;
    const step = (side, by, face, name) => `<button type="button" data-side="${side}" data-by="${by}" aria-label="${name}">${face}</button>`;
    root.innerHTML = `
      <div class="controls testbar market-bar">
        <span>Trader ${done + 1} of ${QMarket.TURNS}</span>
        <span class="spacer"></span>
        <span>Holding <b id="market-held">${holding(game.position)}</b></span>
        <span class="timer" title="Cash, plus what you hold at the value on the dice you can see">${money(QMarket.marked(game))}</span>
      </div>
      <div class="panel market">
        <ul class="dice" aria-label="Dice: ${table.length ? table.join(", ") + " and " : ""}${QMarket.DICE - table.length} hidden">
          ${game.deal.dice.map((d, i) => dieHtml(i < table.length ? d : 0, fresh && i === table.length - 1)).join("")}</ul>
        <p class="subtle">Worth <b id="market-fair">${num(QMarket.fair(table))}</b> on the dice alone.
          ${done < QMarket.TURNS - QMarket.REVEAL_EVERY ? `Next die after ${until === 1 ? "this trader" : until + " more traders"}.` : "No more dice before the end."}</p>
        <p class="happened" role="status">${last ? `The last trader ${event(last)}.${fresh ? ` <span class="warnc">Then a ${table[table.length - 1]} was turned over.</span>` : ""}`
          : "Nobody has come yet. What is your market?"}</p>
        ${limit ? `<p class="warnc subtle">${limit}</p>` : ""}
        <div class="quote">
          <div><span class="subtle">You buy at</span><output id="market-bid"></output>
            <div class="steps-row">${step("bid", -0.5, "\u2212", "Lower your bid")}${step("bid", 0.5, "+", "Raise your bid")}</div></div>
          <div><span class="subtle">You sell at</span><output id="market-ask"></output>
            <div class="steps-row">${step("ask", -0.5, "\u2212", "Lower your ask")}${step("ask", 0.5, "+", "Raise your ask")}</div></div>
        </div>
        <div class="both"><span class="subtle">Move both</span>
          <div class="steps-row">${[-2, -0.5, 0.5, 2].map(by => step("both", by, (by < 0 ? "\u2212" : "+") + Math.abs(by), `Move both prices ${by < 0 ? "down" : "up"} by ${Math.abs(by)}`)).join("")}</div></div>
        <p class="subtle">Width <span id="market-width"></span> of ${QMarket.MAX_WIDTH} at most</p>
      </div>
      <nav class="actions dock">
        <button id="market-quote" class="primary">Quote <span class="price"></span> <kbd>Enter</kbd></button>
        <button id="market-stop" class="right">Give up</button>
      </nav>
      ${done ? `<div class="panel earlier-traders">
        <h2>So far</h2>
        <table class="so-far"><thead><tr><th class="num">#</th><th class="num">dice</th><th class="num">your quote</th><th>trader</th></tr></thead>
          <tbody>${game.turns.map((t, i) => `<tr><td class="num subtle">${i + 1}</td><td class="num subtle">${num(t.fair)}</td>
            <td class="num">${num(t.quote.bid)} / ${num(t.quote.ask)}</td><td>${verb(t)}</td></tr>`).reverse().join("")}</tbody></table>
      </div>` : ""}`;
    for (const button of root.querySelectorAll("[data-side]"))
      button.addEventListener("click", () => {
        const by = Number(button.dataset.by), side = button.dataset.side;
        move(side === "ask" ? 0 : by, side === "bid" ? 0 : by);
      });
    root.querySelector("#market-quote").addEventListener("click", send);
    root.querySelector("#market-stop").addEventListener("click", () => {
      if (window.confirm("Give up this game? It will not be recorded.")) leave();
    });
    paintQuote();
    root.querySelector("#market-quote").focus({ preventScroll: true });
    QApp.setStatus(`<span class="keys"><kbd>\u2191</kbd> <kbd>\u2193</kbd> move both prices, <kbd>Enter</kbd> quotes.</span>`);
  }

  const verb = t => t.action === "buy" ? "bought" : t.action === "sell" ? "sold" : `<span class="subtle">walked away</span>`;

  function leave() {
    stage = "choose";
    game = result = null;
    render();
    QApp.toTop();
  }

  /* ---- Looking back ---------------------------------------------------------------------- */

  function finish() {
    result = {
      review: QMarket.review(game),
      reads: QMarket.profit(QMarket.rival(game.deal, true)),
      ignores: QMarket.profit(QMarket.rival(game.deal, false)),
    };
    // Whoever plays a deal twice knows the total the second time.
    if (!again) QStore.recordGame({
      level: game.deal.level, share: game.deal.share, profit: result.review.profit,
      reads: result.reads, ignores: result.ignores, startedAt, endedAt: Date.now(),
    });
    stage = "back";
    render();
    QApp.toTop();
  }

  /* What to take from this game, in a sentence or two. Only what the numbers of
     this game show; one game says little about skill. */
  function lesson(r) {
    const { yours, news, n } = r.moves, out = [];
    if (n) out.push(`After a trade, your prices moved ${num(Math.abs(yours))} ${yours < -0.05 ? "<b>against</b>" : "towards"} it on average.
      The trades were worth a move of ${num(news)}. ${
        yours < news * 0.5 ? "When someone buys, a high total has become more likely, so both prices should go up; when someone sells, down."
        : yours > news * 1.75 ? "That is a bigger reaction than the evidence: most single trades say only a little."
        : "That is about right."}`);
    else out.push("Hardly anyone traded. Prices nearer the dice bring more traders, and the uninformed ones are who pay you.");
    if (r.mostHeld >= QMarket.LIMIT) out.push(`You reached the limit of ${QMarket.LIMIT}. A one-way run of trades is itself a sign that your price is wrong.`);
    return out.map(t => `<p>${t}</p>`).join("");
  }

  function renderBack() {
    const r = result.review, l = QMarket.level(game.deal.level);
    const insiders = game.turns.filter(t => t.insider).length;
    const row = (name, s) => `<tr><td>${name}</td><td class="num">${s.trades}</td><td class="num">${money(s.made)}</td></tr>`;
    const who = (name, x, mine) => `<tr><td>${mine ? `<b>${name}</b>` : name}</td><td class="num">${money(x)}</td></tr>`;
    root.innerHTML = `
      <div class="panel">
        <h2>The total was ${game.total}. You made ${money(r.profit)}</h2>
        <ul class="dice" aria-label="Dice: ${game.deal.dice.join(", ")}">${game.deal.dice.map(d => dieHtml(d)).join("")}</ul>
        <p class="subtle">${l.name} market: ${insiders} of the ${QMarket.TURNS} traders were insiders.${
          l.mix.length > 1 ? ` Each had a ${Math.round(100 * game.deal.share)}% chance of being one; the trades you saw suggested about ${Math.round(100 * r.share)}%.` : ""}
          You ended holding ${holding(game.position)}, and ${r.mostHeld} at most.${again ? " You had seen this deal before, so it is not in your record." : ""}</p>
        <h2>Who paid you, and whom you paid</h2>
        <table><thead><tr><th></th><th class="num">trades</th><th class="num">you made</th></tr></thead>
          <tbody>${row("Uninformed traders", r.split.uninformed)}${row("Insiders", r.split.insider)}</tbody></table>
        <h2>The same dice and the same traders</h2>
        <table><tbody>${who("You", r.profit, true)}${who("A computer that learns from each trade", result.reads)}${who("A computer that looks at the dice alone", result.ignores)}</tbody></table>
        <p class="subtle">Both computers expect the right share of insiders and quote for the most profit from the next trader.</p>
      </div>
      <div class="panel">
        <h2>What the trades were telling you</h2>
        ${lesson(r)}
        ${chart(r)}
        <details><summary>Every trader, one by one</summary>
          <table class="looking-back"><thead><tr><th class="num">#</th><th class="num">dice</th><th class="num">quote</th><th>trader</th><th class="num">made</th><th class="num">worth after</th></tr></thead>
          <tbody>${game.turns.map((t, i) => `<tr><td class="num subtle">${i + 1}</td><td class="num subtle">${num(t.fair)}</td>
            <td class="num">${num(t.quote.bid)} / ${num(t.quote.ask)}</td>
            <td>${t.insider ? "<b>insider</b> " : ""}${verb(t)}</td>
            <td class="num">${t.action === "pass" ? "" : money(r.path[i].made)}</td><td class="num">${num(r.path[i].after)}</td></tr>`).join("")}</tbody></table>
          <p class="subtle"><b>Worth after</b> is the average total, given the dice on the table and what every trader so far
            had done at your prices. It is exact, and uses only what you could see.</p>
        </details>
      </div>
      <nav class="actions dock">
        <button id="market-again" class="primary">New deal</button>
        <button id="market-replay">Same<span class="long"> deal</span> again</button>
        <button id="market-leave" class="right">Markets</button>
      </nav>`;
    root.querySelector("#market-again").addEventListener("click", () => start(game.deal.level));
    root.querySelector("#market-replay").addEventListener("click", () => start(game.deal.level, game.deal, true));
    root.querySelector("#market-leave").addEventListener("click", leave);
    wireChart();
    QApp.setStatus("");
  }

  /* Your two prices as a band, what the total was worth on the dice alone, and
     what it was worth once the trades are counted. The gap between the last two
     is what the traders knew and you had to infer. */
  function chart(r) {
    const n = game.turns.length;
    const W = Math.max(270, Math.min(640, (root ? root.clientWidth : 640) - 38)), H = 270;
    const L = 30, Rm = 12, T = 12, B = 26;
    const all = game.turns.flatMap((t, i) => [t.quote.bid, t.quote.ask, t.fair, r.path[i].before]).concat(game.total);
    const low = Math.floor(Math.min(...all)) - 1, high = Math.ceil(Math.max(...all)) + 1;
    const wide = (W - L - Rm) / n;
    const x = i => L + i * wide, y = v => T + (high - v) * (H - T - B) / (high - low);
    const at = (i, v) => x(i).toFixed(1) + "," + y(v).toFixed(1);
    const steps = f => game.turns.map((t, i) => at(i, f(t, i)) + " " + at(i + 1, f(t, i))).join(" ");
    const band = steps(t => t.quote.ask) + " " + game.turns.map((t, i) => at(i + 1, t.quote.bid) + " " + at(i, t.quote.bid)).reverse().join(" ");
    const by = high - low > 16 ? 5 : high - low > 8 ? 2 : 1;
    let grid = "";
    for (let v = Math.ceil(low / by) * by; v <= high; v += by)
      grid += `<line class="grid" x1="${L}" x2="${W - Rm}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>
        <text class="tick" x="${L - 7}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`;
    const marks = game.turns.map((t, i) => {
      if (t.action === "pass") return "";
      const up = t.action === "buy", cx = x(i + 0.5), cy = y(up ? t.quote.ask : t.quote.bid), s = up ? -1 : 1;
      return `<path class="trade${t.insider ? " insider" : ""}" d="M${(cx - 5).toFixed(1)} ${(cy - s * 1).toFixed(1)}h10l-5 ${s * 9}z"/>`;
    }).join("");
    const hits = game.turns.map((t, i) => `<rect class="hit" tabindex="0" x="${x(i).toFixed(1)}" y="${T}" width="${wide.toFixed(1)}" height="${H - T - B}"
      data-x="${(100 * x(i + 0.5) / W).toFixed(2)}" data-i="${i}" aria-label="Trader ${i + 1}"/>`).join("");
    return `
      <div class="legend market-legend">
        <span><i class="k-band"></i>your bid to your ask</span><span><i class="k-dice"></i>worth on the dice alone</span>
        <span><i class="k-flow"></i>worth counting the trades</span><span><i class="k-total"></i>the total, ${game.total}</span>
        <span><i class="k-trade">\u25b2</i>bought from you</span><span><i class="k-trade">\u25bc</i>sold to you</span><span><i class="k-insider">\u25b2</i>insider</span>
      </div>
      <div class="chart" id="market-chart">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your quotes, the value on the dice and the value counting the trades, for each of ${n} traders. Every number is in the table below.">
          ${grid}
          <polygon class="band" points="${band}"/>
          <line class="total" x1="${L}" x2="${W - Rm}" y1="${y(game.total).toFixed(1)}" y2="${y(game.total).toFixed(1)}"/>
          <polyline class="dice-line" points="${steps(t => t.fair)}"/>
          <polyline class="line" points="${steps((t, i) => r.path[i].before)}"/>
          ${marks}
          <text class="tick" x="${L}" y="${H - 7}">trader 1</text><text class="tick" x="${W - Rm}" y="${H - 7}" text-anchor="end">trader ${n}</text>
          ${hits}
        </svg>
        <div class="tip" hidden></div>
      </div>`;
  }

  function wireChart() {
    const box = root.querySelector("#market-chart"), tip = box.querySelector(".tip");
    const show = hit => {
      const i = Number(hit.dataset.i), t = game.turns[i];
      tip.innerHTML = `<b>Trader ${i + 1}: ${t.insider ? "insider, " : ""}${t.action === "buy" ? "bought" : t.action === "sell" ? "sold" : "walked away"}</b>
        <span>Your quote ${num(t.quote.bid)} / ${num(t.quote.ask)}</span><span>Dice alone ${num(t.fair)}</span>
        <span>Counting the trades ${num(result.review.path[i].before)}</span>`;
      tip.hidden = false;
      // Beside the trader it describes, slid along so as not to run off an edge.
      const at = box.clientWidth * hit.dataset.x / 100, right = at + 12 + tip.offsetWidth <= box.clientWidth;
      tip.classList.add("placed");
      tip.style.left = Math.max(0, right ? at + 12 : at - 12 - tip.offsetWidth) + "px";
      tip.style.top = "0px";
    };
    const hide = () => { tip.hidden = true; };
    for (const hit of box.querySelectorAll(".hit")) {
      hit.addEventListener("pointerenter", () => show(hit));
      hit.addEventListener("focus", () => show(hit));
      hit.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") hide(); });
      hit.addEventListener("blur", hide);
    }
  }

  /* ---- The view ---------------------------------------------------------------------------- */

  function render() {
    if (!root) return;
    if (stage === "playing") renderPlaying();
    else if (stage === "back") renderBack();
    else renderChoose();
  }

  function onKey(e) {
    // Only while quoting, and once for each press: a key held down would quote
    // to every trader left. Enter on some other button means that button.
    if (e.key === "Enter" && stage === "playing") {
      const on = document.activeElement;
      if (on && on !== document.body && on.id !== "market-quote") return false;
      if (!e.repeat) send();
      return true;
    }
    if (stage === "playing" && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      const by = e.key === "ArrowUp" ? 0.5 : -0.5;
      move(by, by);
      return true;
    }
    return false;
  }

  return {
    name: "market",
    title: "Market",
    wide: false,
    mount(node) { root = node; render(); },
    unmount() {
      root = null;
      if (stage !== "choose") { stage = "choose"; game = result = null; }
    },
    onKey,
    canLeave: () => stage === "playing" && game.turns.length ? "Leave the game? It will not be recorded." : "",
    deal: (levelId, cards) => start(levelId, cards),   // for tests.html
  };
})());
