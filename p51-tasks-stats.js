/* إحصاءات المهام + مؤقت التركيز + الإدخال الصوتي
   ------------------------------------------------------------------
   • إحصاءات: عدد اللي خلصته، الأيام الكاملة، خريطة سنة كاملة، نسبة كل تصنيف
     (دونات)، مخطّط آخر ٧ أيام + نسبة الإنجاز + أكتر يوم بتنتج فيه.
   • مؤقت تركيز (٢٥ / ٥٠ دقيقة) بيتسجّل في focusLog.
   • إدخال صوتي بـ Web Speech، ولو المتصفح مش داعمه بيقولك اكتب عادي.
   كل الأرقام عربية والاتجاه RTL، والحساب من البيانات المحفوظة على الجهاز. */
(function () {
  'use strict';
  var A = App._;
  function S() { return A.state(); }
  function T(s) { return A.t ? A.t(s) : s; }
  function esc(s) { return A.esc(s); }
  function an(n) {
    var d = '٠١٢٣٤٥٦٧٨٩';
    return String(n == null ? '' : n).replace(/[0-9]/g, function (c) { return d[+c]; });
  }

  /* ---------- أدوات تاريخ ---------- */
  function ymd(d) { return A.ymd(d); }
  function dayBack(n) {
    var d = new Date();
    return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
  }
  function daysRange(n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) out.push(dayBack(i));
    return out;
  }
  function taskDate(t) { return t.date || t.d || ''; }

  /* يوم «كامل» = كل مهام اليوم ده خلصت، وفيه مهمة واحدة على الأقل */
  function perfectDays() {
    var byDay = {}, all = S().tasks || [];
    all.forEach(function (t) {
      var d = taskDate(t);
      if (!d || d.length < 10) return;
      byDay[d] = byDay[d] || { n: 0, done: 0 };
      byDay[d].n++;
      if (t.done) byDay[d].done++;
    });
    var total = 0;
    Object.keys(byDay).forEach(function (d) {
      var o = byDay[d];
      if (o.n > 0 && o.done === o.n && d <= A.today()) total++;
    });
    return total;
  }

  function doneOn(day) {
    var n = 0;
    (S().tasks || []).forEach(function (t) {
      if (t.done && (t.doneDate === day || (!t.doneDate && taskDate(t) === day))) n++;
    });
    return n;
  }

  /* ---------- دونات التصنيفات ---------- */
  function donut() {
    var s = S(), cats = s.taskCategories || [], tasks = s.tasks || [];
    var buckets = {};
    tasks.forEach(function (t) {
      if (!t.done) return;
      var k = t.categoryId || '_none';
      buckets[k] = (buckets[k] || 0) + 1;
    });
    var rows = [], total = 0;
    cats.forEach(function (c) {
      var v = buckets[c.id] || 0;
      if (v) { rows.push({ name: c.name, color: c.color, v: v }); total += v; }
    });
    if (buckets._none) { rows.push({ name: T('بدون تصنيف'), color: '#9AA5A0', v: buckets._none }); total += buckets._none; }
    if (!total) return '';
    var R = 46, C = 2 * Math.PI * R, off = 0;
    var segs = rows.map(function (r) {
      var len = C * (r.v / total);
      var el = '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="' + r.color + '" stroke-width="16" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 60 60)"></circle>';
      off += len;
      return el;
    }).join('');
    var legend = rows.map(function (r) {
      return '<div style="display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:5px">' +
        '<i style="width:9px;height:9px;border-radius:50%;background:' + r.color + ';display:inline-block"></i>' +
        '<span style="flex:1">' + esc(r.name) + '</span>' +
        '<b style="font-size:11.5px" dir="ltr">' + an(Math.round(r.v / total * 100)) + '%</b></div>';
    }).join('');
    return '<div class="card"><div class="sect">' + T('الإنجاز بالتصنيف') + '</div>' +
      '<div style="display:flex;align-items:center;gap:14px">' +
      '<svg viewBox="0 0 120 120" width="110" height="110" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="var(--line)" stroke-width="16"></circle>' + segs +
      '<text x="60" y="58" text-anchor="middle" font-size="17" font-weight="800" fill="currentColor" direction="ltr">' + an(total) + '</text>' +
      '<text x="60" y="74" text-anchor="middle" font-size="9" fill="currentColor" opacity=".6">' + T('مهمة') + '</text>' +
      '</svg><div style="flex:1;min-width:0">' + legend + '</div></div></div>';
  }

  /* ---------- خريطة السنة ---------- */
  function heatmap() {
    var counts = {}, max = 1;
    var all = S().tasks || [];
    all.forEach(function (t) {
      if (!t.done) return;
      var d = t.doneDate || taskDate(t);
      if (!d || d.length < 10) return;
      counts[d] = (counts[d] || 0) + 1;
      if (counts[d] > max) max = counts[d];
    });
    var cells = [], d0 = new Date();
    var start = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - 364);
    var lead = start.getDay();
    for (var i = 0; i < lead; i++) cells.push(null);
    for (var k = 0; k < 365; k++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k);
      var key = ymd(d);
      cells.push({ d: key, n: counts[key] || 0 });
    }
    var weeks = [];
    for (var w = 0; w < cells.length; w += 7) weeks.push(cells.slice(w, w + 7));
    function col(n) {
      if (!n) return 'var(--line)';
      var lv = n / max;
      if (lv > 0.75) return '#1F6B55';
      if (lv > 0.5) return '#2A8C70';
      if (lv > 0.25) return '#4FAF8E';
      return '#A8D6C4';
    }
    var grid = weeks.map(function (wk) {
      return '<div style="display:flex;flex-direction:column;gap:2px">' + wk.map(function (c) {
        if (!c) return '<i style="width:9px;height:9px"></i>';
        return '<i title="' + c.d + '" style="width:9px;height:9px;border-radius:2px;background:' + col(c.n) + ';display:block"></i>';
      }).join('') + '</div>';
    }).join('');
    return '<div class="card"><div class="sect">' + T('سنة كاملة') + '</div>' +
      '<div style="display:flex;gap:2px;direction:ltr;overflow:hidden;justify-content:center">' + grid + '</div>' +
      '<div class="muted" style="font-size:11px;margin-top:8px;text-align:center">' + T('كل مربّع يوم — الغامق أكتر إنجاز') + '</div></div>';
  }

  /* ---------- آخر ٧ أيام ---------- */
  function weekChart() {
    var days = daysRange(7), vals = days.map(doneOn), max = Math.max.apply(null, vals.concat([1]));
    var sum = vals.reduce(function (a, b) { return a + b; }, 0);
    var due = 0, doneDue = 0;
    (S().tasks || []).forEach(function (t) {
      var d = taskDate(t);
      if (d && days.indexOf(d) >= 0) { due++; if (t.done) doneDue++; }
    });
    var rate = due ? Math.round(doneDue / due * 100) : 0;
    var bars = days.map(function (d, i) {
      var h = Math.round(vals[i] / max * 62);
      var isT = d === A.today();
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">' +
        '<div style="height:62px;display:flex;align-items:flex-end"><i style="width:16px;height:' + Math.max(h, 2) + 'px;border-radius:5px;background:' + (isT ? 'var(--teal)' : '#A8D6C4') + ';display:block"></i></div>' +
        '<span style="font-size:9.5px;color:var(--muted)">' + A.dayLetter(new Date(d + 'T12:00:00').getDay()) + '</span></div>';
    }).join('');
    /* أكتر يوم إنتاجية */
    var byDow = [0, 0, 0, 0, 0, 0, 0];
    (S().tasks || []).forEach(function (t) {
      if (!t.done) return;
      var d = t.doneDate || taskDate(t);
      if (!d || d.length < 10) return;
      byDow[new Date(d + 'T12:00:00').getDay()] += 1;
    });
    var best = 0;
    for (var i = 1; i < 7; i++) if (byDow[i] > byDow[best]) best = i;
    var names = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
    var bestTxt = byDow[best] ? T(names[best]) : '—';
    return '<div class="card"><div class="sect">' + T('آخر ٧ أيام') + '</div>' +
      '<div style="display:flex;gap:6px;align-items:flex-end;margin-bottom:10px">' + bars + '</div>' +
      '<div style="display:flex;gap:8px">' +
      '<div style="flex:1;background:var(--teal-tint);border-radius:12px;padding:9px 10px">' +
      '<div style="font-size:11px;color:var(--muted)">' + T('نسبة الإنجاز') + '</div>' +
      '<div style="font-size:17px;font-weight:800" dir="ltr">' + an(rate) + '%</div></div>' +
      '<div style="flex:1;background:var(--gold-tint);border-radius:12px;padding:9px 10px">' +
      '<div style="font-size:11px;color:var(--muted)">' + T('أكتر يوم') + '</div>' +
      '<div style="font-size:14px;font-weight:800;margin-top:3px">' + esc(bestTxt) + '</div></div>' +
      '</div></div>';
  }


  /* كارت «إنجاز الشهر» — كان في p15 وبقى هنا لأن شاشة المهام اتغيّرت بالكامل */
  App.tasksExtra = function () {
    var s = S(), hist = s.taskHistory || {};
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var days = new Date(y, m + 1, 0).getDate(), start = new Date(y, m, 1).getDay();
    var maxN = 1;
    for (var k = 0; k < days; k++) {
      var kk = A.ymd(new Date(y, m, k + 1));
      if ((hist[kk] || 0) > maxN) maxN = hist[kk] || 0;
    }
    var cells = '';
    for (var b = 0; b < start; b++) cells += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var key = A.ymd(new Date(y, m, d));
      var n = hist[key] || 0;
      var pct = Math.min(1, n / maxN);
      var isT = key === A.today();
      cells += '<div><div style="position:relative;width:32px;height:32px;margin:0 auto">' +
        '<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="3"></circle>' +
        (n ? '<circle cx="18" cy="18" r="15" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linecap="round" stroke-dasharray="' +
          (94.2 * pct).toFixed(1) + ' 94.2" transform="rotate(-90 18 18)"></circle>' : '') + '</svg>' +
        '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;' +
        (isT ? 'color:var(--teal)' : 'color:var(--ink2)') + '"><span dir="ltr">' + an(d) + '</span></span></div></div>';
    }
    return '<div class="card" style="margin:0 18px 10px"><div class="card-h"><h3>' + T('إنجاز الشهر') + '</h3>' +
      '<span class="muted" style="font-size:12px">' + (App.arBestDayLabel ? App.arBestDayLabel(maxN) : an(maxN) + ' ' + T('في أفضل يوم')) + '</span></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (w) {
        return '<div class="muted" style="font-size:10px;font-weight:700">' + A.dayLetter(w) + '</div>';
      }).join('') + cells + '</div></div>';
  };

  /* ---------- الشاشة ---------- */
  App.taskStatsView = function () {
    var today = A.today();
    var todays = (S().tasks || []).filter(function (t) { return taskDate(t) === today; });
    var doneToday = todays.filter(function (t) { return t.done; }).length;
    var allDone = (S().tasks || []).filter(function (t) { return t.done; }).length;
    var pf = perfectDays();
    var log = S().focusLog || [];
    var focusMin = log.reduce(function (a, b) { return a + (b.min || 0); }, 0);
    function kpi(v, l, tint) {
      return '<div style="flex:1;background:' + tint + ';border-radius:14px;padding:11px 9px;text-align:center">' +
        '<div style="font-size:20px;font-weight:800;line-height:1.2"><span dir="ltr" style="unicode-bidi:isolate">' + an(v) + '</span></div>' +
        '<div style="font-size:10.5px;color:var(--muted);margin-top:3px">' + T(l) + '</div></div>';
    }
    return '<div style="padding:0 18px 8px;display:flex;gap:8px">' +
      kpi(doneToday, 'خلصت النهارده', 'var(--teal-tint)') +
      kpi(allDone, 'مهام مكتملة', 'var(--gold-tint)') +
      kpi(pf, 'أيام كاملة', '#EFE9F7') + '</div>' +
      (focusMin ? '<div class="card"><div class="sect">' + T('تركيز') + '</div><div style="font-size:14px">' +
        an(focusMin) + ' ' + T('دقيقة تركيز في') + ' ' + an(log.length) + ' ' + T('جلسة') + '</div></div>' : '') +
      weekChart() + donut() + heatmap() +
      '<div style="height:10px"></div>';
  };

  /* ---------- مؤقت التركيز ---------- */
  var fT = null, fLeft = 0, fRun = false, fMin = 25, fTask = '';
  function saveFocus(min) {
    var s = S();
    s.focusLog = s.focusLog || [];
    s.focusLog.push({ id: A.id(), ts: Date.now(), min: min, taskId: fTask || '' });
    A.save();
  }
  function paintTimer() {
    var el = document.getElementById('focusLeft');
    if (el) {
      var m = Math.floor(fLeft / 60), sec = fLeft % 60;
      el.textContent = an((m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec);
      var ring = document.getElementById('focusRing');
      if (ring) {
        var p = 1 - fLeft / (fMin * 60);
        var C = 2 * Math.PI * 52;
        ring.setAttribute('stroke-dasharray', (C * p).toFixed(1) + ' ' + C.toFixed(1));
      }
    }
  }
  function tickFocus() {
    if (!fRun) return;
    fLeft--;
    paintTimer();
    if (fLeft <= 0) {
      fRun = false;
      clearInterval(fT);
      saveFocus(fMin);
      try { A.toast(T('خلصت جلسة التركيز — ') + an(fMin) + ' ' + T('دقيقة')); } catch (e) {}
      try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
      A.closeSheet(); A.render();
    }
  }
  App.focusOpen = function (tid) {
    fTask = tid || '';
    fRun = false; fLeft = fMin * 60;
    if (fT) clearInterval(fT);
    var C = 2 * Math.PI * 52;
    A.openSheet('<h3>' + T('تركيز') + '</h3>' +
      '<div style="display:flex;justify-content:center;margin:6px 0 12px">' +
      '<svg viewBox="0 0 120 120" width="150" height="150" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="9"></circle>' +
      '<circle id="focusRing" cx="60" cy="60" r="52" fill="none" stroke="var(--teal)" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 ' + C.toFixed(1) + '" transform="rotate(-90 60 60)"></circle>' +
      '<text id="focusLeft" x="60" y="68" text-anchor="middle" font-size="24" font-weight="800" fill="currentColor" direction="ltr">' + an(fMin) + ':٠٠</text></svg></div>' +
      '<div class="chips" style="justify-content:center;margin-bottom:12px">' +
      [25, 50].map(function (m) {
        return '<button class="chip' + (fMin === m ? ' on' : '') + '" data-act="focusSet" data-arg="[' + m + ']">' + an(m) + ' ' + T('دقيقة') + '</button>';
      }).join('') + '</div>' +
      '<button class="go" id="focusBtn" data-act="focusToggle" data-arg="[]">' + T('ابدأ') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إغلاق') + '</button>');
  };
  App.focusSet = function (m) { fMin = m; fLeft = m * 60; fRun = false; if (fT) clearInterval(fT); App.focusOpen(fTask); };
  App.focusToggle = function () {
    var b = document.getElementById('focusBtn');
    if (fRun) { fRun = false; clearInterval(fT); if (b) b.textContent = T('كمّل'); return; }
    fRun = true;
    if (b) b.textContent = T('إيقاف مؤقت');
    if (!fLeft) fLeft = fMin * 60;
    fT = setInterval(tickFocus, 1000);
  };

  /* زر التركيز جوه شيت المهمة */
  var sheetBase = App.taskSheet;
  App.taskSheet = function (tid) {
    sheetBase(tid);
    var sh = document.querySelector('.sheet');
    if (!sh) return;
    var b = document.createElement('button');
    b.className = 'btn-line';
    b.style.cssText = 'width:100%;margin-top:8px';
    b.setAttribute('data-act', 'focusOpen');
    b.setAttribute('data-arg', A.esc(JSON.stringify([tid])));
    b.textContent = '⏱ ' + T('ابدأ تركيز على المهمة');
    sh.insertBefore(b, sh.lastChild);
  };

  /* ---------- الإدخال الصوتي ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  App.voiceInput = function (targetId) {
    var el = document.getElementById(targetId);
    if (!el) return;
    if (!SR) { A.toast(T('المتصفح ده مش بيدعم الإدخال الصوتي — اكتب عادي')); el.focus(); return; }
    var r = new SR();
    r.lang = 'ar-EG';
    r.interimResults = false;
    r.maxAlternatives = 1;
    var btn = document.querySelector('[data-act="voiceInput"][data-arg*="' + targetId + '"]');
    if (btn) btn.classList.add('on');
    r.onresult = function (ev) {
      var txt = '';
      for (var i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      txt = txt.trim();
      if (txt) el.value = (el.value ? el.value + ' ' : '') + txt;
      if (btn) btn.classList.remove('on');
      try { A.toast(T('اتكتب بالنطق')); } catch (e) {}
    };
    r.onerror = function () { if (btn) btn.classList.remove('on'); try { A.toast(T('ماسمعتش — جرّب تاني أو اكتب')); } catch (e) {} };
    r.onend = function () { if (btn) btn.classList.remove('on'); };
    try { r.start(); } catch (e) { if (btn) btn.classList.remove('on'); }
  };

  /* ميكروفون في الإضافة السريعة */
  var qaBase = App.quickAdd;
  App.quickAdd = function (day) {
    qaBase(day);
    var inp = document.getElementById('qaT');
    if (!inp) return;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;gap:8px;margin-top:8px';
    wrap.innerHTML = '<button class="btn-line" style="flex:1" data-act="voiceInput" data-arg="[&quot;qaT&quot;]">🎙 ' + T('قولها بصوتك') + '</button>';
    inp.parentNode.insertBefore(wrap, inp.nextSibling);
  };
})();
