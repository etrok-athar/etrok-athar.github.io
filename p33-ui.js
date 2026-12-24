/* Khaled Yousry — مكوّنات الواجهة المشتركة وحالة الواجهة المؤقتة.
   الهدف: كل شاشة تبني كروتها وأزرارها من نفس المكان، والحالة المؤقتة
   (الشاشة الحالية، مكان التمرير، الفلاتر) تبقى بعيد عن بيانات المستخدم. */
(function () {
  'use strict';
  var A = App._;

  /* ---------- حالة الواجهة: مؤقتة، مش بتتحفظ مع بيانات المستخدم ---------- */
  var UI = {
    screen: 'home',
    scroll: {},          /* شاشة -> مكان التمرير */
    filter: {},          /* شاشة -> فلتر/بحث حالي */
    busy: {}             /* معرّف زر -> شغال؟ */
  };
  App.UIS = UI;

  /* ---------- مكوّنات ---------- */
  function esc(v) { return A.esc(v == null ? '' : String(v)); }

  function card(inner, opts) {
    var o = opts || {};
    var style = o.style ? ' style="' + o.style + '"' : '';
    var attr = o.id ? ' id="' + esc(o.id) + '"' : '';
    var head = o.title ? '<div class="card-h"' + (o.extra ? '' : ' style="margin-bottom:2px"') + '><h3>' + esc(o.title) + '</h3>' +
      (o.extra || '') + '</div>' : '';
    return '<div class="card"' + attr + style + '>' + head + inner + '</div>';
  }

  function row(label, value, opts) {
    var o = opts || {};
    /* الإجراء بيتكتب كفعل (act + args) مش كنص كود */
    var onclick = o.act ? ' data-act="' + esc(o.act) + '" data-arg="' +
      (o.args ? JSON.stringify(o.args).replace(/"/g, '&quot;') : '[]') + '"' : '';
    return '<div class="srow"' + onclick + '><span>' + esc(label) + '</span>' +
      (o.html != null ? o.html : '<b style="font-size:12.5px;color:var(--teal)">' + esc(value == null ? '' : value) + '</b>') + '</div>';
  }

  function btn(label, act, opts) {
    var o = opts || {};
    var cls = o.ghost ? 'btn-line' : 'btn-teal';
    var args = o.args ? JSON.stringify(o.args).replace(/"/g, '&quot;') : '[]';
    return '<button class="' + cls + '"' + (o.style ? ' style="' + o.style + '"' : '') +
      ' data-act="' + esc(act) + '" data-arg="' + args + '">' + esc(label) + '</button>';
  }

  /* حالة فارغة: عنوان + شرح + إجراء واضح (اختياري) */
  function empty(title, sub, actionLabel, action) {
    return A.emptyAct(title, sub || '', actionLabel || '', action || '');
  }

  /* شغل ثقيل: الزر بيتقفل لحد ما يخلص */
  function busy(id, fn) { return A.busyRun(id, fn); }

  App.ui = { card: card, row: row, btn: btn, empty: empty, busy: busy, esc: esc };
})();
