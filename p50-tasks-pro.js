/* Khaled Yousry — المهام: تقويم + تصنيفات + نجمة + فرز وفلترة + قادم + إضافة سريعة
   + حقول المهمة الناقصة (ملاحظات، مرفقات صور، تاريخ استحقاق، تكرار مرن).
   ------------------------------------------------------------------
   الحقول الجديدة على المهمة (وكلها اختيارية، والقديم بيترحّل تلقائيًا):
     date      'YYYY-MM-DD'  يوم التنفيذ (كان d: today/tomorrow/week)
     endDate   'YYYY-MM-DD'  لنهاية الأحداث الممتدة
     due       'YYYY-MM-DD'  تاريخ استحقاق منفصل عن يوم التنفيذ
     notes     نص
     attachments [{id,name,mime,dataUrl}]  (حد أقصى ٣ صور، كل واحدة ≤ ~150 ك.ب)
     categoryId  مع s.taskCategories = [{id,name,color}]
     starred   boolean
     rep       {kind:'none'|'daily'|'weekly'|'monthly'|'every_n', days:[0-6], n, until}
   الترحيل مرة واحدة عند التحميل، وما بيمسحش أي بيانات قديمة. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  var MONTH_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var COLORS = ['#2A8C70', '#254D99', '#8E5BA6', '#C4574A', '#D08A2C', '#3E8FA8', '#B5586E', '#6B8E23'];

  /* ---------- ترحيل ---------- */
  function repObj(r) {
    if (r && typeof r === 'object') {
      var k = r.kind || 'none';
      if (['none', 'daily', 'weekly', 'monthly', 'every_n'].indexOf(k) < 0) k = 'none';
      return { kind: k, days: Array.isArray(r.days) ? r.days : [], n: Math.max(1, parseInt(r.n, 10) || 1), until: r.until || '' };
    }
    var s = String(r || 'none');
    if (s === 'daily' || s === 'weekly' || s === 'monthly') return { kind: s, days: [], n: 1, until: '' };
    return { kind: 'none', days: [], n: 1, until: '' };
  }
  function migrate() {
    var s = S(), changed = false;
    if (!Array.isArray(s.tasks)) { s.tasks = []; changed = true; }
    if (!Array.isArray(s.taskCategories)) { s.taskCategories = []; changed = true; }
    for (var i = 0; i < s.tasks.length; i++) {
      var t = s.tasks[i];
      if (!t || typeof t !== 'object') continue;
      if (typeof t.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.date)) {
        var d = A.today();
        if (t.d === 'tomorrow') d = A.ymd(A.addDays(new Date(), 1));
        else if (t.d === 'week') d = '';
        if (t.d === 'today' || t.d === 'tomorrow') t.date = d;
        else if (!('date' in t)) t.date = '';
        changed = true;
      }
      if (typeof t.rep !== 'object' || t.rep === null) { t.rep = repObj(t.rep); changed = true; }
      if (typeof t.starred !== 'boolean') { t.starred = false; changed = true; }
      if (typeof t.notes !== 'string') { t.notes = t.notes || ''; changed = true; }
      if (!Array.isArray(t.attachments)) { t.attachments = []; changed = true; }
      if (typeof t.categoryId !== 'string') { t.categoryId = t.categoryId || ''; changed = true; }
      if (typeof t.due !== 'string') { t.due = t.due || ''; changed = true; }
    }
    /* تصنيف افتراضي واحد من الوسم القديم لو موجود */
    if (!s.taskCategories.length) {
      var seen = {};
      for (var j = 0; j < s.tasks.length; j++) {
        var tg = s.tasks[j].tag;
        if (!tg || seen[tg]) continue;
        seen[tg] = 1;
        s.taskCategories.push({ id: A.id(), name: tg, color: COLORS[s.taskCategories.length % COLORS.length] });
      }
      if (s.taskCategories.length) {
        for (var k = 0; k < s.tasks.length; k++) {
          var tg2 = s.tasks[k].tag;
          if (!tg2) continue;
          for (var c = 0; c < s.taskCategories.length; c++) if (s.taskCategories[c].name === tg2) s.tasks[k].categoryId = s.taskCategories[c].id;
        }
        changed = true;
      }
    }
    if (changed) A.save();
  }
  migrate();

  function catById(id) {
    var cs = S().taskCategories || [];
    for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
    return null;
  }
  function taskDate(t) { return t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : ''; }
  function isMulti(t) { return !!(t.endDate && taskDate(t) && t.endDate > t.date); }
  function spansDay(t, day) {
    if (!isMulti(t)) return taskDate(t) === day;
    return t.date <= day && t.endDate >= day;
  }
  function repText(t) {
    var r = t.rep || {};
    if (!r.kind || r.kind === 'none') return '';
    if (r.kind === 'daily') return T('كل يوم');
    if (r.kind === 'weekly') return r.days && r.days.length ? r.days.map(function (d) { return A.dayLetter(d); }).join(' ') : T('كل أسبوع');
    if (r.kind === 'monthly') return T('شهري');
    if (r.kind === 'every_n') return T('كل') + ' ' + an(r.n) + ' ' + T('أيام');
    return '';
  }

  /* ---------- ستايل ---------- */
  (function () {
    if (document.getElementById('p50css')) return;
    var st = document.createElement('style'); st.id = 'p50css';
    st.textContent = '.task .txt{min-width:0;flex:1}.task .task-t{font-size:14.5px;font-weight:700;line-height:1.6;white-space:normal}' +
      '.task-meta{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-top:4px;font-size:11px;color:var(--muted)}' +
      '.task-meta .pill{font-size:10.5px;padding:2px 7px}' +
      '.task-note{font-size:11px;color:var(--muted);line-height:1.6;margin-top:3px;max-height:18px;overflow:hidden}' +
      '.task .cb{flex:0 0 auto}.task .task-more{flex:0 0 auto}';
    document.head.appendChild(st);
  })();

  /* ---------- صف المهمة ---------- */
  /* ---------- صف المهمة ---------- */
  var DOTS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>';
  var PR = { high: ['p-high', 'عالية'], mid: ['p-mid', 'مهم'], low: ['p-low', 'عادي'] };
  A.taskRow = function (t, compact) {
    var pr = PR[t.p] || PR.low;
    var bits = '<span>' + esc(A.fmtClock(t.time) || '—') + '</span>' +
      '<span class="pill ' + pr[0] + '">' + T(pr[1]) + '</span>';
    var cat = catById(t.categoryId);
    if (cat) bits += '<span class="pill p-tag" style="background:' + cat.color + '1f;color:' + cat.color + '">' + esc(cat.name) + '</span>';
    else if (t.tag) bits += '<span class="pill p-tag">' + esc(t.tag) + '</span>';
    if (t.due && t.due !== taskDate(t)) bits += '<span class="pill p-tag">' + T('تسليم') + ' <span dir="ltr">' + an(Number(t.due.slice(8))) + '/' + an(Number(t.due.slice(5, 7))) + '</span></span>';
    var rt = repText(t);
    if (rt) bits += '<span class="pill p-tag">' + rt + '</span>';
    if (isMulti(t)) bits += '<span class="pill p-tag">' + T('حتى') + ' <span dir="ltr">' + an(Number(t.endDate.slice(8))) + '/' + an(Number(t.endDate.slice(5, 7))) + '</span></span>';
    if (t.attachments && t.attachments.length) bits += '<span class="pill p-tag">' + an(t.attachments.length) + ' ' + T('صورة') + '</span>';
    if (t.starred) bits += '<span style="color:#D08A2C;font-weight:900">★</span>';
    var notes = t.notes ? '<div class="task-note">' + esc(t.notes.slice(0, 120)) + '</div>' : '';
    return '<div class="task' + (t.done ? ' done' : '') + '">' +
      '<div class="txt" data-act="toggleTask" data-arg="[&quot;' + t.id + '&quot;]">' +
      '<div class="task-t">' + esc(t.t) + '</div>' +
      (compact ? '' : '<div class="task-meta">' + bits + '</div>' + notes) +
      '</div>' +
      '<button class="task-more" data-act="taskSheet" data-arg="[&quot;' + t.id + '&quot;]" aria-label="خيارات">' + DOTS + '</button>' +
      '<div class="cb' + (t.done ? ' on' : '') + '" data-act="toggleTask" data-arg="[&quot;' + t.id + '&quot;]">' + A.IC.check.replace('stroke-width="1.9"', 'stroke-width="2.6"') + '</div>' +
      '</div>';
  };

  /* ---------- شيت المهمة: الحقول الناقصة ---------- */
  var sheetBase = App.taskSheet;
  function findTask(tid) {
    var s = S();
    for (var i = 0; i < s.tasks.length; i++) if (s.tasks[i].id === tid) return s.tasks[i];
    return null;
  }
  App.taskSheet = function (tid) {
    sheetBase(tid);
    var sheet = document.querySelector('.sheet');
    var t = findTask(tid);
    if (!sheet || !t) return;
    var box = document.createElement('div');
    var cat = t.categoryId;
    var cats = S().taskCategories || [];
    box.innerHTML =
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('التصنيف') + '</div>' +
      '<div class="chips" style="margin-bottom:10px;flex-wrap:wrap">' +
      '<button class="chip' + (!cat ? ' on' : '') + '" data-act="taskSetCat" data-arg="' + A.esc(JSON.stringify([tid, ''])) + '">' + T('بدون') + '</button>' +
      cats.map(function (c) {
        return '<button class="chip' + (cat === c.id ? ' on' : '') + '" style="border-color:' + c.color + '" data-act="taskSetCat" data-arg="' + A.esc(JSON.stringify([tid, c.id])) + '">' + esc(c.name) + '</button>';
      }).join('') +
      '<button class="chip" data-act="taskNewCat" data-arg="' + A.esc(JSON.stringify([tid])) + '">+ ' + T('تصنيف') + '</button></div>' +
      '<div style="display:flex;gap:8px;margin-bottom:10px">' +
      '<button class="btn-line" style="flex:1;padding:9px" data-act="taskStar" data-arg="' + A.esc(JSON.stringify([tid])) + '">' + (t.starred ? '★ ' + T('مميّزة') : '☆ ' + T('ميّزها')) + '</button>' +
      '<input id="tDue" type="date" lang="ar" value="' + esc(t.due || '') + '" style="flex:1" onchange="App.taskSetDue(\'' + tid + '\', this.value)" aria-label="' + T('تاريخ الاستحقاق') + '">' +
      '</div>' +
      '<div style="font-size:13px;font-weight:800;margin:6px 0">' + T('ملاحظات المهمة') + '</div>' +
      '<textarea id="tNotes" rows="3" style="width:100%;border-radius:12px;border:1px solid var(--line);padding:10px;font-family:inherit">' + esc(t.notes || '') + '</textarea>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="taskSaveNotes" data-arg="' + A.esc(JSON.stringify([tid])) + '">' + T('حفظ الملاحظات') + '</button>' +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('مرفقات') + ' (' + an((t.attachments || []).length) + '/' + an(3) + ')</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
      (t.attachments || []).map(function (at, i) {
        return '<div style="position:relative;width:64px;height:64px;border-radius:12px;overflow:hidden;border:1px solid var(--line)">' +
          '<img src="' + at.dataUrl + '" alt="' + esc(at.name) + '" style="width:100%;height:100%;object-fit:cover" data-act="taskAttachOpen" data-arg="' + A.esc(JSON.stringify([tid, i])) + '">' +
          '<button data-act="taskAttachDel" data-arg="' + A.esc(JSON.stringify([tid, i])) + '" style="position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:12px;line-height:1">×</button></div>';
      }).join('') + '</div>' +
      '<input id="tAtt" type="file" accept="image/*" style="display:none" onchange="App.taskAttachAdd(\'' + tid + '\', this)">' +
      '<button class="btn-line" style="width:100%" data-act="taskAttachPick" data-arg="[]">+ ' + T('صورة') + '</button>' +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('التكرار') + '</div>' +
      '<div class="chips" style="margin-bottom:8px">' +
      [['none', 'بدون'], ['daily', 'يومي'], ['weekly', 'أسبوعي'], ['monthly', 'شهري'], ['every_n', 'كل N أيام']].map(function (k) {
        return '<button class="chip' + ((t.rep || {}).kind === k[0] ? ' on' : '') + '" data-act="taskSetRep" data-arg="' + A.esc(JSON.stringify([tid, k[0]])) + '">' + T(k[1]) + '</button>';
      }).join('') + '</div>' +
      ((t.rep || {}).kind === 'every_n'
        ? '<input id="tRepN" type="number" min="1" max="365" value="' + an((t.rep || {}).n || 1) + '" style="margin-bottom:8px" onchange="App.taskSetRepN(\'' + tid + '\', this.value)" aria-label="' + T('كل كام يوم') + '">'
        : '') +
      ((t.rep || {}).kind === 'weekly'
        ? '<div class="chips" style="margin-bottom:8px">' + [0, 1, 2, 3, 4, 5, 6].map(function (d) {
            var on = ((t.rep || {}).days || []).indexOf(d) >= 0;
            return '<button class="chip' + (on ? ' on' : '') + '" data-act="taskRepDay" data-arg="' + A.esc(JSON.stringify([tid, d])) + '">' + A.dayLetter(d) + '</button>';
          }).join('') + '</div>'
        : '') +
      ((t.rep || {}).kind !== 'none'
        ? '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span class="muted" style="font-size:12px">' + T('ينتهي في') + '</span>' +
          '<input type="date" id="tRepUntil" lang="ar" value="' + esc((t.rep || {}).until || '') + '" style="flex:1" onchange="App.taskSetRepUntil(\'' + tid + '\', this.value)"></div>'
        : '') +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('الأيام') + '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:8px">' +
      '<input type="date" id="tDate" lang="ar" value="' + esc(taskDate(t)) + '" style="flex:1" onchange="App.taskSetDate(\'' + tid + '\', this.value)" aria-label="' + T('يوم التنفيذ') + '">' +
      '<input type="date" id="tEnd" lang="ar" value="' + esc(t.endDate || '') + '" style="flex:1" onchange="App.taskSetEnd(\'' + tid + '\', this.value)" aria-label="' + T('آخر يوم') + '">' +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-bottom:6px">' + T('الثاني اختياري — لو الحدث ممتد لأكتر من يوم.') + '</div>';
    var saveBtn = sheet.querySelector('[data-act="saveTaskEdit"], [data-act="saveTask"]');
    if (saveBtn && saveBtn.parentNode === sheet) sheet.insertBefore(box, saveBtn);
    else sheet.insertBefore(box, sheet.lastChild);
  };

  function reopen(tid) {
    A.save();
    try { A.closeSheet(); } catch (e) {}
    A.render();
    setTimeout(function () { App.taskSheet(tid); }, 70);
  }
  App.taskSetCat = function (tid, cid) { var t = findTask(tid); if (!t) return; t.categoryId = cid || ''; reopen(tid); };
  App.taskStar = function (tid) { var t = findTask(tid); if (!t) return; t.starred = !t.starred; A.save(); A.render(); A.toast(t.starred ? T('اتميّزت') : T('اتشالت النجمة')); };
  App.taskSetDue = function (tid, v) { var t = findTask(tid); if (!t) return; t.due = v || ''; A.save(); A.toast(T('اتحفظ')); };
  App.taskSetDate = function (tid, v) { var t = findTask(tid); if (!t) return; t.date = v || ''; A.save(); A.toast(T('اتحفظ')); };
  App.taskSetEnd = function (tid, v) { var t = findTask(tid); if (!t) return; t.endDate = v || ''; A.save(); A.toast(T('اتحفظ')); };
  App.taskSaveNotes = function (tid) {
    var t = findTask(tid), el = document.getElementById('tNotes');
    if (!t || !el) return;
    t.notes = App.clean(el.value || '').replace(/<[^>]*>/g, '').slice(0, 2000);
    A.save(); A.toast(T('اتحفظت الملاحظات'));
  };
  App.taskSetRep = function (tid, kind) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    t.rep.kind = kind;
    if (kind === 'none') { t.rep.days = []; t.rep.until = ''; }
    reopen(tid);
  };
  App.taskSetRepN = function (tid, v) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    t.rep.n = Math.max(1, Math.min(365, parseInt(v, 10) || 1));
    A.save(); A.toast(T('اتحفظ'));
  };
  App.taskSetRepUntil = function (tid, v) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    t.rep.until = v || '';
    A.save(); A.toast(T('اتحفظ'));
  };
  App.taskRepDay = function (tid, d) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    var i = t.rep.days.indexOf(d);
    if (i >= 0) t.rep.days.splice(i, 1); else t.rep.days.push(d);
    reopen(tid);
  };
  App.taskNewCat = function (tid) {
    A.openSheet('<h3>' + T('تصنيف جديد') + '</h3>' +
      '<input type="text" id="catName" placeholder="' + T('اسم التصنيف…') + '">' +
      '<div class="chips" style="margin:10px 0 14px">' + COLORS.map(function (c, i) {
        return '<button class="chip' + (i === 0 ? ' on' : '') + '" style="background:' + c + '22;border-color:' + c + '" data-act="pickCatColor" data-arg="' + A.esc(JSON.stringify([c])) + '">' + '●' + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="taskSaveCat" data-arg="' + A.esc(JSON.stringify([tid])) + '">' + T('حفظ') + '</button>');
    catColor = COLORS[0];
    setTimeout(function () { var e = document.getElementById('catName'); if (e) e.focus(); }, 60);
  };
  var catColor = COLORS[0];
  App.pickCatColor = function (c) {
    catColor = c;
    var chips = document.querySelectorAll('#sheet .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
    var b = document.querySelector('#sheet .chip[data-arg*="' + c + '"]');
    if (b) b.classList.add('on');
  };
  App.taskSaveCat = function (tid) {
    var el = document.getElementById('catName');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب اسم التصنيف')); return; }
    var s = S();
    var c = { id: A.id(), name: App.clean(v).slice(0, 30), color: catColor };
    s.taskCategories.push(c);
    var t = findTask(tid);
    if (t) t.categoryId = c.id;
    A.save(); A.closeSheet(); A.render();
    if (tid) setTimeout(function () { App.taskSheet(tid); }, 80);
  };

  /* ---------- المرفقات: ضغط لـ 1024px و~150 ك.ب ---------- */
  App.taskAttachPick = function () { var i = document.getElementById('tAtt'); if (i) i.click(); };
  App.taskAttachAdd = function (tid, input) {
    var t = findTask(tid);
    var f = input && input.files && input.files[0];
    if (!t || !f) return;
    if ((t.attachments || []).length >= 3) { A.toast(T('الحد ٣ صور للمهمة')); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1024, w = img.width, h = img.height;
        if (w > max || h > max) { var k = Math.min(max / w, max / h); w = Math.round(w * k); h = Math.round(h * k); }
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        var q = 0.72, data = cv.toDataURL('image/jpeg', q);
        while (data.length > 210000 && q > 0.3) { q -= 0.12; data = cv.toDataURL('image/jpeg', q); }
        t.attachments = t.attachments || [];
        t.attachments.push({ id: A.id(), name: f.name || 'image', mime: 'image/jpeg', dataUrl: data });
        A.save(); A.toast(T('اتضافت الصورة'));
        reopen(tid);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  };
  App.taskAttachDel = function (tid, i) {
    var t = findTask(tid);
    if (!t || !t.attachments) return;
    t.attachments.splice(i, 1);
    A.save(); reopen(tid);
  };
  App.taskAttachOpen = function (tid, i) {
    var t = findTask(tid);
    if (!t || !t.attachments || !t.attachments[i]) return;
    A.openSheet('<img src="' + t.attachments[i].dataUrl + '" alt="' + esc(t.attachments[i].name) + '" style="width:100%;border-radius:14px">' +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet" data-arg="[]">' + T('إغلاق') + '</button>');
  };

  /* ---------- إضافة سريعة ---------- */
  App.quickAdd = function (day) {
    A.openSheet('<h3>' + T('إضافة سريعة') + '</h3>' +
      '<input type="text" id="qaT" placeholder="' + T('اسم المهمة…') + '" autocomplete="off">' +
      '<input type="date" id="qaD" lang="ar" value="' + esc(day || A.today()) + '">' +
      '<button class="go" data-act="quickAddSave" data-arg="[]">' + T('حفظ') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="fab" data-arg="[]">' + T('تفاصيل أكتر') + '</button>');
    setTimeout(function () { var e = document.getElementById('qaT'); if (e) e.focus(); }, 60);
  };
  App.quickAddSave = function () {
    var tEl = document.getElementById('qaT'), dEl = document.getElementById('qaD');
    var v = (tEl && tEl.value || '').trim();
    if (!v) { A.toast(T('اكتب المهمة')); return; }
    var s = S();
    s.tasks.push({
      id: A.id(), t: v, d: 'today', date: (dEl && dEl.value) || A.today(), done: false, p: 'mid',
      time: '—', tag: '', rep: repObj('none'), starred: false, notes: '', attachments: [], categoryId: '', due: ''
    });
    A.save(); A.closeSheet(); A.render(); A.toast(T('أُضيفت'));
  };

  /* ---------- شاشة المهام ---------- */
  var view = 'list', filter = 'today', catFilter = '', sortBy = 'date', monthAnchor = null, pickedDay = '';
  App.taskView = function (v) { view = v; A.render(); };
  App.taskFilter = function (f) { filter = f; A.render(); };
  App.taskCat = function (c) { catFilter = (catFilter === c ? '' : c); A.render(); };
  App.taskSort = function (s2) { sortBy = s2; A.render(); };
  App.taskPickDay = function (d) { pickedDay = d; A.render(); };
  App.taskMonthStep = function (n) {
    var b = monthAnchor ? new Date(monthAnchor) : new Date();
    b.setMonth(b.getMonth() + n);
    monthAnchor = A.ymd(b);
    A.render();
  };

  function openTasks() {
    var out = [];
    var all = S().tasks || [];
    for (var i = 0; i < all.length; i++) if (!all[i].done) out.push(all[i]);
    return out;
  }
  function sortList(arr) {
    return arr.slice().sort(function (a, b) {
      if (sortBy === 'priority') {
        var w = { high: 0, mid: 1, low: 2 };
        return (w[a.p] || 1) - (w[b.p] || 1);
      }
      if (sortBy === 'category') {
        var ca = catById(a.categoryId), cb = catById(b.categoryId);
        return String(ca ? ca.name : '').localeCompare(String(cb ? cb.name : ''));
      }
      var da = taskDate(a) || '9999', db = taskDate(b) || '9999';
      if (da !== db) return da < db ? -1 : 1;
      return String(a.time || '').localeCompare(String(b.time || ''));
    });
  }
  function rowFor(t) { return A.taskRow(t, false); }

  function listView() {
    var today = A.today();
    var all = S().tasks || [];
    var shown = [];
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (catFilter && t.categoryId !== catFilter) continue;
      if (filter === 'starred' && !t.starred) continue;
      if (filter === 'done' && !t.done) continue;
      if (filter === 'open' && t.done) continue;
      shown.push(t);
    }
    var secs = [];
    if (filter === 'starred' || filter === 'done') {
      secs.push([filter === 'done' ? T('المكتملة') : T('المميّزة'), sortList(shown)]);
    } else {
      var todays = [], upcoming = [], nodate = [], doneToday = [];
      for (var j = 0; j < shown.length; j++) {
        var x = shown[j];
        if (x.done) { if (x.doneDate === today) doneToday.push(x); continue; }
        var d = taskDate(x);
        if (!d) nodate.push(x);
        else if (d <= today) todays.push(x);
        else upcoming.push(x);
      }
      secs.push([T('اليوم'), sortList(todays)]);
      secs.push([T('قادم'), sortList(upcoming)]);
      if (nodate.length) secs.push([T('بدون تاريخ'), sortList(nodate)]);
      if (doneToday.length) secs.push([T('خلصت النهارده'), sortList(doneToday)]);
    }
    var h = '';
    for (var k = 0; k < secs.length; k++) {
      var arr = secs[k][1];
      if (!arr.length) continue;
      h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 20px 4px">' +
        '<span style="font-size:15px;font-weight:800">' + secs[k][0] + '</span>' +
        '<span class="muted" style="font-size:12px">' + an(arr.length) + '</span></div>' +
        '<div class="card" style="padding:6px 16px">' + arr.map(rowFor).join('') + '</div>';
    }
    if (!h) h = '<div class="card"><div class="empty">' + T('مفيش مهام هنا.') + '</div></div>';
    return h;
  }

  function calendarView() {
    var base = monthAnchor ? new Date(monthAnchor + 'T12:00:00') : new Date();
    var y = base.getFullYear(), m = base.getMonth();
    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), startDow = first.getDay();
    var tasks = S().tasks || [];
    var byDay = {}, multi = [];
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      var d = taskDate(t);
      if (!d) continue;
      if (isMulti(t)) {
        multi.push(t);
        var cur = new Date(d + 'T12:00:00'), end = new Date(t.endDate + 'T12:00:00'), guard = 0;
        while (cur <= end && guard++ < 400) { var kk = A.ymd(cur); (byDay[kk] = byDay[kk] || []).push(t); cur = A.addDays(cur, 1); }
      } else { (byDay[d] = byDay[d] || []).push(t); }
    }
    /* صفوف الأسابيع: كل صف ٧ خانات + مسار للأشرطة */
    var rows = [], row = new Array(7).fill(null), firstDayOfRow = 1 - startDow;
    for (var lead = 0; lead < startDow; lead++) row[lead] = null;
    for (var d2 = 1; d2 <= days; d2++) {
      var col = (startDow + d2 - 1) % 7;
      row[col] = d2;
      if (col === 6) { rows.push({ cells: row, first: firstDayOfRow }); row = new Array(7).fill(null); firstDayOfRow = d2 + 1; }
    }
    if (row.some(function (x) { return x; })) rows.push({ cells: row, first: firstDayOfRow });

    var h = '<div class="card" style="padding:12px 12px 10px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
      '<button class="btn-line" style="padding:6px 10px" data-act="taskMonthStep" data-arg="[-1]">‹</button>' +
      '<div style="font-size:14.5px;font-weight:800">' + T(MONTH_NAMES[m]) + ' ' + an(y) + '</div>' +
      '<button class="btn-line" style="padding:6px 10px" data-act="taskMonthStep" data-arg="[1]">›</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;margin-bottom:4px">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (w) { return '<div class="muted" style="font-size:10px;font-weight:700">' + A.dayLetter(w) + '</div>'; }).join('') + '</div>';

    rows.forEach(function (rw) {
      /* الأشرطة اللي بتعدّي على الأسبوع ده */
      var bars = [];
      for (var q = 0; q < multi.length; q++) {
        var mt = multi[q];
        var s1 = new Date(taskDate(mt) + 'T12:00:00'), e1 = new Date(mt.endDate + 'T12:00:00');
        var rowStart = new Date(y, m, rw.first), rowEnd = new Date(y, m, rw.first + 6);
        if (e1 < rowStart || s1 > rowEnd) continue;
        var from = s1 < rowStart ? rw.first : (s1.getMonth() !== m ? rw.first : s1.getDate());
        var to = e1 > rowEnd ? rw.first + 6 : (e1.getMonth() !== m ? rw.first + 6 : e1.getDate());
        var c1 = Math.max(0, from - rw.first), c2 = Math.min(6, to - rw.first);
        if (c2 < c1) continue;
        var cc = catById(mt.categoryId);
        bars.push({ c1: c1, c2: c2, color: cc ? cc.color : 'var(--teal)', label: mt.t, id: mt.id, open: !!(mt.rep && mt.rep.kind !== 'none') });
      }
      var barsHtml = bars.map(function (b, bi) {
        return '<button data-act="taskSheet" data-arg="[&quot;' + b.id + '&quot;]" style="grid-row:' + (bi + 2) + ';grid-column:' + (b.c1 + 1) + ' / ' + (b.c2 + 2) +
          ';border:0;cursor:pointer;height:15px;border-radius:4px;background:' + b.color + ';color:#fff;font-family:inherit;font-size:9px;font-weight:700;overflow:hidden;text-align:right;padding:0 4px;margin-top:2px;line-height:15px">' +
          esc(String(b.label).slice(0, 18)) + '</button>';
      }).join('');
      var cellsHtml = rw.cells.map(function (dn) {
        if (!dn) return '<div></div>';
        var key = A.ymd(new Date(y, m, dn));
        var list = byDay[key] || [];
        var singles = list.filter(function (x) { return !isMulti(x); });
        var dots = singles.slice(0, 3).map(function (t2) {
          var c = catById(t2.categoryId);
          return '<i style="display:inline-block;width:5px;height:5px;border-radius:50%;background:' + (c ? c.color : 'var(--teal)') + ';margin:0 1px"></i>';
        }).join('');
        var isToday = key === A.today(), isPicked = key === pickedDay;
        return '<div data-act="taskPickDay" data-arg="' + A.esc(JSON.stringify([key])) + '" style="grid-row:1;cursor:pointer;padding:5px 0 3px;border-radius:9px;' +
          (isPicked ? 'background:var(--teal-tint);' : (isToday ? 'background:var(--gold-tint);' : '')) + '">' +
          '<div style="font-size:11.5px;font-weight:800;' + (isToday ? 'color:var(--teal)' : '') + '">' + an(dn) + '</div>' +
          '<div style="height:7px">' + dots + '</div></div>';
      }).join('');
      h += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;margin-bottom:6px;position:relative">' +
        cellsHtml + barsHtml + '</div>';
    });
    h += '</div>';
    /* مهام اليوم المختار */
    var sel = pickedDay || A.today();
    var selList = (byDay[sel] || []).slice(0, 20);
    h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 20px 4px">' +
      '<span style="font-size:15px;font-weight:800">' + esc(A.dateLabel(new Date(sel + 'T12:00:00'))) + '</span>' +
      '<button class="btn-line" style="padding:6px 10px;font-size:12px" data-act="quickAddDay" data-arg="' + A.esc(JSON.stringify([sel])) + '">+ ' + T('مهمة') + '</button></div>';
    h += '<div class="card" style="padding:6px 16px">' + (selList.length ? selList.map(rowFor).join('') : '<div class="empty">' + T('مفيش مهام في اليوم ده.') + '</div>') + '</div>';
    return h;
  }

  App.screens.tasks = function () {
    var el = document.getElementById('s-tasks');
    if (!el) return;
    var s = S();
    var all = s.tasks || [];
    var today = A.today();
    var todays = all.filter(function (t) { return !t.done && taskDate(t) && taskDate(t) <= today; });
    var doneN = todays.filter(function (t) { return t.done; }).length;
    var cats = s.taskCategories || [];

    var h = '<div class="hdr"><div><div class="sub">' + an(todays.length) + ' ' + T('مهام اليوم') + '</div>' +
      '<h1>' + T('مهامي') + '</h1></div>' +
      '<button class="round-btn" data-act="quickAdd" data-arg="[]" aria-label="' + T('إضافة سريعة') + '">+</button></div>';

    /* تبويب العرض — سطر واحد بيتزحلق أفقي */
    h += '<div class="chips" style="padding:0 18px 6px;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch">' +
      '<button class="chip' + (view === 'list' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;list&quot;]">' + T('قائمة') + '</button>' +
      '<button class="chip' + (view === 'calendar' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;calendar&quot;]">' + T('تقويم') + '</button>' +
      '<button class="chip' + (view === 'week' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;week&quot;]">' + T('أسبوع') + '</button>' +
      '<button class="chip' + (view === 'days3' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;days3&quot;]">' + T('٣ أيام') + '</button>' +
      '<button class="chip' + (view === 'stats' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;stats&quot;]">' + T('إحصائيات') + '</button>' +
      '</div>';

    /* الترتيب — سطر منفصل، ومش بيبان في التقويم والإحصاءات */
    if (view === 'list') {
      h += '<div class="chips" style="padding:0 18px 6px;flex-wrap:wrap">' +
        '<button class="chip' + (sortBy === 'date' ? ' on' : '') + '" data-act="taskSort" data-arg="[&quot;date&quot;]">' + T('بالتاريخ') + '</button>' +
        '<button class="chip' + (sortBy === 'priority' ? ' on' : '') + '" data-act="taskSort" data-arg="[&quot;priority&quot;]">' + T('بالأولوية') + '</button>' +
        '<button class="chip' + (sortBy === 'category' ? ' on' : '') + '" data-act="taskSort" data-arg="[&quot;category&quot;]">' + T('بالتصنيف') + '</button>' +
        '</div>';
    }

    /* تصنيفات + مميّزة */
    h += '<div class="chips" style="padding:0 18px 8px">' +
      cats.map(function (c) {
        return '<button class="chip' + (catFilter === c.id ? ' on' : '') + '" style="border-color:' + c.color + '" data-act="taskCat" data-arg="' + A.esc(JSON.stringify([c.id])) + '">' + esc(c.name) + '</button>';
      }).join('') +
      '<button class="chip' + (filter === 'starred' ? ' on' : '') + '" data-act="taskFilter" data-arg="[&quot;starred&quot;]">★ ' + T('مميّزة') + '</button>' +
      '</div>';

    /* فلتر الحالة */
    h += '<div class="chips" style="padding:0 18px 8px">' +
      [['today', 'الكل'], ['open', 'مفتوح'], ['done', 'مكتمل']].map(function (f) {
        return '<button class="chip' + (filter === f[0] ? ' on' : '') + '" data-act="taskFilter" data-arg="' + A.esc(JSON.stringify([f[0]])) + '">' + T(f[1]) + '</button>';
      }).join('') +
      '</div>';

    if (view === 'list' && App.tasksExtra) h += App.tasksExtra();
    if (view === 'calendar') h += calendarView();
    else if (view === 'stats') h += (App.taskStatsView ? App.taskStatsView() : listView());
    else if (view === 'week' || view === 'days3') h += (App.taskWeekView ? App.taskWeekView(view === 'week' ? 7 : 3) : listView());
    else h += listView();
    el.innerHTML = h + '<div style="height:12px"></div>';
  };
})();
