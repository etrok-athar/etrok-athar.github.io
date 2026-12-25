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
    /* فوق ١٠٢٤ ك.ب بنكتبها ميجا — «١٠٠٠٠ كيلوبايت» مش مقروءة */
    if (kb >= 1024) return A.arNum(Math.round(kb / 1024)) + ' ميجا';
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
      '<button class="btn-teal" style="width:100%" data-act="backupCopy" data-arg="[]">انسخ النسخة</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="backupExportFile" data-arg="[]">حفظ كملف JSON</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="backupImportFile" data-arg="[]">استيراد من ملف</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="backupRestore" data-arg="[]">استعادة من نص</button>';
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
      '<button class="go" style="margin-top:10px" data-act="backupAskConfirm" data-arg="[]">استرجع</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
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
      '<button class="go" style="background:#C4574A" data-act="backupDoRestore" data-arg="[]">تأكيد الاستعادة</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };

  App.backupDoRestore = function () {
    if (!pending) { A.toast('مفيش نص للاستعادة'); return; }
    keepUndo();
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


  /* ---------- ملف JSON: تصدير واستيراد ---------- */
  var UNDO_KEY = 'atr_pre_restore_v1';   /* آخر حالة قبل أي استعادة */

  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  App.backupExportFile = function () {
    refresh();
    var b = read();
    var text = b ? b.t : snapshot();
    var n = null;
    try { n = JSON.parse(text); } catch (e) { n = null; }
    if (!n) { A.errToast('storage'); return; }
    var payload = { app: 'atr-athar', kind: 'backup', version: BACKUP_VERSION, schema: (A.schemaVersion ? A.schemaVersion() : 1), savedAt: new Date().toISOString(), data: n };
    try {
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'atr-athar-' + stamp() + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 400);
      A.toast('اتحفظ ملف النسخة على جهازك');
    } catch (e) {
      A.errToast('perm');
    }
  };

  /* كل استعادة بتتحفظ قبلها الحالة الحالية، فلو غلط فيها رجوع بضغطة */
  function keepUndo() {
    try { localStorage.setItem(UNDO_KEY, JSON.stringify({ at: Date.now(), t: snapshot() })); } catch (e) {}
  }
  App.backupHasUndo = function () {
    try { return !!localStorage.getItem(UNDO_KEY); } catch (e) { return false; }
  };
  App.backupUndo = function () {
    var raw = '';
    try { raw = localStorage.getItem(UNDO_KEY) || ''; } catch (e) {}
    var o = null;
    try { o = raw ? JSON.parse(raw) : null; } catch (e) { o = null; }
    if (!o || !o.t) { A.toast('مفيش حالة سابقة محفوظة'); return; }
    var n = null;
    try { n = JSON.parse(o.t); } catch (e) { n = null; }
    if (!n || !A.validState(n)) { A.toast('الحالة السابقة مش صالحة'); return; }
    try { A.scrubState(n); } catch (e) {}
    try { A.setState(n); A.save(); } catch (e) {}
    try { localStorage.removeItem(UNDO_KEY); } catch (e) {}
    A.closeSheet();
    A.toast('رجعت للبيانات اللي قبل الاستعادة');
    setTimeout(function () { try { A.render(); } catch (e) {} refresh(); paint(); }, 200);
  };

  function counts(n) {
    function c(k) { return (n && n[k] && n[k].length) || 0; }
    return [
      ['مهمة', c('tasks')], ['هدف', c('goals')], ['عادة', c('habits')],
      ['ملاحظة', c('notes')], ['كتاب', c('books')], ['مصروف', c('expenses')], ['فكرة', c('board')]
    ];
  }

  var BACKUP_VERSION = 1;
  function askImport(obj, rawText) {
    var n = obj && obj.data ? obj.data : obj;
    if (!n || !A.validState(n)) { A.errToast('file'); return; }
    /* تحقق من هوية الملف وإصداره قبل أي استبدال */
    if (obj && obj.app && obj.app !== 'atr-athar') {
      A.errToast('file'); return;
    }
    var v = obj && obj.version ? parseInt(obj.version, 10) : 1;
    if (v > BACKUP_VERSION) {
      A.toast('النسخة دي من إصدار أحدث من الموقع — حدّث الصفحة الأول'); return;
    }
    try { A.scrubState(n); } catch (e) {}
    var rows = counts(n).filter(function (x) { return x[1]; })
      .map(function (x) { return '<span class="pill p-low" style="margin:0 4px 4px 0">' + A.arNum(x[1]) + ' ' + A.t(x[0]) + '</span>'; }).join('');
    pending = JSON.stringify(n);
    A.openSheet('<h3>استيراد نسخة</h3>' +
      '<div class="muted" style="font-size:13.5px;line-height:1.9;margin-bottom:8px">الملف فيه:</div>' +
      '<div style="margin-bottom:10px">' + (rows || '<span class="muted">بيانات أساسية بس</span>') + '</div>' +
      '<div class="hint" style="margin:0 0 12px">الاستيراد بيستبدل البيانات الحالية. هنحفظ نسخة من الحالية قبلها، وتقدر ترجع لها بضغطة.</div>' +
      '<button class="go" style="background:#C4574A" data-act="backupDoRestore" data-arg="[]">استورد واستبدل</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  }

  App.backupImportFile = function () {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.style.position = 'fixed';
    inp.style.top = '-1000px';
    document.body.appendChild(inp);
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      try { document.body.removeChild(inp); } catch (e) {}
      if (!f) return;
      /* ملف ضخم بيتقري كله في الذاكرة قبل ما نعرف إنه مش نسخة احتياطية */
      if (f.size > 8 * 1024 * 1024) { A.errToast('file'); return; }
      var r = new FileReader();
      r.onload = function () {
        var obj = null;
        try { obj = JSON.parse(String(r.result || '')); } catch (e) { obj = null; }
        if (!obj) { A.errToast('file'); return; }
        askImport(obj, String(r.result || ''));
      };
      r.onerror = function () { A.errToast('file'); };
      r.readAsText(f);
    });
    inp.click();
  };

  /* الشاشة بتترسم من جديد مع كل تنقّل: نملّي الكارت أول ما تظهر */
  function tick() { refresh(); paint(); }
  /* كل ثانية كان بيعمل JSON.stringify للمقارنة؛ خمس ثواني كفاية */
  setInterval(tick, 5000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  window.addEventListener('pagehide', function () { refresh(); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 400); });
  setTimeout(tick, 600);

  App.backupInfo = function () {
    var b = read();
    return b ? { at: b.at, size: b.t.length } : null;
  };
})();
