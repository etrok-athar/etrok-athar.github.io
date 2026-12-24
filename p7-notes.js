/* Khaled Yousry — المواقيت (عد تنازلي، تقويم، قضاء، سنن) + المفكرة */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var N = window.Android || null;

  /* ١٣ صوت مؤذن — نفس ترتيب التطبيق. الافتراضي أذان المدينة (٥) */
  var ADHANS = [
    { id: 1, name: 'الحرم المكي — أحمد بصراوي' },
    { id: 2, name: 'الحرم المكي — توفيق خوج' },
    { id: 3, name: 'الحرم المكي — حسان زبيدي' },
    { id: 4, name: 'علي ملا' },
    { id: 5, name: 'أذان المدينة — المدينة المنورة' },
    { id: 6, name: 'حسين شحات' },
    { id: 7, name: 'أحمد خوجة' },
    { id: 8, name: 'مشاري العفاسي' },
    { id: 9, name: 'محمد غزالي' },
    { id: 10, name: 'فيصل لطيف' },
    { id: 11, name: 'مولانا كورتش' },
    { id: 12, name: 'جنيد تشبتي' },
    { id: 13, name: 'العسي' }
  ];
  A.ADHANS = ADHANS;
  window.App.ADHANS = ADHANS;

  var PKEYS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  var SUNAN = [['fajr', 'سنة الفجر', 'ركعتين'], ['dhuhrPre', 'سنة الظهر القبلية', '٤ ركعات'],
               ['dhuhrPost', 'سنة الظهر البعدية', 'ركعتين'], ['maghrib', 'سنة المغرب', 'ركعتين'],
               ['isha', 'سنة العشاء', 'ركعتين']];

  /* ================= native bridge ================= */
  App.hasNative = function () { return !!N; };

  App.syncNative = function () {
    if (!N || !N.setPrayerConfig) return;
    var st = S().settings;
    var c = A.city();
    var mask = PKEYS.map(function (p) { return st.adhanPer && st.adhanPer[p[0]] ? '1' : '0'; }).join('');
    try {
      N.setPrayerConfig(c.lat, c.lng, st.method, st.adhanSound, !!st.adhanOn, c.n, mask, st.reminderMin || 0, st.madhab || 'shafii');
    } catch (e) {}
  };

  /* Every answer from the phone ends the wait and leaves a path forward: a fix,
     an older fix with its age, or the chosen city - never a spinner. */
  var gpsWatch = null;
  function locFallback(st) {
    return (st.gps && st.lat != null) ? 'المواقيت على آخر موقع محدد' : 'المواقيت على مدينتك المختارة';
  }
  window.nativeLocation = function (status, lat, lng, acc, age, provider) {
    var st = S().settings;
    st.locating = false;
    if (gpsWatch) { clearTimeout(gpsWatch); gpsWatch = null; }
    if (status === 'ok' || status === 'old') {
      st.gps = true; st.lat = lat; st.lng = lng;
      st.place = A.nearestPlace(lat, lng) || st.place || 'موقعك المحدد';
      /* the phone's geocoder names the town; the nearest-city name above stands
         in until it answers, and stays if it never does */
      if (N && N.placeName) { try { N.placeName(lat, lng); } catch (e) {} }
      st.locAcc = Math.round(acc || 0); st.locAge = Math.max(0, Math.round(age || 0));
      st.locState = status === 'ok' ? 'fixed' : 'last';
      A.save(); App.syncNative(); A.render();
      A.toast(status === 'old' ? 'ضُبطت المواقيت على آخر موقع معروف' : 'ضُبطت المواقيت وفق موقعك');
      return;
    }
    st.locState = status === 'denied' ? 'denied' : status === 'off' ? 'off'
      : status === 'timeout' ? 'timeout' : 'failed';
    A.save(); A.render();
    if (status === 'denied') A.toast('لم يُسمح بالوصول إلى الموقع — ' + locFallback(st));
    else if (status === 'off') A.toast('خدمة الموقع مقفولة على الهاتف — ' + locFallback(st));
    else A.toast('تعذّر تحديد الموقع — ' + locFallback(st));
  };

  window.nativePlace = function (res) {
    var st = S().settings;
    if (!st.gps || !res || !res.ok) return;
    /* the whole name the phone knows: neighbourhood · town · governorate.
       Nothing is cut here - the card wraps the line instead. */
    var parts = [];
    function push(v) {
      v = String(v || "").replace(/\s+/g, " ").trim();
      if (!v) return;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i] === v || parts[i].indexOf(v) >= 0 || v.indexOf(parts[i]) >= 0) return;
      }
      parts.push(v);
    }
    push(res.sub); push(res.city); push(res.region);
    var name = parts.join(" · ");
    if (!name) return;
    st.place = name;
    A.save();
    var cur = A.current();
    if (cur === 'home' || cur === 'prayer') A.render();
  };

  window.nativeMic = function (granted) {
    A.toast(granted ? 'اضغط زر التسجيل مجددًا' : 'يلزم السماح باستخدام الميكروفون');
  };

  window.nativeNotif = function (granted) {
    A.toast(granted ? 'تم السماح بالإشعارات' : 'لن يظهر تنبيه الأذان من دون إذن الإشعارات');
    A.render();
  };

  /* ================= prayer log helpers ================= */
  function logFor(d) {
    var s = S();
    if (!s.prayerLog) s.prayerLog = {};
    if (!s.prayerLog[d]) s.prayerLog[d] = {};
    return s.prayerLog[d];
  }
  function sunnahFor(d) {
    var s = S();
    if (!s.sunnah) s.sunnah = {};
    if (!s.sunnah[d]) s.sunnah[d] = {};
    return s.sunnah[d];
  }
  function qadaTotal() {
    var q = S().qada || {}, n = 0;
    for (var k in q) n += q[k] || 0;
    return n;
  }

  App.prayerMark = function (k) {
    var rec = logFor(A.today());
    var cur = rec[k] || '';
    rec[k] = cur === 'done' ? '' : 'done';
    if (rec[k] === 'done' && S().qada && S().qada[k] > 0) {
      /* praying on time doesn't cancel qada automatically */
    }
    A.save(); A.render();
  };

  App.qadaAdd = function (k, n) {
    var s = S();
    if (!s.qada) s.qada = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
    s.qada[k] = Math.max(0, (s.qada[k] || 0) + n);
    A.save(); A.render();
  };

  App.qadaSheet = function () {
    var q = S().qada || {};
    A.openSheet('<h3>صلوات القضاء</h3>' +
      '<div class="hint" style="margin:0 0 10px">سجّل الصلوات الفائتة، ثم أنقص العدد كلما قضيت صلاة.</div>' +
      PKEYS.map(function (p) {
        return '<div class="srow"><span>' + p[1] + '</span>' +
          '<span style="display:flex;align-items:center;gap:10px">' +
          '<button class="btn-line mini" data-act="qadaAdd" data-arg="[&quot;' + p[0] + '&quot;,-1]"">−</button>' +
          '<b style="min-width:26px;text-align:center">' + A.arNum(q[p[0]] || 0) + '</b>' +
          '<button class="btn-line mini" data-act="qadaAdd" data-arg="[&quot;' + p[0] + '&quot;,1]"">+</button></span></div>';
      }).join('') +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">تم</button>');
  };

  App.sunnahToggle = function (k) {
    var r = sunnahFor(A.today());
    r[k] = !r[k];
    A.save(); A.render();
  };

  /* ================= prayer screen ================= */
  App.screens.prayer = function () {
    var pi = A.prayerInfo();
    var st = S().settings;
    var rec = logFor(A.today());
    var rows = '';
    for (var i = 0; i < pi.list.length; i++) {
      var p = pi.list[i];
      var isNext = p.k === pi.next.k;
      var isFard = PKEYS.filter(function (x) { return x[0] === p.k; }).length > 0;
      var done = rec[p.k] === 'done';
      var icon = (p.k === 'fajr' || p.k === 'isha') ? A.IC.moon : A.IC.sun;
      rows += '<div class="prow' + (isNext ? ' next' : '') + (done ? ' prayed' : '') + '">' +
        '<span class="n">' + icon + (isNext ? '<span class="dot"></span>' : '') + p.n + '</span>' +
        '<span class="v">' + (isNext ? '<span class="badge-now">التالية</span>' : '') + A.fmtT(p.h) +
          (isFard ? '<button class="pcheck' + (done ? ' on' : '') + '" data-act="prayerMark" data-arg="[&quot;' + p.k + '&quot;]">✓</button>' : '') +
        '</span></div>';
      /* الضحى نافذة بعد الشروق بربع ساعة، مش وقت الشروق نفسه: بنعرض
         الشروق بتوقيته والضحى بتوقيتها، زي التطبيق بالظبط */
      if (p.k === 'sunrise') {
        var duh = A.duhaWindow ? A.duhaWindow(new Date(), A.timesFor(new Date())) : null;
        if (duh) {
          rows += '<div class="prow">' +
            '<span class="n">' + A.IC.sun + A.t('الضحى') + '</span>' +
            '<span class="v">' + A.fmtT(duh.startH) + '</span></div>';
        }
      }
    }
    var q = A.qiblaDeg();
    var dirs = ['شمال', 'شمال شرقي', 'شرق', 'جنوب شرقي', 'جنوب', 'جنوب غربي', 'غرب', 'شمال غربي'];
    var dir = dirs[Math.round(q / 45) % 8];
    var qt = qadaTotal();
    var sun = sunnahFor(A.today());
    var sunDone = SUNAN.filter(function (x) { return sun[x[0]]; }).length;
    var notifOk = true;
    if (N && N.notificationsEnabled) { try { notifOk = N.notificationsEnabled(); } catch (e) {} }

    document.getElementById('s-prayer').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.esc(A.city().n) + ' · ' + A.dateLabel() + '</div><h1>مواقيت الصلاة</h1></div>' +
      '<div class="round-btn">' + A.IC.chev + '</div></div>' +
      A.prayerHero() +
      '<div class="plist">' + rows + '</div>' +
      '<div class="card" style="padding:12px 16px"><div class="muted" style="font-size:12px;line-height:1.7">' +
        A.t('اضغط على ✓ بجوار الصلاة لتسجيل أدائها اليوم.') +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h3>سنن الرواتب</h3>' +
        '<span class="pill p-low">' + A.arNum(sunDone) + ' من ' + A.arNum(SUNAN.length) + '</span></div>' +
        SUNAN.map(function (x) {
          return '<div class="srow"><span style="display:flex;align-items:center;gap:9px">' +
            '<button class="cb small' + (sun[x[0]] ? ' on' : '') + '" data-act="sunnahToggle" data-arg="[&quot;' + x[0] + '&quot;]">' + A.IC.check + '</button>' +
            x[1] + '<span class="muted" style="font-size:11.5px">(' + x[2] + ')</span></span></div>';
        }).join('') +
        '<div class="hint">' + A.t('«من صلّى اثنتي عشرة ركعة في يوم وليلة بُني له بيت في الجنة» — رواه مسلم.') + '</div></div>' +
      (App.nawafilCard ? App.nawafilCard() : '') +
      (App.fridayCard ? App.fridayCard() : '') +
      '<div class="card"><div class="card-h"><h3>قضاء</h3>' +
        '<span class="pill ' + (qt ? 'p-high' : 'p-low') + '">' + (qt ? A.arNum(qt) + ' متبقية' : 'لا يوجد') + '</span></div>' +
        '<div class="muted" style="font-size:13px;line-height:1.8">' +
        (qt ? 'عليك ' + A.arNum(qt) + ' صلاة فائتة. ابدأ بالفجر ثم اقضِ ما يليه بالترتيب.' : 'لا توجد صلوات فائتة مسجّلة.') + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px" data-act="qadaSheet" data-arg="[]">عدّل صلوات القضاء</button></div>' +
      (function () {
        var f = S().fast || {}, qd = f.qada || 0, td = (f.log || {})[A.today()] || '';
        return '<div class="card" style="cursor:pointer" data-act="go" data-arg="[&quot;fast&quot;]">' +
          '<div class="card-h"><h3>الصيام</h3>' +
          '<span class="pill ' + (td === 'fasted' ? 'p-low' : 'p-mid') + '">' + (td === 'fasted' ? 'صائم اليوم' : 'لم يُسجَّل اليوم') + '</span></div>' +
          '<div class="muted" style="font-size:13px;line-height:1.8">' +
          (qd ? 'عليك ' + A.arNum(qd) + (qd === 1 ? ' يوم' : (qd === 2 ? ' يومان' : ' أيام')) + ' قضاء.' : 'مفيش أيام قضاء مسجّلة.') +
          ' سجّل صيامك وأيام القضاء وأيام الصيام الجاية في مكان واحد.</div>' +
          '<div class="muted" style="font-size:12px;margin-top:6px">اضغط لفتح قسم الصيام</div></div>';
      })() +
      '<div class="card"><div class="card-h"><h3>تقويم الشهر</h3>' +
        '<span class="muted" style="font-size:12px">' + A.esc(monthLabel()) + '</span></div>' +
        monthTable() +
        '<div class="hint">اضغط على أي يوم لعرض جميع مواقيته.</div></div>' +
      '<div class="card"><div class="card-h"><h3>اتجاه القبلة</h3>' +
        '<span class="pill p-low">' + dir + '</span></div>' +
        '<div class="compass" id="compassBox"><div class="dial"></div>' +
          '<div class="tip">شمال</div>' +
          '<div class="needle" id="qneedle"><i style="transform:rotate(' + q.toFixed(1) + 'deg)"></i></div>' +
          '<div class="cen"></div>' +
          '<div class="kaaba" id="qkaaba" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(' + q.toFixed(1) + 'deg) translateY(-52px)"></div>' +
          '<div style="position:absolute;top:50%;right:6px;transform:translateY(-50%);font-size:10.5px;color:var(--muted)">شرق</div>' +
          '<div style="position:absolute;top:50%;left:6px;transform:translateY(-50%);font-size:10.5px;color:var(--muted)">غرب</div>' +
          '<div style="position:absolute;bottom:5px;left:50%;transform:translateX(-50%);font-size:10.5px;color:var(--muted)">جنوب</div></div>' +
        '<div class="qibla-deg">' + A.arNum(Math.round(q)) + ' <span style="font-size:15px;font-weight:700;color:var(--muted)">درجة</span></div>' +
        '<div class="qibla-hint" id="qhint">ضع الهاتف على سطح مستوٍ وحرّكه حتى يشير السهم إلى الكعبة.</div></div>' +
      '<div class="card"><div class="card-h"><h3>الأذان</h3>' +
        '<button class="switch' + (st.adhanOn ? ' on' : '') + '" data-act="toggleAdhan" data-arg="[]"><i></i></button></div>' +
        '<div class="muted" style="font-size:12.5px;line-height:1.8">' +
        (notifOk ? A.t('يعمل الأذان تلقائيًا عند دخول الوقت، حتى إذا كان التطبيق مغلقًا.') : 'الإشعارات غير مفعّلة — اسمح بالإشعارات لتفعيل تنبيه الأذان.') + '</div>' +
        (notifOk ? '' : '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="askNotif" data-arg="[]">اسمح بالتنبيهات</button>') +
        '<div class="rowlink" style="margin-top:6px" data-act="go" data-arg="[&quot;more&quot;]"><span>صوت الأذان وصلوات الأذان والتذكير</span>' + A.IC.chev + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:8px" data-act="stopAdhan" data-arg="[]">إيقاف الأذان إذا كان جاريًا</button></div>' +
      '<div style="height:14px"></div>';

    startCompass();
  };

  function monthLabel() {
    var d = new Date();
    return AR_MONTHS_SAFE(d.getMonth()) + ' ' + A.arNum(d.getFullYear());
  }
  function AR_MONTHS_SAFE(i) {
    return ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][i];
  }

  function monthTable() {
    var now = new Date();
    var days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    var h = '<div style="display:flex;gap:6px;font-size:11px;color:var(--muted);font-weight:700;padding:0 2px 6px">' +
      '<span style="flex:.7">يوم</span><span style="flex:1;text-align:center">فجر</span>' +
      '<span style="flex:1;text-align:center">شروق</span><span style="flex:1;text-align:center">ظهر</span>' +
      '<span style="flex:1;text-align:center">عصر</span><span style="flex:1;text-align:center">مغرب</span>' +
      '<span style="flex:1;text-align:center">عشاء</span></div>';
    for (var d = 1; d <= days; d++) {
      var dt = new Date(now.getFullYear(), now.getMonth(), d);
      var t = A.timesFor(dt);
      var isToday = A.ymd(dt) === A.today();
      h += '<div data-act="daySheet" data-arg="' + App._.esc(JSON.stringify([d])) + '" style="display:flex;gap:6px;font-size:12px;font-weight:700;padding:7px 2px;' +
        'border-top:1px solid var(--line);' + (isToday ? 'background:var(--teal-tint);border-radius:9px;' : '') + '">' +
        '<span style="flex:.7;color:' + (isToday ? 'var(--teal)' : 'inherit') + '">' + A.arNum(d) + '</span>' +
        ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(function (k) {
          return '<span style="flex:1;text-align:center;font-variant-numeric:tabular-nums">' + A.fmtT(t[k]) + '</span>';
        }).join('') + '</div>';
    }
    return h;
  }

  App.daySheet = function (d) {
    var now = new Date();
    var dt = new Date(now.getFullYear(), now.getMonth(), d);
    var t = A.timesFor(dt);
    var rows = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['duha', 'الضحى'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
    var du = A.duhaWindow(dt, t);
    A.openSheet('<h3>' + A.dateLabel(dt) + '</h3>' +
      rows.map(function (r) {
        var v = r[0] === 'duha' ? A.fmtT(du.startH) + ' – ' + A.fmtT(du.endH) : A.fmtT(t[r[0]]);
        return '<div class="srow"><span>' + r[1] + '</span><b>' + v + '</b></div>';
      }).join('') +
      '<div class="hint">الضحى: تبدأ بعد الشروق بربع ساعة وتنتهي قبل الظهر بعشر دقايق.</div>' +
      '<div class="hint">الحساب: ' + window.Prayer.METHODS[S().settings.method].name + ' · العصر على رأي الجمهور</div>' +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">تم</button>');
  };

  /* ---------- actions ---------- */
  App.useGps = function () {
    var st = S().settings;
    /* الويب: نفس الطلب من متصفح الجوال — الإذن بيطلع من المتصفح نفسه، والنتيجة
       بترجع لنفس المسار اللي جسر أندرويد بيرجّع منه (window.nativeLocation)
       علشان الحساب والاسم والرسائل تفضل زي ما هي في النسختين */
    if (!N || !N.requestLocation) {
      if (navigator.geolocation && navigator.geolocation.getCurrentPosition) {
        st.locating = true; st.locState = 'locating';
        A.save(); A.render();
        try {
          navigator.geolocation.getCurrentPosition(function (pos) {
            window.nativeLocation('ok', pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy || 0, 0, 'web');
          }, function (e) {
            var code = e && e.code;
            window.nativeLocation(code === 1 ? 'denied' : code === 3 ? 'timeout' : 'failed', null, null, 0, 0, 'web');
          }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 });
        } catch (e) {
          st.locating = false; st.locState = 'failed'; A.save(); A.render();
          A.toast('تعذّر تحديد الموقع — ' + locFallback(st));
        }
        return;
      }
      A.toast('تحديد الموقع مش مدعوم في المتصفح ده');
      return;
    }
    st.locating = true; st.locState = 'locating';
    A.save(); A.render();
    try { N.requestLocation(); } catch (e) {
      st.locating = false; st.locState = 'failed'; A.save(); A.render(); return;
    }
    /* the phone answers within its own timeout; this is the belt to that braces,
       so a silent bridge still ends with a message and the city underneath */
    if (gpsWatch) clearTimeout(gpsWatch);
    gpsWatch = setTimeout(function () {
      var s2 = S().settings;
      if (!s2.locating) return;
      s2.locating = false; s2.locState = 'timeout';
      A.save(); A.render();
      A.toast('تعذّر تحديد الموقع — ' + locFallback(s2));
    }, 26000);
  };
  App.useCity = function () {
    var st = S().settings;
    st.gps = false; st.locating = false; st.locState = '';
    if (gpsWatch) { clearTimeout(gpsWatch); gpsWatch = null; }
    A.save(); App.syncNative(); A.render();
    A.toast('تمت العودة إلى المدينة المختارة');
  };
  App.setAdhan = function (id) {
    S().settings.adhanSound = id;
    A.save(); App.syncNative(); A.render();
  };
  App.toggleAdhan = function () {
    var st = S().settings;
    st.adhanOn = !st.adhanOn;
    A.save(); App.syncNative(); A.render();
    A.toast(st.adhanOn ? 'الأذان مفعّل' : 'تم إيقاف الأذان');
  };
  App.testAdhan = function (id) {
    if (!N || !N.testAdhan) { A.toast('الأذان متاح على الهاتف فقط'); return; }
    try { N.testAdhan(id); } catch (e) {}
  };
  App.stopAdhan = function () { if (N && N.stopAdhan) { try { N.stopAdhan(); } catch (e) {} } };
  App.askNotif = function () { if (N && N.askNotifications) { try { N.askNotifications(); } catch (e) {} } };

  /* ---------- live compass ---------- */
  var compTimer = null;
  function startCompass() {
    stopCompass();
    if (!N || !N.startCompass) return;
    try { N.startCompass(); } catch (e) { return; }
    compTimer = setInterval(function () {
      if (A.current() !== 'prayer') { stopCompass(); return; }
      var az = 0;
      try { az = N.azimuth(); } catch (e) { return; }
      var q = A.qiblaDeg();
      var rel = (q - az + 360) % 360;
      var nd = document.getElementById('qneedle');
      var kb = document.getElementById('qkaaba');
      var hint = document.getElementById('qhint');
      if (nd) nd.innerHTML = '<i style="transform:rotate(' + rel.toFixed(1) + 'deg)"></i>';
      if (kb) kb.style.transform = 'translate(-50%,-50%) rotate(' + rel.toFixed(1) + 'deg) translateY(-52px)';
      if (hint) {
        var off = Math.abs(((rel + 180) % 360) - 180);
        hint.textContent = off < 6 ? 'مضبوط ✓ — أنت في اتجاه القبلة' : 'حرّك الهاتف يمينًا أو يسارًا حتى يشير السهم إلى أعلى (' + A.arNum(Math.round(off)) + '° بعيد)';
      }
    }, 140);
  }
  function stopCompass() {
    if (compTimer) { clearInterval(compTimer); compTimer = null; }
    if (N && N.stopCompass) { try { N.stopCompass(); } catch (e) {} }
  }

  /* ================= المفكرة: ملاحظات نصية + تسجيلات ================= */
  var recTimer = null, recStart = 0, recording = false;

  App.screens.notes = function () {
    var s = S();
    if (!s.notes) s.notes = [];
    var list = '';
    for (var i = 0; i < s.notes.length; i++) {
      var n = s.notes[i];
      var isVoice = !!(n.path || n.rec);
      list += '<div class="card" style="padding:12px 16px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
        (isVoice
          ? '<button class="pb-play" data-act="notePlay" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.IC.play + '</button>'
          : '<div class="snum" style="background:var(--gold-tint);color:#C99A34">' + A.IC.note + '</div>') +
        '<div style="flex:1;min-width:0" data-act="noteOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
          '<div style="font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + A.esc(n.t || (isVoice ? 'تسجيل' : 'ملاحظة')) + '</div>' +
          '<div class="muted" style="font-size:12px">' + A.esc(n.date) + (isVoice ? ' · ' + A.arNum(n.dur || 0) + ' ثانية' : '') + '</div>' +
        '</div>' +
        '<button class="btn-line mini" data-act="noteDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button></div>' +
        (n.body ? '<div class="muted" style="font-size:13px;line-height:1.8;margin-top:8px;max-height:56px;overflow:hidden">' + A.esc(n.body) + '</div>' : '') +
        '</div>';
    }
    if (!list) list = App.ui.card(App.ui.empty('لا توجد ملاحظات بعد.', 'اضغط + لإضافة ملاحظة، أو اضغط الزر الأحمر للتسجيل الصوتي.', 'ملاحظة جديدة', 'App.noteNew()'));

    document.getElementById('s-notes').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(s.notes.length) + ' ملاحظة · على جهازك فقط</div><h1>المفكرة</h1></div>' +
      '<div class="round-btn">' + A.IC.mic + '</div></div>' +
      '<div class="card" style="text-align:center;padding:18px 16px">' +
        '<button class="rec-btn' + ((recording || App.webRecActive) ? ' on' : '') + '" data-act="noteToggle" data-arg="[]">' +
          '<span class="rec-dot"></span>' + ((recording || App.webRecActive) ? 'إيقاف' : 'سجّل بصوتك') + '</button>' +
        '<div class="muted" style="font-size:12.5px;margin-top:10px" id="recState">' +
          ((recording || App.webRecActive) ? 'جارٍ التسجيل… اضغط «إيقاف» عند الانتهاء' : 'يُحفظ التسجيل على جهازك ولا يُرسل إلى أي جهة') + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:12px" data-act="noteNew" data-arg="[]">اكتب ملاحظة نصية</button>' +
      '</div>' + list + '<div style="height:14px"></div>';
  };

  App.noteNew = function () {
    A.openSheet('<h3>ملاحظة جديدة</h3>' +
      '<input type="text" id="nTitle" placeholder="العنوان…">' +
      '<textarea id="nBody" placeholder="اكتب ملاحظتك…" style="width:100%;height:130px;border:1px solid var(--line);' +
      'border-radius:14px;padding:12px;font-family:inherit;font-size:15px;background:var(--field);color:var(--ink);margin-bottom:10px"></textarea>' +
      '<button class="go" data-act="saveNote" data-arg="[]">حفظ</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
    setTimeout(function () { var el = document.getElementById('nTitle'); if (el) el.focus(); }, 60);
  };

  App.saveNote = function () {
    var t = (document.getElementById('nTitle').value || '').trim();
    var b = (document.getElementById('nBody').value || '').trim();
    if (!t && !b) { A.toast('أدخل نصًا أولًا'); return; }
    S().notes.unshift({ id: A.id(), t: t || 'ملاحظة', body: b, date: A.dateLabel() + ' · ' + A.fmtClock(padNow()) });
    A.save(); A.closeSheet(); A.render(); A.toast('حُفظت');
  };
  function padNow() {
    var d = new Date();
    return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  }

  App.noteOpen = function (i) {
    var n = S().notes[i]; if (!n) return;
    if (n.path) { App.notePlay(i); return; }
    A.openSheet('<h3>' + A.esc(n.t || 'ملاحظة') + '</h3>' +
      '<textarea id="nEdit" style="width:100%;height:180px;border:1px solid var(--line);border-radius:14px;padding:12px;' +
      'font-family:inherit;font-size:15px;background:var(--field);color:var(--ink);margin-bottom:10px">' + A.esc(n.body || '') + '</textarea>' +
      '<input type="text" id="nEditT" value="' + A.esc(n.t || '') + '" placeholder="العنوان">' +
      '<button class="go" data-act="saveNoteEdit" data-arg="' + App._.esc(JSON.stringify([i])) + '">حفظ التعديل</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };

  App.saveNoteEdit = function (i) {
    var n = S().notes[i]; if (!n) return;
    n.t = (document.getElementById('nEditT').value || '').trim() || 'ملاحظة';
    n.body = (document.getElementById('nEdit').value || '').trim();
    A.save(); A.closeSheet(); A.render(); A.toast('تم التعديل');
  };

  App.noteToggle = function () {
    /* على الويب مفيش جسر أندرويد: التسجيل بيمشي بـMediaRecorder */
    if (!N) {
      if (App.webAudio && App.webAudio.supported()) { App.noteToggleWeb(); return; }
      A.errToast('perm');
      return;
    }
    if (!recording) {
      var ok = true;
      try { ok = N.hasMicPermission(); } catch (e) { ok = false; }
      if (!ok) { try { N.askMic(); } catch (e) {} A.toast('اسمح باستخدام الميكروفون أولًا'); return; }
      var path = '';
      try { path = N.startRecording(); } catch (e) {}
      if (!path) { A.toast('تعذّر بدء التسجيل'); return; }
      recording = true; recStart = Date.now();
      A.render();
      recTimer = setInterval(function () {
        var el = document.getElementById('recState');
        if (el) el.textContent = 'جارٍ التسجيل… ' + A.arNum(Math.floor((Date.now() - recStart) / 1000)) + ' ثانية';
      }, 500);
    } else {
      var path2 = '';
      try { path2 = N.stopRecording(); } catch (e) {}
      recording = false;
      if (recTimer) { clearInterval(recTimer); recTimer = null; }
      var dur = Math.max(1, Math.round((Date.now() - recStart) / 1000));
      if (path2) {
        S().notes.unshift({ id: A.id(), path: path2, dur: dur, date: A.dateLabel() + ' · ' + A.fmtClock(padNow()), t: 'تسجيل صوتي' });
        A.save();
        A.toast('حُفظ التسجيل');
      } else {
        A.toast('التسجيل فشل — حاول مجددًا');
      }
      A.render();
    }
  };

  /* leaving the screen must not leave the recorder running in the background:
     the note is finished and kept, the same as if he had pressed stop */
  App.recordingStop = function () {
    if (!recording) return;
    try { App.noteToggle(); } catch (e) {}
  };

  App.notePlay = function (i) {
    var n = S().notes[i];
    if (!n) return;
    if (n.rec && App.webAudio) {
      App.webAudio.play(n.rec).then(function (ok) { if (!ok) A.toast('التسجيل مش موجود على الجهاز'); });
      return;
    }
    if (!N || !N.playNote) { A.toast('التشغيل متاح على الهاتف'); return; }
    try { N.playNote(n.path); } catch (e) {}
  };
  App.noteDelete = function (i) {
    var s = S(), n = s.notes[i]; if (!n) return;
    if (n.path && N && N.deleteNote) { try { N.deleteNote(n.path); } catch (e) {} }
    s.notes.splice(i, 1);
    A.save(); A.render(); A.toast('حُذفت');
  };

  /* boot: push settings to native once + ask for notifications once */
  setTimeout(function () {
    App.syncNative();
    var st = S();
    if (N && N.notificationsEnabled) {
      var ok = true;
      try { ok = N.notificationsEnabled(); } catch (e) {}
      if (!ok && !st._askedNotif) {
        st._askedNotif = true; A.save();
        try { N.askNotifications(); } catch (e) {}
      }
    }
  }, 900);
})();
