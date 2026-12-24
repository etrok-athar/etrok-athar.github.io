/* Khaled Yousry — التسجيل الصوتي على الويب.
   التطبيق بيسجّل من جسر أندرويد؛ على الويب مفيش جسر، فبنستخدم MediaRecorder
   وبنحفظ الملف في IndexedDB (مش localStorage: الصوت أكبر من حدّه). */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  var DB = 'atr-audio', STORE = 'clips';
  var rec = null, chunks = [], startedAt = 0, curUrl = null;

  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function put(id, blob) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(blob, id);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  function get(id) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(STORE, 'readonly');
        var q = tx.objectStore(STORE).get(id);
        q.onsuccess = function () { res(q.result || null); };
        q.onerror = function () { rej(q.error); };
      });
    });
  }
  function del(id) {
    return idb().then(function (db) {
      return new Promise(function (res) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { res(false); };
      });
    });
  }

  App.webAudio = {
    supported: function () {
      return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    },
    start: function () {
      return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var type = '';
        ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].forEach(function (t) {
          if (!type && window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) type = t;
        });
        rec = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
        chunks = [];
        startedAt = Date.now();
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.start();
        return true;
      });
    },
    stop: function () {
      return new Promise(function (res) {
        if (!rec) { res(null); return; }
        rec.onstop = function () {
          try { rec.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
          var blob = new Blob(chunks, { type: (rec && rec.mimeType) || 'audio/webm' });
          rec = null; chunks = [];
          res({ blob: blob, dur: Math.max(1, Math.round((Date.now() - startedAt) / 1000)) });
        };
        try { rec.stop(); } catch (e) { rec = null; res(null); }
      });
    },
    save: function (id, blob) { return put(id, blob); },
    play: function (id) {
      return get(id).then(function (blob) {
        if (!blob) return false;
        if (curUrl) { try { URL.revokeObjectURL(curUrl); } catch (e) {} }
        curUrl = URL.createObjectURL(blob);
        var au = new Audio(curUrl);
        au.play();
        return true;
      });
    },
    remove: function (id) { return del(id); },
    has: function (id) { return get(id).then(function (b) { return !!b; }); }
  };

  /* واجهة الملاحظة: بتستخدم الويب لو مفيش جسر أندرويد */
  App.noteToggleWeb = function () {
    var S = function () { return A.state(); };
    if (App.webRecBusy) return;
    if (!App.webRecActive) {
      App.webRecBusy = true;
      App.webAudio.start().then(function () {
        App.webRecActive = true; App.webRecBusy = false;
        App.webRecStart = Date.now();
        A.render();
        App.webRecTimer = setInterval(function () {
          var el = document.getElementById('recState');
          if (el) el.textContent = A.tf('جارٍ التسجيل… {n} ثانية', { n: A.arNum(Math.floor((Date.now() - App.webRecStart) / 1000)) });
        }, 500);
      }).catch(function () {
        App.webRecBusy = false;
        A.errToast('perm');
      });
      return;
    }
    App.webRecBusy = true;
    App.webAudio.stop().then(function (out) {
      App.webRecActive = false; App.webRecBusy = false;
      if (App.webRecTimer) { clearInterval(App.webRecTimer); App.webRecTimer = null; }
      if (!out || !out.blob || !out.blob.size) { A.toast(A.t('التسجيل فشل — حاول تاني')); A.render(); return; }
      var id = 'rec-' + Date.now();
      App.webAudio.save(id, out.blob).then(function () {
        var d = new Date();
        var hhmm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
        S().notes.unshift({ id: A.id(), rec: id, dur: out.dur, date: A.dateLabel(d) + ' · ' + A.fmtClock(hhmm), t: A.t('تسجيل صوتي') });
        A.save(); A.render(); A.toast(A.t('حُفظ التسجيل'));
      }).catch(function () { A.errToast('storage'); A.render(); });
    });
  };
})();
