const CACHE = 'atr-athar-v125';
/* كاش تنزيلات التلاوة على الويب (p36-downloads.js) — بيتحفظ بين التحديثات */
const OFFLINE_AUDIO = 'atr-offline-audio';
const SHELL = [
  "./",
  "./app.js",
  "./data/adhkar.js",
  "./data/asbab.js",
  "./data/audio_sizes.js",
  "./data/capitals.js",
  "./data/i18n-content.js",
  "./data/i18n-content-tr.js",
  "./data/i18n-content-it.js",
  "./data/i18n-content-es.js",
  "./data/i18n-hadith.js",
  "./data/i18n-hadith-tr.js",
  "./data/i18n-hadith-it.js",
  "./data/i18n-hadith-es.js",
  "./data/i18n-hadith-meta.js",
  "./data/i18n-ui.js",
  "./data/i18n-extra.js",
  "./data/i18n-new.js",
  "./data/seerah-en.js",
  "./data/seerah-p1.js",
  "./data/seerah-p2.js",
  "./data/seerah-p3.js",
  "./data/seerah-p4.js",
  "./data/seerah-p5.js",
  "./data/seerah-p6.js",
  "./data/seerah-p7.js",
  "./data/seerah-p8.js",
  "./data/i18n.js",
  "./data/hijri-uaq.js",
  "./data/tz.js",
  "./data/duas.js",
  "./data/hadith.js",
  "./data/mukhtasar.js",
  "./data/pages2.js",
  "./data/prayer.js",
  "./data/quran.js",
  "./data/seerah.js",
  "./data/asma.js",
  "./fonts.sha256",
  "./fonts/QuranText-Regular.ttf",
  "./fonts/Tajawal-Bold.ttf",
  "./fonts/Tajawal-ExtraBold.ttf",
  "./fonts/Tajawal-Medium.ttf",
  "./fonts/Tajawal-Regular.ttf",
  "./fonts/surahname.ttf",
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
  "./p11-onboard.js",
  "./p13-life.js",
  "./p14-notes-pro.js",
  "./p15-journal.js",
  "./p16-tasbih.js",
  "./p17-daily.js",
  "./p18-fast.js",
  "./p19-salah.js",
  "./p20-duas.js",
  "./p21-hadith.js",
  "./p22-seerah.js",
  "./p23-adhan.js",
  "./p24-backup.js",
  "./p25-qibla.js",
  "./p26-recitation.js",
  "./p27-search.js",
  "./p28-stats.js",
  "./p29-share.js",
  "./p30-asma.js",
  "./p31-pwa.js",
  "./p32-scene.js",
  "./p33-ui.js",
  "./p34-quran.js",
  "./p35-voice.js",
  "./p36-downloads.js",
  "./p37-tafsir.js",
  "./p39-mushaf-pro.js",
  "./p40-adhkar-pro.js",
  "./p41-tasbih-filter.js",
  "./p42-prayer-calendar.js",
  "./p43-habits-pro.js",
  "./p44-duas-pro.js",
  "./p45-fast-pro.js",
  "./p46-expenses-pro.js",
  "./data/ayah-times.js",
  "./audio/adhan5.mp3",   /* الافتراضي — الباقي بيتكاش عند أول تشغيل */
  "./audio/tadhkir.mp3",  /* نغمة التذكير قبل الصلاة (٩ ثواني) */
  "./p50-tasks-pro.js",
  "./p51-tasks-stats.js",
  "./p52-ar-fields.js",
  "./p53-tasks-week.js",
  "./p54-backup-merge.js",
  "./p55-nav-stack.js",
  "./p5-mushaf.js",
  "./p6-tools.js",
  "./p7-notes.js",
  "./p8-wallet.js",
  "./p9-settings.js",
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
const FONT_CAP = 120;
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
    await Promise.all(keys.map(function (k) {
      /* كاش التنزيلات (atr-offline-audio) مش بتاع نسخة معيّنة من التطبيق:
         مسحه مع كل تحديث كان بيمسح كل السور اللي المستخدم نزّلها */
      if (k === CACHE || k === OFFLINE_AUDIO) return null;
      return caches.delete(k);
    }));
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
