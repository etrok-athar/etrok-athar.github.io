/* بوصلة القبلة — نسخة الويب
   ------------------------------------------------------------------
   البوصلة القديمة كانت بتتحرّك بس في التطبيق (جسر Android)، وفي المتصفح
   كانت دايرة ساكنة من غير أي مؤشر. هنا:
   • بوصلة SVG واضحة: الوردة بتلف مع اتجاه الهاتف، والقبلة علامة ثابتة عليها.
   • سهم للقبلة + قراءة الدرجات + ميلك عن القبلة بالدرجات.
   • لو الجهاز مال (pitch) بيتكتب الميل كمان.
   • المتصفح بيطلب إذن الحساسات بتفاعل من المستخدم (iOS 13+)، ولو مفيش حساس
     بيقول الحقيقة بدل ما يدّعي إنه بيقيس.
*/
(function () {
  'use strict';
  var A = App._;
  var S = function () { return A.state(); };

  var heading = null;      /* اتجاه الهاتف من الشمال الحقيقي */
  var pitch = null;        /* ميل الجهاز */
  var listening = false;
  var asked = false;
  var smooth = null;

  function qibla() { try { return A.qiblaDeg(); } catch (e) { return 0; } }

  /* ---------- الرسم ---------- */
  function svg(q) {
    var ticks = '';
    for (var i = 0; i < 72; i++) {
      var big = i % 18 === 0;          /* كل ٩٠ درجة */
      var mid = i % 6 === 0;           /* كل ٣٠ درجة */
      var len = big ? 11 : (mid ? 7 : 3.5);
      var w = big ? 2.2 : (mid ? 1.4 : 0.9);
      var y1 = 100 - 90;
      ticks += '<line x1="100" y1="' + y1 + '" x2="100" y2="' + (y1 + len) + '" ' +
        'stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" opacity="' +
        (big ? '.8' : (mid ? '.5' : '.28')) + '" transform="rotate(' + (i * 5) + ' 100 100)"/>';
    }
    /* الحروف بتتحسب بمواضع مطلقة وبتتلف عكس الوردة عشان تفضل واقفة */
    var cards = ['ش', 'ق', 'ج', 'غ'].map(function (t, i) {
      return '<text class="qcard" data-deg="' + (i * 90) + '" font-size="14" font-weight="800" ' +
        'text-anchor="middle" dominant-baseline="middle" fill="var(--muted)">' + t + '</text>';
    }).join('');
    return '<svg viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="بوصلة القبلة">' +
      '<circle cx="100" cy="100" r="96" fill="var(--card)" stroke="var(--line2)" stroke-width="1"/>' +
      '<g id="qrose" style="color:var(--muted)">' + ticks + '</g>' +
      '<g id="qcards">' + cards + '</g>' +
      /* القبلة: خط من المركز للكعبة على الحرف */
      '<g id="qqibla">' +
        '<line x1="100" y1="100" x2="100" y2="46" stroke="var(--teal)" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="100" cy="34" r="13" fill="var(--teal)"/>' +
        '<rect x="94" y="28" width="12" height="12" rx="1.8" fill="#fff" opacity=".96"/>' +
        '<rect x="94" y="32.2" width="12" height="2.2" fill="var(--teal-d)" opacity=".9"/>' +
      '</g>' +
      /* سهم ثابت في الأعلى = اتجاه الهاتف */
      '<path d="M100 5 L107 19 L93 19 Z" fill="var(--ink)"/>' +
      '<circle cx="100" cy="100" r="6.5" fill="var(--card)" stroke="var(--teal)" stroke-width="3"/>' +
      '</svg>';
  }

  function markQibla() {
    var g = document.getElementById('qqibla');
    var rose = document.getElementById('qrose');
    if (!g) return;
    var q = qibla();
    var rel = heading == null ? q : (q - heading + 360) % 360;
    g.setAttribute('transform', 'rotate(' + rel.toFixed(1) + ' 100 100)');
    if (rose) rose.setAttribute('transform', 'rotate(' + ((heading == null ? 0 : -heading)).toFixed(1) + ' 100 100)');
    var cards = document.querySelectorAll('#qcards .qcard');
    var h0 = heading == null ? 0 : heading;
    for (var i = 0; i < cards.length; i++) {
      var d = +cards[i].getAttribute('data-deg');
      var th = (d - h0) * Math.PI / 180;
      var x = 100 + 70 * Math.sin(th);
      var y = 100 - 70 * Math.cos(th);
      cards[i].setAttribute('x', x.toFixed(1));
      cards[i].setAttribute('y', y.toFixed(1));
      cards[i].removeAttribute('transform');   /* الحروف واقفة على طول */
    }
    var tilt = document.getElementById('qhint');
    if (tilt) {
      if (heading == null) tilt.textContent = A.t('لسه مفيش قراءة من حساس الاتجاه — دوس على البوصلة وحرّك الهاتف.');
      else {
        var off = ((q - heading + 540) % 360) - 180;
        var a = Math.abs(off);
        var dirTxt = a < 4 ? 'أنت في اتجاه القبلة ✓' : (off > 0 ? 'لفّ ' + A.arNum(Math.round(a)) + '° يمين' : 'لفّ ' + A.arNum(Math.round(a)) + '° شمال');
        tilt.textContent = 'ميلك عن القبلة: ' + A.arNum(Math.round(a)) + '° — ' + dirTxt +
          (pitch != null ? ' · ميل الجهاز ' + A.arNum(Math.round(pitch)) + '°' : '');
      }
    }
  }

  function mount() {
    var box = document.getElementById('compassBox');
    if (!box || box.getAttribute('data-qc') === '2') return;
    var q = qibla();
    box.setAttribute('data-qc', '2');
    box.style.width = '200px';
    box.style.height = '200px';
    box.innerHTML = svg(q);
    box.style.cursor = 'pointer';
    box.addEventListener('click', function () { ask(); });
    /* أندرويد وسطح المكتب بيبعتوا الاتجاه من غير إذن؛ iOS محتاج دوسة */
    listen();
    markQibla();
  }

  /* ---------- الحساسات ---------- */
  function onOrient(e) {
    var h = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
    else if (e.absolute === true && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
    else if (typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
    if (h != null) {
      /* تنعيم بسيط: القراءة الخام بترجّع البوصلة ترجرج */
      smooth = smooth == null ? h : smooth + ((((h - smooth) % 360) + 540) % 360 - 180) * 0.25;
      heading = (smooth + 360) % 360;
    }
    if (typeof e.beta === 'number') pitch = Math.abs(e.beta) > 90 ? 180 - Math.abs(e.beta) : e.beta;
    markQibla();
  }

  function listen() {
    if (listening) return;
    listening = true;
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
  }

  function ask() {
    if (asked) return;
    asked = true;
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (r) {
          if (r === 'granted') { listen(); A.toast('البوصلة شغالة — حرّك الهاتف'); }
          else A.toast('المتصفح رفض إذن الحساسات — مش هقدر أقرأ اتجاهك');
        }).catch(function () { A.toast('تعذّر طلب إذن الحساسات'); });
        return;
      }
    } catch (e) {}
    listen();
    setTimeout(function () {
      if (heading == null) A.toast('الجهاز ده مش بيبعت اتجاه — السهم بيشاور على الشمال');
    }, 1200);
  }

  /* البوصلة بتترسم مع كل فتح لشاشة المواقيت */
  function tick() { mount(); }
  setInterval(tick, 700);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });

  App.qiblaCompass = { mount: mount, ask: ask, heading: function () { return heading; } };
})();
