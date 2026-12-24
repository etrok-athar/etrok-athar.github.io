/* Khaled Yousry — إضافات المهام (ألوان، تذكير، ملاحظات، تكرار، مجموعات جاهزة)
   ملف مستقل: بيوسّع شاشة المهام الموجودة من غير ما يغيّر شكلها أو ترتيبها. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  if (!A || !A.taskRow) return;

  /* ---------- ثوابت ---------- */
  var COLORS = ['#2A8C70', '#254D99', '#8E5BA6', '#C4574A', '#D08A2C',
                '#3E8FA8', '#6B8E23', '#B5586E', '#5C6B73', '#C9A227'];
  var REMINDS = [[0, 'بلا'], [-1, 'عند البدء'], [5, 'قبل ٥ د'], [10, 'قبل ١٠ د'],
                 [15, 'قبل ١٥ د'], [30, 'قبل ٣٠ د'], [60, 'قبل ساعة']];
  var WD = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];   /* الأحد .. السبت */

  /* المجموعات الجاهزة. كل اقتباس منقوش من نص المصحف الموجود في التطبيق
     (window.QURAN) بالحرف — مش مكتوب من الذاكرة. */
  var PRESETS = [
    { n: 'الصلوات الخمس', ref: 'البقرة ٢٣٨', q: 'حَٰفِظُوا۟ عَلَى ٱلصَّلَوَٰتِ وَٱلصَّلَوٰةِ ٱلْوُسْطَىٰ وَقُومُوا۟ لِلَّهِ قَٰنِتِينَ',
      t: [['صلاة الفجر', '05:00', 10], ['صلاة الظهر', '12:30', 10], ['صلاة العصر', '15:45', 10], ['صلاة المغرب', '18:05', 10], ['صلاة العشاء', '19:35', 10]] },
    { n: 'أذكار الصباح والمساء', ref: 'الأحزاب ٤١', q: 'يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱذْكُرُوا۟ ٱللَّهَ ذِكْرًۭا كَثِيرًۭا',
      t: [['أذكار الصباح', '06:30', 0], ['أذكار المساء', '17:30', 0]] },
    { n: 'ورد القرآن', ref: 'العنكبوت ٤٥', q: 'ٱتْلُ مَآ أُوحِىَ إِلَيْكَ مِنَ ٱلْكِتَٰبِ وَأَقِمِ ٱلصَّلَوٰةَ ۖ إِنَّ ٱلصَّلَوٰةَ تَنْهَىٰ عَنِ ٱلْفَحْشَآءِ وَٱلْمُنكَرِ ۗ وَلَذِكْرُ ٱللَّهِ أَكْبَرُ ۗ وَٱللَّهُ يَعْلَمُ مَا تَصْنَعُونَ',
      t: [['ورد القرآن — الصباح', '07:00', 0], ['ورد القرآن — المساء', '20:00', 0]] },
    { n: 'سنن يومية', ref: 'الأحزاب ٢١', q: 'لَّقَدْ كَانَ لَكُمْ فِى رَسُولِ ٱللَّهِ أُسْوَةٌ حَسَنَةٌۭ لِّمَن كَانَ يَرْجُوا۟ ٱللَّهَ وَٱلْيَوْمَ ٱلْءَاخِرَ وَذَكَرَ ٱللَّهَ كَثِيرًۭا',
      t: [['سنة الفجر', '04:50', 0], ['سنن الظهر', '12:45', 0], ['الوتر قبل النوم', '22:30', 0]] },
    { n: 'صحة وحركة', ref: 'الأعراف ٣١', q: '۞ يَٰبَنِىٓ ءَادَمَ خُذُوا۟ زِينَتَكُمْ عِندَ كُلِّ مَسْجِدٍۢ وَكُلُوا۟ وَٱشْرَبُوا۟ وَلَا تُسْرِفُوٓا۟ ۚ إِنَّهُۥ لَا يُحِبُّ ٱلْمُسْرِفِينَ',
      t: [['مشي ٣٠ دقيقة', '17:00', 5], ['٨ أكواب ماء', '13:00', 0]] },
    { n: 'تعلّم ومذاكرة', ref: 'طه ١١٤', q: 'فَتَعَٰلَى ٱللَّهُ ٱلْمَلِكُ ٱلْحَقُّ ۗ وَلَا تَعْجَلْ بِٱلْقُرْءَانِ مِن قَبْلِ أَن يُقْضَىٰٓ إِلَيْكَ وَحْيُهُۥ ۖ وَقُل رَّبِّ زِدْنِى عِلْمًۭا',
      t: [['مذاكرة ٣٠ دقيقة', '19:00', 10], ['مراجعة ما ذُوكر', '21:00', 0]] },
    { n: 'تنظيم الوقت', ref: 'الجمعة ١٠', q: 'فَإِذَا قُضِيَتِ ٱلصَّلَوٰةُ فَٱنتَشِرُوا۟ فِى ٱلْأَرْضِ وَٱبْتَغُوا۟ مِن فَضْلِ ٱللَّهِ وَٱذْكُرُوا۟ ٱللَّهَ كَثِيرًۭا لَّعَلَّكُمْ تُفْلِحُونَ',
      t: [['تخطيط اليوم', '06:00', 5], ['مراجعة الأسبوع', '20:30', 0]] },
    { n: 'صلة الرحم', ref: 'الفرقان ٧٤', q: 'وَٱلَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَٰجِنَا وَذُرِّيَّٰتِنَا قُرَّةَ أَعْيُنٍۢ وَٱجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
      t: [['اتصال بالأهل', '19:30', 0], ['زيارة قريب', '16:00', 0]] },
    { n: 'القراءة', ref: 'العلق ١', q: 'ٱقْرَأْ بِٱسْمِ رَبِّكَ ٱلَّذِى خَلَقَ',
      t: [['قراءة ٢٠ دقيقة', '21:30', 0]] },
    { n: 'راحة ونوم', ref: 'الروم ٢٣', q: 'وَمِنْ ءَايَٰتِهِۦ مَنَامُكُم بِٱلَّيْلِ وَٱلنَّهَارِ وَٱبْتِغَآؤُكُم مِّن فَضْلِهِۦٓ ۚ إِنَّ فِى ذَٰلِكَ لَءَايَٰتٍۢ لِّقَوْمٍۢ يَسْمَعُونَ',
      t: [['نوم مبكر', '22:45', 15], ['راحة ٢٠ دقيقة', '15:00', 0]] }
  ];
  App.TASK_PRESETS = PRESETS;
  App.TASK_COLORS = COLORS;

  /* ---------- صف المهمة: لون + تذكير + ملاحظات + صفحة مرتبطة ---------- */
  var rowBase = A.taskRow;
  A.taskRow = function (t, compact) {
    var html = rowBase(t, compact);
    var bar = t.col ? '<i class="tcol" style="position:absolute;top:10px;bottom:10px;right:0;width:3px;border-radius:3px;background:' + t.col + '"></i>' : '';
    var extra = '';
    if (t.rem) extra += '<span class="pill p-tag">' + (t.rem === -1 ? 'تنبيه عند البدء' : 'قبل ' + A.arNum(t.rem) + ' د') + '</span>';
    if (t.note) extra += '<span class="pill p-tag">ملاحظة</span>';
    if (t.nid) extra += '<span class="pill p-tag">صفحة</span>';
    if (t.wd && t.wd.length && t.rep === 'weekly') extra += '<span class="pill p-tag">' + t.wd.map(function (d) { return A.dayLetter(d); }).join(' ') + '</span>';
    if (t.rep === 'monthly') extra += '<span class="pill p-tag">شهري</span>';
    if (extra) html = html.replace('</div></div>', '</div><div class="task-meta" style="margin-top:4px">' + extra + '</div></div>');
    if (bar) html = html.replace('<div class="task', '<div style="position:relative" class="task-wrap"><div class="task');
    if (bar) html = html.replace(/<\/div>$/, '</div>' + bar + '</div>');
    return html;
  };

  /* ---------- شيت مهمة جديدة: نفس الشيت + الحقول الجديدة ---------- */
  var draft2 = { p: 'mid', d: 'today', rep: 'none', col: '', rem: 0, wd: [] };

  App.fab = (function (orig) {
    return function () {
      if (A.current() !== 'tasks') return orig();
      draft2 = { p: 'mid', d: 'today', rep: 'none', col: '', rem: 0, wd: [] };
      A.openSheet('<h3>مهمة جديدة</h3>' +
        '<input type="text" id="nt" placeholder="اكتب المهمة…" autocomplete="off">' +
        '<div class="lbl-sm">الأهمية</div>' +
        '<div class="row2" id="pOpts">' +
          ['high|عالية', 'mid|مهمة', 'low|عادية'].map(function (x) {
            var v = x.split('|');
            return '<button class="opt' + (v[0] === 'mid' ? ' on' : '') + '" data-p="' + v[0] + '" data-act="pickP" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
          }).join('') + '</div>' +
        '<div class="lbl-sm">اليوم</div>' +
        '<div class="row2" id="dOpts">' +
          ['today|اليوم', 'tomorrow|غدًا', 'week|الأسبوع'].map(function (x) {
            var v = x.split('|');
            return '<button class="opt' + (v[0] === 'today' ? ' on' : '') + '" data-d="' + v[0] + '" data-act="pickD" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
          }).join('') + '</div>' +
        '<div class="lbl-sm">التكرار</div>' +
        '<div class="row2" id="rOpts">' +
          ['none|مرة واحدة', 'daily|كل يوم', 'weekly|كل أسبوع', 'monthly|كل شهر'].map(function (x) {
            var v = x.split('|');
            return '<button class="opt' + (v[0] === 'none' ? ' on' : '') + '" data-r="' + v[0] + '" data-act="pickR" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
          }).join('') + '</div>' +
        '<div id="wdWrap" style="display:none"><div class="lbl-sm">أيام الأسبوع</div><div class="row2" id="wdOpts">' +
          WD.map(function (w, i) { return '<button class="opt" data-w="' + i + '" data-act="pickWd" data-arg="[&quot;@el&quot;]">' + w + '</button>'; }).join('') + '</div></div>' +
        '<input type="text" id="ntime" placeholder="الوقت (مثال 18:00) — اختياري">' +
        '<input type="text" id="ntag" placeholder="مشروع أو وسم (اختياري) — مثلاً محتوى">' +
        '<div class="lbl-sm">اللون</div>' +
        '<div class="row2" id="cOpts" style="flex-wrap:wrap">' +
          '<button class="opt on" data-c="" data-act="pickCol" data-arg="[&quot;@el&quot;]" style="flex:0 0 auto;padding:8px 12px">بدون</button>' +
          COLORS.map(function (c) {
            return '<button class="opt" data-c="' + c + '" data-act="pickCol" data-arg="[&quot;@el&quot;]" aria-label="لون" style="flex:0 0 auto;width:34px;height:34px;border-radius:50%;background:' + c + ';border:2px solid var(--line)"></button>';
          }).join('') + '</div>' +
        '<div class="lbl-sm">التذكير</div>' +
        '<div class="row2" id="rmOpts" style="flex-wrap:wrap">' +
          REMINDS.map(function (r) {
            return '<button class="opt' + (r[0] === 0 ? ' on' : '') + '" data-rm="' + r[0] + '" data-act="pickRem" data-arg="[&quot;@el&quot;]" style="flex:0 0 auto">' + r[1] + '</button>';
          }).join('') + '</div>' +
        '<textarea id="nnote" placeholder="ملاحظات على المهمة (اختياري)" style="width:100%;height:70px;border:1px solid var(--line);border-radius:14px;padding:12px;font-family:inherit;font-size:14px;background:var(--field);color:var(--ink)"></textarea>' +
        '<button class="go" data-act="saveTask" data-arg="[]">حفظ المهمة</button>');
      setTimeout(function () { var i = document.getElementById('nt'); if (i) i.focus(); }, 60);
    };
  })(App.fab);

  function mark(sel, btn) {
    var all = document.querySelectorAll(sel);
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    if (btn) btn.classList.add('on');
  }
  App.pickCol = function (b) { draft2.col = b.getAttribute('data-c'); mark('#cOpts .opt', b); };
  App.pickRem = function (b) { draft2.rem = +b.getAttribute('data-rm'); mark('#rmOpts .opt', b); };
  App.pickWd = function (b) {
    var d = +b.getAttribute('data-w'), i = draft2.wd.indexOf(d);
    if (i >= 0) { draft2.wd.splice(i, 1); b.classList.remove('on'); }
    else { draft2.wd.push(d); b.classList.add('on'); }
  };
  var pickRBase = App.pickR;
  App.pickR = function (b) {
    pickRBase(b);
    draft2.rep = b.getAttribute('data-r');
    var w = document.getElementById('wdWrap');
    if (w) w.style.display = draft2.rep === 'weekly' ? 'block' : 'none';
  };

  App.saveTask = function () {
    var txt = (document.getElementById('nt').value || '').trim();
    if (!txt) { A.toast('أدخل نص المهمة أولًا'); return; }
    var time = (document.getElementById('ntime').value || '').trim() || '—';
    var tg = (document.getElementById('ntag').value || '').trim();
    var note = (document.getElementById('nnote').value || '').trim();
    var s = S();
    s.tasks.push({
      id: A.id(), t: txt, d: draft2.d, done: false, p: draft2.p, time: time, tag: tg,
      rep: draft2.rep || 'none', col: draft2.col || '', rem: draft2.rem || 0,
      wd: draft2.rep === 'weekly' ? draft2.wd.slice() : [], note: note
    });
    A.save(); A.closeSheet(); A.render(); A.toast('أُضيفت');
  };

  /* ---------- مجموعات جاهزة ---------- */
  App.presetsSheet = function () {
    var rows = PRESETS.map(function (p, i) {
      return '<div class="card" style="margin:0 0 10px;padding:14px">' +
        '<div style="font-size:15px;font-weight:800;margin-bottom:6px">' + A.esc(p.n) + '</div>' +
        '<div class="quran-text" style="font-size:14px;line-height:2">' + A.esc(p.q) + '</div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">' + A.esc(p.ref) + '</div>' +
        '<div class="muted" style="font-size:12px;margin-top:6px">' + p.t.map(function (x) { return A.esc(x[0]); }).join(' · ') + '</div>' +
        '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="addPreset" data-arg="' + App._.esc(JSON.stringify([i])) + '">أضف مهام المجموعة</button>' +
        '</div>';
    }).join('');
    A.openSheet('<h3>مجموعات جاهزة</h3><div class="muted" style="font-size:12.5px;margin-bottom:10px">الاقتباسات من نص المصحف داخل التطبيق.</div>' + rows +
      '<button class="go ghost" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };

  App.addPreset = function (i) {
    var p = PRESETS[i];
    if (!p) return;
    var s = S(), n = 0;
    for (var k = 0; k < p.t.length; k++) {
      var name = p.t[k][0];
      var dup = s.tasks.some(function (x) { return x.t === name && x.d === 'today'; });
      if (dup) continue;
      s.tasks.push({ id: A.id(), t: name, d: 'today', done: false, p: 'mid', time: p.t[k][1] || '—',
        tag: p.n, rep: 'daily', col: '', rem: p.t[k][2] || 0, wd: [], note: '', preset: i });
      n++;
    }
    A.save(); A.closeSheet(); A.render();
    A.toast(n ? ('أُضيفت ' + A.arNum(n) + ' مهام') : 'المجموعة مضافة بالفعل');
  };

  /* ---------- التذكير داخل التطبيق ---------- */
  function minsOf(t) {
    var m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return -1;
    return (+m[1]) * 60 + (+m[2]);
  }
  function tick() {
    var s = S();
    if (!s || !s.tasks) return;
    var now = new Date(), cur = now.getHours() * 60 + now.getMinutes(), today = A.today();
    for (var i = 0; i < s.tasks.length; i++) {
      var t = s.tasks[i];
      if (!t.rem || t.done || t.d !== 'today') continue;
      if (t.remDate === today) continue;
      var at = minsOf(t.time);
      if (at < 0) continue;
      var due = t.rem === -1 ? at : at - t.rem;
      if (cur >= due && cur - due <= 1) {
        t.remDate = today;
        A.save();
        A.toast('تذكير: ' + t.t + ' — ' + (A.fmtClock(t.time) || ''));
        try { App.haptic(80); } catch (e) {}
      }
    }
  }
  setInterval(tick, 30000);

  /* ---------- زرار «مجموعات جاهزة» داخل شاشة المهام ---------- */
  var screensBase = App.screens.tasks;
  App.screens.tasks = function () {
    screensBase();
    var el = document.getElementById('s-tasks');
    if (!el || el.querySelector('#presetBtn')) return;
    var card = el.querySelector('.card');
    if (!card) return;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'padding:2px 18px 0';
    wrap.innerHTML = '<button class="chip" id="presetBtn" data-act="presetsSheet" data-arg="[]">مجموعات جاهزة</button>';
    if (card.nextSibling) el.insertBefore(wrap, card.nextSibling);
    else el.appendChild(wrap);
  };
})();
