/* الأذان في المتصفح — صوت حقيقي بدل رسالة «متاح على الهاتف فقط»
   ------------------------------------------------------------------
   التطبيق بيشغّل الأذان من الخدمة الأصلية (Android)، والويب مكانش فيه أي
   صوت. الملف ده بيوصّل الصوت في المتصفح بثلاث حدود معروفة ومقبولة:
   ١) المتصفح بيرفض أي تشغيل صوت قبل تفاعل من المستخدم، فبنفتح القفل بتشغيل
      مكتوم ثم إيقاف عند أول لمسة (unlock).
   ٢) المؤقّت بيشتغل والموقع مفتوح بس؛ لو التاب اتقفل مفيش صوت — ده قيد
      المتصفح نفسه ومش بنحاول نلف حوله.
   ٣) لو التاب في الخلفية بنضيف إشعار نصي (Notification API) كخط إضافي.
*/
(function () {
  'use strict';
  var A = App._;

  /* ملفات الأذان: واحد لكل صوت في الإعدادات (نفس ترتيب ADHANS في p7-notes) */
  var FILES = {
    1: 'audio/adhan1.mp3',
    2: 'audio/adhan2.mp3',
    3: 'audio/adhan3.mp3',
    4: 'audio/adhan4.mp3',
    5: 'audio/adhan5.mp3',
    6: 'audio/adhan6.mp3',
    7: 'audio/adhan7.mp3',
    8: 'audio/adhan8.mp3',
    9: 'audio/adhan9.mp3',
    10: 'audio/adhan10.mp3',
    11: 'audio/adhan11.mp3',
    12: 'audio/adhan12.mp3',
    13: 'audio/adhan13.mp3'
  };

  var el = null;           /* عنصر <audio> واحد بيتعاد استخدامه */
  var unlocked = false;    /* المتصفح سمح بالتشغيل بعد تفاعل */
  var manual = false;      /* فيه أذان بيتشغّل دلوقتي بأمر صريح */
  var lastKey = '';        /* 'صلاة|وقت' لآخر أذان اتشغّل، عشان ما يتكررش */
  var tickTimer = null;
  var fireTimer = null;

  function settings() { return A.state().settings || {}; }

  function srcFor(id) { return FILES[id] || FILES[1]; }

  function audio() {
    if (!el) {
      el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      /* الملفات بتتحمّل من كاش الـSW، فالتشغيل بيشتغل أوفلاين بعد أول مرة */
      try { el.crossOrigin = null; } catch (e) {}
    }
    return el;
  }

  /* ---------- فتح قفل الصوت ----------
     أول تفاعل حقيقي من المستخدم بنشغّل الملف مكتوم لجزء من الثانية ونوقفه؛
     بعد كده المتصفح بيعتبر إن الصفحة «سمعت صوت بتفاعل» وبيسمح بالتشغيل
     التلقائي في نفس العنصر. بنعيد المحاولة مع كل لمسة لحد ما تنجح. */
  function unlock() {
    if (unlocked) return;
    var a = audio();
    var want = srcFor(settings().adhanSound);
    if (!a.src || a.src.indexOf(want) < 0) a.src = want;
    a.muted = true;
    var p;
    try { p = a.play(); } catch (e) { a.muted = false; return; }
    if (p && p.then) {
      p.then(function () {
        /* لو المستخدم طلب أذان في نفس اللحظة، منقفلهوش: القفل بيتقفل بالصوت
           المكتوم بس، والأذان الحقيقي بيكمّل */
        if (!manual) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
        a.muted = false;
        unlocked = true;
      }).catch(function () {
        a.muted = false;   /* لسه محتاجين لمسة تانية */
      });
    } else {
      try { a.pause(); a.currentTime = 0; } catch (e) {}
      a.muted = false;
      unlocked = true;
    }
  }

  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, unlock, { passive: true, capture: true });
  });

  /* ---------- الإشعار (خط إضافي، مش أساس) ---------- */
  function askNotif() {
    try {
      if (!window.Notification || Notification.permission !== 'default') return;
      Notification.requestPermission();
    } catch (e) {}
  }

  function notify(title, body) {
    try {
      if (!window.Notification || Notification.permission !== 'granted') return;
      if (!document.hidden) return;   /* الشاشة مفتوحة: الصوت كفاية */
      var n = new Notification(title, { body: body, icon: 'icons/icon-192.png', tag: 'adhan' });
      setTimeout(function () { try { n.close(); } catch (e) {} }, 60000);
    } catch (e) {}
  }

  /* ---------- التشغيل ---------- */
  function playSrc(src, why) {
    var a = audio();
    manual = true;
    if (!a.src || a.src.indexOf(src) < 0) a.src = src;
    a.muted = false;
    try { a.currentTime = 0; } catch (e) {}
    var p;
    try { p = a.play(); } catch (e) { return false; }
    if (p && p.catch) {
      p.catch(function () {
        /* المتصفح رفض: إما لسه مفيش تفاعل، أو الملف مش موجود */
        A.toast('المتصفح منع الصوت — دوس في الصفحة مرة وبعدها جرّب تاني');
      });
    }
    if (why === 'time' || why === 'remind') unlocked = true;
    return true;
  }
  function play(id, why) { return playSrc(srcFor(id), why); }

  function stop() {
    manual = false;
    if (!el) return;
    try { el.pause(); el.currentTime = 0; } catch (e) {}
  }

  /* ---------- المواعيد ----------
     prayerInfo بترجّع الصلاة اللي جاية واللي فاتت على توقيت البلد المختار.
     المقارنة بتتم في نفس الإطار الزمني (zoneNow) فالفارق صحيح مهما كان
     توقيت الجهاز. */
  function info() {
    try { return A.prayerInfo ? A.prayerInfo() : null; } catch (e) { return null; }
  }

  function nowMs() {
    try { return (A.zoneNow ? A.zoneNow() : new Date()).getTime(); } catch (e) { return Date.now(); }
  }

  function tick() {
    var st = settings();
    var i = info();
    remTick(i);
    adhanTick(st, i);
    armNext();
  }

  function adhanTick(st, i) {
    if (!st.adhanOn) return;
    if (!i || !i.prev || !i.prev.at) return;
    var at = i.prev.at.getTime();
    var now = nowMs();
    var key = i.prev.k + '|' + at;
    /* نافذة دقيقتين: المؤقّت في التاب المخفي بيتأخر، والأذان ما يتشغّلش مرتين */
    if (now >= at && now - at < 120000 && key !== lastKey) {
      lastKey = key;
      var on = !st.adhanPer || st.adhanPer[i.prev.k] !== false;
      if (on) {
        play(st.adhanSound, 'time');
        notify('الأذان · ' + i.prev.n, 'حان الآن وقت صلاة ' + i.prev.n);
      }
    }
  }

  /* ---------- التذكير قبل الصلاة ----------
     تنبيه قبل الصلاة بعدد الدقائق اللي اختارها المستخدم، بنغمة مختارة.
     المؤقّت مستقل عن مفتاح الأذان: التذكير ليه إعداده الخاص، فلو الأذان
     مقفول التذكير بيفضل شغال. */
  var REMIND_SRC = 'audio/tadhkir.mp3';   /* آية «إِنَّ الصَّلَاةَ كَانَتْ…» — المنشاوي */
  var remKey = '';
  function remMin() { return +settings().reminderMin || 0; }
  function remSrc() {
    var w = settings().reminderSound || 'ayah';
    if (w === 'silent') return '';
    if (w === 'adhan') return srcFor(settings().adhanSound);
    return REMIND_SRC;
  }
  function remTick(i) {
    var mins = remMin();
    if (!mins || !i || !i.next || !i.next.at) return;
    var at = i.next.at.getTime() - mins * 60000;
    var now = nowMs();
    var key = i.next.k + '|' + at;
    /* نفس نافذة الأذان: المؤقّت في التاب المخفي بيتأخر، والتنبيه ما يتكررش */
    if (now >= at && now - at < 120000 && key !== remKey) {
      remKey = key;
      remFire(i, mins);
    }
  }
  function remFire(i, mins) {
    var n = i.next.n;
    var body = 'فاضل ' + A.arNum(mins) + ' دقيقة على صلاة ' + n;
    var src = remSrc();
    if (src) playSrc(src, 'remind');
    if (document.hidden) notify('تذكير · ' + n, body);
    else A.toast(body);
  }

  function armed() { return !!settings().adhanOn || remMin() > 0; }

  /* مؤقّت دقيق لأقرب حدث (الأذان أو التذكير)، بيتعاد ضبطه مع كل فحص */
  function armNext() {
    if (fireTimer) { clearTimeout(fireTimer); fireTimer = null; }
    if (!armed()) return;
    var i = info();
    if (!i || !i.next || !i.next.at) return;
    var nx = i.next.at.getTime();
    var ms = nx - nowMs();
    if (remMin()) ms = Math.min(ms, nx - remMin() * 60000 - nowMs());
    if (ms < 0) ms = 0;
    if (ms > 3600000) ms = 3600000;      /* نعيد الضبط كل ساعة كحد أقصى */
    fireTimer = setTimeout(tick, ms + 800);
  }

  function start() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(tick, 20000);
    armNext();
  }

  /* ---------- الواجهة ----------
     زرار «اسمع» في الإعدادات كان بيقول «الأذان متاح على الهاتف فقط».
     بنستبدل الدالة نفسها، فمش محتاجين نلمس ملف الإعدادات. */
  App.testAdhan = function (id) {
    var sid = id == null ? settings().adhanSound : id;
    askNotif();
    if (!unlocked) unlock();
    var ok = play(sid, 'test');
    if (ok) A.toast('بيشتغل الأذان — ده هو اللي هيشتغل في ميعاد الصلاة');
  };

  App.stopAdhan = function () { stop(); };

  /* اسمع نغمة التذكير من الإعدادات قبل ما تعتمدها */
  App.testReminder = function (which) {
    askNotif();
    if (!unlocked) unlock();
    var w = which || settings().reminderSound || 'ayah';
    var src = w === 'adhan' ? srcFor(settings().adhanSound) : (w === 'silent' ? '' : REMIND_SRC);
    if (!src) { A.toast('التذكير من غير صوت — هيوصلك إشعار بس'); return; }
    playSrc(src, 'test');
    A.toast('دي نغمة التذكير اللي هتشتغل قبل الصلاة');
  };

  /* اختبار/تشخيص التذكير من الكونسول */
  App.tadhkirWeb = {
    state: function () {
      return { min: remMin(), src: remSrc(), unlocked: unlocked,
               playing: !!(el && !el.paused), t: el ? el.currentTime : 0, key: remKey };
    },
    fire: function (name) { remFire({ next: { n: name || 'الظهر', k: 'dhuhr' } }, remMin() || 15); },
    tick: function () { tick(); },
    reset: function () { remKey = ''; stop(); }
  };


  /* طلب إذن الإشعارات من زرار «اسمح بالإشعارات» في الإعدادات */
  App.askNotif = function () { askNotif(); };

  /* لما المستخدم يغيّر صوت الأذان أو يقفل/يفتح الأذان */
  var setAdhan0 = App.setAdhan;
  App.setAdhan = function (id) {
    if (setAdhan0) setAdhan0.apply(App, arguments);
    stop();
    var a = audio();
    try { a.src = srcFor(id); } catch (e) {}
    if (!unlocked) unlock();
  };
  var toggle0 = App.toggleAdhan;
  App.toggleAdhan = function () {
    if (toggle0) toggle0.apply(App, arguments);
    if (settings().adhanOn) { askNotif(); start(); } else { stop(); }
  };

  /* التاب رجع للمقدمة: نعيد حساب المواعيد فورًا بدل ما نستنى الدورة */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { tick(); }
  });

  /* اختبار/تشخيص من الكونسول */
  App.adhanWeb = {
    state: function () {
      return { unlocked: unlocked, src: el ? el.src : '', playing: !!(el && !el.paused), lastKey: lastKey };
    },
    play: function (id) { return play(id == null ? settings().adhanSound : id, 'test'); },
    tick: tick,
    stop: stop,
    unlock: unlock,
    files: FILES
  };

  start();
})();
