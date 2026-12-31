// The Islamic year, and the rules for kept, grace and missed days.
const test = require("node:test");
const assert = require("node:assert/strict");
const Y = require("../public/year.js");

const ALL = [1, 1, 1, 1, 1];
const day = (s = ALL, done = 2, total = 2, ex = 0) => ({ s, done, total, ex });

test("known dates in the Umm al-Qura calendar", () => {
  assert.deepEqual(Y.hijri("2026-06-16"), { y: 1448, m: 1, d: 1 });
  assert.deepEqual(Y.hijri("2026-10-08"), { y: 1448, m: 4, d: 27 });
  assert.deepEqual(Y.hijri("2026-02-18"), { y: 1447, m: 9, d: 1 });
});

test("a year has 354 or 355 days in 12 months, and every day once", () => {
  let k = "2024-07-20";
  for (let i = 0; i < 12; i++, k = Y.add(k, 354)) {
    const y = Y.year(k);
    assert.ok([354, 355].includes(y.days.length), y.y + ": " + y.days.length);
    assert.equal(y.months.length, 12);
    assert.equal(new Set(y.days).size, y.days.length);
    assert.equal(Y.year(Y.add(y.days.at(-1), 1)).y, y.y + 1);
  }
});

test("the picture has one tile per day and is symmetrical", () => {
  for (const n of [354, 355]) {
    const t = Y.tiles(n);
    assert.equal(t.length, 361);
    assert.deepEqual(t.filter(x => x.day >= 0).map(x => x.day), [...Array(n).keys()]);
    const at = (r, c) => t[r * 19 + c];
    for (const x of t) {
      for (const o of [at(x.r, 18 - x.c), at(18 - x.r, x.c), at(x.c, x.r)]) assert.equal(o.band, x.band);
      assert.equal(at(x.r, 18 - x.c).day < 0, x.day < 0);
    }
  }
});

test("kept needs five prayers and at least half the habits", () => {
  const one = d => Y.ledger("2026-10-01", "2026-10-02", k => (k === "2026-10-01" ? d : day()))["2026-10-01"];
  assert.equal(one(day()), "kept");
  assert.equal(one(day(ALL, 1, 2)), "kept");
  assert.equal(one(day(ALL, 0, 0)), "kept");
  assert.equal(one(day([1, 2, 1, 2, 1])), "kept", "late prayers count");
  assert.equal(one(day(ALL, 1, 3)), "grace");
  assert.equal(one(day([1, 1, 0, 1, 1])), "missed", "grace never covers a prayer");
  assert.equal(one(day([0, 0, 0, 0, 0], 2, 2, 1)), "kept", "excused from prayer");
});

test("three grace days a month, back again the next month", () => {
  const led = Y.ledger("2026-10-01", "2026-10-20", () => day(ALL, 0, 2)); // Rabi II ends on 10 October
  assert.deepEqual(["2026-10-01", "2026-10-03", "2026-10-04", "2026-10-10"].map(k => led[k]), ["grace", "grace", "missed", "missed"]);
  const months = {};
  for (const k in led) if (led[k] === "grace") { const h = Y.hijri(k); months[h.m] = (months[h.m] || 0) + 1; }
  assert.deepEqual(months, { 4: 3, 5: 3 });
  assert.equal(Y.graceLeft(led, "2026-10-20"), 0);
});

test("the run passes over grace days and an unfinished today, and stops at a missed day", () => {
  const days = { "2026-10-01": day([1, 0, 1, 1, 1]), "2026-10-04": day(ALL, 0, 2), "2026-10-06": day([1, 0, 0, 0, 0]) };
  const led = Y.ledger("2026-09-28", "2026-10-06", k => days[k] || day());
  assert.equal(led["2026-10-06"], "open");
  assert.equal(Y.run(led, "2026-10-06"), 3);
});

test("fasting notes leave out the days when fasting isn't allowed", () => {
  const y = Y.year("2026-10-08"), k = (m, d) => y.days[y.months[m - 1].at + d - 1];
  for (const d of [10, 11, 12, 13]) assert.equal(Y.fast(k(12, d)), "");
  assert.equal(Y.fast(k(10, 1)), "");
  assert.match(Y.fast(k(12, 9)), /Arafah/);
  assert.match(Y.fast(k(12, 14)), /white days/);
  assert.match(Y.fast(k(9, 13)), /Ramadan, day 13/);
  assert.match(Y.fast("2026-10-12"), /Monday/);
});

test("upcoming dates come in order", () => {
  const u = Y.upcoming("2026-10-08", 3);
  assert.deepEqual(u.map(x => x.name), ["Ramadan begins", "Eid al-Fitr", "Day of Arafah"]);
  assert.equal(u[0].k, "2027-02-08");
});
