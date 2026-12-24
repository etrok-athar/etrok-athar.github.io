/* Khaled Yousry — وحدة القرآن والورد اليومي.
   اتقصّت من app.js كوحدة مستقلة: نفس المنطق، وكل اللي بتستخدمه
   من التطبيق بتاخده من App._ */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }

  /* ---------- quran / wird ---------- */
  function wirdDays() {
    var w = S().wird;
    if (!w.days) {
      w.days = {};
      if (w.date && w.pages) w.days[w.date] = w.pages;
    }
    return w.days;
  }
  function wirdStreak() {
    var days = wirdDays(), n = 0, d = new Date();
    for (var i = 0; i < 400; i++) {
      var k = A.ymd(d);
      if ((days[k] || 0) > 0) n++;
      else if (i > 0) break;
      d = A.addDays(d, -1);
    }
    return n;
  }
  function wirdTotal() {
    var days = wirdDays(), n = 0;
    for (var k in days) n += days[k] || 0;
    return n;
  }

  App.screens.quran = function () {
    var s = S(), w = s.wird;
    var days = wirdDays();
    if (w.date !== A.today()) { w.date = A.today(); w.pages = days[A.today()] || 0; A.save(); }
    var pct = Math.min(1, w.pages / Math.max(1, w.target));
    var inner = '<div class="big" style="font-size:30px">' + A.arNum(w.pages) + '</div><div class="small">من ' + A.arNum(w.target) + '</div>';
    var streak = wirdStreak();
    var last = s.mushaf && s.mushaf.mark;
    document.getElementById('s-quran').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.dateLabel() + ' · متتابع ' + A.arNum(streak) + ' يوم</div><h1>ورد القرآن</h1></div>' +
      '<div class="round-btn">' + A.IC.book + '</div></div>' +
      '<div class="card" style="text-align:center;padding:22px 16px">' +
        '<div style="display:flex;justify-content:center">' +
        A.ring(pct, 150, 11, 'var(--alt-accent,#2A8C70)', 'var(--line)', inner).replace('class="ring"', 'class="ring" style="width:150px;height:150px"') +
        '</div>' +
        '<div style="font-size:15px;font-weight:700;margin-top:14px">' +
          (w.pages >= w.target ? 'أتممت ورد اليوم، بارك الله فيك' : (function () { var l = Math.max(0, w.target - w.pages); return l === 1 ? 'تبقّت صفحة واحدة لإتمام الورد' : (l === 2 ? 'تبقّت صفحتان لإتمام الورد' : 'متبقٍّ ' + A.arNum(l) + ' صفحات لإتمام الورد'); })()) + '</div>' +
        '<div style="display:flex;gap:10px;margin-top:16px">' +
          '<button class="btn-line" style="flex:1" data-act="wirdStep" data-arg="[-1]">− صفحة</button>' +
          '<button class="btn-teal" style="flex:1.4" data-act="wirdStep" data-arg="[1]">+ صفحة</button>' +
        '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px" data-act="go" data-arg="[&quot;mushaf&quot;]">افتح المصحف للقراءة</button>' +
      '</div>' +
      (last && window.QURAN && window.QURAN.s ? '<div class="card" style="background:var(--teal-tint);cursor:pointer" data-act="mushafOpenAt" data-arg="[&quot; + last.s + &quot;, &quot; + last.a + &quot;]">' +
        '<div class="card-h" style="margin-bottom:2px"><h3 style="font-size:15px">آخر موضع قراءة</h3><span class="pill p-low">علامة</span></div>' +
        '<div style="font-size:13.5px;font-weight:700">' + A.esc(window.QURAN.s[last.s][0]) + ' · آية ' + A.arNum(last.a + 1) + '</div></div>' : '') +
      '<div class="card"><div class="card-h"><h3>الورد اليومي</h3></div>' +
        '<div class="srow"><span>هدف الورد اليومي</span>' +
        '<select onchange="App.setWird(this.value)">' +
        [1, 2, 3, 5, 10, 20].map(function (n) { return '<option value="' + n + '"' + (w.target === n ? ' selected' : '') + '>' + A.arNum(n) + ' صفحة</option>'; }).join('') +
        '</select></div>' +
        '<div class="srow"><span>أيام متتابعة</span><b style="color:var(--teal)">' + A.arNum(streak) + ' يوم</b></div>' +
        '<div class="srow"><span>إجمالي ما قرأته</span><b>' + A.arNum(wirdTotal()) + ' صفحة</b></div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>نصيحة</h3></div>' +
      '<div class="muted" style="font-size:13.5px;line-height:1.9">ورد قليل دائم خير من ورد كثير منقطع. تكفي صفحة يوميًا، وقد قال النبي ﷺ قال: «أحب الأعمال إلى الله أدومها وإن قل».' +
      '</div></div>' +
      '<div style="height:14px"></div>';
  };

  App.wirdStep = function (n) {
    var w = S().wird, days = wirdDays(), t = A.today();
    var cur = days[t] || 0;
    var next = Math.max(0, cur + n);
    days[t] = next;
    w.pages = next; w.date = t;
    if (n > 0) { try { App.haptic(20); } catch (e) {} }
    A.save(); A.render();
    if (next >= w.target && cur < w.target) A.toast('أتممت ورد اليوم، تقبّل الله منك');
  };
  App.setWird = function (v) { S().wird.target = +v; A.save(); A.render(); };

})();
