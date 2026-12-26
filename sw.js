const CACHE = 'atr-athar-v184';
/* كاش تنزيلات التلاوة على الويب (p36-downloads.js) — بيتحفظ بين التحديثات */
const OFFLINE_AUDIO = 'atr-offline-audio';
/* كاش خطوط المصحف الـ٦٠٤ (p57-offline.js) — بيانات المستخدم نزّلها بنفسه (٩٣ ميجا)،
   فممنوع يتمسح مع تحديث الـservice worker */
const QCF_FONTS = 'atr-qcf-fonts-v1';
const KEEP_CACHES = [CACHE, OFFLINE_AUDIO, QCF_FONTS];
const SHELL = [
  "./",
  "./bundle-data.js",
  "./bundle-app.js",
  "./data/ayah-times.js",
  "./data/ayah-times-gq.js",
  "./data/trans-en.js",
  /* بيانات المصحف: من غيرها شاشة المصحف بتفضل «جارٍ تجهيز المصحف» وهي أوفلاين.
     لو المستخدم فتح المصحف قبل كده مرة واحدة بتكون اتخزنت تلقائيًا، بس
     «يفتح أوفلاين من أول مرة» محتاج إنها تتخزن مع تثبيت الـworker. */
  "./data/quran.js",
  "./data/pages2.js",
  "./data/mukhtasar.js",
  "./data/asbab.js",
  "./fonts.sha256",
  /* خطوط صفحات البداية (الفاتحة/البقرة) محليًا: أول فتح للمصحف يبقى صح
     حتى لو الشبكة بطيئة أو الـCDN مش متاح */
  "./fonts/qcf/p1.woff2",
  "./fonts/qcf/p2.woff2",
  "./fonts/qcf/p3.woff2",
  "./fonts/QuranText-Regular.ttf",
  "./fonts/Tajawal-Bold.ttf",
  "./fonts/Tajawal-ExtraBold.ttf",
  "./fonts/Tajawal-Medium.ttf",
  "./fonts/Tajawal-Regular.ttf",
  "./fonts/surahname.ttf",
  "./img/splash-mark.png",
  "./frame/dark.png",
  "./frame/light.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./img/avatar-logo.png",
  "./img/launcher.png",
  "./img/rec/ajamy.jpg",
  "./img/rec/alafasy.jpg",
  "./img/rec/basit.jpg",
  "./img/rec/dussary.jpg",
  "./img/rec/husary.jpg",
  "./img/rec/juhaynee.jpg",
  "./img/rec/maher.jpg",
  "./img/rec/minshawi.jpg",
  "./img/rec/qatami.jpg",
  "./img/rec/sudais.jpg",
  "./index.html",
  "./manifest.webmanifest",
  "./audio/adhan5.mp3",   /* الافتراضي — الباقي بيتكاش عند أول تشغيل */
  "./audio/tadhkir.mp3",  /* نغمة التذكير قبل الصلاة (٩ ثواني) */
  "./audio/rafiq-splash.mp3",  /* صوت حركة شاشة البداية */
  "./qcf.css",
  "./style.css"
];
const MEDIA = [
  "./card-dhuhr.mp4",
  "./card-fajr.mp4",
  "./card-isha.mp4",
  "./card-maghrib.mp4"
];


const FONT_CDN = 'https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p%d.woff2';

async function fontFor(p) {
  const key = FONT_CDN.replace('%d', p);
  /* النسخة الموجودة في الريبو (صفحات البداية) بتتاخد الأول: مفيش اعتماد على CDN */
  const local = new URL('./fonts/qcf/p' + p + '.woff2', self.location).href;
  try {
    const lc = await caches.open(CACHE);
    const lhit = await lc.match(local);
    if (lhit) return lhit;
    const lres = await fetch(local, { cache: 'reload' });
    if (lres && lres.ok) { await lc.put(local, lres.clone()); return lres; }
  } catch (e) {}
  /* الكاش الكامل اللي المستخدم نزّله بزرار «تنزيل المصحف» بياخد الأولوية */
  try {
    const full = await caches.open(QCF_FONTS);
    const fullHit = await full.match(key);
    if (fullHit) return fullHit;
  } catch (e) {}
  const cache = await caches.open(CACHE);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const res = await fetch(key, { mode: 'cors' });
    if (res && res.ok) { await cache.put(key, res.clone()); trimFonts(cache); }
    return res;
  } catch (e) {
    return Response.error();
  }
}

