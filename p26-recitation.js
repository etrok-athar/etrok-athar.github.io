/* التلاوة لقرّاء «ملف سورة كاملة» — استكمال من آخر ثانية بدل أول السورة
   ----------------------------------------------------------------------
   خالد لاحظ إن التلاوة بترجع لأول السورة لما يوقف ويعيد. في الويب ده بيحصل
   بالظبط في القارئين اللي مصدرهم ملف واحد للسورة (خالد الجليل وإسلام صبحي،
   من mp3quran): مفيش ملف لكل آية، فالكود الأصلي بيهمل رقم الآية ويبدأ الملف
   من الصفر، والموضع المحفوظ بيتسجّل «آية ١» فالمتابعة كمان بترجع للأول.

   الملف ده بيتعامل مع الحالتين من برّه، من غير ما يلمس p5-mushaf.js:
   ١) الموضع: بيحفظ الثانية اللي وقف عندها ويستكمل منها — وقفة، أو قفل
      الصفحة، أو «المتابعة من …».
   ٢) الصدق في العرض: لو المستخدم طلب يبدأ من آية معيّنة عند قارئ ملفّه
      سورة كاملة، بنقول له إنه هيبدأ من أول السورة (مفيش تقسيم للآيات في
      الملف ده). مفيش توقيتات آيات لهذين القارئين على everyayah ولا quran.com
      ولا alquran.cloud، فمفيش طريقة ننطّ بها لآية بغير تخمين.

   الـ١٤ قارئ التانيين ملف لكل آية — سليمين أصلاً، والملف ده مش بيمسّهم. */
(function () {
  'use strict';
  var A = App._;
  function S() { return A.state(); }
  function settings() { return S().settings || {}; }

  var SURAH_FILE = /mp3quran\.net|way2quran\.com/;

  var el = null;        /* عنصر الصوت اللي بيشغّل ملف السورة دلوقتي */
  var seekTo = null;    /* ثانية مطلوب الاستكمال منها */
  var saveTimer = null;

  function isSurahRec(i) {
    var r = window.App.RECITERS && window.App.RECITERS[i];
    return !!(r && r.src);
  }
  /* القارئ اللي ملفه سورة كاملة وعنده جدول أوقات آيات: المصحف نفسه بيقدر
     ينطّ لبداية الآية، فمانقولش له «مفيش تحديد آية» */
  function timedRec(i) {
    var r = window.App.RECITERS && window.App.RECITERS[i];
    return !!(r && r.timing && window.AYAH_TIMES && window.AYAH_TIMES[r.timing]);
  }
  function surahOf(src) {
    var m = /(\d{3})\.mp3/.exec(String(src || ''));
    return m ? (+m[1] - 1) : -1;
  }
  function curRec() { return settings().reciter || 0; }

  /* الموضع الحالي محفوظ في آخر ثانية وصلها — عشان «المتابعة» تشتغل حتى بعد
     ما الصفحة تتقفل. بيتكتب بس والقارئ الحالي ملفه سورة كاملة. */
  function remember(t) {
    if (!el || !isSurahRec(curRec())) return;
    var s = surahOf(el.currentSrc || el.src);
    if (s < 0) return;
    if (!(t > 0)) return;
    try {
      var st = settings();
      st.lastPlay = { s: s, a: 0, t: Math.round(t * 10) / 10 };
      A.save();
    } catch (e) {}
  }

  /* ---------- الحركة: نمسك عنصر ملف السورة ونطبّق الاستكمال ---------- */
  var origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    var node = this;
    try {
      if (SURAH_FILE.test(node.src)) {
        el = node;
        var want = seekTo;
        seekTo = null;
        if (want != null && want > 0.5) {
          /* بعد ما الملف يبقى جاهز، وبعد ما معالج المصحف نفسه يظبّط البداية */
          var apply = function () {
            try {
              if (node.readyState >= 1 && Math.abs(node.currentTime - want) > 0.4) node.currentTime = want;
            } catch (e) {}
          };
          node.addEventListener('loadedmetadata', function () { setTimeout(apply, 80); }, { once: true });
          node.addEventListener('canplay', apply, { once: true });
          setTimeout(apply, 120);
        }
        if (!saveTimer) {
          saveTimer = setInterval(function () {
            if (el && !el.paused) remember(el.currentTime);
          }, 1000);
        }
      }
    } catch (e) {}
    return origPlay.apply(node, arguments);
  };

  /* ---------- وقفة / متابعة ---------- */
  var origToggle = window.App.mushafToggle;
  window.App.mushafToggle = function () {
    var surah = isSurahRec(curRec());
    if (surah && el) {
      if (!el.paused) {
        /* دلوقتي بيقف: احفظ الثانية قبل أي حاجة */
        remember(el.currentTime);
        seekTo = el.currentTime;
      } else {
        var lp = settings().lastPlay;
        seekTo = (lp && lp.s > 0 ? lp.t : null) || seekTo;
      }
    }
    return origToggle.apply(this, arguments);
  };

  /* ---------- «المتابعة من …» ---------- */
  var origResume = window.App.audioResume;
  window.App.audioResume = function () {
    var lp = settings().lastPlay;
    if (isSurahRec(curRec()) && lp && lp.t > 0.5) seekTo = lp.t;
    return origResume.apply(this, arguments);
  };

  /* ---------- بداية جديدة: من أول السورة بطلب صريح ---------- */
  var origAudioPlay = window.App.audioPlay;
  window.App.audioPlay = function (s, a) {
    seekTo = null;                       /* طلب بداية من الأول */
    return origAudioPlay.apply(this, arguments);
  };

  /* ---------- اختيار آية مع قارئ ملفه سورة كاملة ---------- */
  var origMushafPlay = window.App.mushafPlay;
  window.App.mushafPlay = function (s, a, mode) {
    var asked = a;
    seekTo = null;
    var out = origMushafPlay.apply(this, arguments);
    try {
      if (asked > 0 && isSurahRec(settings().reciter || 0) && !timedRec(settings().reciter || 0)) {
        A.toast('القارئ ده ملف سورة كاملة — التشغيل بيبدأ من أول السورة، مفيش تحديد آية عنده');
      }
    } catch (e) {}
    return out;
  };

  /* الموضع المنسي بيتكتب كمان أول ما الصوت يوقف لوحده */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && el && !el.paused) remember(el.currentTime);
  });
})();
