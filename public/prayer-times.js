/* Prayer times, worked out on the device from a date and coordinates.
   Loaded as a plain script in the app (window.BB_PRAYER) and with require() in the tests. */
(root => {
  // id: [name, Fajr angle, Isha angle or fixed minutes after Maghrib]. Angles are degrees below the horizon.
  const METHODS = {
    MWL: ["Muslim World League", 18, 17],
    ISNA: ["ISNA, North America", 15, 15],
    Egypt: ["Egyptian General Authority", 19.5, 17.5],
    Makkah: ["Umm al-Qura, Makkah", 18.5, { minutes: 90, ramadan: 120 }],
    Karachi: ["Islamic Sciences, Karachi", 18, 18],
    Gulf: ["Gulf region", 18.2, 18.2],
    SEA: ["Singapore, Malaysia, Indonesia", 20, 18],
  };
  const HORIZON = 0.833; // sunrise and sunset: refraction plus the sun's radius

  // Trigonometry in degrees
  const RAD = Math.PI / 180;
  const sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD), tan = d => Math.tan(d * RAD);
  const asin = x => Math.asin(x) / RAD, acos = x => Math.acos(x) / RAD, acot = x => Math.atan(1 / x) / RAD;
  const atan2 = (y, x) => Math.atan2(y, x) / RAD;
  const wrap = (x, size) => x - size * Math.floor(x / size);

  function julianDay(y, m, d) {
    if (m <= 2) { y--; m += 12; }
    const century = Math.floor(y / 100), leap = 2 - century + Math.floor(century / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + leap - 1524.5;
  }

  // The sun's declination (degrees) and the equation of time (hours), from the USNO low-precision formula.
  function sunPosition(jd) {
    const days = jd - 2451545;
    const anomaly = wrap(357.529 + 0.98560028 * days, 360);
    const meanLongitude = wrap(280.459 + 0.98564736 * days, 360);
    const longitude = wrap(meanLongitude + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly), 360);
    const tilt = 23.439 - 0.00000036 * days;
    const rightAscension = wrap(atan2(cos(tilt) * sin(longitude), cos(longitude)) / 15, 24);
    return { declination: asin(sin(tilt) * sin(longitude)), equation: meanLongitude / 15 - rightAscension };
  }

  // Whether a date is in Ramadan in the Umm al-Qura calendar. False if the browser doesn't have that calendar.
  function isRamadan(y, m, d) {
    try {
      const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", timeZone: "UTC" });
      return f.resolvedOptions().calendar === "islamic-umalqura" && parseInt(f.format(new Date(Date.UTC(y, m - 1, d, 12))), 10) === 9;
    } catch (e) { return false; }
  }

  /* Returns [fajr, sunrise, dhuhr, asr, maghrib, isha] as Dates for a calendar day at a place.
     asrShadow is 1 (standard) or 2 (Hanafi). Hours inside are local solar time, converted at the end.
     Each time uses the sun's position at a typical hour for that prayer, which is close enough to need no iteration. */
  function calcTimes(y, m, d, lat, lng, method, asrShadow) {
    const [, fajrAngle, ishaRule] = METHODS[method] || METHODS.MWL;
    const jd = julianDay(y, m, d) - lng / (15 * 24);
    const noon = hour => wrap(12 - sunPosition(jd + hour / 24).equation, 24);
    // When the sun is `angle` degrees below the horizon; NaN if it never gets there that day.
    const sunAt = (angle, hour, beforeNoon) => {
      const dec = sunPosition(jd + hour / 24).declination;
      const offset = acos((-sin(angle) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat))) / 15;
      return noon(hour) + (beforeNoon ? -offset : offset);
    };

    const sunrise = sunAt(HORIZON, 6, true), dhuhr = noon(12), maghrib = sunAt(HORIZON, 18);
    const asr = sunAt(-acot(asrShadow + tan(Math.abs(lat - sunPosition(jd + 13 / 24).declination))), 13);

    // High latitudes: twilight can last all night, so Fajr and Isha may take at most angle/60 of the night.
    const night = wrap(sunrise - maghrib, 24);
    const latest = angle => (angle / 60) * night;
    let fajr = sunAt(fajrAngle, 5, true);
    if (isNaN(fajr) || wrap(sunrise - fajr, 24) > latest(fajrAngle)) fajr = sunrise - latest(fajrAngle);
    let isha;
    if (ishaRule.minutes) isha = maghrib + (isRamadan(y, m, d) ? ishaRule.ramadan : ishaRule.minutes) / 60;
    else {
      isha = sunAt(ishaRule, 18);
      if (isNaN(isha) || wrap(isha - maghrib, 24) > latest(ishaRule)) isha = maghrib + latest(ishaRule);
    }

    const midnight = Date.UTC(y, m - 1, d);
    return [fajr, sunrise, dhuhr, asr, maghrib, isha].map(h => new Date(midnight + (h - lng / 15) * 3600e3));
  }

  root.BB_PRAYER = { METHODS, calcTimes };
  if (typeof module === "object") module.exports = root.BB_PRAYER;
})(typeof window === "object" ? window : {});
