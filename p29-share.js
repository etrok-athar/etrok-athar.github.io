/* Khaled Yousry — بطاقة صورة للمشاركة: آية أو حديث أو ذكر.
   بنرسمها على canvas بمقاس ١٠٨٠×١٣٥٠ (مناسب لستوري وواتساب) وننزّلها كصورة،
   أو نفتح مشاركة النظام لو المتصفح بيدعمها. */
(function () {
  'use strict';
  var A = App._;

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

  function draw(opts, cb) {
    var W = 1080, H = 1350;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');

    /* خلفية كريمية بتدرّج */
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FDF9F1');
    bg.addColorStop(.55, '#F7F1E4');
    bg.addColorStop(1, '#F3EDDF');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    /* الأقواس جوّه الإطار بس (قص على حدود الكارت) */
    g.save();
    roundRect(g, 56, 56, W - 112, H - 112, 44);
    g.clip();
    g.fillStyle = 'rgba(42,140,112,.16)';
    g.beginPath(); g.arc(W / 2, 10, 560, 0, Math.PI, false); g.fill();
    g.fillStyle = 'rgba(242,201,109,.28)';
    g.beginPath(); g.arc(W / 2, -10, 390, 0, Math.PI, false); g.fill();
    g.restore();

    /* إطار داخلي */
    g.strokeStyle = 'rgba(42,140,112,.28)'; g.lineWidth = 3;
    roundRect(g, 56, 56, W - 112, H - 112, 44); g.stroke();

    /* النص */
    var isAr = /[\u0600-\u06FF]/.test(opts.text || '');
    var size = opts.size || (String(opts.text || '').length > 260 ? 40 : String(opts.text || '').length > 140 ? 48 : 58);
    g.fillStyle = '#17241F';
    g.textAlign = 'center';
    g.direction = isAr ? 'rtl' : 'ltr';
    g.font = '700 ' + size + 'px Tajawal, system-ui, sans-serif';
    var lines = wrap(g, opts.text, W - 220);
    var lh = Math.round(size * 1.55);
    /* المرجع تحت النص مباشرة، والمجموعة كلها في نص الكارت بالظبط
       (من غير شريط التوقيع اللي بياخد آخر ٨٪) */
    var subLines = [];
    if (opts.sub) {
      g.font = '600 30px Tajawal, system-ui, sans-serif';
      subLines = wrap(g, opts.sub, W - 300);
    }
    var blockH = lines.length * lh + (subLines.length ? 40 + subLines.length * 44 : 0);
    var footerH = Math.round(H * 0.08);
    var startY = Math.round((H - footerH) / 2 - blockH / 2 + size * 0.55);

    g.fillStyle = '#17241F';
    g.font = '700 ' + size + 'px Tajawal, system-ui, sans-serif';
    lines.forEach(function (ln, i) { g.fillText(ln, W / 2, startY + i * lh); });

    if (subLines.length) {
      g.fillStyle = '#8C9A93';
      g.font = '600 30px Tajawal, system-ui, sans-serif';
      var sy = startY + lines.length * lh + 34;
      subLines.forEach(function (ln, i) { g.fillText(ln, W / 2, sy + i * 44); });
    }

    /* التوقيع في آخر ٨٪ من الكارت */
    g.fillStyle = '#2A8C70';
    g.font = '800 32px Tajawal, system-ui, sans-serif';
    g.fillText('اترك أثر', W / 2, H - 150);
    g.fillStyle = '#8C9A93';
    g.font = '500 22px Tajawal, system-ui, sans-serif';
    g.fillText('etrok-athar.github.io', W / 2, H - 108);

    if (c.toBlob) c.toBlob(cb, 'image/png', 0.95);
    else cb(null);
  }

  function deliver(blob, name) {
    if (!blob) { A.toast(A.t('مش قادر أعمل الصورة — جرّب تاني')); return; }
    var file = null;
    try { file = new File([blob], name, { type: 'image/png' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: A.t('بطاقة من اتر أثر') }).catch(function () { save(); });
      return;
    }
    save();
    function save() {
      try {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 400);
        A.toast(A.t('اتحفظت البطاقة على جهازك'));
      } catch (e) { A.toast(A.t('المتصفح مش سامح بالتنزيل')); }
    }
  }

  App.shareCard = function (opts) {
    opts = opts || {};
    if (!opts.text) { A.toast(A.t('مفيش نص للمشاركة')); return; }
    try {
      draw(opts, function (blob) {
        deliver(blob, 'atr-athar-' + Date.now() + '.png');
      });
    } catch (e) { A.toast(A.t('مش قادر أعمل الصورة — جرّب تاني')); }
  };

  /* آية اليوم */
  App.shareAyah = function (text, sub) { App.shareCard({ text: text, sub: sub }); };
})();
