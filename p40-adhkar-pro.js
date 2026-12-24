/* Khaled Yousry — الأذكار: مفضلة ومجموعات.
   المفضلة مفتاحها «التصنيف:الرقم» (زي morning:3) عشان تفضل صح لو النص اتعدّل،
   والمجموعات قوائم بأسماء من عند المستخدم بتجمع أذكار من أي تصنيف. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var CATNAME = { morning: 'الصباح', evening: 'المساء', night: 'النوم', after: 'بعد الصلاة' };

  function favs() {
    var s = S();
    if (!s.adhkarFav) s.adhkarFav = [];
    return s.adhkarFav;
  }
  function groups() {
    var s = S();
    if (!s.adhkarGroups) s.adhkarGroups = [];
    return s.adhkarGroups;
  }
  function keyOf(c, i) { return c + ':' + i; }
  function itemAt(key) {
    var p = String(key).split(':'), c = p[0], i = +p[1];
    var list = (window.ADHKAR && window.ADHKAR[c]) || [];
    var it = list[i];
    return it ? { c: c, i: i, it: it } : null;
  }
  function current() {
    /* التصنيف والرقم الحاليين من الشاشة نفسها: الزرار اللي في الكارت بيحملهم */
    var el = document.querySelector('#s-adhkar .dhikr-card');
    if (!el) return null;
    var k = el.getAttribute('data-dhk');
    if (!k) return null;
    return itemAt(k);
  }

  function label(it) {
    var raw = String((it.it && it.it.x) || '');
    /* في لغة غير العربية بنستخدم نفس ترجمة الذكر اللي الكارت بيستخدمها */
    try {
      if (!A.isRtl() && A.dhikrI18n) {
        var tr = A.dhikrI18n(it.c, it.i);
        if (tr && tr.x) raw = tr.x;
      }
    } catch (e) {}
    var t = raw.replace(/\s+/g, ' ').trim();
    return t.length > 46 ? t.slice(0, 46) + '…' : t;
  }

  function openKey(key) {
    var p = String(key).split(':');
    if (!CATNAME[p[0]]) return;
    App.adhkarCat(p[0]);
    App.adhkarOpen(+p[1]);
  }

  /* ---------- الشاشة ---------- */
  var prev = App.screens.adhkar;
  App.screens.adhkar = function () {
    if (prev) prev.apply(null, arguments);
    try { mount(); } catch (e) {}
  };

  function mount() {
    var host = document.getElementById('s-adhkar');
    if (!host) return;
    var card = host.querySelector('.dhikr-card');
    if (!card) return;
    var old = document.getElementById('adhPro');
    if (old) old.remove();

    /* علامة المفضلة على الذكر الحالي */
    var top = card.querySelector('.dhikr-top');
    var key = card.getAttribute('data-dhk') || '';
    if (top && key && !top.querySelector('.adh-star')) {
      var on = favs().indexOf(key) >= 0;
      var b = document.createElement('button');
      b.className = 'mini-ic adh-star' + (on ? ' on' : '');
      b.setAttribute('data-act', 'adhFav');
      b.setAttribute('data-arg', '[]');
      b.setAttribute('aria-label', T('مفضلة'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.style.cssText = on ? 'color:var(--teal)' : '';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.7l5.8-.8z"/></svg>';
      var share = top.querySelector('[data-act="shareNodeText"]');
      if (share && share.parentNode) share.parentNode.insertBefore(b, share);
      else top.appendChild(b);
    }

    var f = favs(), g = groups();
    var box = document.createElement('div');
    box.id = 'adhPro';

    var h = '';
    /* المفضلة */
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('المفضلة') + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(f.length) + '</span></div>';
    if (!f.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اضغط النجمة على أي ذكر عشان تحفظه هنا.') + '</div>';
    } else {
      for (var i = 0; i < f.length; i++) {
        var it = itemAt(f[i]);
        if (!it) continue;
        h += '<div class="srow" style="gap:8px;align-items:flex-start">' +
          '<span style="flex:1;cursor:pointer;font-size:13px;line-height:1.8" data-act="adhOpenKey" data-arg="' + App._.esc(JSON.stringify([f[i]])) + '">' +
            esc(label(it)) + '<div class="muted" style="font-size:11px">' + T(CATNAME[it.c]) + '</div></span>' +
          '<button class="btn-line mini" data-act="adhFavKey" data-arg="' + App._.esc(JSON.stringify([f[i]])) + '">' + T('شيل') + '</button></div>';
      }
    }
    h += '</div>';

    /* المجموعات */
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('المجموعات') + '</h3>' +
      '<button class="pill p-low" data-act="adhGroupNew">' + T('+ مجموعة') + '</button></div>';
    if (!g.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اعمل مجموعة باسم من عندك (مثال: أذكار السفر) وضيف فيها أذكار من أي تصنيف.') + '</div>';
    } else {
      for (var k = 0; k < g.length; k++) {
        var gr = g[k];
        h += '<div class="srow" style="gap:8px">' +
          '<span style="flex:1;cursor:pointer;font-weight:700;font-size:13.5px" data-act="adhGroupOpen" data-arg="' + App._.esc(JSON.stringify([gr.id])) + '">' +
            esc(gr.name) + ' <span class="muted" style="font-weight:600;font-size:11.5px">· ' + A.arNum(gr.keys.length) + '</span></span>' +
          '<button class="btn-line mini" data-act="adhGroupAdd" data-arg="' + App._.esc(JSON.stringify([gr.id])) + '">' + T('+ الذكر') + '</button>' +
          '<button class="btn-line mini" data-act="adhGroupDel" data-arg="' + App._.esc(JSON.stringify([gr.id])) + '">' + T('حذف') + '</button></div>';
      }
    }
    h += '</div><div style="height:12px"></div>';
    box.innerHTML = h;
    host.appendChild(box);
  }

  /* ---------- الأفعال ---------- */
  App.action('adhFav', function () {
    var it = current();
    if (!it) { A.toast(T('افتح ذكرًا أول')); return; }
    var key = keyOf(it.c, it.i), f = favs(), at = f.indexOf(key);
    if (at >= 0) { f.splice(at, 1); A.toast(T('شيلت من المفضلة')); }
    else { f.push(key); A.toast(T('اتحفظ في المفضلة')); }
    A.save(); A.render();
  });
  App.action('adhFavKey', function (arg) {
    var key = String(App._.arg1(arg) || '');
    var f = favs(), at = f.indexOf(key);
    if (at >= 0) { f.splice(at, 1); A.save(); A.render(); A.toast(T('شيلت من المفضلة')); }
  });
  App.action('adhOpenKey', function (arg) {
    var key = String(App._.arg1(arg) || '');
    openKey(key);
  });

  App.action('adhGroupNew', function () {
    A.openSheet('<h3>' + T('مجموعة جديدة') + '</h3>' +
      '<label class="ob-lbl">' + T('اسم المجموعة') + '</label>' +
      '<input class="ob-in" id="agN" type="text" placeholder="' + T('مثال: أذكار السفر') + '">' +
      '<button class="go" style="margin-top:12px" data-act="adhGroupCreate">' + T('حفظ') + '</button>');
  });
  App.action('adhGroupCreate', function () {
    var n = (document.getElementById('agN').value || '').trim();
    if (!n) { A.toast(T('اكتب اسم للمجموعة')); return; }
    groups().push({ id: 'g' + Date.now(), name: n, keys: [] });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتعملت المجموعة'));
  });
  App.action('adhGroupAdd', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    var it = current();
    if (!it) { A.toast(T('افتح ذكرًا أول')); return; }
    var key = keyOf(it.c, it.i);
    if (g.keys.indexOf(key) >= 0) { A.toast(T('الذكر موجود في المجموعة')); return; }
    g.keys.push(key);
    A.save(); A.render(); A.toast(TF('اتضاف إلى {n}', { n: g.name }));
  });
  App.action('adhGroupDel', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    A.openSheet('<h3>' + T('حذف المجموعة') + '</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.9">' + TF('هتشيل «{n}» بكل أذكارها.', { n: esc(g.name) }) + '</div>' +
      '<button class="go" style="margin-top:12px;background:#C4574A" data-act="adhGroupDelYes" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('حذف') + '</button>');
  });
  App.action('adhGroupDelYes', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = S();
    s.adhkarGroups = groups().filter(function (x) { return x.id !== id; });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتشالت المجموعة'));
  });
  App.action('adhGroupOpen', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    var rows = '';
    for (var i = 0; i < g.keys.length; i++) {
      var it = itemAt(g.keys[i]);
      if (!it) continue;
      rows += '<div class="srow" style="gap:8px;align-items:flex-start">' +
        '<span style="flex:1;cursor:pointer;font-size:13px;line-height:1.8" data-act="adhOpenKey" data-arg="' + App._.esc(JSON.stringify([g.keys[i]])) + '">' +
          esc(label(it)) + '<div class="muted" style="font-size:11px">' + T(CATNAME[it.c]) + '</div></span>' +
        '<button class="btn-line mini" data-act="adhGroupRm" data-arg="' + App._.esc(JSON.stringify([g.id, g.keys[i]])) + '">' + T('شيل') + '</button></div>';
    }
    if (!rows) rows = '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('المجموعة فاضية. افتح ذكر واضغط «+ الذكر» جنب اسم المجموعة.') + '</div>';
    A.openSheet('<h3>' + esc(g.name) + '</h3>' + rows +
      '<button class="go ghost" style="margin-top:12px" data-act="closeSheet">' + T('تمام') + '</button>');
  });
  App.action('adhGroupRm', function (arg) {
    var a = JSON.parse(arg || '[]');
    var id = String(a[0]), key = String(a[1]);
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    g.keys = g.keys.filter(function (x) { return x !== key; });
    A.save(); A.closeSheet(); A.render();
  });
})();
