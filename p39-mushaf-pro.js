/* Khaled Yousry — المصحف: مرجعيات باسم وملاحظة، جلسة مراجعة بمؤقت بيوقف
   الصوت فعلًا، وسجل جلسات بيحسب الوقت اللي الشاشة كانت ظاهرة فيه بس. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  var EDITION = App.MUSHAF_EDITION || 'madinah-604-v1';

  function qstore() {
    var s = S();
    if (!s.quran) s.quran = {};
    if (!s.quran.marks) s.quran.marks = [];
    return s.quran;
  }
  function findMark(n) {
    var m = qstore().marks;
    for (var i = 0; i < m.length; i++) {
      if (m[i].editionId === EDITION && m[i].pageNumber === (+n | 0)) return m[i];
    }
    return null;
  }

  /* ---------- مرجعية باسم وملاحظة ---------- */
  function bookmarkSheet(n, existing) {
    var m = existing || {};
    A.openSheet('<h3>' + T(existing ? 'تعديل المرجعية' : 'مرجعية جديدة') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + TF('صفحة {n}', { n: A.arNum(n) }) + '</div>' +
      '<label class="ob-lbl">' + T('الاسم') + '</label>' +
      '<input class="ob-in" id="bmN" type="text" value="' + esc(m.name || TF('صفحة {n}', { n: A.arNum(n) })) + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('ملاحظة (اختياري)') + '</label>' +
      '<textarea class="ob-in" id="bmNote" rows="3" placeholder="' + T('مثال: أبدأ منها المراجعة') + '">' + esc(m.note || '') + '</textarea>' +
      '<button class="go" style="margin-top:12px" data-act="markSave" data-arg="' + App._.esc(JSON.stringify([n])) + '">' + T('حفظ المرجعية') + '</button>');
  }

  /* علامة الحفظ بقت ضغطة واحدة: تحفظ على طول باسم السورة ورقم الصفحة،
     أو تشيل الحفظ لو الصفحة محفوظة. مفيش أي شيت اسم وملاحظة عند الحفظ —
     التسمية والملاحظة لسه موجودين من أيقونة القلم جنب المرجع في القائمة. */
  App.markPage = function () {
    var n = App.mushafPage ? App.mushafPage() : 0;
    if (!n) return;
    var q = qstore();
    var m = findMark(n);
    if (m) {
      q.marks.splice(q.marks.indexOf(m), 1);
      try { A.save(); } catch (e) { q.marks.unshift(m); A.toast(T('تعذّر الحفظ — جرّب تاني')); return; }
      A.render();
      A.toast(TF('شيلت مرجعية صفحة {n}', { n: A.arNum(n) }));
      return;
    }
    q.marks.unshift({ id: 'bm-' + n + '-' + Date.now(), editionId: EDITION, pageNumber: n, createdAt: A.dateLabel(), at: Date.now() });
    try { A.save(); } catch (e) { q.marks.shift(); A.toast(T('تعذّر الحفظ — جرّب تاني')); return; }
    A.render();
    A.toast(TF('اتحفظت: {x}', { x: App.mushafMarkLabel ? App.mushafMarkLabel(n) : TF('صفحة {n}', { n: A.arNum(n) }) }));
  };
  App.action('markEdit', function (arg) {
    var n = +App._.arg1(arg);
    var m = findMark(n);
    if (!m) return;
    bookmarkSheet(n, m);
  });
  App.action('markSave', function (arg) {
    var n = +App._.arg1(arg);
    if (!n) { A.toast(T('صفحة غير صالحة')); return; }
    var name = (document.getElementById('bmN').value || '').trim();
    var note = (document.getElementById('bmNote').value || '').trim();
    var q = qstore();
    var m = findMark(n);
    if (!m) {
      m = { id: 'bm-' + n + '-' + Date.now(), editionId: EDITION, pageNumber: n, createdAt: A.dateLabel(), at: Date.now() };
      q.marks.unshift(m);
    }
    m.name = name || TF('صفحة {n}', { n: A.arNum(n) });
    m.note = note;
    A.save(); A.closeSheet(); A.render();
    A.toast(T('اتحفظت المرجعية'));
  });

  /* ---------- جلسة المراجعة ---------- */
  /* المؤقت مشترك بين صفحة المصحف والورد اليومي: نفس الحالة، نفس العدّاد،
     فأي مكان بيعرض المدة بيعرض نفس الرقم في نفس اللحظة. */
  var rv = { left: 0, total: 0 };

  function sessions() {
    var s = S();
    if (!s.mushafSessions) s.mushafSessions = [];
    return s.mushafSessions;
  }
  function logSession(kind, sec) {
    if (sec < 30) return;
    var d = new Date();
    var arr = sessions();
    arr.push({ d: A.ymd(d), at: A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()), sec: Math.round(sec), kind: kind });
    if (arr.length > 120) S().mushafSessions = arr.slice(-120);
    try { A.save(); } catch (e) {}
  }
  function mmss(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return A.arNum(m) + ':' + A.arNum(A.pad(s));   /* عربي-هندي زي باقي الصفحة */
  }
  /* الأرقام تتقبل عربي-هندي أو لاتيني، والنتيجة دايمًا دقايق صحيحة */
  function toMin(v) {
    var x = String(v == null ? '' : v).replace(/[\u0660-\u0669]/g, function (c) {
      return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    }).replace(/[^\d]/g, '');
    return x ? Math.max(1, Math.min(180, parseInt(x, 10))) : 0;
  }
  var QUICK = [5, 15, 20, 30];
  function lastMin() { return toMin(S().settings.reviewMin) || 20; }

  /* p بادئة الـid: الكارت بيتعرض في المصحف وفي الورد اليومي، والشاشتين
     موجودين في نفس الصفحة، فلازم كل واحد له id مختلف */
  function reviewCardHTML(p) {
    p = p || 'rv';
    var lm = lastMin();
    var h = '<div class="card" id="' + p + 'Card"><div class="card-h"><h3 style="font-size:15px">' + T('جلسة مراجعة') + '</h3>' +
      (rv.left > 0 ? '<span class="pill p-mid" id="' + p + 'Left">' + mmss(rv.left) + '</span>' : '<span class="pill p-low">' + T('مؤقت') + '</span>') + '</div>';
    if (rv.left > 0) {
      h += '<div style="font-size:30px;font-weight:800;text-align:center;margin:6px 0" id="' + p + 'Big">' + mmss(rv.left) + '</div>' +
        '<div class="bar"><i id="' + p + 'Bar" style="width:' + (100 * (1 - rv.left / Math.max(1, rv.total))).toFixed(1) + '%"></i></div>' +
        '<div class="muted" style="font-size:12px;margin-top:8px">' + T('المؤقت شغال. لو خلص الوقت الصوت بيقف لوحده.') + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px;color:#C4574A" data-act="mshReviewStop">' + T('إنهاء الجلسة') + '</button>';
    } else {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اختار مدة، والوقت بيعدّ بالدقيقة. لما يخلص، التلاوة بتقف لو كانت شغالة.') + '</div>' +
        '<div class="chips" style="margin-top:10px">' +
        QUICK.map(function (m) {
          return '<button class="chip' + (lm === m ? ' on' : '') + '" data-act="mshReviewStart" data-arg="' + App._.esc(JSON.stringify([m])) + '">' + TF('{m} د', { m: A.arNum(m) }) + '</button>';
        }).join('') +
        '<button class="chip" data-act="mshReviewCustom">' + T('مدة مخصصة') + '</button>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('آخر مدة اخترتها: {m} دقيقة', { m: A.arNum(lm) }) + '</div>';
    }
    return h + '</div>';
  }
  App.reviewCardHTML = reviewCardHTML;

  function sessionsCard() {
    var arr = sessions(), h = '';
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('سجل الجلسات') + '</h3>' +
      '<span class="pill p-low">' + T('وقت الشاشة') + '</span></div>';
    if (!arr.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('لسه مفيش جلسات. الوقت بيتحسب بس لما المصحف يكون مفتوح والشاشة شغالة.') + '</div>';
    } else {
      var shown = arr.slice(-7).reverse();
      for (var i = 0; i < shown.length; i++) {
        var e = shown[i];
        var mins = Math.max(1, Math.round(e.sec / 60));
        h += '<div class="srow"><span>' + esc(A.arDigits(e.d)) + ' <span class="muted" dir="ltr">' + esc(A.arDigits(e.at || '')) + '</span></span>' +
          '<b>' + TF('{n} دقيقة', { n: A.arNum(mins) }) + '</b></div>';
      }
      var total = 0;
      for (var j = 0; j < arr.length; j++) total += arr[j].sec || 0;
      h += '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('إجمالي {n} دقيقة في {m} جلسة', { n: A.arNum(Math.round(total / 60)), m: A.arNum(arr.length) }) + '</div>';
    }
    return h + '</div>';
  }

  /* ---------- العدّ: الوقت الظاهر بس ---------- */
  var visSec = 0;
  function tick() {
    var onMushaf = false;
    try { onMushaf = A.current() === 'mushaf'; } catch (e) {}
    var visible = (typeof document.visibilityState === 'undefined') || document.visibilityState === 'visible';
    if (onMushaf && visible) visSec++;
    else if (visSec) { logSession('read', visSec); visSec = 0; }

    if (rv.left > 0 && visible) {
      rv.left--;
      /* كل عنصر بيعرض المدة بيتحدّث هو نفسه — والشريط العايم ليه id لوحده،
         عشان ما نكتبش فوق كارت الجلسة نفسه */
      var set = function (id, val, prop) {
        var el = document.getElementById(id);
        if (el) { if (prop === 'w') el.style.width = val; else el.textContent = val; }
      };
      var bar = (100 * (1 - rv.left / Math.max(1, rv.total))).toFixed(1) + '%';
      ['rv', 'rvWird'].forEach(function (p) {
        set(p + 'Big', mmss(rv.left));
        set(p + 'Left', mmss(rv.left));
        set(p + 'Bar', bar, 'w');
      });
      set('mshPill', TF('مراجعة {t}', { t: mmss(rv.left) }));
      if (rv.left === 0) {
        try { App.mushafStopAudio(); } catch (e) {}
        logSession('review', rv.total);
        try { A.toast(T('خلصت جلسة المراجعة، والصوت وقف')); } catch (e) {}
        try { A.render(); } catch (e) {}
      }
    }
  }
  if (typeof setInterval === 'function') setInterval(tick, 1000);

  function startReview(m) {
    var mins = toMin(m) || lastMin();
    rv.total = mins * 60;
    rv.left = mins * 60;
    try { S().settings.reviewMin = mins; A.save(); } catch (e) {}
    try { A.toast(TF('بدأت جلسة {m} دقيقة', { m: A.arNum(mins) })); } catch (e) {}
    A.render();
  }
  App.mshReviewStart = startReview;
  App.mshReview = {
    left: function () { return rv.left; },
    total: function () { return rv.total; },
    start: startReview,
    mmss: mmss,
    running: function () { return rv.left > 0; }
  };

  App.action('mshReviewStart', function (arg) { startReview(+App._.arg1(arg)); });
  App.action('mshReviewStop', function () {
    var spent = rv.total - rv.left;
    rv.left = 0; rv.total = 0;
    logSession('review', spent);
    A.render();
    A.toast(T('قفلت الجلسة'));
  });
  /* مدة مخصصة: يكتبها أو يختار من السريع، والاختيار بيتحفظ */
  App.action('mshReviewCustom', function () {
    var lm = lastMin();
    A.openSheet('<h3>' + T('مدة المراجعة') + '</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.9;margin-bottom:10px">' + T('اكتب المدة بالدقايق اللي تناسبك (من ١ لـ ١٨٠).') + '</div>' +
      '<input class="ob-in" id="rvMin" type="text" inputmode="numeric" value="' + A.arNum(lm) + '" aria-label="' + T('الدقايق') + '">' +
      '<div class="chips" style="margin-top:10px">' +
      [10, 20, 40, 60].map(function (m) {
        return '<button class="chip" data-act="rvMinPick" data-arg="' + App._.esc(JSON.stringify([m])) + '">' + TF('{m} د', { m: A.arNum(m) }) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" style="width:100%;margin-top:12px" data-act="mshReviewCustomSave">' + T('ابدأ الجلسة') + '</button>');
  });
  App.action('rvMinPick', function (arg) {
    var el = document.getElementById('rvMin');
    if (el) el.value = A.arNum(+App._.arg1(arg));
  });
  App.action('mshReviewCustomSave', function () {
    var el = document.getElementById('rvMin');
    var m = toMin(el ? el.value : '');
    if (!m) { A.toast(T('اكتب مدة صحيحة بالدقايق')); return; }
    A.closeSheet();
    startReview(m);
  });

  /* ---------- دمج الكروت في شاشة المصحف ---------- */
  var prevScreen = App.screens.mushaf;
  App.screens.mushaf = function () {
    if (prevScreen) prevScreen.apply(null, arguments);
    try {
      var el = document.getElementById('s-mushaf');
      if (!el) return;
      var old = document.getElementById('mshPro');
      if (old) old.remove();
      var oldPill = document.getElementById('mshPill');
      if (oldPill) oldPill.remove();
      if (el.querySelector('.mpage')) {
        /* في وضع الصفحة مفيش كروت، بس المؤقت بيفضل ظاهر كشريط صغير */
        if (rv.left > 0) {
          var pill = document.createElement('div');
          pill.id = 'mshPill';
          pill.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:60;background:var(--teal,#2A8C70);color:#fff;font-weight:800;font-size:13px;padding:6px 14px;border-radius:20px';
          pill.textContent = TF('مراجعة {t}', { t: mmss(rv.left) });
          document.body.appendChild(pill);
        }
        return;
      }
      var box2 = document.createElement('div');
      box2.id = 'mshPro';
      box2.innerHTML = reviewCardHTML('rv') + sessionsCard() + '<div style="height:12px"></div>';
      el.appendChild(box2);
    } catch (e) {}
  };
})();
