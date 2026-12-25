/* استيراد بالدمج بدل الاستبدال + توضيح إن الملف محلي
   ------------------------------------------------------------------
   الاستيراد القديم (p24) بيستبدل كل البيانات. هنا بنضيف مسار تاني:
   «ادمج ملف» — بيقرأ نفس ملف JSON، بيتحقق منه بنفس الفحص العميق، وبيضيف
   اللي مش موجود بالـid من غير ما يمسح حاجة. قبل الدمج بيتحفظ نسخة من
   الحالة الحالية في نفس مفتاح النسخة اللي p24 بيستخدمه، فزرار «رجوع»
   الموجود بيشتغل بعد الدمج كمان. */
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
  var UNDO_KEY = 'atr_pre_restore_v1';   /* نفس مفتاح p24 — عشان «رجوع» يشتغل */
  var pending = null, pendingName = '';

  function snapshot() { try { return JSON.stringify(S()); } catch (e) { return ''; } }

  function keepUndo() {
    try { localStorage.setItem(UNDO_KEY, JSON.stringify({ at: Date.now(), t: snapshot() })); } catch (e) {}
  }

  /* ---------- الدمج ---------- */
  function mergeState(dst, src) {
    var added = 0, skipped = 0, keys = [];
    Object.keys(src || {}).forEach(function (k) {
      var sv = src[k], dv = dst[k];
      if (Array.isArray(sv)) {
        if (!Array.isArray(dv)) { dst[k] = sv.slice(); added += sv.length; keys.push(k); return; }
        var ids = {};
        dv.forEach(function (x) { if (x && x.id) ids[x.id] = 1; });
        var before = dv.length;
        sv.forEach(function (x) {
          if (x && x.id) {
            if (!ids[x.id]) { dv.push(x); ids[x.id] = 1; added++; } else skipped++;
          } else { dv.push(x); added++; }
        });
        if (dv.length !== before) keys.push(k);
        return;
      }
      if (sv && typeof sv === 'object') {
        if (!dv || typeof dv !== 'object') { dst[k] = sv; keys.push(k); return; }
        Object.keys(sv).forEach(function (k2) {
          if (!(k2 in dv)) { dv[k2] = sv[k2]; added++; keys.push(k + '.' + k2); return; }
          var a = dv[k2], b = sv[k2];
          if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
            Object.keys(b).forEach(function (k3) {
              if (!(k3 in a)) { a[k3] = b[k3]; added++; keys.push(k + '.' + k2 + '.' + k3); }
              else skipped++;
            });
          }
        });
        return;
      }
      if (dv == null || dv === '') { dst[k] = sv; keys.push(k); }
    });
    return { added: added, skipped: skipped, keys: keys };
  }

  function counts(n) {
    function c(k) { return (n && n[k] && n[k].length) || 0; }
    return [
      [T('مهمة'), c('tasks')], [T('هدف'), c('goals')], [T('عادة'), c('habits')],
      [T('ملاحظة'), c('notes')], [T('كتاب'), c('books')], [T('مصروف'), c('expenses')], [T('فكرة'), c('board')]
    ];
  }

  App.backupMergeFile = function () {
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
      pendingName = f.name || '';
      var r = new FileReader();
      r.onload = function () {
        var obj = null;
        try { obj = JSON.parse(String(r.result || '')); } catch (e) { obj = null; }
        if (!obj) { A.errToast('file'); return; }
        var n = obj && obj.data ? obj.data : obj;
        if (!n || !A.validState(n)) { A.errToast('file'); return; }
        if (obj && obj.app && obj.app !== 'atr-athar') { A.errToast('file'); return; }
        try { A.scrubState(n); } catch (e) {}
        pending = n;
        var rows = counts(n).filter(function (x) { return x[1]; })
          .map(function (x) { return '<span class="pill p-low" style="margin:0 4px 4px 0">' + an(x[1]) + ' ' + x[0] + '</span>'; }).join('');
        A.openSheet('<h3>' + T('ادمج نسخة') + '</h3>' +
          '<div class="muted" style="font-size:13.5px;line-height:1.9;margin-bottom:8px">' + T('الملف فيه:') + '</div>' +
          '<div style="margin-bottom:10px">' + (rows || '<span class="muted">' + T('بيانات أساسية بس') + '</span>') + '</div>' +
          '<div class="hint" style="margin:0 0 12px">' +
          T('الدمج بيضيف اللي مش موجود عندك بالـid، ومبيمسحش أي حاجة. لو نفس الـid موجود عندك، نسختك هي اللي تفضل.') +
          '<br>' + T('قبل الدمج بنحفظ نسخة من بياناتك الحالية، وتقدر ترجع لها بضغطة.') + '</div>' +
          '<button class="go" data-act="backupMergeDo" data-arg="[]">' + T('ادمج') + '</button>' +
          '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إلغاء') + '</button>');
      };
      if (f && f.size > 8 * 1024 * 1024) { A.errToast('file'); return; }
      r.onerror = function () { A.errToast('file'); };
      r.readAsText(f);
    });
    inp.click();
  };

  App.backupMergeDo = function () {
    if (!pending) { A.toast(T('مفيش ملف للدمج')); return; }
    keepUndo();
    var res;
    try { res = mergeState(S(), pending); } catch (e) { A.errToast('file'); return; }
    try { A.save(); } catch (e) {}
    pending = null;
    A.closeSheet();
    A.toast(T('اتدمج:') + ' ' + an(res.added) + ' ' + T('عنصر جديد') + (res.skipped ? ' · ' + an(res.skipped) + ' ' + T('موجود عندك') : ''));
    setTimeout(function () { try { A.render(); } catch (e) {} }, 150);
  };

  /* ---------- توضيح إن الملف محلي + زرار الدمج جنب الاستيراد ---------- */
  function decorate() {
    var host = document.getElementById('bk-card');
    if (!host) return;
    var imp = host.querySelector('[data-act="backupImportFile"]');
    if (imp && !host.querySelector('#bkMergeBtn')) {
      var b = document.createElement('button');
      b.id = 'bkMergeBtn';
      b.className = 'btn-line';
      b.style.cssText = 'width:100%;margin-top:8px';
      b.setAttribute('data-act', 'backupMergeFile');
      b.setAttribute('data-arg', '[]');
      b.textContent = T('دمج من ملف (من غير مسح)');
      imp.parentNode.insertBefore(b, imp.nextSibling);
    }
    if (!host.querySelector('#bkLocalNote')) {
      var note = document.createElement('div');
      note.id = 'bkLocalNote';
      note.className = 'hint';
      note.style.cssText = 'margin:10px 0 2px;line-height:1.9';
      note.textContent = T('الملف بيتحفظ على جهازك بس — مفيش سيرفر ومفيش حساب، ومحدش بيوصله غيرك. احتفظ بيه في مكان آمن (درايف/كمبيوتر).');
      host.appendChild(note);
    }
  }
  /* «١٠٠٠٠ كيلوبايت» تتقري أحسن كـ«١٠ ميجا» */
  function fixSize(host) {
    var nodes = host.querySelectorAll('b');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i], txt = el.textContent || '';
      var m = txt.match(/([\u0660-\u0669\d]+)\s*كيلوبايت/);
      if (!m) continue;
      var raw = m[1].replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); });
      var kb = parseInt(raw, 10);
      if (kb >= 1024) {
        var mb = Math.round(kb / 1024);
        el.textContent = txt.replace(m[0], an(mb) + ' ' + T('ميجا'));
      }
    }
  }
  function watch() {
    var host = document.getElementById('bk-card');
    if (!host) return;
    decorate();
    if (host.dataset.bkWatched) return;
    host.dataset.bkWatched = '1';
    try {
      var mo = new MutationObserver(function () { decorate(); });
      mo.observe(host, { childList: true });
    } catch (e) {}
  }
  setInterval(watch, 900);
  document.addEventListener('DOMContentLoaded', function () { setTimeout(watch, 500); });
  setTimeout(watch, 800);
})();
