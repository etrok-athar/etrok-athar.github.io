/* Khaled Yousry — كل قسم في «أهدافي» بقى وحدة كاملة: سجل + إضافات + خطة عمل + متابعة تقدم.
   بيانات كل قسم مستقلة، والملف ده بيسجّل الأحداث تلقائيًا من أفعال الأهداف
   الموجودة (تقدّم، مرحلة، هدف جديد، حذف، تغيير نوع). */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  var KEYS = [
    ['daily', 'أهداف يومية'],
    ['weekly', 'أهداف أسبوعية'],
    ['monthly', 'أهداف شهرية'],
    ['side', 'أهداف ثانوية'],
    ['life', 'أهداف العمر']
  ];
  var open = null, tab = 'log';

  function labelOf(k) {
    for (var i = 0; i < KEYS.length; i++) if (KEYS[i][0] === k) return KEYS[i][1];
    return k;
  }
  function store() {
    var s = S();
    if (!s.goalSections) s.goalSections = {};
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i][0];
      if (!s.goalSections[k]) s.goalSections[k] = { log: [], notes: [], plan: [], hist: [] };
      var o = s.goalSections[k];
      if (!o.log) o.log = [];
      if (!o.notes) o.notes = [];
      if (!o.plan) o.plan = [];
      if (!o.hist) o.hist = [];
    }
    return s.goalSections;
  }
  function kindOf(g) {
    var ks = ['daily', 'weekly', 'monthly', 'side', 'life'];
    for (var i = 0; i < ks.length; i++) if (ks[i] === g.kind) return g.kind;
    return 'side';
  }
  function goalsOf(key) {
    var s = S(), out = [];
    for (var i = 0; i < (s.goals || []).length; i++) if (kindOf(s.goals[i]) === key) out.push(s.goals[i]);
    return out;
  }
  function pctOf(key) {
    var gs = goalsOf(key), now = 0, tgt = 0;
    for (var i = 0; i < gs.length; i++) {
      now += Math.max(0, +gs[i].now || 0);
      tgt += Math.max(1, +gs[i].target || 1);
    }
    if (!gs.length || !tgt) return 0;
    return Math.max(0, Math.min(100, Math.round(now / tgt * 100)));
  }

  /* ---------- سجل + لقطات التقدم ---------- */
  function stamp() {
    var d = new Date();
    return { d: A.today(), ts: d.getTime(), hhmm: (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes() };
  }
  function logEvent(key, text, kind) {
    var st = store(), k = key || 'side';
    var e = stamp();
    st[k].log.push({ d: e.d, ts: e.ts, hhmm: e.hhmm, t: text, kind: kind || 'event' });
    if (st[k].log.length > 300) st[k].log = st[k].log.slice(-300);
    snap(k);
    A.save();
  }
  function snap(key) {
    var st = store(), k = key || 'side';
    var v = pctOf(k), d = A.today();
    var arr = st[k].hist;
    if (arr.length && arr[arr.length - 1].d === d) arr[arr.length - 1].v = v;
    else arr.push({ d: d, v: v });
    if (arr.length > 180) st[k].hist = arr.slice(-180);
  }

  /* ---------- ربط الأفعال بالسجل ---------- */
  var stepBase = App.goalStep;
  if (stepBase) {
    App.goalStep = function (i, d) {
      var g = (S().goals || [])[i];
      var key = g ? kindOf(g) : 'side';
      var before = g ? (+g.now || 0) : 0;
      var out = stepBase.apply(this, arguments);
      var g2 = (S().goals || [])[i];
      if (g2 && (+g2.now || 0) !== before) {
        logEvent(key, T('الهدف') + ' «' + g2.t + '»: ' + an(before) + ' ← ' + an(g2.now || 0) + ' ' + T('من') + ' ' + an(g2.target || 0), 'step');
      }
      return out;
    };
  }
  var stepToggleBase = App.goalStepToggle;
  if (stepToggleBase) {
    App.goalStepToggle = function (i, k) {
      var g = (S().goals || [])[i];
      var key = g ? kindOf(g) : 'side';
      var st = g && g.steps ? g.steps[k] : null;
      var out = stepToggleBase.apply(this, arguments);
      if (g && st) logEvent(key, T('مرحلة') + ' «' + st.t + '»: ' + (st.done ? T('اتقفلت') : T('اتفتحت')) + ' — ' + T('الهدف') + ' «' + g.t + '»', 'plan');
      return out;
    };
  }
  var saveBase = App.saveGoal;
  if (saveBase) {
    App.saveGoal = function () {
      var n0 = (S().goals || []).length;
      var out = saveBase.apply(this, arguments);
      var s = S();
      if ((s.goals || []).length > n0) {
        var g = s.goals[s.goals.length - 1];
        logEvent(kindOf(g), T('هدف جديد') + ': «' + g.t + '» — ' + T('الهدف') + ' ' + an(g.target || 0), 'goal');
      }
      return out;
    };
  }
  var delBase = App.goalDeleteYes;
  if (delBase) {
    App.goalDeleteYes = function (i) {
      var g = (S().goals || [])[i];
      var key = g ? kindOf(g) : 'side';
      var out = delBase.apply(this, arguments);
      if (g) logEvent(key, T('حذف هدف') + ': «' + g.t + '»', 'goal');
      return out;
    };
  }
  var kindBase = App.goalSetKind;
  if (kindBase) {
    App.goalSetKind = function (i, k) {
      var g = (S().goals || [])[i];
      var from = g ? kindOf(g) : 'side';
      var out = kindBase.apply(this, arguments);
      if (g && from !== k) logEvent(k, T('الهدف') + ' «' + g.t + '» ' + T('انتقل لهذا القسم') + ' (' + T(labelOf(from)) + ')', 'goal');
      return out;
    };
  }

  /* ---------- شاشة القسم ---------- */
  function chip(label, on, act, arg) {
    return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-arg="' + A.esc(JSON.stringify(arg)) + '">' + label + '</button>';
  }
  function spark(hist) {
    var pts = (hist || []).slice(-14);
    if (pts.length < 2) return '<div class="muted" style="font-size:11.5px">' + T('لسه مفيش نقاط كفاية للرسم — أي تقدّم بيسجل نقطة.') + '</div>';
    var W = 260, H = 60, pad = 4;
    var vals = pts.map(function (p) { return +p.v || 0; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var span = Math.max(1, max - min);
    var stepX = (W - pad * 2) / (pts.length - 1);
    var d = vals.map(function (v, i) {
      var x = pad + i * stepX, y = H - pad - ((v - min) / span) * (H - pad * 2);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join(' ');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + T('رسم التقدم') + '">' +
      '<path d="' + d + '" fill="none" stroke="var(--teal)" stroke-width="2.4" stroke-linecap="round"/></svg>' +
      '<div class="muted" style="font-size:11px">' + T('آخر') + ' ' + an(pts.length) + ' ' + T('نقطة') + '</div>';
  }
  function rateOf(hist) {
    var h = hist || [];
    if (h.length < 2) return null;
    var last = h[h.length - 1];
    var target = last.d;
    var d7 = A.ymd(A.addDays(new Date(target + 'T12:00:00'), -7));
    var base = h[0];
    for (var i = h.length - 1; i >= 0; i--) { if (h[i].d <= d7) { base = h[i]; break; } }
    if (base.d === last.d) return null;
    return { delta: (+last.v || 0) - (+base.v || 0), from: base.d, to: last.d };
  }

  function renderSection() {
    var el = document.getElementById('s-goals');
    if (!el) return;
    var st = store()[open];
    var pct = pctOf(open);
    var gs = goalsOf(open);
    var hist = st.hist;
    var r = rateOf(hist);

    var h = '<div class="hdr"><div><div class="sub">' + an(gs.length) + ' ' + T('هدف') + ' · ' + an(pct) + '٪</div>' +
      '<h1>' + T(labelOf(open)) + '</h1></div>' +
      '<button class="round-btn" data-act="goalSectionClose" data-arg="[]" aria-label="' + T('رجوع') + '">' + A.IC.back + '</button></div>';

    /* التبويبات */
    var tabs = [['log', 'السجل'], ['notes', 'إضافات'], ['plan', 'خطة عمل'], ['progress', 'متابعة التقدم']];
    h += '<div class="chips" style="padding:0 18px 10px">' + tabs.map(function (t) {
      return chip(T(t[1]), tab === t[0], 'goalSectionTab', [t[0]]);
    }).join('') + '</div>';

    if (tab === 'log') {
      h += '<div class="card"><div class="card-h"><h3>' + T('سجل القسم') + '</h3><span class="muted" style="font-size:12px">' + an(st.log.length) + '</span></div>';
      if (!st.log.length) {
        h += '<div class="muted" style="font-size:13px;line-height:1.9">' + T('مفيش أحداث بعد. أي تقدّم أو مرحلة أو هدف جديد بيتسجل هنا بتاريخه.') + '</div>';
      } else {
        var rows = st.log.slice().reverse().slice(0, 60);
        h += rows.map(function (e) {
          return '<div class="srow" style="align-items:flex-start"><span style="flex:1;font-size:13px;line-height:1.8">' + A.esc(e.t) + '</span>' +
            '<span class="muted" style="font-size:11px;white-space:nowrap">' + an(e.d.slice(8)) + '/' + an(e.d.slice(5, 7)) + (e.hhmm ? ' · ' + an(e.hhmm) : '') + '</span></div>';
        }).join('');
      }
      h += '</div>';
    }

    if (tab === 'notes') {
      h += '<div class="card"><div class="card-h"><h3>' + T('إضافات القسم') + '</h3><span class="muted" style="font-size:12px">' + an(st.notes.length) + '</span></div>' +
        (st.notes.length ? st.notes.slice().reverse().map(function (n, ri) {
          var idx = st.notes.length - 1 - ri;
          return '<div style="padding:9px 0;border-bottom:1px solid var(--line)">' +
            '<div style="font-size:13.5px;font-weight:700;line-height:1.7">' + A.esc(n.t) + '</div>' +
            (n.link ? '<div class="muted" style="font-size:12px;word-break:break-all">' + A.esc(n.link) + '</div>' : '') +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">' +
            '<span class="muted" style="font-size:11px">' + an(n.d) + '</span>' +
            '<button class="btn-line mini" data-act="goalSectionNoteDel" data-arg="' + A.esc(JSON.stringify([idx])) + '">' + T('حذف') + '</button></div></div>';
        }).join('') : '<div class="muted" style="font-size:13px;line-height:1.9">' + T('مفيش ملاحظات أو ملحقات في القسم ده.') + '</div>') +
        '<input id="gsNote" type="text" placeholder="' + T('ملاحظة أو رابط ملحق…') + '" style="margin-top:10px">' +
        '<button class="go" style="margin-top:8px" data-act="goalSectionNoteAdd" data-arg="[]">' + T('إضافة') + '</button></div>';
    }

    if (tab === 'plan') {
      var doneN = st.plan.filter(function (x) { return x.done; }).length;
      h += '<div class="card"><div class="card-h"><h3>' + T('خطة عمل القسم') + '</h3>' +
        '<span class="muted" style="font-size:12px">' + an(doneN) + ' / ' + an(st.plan.length) + '</span></div>';
      h += st.plan.length ? st.plan.map(function (p, i) {
        return '<div class="task" style="padding:7px 0;align-items:center">' +
          '<div class="txt" style="font-size:13.5px' + (p.done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + A.esc(p.t) + '</div>' +
          '<button class="cb small' + (p.done ? ' on' : '') + '" data-act="goalSectionPlanToggle" data-arg="' + A.esc(JSON.stringify([i])) + '">' + A.IC.check + '</button>' +
          '<button class="task-more" data-act="goalSectionPlanDel" data-arg="' + A.esc(JSON.stringify([i])) + '">×</button></div>';
      }).join('') : '<div class="muted" style="font-size:13px;line-height:1.9">' + T('لسه مفيش خطة للقسم ده. اكتب أول خطوة.') + '</div>';
      h += '<input id="gsPlan" type="text" placeholder="' + T('خطوة في خطة القسم…') + '" style="margin-top:10px">' +
        '<button class="go" style="margin-top:8px" data-act="goalSectionPlanAdd" data-arg="[]">' + T('إضافة خطوة') + '</button></div>';
    }

    if (tab === 'progress') {
      h += '<div class="card"><div class="card-h"><h3>' + T('تقدّم القسم') + '</h3>' +
        '<span style="font-size:15px;font-weight:800;color:var(--teal)">' + an(pct) + '٪</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div style="display:flex;gap:10px;margin-top:12px">' +
          '<div style="flex:1;background:var(--teal-tint);border-radius:14px;padding:10px">' +
            '<div class="muted" style="font-size:11px">' + T('معدل آخر ٧ أيام') + '</div>' +
            '<div dir="ltr" style="font-size:15px;font-weight:800;text-align:right">' + (r ? (r.delta >= 0 ? '+' : '−') + an(Math.abs(Math.round(r.delta))) + '٪' : '—') + '</div></div>' +
          '<div style="flex:1;background:var(--gold-tint);border-radius:14px;padding:10px">' +
            '<div class="muted" style="font-size:11px">' + T('أهداف القسم') + '</div>' +
            '<div style="font-size:15px;font-weight:800">' + an(gs.length) + '</div></div>' +
        '</div>' +
        '<div style="margin-top:14px">' + spark(hist) + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px" data-act="goalSectionSnap" data-arg="[]">' + T('سجّل نقطة النهارده') + '</button></div>';

      /* تفصيل الأهداف */
      h += '<div class="card"><div class="card-h"><h3>' + T('أهداف القسم') + '</h3></div>' +
        (gs.length ? gs.map(function (g) {
          var p = Math.max(0, Math.min(100, Math.round((+g.now || 0) / Math.max(1, +g.target || 1) * 100)));
          return '<div class="srow"><span style="flex:1;font-size:13px">' + A.esc(g.t) + '</span>' +
            '<span class="muted" style="font-size:12px">' + an(g.now || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + ' · ' + an(p) + '٪</span></div>';
        }).join('') : '<div class="muted" style="font-size:13px">' + T('مفيش أهداف في القسم ده.') + '</div>') + '</div>';
    }

    el.innerHTML = h + '<div style="height:14px"></div>';
    var fab = document.getElementById('fab');
    if (fab) fab.style.display = 'none';
  }

  var baseGoals = App.screens.goals;
  App.screens.goals = function () {
    if (open) { renderSection(); return; }
    if (baseGoals) return baseGoals.apply(this, arguments);
  };

  App.goalSectionOpen = function (k) { open = k; tab = 'log'; store(); A.render(); };
  App.goalSectionClose = function () {
    open = null;
    /* الزرار العايم بيظهر تاني في قايمة الأهداف بس، مش فوق محتوى القسم */
    var f = document.getElementById('fab');
    if (f) f.style.display = 'flex';
    A.render();
  };
  App.goalSectionTab = function (t) { tab = t; A.render(); };
  App.goalSectionSnap = function () { snap(open); A.save(); A.toast(T('اتسجلت نقطة')); A.render(); };

  App.goalSectionNoteAdd = function () {
    var el = document.getElementById('gsNote');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الملاحظة')); return; }
    var isLink = /^https?:\/\//i.test(v);
    store()[open].notes.push({ t: isLink ? T('ملحق') : v, link: isLink ? v : '', d: A.today() });
    logEvent(open, T('إضافة في القسم') + ': ' + v.slice(0, 60), 'note');
    A.save(); A.render();
  };
  App.goalSectionNoteDel = function (i) {
    store()[open].notes.splice(i, 1);
    A.save(); A.render();
  };
  App.goalSectionPlanAdd = function () {
    var el = document.getElementById('gsPlan');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الخطوة')); return; }
    store()[open].plan.push({ t: v, done: false });
    logEvent(open, T('خطوة جديدة في الخطة') + ': ' + v.slice(0, 60), 'plan');
    A.save(); A.render();
  };
  App.goalSectionPlanToggle = function (i) {
    var p = store()[open].plan[i];
    if (!p) return;
    p.done = !p.done;
    logEvent(open, T('خطوة الخطة') + ' «' + p.t + '»: ' + (p.done ? T('اتقفلت') : T('اتفتحت')), 'plan');
    A.save(); A.render();
  };
  App.goalSectionPlanDel = function (i) {
    store()[open].plan.splice(i, 1);
    A.save(); A.render();
  };
})();
