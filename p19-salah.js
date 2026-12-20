/* Khaled Yousry — النوافل وأعمال الجمعة (جوّه شاشة الصلاة)
   النوافل: الضحى والوتر وقيام الليل، بنفس مخزن السنن الموجود (sunnah[التاريخ]).
   الجمعة: قائمة أعمال + عدّاد صلاة على النبي ﷺ + نافذة آخر ساعة من الجمعة،
   والنافذة مكتوب عليها من العصر إلى المغرب عشان تبقى واضحة، ومفيش ادعاء
   بتعيين الساعة. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  function sunRec() {
    var s = S(), d = A.today();
    if (!s.sunnah || typeof s.sunnah !== 'object') s.sunnah = {};
    if (!s.sunnah[d] || typeof s.sunnah[d] !== 'object') s.sunnah[d] = {};
    return s.sunnah[d];
  }

  var NAWAFIL = [
    ['duha', 'الضحى'],
    ['witr', 'الوتر'],
    ['qiyam', 'قيام الليل']
  ];

  App.nawafilCard = function () {
    var r = sunRec();
    var t = A.timesFor(new Date());
    var du = A.duhaWindow(new Date(), t);
    var doneN = 0;
    var rows = NAWAFIL.map(function (x) {
      var on = !!r[x[0]];
      if (on) doneN++;
      var sub = '';
      if (x[0] === 'duha') sub = 'تقديريًا من ' + A.fmtT(du.startH) + ' إلى ' + A.fmtT(du.endH);
      else if (x[0] === 'witr') sub = 'بعد العشاء إلى الفجر';
      else sub = 'بعد العشاء';
      return '<div class="srow"><span style="display:flex;align-items:center;gap:9px;min-width:0">' +
        '<button class="cb small' + (on ? ' on' : '') + '" onclick="App.sunnahToggle(\'' + x[0] + '\')">' + A.IC.check + '</button>' +
        '<span style="flex:none">' + x[1] + '</span>' +
        '<span class="muted" style="font-size:11px">' + sub + '</span></span></div>';
    }).join('');
    return '<div class="card"><div class="card-h"><h3>النوافل</h3>' +
      '<span class="pill p-low">' + A.arNum(doneN) + ' من ' + A.arNum(NAWAFIL.length) + '</span></div>' +
      rows +
      '<div class="hint">وقت الضحى تقديري من حساب التطبيق نفسه: شروق الشمس + ١٥ دقيقة، وينتهي قبل الظهر بـ١٠ دقائق. ' +
      'ده تقدير للتنظيم، وليس حدًّا شرعيًّا ثابتًا.</div></div>';
  };

  /* ---------- الجمعة ---------- */
  var FRI = [
    ['ghusl', 'الغُسل'],
    ['siwak', 'السواك'],
    ['teeb', 'التطيّب'],
    ['libs', 'أحسن الثياب'],
    ['early', 'التبكير إلى المسجد'],
    ['kahf', 'قراءة سورة الكهف'],
    ['salawat', 'الإكثار من الصلاة على النبي'],
    ['dua', 'الدعاء']
  ];

  function friSt() {
    var s = S(), d = A.today();
    if (!s.friday || typeof s.friday !== 'object') s.friday = { date: '', acts: [], salawat: 0 };
    var f = s.friday;
    if (f.date !== d) { f.date = d; f.acts = []; f.salawat = 0; }
    if (!Array.isArray(f.acts)) f.acts = [];
    if (typeof f.salawat !== 'number') f.salawat = 0;
    return f;
  }

  App.friAct = function (k) {
    var f = friSt(), i = f.acts.indexOf(k);
    if (i < 0) f.acts.push(k); else f.acts.splice(i, 1);
    A.save(); A.render();
  };

  App.friSalawat = function () {
    var f = friSt();
    f.salawat++;
    A.save();
    if (window.Android && window.Android.vibrate) { try { window.Android.vibrate(10); } catch (e) {} }
    A.render();
  };

  /* نافذة آخر ساعة: من العصر إلى المغرب، والوقت اللي فاضل منها */
  function hourWin() {
    var pi = A.prayerInfo(), asr = null, maghrib = null;
    for (var i = 0; i < pi.list.length; i++) {
      if (pi.list[i].k === 'asr') asr = pi.list[i];
      if (pi.list[i].k === 'maghrib') maghrib = pi.list[i];
    }
    if (!asr || !maghrib) return null;
    var now = new Date(), total = maghrib.at - asr.at;
    var el = Math.min(total, Math.max(0, now - asr.at));
    var lastMs = maghrib.at - 3600000;                 /* آخر ساعة قبل المغرب */
    var lastD = new Date(lastMs);
    var lastPct = total > 0 ? Math.max(0, (lastMs - asr.at) / total) : 0;
    return {
      asr: asr, maghrib: maghrib, total: total, el: el,
      pct: total > 0 ? el / total : 0,
      lastStart: lastD,
      lastH: lastD.getHours() + lastD.getMinutes() / 60,
      lastPct: Math.min(1, lastPct),
      leftMs: Math.max(0, maghrib.at - now),
      inWindow: now >= asr.at && now < maghrib.at
    };
  }

  function leftText(w) {
    var m = Math.ceil(w.leftMs / 60000);
    if (m <= 0) return 'انتهى وقت المغرب';
    var h = Math.floor(m / 60), r = m % 60;
    if (h > 0) return 'متبقٍّ ' + A.arNum(h) + ' ساعة و' + A.arNum(r) + ' دقيقة على المغرب';
    return 'متبقٍّ ' + A.arNum(r) + ' دقيقة على المغرب';
  }

  var tick = null;
  function startTick() {
    if (tick) { clearInterval(tick); tick = null; }
    tick = setInterval(function () {
      var el = document.getElementById('friLeft');
      var bar = document.getElementById('friBar');
      if (!el) { clearInterval(tick); tick = null; return; }
      var w = hourWin();
      if (!w) return;
      el.textContent = leftText(w);
      if (bar) bar.style.width = (w.pct * 100).toFixed(1) + '%';
    }, 30000);
  }

  App.fridayCard = function () {
    var isFri = new Date().getDay() === 5;
    if (!isFri) return '';
    var f = friSt(), w = hourWin();
    var acts = FRI.map(function (x) {
      var on = f.acts.indexOf(x[0]) >= 0;
      return '<div class="srow"><span style="display:flex;align-items:center;gap:9px">' +
        '<button class="cb small' + (on ? ' on' : '') + '" onclick="App.friAct(\'' + x[0] + '\')">' + A.IC.check + '</button>' +
        x[1] + '</span></div>';
    }).join('');
    var win = '';
    if (w) {
      win = '<div class="srow"><span>من العصر إلى المغرب</span><b style="color:var(--teal)">' +
        A.fmtT(w.asr.h) + ' — ' + A.fmtT(w.maghrib.h) + '</b></div>' +
        '<div class="bar" style="margin-top:2px"><i id="friBar" style="width:' + (w.pct * 100).toFixed(1) + '%"></i></div>' +
        '<div class="muted" id="friLeft" style="font-size:12px;font-weight:700;margin-top:7px">' + leftText(w) + '</div>' +
        '<div class="srow" style="margin-top:4px"><span>آخر ساعة من النهار <span class="muted" style="font-size:11px">جوه النافذة</span></span>' +
        '<b style="color:var(--gold-d)">' + A.fmtT(w.lastH) + ' — ' + A.fmtT(w.maghrib.h) + '</b></div>';
    }
    setTimeout(startTick, 0);
    return '<div class="card"><div class="card-h"><h3>الجمعة</h3>' +
      '<span class="pill p-low">' + A.arNum(f.acts.length) + ' من ' + A.arNum(FRI.length) + '</span></div>' +
      acts +
      '<div class="hint">الحديث: «فَالْتَمِسُوهَا آخِرَ سَاعَةٍ بَعْدَ الْعَصْرِ» — رواه أبو داود (١٠٤٨) والنسائي (١٣٨٩) ' +
      'عن جابر رضي الله عنه، ورجّح ابن القيم أن كونها بعد العصر أرجح القولين. ' +
      'المؤقّت فوق بيغطي من العصر إلى المغرب، وآخر ساعة منه معلّمة لوحدها؛ والخلاف في تعيين الساعة معروف، ' +
      'فادعُ في يوم الجمعة كله.</div>' +
      '<div class="card-h" style="margin-top:12px"><h3 style="font-size:14.5px">الصلاة على النبي</h3>' +
      '<span class="pill p-mid">' + A.arNum(f.salawat) + '</span></div>' +
      '<div class="muted" style="font-size:12px;line-height:1.7">عدّاد للتذكير، مش عدّاد حسنات.</div>' +
      '<button class="btn-teal" style="width:100%;margin-top:9px" onclick="App.friSalawat()">صلِّ على النبي</button>' +
      win + '</div>';
  };
})();
