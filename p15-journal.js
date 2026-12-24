/* Khaled Yousry — دفتر اليوميات + التاريخ الهجري + حلقات الشهر
   ملف مستقل بيضيف الشاشات الجديدة بنفس التصميم، من غير ما يغيّر أي شاشة قديمة. */
(function () {
  'use strict';
  var A = App._;
  if (!A || !window.App || !App.screens) return;

  /* ---------- التاريخ الهجري (تقويم جدولي، نفس الحساب في كل التطبيق) ---------- */
  var HMONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
                 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  /* إزاحة يدوية بالأيام: بلد المستخدم ممكن يكون متقدم أو متأخر يوم عن التقويم
     الرسمي، فبيظبّطها بنفسه من الإعدادات (طلب خالد، ديس ٢٠٢٦) */
  function hijriShift() {
    var n = parseInt((A.state().settings || {}).hijriShift, 10);
    if (isNaN(n)) n = 0;
    return Math.max(-30, Math.min(30, n));
  }
  A.hijriShift = hijriShift;

  /* ---------- أم القرى من الجدول الرسمي ----------
     نفس الجدول اللي تاسك التطبيق بيستخدمه (data/hijri-uaq.js: أول يوم في كل شهر
     هجري كرقم يوم يولياني، ١٤٤٠هـ–١٥٠٠هـ). ده اللي بيضمن إن الويب والتطبيق
     يطلعوا نفس التاريخ بالحرف. */
  function jdnOf(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) -
           Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function fromTable(d) {
    var T = window.HIJRI_UAQ;
    if (!T || !T.m || !T.m.length) return null;
    var jdn = jdnOf(d.getFullYear(), d.getMonth() + 1, d.getDate());
    var M = T.m, lo = 0, hi = M.length - 1;
    if (jdn < M[0] || jdn > M[hi] + 30) return null;   /* برّه الجدول */
    while (lo < hi) {                                   /* آخر شهر بدايته ≤ اليوم */
      var mid = (lo + hi + 1) >> 1;
      if (M[mid] <= jdn) lo = mid; else hi = mid - 1;
    }
    var months = lo, day = jdn - M[lo] + 1;
    if (day < 1 || day > 30) return null;
    var y = T.y0 + Math.floor(months / 12), m = months % 12 + 1;
    return { d: day, m: m, y: y };
  }

  /* أم القرى من المتصفح نفسه: Intl بيدعم تقويم أم القرى (نفس تقويم السعودية
     اللي التطبيق بياخده من أندرويد). الحساب الجدولي القديم كان بيفرّق يوم
     كامل عن أم القرى، فبقى احتياطي فقط لو المتصفح مش داعمه. */
  function umalqura(d) {
    try {
      if (!window.Intl || !Intl.DateTimeFormat) return null;
      /* ظهر اليوم بالتوقيت المحلي، مثبت على الظهر UTC عشان التحويل ما يتحركش */
      var anchor = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12));
      var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
        { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
      var parts = f.formatToParts(anchor), o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      var hd = parseInt(o.day, 10), hm = parseInt(o.month, 10), hy = parseInt(o.year, 10);
      if (hd > 0 && hm >= 1 && hm <= 12 && hy > 1000) return { d: hd, m: hm, y: hy };
    } catch (e) {}
    return null;
  }

  function hijri(date) {
    var d = date || new Date();
    var sh = hijriShift();
    if (sh) d = new Date(d.getTime() + sh * 86400000);
    /* أم القرى من أندرويد نفسه لو موجود؛ بعدها أم القرى من المتصفح؛ والحساب
       الجدولي بديل أخير */
    try {
      if (window.Android && window.Android.hijriOf) {
        var j = window.Android.hijriOf(d.getTime());
        if (j) {
          var o = JSON.parse(j);
          if (o && o.d && o.m && o.y) return { d: o.d, m: o.m, y: o.y };
        }
      }
    } catch (e) {}
    var t = fromTable(d);
    if (t) return t;
    var u = umalqura(d);
    if (u) return u;
    var day = d.getDate(), m = d.getMonth() + 1, y = d.getFullYear();
    var jd = Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4) +
             Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12) -
             Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4) + day - 32075;
    var l = jd - 1948440 + 10632;
    var n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var hm = Math.floor((24 * l) / 709);
    var hd = l - Math.floor((709 * hm) / 24);
    var hy = 30 * n + j - 30;
    return { d: hd, m: hm, y: hy };
  }
  A.hijri = hijri;
  /* أسماء الشهور الهجرية بلغة الواجهة — الترتيب واحد، الأسماء بس بتتغير */
  var HM_I18N = {
    en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhira',
         'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijja'],
    tr: ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir',
         'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'],
    it: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhira',
         'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijja'],
    es: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhira',
         'Rayab', 'Shaabán', 'Ramadán', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijja']
  };
  A.hijriLabel = function (date) {
    var h = hijri(date);
    var L = A.lang ? A.lang() : 'ar';
    if (L === 'ar') return A.arNum(h.d) + ' ' + HMONTHS[h.m - 1] + ' ' + A.arNum(h.y) + 'هـ';
    var names = HM_I18N[L] || HM_I18N.en;
    var suffix = (L === 'tr') ? '' : ' AH';
    return h.d + ' ' + names[h.m - 1] + ' ' + h.y + suffix;
  };

  /* ---------- الرئيسية: التاريخ الميلادي والهجري مع بعض ---------- */
  var homeBase = App.screens.home;
  App.screens.home = function () {
    homeBase();
    var el = document.getElementById('s-home');
    if (!el) return;
    var sub = el.querySelector('.hdr .sub');
    if (sub) sub.textContent = A.dateLabel() + ' · ' + A.hijriLabel(new Date());
    /* بطاقة دفتر اليوميات جوه نفس شبكة الأيقونات */
    var tiles = el.querySelector('.tiles');
    if (tiles && !tiles.querySelector('[data-journal]')) {
      var btn = document.createElement('button');
      btn.className = 'tile';
      btn.setAttribute('data-journal', '1');
      btn.setAttribute('data-act', 'go');
      btn.setAttribute('data-arg', '["journal"]');
      btn.innerHTML = '<span class="ic tint-gold">' + (A.IC.icJournal || A.IC.note || '') + '</span>' +
        '<span class="t">دفتر اليوميات</span><span class="s">' + A.hijriLabel(new Date()) + '</span>';
      tiles.appendChild(btn);
    }
  };

  /* ---------- دفتر اليوميات ---------- */
  var day = A.today(), jSearch = '';

  function jStore() {
    var s = A.state();
    if (!s.journal) s.journal = {};
    return s.journal;
  }
  function jDate(dstr) { return new Date(dstr + 'T12:00:00'); }
  function jLabel(dstr) {
    var d = jDate(dstr);
    return A.dateLabel(d) + ' · ' + A.hijriLabel(d);
  }
  function shift(dstr, n) {
    var d = jDate(dstr); d.setDate(d.getDate() + n);
    return A.ymd(d);
  }

  App.screens.journal = function () {
    var el = document.getElementById('s-journal');
    if (!el) return;
    var st = jStore();
    var entry = st[day] || { html: '', text: '' };
    if (!entry.tags) entry.tags = [];
    var s = A.state();
    var doneToday = (s.tasks || []).filter(function (t) { return t.done && t.doneDate === day; });
    var isToday = day === A.today();

    var hits = '';
    if (jSearch.trim()) {
      var q = jSearch.trim();
      hits = Object.keys(st).filter(function (k) { return (st[k].text || '').indexOf(q) >= 0; })
        .sort().reverse().slice(0, 30).map(function (k) {
          return '<div class="card" style="padding:10px 14px" data-act="journalGo" data-arg="[&quot;' + k + '&quot;]">' +
            '<div style="font-size:13px;font-weight:800">' + A.esc(jLabel(k)) + '</div>' +
            '<div class="muted" style="font-size:12.5px;margin-top:4px">' + A.esc((st[k].text || '').slice(0, 90)) + '</div></div>';
        }).join('');
      if (!hits) hits = App.ui.card(App.ui.empty('لا توجد أيام فيها هذا النص.', 'جرّب كلمة تانية أو امسح البحث.', 'مسح البحث', "App.journalSearch('')"));
    }

    var anyEntry = Object.keys(st).length > 0;
    var emptyHint = anyEntry ? '' : App.ui.card(App.ui.empty('دفتر اليوميات فاضي.', 'اكتب أول سطر في يومك — بسيط ومش لازم يكون كامل.', 'ابدأ الكتابة', "document.getElementById('jText')&&document.getElementById('jText').focus()"));
    el.innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.esc(jLabel(day)) + '</div><h1>دفتر اليوميات</h1></div>' +
      '<div class="round-btn">' + A.IC.check + '</div></div>' +
      emptyHint +
      '<div style="display:flex;gap:8px;padding:0 18px 8px">' +
        '<button class="btn-line" style="flex:1" data-act="journalStep" data-arg="[-1]">اليوم السابق</button>' +
        '<button class="btn-line" style="flex:1" data-act="journalToday" data-arg="[]">اليوم</button>' +
        '<button class="btn-line" style="flex:1" data-act="journalStep" data-arg="[1]">اليوم التالي</button>' +
      '</div>' +
      '<div style="padding:0 18px 8px"><input class="search" placeholder="ابحث في اليوميات…" value="' + A.esc(jSearch) + '" oninput="App.journalSearch(this.value)"></div>' +
      (jSearch.trim() ? hits :
        '<div class="card" style="padding:14px">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:8px">' + (isToday ? 'اكتب عن يومك' : 'هذا اليوم') + '</div>' +
          moodRow(entry) + tagsRow(entry) +
          '<div id="jEd" class="nedit" contenteditable="true" oninput="App.journalTouch()" style="min-height:180px">' + App.clean(entry.html || '') + '</div>' +
          '<div class="muted" style="font-size:11.5px;margin-top:6px">يُحفظ تلقائيًا.</div>' +
        '</div>' +
        '<div class="card"><div class="card-h"><h3>مهام اليوم اللي خلصتها</h3>' +
          '<span class="muted" style="font-size:12px">' + A.arNum(doneToday.length) + '</span></div>' +
          (doneToday.length
            ? doneToday.map(function (t) {
                return '<div class="srow"><span style="display:flex;align-items:center;gap:8px">' +
                  '<span style="color:var(--teal);font-weight:800">✓</span>' + A.esc(t.t) + '</span>' +
                  '<span class="muted" style="font-size:12px">' + (A.fmtClock(t.time) || '') + '</span></div>';
              }).join('')
            : '<div class="muted" style="font-size:13px;padding:6px 0">لا توجد مهام مكتملة في هذا اليوم.</div>') +
        '</div>') +
      '<div style="height:14px"></div>';
  };

  App.journalGo = function (d) { day = d; jSearch = ''; App.screens.journal(); };
  App.journalStep = function (n) { App.journalSave(); day = shift(day, n); App.screens.journal(); };
  App.journalToday = function () { App.journalSave(); day = A.today(); App.screens.journal(); };
  App.journalSearch = function (v) {
    jSearch = v;
    var el = document.getElementById('s-journal');
    var old = el && el.querySelector('.search');
    var pos = old ? (old.selectionStart || 0) : 0;
    App.screens.journal();
    var inp = el && el.querySelector('.search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {} }
  };

  var jT = null;
  App.journalTouch = function () {
    if (jT) clearTimeout(jT);
    jT = setTimeout(function () { App.journalSave(); }, 700);
  };
  /* مزاج اليوم: اختيار واحد، بيتخزن مع الصفحة */
  var MOODS = [['sad', 'متعَب'], ['ok', 'عادي'], ['good', 'كويس'], ['great', 'ممتاز']];
  function moodRow(entry) {
    return '<div class="chips" style="margin-bottom:8px">' +
      MOODS.map(function (m) {
        return '<button class="chip' + (entry.mood === m[0] ? ' on' : '') + '" data-act="journalMood" data-arg="' + App._.esc(JSON.stringify([m[0]])) + '">' + m[1] + '</button>';
      }).join('') + '</div>';
  }
  function tagsRow(entry) {
    return '<input id="jTags" class="search" style="margin-bottom:8px" placeholder="وسوم اليوم، بفاصلة" value="' +
      A.esc((entry.tags || []).join('، ')) + '" onchange="App.journalTags(this.value)">';
  }
  App.journalMood = function (m) {
    var st = jStore();
    if (!st[day]) st[day] = { html: '', text: '', tags: [] };
    st[day].mood = (st[day].mood === m) ? '' : m;
    A.save(); A.render();   /* رسم الصفحة من جديد: التعليم على الزر جاي من الحالة */
  };
  App.journalTags = function (v) {
    var st = jStore();
    if (!st[day]) st[day] = { html: '', text: '', tags: [] };
    st[day].tags = String(v || '').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 10);
    A.save(); A.toast('حُفظت الوسوم');
  };
  /* عرض المزاج والوسوم في ملخص اليوم */
  App.journalMeta = function (dstr) {
    var e = jStore()[dstr] || {};
    var m = '';
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i][0] === e.mood) m = MOODS[i][1];
    return { mood: m, tags: e.tags || [] };
  };

  App.journalSave = function () {
    var el = document.getElementById('jEd');
    if (!el) return;
    var st = jStore();
    var html = App.clean(el.innerHTML);
    var text = String(html).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text && !st[day]) return;
    /* نحافظ على المزاج والوسوم اللي اتكتبوا قبل النص */
    var prev = st[day] || {};
    st[day] = { html: html, text: text, mood: prev.mood || '', tags: prev.tags || [] };
    A.save();
  };

  /* ---------- حلقات إنجاز الشهر في شاشة المهام ---------- */
  var tasksBase = App.screens.tasks;
  App.screens.tasks = function () {
    tasksBase();
    var el = document.getElementById('s-tasks');
    if (!el || el.querySelector('#monthRings')) return;
    var s = A.state(), hist = s.taskHistory || {};
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
    var start = first.getDay();
    var maxN = 1;
    for (var k = 0; k < days; k++) {
      var kk = A.ymd(new Date(y, m, k + 1));
      if ((hist[kk] || 0) > maxN) maxN = hist[kk] || 0;
    }
    var cells = '';
    for (var b = 0; b < start; b++) cells += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var key = A.ymd(new Date(y, m, d));
      var n = hist[key] || 0;
      var pct = Math.min(1, n / maxN);
      var isToday = key === A.today();
      var ring = '<div style="position:relative;width:34px;height:34px;margin:0 auto">' +
        '<svg viewBox="0 0 36 36" width="34" height="34"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="3"/>' +
        (n ? '<circle cx="18" cy="18" r="15" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linecap="round" stroke-dasharray="' +
          (94.2 * pct).toFixed(1) + ' 94.2" transform="rotate(-90 18 18)"/>' : '') + '</svg>' +
        '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;' +
        (isToday ? 'color:var(--teal)' : 'color:var(--ink2)') + '">' + A.arNum(d) + '</span></div>';
      cells += '<div>' + ring + '</div>';
    }
    var card = document.createElement('div');
    card.id = 'monthRings';
    card.className = 'card';
    card.style.margin = '0 18px 10px';
    card.innerHTML = '<div class="card-h"><h3>إنجاز الشهر</h3>' +
      '<span class="muted" style="font-size:12px">' + A.arNum(maxN) + ' في أفضل يوم</span></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center">' +
      [0,1,2,3,4,5,6].map(function (wi) { var w = A.dayLetter(wi);
        return '<div class="muted" style="font-size:10.5px;font-weight:700">' + w + '</div>';
      }).join('') + cells + '</div>';
    var anchor = el.querySelector('.card');
    if (anchor && anchor.nextSibling) el.insertBefore(card, anchor.nextSibling);
    else el.appendChild(card);
  };
})();
