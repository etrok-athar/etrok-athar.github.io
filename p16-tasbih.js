/* Khaled Yousry — المسبحة
   عدّاد واحد للتسبيح، والعدّ الحالي منفصل عن إجمالي اليوم وعن الإجمالي التاريخي.
   الهدف حد أقصى للإنجاز مش رقم بيتخصم: المؤشر بيقف عند ١٠٠٪ والعدّ بيكمل.
   كل حاجة بتتحفظ بعد كل تغيير، والجلسة بتستكمل زي ما هي بعد قفل التطبيق. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  /* الأذكار الجاهزة: النص كما هو، وهدف افتراضي لكل ذكر */
  var PRESETS = [
    { id: 'subhan', x: 'سبحان الله', g: 33 },
    { id: 'hamd', x: 'الحمد لله', g: 33 },
    { id: 'akbar', x: 'الله أكبر', g: 33 },
    { id: 'tahlil', x: 'لا إله إلا الله', g: 100 },
    { id: 'istighfar', x: 'أستغفر الله', g: 100 },
    { id: 'hawla', x: 'لا حول ولا قوة إلا بالله', g: 100 }
  ];
  var GOALS = [33, 99, 100];

  /* ---------- المخزن ----------
     مخزن واحد بس: s.misbaha. مفيش مخزن موازي، وعدّاد التسبيح القديم
     (s.tasbeeh) بيتنقل هنا مرة واحدة وبيتحفظ بعده. */
  function st() {
    var s = S();
    if (!s.misbaha || typeof s.misbaha !== 'object') s.misbaha = {};
    var m = s.misbaha;
    if (!m.counts || typeof m.counts !== 'object') m.counts = {};
    if (!m.log || typeof m.log !== 'object') m.log = {};
    if (!Array.isArray(m.sessions)) m.sessions = [];
    if (!Array.isArray(m.custom)) m.custom = [];
    if (!m.goals || typeof m.goals !== 'object') m.goals = {};
    if (typeof m.idx !== 'number' || m.idx < 0) m.idx = 0;
    if (m.vibe == null) m.vibe = true;      /* الاهتزاز مفتوح */
    if (m.sound == null) m.sound = false;   /* الصوت مقفول افتراضيًا */
    if (typeof m.total !== 'number' || m.total < 0) m.total = 0;
    if (m.migrated !== 1) { m.migrated = 1; migrate(m); }
    return m;
  }

  /* ترحيل لمرة واحدة من عداد التسبيح القديم: نفس اليوم بيتنقل لعدّ اليوم،
     ومجموع الأيام اللي في السجل القديم بيتضاف للإجمالي. مفيش جمع مزدوج:
     لو المخزن الجديد فيه عدّ أصلاً، بناخد الأكبر مش المجموع. */
  function migrate(m) {
    var s = S(), old = s.tasbeeh || {};
    var today = A.today();
    var id = idOf(m);
    if (old.count > 0) {
      var cur = (m.log[today] && m.log[today][id]) || 0;
      var take = Math.max(0, old.count - cur);
      if (take > 0) addToDay(m, id, take);
      m.total = Math.max(m.total || 0, old.count);
    }
    A.save();
  }

  function idOf(m) {
    if (m.idx < PRESETS.length) return PRESETS[m.idx].id;
    var c = m.custom[m.idx - PRESETS.length];
    return c ? ('c-' + c) : PRESETS[0].id;
  }
  function dhikrId() { return idOf(st()); }
  function dhikrName(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i].x;
    if (id && id.indexOf('c-') === 0) return id.slice(2);
    return PRESETS[0].x;
  }
  function goalOf(id) {
    var m = st();
    if (m.goals[id]) return m.goals[id];
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i].g;
    return 33;
  }
  function countNow() { var m = st(); return m.counts[dhikrId()] || 0; }
  function todayTotal() {
    var m = st(), d = m.log[A.today()] || {}, n = 0;
    for (var k in d) if (d.hasOwnProperty(k)) n += d[k];
    return n;
  }
  function weekTotal() {
    var m = st(), n = 0, now = new Date();
    for (var i = 0; i < 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var day = m.log[A.ymd(d)] || {};
      for (var k in day) if (day.hasOwnProperty(k)) n += day[k];
    }
    return n;
  }
  function addToDay(m, id, n) {
    var d = m.log[A.today()] || (m.log[A.today()] = {});
    d[id] = (d[id] || 0) + n;
  }

  /* ---------- الاهتزاز والصوت ----------
     الصوت مقفول افتراضيًا، ومفيش أي ملفات صوت: نغمة قصيرة من مذبذب بسيط
     بتبان بس لو المستخدم فتحها، وبعدها بتتقفل لوحدها. */
  function buzz(ms) {
    var m = st();
    if (!m.vibe) return;
    try {
      if (window.App && window.App.haptic) { window.App.haptic(ms || 20, true); return; }
      if (navigator.vibrate) navigator.vibrate(ms || 20);
    } catch (e) {}
  }
  var actx = null;
  function click() {
    var m = st();
    if (!m.sound) return;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      actx = actx || new C();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = 880;
      g.gain.value = 0.05;
      o.connect(g); g.connect(actx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.07);
      o.stop(actx.currentTime + 0.08);
    } catch (e) {}
  }

  /* ---------- الواجهة ---------- */
  function ringInner(m) {
    var n = countNow(), g = goalOf(dhikrId());
    return '<div class="msb-n" id="msbCount">' + A.arNum(n) + '</div>' +
      '<div class="msb-of" id="msbOf">من ' + A.arNum(g) + '</div>';
  }

  function goalPct(n, g) { return Math.min(1, g ? n / g : 0); }

  function statsHTML(m) {
    return '<div class="card" style="padding:14px 16px">' +
      '<div class="card-h" style="margin:0 0 10px"><h3 style="font-size:15px">الإحصاءات</h3></div>' +
      '<div class="msb-stats">' +
        '<div class="msb-stat"><b>' + A.arNum(todayTotal()) + '</b><span>اليوم</span></div>' +
        '<div class="msb-stat"><b>' + A.arNum(weekTotal()) + '</b><span>آخر ٧ أيام</span></div>' +
        '<div class="msb-stat"><b>' + A.arNum(m.total || 0) + '</b><span>الإجمالي</span></div>' +
      '</div></div>';
  }

  function sessionsHTML(m) {
    var list = m.sessions.slice(-6).reverse();
    var h = '<div class="card"><div class="card-h"><h3 style="font-size:15px">سجل الجلسات</h3>' +
      '<span class="pill p-mid">' + A.arNum(m.sessions.length) + '</span></div>';
    if (!list.length) return h + '<div class="empty">لسه مفيش جلسات محفوظة.<br>أول ما تقفل الشاشة أو تغيّر الذكر بتتسجل.</div></div>';
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      h += '<div class="srow" style="gap:8px">' +
        '<span style="flex:1;font-weight:700;font-size:13px">' + A.esc(dhikrName(x.id)) + '</span>' +
        '<span class="muted" style="font-size:11.5px">' + A.esc(x.date) + '</span>' +
        '<span class="pill p-low">' + A.arNum(x.count) + '</span></div>';
    }
    return h + '</div>';
  }

  function chipsHTML(m) {
    var all = PRESETS.map(function (p, i) {
      return '<button class="chip' + (m.idx === i ? ' on' : '') + '" data-preset="1" data-act="msbPick" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.esc(p.x) + '</button>';
    });
    for (var c = 0; c < m.custom.length; c++) {
      var ci = PRESETS.length + c;
      all.push('<button class="chip' + (m.idx === ci ? ' on' : '') + '" data-act="msbPick" data-arg="' + App._.esc(JSON.stringify([ci])) + '">' + A.esc(m.custom[c]) + '</button>');
    }
    return '<div class="chips msb-chips">' + all.join('') +
      '<button class="chip" data-act="msbAdd" data-arg="[]">+ ذكر جديد</button></div>';
  }

  App.screens.tasbih = function () {
    var vibOk = (window.App && window.App.canVibrate) ? window.App.canVibrate() : !!navigator.vibrate;
    var m = st(), id = dhikrId(), n = countNow(), g = goalOf(id);
    var goals = GOALS.map(function (x) {
      return '<button class="chip' + (g === x ? ' on' : '') + '" data-act="msbGoal" data-arg="' + App._.esc(JSON.stringify([x])) + '">' + A.arNum(x) + '</button>';
    }).join('');

    var h = '<div class="hdr"><div><div class="sub">عدّاد التسبيح</div><h1>المسبحة</h1></div>' +
      '<div class="round-btn" aria-label="رجوع">' + A.IC.icTasbih + '</div></div>' +

      '<div class="msb-name" id="msbName">' + A.esc(dhikrName(id)) + '</div>' +

      '<div class="msb-wrap">' +
        '<button class="msb-tap" id="msbTap" data-act="msbTap" data-arg="[]" aria-label="سبّح، العدد الحالي ' + A.arNum(n) + '">' +
          A.ring(goalPct(n, g), 224, 13, 'var(--teal)', 'var(--line)', ringInner(m)) +
        '</button>' +
        '<div class="msb-hint">اضغط في أي مكان في الدايرة</div>' +
      '</div>' +

      '<div class="msb-acts3">' +
        '<button class="btn-line" data-act="msbUndo" data-arg="[]">تراجع</button>' +
        '<button class="btn-line" id="msbResetBtn" data-act="msbReset" data-arg="[]">إعادة ضبط</button>' +
        '<button class="btn-line" data-act="msbPickSheet" data-arg="[]">اختيار الذكر</button>' +
      '</div>' +

      chipsHTML(m) +

      '<div class="card" style="padding:12px 14px;margin-top:10px">' +
        '<div class="card-h" style="margin:0 0 8px"><h3 style="font-size:14px">هدف الذكر</h3>' +
        '<span class="muted" style="font-size:12px" id="msbPct">' + A.arNum(Math.round(goalPct(n, g) * 100)) + '%</span></div>' +
        '<div class="chips msb-chips" style="margin:0">' + goals + '</div>' +
        '<div class="msb-acts">' +
          (vibOk
            ? '<button class="btn-line' + (m.vibe ? ' on' : '') + '" data-act="msbVibe" data-arg="[]" aria-pressed="' + (m.vibe ? 'true' : 'false') + '">' +
                (m.vibe ? 'الاهتزاز مفتوح' : 'الاهتزاز مقفول') + '</button>'
            : '') +
          '<button class="btn-line' + (m.sound ? ' on' : '') + '" data-act="msbSound" data-arg="[]" aria-pressed="' + (m.sound ? 'true' : 'false') + '">' +
            (m.sound ? 'الصوت مفتوح' : 'الصوت مقفول') + '</button>' +
        '</div>' +
        (vibOk ? '' : '<div class="msb-hint" style="margin-top:10px;line-height:1.8">الاهتزاز مش مدعوم في المتصفح ده — بيشتغل في تطبيق أندرويد.</div>') +
      '</div>' +

      statsHTML(m) + sessionsHTML(m) + '<div style="height:14px"></div>';

    document.getElementById('s-tasbih').innerHTML = h;
    /* النبضة بتطلع من pointerdown نفسه — أول لحظة في اللمسة — لأن كروم بيرفض
       navigator.vibrate لو اتنادى بعد أي شغل غير متزامن */
    var tapEl = document.getElementById('msbTap');
    if (tapEl && !tapEl.__vibWired) {
      tapEl.__vibWired = 1;
      tapEl.addEventListener('pointerdown', function () {
        window.__msbBuzzAt = Date.now();
        buzz(20);
      }, { passive: true });
    }
  };

  /* ---------- العدّ ---------- */
  function paint() {
    var m = st(), id = dhikrId(), n = countNow(), g = goalOf(id);
    var c = document.getElementById('msbCount');
    if (c) c.textContent = A.arNum(n);
    var of = document.getElementById('msbOf');
    if (of) of.textContent = 'من ' + A.arNum(g);
    var rg = document.querySelector('#s-tasbih .ring svg circle:last-child');
    if (rg) {
      var r = parseFloat(rg.getAttribute('r')), cc = 2 * Math.PI * r;
      rg.setAttribute('stroke-dashoffset', (cc * (1 - goalPct(n, g))).toFixed(1));
    }
    var pc = document.getElementById('msbPct');
    if (pc) pc.textContent = A.arNum(Math.round(goalPct(n, g) * 100)) + '%';
    var tap = document.getElementById('msbTap');
    if (tap) tap.setAttribute('aria-label', 'سبّح، العدد الحالي ' + A.arNum(n));
  }

  App.msbTap = function () {
    var m = st(), id = dhikrId();
    m.counts[id] = (m.counts[id] || 0) + 1;
    m.total = (m.total || 0) + 1;
    addToDay(m, id, 1);
    /* تنبيه اكتمال الهدف: مرة واحدة لكل دورة هدف، ومش بيوقف العدّ */
    var g = goalOf(id), hitKey = id + '|' + A.today() + '|' + g;
    if (m.counts[id] === g) {
      m.hit = m.hit || {};
      if (!m.hit[hitKey]) {
        m.hit[hitKey] = 1;
        window.__msbBuzzAt = Date.now();
        buzz([20, 60, 20]);
        click();
        if (A.toast) A.toast('تمّ الهدف: ' + A.arNum(g) + ' — كمّل لو تحب');
      }
    } else {
      if (Date.now() - (window.__msbBuzzAt || 0) > 400) buzz(20);
      click();
    }
    A.save();
    paint();
  };

  App.msbUndo = function () {
    var m = st(), id = dhikrId();
    if ((m.counts[id] || 0) <= 0) return;
    m.counts[id]--;
    if (m.total > 0) m.total--;
    var d = m.log[A.today()] || {};
    if (d[id] > 0) d[id]--;
    A.save();
    A.render();
  };

  /* إعادة الضبط: تأكيد واضح، وبتحفظ الجلسة في السجل قبل التصفير،
     والإحصاءات التاريخية ما بتتمسحش */
  App.msbReset = function () {
    var btn = document.getElementById('msbResetBtn');
    var m = st(), id = dhikrId();
    if (!btn || btn.getAttribute('data-armed') !== '1') {
      if (btn) {
        btn.setAttribute('data-armed', '1');
        btn.textContent = 'تأكيد الإعادة؟';
        btn.classList.add('danger');
        setTimeout(function () {
          if (!btn.isConnected) return;
          btn.removeAttribute('data-armed');
          btn.textContent = 'إعادة ضبط';
          btn.classList.remove('danger');
        }, 4000);
      }
      return;
    }
    closeSession(m, id);
    m.counts[id] = 0;
    A.save();
    A.render();
    if (A.toast) A.toast('اتصفّر عدّ الذكر الحالي، والإحصاءات زي ما هي');
  };

  /* قفل الجلسة في السجل: بيتنادى وقت تغيير الذكر أو التصفير أو الخروج */
  function closeSession(m, id) {
    var n = m.counts[id] || 0;
    if (n > 0) {
      m.sessions.push({ id: id, count: n, date: A.dateLabel(new Date()), at: Date.now() });
      if (m.sessions.length > 200) m.sessions = m.sessions.slice(-200);
    }
  }

  App.msbPick = function (i) {
    var m = st(), cur = dhikrId();
    if (i === m.idx) return;
    closeSession(m, cur);          /* عدّ الذكر السابق بيتحفظ قبل الانتقال */
    m.idx = i;
    A.save();
    A.render();
  };

  App.msbAdd = function () {
    var nm = window.prompt('اكتب الذكر الجديد');
    if (!nm) return;
    nm = String(nm).trim();
    if (!nm) return;
    var m = st(), cur = dhikrId();
    if (m.custom.indexOf(nm) < 0) m.custom.push(nm);
    closeSession(m, cur);
    m.idx = PRESETS.length + m.custom.indexOf(nm);
    A.save();
    A.render();
  };

  App.msbPickSheet = function () {
    var el = document.getElementById('msbChipsAnchor');
    var chips = document.querySelector('#s-tasbih .msb-chips');
    if (chips) { chips.scrollIntoView({ block: 'center' }); chips.classList.add('flash'); setTimeout(function () { chips.classList.remove('flash'); }, 900); }
  };

  App.msbGoal = function (g) {
    var m = st();
    m.goals[dhikrId()] = g;
    A.save();
    A.render();
  };

  App.msbVibe = function () {
    var m = st();
    m.vibe = !m.vibe;
    S().settings.vibrate = m.vibe;   /* نفس المفتاح في الإعدادات — مفيش مفتاحين متضاربين */
    A.save(); A.render();
    if (m.vibe) buzz(20);
  };
  App.msbSound = function () { var m = st(); m.sound = !m.sound; A.save(); if (m.sound) click(); A.render(); };

  /* الجلسة بتتقفل في السجل لما يسيب الشاشة، والعدّ نفسه محفوظ أصلاً */
  var lastScreen = null;
  setInterval(function () {
    var on = document.querySelector('.screen.on');
    var id = on ? on.id : '';
    if (lastScreen === 's-tasbih' && id !== 's-tasbih') {
      try { var m = st(); closeSession(m, dhikrId()); A.save(); } catch (e) {}
    }
    lastScreen = id;
  }, 800);
})();
