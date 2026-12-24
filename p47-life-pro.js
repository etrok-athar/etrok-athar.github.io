/* Khaled Yousry — أهدافي (المخطط الموحّد مع التطبيق).
   ------------------------------------------------------------------
   شكل الهدف:  {id, title, type:'daily'|'weekly'|'monthly'|'secondary'|'life',
                target, done, unit, steps:[{id,text,done}], createdAt, archivedAt?}
   شكل القسم:  goalSections[type] = {log:[{id,ts,kind,text}],
                                     notes:[{id,ts,text}],
                                     plan:[{id,text,done}],
                                     points:[{d:'YYYY-MM-DD',p:number}]}
   البيانات القديمة (t / now / kind / side / steps[].t / hist / notes[].t) بتترحّل
   تلقائيًا أول ما الملف يتحمّل، مرة واحدة، وتتحفظ.
   الملف ده بيملك: شاشة أهدافي + كل أفعال الأهداف + سجل الأقسام.
   التبويبات الأربعة في p49-goal-sections.js. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  var TYPES = ['daily', 'weekly', 'monthly', 'secondary', 'life'];
  var LABEL = { daily: 'أهداف يومية', weekly: 'أهداف أسبوعية', monthly: 'أهداف شهرية', secondary: 'أهداف ثانوية', life: 'أهداف العمر' };
  var ONELABEL = { daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', secondary: 'ثانوي', life: 'هدف عمر' };
  var LOG_CAP = 500;          /* سقف السجل لكل قسم لوحده */

  function typeOf(g) {
    var t = g && g.type;
    if (t === 'side') t = 'secondary';            /* الاسم القديم */
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i] === t) return t;
    return 'secondary';
  }
  function goalPct(g) {
    var tg = Math.max(0, +g.target || 0);
    if (!tg) return 0;
    var p = (+g.done || 0) / tg * 100;
    return Math.max(0, Math.min(100, Math.round(p)));
  }
  function liveGoals() {
    var s = S(), out = [];
    for (var i = 0; i < (s.goals || []).length; i++) if (!s.goals[i].archivedAt) out.push(s.goals[i]);
    return out;
  }
  function goalsOf(type) {
    var all = liveGoals(), out = [];
    for (var i = 0; i < all.length; i++) if (typeOf(all[i]) === type) out.push(all[i]);
    return out;
  }
  function goalById(gid) {
    var g = S().goals || [];
    for (var i = 0; i < g.length; i++) if (g[i].id === gid) return g[i];
    return null;
  }
  function indexOf(gid) {
    var g = S().goals || [];
    for (var i = 0; i < g.length; i++) if (g[i].id === gid) return i;
    return -1;
  }
  /* نسبة القسم = متوسط نسب الأهداف المفردة (كل نسبة مقصوصة ومقرّبة) */
  function sectionPct(type) {
    var gs = goalsOf(type);
    if (!gs.length) return 0;
    var sum = 0;
    for (var i = 0; i < gs.length; i++) sum += goalPct(gs[i]);
    return Math.round(sum / gs.length);
  }
  App.goalPct = goalPct;
  App.sectionPct = sectionPct;

  /* ---------- الأقسام ---------- */
  function section(type) {
    var s = S();
    if (!s.goalSections) s.goalSections = {};
    var t = typeOf({ type: type });
    var o = s.goalSections[t];
    if (!o || typeof o !== 'object') o = s.goalSections[t] = {};
    if (!Array.isArray(o.log)) o.log = [];
    if (!Array.isArray(o.notes)) o.notes = [];
    if (!Array.isArray(o.plan)) o.plan = [];
    if (!Array.isArray(o.points)) o.points = [];
    return o;
  }
  App.goalSectionData = section;

  function stamp() { var d = new Date(); return d.getTime(); }
  function pushLog(type, kind, text) {
    var sec = section(type);
    sec.log.push({ id: A.id(), ts: stamp(), kind: kind, text: text });
    if (sec.log.length > LOG_CAP) sec.log = sec.log.slice(-LOG_CAP);
  }
  /* نقطة تقدم لليوم (بتتحدث لو اتحسبت تاني في نفس اليوم) */
  function recordPoint(type) {
    var sec = section(type), d = A.today(), p = sectionPct(type);
    for (var i = sec.points.length - 1; i >= 0; i--) {
      if (sec.points[i].d === d) { sec.points[i].p = p; return; }
      if (sec.points[i].d < d) break;
    }
    sec.points.push({ d: d, p: p });
    sec.points.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    if (sec.points.length > 400) sec.points = sec.points.slice(-400);
  }
  function afterChange(type) { recordPoint(type); A.save(); }
  App.goalLog = function (type, kind, text) { pushLog(type, kind, text); A.save(); };

  /* معدل آخر ٧ أيام تقويمية: متوسط التغيّر اليومي الحقيقي */
  function rate7(type) {
    var sec = section(type);
    if (!sec.points.length) return null;
    var byDay = {};
    for (var i = 0; i < sec.points.length; i++) byDay[sec.points[i].d] = +sec.points[i].p || 0;
    function at(dstr) {                       /* آخر قيمة معروفة في اليوم ده أو قبله */
      var best = null;
      for (var k in byDay) if (k <= dstr && (best === null || k > best)) best = k;
      return best === null ? null : byDay[best];
    }
    var deltas = [], used = 0;
    for (var n = 0; n < 7; n++) {
      var d1 = A.ymd(A.addDays(new Date(), -n));
      var d0 = A.ymd(A.addDays(new Date(), -n - 1));
      var v1 = at(d1), v0 = at(d0);
      if (v1 == null || v0 == null) continue;
      deltas.push(v1 - v0); used++;
    }
    if (!used) return null;
    var sum = 0;
    for (var j = 0; j < deltas.length; j++) sum += deltas[j];
    return { perDay: sum / used, total: sum, days: used };
  }
  App.goalRate7 = rate7;

  /* ---------- الترحيل (مرة واحدة) ---------- */
  function migrate() {
    var s = S(), changed = false;
    if (!Array.isArray(s.goals)) { s.goals = []; changed = true; }
    for (var i = 0; i < s.goals.length; i++) {
      var g = s.goals[i];
      if (!g || typeof g !== 'object') continue;
      if (!g.id) { g.id = A.id(); changed = true; }
      if (typeof g.title !== 'string') { g.title = g.title || g.t || ''; changed = true; }
      if ('t' in g) { delete g.t; changed = true; }
      if (typeof g.done !== 'number') { g.done = +g.done || +g.now || 0; changed = true; }
      if ('now' in g) { delete g.now; changed = true; }
      var ty = g.type || g.kind;
      if (ty === 'side') ty = 'secondary';
      if (TYPES.indexOf(ty) < 0) ty = 'secondary';
      if (g.type !== ty) { g.type = ty; changed = true; }
      if ('kind' in g) { delete g.kind; changed = true; }
      if (typeof g.target !== 'number') { g.target = +g.target || 0; changed = true; }
      if (typeof g.unit !== 'string') { g.unit = g.unit || ''; changed = true; }
      if (!g.createdAt) { g.createdAt = g.createdAt || stamp(); changed = true; }
      if (!Array.isArray(g.steps)) { g.steps = []; changed = true; }
      for (var k = 0; k < g.steps.length; k++) {
        var st = g.steps[k] || {};
        if (!st.id) { st.id = A.id(); changed = true; }
        if (typeof st.text !== 'string') { st.text = st.text || st.t || ''; changed = true; }
        if ('t' in st) { delete st.t; changed = true; }
        st.done = !!st.done;
        g.steps[k] = st;
      }
      if (Array.isArray(g.log)) { delete g.log; changed = true; }     /* السجل انتقل للأقسام */
    }
    if (!s.goalSections || typeof s.goalSections !== 'object') { s.goalSections = {}; changed = true; }
    /* ترحيل بيانات الأقسام القديمة */
    var legacy = s.goalSections;
    for (var key in legacy) {
      var from = key === 'side' ? 'secondary' : key;
      if (TYPES.indexOf(from) < 0) { delete legacy[key]; changed = true; continue; }
      var sec = section(from);
      if (from !== key) { if (!legacy[from]) legacy[from] = legacy[key]; delete legacy[key]; changed = true; sec = section(from); }
      if (Array.isArray(legacy[from] && legacy[from].hist) || (legacy[from] && legacy[from].hist)) {
        var hist = (legacy[from] || {}).hist || [];
        for (var h = 0; h < hist.length; h++) {
          if (!hist[h] || !hist[h].d) continue;
          if (!sec.points.some(function (x) { return x.d === hist[h].d; })) sec.points.push({ d: hist[h].d, p: Math.max(0, Math.min(100, Math.round(+hist[h].v || 0))) });
        }
        delete legacy[from].hist; changed = true;
      }
      var lg = (legacy[from] || {}).log || [];
      for (var l = 0; l < lg.length; l++) {
        var e = lg[l] || {};
        if (!e.id) { lg[l] = { id: A.id(), ts: +e.ts || new Date((e.d || A.today()) + 'T12:00:00').getTime(), kind: e.kind || 'event', text: e.t || e.text || '' }; changed = true; }
      }
      var nt = (legacy[from] || {}).notes || [];
      for (var m = 0; m < nt.length; m++) {
        var o2 = nt[m] || {};
        if (!o2.id || typeof o2.text !== 'string') {
          nt[m] = { id: o2.id || A.id(), ts: +o2.ts || new Date((o2.d || A.today()) + 'T12:00:00').getTime(), text: o2.text || o2.t || (o2.link || '') };
          changed = true;
        }
      }
      var pl = (legacy[from] || {}).plan || [];
      for (var q = 0; q < pl.length; q++) {
        var p2 = pl[q] || {};
        if (!p2.id || typeof p2.text !== 'string') {
          pl[q] = { id: p2.id || A.id(), text: p2.text || p2.t || '', done: !!p2.done };
          changed = true;
        }
      }
      sec.points.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    }
    for (var ti = 0; ti < TYPES.length; ti++) section(TYPES[ti]);
    if (changed) A.save();
  }
  migrate();

  /* ---------- شاشة أهدافي ---------- */
  var showArchived = false, undoBuf = null;

  function stepRows(g) {
    var h = '';
    for (var k = 0; k < g.steps.length; k++) {
      var st = g.steps[k];
      h += '<div class="task" style="padding:6px 0;align-items:center">' +
        '<div class="txt" style="font-size:13px' + (st.done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + esc(st.text) + '</div>' +
        '<button class="cb small' + (st.done ? ' on' : '') + '" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([g.id, st.id])) + '">' + A.IC.check + '</button>' +
        '<button class="task-more" data-act="goalStepDel" data-arg="' + A.esc(JSON.stringify([g.id, st.id])) + '">×</button></div>';
    }
    return h;
  }
  function goalActions(g) {
    return '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
      '<button class="btn-line" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, -1])) + '">−</button>' +
      '<button class="btn-teal" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, 1])) + '">+</button>' +
      '<button class="btn-line" style="padding:9px 11px" data-act="goalStepAdd" data-arg="' + A.esc(JSON.stringify([g.id])) + '">+ ' + T('مرحلة') + '</button>' +
      '<button class="btn-line" style="padding:9px 11px" data-act="goalEdit" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('تعديل') + '</button>' +
      '<button class="btn-line" style="padding:9px 11px" data-act="goalMore" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('المزيد') + '</button>' +
      '</div>';
  }
  function goalCard(g) {
    var p = goalPct(g);
    var doneSteps = g.steps.filter(function (x) { return x.done; }).length;
    return '<div class="card">' +
      '<div class="card-h" style="margin-bottom:6px">' +
        '<div><div class="muted" style="font-size:11px;font-weight:800;margin-bottom:2px">' + T(ONELABEL[typeOf(g)]) + '</div>' +
        '<h3 style="font-size:15.5px">' + esc(g.title) + '</h3></div>' +
        '<span style="font-size:13px;font-weight:800;color:var(--teal)">' + an(g.done || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + '</span></div>' +
      '<div class="bar"><i style="width:' + p + '%"></i></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px">' +
        '<span class="muted" style="font-size:11.5px">' + (g.steps.length ? an(doneSteps) + ' ' + T('من') + ' ' + an(g.steps.length) + ' ' + T('مرحلة') : '') + '</span>' +
        '<span dir="ltr" style="font-size:12px;font-weight:800;color:var(--teal)">' + an(p) + '٪</span></div>' +
      (g.steps.length ? '<div style="margin-top:8px">' + stepRows(g) + '</div>' : '') +
      goalActions(g) + '</div>';
  }
  function lifeCard(g) {
    var p = goalPct(g);
    var nextStage = null;
    for (var k = 0; k < g.steps.length; k++) if (!g.steps[k].done) { nextStage = g.steps[k]; break; }
    var doneSteps = g.steps.filter(function (x) { return x.done; }).length;
    var ring = 2 * Math.PI * 34;
    return '<div style="border-radius:22px;padding:18px 18px 16px;margin-bottom:14px;background:linear-gradient(150deg,#1E3A32 0%,#12271F 60%,#0E1F19 100%);color:#F4EBD6;box-shadow:0 12px 26px rgba(18,39,31,.22)">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">' +
        '<span style="font-size:10.5px;font-weight:800;padding:4px 10px;border-radius:999px;background:rgba(242,201,109,.16);color:#F2C96D">' + T('هدف عمر') + '</span>' +
        '<span style="font-size:10.5px;opacity:.7">' + (g.steps.length ? an(doneSteps) + ' ' + T('من') + ' ' + an(g.steps.length) + ' ' + T('مرحلة') : '') + '</span></div>' +
      '<div style="display:flex;align-items:center;gap:14px">' +
        '<div style="position:relative;width:82px;height:82px;flex:0 0 auto">' +
          '<svg viewBox="0 0 80 80" width="82" height="82" role="img" aria-label="' + an(p) + '٪">' +
            '<circle cx="40" cy="40" r="34" fill="none" stroke="rgba(244,235,214,.16)" stroke-width="7"/>' +
            '<circle cx="40" cy="40" r="34" fill="none" stroke="#F2C96D" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (ring * p / 100).toFixed(1) + ' ' + ring.toFixed(1) + '" transform="rotate(-90 40 40)"/>' +
          '</svg>' +
          '<div dir="ltr" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800">' + an(p) + '٪</div></div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:16.5px;font-weight:800;line-height:1.4">' + esc(g.title) + '</div>' +
          '<div style="font-size:12.5px;opacity:.82;margin-top:4px">' + A.tf('وصلت فيه لحد {a} من {b}', { a: '<b style="color:#F2C96D">' + an(g.done || 0) + '</b>', b: an(g.target || 0) + (g.unit ? ' ' + esc(g.unit) : '') }) + '</div>' +
          (nextStage ? '<div style="font-size:12px;opacity:.7;margin-top:3px">' + T('المرحلة الجاية:') + ' ' + esc(nextStage.text) + '</div>' : '') +
        '</div></div>' +
      (g.steps.length ? '<div style="margin-top:12px;border-top:1px solid rgba(244,235,214,.14);padding-top:6px">' +
        g.steps.map(function (x) {
          return '<div style="display:flex;align-items:center;gap:9px;padding:5px 0">' +
            '<span style="width:7px;height:7px;border-radius:50%;background:' + (x.done ? '#F2C96D' : 'rgba(244,235,214,.25)') + '"></span>' +
            '<span style="flex:1;min-width:0;font-size:13px;line-height:1.7;' + (x.done ? 'opacity:.62;text-decoration:line-through' : '') + '">' + esc(x.text) + '</span>' +
            '<button style="background:none;border:0;color:rgba(244,235,214,.75);font-size:16px;padding:2px 6px" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([g.id, x.id])) + '">' + (x.done ? '↺' : '✓') + '</button></div>';
        }).join('') + '</div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
        '<button style="flex:1;padding:10px;border-radius:14px;border:1px solid rgba(244,235,214,.22);background:rgba(244,235,214,.06);color:#F4EBD6;font-weight:800;font-size:13px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, 1])) + '">' + T('قدّمت خطوة') + '</button>' +
        '<button style="padding:10px 12px;border-radius:14px;border:1px solid rgba(244,235,214,.22);background:none;color:#F4EBD6;font-weight:800;font-size:13px" data-act="goalStepAdd" data-arg="' + A.esc(JSON.stringify([g.id])) + '">+ ' + T('مرحلة') + '</button>' +
        '<button style="padding:10px 12px;border-radius:14px;border:0;background:none;color:rgba(244,235,214,.6);font-weight:800;font-size:13px" data-act="goalMore" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('المزيد') + '</button>' +
      '</div></div>';
  }

  App.screens.goals = function () {
    var el = document.getElementById('s-goals');
    if (!el) return;
    var s = S();
    var all = s.goals || [];
    var life = goalsOf('life');
    var archivedN = all.filter(function (g) { return !!g.archivedAt; }).length;

    var h = '<div class="hdr"><div><div class="sub">' + an(liveGoals().length) + ' ' + T('هدف') + ' · ' + an(life.length) + ' ' + T('هدف عمر') + '</div>' +
      '<h1>' + T('أهدافي') + '</h1></div><div class="round-btn">' + A.IC.target + '</div></div>';

    if (undoBuf) {
      h += '<div class="card" style="background:var(--gold-tint);display:flex;align-items:center;gap:10px">' +
        '<div style="flex:1;font-size:12.5px;font-weight:700">' + T('اتحذف') + ': «' + esc(undoBuf.goal.title) + '»</div>' +
        '<button class="btn-line" style="padding:7px 12px" data-act="goalUndoDelete" data-arg="[]">' + T('تراجع') + '</button></div>';
    }

    /* أهداف العمر */
    h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:2px 18px 8px">' +
      '<div><div style="font-size:17px;font-weight:800">' + T('أهداف العمر') + '</div>' +
      '<div class="muted" style="font-size:11.5px">' + T('اللي بتشتغل عليه سنين، مش أسبوع') + '</div></div>' +
      '<div style="display:flex;gap:6px">' +
      '<button class="btn-line" style="padding:7px 10px;font-size:12px" data-act="goalSectionOpen" data-arg="[&quot;life&quot;]">' + T('القسم') + ' ›</button>' +
      '<button class="btn-line" style="padding:7px 12px;font-size:12px" data-act="addGoal" data-arg="[&quot;life&quot;]">+ ' + T('هدف عمر') + '</button></div></div>';
    if (!life.length) {
      h += '<div class="card" style="text-align:center;padding:18px"><div class="muted" style="font-size:13px;line-height:1.9">' +
        T('لسه مفيش هدف عمر. اكتب الحاجة الكبيرة اللي نفسك توصلها، وقسّمها مراحل.') + '</div></div>';
    } else {
      for (var L = 0; L < life.length; L++) h += lifeCard(life[L]);
    }

    /* باقي الأنواع */
    var order = ['daily', 'weekly', 'monthly', 'secondary'];
    for (var o = 0; o < order.length; o++) {
      var key = order[o], arr = goalsOf(key);
      h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px 6px">' +
        '<div style="font-size:16px;font-weight:800">' + T(LABEL[key]) + '</div>' +
        '<div style="display:flex;align-items:center;gap:8px">' +
        '<span class="muted" style="font-size:12px">' + an(arr.length) + '</span>' +
        '<button class="btn-line" style="padding:5px 10px;font-size:11.5px" data-act="goalSectionOpen" data-arg="' + A.esc(JSON.stringify([key])) + '">' + T('القسم') + ' ›</button>' +
        '<button class="btn-line" style="padding:5px 9px;font-size:14px" data-act="addGoal" data-arg="' + A.esc(JSON.stringify([key])) + '">+</button></div></div>';
      if (!arr.length) {
        h += '<div class="card" style="padding:12px 16px"><div class="muted" style="font-size:12.5px">' + T('لا يوجد هدف في هذا التصنيف.') + '</div></div>';
      } else {
        for (var q = 0; q < arr.length; q++) h += goalCard(arr[q]);
      }
    }

    if (archivedN) {
      h += '<div style="padding:14px 18px 4px"><button class="btn-line" style="width:100%" data-act="goalArchivedToggle" data-arg="[]">' +
        T('المؤرشفة') + ' (' + an(archivedN) + ')</button></div>';
      if (showArchived) {
        var arch = all.filter(function (g) { return !!g.archivedAt; });
        h += '<div class="card">' + arch.map(function (g) {
          return '<div class="srow"><span style="flex:1;font-size:13px">' + esc(g.title) + '</span>' +
            '<button class="btn-line mini" data-act="goalUnarchive" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('رجّعه') + '</button></div>';
        }).join('') + '</div>';
      }
    }
    el.innerHTML = h + '<div style="height:12px"></div>';
  };

  /* ---------- أفعال الأهداف ---------- */
  function logProgress(g, before, after) {
    /* بالكلام مش بسهم: السهم في RTL بيتقري بالعكس */
    pushLog(typeOf(g), 'progress', T('الهدف') + ' «' + g.title + '»: ' + T('من') + ' ' + an(before) + ' ' + T('إلى') + ' ' + an(after) + ' (' + T('من') + ' ' + an(g.target || 0) + ')');
  }
  App.goalStep = function (gid, d) {
    var g = goalById(gid);
    if (!g) return;
    var before = +g.done || 0;
    var after = before + (d > 0 ? 1 : -1);
    if (after < 0) after = 0;
    if (after === before) return;                     /* − عند صفر ما بيسجلش ولا بيغيّر */
    if (g.target && after > g.target) after = g.target;
    g.done = after;
    logProgress(g, before, after);
    afterChange(typeOf(g));
    A.render();
  };
  App.goalStepToggle = function (gid, sid) {
    var g = goalById(gid);
    if (!g) return;
    var st = null;
    for (var i = 0; i < g.steps.length; i++) if (g.steps[i].id === sid) st = g.steps[i];
    if (!st) return;
    st.done = !st.done;
    pushLog(typeOf(g), st.done ? 'stage-done' : 'stage-open', T('مرحلة') + ' «' + st.text + '»: ' + (st.done ? T('اتقفلت') : T('اتفتحت')) + ' — ' + T('الهدف') + ' «' + g.title + '»');
    if (st.done && g.steps.length && g.steps.every(function (x) { return x.done; })) {
      pushLog(typeOf(g), 'complete', T('كل مراحل الهدف خلصت') + ': «' + g.title + '»');
    }
    afterChange(typeOf(g));
    A.render();
  };
  App.goalStepAdd = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    A.openSheet('<h3>' + T('مرحلة جديدة') + '</h3>' +
      '<input type="text" id="gstT" placeholder="' + T('خطوة صغيرة تقرّبك من الهدف…') + '">' +
      '<button class="go" data-act="goalStepSave" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('حفظ') + '</button>');
    setTimeout(function () { var e = document.getElementById('gstT'); if (e) e.focus(); }, 60);
  };
  App.goalStepSave = function (gid) {
    var g = goalById(gid);
    var el = document.getElementById('gstT');
    var v = (el && el.value || '').trim();
    if (!g) return;
    if (!v) { A.toast(T('اكتب الخطوة')); return; }
    g.steps.push({ id: A.id(), text: v, done: false });
    pushLog(typeOf(g), 'step-add', T('مرحلة جديدة') + ': «' + v + '» — ' + T('الهدف') + ' «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render();
  };
  App.goalStepDel = function (gid, sid) {
    var g = goalById(gid);
    if (!g) return;
    for (var i = 0; i < g.steps.length; i++) {
      if (g.steps[i].id === sid) {
        var st = g.steps[i];
        g.steps.splice(i, 1);
        pushLog(typeOf(g), 'step-del', T('مرحلة اتحذفت') + ': «' + st.text + '» — ' + T('الهدف') + ' «' + g.title + '»');
        break;
      }
    }
    afterChange(typeOf(g));
    A.render();
  };

  /* هدف جديد / تعديل */
  var draftType = 'secondary', editingId = null;
  App.addGoal = function (type) {
    draftType = TYPES.indexOf(type) >= 0 ? type : 'secondary';
    editingId = null;
    A.openSheet('<h3>' + T('هدف جديد') + '</h3>' +
      '<input type="text" id="gTitle" placeholder="' + T('اسم الهدف…') + '">' +
      '<input type="number" id="gTarget" placeholder="' + T('القيمة المستهدفة؟') + '" inputmode="numeric">' +
      '<input type="text" id="gUnit" placeholder="' + T('الوحدة (اختياري): فيديو، جزء، صفحة…') + '">' +
      '<div class="chips" style="margin:10px 0 14px">' +
      TYPES.map(function (k) {
        return '<button class="chip' + (k === draftType ? ' on' : '') + '" data-act="pickGoalType" data-arg="' + A.esc(JSON.stringify([k])) + '">' + T(ONELABEL[k]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="goalSave" data-arg="[]">' + T('حفظ الهدف') + '</button>');
    setTimeout(function () { var e = document.getElementById('gTitle'); if (e) e.focus(); }, 60);
  };
  App.addGoalSheet = function () { App.addGoal('secondary'); };
  App.pickGoalType = function (k) {
    draftType = k;
    var chips = document.querySelectorAll('#sheet .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
    var btn = document.querySelector('#sheet .chip[data-arg*="' + k + '"]');
    if (btn) btn.classList.add('on');
  };
  App.goalSave = function () {
    var tEl = document.getElementById('gTitle'), nEl = document.getElementById('gTarget'), uEl = document.getElementById('gUnit');
    var title = (tEl && tEl.value || '').trim();
    var target = parseInt((nEl && nEl.value) || '0', 10);
    var unit = (uEl && uEl.value || '').trim();
    if (!title) { A.toast(T('اكتب اسم الهدف')); return; }
    if (editingId) {
      var g = goalById(editingId);
      if (!g) return;
      var beforeType = typeOf(g);
      g.title = title;
      g.target = target > 0 ? target : g.target;
      g.unit = unit;
      if (g.type !== draftType) {
        g.type = draftType;
        pushLog(beforeType, 'type-change', T('الهدف') + ' «' + g.title + '» ' + T('انتقل لهذا القسم') + ' (' + T(LABEL[draftType]) + ')');
      }
      pushLog(draftType, 'goal-edit', T('تعديل هدف') + ': «' + g.title + '»');
      editingId = null;
      A.closeSheet(); afterChange(draftType); A.render(); A.toast(T('اتحفظ'));
      return;
    }
    var ng = { id: A.id(), title: title, type: draftType, target: target > 0 ? target : 10, done: 0, unit: unit, steps: [], createdAt: stamp() };
    S().goals.push(ng);
    pushLog(draftType, 'goal-new', T('هدف جديد') + ': «' + title + '» — ' + T('الهدف') + ' ' + an(ng.target) + (unit ? ' ' + unit : ''));
    A.closeSheet(); afterChange(draftType); A.render(); A.toast(T('أُضيف'));
  };
  App.goalEdit = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    editingId = gid;
    draftType = typeOf(g);
    A.openSheet('<h3>' + T('تعديل الهدف') + '</h3>' +
      '<input type="text" id="gTitle" value="' + esc(g.title) + '">' +
      '<input type="number" id="gTarget" value="' + (g.target || 0) + '" inputmode="numeric">' +
      '<input type="text" id="gUnit" value="' + esc(g.unit || '') + '" placeholder="' + T('الوحدة (اختياري)') + '">' +
      '<div class="chips" style="margin:10px 0 14px">' +
      TYPES.map(function (k) {
        return '<button class="chip' + (k === draftType ? ' on' : '') + '" data-act="pickGoalType" data-arg="' + A.esc(JSON.stringify([k])) + '">' + T(ONELABEL[k]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="goalSave" data-arg="[]">' + T('حفظ') + '</button>');
  };
  App.goalMore = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    A.openSheet('<h3>' + esc(g.title) + '</h3>' +
      '<button class="go" data-act="goalComplete" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('إكمال الهدف') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="goalArchive" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('أرشفة') + '</button>' +
      '<button class="go ghost" style="margin-top:8px;color:#C4574A" data-act="goalDelete" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('حذف') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إلغاء') + '</button>');
  };
  App.goalComplete = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    var before = +g.done || 0;
    g.done = g.target || before;
    logProgress(g, before, g.done);
    pushLog(typeOf(g), 'complete', T('الهدف اكتمل') + ': «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render(); A.toast(T('مبروك — الهدف اكتمل'));
  };
  App.goalArchive = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    g.archivedAt = stamp();
    pushLog(typeOf(g), 'archive', T('أرشفة هدف') + ': «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render(); A.toast(T('اتأرشف'));
  };
  App.goalUnarchive = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    delete g.archivedAt;
    pushLog(typeOf(g), 'archive', T('رجّع هدف من الأرشيف') + ': «' + g.title + '»');
    afterChange(typeOf(g)); A.render();
  };
  App.goalArchivedToggle = function () { showArchived = !showArchived; A.render(); };
  App.goalDelete = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    A.openSheet('<h3>' + T('حذف هدف') + '</h3><div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">' +
      T('سيُحذف') + ' «' + esc(g.title) + '» ' + T('وكل مراحله. فيه تراجع بعد الحذف.') + '</div>' +
      '<button class="go" style="background:#C4574A" data-act="goalDeleteYes" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('احذف') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إلغاء') + '</button>');
  };
  App.goalDeleteYes = function (gid) {
    var i = indexOf(gid);
    if (i < 0) return;
    var g = S().goals[i];
    undoBuf = { goal: g, index: i };
    S().goals.splice(i, 1);
    pushLog(typeOf(g), 'delete', T('حذف هدف') + ': «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render(); A.toast(T('اتحذف — فيه تراجع'));
  };
  App.goalUndoDelete = function () {
    if (!undoBuf) return;
    var g = undoBuf.goal;
    S().goals.splice(Math.min(undoBuf.index, S().goals.length), 0, g);
    pushLog(typeOf(g), 'restore', T('تراجع عن حذف') + ': «' + g.title + '»');
    undoBuf = null;
    afterChange(typeOf(g)); A.render(); A.toast(T('رجّعنا الهدف'));
  };
})();
