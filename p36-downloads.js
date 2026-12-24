/* Khaled Yousry — تنزيل التلاوة للأوفلاين على الويب.
   التطبيق بينزّل ملفات على الجهاز عبر الجسر؛ المتصفح بيخزّنها في كاش خاص
   بيه، والـService Worker بيقدّمها من الكاش لما تكون موجودة. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  var CACHE = 'atr-offline-audio';

  function open() { return caches.open(CACHE); }

  App.dlWeb = {
    /* السور المتاحة للقارئ اللي ملفه سورة كاملة */
    surahsFor: function (rec) {
      var r = (App.RECITERS || [])[rec] || {};
      if (!r.src || !r.have) return [];
      return r.have.slice().sort(function (a, b) { return a - b; });
    },
    url: function (rec, s) {
      var r = (App.RECITERS || [])[rec] || {};
      if (r.src === 'mp3quran') return 'https://cdn.mp3quran.net/audio/' + r.dir + '/r1/' + ('00' + (s + 1)).slice(-3) + '.mp3';
      if (r.src === 'w2q') return 'https://media.way2quran.com/' + r.dir + '/hafs-an-asim/' + ('00' + (s + 1)).slice(-3) + '.mp3';
      return '';
    },
    has: function (url) {
      return open().then(function (c) { return c.match(url).then(function (r) { return !!r; }); });
    },
    put: function (url, onProgress) {
      return open().then(function (c) {
        return c.match(url).then(function (hit) {
          if (hit) return true;
          return fetch(url, { mode: 'cors' }).then(function (res) {
            if (!res || !res.ok) throw new Error('http');
            return c.put(url, res.clone()).then(function () { return true; });
          });
        });
      }).catch(function () { return false; });
    },
    remove: function (url) {
      return open().then(function (c) { return c.delete(url); }).catch(function () { return false; });
    },
    list: function (rec) {
      var self = this;
      return open().then(function (c) {
        return c.keys().then(function (keys) {
          var base = self.url(rec, 0).replace(/\/\d+\.mp3$/, '/');
          var out = [];
          for (var i = 0; i < keys.length; i++) {
            if (keys[i].url.indexOf(base) === 0) {
              var m = /(\d+)\.mp3$/.exec(keys[i].url);
              if (m) out.push(+m[1] - 1);
            }
          }
          return out.sort(function (a, b) { return a - b; });
        });
      });
    },
    clear: function (rec) {
      var self = this;
      return this.list(rec).then(function (arr) {
        return open().then(function (c) {
          return Promise.all(arr.map(function (s) { return c.delete(self.url(rec, s)); }));
        });
      });
    },
    /* تنزيل قائمة سور بالتتابع مع تقدّم */
    download: function (rec, surahs, onStep) {
      var self = this, done = 0, failed = [];
      return surahs.reduce(function (chain, s) {
        return chain.then(function () {
          return self.put(self.url(rec, s)).then(function (ok) {
            if (!ok) failed.push(s + 1);
            done++;
            if (onStep) onStep(done, surahs.length, failed);
          });
        });
      }, Promise.resolve()).then(function () { return { done: done, failed: failed }; });
    }
  };

  /* ---------- الواجهة داخل تاب التحميل في المصحف ---------- */
  App.dlWebSheet = function () {
    var rec = (A.state().settings.reciter | 0);
    var r = (App.RECITERS || [])[rec] || {};
    if (!r.src) {
      A.openSheet('<h3>' + A.t('تنزيل التلاوة') + '</h3>' +
        '<div class="hint">القارئ الحالي بيقرأ آية آية من everyayah، وتنزيله بيتم من قائمة القرّاء في التطبيق. اختر قارئًا ملفه سورة كاملة (فارس عباد أو مصطفى إسماعيل) من الإعدادات وبعدها تقدر تنزّل سوره هنا.</div>' +
        '<button class="go ghost" style="margin-top:10px" data-act="closeSheet">' + A.t('تمام') + '</button>');
      return;
    }
    var all = App.dlWeb.surahsFor(rec);
    App.dlWeb.list(rec).then(function (have) {
      var rows = all.map(function (s) {
        var on = have.indexOf(s) >= 0;
        return '<div class="srow"><span>' + A.esc((window.QURAN && window.QURAN.s && window.QURAN.s[s]) ? A.normName(window.QURAN.s[s][0]) : A.tf('سورة {n}', { n: A.arNum(s + 1) })) + '</span>' +
          (on ? '<b style="color:var(--teal);font-size:12.5px">' + A.t('محفوظة') + '</b>'
              : '<button class="btn-line" style="padding:6px 10px;font-size:12px" data-act="dlWebOne" data-arg="[' + s + ']">تنزيل</button>') +
          '</div>';
      }).join('');
      A.openSheet('<h3>' + A.tf('تنزيل التلاوة — {x}', { x: A.esc(r.short || r.name) }) + '</h3>' +
        '<div class="hint" style="margin-bottom:8px">' + A.tf('المحفوظ: {n}', { n: A.arNum(have.length) }) + ' / ' + A.arNum(all.length) + ' ' + A.t('سورة. التنزيل بيشتغل بعدها من غير إنترنت.') + '</div>' +
        '<div class="row2"><button class="go" data-act="dlWebAll">نزّل الكل</button>' +
        '<button class="go ghost" data-act="dlWebClear">' + A.t('امسح المحفوظ') + '</button></div>' +
        '<div id="dlWebProg" class="muted" style="font-size:12.5px;margin:6px 0"></div>' +
        '<div style="max-height:46vh;overflow:auto">' + rows + '</div>');
    });
  };

  App.action('dlWebOpen', function () { App.dlWebSheet(); });
  App.action('dlWebOne', function (arg) {
    var s = +arg, rec = (A.state().settings.reciter | 0);
    var el = document.getElementById('dlWebProg');
    if (el) el.textContent = A.t('جارٍ التنزيل…');
    App.dlWeb.download(rec, [s], function () {}).then(function (res) {
      if (el) el.textContent = res.failed.length ? A.tf('فشل تنزيل: {x}', { x: res.failed.join('، ') }) : A.t('خلص التنزيل');
      A.toast(res.failed.length ? A.t('التنزيل فشل — جرّب تاني') : A.t('خلص التنزيل'));
      App.dlWebSheet();
    });
  });
  App.action('dlWebAll', function () {
    var rec = (A.state().settings.reciter | 0);
    var all = App.dlWeb.surahsFor(rec);
    var el = document.getElementById('dlWebProg');
    App.dlWeb.download(rec, all, function (n, total, failed) {
      var e2 = document.getElementById('dlWebProg');
      if (e2) e2.textContent = A.arNum(n) + ' / ' + A.arNum(total) + (failed.length ? ' · ' + A.tf('فشل {n}', { n: A.arNum(failed.length) }) : '');
    }).then(function (res) {
      A.toast(res.failed.length ? A.tf('خلص مع فشل في {n}', { n: A.arNum(res.failed.length) }) : A.t('كل السور اتنزلت'));
      App.dlWebSheet();
    });
  });
  App.action('dlWebClear', function () {
    var rec = (A.state().settings.reciter | 0);
    App.dlWeb.clear(rec).then(function () { A.toast(A.t('امسح المحفوظ')); App.dlWebSheet(); });
  });
})();
