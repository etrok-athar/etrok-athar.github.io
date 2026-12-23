/* Khaled Yousry — شاشة «السيرة النبوية»: قائمة فصول + قراءة الفصل.
   المحتوى كله من data/seerah.js (مواد محقّقة)، ومفيش نص من عندنا:
   الفقرات والآيات والمراجع بتتعرض زي ما هي، والآية الجزئية بتظهر بملاحظتها. */
(function () {
  'use strict';
  var A = App._;

  function list() {
    var L = window.SEERAH;
    return Array.isArray(L) ? L : [];
  }
  /* المدى الزمني بيتعرض بكلمة «إلى» بدل الشرطة، لأن الشرطة بين رقمين
     بتتقلب في اتجاه العربية فتطلع «٦هـ-٥» بدل «٥–٦هـ» */
  function dash(t) {
    return String(t || '').replace(/\s*[–—-]\s*/g, ' إلى ');
  }
  function periodOf(c) {
    if (!c.from && !c.to) return c.plabel || '';
    if (!c.to || c.to === c.from) return dash(c.from || c.plabel || '');
    return 'من ' + dash(c.from) + ' إلى ' + dash(c.to);
  }

  App.screens.seerah = function () {
    var L = list(), body = '';
    for (var i = 0; i < L.length; i++) {
      var c = L[i], vn = (c.v || []).length;
      body += '<div class="card" style="padding:14px 16px;cursor:pointer" onclick="App.seerahOpen(' + i + ')">' +
        '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15.5px">' + A.esc(c.t || '') + '</h3>' +
        (vn ? '<span class="pill p-tag">' + A.arNum(vn) + ' آية</span>' : '') + '</div>' +
        '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-bottom:5px">' +
          A.esc(dash(c.era)) + '</div>' +
        (c.sum ? '<div class="muted" style="font-size:13px;line-height:1.85">' +
          A.esc(String(c.sum).slice(0, 120)) + (String(c.sum).length > 120 ? '…' : '') + '</div>' : '') +
        '</div>';
    }
    if (!body) {
      body = '<div class="card"><div class="empty">مفيش فصول متاحة لسه.<br>' +
        'المحتوى هيتضاف بعد مراجعة المصادر.</div></div>';
    }

    document.getElementById('s-seerah').innerHTML =
      '<div class="hdr"><div><div class="sub">' +
        (L.length ? A.arNum(L.length) + ' فصل' : 'قسم جديد') + '</div><h1>السيرة النبوية</h1></div>' +
      '<div class="round-btn">' + (A.IC.icSeerah || '') + '</div></div>' +
      body + '<div style="height:14px"></div>';
  };

  App.seerahOpen = function (i) {
    var c = list()[i];
    if (!c) return;
    var head = '<div class="card-h" style="margin-bottom:6px"><h3>' + A.esc(c.t || '') + '</h3>' +
      (c.v && c.v.length ? '<span class="pill p-tag">' + A.arNum(c.v.length) + ' آية</span>' : '') + '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-bottom:10px">' +
        A.esc(dash(c.era)) + ((!c.era && periodOf(c)) ? '<br>الفترة: ' + A.esc(periodOf(c)) : '') + '</div>';

    var paras = (c.p || []).map(function (p) {
      return '<p style="font-size:14.5px;line-height:2;margin:0 0 10px">' + A.esc(String(p)) + '</p>';
    }).join('');

    /* تفاصيل إضافية لكل مرحلة — ملخصات توضيحية من عندنا، منفصلة عن النصوص المنقولة */
    var extra = (window.SEERAH_EXTRA || {})[c.id] || [];
    var extraHtml = extra.length
      ? '<div style="margin:14px 0 4px;font-size:12.5px;font-weight:800;color:var(--teal)">' + A.t('تفاصيل إضافية') + '</div>' +
        '<div class="muted" style="font-size:10.5px;line-height:1.7;margin-bottom:8px">' + A.t('ملخصات توضيحية مكتوبة بأسلوبنا، مش منقولة حرفيًا من المصادر تحت.') + '</div>' +
        extra.map(function (p) {
          return '<p style="font-size:14px;line-height:2;margin:0 0 10px;background:var(--field);border-radius:14px;padding:10px 12px">' +
            A.esc(String(p)) + '</p>';
        }).join('')
      : '';

    /* الآيات: النص العثماني كما وصلنا بالحرف، والجزئية بملاحظتها */
    var verses = (c.v || []).map(function (v) {
      return '<div style="background:var(--field);border-radius:16px;padding:12px 14px;margin:0 0 10px">' +
        '<div style="font-size:16px;line-height:2.1;text-align:center" lang="ar">' + A.esc(String(v.text || '')) + '</div>' +
        '<div class="muted" style="font-size:11px;text-align:center;margin-top:6px">' + A.esc(String(v.ref || '')) + '</div>' +
        (v.partial && v.note ? '<div class="muted" style="font-size:10.5px;text-align:center;margin-top:3px;font-style:italic">' +
          A.esc(String(v.note)) + '</div>' : '') +
        '</div>';
    }).join('');

    var srcs = (c.r || []).length
      ? '<div class="muted" style="font-size:11px;line-height:1.9;margin-top:12px;border-top:1px solid var(--line);padding-top:9px">' +
        'المصادر: ' + (function () {
          var seen = {}, out = [];
          c.r.forEach(function (r) { var l = String(r.l || ''); if (l && !seen[l]) { seen[l] = 1; out.push(A.esc(l)); } });
          return out.join(' · ');
        })() + '</div>'
      : '';

    A.openSheet(head + paras + extraHtml + verses + srcs +
      '<button class="go" style="margin-top:12px" onclick="App.closeSheet()">تم</button>');
  };
})();
