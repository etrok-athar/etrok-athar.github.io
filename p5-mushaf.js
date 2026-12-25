/* Khaled Yousry — المصحف: صفحات مصحف المدينة (١٥ سطر)، تلاوة، تفسير، بحث، ختمة */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  /* القراء: خالد اختار الستة عشر دول بالترتيب ده، والباقي من الـ٤٣ اتشال
     (خطة القراء، ديس ٢٠٢٦). الترتيب هنا هو ترتيب ظهورهم في القايمة. */
  var RECITERS = [
    { name: 'محمود خليل الحصري', dir: 'Husary_128kbps', short: 'الحصري', key: 'husary', br: 128 },
    { name: 'محمود خليل الحصري (مجوّد)', dir: 'Husary_128kbps_Mujawwad', short: 'الحصري مجوّد', key: 'husary-mj', br: 128 },
    { name: 'محمود خليل الحصري (المعلّم)', dir: 'Husary_Muallim_128kbps', short: 'الحصري المعلّم', key: 'husary-ml', br: 128 },
    { name: 'عبد الباسط عبد الصمد', dir: 'Abdul_Basit_Murattal_192kbps', short: 'عبد الباسط', key: 'basit', br: 192 },
    { name: 'عبد الباسط عبد الصمد (مجوّد)', dir: 'Abdul_Basit_Mujawwad_128kbps', short: 'عبد الباسط مجوّد', key: 'basit-mj', br: 128 },
    { name: 'محمد صديق المنشاوي', dir: 'Minshawy_Murattal_128kbps', short: 'المنشاوي', key: 'minshawi', br: 128 },
    { name: 'محمد صديق المنشاوي (مجوّد)', dir: 'Minshawy_Mujawwad_192kbps', short: 'المنشاوي مجوّد', key: 'minshawi-mj', br: 128 },
    { name: 'فارس عباد', dir: 'Fares_Abbad_64kbps', short: 'فارس عباد', key: 'fares', br: 64 },
    { name: 'خالد الجليل', dir: 'khalid-jalil', src: 'mp3quran', short: 'خالد الجليل', key: 'khalid-jalil', br: 128 },
    { name: 'ياسر الدوسري', dir: 'Yasser_Ad-Dussary_128kbps', short: 'الدوسري', key: 'dussary', br: 128 },
    { name: 'إسلام صبحي', dir: 'islam-sobhi', src: 'mp3quran', short: 'إسلام صبحي', key: 'islam-sobhi', br: 128 },
    { name: 'محمد الطبلاوي', dir: 'Mohammad_al_Tablaway_128kbps', short: 'الطبلاوي', key: 'tablawi', br: 128 },
    { name: 'محمد أيوب', dir: 'Muhammad_Ayyoub_128kbps', short: 'أيوب', key: 'ayyoub', br: 128 },
    { name: 'ماهر المعيقلي', dir: 'MaherAlMuaiqly128kbps', short: 'المعيقلي', key: 'maher', br: 128 },
    /* مصطفى إسماعيل: everyayah عنده ٧١ سورة بس من ١١٤ (الناقص ٣–٤٥)،
       فبقى من mp3quran بملف كامل لكل سورة (١١٤/١١٤) — سورة كاملة،
       يعني التشغيل بيبدأ من أول السورة ومفيش آية-بآية عنده */
    { name: 'مصطفى إسماعيل', dir: 'mustafa-ismail', src: 'mp3quran', short: 'مصطفى إسماعيل', key: 'mustafa-ismail', br: 128, timing: 'mustafa' },
    { name: 'أحمد بن علي العجمي', dir: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', short: 'العجمي', key: 'ajamy', br: 128 },
    /* سورة كاملة بتوقيت الآيات: نفس تسجيلات التطبيق، والسور اللي في ملف
       التوقيت بس هي المتاحة — الباقي مش بنعرضه عشان ما نظللش آية غلط */
    { name: 'فارس عباد (سورة كاملة)', dir: 'fares-abbad', src: 'mp3quran', short: 'فارس عباد', key: 'fares-surah', br: 64, timing: 'fares', have: [] }
  ];
  /* السور المتاحة لكل قارئ مؤقّت = مفاتيح ملف التوقيت نفسه */
  (function () {
    for (var i = 0; i < RECITERS.length; i++) {
      var r = RECITERS[i];
      if (r.timing && window.AYAH_TIMES && window.AYAH_TIMES[r.timing]) {
        r.have = Object.keys(window.AYAH_TIMES[r.timing]).map(function (k) { return +k; });
      }
    }
  })();
  /* ترتيب القايمة القديم (٤٣ قارئًا) — ما يتمسحش أبدًا: الإعداد المحفوظ عند
     الناس بيخزّن رقم القارئ في القايمة مش اسمه، والترحيل في app.js بيلاقي
     القارئ القديم بالترتيب ده ويحوّله للقايمة الجديدة، فاختيار القارئ ما يقلبش. */
  App.LEGACY_RECITER_DIRS = [
    'Husary_128kbps', 'Abdul_Basit_Murattal_192kbps', 'Minshawy_Murattal_128kbps',
    'Fares_Abbad_64kbps', 'Abdul_Basit_Mujawwad_128kbps', 'Husary_128kbps_Mujawwad',
    'Minshawy_Mujawwad_192kbps', 'Abdurrahmaan_As-Sudais_192kbps', 'MaherAlMuaiqly128kbps',
    'Saood_ash-Shuraym_128kbps', 'Abu_Bakr_Ash-Shaatree_128kbps', 'Mohammad_al_Tablaway_128kbps',
    'Yasser_Ad-Dussary_128kbps', 'Hudhaify_128kbps', 'Muhammad_Ayyoub_128kbps',
    'Abdullah_Basfar_192kbps', 'Hani_Rifai_192kbps', 'Alafasy_128kbps',
    'Abdullaah_3awwaad_Al-Juhaynee_128kbps', 'Abdullah_Matroud_128kbps', 'Ahmed_Neana_128kbps',
    'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', 'Akram_AlAlaqimy_128kbps',
    'Ali_Hajjaj_AlSuesy_128kbps', 'Ayman_Sowaid_64kbps', 'Ghamadi_40kbps',
    'Husary_Muallim_128kbps', 'Khaalid_Abdullaah_al-Qahtaanee_192kbps',
    'Muhammad_AbdulKareem_128kbps', 'Muhammad_Jibreel_128kbps', 'Muhsin_Al_Qasim_192kbps',
    'Mustafa_Ismail_48kbps', 'Nasser_Alqatami_128kbps', 'Sahl_Yassin_128kbps',
    'Salaah_AbdulRahman_Bukhatir_128kbps', 'Salah_Al_Budair_128kbps',
    'Abdul_Basit_Murattal_64kbps', 'khalid-jalil', 'islam-sobhi', 'ahmad-nufais',
    'saad-ezzaouit', 'omar-diaa-al-din', 'abdul-rahman-musaad'
  ];
  /* صور موثقة من ويكيميديا كومنز (المصدر والرخصة في التقرير) — اللي ملوش صورة موثقة بيفضل على علامة المصحف */
  var REC_IMG = {
    'Husary_128kbps': 'img/rec/husary.jpg',
    'Husary_128kbps_Mujawwad': 'img/rec/husary.jpg',
    'Abdul_Basit_Murattal_192kbps': 'img/rec/basit.jpg',
    'Abdul_Basit_Mujawwad_128kbps': 'img/rec/basit.jpg',
    'Minshawy_Murattal_128kbps': 'img/rec/minshawi.jpg',
    'Minshawy_Mujawwad_192kbps': 'img/rec/minshawi.jpg',
    'MaherAlMuaiqly128kbps': 'img/rec/maher.jpg',
    'Yasser_Ad-Dussary_128kbps': 'img/rec/dussary.jpg',
    'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net': 'img/rec/ajamy.jpg'
  };
  for (var _ri = 0; _ri < RECITERS.length; _ri++) {
    if (REC_IMG[RECITERS[_ri].dir]) RECITERS[_ri].img = REC_IMG[RECITERS[_ri].dir];
  }
  App.RECITERS = RECITERS;

  /* the overlay is an extra layer over the page, not a replacement for the
     page's own top strip and folio: it starts closed and opens on a tap */
  var chromeHidden = false, chromeLaidOut = false, chromeTimer = null;

  /* ---------- the surah cartouche ----------
     The band is Khaled's own reference, lifted from the page image he sent: the
     two end caps are his pixels, the middle is a plain field that may be
     stretched to any page width. The title is the Madani surah-name face the
     print uses (surah-name-v1: one glyph per surah at U+E001+number, and the
     word "سورة" at U+E000). Until that face is really in the document the row
     keeps the plain text chip, so a font that failed can never paint a row of
     private-use nonsense that still looks like a page. */
  var TITLE_FONT = 'MadaniTitle';
  /* Measured on his own page image: the title ink is 241 x 74 px inside a
     1079 x 101 band, so it is 73.3% of the band's height and 22.3% of its
     width. The face draws that title 3% wider than the print at the same ink
     height, so it is squeezed by this much to sit in the print's own box. */
  var TITLE_STRETCH = 0.97;
  var titleReady = false, titleInk = {};
  function titleGlyphs(su) {
    return String.fromCodePoint(0xE000 + su) + ' ' + String.fromCodePoint(0xE000);
  }
  /* ink height and width of one surah's title per 1 px of font size */
  function titleMetrics(su) {
    if (titleInk[su]) return titleInk[su];
    try {
      var cv = document.createElement('canvas'), c = cv.getContext('2d');
      if (!c) return null;
      c.font = '100px ' + TITLE_FONT;
      var m = c.measureText(titleGlyphs(su));
      var h = ((m.actualBoundingBoxAscent || 0) + (m.actualBoundingBoxDescent || 0)) / 100;
      var w = ((m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0)) / 100;
      if (!(h > 0.1) || !(w > 0.1)) return null;
      titleInk[su] = { h: h, w: w };
      return titleInk[su];
    } catch (e) { return null; }
  }
  function loadTitleFont() {
    if (!document.fonts || !document.fonts.load) return;
    document.fonts.load('32px ' + TITLE_FONT).then(function () {
      var ok = false;
      try { ok = document.fonts.check('32px ' + TITLE_FONT) && !!titleMetrics(7); } catch (e) { ok = false; }
      if (ok === titleReady) return;
      titleReady = ok;
      layCache = {}; lastDims = null;
      if (view === 'page') A.render();
    }).catch(function () {});
  }
  var view = 'index';       // index | page
  var page = 1;
  var query = '';
  var tab = 'sor';          // sor | juz | page | ayat | khatma
  var hits = [];
  var player = null;
  var playing = false;
  var TOTAL_PAGES = 604;
  var vkPage = null;        // verse_key -> page
  var dlRec = 0;            // reciter selected in the download tab

  function pad3(n) { return ('00' + n).slice(-3); }
  /* اسم السورة للعرض: بنوحّد علامات التشكيل القرآني (ۡ ۖ ۗ ٰ) لعلامات عربية
     قياسية (سكون/فتحة/كسرة)، لأن خط الواجهة ما بيعرفش يرصّ العلامات القرآنية
     فكانت الحروف بتتراكب (زي القاف في «الْقَدْرِ»). التشكيل بيفضل موجود. */
  function normMarks(nm) {
    if (App._ && App._.normName) return App._.normName(nm);
    return String(nm == null ? '' : nm)
      .replace(/\u0627\u0653/g, '\u0622')                    /* ا + مدّة = آ */
      .replace(/\u0671/g, '\u0627')                          /* ألف وصل = ألف */
      .replace(/[\u06D6-\u06ED]/g, function (m) { return m === '\u06E1' ? '\u0652' : ''; })
      .replace(/\u0670/g, '')                                /* ألف صغيرة فوق */
      .replace(/[\u0653-\u0655]/g, '')
      .replace(/\u0640/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  App.normMarks = normMarks;
  function surahName(i) { return normMarks(window.QURAN.s[i][0]); }
  function ayahCount(i) { return window.QURAN.s[i][2]; }

  function sName(i) {
    var n = surahName(i) || '';
    var t = n.split(' ');
    if (t.length > 1) {
      var w0 = t[0].replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
      if (w0 === '\u0633\u0648\u0631\u0629') return t.slice(1).join(' ');
    }
    return n;
  }
  function pageSurahs(p) {
    var P = pages().p[p];
    if (!P) return [];
    var first = +vksOfLine(firstAyahRow(P))[0].split(':')[0];
    var lastVk = vksOfLine(lastAyahRow(P));
    var last = +lastVk[lastVk.length - 1].split(':')[0];
    return [first, last];
  }
  function surahsStartingAt(p) {
    var P = pages().p[p];
    if (!P) return [];
    var seen = {}, out = [];
    for (var i = 0; i < P.l.length; i++) {
      var vk = vksOfLine(P.l[i]);
      for (var k = 0; k < vk.length; k++) {
        var parts = vk[k].split(':');
        if (+parts[1] === 1 && !seen[parts[0]]) { seen[parts[0]] = 1; out.push(+parts[0]); }
      }
    }
    return out;
  }
  function pageLabel(p) {
    var r = pageSurahs(p);
    if (!r.length) return '';
    var starts = surahsStartingAt(p);
    if (p === 1) return 'سورة ' + sName(0);
    var out = [];
    if (starts.length) {
      if (r[0] !== starts[0]) out.push('آخر سورة ' + sName(r[0] - 1));
      out.push('أول صفحة في سورة ' + starts.map(function (s) { return sName(s - 1); }).join(' و'));
    } else {
      out.push('سورة ' + sName(r[0] - 1));
    }
    return out.join(' · ');
  }
  function mk() {
    var st = S();
    if (!st.mushaf) st.mushaf = { mark: null, khatma: { days: 30, pages: 0, start: '' } };
    if (!st.mushaf.khatma) st.mushaf.khatma = { days: 30, pages: 0, start: '' };
    return st.mushaf;
  }
  function pages() { return window.PAGES2 || window.PAGES; }
  App.mushafPage = function () { return page; };   /* the page he is reading */

  /* ---------- موضع القراءة والمرجعيات (مراجعة ١٩ ديسمبر ٢٠٢٦) ----------
     سجلان منفصلان كما طُلب: سجل واحد لآخر موضع (صفحة واحدة بتتحدث)،
     وسجل تاني للمرجعيات (مجموعة صفحات اختارها). تغيير أحدهما لا يمس التاني.
     كل واحد مربوط بمعرّف نسخة المصحف، فلو النسخة اتغيرت الموضع القديم مايتفتحش. */
  var EDITION = 'madinah-604-v1';
  App.MUSHAF_EDITION = EDITION;
  function qStore() {
    var st = S();
    if (!st.quran) st.quran = {};
    var q = st.quran;
    if (!q.marks) q.marks = [];
    if (!q.migrated) {
      /* العلامة الواحدة القديمة تتحول لمرجعية بدل ما تضيع */
      var old = st.mushaf && st.mushaf.mark;
      if (old && old.page) {
        q.marks.push({ id: 'bm-' + old.page + '-' + (old.date || ''), editionId: EDITION, pageNumber: old.page, createdAt: old.date || '' });
      }
      q.migrated = true;
    }
    return q;
  }
  function validPage(n) { n = n | 0; return n >= 1 && n <= TOTAL_PAGES ? n : 0; }
  function isMarked(p) {
    var q = qStore();
    for (var i = 0; i < q.marks.length; i++) {
      if (q.marks[i].editionId === EDITION && q.marks[i].pageNumber === (p | 0)) return true;
    }
    return false;
  }
  /* ---------- المرجعيات: الاسم والوقت النسبي ----------
     الاسم بيتولد من السورة اللي الصفحة جواها + رقم الصفحة، وبنجرّد التشكيل
     عشان الاسم يتقري بخط الواجهة من غير ما العلامات تتلخبط. */
  var PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>';
  function plainName(nm) {
    return String(nm || '')
      .replace(/\u0627\u0653/g, '\u0622')          /* ا + مدّة = آ (آل عمران) */
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/\u0671/g, 'ا').replace(/\s+/g, ' ').trim();
  }
  /* فهرس السورة اللي الصفحة جواها (٠ = الفاتحة). لاحظ إن surahOfPage الموجودة
     تحت بترجّع أرقام السور اللي على الصفحة، فدي حاجة تانية. */
  function surahIdxOfPage(p) {
    var S = (pages() && pages().s) || [], idx = 0;
    for (var i = 0; i < S.length; i++) if (S[i] <= (p | 0)) idx = i;
    return idx;
  }
  function markLabel(p) {
    var nm = window.QURAN && window.QURAN.s ? plainName(window.QURAN.s[surahIdxOfPage(p)][0]) : '';
    return (nm ? nm + ' · ' : '') + 'صفحة ' + A.arNum(p);
  }
  /* الوقت النسبي: اليوم / أمس / قبل يومين / قبل N أيام / قبل أسبوع / قبل أسبوعين /
     قبل N أسابيع / قبل شهر، وبعد شهرين التاريخ العادي */
  function relLabel(at, fallback) {
    if (!at) return fallback || '';
    var d = new Date(at);
    if (isNaN(d.getTime())) return fallback || '';
    var t = new Date();
    var n = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) -
      new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (n <= 0) return 'اليوم';
    if (n === 1) return 'أمس';
    if (n === 2) return 'قبل يومين';
    if (n <= 6) return 'قبل ' + A.arNum(n) + ' أيام';
    if (n <= 13) return 'قبل أسبوع';
    if (n <= 20) return 'قبل أسبوعين';
    if (n <= 29) return 'قبل ' + A.arNum(Math.floor(n / 7)) + ' أسابيع';
    if (n <= 59) return 'قبل شهر';
    return fallback || A.dateLabel(d);
  }
  /* الأحدث فوق: اللي ليه وقت يتقدم، والقديم اللي مالوش وقت يفضل بترتيبه */
  function marksSorted() {
    return qStore().marks.filter(function (m) { return m.editionId === EDITION; })
      .slice().sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
  }
  function markRowHTML(m, opts) {
    opts = opts || {};
    var name = m.name || markLabel(m.pageNumber);
    if (name.indexOf('صفحة') < 0) name += ' · صفحة ' + A.arNum(m.pageNumber);
    var when = relLabel(m.at, m.createdAt);
    var arg = App._.esc(JSON.stringify([m.pageNumber]));
    return '<div class="srow bmrow">' +
      '<span data-act="' + (opts.openAct || 'openPage') + '" data-arg="' + (opts.openAct ? m.pageNumber : arg) + '" style="flex:1;min-width:0;cursor:pointer">' +
        '<div class="bm-name">' + A.esc(name) + '</div>' +
        (m.note ? '<div class="bm-note">' + A.esc(m.note) + '</div>' : '') +
        (when ? '<div class="bm-time">' + A.esc(when) + '</div>' : '') +
      '</span>' +
      '<button class="bm-ic" data-act="markEdit" data-arg="' + arg + '" aria-label="تعديل المرجعية" title="تعديل المرجعية">' + PEN + '</button>' +
      '<button class="bm-ic on" data-act="unmarkPage" data-arg="' + arg + '" aria-label="شيل المرجعية" title="شيل المرجعية">' + A.IC.markOn + '</button>' +
    '</div>';
  }

  function savedPos() {
    var q = qStore();
    if (!q.pos || q.pos.editionId !== EDITION) return 0;
    return validPage(q.pos.pageNumber);
  }
  /* الحفظ بعد ما الانتقال يستقر، مش مع كل رفّة إصبع */
  var posTimer = null;
  function saveReadPos() {
    if (view !== 'page') return;
    if (posTimer) clearTimeout(posTimer);
    posTimer = setTimeout(function () {
      posTimer = null;
      if (view !== 'page') return;
      var n = validPage(page);
      if (!n) return;
      var q = qStore();
      q.pos = { pageNumber: n, editionId: EDITION, updatedAt: Date.now() };
      try { A.save(); } catch (e) {}
    }, 260);
  }
  /* فتح المصحف: القارئ على طول، على آخر موضع، وأول مرة على أول صفحة */
  App.mushafOpenLast = function () {
    view = 'page';
    page = savedPos() || 1;
    return true;
  };
  function lineWords(line) {
    if (typeof line[0] !== 'string' || !line[0]) return null;
    return line[0].split(' ');
  }
  /* A page's rows are the print's own lines: ayah lines, plus a row for the
     surah name and one for the basmalah where the print has them. Only ayah
     rows carry words, so verse lookups skip the rest. */
  function firstAyahRow(P) {
    for (var i = 0; i < P.l.length; i++) if (vksOfLine(P.l[i]).length) return P.l[i];
    return P.l[0];
  }
  function lastAyahRow(P) {
    for (var i = P.l.length - 1; i >= 0; i--) if (vksOfLine(P.l[i]).length) return P.l[i];
    return P.l[P.l.length - 1];
  }
  /* The Madinah print is a 15-line grid, and its two opening pages are the
     exception: they carry 8 lines and fill the same box with larger type. */
  function gridRows(p) { return (p === 1 || p === 2) ? 8 : 15; }
  var BSM = null;
  function basmalaCodes() {
    if (BSM) return BSM;
    try {
      var ws = lineWords(firstAyahRow(pages().p[1]));
      BSM = ws.slice(0, 4).join(' ');
    } catch (e) { BSM = ''; }
    return BSM;
  }
  function startsWithBasmala(ws) {
    var b = basmalaCodes();
    if (!b || !ws || ws.length < 4) return false;
    return ws.slice(0, 4).join(' ') === b;
  }
  function vksOfLine(line) {
    var ws = lineWords(line) || [], runs = line[1] || [], ri = 0, used = 0, out = [];
    for (var k = 0; k < ws.length; k++) {
      while (ri < runs.length - 1 && used >= runs[ri][2]) { ri++; used = 0; }
      var r = runs[ri] || [0, 0, 1];
      out.push(r[0] + ':' + r[1]);
      used++;
    }
    return out;
  }

  function buildVkMap() {
    if (vkPage) return vkPage;
    vkPage = {};
    var P = pages().p;
    for (var p = 1; p <= TOTAL_PAGES; p++) {
      var lines = P[p].l;
      for (var i = 0; i < lines.length; i++) {
        var vk = vksOfLine(lines[i]);
        for (var j = 0; j < vk.length; j++) if (!vkPage[vk[j]]) vkPage[vk[j]] = p;
      }
    }
    return vkPage;
  }
  function pageOfVerse(vk) { return buildVkMap()[vk] || 1; }

  function surahOfPage(p) {
    var P = pages().p[p];
    var out = [], seen = {};
    for (var i = 0; i < P.l.length; i++) {
      var vk = vksOfLine(P.l[i]);
      for (var j = 0; j < vk.length; j++) {
        var s = +vk[j].split(':')[0];
        if (!seen[s]) { seen[s] = 1; out.push(s); }
      }
    }
    return out;
  }

  /* ---------- audio ---------- */
  /* A downloaded ayah is served by the app itself on the same host as the page,
     so the gapless engine can fetch() it; otherwise it comes from the CDN. */
  var APP_HOST = 'https://app.local/';
  /* one file per surah: mp3quran.net and way2quran.com both number the surahs
     the way the mushaf does, so the address is the surah number, padded. */
  function isSurahMode(rec) { return !!(RECITERS[rec] && RECITERS[rec].src); }
  function surahUrl(rec, s) {
    var r = RECITERS[rec] || {}, n = pad3(s + 1);
    if (r.src === 'mp3quran') return 'https://cdn.mp3quran.net/audio/' + r.dir + '/r1/' + n + '.mp3';
    if (r.src === 'w2q') return 'https://media.way2quran.com/' + r.dir + '/hafs-an-asim/' + n + '.mp3';
    return '';
  }
  function surahAvailable(rec, s) {
    var r = RECITERS[rec];
    if (!r || !r.src || !r.have) return true;
    return r.have.indexOf(s + 1) >= 0;
  }
  function surahCount(rec) {
    var r = RECITERS[rec];
    if (!r || !r.src) return 114;
    return r.have ? r.have.length : 114;
  }
  function urlFor(rec, s, a) {
    if (isSurahMode(rec)) {
      return localFile(rec, s, 0) ? APP_HOST + 'audio/' + RECITERS[rec].dir + '/' + pad3(s + 1) + '.mp3' : surahUrl(rec, s);
    }
    var name = RECITERS[rec].dir + '/' + pad3(s + 1) + pad3(a + 1) + '.mp3';
    if (localFile(rec, s, a)) return APP_HOST + 'audio/' + name;
    return 'https://everyayah.com/data/' + name;
  }
  function bridge() { return (typeof window.Android !== 'undefined' && window.Android.dlScan) ? window.Android : null; }
  function localFile(rec, s, a) {
    var b = bridge();
    if (!b) return '';
    try { return b.dlLocal(RECITERS[rec].dir, s + 1, isSurahMode(rec) ? 0 : a + 1) || ''; } catch (e) { return ''; }
  }
  var dlFiles = {};       /* recDir -> {surah: count} */
  var dlJobs = {};        /* "rec|surah" -> state */
  var dlTimer = null;
  function dlRefresh() {
    var b = bridge();
    if (!b) { dlFiles = {}; return; }
    try { dlFiles = JSON.parse(b.dlScan() || '{}'); } catch (e) { dlFiles = {}; }
  }
  /* a job that ends used to vanish from the list silently, so a download that
     failed looked exactly like one that never started. The app now keeps the
     result of each finished job and says what went wrong. */
  function dlReportFinished(keys) {
    var b = bridge();
    if (!b || !b.dlLast || !keys.length) return;
    var res = {};
    try { res = JSON.parse(b.dlLast() || '{}') || {}; } catch (e) { res = {}; }
    var msgs = [];
    for (var i = 0; i < keys.length; i++) {
      var v = res[keys[i]];
      if (!v || v.indexOf('fail|') !== 0) continue;
      var why = v.substring(5), parts = String(keys[i]).split('|');
      var nm = surahName((+parts[1]) - 1);
      var txt = why.indexOf('http') === 0 ? 'الخادم رد بـ' + A.arNum(why.replace(/^http\s*/, ''))
        : why.indexOf('not audio') === 0 ? 'الملف ليس صوتًا'
        : why.indexOf('timeout') >= 0 ? 'انتهت مهلة الاتصال'
        : 'خطأ في الشبكة';
      msgs.push(nm + ': ' + txt);
    }
    if (msgs.length) A.toast('تعذّر تنزيل ' + msgs.slice(0, 2).join(' · '));
  }
  function dlPoll() {
    var b = bridge();
    if (!b) return;
    var jobs = [];
    try { jobs = JSON.parse(b.dlState() || '[]'); } catch (e) { jobs = []; }
    var prior = dlJobs;
    dlJobs = {};
    for (var i = 0; i < jobs.length; i++) dlJobs[jobs[i].key] = jobs[i];
    var gone = Object.keys(prior).filter(function(k){ return !dlJobs[k]; });
    if (gone.length) { dlReportFinished(gone); dlRefresh(); }
    if (!jobs.length && dlTimer) { clearInterval(dlTimer); dlTimer = null; dlRefresh(); }
    else if (jobs.length && !dlTimer) dlTimer = setInterval(dlPoll, 450);
    if (view === 'index' && tab === 'dl') dlPaint();
  }
  /* repaint only the download rows, never the whole screen */
  function dlPaint() {
    var list = document.querySelector('.dllist');
    if (!list) return;
    for (var s2 = 1; s2 <= 114; s2++) {
      var old = list.children[s2 - 1], html = dlSurahRow(dlRec,s2);
      if (old && old._dlHtml === html) continue;
      if (!old) list.insertAdjacentHTML('beforeend',html);
      else if (old.outerHTML !== html) old.outerHTML = html;
      list.children[s2 - 1]._dlHtml = html;
    }
    var sum = document.getElementById('dl-rec-count');
    if (sum) sum.textContent = dlSummary(dlRec);
    var all = document.getElementById('dl-rec-all');
    if (all) { all.textContent = dlAnyJob(dlRec) ? 'إيقاف التحميل' : dlAllLabel(dlRec); all.disabled = !dlAnyJob(dlRec) && !dlPending(dlRec); }
  }
  function dlAyahs(rec, surah) {
    var coverage = (window.AUDIO_PARTIAL || {})[RECITERS[rec].dir];
    return coverage ? (coverage[surah] || []) : null;
  }
  function dlHave(rec, surah) { return (dlFiles[RECITERS[rec].dir] || {})[String(surah)] || 0; }
  function dlNeed(rec, surah) {
    if (isSurahMode(rec)) return 1;
    var entries = dlAyahs(rec, surah);
    return entries ? entries.length : ayahCount(surah - 1);
  }
  function dlIsFullSurah(rec, surah, need) { return isSurahMode(rec) || need === ayahCount(surah - 1); }
  function dlCoverage(rec) {
    var n = 0; for (var i=1;i<=114;i++) { var need = dlNeed(rec, i); if (need && dlIsFullSurah(rec,i,need)) n++; } return n;
  }
  function dlCompleted(rec) {
    var n=0; for (var i=1;i<=114;i++){ var need = dlNeed(rec,i); if(need && dlIsFullSurah(rec,i,need) && dlHave(rec,i)>=need) n++; } return n;
  }
  function dlPending(rec) {
    for (var i=1;i<=114;i++) if (dlHave(rec,i)<dlNeed(rec,i)) return true;
    return false;
  }
  function dlSummary(rec) { return A.arNum(dlCompleted(rec)) + ' من ' + A.arNum(dlCoverage(rec)) + ' سورة كاملة محفوظة'; }
  function dlAllLabel(rec) { return dlCoverage(rec) === 114 ? 'تنزيل الكل' : 'تنزيل المتاح'; }
  function dlAnyJob(rec) {
    var prefix = RECITERS[rec].dir + '|'; return Object.keys(dlJobs).some(function(k){ return k.indexOf(prefix) === 0; });
  }
  function dlSpace(b, bytes) {
    if (b.dlFree && b.dlFree() < bytes) { A.toast('لا تكفي مساحة التخزين. اختر سورًا أقل أو احذف تنزيلات سابقة.'); return false; }
    return true;
  }
  function dlQueue(b, rec, surah) {
    var dir = RECITERS[rec].dir, urls = [];
    var need = dlNeed(rec, surah);
    if (!need || dlHave(rec,surah) >= need || dlJobs[dir + '|' + surah]) return false;
    if (isSurahMode(rec)) urls.push(surahUrl(rec, surah - 1));
    else {
      var entries = dlAyahs(rec, surah);
      for (var i=0;i<need;i++) urls.push('https://everyayah.com/data/' + dir + '/' + pad3(surah) + pad3(entries ? entries[i] : i + 1) + '.mp3');
    }
    try { return !!b.dlEnqueue(dir, surah, JSON.stringify(urls)); } catch(e) { return false; }
  }
  function dlWatch() { if (!dlTimer) dlTimer = setInterval(dlPoll, 450); dlPoll(); }
  function dlStart(rec, surah) {
    var b = bridge(); if (!b) { A.toast('التنزيل متاح داخل التطبيق فقط'); return; }
    dlRefresh();
    if (!dlHave(rec,surah) && !dlSpace(b, surahBytes(rec,surah))) return;
    if (dlQueue(b,rec,surah)) { dlWatch(); A.toast('بدأ تحميل ' + surahName(surah - 1)); }
    else A.toast('التنزيل غير متاح أو بدأ بالفعل');
  }
  function dlDel(rec, surah) {
    var b = bridge(); if (!b) return;
    var ok = false; try { ok = b.dlDelete(RECITERS[rec].dir, surah); } catch(e) {}
    dlRefresh(); dlPoll(); A.toast(ok ? 'حُذف التنزيل من الجهاز' : 'تعذّر حذف التنزيل');
  }
  App.dlStart = dlStart; App.dlDel = dlDel;
  App.dlCancelOne = function (rec,surah) {
    var b=bridge(); if (!b) return; b.dlCancel(RECITERS[rec].dir,surah); dlPoll();
  };
  App.dlAll = function (rec) {
    var b=bridge(); if (!b) { A.toast('التنزيل متاح داخل التطبيق فقط'); return; }
    if (dlAnyJob(rec)) { App.dlStopAll(rec); return; }
    dlRefresh();
    var cap=0, prior=false;
    for(var i=1;i<=114;i++){ var have=dlHave(rec,i), need=dlNeed(rec,i); if(have<need){ cap+=surahBytes(rec,i); if(have) prior=true; } }
    if (!cap) { A.toast('كل المتاح محفوظ بالفعل'); return; }
    if (!prior && !dlSpace(b,cap)) return;
    var did=false;
    for (var j=1;j<=114;j++) if (dlQueue(b,rec,j)) did=true;
    if (did) { dlWatch(); A.toast('بدأ تحميل السور المتاحة للقارئ'); }
    else A.toast('تعذّر بدء التنزيل');
  };
  App.dlStopAll = function (rec) {
    var b=bridge(); if(!b) return;
    for(var n=1;n<=114;n++) b.dlCancel(RECITERS[rec].dir,n);
    dlPoll(); A.toast('أُوقفت طلبات التنزيل. لا تزال الملفات المكتملة محفوظة.');
  };
  function humanSize(b) {
    if (!b) return '—';
    if (b >= 1073741824) {
      var gb = b / 1073741824;
      /* رقم واحد بعد العلامة: «٢٫٣» كانت بتتقري كأنها وقت «٢:٣٠» */
      return A.arDigits(gb >= 10 ? Math.round(gb) : gb.toFixed(1)) + ' جيجا بايت';
    }
    if (b >= 1048576) return A.arDigits(Math.round(b / 1048576)) + ' ميبي بايت';
    return A.arDigits(Math.round(b / 1024)) + ' ك.ب';
  }
  function surahBytes(rec, surah) {
    var ar = (window.AUDIO_SIZES || {})[RECITERS[rec].dir];
    return ar ? ar[surah - 1] || 0 : 0;
  }
  function recBytes(rec) {
    var t=0; for(var i=1;i<=114;i++) t+=surahBytes(rec,i); return t;
  }
  function dlSurahRow(rec, s2) {
    var dir=RECITERS[rec].dir, have=dlHave(rec,s2), need=dlNeed(rec,s2);
    var full = need && dlIsFullSurah(rec,s2,need);
    var detail = isSurahMode(rec) ? 'سورة كاملة' : A.arNum(need) + ' آية';
    if (need && !full) detail += ' متاحة من ' + A.arNum(ayahCount(s2 - 1));
    var meta = A.arNum(s2) + ' · ' + detail + ' · ' + humanSize(surahBytes(rec,s2));
    if (!need) {
      return '<div class="dlrow un"><div class="dln"><b>' + A.esc(surahName(s2 - 1)) + '</b>' +
        '<span>' + A.arNum(s2) + ' · غير متاحة لدى هذا القارئ</span></div></div>';
    }
    var on = !!(player && playing && player.rec === rec && player.s === (s2 - 1));
    var play = '<button class="dlplay' + (on ? ' on' : '') + '" data-act="dlPlay" data-arg="' + App._.esc(JSON.stringify([rec,s2])) + '">' +
      (on ? A.IC.pause : A.IC.play) + '</button>';
    var job = dlJobs[dir + '|' + s2];
    var state;
    if (job) {
      var bytes = surahBytes(rec,s2);
      var pct = bytes ? Math.min(99, Math.round(100 * (job.bytes || 0) / bytes)) : 0;
      state = '<div class="dlp" role="progressbar" aria-label="تقدّم التحميل" aria-valuenow="' + pct + '"><div class="dlbar"><i style="width:' + pct + '%"></i></div><span>' + A.arNum(pct) + '٪</span></div>' +
        '<button class="dlb" data-act="dlCancelOne" data-arg="' + App._.esc(JSON.stringify([rec,s2])) + '"' + (job.cancelled ? ' disabled>جارٍ الإيقاف…' : '>إيقاف') + '</button>';
    } else {
      var del = '<button class="dlb" data-act="dlDel" data-arg="' + App._.esc(JSON.stringify([rec,s2])) + '" aria-label="حذف التنزيل">حذف</button>';
      if (have >= need) state = '<span class="dlb ok">' + A.IC.check + (full ? ' محفوظة' : ' المتاح محفوظ') + '</span>' + del;
      else state = '<button class="dlb" data-act="dlStart" data-arg="' + App._.esc(JSON.stringify([rec,s2])) + '">' + A.IC.dl + (have ? ' متابعة' : ' تحميل') + '</button>' + (have ? del : '');
    }
    return '<div class="dlrow"><div class="dln"><b>' + A.esc(surahName(s2 - 1)) + '</b><span>' + meta + '</span></div>' +
      '<div class="dlacts">' + play + state + '</div></div>';
  }
  /* hearing the surah before (or instead of) downloading it */
  App.dlPlay = function (rec, s2) {
    if (player && playing && player.rec === rec && player.s === (s2 - 1)) { stopAudio(); A.render(); return; }
    playAyah(s2 - 1, 0, rec, 'quran');
    A.render();
  };
  /* ---------- page fonts on the device ---------- */
  /* One download of the 604 page fonts makes the mushaf readable offline. Until
     it finishes the pages keep coming from the network exactly as before. */
  var fontUi = { st: null, timer: null, busy: false };
  function humanMB(b) { return (b / 1048576).toFixed(1); }
  function fontCard() {
    var st = fontUi.st || {};
    var total = st.totalBytes || 97748500, got = st.bytes || 0;
    /* the count comes from the hash check, never from file length: a file that
       merely has the right size is not the page's font, and a card that says
       the mushaf is ready has to be true */
    var have = st.count || 0;
    var verified = st.verified === true;
    var pct = Math.max(0, Math.min(100, Math.round(100 * got / total)));
    var left = Math.max(0, total - got);
    var body;
    if (!verified && !st.running) {
      body = '<div class="muted" style="font-size:12px">جارٍ التحقق من الملفات على الجهاز…</div>';
    } else if (verified && have >= 604) {
      body = '<div class="muted" style="font-size:12px">الخطوط محفوظة على جهازك · ' + humanMB(total) +
        ' ميبي بايت · المصحف متاح من دون إنترنت</div>';
    } else if (st.running && st.phase === 'counting') {
      body = '<div class="muted" style="font-size:12px">جارٍ التحقق من الملفات على الجهاز…</div>';
    } else if (st.running && (st.phase === 'verifying' || !verified)) {
      body = '<div class="fbar"><i style="width:100%"></i></div>' +
        '<div class="muted" style="font-size:12px">جارٍ التحقق من جميع الملفات…</div>';
    } else if (st.running) {
      body = '<div class="fbar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="muted" style="font-size:12px">' + A.arNum(pct) + '٪ · تم التنزيل ' + humanMB(got) +
        ' من ' + humanMB(total) + ' ميبي بايت · متبقٍّ ' + humanMB(left) + ' ميبي بايت</div>' +
        '<button class="dlb" style="margin-top:8px" data-act="fontStop" data-arg="[]">إيقاف مؤقت</button>';
    } else if (have > 0) {
      body = '<div class="fbar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="muted" style="font-size:12px">متابعة: ' + A.arNum(have) + ' من ٦٠٤ صفحة · متبقٍّ ' +
        humanMB(left) + ' ميبي بايت</div>' +
        '<button class="dlb" style="margin-top:8px" data-act="fontStart" data-arg="[]">متابعة التنزيل</button>';
    } else {
      body = '<div class="muted" style="font-size:12px;line-height:1.7">يلزم تنزيل خطوط صفحات المصحف مرة واحدة · ' +
        humanMB(total) + ' ميبي بايت · تُحفظ على جهازك وتعمل بعدها من دون إنترنت</div>' +
        '<button class="dlb" style="margin-top:8px" data-act="fontStart" data-arg="[]">تنزيل المصحف</button>';
    }
    return '<div class="card" id="fontcard"><div class="dlsum"><div><b>خطوط المصحف</b>' +
      '<div class="muted" style="font-size:11.5px">' + A.arNum(have) + ' من ٦٠٤ صفحة جاهزة</div></div></div>' +
      body + '</div>';
  }
  function fontRepaint() {
    var el = document.getElementById('fontcard');
    if (!el) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = fontCard();
    if (tmp.firstElementChild) el.parentNode.replaceChild(tmp.firstElementChild, el);
  }
  App.fontRefresh = function () {
    var b = fontBridge();
    if (!b) { fontUi.st = null; return; }
    try { fontUi.st = JSON.parse(b.fontDlState()); } catch (e) { fontUi.st = null; }
    try {
      var sc = JSON.parse(b.fontScan());
      if (fontUi.st) { fontUi.st.count = sc.count; fontUi.st.verified = sc.verified === true; }
      /* a page that failed before may have its font on disk now */
      if (sc.count > 0) {
        for (var k in fontState) if (fontState[k] === 'fail') delete fontState[k];
        if (sc.count >= 604) { layCache = {}; lastDims = null; }
      }
    } catch (e) {}
  };
  App.fontStart = function () {
    var b = fontBridge();
    if (!b) { A.toast('التنزيل متاح على أندرويد فقط'); return; }
    try { b.fontDlStart(); } catch (e) {}
    fontPoll(true);
  };
  App.fontStop = function () {
    var b = fontBridge();
    if (b) { try { b.fontDlCancel(); } catch (e) {} }
    fontPoll(true);
  };
  function fontPoll(force) {
    if (fontUi.timer) return;
    fontUi.timer = setInterval(function () {
      App.fontRefresh();
      fontRepaint();
      var st = fontUi.st;
      if (!st || (!st.running && st.verified === true && !force)) {
        clearInterval(fontUi.timer); fontUi.timer = null;
      }
      force = false;
    }, 900);
    App.fontRefresh(); fontRepaint();
  }

  function dlHTML() {
    if (!fontUi.st) App.fontRefresh();
    /* على الويب مفيش جسر أندرويد: التنزيل بيمشي بكاش المتصفح */
    var webDl = (typeof bridge === 'function' && !bridge() && App.dlWeb)
      ? '<div class="card" style="background:var(--teal-tint)"><div style="font-size:13.5px;font-weight:800;margin-bottom:4px">تنزيل للأوفلاين على الويب</div>' +
        '<div class="muted" style="font-size:12px;line-height:1.8">بنحفظ التلاوة في المتصفح نفسه، وتشتغل بعدها من غير إنترنت. القارئ اللي ملفه سورة كاملة بس.</div>' +
        '<button class="btn-teal" style="width:100%;margin-top:8px" data-act="dlWebOpen">افتح مدير التنزيل</button></div>'
      : '';
    var head = webDl + '<div class="chips" style="margin-top:4px">' + RECITERS.map(function (r, i) {
      return '<button class="chip' + (dlRec === i ? ' on' : '') + '" data-act="dlPick" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + r.short + '</button>';
    }).join('') + '</div>' +
      '<div class="card"><div class="dlsum"><div><div class="dlhname">' + RECITERS[dlRec].name + '</div>' +
      '<div class="dlhsub" id="dl-rec-count">' + dlSummary(dlRec) + '</div>' +
      '<div class="dlhsub">حجم ' + (dlCoverage(dlRec) === 114 ? 'المصحف الكامل' : 'التلاوات المتاحة') + ': ' + humanSize(recBytes(dlRec)) + '</div></div>' +
      '<button class="dlb" id="dl-rec-all" data-act="dlAll" data-arg="' + App._.esc(JSON.stringify([dlRec])) + '"' + (!dlPending(dlRec) && !dlAnyJob(dlRec) ? ' disabled' : '') + '>' + (dlAnyJob(dlRec) ? 'إيقاف التحميل' : dlAllLabel(dlRec)) + '</button></div>' +
      '<div class="dlsum" style="margin-top:8px"><div class="muted" style="font-size:12px">القارئ الذي يبدأ به تشغيل التلاوة</div>' +
      '<button class="chip' + ((S().settings.reciter === dlRec) ? ' on' : '') + '" data-act="dlDefault" data-arg="' + App._.esc(JSON.stringify([dlRec])) + '">' +
        ((S().settings.reciter === dlRec) ? '✓ افتراضي' : 'عيّنه قارئًا افتراضيًا') + '</button></div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">يُفضّل التنزيل عبر واي فاي. تُشغّل التلاوات المحفوظة من الجهاز، وتُبثّ التلاوات الأخرى عند الاتصال بالإنترنت إن توفّرت.</div></div>';
    var rows = '';
    for (var s2 = 1; s2 <= 114; s2++) rows += dlSurahRow(dlRec, s2);
    return fontCard() + head +
      '<div class="dlhint">▶ استمع إلى السورة قبل تنزيلها · زر التنزيل يحفظها على جهازك</div>' +
      '<div class="dllist">' + rows + '</div>';
  }
  App.dlPick = function (i) { dlRec = i; dlRefresh(); A.render(); };
  App.dlDefault = function (i) { S().settings.reciter = i; A.save(); A.render(); A.toast('عُيّن القارئ الافتراضي'); };
  /* ---------- recitation engine: gapless scheduled playback ----------
     Every ayah is decoded ahead of time and started on ONE AudioContext at the
     exact sample where the previous one ends, so there is no seam between ayat.
     Swapping the src of an <audio> element between two files always leaves a gap
     of a few tens of milliseconds, and that gap is what was heard after every
     ayah.

     The single-instance guard from 1.7.12 is kept, because two streams a few
     milliseconds apart is a comb filter and that is heard as buzzing: one
     context for the whole app, one scheduler, one playback token. Every start
     bumps the token and stops every scheduled source and every element, and any
     callback queued by an older start sees a stale token and does nothing. The
     reciter is part of the element match, so a switch can never reuse the
     previous sheikh's preloaded file.

     If Web Audio is missing, a buffer will not decode, or the next ayah is not
     ready when the current one ends, that ayah plays on the native element
     rather than the recitation going silent. */
  var MODE_LABEL = { one: 'آية واحدة', ayah: 'هذه الآية فقط', surah: 'سورة واحدة', quran: 'متواصل' };

  var AC = null;                       /* the one recitation AudioContext */
  function acCtx() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { AC = new C(); } catch (e) { return null; }
    }
    if (AC.state === 'suspended' && playing) { try { AC.resume(); } catch (e) {} }
    return AC;
  }

  var PB = { tok: 0 };                 /* single-instance playback token */
  var DC = {};                         /* url -> decoded AudioBuffer */
  /* How many ayat to keep decoded ahead of the play head. A fixed number is
     wrong in both directions: six is far too few on a slow phone where a decode
     takes longer than an ayah lasts, and wasteful on a fast one. The window
     follows the measured decode time and the measured length of an ayah, with a
     hard memory ceiling so a long surah can never fill the phone's memory. */
  var LOOK_MIN = 4, LOOK_MAX = 20;
  var LOOKAHEAD = 10;                   /* ayat decoded ahead of the play head */
  var MEM_CAP = 96 * 1024 * 1024;      /* decoded audio held in memory at most */
  var AUDIO_HEAD_TRIM = 0.024;         /* seconds of dead air at the head of everyayah files */
  var AUDIO_TAIL_TRIM = 0.030;         /* seconds of dead air at the tail */
  function dcMem() {
    var k = Object.keys(DC), total = 0;
    for (var i = 0; i < k.length; i++) {
      var b = DC[k[i]] && DC[k[i]].buf;
      if (b) total += b.length * (b.numberOfChannels || 1) * 4;
    }
    return total;
  }
  /* one measurement per finished ayah, smoothed so a single slow fetch cannot
     swing the window; the window then covers twice the time a decode takes */
  function adaptLookahead(ms, dur) {
    if (!(ms > 0)) return;
    SCH.fetchMs = SCH.fetchMs ? SCH.fetchMs * 0.7 + ms * 0.3 : ms;
    if (dur > 0) SCH.ayahDur = SCH.ayahDur ? SCH.ayahDur * 0.8 + dur * 0.2 : dur;
    var want = Math.ceil(Math.max(6, (SCH.fetchMs / 1000) * 2.5) / Math.max(0.8, SCH.ayahDur || 3));
    LOOKAHEAD = Math.max(LOOK_MIN, Math.min(LOOK_MAX, want));
  }
  var HORIZON = 10;                    /* seconds of audio scheduled ahead of the play head */
  var SCH = { on: false, plan: [], next: 0, endTime: 0, sched: [], nodes: [], tick: null,
              busy: {}, bad: {}, fails: 0, seams: [], maxSeam: 0, gapCount: 0, resumeOff: 0,
              handoff: false };

  /* 'one' = يبدأ من الآية ويكمّل حسب نوع القارئ، 'ayah' = الآية دي بس ويقف،
     'surah' = لآخر السورة، 'quran' = لآخر المصحف */
  function normMode(m) { return m === 'cont' ? 'surah' : (m || 'one'); }
  function nextStop(s, a, mode) {
    if (player && player.stopAt && s === player.stopAt.s && a >= player.stopAt.a) return null;
    if (mode === 'one' || mode === 'ayah') return null;
    /* a surah-at-a-time reciter steps to the next surah it actually has */
    if (player && player.surahMode) {
      if (mode !== 'quran') return null;
      for (var n = s + 1; n < 114; n++) if (surahAvailable(player.rec, n)) return { s: n, a: 0 };
      return null;
    }
    if (a + 1 < ayahCount(s)) return { s: s, a: a + 1 };
    if (mode === 'quran' && s + 1 < 114) return { s: s + 1, a: 0 };
    return null;
  }
  function savePos() {
    if (!player) return;
    try { var st = S(); st.settings.lastPlay = { s: player.s, a: player.a }; A.save(); } catch (e) {}
  }

  /* ---------- decode cache, windowed around the play head ---------- */
  function dcGet(url) { return DC[url] || null; }
  /* The everyayah files are not cut tight: measured on the Husary set the dead
     air at the edges is 23-27 ms at the head and 27-56 ms at the tail, so even a
     perfectly sample-accurate join still leaves 50-80 ms of silence after every
     ayah - which is exactly the pause that was heard. Measure it once per buffer
     and schedule from the first real sample to the last, keeping 3 ms at each
     end and fading over 4 ms so a trim can never click. */
  function dcEdges(buf) {
    var thr = 0.004, ch = buf.getChannelData(0), n = ch.length, i, step = 4;
    var first = -1, last = -1;
    for (i = 0; i < n; i += step) { if (Math.abs(ch[i]) > thr) { first = i; break; } }
    for (i = n - 1; i >= 0; i -= step) { if (Math.abs(ch[i]) > thr) { last = i; break; } }
    if (first < 0 || last < 0) return { head: 0, tail: 0 };
    var head = first / buf.sampleRate - 0.003;
    var tail = (n - 1 - last) / buf.sampleRate - 0.003;
    if (head < 0) head = 0;
    if (tail < 0) tail = 0;
    if (head > 1.6) head = 1.6;
    if (tail > 0.5) tail = 0.5;
    if (head + tail > buf.duration - 0.2) { head = 0; tail = 0; }
    return { head: head, tail: tail };
  }
  function dcTrim() {
    if (!player) return;
    var keep = {}, keys, k;
    for (var i = Math.max(0, SCH.next - 1); i < Math.min(SCH.plan.length, SCH.next + LOOKAHEAD + 2); i++) {
      var p = SCH.plan[i];
      if (p) keep[urlFor(player.rec, p.s, p.a)] = 1;
    }
    keys = Object.keys(DC);
    for (k = 0; k < keys.length; k++) if (!keep[keys[k]]) delete DC[keys[k]];
  }
  var DCLOAD = {};                     /* url -> the one in-flight load of it */
  function dcLoad(url, tok) {
    if (DC[url]) return Promise.resolve(DC[url]);
    if (typeof fetch !== 'function') return Promise.reject(new Error('no fetch'));
    if (tok !== PB.tok) return Promise.reject(new Error('stale'));
    /* the same ayah can be asked for by the scheduler and by the handoff path
       in the same moment; one download and one decode is enough for both */
    if (DCLOAD[url]) return DCLOAD[url];
    var p = fetch(url, { cache: 'default' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      if (tok !== PB.tok) throw new Error('stale');
      return r.arrayBuffer();
    }).then(function (ab) {
      var ctx = acCtx();
      if (!ctx) throw new Error('no ctx');
      return new Promise(function (res, rej) {
        /* decodeAudioData can report both ways on the same call; settle once */
        var done = false;
        var ok = function (b) { if (!done) { done = true; res(b); } };
        var no = function (e) { if (!done) { done = true; rej(e); } };
        var maybe = ctx.decodeAudioData(ab, ok, no);
        if (maybe && maybe.then) maybe.then(ok, no);
      });
    }).then(function (buf) {
      if (tok !== PB.tok) throw new Error('stale');
      var e = dcEdges(buf);
      DC[url] = { buf: buf, head: e.head, tail: e.tail };
      dcTrim();
      return DC[url];
    });
    DCLOAD[url] = p;
    var clear = function () { delete DCLOAD[url]; };
    p.then(clear, clear);
    return p;
  }

  function planUpTo(n) {
    while (SCH.plan.length < n) {
      var last = SCH.plan[SCH.plan.length - 1];
      if (!last) return;
      var nx = nextStop(last.s, last.a, player.mode);
      if (!nx) return;
      SCH.plan.push(nx);
    }
  }

  function schStop() {
    SCH.on = false;
    SCH.handoff = false;
    for (var i = 0; i < SCH.nodes.length; i++) { try { SCH.nodes[i].stop(0); } catch (e) {} }
    SCH.nodes = [];
    SCH.sched = [];
    SCH.plan = [];
    SCH.next = 0;
    SCH.endTime = 0;
    SCH.busy = {};
    SCH.bad = {};
    SCH.fails = 0;
    if (SCH.tick) { clearInterval(SCH.tick); SCH.tick = null; }
  }

  function schPump() {
    var ctx = acCtx();
    if (!ctx || !player || !SCH.on || !playing) return;
    if (SCH.handoff) return;
    var tok = PB.tok;
    planUpTo(SCH.next + LOOKAHEAD);
    for (var i = SCH.next; i < SCH.plan.length && i < SCH.next + LOOKAHEAD; i++) {
      if (SCH.busy[i] || SCH.bad[i]) continue;
      var pos = SCH.plan[i], url = urlFor(player.rec, pos.s, pos.a);
      if (dcGet(url)) continue;
      /* never decode past the memory ceiling: the window shrinks instead */
      if (dcMem() > MEM_CAP) break;
      SCH.busy[i] = 1;
      (function (idx, u, t0) {
        /* a decode that belongs to an older start must not touch this plan: it
           used to mark the new plan's entry bad and skip a verse of the new
           recitation */
        dcLoad(u, tok).then(function (entry) {
          if (tok !== PB.tok) return;
          try { adaptLookahead(performance.now() - t0, entry && entry.buf ? entry.buf.duration : 0); } catch (e) {}
          SCH.busy[idx] = 0; schPump();
        }, function () {
          if (tok !== PB.tok) return;
          SCH.busy[idx] = 0; SCH.bad[idx] = 1; schPump();
        });
      })(i, url, performance.now());
    }
    while (SCH.on && SCH.next < SCH.plan.length) {
      var p2 = SCH.plan[SCH.next];
      if (SCH.bad[SCH.next]) {
        SCH.bad[SCH.next] = 0;
        SCH.next++;
        if (SCH.fails++ === 0) A.toast('تعذّر تنزيل آية — تم تخطّيها');
        continue;
      }
      var entry = dcGet(urlFor(player.rec, p2.s, p2.a));
      if (!entry) {
        /* not decoded yet and the current ayah is about to end: hand this ayah
           to the native element so the recitation never goes silent. The
           element starts at the seam, not now - handing over the moment the
           decode was found late cut up to 80 ms off the ayah that was playing,
           which is heard as a clipped word. */
        if (SCH.endTime > 0 && SCH.endTime - ctx.currentTime < 0.08) {
          elementHandoff(p2.s, p2.a, SCH.endTime);
          return;
        }
        break;
      }
      /* Keep only a short horizon queued. Scheduling the whole surah up front
         decoded every ayah at once and then truncated the queue, which dropped
         the entry that was actually playing (so the highlight froze) and left
         orphaned sources that still fired later over the new stream (the echo
         and the second recitation). */
      if (SCH.endTime > ctx.currentTime + HORIZON) break;
      var startAt = SCH.endTime > ctx.currentTime + 0.01 ? SCH.endTime : ctx.currentTime + 0.02;
      var off = (SCH.next === 0 && SCH.resumeOff) ? SCH.resumeOff : 0;
      var buf = entry.buf;
      var dur = buf.duration - entry.head - entry.tail - off;
      if (!(dur > 0.02)) { SCH.next++; SCH.resumeOff = 0; continue; }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var gain = ctx.createGain();
      src.connect(gain);
      gain.connect(ctx.destination);
      /* Every buffer is stopped at the exact sample where the next one starts.
         The gain ramp alone only faded the tail: the source itself kept running
         to the end of the file, so whenever the measured trim was a few
         milliseconds short two copies of the reciter overlapped and that is the
         buzz that was heard. */
      try { src.start(startAt, entry.head + off); src.stop(startAt + dur); }
      catch (e) { SCH.on = false; break; }
      try {
        gain.gain.setValueAtTime(0, startAt);
        gain.gain.linearRampToValueAtTime(1, startAt + 0.004);
        gain.gain.setValueAtTime(1, startAt + dur - 0.004);
        gain.gain.linearRampToValueAtTime(0, startAt + dur);
      } catch (e) {}
      if (SCH.endTime > 0) {
        /* the seam is the whole point of this engine: it must be 0 ms */
        var seam = Math.round((startAt - SCH.endTime) * 1000);
        SCH.seams.push(seam);
        if (seam > SCH.maxSeam) SCH.maxSeam = seam;
        if (seam > 0) SCH.gapCount++;
      }
      SCH.nodes.push(src);
      SCH.sched.push({ s: p2.s, a: p2.a, start: startAt, end: startAt + dur, off: off });
      SCH.endTime = startAt + dur;
      SCH.next++;
      SCH.resumeOff = 0;
    }
    /* retire sources that have finished; a source that has not started yet is
       never dropped, it is the one that will play */
    while (SCH.sched.length > 1 && SCH.sched[0].end < ctx.currentTime - 0.05) {
      SCH.sched.shift();
      var done = SCH.nodes.shift();
      if (done) { try { done.stop(0); } catch (e) {} }
    }
  }

  /* The native element cannot be sample-scheduled, so the hand-over is timed:
     the next ayah is fetched into the element now, and played when the
     scheduled buffer has stopped at its own seam. */
  function elementHandoff(s, a, at) {
    if (SCH.handoff) return;
    var ctx = acCtx();
    if (!ctx || !player) return;
    engInit();
    var el = eng.els[0];
    loadInto(el, s, a, player.rec);
    var tok = PB.tok;
    var wait = Math.max(0, (at - ctx.currentTime) * 1000) + 12;
    SCH.handoff = true;
    setTimeout(function () {
      SCH.handoff = false;
      if (tok !== PB.tok || !player || !playing) return;
      try { Android.diagNote('audio', 'element handoff at seam ' + (s + 1) + ':' + (a + 1)); } catch (e) {}
      schStop();
      for (var i = 0; i < eng.els.length; i++) { try { eng.els[i].pause(); } catch (e) {} }
      eng.cur = 0; eng.tries = 0;
      el._tok = PB.tok;
      try { el.play(); } catch (e) {}
      preloadNext(s, a, player.rec, player.mode);
      renderPlayer();
    }, wait);
  }

  function schFinish() {
    if (repeatRestart()) return;
    SCH.on = false;
    if (SCH.tick) { clearInterval(SCH.tick); SCH.tick = null; }
    playing = false;
    renderPlayer();
    A.render();
    if (player && player.mode !== 'one') A.toast('انتهت التلاوة');
  }

  function schTick() {
    if (!AC || !SCH.on) return;
    schPump();
    var now = AC.currentTime;
    while (SCH.sched.length > 1 && SCH.sched[1].start <= now + 0.002) SCH.sched.shift();
    var cur = SCH.sched[0];
    if (cur && cur.start <= now + 0.02 && player && (cur.s !== player.s || cur.a !== player.a)) {
      player.s = cur.s; player.a = cur.a;
      savePos(); renderPlayer(); followPlayer();
    }
    if (SCH.handoff) return;
    if (!SCH.sched.length && SCH.next >= SCH.plan.length) {
      if (!player || !nextStop(player.s, player.a, player.mode)) schFinish();
      else schPump();
    } else if (now > SCH.endTime + 0.08 && SCH.next >= SCH.plan.length && !nextStop(player.s, player.a, player.mode)) {
      schFinish();
    }
  }

  /* ---------- native element path (fallback, and the offline path) ---------- */
  var eng = { els: [], cur: 0, tries: 0 };
  function engInit() {
    if (eng.els.length) return;
    for (var i = 0; i < 2; i++) {
      var el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.addEventListener('ended', onEnded);
      el.addEventListener('error', onError);
      try { document.body.appendChild(el); } catch (e) {}
      eng.els.push(el);
    }
  }
  function loadInto(el, s, a, rec, seek) {
    el._s = s; el._a = a; el._r = rec; el._tok = PB.tok;
    el._headTrimmedFile = null;
    el._seekTo = seek || 0;
    try { el.muted = false; el.volume = 1; } catch (e) {}
    el._remoteRetry = false;
    var src = urlFor(rec, s, a);
    el.onloadedmetadata = function () {
      var file = el.currentSrc || el.src;
      if (el._headTrimmedFile === file) return;
      /* بداية آية محددة جوه ملف السورة الكاملة: نضبط الموضع عليها، وما نعملش
         قصّة مقدمة الملف لأنها بتخلي البداية قبل الآية بلحظة */
      if (el._seekTo > 0) {
        try { el.currentTime = el._seekTo; el._headTrimmedFile = file; } catch (e) {}
        return;
      }
      if (el.readyState < 1 || !(el.duration > AUDIO_HEAD_TRIM)) return;
      try {
        el.currentTime = AUDIO_HEAD_TRIM;
        el._headTrimmedFile = file;
      } catch (e) {}
    };
    el.onseeked = function () { try { timedStep(); } catch (e) {} };
    el.src = src;
    try { el.load(); } catch (e) {}
  }
  function preloadNext(s, a, rec, mode) {
    var idle = eng.els[1 - eng.cur];
    if (!idle) return;
    var nx = nextStop(s, a, mode);
    if (!nx) { idle._s = null; idle._a = null; idle._r = null; return; }
    if (idle._s === nx.s && idle._a === nx.a && idle._r === rec) return;
    loadInto(idle, nx.s, nx.a, rec);
  }
  /* The element path used to wait for 'ended' and only then start the next
     file: the browser stops the first element, then spins the second one up, and
     that hand-over is the small pause between ayahs. The next file is already
     buffered in the idle element, so the switch is made a few milliseconds
     before the end of the current one - inside the dead air the everyayah files
     carry at the tail - and the two never overlap audibly. */
  function engWatchStart() {
    if (eng.watch) return;
    eng.watch = setInterval(function () {
      if (!player || !playing) return;
      var cur = eng.els[eng.cur];
      if (!cur) return;
      var d = cur.duration;
      if (!(d > 0.25) || cur.readyState < 2) return;
      if (d - cur.currentTime > AUDIO_TAIL_TRIM + 0.005) return;
      try { cur.muted = true; } catch (e) {}
      try { cur.pause(); } catch (e) {}
      engAdvance(cur);
    }, 20);
  }
  function engWatchStop() { if (eng.watch) { clearInterval(eng.watch); eng.watch = null; } }
  function onEnded() {
    if (!player || this !== eng.els[eng.cur] || this._tok !== PB.tok) return;
    engAdvance(this);
  }
  function engAdvance() {
    if (!player) return;
    var nx = nextStop(player.s, player.a, player.mode);
    if (!nx) { if (repeatRestart()) return; engWatchStop(); playing = false; renderPlayer(); A.render(); if (player.mode !== 'one' && player.mode !== 'ayah') A.toast('انتهت التلاوة'); return; }
    var idle = eng.els[1 - eng.cur];
    if (!(idle._s === nx.s && idle._a === nx.a && idle._r === player.rec)) loadInto(idle, nx.s, nx.a, player.rec);
    eng.cur = 1 - eng.cur;
    player.s = nx.s; player.a = nx.a;
    eng.tries = 0; playing = true;
    savePos();
    try { eng.els[eng.cur].play(); } catch (e) {}
    engWatchStart();
    preloadNext(player.s, player.a, player.rec, player.mode);
    renderPlayer();
    followPlayer();
  }
  function onError() {
    if (!player || this !== eng.els[eng.cur] || this._tok !== PB.tok) return;
    if (eng.tries++ < 2) {
      var s = player.s, a = player.a, r = player.rec, tok = PB.tok;
      setTimeout(function () {
        if (tok !== PB.tok || !player) return;
        var active = eng.els[eng.cur];
        if (isSurahMode(r) && (active._remoteRetry || active.src.indexOf(APP_HOST + 'audio/') === 0)) {
          active._remoteRetry = true;
          active.src = surahUrl(r, s);
          active.load();
        } else loadInto(active, s, a, r);
        try { active.play(); } catch (e) {}
      }, 700);
      return;
    }
    playing = false; renderPlayer(); A.render();
    A.toast('تعذّر تحميل التلاوة — تحقّق من اتصالك بالإنترنت');
  }
  function elementPlay(s, a, rec, mode, seek) {
    /* one stream only: whatever the scheduler had is stopped first, and the
       idle element is silenced so two copies can never overlap */
    schStop();
    engInit();
    for (var i = 0; i < eng.els.length; i++) { try { eng.els[i].pause(); } catch (e) {} }
    eng.cur = 0; eng.tries = 0;
    loadInto(eng.els[0], s, a, rec, seek);
    preloadNext(s, a, rec, mode);
    playing = true;
    try { eng.els[0].play(); } catch (e) {}
    engWatchStart();
    renderPlayer();
    followPlayer();
  }

  function stopAudio() {
    if (typeof timedStop === 'function') timedStop();
    PB.tok++;
    schStop();
    engWatchStop();
    for (var i = 0; i < eng.els.length; i++) { try { eng.els[i].pause(); } catch (e) {} }
    playing = false;
  }

  /* ---------- مؤقّت الآيات لملف السورة الكاملة ---------- */
  function timingMap(rec) {
    var r = RECITERS[rec] || {};
    if (!r.timing || !window.AYAH_TIMES) return null;
    return window.AYAH_TIMES[r.timing] || null;
  }
  /* الآية اللي عند اللحظة دي: آخر بداية ≤ الوقت. قبل أول بداية مفيش آية
     (التسجيلات فيها مقدمة)، والسورة اللي مش في الملف بترجع -1 — مفيش تخمين. */
  function ayahAt(map, s, tsec) {
    if (!map) return -1;
    var arr = map[String(s + 1)];
    if (!arr || !arr.length) return -1;
    var ms = tsec * 1000, i = -1;
    for (var k = 0; k < arr.length; k++) { if (arr[k] <= ms) i = k; else break; }
    return i;
  }
  var timedTick = null;
  /* خطوة واحدة: تحسب الآية من موضع الصوت وترسمها. بتتنادى من المؤقّت ومن
     حدث «seeked» كمان، عشان لو المستخدم سحب المؤشر أو انتقل لموضع تاني
     التحديد يتبع الصوت فورًا بدل ما يفضل على الآية القديمة */
  function timedStep() {
    if (!player || !player.timed) { timedStop(); return; }
    var el = eng.els[eng.cur];
    if (!el) return;
    /* المؤقّت ما يقفش لمجرد إن العلم الداخلي «playing» لحظة كذا؛ المقياس
       الحقيقي هو عنصر الصوت نفسه */
    if (!playing && el.paused) { timedStop(); return; }
    var t = el.currentTime || 0;
    var a = ayahAt(timingMap(player.rec), player.s, t);
    if (player.stopA != null && a >= player.stopA) {
      stopAudio(); playing = false; renderPlayer(); A.render();
      A.toast('خلصت الآية');
      timedStop();
      return;
    }
    if (a === player.a) return;
    player.a = a;
    renderPlayer();
    /* الصفحة تتبع الآية اللي بتتقرأ، والتظليل يترسم عليها */
    followPlayer();
  }
  function timedStart() {
    timedStop();
    timedTick = setInterval(timedStep, 120);
  }
  function timedStop() { if (timedTick) { clearInterval(timedTick); timedTick = null; } }

  var lastStart = { k: '', t: 0 };
  function playAyah(s, a, rec, mode, off) {
    /* ضغطة مزدوجة على نفس الآية بنفس القارئ ما تفتحش تشغيلين */
    var k = s + ':' + a + ':' + rec + ':' + normMode(mode);
    var now = Date.now();
    if (k === lastStart.k && now - lastStart.t < 400) return;
    lastStart.k = k; lastStart.t = now;
    stopAudio();
    if (isSurahMode(rec)) {
      /* ملف واحد للسورة. القارئ المؤقّت عنده جدول أوقات، فبنبدأ من بداية الآية
         المطلوبة نفسها بضبط موضع الملف على بدايتها في الجدول — مفتاح الجدول
         برقم السورة زي المصحف (s + 1)، مش بترتيبها من صفر. */
      var tmap = timingMap(rec);
      var arr = tmap ? tmap[String(s + 1)] : null;
      /* مفيش جدول أوقات للسورة دي (أو القارئ ملوش جدول خالص): التلاوة تتشغّل
         كاملة من أول السورة من غير أي تحديد آية. قبل كده كان بيوقف خالص
         ويقول «التوقيت مش متاح» — يعني مصطفى إسماعيل و٣٢ سورة عند فارس
         مكانوش بيتشغّلوا أصلًا. */
      var noMark = !arr || !arr.length;
      var seek = (!noMark && a > 0 && arr[a] != null) ? (arr[a] / 1000) : 0;
      player = { s: s, a: seek ? a : -1, rec: rec, mode: normMode(mode), off: 0, page: page, surahMode: true, timed: !noMark };
      /* «هذه الآية فقط» مع قارئ بملف سورة كاملة: نقف عند بداية الآية اللي بعدها */
      if (normMode(mode) === 'ayah' && !noMark && arr[a + 1] != null) player.stopA = a + 1;
      playing = true;
      savePos();
      elementPlay(s, 0, rec, 'quran', seek);
      /* التنبيه بعد بدء التشغيل: قبل كده لو التنبيه نفسه اتأخر أو رمى،
         السورة ما كانتش بتشتغل خالص */
      if (noMark) { try { A.toast('التلاوة كاملة للسورة — مفيش تحديد آية للقارئ ده في السورة دي'); } catch (e) {} }
      if (!noMark) timedStart();
      return;
    }
    player = { s: s, a: a, rec: rec, mode: normMode(mode), off: off || 0, page: page };
    applyRepeat(player);
    playing = true;
    savePos();
    try { Android.diagNote('audio', 'start ' + (s + 1) + ':' + (a + 1) + ' rec' + rec + ' tok' + PB.tok); } catch (e) {}
    var ctx = acCtx();
    if (ctx && typeof fetch === 'function') {
      SCH.on = true;
      SCH.plan = [{ s: s, a: a }];
      SCH.next = 0; SCH.endTime = 0; SCH.sched = []; SCH.nodes = [];
      SCH.busy = {}; SCH.bad = {}; SCH.fails = 0;
      SCH.resumeOff = off || 0;
      if (SCH.tick) clearInterval(SCH.tick);
      SCH.tick = setInterval(schTick, 200);
      schPump();
    } else {
      elementPlay(s, a, rec, player.mode);
      return;
    }
    renderPlayer();
    followPlayer();
  }
  function jumpTo(s, a) { if (player) playAyah(s, a, player.rec, player.mode); }

  /* keep the mushaf page on the ayah being recited */
  function followPlayer() {
    if (!player || view !== 'page') return;
    var p = pageOfVerse(player.s + 1 + ':' + (player.a + 1));
    if (p && p !== page) { page = p; A.render(); }
    else highlight();
  }

  /* The playing ayah is marked the way the print marks a verse: one band per
     line, drawn across the run of that ayah's words on the line, not a box
     round every word. The words on a line are spread apart to justify it, so
     the band is measured from the first of the ayah's words to the last, with
     a little air around it so it reads as a mark and not as a tight box. */
  function highlight() {
    var old = document.querySelectorAll('#s-mushaf .ayah-band');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    var els = document.querySelectorAll('#s-mushaf .w');
    for (var j = 0; j < els.length; j++) els[j].classList.remove('on');
    if (!player || (player.surahMode && !player.timed) || player.a < 0) return;
    var vk = (player.s + 1) + ':' + (player.a + 1);
    var cur = document.querySelectorAll('#s-mushaf .w[data-vk="' + vk + '"]');
    if (!cur.length) return;
    var lines = [], runs = [];
    for (var k = 0; k < cur.length; k++) {
      cur[k].classList.add('on');
      var line = cur[k].closest ? cur[k].closest('.mline') : null;
      if (!line) continue;
      var at = lines.indexOf(line);
      if (at < 0) { at = lines.length; lines.push(line); runs.push([]); }
      runs[at].push(cur[k]);
    }
    for (var n = 0; n < lines.length; n++) {
      var lr = lines[n].getBoundingClientRect();
      if (!lr.width) continue;
      var bx = bandBox(lines[n], runs[n], 2);
      if (!bx) continue;
      var band = document.createElement('div');
      band.className = 'ayah-band';
      band.style.top = bx.top + 'px';
      band.style.left = bx.left + 'px';
      band.style.width = bx.width + 'px';
      band.style.height = bx.height + 'px';
      lines[n].appendChild(band);
    }
  }

  function renderPlayer() {
    var bar = document.getElementById('mushafBar');
    var nowEl = document.getElementById('audioNow');
    if (nowEl) {
      var tmp = document.createElement('div');
      tmp.innerHTML = audioNowHTML();
      if (tmp.firstElementChild) nowEl.parentNode.replaceChild(tmp.firstElementChild, nowEl);
      else nowEl.parentNode.removeChild(nowEl);
    }
    syncTapCard();
    if (!bar) return;
    if (!player) {
      bar.innerHTML = '';
      bar.style.display = 'none';
      document.body.classList.remove('player-open');
      return;
    }
    var s = player.s, a = player.a;
    bar.style.display = 'flex';
    document.body.classList.add('player-open');
    var title = (a >= 0) ? (A.esc(surahName(s)) + ' · آية ' + A.arNum(a + 1)) : A.esc(surahName(s));
    /* قارئ ملفه سورة كاملة ومن غير جدول أوقات: سطر صريح بدل ما المستخدم
       يستنى تحديد مش موجود */
    var noMarkLine = (player.surahMode && !player.timed) ? 'التلاوة كاملة للسورة · مفيش تحديد آية' : '';
    bar.innerHTML =
      '<div class="pbar">' +
        '<button class="pb-btn" data-act="mushafStop" data-arg="[]">' + A.IC.close + '</button>' +
        '<div class="pb-info" data-act="mushafOpenAt" data-arg="' + App._.esc(JSON.stringify([s,Math.max(0, a)])) + '">' +
          '<div class="pb-t">' + title + '</div>' +
          '<div class="pb-s">' + RECITERS[player.rec].short + ' · ' + (MODE_LABEL[player.mode] || '') + '</div>' +
          (noMarkLine ? '<div class="pb-n">' + noMarkLine + '</div>' : '') +
        '</div>' +
        '<button class="pb-btn" data-act="mushafPrev" data-arg="[]">' + A.IC.prev + '</button>' +
        '<button class="pb-play" data-act="mushafToggle" data-arg="[]">' + (playing ? A.IC.pause : A.IC.play) + '</button>' +
        '<button class="pb-btn" data-act="mushafNext" data-arg="[]">' + A.IC.next + '</button>' +
      '</div>';
  }

  /* ---------- page ---------- */
  /* The rows that sit inside .mbody. Kept in one place so the same markup can
     be built off-screen and measured before the page is ever shown. */
  /* one surah's header row: the band and its title, or the plain chip until
     the title face is in the document */
  function surahHeadHTML(su) {
    var label = surahName(su - 1);
    if (!titleReady) return '<span class="surChip">' + A.esc(label) + '</span>';
    return '<span class="surframe" data-su="' + su + '" role="img" aria-label="\u0633\u0648\u0631\u0629 ' +
        A.esc(label) + '"><span class="stitle" aria-hidden="true">' + titleGlyphs(su) + '</span></span>';
  }

  function rowsHTML(p) {
    var P = pages().p[p];
    var starts = surahOfPage(p);
    var rows = '';
    /* أول صفحتين: المطبعة بتحط كل آية في سطر لوحدها — فكلمات الآية بتتجمع من
       كل سطور البيانات وتتكتب سطر واحد (والبسملة سطر لوحدها). */
    var splitAyah = (p === 1 || p === 2), collected = [];
    for (var i = 0; i < P.l.length; i++) {
      var row = P.l[i];
      if (row[3] === 'h') {
        rows += '<div class="mline head">' + surahHeadHTML(row[4]) + '</div>';
        continue;
      }
      if (row[3] === 's') {
        rows += '<div class="mline sp"></div>';
        continue;
      }
      if (row[3] === 'b') {
        rows += '<div class="mline bsm" data-n="1"><span class="lt" style="font-family:q1">' + basmalaCodes() + '</span></div>';
        continue;
      }
      var ws = lineWords(row), vks = vksOfLine(row);
      if (!ws || !ws.length) continue;
      var ends = P.l[i][2] || [];
      /* أول صفحتين: المطبعة بتخلّص السطر عند آخر كل آية — كل آية تبدأ سطر جديد
         (البقرة ١…٥ في المرجع كل واحدة في سطر). باقي المصحف زي ما هو. */
      if (splitAyah) {
        for (var g = 0; g < ws.length; g++) {
          var gvk = vks[g];
          var cur = collected.length ? collected[collected.length - 1] : null;
          if (!cur || cur.vk !== gvk) { cur = { vk: gvk, html: '', n: 0, end: 0 }; collected.push(cur); }
          var gEnd = ends.indexOf(g) >= 0;
          if (gEnd) {
            var gev = gvk.split(':');
            var gcnt = (window.QURAN && window.QURAN.a && window.QURAN.a[+gev[0] - 1]) ? window.QURAN.a[+gev[0] - 1].length : 0;
            if (gcnt && +gev[1] === gcnt) cur.end = 1;
          }
          if (cur.n) cur.html += ' ';
          cur.html += '<span class="w' + (gEnd ? ' an' : '') + '" data-vk="' + gvk + '">' + ws[g] + '</span>';
          cur.n++;
        }
        continue;
      }
      var html = '', prevSurah = 0, endsSu = 0;
      for (var k = 0; k < ws.length; k++) {
        var su = +vks[k].split(':')[0];
        if (prevSurah && su !== prevSurah) {
          html += '<span class="surInline"><span class="surChip">' + A.esc(surahName(su - 1)) + '</span></span> ';
        }
        prevSurah = su;
        var isEnd = ends.indexOf(k) >= 0;
        /* The row that carries the closing ayah of a surah is the one the print
           centres instead of setting flush; every other row of the grid is
           set to the full measure. The ayah's own number says which row that
           is, so a long closing ayah spanning several lines does not mark them
           all. */
        if (isEnd) {
          var ev = vks[k].split(':');
          var ecnt = (window.QURAN && window.QURAN.a && window.QURAN.a[+ev[0] - 1]) ? window.QURAN.a[+ev[0] - 1].length : 0;
          if (ecnt && +ev[1] === ecnt) endsSu = 1;
        }
        html += '<span class="w' + (isEnd ? ' an' : '') + '" data-vk="' + vks[k] +
          '">' +
          ws[k] + '</span>';
        if (k < ws.length - 1) html += ' ';
      }
      rows += '<div class="mline" data-n="' + ws.length + '"' + (endsSu ? ' data-end="1"' : '') +
        '><span class="lt">' + html + '</span></div>';
    }
    if (splitAyah) {
      for (var gi = 0; gi < collected.length; gi++) {
        rows += '<div class="mline" data-n="' + collected[gi].n + '"' + (collected[gi].end ? ' data-end="1"' : '') +
          '><span class="lt">' + collected[gi].html + '</span></div>';
      }
    }
    return { html: rows, starts: starts, n: (rows.match(/class="mline/g) || []).length };
  }

  /* the inside of one page: header strip, the measured text block, the folio.
     Shared by the page itself and by the page that is dragged in, so a turn
     never has to build anything while the finger is moving. */
  /* A tap on the page opens the listening card, the way the Golden Quran does:
     it says what is playing, offers the three controls, names the surah and the
     page, and closes on its own button or on a second tap. It sits over the
     foot of the page only while it is open, so no line is hidden for good. */
  /* the golden-style bar the control layer shows in place of the page's own
     bar: every button lands on something the app really does */
  /* الشريط العلوي: هو شريط ١٫١٠٫٧٧ نفسه بالحرف — نفس الأربع أيقونات ونفس
     الترتيب ونفس المقاسات. الفرق الوحيد إنه بقى ظاهر على طول بدل ما يحتاج لمسة. */
  function gtopHTML() {
    return '<div class="gtop">' +
        '<button class="gbtn" data-act="go" data-arg="[&quot;home&quot;]" aria-label="\u0627\u0644\u0642\u0627\u0626\u0645\u0629">' + A.IC.menu + '</button>' +
        '<button class="gbtn" data-act="go" data-arg="[&quot;prayer&quot;]" aria-label="\u0645\u0648\u0627\u0642\u064a\u062a \u0627\u0644\u0635\u0644\u0627\u0629">' + A.IC.bell + '</button>' +
        '<button class="gsearch" data-act="mushafTab" data-arg="[&quot;ayat&quot;]">' + A.IC.search + '<span>\u0628\u062d\u062b</span></button>' +
        '<button class="gbtn" data-act="mushafSettings" data-arg="[]" aria-label="\u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u0645\u0635\u062d\u0641">' + A.IC.gear + '</button>' +
      '</div>';
  }

  function tapCardHTML(p, starts) { return ''; }
  function tapCardHTML_off(p, starts) {
    var su = starts && starts.length ? starts[0] : 1;
    var st = S();
    var rec = RECITERS[st.settings.reciter || 0];
    /* the layer is laid out like the reference: the two chips and two round
       buttons float above the card, the card holds the transport row and the
       tools row under it. Every target below lands on something real. */
    return '<div class="tfloat" id="mtapFloat" hidden>' +
        '<button class="tfpill" data-act="mTapTab" data-arg="[&quot;sor&quot;]" aria-label="\u0641\u0647\u0631\u0633 \u0627\u0644\u0633\u0648\u0631">' +
          A.esc(surahName(su - 1)) + '</button>' +
        '<button class="tfpill tfpage" data-act="mTapTab" data-arg="[&quot;page&quot;]" aria-label="\u0634\u0628\u0643\u0629 \u0627\u0644\u0635\u0641\u062d\u0627\u062a">' +
          '<span>\u0635\u0641\u062d\u0629 ' + A.arNum(p) + '</span><i></i></button>' +
        '<button class="tfdoc" data-act="mTapTab" data-arg="[&quot;khatma&quot;]" aria-label="\u0627\u0644\u062e\u062a\u0645\u0629">' + A.IC.spark + '</button>' +
        '<button class="tfdoc" data-act="mTapTab" data-arg="[&quot;dl&quot;]" aria-label="\u0627\u0644\u062a\u062d\u0645\u064a\u0644">' + A.IC.docGear + '</button>' +
      '</div>' +
      '<div class="tcard" id="mtapCard" hidden>' +
        '<div class="trow1">' +
          '<button class="tchev" data-act="mTapMini" data-arg="[]" aria-label="\u062a\u0635\u063a\u064a\u0631">' + A.IC.chevUp + '</button>' +
          '<div class="twho"><b>\u0627\u0633\u062a\u0645\u0627\u0639</b><span>' + A.esc(rec ? rec.short : '') + '</span></div>' +
          '<div class="tsp"></div>' +
          '<button class="tbtn" data-act="mTapNav" data-arg="[1]" aria-label="\u0627\u0644\u062a\u0627\u0644\u064a">' + A.IC.next + '</button>' +
          '<button class="tplay" id="mtapPlay" data-act="mTapPlay" data-arg="[]" aria-label="\u062a\u0634\u063a\u064a\u0644">' + A.IC.play + '</button>' +
          '<button class="tbtn" data-act="mTapNav" data-arg="[-1]" aria-label="\u0627\u0644\u0633\u0627\u0628\u0642">' + A.IC.prev + '</button>' +
          '<button class="tbtn tloop' + ((st.settings.audioMode && st.settings.audioMode !== 'quran') ? ' on' : '') +
            '" data-act="mTapMode" data-arg="[]" aria-label="\u0627\u0644\u062a\u0643\u0631\u0627\u0631">' + A.IC.loop + '</button>' +
        '</div>' +
        '<div class="trow2">' +
          '<button class="tpill" data-act="go" data-arg="[&quot;quran&quot;]">' + A.IC.brain + '<span>\u062a\u0635\u0641\u062d</span></button>' +
          '<button class="ttool" data-act="mTapTab" data-arg="[&quot;sor&quot;]" aria-label="\u0627\u0644\u0641\u0647\u0631\u0633">' + A.IC.gridFill + '</button>' +
          '<button class="ttool" data-act="go" data-arg="[&quot;adhkar&quot;]" aria-label="\u0627\u0644\u0623\u0630\u0643\u0627\u0631">' + A.IC.hands + '</button>' +
          '<button class="ttool" data-act="mTapRecSheet" data-arg="[]" aria-label="\u0627\u0644\u0642\u0627\u0631\u0626">' + A.IC.hp + '</button>' +
          '<button class="ttool" data-act="mTapTafsir" data-arg="[]" aria-label="\u062a\u0641\u0633\u064a\u0631">' + A.IC.books + '</button>' +
        '</div>' +
      '</div>';
  }

  /* the foot of the page as the Golden Quran prints it: the page number, the
     quarter of the juz when the page is not at its start, and the juz itself,
     all in one capsule at the right of the page */
  function folioParts(p, juz) {
    /* He wants the three marks the printed page carries at its foot: the page
       number, the hizb, and the quarter of the hizb the page sits in. The
       quarter comes from the page table; a page that opens a hizb has no
       quarter of its own in the table, so it is the hizb's first quarter. */
    var F = window.PAGES2 || {};
    var hz = (F.p && F.p[p] && F.p[p].h) || 0;
    var q = (F.q && F.q[p - 1]) || '1/4';
    /* the table writes the quarter in Latin digits; the page is set in Arabic ones */
    q = String(q).replace(/[0-9]/g, function (d) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.charAt(+d); });
    return '<i>' + A.arNum(p) + '</i>' +
      '<b>\u0627\u0644\u062d\u0632\u0628</b><i>' + A.arNum(hz) + '</i>' +
      '<b>\u0627\u0644\u0631\u0628\u0639</b><i class="q">' + q + '</i>';
  }
  function pageBodyHTML(p, R, P, starts, marked, noId) {
    var surahLabel = starts.length ? surahName(starts[0] - 1) : '\u0627\u0644\u0645\u0635\u062d\u0641';
    /* شريط أعلى الصفحة: نفس HTML ١٫١٠٫٧٧ حرف بحرف (٨ أزرار، منها حفظ الصفحة) */
    return '<div class="mtop">' +
        '<button class="mpill sur" data-act="mushafTab" data-arg="[&quot;sor&quot;]"><span>' + A.esc(surahLabel) + '</span></button>' +
        '<button class="mchev" data-act="mushafTab" data-arg="[&quot;sor&quot;]" aria-label="\u0641\u0647\u0631\u0633 \u0627\u0644\u0633\u0648\u0631">\u2039</button>' +
        '<div class="msp"></div>' +
        '<button class="micon" data-act="mushafTab" data-arg="[&quot;ayat&quot;]" aria-label="\u0628\u062d\u062b">' + A.IC.search + '</button>' +
        '<button class="micon" data-act="mushafTab" data-arg="[&quot;sor&quot;]" aria-label="\u0641\u0647\u0631\u0633">' + A.IC.gridFill + '</button>' +
        '<div class="msp"></div>' +
        '<button class="mpill" data-act="mushafTab" data-arg="[&quot;juz&quot;]"><span>\u0627\u0644\u062c\u0632\u0621 ' + A.arNum(P.j) + '</span></button>' +
        '<button class="mchev" data-act="mushafTab" data-arg="[&quot;juz&quot;]" aria-label="\u0641\u0647\u0631\u0633 \u0627\u0644\u0623\u062c\u0632\u0627\u0621">\u2039</button>' +
        '<button class="micon" data-act="mushafSettings" data-arg="[]" aria-label="\u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u0645\u0635\u062d\u0641">' + A.IC.gear + '</button>' +
        '<button class="micon' + (marked === p ? ' on' : '') + '" data-act="markPage" data-arg="[]" aria-label="\u062d\u0641\u0638 \u0627\u0644\u0635\u0641\u062d\u0629" aria-pressed="' + (marked === p ? 'true' : 'false') + '">' + (marked === p ? A.IC.markOn : A.IC.bookmark) + '</button>' +
      '</div>' +
      gtopHTML() +
      '<div class="mbody"' + (noId ? '' : ' id="mbody"') +
        (noId || fontState[p] === 'ok' ? '' : ' style="visibility:hidden"') + '>' + R.html + '</div>' +
      '<div class="mfoot' + (p % 2 ? '' : ' lft') + '"><span class="mchev">\u2039</span>' +
        '<span class="mfolio">' + folioParts(p, P.j) + '</span></div>' +
      tapCardHTML(p, starts) +
      '<div class="wbub" id="wbub" hidden></div>';
  }


  /* ---------- reading overlay (Khaled's reference app, 2026-12-17) ----------
     A floating chrome over the page: top row (settings, search, alerts, menu),
     a page card with a live slider, and the listening panel with the five
     in-mushaf tabs. The page itself is untouched; the overlay only dims it. */
  var OV = {
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    rep: '<svg viewBox="0 0 24 24" style="fill:none;stroke:#B9B9B9;stroke-width:1.9;stroke-linecap:round"><path d="M4 11a7 7 0 0 1 7-7h6"/><path d="M14 1.5 17.5 4 14 6.5"/><path d="M20 13a7 7 0 0 1-7 7H7"/><path d="M10 22.5 6.5 20 10 17.5"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M19 5v14L8 12zM6 5h2.2v14H6z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M5 5v14l11-7zM15.8 5H18v14h-2.2z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" style="fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"><path d="M5 12h13M12 5l7 7-7 7"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 4.5h5.5a2.5 2.5 0 0 1 2.5 2.5v13a2 2 0 0 0-2-2H4z"/><path d="M20 4.5h-5.5A2.5 2.5 0 0 0 12 7v13a2 2 0 0 1 2-2h6z"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h2.5v6H5a1.5 1.5 0 0 1-1.5-1.5zM20 14h-2.5v6H19a1.5 1.5 0 0 0 1.5-1.5z"/></svg>',
    dua: '<svg viewBox="0 0 24 24"><path d="M8 20c-1.6-2.2-2.2-4.4-2.2-6.6 0-3 1.1-5.2 1.1-7.4M16 20c1.6-2.2 2.2-4.4 2.2-6.6 0-3-1.1-5.2-1.1-7.4M9.4 4.2c0 2 .4 4 .4 6M14.6 4.2c0 2-.4 4-.4 6M8.5 20h7"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    juz: '<svg viewBox="0 0 24 24"><path d="M4 6.5h16M4 12h16M4 17.5h10"/><path d="M18.6 15.6 20.4 17.4 18.6 19.2"/></svg>',
    font: '<svg viewBox="0 0 24 24"><path d="M5 19 12 5l7 14"/><path d="M8.2 14.2h7.6"/></svg>',
    nav: '<svg viewBox="0 0 24 24"><path d="M4 7h10M4 12h16M4 17h7"/><path d="M17.5 5.5 20 8l-2.5 2.5"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>',
    pages: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5"/></svg>',
    mark: '<svg viewBox="0 0 24 24"><path d="M7 3.6h10a1 1 0 0 1 1 1v16.2l-6-4.4-6 4.4V4.6a1 1 0 0 1 1-1z"/></svg>',
    markOn: '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:currentColor"><path d="M7 3.6h10a1 1 0 0 1 1 1v16.2l-6-4.4-6 4.4V4.6a1 1 0 0 1 1-1z"/></svg>',
    mushaf: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.6-4.6-2-8-2v14c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2V4c-3.4 0-6 .4-8 2z"/><path d="M12 6v14"/></svg>'
  };
  function ovlHTML(p) {
    /* اللمس على الصفحة مبقاش بيفتح أي شريط أو إعدادات: الشريط العلوي ثابت
       ومش محتاج لمسة، فطبقة اللمس اتشالت بالكامل */
    return '';
  }
  function ovlHTML_off(p) {
    var P = pages().p[p] || {}, ps = 1;
    for (var li = 0; li < (P.l || []).length; li++) {
      var rf = P.l[li] && P.l[li][1];
      if (rf && rf[0] && rf[0][0]) { ps = rf[0][0]; break; }
    }
    var sn = surahName(ps - 1);
    var rec = S().settings.reciter || 0;
    var pct = Math.round(((p - 1) / (TOTAL_PAGES - 1)) * 100);
    var cur = player ? player.s : -1;
    return '<div class="ovl' + (chromeHidden ? ' off' : '') + '" id="movl" onpointerdown="App.mushafKeep()">' +
      '<div class="ovl-scrim" onpointerdown="this._pressed=true" onpointercancel="this._pressed=false" data-act="mushafChromeTap"></div>' +
      '<div class="ovl-card">' +
        '<div class="oc-row"><span class="oc-hash">#</span><div class="oc-t">' +
          '<b>\u0635\u0641\u062d\u0629 ' + A.arNum(p) + '</b>' +
          '<i>' + A.esc(sn) + ' \u00b7 \u0627\u0644\u062c\u0632\u0621 ' + A.arNum(P.j || 1) + '</i></div>' +
          '<button class="oc-act" data-act="mushafTab" data-arg="[&quot;ayat&quot;]" aria-label="\u0628\u062d\u062b">' + OV.search + '</button>' +
          '<button class="oc-act" data-act="ovlAlerts" data-arg="[]" aria-label="\u0627\u0644\u062a\u0646\u0628\u064a\u0647\u0627\u062a">' + OV.bell + '</button></div>' +
        '<div class="oc-sl">' +
          '<input id="ovsl" type="range" min="1" max="' + TOTAL_PAGES + '" value="' + p + '" ' +
            'role="slider" aria-label="\u0627\u0644\u062a\u0646\u0642\u0644 \u0628\u064a\u0646 \u0635\u0641\u062d\u0627\u062a \u0627\u0644\u0645\u0635\u062d\u0641" ' +
            'aria-valuemin="1" aria-valuemax="' + TOTAL_PAGES + '" aria-valuenow="' + p + '" ' +
            'aria-valuetext="\u0627\u0644\u0635\u0641\u062d\u0629 ' + A.arNum(p) + ' \u0645\u0646 ' + A.arNum(TOTAL_PAGES) + '" ' +
            'oninput="App.ovlSlide(this)" onchange="App.ovlGo(this)" ' +
            'style="background:linear-gradient(to right,var(--alt-reading,#8D590F) ' + pct + '%,var(--alt-border,#E4E4E4) ' + pct + '%)">' +
          '<span class="oc-tip" id="octip">\u0635\u0641\u062d\u0629 ' + A.arNum(p) + '</span>' +
        '</div>' +
        '<div class="oc-ends"><span>\u0628\u062f\u0627\u064a\u0629 \u0627\u0644\u0645\u0635\u062d\u0641</span>' +
            '<span id="ocmid">\u0627\u0644\u0635\u0641\u062d\u0629 ' + A.arNum(p) + ' \u0645\u0646 ' + A.arNum(TOTAL_PAGES) + '</span>' +
            '<span>\u0646\u0647\u0627\u064a\u0629 \u0627\u0644\u0645\u0635\u062d\u0641</span></div>' +
      '</div>' +
      '<button class="ov-back" id="ovback"' + (ovBackPage ? '' : ' hidden') + ' data-act="ovlBack" data-arg="[]">' +
        (ovBackPage ? '<span>' + A.arNum(ovBackPage) + '</span>' + OV.arrow : '') + '</button>' +
      '<div class="ovl-panel">' +
        '<div class="op-h" data-act="mushafOpenAt" data-arg="' + App._.esc(JSON.stringify([(cur >= 0 ? cur : 0),0])) + '">' +
          '<div><b>\u0627\u0633\u062a\u0645\u0627\u0639</b><i>' + A.esc(surahName(cur >= 0 ? cur : ps - 1)) + '</i></div>' + OV.up + '</div>' +
        '<div class="op-c">' +
          '<button class="op-rep' + (repeatMode() ? ' on' : '') + '" data-act="mushafRepeat" data-arg="[]">' + OV.rep + (repeatMode() ? '<b>' + (repeatMode() === 1 ? '١' : '٢') + '</b>' : '') + '</button>' +
          '<button data-act="mushafPrev" data-arg="[]">' + OV.prev + '</button>' +
          '<button class="op-play" data-act="mushafToggle" data-arg="[]">' + (playing ? OV.pause : OV.play) + '</button>' +
          '<button data-act="mushafNext" data-arg="[]">' + OV.next + '</button>' +
        '</div>' +
        '<div class="op-tabs" id="mtabs">' +
          '<button class="' + (isMarked(p) ? 'on' : '') + '" data-act="markPage" data-arg="[]" aria-pressed="' + (isMarked(p) ? 'true' : 'false') + '">' +
            (isMarked(p) ? OV.markOn : OV.mark) + '\u0645\u0631\u062c\u0639\u064a\u0629</button>' +
          '<button data-act="mushafNav" data-arg="[1]">' + OV.nav + '\u0627\u0646\u062a\u0642\u0627\u0644</button>' +
          '<button data-act="mushafSettings" data-arg="[]">' + OV.gear + '\u0625\u0639\u062f\u0627\u062f\u0627\u062a</button>' +
          '<button data-act="mushafPrev" data-arg="[]" aria-label="\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629">' + OV.prev + '\u0627\u0644\u0633\u0627\u0628\u0642</button>' +
          '<button data-act="mushafNext" data-arg="[]" aria-label="\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u062a\u0627\u0644\u064a\u0629">' + OV.next + '\u0627\u0644\u062a\u0627\u0644\u064a</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  App.ovlSlide = function (el) {
    var v = +el.value, pct = Math.round(((v - 1) / (TOTAL_PAGES - 1)) * 100);
    el.style.background = 'linear-gradient(to right,var(--alt-reading,#8D590F) ' + pct + '%,var(--alt-border,#E4E4E4) ' + pct + '%)';
    /* المعاينة أثناء السحب: رقم الصفحة واسم السورة بس، والصفحة نفسها ما بتتفتحش
       غير بعد الإفلات */
    var sn = '';
    try {
      var P = (pages().p || {})[v] || {}, ps = 1;
      for (var li = 0; li < (P.l || []).length; li++) {
        var rf = P.l[li] && P.l[li][1];
        if (rf && rf[0] && rf[0][0]) { ps = rf[0][0]; break; }
      }
      sn = surahName(ps - 1);
    } catch (e) {}
    var tip = document.getElementById('octip');
    if (tip) {
      tip.textContent = '\u0635\u0641\u062d\u0629 ' + A.arNum(v) + (sn ? ' \u00b7 ' + sn : '');
      tip.classList.add('on');
    }
    el.setAttribute('aria-valuenow', v);
    el.setAttribute('aria-valuetext', '\u0627\u0644\u0635\u0641\u062d\u0629 ' + A.arNum(v) + ' \u0645\u0646 ' + A.arNum(TOTAL_PAGES));
    var mid = document.getElementById('ocmid');
    if (mid) mid.textContent = '\u0627\u0644\u0635\u0641\u062d\u0629 ' + A.arNum(v) + ' \u0645\u0646 ' + A.arNum(TOTAL_PAGES);
  };
  App.ovlGo = function (el) {
    var tip = document.getElementById('octip');
    if (tip) tip.classList.remove('on');
    App.sliderGo(el);
  };

  function pageHTML(p) {
    var P = pages().p[p];
    var R = rowsHTML(p);
    var starts = R.starts;
    var marked = isMarked(p) ? p : 0;
    /* a page already measured off-screen paints with its own numbers in place:
       nothing has to be measured or re-flowed when it appears */
    var lay = cachedLayout(p);
    var mstyle = 'font-family:q' + p;
    if (lay) mstyle += ';font-size:' + lay.size.toFixed(2) + 'px;line-height:' + lay.lh.toFixed(2) + 'px';
    /* the page keeps its own top strip and folio whatever the overlay does */
    return '<div class="mwrap" id="mwrap">' +
        '<div class="mpage sk1" id="mpage" data-rows="' + R.n + '" style="' + mstyle + '">' +
          pageBodyHTML(p, R, P, starts, marked) +
        '</div>' +
      '</div>' + ovlHTML(p);
  }

  function markCard() {
    var q = qStore(), h = '';
    h += (App.contCard ? App.contCard() : '');
    var last = savedPos();
    if (last) {
      h += '<div class="card" style="background:var(--teal-tint);cursor:pointer" data-act="openPage" data-arg="' + App._.esc(JSON.stringify([last])) + '">' +
        '<div class="card-h" style="margin-bottom:2px"><h3 style="font-size:15px">متابعة القراءة من آخر موضع</h3>' +
        '<span class="pill p-low">آخر موضع</span></div>' +
        '<div style="font-size:13.5px;font-weight:700">صفحة ' + A.arNum(last) + '</div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:3px">' + (q.pos && q.pos.updatedAt ? A.dateLabel(new Date(q.pos.updatedAt)) : '') + '</div></div>';
    }
    var marks = marksSorted();
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">المرجعيات</h3>' +
      '<span class="pill p-mid">' + A.arNum(marks.length) + '</span></div>';
    if (!marks.length) {
      h += '<div class="empty">مفيش مرجعيات محفوظة.<br>افتح أي صفحة واضغط علامة الحفظ فوق.</div>';
    } else {
      for (var i = 0; i < marks.length; i++) h += markRowHTML(marks[i]);
    }
    h += '</div>';

    var k = mk().khatma;
    var perDay = Math.ceil(TOTAL_PAGES / Math.max(1, k.days));
    var pct = Math.min(1, (k.pages || 0) / TOTAL_PAGES);
    var left = Math.max(0, TOTAL_PAGES - (k.pages || 0));
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">خطة الختمة</h3>' +
      '<span class="pill p-mid">' + A.arNum(perDay) + ' صفحة/يوم</span></div>' +
      '<div class="bar"><i style="width:' + (pct * 100).toFixed(1) + '%"></i></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:7px;font-size:12.5px;font-weight:700">' +
        '<span>' + A.arNum(k.pages || 0) + ' من ' + A.arNum(TOTAL_PAGES) + ' صفحة</span>' +
        '<span class="muted" style="font-weight:600">متبقٍّ ' + A.arNum(Math.ceil(left / perDay)) + ' يوم</span></div>' +
      '<div style="display:flex;gap:8px;margin-top:11px">' +
        '<button class="btn-line" style="flex:1;padding:9px;font-size:13px" data-act="khatmaAdd" data-arg="[1]">+ صفحة</button>' +
        '<button class="btn-line" style="flex:1;padding:9px;font-size:13px" data-act="khatmaAdd" data-arg="[5]">+ ٥ صفحات</button>' +
        '<button class="btn-line" style="padding:9px 12px;font-size:13px" data-act="mushafTab" data-arg="[&quot;khatma&quot;]">الخطة</button>' +
      '</div></div>';
    return h;
  }

  function surahListHTML() {
    var list = '', q = query.trim();
    for (var i = 0; i < 114; i++) {
      var nm = surahName(i);
      /* الأسماء في الملف مشكولة («سُورَةُ الكَهْفِ»)، فالبحث بيتطابق بعد
         تجريد التشكيل وتوحيد الهمزات، عشان الكتابة العادية تلاقي السورة */
      if (q && norm(nm).indexOf(norm(q)) < 0 && String(i + 1) !== q) continue;
      list += '<div class="srow2" data-act="openPage" data-arg="' + App._.esc(JSON.stringify([pages().s[i]])) + '">' +
        '<div class="snum">' + A.arNum(i + 1) + '</div>' +
        '<div style="flex:1"><div class="snm qnm">' + A.esc(nm) + '</div>' +
        '<div class="ssub">' + window.QURAN.s[i][3] + ' · ' + A.arNum(window.QURAN.s[i][2]) + ' آية · <span class="spg">صفحة ' + A.arNum(pages().s[i]) + '</span></div></div></div>';
    }
    if (!list) list = '<div class="empty">لا توجد سورة بهذا الاسم.<br>جرّب جزء من الاسم أو رقم السورة.</div>';
    return '<div class="card" style="padding:4px 16px">' + list + '</div>';
  }

  function juzListHTML() {
    var list = '', q = query.trim();
    var qn = /^[0-9٠-٩]+$/.test(q) ? parseInt(q.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10) : 0;
    for (var i = 1; i <= 30; i++) {
      if (q && qn && qn !== i) continue;
      if (q && !qn && String(i).indexOf(q) < 0) continue;
      list += '<div class="srow2" data-act="openPage" data-arg="' + App._.esc(JSON.stringify([pages().j[i - 1]])) + '">' +
        '<div class="snum">' + A.arNum(i) + '</div>' +
        '<div style="flex:1"><div class="snm">الجزء ' + A.arNum(i) + '</div>' +
        '<div class="ssub">يبدأ من صفحة ' + A.arNum(pages().j[i - 1]) + '</div></div></div>';
    }
    if (!list) list = '<div class="empty">مفيش جزء بالرقم ده.</div>';
    return '<div class="card" style="padding:4px 16px">' + list + '</div>';
  }

  var pgBlock = 0;
  function pageGridHTML() {
    var q = query.trim();
    var qn = /^[0-9٠-٩]+$/.test(q) ? parseInt(q.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10) : 0;
    var k, g;
    if (q) {
      /* بحث برقم الصفحة: أي صفحة رقمها فيه الرقم اللي كتبته */
      var hitsP = [];
      for (var p2 = 1; p2 <= TOTAL_PAGES && hitsP.length < 60; p2++) {
        if (qn ? p2 === qn : String(p2).indexOf(q) >= 0) hitsP.push(p2);
      }
      if (!hitsP.length) return '<div class="card"><div class="empty">مفيش صفحة بالرقم ده.</div></div>';
      g = '<div class="pgrid">';
      for (k = 0; k < hitsP.length; k++) {
        g += '<button class="pgbtn' + (hitsP[k] === page ? ' on' : '') + '"' +
          (hitsP[k] === page ? ' aria-current="page"' : '') +
          ' data-act="openPage" data-arg="' + App._.esc(JSON.stringify([hitsP[k]])) + '">' + A.arNum(hitsP[k]) + '</button>';
      }
      return '<div class="card"><div class="card-h"><h3>نتيجة البحث</h3><span class="pill p-mid">' +
        A.arNum(hitsP.length) + '</span></div>' + g + '</div></div>';
    }
    /* من غير بحث: مجموعات عشرينية، والبلوك المفتوح بيوري صفحاته (٢٠ عنصر بس) */
    var per = 20, blocks = Math.ceil(TOTAL_PAGES / per), b;
    var h = '<div class="card"><div class="card-h"><h3>كل الصفحات</h3><span class="pill p-mid">' + A.arNum(TOTAL_PAGES) + '</span></div>';
    h += '<div class="pgblocks">';
    for (b = 0; b < blocks; b++) {
      var a1 = b * per + 1, a2 = Math.min(TOTAL_PAGES, (b + 1) * per);
      h += '<button class="pgblk' + (pgBlock === b ? ' on' : '') + '" aria-pressed="' + (pgBlock === b) + '" ' +
        'data-act="pgPick" data-arg="' + App._.esc(JSON.stringify([b])) + '">' + A.arNum(a1) + '–' + A.arNum(a2) + '</button>';
    }
    h += '</div><div class="pgrid">';
    var s1 = pgBlock * per + 1, s2 = Math.min(TOTAL_PAGES, (pgBlock + 1) * per);
    for (var pp = s1; pp <= s2; pp++) {
      var cur = pp === page;
      h += '<button class="pgbtn' + (cur ? ' on' : '') + '"' + (cur ? ' aria-current="page"' : '') +
        ' data-act="openPage" data-arg="' + App._.esc(JSON.stringify([pp])) + '">' + A.arNum(pp) + '</button>';
    }
    return h + '</div></div>';
  }
  App.pgPick = function (b) { pgBlock = b; A.render(); };

  function ayatHTML() {
    var q = query.trim();
    if (norm(q).length < 2) return '<div class="card"><div class="empty">أدخل كلمتين من الآية التي تبحث عنها</div></div>';
    if (!hits.length) hits = searchAyahs(q);
    var rows = '';
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      rows += '<div class="srow2" style="align-items:flex-start" data-act="mushafOpenAt" data-arg="' + App._.esc(JSON.stringify([h.s,h.a])) + '">' +
        '<div class="snum">' + A.arNum(h.a + 1) + '</div>' +
        '<div style="flex:1"><div class="ssub" style="margin:0 0 2px">' + A.esc(surahName(h.s)) + ' · صفحة ' + A.arNum(pageOfVerse((h.s + 1) + ':' + (h.a + 1))) + '</div>' +
        '<div class="quran-text" style="font-size:15.5px;line-height:1.95">' + A.esc(window.QURAN.a[h.s][h.a]) + '</div></div></div>';
    }
    if (!rows) rows = '<div class="empty">لم يُعثر على آية بهذا النص.<br>جرّب كلمة أقصر.</div>';
    return '<div class="card" style="padding:4px 16px">' + rows + '</div>';
  }

  var normCache = null;
  /* Comparing only: the ayah shown to the reader always comes from QURAN.a
     untouched. Diacritics, tatweel and the Quranic marks go, the hamza forms
     are folded, and runs of whitespace collapse to one space so a word split
     across a line break still matches. */
  function norm(t) {
    return String(t).replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640\u0653-\u0655\u06DF-\u06E8]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\u200C|\u200D|\u00A0/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  /* the first search pays for normalising the whole mushaf (about 50 ms here,
     more on a slow phone). It is built in the background while the reader is
     still on the page, so the first keystroke finds it ready. */
  var warmT = null;
  function warmSearch() {
    if (normCache) return;
    var build = function () {
      if (normCache) return;
      var rows = [];
      for (var s = 0; s < 114; s++) {
        var arr = window.QURAN.a[s], row = [];
        for (var a = 0; a < arr.length; a++) row.push(norm(arr[a]));
        rows.push(row);
      }
      normCache = rows;
    };
    if (window.requestIdleCallback) { try { requestIdleCallback(build, { timeout: 2500 }); return; } catch (e) {} }
    if (warmT) clearTimeout(warmT);
    warmT = setTimeout(build, 900);
  }
  App.warmSearch = warmSearch;

  function searchAyahs(q) {
    var nq = norm(q).trim();
    if (nq.length < 2) return [];
    if (!normCache) {
      normCache = [];
      for (var s = 0; s < 114; s++) {
        var arr = window.QURAN.a[s], row = [];
        for (var a = 0; a < arr.length; a++) row.push(norm(arr[a]));
        normCache.push(row);
      }
    }
    var out = [];
    for (var s2 = 0; s2 < 114 && out.length < 60; s2++) {
      for (var a2 = 0; a2 < normCache[s2].length; a2++) {
        if (normCache[s2][a2].indexOf(nq) >= 0) { out.push({ s: s2, a: a2 }); if (out.length >= 60) break; }
      }
    }
    return out;
  }

  function khatmaHTML() {
    var k = mk().khatma;
    var perDay = Math.ceil(TOTAL_PAGES / Math.max(1, k.days));
    var pct = Math.min(1, (k.pages || 0) / TOTAL_PAGES);
    var finish = '';
    if (k.pages > 0) finish = A.dateLabel(A.addDays(new Date(), Math.ceil((TOTAL_PAGES - k.pages) / perDay)));
    return '<div class="card" style="text-align:center;padding:22px 16px">' +
      '<div style="font-size:13px;color:var(--muted);font-weight:700">ختمة القرآن</div>' +
      '<div style="font-size:40px;font-weight:800;color:var(--teal);margin:2px 0">' + A.arNum(k.pages || 0) + '</div>' +
      '<div style="font-size:13px;font-weight:700">من ' + A.arNum(TOTAL_PAGES) + ' صفحة · <span dir="ltr">' + A.arNum(Math.round(pct * 100)) + '٪</span></div>' +
      '<div class="bar" style="margin-top:14px"><i style="width:' + (pct * 100).toFixed(1) + '%"></i></div>' +
      '<div style="display:flex;gap:8px;margin-top:14px">' +
        '<button class="btn-line" style="flex:1" data-act="khatmaAdd" data-arg="[1]">+ صفحة</button>' +
        '<button class="btn-teal" style="flex:1.4" data-act="khatmaAdd" data-arg="[5]">+ ٥ صفحات</button></div>' +
      (finish ? '<div class="muted" style="font-size:12.5px;margin-top:12px">إذا واصلت قراءة ' + A.arNum(perDay) + ' صفحة يوميًا، فستتمّ الختمة نحو ' + A.esc(finish) + '</div>' : '') +
      '</div>' +
      '<div class="card"><div class="srow"><span>في كم يوم تريد إتمام الختمة؟</span><select onchange="App.khatmaDays(this.value)">' +
      [30, 60, 90, 180, 365].map(function (n) { return '<option value="' + n + '"' + (k.days === n ? ' selected' : '') + '>' + A.arNum(n) + ' يوم</option>'; }).join('') +
      '</select></div>' +
      '<div class="srow"><span>المطلوب كل يوم</span><b style="color:var(--teal)">' + A.arNum(perDay) + ' صفحة</b></div>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="khatmaReset" data-arg="[]">ابدأ ختمة جديدة من الصفر</button></div>';
  }

  /* ---------- the audio section ---------- */
  function audioNowHTML() {
    if (!player) return '';
    return '<div class="card" id="audioNow"><div class="srow"><span>قيد التشغيل</span><b>' +
        A.esc(surahName(player.s)) + ' \u00b7 ' + A.arNum(player.a + 1) + '</b></div>' +
      '<div class="srow"><span>الوضع</span><b>' + (MODE_LABEL[player.mode] || '') + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<button class="btn-line" style="flex:1" data-act="mushafToggle" data-arg="[]">' + (playing ? 'إيقاف مؤقت' : 'متابعة') + '</button>' +
      '<button class="btn-line" style="flex:1" data-act="mushafStop" data-arg="[]">إغلاق التلاوة</button></div></div>';
  }

  /* a star beside the reciter: he marks the ones he wants, and the mark is
     kept in his own settings */
  function favList() {
    var st = S().settings;
    if (!st.favRecs || !st.favRecs.length) st.favRecs = [];
    return st.favRecs;
  }
  function isFav(dir) { return favList().indexOf(dir) >= 0; }
  function starSvg(on) {
    return '<svg viewBox="0 0 24 24" style="width:22px;height:22px;' +
      (on ? 'fill:#E7B32B;stroke:#C99A1F' : 'fill:none;stroke:currentColor') +
      ';stroke-width:1.8;stroke-linejoin:round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.7l5.8-.8z"/></svg>';
  }
  App.recFav = function (i) {
    var dir = RECITERS[i].dir, l = favList(), at = l.indexOf(dir);
    if (at >= 0) l.splice(at, 1); else l.push(dir);
    A.save(); A.render();
  };
  /* a reciter opens his own surahs: the whole list, ready to download */
  App.recOpen = function (i) {
    S().settings.reciter = i;
    dlRec = i;
    A.save();
    App.mushafTab('dl');
  };

  function audioHTML() {
    var st = S();
    var rec = st.settings.reciter || 0;
    var mode = st.settings.audioMode || 'quran';
    var lp = st.settings.lastPlay;
    var modeChips = [['quran', 'متواصل'], ['surah', 'سورة واحدة'], ['one', 'آية واحدة']].map(function (m) {
      return '<button class="chip' + (mode === m[0] ? ' on' : '') + '" data-act="audioMode" data-arg="[&quot;' + m[0] + '&quot;]">' + m[1] + '</button>';
    }).join('');
    /* a vertical list: the name in full, and a portrait slot beside it. The
       slot carries a drawn mark until a verified photograph exists for that
       reciter, so nothing looks like a photo of a person when it is not. */
    var recChips = '<div class="rlist">' + RECITERS.map(function (r, i) {
      var fav = isFav(r.dir);
      return '<div class="rrow' + (rec === i ? ' on' : '') + '" data-act="recOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
        '<span class="rpic">' + (r.img ? '<img src="' + r.img + '" alt="">' : OV.book) + '</span>' +
        '<span class="rnm">' + A.esc(r.name) +
          (r.src && r.have ? '<i style="display:block;font-style:normal;font-size:11.5px;font-weight:600;opacity:.7">' +
            A.arNum(r.have.length) + ' \u0633\u0648\u0631\u0629 \u0645\u062a\u0627\u062d\u0629</i>' : '') +
        '</span>' +
        '<button class="rfav' + (fav ? ' on' : '') + '" aria-label="مفضل" ' +
          'data-act="recFav" data-arg="[' + i + ']">' + starSvg(fav) + '</button>' +
        '</div>';
    }).join('') + '</div>';
    var opts = '';
    for (var i = 0; i < 114; i++) opts += '<option value="' + i + '">' + A.arNum(i + 1) + ' \u00b7 ' + A.esc(surahName(i)) + '</option>';
    var now = audioNowHTML();
    var cur = player ? ('\u0627\u0644\u0622\u0646: ' + A.esc(surahName(player.s)) + ' \u00b7 \u0622\u064a\u0629 ' + A.arNum(player.a + 1)) : 'متوقفة';
    var transport =
      '<div class="card" style="padding:14px 16px">' +
        '<div style="font-size:13px;font-weight:800;margin-bottom:10px">' + cur + '</div>' +
        '<div class="op-c" style="gap:28px">' +
          '<button data-act="mushafPrev" data-arg="[]">' + OV.prev + '</button>' +
          '<button class="op-play" data-act="mushafToggle" data-arg="[]">' + (playing ? OV.pause : OV.play) + '</button>' +
          '<button data-act="mushafNext" data-arg="[]">' + OV.next + '</button>' +
          '<button class="op-rep' + (repeatMode() ? ' on' : '') + '" data-act="mushafRepeat" data-arg="[]">' + OV.rep + (repeatMode() ? '<b>' + (repeatMode() === 1 ? '١' : '٢') + '</b>' : '') + '</button>' +
        '</div>' +
      '</div>';
    return transport + '<div class="card">' +
        '<div style="font-size:15px;font-weight:800">التلاوة</div>' +
        '<div class="muted" style="font-size:12.5px;line-height:1.9;margin-top:4px">' +
          'تستمر التلاوة تلقائيًا ولا تتوقف عند نهاية كل آية. في وضع «متواصل» تستمر حتى نهاية المصحف.' +
        '</div>' +
        '<div class="chips" style="padding:10px 0 0;flex-wrap:wrap">' + modeChips + '</div>' +
        '<button class="btn-teal" style="display:block;width:100%;margin-top:12px" data-act="audioResume" data-arg="[]">' +
          (lp ? 'المتابعة من «' + A.esc(surahName(lp.s)) + ' \u00b7 ' + A.arNum((lp.a || 0) + 1) + '»' : 'شغّل من بداية المصحف') +
        '</button>' +
        '<button class="btn-line" style="display:block;width:100%;margin-top:8px" data-act="audioPlay" data-arg="[0, 0]">شغّل من سورة الفاتحة</button>' +
      '</div>' +
      now +
      '<div class="card">' +
        '<div style="font-size:13.5px;font-weight:800;margin-bottom:8px">القارئ</div>' +
        '<div style="padding:0">' + recChips + '</div>' +
        '<div class="dl-note" style="margin-top:8px">التلاوات من everyayah.com و mp3quran.net و way2quran.com (يقدّم المصدران الأخيران ملفًا مستقلًا لكل سورة)، والصور من ويكيميديا كومنز برخص حرة. التنزيل للاستماع الشخصي على جهازك. تُزال الروابط التي يطلب أصحاب الحقوق إزالتها. تظهر أيقونة المصحف عند عدم توفر صورة موثّقة للقارئ.</div>' +
        /* the dropdown under the list is gone (he marked it): the same job is
           done by one button that opens the surah list to pick from */
        '<div style="font-size:13.5px;font-weight:800;margin:14px 0 6px">تشغيل سورة</div>' +
        '<button class="btn-line" style="width:100%" data-act="audioSurahSheet" data-arg="[]">عرض قائمة السور</button>' +
        '<div class="muted" style="font-size:12px;line-height:1.8;margin-top:10px">' +
          'للاستماع من دون إنترنت، نزّل السور من قسم «التحميل» ثم استمع إليها من جهازك.' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div style="font-size:13.5px;font-weight:800;margin-bottom:8px">' + A.t('الأدعية') + '</div>' +
        '<div class="dlhsub" style="margin:0 0 10px">' + A.arNum((window.DUAS || []).length) + ' ' + A.t('دعاء مشهور بصوت قرّاء ومشايخ مختلفين') + '</div>' +
        '<button class="btn-line" style="width:100%" data-act="duaSheet" data-arg="[]">' + A.t('عرض قائمة الأدعية') + '</button>' +
      '</div>';
  }

  App.audioMode = function (m) { S().settings.audioMode = m; A.save(); A.render(); };
  /* تغيير القارئ وسط التشغيل: قبل كده كان الصوت بيقف والاختيار بيتغيّر بس.
     دلوقتي بيكمّل من نفس السورة والآية بالقارئ الجديد (ومن نفس الثانية لو
     القارئ الجديد آية-بآية). */
  function switchReciter(i) {
    i = +i || 0;
    var keep = null;
    if (player && playing) {
      var el = eng.els[eng.cur];
      keep = { s: player.s, a: Math.max(0, player.a), mode: player.mode, off: el ? (el.currentTime || 0) : 0 };
    }
    S().settings.reciter = i;
    if (RECITERS[i] && RECITERS[i].dir) S().settings.reciterDir = RECITERS[i].dir;
    A.save();
    if (keep) { playAyah(keep.s, keep.a, i, keep.mode, keep.off); A.render(); return true; }
    A.render(); return false;
  }
  App.audioReciter = function (i) { switchReciter(i); };
  /* repeat: 0 off, 1 the ayah, 2 the passage (the page being read) */
  var REPEAT_LABEL = { 0: 'التكرار متوقف', 1: 'تكرار الآية', 2: 'تكرار المقطع' };
  function repeatMode() { var v = S().settings.repeat; return (v === 1 || v === 2) ? v : 0; }
  function pageSpan(p) {
    var P = pages().p[p] || {}, first = null, last = null;
    for (var i = 0; i < (P.l || []).length; i++) {
      var rf = P.l[i] && P.l[i][1];
      if (!rf || !rf.length) continue;
      if (!first) first = { s: rf[0][0], a: rf[0][1] };
      var e = rf[rf.length - 1];
      last = { s: e[0], a: e[1] };
    }
    return { first: first, last: last };
  }
  function applyRepeat(pl) {
    var v = repeatMode();
    if (!pl) return;
    if (v === 1) { pl.segStart = { s: pl.s, a: pl.a }; pl.stopAt = { s: pl.s, a: pl.a }; }
    else if (v === 2) { var sp = pageSpan(pl.page || 1); if (sp.first) { pl.segStart = sp.first; pl.stopAt = sp.last; } }
    else { pl.segStart = null; pl.stopAt = null; }
  }
  function repeatRestart() {
    if (!player || !repeatMode()) return false;
    var st = player.segStart || { s: player.s, a: player.a };
    playAyah(st.s, st.a, player.rec, player.mode);
    return true;
  }
  App.mushafRepeat = function () {
    var st = S(), v = repeatMode();
    st.settings.repeat = v === 0 ? 1 : (v === 1 ? 2 : 0);
    A.save();
    if (player) applyRepeat(player);
    A.toast(REPEAT_LABEL[st.settings.repeat]);
    renderPlayer(); A.render();
  };
  App.audioPlay = function (s, a) {
    playAyah(s, a, S().settings.reciter || 0, S().settings.audioMode || 'quran');
    A.render();
  };
  App.audioResume = function () {
    var st = S(), lp = st.settings.lastPlay;
    var s = (lp && typeof lp.s === 'number') ? lp.s : 0;
    var a = (lp && typeof lp.a === 'number') ? lp.a : 0;
    playAyah(s, a, st.settings.reciter || 0, st.settings.audioMode || 'quran');
    A.render();
  };
  /* ---------- the duas tab: one audio element, one list ---------- */
  var duaEl = null, duaIdx = -1;
  function duaStop() { if (duaEl) { try { duaEl.pause(); } catch (e) {} } duaIdx = -1; duaPaint(); }
  function duaPaint() {
    var rows = document.querySelectorAll('#sheet .duarow');
    for (var k = 0; k < rows.length; k++) {
      var i = +rows[k].getAttribute('data-i');
      var on = !!(duaEl && !duaEl.paused && duaIdx === i);
      rows[k].className = 'duarow' + (on ? ' on' : '');
      var b = rows[k].querySelector('.dlplay');
      if (b) b.innerHTML = on ? A.IC.pause : A.IC.play;
    }
  }
  App.duaSheet = function () {
    var list = window.DUAS || [];
    var h = '<div class="duawrap">';
    for (var i = 0; i < list.length; i++) {
      h += '<div class="duarow' + ((duaEl && !duaEl.paused && duaIdx === i) ? ' on' : '') + '" data-i="' + i + '">' +
        '<div class="dln"><b>' + A.esc(list[i].t) + '</b><span>' +
        (list[i].t.indexOf(list[i].r) >= 0 ? '' : A.esc(list[i].r) + ' \u00b7 ') + A.esc(list[i].d) + '</span></div>' +
        '<div class="dlacts"><button class="dlplay' + ((duaEl && !duaEl.paused && duaIdx === i) ? ' on' : '') + '" ' +
        'data-act="duaPlay" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + ((duaEl && !duaEl.paused && duaIdx === i) ? A.IC.pause : A.IC.play) + '</button></div></div>';
    }
    h += '</div>';
    A.openSheet('<h3>' + A.t('الأدعية') + '</h3>' + h);
  };
  App.duaPlay = function (i) {
    var list = window.DUAS || [];
    if (!list[i]) return;
    if (duaEl && duaIdx === i && !duaEl.paused) { duaEl.pause(); duaPaint(); return; }
    if (!duaEl) {
      duaEl = new Audio();
      duaEl.preload = 'none';
      duaEl.onended = function () { duaIdx = -1; duaPaint(); };
      duaEl.onerror = function () { A.toast('تعذّر تحميل الدعاء — تحقّق من اتصالك بالإنترنت'); duaIdx = -1; duaPaint(); };
    }
    if (duaIdx !== i) { duaEl.src = list[i].u; duaIdx = i; }
    try { duaEl.play(); } catch (e) { A.toast('تعذّر تشغيل الدعاء'); }
    duaPaint();
  };
  App.audioSurahSheet = function () {
    var list = '';
    for (var i = 0; i < 114; i++) {
      list += '<button class="srow2" style="width:100%;border:0;background:transparent;font-family:inherit;text-align:right" ' +
        'data-act="audioSurahPlay" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
        '<div class="snum">' + A.arNum(i + 1) + '</div>' +
        '<div style="flex:1"><div class="snm qnm">' + A.esc(surahName(i)) + '</div></div></button>';
    }
    A.openSheet('<h3>اختر سورة</h3>' + list);
  };
  App.audioSurahPlay = function (n) {
    A.closeSheet();
    playAyah(n, 0, S().settings.reciter || 0, S().settings.audioMode || 'quran');
    A.render();
  };
  App.audioSurah = function (sel) {
    if (sel.value === '') return;
    playAyah(+sel.value, 0, S().settings.reciter || 0, S().settings.audioMode || 'quran');
    A.render();
  };

  /* لوحة تنقل واحدة: السور / الأجزاء / الصفحات، والبحث جوه اللوحة نفسها،
     والاختيار بينقلك على طول. باقي الأدوات (بحث الآيات، الصوتيات، الختمة،
     التحميل) في صف تاني تحتهم عشان الثلاثة يفضلوا واضحين. */
  var NAV_TABS = [['sor', 'السور'], ['juz', 'الأجزاء'], ['page', 'الصفحات']];
  var MORE_TABS = [['ayat', 'بحث'], ['audio', 'الصوتيات'], ['khatma', 'الختمة'], ['dl', 'التحميل']];

  function indexHTML() {
    var inNav = tab === 'sor' || tab === 'juz' || tab === 'page';
    var navH = '<div class="mtabs3" role="tablist">' + NAV_TABS.map(function (t) {
      var on = tab === t[0];
      return '<button class="mtab' + (on ? ' on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') +
        '" data-act="mushafTab" data-arg="[&quot;' + t[0] + '&quot;]">' + t[1] + '</button>';
    }).join('') + '</div>';

    /* حقل واحد لكل تبويب: «الصفحات» حقل رقمي وزرار «فتح» في مكوّن واحد،
       والباقي حقل بحث واحد. مفيش حقلين متشابهين على نفس الشاشة. */
    var top = '';
    if (tab === 'page') {
      top = '<div class="mjump">' +
        '<input class="search" id="pgjump" type="number" inputmode="numeric" min="1" max="' + TOTAL_PAGES + '" ' +
        'placeholder="رقم الصفحة (١ - ٦٠٤)" value="' + A.esc(query) + '" aria-label="رقم الصفحة" ' +
        'oninput="App.mushafSearch(this.value)">' +
        '<button class="btn-teal mjump-b" id="jumpB" data-act="jumpPage" data-arg="[]">فتح</button></div>';
    } else if (inNav || tab === 'ayat') {
      var ph = tab === 'juz' ? 'ابحث برقم الجزء…'
        : tab === 'ayat' ? 'اكتب كلمة من الآية…'
        : 'ابحث باسم السورة أو رقم الصفحة';
      top = '<div class="msearch"><span class="msi">' + A.IC.search + '</span>' +
        '<input class="search" id="qsearch" placeholder="' + ph + '" value="' + A.esc(query) + '" ' +
        'aria-label="' + ph + '" oninput="App.mushafSearch(this.value)"></div>';
    }

    var body;
    if (tab === 'juz') body = juzListHTML();
    else if (tab === 'page') body = pageGridHTML();
    else if (tab === 'ayat') body = ayatHTML();
    else if (tab === 'audio') body = audioHTML();
    else if (tab === 'khatma') body = khatmaHTML();
    else if (tab === 'dl') body = dlHTML();
    else body = fontCard() + markCard() + surahListHTML();

    var toolsH = '<div class="mtools">' + MORE_TABS.map(function (t) {
      var on = tab === t[0];
      var ic = t[0] === 'ayat' ? A.IC.search : t[0] === 'audio' ? A.IC.hp
        : t[0] === 'khatma' ? A.IC.target : A.IC.dl;
      return '<button class="mtool' + (on ? ' on' : '') + '"' + (on ? ' aria-current="true"' : '') +
        ' data-act="mushafTab" data-arg="[&quot;' + t[0] + '&quot;]">' + ic + '<span>' + t[1] + '</span></button>';
    }).join('') + '</div>';

    return '<div class="hdr"><div><div class="sub">مصحف المدينة · ٦٠٤ صفحة · على جهازك</div><h1 class="xs">الانتقال في المصحف</h1></div>' +
      '<div class="round-btn" aria-hidden="true">' + A.IC.close + '</div></div>' +
      navH + top + body + toolsH +
      '<div class="mhint">نص المصحف والتفسير متاحان من غير إنترنت. التلاوات غير المحفوظة تحتاج اتصالًا.</div>' +
      '<div style="height:14px"></div>';
  }

  /* ---------- لوحة الانتقال (Bottom Sheet) ----------
     تبويبات: السور / الأجزاء / الصفحات / أدوات، والبحث جوه اللوحة، ولمسة
     واحدة بتقفل اللوحة وتنقل. اللوحة بتفتح فوق المصحف وما بتلمسش موضع القراءة. */
  var navQ = '', navTimer = null, navBusy = false, navSize = 0;

  function navTabNow() {
    var t = S().settings.mushafTab;
    return (t === 'juz' || t === 'page' || t === 'tools') ? t : 'sor';
  }
  function pageSurahIdx(p) {
    var arr = (window.PAGES2 && window.PAGES2.s) || [];
    var k = 0;
    for (var i = 0; i < arr.length; i++) { if (arr[i] <= p) k = i; else break; }
    return k;
  }
  function pageJuzNum(p) {
    var arr = (window.PAGES2 && window.PAGES2.j) || [];
    var k = 1;
    for (var i = 0; i < arr.length; i++) { if (arr[i] <= p) k = i + 1; else break; }
    return k;
  }
  function juzStartPage(j) { return ((window.PAGES2 && window.PAGES2.j) || [])[j - 1] || 1; }

  /* البحث: تطبيع عربي (تشكيل وتطويل وهمزات) وأرقام عربية وإنجليزية */
  function navNorm(t) {
    t = String(t || '');
    t = t.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    t = t.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه');
    t = t.replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
    return t.trim().toLowerCase();
  }

  function navRow(p, num, name, sub, cur, aria) {
    return '<button class="mnav-row' + (cur ? ' cur' : '') + '" data-act="mnavGo" data-arg="' + App._.esc(JSON.stringify([p])) + '"' +
      (aria ? ' aria-label="' + A.esc(aria) + '"' : '') + '>' +
      '<span class="mnav-num">' + A.arNum(num) + '</span>' +
      '<span class="mnav-txt"><b>' + A.esc(name) + '</b>' + (sub ? '<i>' + A.esc(sub) + '</i>' : '') + '</span>' +
      '</button>';
  }

  function navBodyHTML() {
    var t = navTabNow(), q = navNorm(navQ), rows = '', i;
    var S1 = window.QURAN && window.QURAN.s || [];
    if (t === 'sor') {
      for (i = 0; i < 114; i++) {
        var nm = S1[i][0];
        if (q && navNorm(nm).indexOf(q) < 0 && String(i + 1) !== q && navNorm(String(i + 1)) !== q) continue;
        rows += navRow((window.PAGES2.s || [])[i] || 1, i + 1, nm,
          S1[i][3] + ' · ' + A.arNum(S1[i][2]) + ' آية · صفحة ' + A.arNum((window.PAGES2.s || [])[i] || 1),
          page === ((window.PAGES2.s || [])[i] || 1),
          'سورة ' + nm + '، السورة ' + A.arNum(i + 1) + '، ' + A.arNum(S1[i][2]) + ' آية، تبدأ في الصفحة ' + A.arNum((window.PAGES2.s || [])[i] || 1));
      }
    } else if (t === 'juz') {
      for (i = 1; i <= 30; i++) {
        if (q && navNorm(String(i)) !== q && navNorm('الجزء ' + i).indexOf(q) < 0) continue;
        var st = juzStartPage(i);
        rows += navRow(st, i, 'الجزء ' + A.arNum(i),
          'يبدأ في صفحة ' + A.arNum(st) + ' · ' + surahName(pageSurahIdx(st)),
          pageJuzNum(page) === i,
          'الجزء ' + A.arNum(i) + '، يبدأ في الصفحة ' + A.arNum(st));
      }
    } else if (t === 'page') {
      var from = 1, to = TOTAL_PAGES;
      if (q) {
        var list = [];
        for (i = 1; i <= TOTAL_PAGES && list.length < 80; i++) {
          if (navNorm(String(i)) === q || navNorm(String(i)).indexOf(q) >= 0) list.push(i);
        }
        for (i = 0; i < list.length; i++) {
          rows += navRow(list[i], list[i], surahName(pageSurahIdx(list[i])), 'الجزء ' + A.arNum(pageJuzNum(list[i])),
            list[i] === page, 'الصفحة ' + A.arNum(list[i]) + '، ' + surahName(pageSurahIdx(list[i])) + '، الجزء ' + A.arNum(pageJuzNum(list[i])));
        }
      } else {
        /* من غير بحث: صفحات الجزء اللي انت فيه، عشان القائمة تفضل خفيفة وواضحة */
        var jn = pageJuzNum(page);
        from = juzStartPage(jn);
        to = jn < 30 ? juzStartPage(jn + 1) - 1 : TOTAL_PAGES;
        for (i = from; i <= to; i++) {
          rows += navRow(i, i, surahName(pageSurahIdx(i)), 'الجزء ' + A.arNum(pageJuzNum(i)),
            i === page, 'الصفحة ' + A.arNum(i) + '، ' + surahName(pageSurahIdx(i)) + '، الجزء ' + A.arNum(pageJuzNum(i)));
        }
      }
    } else {
      var tools = [
        ['ayat', 'بحث في الآيات', 'ابحث بكلمة من نص المصحف'],
        ['audio', 'الصوتيات', 'التلاوات والتحميل'],
        ['khatma', 'الختمة', 'خطة الختمة ومتابعتها'],
        ['dl', 'التحميل', 'تنزيل السور للاستماع بلا إنترنت']
      ];
      for (i = 0; i < tools.length; i++) {
        if (q && navNorm(tools[i][1]).indexOf(q) < 0) continue;
        rows += '<button class="mnav-row" data-act="mnavTool" data-arg="[&quot;' + tools[i][0] + '&quot;]">' +
          '<span class="mnav-num">' + (A.IC[tools[i][0] === 'ayat' ? 'search' : tools[i][0] === 'audio' ? 'hp' : tools[i][0] === 'khatma' ? 'mark' : 'dl'] || '') + '</span>' +
          '<span class="mnav-txt"><b>' + tools[i][1] + '</b><i>' + tools[i][2] + '</i></span></button>';
      }
    }
    if (!rows) rows = '<div class="mnav-empty">لا توجد نتائج</div>';
    return rows;
  }

  function navHTML() {
    var t = navTabNow();
    var tabs = [['sor', 'السور'], ['juz', 'الأجزاء'], ['page', 'الصفحات'], ['tools', 'أدوات']];
    return '<div class="mnav-scrim" data-act="mushafNav" data-arg="[0]"></div>' +
      '<div class="mnav-sheet' + (navSize === 1 ? ' big' : navSize === 2 ? ' small' : '') + '" role="dialog" aria-label="لوحة الانتقال">' +
        '<div class="mnav-grab" data-act="mnavSize" data-arg="[]" onpointerdown="App.mnavDrag(event)" role="button" aria-label="تغيير حجم اللوحة"><span></span></div>' +
        '<div class="mnav-head"><b>انتقال</b>' +
          '<button class="mnav-x" data-act="mushafNav" data-arg="[0]" aria-label="إغلاق">✕</button></div>' +
        '<div class="mnav-tabs" role="tablist">' + tabs.map(function (x) {
          return '<button role="tab" aria-selected="' + (t === x[0] ? 'true' : 'false') + '" class="mnav-tab' + (t === x[0] ? ' on' : '') + '" ' +
            'data-act="mnavTab" data-arg="[&quot;' + x[0] + '&quot;]">' + x[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="mnav-search"><input id="mnavq" class="search" type="search" value="' + A.esc(navQ) + '" ' +
          'placeholder="' + (t === 'sor' ? 'ابحث عن سورة أو رقمها…' : t === 'juz' ? 'ابحث عن جزء…' : t === 'page' ? 'ابحث عن صفحة…' : 'ابحث في الأدوات…') + '" ' +
          'aria-label="بحث" oninput="App.mnavSearch(this.value)"></div>' +
        '<div class="mnav-body" id="mnavbody">' + navBodyHTML() + '</div>' +
      '</div>';
  }

  App.mushafNav = function (open) {
    var el = document.getElementById('mnavwrap');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mnavwrap';
      el.className = 'mnavwrap off';
      document.body.appendChild(el);
    }
    if (!open) { el.classList.add('off'); el.innerHTML = ''; return; }
    navQ = '';
    el.innerHTML = navHTML();
    el.classList.remove('off');
  };
  App.mnavSize = function () {
    /* ٧٠٪ → ٩٢٪ → ٢٨٪ → ٧٠٪ */
    navSize = navSize === 0 ? 1 : navSize === 1 ? 2 : 0;
    var sh = document.querySelector('.mnav-sheet');
    if (!sh) return;
    sh.classList.toggle('big', navSize === 1);
    sh.classList.toggle('small', navSize === 2);
  };
  /* سحب لأسفل يقفل اللوحة، زي ما المواصفة طلبت */
  App.mnavDrag = function (ev) {
    var y0 = ev.clientY || (ev.touches && ev.touches[0].clientY) || 0, moved = 0;
    function up(e) {
      var y1 = e.clientY || (e.changedTouches && e.changedTouches[0].clientY) || y0;
      moved = y1 - y0;
      document.removeEventListener('pointermove', mv);
      document.removeEventListener('pointerup', up);
      if (moved > 70) App.mushafNav(0);
    }
    function mv(e) { /* بنقيس بس، مفيش تحريك مباشر عشان ما يتلخبطش مع التمرير */ }
    document.addEventListener('pointermove', mv);
    document.addEventListener('pointerup', up);
  };
  App.mnavTab = function (t) {
    S().settings.mushafTab = t;
    A.save();
    /* تغيير التبويب ما بيمسحش البحث */
    var el = document.getElementById('mnavwrap');
    if (el) el.innerHTML = navHTML();
  };
  App.mnavSearch = function (v) {
    navQ = v;
    if (navTimer) clearTimeout(navTimer);
    navTimer = setTimeout(function () {
      var b = document.getElementById('mnavbody');
      if (b) b.innerHTML = navBodyHTML();
    }, 180);
  };
  /* لمسة واحدة: اللوحة تقفل، والمصحف ينتقل، والموضع بيتحفظ بعد ما الصفحة تستقر */
  App.mnavGo = function (p) {
    if (navBusy) return;
    navBusy = true;
    App.mushafNav(0);
    App.openPage(p);
    setTimeout(function () { navBusy = false; }, 450);
  };
  App.mnavTool = function (t) {
    App.mushafNav(0);
    App.mushafTab(t);
  };

  /* QPC page layout: fixed pitch/font ratio; measure each page and cache it. */
  var layCache = {}, lastDims = null;
  var LINE_PITCH_RATIO = 2.09;
  var PERF = { render: 0, layout: 0, turn: 0, cached: false };
  App._perf = PERF;

  /* the room the lines actually get: the body's box without its padding */
  function innerSize(el) {
    var cs = getComputedStyle(el);
    var w = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var h = el.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    return { w: w, h: h };
  }
  function dimsNow() {
    var body = document.getElementById('mbody');
    if (!body) return null;
    var d = innerSize(body);
    if (!d.w || !d.h) return null;
    return d;
  }
  /* Every layout in this file takes its box from here, and only here: the page
     is measured and cached against the very same numbers, so the same page can
     never be laid out for one box and cached under another. When the element is
     not measurable yet (mid-transition) the last real measurement is used. */
  function pageBox() {
    var d = dimsNow();
    if (d) { lastDims = d; return d; }
    return lastDims || null;
  }
  /* حجم خط المصحف: معامل واحد لكل درجة. «طبيعي» = ١ يعني الصفحة زي ما هي
     مضبوطة على طبعة المدينة بالظبط، والباقي بيكبّر أو يصغّر الصفحة كلها. */
  var SIZE_SCALE = [0.88, 1, 1.08, 1.16, 1.24];
  function sizeScale() {
    var st = (S() || {}).settings || {};
    var i = st.mushafSize == null ? 1 : (st.mushafSize | 0);
    if (i < 0 || i >= SIZE_SCALE.length) i = 1;
    return SIZE_SCALE[i];
  }
  App.MUSHAF_SCALE = SIZE_SCALE;
  App.mushafScale = sizeScale;
  function ckey(p, d) { return p + '@' + d.w + 'x' + d.h + '#' + sizeScale(); }
  function cachedLayout(p) {
    var d = lastDims || dimsNow();
    if (!d) return null;
    return layCache[ckey(p, d)] || null;
  }

  /* measure a .mbody that is not on screen: returns the numbers only */
  function computeLayout(bodyEl, availW, availH, pg) {
    var rows = bodyEl.querySelectorAll('.mline');
    if (!rows.length || !availW || !availH) return null;
    var nRows = rows.length, target = Math.max(1, availW - 2);
    var widest = 0, basmWidth = 0, widestText = '', basmText = '', i, lt;
    bodyEl.style.fontSize = '20px';
    bodyEl.style.lineHeight = '30px';
    for (i = 0; i < rows.length; i++) {
      lt = rows[i].querySelector('.lt');
      rows[i].style.height = '';
      rows[i].style.minHeight = '';
      rows[i].style.flex = '';
      rows[i].style.lineHeight = '';
      if (!lt) continue;
      lt.style.fontSize = '';
      lt.style.wordSpacing = '0px';
      if (rows[i].className.indexOf('bsm') >= 0) {
        basmText = lt.textContent || '';
        basmWidth = lt.getBoundingClientRect().width;
      } else if (rows[i].className.indexOf('head') < 0) {
        var w = lt.getBoundingClientRect().width;
        if (w > widest) { widest = w; widestText = lt.textContent || ''; }
      }
    }
    if (!widest && !basmWidth) return null;

    /* Measure QPC ink at the same test size; compensate q1 by ink height. */
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    function inkHeight(text, family) {
      if (!ctx || !text) return 0;
      try {
        ctx.font = '20px "' + family + '"';
        var m = ctx.measureText(text);
        var h = (m.actualBoundingBoxAscent || 0) + (m.actualBoundingBoxDescent || 0);
        if (!h) h = (m.fontBoundingBoxAscent || 0) + (m.fontBoundingBoxDescent || 0);
        return h || 0;
      } catch (e) { return 0; }
    }
    var pageFamily = (getComputedStyle(bodyEl).fontFamily || '').split(',')[0].replace(/["']/g, '').trim();
    var normalInk = inkHeight(widestText, pageFamily);
    var basmInk = inkHeight(basmText, 'q1');
    /* The ratio is only trusted as a small correction. Measured on page 2 the
       canvas gives 1.32, which renders the basmalah a third larger than the ayat
       it sits above - the opposite of what matching the ink was meant to do, so
       the canvas measurement of these private-use glyphs is not reliable enough
       to drive the size. Clamped to a +-10% correction. */
    var bsmScale = normalInk > 0 && basmInk > 0 ? normalInk / basmInk : 1;
    if (bsmScale > 1.1) bsmScale = 1.1;
    if (bsmScale < 0.9) bsmScale = 0.9;
    widest = Math.max(widest, basmWidth * bsmScale);
    if (!widest) return null;
    /* The Madinah mushaf is a fixed grid: 15 rows on every page, and a surah
       name takes one of those rows. The pitch is therefore the page box divided
       by 15 on every page, never by the number of rows the page happens to
       carry (116 pages of the layout carry 11-14), so every page is
       typographically identical and the type does not change size as the reader
       turns. */
    var widthFit = 20 * target / widest;
    /* The print's frame is fixed and every page fills it: the pitch is the
       frame's height over the rows this page actually carries. Pages that carry
       the full 15 rows land on the print's own 46px pitch; the short pages
       spread over the same frame instead of leaving a band of paper empty. */
    var pitch = availH / (nRows >= 15 ? 15 : nRows);
    var basePitch = availH / 15;
    /* ONE type size for all 604 pages, measured off the Golden Quran's own
       page: its ink on the same words is 1.15x ours at the same measure, and
       its line pitch is 1.99x its type size, so the print's size is 5.90% of
       the screen width. The two 8-line opening pages keep the print's own
       larger type, which the pitch of their own box sets. */
    var GOLDEN_SIZE_VW = 0.0590;
    /* القياس من عرض الصفحة نفسها، مش من عرض الشاشة: على شاشة كبيرة الصفحة
       بتقعد في عمود ٥٢٠px، وكان الحساب من innerWidth بيكبّر الحرف لـ٧٥px
       جوه عمود ٤٨٤px فالسطور تتراكب. */
    /* SPEC: حجم الحرف = ٥٫٩٠٪ من عرض الشاشة، ثابت لكل الصفحات — مش من عرض
       البلوك ولا بسقف «أعرض سطر»، لأن التطبيق بيضبط السطر بالـword-spacing
       (سالب لو لزم) مش بتصغير الحرف. */
    var vw = (window.innerWidth || document.documentElement.clientWidth || 393);
    var size = vw * GOLDEN_SIZE_VW;
    /* على شاشة عريضة الصفحة بتقعد في عمود: الحرف يتبع عرض العمود وقتها */
    if (availW && availW < vw * 0.9 && availW * GOLDEN_SIZE_VW < size) size = availW * GOLDEN_SIZE_VW;
    var baseSize = size;   /* the basmalah keeps the base size on every page */
    /* The two opening pages carry 9 rows where the grid carries 15, and the
       print sets their type larger: measured on the Golden page the widest
       line is 88% of the measure there (325.3 of 370.2 on p1, 326 of 370.2 on
       p2), so their size is the one that puts the widest line at 88%. */
    if (nRows < 15) {
      /* a short page would need its type to grow with the pitch; the print
         grows it only so far (its opening page is 1.19x the body size), so the
         type stops at 1.2x and the block is centred in what is left. */
      var want = size * (pitch / basePitch);
      var capSize = size * 1.2;
      if (want > capSize) { size = capSize; pitch = basePitch; }
      else if (want > size) { size = want; }
    }
    /* حجم الخط من الإعدادات: النوع والمسافة بين السطور بيكبروا مع بعض،
       فالصفحة تتكبّر كوحدة واحدة. فوق «طبيعي» السطر الطويل بيلفّ بدل ما
       يتقص، والصفحة بتطول وبتتمرّر رأسيًا — مفيش تمرير أفقي. */
    var f = sizeScale();
    if (f !== 1) {
      size *= f; baseSize *= f;
      /* a page carrying the full grid keeps the frame's own pitch, so a smaller
         type leaves no empty band above the first line: the type shrinks inside
         the same 15 rows. Short pages still shrink as one block. */
      if (nRows < 15) pitch *= f;
    }
    /* فوق «طبيعي» شبكة المصحف الطباعية مبتستوعبش نوع أكبر: السطر الطباعي
       بيبقى أعرض من العرض المتاح. فالقراءة بتتحول لنص متصل مبروز بنفس الحجم
       المختار: الكلمات بتلفّ طبيعي، مفيش كلمة بتتقص، مفيش تمرير أفقي،
       والصفحة بتطول وبتتمرّر رأسيًا. */
    var flow = f > 1.02;
    var lh = pitch;
    /* خط المصحف محتاج مسافة سطر ≈ ١٫٦× حجم الحرف. لو الحساب طلّع الحرف أكبر
       من كده بالنسبة لارتفاع السطر، الحرف هو اللي ينزل — عشان السطور ما
       تتراكبش على أي شاشة. */
    var MIN_LH_RATIO = 1.55;
    if (size > lh / MIN_LH_RATIO) {
      size = lh / MIN_LH_RATIO;
      if (baseSize > size) baseSize = size;
    }

    bodyEl.style.fontSize = size.toFixed(2) + 'px';
    bodyEl.style.lineHeight = lh.toFixed(2) + 'px';
    /* أول صفحتين: كل آية سطر. الفاتحة حرفها كبير زي صفحة المطبعة، وآية ١:٧
       الأطول من البلوك بتلفّ سطر تاني بنفس الحرف (زي المرجع). البقرة حرفها
       أصغر عشان الآيات الخمسة كلها تقعد سطر واحد — فبنقيس أوسع آية ونصغّر
       الصفحة كلها بمقدارها، مش سطر لوحده. */
    var pageK = 1;
    if (pg === 2 && !flow) {
      var probes = bodyEl.querySelectorAll('.mline');
      for (var pj = 0; pj < probes.length; pj++) {
        if (probes[pj].className.indexOf('head') >= 0) continue;
        var plt = probes[pj].querySelector('.lt');
        if (!plt) continue;
        plt.style.wordSpacing = '0px';
        plt.style.fontSize = '';
        var pw = plt.getBoundingClientRect().width;
        if (pw > target + 0.5) pageK = Math.min(pageK, target / pw);
      }
    }
    var wrapAyah = (pg === 1) && !flow;
    var res = { size: size, lh: lh, ws: [], rfs: [], bsm: [], rows: nRows, flow: flow,
                wrap: wrapAyah, center: f < 0.999 };
    for (i = 0; i < rows.length; i++) {
      lt = rows[i].querySelector('.lt');
      if (!lt) { res.ws.push(0); res.rfs.push(0); continue; }
      if (rows[i].className.indexOf('bsm') >= 0) {
        var bfs = +(baseSize * bsmScale).toFixed(2);
        lt.style.fontSize = bfs + 'px';
        res.bsm.push({ i: i, fs: bfs });
      }
      lt.style.wordSpacing = '0px';
      /* The print sets every line of the 15-line grid flush to the measure, and
         centres only the lines it centres itself: the surah name, the basmalah,
         the closing line of a surah, and the two 8-line opening pages. A line
         left short in the middle of a page is what makes a page read uneven, so
         every other line is spread to the full measure here. */
      var n = +(rows[i].getAttribute('data-n') || 1);
      var isEnd = rows[i].getAttribute('data-end') === '1';
      var w0 = lt.getBoundingClientRect().width, ws = 0;
      /* The word glyphs carry the print's own gap in their side bearings; the
         space the browser puts between them is on top of that and is what made
         a line look loose. Take it back out, then set the gap the print itself
         uses: the measure minus the line's own ink, shared between the words. */
      var spaceW = size * 0.25, rfs = 0;
      if (n > 1 && !flow && (isEnd || pg === 1 || pg === 2)) {
        /* المطبعة بتوسّط الأسطر دي بفراغ الكلمات الطبيعي بتاع الخط: مفيش تمديد.
           صفحة البقرة بتاخد مقاس واحد أصغر شوية لكل سطورها، والفاتحة حرفها
           ثابت والآية الطويلة بتلفّ. */
        var krf = 0;
        if (pageK < 1) {
          krf = +(size * pageK).toFixed(2);
          lt.style.fontSize = krf + 'px';
        }
        lt.style.wordSpacing = '0px';
        res.ws.push(0); res.rfs.push(krf);
        continue;
      }
      if (n > 1 && !flow) {
        var glyphW = w0 - (n - 1) * spaceW;
        var gap = (target - glyphW) / (n - 1);
        if (glyphW > target) {
          var k = target / glyphW;
          if (k < 0.88) k = 0.88;
          rfs = +(size * k).toFixed(2);
          lt.style.fontSize = rfs + 'px';
          gap = 0;
        }
        ws = gap - spaceW;
        lt.style.wordSpacing = ws.toFixed(2) + 'px';
        if (n > 1) {
          var w1 = lt.getBoundingClientRect().width;
          var mustFit = w1 > target + 0.8;
          if (mustFit || Math.abs(w1 - target) > 0.8) {
            ws = ws + (target - w1) / (n - 1);
            lt.style.wordSpacing = ws.toFixed(2) + 'px';
          }
        }
      }
      res.ws.push(+ws.toFixed(2));
      res.rfs.push(rfs);
    }
    return res;
  }

  /* ضبط أخير على الصفحة الحيّة: بعد ما الستايلات تتكتب وتتفكّل، بنقيس كل سطر
     فعليًا ونظبّط الـword-spacing بتاعه على عرض البلوك. الخطوة دي بتشيل أي
     فرق صغير سايبه التقدير الأول، وبتضمن إن مفيش سطر بيخرج عن جنب الصفحة —
     على أي جهاز وأي مقاس. */
  function refitLines(bodyEl) {
    try {
      var d = innerSize(bodyEl);
      if (!d || !d.w) return;
      var target = Math.max(1, d.w);
      /* أول صفحتين (الفاتحة وأول البقرة) المطبعة بتوسّط سطورهم من غير تمديد،
         وسطور نهاية السورة كمان — فالتمريرة دي مش بتلمسهم أصلًا. قبل كده كانت
         بتمدّدهم لعرض البلوك فيطلع الكلام متفرّق (شكوى خالد ٢٥ ديسمبر). */
      var centredPage = (page === 1 || page === 2);
      var rows = bodyEl.querySelectorAll('.mline');
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].className.indexOf('head') >= 0) continue;
        if (centredPage) continue;
        if (rows[i].getAttribute('data-end') === '1') continue;
        var lt = rows[i].querySelector('.lt');
        if (!lt) continue;
        var n = +(rows[i].getAttribute('data-n') || 1);
        if (n < 2) continue;
        if (rows[i].style.whiteSpace === 'normal') continue;   /* نص متصل */
        var w = lt.getBoundingClientRect().width;
        if (Math.abs(w - target) <= 0.8) continue;
        var ws = parseFloat(getComputedStyle(lt).wordSpacing) || 0;
        lt.style.wordSpacing = (ws + (target - w) / (n - 1)).toFixed(2) + 'px';
      }
    } catch (e) {}
  }
  App.mushafRefit = refitLines;
  /* مرور كل ثانية على الصفحة الظاهرة: التقليب السريع بيسيب أحيانًا سطر متقاس
     على صندوق قديم، فالمرور ده بيقفله قبل ما العين تلاحظه */
  if (typeof setInterval === 'function') {
    setInterval(function () {
      try {
        var b = document.getElementById('mbody');
        if (b && b.querySelector('.mline')) refitLines(b);
      } catch (e) {}
    }, 1000);
  }

  /* write cached numbers onto the live page: styles only, no measuring */
  function applyLayout(bodyEl, res, mpEl) {
    if (mpEl) {
      mpEl.style.fontSize = res.size.toFixed(2) + 'px';
      mpEl.style.lineHeight = res.lh.toFixed(2) + 'px';
    }
    var rows = bodyEl.querySelectorAll('.mline');
    var pitch = res.lh.toFixed(2) + 'px';
    /* the print centres the shorter block of the two opening pages */
    /* a full page always starts at the top of the frame: centring it left a band
       of empty paper between the surah bar and the first line (Khaled's report,
       Dec 20 2026, when the mushaf type was below normal) */
    bodyEl.style.justifyContent = res.flow ? '' : (res.rows < 15 ? 'center' : '');
    bodyEl.style.display = res.flow ? 'block' : '';
    bodyEl.style.textAlign = res.flow ? 'center' : '';
    for (var i = 0; i < rows.length && i < res.ws.length; i++) {
      var lt = rows[i].querySelector('.lt');
      var head = rows[i].className.indexOf('head') >= 0;
      if (res.flow && !head) {
        /* نص متصل: كل سطر طباعي بقى جزء من فقرة واحدة بتلفّ طبيعي */
        rows[i].style.height = '';
        rows[i].style.minHeight = '';
        rows[i].style.flex = '';
        rows[i].style.lineHeight = pitch;
        rows[i].style.whiteSpace = 'normal';
        rows[i].style.display = 'inline';
        rows[i].style.textAlign = '';
        if (lt) {
          lt.style.wordSpacing = '0px';
          lt.style.whiteSpace = 'normal';
          lt.style.width = '';
          lt.style.display = 'inline';
          lt.style.paddingInlineEnd = '0.3em';
          if (res.rfs && res.rfs[i]) lt.style.fontSize = res.rfs[i] + 'px';
        }
        continue;
      }
      if (res.wrap && !head) {
        /* آية أطول من البلوك بتاخد سطرين: ارتفاع السطر يزيد لوحده والبلوك
           بيتوسّط تاني — من غير أي تصغير للحرف. */
        rows[i].style.height = '';
        rows[i].style.minHeight = pitch;
        rows[i].style.flex = '0 0 auto';
        rows[i].style.lineHeight = pitch;
        rows[i].style.whiteSpace = 'normal';
        rows[i].style.textAlign = 'center';
        if (lt) {
          lt.style.wordSpacing = '0px';
          lt.style.whiteSpace = 'normal';
          lt.style.width = '';
          lt.style.maxWidth = '100%';
          lt.style.display = 'inline-block';
          lt.style.paddingInlineEnd = '';
          lt.style.fontSize = '';
        }
        continue;
      }
      rows[i].style.height = pitch;
      rows[i].style.minHeight = pitch;
      rows[i].style.flex = '0 0 ' + pitch;
      rows[i].style.lineHeight = pitch;
      rows[i].style.whiteSpace = '';
      if (lt) {
        lt.style.wordSpacing = res.ws[i] + 'px';
        lt.style.whiteSpace = '';
        lt.style.width = '';
        lt.style.maxWidth = '';
        lt.style.display = '';
        lt.style.paddingInlineEnd = '';
        if (res.rfs && res.rfs[i]) lt.style.fontSize = res.rfs[i] + 'px';
      }
    }
    for (var k = 0; k < res.bsm.length; k++) {
      var r = rows[res.bsm[k].i];
      var l2 = r && r.querySelector('.lt');
      if (l2) l2.style.fontSize = res.bsm[k].fs + 'px';
    }
    var fr = bodyEl.querySelectorAll('.surframe');
    for (var q = 0; q < fr.length; q++) sizeSurahFrame(fr[q], bodyEl, res.lh);
    /* الضبط النهائي جوه نفس الدالة: أي حاجة بتتكتب بعد كده بتكتب من الكاش،
     فلازم التصحيح يحصل بعد آخر ستايل — مش على rAF بعده. */
  try { refitLines(bodyEl); } catch (e) {}
}

  /* The band keeps the strip's own proportions (1048 x 109) and never grows
     past its grid row, so the page keeps its 15 rows whatever the device.
     The title's ink is set to 75/109 of the band's height, which is the ratio
     measured off his reference page. */
  function sizeSurahFrame(art, bodyEl, pitch) {
    var d = innerSize(bodyEl);
    if (!d.w || !d.h || !(pitch > 0)) return;
    /* the print draws the banner as tall as the grid row itself, not to the
       artwork's own aspect, so the corners read as large as the Golden page */
    var H = Math.min(pitch - 4, d.w * 109 / 1048 * 1.2);
    if (!(H > 6)) return;
    art.style.setProperty('--fh', H.toFixed(2) + 'px');
    var t = art.querySelector('.stitle');
    if (!t) return;
    var ink = titleMetrics(+art.getAttribute('data-su'));
    if (!ink) return;
    /* the band inside the strip is 102 of its 109 rows; the title's ink is
       73.3% of the band, and the strip is drawn at H */
    t.style.fontSize = (0.814 * 0.936 * H / ink.h).toFixed(2) + 'px';
    /* the title font carries its ink low in the line box: at 27px the ink centre
       landed 0.41em under the band's centre, so it is lifted by that much (plus
       the 2.8% the band's field sits above the box) before the stretch */
    t.style.transform = 'translateY(0.19em) scaleX(' + TITLE_STRETCH + ')';
  }

  /* ---------- page fonts ----------
     Each page's glyph codes only mean anything in that page's own font: the same
     codepoint is a different word on every page. Drawn in any other face the
     page is a wall of nonsense that still looks like a page, which is the worst
     possible failure, so the font is fetched and parsed explicitly, the page
     body stays hidden until that page's face is really in the document, and a
     page whose font cannot be had says so and offers a retry instead. */
  var CDN_FONT = 'https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p%d.woff2';
  var fontState = {};   /* page -> 'ok' | 'fail' | 'loading' */
  var fontWait = {};    /* page -> [cb] while loading */
  var fontTries = {};   /* page -> attempts so far */
  function fontBridge() {
    return (typeof window.Android !== 'undefined' && window.Android.fontDlState) ? window.Android : null;
  }
  function fontSources(p) {
    /* the copy the reader downloaded sits first: it is offline and instant.
       Then a bundled copy for full builds, then the CDN. */
    var out = [], b = fontBridge(), v = '?v=161';
    if (b) { try { if (b.fontLocal(p)) out.push('https://app.local/fonts/p' + p + '.woff2' + v); } catch (e) {} }
    out.push('fonts/qcf/p' + p + '.woff2' + v, CDN_FONT.replace('%d', p) + v);
    return out;
  }
  /* A face that parsed still proves nothing on its own: ask for a real glyph of
     this page and compare its advance against a face that cannot have it. */
  function faceHasPage(p, fam) {
    try {
      var P = pages().p[p], text = '';
      for (var i = 0; i < P.l.length; i++) if (P.l[i][0]) text += P.l[i][0];
      if (!text) return true;
      var cv = document.createElement('canvas'), x = cv.getContext('2d');
      if (!x) return true;
      /* The page's whole text, measured in the page face and in a face that
         cannot contain these glyphs. Equal advances mean the browser drew the
         substitute face, whatever it says about the family being available. */
      x.font = '40px "' + fam + '"';
      var w1 = x.measureText(text).width;
      x.font = '40px Tajawal, sans-serif';
      var w2 = x.measureText(text).width;
      if (!w1) return false;
      return Math.abs(w1 - w2) > 1;
    } catch (e) { return true; }
  }
  function loadPageFont(p, cb) {
    if (fontState[p] === 'ok') { if (cb) cb(true); return; }
    if (fontState[p] === 'loading') { if (cb) (fontWait[p] = fontWait[p] || []).push(cb); return; }
    fontState[p] = 'loading';
    fontWait[p] = cb ? [cb] : [];
    var finish = function (ok) {
      fontState[p] = ok ? 'ok' : 'fail';
      var q = fontWait[p] || [];
      fontWait[p] = [];
      for (var i = 0; i < q.length; i++) { try { q[i](ok); } catch (e) {} }
    };
    var fam = 'q' + p, srcs = fontSources(p), i = 0;
    var tryNext = function () {
      if (i >= srcs.length) { finish(false); return; }
      var url = srcs[i++];
      if (!window.fetch || !window.FontFace) { tryNext(); return; }
      fetch(url, { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.arrayBuffer();
      }).then(function (buf) {
        var face = new FontFace(fam, buf);
        return face.load().then(function (f) {
          document.fonts.add(f);
          if (!faceHasPage(p, fam)) throw new Error('no glyphs');
          finish(true);
        });
      }).catch(function () { tryNext(); });
    };
    tryNext();
  }
  /* what the reader sees while a page has no font: never the page itself */
  function fontStateHTML(p) {
    if (fontState[p] === 'fail') {
      return '<div class="mfontwarn" id="mfontwarn"><span>خط الصفحة غير محمّل — لن تُعرض الصفحة بخط بديل</span>' +
        '<button data-act="retryFont" data-arg="[]">حاول مجددًا</button></div>' +
        '<div class="mfontwait" id="mfontwait"><b>الصفحة ' + A.arNum(p) + ' تحتاج إلى خطّها المخصّص</b>' +
        '<span>تحقّق من اتصالك بالإنترنت وحاول مجددًا</span></div>';
    }
    return '<div class="mfontwait" id="mfontwait"><b>جارٍ تنزيل خط الصفحة…</b></div>';
  }
  function showFontWarn(p) {
    var wrap = document.getElementById('mwrap');
    if (!wrap) return;
    var old = document.getElementById('mfontwarn');
    if (old) old.parentNode.removeChild(old);
    var old2 = document.getElementById('mfontwait');
    if (old2) old2.parentNode.removeChild(old2);
    var t = document.createElement('div');
    t.innerHTML = fontStateHTML(p);
    while (t.firstChild) wrap.appendChild(t.firstChild);
  }
  function hideFontWarn() {
    ['mfontwarn', 'mfontwait'].forEach(function (id) {
      var w = document.getElementById(id);
      if (w && w.parentNode) w.parentNode.removeChild(w);
    });
  }
  /* test hook: what the loader thinks of each page font */
  App._fs = function () { return { state: fontState, tries: fontTries }; };
  App.retryFont = function () {
    var p = page;
    delete fontState[p];
    delete fontTries[p];
    hideFontWarn();
    A.toast('جارٍ تنزيل خط الصفحة…');
    loadPageFont(p, function (ok) {
      if (page !== p) return;
      if (ok) { layCache = {}; lastDims = null; A.render(); }
      else showFontWarn(p);
    });
  };

  function fitPage() {
    var mp = document.getElementById('mpage');
    var body = document.getElementById('mbody');
    if (!mp || !body) return;
    var t0 = performance.now();
    var d = pageBox();
    var hit = d ? layCache[ckey(page, d)] : null;
    if (hit) {
      applyLayout(body, hit, mp);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { refitLines(body); });
      /* وبعد ما التقليب يستقر كمان: أثناء تقليب سريع ممكن الصفحة تتقاس على
         صندوق قديم، فالضبط بيتكرر بعد لحظة عشان مفيش سطر يفضل خارج الجناب */
      setTimeout(function () { refitLines(body); }, 260);
      PERF.layout = +(performance.now() - t0).toFixed(2);
      PERF.cached = true;
      return;
    }
    PERF.cached = false;
    var requestedPage = page;
    /* the page is only measured and shown once its own face is in the document */
    if (fontState[requestedPage] !== 'ok') {
      body.style.visibility = 'hidden';
      showFontWarn(requestedPage);
      loadPageFont(requestedPage, function (ok) {
        if (page !== requestedPage) return;
        if (!ok) { showFontWarn(requestedPage); return; }
        hideFontWarn();
        layCache = {};
        lastDims = null;
        A.render();
      });
      return;
    }
    hideFontWarn();
    body.style.visibility = '';
    var t1 = performance.now();
    var box = pageBox();
    var res = box ? computeLayout(body, box.w, box.h, requestedPage) : null;
    if (res) {
      layCache[ckey(requestedPage, box)] = res;
      applyLayout(body, res, mp);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { refitLines(body); });
      /* وبعد ما التقليب يستقر كمان: أثناء تقليب سريع ممكن الصفحة تتقاس على
         صندوق قديم، فالضبط بيتكرر بعد لحظة عشان مفيش سطر يفضل خارج الجناب */
      setTimeout(function () { refitLines(body); }, 260);
    }
    PERF.layout = +(performance.now() - t1).toFixed(2);
  }

  /* build and measure one page off-screen so the turn costs nothing */
  var prefetchTried = {};
  /* خط الصفحتين اللي على الجانبين يتطلب من أول فتح الصفحة: التقليب بيبقى
     جاهز، وما بنستناش التنزيل وقت اللمس */
  function prefetchFontsAround(p) {
    [p - 1, p + 1].forEach(function (q) {
      if (q < 1 || q > TOTAL_PAGES) return;
      if (fontState[q] === 'ok' || fontState[q] === 'fail') return;
      try { loadPageFont(q, function () {}); } catch (e) {}
    });
  }
  App._pf = prefetchFontsAround;

  function prefetch(p, cb) {
    if (p < 1 || p > TOTAL_PAGES) return;
    var d = pageBox();
    if (!d) return;
    if (layCache[ckey(p, d)]) { if (cb) cb(); return; }
    var key = ckey(p, d);
    if (prefetchTried[key]) return;
    prefetchTried[key] = 1;
    var fam = 'q' + p;
    var go = function () {
      if (layCache[ckey(p, d)]) { if (cb) cb(); return; }
      var host = document.createElement('div');
      host.className = 'mbody';
      host.style.cssText = 'position:absolute;left:-99999px;top:0;width:' + d.w + 'px;height:' + d.h +
        'px;padding:0;visibility:hidden;pointer-events:none;overflow:visible;display:flex;flex-direction:column;' +
        'justify-content:flex-start;font-family:' + fam;
      host.innerHTML = rowsHTML(p).html;
      document.body.appendChild(host);
      var res = computeLayout(host, d.w, d.h, p);
      document.body.removeChild(host);
      if (res) layCache[ckey(p, d)] = res;
      if (cb) cb();
    };
    loadPageFont(p, function (ok) { delete prefetchTried[key]; if (ok) go(); else if (cb) cb(); });
  }

  var prefetchT = null;
  function schedulePrefetch() {
    if (prefetchT) clearTimeout(prefetchT);
    prefetchT = setTimeout(function () {
      prefetchT = null;
      if (view !== 'page') return;
      /* the next and the previous page first, then their neighbours' fonts */
      prefetch(page + 1);
      prefetch(page - 1);
      prefetch(page + 2);
      prefetch(page - 2);
      [page + 3, page - 3].forEach(function (n) {
        if (n >= 1 && n <= TOTAL_PAGES) loadPageFont(n);
      });
    }, 90);
  }
  App._schedulePrefetch = schedulePrefetch;
  App._trWords = function () { return tr.list.map(function (x) { return { vk: x.vk, raw: x.raw }; }); };
  App._pageSurahs = pageSurahs; App._starts = surahsStartingAt; App._label = pageLabel;
  App._tr = function () { return { pos: tr.pos, state: tr.state, len: tr.list.length, stops: tr.stops, marks: JSON.stringify(tr.marks).slice(0,200), head: tr.list.slice(Math.max(0, tr.pos - 2), tr.pos + 3).map(function (x) { return x.vk + '/' + x.raw; }) }; };
  App._aq = function () {
    var el = eng.els[eng.cur];
    return { playing: playing, mode: SCH.on ? 'scheduled' : 'element', tok: PB.tok,
             next: SCH.next, plan: SCH.plan.length, now: AC ? +AC.currentTime.toFixed(3) : -1,
             seams: SCH.seams.slice(-10), maxSeam: SCH.maxSeam, gapCount: SCH.gapCount,
             sched: SCH.sched.slice(0, 3).map(function (x) { return { v: (x.s + 1) + ':' + (x.a + 1), start: +x.start.toFixed(3), end: +x.end.toFixed(3) }; }),
             src: el ? String(el.src).split('/').slice(-2).join('/') : '',
             t: el ? +el.currentTime.toFixed(2) : -1,
             paused: el ? el.paused : null };
  };
  App._layKeys = function () { return Object.keys(layCache); };
  App._clearCache = function () { layCache = {}; lastDims = null; };

  /* the address bar hiding, the app being installed or the window turning
     changes the box the page was measured in; a cached pitch then no longer
     fills the frame and the page showed a band of empty paper, so the open page
     is laid out again for the new box */
  var relayoutT = null;
  function relayoutMushaf() {
    layCache = {}; lastDims = null;
    if (relayoutT) clearTimeout(relayoutT);
    relayoutT = setTimeout(function () {
      relayoutT = null;
      if (view === 'page' && App.screens && App.screens.mushaf) {
        try { App.screens.mushaf(); } catch (e) {}
      }
    }, 140);
  }
  window.addEventListener('resize', relayoutMushaf);
  window.addEventListener('orientationchange', relayoutMushaf);
  if (window.visualViewport) {
    try { window.visualViewport.addEventListener('resize', relayoutMushaf); } catch (e) {}
  }



  App.screens.mushaf = function () {
    var el = document.getElementById('s-mushaf');
    if (view === 'index') { App.fontRefresh(); fontRepaint(); if (fontUi.st && fontUi.st.running) fontPoll(true); }
    if (view === 'index' && tab === 'dl') { dlRefresh(); dlPoll(); }
    var t0 = performance.now();
    el.innerHTML = view === 'index' ? indexHTML() : pageHTML(page);
    document.getElementById('app').classList.toggle('mchrome-page', view === 'page' && chromeHidden);
    /* شريط التنقل السفلي يختفي في صفحة المصحف بس، لأن للقارئ شريطه الخاص */
    document.body.classList.toggle('in-mushaf-page', view === 'page');
    if (view === 'page') syncChromeFocus();
    else { var oldBar = document.getElementById('mushafBar'); if (oldBar) oldBar.removeAttribute('inert'); }
    PERF.render = +(performance.now() - t0).toFixed(2);
    renderPlayer();
    /* the recitation bar floats over the bottom of the screen: keep the last
       card of the index above it */
    el.style.paddingBottom = player ? '84px' : '';
    var appEl = document.getElementById('app');
    if (appEl) appEl.style.paddingBottom = view === 'page' ? '64px' : '';
    if (view === 'page') {
      highlight();
      bindSwipe();
      fitPage();
      schedulePrefetch();
      buildNeighbours();
      saveReadPos();
    }
  };

  /* swipe / page turn
     The two neighbour pages are built and laid out ahead of time and parked,
     invisible, on either side. A drag only moves two already-painted layers,
     so nothing is built, measured or loaded while the finger is down; and the
     page that comes in is swapped into place rather than re-rendered, so its
     text cannot stretch or reflow after the turn. */
  var nbEls = {};

  function buildNeighbour(p, cb) {
    if (p < 1 || p > TOTAL_PAGES) return null;
    if (nbEls[p] && nbEls[p].parentNode) return nbEls[p];
    var wrap = document.getElementById('mwrap');
    var tp = pages().p[p];
    if (!wrap || !tp) return null;
    if (fontState[p] !== 'ok') { prefetch(p); return null; }
    var lay = cachedLayout(p);
    var own = !!lay;
    if (!lay) lay = cachedLayout(page);
    if (!lay) return null;
    var el = document.createElement('div');
    el.className = 'mpage sk1 mghost';
    el.setAttribute('data-page', p);
    el.style.cssText = 'font-family:q' + p + ';font-size:' + lay.size.toFixed(2) + 'px;line-height:' + lay.lh.toFixed(2) + 'px;visibility:hidden';
    var R = rowsHTML(p);
    el.setAttribute('data-rows', R.n);
    el.innerHTML = pageBodyHTML(p, R, tp, surahOfPage(p), isMarked(p) ? p : 0, 1);
    wrap.appendChild(el);
    if (own) { el._own = 1; try { applyLayout(el.querySelector('.mbody'), lay, el); } catch (e) {} }
    nbEls[p] = el;
    if (!own) {
      /* measure it in the background and lay the same node out again in place:
         deleting it and building it a second time was a full extra build */
      prefetch(p, function () {
        var cur2 = nbEls[p];
        if (!cur2 || !cur2.parentNode || cur2._moving) return;
        var l2 = cachedLayout(p);
        if (!l2) return;
        cur2.style.fontSize = l2.size.toFixed(2) + 'px';
        cur2.style.lineHeight = l2.lh.toFixed(2) + 'px';
        try { applyLayout(cur2.querySelector('.mbody'), l2, cur2); } catch (e) {}
        cur2._own = 1;
      });
    }
    if (cb) cb(el);
    return el;
  }

  function buildNeighbours() {
    for (var k in nbEls) {
      if (+k !== page - 1 && +k !== page + 1) {
        if (nbEls[k].parentNode) nbEls[k].parentNode.removeChild(nbEls[k]);
        delete nbEls[k];
      }
    }
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 80); };
    idle(function () { if (view === 'page') { buildNeighbour(page + 1); buildNeighbour(page - 1); } }, { timeout: 500 });
  }

  /* take the page that was dragged in and make it the live page: no rebuild */
  /* the card and the sliders carry the page number: a turn that swaps the page
     in place has to move them with it, or they keep the page it came from */
  function syncPageChrome(p) {
    var b = document.querySelector('.ovl .oc-t b');
    if (b) b.textContent = '\u0635\u0641\u062d\u0629 ' + A.arNum(p);
    var it = document.querySelector('.ovl .oc-t i');
    if (it) {
      var st = surahOfPage(p), P = pages().p[p];
      it.textContent = A.esc(surahName(st[0] - 1)) + ' \u00b7 \u0627\u0644\u062c\u0632\u0621 ' + A.arNum(P.j || 1);
    }
    var sl = document.getElementById('ovsl');
    if (sl) {
      var pct = Math.round(((p - 1) / (TOTAL_PAGES - 1)) * 100);
      sl.value = p;
      sl.style.background = 'linear-gradient(to left,var(--alt-reading,#8D590F) ' + pct + '%,var(--alt-border,#E4E4E4) ' + pct + '%)';
    }
    var m = document.getElementById('msl');
    if (m) m.value = p;
    var lab = document.getElementById('mslab');
    if (lab) lab.style.opacity = 0;
    var tip = document.getElementById('octip');
    if (tip) tip.textContent = '\u0635\u0641\u062d\u0629 ' + A.arNum(p);
  }

  /* the neighbours and the prefetch chain wait for the turn animation to end:
     building them under the animation was stealing frames from it */
  var lastTurnAt = 0;
  function afterTurn(anim) {
    lastTurnAt = Date.now();
    var done = function () { if (view === 'page') { buildNeighbours(); schedulePrefetch(); } };
    if (anim && anim.finished && anim.finished.then) { anim.finished.then(done, done); }
    else setTimeout(done, 220);
  }

  function adoptPage(el, target) {
    var mp = document.getElementById('mpage');
    if (!mp) { page = target; A.render(); return; }
    var host = mp, body;
    if (el && el !== mp && el.parentNode && el.classList && el.classList.contains('mghost')) {
      /* the page that comes in was built and laid out before the tap: move the
         finished node into the live slot instead of re-parsing its markup */
      el.style.transform = '';
      el.style.transition = '';
      el.style.visibility = '';
      el.className = 'mpage sk1';
      el.id = 'mpage';
      if (mp.parentNode) mp.parentNode.replaceChild(el, mp);
      host = el;
      if (nbEls[target] === el) delete nbEls[target];
    } else {
      mp.innerHTML = el.innerHTML;
      mp.style.fontFamily = 'q' + target;
      mp.style.fontSize = el.style.fontSize;
      mp.style.lineHeight = el.style.lineHeight;
    }
    body = host.querySelector('.mbody');
    if (body) body.id = 'mbody';
    if (!host._own && body) {
      var lay0 = cachedLayout(target);
      if (lay0) {
        host.style.fontSize = lay0.size.toFixed(2) + 'px';
        host.style.lineHeight = lay0.lh.toFixed(2) + 'px';
        try { applyLayout(body, lay0, host); } catch (e) {}
        host._own = 1;
      }
    }
    host.setAttribute('data-rows', el.getAttribute('data-rows') || host.getAttribute('data-rows') || '');
    page = target;
    hideWordBubble();
    var sl = document.getElementById('msl');
    if (sl) sl.value = page;
    var lab = document.getElementById('mslab');
    if (lab) lab.style.opacity = 0;
    highlight();
    syncPageChrome(target);
  }

  function syncChromeFocus() {
    var wrap = document.getElementById('mwrap');
    if (!wrap) return;
    var nodes = document.querySelectorAll('#mwrap .mtop, #mwrap .mfoot, #msliderBox, #mushafBar');
    for (var i = 0; i < nodes.length; i++) {
      if (chromeHidden) nodes[i].setAttribute('inert', '');
      else nodes[i].removeAttribute('inert');
    }
  }
  /* the scrim and the «تصفح» tab call this from markup */
  App.mushafChrome = function () { toggleReadingChrome(); };
  function toggleReadingChrome() {
    var ov = document.getElementById('movl');
    if (!ov) return;
    chromeHidden = !chromeHidden;
    ov.classList.toggle('off', chromeHidden);
    if (!chromeHidden) armHide();
  }
  /* one touch anywhere on the reading screen brings the controls up: this only
     ever shows them, so a stale state can never turn the first touch into a
     hide, and calling it twice is harmless */
  /* الشريط بيظهر بلمسة وبيختفي بعد ٣ ثواني هدوء، وما بيختفيش وهو بيتفاعل معاه */
  var hideTimer = null, interacting = false;
  function armHide() {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (interacting) { armHide(); return; }
      var ov = document.getElementById('movl');
      if (!ov || chromeHidden) return;
      var sh = document.getElementById('sheet');
      if (sh && sh.classList.contains('on')) { armHide(); return; }
      toggleReadingChrome();
    }, 3000);
  }
  App.mushafKeep = function () {
    interacting = true;
    armHide();
    setTimeout(function () { interacting = false; }, 900);
  };
  App.mushafRearm = function () { armHide(); };

  function showReadingChrome() {
    /* اللمس مش بيعمل حاجة: مفيش شريط ولا إعدادات بتظهر بلمسة الصفحة */
    return;
  }
  function showReadingChrome_off() {
    var ov = document.getElementById('movl');
    if (!ov || !chromeHidden) return;
    chromeHidden = false;
    /* WebView can send the click from the opening touch to the just-shown
       scrim. Only a touch that started on the scrim may close it. */
    var scrim = ov.querySelector('.ovl-scrim');
    if (scrim) scrim._pressed = false;
    ov.classList.remove('off');
    syncChromeFocus();
  }
  App.mTapShow = function () { showReadingChrome(); };
  /* The word card is retired: a single tap on a word does nothing now, as in
     the Golden Quran. The ayah menu below is the only way in, and it opens on
     a long press by itself. */
  function hideWordBubble() {
    var b = document.getElementById('wbub');
    if (b) { b.hidden = true; b.innerHTML = ''; }
  }
  function placeWordBubble(b, wordEl) {
    var mp = document.getElementById('mpage');
    if (!mp) return;
    var pr = mp.getBoundingClientRect();
    var r = wordEl.getBoundingClientRect();
    var bw = b.offsetWidth, bh = b.offsetHeight;
    var x = r.left - pr.left + r.width / 2 - bw / 2;
    x = Math.max(4, Math.min(x, pr.width - bw - 4));
    var above = r.top - pr.top - bh - 8;
    b.style.left = x + 'px';
    b.style.top = (above >= 4 ? above : (r.bottom - pr.top + 8)) + 'px';
  }
  function showWordBubble(wordEl) {
    var b = document.getElementById('wbub');
    if (!b || !wordEl) return;
    var vk = wordEl.getAttribute('data-vk') || '';
    var parts = vk.split(':');
    var s = +parts[0] - 1, a = +parts[1] - 1;
    if (!(s >= 0) || !(a >= 0)) return;
    var txt = (wordEl.textContent || '').trim();
    b.innerHTML =
      '<div class="wbub-w">' + A.esc(txt) + '</div>' +
      '<div class="wbub-ref">' + A.esc(surahName(s)) + ' \u00b7 \u0622\u064a\u0629 ' + A.arNum(a + 1) + '</div>' +
      '<div class="wbub-row">' +
        '<button class="wbub-b" data-act="mushafWordPlay" data-arg="[&quot;' + vk + '&quot;]">استمع من هنا</button>' +
        '<button class="wbub-b go" data-act="mushafWordSheet" data-arg="[&quot;' + vk + '&quot;]">\u0627\u0644\u062a\u0641\u0633\u064a\u0631</button>' +
      '</div>';
    b.hidden = false;
    /* the word on the page is a glyph code of that page's own font: drawn in
       any other face it is a different word, so the bubble borrows the face
       of the page the word was tapped on */
    var wEl = b.querySelector('.wbub-w');
    if (wEl) wEl.style.fontFamily = 'q' + page;
    placeWordBubble(b, wordEl);
  }

  /* The ayah under a point: the word itself, or the nearest word on the same
     line, so a press that lands on the paper of a line still names its ayah. */
  function ayahAtPoint(x, y) {
    var el = document.elementFromPoint(x, y);
    if (!el || !el.closest) return null;
    var w = el.closest('#mbody .w[data-vk]');
    if (!w) {
      var line = el.closest('#mbody .mline');
      if (!line) return null;
      var ws = line.querySelectorAll('.w[data-vk]'), best = null, bd = 1e9;
      for (var i = 0; i < ws.length; i++) {
        var q = ws[i].getBoundingClientRect();
        if (!q.width) continue;
        var dx = x < q.left ? q.left - x : (x > q.right ? x - q.right : 0);
        var dy = y < q.top ? q.top - y : (y > q.bottom ? y - q.bottom : 0);
        var d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = ws[i]; }
      }
      w = best;
    }
    if (!w || getComputedStyle(w).visibility !== 'visible') return null;
    return w.getAttribute('data-vk');
  }
  /* Reading gesture thresholds (milliseconds and CSS pixels). A quick tap only
     marks the ayah; holding the finger down opens the ayah menu, and the release
     that follows does not close it. */
  var TAP_MAX_MS = 220;
  var LONG_PRESS_MS = 500;   /* الضغطة العادية متفتحش شيت الآية — لازم دوسة مطولة */
  var MOVE_TOLERANCE_PX = 10;
  var HOLD_MS = LONG_PRESS_MS;
  /* The ayah under the finger lights up the moment it is touched and goes out
     the moment the finger leaves. Same mark as the playing ayah: one band per
     line running from its first word to its last, so the tint covers the gaps
     between the words instead of tinting each word on its own. */
  /* One band per line across the run of an ayah's words. The band is padded so
     it reads as a mark, but never so far that it eats into the neighbouring
     ayah's word: where two ayat on a line sit closer than the padding, the edge
     stops in the middle of the gap. The tap band and the playing band both come
     from here, so the same ayah is marked the same way either way. */
  function bandBox(line, els, pad) {
    var box = null, i, r;
    for (i = 0; i < els.length; i++) {
      r = els[i].getBoundingClientRect();
      if (!r.width) continue;
      box = box
        ? { t: Math.min(box.t, r.top), b: Math.max(box.b, r.bottom),
            l: Math.min(box.l, r.left), rr: Math.max(box.rr, r.right) }
        : { t: r.top, b: r.bottom, l: r.left, rr: r.right };
    }
    if (!box) return null;
    var l = box.l - pad, rr = box.rr + pad;
    var others = line.querySelectorAll('.w[data-vk]');
    for (i = 0; i < others.length; i++) {
      if (els.indexOf(others[i]) >= 0) continue;
      r = others[i].getBoundingClientRect();
      if (!r.width) continue;
      if (r.bottom <= box.t + 0.5 || r.top >= box.b - 0.5) continue;
      if (r.right <= box.l + 0.5) l = Math.max(l, (r.right + box.l) / 2);
      else if (r.left >= box.rr - 0.5) rr = Math.min(rr, (box.rr + r.left) / 2);
    }
    var lr = line.getBoundingClientRect();
    l = Math.max(l, lr.left); rr = Math.min(rr, lr.right);
    if (rr - l < 2) return null;
    return { top: box.t - lr.top - pad, left: l - lr.left,
             width: rr - l, height: box.b - box.t + pad * 2 };
  }

  function markAyah(vk, on) {
    /* التحديد واحد بس: كان بيفضل شريط الآية القديم مرسوم لو كان اتعلّم قبل
       إعادة رسم، فكان ممكن يبان أكتر من آية متعلّمة في نفس الوقت */
    var old = document.querySelectorAll('.ayah-tband');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    if (!on || !vk || !/^[0-9]+:[0-9]+$/.test(String(vk))) return;
    var cur = document.querySelectorAll('#mbody .w[data-vk="' + vk + '"]');
    if (!cur.length) return;
    var lines = [], runs = [], k, at;
    for (k = 0; k < cur.length; k++) {
      var line = cur[k].closest ? cur[k].closest('.mline') : null;
      if (!line) continue;
      at = lines.indexOf(line);
      if (at < 0) { at = lines.length; lines.push(line); runs.push([]); }
      runs[at].push(cur[k]);
    }
    for (var n = 0; n < lines.length; n++) {
      var lr = lines[n].getBoundingClientRect();
      if (!lr.width) continue;
      var bx = bandBox(lines[n], runs[n], 2);
      if (!bx) continue;
      var band = document.createElement('div');
      band.className = 'ayah-tband';
      band.style.top = bx.top + 'px';
      band.style.left = bx.left + 'px';
      band.style.width = bx.width + 'px';
      band.style.height = bx.height + 'px';
      lines[n].appendChild(band);
    }
  }

  function bindReadingPress(wrap) {
    var root = document.getElementById('s-mushaf') || wrap;
    if (root._pressBound) return;
    root._pressBound = true;

    var hold = null;
    var exclude = 'button,a,input,textarea,select,[role=button],.ovl,.mfontwarn,.mfontwait,.tcard,.tfloat';

    function isDragging() {
      var w = document.getElementById('mwrap');
      return !!(w && w.classList.contains('dragging'));
    }

    function clearPress() {
      var h = hold;
      if (!h) return;
      if (h.timer) {
        clearTimeout(h.timer);
        h.timer = null;
      }
      hold = null;
    }

    root.addEventListener('pointerdown', function (e) {
      if (view !== 'page' || !e.isPrimary || e.button !== 0) return;

      if (hold) clearPress();
      if (e.target.closest(exclude) || isDragging()) return;

      var h = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        time: Date.now(),
        page: page,
        vk: ayahAtPoint(e.clientX, e.clientY),
        moved: false,
        done: false,
        timer: null
      };

      hold = h;
      if (!h.vk) return;

      h.timer = setTimeout(function () {
        if (hold !== h || h.moved || h.done ||
            page !== h.page || view !== 'page' || isDragging()) {
          return;
        }

        h.done = true;
        h.timer = null;
        hold = null;

        openAyahSheet(h.vk);

        /* Prevent the release that follows from closing the newly opened sheet. */
        var swallow = function (ev) {
          ev.stopPropagation();
          ev.preventDefault();
        };

        window.addEventListener('pointerup', swallow, true);
        window.addEventListener('click', swallow, true);

        setTimeout(function () {
          window.removeEventListener('pointerup', swallow, true);
          window.removeEventListener('click', swallow, true);
        }, 700);
      }, LONG_PRESS_MS);
    });

    root.addEventListener('pointermove', function (e) {
      var h = hold;
      if (!h) return;

      if (e.pointerId !== h.id ||
          Math.abs(e.clientX - h.x) > MOVE_TOLERANCE_PX ||
          Math.abs(e.clientY - h.y) > MOVE_TOLERANCE_PX) {
        h.moved = true;
        clearPress();
      }
    });

    root.addEventListener('pointerup', function (e) {
      var h = hold;
      if (!h || e.pointerId !== h.id) return;

      var elapsed = Date.now() - h.time;
      var quickTap =
        !h.moved &&
        !h.done &&
        elapsed <= TAP_MAX_MS &&
        Math.abs(e.clientX - h.x) <= MOVE_TOLERANCE_PX &&
        Math.abs(e.clientY - h.y) <= MOVE_TOLERANCE_PX &&
        page === h.page &&
        view === 'page' &&
        !isDragging();

      clearPress();

      if (quickTap && h.vk) {
        markAyah(h.vk, true);
      }
    });

    root.addEventListener('pointercancel', function (e) {
      if (hold && e.pointerId === hold.id) {
        clearPress();
      }
    });

    root.addEventListener('pointerleave', function () {
      if (hold) clearPress();
    });

    root.addEventListener('contextmenu', function (e) {
      if (e.target.closest('#mbody .w')) e.preventDefault();
    });
  }

  function bindSwipe() {
    var wrap = document.getElementById('mwrap');
    if (!wrap || wrap._bound) return;
    wrap._bound = true;
    var startX = 0, startY = 0, dx = 0, dir = 0, dragging = false, decided = false, dragRaf = 0;
    var rafMx = 0;                   /* last finger x, written to the DOM once per frame */
    var w = 0, cur = null, ghost = null, target = 0;

    function park(el) {
      if (!el) return;
      el._moving = false;
      el.style.transition = '';
      el.style.transform = '';
      el.style.visibility = 'hidden';
    }
    function settle(commit) {
      var to = commit ? dir * w : 0;
      var gto = commit ? 0 : -dir * w;
      var opts = { duration: 170, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards' };
      var from = 'translateX(' + dx + 'px)';
      var a1 = cur.animate([{ transform: from }, { transform: 'translateX(' + to + 'px)' }], opts);
      var a2 = ghost ? ghost.animate([{ transform: 'translateX(' + (dx - dir * w) + 'px)' }, { transform: 'translateX(' + gto + 'px)' }], opts) : null;
      var g = ghost;
      a1.onfinish = function () {
        try { a1.cancel(); } catch (e) {}
        if (a2) { try { a2.cancel(); } catch (e) {} }
        cur.style.transition = 'none';
        cur.style.transform = 'none';
        wrap.classList.remove('dragging');
        dragging = false;
        decided = false;
        if (commit && g) {
          adoptPage(g, target);
          if (g.parentNode && g.id !== 'mpage') g.parentNode.removeChild(g);
          afterTurn(null);
        } else {
          park(g);
        }
        var keep = cur;
        cur = null; ghost = null;
        requestAnimationFrame(function () { keep.style.transition = ''; });
      };
    }

    bindReadingPress(wrap);

    wrap.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      /* التقليب السريع كان بيلف صفحتين لضغطة واحدة: بنمنع بدء تقليب جديد
         قبل ما التقليب اللي قبله يستقر */
      if (Date.now() - lastTurnAt < 180) return;
      var t = e.touches[0];

      if (dragRaf) {
        cancelAnimationFrame(dragRaf);
        dragRaf = 0;
      }

      var curAnim = document.getElementById('mpage');
      if (curAnim) {
        curAnim.style.transition = 'none';
        curAnim.style.animation = 'none';
        if (curAnim.getAnimations) {
          curAnim.getAnimations().forEach(function (a) { a.cancel(); });
        }
      }

      startX = t.clientX; startY = t.clientY; dx = 0;
      decided = false; dragging = false;
      cur = document.getElementById('mpage');
      w = wrap.clientWidth || 1;

      buildNeighbour(page + 1);
      buildNeighbour(page - 1);

      /* a settle animation cancelled by this new touch never ran its onfinish,
         so the neighbour it was carrying has to be parked here or it stays on
         screen */
      park(ghost);
      ghost = null;
      rafMx = 0;
    }, { passive: true });

    wrap.addEventListener('touchmove', function (e) {
      if (!cur || e.touches.length !== 1) return;
      var t = e.touches[0];
      var mx = t.clientX - startX, my = t.clientY - startY;

      if (!decided) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        decided = true;
        if (Math.abs(my) > Math.abs(mx)) { cur = null; return; }   /* a vertical scroll */
        dir = mx > 0 ? 1 : -1;                 /* left to right -> next page */
        target = page + dir;
        if (target < 1 || target > TOTAL_PAGES) { cur = null; return; }
        ghost = buildNeighbour(target);
        if (!ghost) { dragging = true; dx = mx; wrap.classList.add('dragging'); return; }
        ghost._moving = true;
        ghost.style.transition = 'none';
        ghost.style.animation = 'none';
        if (ghost.getAnimations) {
          ghost.getAnimations().forEach(function (a) { a.cancel(); });
        }
        ghost.style.transform = 'translateX(' + (-dir * w) + 'px)';
        ghost.style.visibility = 'visible';
        wrap.classList.add('dragging');
        dragging = true;
      }

      if (!dragging || !cur) return;

      rafMx = mx;
      if (dragRaf) return;

      dragRaf = requestAnimationFrame(function () {
        dragRaf = 0;
        if (!dragging || !cur) return;

        dx = rafMx;
        var lim = w * 0.92;
        if (dx > lim) dx = lim;
        if (dx < -lim) dx = -lim;

        cur.style.transform = 'translateX(' + dx + 'px)';
        if (ghost) ghost.style.transform = 'translateX(' + (dx - dir * w) + 'px)';
      });
    }, { passive: true });

    wrap.addEventListener('touchend', function () {
      if (dragRaf) {
        cancelAnimationFrame(dragRaf);
        dragRaf = 0;

        if (dragging && cur) {
          dx = rafMx;
          var lim = w * 0.92;
          if (dx > lim) dx = lim;
          if (dx < -lim) dx = -lim;

          cur.style.transform = 'translateX(' + dx + 'px)';
          if (ghost) ghost.style.transform = 'translateX(' + (dx - dir * w) + 'px)';
        }
      }

      if (!dragging || !cur) { park(ghost); ghost = null; wrap.classList.remove('dragging'); return; }
      var far = Math.abs(dx) > w * 0.22;
      var same = (dx > 0 && dir === 1) || (dx < 0 && dir === -1);
      if (far && same && !ghost) { wrap.classList.remove('dragging'); dragging = false; page = target; A.render(); }
      else settle(far && same);
    }, { passive: true });

    wrap.addEventListener('touchcancel', function () {
      if (dragging && cur) settle(false);
      else { park(ghost); ghost = null; wrap.classList.remove('dragging'); }
    }, { passive: true });
  }

  function turn(dir) {
    var mp = document.getElementById('mpage');
    if (!mp) return;
    mp.classList.add(dir > 0 ? 'turn-next' : 'turn-prev');
  }

  /* the page slider: the bubble follows the thumb, the page changes on release */
  App.sliderMove = function (el) {
    var v = +el.value, lab = document.getElementById('mslab');
    if (!lab || !v) return;
    var st = surahOfPage(v);
    lab.textContent = A.arNum(v) + (st.length ? ' \u00b7 ' + surahName(st[0] - 1) : '');
    var w = el.clientWidth || 1, tw = 15;
    var pct = (v - 1) / (TOTAL_PAGES - 1);
    /* the range is rtl: page 1 sits at the right end */
    lab.style.left = Math.round(el.offsetLeft + tw / 2 + (1 - pct) * (w - tw)) + 'px';
    lab.style.opacity = 1;
  };
  App.sliderGo = function (el) {
    var v = +el.value, lab = document.getElementById('mslab');
    if (lab) lab.style.opacity = 0;
    if (v && v !== page) App.openPage(v);
  };

  App.pageStep = function (dir) {
    var next = page + dir;
    if (next < 1 || next > TOTAL_PAGES) return;
    var t0 = performance.now();
    /* Nothing is prepared on the tap: the page that comes in was built and laid
       out before it, so the turn swaps it in and animates the swap. Only when
       that page is not ready yet does it fall back to drawing it now. */
    var g = buildNeighbour(next);
    if (g && g.parentNode) {
      adoptPage(g, next);
      if (g.parentNode && g.id !== 'mpage') g.parentNode.removeChild(g);
      var mp = document.getElementById('mpage'), an = null;
      if (mp && mp.animate) {
        try {
          an = mp.animate([
            { transform: 'translateX(' + (dir > 0 ? -28 : 28) + 'px)' },
            { transform: 'translateX(0)' }
          ], { duration: 170, easing: 'cubic-bezier(.22,.61,.36,1)' });
        } catch (e) {}
      }
      afterTurn(an);
      window.scrollTo(0, 0);
      requestAnimationFrame(function () {
        PERF.turn = +(performance.now() - t0).toFixed(1);
        schedulePrefetch();
      });
      return;
    }
    turn(dir);
    setTimeout(function () {
      page = next;
      A.render();
      window.scrollTo(0, 0);
      requestAnimationFrame(function () {
        PERF.turn = +(performance.now() - t0).toFixed(1);
        schedulePrefetch();
      });
    }, 110);
  };

  App.openPage = function (p) {
    page = Math.max(1, Math.min(TOTAL_PAGES, p | 0));
    view = 'page';
    /* خط الصفحتين المجاورتين يتطلب مع فتح الصفحة */
    try { if (typeof prefetchFontsAround === 'function') prefetchFontsAround(page); } catch (e) {}
    if (App.wirdOnPage) { try { App.wirdOnPage(page); } catch (e) {} }
    if (A.current() !== 'mushaf') A.go('mushaf');
    else A.render();
    window.scrollTo(0, 0);
  };

  App.jumpPage = function () {
    var el = document.getElementById('pgjump');
    var n = parseInt(el && String(el.value).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10);
    if (!n || n < 1 || n > TOTAL_PAGES) { A.toast('أدخل رقم صفحة من ١ إلى ٦٠٤'); return; }
    App.openPage(n);
  };

  App.mushafTab = function (t) { tab = t; view = 'index'; query = ''; hits = []; A.render(); warmSearch(); };
  /* حالة الفهرس/القارئ — بيستخدمها مكدّس التنقّل عشان الرجوع يرجّع نفس المكان */
  App.mushafState = function () { return { tab: tab, view: view, page: page }; };
  App.mushafRestore = function (st) {
    if (!st) return;
    if (A.current() !== 'mushaf') A.go('mushaf');
    tab = st.tab || tab;
    view = st.view === 'page' ? 'page' : 'index';
    if (st.page) page = st.page;
    A.render();
    window.scrollTo(0, 0);
  };

  App.mushafSearch = function (v) {
    query = v;
    if (tab === 'ayat') hits = [];
    var el = document.getElementById('s-mushaf');
    var old = document.getElementById('qsearch') || document.getElementById('pgjump');
    var pos = old ? (old.selectionStart || 0) : 0;
    el.innerHTML = indexHTML();
    var inp = document.getElementById('qsearch') || document.getElementById('pgjump');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {} }
    /* زرار «فتح» بيتفعّل بس لما الرقم يكون بين ١ و٦٠٤ */
    var jb = document.getElementById('jumpB');
    if (jb) {
      var n = parseInt(String(v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10);
      jb.disabled = !(n >= 1 && n <= TOTAL_PAGES);
    }
  };

  App.mushafOpenSurah = function (i) { App.openPage(pages().s[i]); };
  App.mushafBack = function () { view = 'index'; A.render(); window.scrollTo(0, 0); };
  App.mushafClose = function () { view = 'page'; A.render(); window.scrollTo(0, 0); };

  /* ---------- إعدادات المصحف: جوّه المصحف، ومكانها الوحيد ---------- */
  /* أزرار الاختيار في شيت إعدادات المصحف: كانت onclick مضمّنة، فالموزّع ما
     كانش شايفها فما كانش بيعلّم على الزر المضغوط (والمعاينة ما كانتش تتحدث).
     بقت data-act زي باقي الموقع، فالتعليم بيحصل في نفس اللحظة. */
  function segHTML(opts, cur, fn) {
    var act = String(fn).replace(/^App\./, '');
    return '<div class="seg">' + opts.map(function (o) {
      return '<button class="' + (String(o[0]) === String(cur) ? 'on' : '') +
        '" data-act="' + act + '" data-arg="' + A.esc(JSON.stringify([String(o[0])])) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  App.setDefaultReciter = function (i) {
    S().settings.reciter = i | 0; A.save(); A.render();
    A.toast('عُيّن القارئ الافتراضي');
  };
  App.mushafGoPos = function () {
    var p = savedPos();
    A.closeSheet();
    if (p) App.openPage(p);
  };
  App.mushafSettings = function () {
    var st = S().settings;
    var SZ = A.MUSHAF_SIZES || [{ n: 'صغير', px: 18 }, { n: 'طبيعي', px: 20 }, { n: 'متوسط', px: 21.5 }, { n: 'كبير', px: 23 }, { n: 'كبير جدًا', px: 24.5 }];
    var idx = Math.max(0, Math.min(SZ.length - 1, st.mushafSize == null ? 1 : (st.mushafSize | 0)));
    var rec = st.reciter || 0;
    var marks = marksSorted();
    var last = savedPos();
    A.openSheet('<h3>إعدادات المصحف</h3>' +
      '<div class="grp">حجم خط المصحف</div>' +
      segHTML(SZ.map(function (s2, i) { return [i, s2.n]; }), idx, 'App.setMushafSize') +
      '<div class="mushafPrev" style="font-size:' + SZ[idx].px + 'px">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' +
      '<div class="grp">القارئ الافتراضي</div>' +
      '<div class="srow"><span>التلاوة</span><select onchange="App.setDefaultReciter(this.value)">' +
        RECITERS.map(function (r, i) { return '<option value="' + i + '"' + (i === rec ? ' selected' : '') + '>' + A.esc(r.name || r.short) + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="grp">القراءة</div>' +
      '<div class="rowlink" data-act="mushafGoPos" data-arg="[]"><span>آخر موضع قراءة</span><span class="val">' + (last ? 'صفحة ' + A.arNum(last) : 'لسه مفيش') + '</span></div>' +
      '<div class="grp">المرجعيات</div>' +
      (marks.length
        ? '<div style="max-height:34vh;overflow:auto">' + marks.map(function (m) {
            return markRowHTML(m, { openAct: 'closeOpenPage' });
          }).join('') + '</div>'
        : '<div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:10px">مفيش صفحات محفوظة.</div>') +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet" data-arg="[]">إغلاق</button>', App.mushafSettings);
  };
  /* «المزيد»: كل الأدوات الأقل استخدامًا في مكان واحد، عشان الشريط يفضل خمسة
     عناصر بس. مفيش زر إعدادات التطبيق العام هنا (مكانه الشريط الرئيسي). */
  App.mushafMore = function () {
    var p = page, P = (pages().p || {})[p] || {}, juz = P.j || 1;
    var marks = qStore().marks.filter(function (m) { return m.editionId === EDITION; }).length;
    A.openSheet('<h3>المزيد</h3>' +
      '<div class="rowlink" data-act="mushafSettings" data-arg="[]"><span>إعدادات المصحف التفصيلية</span><span class="val">الخط والقارئ</span></div>' +
      '<div class="rowlink" data-act="mushafMarks" data-arg="[]"><span>المرجعيات المحفوظة</span><span class="val">' + A.arNum(marks) + '</span></div>' +
      '<div class="rowlink" data-act="closeMushafTab" data-arg="juz"><span>الانتقال إلى جزء أو حزب</span><span class="val">الجزء ' + A.arNum(juz) + '</span></div>' +
      '<div class="rowlink" data-act="mushafPagePrompt" data-arg="[]"><span>الانتقال إلى صفحة برقم</span><span class="val">صفحة ' + A.arNum(p) + '</span></div>' +
      '<div class="rowlink" data-act="mushafPageInfo" data-arg="[]"><span>معلومات الصفحة</span><span class="val">' + A.arNum(p) + ' من ' + A.arNum(TOTAL_PAGES) + '</span></div>' +
      '<div class="rowlink" data-act="mushafCopyPage" data-arg="[]"><span>نسخ رقم الصفحة</span><span class="val">' + A.arNum(p) + '</span></div>' +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };
  App.mushafPagePrompt = function () {
    var v = window.prompt('رقم الصفحة من ١ إلى ٦٠٤', String(page));
    if (v == null) return;
    var n = parseInt(String(v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10);
    if (!n || n < 1 || n > TOTAL_PAGES) { A.toast('رقم غير صحيح، من ١ إلى ' + A.arNum(TOTAL_PAGES)); return; }
    A.closeSheet();
    App.openPage(n);
  };
  App.mushafPageInfo = function () {
    var P = (pages().p || {})[page] || {};
    var juz = P.j || 1;
    A.closeSheet();
    A.toast('صفحة ' + A.arNum(page) + ' من ' + A.arNum(TOTAL_PAGES) + ' · الجزء ' + A.arNum(juz));
  };
  App.mushafCopyPage = function () {
    A.closeSheet();
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(String(page));
    } catch (e) {}
    A.toast('اتنسخ رقم الصفحة ' + A.arNum(page));
  };

  App.mushafMarks = function () {
    var marks = marksSorted();
    var h = '<h3>المرجعيات</h3>';
    if (!marks.length) {
      h += '<div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">مفيش صفحات محفوظة. افتح صفحة واضغط علامة الحفظ في شريط المصحف.</div>';
    } else {
      h += '<div style="max-height:52vh;overflow:auto">';
      for (var i = 0; i < marks.length; i++) h += markRowHTML(marks[i], { openAct: 'closeOpenPage' });
      h += '</div>';
    }
    h += '<button class="go ghost" style="margin-top:10px" data-act="mushafSettings" data-arg="[]">رجوع لإعدادات المصحف</button>';
    A.openSheet(h, App.mushafMarks);
  };

  App.mushafWordPlay = function (vk) {
    hideWordBubble();
    var p = vk.split(':');
    App.mushafPlay(+p[0] - 1, +p[1] - 1, 'one');
  };
  App.mushafWordSheet = function (vk) { hideWordBubble(); openAyahSheet(vk); };
  App.ayahSheet = function (vk) { openAyahSheet(vk); };
  /* فعل: يفتح شيت التفسير من شيت الآية */
  if (App.action) App.action('tafsirOpen', function (arg) {
    var p = JSON.parse(arg || '[]');
    try { App.closeSheet(); } catch (e) {}
    setTimeout(function () { App.tafsirSheet(p[0], p[1], 14); }, 60);
  });

  App.mushafOpenAt = function (s, a) {
    App.openPage(pageOfVerse((s + 1) + ':' + (a + 1)));
    setTimeout(function () {
      if (player) { player.s = s; player.a = a; highlight(); }
    }, 60);
  };

  /* علامة الحفظ toggle حقيقية: الحالة بتتقرأ من التخزين، والضغطة بتتحول لعملية
     واحدة على السجل، ومايتغيرش شكل العلامة غير بعد ما التخزين ينجح. */
  var markBusy = false;
  function toggleMark(p) {
    if (markBusy) return;
    markBusy = true;
    setTimeout(function () { markBusy = false; }, 420);
    var n = validPage(p);
    if (!n) { A.toast('صفحة غير صالحة'); return; }
    var q = qStore();
    var before = q.marks.slice();
    var at = -1;
    for (var i = 0; i < q.marks.length; i++) {
      if (q.marks[i].editionId === EDITION && q.marks[i].pageNumber === n) { at = i; break; }
    }
    if (at >= 0) q.marks.splice(at, 1);
    else q.marks.unshift({ id: 'bm-' + n + '-' + Date.now(), editionId: EDITION, pageNumber: n, createdAt: A.dateLabel(), at: Date.now() });
    var ok = true;
    try { A.save(); } catch (e) { ok = false; }
    if (!ok) { q.marks = before; A.toast('تعذّر الحفظ — جرّب تاني'); return; }
    A.render();
    A.toast(at >= 0 ? 'شيلت مرجعية صفحة ' + A.arNum(n) : 'اتحفظت: ' + markLabel(n));
  }
  App.markPage = function () { toggleMark(page); };
  App.mushafMarkLabel = markLabel;
  App.unmarkPage = function (n) { toggleMark(n); };

  /* ---------- ayah sheet ---------- */
  /* Both commentaries are shipped in the app and read from memory: the sheet
     never asks the network for anything. Each carries the name of the work and
     where the text came from, and an ayah the source does not cover says so
     instead of showing the nearest other ayah's text. */
  var GAP_ASBAB = 'لا توجد رواية مطابقة في الطبعة المفهرسة';
  var SU_ASBAB = 'ليس سببًا خاصًا بهذه الآية · كلام الواحدي عن السورة كاملة';
  var GAP_TAFSIR = 'لا يوجد تفسير في المصدر لهذه الآية';
  function mukhtasarOf(s, a) {
    var M = window.MUKHTASAR;
    var row = M && M.s && M.s[s];
    return (row && row[a]) || '';
  }
  function asbabOf(s, a) {
    var B = window.ASBAB;
    return (B && B.a && B.a[(s + 1) + ':' + (a + 1)]) || '';
  }
  /* A surah the book opens with a section but no ayah-level report: the text is
     about the surah as a whole, so it is shown with that said in words and never
     passed off as the reason a single ayah was sent down. */
  function asbabSuOf(s) {
    var B = window.ASBAB, x = B && B.su && B.su[s + 1];
    return (x && x.t) || '';
  }
  var ASBAB_HOLD = false;
  var ASBAB_HOLD_NOTE = 'قيد المراجعة والتحقق — لا تُعرض في هذا الإصدار';
  function asbabBody(s, a) {
    if (ASBAB_HOLD) return ASBAB_HOLD_NOTE;
    var t = asbabOf(s, a);
    if (t) return t;
    var u = asbabSuOf(s);
    return u ? SU_ASBAB + '\n\n' + u : GAP_ASBAB;
  }
  function asbabPage(s, a) {
    var B = window.ASBAB;
    return (B && B.p && B.p[(s + 1) + ':' + (a + 1)]) || 0;
  }
  function asbabSrc(s, a) {
    if (ASBAB_HOLD) return 'أسباب نزول القرآن · الإمام الواحدي';
    var B = window.ASBAB || {}, pg = asbabPage(s, a);
    var key = (s + 1) + ':' + (a + 1);
    var src = (B.s && B.s[key]) || '';
    var ed = (B.e && B.e[key]) || '';
    if (!pg && !src && B.su && B.su[s + 1]) { pg = B.su[s + 1].p || 0; ed = B.su[s + 1].e || ''; }
    var base = '\u0623\u0633\u0628\u0627\u0628 \u0646\u0632\u0648\u0644 \u0627\u0644\u0642\u0631\u0622\u0646 \u00b7 \u0627\u0644\u0625\u0645\u0627\u0645 \u0627\u0644\u0648\u0627\u062d\u062f\u064a \u00b7 \u062a\u062d \u0632\u063a\u0644\u0648\u0644\u060c \u062f\u0627\u0631 \u0627\u0644\u0643\u062a\u0628 \u0627\u0644\u0639\u0644\u0645\u064a\u0629';
    if (ed === 'h') base = 'أسباب نزول القرآن · الإمام الواحدي · تح الحميدان، دار الإصلاح، الدمام';
    /* q = the report came from Quranpedia's transcription, used only because the
       Library of Shamela text of the same report in the same surah matches it */
    var tail = src === 'q' ? ' \u00b7 \u0646\u0635 Quranpedia (\u0645\u0637\u0627\u0628\u0642 \u0644\u0646\u0635 \u0627\u0644\u0634\u0627\u0645\u0644\u0629)' : '';
    var nt = (B.n && B.n[key]) || '';
    return base + (pg ? ' \u00b7 \u0635 ' + A.arNum(pg) : '') + tail + (nt ? ' \u00b7 ' + nt : '');
  }
  function commentaryHTML(s, a) {
    var taf = mukhtasarOf(s, a), sab = asbabBody(s, a);
    return '<div class="cmt">' +
        '<div class="cmt-h">التفسير</div>' +
        '<div class="cmt-src">المختصر في التفسير · QuranEnc</div>' +
        '<div class="cmt-b" data-keep-ar="1">' + A.esc(taf || GAP_TAFSIR) + '</div>' +
        '<div class="cmt-h">أسباب النزول</div>' +
        '<div class="cmt-src" data-keep-ar="1">' + A.esc(asbabSrc(s, a)) + '</div>' +
        '<div class="cmt-b" data-keep-ar="1">' + A.esc(sab) + '</div>' +
      '</div>';
  }
  /* The ayah menu. One long press opens it, and it holds everything a reader
     wants from a single ayah: hearing it from here over three spans, its
     tafsir, its word meanings, the surah's purpose, and the reason it was
     revealed. Each section names its source; a section whose source is not in
     the app says so in words instead of sitting empty. */
  var GAP_WORDS = 'معاني الكلمات غير متاحة في هذا الإصدار';
  var GAP_MAQASID = 'مقاصد السورة غير متاحة في هذا الإصدار';
  function menuSec(title, src, body, open) {
    return '<details class="ams"' + (open ? ' open' : '') + '>' +
      '<summary>' + A.esc(title) + '</summary>' +
      (src ? '<div class="cmt-src">' + A.esc(src) + '</div>' : '') +
      '<div class="cmt-b">' + A.esc(body) + '</div>' +
    '</details>';
  }
  /* بار التفسير: سهم بيتقلب (تحت = مقفول، فوق = مفتوح)، والحالة بتتحفظ
     مع باقي الإعدادات عشان يفتح على نفس الوضع اللي سابه */
  function chevSVG(open) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      (open ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6') + '"/></svg>';
  }
  function tafsirBlock(s, a) {
    var st = S();
    if (!st.settings) st.settings = {};
    var open = !!st.settings.tafsirOpen;
    var src = +st.settings.tafsirSrc || 14;
    var h = '<div class="tsr">' +
      '<button class="tsr-bar" data-act="tafsirToggle" data-arg="' + App._.esc(JSON.stringify([s, a])) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="tsr-t">التفسير — ابن كثير · الوسيط · السعدي</span>' + chevSVG(open) +
      '</button>';
    if (open && App.tafsirInlineHTML) h += '<div class="tsr-in">' + App.tafsirInlineHTML(s, a, src) + '</div>';
    return h + '</div>';
  }
  if (App.action) App.action('tafsirToggle', function (arg) {
    var p = JSON.parse(arg || '[]'), s = (+p[0]) | 0, a = (+p[1]) | 0;
    var st = S();
    if (!st.settings) st.settings = {};
    st.settings.tafsirOpen = !st.settings.tafsirOpen;
    try { A.save(); } catch (e) {}
    openAyahSheet((s + 1) + ':' + (a + 1));
    if (st.settings.tafsirOpen && App.tafsirPaint) {
      try { App.tafsirPaint(s, a, +st.settings.tafsirSrc || 14); } catch (e) {}
    }
  });

  function openAyahSheet(vk) {
    var parts = vk.split(':');
    var s = +parts[0] - 1, a = +parts[1] - 1;
    if (!(s >= 0) || !(a >= 0)) return;
    var rec = S().settings.reciter || 0;
    /* السهم اللي فوق بيقفل الشيت نفسه ويرجّع لصفحة المصحف */
    var vkSelf = vk;
    A.openSheet('<div class="sh-h"><h3>' + A.esc(surahName(s)) + ' · آية ' + A.arNum(a + 1) + '</h3>' +
        '<button class="sh-chv" data-act="closeSheet" data-arg="[]" aria-label="اقفل">' + chevSVG(false) + '</button>' +
      '</div>' +
      '<div class="ayah-prev quran-text" style="font-size:19px;line-height:2.15;max-height:170px">' + A.esc(window.QURAN.a[s][a]) + '</div>' +
      '<div class="sh-body">' +
      '<div class="am-audio">' +
        '<button class="go" data-act="mushafPlay" data-arg="' + App._.esc(JSON.stringify([s,a,'one'])) + '">شغّل من هنا</button>' +
        '<button class="go ghost" data-act="mushafPlay" data-arg="' + App._.esc(JSON.stringify([s,a,'ayah'])) + '">هذه الآية فقط</button>' +
        '<button class="go ghost" data-act="mushafPlay" data-arg="' + App._.esc(JSON.stringify([s,a,'surah'])) + '">من هذه الآية إلى نهاية السورة</button>' +
        '<button class="go ghost" data-act="mushafPlay" data-arg="' + App._.esc(JSON.stringify([s,a,'quran'])) + '">من هذه الآية إلى نهاية المصحف</button>' +
      '</div>' +
      /* صف القارئ: كان <details> بعلامة «+» (شكل قسم تفسير) وما كانش بيفتح
         أصلًا لأن خلفية الشيت كانت بتمنع السلوك الافتراضي. بقى صف بسهم
         بيفتح قائمة القراء، والاختيار بيتحفظ ويرجع لشيت الآية متعلّم عليه */
      '<div class="rowlink recrow" data-act="ayahRecSheet" data-arg="' + App._.esc(JSON.stringify([s, a])) + '">' +
        '<span>القارئ</span><span class="val">' + A.esc(recName(rec)) + '</span>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>' +
      '</div>' +
      /* التفسير الموسّع (ابن كثير · الوسيط · السعدي) من Quran.com،
         والمختصر في التفسير لسه موجود كخيار رابع جوه نفس الشيت */
      tafsirBlock(s, a) +
      menuSec('المختصر في التفسير', 'QuranEnc', mukhtasarOf(s, a) || GAP_TAFSIR, true) +
      menuSec('معاني الكلمات', '', GAP_WORDS, false) +
      menuSec('المقاصد', '', GAP_MAQASID, false) +
      menuSec('أسباب النزول', asbabSrc(s, a), asbabBody(s, a), false) +
      '<div class="row2" style="margin-top:12px">' +
        '<button class="opt" data-act="setMark" data-arg="' + App._.esc(JSON.stringify([s,a])) + '">علّم آخر موضع</button>' +
        '<button class="opt" data-act="shareAyah" data-arg="' + App._.esc(JSON.stringify([s,a])) + '">شارك الآية</button>' +
      '</div>' +
      '</div>', function () { openAyahSheet(vkSelf); });
    /* لو بار التفسير مفتوح من آخر مرة، الشيت بيرسم وهو مفتوح —
       فبنطلب النص على طول بدل ما يفضل «جارٍ التحميل» */
    if (S().settings && S().settings.tafsirOpen && App.tafsirPaint) {
      setTimeout(function () {
        try { App.tafsirPaint(s, a, +S().settings.tafsirSrc || 14); } catch (e) {}
      }, 40);
    }
  }

  /* اسم القارئ الحالي، وقائمة اختياره من شيت الآية: صف بسهم بيفتح شيت
     بالقراء، والاختيار بيتحفظ في الإعدادات ويرجع لشيت الآية متعلّم عليه */
  function recName(i) { var r = RECITERS[i | 0]; return r ? r.name : RECITERS[0].name; }
  App.ayahRecSheet = function (s, a) {
    var rec = S().settings.reciter || 0;
    A.openSheet('<h3>القارئ</h3>' +
      '<div class="muted" style="font-size:13px;margin:-4px 0 10px">القارئ اللي بيقرأ الآية والتلاوة، والاختيار بيتحفظ</div>' +
      RECITERS.map(function (r, i) {
        return '<button class="opt wide' + (i === rec ? ' on' : '') + '" data-act="ayahPickReciter" data-arg="' +
          App._.esc(JSON.stringify([i, +s, +a])) + '">' + A.esc(r.name) + '</button>';
      }).join(''));
  };
  App.ayahPickReciter = function (i, s, a) {
    S().settings.reciter = +i; A.save();
    A.toast('القارئ: ' + recName(i));
    App.ayahSheet(((+s) + 1) + ':' + ((+a) + 1));
  };

  var pickedReciter = null;
  App.pickReciter = function (btn) {
    /* الاختيار بيتعلّم عليه فورًا في الشيت، والباقي بيتزامن مع الإعدادات */
    pickedReciter = +btn.getAttribute('data-r');
    var all = document.querySelectorAll('#recOpts .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    btn.classList.add('on');
  };

  /* ---------- the listening card a tap opens ---------- */
  function tapCard() { return document.getElementById('mtapCard'); }
  function firstAyahOnPage() {
    var P = pages().p[page];
    if (!P) return null;
    for (var i = 0; i < P.l.length; i++) {
      var g = P.l[i][1];
      if (g && g.length) return { s: g[0][0] - 1, a: g[0][1] - 1 };
    }
    return null;
  }
  function syncTapCard() {
    var card = tapCard();
    if (!card) return;
    var btn = document.getElementById('mtapPlay');
    if (btn) btn.innerHTML = playing ? A.IC.pause : A.IC.play;
  }
  App.mTapTab = function (t) { App.mushafTab(t); };
  App.mTapMini = function () {
    var card = tapCard();
    if (!card) return;
    card.classList.toggle('tmini');
  };
  App.mTapMode = function () {
    var m = S().settings.audioMode || 'quran';
    var nx = m === 'quran' ? 'one' : (m === 'one' ? 'surah' : 'quran');
    S().settings.audioMode = nx; A.save(); A.render(); openTapCard();
    A.toast(nx === 'one' ? 'هذه الآية فقط' :
      (nx === 'surah' ? 'إلى نهاية السورة' : 'إلى نهاية المصحف'));
  };
  App.mTapTafsir = function () {
    var at = firstAyahOnPage();
    if (!at) return;
    openAyahSheet((at.s + 1) + ':' + (at.a + 1));
  };
  App.mTapRecSheet = function () {
    var rec = S().settings.reciter || 0;
    A.openSheet('<h3>\u0627\u0644\u0642\u0627\u0631\u0626</h3>' + RECITERS.map(function (r, i) {
      return '<button class="opt wide' + (i === rec ? ' on' : '') + '" data-act="mTapRec" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + r.name + '</button>';
    }).join(''));
  };
  App.mTapRec = function (i) {
    switchReciter(i); A.closeSheet(); openTapCard();
  };

  function ctl(on) {
    var m = document.getElementById('mpage');
    if (m) m.classList[on ? 'add' : 'remove']('ctl');
    var fl = document.getElementById('mtapFloat');
    if (fl) {
      if (on) {
        fl.hidden = false;
        requestAnimationFrame(function () { fl.classList.add('on'); });
      } else {
        fl.classList.remove('on');
        setTimeout(function () { if (!fl.classList.contains('on')) fl.hidden = true; }, 220);
      }
    }
  }
  function openTapCard() {
    var card = tapCard();
    if (!card) return;
    card.hidden = false;
    /* a frame between showing and sliding, or the transition has no start */
    requestAnimationFrame(function () { card.classList.add('on'); ctl(true); });
  }
  App.mTapToggle = function () {
    if (document.getElementById('movl')) { toggleReadingChrome(); return; }
    var card = tapCard();
    if (!card) return;
    if (card.hidden) {
      openTapCard();
    } else {
      card.classList.remove('on');
      ctl(false);
      setTimeout(function () { if (!card.classList.contains('on')) card.hidden = true; }, 220);
    }
  };
  App.mTapClose = function () {
    var card = tapCard();
    if (!card || card.hidden) return;
    card.classList.remove('on');
    ctl(false);
    setTimeout(function () { if (!card.classList.contains('on')) card.hidden = true; }, 220);
  };
  App.mTapNav = function (dir) {
    /* while reciting, prev/next move the recitation; with nothing playing the
       same two buttons turn the page, so neither one is a dead tap */
    if (player) { if (dir < 0) App.mushafPrev(); else App.mushafNext(); }
    else App.openPage(Math.max(1, Math.min(TOTAL_PAGES, page + dir)));
    openTapCard();
  };
  App.mTapPlay = function () {
    /* the play/pause path re-renders the page, so the card is rebuilt closed;
       it stays up across the toggle so pause is reachable from the card */
    if (player) { App.mushafToggle(); openTapCard(); return; }
    var at = firstAyahOnPage();
    if (!at) return;
    App.mushafPlay(at.s, at.a, 'surah');
    openTapCard();
  };

  App.mushafPlay = function (s, a, mode) {
    var rec = pickedReciter != null ? pickedReciter : (S().settings.reciter || 0);
    pickedReciter = null;
    S().settings.reciter = rec;
    A.save(); A.closeSheet();
    playAyah(s, a, rec, mode);
    A.render();
  };

  /* للمراجعة والمؤقت: الصفحة اللي على الشاشة، وإيقاف صوتي حقيقي */
  App.mushafPage = function () { return view === 'page' ? validPage(page) : 0; };
  App.mushafStopAudio = function () {
    try { stopAudio(); } catch (e) {}
    try { renderPlayer(); } catch (e) {}
  };
  App.mushafToggle = function () {
    if (!player) return;
    if (playing) {
      /* pause keeps the place: the offset inside the ayah is read off the audio
         clock, then every source is stopped, so resuming continues the same ayah
         where it stopped instead of starting a second stream over it */
      var off = 0, ctx = AC;
      if (SCH.on && SCH.sched.length && ctx) {
        var cur = SCH.sched[0];
        if (cur && ctx.currentTime > cur.start) off = Math.max(0, ctx.currentTime - cur.start + (cur.off || 0));
      } else if (eng.els[eng.cur] && eng.els[eng.cur].currentTime) {
        off = eng.els[eng.cur].currentTime;
      }
      stopAudio();
      player.off = off;
    } else {
      playAyah(player.s, player.a, player.rec, player.mode, player.off || 0);
      return;
    }
    renderPlayer();
  };

  App.mushafPrev = function () {
    if (!player) return;
    var s = player.s, a = player.a - 1;
    if (a < 0) { if (s > 0) { s -= 1; a = ayahCount(s) - 1; } else return; }
    jumpTo(s, a);
  };

  App.mushafNext = function () {
    if (!player) return;
    var nx = nextStop(player.s, player.a, player.mode === 'one' ? 'surah' : player.mode);
    if (nx) jumpTo(nx.s, nx.a);
  };

  App.mushafStop = function () { stopAudio(); player = null; renderPlayer(); A.render(); };

  App.setMark = function (s, a) {
    var m = mk();
    m.mark = { page: pageOfVerse((s + 1) + ':' + (a + 1)), surah: surahName(s), date: A.dateLabel() };
    A.save(); A.closeSheet(); A.render();
    A.toast('علّمت آخر موضع');
  };

  App.shareAyah = function (s, a) {
    /* المشاركة بقت شيت: شكل الخلفية + زرارين (تنزيل / مشاركة)، ومفيش تنزيل تلقائي */
    App.shareSheet({ text: window.QURAN.a[s][a], sub: surahName(s) + ' · آية ' + (a + 1) });
  };

  App.khatmaAdd = function (n) {
    var k = mk().khatma;
    k.pages = Math.min(TOTAL_PAGES, Math.max(0, (k.pages || 0) + n));
    if (!k.start) k.start = A.today();
    A.save(); A.render();
    if (k.pages >= TOTAL_PAGES) A.toast('تهانينا! ختمت القرآن — تقبّل الله منك');
  };
  App.khatmaDays = function (v) { mk().khatma.days = +v; A.save(); A.render(); };
  App.khatmaReset = function () {
    mk().khatma = { days: mk().khatma.days || 30, pages: 0, start: A.today() };
    A.save(); A.render(); A.toast('بدأت ختمة جديدة');
  };

  loadTitleFont();
  /* the Uthmani face the sheet and the search results set the verse in */
  try { if (document.fonts && document.fonts.load) document.fonts.load('19px QuranPage'); } catch (e) {}

  /* --- slider capture: remember where the jump started, offer the way back --- */
  var ovlFrom = 0, ovBackPage = 0;
  var _ovlSlide = App.ovlSlide, _ovlGo = App.ovlGo;
  App.ovlSlide = function (el) {
    if (!ovlFrom) ovlFrom = +el.value;
    _ovlSlide(el);
  };
  App.ovlGo = function (el) {
    var to = +el.value, from = ovlFrom;
    ovlFrom = 0;
    ovBackPage = (from && Math.abs(to - from) > 1) ? from : 0;
    _ovlGo(el);
    var b = document.getElementById('ovback');
    if (b) {
      if (ovBackPage) { b.hidden = false; b.innerHTML = '<span>' + A.arNum(ovBackPage) + '</span>' + OV.arrow; }
      else { b.hidden = true; b.innerHTML = ''; }
    }
  };
  App.ovlBack = function () {
    var to = ovBackPage;
    ovBackPage = 0;
    var b = document.getElementById('ovback');
    if (b) { b.hidden = true; b.innerHTML = ''; }
    if (to) openPage(to);
  };
  App.ovlAlerts = function () {
    A.openSheet('<h3>التنبيهات</h3><div class="cmt-b" style="padding:8px 0;line-height:1.9">لا توجد تنبيهات حاليًا. ستظهر هنا تنبيهات الورد والختمة والتذكيرات.</div>');
  };
})();
