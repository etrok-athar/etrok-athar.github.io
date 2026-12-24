/* Khaled Yousry — الصيام والقضاء
   سجل يوم، أيام قضاء، وأيام الصيام القادمة. التواريخ الهجرية محسوبة بالتقويم
   الموجود في التطبيق (أم القرى من الجهاز عند توفره)، ومش بتُقدَّم كتأكيد رؤية هلال. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  function st() {
    var s = S();
    if (!s.fast || typeof s.fast !== 'object') s.fast = {};
    var f = s.fast;
    if (!f.log || typeof f.log !== 'object') f.log = {};
    if (typeof f.qada !== 'number') f.qada = 0;
    return f;
  }
  function dayOf(k) { return st().log[k] || ''; }

  /* أربع حالات: فاضي ← صمت تطوّعًا ← صمت قضاءً ← أفطرت ← فاضي.
     اللي بيتسجّل قضاءً بينقص من عدّاد القضاء، ولو رجعت عنه يرجع تاني. */
  var ORDER = ['', 'fasted', 'qada', 'broke'];
  /* العدّاد بيتسجّل زي ما هو، والأيام اللي بتتسجّل قضاءً بتتخصم وقت العرض.
     كده مفيش يوم وهمي بيزيد لو رجعت عن يوم قضاءً والعدّاد كان صفر. */
  function qadaLogged(f) {
    var n = 0;
    for (var k in f.log) if (f.log[k] === 'qada') n++;
    return n;
  }
  function qadaLeft(f) { return Math.max(0, (f.qada || 0) - qadaLogged(f)); }
  function setLog(f, k, to) {
    var from = f.log[k] || '';
    if (from === to) return;
    if (to) f.log[k] = to; else delete f.log[k];
  }
  App.fastCycle = function (k) {
    var f = st(), cur = f.log[k] || '';
    var i = ORDER.indexOf(cur);
    setLog(f, k, ORDER[(i + 1) % ORDER.length]);
    A.save(); A.render();
  };
  App.fastSet = function (k, v) {
    var f = st();
    setLog(f, k, (f.log[k] === v) ? '' : v);
    A.save(); A.render();
  };
  App.fastQada = function (n) {
    var f = st();
    f.qada = Math.max(0, (f.qada || 0) + n);
    A.save(); A.render();
  };

  /* الأيام القادمة: من اليوم وأسبوعه ومن الهجري، من غير ما نثبت يوم بعينه */
  function upcoming() {
    var out = [], now = new Date();
    for (var i = 0; i < 75 && out.length < 6; i++) {
      var dt = A.addDays(now, i), h = A.hijri(dt);
      if (h.m === 9) continue;                 /* رمضان: الفريضة مش تطوّع */
      var tags = [], wd = dt.getDay();
      if (wd === 1) tags.push('الاثنين');
      if (wd === 4) tags.push('الخميس');
      if (h.d >= 13 && h.d <= 15) tags.push('الأيام البيض');
      if (h.m === 12 && h.d === 9) tags.push('يوم عرفة');
      if (h.m === 1 && h.d === 10) tags.push('عاشوراء');
      if (h.m === 10 && h.d >= 2 && h.d <= 7) tags.push('ست من شوال');
      if (!tags.length) continue;
      out.push({ dt: dt, h: h, tags: tags });
    }
    return out;
  }

  App.screens.fast = function () {
    var f = st(), t = A.today(), td = f.log[t] || '', qLeft = qadaLeft(f);
    var up = upcoming();

    var week = '';
    for (var i = 0; i < 7; i++) {
      var dt = A.addDays(new Date(), -i), k = A.ymd(dt), v = f.log[k] || '';
      var lbl = v === 'fasted' ? 'تطوّع' : (v === 'qada' ? 'قضاء' : (v === 'broke' ? 'أفطرت' : 'سجّل'));
      var cls = (v === 'fasted' || v === 'qada') ? 'btn-teal' : 'btn-line';
      week += '<div class="srow"><span>' + (i === 0 ? 'اليوم' : A.dateLabel(dt)) +
        ' <span class="muted" style="font-size:11.5px">' + A.hijriLabel(dt) + '</span></span>' +
        '<button class="' + cls + ' mini" style="min-width:74px" data-act="fastCycle" data-arg="[&quot;' + k + '&quot;]">' + lbl + '</button></div>';
    }

    var upHTML = '';
    for (var j = 0; j < up.length; j++) {
      var u = up[j];
      upHTML += '<div class="srow"><span>' + A.dateLabel(u.dt) +
        '<span class="muted" style="font-size:11.5px;display:block">' + A.hijriLabel(u.dt) + '</span></span>' +
        '<span style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-start">' +
        u.tags.map(function (x) { return '<span class="pill p-low" style="font-size:10.5px">' + x + '</span>'; }).join('') +
        '</span></div>';
    }
    if (!upHTML) upHTML = '<div class="empty">مفيش أيام قريبة.</div>';

    document.getElementById('s-fast').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.hijriLabel(new Date()) + ' · ' + A.dateLabel() + '</div><h1>الصيام والقضاء</h1></div>' +
      '<div class="round-btn">' + A.IC.moon + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>اليوم</h3>' +
        '<span class="pill ' + (td === 'fasted' ? 'p-low' : (td === 'broke' ? 'p-high' : 'p-mid')) + '">' +
        (td === 'fasted' ? 'صائم تطوّعًا' : (td === 'qada' ? 'صائم قضاءً' : (td === 'broke' ? 'مفطر' : 'لم يُسجَّل'))) + '</span></div>' +
        '<div style="display:flex;gap:7px">' +
          '<button class="' + (td === 'fasted' ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:13px" data-act="fastSet" data-arg="[&quot;' + t + '&quot;,&quot;fasted&quot;]"">صمتُ تطوّعًا</button>' +
          '<button class="' + (td === 'qada' ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:13px" data-act="fastSet" data-arg="[&quot;' + t + '&quot;,&quot;qada&quot;]"">صمتُ قضاءً</button>' +
          '<button class="' + (td === 'broke' ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:13px" data-act="fastSet" data-arg="[&quot;' + t + '&quot;,&quot;broke&quot;]"">أفطرت</button>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-top:8px">' + A.t('اليوم اللي بتسجّله قضاءً بيتخصم من عدّاد القضاء تحت.') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>آخر ٧ أيام</h3>' +
        '<span class="muted" style="font-size:12px">اضغط لتغيير الحالة</span></div>' + week + '</div>' +
      '<div class="card" style="text-align:center;padding:20px 16px">' +
        '<div style="font-size:12.5px;color:var(--muted);font-weight:700">أيام الصيام المتبقية عليك قضاءً</div>' +
        '<div style="font-size:40px;font-weight:800;color:var(--teal);margin:2px 0">' + A.arNum(qLeft) + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
          '<button class="btn-line" style="flex:1" data-act="fastQada" data-arg="[-1]">− يوم</button>' +
          '<button class="btn-teal" style="flex:1.4" data-act="fastQada" data-arg="[1]">+ يوم</button>' +
        '</div>' +
        '<div class="muted" style="font-size:12px;line-height:1.8;margin-top:11px">' +
        (qadaLogged(f) ? 'اتقضى ' + A.arNum(qadaLogged(f)) + ' من ' + A.arNum(f.qada || 0) + ' يوم مسجّل. ' : '') +
        '' + A.t('القضاء بعدد الأيام لا بالتواريخ، وتقدر تعدّل العدّاد بإيدك من فوق.') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>أيام الصيام القادمة</h3>' +
        '<span class="pill p-mid">' + A.arNum(up.length) + '</span></div>' + upHTML +
        '<div class="hint">التاريخ الهجري من تقويم أم القرى في جهازك عند توفره، وإلا من الحساب الجدولي في التطبيق؛ ' +
        'وقد يختلف يومًا عن رؤية الهلال. الأيام دي للفضل، والتوفيق فيه لله.</div></div>' +
      '<div style="height:14px"></div>';
  };
})();
