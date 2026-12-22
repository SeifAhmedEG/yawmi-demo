/* يومي - offline prayer times, qibla and compass math. No network, no DOM.
   Prayer times: standard astronomical method (sun position + angle depression), same family as PrayTimes.org. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YawmiPrayer = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var R = Math.PI / 180, D = 180 / Math.PI;
  var sin = function (d) { return Math.sin(d * R); }, cos = function (d) { return Math.cos(d * R); }, tan = function (d) { return Math.tan(d * R); };
  var asin = function (x) { return Math.asin(x) * D; }, acos = function (x) { return Math.acos(x) * D; };
  var atan2 = function (y, x) { return Math.atan2(y, x) * D; }, acot = function (x) { return Math.atan(1 / x) * D; };
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }

  /** Calculation methods. fajr/isha are sun depression angles; ishaMin = fixed minutes after maghrib. */
  var METHODS = {
    egypt: { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
    mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
    makkah: { name: 'أم القرى (مكة)', fajr: 18.5, ishaMin: 90 },
    karachi: { name: 'جامعة العلوم الإسلامية، كراتشي', fajr: 18, isha: 18 },
    isna: { name: 'أمريكا الشمالية (ISNA)', fajr: 15, isha: 15 }
  };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPosition(jd) {
    var d = jd - 2451545.0, g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360),
      L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * d, RA = atan2(cos(e) * sin(L), cos(L)) / 15;
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - fix(RA, 24) };
  }
  function midDay(jd, t) { var eq = sunPosition(jd + t).eqt; return fix(12 - eq, 24); }
  function angleTime(jd, lat, angle, t, ccw) {
    var decl = sunPosition(jd + t).decl, noon = midDay(jd, t);
    var x = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
    if (x < -1 || x > 1) return NaN;
    return noon + (ccw ? -1 : 1) * acos(x) / 15;
  }
  function asrTime(jd, lat, factor, t) {
    var decl = sunPosition(jd + t).decl, angle = -acot(factor + tan(Math.abs(lat - decl)));
    return angleTime(jd, lat, angle, t, false);
  }

  /** Time-zone offset in hours of IANA zone `tz` at local noon of dateKey (handles DST via the platform tz database). */
  function tzOffsetHours(tz, dateKey) {
    var p = dateKey.split('-').map(Number), utcNoon = Date.UTC(p[0], p[1] - 1, p[2], 12, 0, 0);
    try {
      var f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      var o = {}; f.formatToParts(new Date(utcNoon)).forEach(function (x) { o[x.type] = x.value; });
      var asUtc = Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour, +o.minute, +o.second);
      return Math.round((asUtc - utcNoon) / 60000) / 60;
    } catch (e) { return NaN; }
  }

  /**
   * Prayer times for one day. loc = {lat, lon, tz}. opts = {method, asr: 'standard'|'hanafi'}.
   * Returns {fajr, sunrise, dhuhr, asr, maghrib, isha} as minutes after local midnight (rounded to nearest minute).
   * At very high latitudes the sun may never reach the fajr/isha angle: only the uncomputable entries are null
   * (fajr/isha/sunrise as applicable) and the computable ones (dhuhr/asr/maghrib) are still returned.
   * Returns null for the whole day only when the time zone itself cannot be resolved.
   */
  function timesFor(dateKey, loc, opts) {
    var m = METHODS[(opts && opts.method) || 'egypt'] || METHODS.egypt, asrF = opts && opts.asr === 'hanafi' ? 2 : 1;
    var p = dateKey.split('-').map(Number), jd = julian(p[0], p[1], p[2]) - loc.lon / (15 * 24);
    var tz = tzOffsetHours(loc.tz, dateKey); if (isNaN(tz)) return null;
    var adj = tz - loc.lon / 15;  // convert "solar" hours to local clock
    var T = { fajr: 5 / 24, sunrise: 6 / 24, dhuhr: 12 / 24, asr: 13 / 24, maghrib: 18 / 24, isha: 18 / 24 };
    var fajr = angleTime(jd, loc.lat, m.fajr, T.fajr, true),
      sunrise = angleTime(jd, loc.lat, 0.833, T.sunrise, true),
      dhuhr = midDay(jd, T.dhuhr),
      asr = asrTime(jd, loc.lat, asrF, T.asr),
      maghrib = angleTime(jd, loc.lat, 0.833, T.maghrib, false),
      isha = m.ishaMin ? maghrib + m.ishaMin / 60 : angleTime(jd, loc.lat, m.isha, T.isha, false);
    var r = { fajr: fajr, sunrise: sunrise, dhuhr: dhuhr, asr: asr, maghrib: maghrib, isha: isha };
    for (var k in r) { r[k] = isNaN(r[k]) ? null : Math.round((r[k] + adj) * 60); }
    return r;
  }

  function fmt(min) { if (min === null || min === undefined) return '--:--'; min = ((min % 1440) + 1440) % 1440; return ('0' + Math.floor(min / 60)).slice(-2) + ':' + ('0' + (min % 60)).slice(-2); }

  function dateKeyUTC(ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  /** Time-zone offset in hours of IANA zone `tz` at the exact instant `ms` (not at noon of the day).
      Needed for "now in the city": on a DST-transition day the offset at noon differs from the offset at 00:30. */
  function tzOffsetAt(tz, ms) {
    try {
      var f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      var o = {}; f.formatToParts(new Date(ms)).forEach(function (x) { o[x.type] = x.value; });
      var asUtc = Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour, +o.minute, +o.second);
      return Math.round((asUtc - ms) / 60000) / 60;
    } catch (e) { return NaN; }
  }
  /**
   * "Now" in IANA zone `tz`: {dateKey, min} where min is minutes after local midnight in that zone.
   * The offset is taken at the instant itself, so the midnight edge is handled: if the city is on a
   * different local date than the device (e.g. device 01:00, city 23:00 the previous day), the city's
   * date is reported. Returns null when the zone cannot be resolved.
   */
  function cityNow(tz, nowMs) {
    var off = tzOffsetAt(tz, nowMs);
    if (isNaN(off)) return null;
    var ms = nowMs + off * 3600000, d = new Date(ms);
    return { dateKey: dateKeyUTC(ms), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }

  /** Absolute instant (ms) of a local minute-of-day in zone tz on dateKey. */
  function instant(dateKey, min, tz) {
    var p = dateKey.split('-').map(Number), off = tzOffsetHours(tz, dateKey);
    return Date.UTC(p[0], p[1] - 1, p[2], 0, 0, 0) + (min - off * 60) * 60000;
  }

  var KAABA = { lat: 21.422487, lon: 39.826206 };
  /** Initial great-circle bearing (degrees clockwise from TRUE north) to the Kaaba. */
  function qibla(lat, lon) {
    var dl = KAABA.lon - lon;
    return fix(atan2(sin(dl) * cos(KAABA.lat), cos(lat) * sin(KAABA.lat) - sin(lat) * cos(KAABA.lat) * cos(dl)), 360);
  }
  /** Great-circle distance to the Kaaba in km. */
  function qiblaKm(lat, lon) {
    var dl = KAABA.lon - lon, c = sin(lat) * sin(KAABA.lat) + cos(lat) * cos(KAABA.lat) * cos(dl);
    return Math.round(6371 * Math.acos(Math.max(-1, Math.min(1, c))));
  }
  var CARD = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
  function cardinal(deg) { return CARD[Math.round(fix(deg, 360) / 45) % 8]; }
  /**
   * Compass heading (degrees clockwise from north, in the Earth frame the device reports) from a DeviceOrientation reading.
   * alpha/beta/gamma in degrees. Uses the tilt-compensated formula so it stays correct when the phone is held upright or flat.
   * If the browser provides webkitCompassHeading (iOS) pass it as `webkit` and it is used directly.
   */
  function headingFrom(alpha, beta, gamma, webkit) {
    if (typeof webkit === 'number' && !isNaN(webkit)) return fix(webkit, 360);
    if (alpha === null || alpha === undefined || beta === null || gamma === null) return null;
    var a = alpha * R, b = beta * R, g = gamma * R;
    var cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
    var zUp = cB * cG;   // how much the screen faces up/down
    if (Math.abs(zUp) > 0.7) {   // held flat: heading of the top edge of the phone
      return fix(Math.atan2(-sA * cB, cA * cB) * D, 360);
    }
    // held upright: heading of the back camera direction
    var rA = -cA * sG - sA * sB * cG, rB = -sA * sG + cA * sB * cG;
    var h = Math.atan2(rA, rB) * D;
    return fix(h, 360);
  }
  /** Signed shortest turn (-180..180) from heading to target. Positive = turn right. */
  function turnTo(heading, target) { var d = fix(target - heading, 360); return d > 180 ? d - 360 : d; }

  return { METHODS: METHODS, timesFor: timesFor, fmt: fmt, instant: instant, tzOffsetHours: tzOffsetHours, cityNow: cityNow, qibla: qibla, qiblaKm: qiblaKm,
    cardinal: cardinal, headingFrom: headingFrom, turnTo: turnTo, KAABA: KAABA };
});
