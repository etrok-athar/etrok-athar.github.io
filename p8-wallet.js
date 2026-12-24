/* Khaled Yousry — المكتبة (تقدم + اقتباسات) والمصروفات (ميزانية) */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  /* ================= المكتبة ================= */
  var bookFilter = 'reading';
  var BOOK_ST = [['reading', 'أقرأها الآن'], ['want', 'أرغب في قراءتها'], ['done', 'أتممت قراءتها']];

  function bookStatusLabel(st) {
    for (var i = 0; i < BOOK_ST.length; i++) if (BOOK_ST[i][0] === st) return BOOK_ST[i][1];
    return '';
  }
  function books() {
    var s = S();
    if (!s.books) s.books = [];
    return s.books;
  }
  function currentBooks() {
    return books().filter(function (b) { return bookFilter === 'all' || b.st === bookFilter; });
  }

  App.screens.library = function () {
    var all = books();
    var done = all.filter(function (b) { return b.st === 'done'; }).length;
    var reading = all.filter(function (b) { return b.st === 'reading'; }).length;
    var quotes = 0;
    for (var q = 0; q < all.length; q++) quotes += (all[q].quotes || []).length;

    var chips = '<div class="chips">' +
      BOOK_ST.map(function (x) {
        return '<button class="chip' + (bookFilter === x[0] ? ' on' : '') + '" data-act="bookFilter" data-arg="[&quot;' + x[0] + '&quot;]">' + x[1] + '</button>';
      }).join('') +
      '<button class="chip' + (bookFilter === 'all' ? ' on' : '') + '" data-act="bookFilter" data-arg="[&quot;all&quot;]">الكل</button></div>';

    var list = currentBooks();
    var body = '';
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      var pct = b.pages ? Math.min(1, (b.read || 0) / b.pages) : (b.st === 'done' ? 1 : 0);
      var leftPages = b.pages ? Math.max(0, b.pages - (b.read || 0)) : 0;
      var qn = (b.quotes || []).length;
      body += '<div class="card" style="padding:14px 16px">' +
        '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15.5px">' + A.esc(b.t) + '</h3>' +
        '<span class="pill ' + (b.st === 'done' ? 'p-low' : (b.st === 'want' ? 'p-tag' : 'p-mid')) + '">' + bookStatusLabel(b.st) + '</span></div>' +
        (b.a ? '<div class="muted" style="font-size:12.5px">' + A.esc(b.a) + '</div>' : '') +
        (b.pages ? '<div class="bar" style="margin-top:10px"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div>' +
          '<div class="muted" style="font-size:11.5px;margin-top:5px">' + A.arNum(b.read || 0) + ' من ' + A.arNum(b.pages) + ' صفحة' +
          (leftPages ? ' · متبقٍّ ' + A.arNum(leftPages) : '') + '</div>' : '') +
        (b.pages && b.st !== 'done' ? (function () {
          var pl = b.plan || {}, perDay = pl.perDay || 0;
          var left2 = Math.max(0, b.pages - (b.read || 0));
          var fin = perDay ? A.dateLabel(A.addDays(new Date(), Math.ceil(left2 / perDay))) : '';
          return '<div class="srow" style="margin-top:6px"><span>خطة القراءة</span>' +
            '<b style="color:var(--teal);font-size:12.5px">' +
            (perDay ? A.arNum(perDay) + ' صفحة/يوم · تخلص ' + A.esc(fin) : 'لسه مش محددة') + '</b></div>';
        })() : '') +
        (qn ? '<div class="quote-mini">' + A.IC.note + '<span>' + A.arNum(qn) + ' اقتباس محفوظ</span>' +
          '<button class="btn-line mini" data-act="quotesSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">عرض</button></div>' : '') +
        '<div style="display:flex;gap:8px;margin-top:11px;flex-wrap:wrap">' +
          (b.st !== 'done' && b.pages ? '<button class="btn-line" style="flex:1;padding:8px;font-size:13px" data-act="bookReadSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.t('كمّل القراءة') + '</button>' : '') +
          (b.st !== 'done' && b.pages ? '<button class="btn-line" style="padding:8px 12px;font-size:13px" data-act="bookPlanSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">الخطة</button>' : '') +
          (b.st !== 'done' ? '<button class="btn-teal" style="flex:1;padding:8px;font-size:13px" data-act="bookDone" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.t('أتممت قراءتها') + '</button>' :
            '<button class="btn-line" style="flex:1;padding:8px;font-size:13px" data-act="bookReopen" data-arg="' + App._.esc(JSON.stringify([i])) + '">أعِدها إلى القراءة</button>') +
          '<button class="btn-line" style="padding:8px 12px;font-size:13px" data-act="addQuoteSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">اقتباس</button>' +
          '<button class="btn-line" style="padding:8px 12px;font-size:13px" data-act="bookDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button>' +
        '</div></div>';
    }
    if (!body) body = App.ui.card(App.ui.empty('لا توجد كتب في هذا القسم.', 'اضغط + لإضافة كتاب.', 'إضافة كتاب', 'App.fab()'));

    document.getElementById('s-library').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(all.length) + ' كتاب · أقرأ الآن ' + A.arNum(reading) + ' · أُنجز ' + A.arNum(done) + '</div><h1>المكتبة</h1></div>' +
      '<div class="round-btn">' + A.IC.book + '</div></div>' +
      (all.length ? '<div class="card" style="padding:14px 16px;display:flex;gap:14px;justify-content:space-between;text-align:center">' +
        '<div style="flex:1"><div style="font-size:23px;font-weight:800;color:var(--teal)">' + A.arNum(reading) + '</div><div class="muted" style="font-size:11.5px">أقرأها الآن</div></div>' +
        '<div style="flex:1"><div style="font-size:23px;font-weight:800;color:var(--gold-d)">' + A.arNum(done) + '</div><div class="muted" style="font-size:11.5px">أتممت قراءتها</div></div>' +
        '<div style="flex:1"><div style="font-size:23px;font-weight:800">' + A.arNum(quotes) + '</div><div class="muted" style="font-size:11.5px">اقتباس</div></div>' +
      '</div>' : '') +
      chips + body + '<div style="height:14px"></div>';
  };

  App.bookFilter = function (f) { bookFilter = f; A.render(); };

  /* خطة القراءة: صفحات في اليوم، و«كمّل القراءة» بتسجّل اللي قريته فعلًا */
  App.bookPlanSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var pl = b.plan || {};
    A.openSheet('<h3>خطة القراءة</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.8;margin-bottom:8px">' +
      A.esc(b.t) + ' · متبقٍّ ' + A.arNum(Math.max(0, (b.pages || 0) - (b.read || 0))) + ' صفحة</div>' +
      '<div class="row2">' + [5, 10, 15, 20, 30, 50].map(function (n) {
        return '<button class="opt" data-act="bookPlanSet" data-arg="' + App._.esc(JSON.stringify([i,n])) + '">' + A.arNum(n) + ' صفحة/يوم</button>';
      }).join('') + '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };
  App.bookPlanSet = function (i, n) {
    var b = currentBooks()[i]; if (!b) return;
    b.plan = { perDay: n, start: A.today() };
    A.save(); A.closeSheet(); A.render();
    var left = Math.max(0, (b.pages || 0) - (b.read || 0));
    A.toast('الخطة: ' + A.arNum(n) + ' صفحة يوميًا · تخلص في ' + A.arNum(Math.ceil(left / n)) + ' يوم');
  };
  App.bookReadSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var per = (b.plan && b.plan.perDay) || 10;
    A.openSheet('<h3>كمّل القراءة</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.8;margin-bottom:8px">' + A.esc(b.t) +
      ' · وصلت لـ' + A.arNum(b.read || 0) + ' من ' + A.arNum(b.pages || 0) + '</div>' +
      '<input type="number" id="brn" inputmode="numeric" value="' + per + '" style="width:100%;font-family:inherit;font-size:16px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--field);color:var(--ink)">' +
      '<div class="muted" style="font-size:12px;margin:7px 2px">عدد الصفحات اللي قريتها دلوقتي</div>' +
      '<button class="go" data-act="bookReadSave" data-arg="' + App._.esc(JSON.stringify([i])) + '">أضِف</button>');
  };
  App.bookReadSave = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var n = parseInt(document.getElementById('brn').value, 10);
    if (!n || n <= 0) { A.toast('اكتب عدد صفحات صحيح'); return; }
    b.read = Math.min(b.pages || 9999, (b.read || 0) + n);
    if (b.pages && b.read >= b.pages) { b.st = 'done'; A.toast('تهانينا على إتمام الكتاب'); }
    A.save(); A.closeSheet(); A.render();
  };

  App.bookPages = function (i, n) {
    var b = currentBooks()[i]; if (!b) return;
    b.read = Math.min(b.pages || 9999, (b.read || 0) + n);
    if (b.pages && b.read >= b.pages) { b.st = 'done'; A.toast('تهانينا على إتمام الكتاب'); }
    A.save(); A.render();
  };
  App.bookDone = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    b.st = 'done';
    if (b.pages) b.read = b.pages;
    A.save(); A.render(); A.toast('تهانينا على إتمام الكتاب');
  };
  App.bookReopen = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    b.st = 'reading';
    if (b.pages && b.read >= b.pages) b.read = Math.max(0, b.pages - 1);
    A.save(); A.render();
  };
  App.bookDelete = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    A.openSheet('<h3>حذف كتاب</h3><div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">' +
      'سيؤدي هذا إلى حذف «' + A.esc(b.t) + '» وكل اقتباساته.</div>' +
      '<button class="go" style="background:#C4574A" data-act="bookDeleteYes" data-arg="' + App._.esc(JSON.stringify([i])) + '">احذف</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };
  App.bookDeleteYes = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var s = S();
    s.books = s.books.filter(function (x) { return x.id !== b.id; });
    A.save(); A.closeSheet(); A.render(); A.toast('تم الحذف');
  };

  App.addBookSheet = function () {
    A.openSheet('<h3>كتاب جديد</h3>' +
      '<input type="text" id="bkt" placeholder="اسم الكتاب…">' +
      '<input type="text" id="bka" placeholder="المؤلف (اختياري)">' +
      '<input type="number" id="bkp" placeholder="عدد الصفحات (اختياري)" inputmode="numeric">' +
      '<div class="row2">' + BOOK_ST.map(function (x, i) {
        return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-st="' + x[0] + '" data-act="pickBookSt" data-arg="[&quot;@el&quot;]">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="saveBook" data-arg="[]">حفظ الكتاب</button>');
  };
  var bookSt = 'reading';
  App.pickBookSt = function (b) {
    bookSt = b.getAttribute('data-st');
    var all = document.querySelectorAll('.sheet .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };
  App.saveBook = function () {
    var t = (document.getElementById('bkt').value || '').trim();
    if (!t) { A.toast('اكتب اسم الكتاب'); return; }
    var p = parseInt(document.getElementById('bkp').value, 10);
    books().push({
      id: A.id(), t: t,
      a: (document.getElementById('bka').value || '').trim(),
      pages: p > 0 ? p : 0, read: 0, st: bookSt, quotes: []
    });
    A.save(); A.closeSheet(); A.render(); A.toast('أُضيف إلى المكتبة');
  };

  /* ---------- quotes ---------- */
  App.addQuoteSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    A.openSheet('<h3>اقتباس من «' + A.esc(b.t) + '»</h3>' +
      '<textarea id="qText" placeholder="اكتب الاقتباس…" style="width:100%;height:110px;border:1px solid var(--line);' +
      'border-radius:14px;padding:12px;font-family:inherit;font-size:15px;background:var(--field);color:var(--ink);margin-bottom:10px"></textarea>' +
      '<input type="number" id="qPage" placeholder="رقم الصفحة (اختياري)" inputmode="numeric">' +
      '<button class="go" data-act="saveQuote" data-arg="' + App._.esc(JSON.stringify([i])) + '">حفظ الاقتباس</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
    setTimeout(function () { var el = document.getElementById('qText'); if (el) el.focus(); }, 60);
  };
  App.saveQuote = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var t = (document.getElementById('qText').value || '').trim();
    if (!t) { A.toast('أدخل الاقتباس أولًا'); return; }
    if (!b.quotes) b.quotes = [];
    var pg = parseInt(document.getElementById('qPage').value, 10);
    b.quotes.unshift({ t: t, p: pg > 0 ? pg : 0 });
    A.save(); A.closeSheet(); A.render(); A.toast('حُفظ الاقتباس');
  };
  App.quotesSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var rows = (b.quotes || []).map(function (q, n) {
      return '<div class="card" style="margin:0 0 10px;background:var(--soft)">' +
        '<div style="font-size:14.5px;line-height:1.9">' + A.esc(q.t) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">' +
        '<span class="muted" style="font-size:11.5px">' + (q.p ? 'صفحة ' + A.arNum(q.p) : '') + '</span>' +
        '<button class="btn-line mini" data-act="delQuote" data-arg="' + App._.esc(JSON.stringify([i,n])) + '">حذف</button></div></div>';
    }).join('');
    A.openSheet('<h3>اقتباسات «' + A.esc(b.t) + '»</h3>' + (rows || '<div class="empty">لا توجد اقتباسات بعد</div>') +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };
  App.delQuote = function (i, n) {
    var b = currentBooks()[i]; if (!b || !b.quotes) return;
    b.quotes.splice(n, 1);
    A.save(); A.closeSheet(); A.render();
    A.quotesSheet(i);
  };

  /* ================= المصروفات ================= */
  var CATS = [['أكل', '#E06B5B'], ['مواصلات', '#2A8C70'], ['بيت', '#C99A34'], ['شغل', '#5C6F67'], ['تاني', '#8C9A93']];
  function catLabel(c) { return ({'أكل':'طعام','مواصلات':'تنقّل','بيت':'منزل','شغل':'عمل','تاني':'أخرى'})[c] || c; }
  var exFilter = 'month';
  var monthShift = 0;

  function catColor(c) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][1];
    return '#8C9A93';
  }
  function monthKey(d) { return d.slice(0, 7); }
  function viewMonth() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth() + monthShift, 1);
  }
  function viewKey() {
    var d = viewMonth();
    return d.getFullYear() + '-' + ((d.getMonth() + 1) < 10 ? '0' : '') + (d.getMonth() + 1);
  }
  function arMonth(d) {
    return ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][d.getMonth()] + ' ' + A.arNum(d.getFullYear());
  }

  App.screens.expenses = function () {
    var s = S();
    if (!s.expenses) s.expenses = [];
    var ex = s.expenses;
    var today = A.today(), mk = viewKey();
    var todayTotal = 0, monthTotal = 0, byCat = {}, count = 0;
    for (var i = 0; i < ex.length; i++) {
      if (ex[i].date === today) todayTotal += ex[i].amount;
      if (monthKey(ex[i].date) === mk) {
        monthTotal += ex[i].amount; count++;
        byCat[ex[i].cat] = (byCat[ex[i].cat] || 0) + ex[i].amount;
      }
    }
    var list = ex.filter(function (e) { return exFilter === 'all' || monthKey(e.date) === mk; });
    var budget = s.settings.budget || 0;
    var pct = budget ? monthTotal / budget : 0;
    var over = budget && monthTotal > budget;
    var vm = viewMonth();
    var daysInMonth = new Date(vm.getFullYear(), vm.getMonth() + 1, 0).getDate();
    var isThisMonth = monthShift === 0;
    var daysGone = isThisMonth ? new Date().getDate() : daysInMonth;
    var perDay = monthTotal / Math.max(1, daysGone);
    var leftDays = Math.max(0, daysInMonth - daysGone);
    var perDayLeft = (budget && !over && leftDays) ? (budget - monthTotal) / leftDays : 0;

    var catBars = '';
    var keys = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    for (var k = 0; k < keys.length; k++) {
      var p = monthTotal ? byCat[keys[k]] / monthTotal : 0;
      catBars += '<div style="margin-top:9px"><div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600">' +
        '<span>' + A.esc(catLabel(keys[k])) + '</span><span>' + A.arNum(Math.round(byCat[keys[k]])) + ' ج</span></div>' +
        '<div class="bar" style="margin-top:5px"><i style="width:' + (p * 100).toFixed(0) + '%;background:' + catColor(keys[k]) + '"></i></div></div>';
    }

    var rows = '';
    for (var j = 0; j < list.length; j++) {
      var e = list[j];
      var dl = e.date === today ? 'اليوم' : A.dateLabel(new Date(e.date + 'T12:00:00'));
      rows += '<div class="task" style="align-items:center">' +
        '<div class="txt"><div style="font-weight:700">' + A.esc(e.note || catLabel(e.cat)) + '</div>' +
        '<div class="task-meta"><span>' + A.esc(dl) + '</span><span>·</span>' +
        '<span class="pill p-tag">' + A.esc(catLabel(e.cat)) + '</span></div></div>' +
        '<div style="font-weight:800;font-size:14.5px;white-space:nowrap">' + A.arNum(Math.round(e.amount)) + ' ج</div>' +
        '<button class="task-more" data-act="expDelete" data-arg="' + App._.esc(JSON.stringify([j])) + '" aria-label="حذف">×</button>' +
        '</div>';
    }
    if (!rows) rows = A.emptyAct('لا توجد مصروفات في هذا الشهر.', 'اضغط + لتسجيل أول مصروف.', 'تسجيل مصروف', 'App.fab()');

    document.getElementById('s-expenses').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(ex.length) + ' عملية · ' + A.esc(arMonth(vm)) + '</div><h1>المصروفات</h1></div>' +
      '<div class="round-btn">' + A.IC.wallet + '</div></div>' +
      '<div class="hero" style="padding:18px">' +
        '<div class="hero-top"><div><div class="lbl">مصروف الشهر</div>' +
        '<div class="name" style="font-size:28px">' + Math.round(monthTotal) + ' <span style="font-size:16px">جنيه</span></div>' +
        '<div class="time" style="font-size:14px">' + (isThisMonth ? 'اليوم: ' + A.arNum(Math.round(todayTotal)) + ' جنيه' : 'متوسط اليوم: ' + A.arNum(Math.round(perDay)) + ' جنيه') + '</div></div>' +
        '<div style="opacity:.9">' + A.IC.wallet.replace('<svg', '<svg width="46" height="46"') + '</div></div>' +
        (budget ? '<div style="position:relative;z-index:1;margin-top:12px">' +
          '<div class="bar" style="background:rgba(255,255,255,.22);margin-top:0"><i style="width:' + Math.min(100, pct * 100).toFixed(0) + '%;background:' + (over ? '#FFB4A8' : '#F2C96D') + '"></i></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-top:6px;opacity:.95">' +
          '<span>' + (over ? 'تجاوزت الميزانية بـ ' + A.arNum(Math.round(monthTotal - budget)) + ' ج' : 'متبقٍّ من الميزانية ' + A.arNum(Math.round(budget - monthTotal)) + ' ج') + '</span>' +
          '<span dir="ltr">' + Math.round(pct * 100) + '%</span></div>' +
          (perDayLeft && !over ? '<div style="font-size:11.5px;opacity:.85;margin-top:3px">يمكنك إنفاق ' + A.arNum(Math.round(perDayLeft)) + ' جنيه يوميًا لبقية الشهر</div>' : '') +
          '</div>' : '<div style="position:relative;z-index:1;margin-top:10px;font-size:12px;opacity:.9">' + A.t('حدّد ميزانية الشهر أدناه لمتابعة إنفاقك') + '</div>') +
      '</div>' +
      '<div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px">' +
        '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft)" data-act="expMonth" data-arg="[-1]" style="font-size:20px;font-weight:800;color:var(--ink)">‹</button>' +
        '<div style="text-align:center"><div style="font-size:14.5px;font-weight:800">' + A.esc(arMonth(vm)) + '</div>' +
        '<div class="muted" style="font-size:11px">' + A.arNum(count) + ' عملية</div></div>' +
        '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft)' + (monthShift === 0 ? ';opacity:.4' : '') + '" data-act="expMonth" data-arg="[1]" style="font-size:20px;font-weight:800;color:var(--ink)">›</button>' +
      '</div>' +
      '<div class="chips">' +
        '<button class="chip' + (exFilter === 'month' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;month&quot;]">' + A.t('شهر واحد') + '</button>' +
        '<button class="chip' + (exFilter === 'all' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;all&quot;]">' + A.t('كل الفترات') + '</button>' +
      '</div>' +
      '<div class="card"><div class="srow"><span>' + A.t('ميزانية الشهر') + '</span>' +
        '<span style="display:flex;align-items:center;gap:8px">' +
        '<input type="number" inputmode="numeric" value="' + (budget || '') + '" placeholder="مثلاً 3000" ' +
        'style="width:110px;border:1px solid var(--line);border-radius:12px;padding:8px;font-family:inherit;font-size:14px;background:var(--field);color:var(--ink);text-align:center" ' +
        'onchange="App.setBudget(this.value)"><span class="muted" style="font-size:12px">جنيه</span></span></div>' +
        '<div class="srow"><span>' + A.t('متوسط الصرف اليومي') + '</span><b>' + A.arNum(Math.round(perDay)) + ' ج</b></div>' +
        '<div class="srow"><span>' + A.t('عدد العمليات') + '</span><b>' + A.arNum(count) + '</b></div>' +
        (keys.length ? '<div class="srow"><span>أعلى فئات الإنفاق</span><b style="color:#E06B5B">' + A.esc(keys[0]) + '</b></div>' : '') +
      '</div>' +
      (catBars ? '<div class="card"><div class="card-h"><h3>التوزيع</h3></div>' + catBars + '</div>' : '') +
      '<div class="card" style="padding:6px 16px">' + rows + '</div>' +
      '<div style="height:14px"></div>';
  };

  App.expFilter = function (f) { exFilter = f; A.render(); };
  App.expMonth = function (n) {
    monthShift += n;
    if (monthShift > 0) monthShift = 0;
    A.render();
  };
  App.setBudget = function (v) {
    var n = parseFloat(v);
    S().settings.budget = (!n || n < 0) ? 0 : Math.round(n);
    A.save(); A.render();
    A.toast(S().settings.budget ? 'حُفظت الميزانية' : 'أُزيلت الميزانية');
  };
  App.expDelete = function (i) {
    var s = S();
    var list = s.expenses.filter(function (e) { return exFilter === 'all' || monthKey(e.date) === viewKey(); });
    var e = list[i]; if (!e) return;
    s.expenses = s.expenses.filter(function (x) { return x.id !== e.id; });
    A.save(); A.render(); A.toast('تم الحذف');
  };
  var expCat = 'أكل';
  App.addExpenseSheet = function () {
    expCat = 'أكل';
    A.openSheet('<h3>مصروف جديد</h3>' +
      '<input type="number" id="exa" placeholder="المبلغ بالجنيه…" inputmode="numeric">' +
      '<div class="row2" id="exCats">' + CATS.map(function (c, i) {
        return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-c="' + c[0] + '" data-act="pickExpCat" data-arg="[&quot;@el&quot;]">' + catLabel(c[0]) + '</button>';
      }).join('') + '</div>' +
      '<input type="text" id="exn" placeholder="فيمَ أُنفِق؟ (اختياري)">' +
      '<button class="go" data-act="saveExpense" data-arg="[]">حفظ</button>');
    setTimeout(function () { var el = document.getElementById('exa'); if (el) el.focus(); }, 60);
  };
  App.pickExpCat = function (b) {
    expCat = b.getAttribute('data-c');
    var all = document.querySelectorAll('#exCats .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };
  App.saveExpense = function () {
    var v = parseFloat(document.getElementById('exa').value);
    if (!v || v <= 0) { A.toast('اكتب المبلغ'); return; }
    var s = S();
    s.expenses.unshift({
      id: A.id(), amount: Math.round(v * 100) / 100, cat: expCat,
      note: (document.getElementById('exn').value || '').trim(), date: A.today()
    });
    A.save(); A.closeSheet(); A.render();
    var budget = s.settings.budget || 0;
    if (budget) {
      var mk = A.today().slice(0, 7), tot = 0;
      for (var i = 0; i < s.expenses.length; i++) if (monthKey(s.expenses[i].date) === mk) tot += s.expenses[i].amount;
      if (tot > budget) A.toast('تنبيه: تجاوزت ميزانية الشهر');
      else A.toast('تم التسجيل');
    } else A.toast('تم التسجيل');
  };
})();
