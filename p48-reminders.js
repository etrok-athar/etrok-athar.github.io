/* Khaled Yousry — تذكير المهام المتكررة + تذكير دفتر اليوميات بالليل.
   المهام المتكررة نفسها (يومي/أسبوعي/شهري) موجودة من p13؛ الملف ده بيضيف
   اللي كان ناقص: تذكير فعلي بيحصل في وقته، وتنبيه واحد بالليل لو اليوم
   مكتوب فيه حاجة. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  if (!A || !App.screens) return;

  function hhmm(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (isNaN(h) || isNaN(mi) || h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }

  function notify(title, body) {
    try {
      if (window.Notification && Notification.permission === 'granted') {
        new Notification(title, { body: body });
      }
    } catch (e) {}
  }

  /* ---------- (٢) تذكير المهام، بما فيها المتكررة ---------- */
  function taskTick() {
    var s = S();
    if (!s.tasks || !s.tasks.length) return;
    var now = new Date(), cur = now.getHours() * 60 + now.getMinutes();
    var day = A.today();
    if (!s.reminded) s.reminded = {};
    /* نمسح تذكيرات الأيام اللي فاتت عشان التخزين ما يكبرش */
    Object.keys(s.reminded).forEach(function (k) {
      if (k.indexOf(day + ':') !== 0) delete s.reminded[k];
    });
    for (var i = 0; i < s.tasks.length; i++) {
      var t = s.tasks[i];
      if (t.done || !t.time) continue;
      var at = hhmm(t.time);
      if (at == null) continue;
      var lead = (t.rem > 0 ? t.rem : 0);
      if (cur < at - lead || cur > at + 1) continue;
      var key = day + ':' + t.id;
      if (s.reminded[key]) continue;
      s.reminded[key] = 1;
      A.save();
      var when = A.fmtClock(t.time);
      var rep = t.rep === 'daily' ? ' · يومية' : (t.rep === 'weekly' ? ' · أسبوعية' : (t.rep === 'monthly' ? ' · شهرية' : ''));
      A.toast('تذكير: ' + t.t + (when ? ' — ' + when : '') + rep);
      notify('تذكير مهمة', t.t + (when ? ' — ' + when : ''));
    }
  }

  /* ---------- (٥) تذكير الليل: اكتب سطر عن يومك ---------- */
  function journalTick() {
    var s = S();
    var h = new Date().getHours();
    var hour = parseInt((s.settings || {}).jRemindHour, 10);
    if (isNaN(hour)) hour = 21;
    if (h < hour) return;
    var today = A.today();
    var j = s.journal || {};
    var e = j[today];
    var written = e && ((e.text || '').trim().length > 0 || (e.html || '').trim().length > 0);
    if (written) return;
    if (!s.settings) s.settings = {};
    if (s.settings.jRemindDate === today) return;
    s.settings.jRemindDate = today;
    A.save();
    A.toast('اكتب سطر عن يومك قبل ما تنام');
    notify('دفتر اليوميات', 'اكتب سطر عن يومك قبل ما تنام');
  }

  /* تذكير في التطبيق نفسه لو المستخدم قافل الإشعارات: كارت في الرئيسية */
  var homeBase = App.screens.home;
  if (homeBase) {
    App.screens.home = function () {
      homeBase.apply(this, arguments);
      try {
        var s = S(), today = A.today();
        var e = (s.journal || {})[today];
        var written = e && ((e.text || '').trim().length > 0 || (e.html || '').trim().length > 0);
        if (written) return;
        var hr = parseInt((s.settings || {}).jRemindHour, 10);
        if (isNaN(hr)) hr = 21;
        if (new Date().getHours() < hr) return;
        var host = document.getElementById('s-home');
        if (!host || host.querySelector('[data-jremind]')) return;
        var card = document.createElement('div');
        card.className = 'card';
        card.setAttribute('data-jremind', '1');
        card.style.cssText = 'background:var(--gold-tint);cursor:pointer';
        card.onclick = function () { App.go('journal'); };
        card.innerHTML = '<div style="font-size:13.5px;font-weight:800">اكتب سطر عن يومك</div>' +
          '<div class="muted" style="font-size:12px;margin-top:4px">دفتر اليوميات مستنيك — دقيقة واحدة وخلاص.</div>';
        host.insertBefore(card, host.children[1] || null);
      } catch (e2) {}
    };
  }

  var ready = false;
  function start() {
    if (ready) return;
    ready = true;
    taskTick();
    journalTick();
    setInterval(taskTick, 60000);
    setInterval(journalTick, 60000);
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(start, 2500);
  else document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 2500); });
})();
