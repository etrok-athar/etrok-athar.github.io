/* Khaled Yousry — أسماء الله الحسنى: ٩٩ اسمًا، والضغط على الاسم يفتح شرحه.
   الشروح بتيجي من window.ASMA_MEANINGS (ملف تاسك التطبيق) لو موجود؛
   ولو لسه ما وصلش، الاسم بيتعرض لوحده من غير شرح. */
(function () {
  'use strict';
  var A = App._;

  function meanings() { return window.ASMA_MEANINGS || {}; }
  function meaningOf(name) {
    var m = meanings()[name];
    if (!m) return '';
    var L = A.lang();
    return m[L] || m.en || m.ar || '';
  }

  App.asmaOpen = function (i) {
    var it = (window.ASMA || [])[i];
    if (!it) return;
    var m = meaningOf(it.a);
    A.openSheet('<h3 style="text-align:center;font-size:26px;margin:6px 0 2px">' + A.esc(it.a) + '</h3>' +
      '<div class="muted" style="text-align:center;font-size:12px;margin-bottom:10px">' + A.arNum(it.n) + ' / ٩٩</div>' +
      (m ? '<div style="font-size:14.5px;line-height:2;text-align:center">' + A.esc(m) + '</div>'
         : '<div class="hint" style="text-align:center">' + A.esc(A.t('الشرح لسه ما وصلش — الاسم بس دلوقتي.')) + '</div>') +
      '<button class="go ghost" style="margin-top:12px" data-act="closeSheet" data-arg="[]">' + A.esc(A.t('إغلاق')) + '</button>');
  };

  App.screens.asma = function () {
    var list = window.ASMA || [];
    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(list.length) + ' ' + A.esc(A.t('اسمًا')) + '</div>' +
      '<h1>' + A.esc(A.t('أسماء الله الحسنى')) + '</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>';
    if (!list.length) {
      h += App.ui.card(App.ui.empty('مفيش أسماء محمّلة.', '', 'الرئيسية', "App.go('home')"));
    } else {
      h += '<div class="asma-grid">';
      for (var i = 0; i < list.length; i++) {
        h += '<button class="asma-cell" data-act="asmaOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
          '<span class="asma-n">' + A.esc(list[i].a) + '</span>' +
          '<span class="asma-i">' + A.arNum(list[i].n) + '</span></button>';
      }
      h += '</div>';
    }
    h += '<div style="height:14px"></div>';
    document.getElementById('s-asma').innerHTML = h;
  };

  /* ---------- تخصيص الرئيسية ---------- */
  App.homeCustomize = function () {
    var st = A.state();
    if (!st.home) st.home = { hidden: [], order: [] };
    var defs = App.homeTileDefs ? App.homeTileDefs() : [];
    function row(d, i) {
      var hid = (st.home.hidden || []).indexOf(d.k) >= 0;
      return '<div class="hc-row"><span class="hc-n">' + A.esc(d.label) + '</span>' +
        '<span class="hc-btns">' +
        '<button class="mini-ic" data-act="homeMove" data-arg="' + App._.esc(JSON.stringify([i,-1])) + '" aria-label="' + A.esc(A.t('أعلى')) + '">↑</button>' +
        '<button class="mini-ic" data-act="homeMove" data-arg="' + App._.esc(JSON.stringify([i,1])) + '" aria-label="' + A.esc(A.t('أسفل')) + '">↓</button>' +
        '<button class="mini-ic tgl' + (hid ? ' off' : '') + '" data-act="homeToggle" data-arg="[&quot;' + d.k + '&quot;]" aria-label="' + A.esc(A.t('إظهار أو إخفاء')) + '">' + (hid ? '◻' : '✓') + '</button>' +
        '</span></div>';
    }
    A.openSheet('<h3>' + A.esc(A.t('تخصيص الرئيسية')) + '</h3>' +
      '<div class="hint" style="margin:0 0 10px">' + A.esc(A.t('رتّب المربعات أو اخفِ اللي مش محتاجه.')) + '</div>' +
      defs.map(row).join('') +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">' + A.esc(A.t('تم')) + '</button>');
  };

  App.homeToggle = function (k) {
    var st = A.state();
    if (!st.home) st.home = { hidden: [], order: [] };
    if (!st.home.hidden) st.home.hidden = [];
    var i = st.home.hidden.indexOf(k);
    if (i >= 0) st.home.hidden.splice(i, 1); else st.home.hidden.push(k);
    A.save();
    App.homeCustomize();
    A.render();
  };

  App.homeMove = function (i, dir) {
    var st = A.state();
    var defs = App.homeTileDefs ? App.homeTileDefs() : [];
    if (!st.home.order || !st.home.order.length) st.home.order = defs.map(function (d) { return d.k; });
    var o = st.home.order.slice();
    var j = i + dir;
    if (j < 0 || j >= o.length) return;
    var t = o[i]; o[i] = o[j]; o[j] = t;
    st.home.order = o;
    A.save();
    App.homeCustomize();
    A.render();
  };
})();
