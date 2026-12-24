/* Khaled Yousry — «المطلوب النهارده» + متابعة الورد والختمة في المصحف
   كارت واحد تحت كارت الصلاة: اللي فاضل من أذكار الفترة الحالية، واللي فاضل من ورد اليوم.
   البند بيتشال أول ما يخلص. ومفيش أي عدّاد جديد: كل الأرقام من مخزن موجود أصلًا. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var CATNAME = { morning: 'الصباح', evening: 'المساء', night: 'النوم', after: 'بعد الصلاة' };
  var PAGES = 604;

  /* الفترة الحالية زي ما التطبيق بيحسبها، وأذكار النوم كمان بعد الثامنة مساءً */
  function catNow() { return new Date().getHours() >= 16 ? 'evening' : 'morning'; }
  /* أذكار النوم بتحين بعد دخول وقت العشاء، وبتفضل لحد الفجر */
  function nightDue() {
    var pi = A.prayerInfo(), now = new Date(), isha = null, fajr = null;
    for (var i = 0; i < pi.list.length; i++) {
      if (pi.list[i].k === 'isha') isha = pi.list[i];
      if (pi.list[i].k === 'fajr') fajr = pi.list[i];
    }
    if (!isha || !fajr) return new Date().getHours() >= 20;
    return now >= isha.at || now < fajr.at;
  }
  function dueCats() {
    var out = [catNow()];
    if (nightDue() && out.indexOf('night') < 0) out.push('night');
    return out;
  }

  function adhCount(c) {
    var s = S(), d = A.today();
    var rec = (s.adhkar && s.adhkar[d] && s.adhkar[d][c]) || { done: [] };
    var total = ((window.ADHKAR || {})[c] || []).length;
    return { done: (rec.done || []).length, total: total };
  }
  function pageWord(n) { return n === 1 ? 'صفحة' : (n === 2 ? 'صفحتين' : 'صفحات'); }

  /* ---------- كارت الرئيسية ---------- */
  App.dailyCard = function () {
    var cats = dueCats();
    var w = S().wird || { pages: 0, target: 5 };
    var days = (w.days && w.days[A.today()]) || 0;
    var pages = Math.max(w.pages || 0, days);
    var left = Math.max(0, (w.target || 0) - pages);
    var need = 0, have = 0, rows = '';

    for (var ci = 0; ci < cats.length; ci++) {
      var c = cats[ci], ad = adhCount(c);
      if (!ad.total) continue;
      var adLeft = Math.max(0, ad.total - ad.done);
      need++;
      if (!adLeft) { have++; continue; }
      rows += '<button class="dc-row" data-act="dailyAdh" data-arg="[&quot;' + c + '&quot;]">' +
        '<span class="dc-ic">' + A.IC.icAdhkar + '</span>' +
        '<span class="dc-t"><b>أذكار ' + CATNAME[c] + '</b>' +
        '<span class="dc-s">باقي ' + A.arNum(adLeft) + ' من ' + A.arNum(ad.total) + '</span></span>' +
        '<span class="dc-go">‹</span></button>';
    }
    need++;
    if (!left) have++;
    else rows += '<button class="dc-row" data-act="go" data-arg="[&quot;quran&quot;]">' +
      '<span class="dc-ic">' + A.IC.icWird + '</span>' +
      '<span class="dc-t"><b>ورد القرآن</b>' +
      '<span class="dc-s">' + (left === 1 ? 'فاضلة صفحة واحدة من ' + A.arNum(w.target)
        : 'فاضل ' + (left === 2 ? 'صفحتين' : A.arNum(left) + ' صفحات') + ' من ' + A.arNum(w.target)) + '</span></span>' +
      '<span class="dc-go">‹</span></button>';

    if (!rows) {
      return '<div class="card dc-card dc-done">' +
        '<span class="dc-check">' + A.IC.check + '</span>' +
        '<div class="dc-t"><b>أتممت أذكار اليوم وورد اليوم</b>' +
        '<span class="dc-s">تقبّل الله منك</span></div></div>';
    }
    return '<div class="card dc-card">' +
      '<div class="card-h"><h3>المطلوب النهارده</h3>' +
      '<span class="pill p-mid">' + A.arNum(have) + ' من ' + A.arNum(need) + '</span></div>' +
      rows + '</div>';
  };

  App.dailyAdh = function (c) {
    if (App.adhkarCat) App.adhkarCat(c || catNow());
    App.go('adhkar');
  };

  /* ---------- الورد والختمة جوّه المصحف ---------- */
  App.contCard = function () {
    var s = S(), w = s.wird || {}, k = (s.mushaf && s.mushaf.khatma) || {};
    var kp = Math.min(PAGES, (k.pages || 0) + 1);
    var wl = w.pos ? 'صفحة ' + A.arNum(w.pos) : 'لسه مش متحدد';
    return '<div class="card" style="background:var(--teal-tint)">' +
      '<div class="card-h" style="margin-bottom:9px"><h3 style="font-size:15px">متابعة</h3>' +
      '<span class="pill p-low">ورد وختمة</span></div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-teal" style="flex:1;padding:10px 6px;font-size:13px;line-height:1.5" data-act="contWird" data-arg="[]">كمّل الورد' +
          '<br><span style="font-size:11.5px;font-weight:600;opacity:.9">' + wl + '</span></button>' +
        '<button class="btn-line" style="flex:1;padding:10px 6px;font-size:13px;line-height:1.5" data-act="contKhatma" data-arg="[]">كمّل الختمة' +
          '<br><span style="font-size:11.5px;font-weight:600;opacity:.75">صفحة ' + A.arNum(kp) + '</span></button>' +
      '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:8px;padding:8px;font-size:12.5px" data-act="wirdFix" data-arg="[]">تصحيح عدّ الورد</button>' +
      '</div>';
  };

  App.contWird = function () {
    var w = S().wird || (S().wird = {});
    var p = w.pos || 0;
    if (!p) { w.pos = 1; A.save(); p = 1; }
    App.openPage(p);
  };

  App.contKhatma = function () {
    var k = (S().mushaf && S().mushaf.khatma) || { pages: 0 };
    App.openPage(Math.min(PAGES, (k.pages || 0) + 1));
  };

  /* العدّ من القراءة: بيتزوّد واحد لما تفتح الصفحة اللي بعد موضع الورد بالظبط.
     القفز لصفحة بعيدة مبيتحسبش، عشان مايتحسبش لك ٥٠ صفحة بضغطة. */
  App.wirdOnPage = function (n) {
    var s = S(), w = s.wird;
    if (!w || w.auto === false) return;
    if (!w.pos) { w.pos = n; A.save(); return; }
    if (n !== w.pos + 1) return;
    var t = A.today();
    if (!w.days || typeof w.days !== 'object') w.days = {};
    var cur = w.days[t] || 0;
    w.days[t] = cur + 1;
    w.pages = w.days[t];
    w.date = t;
    w.pos = n;
    A.save();
  };

  /* ---------- تصحيح عدّ الورد ---------- */
  App.wirdFix = function () {
    var s = S(), w = s.wird || (s.wird = {}), t = A.today();
    var d = (w.days && w.days[t]) || 0;
    A.openSheet('<h3>تصحيح عدّ الورد</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:6px">' +
      'العدّ بيتزوّد لوحده لما تفتح الصفحة اللي بعد موضع الورد. لو عدّيت أسرع من قراءتك، صحّح من هنا.</div>' +
      '<div class="srow"><span>ورد اليوم</span><b>' + A.arNum(d) + ' ' + pageWord(d) + '</b></div>' +
      '<div class="srow"><span>موضع الورد</span><b>' + (w.pos ? 'صفحة ' + A.arNum(w.pos) : 'لسه مش متحدد') + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
        '<button class="btn-line" style="flex:1" data-act="wirdFixStep" data-arg="[-1]">− صفحة</button>' +
        '<button class="btn-line" style="flex:1" data-act="wirdFixStep" data-arg="[1]">+ صفحة</button>' +
      '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="wirdFixZero" data-arg="[]">تصفير ورد اليوم</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="wirdAuto" data-arg="[]">' +
        (w.auto === false ? 'تشغيل العدّ من القراءة' : 'إيقاف العدّ من القراءة') + '</button>' +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">تم</button>');
  };

  App.wirdFixStep = function (n) {
    var s = S(), w = s.wird, t = A.today();
    if (!w.days) w.days = {};
    var cur = w.days[t] || 0;
    w.days[t] = Math.max(0, cur + n);
    w.pages = w.days[t];
    w.date = t;
    A.save();
    App.wirdFix();
    A.render();
  };

  App.wirdFixZero = function () {
    var s = S(), w = s.wird, t = A.today();
    if (!w.days) w.days = {};
    w.days[t] = 0;
    w.pages = 0;
    w.date = t;
    A.save();
    App.wirdFix();
    A.render();
    A.toast('تصفّر ورد اليوم');
  };

  App.wirdAuto = function () {
    var w = S().wird;
    w.auto = (w.auto === false);
    A.save();
    App.wirdFix();
    A.render();
  };
})();
