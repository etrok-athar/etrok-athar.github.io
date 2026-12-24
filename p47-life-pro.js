/* Khaled Yousry — خطوات فرعية للمهمة + أنواع الأهداف وقسم «أهداف العمر».
   ملف مستقل بيوسّع المهام والأهداف من غير ما يغيّر شكلهم القديم. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  /* أرقام عربية في كل الشاشات — مش مربوطة بلغة الواجهة */
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  function findTask(id) {
    var s = S();
    for (var i = 0; i < s.tasks.length; i++) if (s.tasks[i].id === id) return s.tasks[i];
    return null;
  }

  /* ================= ١) الخطوات الفرعية ================= */
  function steps(t) { if (!t.steps) t.steps = []; return t.steps; }
  function stats(t) {
    var st = t.steps || [], n = st.length, d = 0;
    for (var i = 0; i < n; i++) if (st[i].done) d++;
    return { n: n, done: d, pct: n ? d / n : 0 };
  }
  /* المهمة تتأشر لوحدها لما كل خطواتها تخلص، وترجع تتفتح لو خطوة اتشالت */
  function syncDone(t) {
    var s = stats(t);
    if (!s.n) return;
    if (s.done === s.n && !t.done) { t.done = true; t.doneDate = A.today(); t.autoDone = true; return; }
    if (s.done < s.n && t.done && t.autoDone) { t.done = false; t.doneDate = ''; }
  }

  var rowBase = A.taskRow;
  A.taskRow = function (t, compact) {
    var html = rowBase(t, compact);
    /* ⋯ مش موجود في خط الواجهة فكان بيطلع *** — بنستبدله بنقاط SVG */
    if (html.indexOf('\u22ef') > -1) {
      html = html.split('\u22ef').join('<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>');
    }
    var s = stats(t);
    if (!s.n) return html;
    var chip = '<div style="display:flex;align-items:center;gap:8px;padding:0 0 10px 4px;margin-top:-4px">' +
      '<div style="flex:1;height:4px;border-radius:3px;background:var(--line);overflow:hidden">' +
      '<i style="display:block;height:4px;width:' + (s.pct * 100).toFixed(0) + '%;background:' + (s.pct >= 1 ? 'var(--teal)' : 'var(--gold)') + '"></i></div>' +
      '<span style="font-size:11px;font-weight:800;color:var(--muted)">' + an(s.done) + ' من ' + an(s.n) + '</span></div>';
    return '<div>' + html + chip + '</div>';
  };

  function stepsBlock(t) {
    var st = steps(t), h = '';
    h += '<div style="font-size:13.5px;font-weight:800;margin:14px 0 6px">' + T('الخطوات الفرعية') +
      (st.length ? ' <span style="font-weight:700;color:var(--muted);font-size:12px">' + an(stats(t).done) + ' من ' + an(st.length) + '</span>' : '') + '</div>';
    for (var i = 0; i < st.length; i++) {
      h += '<div class="task" style="padding:6px 0;align-items:center">' +
        '<div class="txt" style="font-size:13.5px' + (st[i].done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + esc(st[i].t) + '</div>' +
        '<button class="cb small' + (st[i].done ? ' on' : '') + '" data-act="taskStepToggle" data-arg="' + A.esc(JSON.stringify([t.id, i])) + '">' + A.IC.check + '</button>' +
        '<button class="task-more" data-act="taskStepDel" data-arg="' + A.esc(JSON.stringify([t.id, i])) + '">×</button></div>';
    }
    h += '<div style="display:flex;gap:8px;margin-top:8px">' +
      '<input id="tstepIn" type="text" placeholder="' + T('خطوة صغيرة…') + '" style="flex:1">' +
      '<button class="btn-teal" style="padding:10px 14px" data-act="taskStepAdd" data-arg="' + A.esc(JSON.stringify([t.id])) + '">' + T('إضافة') + '</button></div>';
    return h;
  }

  var sheetBase = App.taskSheet;
  App.taskSheet = function (tid) {
    sheetBase(tid);
    var sheet = document.querySelector('.sheet');
    var t = findTask(tid);
    if (!sheet || !t) return;
    var box = document.createElement('div');
    box.innerHTML = stepsBlock(t);
    sheet.insertBefore(box, sheet.lastChild);
  };

  function reopen(tid) {
    A.save();
    try { A.closeSheet(); } catch (e) {}
    A.render();
    setTimeout(function () { App.taskSheet(tid); }, 70);
  }

  App.taskStepAdd = function (tid) {
    var t = findTask(tid); if (!t) return;
    var el = document.getElementById('tstepIn');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الخطوة')); return; }
    steps(t).push({ t: v, done: false });
    syncDone(t);
    reopen(tid);
  };
  App.taskStepToggle = function (tid, k) {
    var t = findTask(tid); if (!t) return;
    var st = steps(t);
    if (!st[k]) return;
    st[k].done = !st[k].done;
    syncDone(t);
    reopen(tid);
  };
  App.taskStepDel = function (tid, k) {
    var t = findTask(tid); if (!t) return;
    steps(t).splice(k, 1);
    syncDone(t);
    reopen(tid);
  };

  /* ================= ٢) أنواع الأهداف ================= */
  var KINDS = [
    ['daily', 'يومي'],
    ['weekly', 'أسبوعي'],
    ['monthly', 'شهري'],
    ['side', 'ثانوي'],
    ['life', 'هدف عمر']
  ];
  function kindLabel(k) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0] === k) return KINDS[i][1];
    return 'ثانوي';
  }
  function kindOf(g) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0] === g.kind) return g.kind;
    return 'side';
  }
  function pctOf(g) {
    var tgt = Math.max(1, g.target || 1);
    return Math.max(0, Math.min(1, (g.now || 0) / tgt));
  }
  function pctText(g) { return an(Math.round(pctOf(g) * 100)) + '٪'; }

  function stepsRows(g, i) {
    var st = g.steps || [], h = '';
    for (var k = 0; k < st.length; k++) {
      h += '<div class="task" style="padding:7px 0;align-items:flex-start">' +
        '<div class="txt" style="font-size:13px">' +
          '<div' + (st[k].done ? ' style="text-decoration:line-through;color:var(--muted2)"' : '') + '>' + esc(st[k].t) + '</div>' +
          (st[k].crit ? '<div class="muted" style="font-size:11.5px;margin-top:2px">' + T('المعيار:') + ' ' + esc(st[k].crit) + '</div>' : '') +
          (st[k].due ? '<div class="muted" style="font-size:11.5px">' + T('الموعد:') + ' ' + esc(st[k].due) + '</div>' : '') +
        '</div>' +
        '<button class="cb small' + (st[k].done ? ' on' : '') + '" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([i, k])) + '">' + A.IC.check + '</button>' +
        '<button class="task-more" data-act="goalStageEdit" data-arg="' + A.esc(JSON.stringify([i, k])) + '">✎</button>' +
        '<button class="task-more" data-act="goalStepDel" data-arg="' + A.esc(JSON.stringify([i, k])) + '">×</button></div>';
    }
    return h;
  }

  function goalActions(i, extra) {
    return '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
      '<button class="btn-line" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([i, -1])) + '">−</button>' +
      '<button class="btn-teal" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([i, 1])) + '">+</button>' +
      '<button class="btn-line" style="padding:9px 12px" data-act="goalAddStep" data-arg="' + A.esc(JSON.stringify([i])) + '">+ ' + T('مرحلة') + '</button>' +
      '<button class="btn-line" style="padding:9px 12px" data-act="goalKindSheet" data-arg="' + A.esc(JSON.stringify([i])) + '">' + T('النوع') + '</button>' +
      (extra || '') +
      '</div>';
  }

  function goalCard(g, i) {
    var pct = pctOf(g);
    var done = (g.steps || []).filter(function (x) { return x.done; }).length;
    return '<div class="card">' +
      '<div class="card-h" style="margin-bottom:6px">' +
        '<div><div class="muted" style="font-size:11px;font-weight:800;margin-bottom:2px">' + T(kindLabel(kindOf(g))) + '</div>' +
        '<h3 style="font-size:15.5px">' + esc(g.t) + '</h3></div>' +
        '<span style="font-size:13px;font-weight:800;color:var(--teal)">' + an(g.now || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + '</span></div>' +
      '<div class="bar"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px">' +
        '<span class="muted" style="font-size:11.5px">' + (g.steps && g.steps.length ? an(done) + ' من ' + an(g.steps.length) + ' مرحلة' : '') + '</span>' +
        '<span dir="ltr" style="font-size:12px;font-weight:800;color:var(--teal)">' + pctText(g) + '</span></div>' +
      (g.steps && g.steps.length ? '<div style="margin-top:8px">' + stepsRows(g, i) + '</div>' : '') +
      goalActions(i, '<button class="btn-line" style="padding:9px 12px;color:#C4574A" data-act="goalDelete" data-arg="' + A.esc(JSON.stringify([i])) + '">' + T('حذف') + '</button>') +
      '</div>';
  }

  /* هدف العمر: كارت مميّز — نسبة كبيرة على الهدف نفسه + آخر مرحلة وصلها */
  function lifeCard(g, i) {
    var pct = pctOf(g);
    var st = g.steps || [];
    var done = st.filter(function (x) { return x.done; }).length;
    var nextStage = null;
    for (var k = 0; k < st.length; k++) if (!st[k].done) { nextStage = st[k]; break; }
    var ring = 2 * Math.PI * 34;
    return '<div style="border-radius:22px;padding:18px 18px 16px;margin-bottom:14px;background:linear-gradient(150deg,#1E3A32 0%,#12271F 60%,#0E1F19 100%);color:#F4EBD6;box-shadow:0 12px 26px rgba(18,39,31,.22)">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">' +
        '<span style="font-size:10.5px;font-weight:800;letter-spacing:.4px;padding:4px 10px;border-radius:999px;background:rgba(242,201,109,.16);color:#F2C96D">' + T('هدف عمر') + '</span>' +
        '<span style="font-size:10.5px;opacity:.7">' + (st.length ? an(done) + ' من ' + an(st.length) + ' مرحلة' : '') + '</span></div>' +
      '<div style="display:flex;align-items:center;gap:14px">' +
        '<div style="position:relative;width:82px;height:82px;flex:0 0 auto">' +
          '<svg viewBox="0 0 80 80" width="82" height="82" role="img" aria-label="' + pctText(g) + '">' +
            '<circle cx="40" cy="40" r="34" fill="none" stroke="rgba(244,235,214,.16)" stroke-width="7"/>' +
            '<circle cx="40" cy="40" r="34" fill="none" stroke="#F2C96D" stroke-width="7" stroke-linecap="round" ' +
              'stroke-dasharray="' + (ring * pct).toFixed(1) + ' ' + ring.toFixed(1) + '" transform="rotate(-90 40 40)"/>' +
          '</svg>' +
          '<div dir="ltr" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#F4EBD6">' + pctText(g) + '</div>' +
        '</div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:16.5px;font-weight:800;line-height:1.4">' + esc(g.t) + '</div>' +
          '<div style="font-size:12.5px;opacity:.82;margin-top:4px">' + A.tf('وصلت فيه لحد {a} من {b}', { a: '<b style="color:#F2C96D">' + an(g.now || 0) + '</b>', b: an(g.target || 0) + (g.unit ? ' ' + esc(g.unit) : '') }) + '</div>' +
          (nextStage ? '<div style="font-size:12px;opacity:.7;margin-top:3px">' + T('المرحلة الجاية:') + ' ' + esc(nextStage.t) + '</div>' : '') +
        '</div></div>' +
      (st.length ? '<div style="margin-top:12px;border-top:1px solid rgba(244,235,214,.14);padding-top:6px">' +
        st.map(function (x, k) {
          return '<div style="display:flex;align-items:center;gap:9px;padding:5px 0">' +
            '<span style="width:7px;height:7px;border-radius:50%;background:' + (x.done ? '#F2C96D' : 'rgba(244,235,214,.25)') + '"></span>' +
            '<span style="flex:1;min-width:0;font-size:13px;line-height:1.7;padding:0 2px;' + (x.done ? 'opacity:.62;text-decoration:line-through' : '') + '">' + esc(x.t) + '</span>' +
            '<button style="background:none;border:0;color:rgba(244,235,214,.75);font-size:16px;padding:2px 6px" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([i, k])) + '">' + (x.done ? '↺' : '✓') + '</button></div>';
        }).join('') + '</div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
        '<button style="flex:1;padding:10px;border-radius:14px;border:1px solid rgba(244,235,214,.22);background:rgba(244,235,214,.06);color:#F4EBD6;font-weight:800;font-size:13px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([i, 1])) + '">' + T('قدّمت خطوة') + '</button>' +
        '<button style="padding:10px 14px;border-radius:14px;border:1px solid rgba(244,235,214,.22);background:none;color:#F4EBD6;font-weight:800;font-size:13px" data-act="goalAddStep" data-arg="' + A.esc(JSON.stringify([i])) + '">+ ' + T('مرحلة') + '</button>' +
        '<button style="padding:10px 12px;border-radius:14px;border:0;background:none;color:rgba(244,235,214,.6);font-weight:800;font-size:13px" data-act="goalDelete" data-arg="' + A.esc(JSON.stringify([i])) + '">' + T('حذف') + '</button>' +
      '</div></div>';
  }

  App.screens.goals = function () {
    var s = S();
    if (!s.goals) s.goals = [];
    var el = document.getElementById('s-goals');
    if (!el) return;
    var buckets = { daily: [], weekly: [], monthly: [], side: [], life: [] };
    for (var i = 0; i < s.goals.length; i++) {
      var g = s.goals[i];
      if (!g.steps) g.steps = [];
      if (!g.log) g.log = [];
      buckets[kindOf(g)].push({ g: g, i: i });
    }
    var life = buckets.life;

    var h = '<div class="hdr"><div><div class="sub">' + an(s.goals.length) + ' هدف · ' + an(life.length) + ' هدف عمر</div><h1>' + T('أهدافي') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.target + '</div></div>';

    /* أهداف العمر الأول — قسم مميّز مش فلتر */
    h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:2px 18px 8px">' +
      '<div><div style="font-size:17px;font-weight:800">' + T('أهداف العمر') + '</div>' +
      '<div class="muted" style="font-size:11.5px">' + T('اللي بتشتغل عليه سنين، مش أسبوع') + '</div></div>' +
      '<div style="display:flex;gap:6px">' +
      '<button class="btn-line" style="padding:7px 10px;font-size:12px" data-act="goalSectionOpen" data-arg="[&quot;life&quot;]">' + T('القسم') + ' ›</button>' +
      '<button class="btn-line" style="padding:7px 12px;font-size:12px" data-act="addLifeGoal" data-arg="[]">+ ' + T('هدف عمر') + '</button></div></div>';
    if (!life.length) {
      h += '<div class="card" style="text-align:center;padding:18px"><div class="muted" style="font-size:13px;line-height:1.9">' +
        T('لسه مفيش هدف عمر. اكتب الحاجة الكبيرة اللي نفسك توصلها، وقسّمها مراحل.') + '</div></div>';
    } else {
      for (var L = 0; L < life.length; L++) h += lifeCard(life[L].g, life[L].i);
    }

    /* باقي الأنواع */
    var order = [['daily', 'أهداف يومية'], ['weekly', 'أهداف أسبوعية'], ['monthly', 'أهداف شهرية'], ['side', 'أهداف ثانوية']];
    for (var o = 0; o < order.length; o++) {
      var key = order[o][0], arr = buckets[key];
      h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px 6px">' +
        '<div style="font-size:16px;font-weight:800">' + T(order[o][1]) + '</div>' +
        '<div style="display:flex;align-items:center;gap:8px">' +
        '<span class="muted" style="font-size:12px">' + an(arr.length) + '</span>' +
        '<button class="btn-line" style="padding:5px 10px;font-size:11.5px" data-act="goalSectionOpen" data-arg="' + A.esc(JSON.stringify([key])) + '">' + T('القسم') + ' ›</button></div></div>';
      if (!arr.length) {
        h += '<div class="card" style="padding:12px 16px"><div class="muted" style="font-size:12.5px">' +
          T('لا يوجد هدف في هذا التصنيف.') + '</div></div>';
      } else {
        for (var q = 0; q < arr.length; q++) h += goalCard(arr[q].g, arr[q].i);
      }
    }

    el.innerHTML = h + '<div style="height:12px"></div>';
  };

  /* تغيير نوع الهدف */
  App.goalKindSheet = function (i) {
    var g = S().goals[i]; if (!g) return;
    var cur = kindOf(g);
    A.openSheet('<h3>' + T('نوع الهدف') + '</h3><div class="chips" style="margin-bottom:12px">' +
      KINDS.map(function (k) {
        return '<button class="chip' + (cur === k[0] ? ' on' : '') + '" data-act="goalSetKind" data-arg="' + A.esc(JSON.stringify([i, k[0]])) + '">' + T(k[1]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go ghost" data-act="closeSheet" data-arg="[]">' + T('إغلاق') + '</button>');
  };
  App.goalSetKind = function (i, k) {
    var g = S().goals[i]; if (!g) return;
    g.kind = k;
    A.save(); A.closeSheet(); A.render(); A.toast(T('تم التحديث'));
  };

  /* هدف جديد بنوعه */
  var pendingKind = 'side';
  App.addGoalSheet = function () {
    pendingKind = 'side';
    A.openSheet('<h3>' + T('هدف جديد') + '</h3>' +
      '<input type="text" id="gt" placeholder="' + T('اسم الهدف…') + '">' +
      '<input type="number" id="gn" placeholder="' + T('القيمة المستهدفة؟') + '" inputmode="numeric">' +
      '<div class="chips" style="margin:10px 0 14px">' +
      KINDS.map(function (k, n) {
        return '<button class="chip' + (n === 3 ? ' on' : '') + '" data-act="pickGoalKind" data-arg="' + A.esc(JSON.stringify([k[0]])) + '">' + T(k[1]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="saveGoal" data-arg="[]">' + T('حفظ الهدف') + '</button>');
    setTimeout(function () { var i = document.getElementById('gt'); if (i) i.focus(); }, 60);
  };
  App.pickGoalKind = function (k) {
    pendingKind = k;
    var chips = document.querySelectorAll('#sheet .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
    var btn = document.querySelector('#sheet .chip[data-arg*="' + k + '"]');
    if (btn) btn.classList.add('on');
  };
  App.addLifeGoal = function () { App.addGoalSheet(); App.pickGoalKind('life'); };
  var saveBase = App.saveGoal;
  App.saveGoal = function () {
    var before = S().goals.length;
    saveBase();
    var s = S();
    if (s.goals.length > before) {
      var g = s.goals[s.goals.length - 1];
      g.kind = pendingKind || 'side';
      if (!g.steps) g.steps = [];
      A.save();
    }
  };
})();
