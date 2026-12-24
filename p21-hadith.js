/* Khaled Yousry — «حديث اليوم» في الرئيسية، بنفس فكرة «آية اليوم»
   النصوص والأرقام بتوصل من ملف بيانات محقّق (data/hadith.js)، ومفيش أي نص
   أو شرح من عندنا. لو الملف فاضي، الكارت مش بيظهر خالص. */
(function () {
  'use strict';
  var A = App._;

  function list() {
    var L = window.HADITHS;
    return Array.isArray(L) ? L : [];
  }
  /* رقم اليوم المحلي: ثابت طول اليوم، وبيزيد واحد بعد منتصف الليل المحلي */
  function dayNumber(d) {
    d = d || new Date();
    var mid = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((mid - new Date(1970, 0, 1)) / 86400000);
  }
  function idxFor(L, d) {
    if (!L.length) return -1;
    var k = dayNumber(d) % L.length;
    return k < 0 ? k + L.length : k;
  }
  /* المرجع كامل: المجموعة + الرقم + لاحقة الرواية لو موجودة (٤٤a) */
  function refOf(h) {
    var n = (h.n === 0 || h.n) ? A.arNum(String(h.n)) : '';
    var s = h.s ? String(h.s) : '';
    var coll = h.c ? A.t(h.c) : '';   /* اسم المجموعة بيترجم من ملف i18n-hadith-meta */
    return coll + (n ? ' · ' + n + s : s ? ' · ' + s : '');
  }

  App.hadithToday = function (d) {
    var L = list(), i = idxFor(L, d);
    return i < 0 ? null : L[i];
  };

  App.hadithCard = function () {
    var h = App.hadithToday();
    if (!h || !h.t) return '';
    return '<div class="card">' +
      '<div class="card-h" style="margin-bottom:6px"><h3 style="font-size:15px">حديث اليوم</h3>' +
      '<span style="display:flex;align-items:center;gap:8px"><span class="pill p-tag">' + A.esc(refOf(h)) + '</span>' +
      '<button class="mini-ic" aria-label="' + A.esc(A.t('مشاركة كصورة')) + '" onclick="App.shareCard({text:' + JSON.stringify(h.t) + ',sub:' + JSON.stringify(refOf(h)) + '})">' + A.IC.share + '</button></span></div>' +
      '<div class="daily-hadith-text" lang="ar">' + A.esc(h.t) + '</div>' +
      (h.b ? '<div class="muted" style="font-size:11.5px;text-align:center;margin-top:8px">' + A.esc(h.b) + '</div>' : '') +
      '</div>';
  };
})();
