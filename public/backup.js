/* Backup files: turns the app's state into JSON and back.
   A backup may be old, hand-edited or not ours at all, and the app draws much of its state as HTML,
   so unpack() builds a new state from known fields and checks every value instead of trusting the file. */
window.BB_BACKUP = (() => {
  const APP = "bebetter", VERSION = 1;

  class BackupError extends Error {
    constructor(message) { super(message); this.name = "BackupError"; }
  }

  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const obj = v => (isObj(v) ? v : {});
  const list = v => (Array.isArray(v) ? v : []);
  const objects = v => list(v).filter(isObj);
  const str = (v, fallback = "") => (typeof v === "string" ? v : fallback);
  const num = (v, min, max, fallback) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);
  const int = (v, min, max, fallback) => Math.round(num(v, min, max, fallback));
  const oneOf = (v, options, fallback) => (options.includes(v) ? v : fallback);
  const isDate = k => /^\d{4}-\d{2}-\d{2}$/.test(k) && !isNaN(new Date(k + "T12:00"));
  // Keeps the entries of an object whose key is a YYYY-MM-DD date.
  const byDate = (v, fn) => Object.fromEntries(Object.entries(obj(v)).filter(([k]) => isDate(k)).map(([k, x]) => [k, fn(x)]));

  function habit(h) {
    const days = [0, 1, 2, 3, 4, 5, 6].filter(d => list(h.days).includes(d));
    const out = { id: str(h.id), name: str(h.name), days: days.length ? days : [0, 1, 2, 3, 4, 5, 6] };
    if ([0, 1, 2, 3, 4].includes(h.p)) out.p = h.p; // the prayer it follows; none means any time
    if (Number.isFinite(h.g) && h.g >= 1) out.g = int(h.g, 1, 9999, 1); // amount and its unit
    if (out.g && typeof h.u === "string") out.u = h.u;
    return out;
  }

  function task(t) {
    const out = { id: str(t.id), n: str(t.n), d: t.d ? 1 : 0 };
    if (t.m) out.m = 1;
    if (typeof t.from === "string") out.from = t.from;
    return out;
  }

  function day(v) {
    const d = obj(v);
    const out = {
      s: [0, 1, 2, 3, 4].map(i => oneOf(list(d.s)[i], [0, 1, 2], 0)),
      h: list(d.h).filter(id => typeof id === "string"),
      d: int(d.d, 0, 1e9, 0),
    };
    if ("mo" in d) out.mo = int(d.mo, 0, 5, 0);
    if ("j" in d) out.j = str(d.j);
    if ("t" in d) out.t = objects(d.t).map(task).filter(t => t.id);
    if (isObj(d.c)) out.c = Object.fromEntries(Object.entries(d.c).filter(([, n]) => Number.isFinite(n)).map(([id, n]) => [id, int(n, 0, 9999, 0)])); // amounts so far
    if (Array.isArray(d.v)) out.v = [0, 1].map(i => int(d.v[i], 0, 1e4, 0)); // habits done and planned that day
    if (d.ex) out.ex = 1; // excused from prayer
    if (d.qk) out.qk = 1; // already asked about unmarked prayers
    if (d.x) out.x = 1; // sample history
    return out;
  }

  function place(p, methods) {
    if (!isObj(p) || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return null;
    try { new Intl.DateTimeFormat("en", { timeZone: str(p.tz, "?") }); } catch (e) { return null; }
    return {
      name: str(p.name, "My location"), lat: num(p.lat, -90, 90), lng: num(p.lng, -180, 180), tz: p.tz,
      method: oneOf(p.method, methods, "MWL"), asr: oneOf(p.asr, [1, 2], 1), auto: !!p.auto,
    };
  }

  function clean(d, known) {
    const tb = obj(d.tb);
    const phrase = Number.isInteger(tb.m) && tb.m >= 0 && tb.m < known.phrases ? tb.m : "after";
    const seen = new Set();
    const target = oneOf(tb.t, [33, 100], 33), step = int(tb.i, 0, 2, 0);
    const out = {
      pal: int(d.pal, 0, known.palettes - 1, 0),
      custom: /^#[0-9a-f]{6}$/i.test(d.custom) ? d.custom : null,
      mode: oneOf(d.mode, ["auto", "light", "dark"], "auto"),
      vo: byDate(d.vo, n => int(n, 0, 1e6, 0)),
      fav: [...new Set(list(d.fav).filter(i => Number.isInteger(i) && i >= 0 && i < known.duas))],
      tb: { m: phrase, i: step, n: int(tb.n, 0, (phrase === "after" ? [33, 33, 34][step] : target) - 1, 0), t: target },
      rev: byDate(d.rev, r => Object.fromEntries(["good", "imp", "goal"].filter(k => typeof obj(r)[k] === "string").map(k => [k, r[k]]))),
      ms: isObj(d.ms) ? Object.fromEntries(Object.entries(d.ms).filter(([, k]) => typeof k === "string" && isDate(k))) : null,
      habits: objects(d.habits).map(habit).filter(h => h.id && h.name && !seen.has(h.id) && seen.add(h.id)),
      log: byDate(d.log, day),
      q: [0, 1, 2, 3, 4].map(i => int(list(d.q)[i], 0, 99999, 0)), // prayers to make up
      sample: !!d.sample,
    };
    if ("pt" in d) out.pt = place(d.pt, known.methods);
    return out;
  }

  return {
    pack: state => JSON.stringify({ app: APP, version: VERSION, exported: new Date().toISOString(), data: state }, null, 1),
    // known: { methods: [ids], phrases, duas, palettes: counts } from the app's own data
    unpack(text, known) {
      let file;
      try { file = JSON.parse(text); } catch (e) { throw new BackupError("That file isn't a BeBetter backup"); }
      if (!isObj(file) || file.app !== APP || !isObj(file.data) || !Array.isArray(file.data.habits) || !isObj(file.data.log)) throw new BackupError("That file isn't a BeBetter backup");
      if (file.version > VERSION) throw new BackupError("This backup is from a newer version of BeBetter");
      return clean(file.data, known);
    },
  };
})();
