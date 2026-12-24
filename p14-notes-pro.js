/* Khaled Yousry — المفكرة: محرر كامل + تصنيفات + ربط بالمهام + حفظ تلقائي + بحث
   بتحل محل شاشة المفكرة والمحرر القديمين بنفس الشكل، وتضيف فوقهم الأدوات. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  if (!A || !window.App || !App.screens) return;

  var search = '', cat = '', tagSel = '', editing = -1, saveT = null;

  function nowStamp() {
    var d = new Date();
    var hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
    var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    return A.dateLabel() + ' · ' + A.fmtClock(hh + ':' + mm);
  }
  function esc(s) { return A.esc(s); }
  function plain(html) {
    return String(html || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function noteHtml(n) {
    if (n.html) return App.clean(n.html);
    return esc(n.body || '').replace(/\n/g, '<br>');
  }
  function cats() {
    var s = S(), seen = {}, out = [];
    for (var i = 0; i < s.notes.length; i++) {
      var c = s.notes[i].cat;
      if (c && !seen[c]) { seen[c] = 1; out.push(c); }
    }
    return out;
  }

  /* ---------- شاشة المفكرة ---------- */
  App.screens.notes = function () {
    var s = S();
    if (!s.notes) s.notes = [];
    var el = document.getElementById('s-notes');
    if (!el) return;
    var q = search.trim();
    var list = '';
    /* المثبت الأول، وبعده الباقي بترتيبه */
    var order = [];
    for (var oi = 0; oi < s.notes.length; oi++) order.push(oi);
    order.sort(function (x, y) {
      var px = s.notes[x].pin ? 1 : 0, py = s.notes[y].pin ? 1 : 0;
      return py - px;
    });
    for (var oi2 = 0; oi2 < order.length; oi2++) {
      var i = order[oi2];
      var n = s.notes[i];
      var isVoice = !!n.path;
      var text = plain(noteHtml(n));
      if (cat && n.cat !== cat) continue;
      if (q && (n.t || '').indexOf(q) < 0 && text.indexOf(q) < 0) continue;
      var tagList = n.tags || [];
      if (tagSel && tagList.indexOf(tagSel) < 0) continue;
      var tagsH = tagList.length
        ? '<div class="chips" style="margin-top:6px">' + tagList.map(function (tg) {
            return '<span class="chip" style="pointer-events:none;font-size:11px">#' + esc(tg) + '</span>';
          }).join('') + '</div>'
        : '';
      var linked = '';
      if (n.taskId) {
        var tt = null;
        for (var k = 0; k < s.tasks.length; k++) if (s.tasks[k].id === n.taskId) tt = s.tasks[k];
        if (tt) linked = '<div class="muted" style="font-size:11.5px;margin-top:4px">مهمة: ' + esc(tt.t) + '</div>';
      }
      list += '<div class="card" style="padding:12px 16px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
        (isVoice
          ? '<button class="pb-play" data-act="notePlay" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.IC.play + '</button>'
          : '<div class="snum" style="background:var(--gold-tint);color:#C99A34">' + A.IC.note + '</div>') +
        '<div style="flex:1;min-width:0" data-act="noteEdit" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
          '<div style="font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(n.t || (isVoice ? 'تسجيل' : 'ملاحظة')) + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(n.date) + (n.cat ? ' · ' + esc(n.cat) : '') + (isVoice ? ' · ' + A.arNum(n.dur || 0) + ' ثانية' : '') + '</div>' +
        '</div>' +
        '<button class="btn-line mini" data-act="notePin" data-arg="' + App._.esc(JSON.stringify([i])) + '" aria-label="تثبيت">' + (n.pin ? 'مثبتة' : 'تثبيت') + '</button>' +
        '<button class="btn-line mini" data-act="noteDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button></div>' +
        (text ? '<div class="muted" style="font-size:13px;line-height:1.8;margin-top:8px;max-height:56px;overflow:hidden">' + esc(text.slice(0, 220)) + '</div>' : '') +
        linked + tagsH + '</div>';
    }
    if (!list) list = '<div class="card"><div class="empty">' + (q || cat ? 'لا توجد نتائج لهذا البحث.' : 'لا توجد ملاحظات بعد.<br>اضغط + لإضافة ملاحظة، أو اضغط الزر الأحمر للتسجيل الصوتي.') + '</div></div>';

    var tagChips = '';
    var tagSet = {};
    for (var ti = 0; ti < s.notes.length; ti++) (s.notes[ti].tags || []).forEach(function (x) { tagSet[x] = 1; });
    var tagKeys = Object.keys(tagSet);
    if (tagKeys.length) {
      tagChips = '<div class="chips">' +
        '<button class="chip' + (tagSel === '' ? ' on' : '') + '" data-act="noteTag" data-arg="[&quot;&quot;]">كل الوسوم</button>' +
        tagKeys.map(function (k2) {
          return '<button class="chip' + (tagSel === k2 ? ' on' : '') + '" data-act="noteTag" data-arg="' + App._.esc(JSON.stringify([k2])) + '">#' + esc(k2) + '</button>';
        }).join('') + '</div>';
    }
    var catChips = '';
    var cs = cats();
    if (cs.length) {
      catChips = '<div class="chips">' +
        '<button class="chip' + (cat === '' ? ' on' : '') + '" data-act="noteCat" data-arg="[&quot;&quot;]">كل المجلدات</button>' +
        cs.map(function (c) {
          return '<button class="chip' + (cat === c ? ' on' : '') + '" data-act="noteCat" data-arg="[&quot;' + esc(c).replace(/'/g, '&#39;') + '&quot;]">' + esc(c) + '</button>';
        }).join('') + '</div>';
    }

    el.innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(s.notes.length) + ' ملاحظة · على جهازك فقط</div><h1>المفكرة</h1></div>' +
      '<div class="round-btn">' + A.IC.mic + '</div></div>' +
      '<div style="padding:0 18px 6px"><input class="search" placeholder="ابحث في الصفحات…" value="' + esc(search) + '" oninput="App.noteSearch(this.value)"></div>' +
      catChips + tagChips +
      '<div class="card" style="text-align:center;padding:18px 16px">' +
        '<button class="rec-btn" data-act="noteToggle" data-arg="[]"><span class="rec-dot"></span>سجّل بصوتك</button>' +
        '<div class="muted" style="font-size:12.5px;margin-top:10px" id="recState">يُحفظ التسجيل على جهازك ولا يُرسل إلى أي جهة</div>' +
        '<button class="btn-line" style="width:100%;margin-top:12px" data-act="noteNew" data-arg="[]">اكتب صفحة جديدة</button>' +
      '</div>' + list + '<div style="height:14px"></div>';
  };

  /* البحث بيعيد رسم الشاشة، فبنرجّع التركيز والمؤشر لمكانه بدل ما يضيع */
  App.noteSearch = function (v) {
    search = v;
    var el = document.getElementById('s-notes');
    var old = el && el.querySelector('.search');
    var pos = old ? (old.selectionStart || 0) : 0;
    App.screens.notes();
    var inp = el && el.querySelector('.search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {} }
  };
  App.noteCat = function (c) { cat = c; App.screens.notes(); };
  App.noteTag = function (t) { tagSel = t; App.screens.notes(); };
  App.notePin = function (i) {
    var n = S().notes[i];
    if (!n) return;
    n.pin = !n.pin;
    A.save(); App.screens.notes();
    A.toast(n.pin ? 'تم التثبيت' : 'أُلغي التثبيت');
  };

  /* ---------- المحرر ---------- */
  var TOOLS = [
    ['bold', 'B', 'عريض'], ['italic', 'I', 'مائل'], ['underline', 'U', 'تحته خط'], ['strikeThrough', 'S', 'يتوسطه خط'],
    ['formatBlock:h2', 'H', 'عنوان'], ['insertUnorderedList', '•', 'قائمة نقطية'], ['insertOrderedList', '1.', 'قائمة مرقمة'],
    ['formatBlock:blockquote', '❝', 'اقتباس'], ['insertHorizontalRule', '—', 'فاصل'],
    ['justifyRight', '→', 'محاذاة يمين'], ['justifyCenter', '↔', 'توسيط'], ['justifyLeft', '←', 'محاذاة يسار']
  ];

  function exec(cmd, val) {
    var box = document.getElementById('nEd');
    if (!box) return;
    box.focus();
    var parts = cmd.split(':');
    try { document.execCommand(parts[0], false, parts[1] || val || null); } catch (e) {}
    scheduleSave();
  }
  App.noteCmd = exec;

  App.noteInsertTable = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    box.focus();
    var html = '<table style="width:100%;border-collapse:collapse;margin:8px 0">' +
      '<tr>' + '<td style="border:1px solid var(--line);padding:6px">&nbsp;</td>'.repeat(2) + '</tr>' +
      '<tr>' + '<td style="border:1px solid var(--line);padding:6px">&nbsp;</td>'.repeat(2) + '</tr></table>';
    try { document.execCommand('insertHTML', false, html); } catch (e) {}
    scheduleSave();
  };
  App.noteInsertImage = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    var url = prompt('رابط الصورة:');
    if (!url) return;
    box.focus();
    try { document.execCommand('insertHTML', false, '<img src="' + esc(url) + '" style="max-width:100%;border-radius:10px;margin:6px 0">'); } catch (e) {}
    scheduleSave();
  };
  App.noteInsertLink = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    var url = prompt('الرابط:');
    if (!url) return;
    box.focus();
    try { document.execCommand('createLink', false, url); } catch (e) {}
    scheduleSave();
  };
  App.noteInsertCheck = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    box.focus();
    try { document.execCommand('insertHTML', false, '<div class="nchk">☐ بند</div>'); } catch (e) {}
    scheduleSave();
  };

  function scheduleSave() {
    if (saveT) clearTimeout(saveT);
    saveT = setTimeout(function () { App.noteSaveNow(true); }, 700);
  }
  App.noteSaveNow = function (quiet) {
    var s = S(), n = s.notes[editing];
    if (!n) return;
    var tEl = document.getElementById('nEdT'), bEl = document.getElementById('nEd'), cEl = document.getElementById('nEdC');
    if (tEl) n.t = (tEl.value || '').trim() || 'صفحة';
    if (cEl) n.cat = (cEl.value || '').trim();
    var tgEl = document.getElementById('nEdTags');
    if (tgEl) n.tags = (tgEl.value || '').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 12);
    if (bEl) { n.html = App.clean(bEl.innerHTML); n.body = plain(n.html).slice(0, 4000); }
    n.date = n.date || nowStamp();
    A.save();
    if (!quiet) A.toast('حُفظت الصفحة');
  };

  App.noteEdit = function (i) {
    var s = S(), n = s.notes[i];
    if (!n) return;
    if (n.path) { App.notePlay(i); return; }
    editing = i;
    var linkTask = '';
    if (n.taskId) {
      var tt = null;
      for (var k = 0; k < s.tasks.length; k++) if (s.tasks[k].id === n.taskId) tt = s.tasks[k];
      if (tt) linkTask = '<button class="chip" data-act="taskSheet" data-arg="[&quot;' + tt.id + '&quot;]">مرتبطة بمهمة: ' + esc(tt.t) + '</button>';
    }
    A.openSheet('<input type="text" id="nEdT" value="' + esc(n.t || '') + '" placeholder="عنوان الصفحة" style="font-size:17px;font-weight:800" oninput="App.noteTouch()">' +
      '<div class="chips" style="margin:8px 0">' +
        '<input id="nEdC" class="chip" style="min-width:110px" placeholder="مجلد" value="' + esc(n.cat || '') + '" oninput="App.noteTouch()">' +
        '<input id="nEdTags" class="chip" style="min-width:130px" placeholder="وسوم، بفاصلة" value="' + esc((n.tags || []).join('، ')) + '" oninput="App.noteTouch()">' +
        linkTask +
      '</div>' +
      '<div class="ntool">' +
        TOOLS.map(function (t) { return '<button onmousedown="event.preventDefault()" data-act="noteCmd" data-arg="[&quot;' + t[0] + '&quot;]" title="' + t[2] + '">' + t[1] + '</button>'; }).join('') +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertCheck" data-arg="[]" title="قائمة مهام">☑</button>' +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertTable" data-arg="[]" title="جدول">▦</button>' +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertImage" data-arg="[]" title="صورة">🖼</button>' +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertLink" data-arg="[]" title="رابط">🔗</button>' +
      '</div>' +
      '<div id="nEd" class="nedit" contenteditable="true" oninput="App.noteTouch()">' + noteHtml(n) + '</div>' +
      '<div class="muted" style="font-size:11.5px;margin:6px 0 10px">يُحفظ تلقائيًا أثناء الكتابة.</div>' +
      '<button class="go" data-act="noteDone" data-arg="[]">تم</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="noteDone" data-arg="[]">إغلاق</button>');
  };
  App.noteTouch = function () { scheduleSave(); };

  App.noteDone = function () {
    App.noteSaveNow(true);
    A.closeSheet();
    A.render();
  };

  App.noteNew = function () {
    var s = S();
    if (!s.notes) s.notes = [];
    s.notes.unshift({ id: A.id(), t: '', html: '', body: '', date: nowStamp(), cat: cat || '' });
    A.save();
    App.noteEdit(0);
  };

  /* من المهمة: «اكتب صفحة عن هذه المهمة» */
  App.noteForTask = function (tid) {
    var s = S(), t = null;
    for (var i = 0; i < s.tasks.length; i++) if (s.tasks[i].id === tid) t = s.tasks[i];
    if (!t) return;
    var idx = -1;
    for (var k = 0; k < s.notes.length; k++) if (s.notes[k].taskId === tid) idx = k;
    if (idx < 0) {
      s.notes.unshift({ id: A.id(), t: t.t, html: '', body: '', date: nowStamp(), taskId: tid });
      t.nid = s.notes[0].id;
      idx = 0;
      A.save();
    }
    A.closeSheet();
    A.go('notes');
    setTimeout(function () { App.noteEdit(idx); }, 120);
  };

  /* زر «صفحة» في شيت المهمة */
  var taskSheetBase = App.taskSheet;
  App.taskSheet = function (tid) {
    taskSheetBase(tid);
    var sheet = document.querySelector('.sheet');
    if (!sheet) return;
    var b = document.createElement('button');
    b.className = 'go ghost';
    b.style.marginTop = '8px';
    b.textContent = 'اكتب صفحة عن هذه المهمة';
    b.onclick = function () { App.noteForTask(tid); };
    sheet.appendChild(b);
  };
})();
