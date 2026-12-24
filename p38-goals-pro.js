/* Khaled Yousry — الأهداف بمراحل وسجل تقدم ومراجعة أسبوعية.
   المراحل هي نفس خطوات الهدف (مش قائمة موازية)، ولكل مرحلة معيار اكتمال
   وموعد اختياري. كل ضغطة −/+ بتسجل نقطة في سجل التقدم، والرسم بيوضّح
   آخر ١٤ تسجيل بنفس وحدة الهدف. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }

  function ensure(g) {
    if (!g.steps) g.steps = [];
    if (!g.log) g.log = [];
    if (!g.reviews) g.reviews = [];
    return g;
  }

  /* رسم صغير لآخر ١٤ تسجيل */
  function spark(log, unit) {
    var pts = log.slice(-14);
    if (pts.length < 2) {
      return '<div class="muted" style="font-size:11.5px">' + T('لسه مفيش تسجيلات كفاية للرسم — ضغط −/+ بيسجل نقطة.') + '</div>';
    }
    var W = 220, H = 44, pad = 3;
    var vals = pts.map(function (p) { return +p.v || 0; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var span = Math.max(1, max - min);
    var step = (W - pad * 2) / (pts.length - 1);
    var d = vals.map(function (v, i) {
      var x = pad + i * step;
      var y = H - pad - ((v - min) / span) * (H - pad * 2);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join(' ');
    var last = vals[vals.length - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="آخر ' + A.arNum(pts.length) + ' تسجيل">' +
      '<path d="' + d + '" fill="none" stroke="var(--teal)" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="' + (pad + (vals.length - 1) * step).toFixed(1) + '" cy="' +
      (H - pad - ((last - min) / span) * (H - pad * 2)).toFixed(1) + '" r="3" fill="var(--teal)"/></svg>' +
      '<div class="muted" style="font-size:11px">' + TF('آخر {n} تسجيل · الوحدة: {u}', { n: A.arNum(pts.length), u: esc(T(unit || '')) }) + '</div>';
  }

  function reviewLine(g) {
    var r = g.reviews[g.reviews.length - 1];
    if (!r) return '';
    return '<div class="card" style="background:var(--teal-tint);margin-top:8px">' +
      '<div style="font-size:12.5px;font-weight:800">' + TF('آخر مراجعة · {d}', { d: esc(r.d) }) + '</div>' +
      '<div class="muted" style="font-size:12px;line-height:1.9;margin-top:4px">' +
      TF('التقدم: {x}', { x: esc(r.progress || '—') }) + '<br>' + TF('العائق: {x}', { x: esc(r.blocker || '—') }) + '<br>' + TF('الخطوة الجاية: {x}', { x: esc(r.next || '—') }) + '</div></div>';
  }

  App.screens.goals = function () {
    var s = S();
    if (!s.goals) s.goals = [];
    var h = '<div class="hdr"><div><div class="sub">' + TF('{n} أهداف قيد الإنجاز', { n: A.arNum(s.goals.length) }) + '</div><h1>' + T('أهدافي') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.target + '</div></div>';
    if (!s.goals.length) {
      h += '<div class="card">' + App.emptyAct(T('لا توجد أهداف بعد.'), T('اضغط + لإضافة هدف، ثم قسّمه إلى مراحل صغيرة.'), T('إضافة هدف'), 'App.fab()') + '</div>';
    }
    for (var i = 0; i < s.goals.length; i++) {
      var g = ensure(s.goals[i]);
      var pct = Math.min(1, (g.now || 0) / Math.max(1, g.target || 1));
      var stepsDone = g.steps.filter(function (x) { return x.done; }).length;
      var stepsH = '';
      for (var k = 0; k < g.steps.length; k++) {
        var st = g.steps[k];
        stepsH += '<div class="task" style="padding:8px 0;align-items:flex-start">' +
          '<div class="txt" style="font-size:13.5px">' +
            '<div' + (st.done ? ' style="text-decoration:line-through;color:var(--muted2)"' : '') + '>' + esc(st.t) + '</div>' +
            (st.crit ? '<div class="muted" style="font-size:11.5px;margin-top:2px">' + TF('المعيار: {x}', { x: esc(st.crit) }) + '</div>' : '') +
            (st.due ? '<div class="muted" style="font-size:11.5px">' + TF('الموعد: {x}', { x: esc(st.due) }) + '</div>' : '') +
          '</div>' +
          '<button class="cb small' + (st.done ? ' on' : '') + '" data-act="goalStepToggle" data-arg="' + App._.esc(JSON.stringify([i,k])) + '">' + A.IC.check + '</button>' +
          '<button class="task-more" data-act="goalStageEdit" data-arg="' + App._.esc(JSON.stringify([i,k])) + '">✎</button>' +
          '<button class="task-more" data-act="goalStepDel" data-arg="' + App._.esc(JSON.stringify([i,k])) + '">×</button></div>';
      }
      h += '<div class="card"><div class="card-h" style="margin-bottom:6px">' +
        '<h3 style="font-size:15.5px">' + esc(g.t) + '</h3>' +
        '<span dir="ltr" style="font-size:13.5px;font-weight:800;color:var(--teal)">' + A.arNum(g.now || 0) + ' / ' + A.arNum(g.target || 0) + '</span></div>' +
        '<div class="bar"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div>' +
        '<div style="margin-top:10px">' + spark(g.log, g.unit || '') + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
          '<button class="btn-line" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + App._.esc(JSON.stringify([i,-1])) + '">−</button>' +
          '<button class="btn-teal" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + App._.esc(JSON.stringify([i,1])) + '">+</button>' +
          '<button class="btn-line" style="padding:9px 12px" data-act="goalAddStep" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + T('+ مرحلة') + '</button>' +
          '<button class="btn-line" style="padding:9px 12px" data-act="goalReview" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + T('مراجعة') + '</button>' +
          '<button class="btn-line" style="padding:9px 12px;color:#C4574A" data-act="goalDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + T('حذف') + '</button>' +
        '</div>' +
        (g.steps.length ? '<div style="margin-top:10px"><div class="muted" style="font-size:11.5px;font-weight:700;margin-bottom:2px">' +
          TF('المراحل ({a} من {b})', { a: A.arNum(stepsDone), b: A.arNum(g.steps.length) }) + '</div>' + stepsH + '</div>' : '') +
        reviewLine(g) +
        '</div>';
    }
    document.getElementById('s-goals').innerHTML = h + '<div style="height:12px"></div>';
  };

  /* كل −/+ بيسجل نقطة بتاريخ اليوم */
  var prevStep = App.goalStep;
  App.goalStep = function (i, d) {
    var g = S().goals[i];
    if (!g) return;
    ensure(g);
    var before = g.now || 0;
    if (prevStep) prevStep(i, d);
    var after = S().goals[i].now || 0;
    if (after !== before) {
      var day = A.today();
      var last = g.log[g.log.length - 1];
      if (last && last.d === day) last.v = after;
      else g.log.push({ d: day, v: after });
      if (g.log.length > 200) g.log = g.log.slice(-200);
      A.save();
    }
  };

  /* تعديل مرحلة: معيار الاكتمال + الموعد */
  App.goalStageEdit = function (i, k) {
    var g = S().goals[i];
    if (!g || !g.steps[k]) return;
    var st = g.steps[k];
    A.openSheet('<h3>' + T('المرحلة') + '</h3>' +
      '<label class="ob-lbl">' + T('اسم المرحلة') + '</label>' +
      '<input class="ob-in" id="gsT" type="text" value="' + esc(st.t) + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('معيار الاكتمال') + '</label>' +
      '<input class="ob-in" id="gsC" type="text" value="' + esc(st.crit || '') + '" placeholder="' + T('إزاي تعرف إنها خلصت؟') + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('الموعد (اختياري)') + '</label>' +
      '<input class="ob-in" id="gsD" type="text" value="' + esc(st.due || '') + '" placeholder="' + T('مثال: ٢٨ ديسمبر') + '">' +
      '<button class="go" style="margin-top:12px" data-act="goalStageSave" data-arg="[' + i + ',' + k + ']">' + T('حفظ') + '</button>');
  };
  App.action('goalStageSave', function (arg) {
    var p = JSON.parse(arg || '[]'), i = p[0], k = p[1];
    var g = S().goals[i];
    if (!g || !g.steps[k]) return;
    var t = (document.getElementById('gsT').value || '').trim();
    g.steps[k].t = t || g.steps[k].t;
    g.steps[k].crit = (document.getElementById('gsC').value || '').trim();
    g.steps[k].due = (document.getElementById('gsD').value || '').trim();
    A.save(); A.closeSheet(); A.render();
  });

  /* المراجعة الأسبوعية: ٣ أسئلة بتاريخ */
  App.action('goalReview', function (arg) {
    var i = +App._.arg1(arg);
    var g = S().goals[i];
    if (!g) return;
    A.openSheet('<h3>' + T('مراجعة أسبوعية') + '</h3>' +
      '<label class="ob-lbl">' + T('إيه اللي اتحقق من التقدم؟') + '</label>' +
      '<input class="ob-in" id="rvP" type="text">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('إيه العائق؟') + '</label>' +
      '<input class="ob-in" id="rvB" type="text">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('الخطوة الجاية') + '</label>' +
      '<input class="ob-in" id="rvN" type="text">' +
      '<button class="go" style="margin-top:12px" data-act="goalReviewSave" data-arg="[' + i + ']">' + T('حفظ المراجعة') + '</button>');
  });
  App.action('goalReviewSave', function (arg) {
    var i = +arg, g = S().goals[i];
    if (!g) return;
    ensure(g);
    var r = {
      d: A.dateLabel(),
      progress: (document.getElementById('rvP').value || '').trim(),
      blocker: (document.getElementById('rvB').value || '').trim(),
      next: (document.getElementById('rvN').value || '').trim()
    };
    if (!r.progress && !r.blocker && !r.next) { A.toast(T('اكتب حاجة واحدة على الأقل')); return; }
    g.reviews.push(r);
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظت المراجعة'));
  });
})();
