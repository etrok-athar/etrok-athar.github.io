/* النسخة الاحتياطية بالنص — نفس صيغة التطبيق بالحرف
   ------------------------------------------------------------------
   التطبيق بيصدر نسخة واحدة نصّية = JSON للحالة كلها (نفس اللي بيروح لملف
   النسخة وللمشاركة). هنا بنعمل نفس الحاجة في المتصفح:
   • النص بيتحدّث لوحده كل ما البيانات تتغيّر، وبيتحفظ في المتصفح، فآخر نسخة
     موجودة دايمًا حتى لو قفلت الموقع.
   • «' + A.t("انسخ النسخة") + '» بينسخ النص للحافظة، و«' + A.t('استعادة من نص') + '» بيلزق ويستعيد بعد
     تأكيد، وبيقبل نص التطبيق والعكس لأن الصيغة واحدة.
*/
(function () {
  'use strict';
  var A = App._;
  var KEY = 'atr_backup_text_v1';   /* { at: ms, t: نص النسخة } */
  var pending = '';                 /* النص اللي مستني تأكيد الاستعادة */

  function state() { return A.state(); }

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.t) return null;
      return o;
    } catch (e) { return null; }
  }

  function write(t) {
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), t: t })); return true; }
    catch (e) { return false; }
  }

  /* النص = JSON للحالة كلها، نفس اللي التطبيق بيبعته */
  function snapshot() {
    try { return JSON.stringify(state()); } catch (e) { return ''; }
  }

  function refresh() {
    var t = snapshot();
    if (!t || t.length < 10) return;
    var cur = read();
    if (cur && cur.t === t) return;   /* مفيش تغيير */
    write(t);
    paint();
  }

  /* ---------- العرض ---------- */
  function arDate(ms) {
    try {
      var d = new Date(ms);
      var today = A.today();
      var day = A.ymd(d);
      var hh = d.getHours(), mm = d.getMinutes();
      var clock = A.arNum((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm);
      if (day === today) return 'آخر نسخة النهاردة ' + clock;
      return 'آخر نسخة ' + A.arNum(A.dateLabel ? A.dateLabel(d) : day) + ' · ' + clock;
    } catch (e) { return ''; }
  }

  function sizeText(t) {
    var kb = Math.max(1, Math.round((t || '').length / 1024));
    return A.arNum(kb) + ' كيلوبايت';
  }

  function cardHtml() {
    var b = read();
    if (!b) {
      return '<div class="srow" style="border:0"><span>' + A.t("نسخة احتياطية بالنص") + '</span>' +
        '<b style="font-size:12.5px;color:var(--muted)">جارٍ التحضير…</b></div>';
    }
    return '<div class="srow" style="border:0;padding-bottom:2px"><span>نسخة احتياطية بالنص</span>' +
        '<b style="font-size:12.5px;color:var(--teal);max-width:58%;text-align:left;line-height:1.6">' +
        arDate(b.at) + ' · ' + sizeText(b.t) + '</b></div>' +
      '<div class="hint" style="margin:0 0 8px">نص واحد بيشيل كل بياناتك. انسخه واحفظه في مكان آمن، وارجع ألزقه في أي وقت — ونفس النص بيشتغل في التطبيق والعكس.</div>' +
      '<button class="btn-teal" style="width:100%" onclick="App.backupCopy()">انسخ النسخة</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" onclick="App.backupRestore()">استعادة من نص</button>';
  }

  function paint() {
    var host = document.getElementById('bk-card');
    if (!host) return;
    var html = cardHtml();
    if (host.innerHTML !== html) host.innerHTML = html;
  }

  /* ---------- النسخ ---------- */
  App.backupCopy = function () {
    refresh();
    var b = read();
    if (!b) { A.toast('النسخة لسه بتتجهز — جرّب بعد لحظة'); return; }
    var text = b.t;
    function done(ok) {
      A.toast(ok ? 'اتنسخت النسخة — احفظها في مكان آمن' : 'تعذّر النسخ — جرّب تاني');
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
        return;
      }
    } catch (e) {}
    done(fallbackCopy(text));
  };

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ---------- الاستعادة ---------- */
  App.backupRestore = function () {
    pending = '';
    A.openSheet('<h3>استعادة من نص</h3>' +
      '<div class="hint" style="margin:0 0 10px">الصق نص النسخة هنا (نفس النص اللي نسخته من الموقع أو من التطبيق).</div>' +
      '<textarea id="pasteBox" dir="ltr" style="width:100%;height:140px;border:1px solid var(--line);border-radius:14px;' +
      'padding:12px;font-family:inherit;font-size:12px;background:var(--field);color:var(--ink)"></textarea>' +
      '<button class="go" style="margin-top:10px" onclick="App.backupAskConfirm()">استرجع</button>' +
      '<button class="go ghost" style="margin-top:8px" onclick="App.closeSheet()">إلغاء</button>');
  };

  App.backupAskConfirm = function () {
    var el = document.getElementById('pasteBox');
    var raw = el ? (el.value || '').trim() : '';
    if (!raw) { A.toast('ألصق النص أولًا'); return; }
    var n = null;
    try { n = JSON.parse(raw); } catch (e) { n = null; }
    if (!n || !A.validState(n)) { A.toast('النص ده مش نسخة صالحة — بياناتك كما هي'); return; }
    pending = raw;
    var when = n._savedAt ? '' : '';
    A.openSheet('<h3>تأكيد الاستعادة</h3>' +
      '<div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:6px">' +
      'النسخة دي هتستبدل كل البيانات الحالية: المهام والأهداف والعادات والأذكار والملاحظات والمكتبة والمصروفات والإعدادات.' +
      '</div>' +
      '<div class="hint" style="margin:0 0 12px">مفيش رجوع بعد التأكيد إلا بنسخة تانية.</div>' +
      '<button class="go" style="background:#C4574A" onclick="App.backupDoRestore()">تأكيد الاستعادة</button>' +
      '<button class="go ghost" style="margin-top:8px" onclick="App.closeSheet()">إلغاء</button>');
  };

  App.backupDoRestore = function () {
    if (!pending) { A.toast('مفيش نص للاستعادة'); return; }
    /* بنمرّر النص على مسار الاستعادة الموجود نفسه (نفس التحقق والحفظ)،
       فمفيش منطق استعادة تاني بيتفرّع عنه */
    var box = document.createElement('textarea');
    box.id = 'pasteBox';
    box.value = pending;
    box.style.position = 'fixed';
    box.style.top = '-1000px';
    document.body.appendChild(box);
    try { App.doRestoreText(); } finally {
      try { document.body.removeChild(box); } catch (e) {}
      pending = '';
    }
    /* بعد الاستعادة النسخة المحفوظة بقت هي نفسها البيانات المستعادة */
    setTimeout(function () { refresh(); paint(); }, 300);
  };

  /* الشاشة بتترسم من جديد مع كل تنقّل: نملّي الكارت أول ما تظهر */
  function tick() { refresh(); paint(); }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  window.addEventListener('pagehide', function () { refresh(); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 400); });
  setTimeout(tick, 600);

  App.backupInfo = function () {
    var b = read();
    return b ? { at: b.at, size: b.t.length } : null;
  };
})();
