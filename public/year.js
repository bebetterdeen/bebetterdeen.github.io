/* The Islamic year and the rules for a kept day.
   Days are "YYYY-MM-DD" keys. The calendar is Umm al-Qura, which can differ from local moon sighting by a day. */
const BB_YEAR = (() => {
  const MONTHS = ["Muharram", "Safar", "Rabi I", "Rabi II", "Jumada I", "Jumada II", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhul Qadah", "Dhul Hijjah"];
  const GRACE = 3; // grace days in each Islamic month

  const date = k => new Date(k + "T12:00:00Z");
  const add = (k, n) => new Date(date(k).getTime() + n * 864e5).toISOString().slice(0, 10);

  let format = null;
  try {
    const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
    if (f.resolvedOptions().calendar === "islamic-umalqura") format = f;
  } catch (e) { /* no Islamic calendar in this browser */ }

  const seen = {};
  // { y, m, d } with m from 1 to 12, or null if the browser has no Islamic calendar
  function hijri(k) {
    if (!format) return null;
    if (!seen[k]) {
      const p = {};
      for (const x of format.formatToParts(date(k))) p[x.type] = parseInt(x.value, 10);
      seen[k] = { y: p.year, m: p.month, d: p.day };
    }
    return seen[k];
  }

  // The Islamic year that holds day k: every day in order, and where each month starts.
  const years = {};
  function year(k) {
    const h = hijri(k);
    if (!h) return null;
    if (years[h.y]) return years[h.y];
    let first = k;
    while (hijri(add(first, -1)).y === h.y) first = add(first, -1);
    const days = [], months = [];
    for (let d = first; hijri(d).y === h.y; d = add(d, 1)) {
      if (hijri(d).d === 1) months.push({ name: MONTHS[hijri(d).m - 1], at: days.length });
      days.push(d);
    }
    return (years[h.y] = { y: h.y, days, months });
  }

  /* Each day from start to today:
     "kept"   all five prayers (or excused from them) and at least half of that day's habits
     "grace"  the prayers were done but not half the habits, and the month had a grace day left
     "missed" anything else; a grace day never covers a prayer
     "open"   today, while it isn't kept yet
     get(k) returns { s: [five prayers], ex: excused, done, total } */
  function ledger(start, today, get) {
    const out = {}, used = {};
    if (!start) return out;
    for (let k = start; k <= today; k = add(k, 1)) {
      const d = get(k), prayed = !!d.ex || d.s.every(Boolean), h = hijri(k), month = h ? h.y + "-" + h.m : k.slice(0, 7);
      if (prayed && d.done * 2 >= d.total) out[k] = "kept";
      else if (k === today) out[k] = "open";
      else if (prayed && (used[month] || 0) < GRACE) { out[k] = "grace"; used[month] = (used[month] || 0) + 1; }
      else out[k] = "missed";
    }
    return out;
  }

  // Kept days in a row up to today. Grace days hold the run without adding to it, and today can still be open.
  function run(led, today) {
    let n = 0;
    for (let k = today; led[k] && led[k] !== "missed"; k = add(k, -1)) if (led[k] === "kept") n++;
    return n;
  }

  function graceLeft(led, today) {
    const t = hijri(today);
    const same = k => { const h = hijri(k); return t ? h.y === t.y && h.m === t.m : k.slice(0, 7) === today.slice(0, 7); };
    let used = 0;
    for (let k = today, i = 0; i < 31 && same(k); i++, k = add(k, -1)) if (led[k] === "grace") used++;
    return GRACE - used;
  }

  /* The year's picture: 19 by 19 tiles, each with a colour band set by its place, so a full year is symmetrical.
     The spare tiles are ornament: four corners, the middle of the top and bottom, and the centre in a 354-day year. */
  const SIDE = 19, MID = 9, BANDS = "ccaabbcaab";
  function tiles(length) {
    const out = [];
    let day = 0;
    for (let r = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++) {
      const a = Math.abs(r - MID), b = Math.abs(c - MID);
      const spare = (a === MID && (b === MID || b === 0)) || (length === 354 && a + b === 0);
      out.push({ r, c, band: BANDS[Math.round(Math.min(Math.max(a, b), (a + b) / 1.414))], day: spare ? -1 : day++ });
    }
    return out;
  }

  const EVENTS = [[1, 1, "Islamic new year"], [1, 10, "Day of Ashura"], [9, 1, "Ramadan begins"], [10, 1, "Eid al-Fitr"], [12, 9, "Day of Arafah"], [12, 10, "Eid al-Adha"]];
  function upcoming(k, count) {
    const out = [];
    if (!format) return out;
    for (let i = 0, d = k; i < 400 && out.length < count; i++, d = add(d, 1)) {
      const h = hijri(d), e = EVENTS.find(e => e[0] === h.m && e[1] === h.d);
      if (e) out.push({ k: d, name: e[2], in: i });
    }
    return out;
  }

  // Why a day is good to fast, or "" (also on the days when fasting isn't allowed, and in Ramadan, when it's required)
  function fast(k) {
    const h = hijri(k), wd = date(k).getUTCDay();
    if (!h) return "";
    if (h.m === 9) return "Ramadan, day " + h.d;
    if ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13)) return "";
    if (h.m === 12 && h.d === 9) return "Day of Arafah, a Sunnah fast if you're not on Hajj";
    if (h.m === 1 && (h.d === 9 || h.d === 10)) return h.d === 10 ? "Day of Ashura, a Sunnah fast" : "The day before Ashura, a Sunnah fast";
    if (h.d >= 13 && h.d <= 15) return "One of the three white days, a Sunnah fast";
    if (wd === 1 || wd === 4) return (wd === 1 ? "Monday" : "Thursday") + ", a Sunnah fast";
    return "";
  }

  return { MONTHS, GRACE, SIDE, add, hijri, year, ledger, run, graceLeft, tiles, upcoming, fast };
})();
if (typeof module !== "undefined") module.exports = BB_YEAR; else window.BB_YEAR = BB_YEAR;