/* سقف خطوط المصحف: ٦٠٤ خط ممكن تكبّر الكاش كتير، فبنحتفظ بآخر ١٢٠ خط */
const FONT_CAP = 604;   /* خالد طلب مفيش مسح تلقائي لخطوط المصحف */
async function trimFonts(cache) {
  try {
    const keys = await cache.keys();
    const fonts = keys.filter(function (r) { return /quran\/hafs\/v2\/woff2\/p\d+\.woff2$/.test(r.url); });
    if (fonts.length <= FONT_CAP) return;
    for (let i = 0; i < fonts.length - FONT_CAP; i++) await cache.delete(fonts[i]);
  } catch (e) {}
}

/* سقف صور الكاش: الأقدم بيتشال الأول */
const IMG_CAP = 120;
async function trimImages(cache) {
  try {
    const keys = await cache.keys();
    const imgs = keys.filter(function (r) { return /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(new URL(r.url).pathname); });
    if (imgs.length <= IMG_CAP) return;
    for (let i = 0; i < imgs.length - IMG_CAP; i++) await cache.delete(imgs[i]);
  } catch (e) {}
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok) await cache.put(req, res.clone());
    return res;
  } catch (e) {
    return Response.error();
  }
}

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(CACHE);
    // the app shell must cache completely, or there is no offline app.
    // A single missing file must never kill the install again: one bad entry in
    // this list left the worker uninstalled (no offline, and Chrome refused the
    // install prompt), so each entry is added on its own and the failures are
    // only logged.
    const results = await Promise.allSettled(SHELL.map(function (u) {
      return cache.add(new Request(u, { cache: 'reload' }));
    }));
    const failed = results.map(function (r, i) { return r.status === 'rejected' ? SHELL[i] : null; })
      .filter(Boolean);
    if (failed.length) console.warn('SW: shell entries failed', failed);
    // the four prayer-card videos are big: cache them best-effort, one at a time
    for (const u of MEDIA) {
      try { await cache.add(new Request(u, { cache: 'reload' })); } catch (e) {}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    const fresh = await caches.open(CACHE);
    for (const k of keys) {
      /* كاش التنزيلات (atr-offline-audio) وكاش الخطوط الكامل (atr-qcf-fonts-v1)
         مش بتوع نسخة معيّنة من التطبيق: مسحهم مع كل تحديث كان بيمسح كل حاجة
         المستخدم نزّلها بنفسه (٩٣ ميجا خطوط + السور). */
      if (KEEP_CACHES.indexOf(k) !== -1) continue;
      if (k === CACHE) continue;
      /* خطوط المصحف اللي اتخزنت وقت القراءة (من CDN) كانت بتضيع مع كل تحديث
         فالصفحة اللي المستخدم قراها مرة تتنزّل تاني. بننقلها للكاش الجديد
         بدل ما نمسحها — الملفات نفسها متغيّرتش، اللي بيتغيّر الـshell. */
      try {
        const oc = await caches.open(k);
        const reqs = await oc.keys();
        for (const r of reqs) {
          if (/quran\/hafs\/v2\/woff2\/p\d+\.woff2$/.test(r.url)) {
            const res = await oc.match(r);
            if (res) await fresh.put(r, res);
          }
        }
      } catch (e) {}
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Quran page fonts. The app asks for fonts/qcf/pN.woff2 (the copy the Android app
  // downloads to its own storage); on the web that file does not exist, so it is
  // served from quran.com's font CDN and kept, so a page read once opens offline.
  const m = url.pathname.match(/\/fonts\/qcf\/p(\d+)\.woff2$/);
  if (m) { event.respondWith(fontFor(m[1])); return; }
  if (url.hostname === 'static.qurancdn.com' && /\/p\d+\.woff2$/.test(url.pathname)) {
    event.respondWith(cacheFirst(req));
    return;
  }

  /* الصوت اللي المستخدم نزّله بنفسه: بيتقدّم من كاش التنزيل لو موجود */
  if (url.origin !== self.location.origin) {
    if (/\.mp3$/i.test(url.pathname)) {
      event.respondWith((async function () {
        try {
          const c = await caches.open('atr-offline-audio');
          const hit = await c.match(req.url);
          if (hit) return hit;
        } catch (e) {}
        return fetch(req);
      })());
    }
    return;
  }

  /* جداول أوقات الآيات بتتغيّر لوحدها من غير ما التطبيق يتغيّر: بتتقدّم من
     الشبكة الأول (no-store) وبتقع على الكاش لو مفيش نت. كده تبديل الجداول
     = رفع ملف data/ayah-times.js بس، من غير إعادة بناء bundle ولا كاش جديد. */
  if (/\/data\/ayah-times(-gq)?\.js$/.test(url.pathname)) {
    event.respondWith((async function () {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res && res.ok) { cache.put(req, res.clone()).catch(function () {}); return res; }
      } catch (e) {}
      const hit = await cache.match(req, { ignoreSearch: true });
      return hit || Response.error();
    })());
    return;
  }

  /* فيديو خلفية الجمعة: بيتقدّم من الكاش بعد أول مرة، والكاش بيتحفظ كامل
     (بنطلب الملف من غير Range عشان الكاش ما يتحفظش ناقصًا فيلفّ ناقص). */
  if (/\/jumua\.mp4$/.test(url.pathname)) {
    event.respondWith((async function () {
      const cache = await caches.open(CACHE);
      const key = url.origin + url.pathname;
      const hit = await cache.match(key);
      if (hit) return hit;
      try {
        const res = await fetch(key);
        if (res && res.status === 200) cache.put(key, res.clone()).catch(function () {});
        return res;
      } catch (e) {
        return (await cache.match(key)) || Response.error();
      }
    })());
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith((async function () {
      const cache = await caches.open(CACHE);
      const hit = await cache.match('./index.html');
      if (hit) {
        event.waitUntil(fetch(req).then(function (r) {
          if (r && r.ok) cache.put('./index.html', r.clone());
        }).catch(function () {}));
        return hit;
      }
      try { return await fetch(req); } catch (e) { return (await cache.match('./')) || Response.error(); }
    })());
    return;
  }

  /* الصور: تتقدّم من الكاش فورًا وتتحدّث في الخلفية، وبعدد محدود — الصور
     اللي بتتغير (كروت/خلفيات) ما تفضلش قديمة للأبد، والكاش ما يكبرش بلا سقف. */
  const isImg = /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(url.pathname);
  if (isImg) {
    event.respondWith((async function () {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req).then(function (r) {
        if (r && r.ok) { cache.put(req, r.clone()).then(function () { trimImages(cache); }).catch(function () {}); }
        return r;
      }).catch(function () { return null; });
      if (hit) { event.waitUntil(net); return hit; }
      const r = await net;
      return r || Response.error();
    })());
    return;
  }

  /* الملفات النصية (html/css/js) بتتقدّم من الشبكة الأول: الكاش-الأول كان
     بيخلّي جهاز المستخدم يفضل على نسخة قديمة من الستايل/الكود بعد كل تحديث.
     من غير نت بترجع للكاش، فالأوفلاين زي ما هو. */
  const isText = /\.(html|css|js|json|webmanifest)$/i.test(url.pathname) || url.pathname.endsWith('/');
  if (isText) {
    event.respondWith((async function () {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res && res.ok && res.status === 200) { cache.put(req, res.clone()).catch(function () {}); return res; }
      } catch (e) {}
      const hit = await cache.match(url.pathname.endsWith('/') ? url.pathname : req, { ignoreSearch: true });
      return hit || Response.error();
    })());
    return;
  }

  event.respondWith((async function () {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(url.pathname.endsWith('/') ? url.pathname : req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.status === 200) cache.put(req, res.clone());
      return res;
    } catch (e) {
      const fallback = await cache.match(req, { ignoreSearch: true });
      return fallback || Response.error();
    }
  })());
});
