/* Khaled Yousry — تقويم الصلاة الشهري: جدول الشهر كله بمواقيت الخمس،
   بيتحسب بنفس حساب التطبيق لنفس البلد والطريقة، والشهر بيتنقل بالأسهم. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var offset = 0;   /* 0 = الشهر الحالي، -1 اللي فات، +1 الجاي */

  function monthTitle(d) {
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return T(months[d.getMonth()]) + ' ' + A.arNum(d.getFullYear());
  }

  function tableHTML() {
    var base = new Date();
    var d0 = new Date(base.getFullYear(), base.getMonth() + offset, 1);
    var days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    var todayKey = A.today();
    var cols = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];

    var h = '<div class="card"><div class="card-h" style="align-items:center">' +
      '<button class="mini-ic" data-act="pcMonth" data-arg="' + App._.esc(JSON.stringify([-1])) + '" aria-label="' + T('الشهر السابق') + '">‹</button>' +
      '<h3 style="font-size:15px">' + esc(monthTitle(d0)) + '</h3>' +
      '<button class="mini-ic" data-act="pcMonth" data-arg="' + App._.esc(JSON.stringify([1])) + '" aria-label="' + T('الشهر التالي') + '">›</button>' +
      '</div>' +
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">' +
      '<thead><tr><th style="padding:6px 4px;text-align:start;color:var(--muted2)">' + T('اليوم') + '</th>' +
      cols.map(function (c) { return '<th style="padding:6px 4px;color:var(--muted2);font-weight:700">' + T(c[1]) + '</th>'; }).join('') +
      '</tr></thead><tbody>';

    for (var day = 1; day <= days; day++) {
      var dt = new Date(d0.getFullYear(), d0.getMonth(), day);
      var key = A.ymd(dt);
      var isToday = key === todayKey;
      var t;
      try { t = A.timesFor(dt); } catch (e) { t = null; }
      h += '<tr style="' + (isToday ? 'background:var(--teal-tint)' : '') + '">' +
        '<td style="padding:6px 4px;font-weight:800;white-space:nowrap">' + A.arNum(day) +
          ' <span class="muted" style="font-size:10.5px;font-weight:600">' + T(A.dayLetter(dt.getDay())) + '</span></td>' +
        cols.map(function (c) {
          return '<td style="padding:6px 4px;white-space:nowrap;text-align:center">' + (t ? esc(A.fmtT(t[c[0]])) : '—') + '</td>';
        }).join('') + '</tr>';
    }
    return h + '</tbody></table></div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:8px">' + T('الحساب بنفس طريقة التطبيق لنفس البلد؛ الأوقات تقديرية للتنظيم.') + '</div></div>';
  }

  var prev = App.screens.prayer;
  App.screens.prayer = function () {
    if (prev) prev.apply(null, arguments);
    try {
      var host = document.getElementById('s-prayer');
      if (!host) return;
      var old = document.getElementById('pcWrap');
      if (old) old.remove();
      var box = document.createElement('div');
      box.id = 'pcWrap';
      box.innerHTML = tableHTML() + '<div style="height:12px"></div>';
      host.appendChild(box);
    } catch (e) {}
  };

  App.action('pcMonth', function (arg) {
    var d = +App._.arg1(arg) || 0;
    offset += d;
    if (offset > 6) offset = 6;
    if (offset < -24) offset = -24;
    A.render();
  });
})();
