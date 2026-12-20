/* Offline prayer-time engine (solar position based, PrayTimes-compatible math).
   Works in the app (window.Prayer) and in node for testing. */
(function (root) {
  var PI = Math.PI;
  function dtr(d) { return d * PI / 180; }
  function rtd(r) { return r * 180 / PI; }
  function sin(d) { return Math.sin(dtr(d)); }
  function cos(d) { return Math.cos(dtr(d)); }
  function tan(d) { return Math.tan(dtr(d)); }
  function arcsin(x) { return rtd(Math.asin(x)); }
  function arccos(x) { return rtd(Math.acos(x)); }
  function arctan2(y, x) { return rtd(Math.atan2(y, x)); }
  function arccot(x) { return rtd(Math.atan2(1, x)); }
  function fixAngle(a) { a = a - 360 * Math.floor(a / 360); return a < 0 ? a + 360 : a; }
  function fixHour(a) { a = a - 24 * Math.floor(a / 24); return a < 0 ? a + 24 : a; }

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = arctan2(cos(e) * sin(L), cos(L)) / 15;
    var eqt = q / 15 - fixHour(RA);
    var decl = arcsin(sin(e) * sin(L));
    return { decl: decl, eqt: eqt };
  }

  var METHODS = {
    egypt:     { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5, asr: 1 },
    umm:       { name: 'أم القرى (مكة)',                fajr: 18.5, isha: 90,   asr: 1.5, ishaMinutes: 90 },
    mwl:       { name: 'رابطة العالم الإسلامي',         fajr: 18,   isha: 17,   asr: 1 },
    karachi:   { name: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18,   isha: 18,   asr: 1 },
    dubai:     { name: 'الإمارات',                       fajr: 18.2, isha: 18.2, asr: 1 },
    qatar:     { name: 'قطر',                            fajr: 18,   isha: 90,   asr: 1, ishaMinutes: 90 },
    kuwait:    { name: 'الكويت',                         fajr: 18,   isha: 17.5, asr: 1 },
    turkey:    { name: 'تركيا',                          fajr: 18,   isha: 17,   asr: 1 }
  };

  function compute(opts) {
    // opts: {lat, lng, tz (hours east of UTC), year, month, day, method, elevation}
    var lat = opts.lat, lng = opts.lng, tz = opts.tz;
    var y = opts.year, m = opts.month, d = opts.day;
    var method = METHODS[opts.method] || METHODS.egypt;
    var asrF = (opts.asr != null) ? opts.asr : method.asr;
    var elevation = opts.elevation || 0;
    var jdDate = julian(y, m, d) - lng / (15 * 24);

    function jdAt(t) { return jdDate + t / 24; }
    function midDay(t) { return fixHour(12 - sunPosition(jdAt(t)).eqt); }
    function sunAngleTime(angle, t, ccw) {
      var decl = sunPosition(jdAt(t)).decl;
      var noon = midDay(t);
      var c = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (c > 1) c = 1; if (c < -1) c = -1;
      var t2 = (1 / 15) * arccos(c);
      return noon + (ccw ? -t2 : t2);
    }
    function asrTime(factor, t) {
      var decl = sunPosition(jdAt(t)).decl;
      var angle = -arccot(factor + tan(Math.abs(lat - decl)));
      return sunAngleTime(angle, t, false);
    }

    var riseSet = 0.833 + 0.0347 * Math.sqrt(Math.max(0, elevation));
    var t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
    for (var i = 0; i < 3; i++) {
      t.fajr = sunAngleTime(method.fajr, t.fajr, true);
      t.sunrise = sunAngleTime(riseSet, t.sunrise, true);
      t.dhuhr = midDay(t.dhuhr);
      t.asr = asrTime(asrF, t.asr);
      t.sunset = sunAngleTime(riseSet, t.sunset, false);
      t.maghrib = t.sunset;
      t.isha = method.ishaMinutes ? t.maghrib + method.ishaMinutes / 60
                                  : sunAngleTime(method.isha, t.isha, false);
    }
    var shift = tz - lng / 15;
    var out = {};
    for (var k in t) out[k] = fixHour(t[k] + shift);
    return out; // hours, local time, 0..24
  }

  function toMinutes(h) { return Math.round(h * 60); }

  function fmt(h, use24) {
    var mins = toMinutes(h) % (24 * 60);
    var hh = Math.floor(mins / 60), mm = mins % 60;
    if (use24) return pad(hh) + ':' + pad(mm);
    var suffix = hh < 12 ? 'ص' : 'م';
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + pad(mm) + ' ' + suffix;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var API = { compute: compute, METHODS: METHODS, fmt: fmt, toMinutes: toMinutes, pad: pad };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.Prayer = API;
})(typeof window !== 'undefined' ? window : globalThis);
