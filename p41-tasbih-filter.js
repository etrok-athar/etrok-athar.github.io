/* Khaled Yousry — المسبحة: فلتر للأذكار (بحث + جاهزة/خاصة).
   الفلتر بيخفي الشرائح اللي مش مطابقة من غير ما يغيّر ترتيب الأرقام، فالاختيار
   بيفضل مربوط بنفس الذكر. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function T(x) { return A.t(x); }
  var q = '', kind = 'all';

  function apply() {
    var host = document.getElementById('s-tasbih');
    if (!host) return;
    var chips = host.querySelectorAll('.msb-chips .chip');
    var needle = q.trim();
    for (var i = 0; i < chips.length; i++) {
      var el = chips[i];
      if (el.getAttribute('data-act') !== 'msbPick') { el.style.display = ''; continue; }
      var idx = -1;
      try { idx = JSON.parse(el.getAttribute('data-arg'))[0]; } catch (e) {}
      var isCustom = el.getAttribute('data-preset') !== '1';
      var text = (el.textContent || '').trim();
      var okKind = kind === 'all' || (kind === 'custom' ? isCustom : !isCustom);
      var okText = !needle || text.indexOf(needle) >= 0;
      el.style.display = (okKind && okText) ? '' : 'none';
    }
    var empty = host.querySelector('#msbFilterEmpty');
    if (empty) {
      var vis = 0;
      for (var k = 0; k < chips.length; k++) {
        if (chips[k].getAttribute('data-act') === 'msbPick' && chips[k].style.display !== 'none') vis++;
      }
      empty.style.display = vis ? 'none' : '';
    }
  }

  var prev = App.screens.tasbih;
  App.screens.tasbih = function () {
    if (prev) prev.apply(null, arguments);
    try { mount(); } catch (e) {}
  };

  function mount() {
    var host = document.getElementById('s-tasbih');
    if (!host) return;
    var chips = host.querySelector('.msb-chips');
    if (!chips || document.getElementById('msbFilter')) { apply(); return; }

    var box = document.createElement('div');
    box.id = 'msbFilter';
    box.className = 'card';
    box.style.cssText = 'padding:12px 14px;margin-top:10px';
    box.innerHTML = '<div class="card-h" style="margin:0 0 8px"><h3 style="font-size:14px">' + T('فلتر الأذكار') + '</h3></div>' +
      '<input class="search" id="msbQ" type="text" placeholder="' + T('ابحث في الأذكار…') + '" value="' + A.esc(q) + '">' +
      '<div class="chips msb-chips" style="margin:8px 0 0">' +
        [['all', T('الكل')], ['preset', T('الجاهزة')], ['custom', T('الخاصة')]].map(function (x) {
          return '<button class="chip' + (kind === x[0] ? ' on' : '') + '" data-act="msbFilterKind" data-arg="' + App._.esc(JSON.stringify([x[0]])) + '">' + x[1] + '</button>';
        }).join('') +
      '</div>' +
      '<div class="muted" id="msbFilterEmpty" style="display:none;font-size:12px;margin-top:6px">' + T('مفيش ذكر مطابق للفلتر.') + '</div>';
    chips.parentNode.insertBefore(box, chips);

    var input = box.querySelector('#msbQ');
    if (input) input.addEventListener('input', function () { q = input.value; apply(); });
    apply();
  }

  App.action('msbFilterKind', function (arg) {
    kind = String(App._.arg1(arg) || 'all');
    var host = document.getElementById('s-tasbih');
    if (host) {
      var btns = host.querySelectorAll('#msbFilter [data-act="msbFilterKind"]');
      for (var i = 0; i < btns.length; i++) {
        var v = '';
        try { v = JSON.parse(btns[i].getAttribute('data-arg'))[0]; } catch (e) {}
        btns[i].classList.toggle('on', v === kind);
      }
    }
    apply();
  });
})();
