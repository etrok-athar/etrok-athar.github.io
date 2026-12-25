/* رفيق — بطاقة صورة للمشاركة: آية أو حديث أو ذكر.
   بنرسمها على canvas بمقاس ١٠٨٠×١٣٥٠ (مناسب لستوري وواتساب)، وبعدها شيت
   فيه اختيار شكل الخلفية وزرارين بس: «تنزيل الصورة» أو «مشاركة».
   مفيش أي تنزيل تلقائي: الصورة مش بتتنزل غير لما المستخدم يدوس بنفسه. */
(function () {
  'use strict';
  var A = App._;
  var W = 1080, H = 1350;

  /* ---------- أشكال الخلفيات ---------- */
  var THEMES = [
    {
      id: 'cream', name: 'كريمي ذهبي',
      sw: ['#FDF9F1', '#2A8C70'],
      ink: '#17241F', sub: '#8C9A93', accent: '#2A8C70', frame: 'rgba(42,140,112,.28)',
      bg: function (g) {
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#FDF9F1'); bg.addColorStop(.55, '#F7F1E4'); bg.addColorStop(1, '#F3EDDF');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        g.fillStyle = 'rgba(42,140,112,.16)';
        g.beginPath(); g.arc(W / 2, 10, 560, 0, Math.PI, false); g.fill();
        g.fillStyle = 'rgba(242,201,109,.28)';
        g.beginPath(); g.arc(W / 2, -10, 390, 0, Math.PI, false); g.fill();
      }
    },
    {
      id: 'navy', name: 'كحلي وذهبي',
      sw: ['#0F1E33', '#DCC084'],
      ink: '#F4ECDA', sub: 'rgba(242,232,207,.62)', accent: '#DCC084', frame: 'rgba(220,192,132,.55)',
      bg: function (g) {
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#13243D'); bg.addColorStop(.5, '#0F1E33'); bg.addColorStop(1, '#060D18');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        g.fillStyle = 'rgba(220,192,132,.10)';
        g.beginPath(); g.arc(W / 2, 30, 600, 0, Math.PI, false); g.fill();
        g.fillStyle = 'rgba(220,192,132,.07)';
        g.beginPath(); g.arc(W / 2, 0, 420, 0, Math.PI, false); g.fill();
        g.strokeStyle = 'rgba(220,192,132,.28)'; g.lineWidth = 2;
        g.beginPath(); g.arc(W / 2, 0, 470, 0, Math.PI, false); g.stroke();
      }
    },
    {
      id: 'green', name: 'أخضر هادئ',
      sw: ['#E7F2EC', '#1F6B4F'],
      ink: '#10241B', sub: '#5E7A6C', accent: '#1F6B4F', frame: 'rgba(31,107,79,.35)',
      bg: function (g) {
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#F1F8F3'); bg.addColorStop(.55, '#E4F0E8'); bg.addColorStop(1, '#D6E8DC');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        g.fillStyle = 'rgba(31,107,79,.13)';
        g.beginPath(); g.arc(W / 2, 20, 540, 0, Math.PI, false); g.fill();
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.beginPath(); g.arc(W / 2, 0, 360, 0, Math.PI, false); g.fill();
      }
    },
    {
      id: 'sand', name: 'ورق وذهبي',
      sw: ['#F7EBD3', '#9A7434'],
      ink: '#3A2A12', sub: '#8A6D3B', accent: '#9A7434', frame: 'rgba(154,116,52,.45)',
      bg: function (g) {
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#FBF4E5'); bg.addColorStop(.5, '#F5E8D0'); bg.addColorStop(1, '#EDDDBE');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        g.strokeStyle = 'rgba(154,116,52,.16)'; g.lineWidth = 2;
        for (var i = 0; i < 9; i++) {
          g.beginPath(); g.arc(W / 2, H / 2, 150 + i * 62, 0, Math.PI * 2); g.stroke();
        }
      }
    }
  ];

  function themeOf(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  function wrap(g, text, maxW) {
    var words = String(text || '').split(/\s+/), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* ---------- الرسم ---------- */
  function render(opts) {
    var th = themeOf(opts.theme);
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');

    th.bg(g);
    g.save();
    roundRect(g, 56, 56, W - 112, H - 112, 44);
    g.clip();
    th.art(g);
    g.restore();

    g.strokeStyle = th.frame; g.lineWidth = th.id === 'navy' ? 4 : 3;
    roundRect(g, 56, 56, W - 112, H - 112, 44); g.stroke();

    var isAr = /[\u0600-\u06FF]/.test(opts.text || '');
    var len = String(opts.text || '').length;
    var size = opts.size || (len > 260 ? 40 : len > 140 ? 48 : 58);
    var fam = 'Tajawal, system-ui, sans-serif';
    g.textAlign = 'center';
    g.direction = isAr ? 'rtl' : 'ltr';

    g.font = '700 ' + size + 'px ' + fam;
    var lines = wrap(g, opts.text, W - 220);
    var lh = Math.round(size * 1.55);

    var subLines = [];
    if (opts.sub) {
      g.font = '600 30px ' + fam;
      subLines = wrap(g, opts.sub, W - 300);
    }
    var blockH = lines.length * lh + (subLines.length ? 40 + subLines.length * 44 : 0);
    var footerH = Math.round(H * 0.08);
    var startY = Math.round((H - footerH) / 2 - blockH / 2 + size * 0.55);

    g.fillStyle = th.ink;
    g.font = '700 ' + size + 'px ' + fam;
    lines.forEach(function (ln, i) { g.fillText(ln, W / 2, startY + i * lh); });

    if (subLines.length) {
      g.fillStyle = th.sub;
      g.font = '600 30px ' + fam;
      var sy = startY + lines.length * lh + 34;
      subLines.forEach(function (ln, i) { g.fillText(ln, W / 2, sy + i * 44); });
    }

    g.fillStyle = th.accent;
    g.font = '800 32px ' + fam;
    g.fillText('رفيق', W / 2, H - 150);
    g.fillStyle = th.sub;
    g.font = '500 22px ' + fam;
    g.fillText('rafiq-eg.github.io', W / 2, H - 108);

    return c;
  }

  /* ---------- الشيت: شكل الخلفية + تنزيل/مشاركة ---------- */
  var cur = null;

  function preview(themeId) {
    var box = document.getElementById('shrPrev');
    if (!box) return;
    try {
      var c = render({ text: cur.text, sub: cur.sub, theme: themeId });
      cur.canvas = c;
      box.innerHTML = '';
      var img = document.createElement('img');
      img.src = c.toDataURL('image/jpeg', 0.82);
      img.alt = '';
      img.style.cssText = 'width:100%;display:block;border-radius:16px';
      box.appendChild(img);
    } catch (e) {}
  }

  App.shareTheme = function (id) {
    if (!cur) return;
    cur.theme = id;
    preview(id);
    var chips = document.querySelectorAll('#shrThemes .chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].className = 'chip' + (chips[i].getAttribute('data-theme') === id ? ' on' : '');
    }
  };

  function blobNow(cb) {
    var c = cur && cur.canvas;
    if (!c) { cb(null); return; }
    if (c.toBlob) c.toBlob(cb, 'image/png', 0.95);
    else cb(null);
  }

  App.shareDownload = function () {
    blobNow(function (blob) {
      if (!blob) { A.toast('مش قادر أعمل الصورة — جرّب تاني'); return; }
      try {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'rafiq-' + Date.now() + '.png';
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 600);
        A.toast('اتحفظت الصورة على جهازك');
      } catch (e) { A.toast('المتصفح مش سامح بالتنزيل'); }
    });
  };

  App.shareNative = function () {
    blobNow(function (blob) {
      if (!blob) { A.toast('مش قادر أعمل الصورة — جرّب تاني'); return; }
      var file = null;
      try { file = new File([blob], 'rafiq.png', { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: 'بطاقة من رفيق' }).catch(function () {});
        return;
      }
      var N = window.Android;
      if (N && N.shareText) { try { N.shareText(cur.text + (cur.sub ? '\n\n[ ' + cur.sub + ' ]' : '')); return; } catch (e) {} }
      A.toast('المشاركة مش متاحة هنا — استخدم «تنزيل الصورة»');
    });
  };

  App.shareSheet = function (opts) {
    opts = opts || {};
    if (!opts.text) { A.toast('مفيش نص للمشاركة'); return; }
    cur = { text: String(opts.text), sub: String(opts.sub || ''), theme: opts.theme || 'cream', canvas: null };
    var chips = THEMES.map(function (t) {
      return '<button class="chip' + (t.id === cur.theme ? ' on' : '') + '" data-theme="' + t.id + '" data-act="shareTheme" data-arg="' + A.esc(JSON.stringify([t.id])) + '">' +
        '<span style="display:inline-block;width:12px;height:12px;border-radius:4px;margin-inline-end:6px;vertical-align:-1px;border:1px solid rgba(0,0,0,.12);background:' + t.sw[0] + '"></span>' + A.esc(t.name) + '</button>';
    }).join('');
    A.openSheet('<div class="sh-h"><h3>مشاركة الآية كصورة</h3>' +
        '<button class="sh-chv" data-act="closeSheet" data-arg="[]" aria-label="اقفل">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button></div>' +
      '<div class="sh-body">' +
        '<div id="shrPrev" style="max-width:260px;margin:0 auto 12px;border-radius:16px;overflow:hidden;box-shadow:0 10px 24px rgba(0,0,0,.14)"></div>' +
        '<div class="muted" style="font-size:12px;margin-bottom:6px">شكل الخلفية</div>' +
        '<div class="chips" id="shrThemes" style="flex-wrap:wrap">' + chips + '</div>' +
        '<div class="row2" style="margin-top:14px">' +
          '<button class="go" data-act="shareDownload" data-arg="[]">تنزيل الصورة</button>' +
          '<button class="go ghost" data-act="shareNative" data-arg="[]">مشاركة</button>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;text-align:center;margin-top:10px">مفيش حاجة بتتنزل غير لما تدوس «تنزيل الصورة» أو «مشاركة»</div>' +
      '</div>');
    preview(cur.theme);
  };

  /* توافق مع النداءات القديمة: أي حد كان بينادي shareCard بياخد نفس الشيت */
  App.shareCard = function (opts) { App.shareSheet(opts || {}); };
  /* ملاحظة: مفيش تعريف لـApp.shareAyah هنا بالقصد — p5-mushaf.js بيعرّفه
     بـ(surah, ayah) وبياخد نص الآية من بيانات المصحف. أي تعريف تاني هنا
     بيغلب عليه (الملف ده بيتحمّل بعده) وبيبعته أرقام بدل النص. */
})();
