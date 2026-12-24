/* Khaled Yousry — شاشة الإحصاءات: انتظام الصلاة، خريطة العادات، الورد والختمة، اتجاه المصروفات.
   كل الأرقام بتتحسب من البيانات المحفوظة على الجهاز نفسه. */
(function () {
  'use strict';
  var A = App._;
  var S = function () { return A.state(); };
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  function lastDays(n) {
    var out = [], d = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
      out.push(A.ymd(x));
    }
    return out;
  }

  function prayerStats() {
    var log = S().prayerLog || {}, days = lastDays(30), done = 0, full = 0, cells = [];
    days.forEach(function (d) {
      var o = log[d] || {}, c = 0;
      FARD.forEach(function (k) { if (o[k]) c++; });
      done += c;
      if (c === 5) full++;
      cells.push({ d: d, c: c });
    });
    return { cells: cells, pct: Math.round(done / (30 * 5) * 100), full: full };
  }

  function habitRows() {
    var days = lastDays(30), out = [];
    (S().habits || []).forEach(function (h) {
      var on = 0, cells = days.map(function (d) {
        var v = (h.days || {})[d];
        if (v) on++;
        return v ? 1 : 0;
      });
      out.push({ t: h.t || '', cells: cells, pct: Math.round(on / 30 * 100) });
    });
    return out;
  }

  function moneyRows() {
    var list = S().expenses || [], now = new Date(), out = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
      var sum = 0;
      list.forEach(function (x) {
        if (String(x.date || '').slice(0, 7) === key) sum += Number(x.amount || 0);
      });
      out.push({ key: key, label: A.t(['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][d.getMonth()]), sum: sum });
    }
    return out;
  }

  function bar(v, max, cls) {
    var w = max > 0 ? Math.round(v / max * 100) : 0;
    return '<div class="st-bar"><i style="width:' + w + '%" class="' + (cls || '') + '"></i></div>';
  }

  App.screens.stats = function () {
    var p = prayerStats(), hb = habitRows(), mn = moneyRows();
    var st = S(), w = st.wird || {}, kh = (st.mushaf && st.mushaf.khatma) || {};
    var maxM = 0; mn.forEach(function (m) { if (m.sum > maxM) maxM = m.sum; });

    var h = '<div class="hdr"><div><div class="sub">' + A.t('آخر ٣٠ يوم') + '</div><h1>' + A.t('الإحصاءات') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.flame + '</div></div>';

    /* انتظام الصلاة */
    h += '<div class="card"><div class="card-h"><h3>' + A.t('انتظام الصلاة') + '</h3>' +
      '<span class="pill p-low">' + A.arNum(p.pct) + '%</span></div>' +
      '<div class="st-strip">' + p.cells.map(function (c) {
        var lvl = c.c === 5 ? 'on5' : c.c >= 3 ? 'on3' : c.c >= 1 ? 'on1' : '';
        return '<i class="' + lvl + '" title="' + c.d + ' · ' + A.arNum(c.c) + '"></i>';
      }).join('') + '</div>' +
      '<div class="muted" style="font-size:12px;margin-top:8px">' + A.t('أيام كملت فيها الخمس صلوات') + ': ' + A.arNum(p.full) + '</div></div>';

    /* العادات */
    h += '<div class="card"><div class="card-h"><h3>' + A.t('خريطة العادات') + '</h3>' +
      '<span class="muted" style="font-size:12px">' + A.t('آخر ٣٠ يوم') + '</span></div>';
    if (!hb.length) {
      h += A.emptyAct('لا توجد عادات بعد.', 'أضف عادة عشان تشوف خريطتها هنا.', 'إضافة عادة', "App.go('habits')");
    } else {
      h += hb.map(function (r) {
        return '<div class="st-hrow"><div class="st-hn">' + A.esc(String(r.t).slice(0, 18)) + '</div>' +
          '<div class="st-strip small">' + r.cells.map(function (v) { return '<i class="' + (v ? 'on3' : '') + '"></i>'; }).join('') + '</div>' +
          '<div class="st-hp">' + A.arNum(r.pct) + '%</div></div>';
      }).join('');
    }
    h += '</div>';

    /* الورد والختمة */
    var target = w.target || 5, pages = (w.date === A.today() ? (w.pages || 0) : 0);
    h += '<div class="card"><div class="card-h"><h3>' + A.t('ورد القرآن والختمة') + '</h3></div>' +
      '<div class="st-lbl"><span>' + A.t('ورد اليوم') + '</span><b>' + A.arNum(pages) + ' / ' + A.arNum(target) + '</b></div>' +
      bar(pages, target, 'teal') +
      '<div class="st-lbl" style="margin-top:10px"><span>' + A.t('سلسلة الأيام') + '</span><b>' + A.arNum(w.streak || 0) + '</b></div>' +
      '<div class="st-lbl" style="margin-top:10px"><span>' + A.t('الختمة') + '</span><b>' + A.arNum(kh.pages || 0) + ' / ' + A.arNum(604) + '</b></div>' +
      bar(kh.pages || 0, 604, 'gold') + '</div>';

    /* المصروفات */
    h += '<div class="card"><div class="card-h"><h3>' + A.t('اتجاه المصروفات') + '</h3>' +
      '<span class="muted" style="font-size:12px">' + A.t('آخر ٦ شهور') + '</span></div>' +
      mn.map(function (m) {
        return '<div class="st-mrow"><div class="st-hn">' + A.esc(m.label) + '</div>' +
          bar(m.sum, maxM, 'gold') + '<div class="st-hp">' + A.arNum(Math.round(m.sum)) + '</div></div>';
      }).join('') + '</div>';

    h += '<div style="height:14px"></div>';
    document.getElementById('s-stats').innerHTML = h;
  };
})();
