/* ============================================================================
   SYNC BETWEEN DEVICES
   ----------------------------------------------------------------------------
   Optional. Keeps one copy of your history in a PRIVATE GitHub repository of
   your own, and has every device you link merge with it. A visitor who has not
   linked anything is unaffected: their history stays in their own browser, and
   nothing here is contacted.

   WHO CAN SEE OR CHANGE IT. Only someone holding the key. The key is a
   fine-grained GitHub token, made by you, that can open that one repository and
   nothing else. It is kept in this browser's localStorage, next to the history
   but not in it: it is never exported, never put in the synced file, and sent
   only to api.github.com. The repository is checked to be private before
   anything is written, and again each time the page is opened. Nothing about
   whose data it is, or where, is in this code, which is public.

   HOW IT MERGES. Attempts and tests carry ids, so merging is a union and the
   order in which devices sync does not matter. QStore.absorb() has the rules,
   including the one that lets "Erase all progress" reach every device. If two
   devices write at once GitHub refuses the second, which then reads the new
   file, merges again and retries.

   WHEN. On opening the page, on coming back to it, shortly after anything is
   recorded, and when the page is put away. Offline is fine: it catches up.
   ========================================================================== */

const QSync = (function () {

  const KEY = ((typeof window !== "undefined" && window.QSTORE_KEY) || "quant-practice:v1") + ":sync";
  const API = "https://api.github.com";
  const FILE = "history.json";
  const REPO = "quant-practice-data";           // only a suggestion; any name will do
  const SETTLE_MS = 15000;                      // quiet time after a change before sending it
  const MAX_TRIES = 5;

  let link = readLink();                        // { token, owner, repo, at } or null
  let offered = null;                           // a link that arrived in the address, not yet accepted
  let state = "idle";                           // idle | busy | offline | broken
  let problem = "";
  let checkedPrivate = false;
  let joining = false;                          // the first sync after linking
  let current = null;                           // the sync in progress
  let again = false;
  let timer = null;
  let touched = false;                          // has anyone used the page since it opened?
  let opened = false;                           // has the first sync finished?
  const listeners = [];

  /* ---- The link ------------------------------------------------------------- */

  function readLink() {
    try {
      const l = JSON.parse(window.localStorage.getItem(KEY));
      return l && l.token && l.owner && l.repo ? l : null;
    } catch (e) { return null; }
  }

  function writeLink() {
    try {
      if (link) window.localStorage.setItem(KEY, JSON.stringify(link));
      else window.localStorage.removeItem(KEY);
    } catch (e) { /* storage blocked: the link lasts as long as the page */ }
  }

  const okName = s => typeof s === "string" && /^[A-Za-z0-9._-]{1,100}$/.test(s);
  const okToken = s => typeof s === "string" && /^github_pat_[A-Za-z0-9_]{20,300}$/.test(s);

  function encodeLink() {
    const text = JSON.stringify([link.owner, link.repo, link.token]);
    return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  /* The address that links another device. The part after # never leaves the
     browser: it is not sent to whoever hosts the page. */
  function linkAddress() {
    return location.href.replace(/#.*$/, "") + "#link=" + encodeLink();
  }

  /* Called before the router starts. Takes the key out of the address bar and
     the history at once, and holds it until it is accepted on the Stats tab: a
     link from someone else must not quietly send your history to them. */
  function takeOffer() {
    const m = /^#link=([A-Za-z0-9_-]+)$/.exec(location.hash || "");
    if (!m) return;
    history.replaceState(null, "", location.href.replace(/#.*$/, "") + "#stats");
    try {
      const [owner, repo, token] = JSON.parse(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (okName(owner) && okName(repo) && okToken(token)) offered = { owner, repo, token };
    } catch (e) { /* mangled in transit */ }
    if (!offered) problem = "That link is damaged. Make a new one on the other device.";
  }

  /* ---- Talking to GitHub ------------------------------------------------------ */

  function fail(message, kind) {
    const e = new Error(message);
    e.kind = kind;                              // offline | broken | conflict
    return e;
  }

  async function call(l, path, opts) {
    opts = opts || {};
    const stop = new AbortController(), giveUp = setTimeout(() => stop.abort(), 30000);
    let res, text;
    try {
      res = await fetch(API + path, {
        method: opts.method || "GET",
        headers: Object.assign({ Authorization: "Bearer " + l.token, Accept: opts.accept || "application/vnd.github+json" },
          opts.body ? { "Content-Type": "application/json" } : {}),
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: stop.signal,
      });
      text = await res.text();
    } catch (e) {
      throw fail("GitHub could not be reached.", "offline");
    } finally {
      clearTimeout(giveUp);
    }
    if (res.status === 401) throw fail("GitHub no longer accepts the key. It has expired or been deleted.", "broken");
    if (res.status === 429 || res.status >= 500 || (res.status === 403 && /rate limit/i.test(text)))
      throw fail("GitHub is busy.", "offline");
    return { status: res.status, text, json: () => JSON.parse(text) };
  }

  const at = l => `/repos/${l.owner}/${l.repo}`;

  async function mustBePrivate(l) {
    const res = await call(l, at(l));
    if (res.status !== 200)
      throw fail(`The key cannot open a repository called ${l.repo}. Check the name, and that the key was given that repository.`, "broken");
    if (res.json().private !== true)
      throw fail(`${l.repo} is public, so nothing has been sent to it. Make it private in its settings on GitHub.`, "broken");
  }

  /* UTF-8 and base64, in pieces: a long history is too much for one call. */
  function toBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let out = "";
    for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(out);
  }
  function fromBase64(b64) {
    const raw = atob(b64.replace(/\s/g, "")), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function pull(l) {
    const res = await call(l, `${at(l)}/contents/${FILE}`, { accept: "application/vnd.github.object+json" });
    if (res.status === 404) return { sha: null, text: "" };      // first device: nothing there yet
    if (res.status !== 200) throw fail("GitHub would not read the history (" + res.status + ").", "broken");
    const file = res.json();
    if (file.encoding === "base64" && (file.content || !file.size)) return { sha: file.sha, text: fromBase64(file.content) };
    // Past 1 MB the contents are left out, and have to be asked for by name.
    const blob = await call(l, `${at(l)}/git/blobs/${file.sha}`, { accept: "application/vnd.github.raw+json" });
    if (blob.status !== 200) throw fail("GitHub would not read the history (" + blob.status + ").", "broken");
    return { sha: file.sha, text: blob.text };
  }

  async function push(l, text, sha) {
    const res = await call(l, `${at(l)}/contents/${FILE}`, {
      method: "PUT",
      body: Object.assign({ message: "Sync", content: toBase64(text) }, sha ? { sha } : {}),
    });
    if (res.status === 200 || res.status === 201) return;
    if (res.status === 409 || res.status === 422) throw fail("Another device was writing.", "conflict");
    if (res.status === 403 || res.status === 404)
      throw fail("The key can read the repository but not write to it. Set its Contents permission to Read and write.", "broken");
    throw fail("GitHub would not save the history (" + res.status + ").", "broken");
  }

  /* ---- Syncing ------------------------------------------------------------------ */

  function tell() { for (const fn of listeners) fn(); }

  async function exchange(l) {
    if (!checkedPrivate) { await mustBePrivate(l); checkedPrivate = true; }
    let changed = false;
    for (let tries = 1; ; tries++) {
      const remote = await pull(l);
      if (link !== l && link !== null) throw fail("", "stopped");
      if (remote.text) {
        const got = QStore.absorb(remote.text, { join: joining });
        if (!got.ok) throw fail("The file in the repository is not a practice history, so it has been left alone.", "broken");
        changed = got.changed || changed;
      }
      const mine = QStore.snapshot();
      if (mine.text === remote.text) { QStore.settled(mine); joining = false; return changed; }
      try {
        await push(l, mine.text, remote.sha);
        QStore.settled(mine);
        joining = false;
        return changed;
      } catch (e) {
        if (e.kind !== "conflict" || tries === MAX_TRIES) throw e.kind === "conflict" ? fail(e.message, "offline") : e;
        await new Promise(done => setTimeout(done, 200 * tries + Math.random() * 400));
      }
    }
  }

  /* One at a time. A call during a sync means one more straight after it. */
  function sync() {
    if (!link) return Promise.resolve(false);
    if (current) { again = true; return current; }
    clearTimeout(timer);
    timer = null;
    state = "busy";
    tell();
    const l = link;
    current = exchange(l).then(changed => {
      if (link !== l) return false;
      state = "idle";
      problem = "";
      link.at = Date.now();
      delete link.joining;
      writeLink();
      if (changed) showNew();
      opened = true;
      return true;
    }, e => {
      if (link !== l) return false;
      state = e.kind === "broken" ? "broken" : "offline";
      problem = e.message || "Something went wrong.";
      return false;
    }).then(ok => {
      current = null;
      if (again && ok) { again = false; soon(); }
      again = false;
      tell();
      return ok;
    });
    return current;
  }

  function soon() {
    if (!link || state === "broken") return;
    clearTimeout(timer);
    timer = setTimeout(sync, SETTLE_MS);
  }

  /* News from another device. The Stats tab can simply be drawn again. Practice
     is only moved if the page has just been opened and not touched, so that
     "in order" carries on from where the other device left off. */
  function showNew() {
    const view = QApp.current();
    if (view === "stats") QApp.inPlace(QApp.refresh);
    else if (view === "practice" && !opened && !touched && QStore.prefs().mode === "sequential") QApp.refresh();
  }

  /* ---- Linking -------------------------------------------------------------------- */

  /* Try a key out, then keep it. Resolves to "" or to what is wrong. */
  async function connect(token, repo, owner) {
    token = String(token || "").trim();
    repo = String(repo || "").trim();
    if (/^gh[a-z]_/.test(token))
      return "That is a classic key, which opens every repository you have. Make a fine-grained one with the link in step 2.";
    if (!okToken(token)) return "That does not look like a key. It starts with github_pat_.";
    if (!okName(repo)) return "Type the repository's name on its own, such as " + REPO + ".";
    const l = { token, repo, owner, at: null };
    try {
      if (!l.owner) {
        const me = await call(l, "/user");
        if (me.status !== 200 || !okName(me.json().login)) return "GitHub did not say whose key this is.";
        l.owner = me.json().login;
      }
      await mustBePrivate(l);
    } catch (e) {
      return e.message;
    }
    if (current) await current;
    link = l;
    checkedPrivate = true;
    joining = l.joining = true;
    writeLink();
    if (await sync()) return "";
    const why = problem;
    if (state === "broken") disconnect();
    return why;
  }

  async function acceptOffer() {
    const o = offered;
    const wrong = await connect(o.token, o.repo, o.owner);
    if (!wrong) offered = null;
    return wrong;
  }

  /* Forget the key. The history stays, here and in the repository. */
  function disconnect() {
    clearTimeout(timer);
    link = null;
    offered = null;
    checkedPrivate = false;
    state = "idle";
    problem = "";
    writeLink();
    tell();
  }

  /* ---- Starting ------------------------------------------------------------------- */

  function start() {
    takeOffer();
    const use = () => { touched = true; };
    document.addEventListener("pointerdown", use, true);
    document.addEventListener("keydown", use, true);
    QStore.onChange(soon);
    document.addEventListener("visibilitychange", () => {
      if (!link || state === "broken") return;
      if (!document.hidden || timer) sync();
    });
    window.addEventListener("online", () => { if (state !== "broken") sync(); });
    if (link) { joining = !!link.joining; sync(); }        // linked, but closed before the first sync was done
  }

  return {
    start, sync, connect, disconnect, linkAddress, acceptOffer,
    declineOffer: () => { offered = null; tell(); },
    onStatus: fn => listeners.push(fn),
    status: () => ({ linked: !!link, owner: link && link.owner, repo: link && link.repo, at: link && link.at,
      state, problem, offer: offered && { owner: offered.owner, repo: offered.repo } }),
    REPO,
    NEW_REPO: "https://github.com/new?name=" + REPO + "&visibility=private&description=" +
      encodeURIComponent("My quant practice history, kept in step between devices"),
    NEW_KEY: "https://github.com/settings/personal-access-tokens/new?name=" + encodeURIComponent("Quant practice sync") +
      "&description=" + encodeURIComponent("Lets my practice site save my history to " + REPO) + "&expires_in=365&contents=write",
  };
})();
