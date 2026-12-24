/* Khaled Yousry — المصروفات: معاملة في خطوتين، ميزانية لكل تصنيف، ومعاملات
   متكررة بتتسجّل مرة واحدة في الشهر. المبالغ بتتخزن عدد صحيح بالقروش
   (amountMinor) والجمع كله بيه — مفيش عشري بيتراكم. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var CATS = [
    ['أكل', 'طعام', '#E06B5B'],
    ['مواصلات', 'تنقّل', '#2A8C70'],
    ['بيت', 'منزل', '#C99A34'],
    ['شغل', 'عمل', '#5C6F67'],
    ['تاني', 'أخرى', '#8C9A93']
  ];
  var METHODS = ['كاش', 'محفظة', 'بطاقة', 'تحويل'];

  function catName(c) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][1]; return c; }
  function catColor(c) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][2]; return '#8C9A93'; }

  /* ترحيل مرة واحدة: أي معاملة قديمة بالجنيه العشري تتحوّل لقروش صحيحة */
  function migrate() {
    var s = S();
    if (!Array.isArray(s.expenses)) s.expenses = [];
    for (var i = 0; i < s.expenses.length; i++) {
      var e = s.expenses[i];
      if (typeof e.amountMinor !== 'number') {
        var v = typeof e.amount === 'number' ? e.amount : parseFloat(e.amount) || 0;
        e.amountMinor = Math.round(v * 100);
        delete e.amount;
      }
    }
    if (!s.settings) s.settings = {};
    if (!s.settings.budgets || typeof s.settings.budgets !== 'object') s.settings.budgets = {};
    if (!Array.isArray(s.recurring)) s.recurring = [];
    return s;
  }
  /* بيقرأ أرقام عربية أو لاتينية، والفاصلة العشرية بأي شكل */
  function toNum(v) {
    var t = String(v == null ? '' : v).trim();
    t = t.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 1632); });
    t = t.replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 1776); });
    t = t.replace(/[\u066B\u066C\u060C\u2018\u2019,]/g, '.');
    return parseFloat(t) || 0;
  }
  function minor(v) { return Math.round(toNum(v) * 100); }
  function money(m) {
    var x = (m || 0) / 100;
    /* النقطة العادية مقصودة: الفاصلة العربية «٫» مش موجودة في خط الواجهة فبتختفي */
    var str = (Math.round(x * 100) / 100).toFixed(2).replace(/\.00$/, '');
    return A.arNum(str) + ' ' + T('ج.م');
  }
  function monthKey(d) { return String(d || '').slice(0, 7); }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function monthTitle(d) { return T(MONTHS[d.getMonth()]) + ' ' + A.arNum(d.getFullYear()); }
  var shift = 0, filter = 'month';

  function viewMonth() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth() + shift, 1);
  }
  function totals(vm) {
    var s = migrate(), mk = A.ymd(vm).slice(0, 7);
    var out = { spend: 0, byCat: {}, count: 0, today: 0, mk: mk };
    var t = A.today();
    for (var i = 0; i < s.expenses.length; i++) {
      var e = s.expenses[i];
      if (monthKey(e.date) !== mk) continue;
      out.spend += e.amountMinor || 0;
      out.count++;
      out.byCat[e.cat] = (out.byCat[e.cat] || 0) + (e.amountMinor || 0);
      if (e.date === t) out.today += e.amountMinor || 0;
    }
    var budget = s.settings.budgetMinor;
    if (typeof budget !== 'number') budget = minor(s.settings.budget || 0);
    out.budget = budget || 0;
    out.left = out.budget - out.spend;
    out.pct = out.budget ? out.spend / out.budget : 0;
    var dim = new Date(vm.getFullYear(), vm.getMonth() + 1, 0).getDate();
    var isThis = shift === 0;
    var gone = isThis ? new Date().getDate() : dim;
    out.leftDays = Math.max(0, dim - gone);
    out.perDayLeft = (out.leftDays > 0 && out.left > 0) ? Math.round(out.left / out.leftDays) : 0;
    return out;
  }

  /* ---------- الشاشة ---------- */
  App.screens.expenses = function () {
    var s = migrate(), vm = viewMonth(), tt = totals(vm);
    var over = tt.budget && tt.spend > tt.budget;

    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(s.expenses.length) + ' ' + T('عملية') + ' · ' + esc(monthTitle(vm)) + '</div>' +
      '<h1>' + T('المصروفات') + '</h1></div><div class="round-btn">' + A.IC.wallet + '</div></div>';

    /* الموجز: كله من نفس المصدر */
    h += '<div class="hero" style="padding:18px">' +
      '<div class="hero-top"><div><div class="lbl">' + T('مصروف الشهر') + '</div>' +
      '<div class="name" style="font-size:26px">' + money(tt.spend) + '</div>' +
      '<div class="time" style="font-size:13.5px">' + (shift === 0 ? T('اليوم') + ': ' + money(tt.today) : TF('{n} عملية', { n: A.arNum(tt.count) })) + '</div></div>' +
      '<div style="opacity:.9">' + A.IC.wallet.replace('<svg', '<svg width="44" height="44"') + '</div></div>' +
      (tt.budget ?
        '<div style="position:relative;z-index:1;margin-top:12px">' +
          '<div class="bar" style="background:rgba(255,255,255,.22);margin-top:0"><i style="width:' + Math.max(2, Math.min(100, tt.pct * 100)).toFixed(1) + '%;background:' + (over ? '#FFB4A8' : '#F2C96D') + '"></i></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-top:6px;opacity:.95">' +
            '<span>' + (over ? T('تجاوزت الميزانية بـ') + ' ' + money(-tt.left) : T('متبقٍّ من الميزانية') + ' ' + money(tt.left)) + '</span>' +
            '<span>' + A.arNum((tt.pct * 100) < 10 ? (tt.pct * 100).toFixed(1) : String(Math.round(tt.pct * 100))) + '٪</span></div>' +
          (!over && tt.perDayLeft ? '<div style="font-size:11.5px;opacity:.85;margin-top:3px">' + T('المعدّل اليومي المسموح') + ': ' + money(tt.perDayLeft) + '</div>' : '') +
        '</div>'
        : '<div style="position:relative;z-index:1;margin-top:10px;font-size:12px;opacity:.9">' + T('حدّد ميزانية الشهر تحت') + '</div>') +
      '</div>';

    /* تنقّل الشهور */
    h += '<div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px">' +
      '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft);font-size:20px;font-weight:800;color:var(--ink)" data-act="expMonth" data-arg="[-1]">‹</button>' +
      '<div style="text-align:center"><div style="font-size:14.5px;font-weight:800">' + esc(monthTitle(vm)) + '</div>' +
      '<div class="muted" style="font-size:11px">' + A.arNum(tt.count) + ' ' + T('عملية') + '</div></div>' +
      '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft);font-size:20px;font-weight:800;color:var(--ink)' + (shift === 0 ? ';opacity:.4' : '') + '" data-act="expMonth" data-arg="[1]">›</button>' +
      '</div>';

    /* ميزانية الشهر */
    h += '<div class="card"><div class="srow"><span>' + T('ميزانية الشهر') + '</span>' +
      '<span style="display:flex;align-items:center;gap:8px">' +
      '<input type="text" inputmode="decimal" value="' + (tt.budget ? A.arNum((tt.budget / 100).toFixed(tt.budget % 100 ? 2 : 0)) : '') + '" placeholder="' + A.arNum(3000) + '" ' +
      'style="width:110px;border:1px solid var(--line);border-radius:12px;padding:8px;font-family:inherit;font-size:14px;background:var(--field);color:var(--ink);text-align:center" ' +
      'data-act="expBudget" data-arg="[]" onchange="App.setBudget(this.value)"><span class="muted" style="font-size:12px">' + T('ج.م') + '</span></span></div></div>';

    /* ميزانية كل تصنيف */
    var bars = '';
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i][0];
      var spent = tt.byCat[c] || 0;
      var bud = s.settings.budgets[c] || 0;
      var p = bud ? spent / bud : 0;
      var isOver = bud && spent > bud;
      bars += '<div style="margin-top:11px">' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;align-items:center;gap:8px">' +
          '<span>' + T(CATS[i][1]) + '</span>' +
          '<span style="display:flex;align-items:center;gap:6px">' +
            '<b style="color:' + (isOver ? '#C4574A' : 'var(--ink)') + '">' + money(spent) + '</b>' +
            '<input type="text" inputmode="decimal" value="' + (bud ? A.arNum((bud / 100).toFixed(bud % 100 ? 2 : 0)) : '') + '" placeholder="' + T('حد') + '" ' +
              'style="width:74px;border:1px solid var(--line);border-radius:10px;padding:5px;font-family:inherit;font-size:12px;background:var(--field);color:var(--ink);text-align:center" ' +
              'onchange="App.setCatBudget(\'' + c + '\', this.value)">' +
          '</span></div>' +
        '<div class="bar" style="margin-top:5px"><i style="width:' + (bud ? Math.max(2, Math.min(100, p * 100)).toFixed(1) : 0) + '%;background:' + (isOver ? '#C4574A' : catColor(c)) + '"></i></div>' +
        (isOver ? '<div style="font-size:11px;color:#C4574A;margin-top:3px">' + T('تجاوزت حد') + ' ' + money(spent - bud) + '</div>' : '') +
      '</div>';
    }
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('ميزانية التصنيفات') + '</h3>' +
      '<span class="pill p-low">' + T('شهري') + '</span></div>' + bars + '</div>';

    /* المعاملات المتكررة */
    var rec = s.recurring, recH = '';
    var thisMk = A.today().slice(0, 7);
    for (var r = 0; r < rec.length; r++) {
      var x = rec[r];
      var done = x.lastRun === thisMk;
      recH += '<div class="srow" style="gap:8px"><span style="flex:1">' + esc(x.name) +
        '<div class="muted" style="font-size:11.5px">' + T(catName(x.cat)) + ' · ' + money(x.amountMinor) +
        (x.day ? ' · ' + TF('يوم {d}', { d: A.arNum(x.day) }) : '') + '</div></span>' +
        '<button class="' + (done ? 'btn-line' : 'btn-teal') + ' mini" style="min-width:96px' + (done ? ';opacity:.5' : '') + '" data-act="recRun" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">' +
        (done ? T('اتسجّل') : T('سجّل المستحق')) + '</button>' +
        '<button class="task-more" data-act="recDel" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">×</button></div>';
    }
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('معاملات متكررة') + '</h3>' +
      '<button class="pill p-low" data-act="recNew">' + T('+ متكرر') + '</button></div>' +
      (recH || '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('ضيف مصروف ثابت (إيجار، اشتراك) وتسجّله بضغطة مرة واحدة كل شهر.') + '</div>') +
      '</div>';

    /* القائمة */
    var mk = A.ymd(vm).slice(0, 7);
    var rows = '';
    var arr = s.expenses.filter(function (e) { return filter === 'all' || monthKey(e.date) === mk; });
    for (var j = 0; j < arr.length; j++) {
      var e = arr[j];
      var dl = e.date === A.today() ? T('اليوم') : A.dateLabel(new Date(e.date + 'T12:00:00'));
      rows += '<div class="task" style="align-items:center">' +
        '<div class="txt"><div style="font-weight:700">' + esc(e.note || T(catName(e.cat))) + '</div>' +
        '<div class="task-meta"><span>' + esc(dl) + '</span><span>·</span>' +
        '<span class="pill p-tag">' + T(catName(e.cat)) + '</span>' +
        (e.method ? '<span class="muted" style="font-size:11px">· ' + T(e.method) + '</span>' : '') + '</div></div>' +
        '<div style="font-weight:800;font-size:14px;white-space:nowrap">' + money(e.amountMinor) + '</div>' +
        '<button class="task-more" data-act="expDelete" data-arg="' + App._.esc(JSON.stringify([e.id])) + '" aria-label="' + T('حذف') + '">×</button>' +
        '</div>';
    }
    if (!rows) rows = A.emptyAct(T('لا توجد مصروفات في هذا الشهر.'), T('اضغط + لتسجيل أول مصروف.'), T('تسجيل مصروف'), 'App.addExpenseSheet()');

    h += '<button class="btn-teal" style="width:100%;margin-bottom:10px" data-act="expAdd">' + T('مصروف جديد') + '</button>' +
      '<div class="chips">' +
      '<button class="chip' + (filter === 'month' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;month&quot;]">' + T('شهر واحد') + '</button>' +
      '<button class="chip' + (filter === 'all' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;all&quot;]">' + T('كل الفترات') + '</button>' +
      '</div>' +
      '<div class="card" style="padding:6px 16px">' + rows + '</div>' +
      '<div style="height:14px"></div>';

    document.getElementById('s-expenses').innerHTML = h;
    /* القاعدة: مفيش زرار عايم فوق المحتوى — الإضافة من زرار في الشاشة نفسها */
    var fab = document.getElementById('fab');
    if (fab) fab.style.display = 'none';
  };

  /* ---------- معاملة في خطوتين ---------- */
  var draft = { amount: '', cat: 'أكل', date: '', method: 'كاش', note: '' };

  App.action('expAdd', function () { App.addExpenseSheet(); });

  App.addExpenseSheet = function () {
    draft = { amount: '', cat: 'أكل', date: A.today(), method: 'كاش', note: '' };
    A.openSheet('<h3>' + T('مصروف جديد') + '</h3>' +
      '<label class="ob-lbl">' + T('المبلغ') + '</label>' +
      '<input class="ob-in" id="exa" type="number" inputmode="decimal" placeholder="0.00">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('التصنيف') + '</label>' +
      '<div class="row2" id="exCats">' + CATS.map(function (c, i) {
        return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-c="' + c[0] + '" data-act="pickExpCat" data-arg="[&quot;@el&quot;]">' + T(c[1]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="expStep2">' + T('التالي') + '</button>');
    setTimeout(function () { var el = document.getElementById('exa'); if (el) el.focus(); }, 60);
  };

  App.pickExpCat = function (b) {
    draft.cat = b.getAttribute('data-c');
    var all = document.querySelectorAll('#exCats .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };

  App.action('expStep2', function () {
    var v = parseFloat((document.getElementById('exa').value || '').replace(',', '.'));
    if (!v || v <= 0) { A.toast(T('اكتب المبلغ')); return; }
    draft.amount = v;
    A.openSheet('<h3>' + T('تفاصيل إضافية') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + money(minor(v)) + ' · ' + T(catName(draft.cat)) + '</div>' +
      '<label class="ob-lbl">' + T('التاريخ') + '</label>' +
      '<input class="ob-in" id="exd" type="text" dir="ltr" value="' + esc(draft.date) + '" placeholder="2026-12-24">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('طريقة الدفع') + '</label>' +
      '<div class="chips" id="exM">' + METHODS.map(function (m) {
        return '<button class="chip' + (draft.method === m ? ' on' : '') + '" data-act="expMethod" data-arg="' + App._.esc(JSON.stringify([m])) + '">' + T(m) + '</button>';
      }).join('') + '</div>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('ملاحظة (اختياري)') + '</label>' +
      '<input class="ob-in" id="exn" type="text" placeholder="' + T('فيمَ أُنفِق؟') + '">' +
      '<button class="go" style="margin-top:12px" data-act="saveExpense">' + T('حفظ') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="expStep1">' + T('رجوع') + '</button>');
  });
  App.action('expStep1', function () { App.addExpenseSheet(); });
  App.action('expMethod', function (arg) {
    draft.method = String(App._.arg1(arg) || 'كاش');
    var all = document.querySelectorAll('#exM .chip');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i].textContent.trim() === T(draft.method));
  });

  App.saveExpense = function () {
    var dEl = document.getElementById('exd');
    var d = dEl ? (dEl.value || '').trim() : A.today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { A.toast(T('التاريخ بالشكل 2026-12-24')); return; }
    var noteEl = document.getElementById('exn');
    var s = migrate();
    s.expenses.unshift({
      id: A.id(), amountMinor: minor(draft.amount), cat: draft.cat,
      method: draft.method, note: noteEl ? (noteEl.value || '').trim() : '', date: d
    });
    A.save(); A.closeSheet(); A.render();
    var tt = totals(viewMonth());
    if (tt.budget && tt.spend > tt.budget) A.toast(T('تنبيه: تجاوزت ميزانية الشهر'));
    else A.toast(T('تم التسجيل'));
  };

  /* ---------- الأفعال ---------- */
  App.setBudget = function (v) {
    var s = migrate();
    s.settings.budgetMinor = minor(v);
    s.settings.budget = (s.settings.budgetMinor || 0) / 100;
    A.save(); A.render();
  };
  App.setCatBudget = function (c, v) {
    var s = migrate();
    s.settings.budgets[c] = minor(v);
    A.save(); A.render();
  };
  App.action('expMonth', function (arg) {
    shift += (+App._.arg1(arg) || 0);
    if (shift > 0) shift = 0;
    if (shift < -24) shift = -24;
    A.render();
  });
  App.action('expFilter', function (arg) {
    filter = String(App._.arg1(arg) || 'month');
    A.render();
  });
  App.action('expDelete', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = migrate();
    s.expenses = s.expenses.filter(function (e) { return e.id !== id; });
    A.save(); A.render(); A.toast(T('اتحذف'));
  });

  /* ---------- المتكرر ---------- */
  App.action('recNew', function () {
    A.openSheet('<h3>' + T('مصروف متكرر') + '</h3>' +
      '<label class="ob-lbl">' + T('الاسم') + '</label>' +
      '<input class="ob-in" id="rcN" type="text" placeholder="' + T('مثال: الإيجار') + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('المبلغ') + '</label>' +
      '<input class="ob-in" id="rcA" type="number" inputmode="decimal" placeholder="0.00">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('التصنيف') + '</label>' +
      '<div class="chips" id="rcC">' + CATS.map(function (c, i) {
        return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-act="recCat" data-arg="' + App._.esc(JSON.stringify([c[0]])) + '">' + T(c[1]) + '</button>';
      }).join('') + '</div>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('يوم الاستحقاق في الشهر') + '</label>' +
      '<input class="ob-in" id="rcD" type="number" inputmode="numeric" min="1" max="31" value="1">' +
      '<button class="go" style="margin-top:12px" data-act="recSave">' + T('حفظ') + '</button>');
    window.__recCat = 'أكل';
  });
  App.action('recCat', function (arg) {
    window.__recCat = String(App._.arg1(arg) || 'أكل');
    var all = document.querySelectorAll('#rcC .chip');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i].textContent.trim() === T(window.__recCat === 'أكل' ? 'طعام' : catName(window.__recCat)));
  });
  App.action('recSave', function () {
    var n = (document.getElementById('rcN').value || '').trim();
    var v = parseFloat(document.getElementById('rcA').value || '');
    var d = parseInt(document.getElementById('rcD').value || '1', 10);
    if (!n) { A.toast(T('اكتب اسم')); return; }
    if (!v || v <= 0) { A.toast(T('اكتب المبلغ')); return; }
    var s = migrate();
    s.recurring.push({ id: 'r' + Date.now(), name: n, amountMinor: minor(v), cat: window.__recCat || 'أكل', day: Math.min(31, Math.max(1, d || 1)), lastRun: '' });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظ'));
  });
  App.action('recRun', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = migrate();
    var x = s.recurring.filter(function (r) { return r.id === id; })[0];
    if (!x) return;
    var mk = A.today().slice(0, 7);
    if (x.lastRun === mk) { A.toast(T('اتسجّل الشهر ده')); return; }
    var day = Math.min(new Date().getDate(), 28);
    var date = mk + '-' + (day < 10 ? '0' + day : day);
    s.expenses.unshift({ id: A.id(), amountMinor: x.amountMinor, cat: x.cat, method: 'كاش', note: x.name, date: date });
    x.lastRun = mk;
    A.save(); A.render(); A.toast(TF('اتسجّل {n}', { n: x.name }));
  });
  App.action('recDel', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = migrate();
    s.recurring = s.recurring.filter(function (r) { return r.id !== id; });
    A.save(); A.render();
  });
})();
