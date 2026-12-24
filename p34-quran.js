/* Khaled Yousry — وحدة القرآن والورد اليومي.
   اتقصّت من app.js كوحدة مستقلة: نفس المنطق، وكل اللي بتستخدمه
   من التطبيق بتاخده من App._ */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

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

  /* ---------- وحدات الورد ---------- */
  var UNITS = {
    page: { one: 'صفحة', two: 'صفحتان', few: 'صفحات' },
    face: { one: 'وجه', two: 'وجهان', few: 'أوجه' },
    hizb: { one: 'حزب', two: 'حزبان', few: 'أحزاب' },
    juz: { one: 'جزء', two: 'جزءان', few: 'أجزاء' },
    ayah: { one: 'آية', two: 'آيتان', few: 'آيات' }
  };
  /* الصيغة اللي تيجي بعد الرقم: ١ صفحة · ٢ صفحتان · ٣ صفحات · ١٧ صفحة */
  function uLabel(u, n) {
    var x = UNITS[u] || UNITS.page;
    n = Math.abs(+n || 0);
    if (n === 2) return x.two;
    if (n >= 3 && n <= 10) return x.few;
    return x.one;
  }
  function uName(u) { return (UNITS[u] || UNITS.page).few; }
  /* مقدار جاهز للعرض: صفحة · صفحتين · ٣ صفحات · ١٥ صفحة (بيشيل الرقم في ١ و٢) */
  function uPhrase(u, n) {
    n = Math.abs(+n || 0);
    var x = UNITS[u] || UNITS.page;
    if (n === 0) return '٠ ' + x.few;
    if (n === 1) return x.one;
    if (n === 2) return x.two.replace(/ان$/, 'ين');
    return A.arNum(n) + ' ' + uLabel(u, n);
  }
  function uShort(u) { return (UNITS[u] || UNITS.page).one; }
  /* نفس المقدار لكن مترجم: «صفحتين» / «2 pages» */
  function UP(u, n) {
    if (A.isRtl()) return uPhrase(u, n);
    n = Math.abs(+n || 0);
    if (n === 0) return '0 ' + A.t(uName(u));
    if (n === 1) return A.t(uShort(u));
    if (n === 2) return A.t((UNITS[u] || UNITS.page).two);
    return A.arNum(n) + ' ' + A.t(uName(u));
  }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }

  /* ---------- الخطة ---------- */
  function planOf() {
    var w = S().wird;
    if (!w.plan) w.plan = { unit: 'page', total: 60, days: 30, start: A.today(), amount: 2 };
    var p = w.plan;
    if (!UNITS[p.unit]) p.unit = 'page';
    if (!(p.days > 0)) p.days = 30;
    if (!(p.total > 0)) p.total = 60;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.start || '')) p.start = A.today();
    if (!(p.amount > 0)) p.amount = Math.max(1, Math.ceil(p.total / p.days));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.since || '')) p.since = p.start;
    return p;
  }
  function dayDiff(a, b) {
    var da = new Date(a + 'T00:00:00'), db = new Date(b + 'T00:00:00');
    if (isNaN(da) || isNaN(db)) return 0;
    return Math.round((db - da) / 86400000);
  }
  function dayKey(start, i) { return A.ymd(A.addDays(new Date(start + 'T00:00:00'), i)); }

  function planStats() {
    var p = planOf(), days = wirdDays(), t = A.today();
    var idx = Math.max(0, dayDiff(p.start, t));   /* أيام عدت من البداية (من غير النهارده) */
    /* الفايت بيتحسب من آخر توزيع/تعديل، مش من أول الخطة، عشان ميفضلش يتكرر */
    var from = Math.max(0, dayDiff(p.start, p.since || p.start));
    var deficit = 0, doneBefore = 0, missedDays = 0;
    for (var i = 0; i < idx; i++) {
      var got = days[dayKey(p.start, i)] || 0;
      if (i < from) { doneBefore += got; continue; }
      doneBefore += got;
      if (got < p.amount) { deficit += p.amount - got; missedDays++; }
    }
    var todayGot = days[t] || 0;
    var remain = Math.max(1, p.days - idx);
    var sug = p.amount + Math.ceil(deficit / remain);
    return {
      p: p, idx: idx, deficit: deficit, missedDays: missedDays, remain: remain,
      sug: sug, done: doneBefore + todayGot, todayGot: todayGot
    };
  }

  /* ---------- سجل القراءة الفعلي ---------- */
  function logOf() {
    var w = S().wird;
    if (!w.log) w.log = [];
    return w.log;
  }
  function addLog(v, unit) {
    var w = S().wird, log = logOf(), d = new Date();
    log.push({ d: A.ymd(d), at: A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()), v: +v, u: unit || planOf().unit });
    if (log.length > 300) w.log = log.slice(-300);
  }

  /* ---------- الشاشة ---------- */
  App.screens.quran = function () {
    var s = S(), w = s.wird;
    var days = wirdDays();
    var p = planOf();
    if (w.date !== A.today()) { w.date = A.today(); w.pages = days[A.today()] || 0; A.save(); }
    var st = planStats();
    var target = p.amount;
    var pct = Math.min(1, w.pages / Math.max(1, target));
    var inner = '<div class="big" style="font-size:30px">' + A.arNum(w.pages) + '</div><div class="small">' + (A.isRtl() ? 'من ' + uPhrase(p.unit, target) : UP(p.unit, target)) + '</div>';
    var streak = wirdStreak();
    var last = s.mushaf && s.mushaf.mark;
    var log = logOf();

    var h = '<div class="hdr"><div><div class="sub">' + A.dateLabel() + ' · متتابع ' + A.arNum(streak) + ' يوم</div><h1>' + T('ورد القرآن') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.book + '</div></div>';

    h += '<div class="card" style="text-align:center;padding:22px 16px">' +
      '<div style="display:flex;justify-content:center">' +
      A.ring(pct, 150, 11, 'var(--alt-accent,#2A8C70)', 'var(--line)', inner).replace('class="ring"', 'class="ring" style="width:150px;height:150px"') +
      '</div>' +
      '<div style="font-size:15px;font-weight:700;margin-top:14px">' +
        (w.pages >= target ? T('أتممت ورد اليوم، بارك الله فيك') : TF('متبقٍّ {u} لإتمام الورد', { u: UP(p.unit, Math.max(0, target - w.pages)) })) + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:16px">' +
        '<button class="btn-line" style="flex:1" data-act="wirdStep" data-arg="[-1]">− ' + T(uShort(p.unit)) + '</button>' +
        '<button class="btn-teal" style="flex:1.4" data-act="wirdStep" data-arg="[1]">+ ' + T(uShort(p.unit)) + '</button>' +
      '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="wirdLogSheet">' + T('سجّل قراءة') + '</button>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="go" data-arg="[&quot;mushaf&quot;]">' + T('افتح المصحف للقراءة') + '</button>' +
    '</div>';

    /* الفايت + إعادة التوزيع */
    if (st.deficit > 0) {
      h += '<div class="card" style="background:var(--teal-tint)">' +
        '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15px">' + T('فايت من الورد') + '</h3><span class="pill p-mid">' + TF('{n} يوم', { n: A.arNum(st.missedDays) }) + '</span></div>' +
        '<div style="font-size:13.5px;line-height:1.9">' +
          TF('فايت عليك {u} من أول الخطة.', { u: UP(p.unit, st.deficit) }) +
        '<br>' + TF('لو وزّعتها على الـ {d} يوم الباقية، تبقى {u} في اليوم.', { d: A.arNum(st.remain), u: UP(p.unit, st.sug) }) + '</div>' +
        '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="wirdRedistribute">' + T('وزّع الفايت على الباقي') + '</button>' +
      '</div>';
    }

    /* الخطة */
    h += '<div class="card"><div class="card-h"><h3>' + T('خطة الورد') + '</h3>' +
      '<button class="pill p-low" data-act="wirdPlanSheet">' + T('تعديل') + '</button></div>' +
      '<div class="srow"><span>' + T('الوحدة') + '</span><b>' + T(uName(p.unit)) + '</b></div>' +
      '<div class="srow"><span>' + T('المقدار اليومي') + '</span><b>' + UP(p.unit, p.amount) + '</b></div>' +
      '<div class="srow"><span>' + T('المدة') + '</span><b>' + TF('{n} يوم', { n: A.arNum(p.days) }) + '</b></div>' +
      '<div class="srow"><span>' + T('البداية') + '</span><b dir="ltr">' + esc(A.arDigits(p.start)) + '</b></div>' +
      '<div class="srow"><span>' + T('الإجمالي المخطط') + '</span><b>' + UP(p.unit, p.total) + '</b></div>' +
      '<div class="srow"><span>' + T('خلصت من الخطة') + '</span><b style="color:var(--teal)">' + A.arNum(st.done) + ' / ' + A.arNum(p.total) + '</b></div>' +
      '<div class="bar" style="margin-top:8px"><i style="width:' + (Math.min(1, st.done / Math.max(1, p.total)) * 100).toFixed(0) + '%"></i></div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('اليوم {a} من {b} · باقي {c} يوم', { a: A.arNum(Math.min(st.idx + 1, p.days)), b: A.arNum(p.days), c: A.arNum(st.remain) }) + '</div>' +
    '</div>';

    /* سجل القراءة */
    h += '<div class="card"><div class="card-h"><h3>' + T('سجل القراءة') + '</h3>' +
      '<button class="pill p-low" data-act="wirdLogSheet">' + T('+ تسجيل') + '</button></div>';
    if (!log.length) {
      h += '<div class="muted" style="font-size:13px;line-height:1.9">' + T('لسه مفيش تسجيلات. كل قراءة بتتسجل بتاريخها ووقتها، عشان تشوف قراءتك الفعلية مش الهدف بس.') + '</div>';
    } else {
      var shown = log.slice(-8).reverse();
      for (var i = 0; i < shown.length; i++) {
        var e = shown[i];
        h += '<div class="srow" style="align-items:center"><span>' + esc(A.arDigits(e.d)) + ' <span class="muted" dir="ltr">' + esc(A.arDigits(e.at || '')) + '</span>' +
          (e.n ? '<div class="muted" style="font-size:11.5px">' + esc(e.n) + '</div>' : '') + '</span>' +
          '<b>' + UP(e.u || p.unit, e.v) + '</b></div>';
      }
      h += '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('آخر {n} تسجيل من {m} · إجمالي {k} {u}', { n: A.arNum(shown.length), m: A.arNum(log.length), k: A.arNum(wirdTotal()), u: UP(p.unit, wirdTotal()) }) + '</div>';
    }
    h += '</div>';

    if (last && window.QURAN && window.QURAN.s) {
      h += '<div class="card" style="background:var(--teal-tint);cursor:pointer" data-act="mushafOpenAt" data-arg="' + App._.esc(JSON.stringify([last.s,last.a])) + '">' +
        '<div class="card-h" style="margin-bottom:2px"><h3 style="font-size:15px">' + T('آخر موضع قراءة') + '</h3><span class="pill p-low">' + T('علامة') + '</span></div>' +
        '<div style="font-size:13.5px;font-weight:700">' + A.esc(window.QURAN.s[last.s][0]) + ' · آية ' + A.arNum(last.a + 1) + '</div></div>';
    }

    /* مؤقت المراجعة هنا كمان مش في صفحة المصحف بس (طلب خالد) */
    if (App.reviewCardHTML) h += App.reviewCardHTML('rvWird');

    h += '<div class="card"><div class="card-h"><h3>' + T('نصيحة') + '</h3></div>' +
      '<div class="muted" style="font-size:13.5px;line-height:1.9">' + T('ورد قليل دائم خير من ورد كثير منقطع. تكفي صفحة يوميًا، وقد قال النبي ﷺ قال: «أحب الأعمال إلى الله أدومها وإن قل».') +
      '</div></div>' +
      '<div style="height:14px"></div>';

    document.getElementById('s-quran').innerHTML = h;
  };

  /* ---------- تسجيل التقدم ---------- */
  App.wirdStep = function (n) {
    var w = S().wird, days = wirdDays(), t = A.today();
    var cur = days[t] || 0;
    var next = Math.max(0, cur + n);
    days[t] = next;
    w.pages = next; w.date = t;
    if (n > 0) {
      try { App.haptic(20); } catch (e) {}
      addLog(n);
    }
    A.save(); A.render();
    if (next >= planOf().amount && cur < planOf().amount) A.toast(T('أتممت ورد اليوم، تقبّل الله منك'));
  };
  App.action('wirdTarget', function (arg) { S().wird.target = +arg; A.save(); A.render(); });

  /* تسجيل قراءة بمقدار مخصص */
  App.action('wirdLogSheet', function () {
    var p = planOf();
    A.openSheet('<h3>' + T('تسجيل قراءة') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + TF('اكتب اللي قرأته فعلًا، والمقدار بالـ{u}.', { u: T(uName(p.unit)) }) + '</div>' +
      '<label class="ob-lbl">' + T('المقدار') + '</label>' +
      '<input class="ob-in" id="wlV" type="number" inputmode="numeric" min="1" value="' + p.amount + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('ملاحظة (اختياري)') + '</label>' +
      '<input class="ob-in" id="wlN" type="text" placeholder="' + T('مثال: من سورة الكهف') + '">' +
      '<button class="go" style="margin-top:12px" data-act="wirdLogSave">' + T('حفظ التسجيل') + '</button>');
  });
  App.action('wirdLogSave', function () {
    var v = +(document.getElementById('wlV').value || 0);
    var note = (document.getElementById('wlN').value || '').trim();
    if (!(v > 0)) { A.toast(T('اكتب مقدار أكبر من صفر')); return; }
    var w = S().wird, days = wirdDays(), t = A.today();
    var cur = days[t] || 0;
    days[t] = cur + v;
    w.pages = days[t]; w.date = t;
    addLog(v);
    if (note) { var log = logOf(); log[log.length - 1].n = note; }
    A.save(); A.closeSheet(); A.render();
    A.toast(TF('اتسجل {u}', { u: UP(planOf().unit, v) }));
  });

  /* تعديل الخطة */
  App.action('wirdPlanSheet', function () {
    var p = planOf();
    A.openSheet('<h3>' + T('خطة الورد') + '</h3>' +
      '<label class="ob-lbl">' + T('الوحدة') + '</label>' +
      '<select class="ob-in" id="wpU">' +
      ['page', 'face', 'hizb', 'juz', 'ayah'].map(function (u) {
        return '<option value="' + u + '"' + (p.unit === u ? ' selected' : '') + '>' + T(uName(u)) + '</option>';
      }).join('') + '</select>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('الإجمالي المخطط') + '</label>' +
      '<input class="ob-in" id="wpT" type="number" inputmode="numeric" min="1" value="' + p.total + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('المدة (أيام)') + '</label>' +
      '<input class="ob-in" id="wpD" type="number" inputmode="numeric" min="1" value="' + p.days + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('تاريخ البداية') + '</label>' +
      '<input class="ob-in" id="wpS" type="text" dir="ltr" value="' + esc(p.start) + '" placeholder="٢٠٢٦-١٢-٢٤">' +
      '<div class="muted" style="font-size:11.5px;margin-top:8px">' + T('المقدار اليومي بيتحسب من الإجمالي ÷ المدة، وتقدر تعدّله بعد كده بالسحب من الفايت.') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="wirdPlanSave">' + T('حفظ الخطة') + '</button>');
  });
  App.action('wirdPlanSave', function () {
    var p = planOf();
    var u = document.getElementById('wpU').value;
    var total = Math.round(+(document.getElementById('wpT').value || 0));
    var d = Math.round(+(document.getElementById('wpD').value || 0));
    /* التاريخ ممكن يتكتب بأرقام عربية-هندية زي ما هو معروض في الشاشة */
    var start = (document.getElementById('wpS').value || '').trim()
      .replace(/[\u0660-\u0669]/g, function (c) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)); });
    if (!(total > 0)) { A.toast(T('الإجمالي لازم يكون أكبر من صفر')); return; }
    if (!(d > 0)) { A.toast(T('المدة لازم تكون يوم على الأقل')); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || isNaN(new Date(start + 'T00:00:00'))) { A.toast(T('التاريخ بالشكل ٢٠٢٦-١٢-٢٤')); return; }
    p.unit = UNITS[u] ? u : 'page';
    p.total = total; p.days = d; p.start = start;
    p.amount = Math.max(1, Math.ceil(total / d));
    p.since = start;
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظت الخطة'));
  });

  /* توزيع الفايت على الأيام الباقية */
  App.action('wirdRedistribute', function () {
    var st = planStats();
    if (!(st.deficit > 0)) { A.toast(T('مفيش فايت')); return; }
    st.p.amount = st.sug;
    st.p.since = A.today();
    A.save(); A.render();
    A.toast(TF('بقى الورد {u} في اليوم', { u: UP(st.p.unit, st.sug) }));
  });

})();
