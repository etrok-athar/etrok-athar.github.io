/* Khaled Yousry — بحث شامل من الرئيسية: مهام، ملاحظات، كتب، أذكار، أدعية، سيرة، أحاديث.
   النتيجة واحدة مرتبة بالصلة، والضغط عليها بيفتح مكانها. */
(function () {
  'use strict';
  var A = App._;
  var cache = null;

  /* تطبيع عربي: نشيل التشكيل والتطويل ونوحّد الألف والياء والتاء المربوطة */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .trim();
  }

  function build() {
    var st = A.state(), out = [];
    var T = A.t;
    (st.tasks || []).forEach(function (x) {
      out.push({ type: T('مهمة'), t: x.t || '', body: x.note || '', q: norm(x.t + ' ' + (x.note || '')),
        go: function () { App.go('tasks'); } });
    });
    (st.notes || []).forEach(function (x) {
      out.push({ type: T('ملاحظة'), t: x.t || '', body: x.body || '', q: norm((x.t || '') + ' ' + (x.body || '')),
        go: function () { App.go('notes'); } });
    });
    var jn = st.journal || {};
    Object.keys(jn).forEach(function (k) {
      var e = jn[k] || {}, txt = String(e.text || '').trim();
      if (!txt) return;
      var lbl = k;
      try { lbl = A.dateLabel(new Date(k + 'T12:00:00')); } catch (e2) {}
      out.push({ type: T('يومية'), t: lbl, body: txt, q: norm(k + ' ' + lbl + ' ' + txt),
        go: function () { App.go('journal'); try { App.journalGo(k); } catch (e3) {} } });
    });
    (st.books || []).forEach(function (x) {
      out.push({ type: T('كتاب'), t: x.t || x.title || '', body: x.a || x.author || '', q: norm((x.t || '') + ' ' + (x.a || '')),
        go: function () { App.go('library'); } });
    });
    (window.DUAS || []).forEach(function (x) {
      out.push({ type: T('دعاء'), t: x.t || '', body: x.r || '', q: norm((x.t || '') + ' ' + (x.r || '')),
        go: function () { App.go('duas'); } });
    });
    var adh = window.ADHKAR || {};
    var catName = { morning: T('أذكار الصباح'), evening: T('أذكار المساء'), sleep: T('أذكار النوم'), after: T('أذكار بعد الصلاة') };
    Object.keys(adh).forEach(function (c) {
      (adh[c] || []).forEach(function (it, i) {
        var body = String(it.x || '');
        out.push({ type: catName[c] || T('ذكر'), t: body.slice(0, 90), body: String(it.v || ''), q: norm(body + ' ' + (it.v || '')),
          go: function () { App.go('adhkar'); try { App.adhkarCat(c); App.adhkarOpen(i); } catch (e) {} } });
      });
    });
    (window.SEERAH || []).forEach(function (ch, ci) {
      out.push({ type: T('السيرة'), t: ch.t || '', body: ch.sum || '', q: norm((ch.t || '') + ' ' + (ch.sum || '')),
        go: function () { App.go('seerah'); try { App.seerahOpen(ci); } catch (e) {} } });
      (ch.p || []).forEach(function (p, pi) {
        out.push({ type: T('السيرة'), t: String(p).slice(0, 90), body: ch.t || '', q: norm(p),
          go: function () { App.go('seerah'); try { App.seerahOpen(ci); } catch (e) {} } });
      });
    });
    (window.HADITHS || []).forEach(function (h) {
      out.push({ type: T('حديث'), t: String(h.t || '').slice(0, 90), body: (h.c || '') + (h.n ? ' · ' + h.n : ''),
        q: norm((h.t || '') + ' ' + (h.b || '')),
        go: function () {
          A.openSheet('<h3>' + A.esc(T('حديث اليوم')) + '</h3><div class="dhikr-txt" dir="rtl" style="text-align:right">' + A.esc(h.t) + '</div>' +
            '<div class="muted" style="margin-top:8px">' + A.esc(A.t(h.c || '')) + (h.n ? ' · ' + h.n : '') + '</div>');
        } });
    });
    return out;
  }

  function index() { if (!cache) cache = build(); return cache; }
  App.searchReset = function () { cache = null; };

  function score(item, q) {
    if (!q) return 0;
    var t = norm(item.t), b = norm(item.body), s = 0;
    if (t === q) s = 100;
    else if (t.indexOf(q) === 0) s = 80;
    else if (t.indexOf(q) > -1) s = 60;
    else if (b.indexOf(q) > -1) s = 30;
    else {
      var words = q.split(' ').filter(Boolean), hit = 0;
      for (var i = 0; i < words.length; i++) if (words[i].length > 1 && item.q.indexOf(words[i]) > -1) hit++;
      if (hit === words.length && words.length) s = 10 + hit;
    }
    return s;
  }

  App.searchRun = function (raw) {
    var q = norm(raw), box = document.getElementById('srchRes');
    if (!box) return;
    if (q.length < 2) { box.innerHTML = '<div class="empty">' + A.esc(A.t('اكتب حرفين على الأقل للبحث')) + '</div>'; return; }
    var res = [];
    index().forEach(function (it) { var s = score(it, q); if (s) res.push([s, it]); });
    res.sort(function (a, b) { return b[0] - a[0]; });
    res = res.slice(0, 40);
    if (!res.length) { box.innerHTML = '<div class="empty">' + A.esc(A.t('مفيش نتيجة للبحث ده')) + '</div>'; return; }
    var h = '<div class="muted" style="margin:2px 0 8px">' + A.arNum(res.length) + ' ' + A.esc(A.t('نتيجة')) + '</div>';
    /* الاتجاه: نتيجة عربية تفضل من اليمين، واللاتينية من الشمال */

    App.searchHits = res.map(function (r) { return r[1]; });
    for (var i = 0; i < res.length; i++) {
      var it = res[i][1];
      h += '<div class="task" style="cursor:pointer" data-act="searchGo" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
        '<div class="txt"><span class="pill p-low" style="margin-left:6px">' + A.esc(it.type) + '</span>' +
        '<span style="font-size:13.5px">' + A.esc(String(it.t || '').slice(0, 80)) + '</span>' +
        (it.body ? '<div class="muted" style="font-size:11.5px">' + A.esc(String(it.body).slice(0, 70)) + '</div>' : '') +
        '</div></div>';
    }
    box.innerHTML = h;
  };

  App.searchGo = function (i) {
    var it = (App.searchHits || [])[i];
    if (!it) return;
    A.closeSheet();
    setTimeout(function () { try { it.go(); } catch (e) {} }, 120);
  };

  App.searchOpen = function () {
    cache = null;
    A.openSheet('<div class="srch"><input id="srchQ" type="search" autocomplete="off" placeholder="' +
      A.esc(A.t('ابحث في كل حاجة…')) + '" oninput="App.searchRun(this.value)">' +
      '<div id="srchRes" style="margin-top:10px"><div class="empty">' + A.esc(A.t('اكتب حرفين على الأقل للبحث')) + '</div></div></div>');
    setTimeout(function () { var i = document.getElementById('srchQ'); if (i) i.focus(); }, 80);
  };
})();
