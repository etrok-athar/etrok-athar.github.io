/* Khaled Yousry — العادات: خريطة استمرارية ٩٠ يوم، والحد الأدنى للعادة.
   الخريطة بتميّز تلات حالات: ✓ إنجاز، دايرة فاضية = يوم مستهدف وفات،
   منقّط = يوم مش مستهدف. والنسبة بتتحسب من الأيام المستهدفة اللي عدّت بس. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  function done(h, day) {
    if (!h) return false;
    if (h.kind === 'count') return ((h.log && h.log[day]) || 0) >= (h.min || h.target || 1);
    if (h.kind === 'med') {
      var ds = h.doses || [];
      if (!ds.length) return false;
      var tk = (h.taken && h.taken[day]) || {};
      for (var i = 0; i < ds.length; i++) if (!tk[ds[i].id]) return false;
      return true;
    }
    return !!(h.days && h.days[day]);
  }
  function isTarget(h, day) {
    var w = h && h.week;
    if (!w || !w.length || w.length >= 7) return true;
    return w.indexOf(new Date(day + 'T12:00:00').getDay()) >= 0;
  }
  function val(h, day) { return (h.log && h.log[day]) || 0; }

  function mapHTML(h) {
    var today = new Date();
    var cells = [], doneN = 0, targetN = 0;
    var start = A.addDays(today, -89);
    var html = '';
    for (var i = 0; i < 90; i++) {
      var d = A.addDays(start, i);
      var k = A.ymd(d);
      var tgt = isTarget(h, k);
      var on = tgt && done(h, k);
      if (tgt) { targetN++; if (on) doneN++; }
      var bg = on ? 'var(--teal)' : (tgt ? 'transparent' : 'var(--line)');
      var bd = on ? 'var(--teal)' : (tgt ? 'var(--line)' : 'transparent');
      var inner = on ? '<span style="font-size:10px;line-height:1;color:#fff">✓</span>' : '';
      var dash = (!tgt) ? 'border-style:dashed;' : '';
      html += '<span title="' + esc(k) + '" style="display:flex;align-items:center;justify-content:center;height:18px;border-radius:5px;border:1.5px solid ' + bd + ';background:' + bg + ';' + dash + '">' + inner + '</span>';
    }
    var pct = targetN ? Math.round(doneN / targetN * 100) : 0;
    return {
      grid: html,
      pct: pct,
      doneN: doneN,
      targetN: targetN
    };
  }

  App.action('habitLog', function (arg) {
    var i = +App._.arg1(arg);
    var h = (S().habits || [])[i];
    if (!h) return;
    var m = mapHTML(h);
    var rows = '';
    if (h.kind === 'count') {
      var last7 = '';
      for (var d = 6; d >= 0; d--) {
        var k = A.ymd(A.addDays(new Date(), -d));
        var v = val(h, k);
        last7 += '<span class="pill ' + (v >= (h.min || h.target || 1) ? 'p-low' : 'p-tag') + '" style="min-width:26px;justify-content:center">' + A.arNum(v) + '</span>';
      }
      rows = '<div style="margin-top:8px"><div class="muted" style="font-size:11.5px;font-weight:700;margin-bottom:5px">' + T('آخر ٧ أيام') + '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap">' + last7 + '</div></div>';
    }
    A.openSheet('<h3>' + esc(h.t) + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' +
        TF('{n} يوم مستهدف · {d} إنجاز · {p}%', { n: A.arNum(m.targetN), d: A.arNum(m.doneN), p: A.arNum(m.pct) }) +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(15,1fr);gap:4px;margin:6px 0 10px;direction:ltr">' + m.grid + '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.9">' +
        '<span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--teal);margin-left:4px"></span>' + T('إنجاز') +
        '<span style="display:inline-block;width:10px;height:10px;border-radius:3px;border:1.5px solid var(--line);margin:0 10px 0 4px"></span>' + T('فات') +
        '<span style="display:inline-block;width:10px;height:10px;border-radius:3px;border:1.5px dashed var(--line);background:var(--line);margin:0 10px 0 4px"></span>' + T('يوم مش مستهدف') +
      '</div>' +
      rows +
      '<button class="go ghost" style="margin-top:12px" data-act="habitSettings" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + T('إعدادات العادة') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet">' + T('تمام') + '</button>');
  });

  /* ٨.٣ الحد الأدنى + أيام الاستهداف */
  function openSettings(i) {
    var h = (S().habits || [])[i];
    if (!h) return;
    var week = (h.week && h.week.length && h.week.length < 7) ? h.week : [0, 1, 2, 3, 4, 5, 6];
    var days = [['الأحد', 0], ['الاثنين', 1], ['الثلاثاء', 2], ['الأربعاء', 3], ['الخميس', 4], ['الجمعة', 5], ['السبت', 6]];
    A.openSheet('<h3>' + T('إعدادات العادة') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + esc(h.t) + '</div>' +
      (h.kind === 'count' ?
        '<label class="ob-lbl">' + T('الهدف اليومي') + '</label>' +
        '<input class="ob-in" id="hbT" type="number" inputmode="numeric" min="1" value="' + (h.target || 1) + '">' +
        '<label class="ob-lbl" style="margin-top:10px">' + T('الحد الأدنى للاحتساب') + '</label>' +
        '<input class="ob-in" id="hbM" type="number" inputmode="numeric" min="0" value="' + (h.min || 0) + '" placeholder="' + T('اختياري') + '">' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">' + T('لو وصلت للحد الأدنى يتحسب اليوم إنجاز، حتى لو الهدف أكبر.') + '</div>'
        : '') +
      '<label class="ob-lbl" style="margin-top:12px">' + T('أيام الاستهداف') + '</label>' +
      '<div class="chips" style="flex-wrap:wrap">' +
        days.map(function (x) {
          var on = week.indexOf(x[1]) >= 0;
          return '<button class="chip hbw' + (on ? ' on' : '') + '" data-act="habitWeek" data-arg="' + App._.esc(JSON.stringify([i, x[1]])) + '">' + T(x[0]) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">' + T('الأيام اللي مش مختارة بتظهر منقّطة، ومش بتتحسب فايتة.') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="habitSettingsSave" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + T('حفظ') + '</button>');
  }
  App.action('habitSettings', function (arg) { openSettings(+App._.arg1(arg)); });

  App.action('habitWeek', function (arg) {
    var a = JSON.parse(arg || '[]');
    var i = +a[0], wd = +a[1];
    var h = (S().habits || [])[i];
    if (!h) return;
    var week = (h.week && h.week.length && h.week.length < 7) ? h.week.slice() : [0, 1, 2, 3, 4, 5, 6];
    var at = week.indexOf(wd);
    if (at >= 0) week.splice(at, 1); else week.push(wd);
    if (!week.length) { A.toast(T('لازم يوم واحد على الأقل')); return; }
    h.week = week.sort();
    A.save();
    openSettings(i);   /* الشيت يتعاد بنفس الاختيارات الجديدة */
  });

  App.action('habitSettingsSave', function (arg) {
    var i = +App._.arg1(arg);
    var h = (S().habits || [])[i];
    if (!h) return;
    var tEl = document.getElementById('hbT'), mEl = document.getElementById('hbM');
    if (h.kind === 'count') {
      var t = parseInt((tEl || {}).value, 10);
      var m = parseInt((mEl || {}).value, 10);
      if (t > 0) h.target = t;
      h.min = (m > 0 && m < (h.target || 1)) ? m : 0;
    }
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظت الإعدادات'));
  });
})();
