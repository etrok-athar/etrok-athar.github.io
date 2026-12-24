/* حقول التاريخ والوقت بالعربي — أرقام هندية وتنسيق يوم/شهر/سنة
   ------------------------------------------------------------------
   حقول المتصفح الأصلية (<input type=date>) بتظهر بشكل المتصفح: mm/dd/yyyy
   وأرقام لاتينية. هنا بنسيب الحقل الأصلي مخفي وشغّال زي ما هو (كل منطق
   الحفظ بيفضل كما هو)، وبنحط مكانه زرار عربي بيفتح بيكر فوق الشيت
   (مش بداله — الشيت اللي تحته بيفضل مفتوح زي ما هو):
   • تاريخ: شهر كامل بالأرقام العربية + اختصارات (اليوم/غدًا/بعد أسبوع/مسح)
   • وقت: ساعات ١٢ ودايرقايق + ص/م
   والاختيار بيحطّ القيمة في الحقل الأصلي ويطلق change، فمفيش منطق مكرر. */
(function () {
  'use strict';
  var A = App._;
  function T(s) { return A.t ? A.t(s) : s; }
  function esc(s) { return A.esc(s); }
  function an(n) {
    var d = '٠١٢٣٤٥٦٧٨٩';
    return String(n == null ? '' : n).replace(/[0-9]/g, function (c) { return d[+c]; });
  }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* ---------- أوقات عربية في كل الشاشات ---------- */
  var clockBase = A.fmtClock;
  A.fmtClock = function (str) { var out = clockBase(str); return out ? an(out) : out; };

  function arDate(ymd) {
    if (!ymd || ymd.length < 10) return T('اختَر تاريخ');
    var y = ymd.slice(0, 4), m = +ymd.slice(5, 7), d = +ymd.slice(8, 10);
    return an(d) + ' ' + MONTHS[m - 1] + ' ' + an(y);
  }
  function arTime(v) {
    var m = String(v || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return T('اختَر وقت');
    var hh = +m[1], mm = m[2];
    var ap = hh < 12 ? 'ص' : 'م';
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return an(h12) + ':' + an(mm) + ' ' + ap;
  }

  /* ---------- الغلاف (أوفرلاي فوق الشيت) ---------- */
  var ov = null, ctx = { target: '', kind: 'date', y: 0, m: 0, cur: '' };
  function overlay() {
    if (ov && document.body.contains(ov)) return ov;
    ov = document.createElement('div');
    ov.id = 'arPickWrap';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;background:rgba(20,28,26,.35)';
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    return ov;
  }
  function close() { if (ov) { try { ov.remove(); } catch (e) {} ov = null; } }
  function panel(html) {
    var w = overlay();
    w.innerHTML = '<div style="width:100%;max-height:82vh;overflow:auto;background:var(--card,#fff);border-radius:20px 20px 0 0;padding:16px 16px 22px;box-shadow:0 -6px 30px rgba(0,0,0,.14)">' + html + '</div>';
  }

  /* ---------- بيكر التاريخ ---------- */
  function openDate(targetId, current) {
    var base = (current && current.length >= 10) ? new Date(current + 'T12:00:00') : new Date();
    ctx = { target: targetId, kind: 'date', y: base.getFullYear(), m: base.getMonth(), cur: current || '' };
    paintDate();
  }
  function paintDate() {
    var y = ctx.y, m = ctx.m, cur = ctx.cur;
    var days = new Date(y, m + 1, 0).getDate(), start = new Date(y, m, 1).getDay();
    var today = A.today();
    var cells = '';
    for (var b = 0; b < start; b++) cells += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var key = y + '-' + (m + 1 < 10 ? '0' : '') + (m + 1) + '-' + (d < 10 ? '0' : '') + d;
      var on = key === cur, isT = key === today;
      cells += '<button data-d="' + key + '" style="border:0;cursor:pointer;background:' +
        (on ? 'var(--teal,#2A8C70)' : (isT ? 'var(--gold-tint,#F6EEDC)' : 'transparent')) +
        ';border-radius:10px;padding:8px 0;font-family:inherit;font-size:13.5px;font-weight:800;color:' +
        (on ? '#fff' : 'inherit') + '">' + an(d) + '</button>';
    }
    panel('<div style="font-size:15px;font-weight:800;text-align:center;margin-bottom:8px">' + T('اختَر التاريخ') + '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin:2px 0 10px">' +
      '<button data-s="-1" class="btn-line" style="padding:6px 14px;cursor:pointer">‹</button>' +
      '<div style="font-size:15px;font-weight:800">' + MONTHS[m] + ' ' + an(y) + '</div>' +
      '<button data-s="1" class="btn-line" style="padding:6px 14px;cursor:pointer">›</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (w) { return '<div style="font-size:10px;font-weight:700;opacity:.55">' + A.dayLetter(w) + '</div>'; }).join('') +
      cells + '</div>' +
      '<div class="chips" style="margin:14px 0 4px;flex-wrap:wrap">' +
      '<button class="chip" data-q="0">' + T('اليوم') + '</button>' +
      '<button class="chip" data-q="1">' + T('غدًا') + '</button>' +
      '<button class="chip" data-q="7">' + T('بعد أسبوع') + '</button>' +
      '<button class="chip" data-q="clear">' + T('مسح') + '</button></div>' +
      '<button data-x="1" class="btn-line" style="width:100%;margin-top:10px;cursor:pointer">' + T('إلغاء') + '</button>');
    bindDate();
  }
  function bindDate() {
    var w = overlay();
    w.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { commit(b.getAttribute('data-d')); });
    });
    w.querySelectorAll('[data-s]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = ctx.m + (+b.getAttribute('data-s')), y = ctx.y;
        if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
        ctx.m = m; ctx.y = y; paintDate();
      });
    });
    w.querySelectorAll('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q');
        if (q === 'clear') { commit(''); return; }
        commit(A.ymd(A.addDays(new Date(), +q)));
      });
    });
    var x = w.querySelector('[data-x]');
    if (x) x.addEventListener('click', close);
  }

  /* ---------- بيكر الوقت ---------- */
  function openTime(targetId, current) {
    var m = String(current || '').match(/^(\d{1,2}):(\d{2})/);
    var hh = m ? +m[1] : 9, mm = m ? m[2] : '00';
    ctx = { target: targetId, kind: 'time', y: 0, m: 0, cur: current || '', h: hh % 12 || 12, min: mm, pm: hh >= 12 };
    paintTime();
  }
  function paintTime() {
    var hours = '', i;
    for (i = 1; i <= 12; i++) hours += '<button class="chip' + (i === ctx.h ? ' on' : '') + '" data-h="' + i + '" style="cursor:pointer">' + an(i) + '</button>';
    var mins = ['00', '15', '30', '45'].map(function (x) {
      return '<button class="chip' + (x === ctx.min ? ' on' : '') + '" data-m="' + x + '" style="cursor:pointer">' + an(x) + '</button>';
    }).join('');
    panel('<div style="font-size:15px;font-weight:800;text-align:center;margin-bottom:10px">' + T('اختَر الوقت') + '</div>' +
      '<div style="font-size:12px;opacity:.6;margin-bottom:6px">' + T('الساعة') + '</div>' +
      '<div class="chips" style="flex-wrap:wrap;margin-bottom:12px">' + hours + '</div>' +
      '<div style="font-size:12px;opacity:.6;margin-bottom:6px">' + T('الدقيقة') + '</div>' +
      '<div class="chips" style="flex-wrap:wrap;margin-bottom:12px">' + mins + '</div>' +
      '<div class="chips" style="margin-bottom:14px">' +
      '<button class="chip' + (!ctx.pm ? ' on' : '') + '" data-ap="am" style="cursor:pointer">' + T('ص') + '</button>' +
      '<button class="chip' + (ctx.pm ? ' on' : '') + '" data-ap="pm" style="cursor:pointer">' + T('م') + '</button></div>' +
      '<button data-save="1" class="go" style="width:100%;cursor:pointer">' + T('تم') + '</button>' +
      '<button data-clear="1" class="btn-line" style="width:100%;margin-top:8px;cursor:pointer">' + T('مسح الوقت') + '</button>');
    var w = overlay();
    w.querySelectorAll('[data-h]').forEach(function (b) { b.addEventListener('click', function () { ctx.h = +b.getAttribute('data-h'); paintTime(); }); });
    w.querySelectorAll('[data-m]').forEach(function (b) { b.addEventListener('click', function () { ctx.min = b.getAttribute('data-m'); paintTime(); }); });
    w.querySelectorAll('[data-ap]').forEach(function (b) { b.addEventListener('click', function () { ctx.pm = b.getAttribute('data-ap') === 'pm'; paintTime(); }); });
    var s = w.querySelector('[data-save]');
    if (s) s.addEventListener('click', function () {
      var h = ctx.h % 12; if (ctx.pm) h += 12;
      commit((h < 10 ? '0' : '') + h + ':' + ctx.min);
    });
    var c = w.querySelector('[data-clear]');
    if (c) c.addEventListener('click', function () { commit(''); });
  }

  /* ---------- تثبيت القيمة في الحقل الأصلي ---------- */
  function commit(v) {
    var inp = document.getElementById(ctx.target);
    if (inp) {
      inp.value = v || '';
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    close();
    setTimeout(refreshFields, 130);
  }

  /* ---------- استبدال الحقول الأصلية بلافتات عربية ---------- */
  function makeField(inp, kind) {
    if (!inp || inp.dataset.arField) return;
    inp.dataset.arField = '1';
    inp.style.display = 'none';
    if (!inp.id) inp.id = 'arf' + Math.random().toString(36).slice(2, 8);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-line ar-field';
    btn.style.cssText = 'width:100%;text-align:right;margin-top:4px;cursor:pointer';
    btn.dataset.for = inp.id;
    btn.dataset.kind = kind;
    inp.parentNode.insertBefore(btn, inp.nextSibling);
    label(btn, inp.value, kind);
    btn.addEventListener('click', function () {
      if (kind === 'date') openDate(inp.id, inp.value);
      else openTime(inp.id, inp.value);
    });
    inp.addEventListener('change', function () { label(btn, inp.value, kind); });
  }
  function label(btn, v, kind) {
    btn.textContent = kind === 'date' ? arDate(v) : arTime(v);
    btn.style.color = v ? '' : 'var(--muted)';
  }
  function refreshFields() {
    var sh = document.querySelector('.sheet');
    if (!sh) return;
    var inps = sh.querySelectorAll('input[type="date"], #ntime');
    for (var i = 0; i < inps.length; i++) {
      var inp = inps[i];
      var kind = inp.type === 'date' ? 'date' : 'time';
      makeField(inp, kind);
      var btn = sh.querySelector('.ar-field[data-for="' + inp.id + '"]');
      if (btn) label(btn, inp.value, kind);
    }
  }

  var sheetBase = App.taskSheet;
  App.taskSheet = function (tid) {
    sheetBase(tid);
    refreshFields();
  };
  var renderBase = A.render;
  if (renderBase) {
    A.render = function () {
      renderBase.apply(null, arguments);
      setTimeout(refreshFields, 60);
    };
  }
  App.arRefreshFields = refreshFields;

  /* ---------- صياغة أفضل يوم ---------- */
  App.arBestDayLabel = function (n) { return T('أفضل يوم:') + ' ' + an(n) + ' ' + T('مهام'); };
})();
