/* Khaled Yousry — تبويبات قسم الأهداف: سجل / إضافات / خطة عمل / متابعة التقدم.
   البيانات من المخطط الموحّد في p47: goalSections[type] =
     {log:[{id,ts,kind,text}], notes:[{id,ts,text}], plan:[{id,text,done}], points:[{d,p}]}
   الملف ده عرض وأفعال القسم بس — تسجيل الأحداث نفسه في p47. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  var TYPES = ['daily', 'weekly', 'monthly', 'secondary', 'life'];
  var LABEL = { daily: 'أهداف يومية', weekly: 'أهداف أسبوعية', monthly: 'أهداف شهرية', secondary: 'أهداف ثانوية', life: 'أهداف العمر' };
  var open = null, tab = 'log', drill = null;

  function typeOf(g) {
    var t = g && g.type;
    if (t === 'side') t = 'secondary';
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i] === t) return t;
    return 'secondary';
  }
  function sec(type) { return App.goalSectionData(type); }
  function goalsOf(type) {
    var s = S(), out = [];
    for (var i = 0; i < (s.goals || []).length; i++) {
      var g = s.goals[i];
      if (!g.archivedAt && typeOf(g) === type) out.push(g);
    }
    return out;
  }
  function goalById(gid) {
    var g = S().goals || [];
    for (var i = 0; i < g.length; i++) if (g[i].id === gid) return g[i];
    return null;
  }
  function dLabel(dstr) {
    try { return A.dateLabel(new Date(dstr + 'T12:00:00')); } catch (e) { return dstr; }
  }

  /* ---------- الرسم: المحور الأفقي بترتيب زمني حقيقي ---------- */
  function chart(points) {
    var pts = (points || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    if (pts.length < 2) return '<div class="muted" style="font-size:11.5px">' + T('لسه مفيش نقاط كفاية للرسم — أي تقدّم بيسجل نقطة.') + '</div>';
    var W = 280, H = 64, pad = 6;
    var t0 = new Date(pts[0].d + 'T12:00:00').getTime();
    var t1 = new Date(pts[pts.length - 1].d + 'T12:00:00').getTime();
    var span = Math.max(86400000, t1 - t0);
    function xOf(d) { return pad + (new Date(d + 'T12:00:00').getTime() - t0) / span * (W - pad * 2); }
    function yOf(p) { return H - pad - (Math.max(0, Math.min(100, p)) / 100) * (H - pad * 2); }
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + xOf(p.d).toFixed(1) + ' ' + yOf(p.p).toFixed(1); }).join(' ');
    var last = pts[pts.length - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + T('رسم التقدم') + '">' +
      '<line x1="' + pad + '" y1="' + (H - pad) + '" x2="' + (W - pad) + '" y2="' + (H - pad) + '" stroke="var(--line)" stroke-width="1"/>' +
      '<path d="' + d + '" fill="none" stroke="var(--teal)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="' + xOf(last.d).toFixed(1) + '" cy="' + yOf(last.p).toFixed(1) + '" r="3.2" fill="var(--teal)"/>' +
      '</svg>' +
      '<div style="display:flex;justify-content:space-between;margin-top:2px">' +
      '<span class="muted" style="font-size:10.5px">' + esc(dLabel(pts[0].d)) + '</span>' +
      '<span class="muted" style="font-size:10.5px">' + esc(dLabel(last.d)) + '</span></div>';
  }

  function chip(label, on, act, arg) {
    return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-arg="' + A.esc(JSON.stringify(arg)) + '">' + label + '</button>';
  }

  /* ---------- هدف مفرد (حفر من التقدم) ---------- */
  function goalDetail(g) {
    var p = App.goalPct(g);
    var h = '<div class="card">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">' +
      '<button class="round-btn" data-act="goalDrillClose" data-arg="[]" aria-label="' + T('رجوع') + '">' + A.IC.back + '</button>' +
      '<div style="flex:1"><div class="muted" style="font-size:11px;font-weight:800">' + T('هدف داخل القسم') + '</div>' +
      '<div style="font-size:15.5px;font-weight:800">' + esc(g.title) + '</div></div></div>' +
      '<div class="bar"><i style="width:' + p + '%"></i></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px">' +
      '<span class="muted" style="font-size:12px">' + an(g.done || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + (g.unit ? ' ' + esc(g.unit) : '') + '</span>' +
      '<span dir="ltr" style="font-size:12.5px;font-weight:800;color:var(--teal)">' + an(p) + '٪</span></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
      '<button class="btn-line" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, -1])) + '">−</button>' +
      '<button class="btn-teal" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, 1])) + '">+</button>' +
      '<button class="btn-line" style="padding:9px 12px" data-act="goalEdit" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('تعديل') + '</button>' +
      '</div>' +
      (g.steps.length ? '<div style="margin-top:10px">' + g.steps.map(function (x) {
        return '<div class="task" style="padding:6px 0;align-items:center">' +
          '<div class="txt" style="font-size:13px' + (x.done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + esc(x.text) + '</div>' +
          '<button class="cb small' + (x.done ? ' on' : '') + '" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([g.id, x.id])) + '">' + A.IC.check + '</button></div>';
      }).join('') + '</div>' : '') +
      '</div>';
    return h;
  }

  function render() {
    var el = document.getElementById('s-goals');
    if (!el) return;
    var type = open;
    var data = sec(type);
    var gs = goalsOf(type);
    var pct = App.sectionPct(type);
    var r = App.goalRate7(type);

    var h = '<div class="hdr"><div><div class="sub">' + an(gs.length) + ' ' + T('هدف') + ' · ' + an(pct) + '٪</div>' +
      '<h1>' + T(LABEL[type]) + '</h1></div>' +
      '<button class="round-btn" data-act="goalSectionClose" data-arg="[]" aria-label="' + T('رجوع') + '">' + A.IC.back + '</button></div>';

    if (drill) {
      var dg = goalById(drill);
      if (dg) { el.innerHTML = h + goalDetail(dg) + '<div style="height:14px"></div>'; hideFab(); return; }
      drill = null;
    }

    var tabs = [['log', 'السجل'], ['notes', 'إضافات'], ['plan', 'خطة عمل'], ['progress', 'متابعة التقدم']];
    h += '<div class="chips" style="padding:0 18px 10px">' + tabs.map(function (t) {
      return chip(T(t[1]), tab === t[0], 'goalSectionTab', [t[0]]);
    }).join('') + '</div>';

    if (tab === 'log') {
      var rows = data.log.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 80);
      h += '<div class="card"><div class="card-h"><h3>' + T('سجل القسم') + '</h3><span class="muted" style="font-size:12px">' + an(data.log.length) + ' · ' + T('الأحدث أولًا') + '</span></div>';
      if (!rows.length) {
        h += '<div class="muted" style="font-size:13px;line-height:1.9">' + T('مفيش أحداث بعد. أي تقدّم أو مرحلة أو هدف جديد بيتسجل هنا بتاريخه.') + '</div>';
      } else {
        h += rows.map(function (e) {
          var d = new Date(+e.ts || Date.now());
          var hh = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
          return '<div class="srow" style="align-items:flex-start"><span style="flex:1;font-size:13px;line-height:1.8">' + esc(e.text) + '</span>' +
            '<span class="muted" style="font-size:11px;white-space:nowrap">' + an(A.ymd(d).slice(8)) + '/' + an(A.ymd(d).slice(5, 7)) + ' · ' + an(hh) + '</span></div>';
        }).join('');
      }
      h += '</div>';
    }

    if (tab === 'notes') {
      var notes = data.notes.slice().sort(function (a, b) { return b.ts - a.ts; });
      h += '<div class="card"><div class="card-h"><h3>' + T('إضافات القسم') + '</h3><span class="muted" style="font-size:12px">' + an(notes.length) + '</span></div>' +
        (notes.length ? notes.map(function (n) {
          var d = new Date(+n.ts || Date.now());
          var isLink = /^https?:\/\//i.test(n.text || '');
          return '<div style="padding:9px 0;border-bottom:1px solid var(--line)">' +
            (isLink
              ? '<a href="' + esc(n.text) + '" target="_blank" rel="noopener" style="font-size:13px;word-break:break-all;color:var(--teal)">' + esc(n.text) + '</a>'
              : '<div style="font-size:13.5px;font-weight:700;line-height:1.7">' + esc(n.text) + '</div>') +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">' +
            '<span class="muted" style="font-size:11px">' + esc(dLabel(A.ymd(d))) + '</span>' +
            '<button class="btn-line mini" data-act="goalSectionNoteDel" data-arg="' + A.esc(JSON.stringify([n.id])) + '">' + T('حذف') + '</button></div></div>';
        }).join('') : '<div class="muted" style="font-size:13px;line-height:1.9">' + T('مفيش ملاحظات أو ملحقات في القسم ده.') + '</div>') +
        '<input id="gsNote" type="text" placeholder="' + T('ملاحظة أو رابط ملحق…') + '" style="margin-top:10px">' +
        '<button class="go" style="margin-top:8px" data-act="goalSectionNoteAdd" data-arg="[]">' + T('إضافة') + '</button></div>';
    }

    if (tab === 'plan') {
      var doneN = data.plan.filter(function (x) { return x.done; }).length;
      h += '<div class="card"><div class="card-h"><h3>' + T('خطة عمل القسم') + '</h3>' +
        '<span class="muted" style="font-size:12px">' + an(doneN) + ' / ' + an(data.plan.length) + '</span></div>';
      h += data.plan.length ? data.plan.map(function (p) {
        return '<div class="task" style="padding:7px 0;align-items:center">' +
          '<div class="txt" style="font-size:13.5px' + (p.done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + esc(p.text) + '</div>' +
          '<button class="cb small' + (p.done ? ' on' : '') + '" data-act="goalSectionPlanToggle" data-arg="' + A.esc(JSON.stringify([p.id])) + '">' + A.IC.check + '</button>' +
          '<button class="task-more" data-act="goalSectionPlanDel" data-arg="' + A.esc(JSON.stringify([p.id])) + '">×</button></div>';
      }).join('') : '<div class="muted" style="font-size:13px;line-height:1.9">' + T('لسه مفيش خطة للقسم ده. اكتب أول خطوة.') + '</div>';
      h += '<input id="gsPlan" type="text" placeholder="' + T('خطوة في خطة القسم…') + '" style="margin-top:10px">' +
        '<button class="go" style="margin-top:8px" data-act="goalSectionPlanAdd" data-arg="[]">' + T('إضافة خطوة') + '</button></div>';
    }

    if (tab === 'progress') {
      h += '<div class="card"><div class="card-h"><h3>' + T('تقدّم القسم') + '</h3>' +
        '<span dir="ltr" style="font-size:15px;font-weight:800;color:var(--teal)">' + an(pct) + '٪</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div style="display:flex;gap:10px;margin-top:12px">' +
        '<div style="flex:1;background:var(--teal-tint);border-radius:14px;padding:10px">' +
        '<div class="muted" style="font-size:11px">' + T('معدل آخر ٧ أيام') + '</div>' +
        '<div style="font-size:15px;font-weight:800">' + (r ? an(Math.abs(Math.round(r.total))) + '٪' : '—') + '</div>' +
        (r ? '<div class="muted" style="font-size:10px">' + (r.total >= 0 ? T('زيادة') : T('نقصان')) + ' · ' + T('يوميًا') + ' ' + an(Math.abs(Math.round(r.perDay * 10) / 10)) + '٪</div>' : '') +
        '</div>' +
        '<div style="flex:1;background:var(--gold-tint);border-radius:14px;padding:10px">' +
        '<div class="muted" style="font-size:11px">' + T('أهداف القسم') + '</div>' +
        '<div style="font-size:15px;font-weight:800">' + an(gs.length) + '</div></div></div>' +
        '<div style="margin-top:14px">' + chart(data.points) + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px" data-act="goalSectionSnap" data-arg="[]">' + T('سجّل نقطة النهارده') + '</button></div>';

      h += '<div class="card"><div class="card-h"><h3>' + T('أهداف القسم') + '</h3><span class="muted" style="font-size:11.5px">' + T('اضغط على هدف لتفاصيله') + '</span></div>' +
        (gs.length ? gs.map(function (g) {
          var p = App.goalPct(g);
          return '<div class="srow" data-act="goalDrill" data-arg="' + A.esc(JSON.stringify([g.id])) + '" style="cursor:pointer">' +
            '<span style="flex:1;font-size:13px">' + esc(g.title) + '</span>' +
            '<span class="muted" style="font-size:12px">' + an(g.done || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + ' · ' + an(p) + '٪</span>' +
            '<span style="color:var(--muted2);margin-right:6px">‹</span></div>';
        }).join('') : '<div class="muted" style="font-size:13px">' + T('مفيش أهداف في القسم ده.') + '</div>') + '</div>';
    }

    el.innerHTML = h + '<div style="height:14px"></div>';
    hideFab();
  }
  function hideFab() {
    var f = document.getElementById('fab');
    if (f) f.style.display = 'none';
  }

  var baseGoals = App.screens.goals;
  App.screens.goals = function () {
    if (open) { render(); return; }
    if (baseGoals) return baseGoals.apply(this, arguments);
  };

  App.goalSectionOpen = function (k) {
    open = TYPES.indexOf(k) >= 0 ? k : 'secondary';
    tab = 'log'; drill = null;
    A.render();
  };
  App.goalSectionClose = function () {
    open = null; drill = null;
    var f = document.getElementById('fab');
    if (f) f.style.display = 'flex';
    A.render();
  };
  App.goalSectionTab = function (t) { tab = t; drill = null; A.render(); };
  App.goalDrill = function (gid) { drill = gid; A.render(); };
  App.goalDrillClose = function () { drill = null; A.render(); };
  App.goalSectionSnap = function () {
    App.goalSectionData(open);
    var s = S();
    var d = A.today(), p = App.sectionPct(open);
    var pts = App.goalSectionData(open).points;
    var found = false;
    for (var i = 0; i < pts.length; i++) if (pts[i].d === d) { pts[i].p = p; found = true; }
    if (!found) { pts.push({ d: d, p: p }); pts.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); }); }
    A.save(); A.toast(T('اتسجلت نقطة')); A.render();
  };

  App.goalSectionNoteAdd = function () {
    var el = document.getElementById('gsNote');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الملاحظة')); return; }
    App.goalSectionData(open).notes.push({ id: A.id(), ts: Date.now(), text: v });
    App.goalLog(open, 'note', T('إضافة في القسم') + ': ' + v.slice(0, 60));
    A.save(); A.render();
  };
  App.goalSectionNoteDel = function (nid) {
    var sec = App.goalSectionData(open);
    for (var i = 0; i < sec.notes.length; i++) if (sec.notes[i].id === nid) { sec.notes.splice(i, 1); break; }
    A.save(); A.render();
  };
  App.goalSectionPlanAdd = function () {
    var el = document.getElementById('gsPlan');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الخطوة')); return; }
    App.goalSectionData(open).plan.push({ id: A.id(), text: v, done: false });
    App.goalLog(open, 'step-add', T('خطوة جديدة في الخطة') + ': ' + v.slice(0, 60));
    A.save(); A.render();
  };
  App.goalSectionPlanToggle = function (pid) {
    var sec = App.goalSectionData(open);
    for (var i = 0; i < sec.plan.length; i++) {
      if (sec.plan[i].id === pid) {
        sec.plan[i].done = !sec.plan[i].done;
        App.goalLog(open, sec.plan[i].done ? 'stage-done' : 'stage-open', T('خطوة الخطة') + ' «' + sec.plan[i].text + '»: ' + (sec.plan[i].done ? T('اتقفلت') : T('اتفتحت')));
        break;
      }
    }
    A.save(); A.render();
  };
  App.goalSectionPlanDel = function (pid) {
    var sec = App.goalSectionData(open);
    for (var i = 0; i < sec.plan.length; i++) {
      if (sec.plan[i].id === pid) {
        App.goalLog(open, 'step-del', T('خطوة اتحذفت من الخطة') + ': «' + sec.plan[i].text + '»');
        sec.plan.splice(i, 1);
        break;
      }
    }
    A.save(); A.render();
  };
})();
