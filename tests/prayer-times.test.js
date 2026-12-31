const test = require("node:test");
const assert = require("node:assert/strict");
const { calcTimes } = require("../public/prayer-times.js");
const { days, makkahRamadan } = require("./fixtures/prayer-times.json");
global.window = {};
require("../public/data/cities.js");

const NAMES = ["fajr", "sunrise", "noon", "asr", "sunset", "isha"];
// Minutes the app may differ from the reference, which is itself rounded to a whole minute.
// Asr gets more room: references work out the sun's height slightly differently, by up to 2 minutes or so.
const TOLERANCE = { fajr: 1, sunrise: 1, noon: 1, asr: 2.5, sunset: 1, isha: 1 };

function local(date, tz) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, minutes: p.hour * 60 + +p.minute + p.second / 60 };
}
const clock = hhmm => { const [h, m] = hhmm.split(":"); return h * 60 + +m; };
const gap = (a, b) => { const d = Math.abs(a - b) % 1440; return Math.min(d, 1440 - d); }; // works across midnight
const ymd = date => date.split("-").map(Number);

for (const ref of days) {
  test(`${ref.city}, ${ref.date} (${ref.method})`, () => {
    const times = calcTimes(...ymd(ref.date), ref.lat, ref.lng, ref.method, ref.asrShadow);
    NAMES.forEach((name, i) => {
      const off = gap(local(times[i], ref.tz).minutes, clock(ref[name]));
      assert.ok(off <= TOLERANCE[name], `${name} is ${off.toFixed(1)} minutes from ${ref[name]}`);
    });
    assert.equal(local(times[2], ref.tz).day, ref.date, "noon falls on the requested day");
  });
}

for (const ref of makkahRamadan) {
  test(`Makkah Isha around Ramadan, ${ref.date} (${ref.hijri} AH)`, () => {
    const times = calcTimes(...ymd(ref.date), 21.389, 39.857, "Makkah", 1);
    const off = gap(local(times[5], "Asia/Riyadh").minutes, clock(ref.isha));
    assert.ok(off <= 1, `isha is ${off.toFixed(1)} minutes from ${ref.isha}`);
  });
}

test("Hanafi Asr is later than standard Asr", () => {
  const asr = shadow => calcTimes(2026, 6, 21, 24.861, 67.01, "Karachi", shadow)[3];
  assert.ok(asr(2) - asr(1) > 30 * 60e3);
});

test("every city in the app gets six times in order, all year", () => {
  for (const [name, , lat, lng, tz] of window.BB_CITIES) {
    for (let n = 0; n < 365; n += 7) {
      const d = new Date(Date.UTC(2026, 0, 1 + n)), date = d.toISOString().slice(0, 10);
      const times = calcTimes(...ymd(date), lat, lng, "MWL", 1);
      times.forEach((t, i) => {
        assert.ok(!isNaN(t), `${name} ${date}: ${NAMES[i]} is missing`);
        if (i) assert.ok(t > times[i - 1], `${name} ${date}: ${NAMES[i]} is before ${NAMES[i - 1]}`);
      });
      assert.equal(local(times[2], tz).day, date, `${name}: noon falls on the requested day`);
    }
  }
});
