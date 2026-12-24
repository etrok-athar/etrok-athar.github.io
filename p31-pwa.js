/* Khaled Yousry — تثبيت التطبيق على الشاشة الرئيسية (PWA) + حالة الأوفلاين.
   بنعرض زرار التثبيت في الإعدادات بس لما المتصفح يسمح بيه فعلًا،
   ولو المستخدم على سفاري آيفون بنشرح له الخطوات. */
(function () {
  'use strict';
  var A = App._;
  var deferred = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    try { paintInstall(); } catch (err) {}
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    try { A.toast(A.t('اتثبّت التطبيق — تقدر تفتحه من الشاشة الرئيسية')); paintInstall(); } catch (e) {}
  });

  function standalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent || ''); }

  App.pwaCanInstall = function () { return !!deferred; };
  App.pwaIsStandalone = standalone;

  App.pwaInstall = function () {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice && deferred.userChoice.then(function () { deferred = null; paintInstall(); });
      return;
    }
    if (isIOS()) {
      A.openSheet('<h3>' + A.esc(A.t('تثبيت على آيفون')) + '</h3>' +
        '<div style="font-size:14px;line-height:2">' +
        A.esc(A.t('من سفاري: اضغط زرار المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية» ثم «إضافة».')) + '</div>' +
        '<button class="go ghost" style="margin-top:12px" data-act="closeSheet" data-arg="[]">' + A.esc(A.t('تم')) + '</button>');
      return;
    }
    A.toast(A.t('المتصفح مش بيسمح بالتثبيت دلوقتي — جرّب من قائمة المتصفح'));
  };

  /* الصف بيترسم جوه كارت الإعدادات لو المكان موجود */
  function paintInstall() {
    var host = document.getElementById('pwa-row');
    if (!host) return;
    try { host.dataset.pwaPainted = '1'; } catch (e) {}
    if (standalone()) { host.innerHTML = '<div class="muted" style="font-size:12.5px">' + A.esc(A.t('التطبيق مثبّت على جهازك')) + '</div>'; return; }
    var can = !!deferred || isIOS();
    host.innerHTML = '<button class="btn-line" style="width:100%" data-act="pwaInstall" data-arg="[]">' +
      A.esc(A.t('تثبيت على الشاشة الرئيسية')) + '</button>' +
      (can ? '' : '<div class="hint" style="margin:6px 0 0">' + A.esc(A.t('لو الزرار مش شغال، استخدم قائمة المتصفح: «تثبيت التطبيق».')) + '</div>');
  }
  App.pwaPaint = paintInstall;

  document.addEventListener('DOMContentLoaded', function () { setTimeout(paintInstall, 800); });
  setTimeout(paintInstall, 1200);

  /* شاشة الإعدادات بتترسم عند فتحها، فبنلاحظ ظهور صف التثبيت ونرسمه وقتها */
  function watch() {
    var mo = new MutationObserver(function () {
      var host = document.getElementById('pwa-row');
      if (!host || (host.dataset && host.dataset.pwaPainted === '1')) return;
      paintInstall();
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
})();
