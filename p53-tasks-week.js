/* عرض أسبوع / ٣ أيام للمهام + ضوضاء بيضاء في مؤقت التركيز
   ------------------------------------------------------------------
   • عرض الأسبوع (٧ أيام) و٣ أيام: شريط أيام للتنقّل + يوم بيوم بالتفصيل،
     والمهام الممتدة بتظهر في كل يوم بتعدّي عليه.
   • الضوضاء البيضاء بتتولّد بالـWebAudio (مفيش ملفات صوت)، وبتقف أول ما
     الشيت يتقفل أو المؤقت يخلص. */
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
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var span = 7, anchor = null;
  function ICON() {
    return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8.5a5 5 0 0 1 0 7"/></svg>';
  }

  function taskDate(t) { return t.date || t.d || ''; }
  function isMulti(t) { return !!(t.endDate && t.endDate.length >= 10 && t.endDate > taskDate(t)); }

  function dayKey(d) { return A.ymd(d); }
  function label(d) { return DAYS[d.getDay()] + ' ' + an(d.getDate()) + ' ' + MONTHS[d.getMonth()]; }

  App.taskWeekStep = function (n) {
    anchor = A.addDays(anchor || new Date(), n * span);
    A.render();
  };

  App.taskWeekView = function (n) {
    span = n || 7;
    var base = anchor || new Date();
    var days = [];
    for (var i = 0; i < span; i++) days.push(A.addDays(base, i));
    var tasks = S().tasks || [];
    var today = A.today();

    var head = '<div class="card" style="padding:10px 12px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between">' +
      '<button class="btn-line" style="padding:6px 12px" data-act="taskWeekStep" data-arg="[-1]">‹</button>' +
      '<div style="text-align:center"><div style="font-size:14px;font-weight:800">' + label(days[0]) + ' — ' + label(days[days.length - 1]) + '</div>' +
      '<div class="muted" style="font-size:11px;margin-top:2px">' + (span === 7 ? T('٧ أيام') : T('٣ أيام')) + '</div></div>' +
      '<button class="btn-line" style="padding:6px 12px" data-act="taskWeekStep" data-arg="[1]">›</button></div>';

    var body = '';
    days.forEach(function (d) {
      var key = dayKey(d);
      var list = [];
      for (var j = 0; j < tasks.length; j++) {
        var t = tasks[j];
        var td = taskDate(t);
        if (!td) continue;
        if (isMulti(t)) { if (td <= key && t.endDate >= key) list.push(t); }
        else if (td === key) list.push(t);
      }
      list.sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
      var isToday = key === today;
      body += '<div style="margin-bottom:10px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding:0 20px 4px">' +
        '<span style="font-size:13.5px;font-weight:800;' + (isToday ? 'color:var(--teal)' : '') + '">' + label(d) + (isToday ? ' · ' + T('النهارده') : '') + '</span>' +
        '<button class="btn-line" style="padding:4px 9px;font-size:11px" data-act="quickAddDay" data-arg="' + A.esc(JSON.stringify([key])) + '">+ ' + T('مهمة') + '</button></div>' +
        '<div class="card" style="padding:4px 14px">' +
        (list.length ? list.map(function (t) { return A.taskRow(t, false); }).join('') : '<div class="empty" style="padding:10px 0">' + T('مفيش مهام.') + '</div>') +
        '</div></div>';
    });
    return head + body + '<div style="height:8px"></div>';
  };

  /* ---------- ضوضاء بيضاء ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null, noiseNode = null, noiseGain = null, noiseOn = false;

  function noiseBuffer(ctx) {
    var secs = 2, len = ctx.sampleRate * secs;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;      /* بني خفيف: أهدى من الأبيض */
    }
    return buf;
  }
  function noiseStart() {
    if (!AC) { A.toast(T('المتصفح مش بيدعم الصوت')); return false; }
    try {
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      var src = actx.createBufferSource();
      src.buffer = noiseBuffer(actx);
      src.loop = true;
      var filter = actx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      var g = actx.createGain();
      g.gain.value = 0.16;
      src.connect(filter); filter.connect(g); g.connect(actx.destination);
      src.start();
      noiseNode = src; noiseGain = g; noiseOn = true;
      return true;
    } catch (e) { noiseOn = false; return false; }
  }
  function noiseStop() {
    noiseOn = false;
    try { if (noiseNode) noiseNode.stop(); } catch (e) {}
    try { if (noiseGain) noiseGain.disconnect(); } catch (e) {}
    noiseNode = null; noiseGain = null;
  }
  App.focusNoise = function () {
    if (noiseOn) { noiseStop(); A.toast(T('الضوضاء وقفت')); }
    else if (noiseStart()) A.toast(T('ضوضاء هادية شغالة'));
    var b = document.getElementById('focusNoiseBtn');
    if (b) {
      b.innerHTML = ICON() + ' ' + T('ضوضاء بيضاء');
      b.style.background = noiseOn ? 'var(--teal)' : '';
      b.style.color = noiseOn ? '#fff' : '';
    }
  };

  /* الزرار جوه شيت التركيز + وقف الصوت لما الشيت يتقفل */
  var focusBase = App.focusOpen;
  App.focusOpen = function (tid) {
    focusBase(tid);
    var sh = document.querySelector('.sheet');
    if (!sh) return;
    var b = document.createElement('button');
    b.id = 'focusNoiseBtn';
    b.className = 'btn-line';
    b.style.cssText = 'width:100%;margin-top:8px';
    b.innerHTML = ICON() + ' ' + T('ضوضاء بيضاء');
    if (noiseOn) { b.style.background = 'var(--teal)'; b.style.color = '#fff'; }
    b.addEventListener('click', function () { App.focusNoise(); });
    var closeBtn = sh.lastChild;
    sh.insertBefore(b, closeBtn);
  };
  var closeBase = App.closeSheet;
  App.closeSheet = function () {
    noiseStop();
    return closeBase.apply(App, arguments);
  };
})();
