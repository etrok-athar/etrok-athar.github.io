/* رفيق — بطاقة صورة للمشاركة: آية أو حديث أو ذكر.
   بنرسمها على canvas بمقاس ١٠٨٠×١٣٥٠ (مناسب لستوري وواتساب)، وبعدها شيت
   فيه اختيار الشكل (٨ تصاميم، مش ألوان) وزرارين بس: «تنزيل الصورة» أو «مشاركة».
   مفيش أي تنزيل تلقائي: الصورة مش بتتنزل غير لما المستخدم يدوس بنفسه.
   مفيش كائن حي ولا رسم بشري في أي تصميم: زخارف وهندسة وخطوط بس. */
(function () {
  'use strict';
  var A = App._;
  var W = 1080, H = 1350;
  var F_SANS = 'Tajawal, system-ui, sans-serif';
  var F_QURAN = 'QuranPage, Tajawal, serif';

  /* ================= helpers ================= */
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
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
  function starPath(g, cx, cy, R, r, n) {
    g.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = -Math.PI / 2 + i * Math.PI / n, rad = (i % 2) ? r : R;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
  }
  function ring(g, cx, cy, r) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); }
  function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function rnd(seed) {
    var s = seed || 7;
    return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  }
  /* زخرفة ركن: لفتان ووريقات، هندسة بحتة */
  function flourish(g, x, y, sx, sy, s, c, lw) {
    g.save(); g.translate(x, y); g.scale(sx, sy);
    g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, s * 0.62);
    g.bezierCurveTo(s * 0.06, s * 0.34, s * 0.30, s * 0.16, s * 0.56, s * 0.26);
    g.bezierCurveTo(s * 0.76, s * 0.34, s * 0.70, s * 0.58, s * 0.52, s * 0.60);
    g.bezierCurveTo(s * 0.38, s * 0.62, s * 0.34, s * 0.46, s * 0.46, s * 0.44);
    g.stroke();
    g.beginPath();
    g.moveTo(s * 0.62, 0);
    g.bezierCurveTo(s * 0.40, s * 0.04, s * 0.26, s * 0.10, s * 0.16, s * 0.22);
    g.stroke();
    g.beginPath();
    g.moveTo(s * 0.62, 0);
    g.bezierCurveTo(s * 0.58, s * 0.14, s * 0.62, s * 0.22, s * 0.74, s * 0.26);
    g.stroke();
    g.beginPath();
    g.arc(s * 0.30, s * 0.34, s * 0.055, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(s * 0.66, s * 0.14, s * 0.04, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  /* فاصل: خطان ومعين */
  function divider(g, cx, y, w, c) {
    g.strokeStyle = c; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - w / 2, y); g.lineTo(cx - 26, y); g.stroke();
    g.beginPath(); g.moveTo(cx + 26, y); g.lineTo(cx + w / 2, y); g.stroke();
    g.save(); g.translate(cx, y); g.rotate(Math.PI / 4);
    g.strokeRect(-8, -8, 16, 16); g.restore();
    dot(g, cx - w / 2, y, 3, c); dot(g, cx + w / 2, y, 3, c);
  }
  /* بلاطة هندسية إسلامية: نجمة ثمانية وحولها مربعات */
  function girihTile(g, x, y, s, c, lw) {
    g.strokeStyle = c; g.lineWidth = lw;
    starPath(g, x, y, s * 0.5, s * 0.21, 8); g.stroke();
    g.beginPath();
    g.moveTo(x - s * 0.5, y); g.lineTo(x, y - s * 0.5); g.lineTo(x + s * 0.5, y); g.lineTo(x, y + s * 0.5);
    g.closePath(); g.stroke();
    g.beginPath(); g.arc(x, y, s * 0.1, 0, Math.PI * 2); g.stroke();
  }
  /* قوس محراب */
  function arch(g, cx, topY, w, h, c, lw) {
    var half = w / 2, spring = topY + h * 0.42;
    g.strokeStyle = c; g.lineWidth = lw;
    g.beginPath();
    g.moveTo(cx - half, topY + h);
    g.lineTo(cx - half, spring);
    g.bezierCurveTo(cx - half, topY + h * 0.12, cx - half * 0.30, topY, cx, topY);
    g.bezierCurveTo(cx + half * 0.30, topY, cx + half, topY + h * 0.12, cx + half, spring);
    g.lineTo(cx + half, topY + h);
    g.stroke();
  }
  /* ظل مسجد: قبة ومنارتان — أشكال هندسية بس */
  function skyline(g, baseY, c) {
    g.fillStyle = c;
    var cx = W / 2;
    /* القبة الرئيسية */
    g.beginPath();
    g.moveTo(cx - 240, baseY);
    g.lineTo(cx - 240, baseY - 130);
    g.bezierCurveTo(cx - 236, baseY - 268, cx - 120, baseY - 318, cx, baseY - 336);
    g.bezierCurveTo(cx + 120, baseY - 318, cx + 236, baseY - 268, cx + 240, baseY - 130);
    g.lineTo(cx + 240, baseY);
    g.closePath(); g.fill();
    /* هلال القبة */
    g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, baseY - 336); g.lineTo(cx, baseY - 396); g.stroke();
    g.beginPath(); g.arc(cx, baseY - 408, 13, Math.PI * 0.2, Math.PI * 1.4); g.stroke();
    /* قباب جانبية */
    [-150, 150].forEach(function (dx) {
      var x = cx + dx;
      g.beginPath();
      g.moveTo(x - 62, baseY - 96);
      g.bezierCurveTo(x - 58, baseY - 168, x - 26, baseY - 190, x, baseY - 196);
      g.bezierCurveTo(x + 26, baseY - 190, x + 58, baseY - 168, x + 62, baseY - 96);
      g.lineTo(x + 62, baseY);
      g.lineTo(x - 62, baseY);
      g.closePath(); g.fill();
    });
    /* منارتان */
    [-350, 350].forEach(function (dx) {
      var x = cx + dx;
      g.fillRect(x - 19, baseY - 300, 38, 300);
      g.beginPath();
      g.moveTo(x - 26, baseY - 300);
      g.bezierCurveTo(x - 26, baseY - 352, x - 10, baseY - 366, x, baseY - 378);
      g.bezierCurveTo(x + 10, baseY - 366, x + 26, baseY - 352, x + 26, baseY - 300);
      g.closePath(); g.fill();
      g.fillRect(x - 4, baseY - 408, 8, 34);
      g.fillRect(x - 30, baseY - 250, 60, 10);
    });
    /* الأرض */
    g.fillRect(0, baseY, W, H - baseY);
  }

  /* هلال: قوسان متقابلان */
  function crescent(g, cx, cy, R, c) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(cx, cy, R, Math.PI * 0.40, Math.PI * 1.60, false);
    g.arc(cx + R * 0.40, cy, R * 0.94, Math.PI * 1.55, Math.PI * 0.45, true);
    g.closePath(); g.fill();
  }

  /* ================= التصاميم ================= */
  var THEMES = [
    /* ١ — أرابيسك بإطار: ورق كريمي، إطار مزدوج، زخرفة في الأربع أركان */
    {
      id: 'arabesque', name: 'أرابيسك بإطار',
      ink: '#2A2118', sub: '#8A6A38', accent: '#A9812F',
      font: 'quran', size: 62, lh: 1.74, maxW: 760, maxH: 660, top: 210, align: 'center',
      bg: function (g) {
        var b = g.createLinearGradient(0, 0, 0, H);
        b.addColorStop(0, '#FCF7EC'); b.addColorStop(.5, '#F6EDDA'); b.addColorStop(1, '#EEE2C9');
        g.fillStyle = b; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        g.save(); g.globalAlpha = .16;
        for (var y = 150; y < H; y += 200) {
          for (var x = 130; x < W; x += 200) girihTile(g, x, y, 84, '#A9812F', 2);
        }
        g.restore();
        var c = 'rgba(169,129,47,.52)';
        flourish(g, 92, 92, 1, 1, 150, c, 2.4);
        flourish(g, W - 92, 92, -1, 1, 150, c, 2.4);
        flourish(g, 92, H - 92, 1, -1, 150, c, 2.4);
        flourish(g, W - 92, H - 92, -1, -1, 150, c, 2.4);
      },
      frame: function (g) {
        g.strokeStyle = 'rgba(169,129,47,.88)'; g.lineWidth = 4.5;
        roundRect(g, 52, 52, W - 104, H - 104, 24); g.stroke();
        g.strokeStyle = 'rgba(169,129,47,.42)'; g.lineWidth = 1.8;
        roundRect(g, 74, 74, W - 148, H - 148, 16); g.stroke();
      },
      sign: function (g, th, y) {
        divider(g, W / 2, y, 300, 'rgba(169,129,47,.75)');
        g.textAlign = 'center';
        g.fillStyle = th.accent; g.font = '800 34px ' + F_SANS;
        g.fillText('رفيق', W / 2, y + 56);
        g.fillStyle = th.sub; g.font = '500 21px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', W / 2, y + 92);
      }
    },

    /* ٢ — ميدالية نجمية: كحلي أخضر غامق، الآية جوه ميدالية دائرية */
    {
      id: 'medallion', name: 'ميدالية نجمية',
      ink: '#F7EFDC', sub: 'rgba(247,239,220,.60)', accent: '#D8B978',
      font: 'quran', size: 54, lh: 1.70, maxW: 600, maxH: 560, top: 400, align: 'center',
      bg: function (g) {
        var b = g.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 900);
        b.addColorStop(0, '#123B36'); b.addColorStop(.55, '#0B2724'); b.addColorStop(1, '#051312');
        g.fillStyle = b; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        var cx = W / 2, cy = H / 2;
        g.strokeStyle = 'rgba(216,185,120,.22)'; g.lineWidth = 2;
        for (var i = 0; i < 24; i++) {
          var a = i * Math.PI / 12;
          starPath(g, cx + Math.cos(a) * 470, cy + Math.sin(a) * 470, 46, 19, 4);
          g.stroke();
        }
        g.strokeStyle = 'rgba(216,185,120,.14)'; g.lineWidth = 1.4;
        starPath(g, cx, cy, 500, 220, 24); g.stroke();
      },
      frame: function (g) {
        var cx = W / 2, cy = H / 2;
        g.strokeStyle = 'rgba(216,185,120,.75)'; g.lineWidth = 5; ring(g, cx, cy, 430); g.stroke();
        g.strokeStyle = 'rgba(216,185,120,.45)'; g.lineWidth = 1.8;
        g.setLineDash([2, 12]); g.lineCap = 'round'; ring(g, cx, cy, 402); g.stroke(); g.setLineDash([]);
        g.strokeStyle = 'rgba(216,185,120,.30)'; g.lineWidth = 2; ring(g, cx, cy, 372); g.stroke();
      },
      sign: function (g, th, y) {
        var cy = H / 2;
        g.textAlign = 'center';
        dot(g, W / 2, cy + 300, 5, th.accent);
        g.fillStyle = th.accent; g.font = '800 32px ' + F_SANS;
        g.fillText('رفيق', W / 2, cy + 348);
        g.fillStyle = th.sub; g.font = '500 20px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', W / 2, cy + 382);
      }
    },

    /* ٣ — هندسة إسلامية متكررة: نيلي، شبكة بلاطات، إطار رقيق بلا تدوير */
    {
      id: 'geometry', name: 'هندسة إسلامية',
      ink: '#EEF3FF', sub: 'rgba(238,243,255,.55)', accent: '#C9A24A',
      font: 'quran', size: 60, lh: 1.72, maxW: 720, maxH: 660, top: 230, align: 'center',
      bg: function (g) {
        var b = g.createLinearGradient(0, 0, W, H);
        b.addColorStop(0, '#1B2647'); b.addColorStop(.55, '#111A33'); b.addColorStop(1, '#0A1020');
        g.fillStyle = b; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        g.save(); g.globalAlpha = .55;
        var s = 150;
        for (var y = 60; y < H + s; y += s) {
          for (var x = 60; x < W + s; x += s) {
            var off = (Math.round(y / s) % 2) ? s / 2 : 0;
            girihTile(g, x + off, y, s * 0.92, 'rgba(201,162,74,.85)', 1.8);
          }
        }
        g.restore();
        var v = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 780);
        v.addColorStop(0, 'rgba(10,16,32,.72)'); v.addColorStop(.70, 'rgba(10,16,32,.34)'); v.addColorStop(1, 'rgba(10,16,32,.08)');
        g.fillStyle = v; g.fillRect(0, 0, W, H);
      },
      frame: function (g) {
        g.strokeStyle = 'rgba(201,162,74,.85)'; g.lineWidth = 3.5;
        g.strokeRect(58, 58, W - 116, H - 116);
        g.strokeStyle = 'rgba(201,162,74,.45)'; g.lineWidth = 1.4;
        g.strokeRect(76, 76, W - 152, H - 152);
        var k = 22;
        [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]].forEach(function (p) {
          g.fillStyle = 'rgba(201,162,74,.85)';
          g.fillRect(p[0] - k / 2, p[1] - k / 2, k, k);
        });
      },
      sign: function (g, th, y) {
        g.textAlign = 'right';
        g.fillStyle = th.accent; g.font = '800 30px ' + F_SANS;
        g.fillText('رفيق', W - 96, H - 150);
        g.fillStyle = th.sub; g.font = '500 19px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', W - 96, H - 118);
      }
    },

    /* ٤ — ورق مخطوط: ورق قديم منقّط، قوس عماري أعلى، سطور مسطرة خفيفة */
    {
      id: 'manuscript', name: 'ورق مخطوط',
      ink: '#3A2B16', sub: '#7A5F32', accent: '#8A6A32',
      font: 'quran', size: 60, lh: 1.78, maxW: 700, maxH: 560, top: 430, align: 'center',
      bg: function (g) {
        var b = g.createLinearGradient(0, 0, W, H);
        b.addColorStop(0, '#EFE1C2'); b.addColorStop(.5, '#E6D5B0'); b.addColorStop(1, '#D8C39A');
        g.fillStyle = b; g.fillRect(0, 0, W, H);
        var r = rnd(21);
        for (var i = 0; i < 2600; i++) {
          var x = r() * W, y = r() * H, a = r() * .10;
          g.fillStyle = 'rgba(120,90,40,' + a.toFixed(3) + ')';
          g.fillRect(x, y, 2 + r() * 3, 2 + r() * 3);
        }
        var v = g.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 900);
        v.addColorStop(0, 'rgba(120,90,40,0)'); v.addColorStop(1, 'rgba(90,62,22,.26)');
        g.fillStyle = v; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        arch(g, W / 2, 120, 680, 250, 'rgba(110,82,40,.62)', 4);
        arch(g, W / 2, 146, 612, 222, 'rgba(110,82,40,.34)', 2);
        g.strokeStyle = 'rgba(110,82,40,.30)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(W / 2 - 310, 400); g.lineTo(W / 2 + 310, 400); g.stroke();
        g.strokeStyle = 'rgba(110,82,40,.22)'; g.lineWidth = 1.4;
        for (var y = 470; y < 1160; y += 62) {
          g.beginPath(); g.moveTo(140, y); g.lineTo(W - 140, y); g.stroke();
        }
      },
      frame: function (g) {
        g.strokeStyle = 'rgba(122,95,50,.55)'; g.lineWidth = 2.5;
        g.strokeRect(46, 46, W - 92, H - 92);
      },
      sign: function (g, th, y) {
        var bw = 190, bh = 78, bx = 96, by = H - 200;
        g.strokeStyle = 'rgba(122,95,50,.55)'; g.lineWidth = 2;
        roundRect(g, bx, by, bw, bh, 6); g.stroke();
        g.textAlign = 'center';
        g.fillStyle = th.accent; g.font = '800 28px ' + F_SANS;
        g.fillText('رفيق', bx + bw / 2, by + 36);
        g.fillStyle = th.sub; g.font = '500 15px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', bx + bw / 2, by + 60);
      }
    },

    /* ٥ — قبة وأذان: غروب، ظل قبة ومنارتين، الآية فوق الأفق */
    {
      id: 'dome', name: 'قبة وأذان',
      ink: '#FFF3E0', sub: 'rgba(255,243,224,.62)', accent: '#F0C070',
      font: 'quran', size: 60, lh: 1.72, maxW: 740, maxH: 470, top: 250, align: 'center',
      bg: function (g) {
        var b = g.createLinearGradient(0, 0, 0, H);
        b.addColorStop(0, '#20203F'); b.addColorStop(.42, '#4B3560');
        b.addColorStop(.70, '#9A5A5A'); b.addColorStop(.88, '#D08C5C'); b.addColorStop(1, '#E8AE72');
        g.fillStyle = b; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        var r = rnd(5);
        for (var i = 0; i < 130; i++) {
          var x = r() * W, y = r() * 520, rad = .8 + r() * 2.1;
          dot(g, x, y, rad, 'rgba(255,246,230,' + (.25 + r() * .55).toFixed(2) + ')');
        }
        skyline(g, 1180, 'rgba(18,14,30,.94)');
      },
      frame: function (g) {
        g.strokeStyle = 'rgba(240,192,112,.42)'; g.lineWidth = 2;
        g.strokeRect(50, 50, W - 100, H - 100);
      },
      sign: function (g, th, y) {
        g.textAlign = 'center';
        divider(g, W / 2, 1200, 240, 'rgba(240,192,112,.55)');
        g.fillStyle = th.accent; g.font = '800 29px ' + F_SANS;
        g.fillText('رفيق', W / 2, 1246);
        g.fillStyle = 'rgba(255,243,224,.62)'; g.font = '500 18px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', W / 2, 1276);
      }
    },

    /* ٦ — سماء ليلية: أسود مزرق، نجوم وهلال وإطار فضي رقيق */
    {
      id: 'night', name: 'سماء ليلية',
      ink: '#EAF0FF', sub: 'rgba(234,240,255,.55)', accent: '#BFD2F5',
      font: 'quran', size: 58, lh: 1.72, maxW: 720, maxH: 640, top: 280, align: 'center',
      bg: function (g) {
        var b = g.createLinearGradient(0, 0, 0, H);
        b.addColorStop(0, '#070B1A'); b.addColorStop(.55, '#0B1226'); b.addColorStop(1, '#050813');
        g.fillStyle = b; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        var r = rnd(99);
        for (var i = 0; i < 260; i++) {
          var x = r() * W, y = r() * H, rad = .6 + r() * 2.4;
          dot(g, x, y, rad, 'rgba(226,236,255,' + (.20 + r() * .70).toFixed(2) + ')');
        }
        /* شريط مجرة خفيف */
        g.save();
        g.translate(W / 2, H / 2); g.rotate(-.42);
        var mg = g.createLinearGradient(0, -220, 0, 220);
        mg.addColorStop(0, 'rgba(120,150,220,0)'); mg.addColorStop(.5, 'rgba(120,150,220,.10)'); mg.addColorStop(1, 'rgba(120,150,220,0)');
        g.fillStyle = mg; g.fillRect(-900, -220, 1800, 440);
        g.restore();
        crescent(g, W - 210, 220, 78, 'rgba(226,236,255,.85)');
      },
      frame: function (g) {
        g.strokeStyle = 'rgba(191,210,245,.45)'; g.lineWidth = 2;
        roundRect(g, 54, 54, W - 108, H - 108, 30); g.stroke();
        g.strokeStyle = 'rgba(191,210,245,.18)'; g.lineWidth = 1.2;
        roundRect(g, 72, 72, W - 144, H - 144, 22); g.stroke();
      },
      sign: function (g, th, y) {
        g.textAlign = 'center';
        divider(g, W / 2, H - 210, 220, 'rgba(191,210,245,.40)');
        g.fillStyle = th.accent; g.font = '800 30px ' + F_SANS;
        g.fillText('رفيق', W / 2, H - 156);
        g.fillStyle = th.sub; g.font = '500 19px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', W / 2, H - 124);
      }
    },

    /* ٧ — تدرّج هادي مع إطار ذهبي رقيق */
    {
      id: 'goldframe', name: 'إطار ذهبي رقيق',
      ink: '#1C3A2E', sub: '#5C7A6A', accent: '#B08A3E',
      font: 'quran', size: 60, lh: 1.74, maxW: 740, maxH: 660, top: 230, align: 'center',
      bg: function (g) {
        var b = g.createLinearGradient(0, 0, W, H);
        b.addColorStop(0, '#F0F6F1'); b.addColorStop(.5, '#E3EEE7'); b.addColorStop(1, '#D3E4DA');
        g.fillStyle = b; g.fillRect(0, 0, W, H);
        var glow = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 760);
        glow.addColorStop(0, 'rgba(255,255,255,.85)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = glow; g.fillRect(0, 0, W, H);
      },
      art: function (g) {
        /* علامة مائية: نجمة كبيرة خلف النص */
        g.save(); g.globalAlpha = .13; g.strokeStyle = '#1F6B4F'; g.lineWidth = 3;
        starPath(g, W / 2, H / 2 - 40, 330, 150, 12); g.stroke();
        g.globalAlpha = .09; g.lineWidth = 1.6;
        starPath(g, W / 2, H / 2 - 40, 400, 190, 12); g.stroke();
        g.restore();
      },
      frame: function (g) {
        g.strokeStyle = 'rgba(176,138,62,.85)'; g.lineWidth = 3;
        roundRect(g, 60, 60, W - 120, H - 120, 8); g.stroke();
        g.strokeStyle = 'rgba(176,138,62,.50)'; g.lineWidth = 1.4;
        roundRect(g, 78, 78, W - 156, H - 156, 4); g.stroke();
        [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]].forEach(function (p) {
          dot(g, p[0], p[1], 7, 'rgba(176,138,62,.9)');
        });
      },
      sign: function (g, th, y) {
        divider(g, W / 2, H - 224, 260, 'rgba(176,138,62,.70)');
        g.textAlign = 'center';
        g.fillStyle = th.accent; g.font = '800 32px ' + F_SANS;
        g.fillText('رفيق', W / 2, H - 168);
        g.fillStyle = th.sub; g.font = '500 19px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', W / 2, H - 136);
      }
    },

    /* ٨ — أبيض حديث: مساحة بيضاء واسعة، خط عمودي رفيع، نص لليمين */
    {
      id: 'minimal', name: 'أبيض حديث',
      ink: '#14181B', sub: '#8A9299', accent: '#2A8C70',
      font: 'sans', size: 58, lh: 1.62, maxW: 700, maxH: 620, top: 320, align: 'right',
      bg: function (g) {
        g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#F6F7F6'; g.fillRect(0, H - 210, W, 210);
      },
      art: function (g) {
        g.fillStyle = '#2A8C70';
        g.fillRect(W - 118, 150, 6, 190);
        dot(g, W - 115, 380, 7, '#2A8C70');
        g.fillStyle = 'rgba(20,24,27,.05)';
        g.fillRect(0, 0, W, 6);
      },
      frame: function () {},
      sign: function (g, th, y) {
        g.textAlign = 'right';
        g.fillStyle = th.accent; g.font = '800 30px ' + F_SANS;
        g.fillText('رفيق', W - 118, H - 120);
        g.fillStyle = th.sub; g.font = '500 19px ' + F_SANS;
        g.fillText('rafiq-eg.github.io', W - 118, H - 88);
      }
    }
  ];

  function themeOf(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  /* ---------- الرسم ---------- */
  function render(opts) {
    var th = themeOf(opts.theme);
    var sc = opts.scale || 1;
    var c = document.createElement('canvas');
    c.width = Math.round(W * sc); c.height = Math.round(H * sc);
    var g = c.getContext('2d');
    if (sc !== 1) g.scale(sc, sc);

    th.bg(g);
    th.art(g);
    th.frame(g);

    var isAr = /[\u0600-\u06FF]/.test(opts.text || '');
    var fam = th.font === 'quran' ? F_QURAN : F_SANS;
    var pre = th.font === 'quran' ? '' : '700 ';
    var size = th.size, lines = [], lh = 0;

    /* الحرف بيكبر لوحده للآية القصيرة لحد ما يملأ البلوك، وبيصغر للطويلة */
    var fit = null, s2, ls2, lh2;
    for (s2 = th.size; s2 <= 118; s2 += 4) {
      g.font = pre + s2 + 'px ' + fam;
      ls2 = wrap(g, opts.text, th.maxW);
      lh2 = Math.round(s2 * th.lh);
      if (ls2.length * lh2 > th.maxH) break;
      fit = { s: s2, ls: ls2, lh: lh2 };
    }
    if (fit) { size = fit.s; lines = fit.ls; lh = fit.lh; }
    else {
      for (var t = 0; t < 16; t++) {
        g.font = pre + size + 'px ' + fam;
        lines = wrap(g, opts.text, th.maxW);
        lh = Math.round(size * th.lh);
        if (lines.length * lh <= th.maxH || t === 15) break;
        size = Math.round(size * 0.94);
      }
    }

    var subLines = [];
    if (opts.sub) {
      g.font = '600 30px ' + F_SANS;
      subLines = wrap(g, opts.sub, 620);
    }

    var blockH = lines.length * lh + (subLines.length ? 44 + subLines.length * 40 : 0);
    var top = th.top + Math.max(0, (th.maxH - blockH) / 2);
    var tx = th.align === 'right' ? W - 118 : W / 2;

    g.textAlign = th.align === 'right' ? 'right' : 'center';
    g.direction = isAr ? 'rtl' : 'ltr';
    g.fillStyle = th.ink;
    g.font = pre + size + 'px ' + fam;
    lines.forEach(function (ln, i) { g.fillText(ln, tx, top + size * 0.92 + i * lh); });

    if (subLines.length) {
      var sy = top + lines.length * lh + 44;
      g.fillStyle = th.sub; g.font = '600 30px ' + F_SANS;
      subLines.forEach(function (ln, i) { g.fillText(ln, tx, sy + i * 40); });
    }

    th.sign(g, th, top + blockH + 60);
    return c;
  }

  /* ---------- الشيت: الشكل + تنزيل/مشاركة ---------- */
  var cur = null;

  function preview(themeId) {
    var box = document.getElementById('shrPrev');
    if (!box) return;
    try {
      var c = render({ text: cur.text, sub: cur.sub, theme: themeId });
      cur.canvas = c;
      box.innerHTML = '';
      var img = document.createElement('img');
      img.src = c.toDataURL('image/jpeg', 0.86);
      img.alt = '';
      img.style.cssText = 'width:100%;display:block;border-radius:16px';
      box.appendChild(img);
    } catch (e) {}
  }

  /* مصغّرات التصاميم في شريط الاختيار: كل شكل بصورة حقيقية مش مربع لون */
  function thumbs() {
    var box = document.getElementById('shrThemes');
    if (!box) return;
    THEMES.forEach(function (t) {
      var img = box.querySelector('[data-theme="' + t.id + '"] img');
      if (!img || img.getAttribute('src')) return;
      try { img.src = render({ text: cur.text, sub: cur.sub, theme: t.id, scale: 0.13 }).toDataURL('image/jpeg', 0.72); } catch (e) {}
    });
  }

  App.shareTheme = function (id) {
    if (!cur) return;
    cur.theme = id;
    preview(id);
    var chips = document.querySelectorAll('#shrThemes .dchip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].className = 'dchip' + (chips[i].getAttribute('data-theme') === id ? ' on' : '');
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
    cur = { text: String(opts.text), sub: String(opts.sub || ''), theme: opts.theme || THEMES[0].id, canvas: null };
    var chips = THEMES.map(function (t) {
      return '<button class="dchip' + (t.id === cur.theme ? ' on' : '') + '" data-theme="' + t.id + '" data-act="shareTheme" data-arg="' + A.esc(JSON.stringify([t.id])) + '">' +
        '<span class="dt"><img alt=""></span><b>' + A.esc(t.name) + '</b></button>';
    }).join('');
    A.openSheet('<div class="sh-h"><h3>مشاركة الآية كصورة</h3>' +
        '<button class="sh-chv" data-act="closeSheet" data-arg="[]" aria-label="اقفل">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button></div>' +
      '<div class="sh-body">' +
        '<div id="shrPrev" style="max-width:250px;margin:0 auto 12px;border-radius:16px;overflow:hidden;box-shadow:0 10px 24px rgba(0,0,0,.14)"></div>' +
        '<div class="muted" style="font-size:12px;margin-bottom:2px">اختار الشكل</div>' +
        '<div class="dchips" id="shrThemes">' + chips + '</div>' +
        '<div class="row2" style="margin-top:14px">' +
          '<button class="go" data-act="shareDownload" data-arg="[]">تنزيل الصورة</button>' +
          '<button class="go ghost" data-act="shareNative" data-arg="[]">مشاركة</button>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;text-align:center;margin-top:10px">مفيش حاجة بتتنزل غير لما تدوس «تنزيل الصورة» أو «مشاركة»</div>' +
      '</div>');
    preview(cur.theme);
    setTimeout(thumbs, 60);
  };

  /* صورة واحدة فيها كل الأشكال جنب بعض (للمراجعة والاختيار) */
  App.shareGalleryData = function (text, sub) {
    var cols = 4, rows = Math.ceil(THEMES.length / cols), cw = 500, ch = 625, gap = 26, m = 26, lab = 44;
    var gw = m * 2 + cols * cw + (cols - 1) * gap;
    var gh = m * 2 + rows * (ch + lab) + (rows - 1) * gap;
    var c = document.createElement('canvas'); c.width = gw; c.height = gh;
    var g = c.getContext('2d');
    g.fillStyle = '#F3F1EC'; g.fillRect(0, 0, gw, gh);
    THEMES.forEach(function (t, i) {
      var col = i % cols, row = Math.floor(i / cols);
      var x = m + col * (cw + gap), y = m + row * (ch + lab + gap);
      var card = render({ text: text, sub: sub, theme: t.id, scale: cw / W });
      g.save();
      g.shadowColor = 'rgba(0,0,0,.16)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
      g.drawImage(card, x, y, cw, ch);
      g.restore();
      g.textAlign = 'center'; g.fillStyle = '#232323'; g.font = '700 22px ' + F_SANS;
      g.fillText((i + 1) + ' · ' + t.name, x + cw / 2, y + ch + 28);
    });
    return c.toDataURL('image/png');
  };

  /* توافق مع النداءات القديمة: أي حد كان بينادي shareCard بياخد نفس الشيت */
  App.shareCard = function (opts) { App.shareSheet(opts || {}); };
  /* ملاحظة: مفيش تعريف لـApp.shareAyah هنا بالقصد — p5-mushaf.js بيعرّفه
     بـ(surah, ayah) وبياخد نص الآية من بيانات المصحف. أي تعريف تاني هنا
     بيغلب عليه (الملف ده بيتحمّل بعده) وبيبعته أرقام بدل النص. */

  try { if (document.fonts && document.fonts.load) { document.fonts.load('40px QuranPage'); document.fonts.load('700 40px Tajawal'); } } catch (e) {}
})();
