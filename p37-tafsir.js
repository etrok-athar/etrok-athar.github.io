/* Khaled Yousry — التفسير الموسّع: ابن كثير والوسيط والسعدي من Quran.com API.
   النص بييجي HTML، فبنشيل الوسوم، وبنكاش النتيجة عشان الآية المتكررة
   ما تتحمّلش مرتين، والقارئ يفتحها أوفلاين بعد أول مرة. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  var API = 'https://api.quran.com/api/v4/tafsirs/';
  var SOURCES = [
    { id: 14, name: 'ابن كثير' },
    { id: 93, name: 'الوسيط' },
    { id: 91, name: 'السعدي' }
  ];
  var MEM = {};                 /* id:s:a -> نص */
  var STORE = 'tafsir:';

  function key(id, s, a) { return id + ':' + (s + 1) + ':' + (a + 1); }
  function lsGet(k) { try { return localStorage.getItem(STORE + k); } catch (e) { return null; } }
  function lsSet(k, v) {
    try {
      if (v && v.length < 60000) localStorage.setItem(STORE + k, v);
    } catch (e) {}
  }
  /* HTML → نص: بنحوّل <br> و</p> لأسطر، ونشيل الباقي */
  function toText(html) {
    return String(html || '')
      .replace(/<\s*(br|\/p|\/div|\/li)\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  App.tafsirFetch = function (id, s, a) {
    var k = key(id, s, a);
    if (MEM[k]) return Promise.resolve(MEM[k]);
    var cached = lsGet(k);
    if (cached) { MEM[k] = cached; return Promise.resolve(cached); }
    var url = API + id + '/by_ayah/' + (s + 1) + ':' + (a + 1);
    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        var txt = toText(((j.tafsir || {}).text) || '');
        if (!txt) throw new Error('empty');
        MEM[k] = txt; lsSet(k, txt);
        return txt;
      });
  };

  App.tafsirSheet = function (s, a, id) {
    var cur = id || 14;
    var body = '<div class="chips" style="margin:6px 0 10px">' + SOURCES.map(function (x) {
      return '<button class="chip' + (x.id === cur ? ' on' : '') + '" data-act="tafsirPick" data-arg="[' + s + ',' + a + ',' + x.id + ']">' + x.name + '</button>';
    }).join('') + '</div>' +
      '<div id="tafsirBody" class="tafsir-body"><div class="muted">' + A.t('جارٍ تحميل التفسير…') + '</div></div>' +
      '<div class="hint" style="margin-top:8px">' + A.tf('المصدر: Quran.com — {x}', { x: A.t(SOURCES.filter(function (x) { return x.id === cur; })[0].name) }) + '</div>';
    A.openSheet('<h3>' + A.esc((window.QURAN && window.QURAN.s && window.QURAN.s[s]) ? A.normName(window.QURAN.s[s][0]) : A.tf('سورة {n}', { n: A.arNum(s + 1) })) + ' · ' + A.tf('آية {n}', { n: A.arNum(a + 1) }) + '</h3>' + body,
      function () { App.tafsirSheet(s, a, cur); });
    paint(s, a, cur);
  };

  function paint(s, a, id) {
    var host = document.getElementById('tafsirBody');
    if (!host) return;
    host.innerHTML = '<div class="muted">' + A.t('جارٍ تحميل التفسير…') + '</div>';
    App.tafsirFetch(id, s, a).then(function (txt) {
      var h = document.getElementById('tafsirBody');
      if (!h) return;
      h.textContent = txt;
    }).catch(function () {
      var h = document.getElementById('tafsirBody');
      if (!h) return;
      h.innerHTML = '<div class="muted">' + A.esc(A.errText(navigator.onLine === false ? 'net' : 'unknown')) + '</div>';
    });
  }

  /* النسخة اللي جوه شيت الآية: نفس المحتوى بس من غير شيت جديد */
  App.tafsirInlineHTML = function (s, a, id) {
    var cur = id || 14;
    var one = SOURCES.filter(function (x) { return x.id === cur; })[0] || SOURCES[0];
    return '<div class="chips" style="margin:6px 0 10px">' + SOURCES.map(function (x) {
      return '<button class="chip' + (x.id === cur ? ' on' : '') + '" data-act="tafsirPick" data-arg="[' + s + ',' + a + ',' + x.id + ']">' + x.name + '</button>';
    }).join('') + '</div>' +
      '<div id="tafsirBody" class="tafsir-body"><div class="muted">' + A.t('جارٍ تحميل التفسير…') + '</div></div>' +
      '<div class="hint" style="margin-top:8px">' + A.tf('المصدر: Quran.com — {x}', { x: A.t(one.name) }) + '</div>';
  };
  App.tafsirPaint = paint;

  App.action('tafsirPick', function (arg) {
    var p = JSON.parse(arg || '[]');
    var s = (+p[0]) | 0, a = (+p[1]) | 0, id = (+p[2]) || 14;
    var st = A.state();
    if (!st.settings) st.settings = {};
    st.settings.tafsirSrc = id;
    st.settings.tafsirOpen = true;
    try { A.save(); } catch (e) {}
    if (App.ayahSheet) {
      App.ayahSheet((s + 1) + ':' + (a + 1));
      paint(s, a, id);
    } else {
      App.tafsirSheet(s, a, id);
    }
  });
})();
