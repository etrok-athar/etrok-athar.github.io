/* Khaled Yousry — الصيام والقضاء: تسجيل من غير استبدال صامت، تقويم شهري
   بنقاط ملوّنة، وتقرير رصيد. الأعداد كلها من إدخال المستخدم — مفيش عدد
   أيام واجبة بيفترضه الموقع. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var STATE = {
    fasted: { lbl: 'صمت تطوّعًا', short: 'تطوّع', color: 'var(--teal)' },
    qada: { lbl: 'صمت قضاءً', short: 'قضاء', color: '#C9A227' },
    broke: { lbl: 'أفطرت', short: 'أفطرت', color: '#9AA0A6' }
  };

  function st() {
    var s = S();
    if (!s.fast || typeof s.fast !== 'object') s.fast = {};
    var f = s.fast;
    if (!f.log || typeof f.log !== 'object') f.log = {};
    if (typeof f.qada !== 'number') f.qada = 0;
    return f;
  }
  function count(kind) {
    var f = st(), n = 0;
    for (var k in f.log) if (f.log[k] === kind) n++;
    return n;
  }
  function countMonth(kind, d0) {
    var f = st(), n = 0;
    for (var k in f.log) {
      if (f.log[k] !== kind) continue;
      var dt = new Date(k + 'T12:00:00');
      if (dt.getFullYear() === d0.getFullYear() && dt.getMonth() === d0.getMonth()) n++;
    }
    return n;
  }
  function lastLog() {
    var f = st(), best = '';
    for (var k in f.log) if (k > best) best = k;
    return best ? { d: best, v: f.log[best] } : null;
  }
  var monthShift = 0;

  function monthTitle(d) {
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return T(months[d.getMonth()]) + ' ' + A.arNum(d.getFullYear());
  }

  function calendarHTML() {
    var f = st();
    var base = new Date();
    var d0 = new Date(base.getFullYear(), base.getMonth() + monthShift, 1);
    var first = d0.getDay();                    /* 0 = الأحد */
    var days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    var todayKey = A.today();
    var h = '<div class="card"><div class="card-h" style="align-items:center">' +
      '<button class="mini-ic" data-act="fastMonth" data-arg="[-1]" aria-label="' + T('الشهر السابق') + '">‹</button>' +
      '<h3 style="font-size:15px">' + esc(monthTitle(d0)) + '</h3>' +
      '<button class="mini-ic" data-act="fastMonth" data-arg="[1]" aria-label="' + T('الشهر التالي') + '">›</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:10.5px;color:var(--muted2);font-weight:700;margin-bottom:4px">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<div>' + T(A.dayLetter(i)) + '</div>'; }).join('') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">';
    for (var e = 0; e < first; e++) h += '<div></div>';
    for (var day = 1; day <= days; day++) {
      var dt = new Date(d0.getFullYear(), d0.getMonth(), day);
      var k = A.ymd(dt);
      var v = f.log[k] || '';
      var col = v ? STATE[v].color : 'transparent';
      var isToday = k === todayKey;
      h += '<button data-act="fastDay" data-arg="' + App._.esc(JSON.stringify([k])) + '" ' +
        'style="position:relative;aspect-ratio:1;border-radius:10px;border:1px solid ' + (isToday ? 'var(--teal)' : 'var(--line)') + ';background:var(--card);font-family:inherit;font-size:12px;font-weight:700;color:var(--ink);display:flex;align-items:center;justify-content:center;padding:0">' +
        A.arNum(day) +
        '<span style="position:absolute;bottom:3px;left:50%;transform:translateX(-50%);width:5px;height:5px;border-radius:50%;background:' + col + '"></span></button>';
    }
    h += '</div>' +
      '<div class="muted" style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;margin-top:8px">' +
        '<span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + STATE.fasted.color + ';margin-left:4px"></i>' + T('تطوّع') + '</span>' +
        '<span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + STATE.qada.color + ';margin-left:4px"></i>' + T('قضاء') + '</span>' +
        '<span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + STATE.broke.color + ';margin-left:4px"></i>' + T('أفطرت') + '</span>' +
      '</div></div>';
    return h;
  }

  App.screens.fast = function () {
    var f = st(), t = A.today(), td = f.log[t] || '';
    var qLeft = Math.max(0, (f.qada || 0) - count('qada'));
    var up = upcoming();
    var last = lastLog();
    var thisMonth = new Date();

    var upHTML = '';
    for (var j = 0; j < up.length; j++) {
      var u = up[j];
      upHTML += '<div class="srow"><span>' + A.dateLabel(u.dt) +
        '<span class="muted" style="font-size:11.5px;display:block">' + A.hijriLabel(u.dt) + '</span></span>' +
        '<span style="display:flex;gap:5px;flex-wrap:wrap">' +
        u.tags.map(function (x) { return '<span class="pill p-low" style="font-size:10.5px">' + esc(x) + '</span>'; }).join('') +
        '</span></div>';
    }
    if (!upHTML) upHTML = '<div class="empty">' + T('مفيش أيام قريبة.') + '</div>';

    var h = '<div class="hdr"><div><div class="sub">' + A.hijriLabel(new Date()) + ' · ' + A.dateLabel() + '</div><h1>' + T('الصيام والقضاء') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.moon + '</div></div>';

    h += '<div class="card"><div class="card-h"><h3>' + T('اليوم') + '</h3>' +
      '<span class="pill ' + (td === 'fasted' ? 'p-low' : (td === 'broke' ? 'p-high' : 'p-mid')) + '">' +
      (td ? T(STATE[td].lbl) : T('لم يُسجَّل')) + '</span></div>' +
      '<div style="display:flex;gap:7px">' +
        ['fasted', 'qada', 'broke'].map(function (k) {
          return '<button class="' + (td === k ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:12.5px" data-act="fastPick" data-arg="' + App._.esc(JSON.stringify([t, k])) + '">' + T(STATE[k].lbl) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-top:8px">' + T('أي يوم بتختاره بيفتح لك حالته الحالية الأول قبل ما تغيّرها.') + '</div></div>';

    h += calendarHTML();

    /* تقرير الرصيد */
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('رصيد القضاء') + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(qLeft) + ' ' + T('متبقي') + '</span></div>' +
      '<div class="srow"><span>' + T('أيام القضاء المُدخلة') + '</span><b>' + A.arNum(f.qada || 0) + '</b></div>' +
      '<div class="srow"><span>' + T('مسجّلة قضاءً') + '</span><b>' + A.arNum(count('qada')) + '</b></div>' +
      '<div class="srow"><span>' + T('المتبقي') + '</span><b style="color:var(--teal)">' + A.arNum(qLeft) + '</b></div>' +
      '<div class="srow"><span>' + T('صمت تطوّعًا (الإجمالي)') + '</span><b>' + A.arNum(count('fasted')) + '</b></div>' +
      '<div class="srow"><span>' + T('صمت تطوّعًا (هذا الشهر)') + '</span><b>' + A.arNum(countMonth('fasted', thisMonth)) + '</b></div>' +
      '<div class="srow"><span>' + T('أفطرت') + '</span><b>' + A.arNum(count('broke')) + '</b></div>' +
      '<div class="srow"><span>' + T('آخر تسجيل') + '</span><b>' + (last ? A.dateLabel(new Date(last.d + 'T12:00:00')) + ' · ' + T(STATE[last.v].short) : '—') + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
        '<button class="btn-line" style="flex:1" data-act="fastQada" data-arg="[-1]">− ' + T('يوم') + '</button>' +
        '<button class="btn-teal" style="flex:1.4" data-act="fastQada" data-arg="[1]">+ ' + T('يوم') + '</button>' +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.8;margin-top:10px">' + T('العدّاد بيتعدّل بإيدك؛ الموقع مش بيفترض عدد أيام عليك.') + '</div></div>';

    h += '<div class="card"><div class="card-h"><h3>' + T('أيام الصيام القادمة') + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(up.length) + '</span></div>' + upHTML +
      '<div class="hint">' + T('التاريخ الهجري من تقويم أم القرى في جهازك عند توفره، وإلا من الحساب الجدولي؛ وقد يختلف يومًا عن رؤية الهلال.') + '</div></div>' +
      '<div style="height:14px"></div>';

    document.getElementById('s-fast').innerHTML = h;
  };

  /* الأيام القادمة ذات الفضل */
  function upcoming() {
    var out = [], now = new Date();
    for (var i = 0; i < 75 && out.length < 6; i++) {
      var dt = A.addDays(now, i), h = A.hijri(dt);
      if (h.m === 9) continue;
      var tags = [], wd = dt.getDay();
      if (wd === 1) tags.push('الاثنين');
      if (wd === 4) tags.push('الخميس');
      if (h.d >= 13 && h.d <= 15) tags.push('الأيام البيض');
      if (h.m === 12 && h.d === 9) tags.push('يوم عرفة');
      if (h.m === 1 && h.d === 10) tags.push('عاشوراء');
      if (h.m === 10 && h.d >= 2 && h.d <= 7) tags.push('ست من شوال');
      if (!tags.length) continue;
      out.push({ dt: dt, h: h, tags: tags });
    }
    return out;
  }

  /* ---------- الأفعال ---------- */
  function daySheet(k) {
    var f = st(), v = f.log[k] || '';
    var dt = new Date(k + 'T12:00:00');
    A.openSheet('<h3>' + A.dateLabel(dt) + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + A.hijriLabel(dt) + '</div>' +
      '<div style="font-size:13.5px;margin-bottom:10px">' + T('مسجّل حاليًا:') + ' <b>' + (v ? T(STATE[v].lbl) : T('لا شيء')) + '</b></div>' +
      ['fasted', 'qada', 'broke'].map(function (x) {
        return '<button class="' + (v === x ? 'btn-teal' : 'btn-line') + '" style="width:100%;margin-bottom:8px" data-act="fastPick" data-arg="' + App._.esc(JSON.stringify([k, x])) + '">' + T(STATE[x].lbl) + '</button>';
      }).join('') +
      (v ? '<button class="btn-line" style="width:100%;color:#C4574A" data-act="fastPick" data-arg="' + App._.esc(JSON.stringify([k, ''])) + '">' + T('امسح التسجيل') + '</button>' : '') +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet">' + T('تمام') + '</button>');
  }
  App.action('fastDay', function (arg) { daySheet(String(App._.arg1(arg) || '')); });

  App.action('fastPick', function (arg) {
    var a = JSON.parse(arg || '[]');
    var k = String(a[0]), v = String(a[1] || '');
    var f = st();
    if (!k) return;
    if (v) f.log[k] = v; else delete f.log[k];
    A.save(); A.closeSheet(); A.render();
    A.toast(v ? TF('اتسجّل: {x}', { x: T(STATE[v].lbl) }) : T('اتمسح التسجيل'));
  });

  App.action('fastMonth', function (arg) {
    monthShift += (+App._.arg1(arg) || 0);
    if (monthShift > 6) monthShift = 6;
    if (monthShift < -24) monthShift = -24;
    A.render();
  });

  App.fastQada = function (n) {
    var f = st();
    f.qada = Math.max(0, (f.qada || 0) + n);
    A.save(); A.render();
  };
})();
