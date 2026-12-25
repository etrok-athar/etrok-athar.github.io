/* ==== app.js ==== */
/* Khaled Yousry — offline app core */
(function () {
  'use strict';
  var App = {};

  /* Cancel only the WebView's text actions. Pointer events still reach the
     reading view, including its own tap and long-press gestures. */
  function blockNativeTextAction(e) {
    var el = e.target;
    if (el && el.nodeType !== 1) el = el.parentElement;
    if (!el || !el.closest || !el.closest('input,textarea')) e.preventDefault();
  }
  document.addEventListener('selectstart', blockNativeTextAction, true);
  document.addEventListener('contextmenu', blockNativeTextAction, true);


  /* ---------- storage ---------- */
  var mem = {};
  var STORE_MEM = false;      /* المتصفح رافض التخزين المحلي: كل حاجة في الرام بس */
  var LS = (function () {
    try {
      localStorage.setItem('__t', '1'); localStorage.removeItem('__t');
      return localStorage;
    } catch (e) {
      STORE_MEM = true;
      return { getItem: function (k) { return mem[k] || null; },
               setItem: function (k, v) { mem[k] = v; },
               removeItem: function (k) { delete mem[k]; } };
    }
  })();

  /* الحفظ في الرام بيقول «تم» وهو مش متخزّن، فلازم المستخدم يعرف إن أي
     تعديل هيضيع لما يقفل الصفحة (وضع خاص/تصفح متخفي/تخزين مقفول). */
  var storeWarned = false;
  function storeWarn() {
    if (storeWarned) return;
    storeWarned = true;
    try {
      if (!document.body) { storeWarned = false; return; }
      var d = document.createElement('div');
      d.id = 'storeWarn';
      d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#8A1F1F;color:#fff;' +
        'font:600 13px/1.7 Tajawal,system-ui,sans-serif;padding:10px 14px;text-align:center;direction:rtl';
      d.textContent = 'الوضع ده مش بيحفظ: المتصفح رافض التخزين المحلي، فأي تعديل هيضيع لما تقفل الصفحة.';
      document.body.appendChild(d);
    } catch (e) {}
  }

  var KEY = 'ky_v1';
  /* a second copy of the last good save, plus whatever text failed to parse:
     a damaged save is never allowed to take the reader's data with it */
  var BAK = 'ky_v1_bak';
  var BAD = 'ky_v1_damaged';
  var state = null;
  var saveFails = 0, bakAt = 0;

  /* the shape every saved or imported state must have before it is trusted */
  /* تحقق عميق: مش بس إن الحاجة مصفوفة، كمان كل عنصر جواها شكله صح،
     وفيه سقف لعدد العناصر عشان ملف ضخم أو مش صالح ما يعلّقش التطبيق. */
  var MAX_ITEMS = 20000;
  function objOf(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function validShape(s) {
    if (!objOf(s)) return false;
    if (!objOf(s.settings)) return false;
    var arrs = ['tasks', 'goals', 'habits', 'board', 'notes', 'books', 'expenses'];
    for (var i = 0; i < arrs.length; i++) {
      var a = s[arrs[i]];
      if (a == null) continue;
      if (!Array.isArray(a) || a.length > MAX_ITEMS) return false;
      for (var k = 0; k < a.length; k++) {
        if (!objOf(a[k])) return false;
        if (typeof a[k].id !== 'string' || !a[k].id) return false;
      }
    }
    var objs = ['mushaf', 'wird', 'tasbeeh', 'qada', 'adhkar', 'prayerLog', 'sunnah', 'journal', 'goalSections', 'fast', 'friday'];
    for (var j = 0; j < objs.length; j++) {
      if (s[objs[j]] != null && !objOf(s[objs[j]])) return false;
    }
    /* الأهداف: النوع لازم يكون من الخمسة، والأرقام أرقام */
    if (Array.isArray(s.goals)) {
      var TY = ['daily', 'weekly', 'monthly', 'secondary', 'life', 'side'];
      for (var g = 0; g < s.goals.length; g++) {
        var go = s.goals[g];
        if (go.type != null && TY.indexOf(go.type) < 0) return false;
        if (go.target != null && (typeof go.target !== 'number' || !isFinite(go.target))) return false;
        if (go.steps != null && !Array.isArray(go.steps)) return false;
      }
    }
    if (objOf(s.goalSections)) {
      for (var k2 in s.goalSections) {
        var sec = s.goalSections[k2];
        if (!objOf(sec)) return false;
        var keys = ['log', 'notes', 'plan', 'points'];
        for (var q = 0; q < keys.length; q++) {
          if (sec[keys[q]] != null && (!Array.isArray(sec[keys[q]]) || sec[keys[q]].length > MAX_ITEMS)) return false;
        }
      }
    }
    return true;
  }
  /* تنظيف أي HTML جاي من الاستيراد */
  App.scrubState = function (n) {
    try {
      if (Array.isArray(n.notes)) for (var i = 0; i < n.notes.length; i++) if (typeof n.notes[i].html === 'string') n.notes[i].html = App.clean(n.notes[i].html);
      if (objOf(n.journal)) for (var k in n.journal) {
        if (n.journal[k] && typeof n.journal[k].html === 'string') n.journal[k].html = App.clean(n.journal[k].html);
      }
      if (Array.isArray(n.goals)) for (var g = 0; g < n.goals.length; g++) {
        if (typeof n.goals[g].title === 'string') n.goals[g].title = App.clean(n.goals[g].title).replace(/<[^>]*>/g, '');
        if (Array.isArray(n.goals[g].steps)) for (var s2 = 0; s2 < n.goals[g].steps.length; s2++) {
          if (typeof n.goals[g].steps[s2].text === 'string') n.goals[g].steps[s2].text = App.clean(n.goals[g].steps[s2].text).replace(/<[^>]*>/g, '');
        }
      }
    } catch (e) {}
    return n;
  };

  function defaults() {
    return {
      settings: {
        city: '', method: 'egypt', lang: 'ar', madhab: 'shafii', h24: false, tasbeehTarget: 33,
        reciter: 4, adhanSound: 5, adhanOn: true, audioMode: 'quran', lastPlay: null,
        adhanPer: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
        reminderMin: 15, reminderSound: 'ayah', hijriShift: 0, theme: 'auto', palette: 'classic', mushafSize: 1, vibrate: true, budget: 0,
        gps: false, lat: null, lng: null, place: '',
        locState: '', locating: false, locAcc: 0, locAge: 0
      },
      tasks: [],
      goals: [],
      habits: [],
      board: [],
      notes: [],
      books: [],
      expenses: [],
      adhkar: {},      // {"2026-12-14": {"morning": {done:[1,2], reps:{3:2}}}}
      tasbeeh: { date: '', count: 0, idx: 0 },
      wird: { date: '', pages: 0, target: 5, streak: 0, lastDone: '', days: {}, pos: 0, auto: true },
      mushaf: { mark: null, khatma: { days: 30, pages: 0, start: '' } },
      prayerLog: {}, sunnah: {},
      qada: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      fast: { log: {}, qada: 0 },
      friday: { date: '', acts: [], salawat: 0 },
      duas: []
    };
  }

  /* إصدار بنية البيانات: أي تغيير في الشكل بيترقّم هنا، والتحميل بيتعامل مع
     النسخة القديمة بالترقية بدل ما يرفضها */
  var SCHEMA = 2;
  function migrateShape(s) {
    if (!s || typeof s !== 'object') return s;
    /* قسم الإنجليزية اتشال نهائيًا بطلب خالد (ديس ٢٠٢٦): بنمسح بياناته
       المحفوظة مرة واحدة مع أي نسخة قديمة، ومش بيرجع في الاستيراد كمان */
    if ('english' in s) { try { delete s.english; } catch (e) {} }
    var v = parseInt(s.schema, 10);
    if (!(v > 0)) v = 1;
    if (v < 2) {
      /* ١ → ٢: مفيش حقول اتشالت، بس بنضمن إن الأقسام كلها موجودة كائنات */
      var arr = ['tasks', 'goals', 'habits', 'notes', 'books', 'expenses', 'board', 'journal'];
      for (var i = 0; i < arr.length; i++) if (!Array.isArray(s[arr[i]])) s[arr[i]] = [];
      s.schema = 2;
    }
    return s;
  }
  App.schemaVersion = function () { return SCHEMA; };

  function load() {
    var raw = null;
    try { raw = LS.getItem(KEY); } catch (e) { raw = null; }
    var s = null, damaged = false;
    if (raw) {
      try { s = JSON.parse(raw); } catch (e) { s = null; }
      if (s && !validShape(s)) s = null;
      if (!s) damaged = true;
    }
    if (!s) {
      /* the last good copy is the fallback, and the unreadable text is kept
         aside instead of being overwritten */
      var bak = null;
      try { bak = LS.getItem(BAK); } catch (e) { bak = null; }
      if (bak) {
        try { var b = JSON.parse(bak); if (b && validShape(b)) s = b; } catch (e) { s = null; }
      }
      if (damaged) { try { if (raw) LS.setItem(BAD, raw); } catch (e) {} }
      if (s) { try { LS.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
    }
    if (!s) {
      /* a genuine first run gets the starter data; a damaged save does not:
         replacing it with demo data would destroy what is still recoverable */
      if (damaged) return defaults();
      return seed(defaults());
    }
    try {
      s = migrateShape(s);
      var d = defaults();
      for (var k in d) if (!(k in s)) s[k] = d[k];
      for (var j in d.settings) if (!(j in s.settings)) s.settings[j] = d.settings[j];
      if (!s.settings.adhanPer || typeof s.settings.adhanPer !== 'object') s.settings.adhanPer = d.settings.adhanPer;
      for (var a in d.settings.adhanPer) if (!(a in s.settings.adhanPer)) s.settings.adhanPer[a] = d.settings.adhanPer[a];
      /* a fix that was still running when the app was closed is not running now */
      s.settings.locating = false;
      /* العصر ثابت على رأي الجمهور (طلب خالد، ديس ٢٠٢٦): أي اختيار حنفي محفوظ
         من نسخة قديمة بيترجع للجمهور */
      s.settings.madhab = 'shafii';
      /* التذكير قبل الصلاة بقى ١٥ دقيقة افتراضيًا (طلب خالد، ديس ٢٠٢٦): اللي
         لسه على «متوقف» القديم بيترحّل مرة واحدة، واللي اختار قيمة بإيده بعدها
         بيفضل زي ما هو */
      if (!s.settings.reminderDef15) { s.settings.reminderMin = 15; s.settings.reminderDef15 = true; }
      /* أذان المدينة بقى الافتراضي (طلب خالد): اللي لسه على الافتراضي القديم
         (١) بيترحّل مرة واحدة، واللي اختار صوت تاني بإيده بيفضل زي ما هو */
      if (s.settings.adhanSound === 1 && !s.settings.adhanDef5) {
        s.settings.adhanSound = 5; s.settings.adhanDef5 = true;
      }
      /* the old build wrote «موقعك الحالي» here: name the nearest known place */
      if (s.settings.gps && s.settings.lat != null && (!s.settings.place || s.settings.place === 'موقعك الحالي')) {
        s.settings.place = nearestPlace(s.settings.lat, s.settings.lng) || s.settings.place;
      }
      return s;
    } catch (e) {
      return validShape(s) ? s : defaults();
    }
  }

  function seed(s) {
    var t = today();
    s.tasks = [
      { id: id(), t: 'مراجعة أرقام فيديو الأسبوع', d: 'today', done: false, p: 'mid', time: '10:00', tag: 'محتوى', rep: 'none' },
      { id: id(), t: 'مراجعة صفحة ١٢ من الورد', d: 'today', done: true, p: 'low', time: '11:30', tag: 'ورد', rep: 'daily', doneDate: t },
      { id: id(), t: 'الاتصال بالجدة', d: 'today', done: false, p: 'high', time: '18:00', tag: 'مهم', rep: 'none' },
      { id: id(), t: 'تخطيط محتوى الأسبوع المقبل', d: 'today', done: false, p: 'low', time: '21:00', tag: 'محتوى', rep: 'weekly' },
      { id: id(), t: 'قراءة ٢٠ دقيقة', d: 'tomorrow', done: false, p: 'low', time: '20:00', tag: 'تعلم', rep: 'daily' },
      { id: id(), t: 'تسجيل حلقة «باب الرزق»', d: 'tomorrow', done: false, p: 'mid', time: '11:00', tag: 'محتوى', rep: 'none' }
    ];
    s.goals = [
      { id: id(), t: '١٠٠ فيديو ديني', now: 34, target: 100, steps: [{ t: 'كتابة ١٠ نصوص', done: true }, { t: 'تصوير ٥ مقاطع فيديو', done: false }] },
      { id: id(), t: 'ختم القرآن', now: 3, target: 30, steps: [{ t: 'جزء كل أسبوع', done: false }] },
      { id: id(), t: 'قراءة يوميًا', now: 12, target: 30, steps: [] }
    ];
    s.habits = [
      { id: id(), t: 'قرآن', days: {} },
      { id: id(), t: 'رياضة', days: {} }
    ];
    s.board = [
      { id: id(), t: 'حلقة: باب الرزق', note: 'النص جاهز', stage: 'تصوير' },
      { id: id(), t: 'ريلز عن أذكار الصباح', note: '', stage: 'فكرة' }
    ];
    s.books = [
      { id: id(), t: 'مدارج السالكين', a: 'ابن القيم', pages: 400, read: 120, st: 'reading', quotes: [{ t: 'القلب في سيره إلى الله بمنزلة الطائر', p: 44 }] },
      { id: id(), t: 'العادات الذرية', a: 'جيمس كلير', pages: 250, read: 250, st: 'done', quotes: [] }
    ];
    s.expenses = [
      { id: id(), amount: 45, cat: 'أكل', note: 'فطار', date: t },
      { id: id(), amount: 20, cat: 'مواصلات', note: 'مشوار', date: t }
    ];
    s.notes = [
      { id: id(), t: 'فكرة حلقة', body: 'الحديث عن أن الصبر ليس استسلامًا…', date: 'مثال' }
    ];
    s.wird = { date: t, pages: 3, target: 5, streak: 1, lastDone: '', days: {} };
    s.wird.days[t] = 3;
    s.taskHistory = {};
    s.taskHistory[t] = 1;
    s.taskHistory[ymd(addDays(new Date(), -1))] = 3;
    s.taskHistory[ymd(addDays(new Date(), -3))] = 2;
    s._seeded = true;
    return s;
  }

  function save() {
    /* رقم بنية البيانات بيتكتب مع كل حفظ، فالنسخة القديمة تعرف نفسها */
    try { state.schema = SCHEMA; } catch (e) {}
    /* القارئ بيتحفظ بالرقم في القايمة، والمجلد هو اللي بيثبت الاختيار لو
       القايمة اتغيّرت (اتقصّت من ٤٣ لـ١٦ في ديس ٢٠٢٦) */
    try {
      var _L = (window.App && App.RECITERS) || [];
      var _r = _L[state.settings.reciter | 0];
      if (_r && _r.dir) state.settings.reciterDir = _r.dir;
    } catch (e) {}
    var raw;
    try { raw = JSON.stringify(state); } catch (e) { return; }
    try {
      LS.setItem(KEY, raw);
      saveFails = 0;
    } catch (e) {
      /* out of space: the spare copy goes first, then one more try, and only
         then does the reader hear about it — a silent failure loses data */
      try { LS.removeItem(BAK); LS.setItem(KEY, raw); saveFails = 0; }
      catch (e2) {
        saveFails++;
        if (saveFails === 1) {
          try { toast('مفيش مساحة كافية لحفظ البيانات — فرّغ مساحة على الجهاز'); } catch (x) {}
        }
        return;
      }
    }
    var now = new Date().getTime();
    if (now - bakAt > 30000) {
      try { LS.setItem(BAK, raw); bakAt = now; } catch (e) {}
    }
  }
  function id() { return Math.random().toString(36).slice(2, 9); }

  /* ---------- dates ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  var AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dateLabel(d) {
    d = d || new Date();
    if (!isRtl()) {
      /* كل لغة بتجيب اسم اليوم والشهر بتاعها من المتصفح نفسه */
      try {
        return new Intl.DateTimeFormat(lang(), { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
      } catch (e) {
        return EN_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + EN_MONTHS[d.getMonth()];
      }
    }
    return AR_DAYS[d.getDay()] + ' ' + arNum(d.getDate()) + ' ' + AR_MONTHS[d.getMonth()];
  }
  /* اللغة: العربية هي الأصل، وأي لغة تانية بتحوّل الواجهة بس (المحتوى الديني
     بيفضل عربي) وبتقلب اتجاه الصفحة لـLTR */
  function lang() { return (state.settings && state.settings.lang) || 'ar'; }
  function isRtl() { return lang() === 'ar'; }
  function t(str) {
    if (isRtl()) return str;
    var d = (window.I18N || {})[lang()];
    return (d && d[str]) || str;
  }
  /* ترجمة جملة فيها أرقام: {n} و{g} بيتستبدلوا بعد الترجمة */
  function tf(str, vars) {
    var s = t(str);
    if (vars) for (var k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
    return s;
  }
  /* حرف يوم الأسبوع بلغة الواجهة (التقويمات الصغيرة) */
  function dayLetter(i) {
    if (isRtl()) return ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'][i];
    var L = lang();
    if (L === 'tr') return ['P', 'P', 'S', 'Ç', 'P', 'C', 'C'][i];
    if (L === 'it') return ['D', 'L', 'M', 'M', 'G', 'V', 'S'][i];
    if (L === 'es') return ['D', 'L', 'M', 'X', 'J', 'V', 'S'][i];
    return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][i];
  }
  function arNum(n) {
    if (!isRtl()) return String(n);
    return String(n).replace(/[0-9]/g, function (x) { return '٠١٢٣٤٥٦٧٨٩'[+x]; });
  }
  /* أي نص فيه أرقام (وقت، تاريخ، رقم مركّب) بيمر من هنا: الأرقام الهندية في
     العربي زي ما هي، واللاتينية في اللغات التانية */
  function arDigits(x) {
    if (!isRtl()) return String(x);
    return String(x).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  /* أسماء السور في ملف القرآن مشكولة بالرسم العثماني (ٱ، ۡ، ۖ) ودي حروف
     خط الواجهة (تجوال) مش عندهاش، فكانت بتطلع مربعات فاضية. بنوحّدها لعلامات
     عربية عادية قبل أي عرض في الواجهة، وبنسيب التشكيل العادي زي ما هو. */
  function normName(nm) {
    return String(nm == null ? '' : nm)
      .replace(/\u0627\u0653/g, '\u0622')
      .replace(/\u0671/g, '\u0627')
      .replace(/[\u06D6-\u06ED]/g, function (m) { return m === '\u06E1' ? '\u0652' : ''; })
      .replace(/\u0670/g, '')
      .replace(/[\u0653-\u0655]/g, '')
      .replace(/\u0640/g, '')
      .replace(/\s+/g, ' ').trim();
  }

  /* ---------- cities ---------- */
  var CITIES = {
    biba:      { n: 'ببا، بني سويف', lat: 28.9241, lng: 30.9854 },
    benisuef:  { n: 'بني سويف', lat: 29.0661, lng: 31.0994 },
    cairo:     { n: 'القاهرة', lat: 30.0444, lng: 31.2357 },
    giza:      { n: 'الجيزة', lat: 30.0131, lng: 31.2089 },
    alex:      { n: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
    mansoura:  { n: 'المنصورة', lat: 31.0409, lng: 31.3785 },
    tanta:     { n: 'طنطا', lat: 30.7865, lng: 31.0004 },
    zagazig:   { n: 'الزقازيق', lat: 30.5877, lng: 31.5020 },
    banha:     { n: 'بنها', lat: 30.4660, lng: 31.1837 },
    damietta:  { n: 'دمياط', lat: 31.4165, lng: 31.8133 },
    ports:     { n: 'بورسعيد', lat: 31.2653, lng: 32.3019 },
    ismailia:  { n: 'الإسماعيلية', lat: 30.5965, lng: 32.2715 },
    suez:      { n: 'السويس', lat: 29.9668, lng: 32.5498 },
    fayoum:    { n: 'الفيوم', lat: 29.3084, lng: 30.8428 },
    minya:     { n: 'المنيا', lat: 28.1099, lng: 30.7503 },
    assiut:    { n: 'أسيوط', lat: 27.1809, lng: 31.1837 },
    sohag:     { n: 'سوهاج', lat: 26.5591, lng: 31.6957 },
    qena:      { n: 'قنا', lat: 26.1551, lng: 32.7160 },
    luxor:     { n: 'الأقصر', lat: 25.6872, lng: 32.6396 },
    aswan:     { n: 'أسوان', lat: 24.0889, lng: 32.8998 },
    hurghada:  { n: 'الغردقة', lat: 27.2579, lng: 33.8116 },
    sharm:     { n: 'شرم الشيخ', lat: 27.9158, lng: 34.3300 },
    matrouh:   { n: 'مرسى مطروح', lat: 31.3543, lng: 27.2373 }
  };

  /* ---------- prayer ---------- */
  var PNAMES = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  /* عاصمة البلد اللي المستخدم اختاره في بياناته — بتُستخدم لما يختارش مدينة
     ولا يسمح بموقعه (طلب خالد، ديس ٢٠٢٦) */
  function profileCountry() {
    var pf = (state && state.profile) || {};
    return String((pf.country && pf.country.code) || 'EG').toUpperCase();
  }
  function capitalCity(code) {
    var t = (window.CAPITALS || {})[String(code || '').toUpperCase()];
    if (!t) return null;
    return { n: t[0], lat: t[1], lng: t[2] };
  }
  function city() {
    var st = state.settings;
    if (st.gps && st.lat != null && st.lng != null) {
      return { n: st.place || 'موقعك المحدد', lat: st.lat, lng: st.lng };
    }
    /* مدينة مختارة بنفسه بتغلب، وبعدها عاصمة بلده، وبعدها القاهرة */
    if (st.city && CITIES[st.city]) return CITIES[st.city];
    var cap = capitalCity(profileCountry());
    /* غير العربي: بدل اسم العاصمة العربي نكتب اسم البلد بلغته (نفس البلد اللي التوقيت منه) */
    if (cap && !isRtl()) {
      var pc = profileCountry();
      var cn = '';
      try {
        cn = new Intl.DisplayNames([lang()], { type: 'region' }).of(String(pc || '').toUpperCase());
      } catch (e) {}
      /* اسم العاصمة نفسه بلغة الواجهة (Kahire/Kairo/Cairo) مش كلمة «عاصمة» */
      if (cn && cn !== String(pc)) return { n: cn + ' · ' + t(cap.n), lat: cap.lat, lng: cap.lng };
    }
    return cap || CITIES.cairo;
  }

  function tzOffsetHours(d) { return -d.getTimezoneOffset() / 60; }
  /* توقيت البلد المختار: المواقيت تتحسب وتتعرض بمنطقة البلد نفسه،
     ولو المنطقة مش معروفة نرجع لتوقيت الجهاز. */
  function countryTz() {
    var p = (state.profile || {}).country;
    var code = p && p.code ? String(p.code).toUpperCase() : '';
    return (window.TZ_BY_COUNTRY || {})[code] || null;
  }
  function zoneOffsetHours(d) {
    var tz = countryTz();
    if (!tz) return tzOffsetHours(d);
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).formatToParts(d);
      var o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      var asUTC = Date.UTC(+o.year, +o.month - 1, +o.day, (+o.hour) % 24, +o.minute, +o.second);
      return (asUTC - d.getTime()) / 3600000;
    } catch (e) { return tzOffsetHours(d); }
  }
  /* ساعة الحائط في البلد المختار، في صورة Date عشان كل الحسابات القديمة تشتغل زي ما هي */
  function zoneNow(d) {
    d = d || new Date();
    var diff = zoneOffsetHours(d) - tzOffsetHours(d);
    if (!diff) return d;
    return new Date(d.getTime() + diff * 3600000);
  }

  /* The card names the place the times come from. With no network the nearest
     city in the app's own table still gives a name, so the line never falls back
     to a vague «your location». */
  function nearestPlace(lat, lng) {
    if (lat == null || lng == null) return '';
    var best = null, bd = 1e9, k, c, d;
    for (k in CITIES) {
      c = CITIES[k];
      d = (c.lat - lat) * (c.lat - lat) + (c.lng - lng) * (c.lng - lng);
      if (d < bd) { bd = d; best = k; }
    }
    if (!best) return '';
    if (Math.sqrt(bd) * 111 > 90) return 'موقعك المحدد';
    return CITIES[best].n.replace('، ', ' · ');
  }

  function timesFor(d) {
    var real = d || new Date();
    var d = zoneNow(real);   /* تاريخ البلد المختار */
    var c = city();
    return Prayer.compute({
      lat: c.lat, lng: c.lng, tz: zoneOffsetHours(real),   /* إزاحة البلد نفسه */
      year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(),
      method: state.settings.method,
      /* مذهب العصر: الجمهور (شافعي/مالكي/حنبلي) = الظل مرة، الحنفي = مرتين.
         كان مكتوب ١ ثابت، فاختيار المذهب في الإعدادات ما كانش بيعمل أي حاجة */
      asr: (state.settings.madhab === 'hanafi') ? 2 : 1
    });
  }

  function atHour(base, h) {
    var x = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, 0, 0, 0);
    return new Date(x.getTime() + Math.round(h * 60) * 60000);
  }

  function prayerInfo() {
    var now = zoneNow();
    var t = timesFor(now);
    var list = [];
    for (var i = 0; i < PNAMES.length; i++) {
      var k = PNAMES[i][0];
      list.push({ k: k, n: PNAMES[i][1], h: t[k], at: atHour(now, t[k]) });
    }
    var next = null, prev = null;
    for (var j = 0; j < FARD.length; j++) {
      var p = list.filter(function (x) { return x.k === FARD[j]; })[0];
      if (p.at > now) { next = p; break; }
    }
    if (!next) {
      var tm = timesFor(addDays(now, 1));
      next = { k: 'fajr', n: 'الفجر', h: tm.fajr, at: atHour(addDays(now, 1), tm.fajr), tomorrow: true };
    }
    for (var m = FARD.length - 1; m >= 0; m--) {
      var q = list.filter(function (x) { return x.k === FARD[m]; })[0];
      if (q.at <= now) { prev = q; break; }
    }
    if (!prev) {
      var ym = timesFor(addDays(now, -1));
      prev = { k: 'isha', n: 'العشاء', h: ym.isha, at: atHour(addDays(now, -1), ym.isha) };
    }
    var startAt = prev.at;
    if (next.tomorrow) startAt = prev.at;
    var total = Math.max(1, next.at - startAt);
    var el = Math.min(total, Math.max(0, now - startAt));
    var mins = Math.max(0, Math.round((next.at - now) / 60000));
    var left = Math.max(0, next.at - now);
    return { list: list, next: next, prev: prev, pct: el / total, mins: mins, left: left };
  }

  /* One clock for the whole app: the next prayer counts down in hours, minutes
     and seconds, straight off the device clock, so a spell in the background
     costs nothing - the next tick reads the time again instead of subtracting
     from a running counter. */
  function cdText(secs) {
    secs = Math.max(0, Math.floor(secs || 0));
    return arNum(pad(Math.floor(secs / 3600)) + ':' + pad(Math.floor(secs % 3600 / 60)) + ':' + pad(secs % 60));
  }

  /* The sound of the card. Muted every time the app opens, like he asked: one
     tap takes the slash off and the voice starts, the next tap puts it back. */
  var cardSound = {
    on: false,
    /* one clip per screen, but more than one screen can still be mounted: the
       button has to speak for every clip in the document, never just the first */
    vids: function () { return document.querySelectorAll('[data-cardvid][data-active]'); },
    vid: function () { var vs = this.vids(); return vs.length ? vs[0] : null; },
    paint: function () {
      var b = document.querySelectorAll('[data-snd]');
      for (var i = 0; i < b.length; i++) {
        b[i].classList.toggle('on', this.on);
        b[i].setAttribute('aria-pressed', this.on ? 'true' : 'false');
        b[i].setAttribute('aria-label', this.on ? 'إيقاف الصوت' : 'تشغيل الصوت');
      }
    },
    /* the card's video is the background: it always plays and loops, so the
       ayah audio comes back round with every loop. The button only lifts the
       mute off it. */
    attach: function () {
      var vs = this.vids();
      for (var i = 0; i < vs.length; i++) this.one(vs[i]);
    },
    /* keeps a single clip alive and matches it to the button's state */
    one: function (v) {
      if (!v) return;
      v.loop = true;
      v.muted = !this.on;
      try { v.volume = this.on ? 1 : 0; } catch (e) {}
      if (!v.__keep) {
        v.__keep = 1;
        var self = this;
        var resume = function () {
          if (v.__dead || !v.hasAttribute('data-active')) return;
          if (!v.paused) return;
          v.muted = !self.on;
          try { v.volume = self.on ? 1 : 0; } catch (e) {}
          try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
        };
        v.addEventListener('ended', resume);
        v.addEventListener('pause', function () { if (!document.hidden) setTimeout(resume, 120); });
        v.addEventListener('stalled', resume);
        v.addEventListener('suspend', resume);
      }
      if (v.paused) { try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
    },
    set: function (on) {
      this.on = !!on;
      this.paint();
      mediaMute(this.on);
      if (this.on) {
        var vs = this.vids();
        for (var i = 0; i < vs.length; i++) {
          try { var pr = vs[i].play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
        }
      }
    },
    tap: function () { this.set(!this.on); },
    pause: function () {
      var vs = this.vids();
      for (var i = 0; i < vs.length; i++) { try { vs[i].pause(); } catch (e) {} }
    }
  };
  App.cardSound = cardSound;

  /* ---------- the one clip element, kept across re-renders ---------- */
  var cardEl = null, cardElSrc = '';
  function makeCardEl() {
    var v = document.createElement('video');
    v.className = 'sc-src';
    v.setAttribute('data-cardvid', '');
    v.setAttribute('data-active', '1');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('x-webkit-airplay', 'allow');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('disableremoteplayback', '');
    v.setAttribute('preload', 'auto');
    v.setAttribute('tabindex', '-1');
    v.setAttribute('controlslist', 'nodownload nofullscreen noplaybackrate');
    v.loop = true; v.muted = true; v.autoplay = true;
    v.__keep = 1;
    return v;
  }
  function setCardSrc(src) {
    if (!cardEl || !src || cardElSrc === src) return;
    cardElSrc = src;
    cardEl.setAttribute('src', src);
    try { cardEl.load(); } catch (e) {}
  }
  /* بيتنادى بعد كل رسم: بيعيد العنصر لمكانه في الكارت الجديد من غير ما يلمس
     موضع التشغيل ولا الكليب */
  var parkNode = null;
  function park() {
    if (!cardEl) return;
    if (!parkNode) {
      parkNode = document.createElement('div');
      parkNode.className = 'sc-park';
      document.body.appendChild(parkNode);
    }
    if (cardEl.parentNode !== parkNode) parkNode.appendChild(cardEl);
    /* النقل نفسه ممكن يوقف التشغيل في كروم: بنرجّعه في نفس اللحظة */
    if (cardEl.paused) { try { var pp = cardEl.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {} }
  }
  function attachCardEl() {
    var host = document.querySelector('.screen.on .vid-band [data-cardhost]');
    if (!host) {
      if (cardEl && cardEl.parentNode) cardEl.parentNode.removeChild(cardEl);
      return;
    }
    if (!cardEl) cardEl = makeCardEl();
    setCardSrc(host.getAttribute('data-src') || '');
    if (cardEl.parentNode !== host) host.appendChild(cardEl);
    cardEl.muted = !cardSound.on;
    try { cardEl.volume = cardSound.on ? 1 : 0; } catch (e) {}
    if (cardEl.paused) { try { var p = cardEl.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  }
  App.cardEl = function () { return cardEl; };
  App.attachCardEl = attachCardEl;

  /* One looping video per period; its own audio is the card's sound. Nothing
     renders until the videos are dropped in and CARD_VIDEO points at them. */
  function cardVideo() {
    var m = window.CARD_VIDEO;
    if (!m) return '';
    var src = m[App.scene.win()] || '';
    if (!src) return '';
    /* عنصر الفيديو نفسه مش بيتعمل من الماركب: عنصر واحد ثابت بيتنقل بين
       الرسمات، فالعدّاد لما يعيد الرسم كل ٣٠ ثانية الكليب ما يرجعش لأوله. */
    return '<canvas class="sc-canvas" data-cardcanvas></canvas>' +
      '<span class="sc-src-host" data-cardhost data-src="' + esc(src) + '"></span>';
  }

  function soundBtn() {
    return '<button class="snd' + (cardSound.on ? ' on' : '') + '" data-snd type="button" aria-pressed="' +
      (cardSound.on ? 'true' : 'false') + '" aria-label="' + (cardSound.on ? 'إيقاف الصوت' : 'تشغيل الصوت') +
      '" data-act="cardSoundTap">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path class="spk" d="M4 9.4h3.3L12 5.5v13L7.3 14.6H4z"/>' +
        '<path class="wv w1" d="M15.3 8.7a4.7 4.7 0 0 1 0 6.6"/>' +
        '<path class="wv w2" d="M17.9 6.1a8.3 8.3 0 0 1 0 11.8"/>' +
        '<path class="sl s1" d="M6.1 18.3 10.7 13.7"/>' +
        '<path class="sl s2" d="M13.3 11.1 17.9 6.5"/>' +
      '</svg></button>';
  }


  /* الستة تحت كارت العدّاد: الخمس فروض + الضحى، بترتيب الوقت.
     الحالة كلها في الشكل: إطار وخط ذهبي للجاية، وشفافية للماضي — مفيش اعتماد
     على اللون لوحده. والضحى نافذة (بعد الشروق وقبل الظهر) مش وقت أذان. */
  var DUHA_AFTER_SUNRISE = 15;
  var DUHA_BEFORE_DHUHR = 10;

  function duhaWindow(base, t) {
    var sh = t.sunrise + DUHA_AFTER_SUNRISE / 60;
    var eh = t.dhuhr - DUHA_BEFORE_DHUHR / 60;
    return { startH: sh, endH: eh, start: atHour(base, sh), end: atHour(base, eh) };
  }

  /* أيقونة لكل ميقات على نفس شبكة ٢٤ وسماكة ١٫٩، كلها بلون واحد:
     الحالة بتتقرأ من الإطار والخط، مش من لون الأيقونة */
  function prayerIcon(k) {
    if (k === 'fajr') return svg('<path d="M3 18h18"/><path d="M6.5 18a5.5 5.5 0 0 1 11 0"/><path d="M12 4.6v3M6.2 7.2l1.7 1.7M17.8 7.2l-1.7 1.7"/>');
    if (k === 'duha') return svg('<circle cx="12" cy="10.4" r="4"/><path d="M12 3.2v2M12 15.6v2M3.2 10.4h2M18.8 10.4h2M5.8 4.2l1.4 1.4M16.8 15.2l1.4 1.4M18.2 4.2l-1.4 1.4M7.2 15.2l-1.4 1.4"/><path d="M4 20.6h16"/>');
    if (k === 'dhuhr') return svg('<circle cx="12" cy="12" r="4.2"/><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M5.7 5.7l1.6 1.6M16.7 16.7l1.6 1.6M18.3 5.7l-1.6 1.6M7.3 16.7l-1.6 1.6"/>');
    if (k === 'asr') return svg('<circle cx="9" cy="8.6" r="3.4"/><path d="M9 3.2v1.4M3.4 8.6H4.8M5.2 4.8l1 1"/><path d="M9.6 17.6h8.6a3 3 0 0 0 0-6 4.2 4.2 0 0 0-7.9.9"/><path d="M4 20.6h16"/>');
    if (k === 'maghrib') return svg('<path d="M3 18h18"/><path d="M6.5 18a5.5 5.5 0 0 1 11 0"/><path d="M12 22.2v-2M10 20.6l2 1.9 2-1.9"/>');
    return svg('<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/><path d="M17.2 4.1l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/>');
  }

  function timesStripHTML(pi) {
    var now = new Date();
    var du = duhaWindow(now, timesFor(now));
    var rows = [], i, j, it, on, live;
    for (i = 0; i < FARD.length; i++) {
      it = null;
      for (j = 0; j < pi.list.length; j++) if (pi.list[j].k === FARD[i]) it = pi.list[j];
      if (!it) continue;
      on = pi.next && pi.next.k === it.k && !pi.next.tomorrow;
      rows.push({ k: it.k, n: it.n, h: fmtT(it.h), on: on, ps: !on && it.at <= now, live: false });
      if (it.k === 'fajr') {
        live = now >= du.start && now <= du.end;
        rows.push({ k: 'duha', n: 'الضحى', h: fmtT(du.startH), on: false, ps: now > du.end, live: live });
      }
    }
    var h = '<div class="ptimes" data-ptimes>';
    for (i = 0; i < rows.length; i++) {
      it = rows[i];
      h += '<div class="pt' + (it.on ? ' on' : '') + (it.live ? ' live' : '') + (it.ps ? ' ps' : '') +
        '" data-k="' + it.k + '">' +
        '<span class="pi" aria-hidden="true">' + prayerIcon(it.k) + '</span>' +
        '<span class="pn">' + (it.on ? '<i class="pdot" aria-hidden="true"></i>' : '') + it.n + '</span>' +
        '<span class="pv">' + it.h + '</span>' +
        (it.on ? '<span class="sr">الصلاة القادمة</span>' : '') +
        (it.live ? '<span class="sr">وقت الضحى الآن</span>' : '') +
        '</div>';
    }
    return h + '</div>';
  }

  function prayerHero() {
    var pi = prayerInfo();
    /* التايمر جوه الدائرة نفسها، بدل عدد الدقايق، ومن غير كلمة دقيقة */
    var inner = '<div class="cd-big" data-cd="1" dir="ltr">' + cdText(pi.left / 1000) + '</div>';
    var vid = cardVideo();
    var top = '<div class="hero-top">' +
        '<div>' +
          '<div class="lbl">الصلاة التالية</div>' +
          '<div class="name">' + pi.next.n + '</div>' +
          '<div class="time">' + fmtT(pi.next.h) + '</div>' +
        '</div>' +
        ring(1 - pi.pct, 104, 9, '#F2C96D', 'rgba(255,255,255,.22)', inner) +
      '</div>' +
      '<div class="cd-cap2">متبقٍ على الأذان</div>';
    /* the place gets the whole strip under the clip: one line, the full name */
    /* زرار الصوت نزل من جوه الفيديو لشريط المكان تحت الفيديو: على الشمال،
       في نص ارتفاع الشريط (١٫١٠٫٩٠) */
    var bot = '<div class="hero-bot">' + soundBtn() + '<div class="loc">' + IC.pin + '<span>' + esc(city().n) + '</span></div></div>';
    var head = '<div class="hero has-scene' + (vid ? ' has-vid' : '') + '" data-phase="' + App.scene.phase() + '" data-prayer-hero>';
    var strip = timesStripHTML(pi);
    if (vid) {
      return head + App.scene.html() +
        '<div class="vid-band">' + vid + top + '</div>' + bot + '</div>' + strip;
    }
    return head + App.scene.html() + top + bot + '</div>' + strip;
  }

  function ringArc(ringEl, pct) {
    var arc = ringEl.querySelector('svg circle:last-child');
    if (!arc) return;
    var r = parseFloat(arc.getAttribute('r')), c = 2 * Math.PI * r;
    arc.setAttribute('stroke-dashoffset', (c * (1 - Math.max(0, Math.min(1, pct)))).toFixed(1));
  }

  var cdTimer = null, cdKey = '';
  function stopCountdown() {
    if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
    if (window.App && App.cardSound) App.cardSound.pause();
  }
  function cdTick() {
    var heroes = document.querySelectorAll('[data-prayer-hero]');
    if (!heroes.length) { stopCountdown(); return; }
    var pi = prayerInfo();
    var key = pi.next.k + '|' + pi.next.at.getTime();
    /* the prayer came in: the card hands over to the next one by itself */
    if (key !== cdKey) { cdKey = key; render(); return; }
    /* the sky turns over on its own the moment the period changes */
    var ph = App.scene.phase(), hs = document.querySelectorAll('[data-prayer-hero].has-scene');
    for (var q = 0; q < hs.length; q++) {
      if (hs[q].getAttribute('data-phase') !== ph) {
        var old = hs[q].querySelector('.sc');
        if (old) { old.outerHTML = App.scene.html(ph); }
        hs[q].setAttribute('data-phase', ph);
        /* the new period's clip takes over, keeping the sound as it is */
        var vs = (window.CARD_VIDEO && window.CARD_VIDEO[App.scene.win()]) || '';
        if (vs) {
          var host = hs[q].querySelector('[data-cardhost]');
          if (host) host.setAttribute('data-src', vs);
          setCardSrc(vs);
          if (cardEl) {
            cardEl.muted = !App.cardSound.on;
            try { cardEl.volume = App.cardSound.on ? 1 : 0; } catch (e) {}
            try { var pr2 = cardEl.play(); if (pr2 && pr2.catch) pr2.catch(function () {}); } catch (e) {}
          }
          if (hs[q] === document.querySelector('.screen.on .hero')) startClipLoop();
        }
      }
    }
    App.cardSound.paint();
    App.cardSound.attach();
    enforceSingle();
    registrySync();
    var txt = cdText(pi.left / 1000);
    var minsTxt = arNum(String(Math.max(0, Math.ceil(pi.left / 60000))));
    for (var i = 0; i < heroes.length; i++) {
      var hero = heroes[i], d = hero.querySelector('[data-cd]');
      if (d && d.textContent !== txt) d.textContent = txt;
      var m = hero.querySelector('[data-cd-min]');
      if (m && m.textContent !== minsTxt) m.textContent = minsTxt;
      var rg = hero.querySelector('.ring');
      if (rg) ringArc(rg, 1 - pi.pct);
    }
  }
  /* ---------- every clip ever put on the page ----------
     A re-render swaps the card's markup, and a clip element that leaves the
     document can go on playing: that is the sound that would not stop and the
     second voice that made it muddy. The registry remembers the clips of the
     last render and stops any that are no longer on the page. */
  var clipRegistry = [];
  function stopClip(v) {
    if (!v) return;
    v.__dead = 1;
    try { v.pause(); } catch (e) {}
    v.muted = true;
    try { v.volume = 0; } catch (e) {}
    try { v.removeAttribute('src'); v.load(); } catch (e) {}
  }
  function registrySync() {
    var now = Array.prototype.slice.call(document.querySelectorAll('[data-cardvid]'));
    for (var i = 0; i < clipRegistry.length; i++) {
      if (now.indexOf(clipRegistry[i]) < 0 && !clipRegistry[i].__keep) stopClip(clipRegistry[i]);
    }
    clipRegistry = now;
    return now;
  }
  App.registrySync = registrySync;

  /* ---------- the clip's sound: one element, one switch ----------
     No Web Audio here on purpose: routing a clip through a graph is what made
     the sound doubled and distorted on the phone. Exactly one clip may be
     unmuted, the spare is muted and at volume 0, and the switch only ever
     touches the element itself. */
  function applySound() {
    var vs = registrySync();
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      var active = v.hasAttribute('data-active');
      var want = (cardSound.on && active);
      v.muted = !want;
      try { v.volume = want ? 1 : 0; } catch (e) {}
    }
  }
  App.applySound = applySound;

  /* ---------- one switch for every sound in the app ----------
     Khaled: «الزرار لازم يوقف كل صوت». Off silences and pauses every media
     element in the document - the card's clips, the spare clip, the recitation
     player's <audio> elements and the dua - and tells the native side, which
     repeats the command in every live WebView. On only brings the card's own
     clip back. */
  function mediaMute(allowSound, fromNative) {
    var keep = !!allowSound;
    applySound();
    var vs = document.querySelectorAll('video, audio');
    for (var i = 0; i < vs.length; i++) {
      var m = vs[i];
      var isCard = m.hasAttribute && m.hasAttribute('data-cardvid');
      var active = isCard && m.hasAttribute('data-active');
      m.muted = !keep || (isCard && !active);
      try { m.volume = (keep && (!isCard || active)) ? 1 : 0; } catch (e) {}
      if (!keep) { try { m.pause(); } catch (e) {} }
    }
    /* the native side repeats this command in every live WebView; when the
       command came from there it must not be sent back (that would loop) */
    if (!fromNative) {
      var N = window.Android || null;
      if (N && N.cardSound) { try { N.cardSound(keep); } catch (e) {} }
    }
  }
  window.applyAppMute = function (on) { mediaMute(on, true); };
  App.mediaMute = mediaMute;

  /* ---------- the frames, drawn on a canvas ---------- */
  var drawOn = false;
  function drawFrame() {
    if (!drawOn) return;
    var band = document.querySelector('.screen.on .vid-band');
    if (band) {
      var cv = band.querySelector('[data-cardcanvas]');
      var act = band.querySelector('[data-cardvid]');
      if (cv && act && act.readyState >= 2) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.round(cv.clientWidth * dpr) || 1;
        var h = Math.round(cv.clientHeight * dpr) || 1;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        var c2 = cv.getContext('2d');
        try { c2.drawImage(act, 0, 0, cv.width, cv.height); } catch (e) {}
      }
    }
    var req = window.requestAnimationFrame;
    if (req) req(drawFrame); else setTimeout(drawFrame, 33);
  }
  function startDrawing() {
    if (drawOn) return;
    drawOn = true;
    drawFrame();
  }
  App.startDrawing = startDrawing;

  /* ---------- the single clip: no A/B pair, no seek at the end ---------- */
  var clipPair = { a: null, b: null, active: 'a', timer: null };
  window.__clipEvents = [];
  function stopClipLoop() {
    if (clipPair.timer) { clearInterval(clipPair.timer); clipPair.timer = null; }
    clipPair.a = null; clipPair.b = null;
  }
  function setActive(el) {
    var vs = document.querySelectorAll('[data-cardvid]');
    for (var i = 0; i < vs.length; i++) vs[i].removeAttribute('data-active');
    if (el) el.setAttribute('data-active', '1');
  }

  function startClipLoop() {
    stopClipLoop();
    attachCardEl();
    setActive(cardEl);
    if (cardEl) {
      cardEl.loop = true;
      cardEl.muted = !cardSound.on;
      try { cardEl.volume = cardSound.on ? 1 : 0; } catch (e) {}
      if (cardEl.paused) { try { var pr = cardEl.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
    }
    startDrawing();
    applySound();
  }

  /* the rule the card lives by, checked four times a second: one clip runs, at
     most one is audible, and nothing that is not showing can make a sound */
  function enforceSingle() {
    var vs = registrySync();
    var playing = 0, audible = 0, i, v;
    for (i = 0; i < vs.length; i++) {
      v = vs[i];
      if (!v.paused) playing++;
      if (!v.paused && !v.muted && v.volume > 0) audible++;
    }
    for (i = 0; i < vs.length; i++) {
      v = vs[i];
      if (!v.hasAttribute('data-active')) {
        if (!v.paused) { try { v.pause(); } catch (e) {} }
        v.muted = true; try { v.volume = 0; } catch (e) {}
        continue;
      }
      if (!cardSound.on) { v.muted = true; try { v.volume = 0; } catch (e) {} }
      else { v.muted = false; try { v.volume = 1; } catch (e) {} }
    }
    window.__clipAudit = { playing: playing, audible: audible };
    applySound();
  }
  App.enforceSingle = enforceSingle;

  App.startClipLoop = startClipLoop;
  App.clipPair = clipPair;

  /* the place line gets the whole strip and never wraps: if the name is long
     the text tightens a little until it fits on one line */
  function fitLoc() {
    var els = document.querySelectorAll('.hero.has-vid .loc span');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      el.style.fontSize = '';
      var size = 11.5;
      while (size > 8.5 && el.scrollWidth > el.clientWidth + 1) {
        size -= 0.5;
        el.style.fontSize = size + 'px';
      }
    }
  }
  App.fitLoc = fitLoc;

  function startCountdown() {
    stopCountdown();
    if (!document.querySelector('[data-prayer-hero]')) return;
    var pi = prayerInfo();
    cdKey = pi.next.k + '|' + pi.next.at.getTime();
    cdTimer = setInterval(cdTick, 1000);
  }

  function fmtT(h) {
    var mins = Math.round(h * 60) % 1440;
    var hh = Math.floor(mins / 60), mm = mins % 60;
    if (state.settings.h24) return arDigits(pad(hh) + ':' + pad(mm));
    var ap = isRtl() ? (hh < 12 ? 'ص' : 'م') : (hh < 12 ? 'AM' : 'PM');
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return arDigits(h12 + ':' + pad(mm)) + ' ' + ap;
  }

  function fmtClock(str) {
    if (!str || str === '—') return '';
    var m = String(str).match(/^(\d{1,2}):(\d{2})/);
    if (!m) return str;
    var hh = +m[1], mm = m[2];
    if (state.settings.h24) return arDigits(pad(hh) + ':' + mm);
    var ap = isRtl() ? (hh < 12 ? 'ص' : 'م') : (hh < 12 ? 'AM' : 'PM');
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return arDigits(h12 + ':' + mm) + ' ' + ap;
  }

  function qiblaDeg() {
    var c = city();
    var kLat = 21.4225, kLng = 39.8262;
    var p1 = c.lat * Math.PI / 180, p2 = kLat * Math.PI / 180;
    var dl = (kLng - c.lng) * Math.PI / 180;
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    var b = Math.atan2(y, x) * 180 / Math.PI;
    return (b + 360) % 360;
  }

  /* ---------- icons ---------- */
  function svg(p, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '>' + p + '</svg>';
  }
  var IC = {
    dl: svg('<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>'),
    trash: svg('<path d="M4 7h16"/><path d="M9 7V4.8h6V7"/><path d="M6.5 7l1 13h9l1-13"/>'),
    play: svg('<path d="M8 5.5v13l11-6.5z"/>'),
    prev: svg('<path d="M19 5.5v13"/><path d="M5 6.5v11L14.5 12z"/>'),
    next: svg('<path d="M5 5.5v13"/><path d="M19 6.5v11L9.5 12z"/>'),
    pause: svg('<rect x="7" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.2"/>'),
    home: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'),
    check: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m8 12.2 2.6 2.6L16 9.6"/>'),
    book: svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 18.5h15"/>'),
    target: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h10"/>'),
    moon: svg('<path d="M20 14.5A8.5 8.5 0 1 1 10 3.2a7 7 0 0 0 10 11.3z"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>'),
    bell: svg('<path d="M6 9a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9z"/><path d="M10 18a2 2 0 0 0 4 0"/>'),
    pin: svg('<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>'),
    beads: svg('<circle cx="12" cy="6" r="2.2"/><circle cx="18" cy="10" r="2.2"/><circle cx="18" cy="16" r="2.2"/><circle cx="12" cy="19" r="2.2"/><circle cx="6" cy="16" r="2.2"/><circle cx="6" cy="10" r="2.2"/>'),
    chev: svg('<path d="m14 6-6 6 6 6"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.6H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.7 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 17 4.7l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    wallet: svg('<rect x="3" y="6" width="18" height="13" rx="4"/><path d="M16 12.5h3"/><path d="M3 9h18"/>'),
    note: svg('<path d="M5 3h9l5 5v13H5z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 17h5"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>'),
    kaaba: svg('<rect x="5" y="6" width="14" height="14" rx="2"/><path d="M5 10h14"/><path d="M9 6v4"/>'),
    star: svg('<path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8z"/>'),
    flame: svg('<path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 1.5 3S13 8 12 3z"/>'),
    back: svg('<path d="m9 6 6 6-6 6"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    play: svg('<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>'),
    pause: svg('<path d="M9 5v14M15 5v14" stroke-width="3"/>'),
    grid: svg('<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>'),
    gridFill: svg('<rect x="0" y="0" width="10.5" height="10.5" rx="2.1" fill="currentColor" stroke="none"/>'+'<rect x="13.5" y="0" width="10.5" height="10.5" rx="2.1" fill="currentColor" stroke="none"/>'+'<rect x="0" y="13.5" width="10.5" height="10.5" rx="2.1" fill="currentColor" stroke="none"/>'+'<rect x="13.5" y="13.5" width="10.5" height="10.5" rx="2.1" fill="currentColor" stroke="none"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    share: svg('<path d="M12 16V4"/><path d="m8 8 4-4 4 4"/><path d="M5 14v5h14v-5"/>'),
    bookmark: svg('<path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-4.2L6 21V4.5a1 1 0 0 1 1-1z"/>'),
    hp: svg('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13.5" width="4.5" height="6.5" rx="2"/><rect x="17" y="13.5" width="4.5" height="6.5" rx="2"/>'),
    books: svg('<path d="M3.6 6.6h3.3v12.8H3.6z"/><path d="M9.4 4.6h3.3v14.8H9.4z"/><path d="M15.2 6.6h3.3v12.8h-3.3z"/><path d="M3.6 19.4h15"/>'),
    hands: svg('<path d="M5.6 20.4v-6a2.5 2.5 0 0 1 5 0v6"/><path d="M13.4 20.4v-6a2.5 2.5 0 0 1 5 0v6"/><path d="M5.6 20.4h13.8"/><path d="M6.9 14.2V8.4M8.1 14V7.2M9.3 14.2V8.4"/><path d="M14.7 14.2V8.4M15.9 14V7.2M17.1 14.2V8.4"/>'),
    brain: svg('<path d="M12 5v14"/><path d="M12 5.2a2.6 2.6 0 0 0-4.6 1.3 2.7 2.7 0 0 0-1.1 4.6 2.6 2.6 0 0 0 1.5 4.3 2.5 2.5 0 0 0 4.2 1.4"/><path d="M12 5.2a2.6 2.6 0 0 1 4.6 1.3 2.7 2.7 0 0 1 1.1 4.6 2.6 2.6 0 0 1-1.5 4.3 2.5 2.5 0 0 1-4.2 1.4"/>'),
    docGear: svg('<path d="M6.5 3.5h6.2l3.8 3.8V12"/><path d="M12.7 3.5v3.8h3.8"/><circle cx="16.4" cy="16.6" r="2"/><path d="M16.4 13.4v1.2M16.4 18.6v1.2M13.2 16.6h1.2M18.4 16.6h1.2"/>'),
    spark: svg('<path d="M11 4.5l1.6 3.9 3.9 1.6-3.9 1.6L11 15.5l-1.6-3.9L5.5 10l3.9-1.6z"/><path d="M17.8 14.6l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/>'),
    loop: svg('<path d="M4.6 11.4a4 4 0 0 1 4-4h8.6"/><path d="m14.6 4.9 2.6 2.5-2.6 2.5"/><path d="M19.4 12.6a4 4 0 0 1-4 4H6.8"/><path d="m9.4 19.1-2.6-2.5 2.6-2.5"/>'),
    chevUp: svg('<path d="m6 15 6-6 6 6"/>'),
    /* ---------- مجموعة أيقونات الصفحة الرئيسية (١٩ ديسمبر ٢٠٢٦) ----------
       كل أيقونة على شبكة ٢٤ بنفس سماكة ١.٩ وحواف مستديرة، ومأخوذة من أشهر
       تطبيق في بابها: Todoist للمهام، Muslim Pro للمواقيت والسبحة، Quran.com
       للمصحف والعلامة، Way of Life للأهداف، Streaks للعادات، Duolingo للغة،
       Apple Notes للمفكرة، Trello للوحة، Kindle للمكتبة، Wallet للمصروفات،
       Day One لدفتر اليوميات. */
    icTasks: svg('<path d="m3.6 7.2 1.9 1.9 3.4-3.4"/><path d="M11.6 7.4h9"/><path d="M5.5 12.9h15.1"/><path d="M5.5 18.1h9.6"/>'),
    icPrayer: svg('<path d="M6 20.4v-9a6 6 0 0 1 12 0v9"/><path d="M2.8 20.4h18.4"/><path d="M9.6 20.4v-3.1a2.4 2.4 0 0 1 4.8 0v3.1"/><path d="M3.2 20.4v-5.8M20.8 20.4v-5.8"/>'),
    icAdhkar: svg('<circle cx="12" cy="4.9" r="1.7"/><circle cx="17.6" cy="8.1" r="1.7"/><circle cx="17.6" cy="14.3" r="1.7"/><circle cx="12" cy="17.6" r="1.7"/><circle cx="6.4" cy="14.3" r="1.7"/><circle cx="6.4" cy="8.1" r="1.7"/><path d="M12 19.3v2.2"/>'),
    icMushaf: svg('<path d="M12 7.4C10.2 5.6 7.6 5.1 3.8 5.4v12.9c3.8-.3 6.4.2 8.2 2 1.8-1.8 4.4-2.3 8.2-2V5.4c-3.8-.3-6.4.2-8.2 2z"/><path d="M12 7.4v12.9"/>'),
    icGoals: svg('<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="3.6"/><circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none"/>'),
    icHabits: svg('<path d="M12 3.2c.4 3 2.2 4.4 3.9 6.2a7.6 7.6 0 0 1 2.2 5.4A6.1 6.1 0 0 1 12 20.8a6.1 6.1 0 0 1-6.1-6c0-2.4 1.3-4.1 2.6-5.4 0 1.6.8 2.7 1.6 2.7 1.1 0 1.4-1.6 1.9-3.4.2-1 .1-2.3 0-5.5z"/>'),
    icEnglish: svg('<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8"/><path d="M12 3.6c2.3 2.3 3.5 5.1 3.5 8.4s-1.2 6.1-3.5 8.4c-2.3-2.3-3.5-5.1-3.5-8.4S9.7 5.9 12 3.6z"/>'),
    icNotes: svg('<path d="m6.2 17.8.9-3.6 8.3-8.3a1.9 1.9 0 0 1 2.7 2.7l-8.3 8.3z"/><path d="m14.6 6.7 2.7 2.7"/><path d="M4 20.4h16"/>'),
    icBoard: svg('<rect x="3.2" y="4.2" width="5.2" height="15.6" rx="1.8"/><rect x="9.4" y="4.2" width="5.2" height="10.4" rx="1.8"/><rect x="15.6" y="4.2" width="5.2" height="13" rx="1.8"/>'),
    icWird: svg('<path d="M4.8 5.4A2.2 2.2 0 0 1 7 3.2h11.8v17.6H7a2.2 2.2 0 0 0-2.2 2.2z"/><path d="M4.8 20.8h14"/><path d="M13.2 3.2v6.4l2.1-1.6 2.1 1.6V3.2"/>'),
    icSeerah: svg('<rect x="4.6" y="3.8" width="14.8" height="16.4" rx="3.2"/><path d="M8.4 8.6h7.2M8.4 12.2h7.2M8.4 15.8h4.2"/>'),
    icLibrary: svg('<rect x="3.4" y="4.2" width="17.2" height="4.6" rx="1.5"/><rect x="3.4" y="10.1" width="17.2" height="4.6" rx="1.5"/><rect x="5.2" y="16" width="13.6" height="4.2" rx="1.5"/>'),
    icExpenses: svg('<rect x="3.2" y="6.4" width="17.6" height="13.4" rx="3.8"/><path d="M3.2 10.6h17.6"/><circle cx="16.4" cy="15.6" r="1.5" fill="currentColor" stroke="none"/>'),
    /* دفتر اليوميات = يوم واحد (تقويم بنقطة)، مش تقويم مواقيت ولا دفتر مذكرات */
    icJournal: svg('<rect x="4" y="5.8" width="16" height="14.2" rx="3.2"/><path d="M8.2 3.4v3.8M15.8 3.4v3.8"/><path d="M4 10.4h16"/><circle cx="12" cy="15.4" r="2.4" fill="currentColor" stroke="none"/>'),
    icTasbih: svg('<circle cx="12" cy="11.4" r="7.2"/><circle cx="19.2" cy="11.4" r="1.35" fill="currentColor" stroke="none"/><circle cx="17.09" cy="16.49" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="18.6" r="1.35" fill="currentColor" stroke="none"/><circle cx="6.91" cy="16.49" r="1.35" fill="currentColor" stroke="none"/><circle cx="4.8" cy="11.4" r="1.35" fill="currentColor" stroke="none"/><circle cx="6.91" cy="6.31" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="4.2" r="1.35" fill="currentColor" stroke="none"/><circle cx="17.09" cy="6.31" r="1.35" fill="currentColor" stroke="none"/><path d="M12 19.9v1.1"/><path d="M10.4 22.6 12 20.9l1.6 1.7"/>'),
    markOn: svg('<path d="M7 3.6h10a1 1 0 0 1 1 1v16.2l-6-4.4-6 4.4V4.6a1 1 0 0 1 1-1z" fill="currentColor"/>')
  };

  /* ---------- ui helpers ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* زر بيشتغل مرة واحدة: بيتقفل لحد ما العملية تخلص، وبيرجع يتفتح
     سواء نجحت أو فشلت (عشان ما يفضلش مقفول لو حصل استثناء) */
  function busyRun(btn, fn) {
    var el = typeof btn === 'string' ? document.getElementById(btn) : btn;
    if (el && el.dataset && el.dataset.busy === '1') return;
    if (el && el.dataset) { el.dataset.busy = '1'; el.disabled = true; el.style.opacity = '.6'; }
    var done = function () {
      if (el && el.dataset) { el.dataset.busy = '0'; el.disabled = false; el.style.opacity = ''; }
    };
    try {
      var r = fn && fn();
      if (r && r.then) r.then(done, done); else done();
    } catch (e) { done(); throw e; }
  }
  App.busyRun = busyRun;

  /* رسالة خطأ بتقول السبب: إذن، شبكة، تخزين، ملف غلط، أو إلغاء المستخدم */
  function errText(kind) {
    var m = {
      perm: 'محتاج إذن من المتصفح الأول — افتح إعدادات الموقع واسمح بالوصول',
      net: 'مفيش اتصال بالإنترنت — جرّب لما الشبكة ترجع',
      storage: 'مساحة التخزين على جهازك مليانة — امسح شوية بيانات وجرّب تاني',
      file: 'الملف مش صالح — تأكد إنه نسخة من رفيق',
      cancel: 'اتلغت العملية',
      unknown: 'حصل خطأ غير متوقع — جرّب تاني'
    };
    return m[kind] || m.unknown;
  }
  /* التشخيص مابيسجّلش محتوى المستخدم: أرقام ومعرّفات تقنية بس، وأي نص
     أطول من ١٤٠ حرف أو فيه سطور بيتقص — عشان الملاحظات والتسجيلات
     ما تتسربش لسجل الأخطاء */
  App.diag = function (kind, msg) {
    try {
      var m = String(msg == null ? '' : msg).replace(/\s+/g, ' ').trim().slice(0, 140);
      if (window.Android && window.Android.diagNote) window.Android.diagNote(String(kind || 'app'), m);
      return m;
    } catch (e) { return ''; }
  };
  App.errText = errText;
  App.errToast = function (kind) { toast(errText(kind)); };

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 1900);
  }

  var sheetOpen = false, sheetAt = 0;
  var sheetReturn = null;
  /* ---------- أفعال مفوّضة ----------
     بدل onclick مضمّن في كل زر، الزر بيحمل data-act و data-arg، ومستمع واحد
     على مستوى الصفحة بينفّذ الفعل من جدول. ده بيمنع تنفيذ نص من HTML
     ككود، وبيخلي إعادة الرسم ما تفقدش الأفعال. */
  var ACTIONS = {};
  App.action = function (name, fn) { ACTIONS[name] = fn; };
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var name = el.getAttribute('data-act');
    var fn = ACTIONS[name];
    /* خلفية الشيت عليها data-act، فكانت بتاخد كل ضغطة جواها وتمنعها
       بـpreventDefault — ومنع السلوك الافتراضي كان بيمنع <summary> يفتح،
       فقائمة القارئ وأقسام التفسير جوه شيت الآية ما كانوش بيفتحوا خالص.
       الضغط على الخلفية نفسها بس هو اللي بيخصها. */
    if (name === 'backdrop' && e.target !== el) return;
    e.preventDefault();
    /* الحالة الشكلية بتتغيّر في نفس اللحظة اللي الزرار بيتداس فيه، مش بعد
       إعادة رسم الصفحة. أي إعداد بيغيّر شكله (segmented / سويتش / شريحة)
       بيلاقي الزرار متعلّم عليه فورًا. */
    try { markControl(el); } catch (err) { appErr('mark', err); }
    if (fn) { try { fn(el.getAttribute('data-arg'), el, e); } catch (err) { appErr(name, err); } return; }
    /* فعل عام: data-act="اسم الدالة في App" و data-arg="[وسائط JSON]"
       و"@el" معناها الزر نفسه (بدل this) */
    /* بعض الأزرار بتكتب الاسم كامل «App.setMushafSize» بدل «setMushafSize».
       كانت بتدور على App["App.setMushafSize"] فماتلاقيهاش والفعل ما بيتنفذش
       خالص — وده سبب إن حجم خط المصحف ما كانش بيتغيّر غير بعد الخروج والدخول. */
    var target = App[name];
    if (typeof target !== 'function' && name.indexOf('App.') === 0) target = App[name.slice(4)];
    if (typeof target !== 'function') return;
    var args = [];
    try { args = JSON.parse(el.getAttribute('data-arg') || '[]'); } catch (err) { return; }
    if (!Array.isArray(args)) args = [args];
    for (var i = 0; i < args.length; i++) if (args[i] === '@el') args[i] = el;
    try { target.apply(App, args); } catch (err) { appErr(name, err); }
  });

  /* أخطاء الأفعال كانت بتتبلع في صمت (try/catch فاضي)، فزرار بيفشل كان
     بيبان كأنه مش متجاوب ومفيش أي أثر نقدر نلاحقه. بنسجّل الخطأ وبنعدّه،
     والعدد بيظهر في الإعدادات. */
  var appErrCount = 0, appErrLast = '';
  function appErr(where, err) {
    appErrCount++;
    appErrLast = String(where || '') + ': ' + (err && err.message ? err.message : String(err || ''));
    try { console.error('[action]', where, err); } catch (e) {}
  }
  App.errorInfo = function () { return { count: appErrCount, last: appErrLast }; };
  App.errorClear = function () { appErrCount = 0; appErrLast = ''; };

  /* تعليم الزرار المتداس عليه على طول: الـsegmented اختيار واحد فبيشيل
     التعليم من إخوته، والسويتش بيكلّب، والباقي بيتعلّم/يتشال منه هو بس */
  function markControl(el) {
    var cls = el.classList;
    if (!cls) return;
    var seg = el.parentElement && el.parentElement.classList && el.parentElement.classList.contains('seg') ? el.parentElement : null;
    if (seg) {
      var kids = seg.children;
      for (var i = 0; i < kids.length; i++) kids[i].classList.remove('on');
      cls.add('on');
      return;
    }
    if (cls.contains('switch')) { cls.toggle('on'); return; }
    if (cls.contains('chip') || cls.contains('opt') || cls.contains('tfchip') || cls.contains('tsb')) {
      cls.toggle('on');
    }
  }

  /* أفعال مركّبة كانت مكتوبة كسلسلة أوامر جوه onclick */
  App.action('closeOpenPage', function (arg) { App.closeSheet(); App.openPage(+arg); });
  App.action('closeMushafTab', function (arg) { App.closeSheet(); App.mushafTab(String(arg)); });
  App.action('shareText', function (arg) { App.shareCard({ text: String(arg) }); });
  App.action('shareAyahCard', function (arg) {
    var a2 = JSON.parse(arg || '[]');
    App.shareCard({ text: String(a2[0] || ''), sub: String(a2[1] || '') });
  });
  App.action('shareNodeText', function (arg) {
    var el = document.querySelector(String(arg));
    App.shareCard({ text: el ? el.textContent : '' });
  });
  App.action('setValue', function (arg) {
    var p2 = String(arg || '').split('|');
    var el = document.getElementById(p2[0]);
    if (el) el.value = p2.slice(1).join('|');
  });
  App.action('cardSoundTap', function () { try { cardSound.tap(); } catch (e) {} });
  /* خلفية النافذة: بس لو الضغط على الخلفية نفسها مش على المحتوى */
  App.action('backdrop', function (arg, el, ev) { if (ev && ev.target === el) backdropClose(); });
  App.action('mushafChromeTap', function (arg, el) {
    if (el && el._pressed) { el._pressed = false; try { App.mushafChrome(); } catch (e) {} }
  });

  var sheetBuilder = null;      /* الدالة اللي بتبني الشيت المفتوح، عشان نقدر نعيد رسمه */
  function openSheet(html, builder) {
    sheetBuilder = typeof builder === 'function' ? builder : null;
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = html;
    document.getElementById('sheetWrap').classList.add('on');
    sheetOpen = true;
    sheetAt = Date.now();
    /* التركيز ينتقل جوه النافذة، وما يخرجش منها بـTab، ويرجع للي فتحها */
    try {
      sheetReturn = document.activeElement;
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      /* التركيز على الشيت نفسه مش على أول زرار: كان بيدي إطار تركيز على
         خيار مش مختار، فيبان كأنه هو المختار (بلاغ خالد) */
      sheet.setAttribute('tabindex', '-1');
      sheet.focus();
    } catch (e) {}
  }
  /* Tab جوه النافذة بس، وEscape يقفلها */
  document.addEventListener('keydown', function (e) {
    if (!sheetOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    var sheet = document.getElementById('sheet');
    if (!sheet) return;
    var items = sheet.querySelectorAll('button:not([disabled]),input:not([disabled]),select,textarea,a[href],[tabindex]:not([tabindex="-1"])');
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  /* The tap that opens a sheet still produces its click afterwards, and by
     then the sheet covers the point that was pressed: a verse held low on the
     page opened the sheet and the same gesture's click landed on the backdrop
     and closed it again. A dismissal in the first moments after opening is
     that click, not a second tap. */
  function backdropClose() {
    if (Date.now() - sheetAt < 450) return;
    closeSheet();
  }
  /* إعادة رسم الشيت المفتوح بنفس الدالة اللي فتحته، ومكان التمرير بيفضل زي ما هو.
     الإعدادات اللي بتتغير جوه شيت كانت بتتنفذ من غير ما الشيت يعيد رسم نفسه،
     فالعنصر كان بيفضل شكله قديم لحد ما تقفل الشيت وتفتحه تاني. */
  function refreshSheet() {
    if (!sheetOpen || !sheetBuilder) return false;
    var sheet = document.getElementById('sheet');
    var y = sheet ? sheet.scrollTop : 0;
    var active = document.activeElement;
    var typing = !!(active && sheet && sheet.contains(active) &&
      /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
    if (typing) return false;          /* مش بنقطع الكتابة تحت إيد المستخدم */
    try { sheetBuilder(); } catch (e) { return false; }
    var s2 = document.getElementById('sheet');
    if (s2) s2.scrollTop = y;
    return true;
  }

  function closeSheet() {
    document.getElementById('sheetWrap').classList.remove('on');
    sheetOpen = false;
    sheetBuilder = null;
    try { if (sheetReturn && sheetReturn.focus) sheetReturn.focus(); } catch (e) {}
    sheetReturn = null;
  }

  var current = 'home';
  /* the reading screen is the one place that takes the whole screen: the system's
     navigation bar goes away there and comes back on every other screen */
  /* the strip the system's own bar takes at the top of the window: the reading
     screen hides that bar, so the page keeps its paper behind the strip and
     starts its content below it (clear of the camera cutout) */
  function measureInsets() {
    var n = window.Android;
    if (!n || !n.insetTop) return;
    try {
      var h = n.insetTop();
      document.documentElement.style.setProperty('--sb-h', (h > 0 ? h : 0).toFixed(1) + 'px');
    } catch (e) { }
  }
  function fullscreenFor(name) {
    var n = window.Android;
    if (!n || !n.immersive) return;
    try { n.immersive(name === 'mushaf'); } catch (e) { }
    if (name === 'mushaf') measureInsets();
  }
  /* ---------- تحميل البيانات الثقيلة عند الحاجة ----------
     ملفات القرآن والتصفح والتفسير وأسباب النزول كبيرة، وما حدش محتاجها قبل
     ما يفتح المصحف. بتتحمّل مرة واحدة بالترتيب، والطلب الجاي بيستنى نفس الوعد. */
  var DATA_FILES = {
    quran: ['data/quran.js'],
    mushaf: ['data/quran.js', 'data/pages2.js', 'data/mukhtasar.js', 'data/asbab.js']
  };
  var DATA_LOADING = {};
  /* منقّي نص المستخدم: أي HTML جاي من الكتابة أو الاستيراد بيعدّي من هنا
     قبل الحفظ وقبل العرض. بيشيل السكربتات والإطارات وخصائص on* وjavascript: */
  /* قائمة سماح: الوسوم والخصائص المسموحة بس، والباقي بيتشال.
     التعبيرات النمطية القديمة كانت بتعدّي <svg/onload=> و<img/src=x/onerror=>
     و<a href="java&#x73;cript:"> — فبقى التحليل بالـDOMParser وشجرة عقد. */
  var CLEAN_TAGS = { B:1, STRONG:1, I:1, EM:1, U:1, S:1, BR:1, P:1, DIV:1, SPAN:1, UL:1, OL:1, LI:1,
    BLOCKQUOTE:1, CODE:1, PRE:1, H1:1, H2:1, H3:1, H4:1, H5:1, H6:1, A:1, HR:1, SMALL:1, MARK:1, SUB:1, SUP:1 };
  var CLEAN_DROP = { SCRIPT:1, STYLE:1, IFRAME:1, OBJECT:1, EMBED:1, LINK:1, META:1, FORM:1, INPUT:1,
    BUTTON:1, TEXTAREA:1, SELECT:1, SVG:1, MATH:1, TEMPLATE:1, BASE:1, NOSCRIPT:1, VIDEO:1, AUDIO:1, SOURCE:1 };
  App.clean = function (html) {
    var s = String(html == null ? '' : html);
    if (!s) return '';
    var doc;
    try { doc = new DOMParser().parseFromString('<div id="__r">' + s + '</div>', 'text/html'); }
    catch (e) { return s.replace(/[<>]/g, ''); }
    var root = doc.getElementById('__r');
    if (!root) return '';
    (function walk(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      for (var i = 0; i < kids.length; i++) {
        var n = kids[i];
        if (n.nodeType === 3) continue;                       /* نص عادي */
        if (n.nodeType !== 1) { try { node.removeChild(n); } catch (e) {} continue; }
        var tag = String(n.tagName || '').toUpperCase();
        if (CLEAN_DROP[tag]) { try { node.removeChild(n); } catch (e) {} continue; }
        if (!CLEAN_TAGS[tag]) {                               /* وسم مش مسموح: نشيله ونسيب نصه */
          var frag = doc.createDocumentFragment();
          while (n.firstChild) frag.appendChild(n.firstChild);
          node.replaceChild(frag, n);
          walk(node);
          continue;
        }
        var attrs = Array.prototype.slice.call(n.attributes);
        for (var j = 0; j < attrs.length; j++) {
          var an = String(attrs[j].name || '').toLowerCase(), av = String(attrs[j].value || '');
          if (an === 'href') {
            if (!/^(https?:\/\/|mailto:|tel:|#|\/|\.\.?\/)/i.test(av.trim())) n.removeAttribute(attrs[j].name);
          } else if (an === 'style') {
            if (/url\s*\(|expression|javascript:/i.test(av)) n.removeAttribute('style');
          } else if (an === 'target') {
            if (av !== '_blank') n.removeAttribute('target');
          } else if (an === 'class' || an === 'title' || an === 'dir' || an === 'rel' || an === 'lang') {
            /* مسموح */
          } else {
            n.removeAttribute(attrs[j].name);                 /* on* وsrcdoc وأي حاجة تانية */
          }
        }
        if (tag === 'A' && n.getAttribute('target') === '_blank') n.setAttribute('rel', 'noopener noreferrer');
        walk(n);
      }
    })(root);
    return root.innerHTML;
  };
  App.ensureData = function (which) {
    var files = DATA_FILES[which] || [];
    var ready = files.every(function (f) { return DATA_LOADED[f]; });
    if (ready) return Promise.resolve(true);
    if (DATA_LOADING[which]) return DATA_LOADING[which];
    var chain = Promise.resolve(true);
    files.forEach(function (f) {
      chain = chain.then(function () {
        if (DATA_LOADED[f]) return true;
        return new Promise(function (res) {
          var el = document.createElement('script');
          el.src = f;
          el.onload = function () { DATA_LOADED[f] = true; res(true); };
          el.onerror = function () { res(false); };
          document.head.appendChild(el);
        });
      });
    });
    /* النجاح = كل الملفات اتحمّلت فعلًا، مش آخر واحد بس */
    DATA_LOADING[which] = chain.then(function () {
      var allOk = files.every(function (f) { return !!DATA_LOADED[f]; });
      delete DATA_LOADING[which];
      return allOk;
    });
    return DATA_LOADING[which];
  };
  var DATA_LOADED = {};

  function go(name) {
    /* a recording belongs to its screen: it is closed before the screen goes */
    if (current && current !== name && typeof App.recordingStop === 'function') {
      try { App.recordingStop(); } catch (e) {}
    }
    rememberScroll();
    current = name;
    try { if (App.UIS) App.UIS.screen = name; } catch (e) {}
    var secs = document.querySelectorAll('.screen');
    for (var i = 0; i < secs.length; i++) secs[i].classList.remove('on');
    var el = document.getElementById('s-' + name);
    if (el) el.classList.add('on');
    fullscreenFor(name);
    /* the reading view carries its own icon bar, so the app-wide nav steps out */
    document.body.classList.toggle('in-mushaf', name === 'mushaf');
    /* الخروج من القارئ وهو على صفحة كان بيسيب كلاس in-mushaf-page على الصفحة،
       وده اللي كان بيخفّي الشريط السفلي في كل الشاشات اللي بعدها */
    if (name !== 'mushaf') {
      document.body.classList.remove('in-mushaf-page');
      var appEl0 = document.getElementById('app');
      if (appEl0) appEl0.classList.remove('mchrome-page');
    }
    /* المصحف يفتح على آخر صفحة وقف عندها، مش على الفهرس */
    /* الشرط بيتأكد من بيانات المصحف كلها مش بس القرآن: «آية اليوم» في
       الرئيسية بتحمّل quran.js لوحده، وساعتها كان المصحف بيفتح ناقص. */
    if (name === 'mushaf' && !(window.QURAN && (window.PAGES2 || window.PAGES))) {
      /* أول فتح للمصحف: نطلب بياناته ثم نكمل الرسم */
      var host = document.getElementById('s-mushaf');
      if (host && !host.dataset.loading) {
        host.dataset.loading = '1';
        host.innerHTML = '<div class="hdr"><h1>' + App._.t('المصحف') + '</h1></div>' +
          '<div class="card"><div class="muted">' + App._.t('جارٍ تجهيز المصحف…') + '</div></div>';
        App.ensureData('mushaf').then(function (ok) {
          delete host.dataset.loading;
          if (!ok) { App._.toast(App._.t('مش قادر أحمّل بيانات المصحف — اتأكد من الاتصال')); return; }
          try { App.go('mushaf'); } catch (e) {}
        });
        renderNav();
        return;
      }
    }
    if (name === 'mushaf' && typeof App.mushafOpenLast === 'function') {
      try { App.mushafOpenLast(); } catch (e) {}
    }
    var fabOn = (name === 'tasks' || name === 'goals' || name === 'habits' || name === 'board' || name === 'library' || name === 'expenses');
    document.getElementById('fab').style.display = fabOn ? 'flex' : 'none';
    /* الزرار العايم مبيغطّيش آخر عنصر: الشاشة بتاخد مساحة تحته */
    var scr = document.getElementById('s-' + name);
    if (scr) scr.style.paddingBottom = fabOn ? '84px' : '';
    renderNav();
    try { translateDom(); } catch (e) {}
    if (uiScroll()[name]) restoreScroll(); else window.scrollTo(0, 0);
    /* a toast belongs to the screen that raised it: never let it float over the
       next screen (it sat on top of the ترتيل note when the home hint was still up) */
    var _t = document.getElementById('toast');
    if (_t) { _t.classList.remove('on'); }
    render();
  }

  /* The bottom bar is gone: he reads the app by its icons. Every screen is one
     tap from the home tiles, the avatar opens the settings hub, and the phone's
     back button comes home from anywhere. */
  /* شريط سفلي بأربع خانات: الرئيسية، المصحف، المهام، الإعدادات.
     المصحف يفتح على الصفحة اللي وقف عندها، والإعدادات تفتح الشاشة الجامعة. */
  var NAV_ITEMS = [
    ['home', 'الرئيسية', 'home'],
    ['mushaf', 'المصحف', 'icMushaf'],
    ['adhkar', 'الأذكار', 'icAdhkar'],
    ['more', 'الإعدادات', 'gear']
  ];
  function renderNav() {
    var el = document.getElementById('nav');
    if (!el) return;
    var h = '';
    for (var i = 0; i < NAV_ITEMS.length; i++) {
      var it = NAV_ITEMS[i];
      var on = current === it[0];
      h += '<button class="' + (on ? 'on' : '') + '" data-act="go" data-arg="[&quot;' + it[0] + '&quot;]" aria-label="فتح ' + it[1] + '">' +
        '<span class="nico">' + IC[it[2]] + '</span><span class="nlb">' + it[1] + '</span></button>';
    }
    el.innerHTML = h;
    /* أول تشغيل: الشاشة التعريفية بتاخد الشاشة كلها، والشريط مبيظهرش قبل ما يخلص */
    var app = document.getElementById('app');
    if (current === 'onboard') {
      el.style.display = 'none';
      if (app) app.style.paddingBottom = '0px';
      return;
    }
    el.style.display = 'flex';
    if (app) {
      /* المسافة تحت بتتقاس من ارتفاع الشريط الحقيقي (بما فيه مساحة النظام تحت)
         مش رقم ثابت، فأي شاشة آخر عنصر فيها بيفضل ظاهر فوقه */
      var nh = el.offsetHeight || 0;
      app.style.paddingBottom = (nh ? nh + 18 : 94) + 'px';
    }
  }
  /* الشريط بيتقاس من جديد لما الشاشة تدور أو مساحة النظام تتغير */
  window.addEventListener('resize', function () {
    if (typeof renderNav === 'function') renderNav();
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { if (typeof renderNav === 'function') renderNav(); }, 220);
  });

  function ring(pct, size, stroke, color, track, inner) {
    var r = (size - stroke) / 2, c = 2 * Math.PI * r;
    var off = c * (1 - Math.max(0, Math.min(1, pct)));
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px">' +
      '<svg width="' + size + '" height="' + size + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r +
      '" stroke="' + track + '" stroke-width="' + stroke + '" fill="none"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke="' + color + '" stroke-width="' + stroke +
      '" fill="none" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '</svg><div class="c">' + inner + '</div></div>';
  }

  /* ---------- routing ---------- */
  App.screens = {};
  /* A screen that is no longer on top keeps its last markup, and a clip left in
     it would go on playing its audio under the visible screen. Every render
     stops the clips that do not belong to the screen being shown. */
  function sweepClips() {
    var act = document.querySelector('.screen.on');
    var vs = document.querySelectorAll('video, audio');
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      var isClip = v.hasAttribute('data-cardvid');
      /* العنصر الثابت بتاع الكارت مش بيتوقف وقت إعادة الرسم: بيبقى بره
         الشاشة لحظة صغيرة وهو شغال، وممنوع يتلمس */
      if (v.__keep) continue;
      if (act && act.contains(v)) {
        /* inside the visible screen: any video the eye cannot see must be quiet */
        if (v.tagName === 'VIDEO' && !v.getClientRects().length && !v.paused) {
          try { v.pause(); } catch (e) {}
          v.muted = true; try { v.volume = 0; } catch (e) {}
        }
        continue;
      }
      /* outside the visible screen: the recitation player's audio is left to
         play on (that is a different feature), every hidden clip is stopped */
      if (!isClip) continue;
      v.__dead = 1;
      try { v.pause(); } catch (e) {}
      v.muted = true;
      try { v.volume = 0; } catch (e) {}
      try { v.removeAttribute('src'); v.load(); } catch (e) {}
      if (v.parentNode) v.parentNode.removeChild(v);
    }
  }
  App.sweepClips = sweepClips;

  /* كل زر أيقوني لازم يكون له اسم مقروء: بناخده من aria-label الموجود،
     أو من عنوان الأيقونة، أو من دالة الضغط، وإلا بنسميه «زر» بدل ما يفضل بلا اسم */
  var A11Y_MAP = {
    'App.go(\'home\')': 'الرئيسية', 'App.go(\'more\')': 'الإعدادات',
    'App.mushafStop()': 'إيقاف التلاوة', 'App.mushafPrev()': 'الآية السابقة',
    'App.mushafNext()': 'الآية التالية', 'App.mushafToggle()': 'تشغيل أو إيقاف',
    'App.closeSheet()': 'إغلاق', 'App.back()': 'رجوع'
  };
  function a11yPass() {
    var btns = document.querySelectorAll('button:not([aria-label])');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var txt = (b.textContent || '').replace(/\s+/g, '');
      if (txt) continue;                       /* عنده نص ظاهر، مش محتاج */
      var oc = b.getAttribute('onclick') || '';
      var label = A11Y_MAP[oc] || b.getAttribute('title') || '';
      if (!label) {
        if (/pb-btn|pb-play/.test(b.className)) label = 'أداة تلاوة';
        else if (/round-btn/.test(b.className)) label = 'إجراء';
        else if (/mini-ic/.test(b.className)) label = 'إجراء سريع';
        else if (/pcheck/.test(b.className)) label = 'تسجيل الصلاة';
      }
      if (label) b.setAttribute('aria-label', label);
    }
  }
  App.a11yPass = a11yPass;

  /* مكان التمرير لكل شاشة: الرجوع من شاشة لشاشة ما يرميش المستخدم فوق */
  /* مكان التمرير جزء من حالة الواجهة المؤقتة (App.UIS) مش من بيانات المستخدم */
  function uiScroll() {
    if (!App.UIS) App.UIS = { scroll: {} };
    if (!App.UIS.scroll) App.UIS.scroll = {};
    return App.UIS.scroll;
  }
  function rememberScroll() {
    try { uiScroll()[current] = window.scrollY || 0; } catch (e) {}
  }
  function restoreScroll() {
    var y = uiScroll()[current] || 0;
    try { window.scrollTo(0, y); } catch (e) {}
  }

  /* أقسام محتاجة نت بشكل صريح: بنقولها للمستخدم بدل ما الشاشة تبان بايظة */
  var NET_NEEDS = {
    mushaf: 'خط الصفحة الجديدة محتاج إنترنت أول مرة — الصفحات اللي قريتها قبل كده مفتوحة',
    seerah: 'فصول السيرة اللي ما اتقرتش قبل كده محتاجة إنترنت أول مرة',
    quran: 'ورد القرآن بيتحسب من غير نت، بس نص جديد محتاج تحميل'
  };
  function netNote() {
    if (navigator.onLine !== false) return '';
    var msg = NET_NEEDS[current];
    if (!msg) return '';
    /* لو المصحف كله متخزّن (٦٠٤ خط في atr-qcf-fonts-v1) مفيش حاجة «محتاجة إنترنت»،
       وكانت الرسالة بتظهر غلط فوق صفحات بتترسم أصلًا من الكاش */
    if (current === 'mushaf') {
      try {
        var qcfDone = JSON.parse(localStorage.getItem('atr.qcf.done') || '[]');
        if (qcfDone && qcfDone.length >= 604) return '';
      } catch (e) {}
    }
    return '<div class="card" style="background:var(--gold-tint);border:1px solid #EADFC4">' +
      '<div style="font-size:12.5px;font-weight:700;color:#6B5312">أوفلاين · ' + msg + '</div></div>';
  }
  App.netNote = netNote;

  function render() {
    if (STORE_MEM) storeWarn();
    var f = App.screens[current];
    registrySync();
    /* العنصر الثابت بيتشال من الشجرة قبل إعادة بناء الشاشة وبيرجع بعدها،
       فمفيش عنصر جديد ومفيش رجوع لأول الكليب */
    park();
    if (f) f();
    registrySync();
    sweepClips();
    /* العدّاد بيتظبط الأول: startCountdown بينادي stopCountdown اللي بيوقف
       صوت الكارت — فلو نادى بعد تشغيل الكليب كان بيعمل وقفة قصيرة كل رسم */
    startCountdown();
    attachCardEl();
    registrySync();
    startClipLoop();
    cardSound.attach();
    fitLoc();
    try { translateDom(); } catch (e) { window.__trErr = String(e && e.stack || e); }
    try {
      var host = document.getElementById('s-' + current);
      if (host) {
        var prev = host.querySelector('.net-note');
        if (prev) prev.parentNode.removeChild(prev);
        var note = netNote();
        if (note) host.insertAdjacentHTML('afterbegin', '<div class="net-note" style="padding:8px 18px 0">' + note + '</div>');
      }
    } catch (e) {}
    try { a11yPass(); } catch (e) {}
    /* شاشات بتبني محتواها بعد الرسم بميكروتاسك — بنترجم تاني بعد لحظة */
    if (!isRtl()) {
      setTimeout(function () { try { translateDom(); } catch (e) {} }, 150);
    }
  }

  window.appBack = function () {
    if (sheetOpen) { closeSheet(); return 'stay'; }
    if (current !== 'home') { go('home'); return 'stay'; }
    return 'exit';
  };

  window.App = App;
  App.go = go; App.openSheet = openSheet; App.closeSheet = closeSheet; App.toast = toast;
  App.refreshSheet = refreshSheet;
  App.backdropClose = backdropClose;
  App.isSheetOpen = function () { return !!sheetOpen; };
  /* حالة فاضية موحّدة: عنوان + سطر + زرار فعل (بيستخدم الترجمة) */
  function emptyAct(title, sub, btn, action) {
    return '<div class="empty empty-act">' + t(title) +
      (sub ? '<br>' + t(sub) : '') +
      (btn ? '<br><button class="ea-b" onclick="' + action + '">' + t(btn) + '</button>' : '') + '</div>';
  }
  App.emptyAct = emptyAct;

  App.state = function () { return state; };
  App.save = save; App.render = render; App.fab = function () {};

  /* ---------- اللغة ---------- */
  var langObs = null;
  /* بعض الشاشات بتبني محتواها بعد الرسم، فالمراقب ده بيترجم أي نص جديد */
  function watchLang() {
    if (langObs) { langObs.disconnect(); langObs = null; }
    if (isRtl() || !window.MutationObserver) return;
    var tmr = null;
    langObs = new MutationObserver(function () {
      if (tmr) return;
      tmr = setTimeout(function () { tmr = null; try { translateDom(); } catch (e) {} }, 60);
    });
    langObs.observe(document.body, { childList: true, subtree: true });
    /* شبكة أمان: الشاشات اللي بتتحدّث لوحدها (عدّادات، قوائم) بتترجم كل شوية */
    if (window.__langTimer) clearInterval(window.__langTimer);
    window.__langTimer = setInterval(function () { try { translateDom(); } catch (e) {} }, 900);
  }
  function applyLang() {
    var L = lang();
    try {
      document.documentElement.lang = L;
      document.documentElement.dir = isRtl() ? 'rtl' : 'ltr';
      document.body.classList.toggle('lang-ltr', !isRtl());
    } catch (e) {}
    try { watchLang(); } catch (e) {}
  }
  /* تراكيب فيها أرقام جوه الجملة (عدد من عدد، تقدير، إلخ) */
  var N = '[\\d\\u0660-\\u0669]+';
  function numSkeletons(L) {
    var D = (window.I18N || {})[L] || {};
    function tr(x) { return D[x] || x; }
    function wd(x) { return (LTR_WORDS[L] || {})[x] || D[x] || x; }
    var T = {
    en: { left: function (n, w) { return n + ' ' + w + ' left'; }, adh: function (m, t) { return t(m[1]) + ' adhkar · ' + m[2] + ' of ' + m[3] + ' done'; },
            dhikr: function (m) { return 'Dhikr ' + m[1] + ' of ' + m[2]; },
            steps: function (m) { return 'Steps (' + m[1] + ' of ' + m[2] + ')'; },
            of: function (m) { return 'of ' + m[1]; },
            pagesOf: function (m) { return m[1] + ' of ' + m[2] + ' pages'; },
            goalsWip: function (m) { return m[1] + ' goals in progress'; },
            bestDay: function (m) { return m[1] + ' on your best day'; },
            todayTasks: function (m) { return 'Today’s tasks · ' + m[1] + ' done'; },
            doneWeek: function (m) { return m[1] + ' tasks done in the last 7 days'; },
            streak: function (m) { return m[1] + '-day streak'; },
            est: function (m) { return 'roughly ' + m[1] + ' to ' + m[2]; },
            monthOps: function (m) { return m[1] + ' entries · ' + ((LTR_WORDS.en || {})[String(m[2]).replace(/\s*\d+$/, '').trim()] || m[2]); },
            saved: function (m) { return m[1] + ' saved ' + wd(m[2]); },
            adhSummary: function (m) { return m[1] + ' of ' + m[2] + ' adhkar across four times of day'; },
            budgetLeft: function (m) { return m[1] + ' EGP left of the budget'; },
            budgetOver: function (m) { return 'Over budget by ' + m[1] + ' EGP'; },
            perDay: function (m) { return 'You can spend ' + m[1] + ' EGP a day for the rest of the month'; } },
    tr: { left: function (n, w) { return n + ' ' + w + ' kaldı'; }, adh: function (m, t) { return t(m[1]) + ' zikirleri · ' + m[2] + ' / ' + m[3]; },
            dhikr: function (m) { return 'Zikir ' + m[1] + ' / ' + m[2]; },
            steps: function (m) { return 'Adımlar (' + m[1] + ' / ' + m[2] + ')'; },
            of: function (m) { return '/ ' + m[1]; },
            pagesOf: function (m) { return m[1] + ' / ' + m[2] + ' sayfa'; },
            goalsWip: function (m) { return m[1] + ' hedef sürüyor'; },
            bestDay: function (m) { return 'En iyi gün ' + m[1]; },
            todayTasks: function (m) { return 'Bugünün görevleri · ' + m[1] + ' tamam'; },
            doneWeek: function (m) { return 'Son 7 günde ' + m[1] + ' görev tamamlandı'; },
            streak: function (m) { return m[1] + ' günlük seri'; },
            est: function (m) { return 'yaklaşık ' + m[1] + ' – ' + m[2]; },
            monthOps: function (m) { return m[1] + ' kayıt · ' + ((LTR_WORDS.tr || {})[String(m[2]).replace(/\s*\d+$/, '').trim()] || m[2]); },
            saved: function (m) { return m[1] + ' kayıtlı ' + wd(m[2]); },
            adhSummary: function (m) { return m[1] + ' / ' + m[2] + ' zikir, günün dört vaktine dağılmış'; },
            budgetLeft: function (m) { return 'Bütçeden ' + m[1] + ' EGP kaldı'; },
            budgetOver: function (m) { return 'Bütçe ' + m[1] + ' EGP aşıldı'; },
            perDay: function (m) { return 'Ayın kalanında günde ' + m[1] + ' EGP harcayabilirsin'; } },
    it: { left: function (n, w) { return n + ' ' + w + ' rimasti'; }, adh: function (m, t) { return 'adhkar ' + t(m[1]) + ' · ' + m[2] + ' di ' + m[3]; },
            dhikr: function (m) { return 'Dhikr ' + m[1] + ' di ' + m[2]; },
            steps: function (m) { return 'Passi (' + m[1] + ' di ' + m[2] + ')'; },
            of: function (m) { return 'di ' + m[1]; },
            pagesOf: function (m) { return m[1] + ' di ' + m[2] + ' pagine'; },
            goalsWip: function (m) { return m[1] + ' obiettivi in corso'; },
            bestDay: function (m) { return m[1] + ' nel giorno migliore'; },
            todayTasks: function (m) { return 'Attività di oggi · ' + m[1] + ' fatte'; },
            doneWeek: function (m) { return m[1] + ' attività fatte negli ultimi 7 giorni'; },
            streak: function (m) { return m[1] + ' giorni di fila'; },
            est: function (m) { return 'circa dalle ' + m[1] + ' alle ' + m[2]; },
            monthOps: function (m) { return m[1] + ' voci · ' + ((LTR_WORDS.it || {})[String(m[2]).replace(/\s*\d+$/, '').trim()] || m[2]); },
            saved: function (m) { return m[1] + ' ' + wd(m[2]) + ' salvati'; },
            adhSummary: function (m) { return m[1] + ' di ' + m[2] + ' adhkar nei quattro momenti del giorno'; },
            budgetLeft: function (m) { return m[1] + ' EGP rimasti nel budget'; },
            budgetOver: function (m) { return 'Budget superato di ' + m[1] + ' EGP'; },
            perDay: function (m) { return 'Puoi spendere ' + m[1] + ' EGP al giorno per il resto del mese'; } },
    es: { left: function (n, w) { return n + ' ' + w + ' restantes'; }, adh: function (m, t) { return 'adhkar ' + t(m[1]) + ' · ' + m[2] + ' de ' + m[3]; },
            dhikr: function (m) { return 'Dhikr ' + m[1] + ' de ' + m[2]; },
            steps: function (m) { return 'Pasos (' + m[1] + ' de ' + m[2] + ')'; },
            of: function (m) { return 'de ' + m[1]; },
            pagesOf: function (m) { return m[1] + ' de ' + m[2] + ' páginas'; },
            goalsWip: function (m) { return m[1] + ' metas en marcha'; },
            bestDay: function (m) { return m[1] + ' en tu mejor día'; },
            todayTasks: function (m) { return 'Tareas de hoy · ' + m[1] + ' hechas'; },
            doneWeek: function (m) { return m[1] + ' tareas hechas en los últimos 7 días'; },
            streak: function (m) { return 'racha de ' + m[1] + ' días'; },
            est: function (m) { return 'aprox. de ' + m[1] + ' a ' + m[2]; },
            monthOps: function (m) { return m[1] + ' movimientos · ' + ((LTR_WORDS.es || {})[String(m[2]).replace(/\s*\d+$/, '').trim()] || m[2]); },
            saved: function (m) { return m[1] + ' ' + wd(m[2]) + ' guardadas'; },
            adhSummary: function (m) { return m[1] + ' de ' + m[2] + ' adhkar en cuatro momentos del día'; },
            budgetLeft: function (m) { return 'Quedan ' + m[1] + ' EGP del presupuesto'; },
            budgetOver: function (m) { return 'Presupuesto superado en ' + m[1] + ' EGP'; },
            perDay: function (m) { return 'Puedes gastar ' + m[1] + ' EGP al día el resto del mes'; } }
    }[L] || null;
    if (!T) return [];
    return [
      /* «متبقٍّ ٢ صفحتين» و«٣ أهداف» و«الفجر 5:15 AM»: رقم + كلمة أو كلمة + وقت */
      [new RegExp('^متبقٍّ (' + N + ') (\\S+)$'), function (m) { var w = wd(m[2]); return w !== m[2] ? T.left(m[1], w) : null; }],
      [new RegExp('^(' + N + ') (\\S+)$'), function (m) { var w = wd(m[2]); return w !== m[2] ? m[1] + ' ' + w : null; }],
      [new RegExp('^(\\S+) (' + N + ':[\\d]+ ?(?:[AP]M|[صم]))$'), function (m) { var w = wd(m[1]); return w !== m[1] ? w + ' ' + m[2] : null; }],
      [new RegExp('^أذكار (\\S+) · أُنجز (' + N + ') من (' + N + ')$'), function (m) { return T.adh(m, tr); }],
      [new RegExp('^(\\S+) (' + N + ')\\/(\\d+)$'), function (m) { return (tr(m[1])) + ' ' + m[2] + '/' + m[3]; }],
      [new RegExp('^(\\S+) (' + N + ')$'), function (m) { var w = tr(m[1]); return w !== m[1] ? w + ' ' + m[2] : null; }],
      [new RegExp('^الذكر (' + N + ') من (' + N + ')$'), T.dhikr],
      [new RegExp('^الخطوات \\(' + '(' + N + ')' + ' من (' + N + ')\\)$'), T.steps],
      [new RegExp('^من (' + N + ')$'), T.of],
      [new RegExp('^(' + N + ') من (' + N + ') صفحات$'), T.pagesOf],
      [new RegExp('^(' + N + ') أهداف قيد الإنجاز$'), T.goalsWip],
      [new RegExp('^(' + N + ') في أفضل يوم$'), T.bestDay],
      [new RegExp('^(' + N + ') مهام اليوم · أُنجز (' + N + ')$'), T.todayTasks],
      [new RegExp('^أُنجز (' + N + ') مهمة في آخر (' + N + ') أيام$'), T.doneWeek],
      [new RegExp('^(' + N + ') يوم متتابع$'), T.streak],
      [new RegExp('^تقديريًا من (' + N + ':[\\d\\u0660-\\u0669]+(?: [صم]| ?[AP]M)) إلى (' + N + ':[\\d\\u0660-\\u0669]+(?: [صم]| ?[AP]M))$'), T.est],
      [new RegExp('^(' + N + ') عملية · (.*)$'), T.monthOps],
      [new RegExp('^(' + N + ') (اقتباس|كلمة|دعاء|ملاحظة) محفوظ.*$'), function (m) { return T.saved(m, tr); }],
      [new RegExp('^أُنجز (' + N + ') من (' + N + ') ذكرًا موزّعة على أربعة أوقات$'), function (m) { return T.adhSummary(m); }],
      [new RegExp('^متبقٍّ من الميزانية (' + N + ') ج$'), T.budgetLeft],
      [new RegExp('^تجاوزت الميزانية بـ (' + N + ') ج$'), T.budgetOver],
      [new RegExp('^يمكنك إنفاق (' + N + ') جنيه يوميًا لبقية الشهر$'), T.perDay]
    ];
  }
  /* كلمات بتتكرر ورا الأرقام (وحدات وأيام وشهور) — بتترجم لوحدها */
  var LTR_WORDS = {
    en: { 'دقيقة': 'minutes', 'دقائق': 'minutes', 'تسجيلات': 'recordings', 'أهداف': 'goals', 'صفحتين': 'pages', 'متتابع': 'streak', 'فصل': 'chapters', 'أفكار': 'ideas', 'عادات': 'habits', 'عملية': 'entries',
      'كتب': 'books', 'كتاب': 'book', 'صفحة': 'pages', 'صفحتان': 'pages', 'يوم': 'days', 'أيام': 'days',
      'كلمة': 'words', 'ذكر': 'dhikr', 'دعاء': 'duas', 'ملاحظة': 'notes', 'اقتباس': 'quotes', 'فكرة': 'ideas',
      'مهمة': 'tasks', 'مهام': 'tasks', 'آية': 'verses', 'هدف': 'goals', 'هدفًا': 'goals', 'جلسة': 'sessions',
      'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday',
      'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday',
      'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May', 'يونيو': 'June',
      'يوليو': 'July', 'أغسطس': 'August', 'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December',
      'أكل': 'Food', 'طعام': 'Food', 'تنقّل': 'Transport', 'مشوار': 'Trip', 'فطار': 'Breakfast' },
    tr: { 'دقيقة': 'dakika', 'دقائق': 'dakika', 'تسجيلات': 'kayıt', 'أهداف': 'hedef', 'صفحتين': 'sayfa', 'متتابع': 'seri', 'فصل': 'bölüm', 'أفكار': 'fikir', 'عادات': 'alışkanlık', 'عملية': 'işlem',
      'كتب': 'kitap', 'كتاب': 'kitap', 'صفحة': 'sayfa', 'صفحتان': 'sayfa', 'يوم': 'gün', 'أيام': 'gün',
      'كلمة': 'kelime', 'ذكر': 'zikir', 'دعاء': 'dua', 'ملاحظة': 'not', 'اقتباس': 'alıntı', 'فكرة': 'fikir',
      'مهمة': 'görev', 'مهام': 'görev', 'آية': 'ayet', 'هدف': 'hedef', 'هدفًا': 'hedef', 'جلسة': 'oturum',
      'الأحد': 'Pazar', 'الاثنين': 'Pazartesi', 'الثلاثاء': 'Salı', 'الأربعاء': 'Çarşamba',
      'الخميس': 'Perşembe', 'الجمعة': 'Cuma', 'السبت': 'Cumartesi',
      'يناير': 'Ocak', 'فبراير': 'Şubat', 'مارس': 'Mart', 'أبريل': 'Nisan', 'مايو': 'Mayıs', 'يونيو': 'Haziran',
      'يوليو': 'Temmuz', 'أغسطس': 'Ağustos', 'سبتمبر': 'Eylül', 'أكتوبر': 'Ekim', 'نوفمبر': 'Kasım', 'ديسمبر': 'Aralık',
      'أكل': 'Yemek', 'طعام': 'Yemek', 'تنقّل': 'Ulaşım', 'مشوار': 'Yol', 'فطار': 'Kahvaltı' },
    it: { 'دقيقة': 'minuti', 'دقائق': 'minuti', 'تسجيلات': 'registrazioni', 'أهداف': 'obiettivi', 'صفحتين': 'pagine', 'متتابع': 'serie', 'فصل': 'capitoli', 'أفكار': 'idee', 'عادات': 'abitudini', 'عملية': 'voci',
      'كتب': 'libri', 'كتاب': 'libro', 'صفحة': 'pagine', 'صفحتان': 'pagine', 'يوم': 'giorni', 'أيام': 'giorni',
      'كلمة': 'parole', 'ذكر': 'dhikr', 'دعاء': 'duʿāʾ', 'ملاحظة': 'note', 'اقتباس': 'citazioni', 'فكرة': 'idee',
      'مهمة': 'attività', 'مهام': 'attività', 'آية': 'versetti', 'هدف': 'obiettivi', 'هدفًا': 'obiettivi', 'جلسة': 'sessioni',
      'الأحد': 'Domenica', 'الاثنين': 'Lunedì', 'الثلاثاء': 'Martedì', 'الأربعاء': 'Mercoledì',
      'الخميس': 'Giovedì', 'الجمعة': 'Venerdì', 'السبت': 'Sabato',
      'يناير': 'gennaio', 'فبراير': 'febbraio', 'مارس': 'marzo', 'أبريل': 'aprile', 'مايو': 'maggio', 'يونيو': 'giugno',
      'يوليو': 'luglio', 'أغسطس': 'agosto', 'سبتمبر': 'settembre', 'أكتوبر': 'ottobre', 'نوفمبر': 'novembre', 'ديسمبر': 'dicembre',
      'أكل': 'Cibo', 'طعام': 'Cibo', 'تنقّل': 'Trasporti', 'مشوار': 'Spostamento', 'فطار': 'Colazione' },
    es: { 'دقيقة': 'minutos', 'دقائق': 'minutos', 'تسجيلات': 'grabaciones', 'أهداف': 'metas', 'صفحتين': 'páginas', 'متتابع': 'racha', 'فصل': 'capítulos', 'أفكار': 'ideas', 'عادات': 'hábitos', 'عملية': 'movimientos',
      'كتب': 'libros', 'كتاب': 'libro', 'صفحة': 'páginas', 'صفحتان': 'páginas', 'يوم': 'días', 'أيام': 'días',
      'كلمة': 'palabras', 'ذكر': 'dhikr', 'دعاء': 'duas', 'ملاحظة': 'notas', 'اقتباس': 'citas', 'فكرة': 'ideas',
      'مهمة': 'tareas', 'مهام': 'tareas', 'آية': 'versos', 'هدف': 'metas', 'هدفًا': 'metas', 'جلسة': 'sesiones',
      'الأحد': 'Domingo', 'الاثنين': 'Lunes', 'الثلاثاء': 'Martes', 'الأربعاء': 'Miércoles',
      'الخميس': 'Jueves', 'الجمعة': 'Viernes', 'السبت': 'Sábado',
      'يناير': 'enero', 'فبراير': 'febrero', 'مارس': 'marzo', 'أبريل': 'abril', 'مايو': 'mayo', 'يونيو': 'junio',
      'يوليو': 'julio', 'أغسطس': 'agosto', 'سبتمبر': 'septiembre', 'أكتوبر': 'octubre', 'نوفمبر': 'noviembre', 'ديسمبر': 'diciembre',
      'أكل': 'Comida', 'طعام': 'Comida', 'تنقّل': 'Transporte', 'مشوار': 'Trayecto', 'فطار': 'Desayuno' }
  };
  /* أنماط للنصوص المركّبة اللي بتتبني بالجمع (عدد + كلمة) */
  var LTR_PATTERNS = {
    en: [
      [/^باقي (\d+) من (\d+)$/, '$1 of $2 left'], [/^فاضل صفحتين من (\d+)$/, '$1 pages left'], [/^المتبقّ?ي: (\d+)$/, '$1 left'], [/^(\d+) من (\d+)$/, '$1 of $2'], [/^الجزء (\d+)$/, 'Part $1'],
      /* عدّادات الشاشات: عادات، مكتبة، لوحة المحتوى، مصروفات، كلمات */
      [/^(\d+) عادات? · آخر (\d+) يوم (\d+)%$/, '$1 habits · last $2 days $3%'],
      [/^(\d+) كتاب · أقرأ الآن (\d+) · أُنجز (\d+)$/, '$1 books · reading $2 · finished $3'],
      [/^(\d+) من (\d+) صفحة · متبقٍّ (\d+)$/, '$1 of $2 pages · $3 left'],
      [/^(\d+) اقتباس محفوظ$/, '$1 saved quotes'],
      [/^(\d+) فكرة · من الفكرة للنشر$/, '$1 ideas · from idea to publish'],
      [/^اليوم: (\d+) جنيه$/, 'Today: $1 EGP'],
      [/^(\d+) ج$/, '$1 EGP'],
      [/^(\d+) كلمة محفوظة$/, '$1 saved words'],
      [/^كلمة كل يوم · (.+)$/, 'Word of the day · $1'],
      [/^معنى «(.+)» ما[?؟]$/, 'What does “$1” mean?'],
      [/^(\d+) صفحة$/, '$1 pages'],
      [/^(\d+) فصل$/, '$1 chapters'],
      [/^(\d+) ملاحظة · على جهازك فقط$/, '$1 notes · on your device only'],
      [/^(.+) · متتابع (\d+) يوم$/, '$1 · $2-day streak'],
      [/^(\d+) إلى (\d+)هـ$/, '$1–$2 AH'],
      [/^(\d+) إلى (\d+)م · السنوات (\d+) إلى (\d+) من البعثة$/, '$1 to $2 CE · years $3 to $4 of the mission'],
      [/^(\d+)م · السنة (العاشرة|الحادية عشرة|الثانية عشرة) من البعثة$/, '$1 CE · year $2 of the mission'],
      [/^عاصمة بلدي \(تلقائي\) — (.+) · (.+)$/, 'Capital of my country (automatic) — $1 · $2'],
      [/^آخر نسخة النهاردة (\d+:\d+) · (\d+) كيلوبايت$/, 'Last backup today $1 · $2 KB'],
    ],
    tr: [[/^باقي (\d+) من (\d+)$/, '$1 / $2 kaldı'], [/^فاضل صفحتين من (\d+)$/, '$1 sayfa kaldı'], [/^المتبقّ?ي: (\d+)$/, '$1 kaldı'], [/^(\d+) من (\d+)$/, '$1 / $2'], [/^الجزء (\d+)$/, 'Cüz $1'],
      [/^(\d+) عادات? · آخر (\d+) يوم (\d+)%$/, '$1 alışkanlık · son $2 gün $3%'],
      [/^(\d+) كتاب · أقرأ الآن (\d+) · أُنجز (\d+)$/, '$1 kitap · okunuyor $2 · bitti $3'],
      [/^(\d+) من (\d+) صفحة · متبقٍّ (\d+)$/, '$1 / $2 sayfa · $3 kaldı'],
      [/^(\d+) اقتباس محفوظ$/, '$1 kayıtlı alıntı'],
      [/^(\d+) فكرة · من الفكرة للنشر$/, '$1 fikir · fikirden yayına'],
      [/^اليوم: (\d+) جنيه$/, 'Bugün: $1 EGP'],
      [/^(\d+) ج$/, '$1 EGP'],
      [/^(\d+) كلمة محفوظة$/, '$1 kayıtlı kelime'],
      [/^كلمة كل يوم · (.+)$/, 'Günün kelimesi · $1'],
      [/^معنى «(.+)» ما[?؟]$/, '“$1” ne demek?'],
      [/^(\d+) صفحة$/, '$1 sayfa'],
      [/^(\d+) فصل$/, '$1 bölüm'],
      [/^عاصمة بلدي \(تلقائي\) — (.+) · (.+)$/, 'Ülkem başkenti (otomatik) — $1 · $2'],

      [/^آخر نسخة النهاردة (\d+:\d+) · (\d+) كيلوبايت$/, 'Bugün son yedek $1 · $2 KB'],

      [/^(\d+) ملاحظة · على جهازك فقط$/, '$1 not · yalnızca cihazınızda'],

      [/^(.+) · متتابع (\d+) يوم$/, '$1 · $2 günlük seri'],
      [/^(\d+) مهام اليوم$/, '$1 görev']],
    it: [[/^باقي (\d+) من (\d+)$/, '$1 di $2 rimasti'], [/^فاضل صفحتين من (\d+)$/, '$1 pagine rimaste'], [/^المتبقّ?ي: (\d+)$/, '$1 rimasti'], [/^(\d+) من (\d+)$/, '$1 di $2'], [/^الجزء (\d+)$/, 'Juz $1'],
      [/^(\d+) عادات? · آخر (\d+) يوم (\d+)%$/, '$1 abitudini · ultimi $2 giorni $3%'],
      [/^(\d+) كتاب · أقرأ الآن (\d+) · أُنجز (\d+)$/, '$1 libri · in lettura $2 · finiti $3'],
      [/^(\d+) من (\d+) صفحة · متبقٍّ (\d+)$/, '$1 di $2 pagine · $3 rimaste'],
      [/^(\d+) اقتباس محفوظ$/, '$1 citazioni salvate'],
      [/^(\d+) فكرة · من الفكرة للنشر$/, "$1 idee · dall'idea alla pubblicazione"],
      [/^اليوم: (\d+) جنيه$/, 'Oggi: $1 EGP'],
      [/^(\d+) ج$/, '$1 EGP'],
      [/^(\d+) كلمة محفوظة$/, '$1 parole salvate'],
      [/^كلمة كل يوم · (.+)$/, 'Parola del giorno · $1'],
      [/^معنى «(.+)» ما[?؟]$/, 'Cosa significa “$1”?'],
      [/^(\d+) صفحة$/, '$1 pagine'],
      [/^(\d+) فصل$/, '$1 capitoli'],
      [/^عاصمة بلدي \(تلقائي\) — (.+) · (.+)$/, 'Capitale del mio paese (automatico) — $1 · $2'],

      [/^آخر نسخة النهاردة (\d+:\d+) · (\d+) كيلوبايت$/, 'Ultimo backup oggi $1 · $2 KB'],

      [/^(\d+) ملاحظة · على جهازك فقط$/, '$1 note · solo sul tuo dispositivo'],

      [/^(.+) · متتابع (\d+) يوم$/, '$1 · serie di $2 giorni'],
      [/^(\d+) مهام اليوم$/, '$1 görev']],
    es: [[/^باقي (\d+) من (\d+)$/, 'Quedan $1 de $2'], [/^فاضل صفحتين من (\d+)$/, '$1 páginas restantes'], [/^المتبقّ?ي: (\d+)$/, 'Quedan $1'], [/^(\d+) من (\d+)$/, '$1 de $2'], [/^الجزء (\d+)$/, 'Yuz $1'],
      [/^(\d+) عادات? · آخر (\d+) يوم (\d+)%$/, '$1 hábitos · últimos $2 días $3%'],
      [/^(\d+) كتاب · أقرأ الآن (\d+) · أُنجز (\d+)$/, '$1 libros · leyendo $2 · terminados $3'],
      [/^(\d+) من (\d+) صفحة · متبقٍّ (\d+)$/, '$1 de $2 páginas · $3 restantes'],
      [/^(\d+) اقتباس محفوظ$/, '$1 citas guardadas'],
      [/^(\d+) فكرة · من الفكرة للنشر$/, '$1 ideas · de la idea a publicar'],
      [/^اليوم: (\d+) جنيه$/, 'Hoy: $1 EGP'],
      [/^(\d+) ج$/, '$1 EGP'],
      [/^(\d+) كلمة محفوظة$/, '$1 palabras guardadas'],
      [/^كلمة كل يوم · (.+)$/, 'Palabra del día · $1'],
      [/^معنى «(.+)» ما[?؟]$/, '¿Qué significa “$1”?'],
      [/^(\d+) صفحة$/, '$1 páginas'],
      [/^(\d+) فصل$/, '$1 capítulos'],
      [/^عاصمة بلدي \(تلقائي\) — (.+) · (.+)$/, 'Capital de mi país (automático) — $1 · $2'],

      [/^آخر نسخة النهاردة (\d+:\d+) · (\d+) كيلوبايت$/, 'Última copia hoy $1 · $2 KB'],

      [/^(\d+) ملاحظة · على جهازك فقط$/, '$1 notas · solo en tu dispositivo'],

      [/^(.+) · متتابع (\d+) يوم$/, '$1 · racha de $2 días'],
      [/^(\d+) tareas de hoy$/, '$1 görev']]
  };
  /* بيترجم النصوص الظاهرة اللي في القاموس بالظبط، ويسيب أي حاجة تانية
     (خصوصًا النصوص الدينية) زي ما هي */
  /* الرموز والعبارات الشرعية اللي بتتكتب عربي جوه نص لاتيني: ﷺ وغيره. الخط
     اللاتيني مفيهوش الرمز فبيطلع مربع فاضي، فبنكتب المعنى بالإنجليزي. بيتطبّق
     بس على النص اللي مفيهوش حروف عربية (يعني نص مترجم فعلًا)، فالنص العربي
     الأصلي ما بيتلمسش. */
  var HONOR = [
    [/\uFDFA/g, ' (peace be upon him)'],                       /* ﷺ */
    [/صلى الله عليه وسلم/g, ' (peace and blessings be upon him)'],
    [/عليه الصلاة والسلام/g, ' (peace and blessings be upon him)'],
    [/عليه السلام/g, ' (peace be upon him)'],
    [/رضي الله عنه/g, ' (may Allah be pleased with him)'],
    [/رضي الله عنها/g, ' (may Allah be pleased with her)'],
    [/رضي الله عنهم/g, ' (may Allah be pleased with them)'],
    [/رحمه الله/g, ' (may Allah have mercy on him)'],
    [/رحمها الله/g, ' (may Allah have mercy on her)'],
    [/جل جلاله/g, ' (Glorified and Exalted is He)'],
    [/تبارك وتعالى/g, ' (Blessed and Exalted is He)'],
    [/سبحانه وتعالى/g, ' (Glorified and Exalted is He)']
  ];
  var AR_LETTER = /[\u0621-\u064A\u0671-\u06D3]/;
  /* النص عربي ولا لاتيني؟ بنقارن عدد الحروف: النص العربي بيفضل عربي والرمز
     بتاعه ﷺ بيتعرض زي ما هو (الخط العربي بيرسمه)، والنص المترجم بس هو اللي
     بيتحوّل لكلام. */
  function mostlyArabic(txt) {
    var ar = (txt.match(new RegExp(AR_LETTER.source, 'g')) || []).length;
    var la = (txt.match(/[A-Za-z]/g) || []).length;
    return ar > la;
  }
  function honorifics(txt) {
    if (!txt) return txt;
    if (mostlyArabic(txt)) return txt;      /* سيرة/ذكر عربي: مفيش تغيير */
    for (var i = 0; i < HONOR.length; i++) txt = txt.replace(HONOR[i][0], HONOR[i][1]);
    return txt;
  }

  /* المفرد الإنجليزي للكلمات اللي بتتحوّل من العربي: «١ آية» = «1 verse» */
  var SINGLE = { verses: 'verse', tasks: 'task', goals: 'goal', sessions: 'session', pages: 'page',
                 chapters: 'chapter', books: 'book', habits: 'habit', days: 'day', times: 'time',
                 minutes: 'minute', hours: 'hour', items: 'item', notes: 'note', words: 'word' };

  function translateDom() {
    if (isRtl()) return;
    var dict = (window.I18N || {})[lang()];
    if (!dict) return;
    /* كل الشاشات، حتى اللي بتترسم برّه #app (شاشات الملفات المستقلة) */
    var roots = ['app', 'nav', 'sheet', 'toast', 'mushafBar', 'splash'];
    var all = document.querySelectorAll('.screen');
    for (var si = 0; si < all.length; si++) if (all[si].id) roots.push(all[si].id);
    for (var r = 0; r < roots.length; r++) {
      var root = document.getElementById(roots[r]);
      if (!root) continue;
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
      var n;
      while ((n = w.nextNode())) {
        var raw = n.nodeValue;
        if (!raw) continue;
        /* النص اللي عليه data-keep-ar بيفضل عربي: آيات الأذكار واستثناء القرآن */
        if (n.parentNode && n.parentNode.closest && n.parentNode.closest('[data-keep-ar]')) continue;
        /* ﷺ وغيره: بيتحوّل لكلام في الواجهات غير العربية */
        var hon = honorifics(n.nodeValue);
        if (hon !== n.nodeValue) { n.nodeValue = hon; }
        var orig = raw;   /* قبل تحويل الأرقام: مفاتيح كتير فيها أرقام عربية-هندية */
        /* الأرقام العربية-الهندية بتتحول لأرقام لاتينية في الواجهات غير العربية */
        if (!isRtl()) {
          var conv = raw.replace(/[\u0660-\u0669]/g, function (ch) { return String(ch.charCodeAt(0) - 1632); });
          if (conv !== raw) { n.nodeValue = conv; raw = conv; }
        }
        var key = raw.trim();
        if (!key) continue;
        /* المفتاح الأصلي الأول (بأرقامه العربية) وبعده المحوّل: عنوان دعاء فيه «(١)»
           كان بيتحوّل لـ«(1)» قبل البحث فيضيع */
        var tr = dict[key] || dict[orig.trim()];
        if (tr) { n.nodeValue = raw.replace(key, tr); continue; }
        /* نصوص مركّبة (عدد + كلمة): بنترجمها بنمط، زي «باقي ٣٠ من ٣٠» */
        var pats = (LTR_PATTERNS[lang()] || []).concat(numSkeletons(lang()));
        var done = false;
        for (var q = 0; q < pats.length; q++) {
          var mm = key.match(pats[q][0]);
          if (mm) {
            var rep = (typeof pats[q][1] === 'function') ? pats[q][1](mm) : key.replace(pats[q][0], pats[q][1]);
            if (rep === null) continue;
            n.nodeValue = raw.replace(key, rep); done = true; break;
          }
        }
        if (done) continue;
        /* «١٢ صفحة» أو «الأربعاء» أو «ديسمبر» لوحدها: كلمة معروفة جنب رقم */
        var W = LTR_WORDS[lang()] || {};
        var m2 = key.match(/^([\d\u0660-\u0669]+)\s+(\S.*)$/);
        if (m2 && W[m2[2]]) {
          var w1 = W[m2[2]];
          /* «1 verses» غلط: العدد واحد بياخد المفرد */
          if (m2[1] === '1' && SINGLE[w1]) w1 = SINGLE[w1];
          n.nodeValue = raw.replace(key, m2[1] + ' ' + w1); continue;
        }
        if (W[key]) { n.nodeValue = raw.replace(key, W[key]); continue; }
        /* «ديسمبر 2026» و«اليوم: 65 جنيه» */
        var m3 = key.match(/^([\u0600-\u06FF]+)\s+(\d{4})$/);
        if (m3 && W[m3[1]]) { n.nodeValue = raw.replace(key, W[m3[1]] + ' ' + m3[2]); continue; }
        var m4 = key.match(/^اليوم: (\d+) جنيه$/);
        if (m4) { n.nodeValue = raw.replace(key, (lang() === 'en' ? 'Today: ' : lang() === 'tr' ? 'Bugün: ' : lang() === 'it' ? 'Oggi: ' : 'Hoy: ') + m4[1] + ' ' + (dict['جنيه'] || 'EGP')); continue; }
        var m5 = key.match(/^متوسط اليوم: (\d+) جنيه$/);
        if (m5) { n.nodeValue = raw.replace(key, (lang() === 'en' ? 'Daily average: ' : lang() === 'tr' ? 'Günlük ortalama: ' : lang() === 'it' ? 'Media giornaliera: ' : 'Promedio diario: ') + m5[1] + ' ' + (dict['جنيه'] || 'EGP')); continue; }
        var m7 = key.match(/^([\u0600-\u06FF][\u0600-\u06FF ]*) (\d+)\/(\d+)$/);
        if (m7) {
          var w7 = W[m7[1]] || dict[m7[1]];
          if (w7) { n.nodeValue = raw.replace(key, w7 + ' ' + m7[2] + '/' + m7[3]); continue; }
        }
        var m9 = key.match(/^\((\d+) ركعات\)$/);
        if (m9) { n.nodeValue = raw.replace(key, '(' + m9[1] + ' ' + (lang() === 'en' ? "rak'ahs" : lang() === 'tr' ? 'rekât' : lang() === 'it' ? 'rakah' : 'rakas') + ')'); continue; }
        var m10 = key.match(/^\(ركعتين\)$/);
        if (m10) { n.nodeValue = raw.replace(key, lang() === 'en' ? "(2 rak'ahs)" : lang() === 'tr' ? '(2 rekât)' : lang() === 'it' ? '(2 rakah)' : '(2 rakas)'); continue; }
        var m8 = key.match(/^(\d+) ج$/);
        if (m8) { n.nodeValue = raw.replace(key, m8[1] + ' ' + (dict['جنيه'] || 'EGP')); continue; }
        var m6 = key.match(/^(\d+) عملية$/);
        if (m6) { n.nodeValue = raw.replace(key, m6[1] + ' ' + (dict['عملية'] || '')); continue; }
      }
      var els = root.querySelectorAll('[placeholder],[aria-label],[title]');
      for (var i = 0; i < els.length; i++) {
        var e = els[i], a;
        a = e.getAttribute('placeholder'); if (a && dict[a.trim()]) e.setAttribute('placeholder', dict[a.trim()]);
        a = e.getAttribute('aria-label'); if (a && dict[a.trim()]) e.setAttribute('aria-label', dict[a.trim()]);
        a = e.getAttribute('title'); if (a && dict[a.trim()]) e.setAttribute('title', dict[a.trim()]);
      }
    }
  }
  App.lang = lang; App.isRtl = isRtl; App.t = t;
  App.translateDom = translateDom; App.applyLang = applyLang;
  App.setLang = function (code) {
    state.settings.lang = code || 'ar';
    save();
    applyLang();
    try { renderNav(); } catch (e) {}
    render();
    toast(code === 'ar' ? 'اللغة: العربية' : (window.I18N_LANGS || []).filter(function (x) { return x[0] === code; }).map(function (x) { return x[1]; })[0] || '');
  };

  /* ---------- الاهتزاز ----------
     في المتصفح الاهتزاز بيمشي بـnavigator.vibrate، ولازم يتنادى جوه نفس لمسة
     المستخدم وإلا كروم بيتجاهله — فبينادى من pointerdown مباشرة. جسر أندرويد
     لسه الأول لو موجود، فالسلوك في التطبيق زي ما هو. ولو المتصفح مش بيوفر
     الـAPI (سفاري على آيفون، أو متصفح جوه تطبيق) بنقولها للمستخدم صريحة. */
  App.canVibrate = function () {
    try {
      if (window.Android && window.Android.vibrate) return true;
      return !!navigator.vibrate;
    } catch (e) { return false; }
  };
  App.haptic = function (ms, force) {
    var stt = state.settings || {};
    if (!force && stt.vibrate === false) return false;
    var pat = ms || 20;
    try { if (window.Android && window.Android.vibrate) { window.Android.vibrate(pat); return true; } } catch (e) {}
    try { if (navigator.vibrate) return navigator.vibrate(pat) !== false; } catch (e) { return false; }
    return false;
  };
  App.defaults = defaults;
  App.applyState = function (n) { state = n; save(); };
  App.validState = validShape;

  /* expose internals used by later parts */
  App._ = {
    emptyAct: emptyAct,
    state: function () { return state; }, setState: function (s) { state = s; },
    defaults: defaults, applyState: function (n) { state = n; save(); },
    save: save, id: id, ymd: ymd, today: today, addDays: addDays, dateLabel: dateLabel, arNum: arNum, arDigits: arDigits, normName: normName,
    esc: esc, IC: IC, ring: ring, fmtClock: fmtClock, city: city, capitalCity: capitalCity, profileCountry: profileCountry, CITIES: CITIES, timesFor: timesFor, fmtT: fmtT, duhaWindow: duhaWindow,
    prayerInfo: prayerInfo, qiblaDeg: qiblaDeg, FARD: FARD, PNAMES: PNAMES, pad: pad, go: go,
    t: t, lang: lang, isRtl: isRtl, dayLetter: dayLetter, zoneNow: zoneNow, countryTz: countryTz,
    toast: toast, openSheet: openSheet, closeSheet: closeSheet, render: render, current: function () { return current; },
    validState: validShape,
    /* أول وسيط من data-arg: بيقبل [x] أو x */
    tf: tf,
    arg1: function (a) {
      try { var v = JSON.parse(a); return Array.isArray(v) ? v[0] : v; } catch (e) { return a; }
    },
    prayerHero: prayerHero, cdText: cdText, startCountdown: startCountdown, nearestPlace: nearestPlace
  };

  /* ---------- theme ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function systemDark() {
    try { if (window.Android && window.Android.isSystemDark) return !!window.Android.isSystemDark(); } catch (e) {}
    return !!(mq && mq.matches);
  }
  function effectiveDark() {
    var t = state.settings.theme || 'auto';
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return systemDark();
  }
  /* العشرة اللي في style.css بالظبط: أي id مش هنا بيرجع classic، وكان ده
     سبب إن المظاهر الجديدة ما كانتش بتتطبق من الإعدادات أصلًا. */
  var paletteIds = ['classic', 'sand', 'sage', 'sky', 'rose', 'night', 'charcoal', 'forest', 'plum', 'stone'];
  App.paletteId = function () {
    var id = state.settings.palette;
    return paletteIds.indexOf(id) < 0 ? 'classic' : id;
  };
  function applyTheme() {
    var dark = effectiveDark(), palette = App.paletteId();
    var root = document.documentElement;
    /* كل مظهر ليه بلوك فاتح وبلوك داكن، فحتى classic بيتكتب كأتربيوت */
    root.setAttribute('data-palette', palette);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    /* لون شريط النظام في الأندرويد (والتطبيق المثبت) بيتحدد من theme-color:
       لازم يبقى نفس لون الشريط السفلي/الصفحة، وإلا بيطلع شريط كحلي من
       المانيفست تحت الشريط (شكوى خالد ٢٥ ديسمبر). */
    var meta = document.querySelector('meta[name=theme-color]');
    var props2 = getComputedStyle(root);
    var bg = props2.getPropertyValue('--card').trim() || (dark ? '#16211D' : '#FFFFFF');
    /* طول ما شاشة البداية ظاهرة، الحافة تفضل كحلي بلون الصفحة (#0F1E33)،
       وبعد ما المستخدم يدخل تتحوّل للون المظهر — زي ما خالد طلب بالحرف. */
    var onSplash = root.classList && root.classList.contains('splashing');
    if (meta) meta.setAttribute('content', onSplash ? '#0F1E33' : bg);
    /* التطبيق المثبت بياخد لون شريط النظام من المانيفست الثابت (أبيض #FFFFFF
       حسب اختيار خالد)، فمفيش مانيفست ديناميكي هنا: الميتا بتخدم تاب
       المتصفح بس، والحافة تحت في التطبيق المثبت لونها ثابت. */
    try {
      if (window.Android && palette !== 'classic' && window.Android.setPaletteTheme) window.Android.setPaletteTheme(dark, bg, nav);
      else if (window.Android && window.Android.setTheme) window.Android.setTheme(dark);
    } catch (e) {}
  }

  state = load();
  save();
  applyTheme();
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if ((state.settings.theme || 'auto') === 'auto') { applyTheme(); render(); } });

  /* a phone that slept comes back on the real clock, not on a counter that
     stood still while the screen was off */
  if (document.addEventListener) document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { cdKey = ''; cdTick(); }
  });

  App.applyTheme = applyTheme;
  App.effectiveDark = effectiveDark;
  /* الدوال دي بتتنادى من ملفات تانية باسم App._ (اللي هو A)، وكانت متسجلة
     على App بس — فكل النداءات `if (A.refreshSheet)` كانت بتتخطى من غير ما
     حد ياخد باله، والشيت ما كانش بيتحدث بعد تغيير إعداد. */
  if (App._) {
    App._.refreshSheet = refreshSheet;
    App._.isSheetOpen = App.isSheetOpen;
  }
  App.systemDark = systemDark;
})();
/* Khaled Yousry — screens: home */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  /* the greeting uses the name the reader chose for the app's icon; with no
     name yet it falls back to the name the app always had */
  /* the greeting belongs to the reader's own name; the icon name only ever
     names the extra icon on the home screen */
  function firstName() {
    var pf = (S() && S().profile) || null;
    var ar = (pf && pf.name ? String(pf.name).trim() : '');
    var en = (pf && pf.nameEn ? String(pf.nameEn).trim() : '');
    /* العربي في الواجهة العربية، واللاتيني في غيرها؛ ولو مفيش لاتيني بناخد
       العربي لو كان بحروف لاتينية، وإلا fallback */
    if (A.isRtl()) return ar ? ar.split(/\s+/)[0] : 'خالد';
    if (en) return en.split(/\s+/)[0];
    if (ar && !/[\u0600-\u06FF]/.test(ar)) return ar.split(/\s+/)[0];
    return 'Khaled';
  }

  function greeting() {
    var h = new Date().getHours();
    var nm = firstName();
    if (h >= 4 && h < 12) return A.t('صباح الخير') + (A.isRtl() ? ' يا ' : ', ') + nm;
    if (h >= 12 && h < 17) return A.t('نهارك سعيد') + (A.isRtl() ? ' يا ' : ', ') + nm;
    return A.t('مساء الخير') + (A.isRtl() ? ' يا ' : ', ') + nm;
  }

  function heroHTML() {
    return A.prayerHero();
  }

  function tile(key, label, sub, icon, tint, off) {
    return '<button class="tile' + (off ? ' off' : '') + '" data-act="go" data-arg="[&quot;' + key + '&quot;]">' +
      '<span class="ic ' + tint + '">' + icon + '</span>' +
      '<span class="t">' + label + '</span><span class="s">' + sub + '</span></button>';
  }

  function misbahaSub() {
    var t = S().misbaha || {};
    var n = (t.date === A.today()) ? (t.count || 0) : 0;
    return n ? A.arNum(n) + ' تسبيحة' : 'عدّاد وهدف يومي';
  }

  /* تعريف المربعات مرة واحدة: الترتيب والإخفاء بيقروا من إعدادات المستخدم */
  function tileDefs() {
    var s = S();
    var pi = A.prayerInfo();
    var openTasks = s.tasks.filter(function (t) { return t.d === 'today' && !t.done; }).length;
    var adhkarCat = new Date().getHours() >= 16 ? 'المساء' : 'الصباح';
    var w = s.wird;
    return [
      { k: 'tasks', h: tile('tasks', 'مهامي', openTasks ? 'المتبقّي: ' + A.arNum(openTasks) : 'أُنجزت جميع المهام', A.IC.icTasks, 'tint-teal') },
      { k: 'prayer', h: tile('prayer', 'مواقيت الصلاة', pi.next.n + ' ' + A.fmtT(pi.next.h), A.IC.icPrayer, 'tint-teal') },
      { k: 'adhkar', h: tile('adhkar', 'أذكاري', 'أذكار ' + adhkarCat, A.IC.icAdhkar, 'tint-gold') },
      { k: 'mushaf', h: tile('mushaf', 'المصحف', '٦٠٤ صفحة', A.IC.icMushaf, 'tint-teal') },
      { k: 'tasbih', h: tile('tasbih', 'المسبحة', misbahaSub(), A.IC.icTasbih, 'tint-gold') },
      { k: 'goals', h: tile('goals', 'أهدافي', A.arNum(s.goals.length) + ' أهداف', A.IC.icGoals, 'tint-gold') },
      { k: 'habits', h: tile('habits', 'العادات', A.arNum(s.habits.length) + ' عادات', A.IC.icHabits, 'tint-gold') },
      { k: 'notes', h: tile('notes', 'المفكرة', A.arNum(s.notes.length) + ' تسجيلات', A.IC.icNotes, 'tint-teal') },
      { k: 'board', h: tile('board', 'لوحة المحتوى', A.arNum(s.board.length) + ' أفكار', A.IC.icBoard, 'tint-gold') },
      { k: 'quran', h: tile('quran', 'ورد القرآن', A.arNum(w.pages) + ' من ' + A.arNum(w.target), A.IC.icWird, 'tint-teal') },
      { k: 'library', h: tile('library', 'المكتبة', A.arNum((s.books || []).length) + ' كتب', A.IC.icLibrary, 'tint-teal') },
      { k: 'seerah', h: tile('seerah', 'السيرة النبوية', (window.SEERAH && window.SEERAH.length) ? A.arNum(window.SEERAH.length) + ' فصل' : 'قسم جديد', A.IC.icSeerah, 'tint-gold') },
      { k: 'expenses', h: tile('expenses', 'المصروفات', A.arNum((s.expenses || []).length) + ' عملية', A.IC.icExpenses, 'tint-gold') },
      { k: 'stats', h: tile('stats', 'الإحصاءات', A.t('انتظام الصلاة') + ' · ' + A.t('العادات'), A.IC.flame, 'tint-teal') },
      { k: 'asma', h: tile('asma', 'أسماء الله الحسنى', '٩٩ اسمًا', A.IC.icAdhkar, 'tint-gold') }
    ];
  }

  /* الترتيب: اللي المستخدم رتّبه الأول، وبعده الباقي بترتيب التعريف */
  function homePrefs() {
    var st = S();
    if (!st.home || typeof st.home !== 'object') st.home = { hidden: [], order: [] };
    if (!st.home.hidden) st.home.hidden = [];
    if (!st.home.order) st.home.order = [];
    return st.home;
  }

  /* أسماء المربعات للعرض في شاشة التخصيص */
  App.homeTileDefs = function () {
    return [
      { k: 'tasks', label: 'مهامي' }, { k: 'prayer', label: 'مواقيت الصلاة' }, { k: 'adhkar', label: 'أذكاري' },
      { k: 'mushaf', label: 'المصحف' }, { k: 'tasbih', label: 'المسبحة' }, { k: 'goals', label: 'أهدافي' },
      { k: 'habits', label: 'العادات' }, { k: 'notes', label: 'المفكرة' },
      { k: 'board', label: 'لوحة المحتوى' }, { k: 'quran', label: 'ورد القرآن' }, { k: 'library', label: 'المكتبة' },
      { k: 'seerah', label: 'السيرة النبوية' }, { k: 'expenses', label: 'المصروفات' }, { k: 'stats', label: 'الإحصاءات' },
      { k: 'asma', label: 'أسماء الله الحسنى' }
    ];
  };

  function tilesHTML() {
    var p = homePrefs();
    var defs = tileDefs();
    var byKey = {};
    defs.forEach(function (d) { byKey[d.k] = d; });
    var ordered = [];
    (p.order || []).forEach(function (k) { if (byKey[k]) { ordered.push(byKey[k]); delete byKey[k]; } });
    defs.forEach(function (d) { if (byKey[d.k]) ordered.push(d); });
    var out = ordered.filter(function (d) { return p.hidden.indexOf(d.k) < 0; });
    if (!out.length) return '';
    return '<div class="tiles">' + out.map(function (d) { return d.h; }).join('') + '</div>';
  }


  function tasksCard() {
    var s = S();
    var list = s.tasks.filter(function (t) { return t.d === 'today'; }).slice(0, 4);
    var h = '<div class="card"><div class="card-h"><h3>مهام اليوم</h3><a data-act="go" data-arg="[&quot;tasks&quot;]">عرض الكل</a></div>';
    if (!list.length) h += App.emptyAct('لا توجد مهام اليوم.', '', 'إضافة مهمة', "App.go('tasks')");
    for (var i = 0; i < list.length; i++) h += App._.taskRow(list[i], true);
    return h + '</div>';
  }

  function wirdCard() {
    var w = S().wird;
    var pct = Math.min(1, w.pages / Math.max(1, w.target));
    var left = Math.max(0, w.target - w.pages);
    return '<div class="card" data-act="go" data-arg="[&quot;quran&quot;]">' +
      '<div class="card-h"><div><div class="sub muted" style="font-size:12px">ورد القرآن</div>' +
      '<div style="font-size:19px;font-weight:800">' + A.arNum(w.pages) + ' من ' + A.arNum(w.target) + ' صفحات</div></div>' +
      '<span class="pill p-low">' + (left ? 'متبقٍّ ' + A.arNum(left) + (left === 1 ? ' صفحة' : ' صفحتين') : 'أُنجز') + '</span></div>' +
      '<div class="bar"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div></div>';
  }

  /* كارت «المسبحة» في نفس مكان كارت العدّ القديم: بيفتح الشاشة، ومفيش
     زرار عدّ جواه، والعدّ في شاشة المسبحة بس */
  function misbahaCard() {
    var s = S(), m = s.misbaha || {};
    var log = (m.log && m.log[A.today()]) || {}, today = 0;
    for (var k in log) if (log.hasOwnProperty(k)) today += log[k];
    return '<div class="card msb-card" data-act="go" data-arg="[&quot;tasbih&quot;]" style="cursor:pointer">' +
      '<div class="msb-card-ic">' + A.IC.icTasbih + '</div>' +
      '<div class="msb-card-t"><b>المسبحة</b><span>متابعة التسبيح · عدّاد وهدف وسجل</span></div>' +
      (today ? '<span class="pill p-low">اليوم ' + A.arNum(today) + '</span>' : '') +
      '</div>';
  }

  function tasbeehCard() {
    var s = S();
    var t = s.tasbeeh;
    if (t.date !== A.today()) { t.date = A.today(); t.count = 0; }
    var target = s.settings.tasbeehTarget;
    var pct = Math.min(1, t.count / target);
    var inner = '<div class="big">' + t.count + '</div><div class="small">من ' + target + '</div>';
    return '<div class="tasbeeh"><div class="row">' +
      '<div>' +
        '<div class="lbl" style="font-size:12.5px;opacity:.8">عداد التسبيح</div>' +
        '<div class="ph">' + (window.TASBEEH[t.idx % TASBEEH.length]) + '</div>' +
        '<div class="meta">اليوم: ' + A.arNum(t.count) + ' تسبيحة</div>' +
      '</div>' + A.ring(pct, 84, 8, '#F2C96D', 'rgba(255,255,255,.2)', inner) + '</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;margin-top:12px">' +
        '<button class="btn-ghost" data-act="tasbeehReset" data-arg="[]">صفّر</button>' +
        '<button class="btn-gold" style="margin-top:0;flex:1" data-act="tasbeehTap" data-arg="[]">سبّح</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-top:10px;overflow-x:auto">' +
        ['سبحان الله', 'الحمد لله', 'الله أكبر'].map(function (x) {
          return '<button class="btn-ghost" style="flex:none;font-size:12px;padding:7px 12px" data-act="tasbeehPick" data-arg="[&quot;' + x + '&quot;]">' + x + '</button>';
        }).join('') +
      '</div></div>';
  }

  var AYA_PICKS = [[2, 255], [2, 286], [3, 173], [13, 28], [94, 5], [65, 3], [2, 152], [39, 53], [40, 60], [29, 69],
    [8, 46], [16, 97], [21, 87], [12, 87], [14, 7], [2, 186], [10, 62], [33, 41], [51, 56], [55, 13]];

  function ayahToday() {
    var d = new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    var n = Math.floor((d - start) / 86400000);
    var pick = AYA_PICKS[n % AYA_PICKS.length];
    var su = pick[0] - 1, ay = pick[1] - 1;
    var arr = window.QURAN && window.QURAN.a[su];
    if (!arr || !arr[ay]) return null;
    return { s: su, a: ay, text: arr[ay], name: (App._.normName || function (x) { return x; })(window.QURAN.s[su][0]) };
  }

  function ayahCard() {
    var t = ayahToday();
    if (!t) return '';
    return '<div class="card" style="cursor:pointer" data-act="mushafOpenAt" data-arg="' + App._.esc(JSON.stringify([t.s,t.a])) + '">' +
      '<div class="card-h" style="margin-bottom:6px"><h3 style="font-size:15px">آية اليوم</h3>' +
      '<span style="display:flex;align-items:center;gap:8px"><span class="pill p-tag">' + A.esc(t.name) + ' ' + A.arNum(t.a + 1) + '</span>' +
      '<button class="mini-ic" aria-label="' + A.esc(A.t('مشاركة كصورة')) + '" data-act="shareAyahCard" data-arg="' + A.esc(JSON.stringify([t.text, t.name + ' ' + (t.a + 1)])) + '">' + A.IC.share + '</button></span></div>' +
      '<div class="quran-text daily-ayah-text" lang="ar">' + A.esc(t.text) + '</div>' +
      '<div class="muted" style="font-size:11.5px;text-align:center;margin-top:8px">عرض التفسير والاستماع إلى التلاوة</div></div>';
  }

  /* the square next to the greeting carries the app mark (the crescent),
     drawn from the same logo the app icon is made of */
  App.screens.home = function () {
    var el = document.getElementById('s-home');
    /* «آية اليوم» بتحتاج بيانات القرآن، وهي بتتحمّل عند الطلب. لو لسه مش
       محمّلة بنطلبها هنا وبعدها نعيد رسم الرئيسية (لو لسه هي الظاهرة). */
    if (!window.QURAN && App.ensureData) {
      App.ensureData('quran').then(function () {
        var on = document.querySelector('.screen.on');
        if (on && on.id === 's-home') { try { App.render(); } catch (e) {} }
      });
    }
    el.innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.dateLabel() + '</div><h1>' + greeting() + '</h1></div>' +
      '<div class="hdr-r"><button class="round-btn" data-act="searchOpen" data-arg="[]" aria-label="' + A.esc(A.t('بحث في كل حاجة')) + '">' + A.IC.search + '</button>' +
      '<div class="brand" aria-hidden="true"><div class="avatar"><img src="img/avatar-logo.png" alt=""></div><div class="brand-nm">رفيق</div></div></div></div>' +
      /* الرئيسية: كارت الصلاة والأوقات الستة، وبعده شبكة الاختصارات، وبعدهم
         آية اليوم وحديث اليوم — وبس. أي كارت تاني اتشال بطلب خالد (٢٥ ديسمبر). */
      heroHTML() + tilesHTML() + ayahCard() + (App.hadithCard ? App.hadithCard() : '');
  };
})();
/* Khaled Yousry — tasks, quran, goals */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var filter = 'today';

  /* ---------- task row ---------- */
  A.taskRow = function (t, compact) {
    var pr = { high: ['p-high', 'عالية'], mid: ['p-mid', 'مهم'], low: ['p-low', 'عادي'] }[t.p] || ['p-low', 'عادي'];
    var meta = '<div class="task-meta"><span>' + (A.fmtClock(t.time) || '—') + '</span><span>·</span>' +
      '<span class="pill ' + pr[0] + '">' + pr[1] + '</span>' +
      (t.tag ? '<span class="pill p-tag">' + A.esc(t.tag) + '</span>' : '') + '</div>';
    return '<div class="task' + (t.done ? ' done' : '') + '">' +
      '<div class="txt" data-act="toggleTask" data-arg="[&quot;' + t.id + '&quot;]">' + A.esc(t.t) + (compact ? '' : meta) + '</div>' +
      '<button class="task-more" data-act="taskSheet" data-arg="[&quot;' + t.id + '&quot;]" aria-label="خيارات">⋯</button>' +
      '<div class="cb' + (t.done ? ' on' : '') + '" data-act="toggleTask" data-arg="[&quot;' + t.id + '&quot;]">' + A.IC.check.replace('stroke-width="1.9"', 'stroke-width="2.6"') + '</div>' +
      '</div>';
  };

  App.toggleTask = function (id) {
    var s = S();
    for (var i = 0; i < s.tasks.length; i++) {
      if (s.tasks[i].id === id) {
        s.tasks[i].done = !s.tasks[i].done;
        s.tasks[i].doneDate = s.tasks[i].done ? A.today() : '';
        if (s.tasks[i].done) { try { App.haptic(20); } catch (e) {} }
        if (!s.taskHistory) s.taskHistory = {};
        var hd = A.today();
        s.taskHistory[hd] = Math.max(0, (s.taskHistory[hd] || 0) + (s.tasks[i].done ? 1 : -1));
      }
    }
    A.save(); A.render();
  };

  /* المهام المتكررة ترجع تاني كل يوم / كل أسبوع */
  /* التكرار بقى كائن {kind,days,n,until} مش نص، وكان التصفير لسه بيقارن
     نص فالمهمة المتكررة كانت تفضل «خلصت» للأبد. بنقرا الشكلين. */
  function repOf(x) {
    var r = x && x.rep;
    if (!r) return { kind: 'none', days: [], n: 1, until: '' };
    if (typeof r === 'string') return { kind: r, days: [], n: 1, until: '' };
    return { kind: r.kind || 'none', days: Array.isArray(r.days) ? r.days : [], n: Math.max(1, parseInt(r.n, 10) || 1), until: r.until || '' };
  }
  App.rollover = function () {
    var s = S(), t = A.today(), changed = false;
    var todayDow = new Date(t + 'T12:00:00').getDay();
    for (var i = 0; i < s.tasks.length; i++) {
      var x = s.tasks[i];
      var r = repOf(x);
      if (r.kind === 'none') continue;
      if (r.until && t > r.until) continue;
      if (!x.done) {
        /* المهمة المتكررة بترجع لليوم الجديد حتى لو مخلّصتش: التاريخ بيتقدّم */
        if (x.date && x.date < t) { x.date = t; x.d = 'today'; changed = true; }
        continue;
      }
      var since = x.doneDate ? Math.round((new Date(t + 'T12:00:00') - new Date(x.doneDate + 'T12:00:00')) / 86400000) : 999;
      var again = false;
      if (r.kind === 'daily') again = x.doneDate !== t;
      else if (r.kind === 'weekly') {
        if (r.days.length) again = x.doneDate !== t && r.days.indexOf(todayDow) >= 0;
        else again = since >= 7;
      } else if (r.kind === 'monthly') again = since >= 28;
      else if (r.kind === 'every_n') again = since >= r.n;
      if (again) {
        x.done = false;
        x.doneDate = '';
        if (x.date && x.date < t) x.date = t;
        x.d = 'today';
        changed = true;
      }
    }
    if (changed) save();
  };

  /* ---------- tasks screen ---------- */
  var searchQ = '';
  var tagFilter = '';
  App.screens.tasks = function () {
    var s = S();
    var el = document.getElementById('s-tasks');
    if (!s.tasks) s.tasks = [];
    var todayTasks = s.tasks.filter(function (t) { return t.d === 'today'; });
    var doneN = todayTasks.filter(function (t) { return t.done; }).length;
    var pct = todayTasks.length ? doneN / todayTasks.length : 0;

    var chips = [['today', 'اليوم'], ['tomorrow', 'غدًا'], ['week', 'الأسبوع'], ['all', 'الكل']];
    var chipH = '<div class="chips">' + chips.map(function (c) {
      return '<button class="chip' + (filter === c[0] ? ' on' : '') + '" data-act="taskFilter" data-arg="[&quot;' + c[0] + '&quot;]">' + c[1] + '</button>';
    }).join('') + '</div>';

    /* tags */
    var tags = {};
    for (var q = 0; q < s.tasks.length; q++) if (s.tasks[q].tag) tags[s.tasks[q].tag] = (tags[s.tasks[q].tag] || 0) + 1;
    var tagKeys = Object.keys(tags);
    var tagH = tagKeys.length ? '<div class="chips">' +
      '<button class="chip' + (tagFilter === '' ? ' on' : '') + '" data-act="taskTag" data-arg="[&quot;&quot;]">كل المشاريع</button>' +
      tagKeys.map(function (k) {
        return '<button class="chip' + (tagFilter === k ? ' on' : '') + '" data-act="taskTag" data-arg="[&quot;' + k + '&quot;]">' + A.esc(k) + ' ' + A.arNum(tags[k]) + '</button>';
      }).join('') + '</div>' : '';

    /* week bars */
    var hist = s.taskHistory || {};
    var bars = '';
    /* أسبوع التقويم نفسه: من الأحد للسبت، زي شبكة الشهر اللي تحت */
    var wkNow = new Date();
    var wkStart = A.addDays(wkNow, -wkNow.getDay());
    for (var d = 0; d < 7; d++) {
      var day = A.ymd(A.addDays(wkStart, d));
      var n = hist[day] || 0;
      var hgt = n ? Math.min(34, 10 + n * 7) : 4;
      bars += '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">' +
        '<div style="width:100%;height:34px;display:flex;align-items:flex-end"><i style="display:block;width:100%;height:' + hgt +
        'px;border-radius:5px;background:' + (n ? 'var(--teal)' : 'var(--line)') + '"></i></div>' +
        '<span style="font-size:10px;color:var(--muted);font-weight:700">' + A.dayLetter((new Date(day + 'T12:00:00')).getDay()) + '</span></div>';
    }
    var weekTotal = 0;
    for (var w = 0; w < 7; w++) weekTotal += hist[A.ymd(A.addDays(new Date(), -w))] || 0;

    var body = '';
    var groups = filter === 'all'
      ? [['today', 'اليوم'], ['tomorrow', 'غدًا'], ['week', 'الأسبوع']]
      : [[filter, '']];
    var sq = searchQ.trim();
    for (var g = 0; g < groups.length; g++) {
      var key = groups[g][0];
      var list = s.tasks.filter(function (t) {
        if (t.d !== key) return false;
        if (tagFilter && t.tag !== tagFilter) return false;
        if (sq && t.t.indexOf(sq) < 0) return false;
        return true;
      });
      if (!list.length) continue;
      if (groups.length > 1) {
        body += '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 20px 4px">' +
          '<span style="font-size:16px;font-weight:800">' + groups[g][1] + '</span>' +
          '<span class="muted" style="font-size:12.5px">' + A.arNum(list.length) + ' مهام</span></div>';
      }
      body += '<div class="card" style="padding:6px 16px">';
      for (var i = 0; i < list.length; i++) body += A.taskRow(list[i], false);
      body += '</div>';
    }
    if (!body) {
      body = '<div class="card">' + (sq || tagFilter
        ? App.emptyAct('لم يُعثر على نتائج لهذا البحث.', 'جرّب كلمة أخرى أو أزِل عامل التصفية.')
        : App.emptyAct('لا توجد مهام هنا.', '', 'إضافة مهمة', 'App.fab()')) + '</div>';
    }

    el.innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(todayTasks.length) + ' مهام اليوم · أُنجز ' + A.arNum(doneN) + '</div>' +
      '<h1>مهامي</h1></div><div class="round-btn">' + A.IC.check + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>إنجاز اليوم</h3>' +
      '<span style="font-size:15px;font-weight:800;color:var(--teal)">' + A.arNum(doneN) + ' من ' + A.arNum(todayTasks.length) + '</span></div>' +
      '<div class="bar"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div>' +
      '<div style="display:flex;gap:7px;margin-top:14px;align-items:flex-end">' + bars + '</div>' +
      '<div class="muted" style="font-size:12px;margin-top:8px">أُنجز ' + A.arNum(weekTotal) + ' مهمة في آخر ٧ أيام</div></div>' +
      '<div style="padding:4px 18px 0"><input class="search" placeholder="ابحث عن مهمة…" value="' + A.esc(searchQ) + '" oninput="App.taskSearch(this.value)"></div>' +
      chipH + tagH + body +
      '<div style="height:12px"></div>';
  };

  App.taskSearch = function (v) {
    searchQ = v;
    var el = document.getElementById('s-tasks');
    var pos = 0;
    var old = el.querySelector('.search');
    if (old) pos = old.selectionStart || 0;
    App.screens.tasks();
    var inp = el.querySelector('.search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {} }
  };
  App.taskTag = function (k) { tagFilter = k; A.render(); };

  App.taskFilter = function (f) { filter = f; A.render(); };

  /* ---------- add task sheet ---------- */
  var draft = { p: 'mid', d: 'today' };
  App.fab = function () {
    if (A.current() === 'goals') return App.addGoalSheet();
    if (A.current() === 'habits' && App.addHabitSheet) return App.addHabitSheet();
    if (A.current() === 'board' && App.addBoardSheet) return App.addBoardSheet();
    if (A.current() === 'library' && App.addBookSheet) return App.addBookSheet();
    if (A.current() === 'expenses' && App.addExpenseSheet) return App.addExpenseSheet();
    draft = { p: 'mid', d: 'today', rep: 'none' };
    A.openSheet('<h3>مهمة جديدة</h3>' +
      '<input type="text" id="nt" placeholder="اكتب المهمة…" autocomplete="off">' +
      '<div style="font-size:13px;font-weight:700;margin:2px 0 6px">الأهمية</div>' +
      '<div class="row2" id="pOpts">' +
        ['high|عالية', 'mid|مهمة', 'low|عادية'].map(function (x) {
          var v = x.split('|');
          return '<button class="opt' + (v[0] === 'mid' ? ' on' : '') + '" data-p="' + v[0] + '" data-act="pickP" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
        }).join('') + '</div>' +
      '<div style="font-size:13px;font-weight:700;margin:2px 0 6px">اليوم</div>' +
      '<div class="row2" id="dOpts">' +
        ['today|اليوم', 'tomorrow|غدًا', 'week|الأسبوع'].map(function (x) {
          var v = x.split('|');
          return '<button class="opt' + (v[0] === 'today' ? ' on' : '') + '" data-d="' + v[0] + '" data-act="pickD" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
        }).join('') + '</div>' +
      '<div style="font-size:13px;font-weight:700;margin:2px 0 6px">متكررة؟</div>' +
      '<div class="row2" id="rOpts">' +
        ['none|غير متكررة', 'daily|كل يوم', 'weekly|كل أسبوع'].map(function (x) {
          var v = x.split('|');
          return '<button class="opt' + (v[0] === 'none' ? ' on' : '') + '" data-r="' + v[0] + '" data-act="pickR" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
        }).join('') + '</div>' +
      '<input type="text" id="ntime" placeholder="الوقت (مثال 18:00) — اختياري">' +
      '<input type="text" id="ntag" placeholder="مشروع أو وسم (اختياري) — مثلاً محتوى">' +
      '<button class="go" data-act="saveTask" data-arg="[]">حفظ المهمة</button>');
    setTimeout(function () { var i = document.getElementById('nt'); if (i) i.focus(); }, 60);
  };
  App.pickP = function (b) {
    draft.p = b.getAttribute('data-p');
    var all = document.querySelectorAll('#pOpts .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };
  App.pickR = function (b) {
    draft.rep = b.getAttribute('data-r');
    var all = document.querySelectorAll('#rOpts .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };
  App.pickD = function (b) {
    draft.d = b.getAttribute('data-d');
    var all = document.querySelectorAll('#dOpts .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };
  /* «اليوم/غدًا/الأسبوع» بتتحوّل لتاريخ حقيقي، عشان الشاشات اللي بتقرا
     date (زي شاشة المهام الجديدة) تلاقي المهمة في يومها الصح */
  function dateFromD(d) {
    if (d === 'tomorrow') return A.ymd(A.addDays(new Date(), 1));
    if (d === 'week') return '';
    return A.today();
  }
  App.saveTask = function () {
    var txt = (document.getElementById('nt').value || '').trim();
    if (!txt) { A.toast('أدخل نص المهمة أولًا'); return; }
    var time = (document.getElementById('ntime').value || '').trim() || '—';
    var tg = (document.getElementById('ntag').value || '').trim();
    var s = S();
    var repKind = draft.rep || 'none';
    s.tasks.push({ id: A.id(), t: txt, d: draft.d, date: dateFromD(draft.d), done: false, p: draft.p, time: time, tag: tg,
      rep: { kind: repKind, days: [], n: 1, until: '' }, starred: false, notes: '', attachments: [], categoryId: '', due: '' });
    A.save(); A.closeSheet();
    if (filter !== 'all' && filter !== draft.d) filter = draft.d;
    A.render(); A.toast('أُضيفت');
  };

  /* ---------- task options ---------- */
  App.taskSheet = function (tid) {
    var s = S(), t = null;
    for (var i = 0; i < s.tasks.length; i++) if (s.tasks[i].id === tid) t = s.tasks[i];
    if (!t) return;
    draft = { p: t.p || 'mid', d: t.d || 'today' };
    A.openSheet('<h3>خيارات المهمة</h3>' +
      '<input type="text" id="nt" value="' + A.esc(t.t) + '" autocomplete="off">' +
      '<input type="text" id="ntime" value="' + (t.time && t.time !== '—' ? A.esc(t.time) : '') + '" placeholder="الوقت (مثال 18:00) — اختياري">' +
      '<div style="font-size:13px;font-weight:700;margin:4px 0 6px">الأهمية</div>' +
      '<div class="row2" id="pOpts">' +
        ['high|عالية', 'mid|مهمة', 'low|عادية'].map(function (x) {
          var v = x.split('|');
          return '<button class="opt' + (v[0] === draft.p ? ' on' : '') + '" data-p="' + v[0] + '" data-act="pickP" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
        }).join('') + '</div>' +
      '<div style="font-size:13px;font-weight:700;margin:4px 0 6px">اليوم</div>' +
      '<div class="row2" id="dOpts">' +
        ['today|اليوم', 'tomorrow|غدًا', 'week|الأسبوع'].map(function (x) {
          var v = x.split('|');
          return '<button class="opt' + (v[0] === draft.d ? ' on' : '') + '" data-d="' + v[0] + '" data-act="pickD" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
        }).join('') + '</div>' +
      '<button class="go" data-act="saveTaskEdit" data-arg="[&quot;' + tid + '&quot;]">حفظ التعديل</button>' +
      '<button class="go ghost" style="margin-top:8px;color:#C4574A" data-act="deleteTask" data-arg="[&quot;' + tid + '&quot;]">حذف المهمة</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };
  App.saveTaskEdit = function (tid) {
    var s = S(), t = null;
    for (var i = 0; i < s.tasks.length; i++) if (s.tasks[i].id === tid) t = s.tasks[i];
    if (!t) return;
    var txt = (document.getElementById('nt').value || '').trim();
    if (!txt) { A.toast('أدخل نص المهمة أولًا'); return; }
    t.t = txt;
    t.time = (document.getElementById('ntime').value || '').trim() || '—';
    t.p = draft.p;
    if (draft.d && draft.d !== t.d) { t.d = draft.d; t.date = dateFromD(draft.d); }
    A.save(); A.closeSheet(); A.render(); A.toast('تم التعديل');
  };
  App.deleteTask = function (tid) {
    var s = S();
    s.tasks = s.tasks.filter(function (x) { return x.id !== tid; });
    A.save(); A.closeSheet(); A.render(); A.toast('حُذفت');
  };

  /* ---------- goals ---------- */
  App.screens.goals = function () {
    var s = S();
    if (!s.goals) s.goals = [];
    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(s.goals.length) + ' أهداف قيد الإنجاز</div><h1>أهدافي</h1></div>' +
      '<div class="round-btn">' + A.IC.target + '</div></div>';
    if (!s.goals.length) {
      h += '<div class="card">' + App.emptyAct('لا توجد أهداف بعد.', 'اضغط + لإضافة هدف، ثم قسّمه إلى خطوات صغيرة.', 'إضافة هدف', 'App.fab()') + '</div>';
    }
    for (var i = 0; i < s.goals.length; i++) {
      var g = s.goals[i];
      if (!g.steps) g.steps = [];
      var pct = Math.min(1, g.now / Math.max(1, g.target));
      var stepsDone = g.steps.filter(function (x) { return x.done; }).length;
      var stepsH = '';
      for (var k = 0; k < g.steps.length; k++) {
        stepsH += '<div class="task" style="padding:7px 0">' +
          '<div class="txt" style="font-size:13.5px' + (g.steps[k].done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + A.esc(g.steps[k].t) + '</div>' +
          '<button class="cb small' + (g.steps[k].done ? ' on' : '') + '" data-act="goalStepToggle" data-arg="' + App._.esc(JSON.stringify([i,k])) + '">' + A.IC.check + '</button>' +
          '<button class="task-more" data-act="goalStepDel" data-arg="' + App._.esc(JSON.stringify([i,k])) + '">×</button></div>';
      }
      h += '<div class="card"><div class="card-h" style="margin-bottom:6px">' +
        '<h3 style="font-size:15.5px">' + A.esc(g.t) + '</h3>' +
        '<span dir="ltr" style="font-size:13.5px;font-weight:800;color:var(--teal)">' + g.now + ' / ' + g.target + '</span></div>' +
        '<div class="bar"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div>' +
        '<div style="display:flex;gap:8px;margin-top:12px">' +
          '<button class="btn-line" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + App._.esc(JSON.stringify([i,-1])) + '">−</button>' +
          '<button class="btn-teal" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + App._.esc(JSON.stringify([i,1])) + '">+</button>' +
          '<button class="btn-line" style="padding:9px 12px" data-act="goalAddStep" data-arg="' + App._.esc(JSON.stringify([i])) + '">+ خطوة</button>' +
          '<button class="btn-line" style="padding:9px 12px;color:#C4574A" data-act="goalDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button>' +
        '</div>' +
        (g.steps.length ? '<div style="margin-top:10px"><div class="muted" style="font-size:11.5px;font-weight:700;margin-bottom:2px">الخطوات (' +
          A.arNum(stepsDone) + ' من ' + A.arNum(g.steps.length) + ')</div>' + stepsH + '</div>' : '') +
        '</div>';
    }
    document.getElementById('s-goals').innerHTML = h + '<div style="height:12px"></div>';
  };

  App.goalStepToggle = function (i, k) {
    var g = S().goals[i]; if (!g || !g.steps[k]) return;
    g.steps[k].done = !g.steps[k].done;
    A.save(); A.render();
  };
  App.goalStepDel = function (i, k) {
    var g = S().goals[i]; if (!g) return;
    g.steps.splice(k, 1);
    A.save(); A.render();
  };
  App.goalAddStep = function (i) {
    var g = S().goals[i]; if (!g) return;
    A.openSheet('<h3>خطوة جديدة</h3><input type="text" id="gst" placeholder="خطوة صغيرة تقرّبك من الهدف…">' +
      '<button class="go" data-act="saveGoalStep" data-arg="' + App._.esc(JSON.stringify([i])) + '">حفظ</button>');
    setTimeout(function () { var el = document.getElementById('gst'); if (el) el.focus(); }, 60);
  };
  App.saveGoalStep = function (i) {
    var g = S().goals[i]; if (!g) return;
    var t = (document.getElementById('gst').value || '').trim();
    if (!t) { A.toast('اكتب الخطوة'); return; }
    if (!g.steps) g.steps = [];
    g.steps.push({ t: t, done: false });
    A.save(); A.closeSheet(); A.render();
  };
  App.goalDelete = function (i) {
    var g = S().goals[i]; if (!g) return;
    A.openSheet('<h3>حذف هدف</h3><div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">سيؤدي هذا إلى حذف «' +
      A.esc(g.t) + '» وكل خطواته.</div>' +
      '<button class="go" style="background:#C4574A" data-act="goalDeleteYes" data-arg="' + App._.esc(JSON.stringify([i])) + '">احذف</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };
  App.goalDeleteYes = function (i) {
    S().goals.splice(i, 1);
    A.save(); A.closeSheet(); A.render(); A.toast('تم الحذف');
  };

  App.goalStep = function (i, n) {
    var g = S().goals[i]; if (!g) return;
    g.now = Math.max(0, g.now + n); A.save(); A.render();
  };
  App.addGoalSheet = function () {
    A.openSheet('<h3>هدف جديد</h3>' +
      '<input type="text" id="gt" placeholder="اسم الهدف…">' +
      '<input type="number" id="gn" placeholder="القيمة المستهدفة؟" inputmode="numeric">' +
      '<button class="go" data-act="saveGoal" data-arg="[]">حفظ الهدف</button>');
    setTimeout(function () { var i = document.getElementById('gt'); if (i) i.focus(); }, 60);
  };
  App.saveGoal = function () {
    var t = (document.getElementById('gt').value || '').trim();
    var n = parseInt(document.getElementById('gn').value, 10);
    if (!t) { A.toast('اكتب اسم الهدف'); return; }
    S().goals.push({ id: A.id(), t: t, now: 0, target: (n > 0 ? n : 10) });
    A.save(); A.closeSheet(); A.render(); A.toast('أُضيف');
  };
})();
/* Khaled Yousry — adhkar, prayer, more */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var CATS = [['morning', 'الصباح'], ['evening', 'المساء'], ['night', 'النوم'], ['after', 'بعد الصلاة']];
  function catLabel(id) { return A.t(id === 'morning' ? 'الصباح' : id === 'evening' ? 'المساء' : id === 'night' ? 'النوم' : 'بعد الصلاة'); }
  var cat = null, idx = 0;

  function catNow() {
    if (!cat) cat = new Date().getHours() >= 16 ? 'evening' : 'morning';
    return cat;
  }
  function dayRec() {
    var s = S(), d = A.today();
    if (!s.adhkar[d]) s.adhkar[d] = {};
    var c = catNow();
    if (!s.adhkar[d][c]) s.adhkar[d][c] = { done: [], reps: {} };
    return s.adhkar[d][c];
  }
  function listFor(c) { return window.ADHKAR[c] || []; }

  /* ترجمة نصوص الأذكار: بتوصل من تاسك التطبيق في data/i18n-content.js عشان
     النص يبقى واحد في التطبيق والموقع. لو الترجمة لسه ما وصلتش، النص العربي
     بيفضل ظاهر — مفيش نص مخترع. الآيات القرآنية بتفضل عربي دايمًا: أي ذكر
     مالوش ترجمة في الملف بيتعرض عربي (وده اللي بيحصل مع آية الكرسي والمعوذتين).
     الشكل المدعوم:
       I18N_CONTENT.adhkar[lang]["القسم:رقم"] = "نص"  أو  {x:"نص", v:"فضل"}
     وكمان ADHKAR_I18N[lang] بنفس المفاتيح، لو الملف نزل بالاسم ده. */
  /* الأذكار اللي نصّها قرآن (آية الكرسي، أول البقرة في المساء، المعوذتين…):
     بتفضل عربي في كل اللغات — استثناء خالد الوحيد. حتى لو ملف الترجمة فيه
     سطر ليها، السطر ده مبيتستخدمش. */
  var QURAN_DHIKR = {
    'morning:0': 1, 'morning:1': 1, 'morning:2': 1, 'morning:3': 1,
    'evening:0': 1, 'evening:1': 1, 'evening:2': 1, 'evening:3': 1, 'evening:4': 1,
    'night:0': 1, 'after:3': 1
  };
  function isQuranDhikr(c, ix) { return !!QURAN_DHIKR[c + ':' + ix]; }

  function dhikrI18n(c, ix) {
    var L = A.lang ? A.lang() : 'ar';
    if (L === 'ar') return null;
    if (isQuranDhikr(c, ix)) return null;
    var key = c + ':' + ix;
    var pools = [
      window.I18N_CONTENT && window.I18N_CONTENT.adhkar && window.I18N_CONTENT.adhkar[L],
      window.ADHKAR_I18N && window.ADHKAR_I18N[L],
      window.I18N_CONTENT && window.I18N_CONTENT[L] && window.I18N_CONTENT[L].adhkar
    ];
    for (var i = 0; i < pools.length; i++) {
      var pool = pools[i];
      if (!pool) continue;
      var hit = pool[key] || pool[c + '_' + ix] || (pool[c] && pool[c][ix]);
      if (!hit) continue;
      if (typeof hit === 'string') return { x: hit, v: '' };
      if (hit.x || hit.v) return { x: hit.x || '', v: hit.v || '' };
    }
    return null;
  }
  A.dhikrI18n = dhikrI18n;

  /* قاموس الواجهة الحالي: ملف ترجمة المحتوى بيدخل فيه من i18n.js، فالنص العربي
     بيفتح بالمفتاح بتاعه. ده اللي بيخلّي كارت الذكر والقايمة يتترجموا بنفس
     القاموس بالظبط. */
  function trText(txt) {
    var L = A.lang ? A.lang() : 'ar';
    if (L === 'ar' || !txt) return '';
    var d = (window.I18N || {})[L];
    return (d && d[txt]) || '';
  }

  function progress(c) {
    var s = S(), d = A.today();
    var rec = (s.adhkar[d] && s.adhkar[d][c]) || { done: [], reps: {} };
    return { done: rec.done.length, total: listFor(c).length };
  }

  App.screens.adhkar = function () {
    var c = catNow(), items = listFor(c), rec = dayRec();
    if (idx >= items.length) idx = items.length - 1;
    if (idx < 0) idx = 0;
    var it = items[idx] || { x: '—', c: 1, v: '' };
    var reps = rec.reps[idx] || 0;
    var isDone = rec.done.indexOf(idx) >= 0;
    var p = progress(c);
    var catName = catLabel(c);   /* الاسم بلغة الواجهة مش عربي ثابت */

    var chipH = '<div class="chips">' + CATS.map(function (x) {
      return '<button class="chip' + (c === x[0] ? ' on' : '') + '" data-act="adhkarCat" data-arg="[&quot;' + x[0] + '&quot;]">' + catLabel(x[0]) + '</button>';
    }).join('') + '</div>';

    var inner = '<div style="font-size:13px;font-weight:800;color:var(--alt-accent,#2A8C70)">' + A.arNum(reps) + '/' + A.arNum(it.c) + '</div>';
    var acts = isDone
      ? '<div class="dhikr-act"><button class="btn-teal" data-act="adhkarNext" data-arg="[]">' + A.t('التالي') + '</button>' +
        '<span class="muted" style="font-size:13px">' + A.t('تم بحمد الله') + '</span></div>'
      : '<div class="dhikr-act">' +
        '<button class="btn-teal" data-act="adhkarRep" data-arg="[]">' + A.t('تسبيح / تم') + '</button>' +
        '<button class="btn-line" data-act="adhkarNext" data-arg="[]">' + A.t('لاحقًا') + '</button>' +
        A.ring(it.c ? reps / it.c : 0, 52, 5, 'var(--alt-accent,#2A8C70)', 'var(--alt-soft,#E7F2EC)', inner).replace('class="ring"', 'class="mini-ring"') +
        '</div>';

    var all = CATS.map(function (x) { return progress(x[0]); });
    var allDone = 0, allTotal = 0;
    for (var ai = 0; ai < all.length; ai++) { allDone += all[ai].done; allTotal += all[ai].total; }
    var ringPct = allTotal ? allDone / allTotal : 0;

    var h = '<div class="hdr"><div><div class="sub">' + A.t('أذكار') + ' ' + catName + ' · ' + A.t('أُنجز') + ' ' + A.arNum(p.done) + ' ' + A.t('من') + ' ' + A.arNum(p.total) + '</div>' +
      '<h1>' + A.t('أذكاري') + '</h1></div><div class="round-btn">' + A.IC.beads + '</div></div>' +
      '<div class="card" style="padding:13px 16px"><div style="display:flex;align-items:center;gap:14px">' +
        A.ring(ringPct, 62, 7, 'var(--alt-accent,#2A8C70)', 'var(--line)',
          '<div style="font-size:13px;font-weight:800;color:var(--teal)">' + A.arNum(Math.round(ringPct * 100)) + '%</div>').replace('class="ring"', 'class="ring" style="width:62px;height:62px"') +
        '<div style="flex:1"><div style="font-size:14px;font-weight:800">' + A.t('ورد أذكار اليوم') + '</div>' +
        '<div class="muted" style="font-size:12px;margin-top:2px">' + A.t('أُنجز') + ' ' + A.arNum(allDone) + ' ' + A.t('من') + ' ' + A.arNum(allTotal) + ' ' + A.t('ذكرًا موزّعة على أربعة أوقات') + '</div>' +
        '<div style="display:flex;gap:6px;margin-top:6px">' + CATS.map(function (x, xi) {
          return '<span class="pill ' + (all[xi].done >= all[xi].total && all[xi].total ? 'p-low' : 'p-tag') + '">' + x[1] + ' ' +
            A.arNum(all[xi].done) + '/' + A.arNum(all[xi].total) + '</span>';
        }).join('') + '</div></div>' +
      '</div></div>' + chipH;

    h += '<div class="dhikr-card" data-dhk="' + c + ':' + idx + '">' +
      '<div class="dhikr-top"><span>' + A.t('الذكر') + ' ' + A.arNum(idx + 1) + ' ' + A.t('من') + ' ' + A.arNum(items.length) + '</span>' +
      '<button class="mini-ic" aria-label="' + A.esc(A.t('مشاركة كصورة')) + '" data-act="shareNodeText" data-arg="#s-adhkar .dhikr-txt">' + A.IC.share + '</button>' +
      '<span class="dhikr-num">' + (it.c > 1 ? A.t('يُقال') + ' ' + A.arNum(it.c) + ' ' + A.t('مرات') : A.t('يُقال مرة')) + '</span></div>' +
      (function () {
        var quran = isQuranDhikr(c, idx);
        var tr = quran ? null : dhikrI18n(c, idx);
        var tx = quran ? it.x : ((tr && tr.x) || trText(it.x) || it.x);
        var tv = quran ? it.v : ((tr && tr.v) || trText(it.v) || it.v);
        var rtl = (tx === it.x);   /* النص العربي (آية أو ذكر بلا ترجمة) بيفضل من اليمين */
        var keep = quran ? ' data-keep-ar="1"' : '';
        var dir = rtl ? ' dir="rtl" style="text-align:right"' : ' dir="ltr" style="text-align:left"';
        return '<div class="dhikr-txt"' + keep + ' data-act="adhkarRep" data-arg="[]"' + dir + '>' + A.esc(tx) + '</div>' +
          (tv ? '<div class="dhikr-v"' + keep + dir + '>' + A.esc(tv) + '</div>' : '');
      })() +
      acts + '</div>';

    /* list of the category */
    h += '<div class="card" style="padding:8px 16px"><div class="card-h" style="margin:10px 0 4px"><h3 style="font-size:15px">' + A.t('كل الأذكار') + ' ' + catName + '</h3></div>';
    for (var i = 0; i < items.length; i++) {
      var dn = rec.done.indexOf(i) >= 0;
      h += '<div class="task" data-act="adhkarOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '" style="cursor:pointer">' +
        '<div class="txt" style="font-size:13.5px;color:' + (dn ? '#B4BDB8' : '#17241F') + '">' +
        (function () {
          var quran = isQuranDhikr(c, i);
          var t2 = quran ? null : dhikrI18n(c, i);
          var src = quran ? items[i].x : ((t2 && t2.x) || trText(items[i].x) || items[i].x);
          var keep = quran ? ' data-keep-ar="1"' : '';
          var dir = (src === items[i].x) ? ' dir="rtl"' : ' dir="ltr"';
          return '<span' + keep + dir + '>' + A.esc(src.length > 62 ? src.slice(0, 62) + '…' : src) + '</span>';
        })() + '</div>' +
        '<div class="cb' + (dn ? ' on' : '') + '">' + A.IC.check + '</div></div>';
    }
    h += '</div>';


    /* عدّاد التسبيح اتشال من هنا: مكانه شاشة المسبحة، واللي بيفضل رابط قراءة فقط */
    var mm = S().misbaha || {}, ml = (mm.log && mm.log[A.today()]) || {}, mToday = 0;
    for (var mk in ml) if (ml.hasOwnProperty(mk)) mToday += ml[mk];
    h += '<div class="card msb-card" data-act="go" data-arg="[&quot;tasbih&quot;]" style="cursor:pointer;margin-top:10px">' +
      '<div class="msb-card-ic">' + A.IC.icTasbih + '</div>' +
      '<div class="msb-card-t"><b>المسبحة</b><span>' + (mToday ? 'عدّيت النهارده ' + A.arNum(mToday) + ' تسبيحة' : 'افتح المسبحة وابدأ العدّ') + '</span></div>' +
      '<span class="mchev" style="color:var(--muted)">‹</span></div>';
    document.getElementById('s-adhkar').innerHTML = h + '<div style="height:14px"></div>';
  };

  App.adhkarCat = function (c) { cat = c; idx = 0; A.render(); };
  App.adhkarOpen = function (i) { idx = i; A.render(); };
  App.adhkarNext = function () {
    var items = listFor(catNow()), rec = dayRec();
    if (rec.done.indexOf(idx) < 0) { rec.done.push(idx); A.save(); }
    if (idx < items.length - 1) idx++;
    A.render();
  };
  App.adhkarRep = function () {
    var items = listFor(catNow()), rec = dayRec(), it = items[idx];
    if (!it) return;
    rec.reps[idx] = (rec.reps[idx] || 0) + 1;
    if (rec.reps[idx] >= it.c) {
      if (rec.done.indexOf(idx) < 0) rec.done.push(idx);
      A.save();
      if (idx < items.length - 1) idx++;
      A.render();
      A.toast('تم الذكر، تقبّل الله منك');
      return;
    }
    A.save();
    /* التسبيحة اللي مش آخر واحدة: بنحدّث الرقم والحلقة بس بدل ما نعيد رسم
       الشاشة كلها (رأس + كارت التقدّم + الشرائح + الذكر + قائمة ٣١ ذكرًا).
       إعادة الرسم الكاملة كانت بتعمل long task ٨٠–١٧٠ms على موبايل بطيء،
       فالتسبيح كان بيحسّ إنه متأخر. */
    if (!patchReps(rec.reps[idx], it)) A.render();
  };

  /* تحديث عدّاد الذكر في مكانه: نص الحلقة + قوسها */
  function patchReps(reps, it) {
    var host = document.getElementById('s-adhkar');
    if (!host) return false;
    var ringEl = host.querySelector('.dhikr-card .mini-ring');
    if (!ringEl) return false;
    var cEl = ringEl.querySelector('.c');
    if (cEl) cEl.textContent = A.arNum(reps) + '/' + A.arNum(it.c);
    var arc = ringEl.querySelectorAll('svg circle')[1];
    if (arc && it.c) {
      var r = +arc.getAttribute('r') || 0, len = 2 * Math.PI * r;
      var pct = Math.max(0, Math.min(1, reps / it.c));
      arc.setAttribute('stroke-dashoffset', (len * (1 - pct)).toFixed(1));
    }
    return true;
  }

  /* ---------- tasbeeh ---------- */
  App.tasbeehTap = function () {
    var t = S().tasbeeh;
    if (t.date !== A.today()) { t.date = A.today(); t.count = 0; }
    t.count++; A.save(); A.render();
  };
  App.tasbeehReset = function () { var t = S().tasbeeh; t.count = 0; A.save(); A.render(); };
  App.tasbeehPick = function (name) {
    var i = window.TASBEEH.indexOf(name);
    if (i >= 0) { S().tasbeeh.idx = i; A.save(); A.render(); }
  };

  /* ---------- prayer ---------- */
  App.screens.prayer = function () {
    var pi = A.prayerInfo();
    var rows = '';
    for (var i = 0; i < pi.list.length; i++) {
      var p = pi.list[i];
      var isNext = p.k === pi.next.k;
      var icon = p.k === 'fajr' || p.k === 'isha' ? A.IC.moon : (p.k === 'sunrise' ? A.IC.sun : A.IC.sun);
      rows += '<div class="prow' + (isNext ? ' next' : '') + '">' +
        '<span class="n">' + icon + (isNext ? '<span class="dot"></span>' : '') + p.n + '</span>' +
        '<span class="v">' + (isNext ? '<span class="badge-now">' + t('التالية') + '</span>' : '') + A.fmtT(p.h) + '</span></div>';
    }
    var q = A.qiblaDeg();
    var dirs = [t('شمال'), t('شمال شرقي'), t('شرق'), t('جنوب شرقي'), t('جنوب'), t('جنوب غربي'), t('غرب'), t('شمال غربي')];
    var dir = dirs[Math.round(q / 45) % 8];

    document.getElementById('s-prayer').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.city().n + ' · ' + A.dateLabel() + '</div><h1>مواقيت الصلاة</h1></div>' +
      '<div class="round-btn">' + A.IC.chev + '</div></div>' +
      '<div class="hero">' +
        '<div class="hero-top"><div><div class="lbl">الصلاة التالية</div><div class="name">' + pi.next.n + '</div>' +
        '<div class="time">' + A.fmtT(pi.next.h) + '</div></div>' +
        A.ring(1 - pi.pct, 104, 9, '#F2C96D', 'rgba(255,255,255,.22)',
          '<div class="big">' + A.arNum(pi.mins) + '</div><div class="small">دقيقة</div>') + '</div>' +
        '<div class="hero-bot"><div class="chip-light">' + pi.prev.n + ' ' + A.fmtT(pi.prev.h) + '</div>' +
        '<div class="loc">' + A.IC.pin + '<span>' + A.city().n + '</span></div></div>' +
      '</div>' +
      '<div class="plist">' + rows + '</div>' +
      '<div class="card"><div class="card-h"><h3>اتجاه القبلة</h3>' +
        '<span class="pill p-low">' + dir + '</span></div>' +
        '<div class="compass"><div class="dial"></div>' +
          '<div class="tip">شمال</div>' +
          '<div class="needle"><i style="transform:rotate(' + q.toFixed(1) + 'deg)"></i></div>' +
          '<div class="cen"></div>' +
          '<div class="kaaba" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(' + q.toFixed(1) + 'deg) translateY(-52px)"></div>' +
          '<div style="position:absolute;top:50%;right:6px;transform:translateY(-50%);font-size:10.5px;color:#8C9A93">شرق</div>' +
          '<div style="position:absolute;top:50%;left:6px;transform:translateY(-50%);font-size:10.5px;color:#8C9A93">غرب</div>' +
          '<div style="position:absolute;bottom:5px;left:50%;transform:translateX(-50%);font-size:10.5px;color:#8C9A93">جنوب</div></div>' +
        '<div class="qibla-deg">' + A.arNum(Math.round(q)) + ' <span style="font-size:15px;font-weight:700;color:#8C9A93">درجة</span></div>' +
        '<div class="qibla-hint">ضع الهاتف على سطح مستوٍ وحرّكه حتى يشير السهم إلى الكعبة. استعن باتجاه الشمال لضبط وضع الهاتف.</div></div>' +
      '<div class="card"><div class="card-h"><h3>حساب المواقيت</h3></div>' +
        '<div class="srow"><span>المدينة</span><select onchange="App.setCity(this.value)">' +
        '<option value=""' + ((!S().settings.city || !A.CITIES[S().settings.city]) ? ' selected' : '') + '>' +
          'عاصمة بلدي (تلقائي) — ' + city().n + '</option>' +
        Object.keys(A.CITIES).map(function (k) {
          return '<option value="' + k + '"' + (S().settings.city === k ? ' selected' : '') + '>' + A.CITIES[k].n + '</option>';
        }).join('') + '</select></div>' +
        '<div class="srow"><span>طريقة الحساب</span><select onchange="App.setMethod(this.value)">' +
        Object.keys(window.Prayer.METHODS).map(function (k) {
          return '<option value="' + k + '"' + (S().settings.method === k ? ' selected' : '') + '>' + window.Prayer.METHODS[k].name + '</option>';
        }).join('') + '</select></div>' +
      '</div>' +
      '<div class="card" style="background:#FBF6EA"><div class="muted" style="font-size:13px;line-height:1.9">' +
      'تُحسب مواقيت الصلاة على الهاتف من دون اتصال بالإنترنت.</div></div>' +
      '<div style="height:14px"></div>';
  };

  /* picking a city is a decision about where the times come from: it takes over
     from the phone's position instead of being ignored while the GPS is on */
  App.setCity = function (k) {
    var st = S().settings;
    st.city = k; st.gps = false; st.locating = false; st.locState = '';
    A.save();
    if (App.syncNative) App.syncNative();
    A.render();
  };
  App.setMethod = function (k) { S().settings.method = k; A.save(); A.render(); };

  /* ---------- boot ---------- */
  /* The UI face (Tajawal) has no glyph for two Uthmani marks that appear in the
     surah names: U+06E1 (small high dotless head of khah, a sukun in the Uthmani
     hand) and U+0671 (alef wasla). Left alone they draw as empty boxes in chips,
     the slider bubble and the surah list, so the names carry their plain
     equivalents instead. The mushaf page text is not touched. */
  function fixNames() {
    var S2 = window.QURAN && window.QURAN.s;
    if (!S2) return;
    for (var i = 0; i < S2.length; i++) {
      var n = S2[i][0];
      if (typeof n === 'string' && /[\u06E1\u0671]/.test(n)) {
        S2[i][0] = n.replace(/\u06E1/g, '\u0652').replace(/\u0671/g, '\u0627');
      }
    }
  }

  /* القايمة اتقصّت من ٤٣ قارئًا لـ١٦، والإعداد المحفوظ بيخزّن رقم القارئ في
     القايمة مش اسمه — فمن غير الترحيل ده اختيار القارئ كان هيتحوّل لقارئ تاني.
     بنحوّل الرقم القديم لاسم المجلد مرة واحدة، وبنحفظ المجلد معاه، وبعد كده
     المجلد هو اللي بيثبت الاختيار حتى لو ترتيب القايمة اتغيّر تاني. */
  function migrateReciter(st) {
    try {
      if (!st || !st.settings) return;
      var list = (window.App && App.RECITERS) || [];
      if (!list.length) return;
      var dir = st.settings.reciterDir, i;
      if (!dir) {
        var legacy = ((window.App && App.LEGACY_RECITER_DIRS) || [])[st.settings.reciter | 0];
        var idx = -1;
        for (i = 0; i < list.length; i++) if (list[i].dir === legacy) { idx = i; break; }
        /* قارئ اتشال من القايمة: يرجع لأول قارئ بدل ما يقلب على واحد غلط */
        st.settings.reciter = idx < 0 ? 0 : idx;
        st.settings.reciterDir = list[st.settings.reciter].dir;
        A.save();
        return;
      }
      var j = -1;
      for (i = 0; i < list.length; i++) if (list[i].dir === dir) { j = i; break; }
      if (j >= 0 && j !== (st.settings.reciter | 0)) { st.settings.reciter = j; A.save(); }
      else if (j < 0) { st.settings.reciter = 0; st.settings.reciterDir = list[0].dir; A.save(); }
    } catch (e) {}
  }

  var SP0 = Date.now();
  function boot() {
    try { App.applyLang(); } catch (e) {}
    try { fixNames(); } catch (e) {}
    try { measureInsets(); } catch (e) {}
    try { App.rollover(); } catch (e) {}
    try { migrateReciter(A.state()); } catch (e) {}
    A.go('home');
    try { if (App.onboardGate) App.onboardGate(); } catch (e) {}
    /* شاشة البداية مبقتش تقفل لوحدها: التطبيق بيفضل وراها لحد ما المستخدم
       يدوس «اللَّهُمَّ صَلِّ…». لو الزرار اتداس قبل ما الـboot يخلص، العنصر
       بيكون اتشال خلاص وساعتها splashOff مش بيلاقي حاجة يعملها. */
    try { if (window.__atrSplashDone) splashOff(); } catch (e) {}

    var st = A.state();
    if (st._seeded) {
      st._seeded = false; A.save();
      setTimeout(function () { if (A.current() === 'home') A.toast('توجد أمثلة في أقسام التطبيق — يمكنك تعديلها أو حذفها'); }, 1200);
    }
    setInterval(function () {
      if (A.current() === 'home' || A.current() === 'prayer') A.render();
    }, 30000);
  }
  /* the opening screen holds for ~1.1s from the moment the code starts running,
     then fades out; it never waits on the network or on any data */
  try { performance.mark('app-start'); } catch (e) {}
  /* قياسات الإقلاع: App.perf() بترجع أرقام آخر تشغيل بالمللي ثانية */
  App.perf = function () {
    var out = {};
    try {
      var ms = performance.getEntriesByType('measure') || [];
      for (var i = 0; i < ms.length; i++) out[ms[i].name] = +ms[i].duration.toFixed(1);
      out.now = +performance.now().toFixed(1);
    } catch (e) {}
    return out;
  };
  function splashOff() {
    var el = document.getElementById('splash');
    if (!el) return;
    /* الشاشة بتخرج أول ما الرئيسية تكون جاهزة (الرسم خلص)، وبس لو لسه
       عدّى وقت قصير جدًا بنستنى ٣٥٠ms عشان ما ترمشش. مش بتستنى أي شبكة
       ولا أي بيانات تانية. */
    try { performance.mark('home-ready'); } catch (e) {}
    try { performance.measure('startup', 'app-start', 'home-ready'); } catch (e) {}
    var wait = Math.max(0, 350 - (Date.now() - SP0));
    setTimeout(function () {
      el.className = 'off';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 420);
    }, wait);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();


;
/* ==== p5-mushaf.js ==== */
/* Khaled Yousry — المصحف: صفحات مصحف المدينة (١٥ سطر)، تلاوة، تفسير، بحث، ختمة */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  /* القراء: خالد اختار الستة عشر دول بالترتيب ده، والباقي من الـ٤٣ اتشال
     (خطة القراء، ديس ٢٠٢٦). الترتيب هنا هو ترتيب ظهورهم في القايمة. */
  var RECITERS = [
    { name: 'محمود خليل الحصري', dir: 'Husary_128kbps', short: 'الحصري', key: 'husary', br: 131, cdn: 'ar.husary/mp3/128kbs/' },
    { name: 'محمود خليل الحصري (مجوّد)', dir: 'Husary_128kbps_Mujawwad', short: 'الحصري مجوّد', key: 'husary-mj', br: 128, cdn: 'ar.husarymujawwad/mp3/128kbs/' },
    { name: 'محمود خليل الحصري (المعلّم)', dir: 'Husary_Muallim_128kbps', short: 'الحصري المعلّم', key: 'husary-ml', br: 128, cdn: 'ar.husarymuallim/mp3/128kbs/' },
    { name: 'عبد الباسط عبد الصمد', dir: 'Abdul_Basit_Murattal_192kbps', short: 'عبد الباسط', key: 'basit', br: 192, cdn: 'ar.abdulbasitmurattal/mp3/192kbs/' },
    { name: 'عبد الباسط عبد الصمد (مجوّد)', dir: 'Abdul_Basit_Mujawwad_128kbps', short: 'عبد الباسط مجوّد', key: 'basit-mj', br: 128, cdn: 'ar.abdulbasitmujawwad/mp3/128kbs/' },
    { name: 'محمد صديق المنشاوي', dir: 'Minshawy_Murattal_128kbps', short: 'المنشاوي', key: 'minshawi', br: 128, cdn: 'ar.minshawi/mp3/128kbs/' },
    { name: 'محمد صديق المنشاوي (مجوّد)', dir: 'Minshawy_Mujawwad_192kbps', short: 'المنشاوي مجوّد', key: 'minshawi-mj', br: 128, cdn: 'ar.minshawimujawwad/mp3/192kbs/' },
    { name: 'فارس عباد', dir: 'Fares_Abbad_64kbps', short: 'فارس عباد', key: 'fares', br: 69, cdn: 'ar.faresabbad/mp3/64kbs/' },
    { name: 'عبد الرحمن السديس', dir: 'Abdurrahmaan_As-Sudais_192kbps', short: 'السديس', key: 'sudais', br: 192, cdn: 'ar.abdurrahmaansudais/mp3/192kbs/' },
    { name: 'ياسر الدوسري', dir: 'Yasser_Ad-Dussary_128kbps', short: 'الدوسري', key: 'dussary', br: 128, cdn: 'ar.yasserdussary/mp3/128kbs/' },
    { name: 'سعود الشريم', dir: 'Saood_ash-Shuraym_128kbps', short: 'الشريم', key: 'shuraim', br: 128 },
    { name: 'محمد الطبلاوي', dir: 'Mohammad_al_Tablaway_128kbps', short: 'الطبلاوي', key: 'tablawi', br: 129, cdn: 'ar.mohammadtablaway/mp3/128kbs/' },
    { name: 'محمد أيوب', dir: 'Muhammad_Ayyoub_128kbps', short: 'أيوب', key: 'ayyoub', br: 127, cdn: 'ar.muhammadayyoub/mp3/128kbs/' },
    { name: 'ماهر المعيقلي', dir: 'MaherAlMuaiqly128kbps', short: 'المعيقلي', key: 'maher', br: 128, cdn: 'ar.mahermuaiqly/mp3/128kbs/' },
    /* مصطفى إسماعيل: بقى آية-بآية (٤٨ك) من everyayah ومرايته globalquran.
       قبل كده كان ملف سورة كاملة بتوقيتات ٦١ سورة بس، يعني تحديد الآية
       كان واقف في نص القرآن. */
    { name: 'مصطفى إسماعيل', dir: 'mustafa-ismail-ayah', eaDir: 'Mustafa_Ismail_48kbps', prim: 'cdn', short: 'مصطفى إسماعيل', key: 'mustafa-ismail', br: 48, cdn: 'ar.mustafaismail/mp3/48kbs/' },
    { name: 'أحمد بن علي العجمي', dir: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', short: 'العجمي', key: 'ajamy', br: 128, cdn: 'ar.ahmedajamy/mp3/128kbs/' },
    /* سورة كاملة بتوقيت الآيات: نفس تسجيلات التطبيق، والسور اللي في ملف
       التوقيت بس هي المتاحة — الباقي مش بنعرضه عشان ما نظللش آية غلط */
    { name: 'أبو بكر الشاطري', dir: 'Abu_Bakr_Ash-Shaatree_128kbps', short: 'الشاطري', key: 'shaatree', br: 128, cdn: 'ar.shaatree/mp3/128kbs/' },
    /* التلاتة دول ملف سورة كاملة + توقيتات آية-بآية من المصحف الذهبي */
    { name: 'خالد الجليل', dir: 'khalid-jalil', src: 'golden', gid: 146, short: 'خالد الجليل', key: 'khalid-jalil', br: 128, timing: 'jalil' },
    { name: 'إسلام صبحي', dir: 'islam-sobhi', src: 'golden', gid: 299, short: 'إسلام صبحي', key: 'islam-sobhi', br: 128, timing: 'sobhi' },
    { name: 'مصطفى إسماعيل (مجوّد)', dir: 'mustafa-ismail-mj', src: 'golden', gid: 322, short: 'مصطفى إسماعيل مجوّد', key: 'mustafa-ismail-mj', br: 128, timing: 'mustafamj' }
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
    'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net': 'img/rec/ajamy.jpg',
    'Mohammad_al_Tablaway_128kbps': 'img/rec/tablawi.jpg',
    'Muhammad_Ayyoub_128kbps': 'img/rec/ayyoub.jpg',
    'Husary_Muallim_128kbps': 'img/rec/husary.jpg',
    'Fares_Abbad_64kbps': 'img/rec/fares.jpg',
    'mustafa-ismail-ayah': 'img/rec/mustafa-ismail.jpg',
    'Abdurrahmaan_As-Sudais_192kbps': 'img/rec/sudais.jpg',
    'Saood_ash-Shuraym_128kbps': 'img/rec/shuraim.jpg',
    'Abu_Bakr_Ash-Shaatree_128kbps': 'img/rec/shaatree.jpg',
    'khalid-jalil': 'img/rec/khalid-jalil.jpg',
    'islam-sobhi': 'img/rec/islam-sobhi.jpg',
    'mustafa-ismail-mj': 'img/rec/mustafa-ismail.jpg'
  };
  for (var _ri = 0; _ri < RECITERS.length; _ri++) {
    if (REC_IMG[RECITERS[_ri].dir]) RECITERS[_ri].img = REC_IMG[RECITERS[_ri].dir];
  }
  /* ---------- مصدر التلاوة ----------
     كل قارئ عنده cdn = مسار globalquran (audio.globalquran.com) برقم الآية
     العام ١..٦٢٣٦. المصدر الأساسي هو everyayah لأن ملفاته ١٢٨ك حقيقية
     (اتقاست بالـffprobe)، وglobalquran مرآة لما المصدر يهنج أو ينقص —
     ده اللي بيمنع أخطاء التحميل. */
  var GQ = 'https://audio.globalquran.com/';
  function gqAyah(s, a) {
    var SS = (window.QURAN && window.QURAN.s) || [], n = 0;
    for (var i = 0; i < s; i++) n += (SS[i] && SS[i][2]) || 0;
    return n + a + 1;
  }
  function ayahUrlFor(r, s, a) {
    if (!r) return '';
    /* everyayah ناقص عند بعض القرّاء (مصطفى إسماعيل: ٧٠ سورة من ١١٤)،
       فاللي عنده prim:'cdn' بياخد globalquran كأساسي — كامل ٦٢٣٦ آية */
    if (r.prim === 'cdn' && r.cdn) return GQ + r.cdn + gqAyah(s, a) + '.mp3';
    var d = r.eaDir || r.dir;
    return 'https://everyayah.com/data/' + d + '/' + pad3(s + 1) + pad3(a + 1) + '.mp3';
  }
  function ayahMirrorFor(r, s, a) {
    if (!r) return '';
    if (r.prim === 'cdn') {
      var m = r.eaDir || r.dir;
      return 'https://everyayah.com/data/' + m + '/' + pad3(s + 1) + pad3(a + 1) + '.mp3';
    }
    if (!r.cdn) return '';
    return GQ + r.cdn + gqAyah(s, a) + '.mp3';
  }
  /* توقيتات آية-بآية من المصحف الذهبي (goldenquran.org): ملف لكل سورة على
     cdn.goldenquran.org/recitations/<id>-<surah>.mp3 مع بدايات الآيات من
     صفحة السورة نفسها. بنضمّها لجدول التوقيتات اللي المحرك بيقرا منه. */
  (function () {
    var g = window.AYAH_TIMES_GQ;
    if (!g) return;
    window.AYAH_TIMES = window.AYAH_TIMES || {};
    for (var k in g) if (g.hasOwnProperty(k)) window.AYAH_TIMES[k] = g[k];
  })();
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
    if (r.src === 'golden') return 'https://cdn.goldenquran.org/recitations/' + r.gid + '-' + (s + 1) + '.mp3';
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
    return ayahUrlFor(RECITERS[rec], s, a);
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
      var entries = dlAyahs(rec, surah), rr = RECITERS[rec];
      for (var i=0;i<need;i++) {
        var ay = entries ? entries[i] : i + 1;
        urls.push({ u: ayahUrlFor(rr, surah - 1, ay - 1), m: ayahMirrorFor(rr, surah - 1, ay - 1) });
      }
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
        '<div class="dl-note" style="margin-top:8px">التلاوات من everyayah.com (المصدر الأساسي) و globalquran.com (مرآة له) و way2quran.com، والصورة الشخصية لكل قارئ من صوره المنشورة على tvquran.com و way2quran.com أو من ويكيميديا كومنز، وتُزال بطلب صاحب الحق. التنزيل للاستماع الشخصي على جهازك. تُزال الروابط التي يطلب أصحاب الحقوق إزالتها.</div>' +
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
    var res = { size: size, lh: lh, ws: [], rfs: [], bsm: [], rows: nRows, flow: flow, center: f < 0.999 };
    for (i = 0; i < rows.length; i++) {
      lt = rows[i].querySelector('.lt');
      if (!lt) { res.ws.push(0); continue; }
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
      if (n > 1 && !flow) {
        var glyphW = w0 - (n - 1) * spaceW;
        var gap = (target - glyphW) / (n - 1);
        /* a line whose own ink is wider than the measure - the rows that carry
           the ayah number glyphs on top of the print's own line - is set a
           touch smaller so it keeps the measure instead of running into the
           margin */
        if (glyphW > target) {
          var k = target / glyphW;
          if (k < 0.88) k = 0.88;
          rfs = +(size * k).toFixed(2);
          lt.style.fontSize = rfs + 'px';
          gap = 0;
        } else if (isEnd || pg === 1 || pg === 2) {
          /* المطبعة بتوسّط الأسطر دي وبتحافظ على فراغ الكلمات الطبيعي بتاع
             الخط — من غير أي تمديد ولا ضغط. الضغط كان بيخلّي رقم الآية
             يركب على أول كلمة (شكوى خالد ٢٥ ديسمبر). */
          lt.style.wordSpacing = '0px';
          res.ws.push(0); res.rfs.push(rfs);
          continue;
        }
        ws = gap - spaceW;
        lt.style.wordSpacing = ws.toFixed(2) + 'px';
        /* عرض الفراغ الطبيعي مش دايمًا size*0.25 بالظبط، فالتقدير الأول بيسيب
           فرق بسيط. العرض خطّي في الـword-spacing، فتصحيح واحد بيقفل الفرق
           بالظبط: السطر بيقعد على عرض البلوك زي المطبعة، وما يعدّيش الجناب. */
        if (n > 1) {
          var w1 = lt.getBoundingClientRect().width;
          /* الأسطر اللي المطبعة بتوسّطها (نهاية السورة، وأول صفحتين) بتفضل
             موسّطة، لكن لو حبرها أوسع من البلوك بتتضغط زي أي سطر — مفيش سطر
             يخرج عن جنب الصفحة */
          var mustFit = w1 > target + 0.8;
          if (mustFit || (!isEnd && pg !== 1 && pg !== 2 && Math.abs(w1 - target) > 0.8)) {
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
      /* الصفحة بتتحدد من العنصر نفسه مش من المتغير العام: الصفحة المجاورة
         (buildNeighbour) بتتبني وتتقاس قبل ما تتقلب، ووقتها المتغير `page`
         لسه على الصفحة الحالية — فكانت صفحة ٢ بتتوسّط أول دخول، وبعد
         الرجوع ليها من صفحة تانية بتتلقى متمدّدة (شكوى خالد ٢٥ ديسمبر). */
      var hostEl = bodyEl;
      while (hostEl && hostEl.getAttribute && !hostEl.getAttribute('data-page')) hostEl = hostEl.parentNode;
      var pnum = (hostEl && hostEl.getAttribute) ? +(hostEl.getAttribute('data-page') || 0) : 0;
      if (!pnum) pnum = page;
      var centredPage = (pnum === 1 || pnum === 2);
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
      rows[i].style.height = pitch;
      rows[i].style.minHeight = pitch;
      rows[i].style.flex = '0 0 ' + pitch;
      rows[i].style.lineHeight = pitch;
      rows[i].style.whiteSpace = '';
      if (lt) {
        lt.style.wordSpacing = res.ws[i] + 'px';
        lt.style.whiteSpace = '';
        lt.style.width = '';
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
    var out = [], b = fontBridge(), v = '?v=177';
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

;
/* ==== p6-tools.js ==== */
/* Khaled Yousry — العادات، الإنجليزي اليومي، لوحة المحتوى */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var DAYL_AR = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

  /* ================= العادات ================= */
  function lastN(n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) out.push(A.ymd(A.addDays(new Date(), -i)));
    return out;
  }
  /* العادة بقت بتلات أنواع: تأشير (زي الأول)، عدّاد بهدف يومي (مية)،
     وجرعات دواء لكل جرعة وقتها وتأكيدها. اليوم بيتحسب مكتمل لما الشرط يتحقق. */
  function hbDone(h, day) {
    if (!h) return false;
    if (h.kind === 'count') return ((h.log && h.log[day]) || 0) >= (h.min || h.target || 1);
    if (h.kind === 'med') {
      var ds = h.doses || [];
      if (!ds.length) return false;
      var tk = (h.taken && h.taken[day]) || {};
      for (var i = 0; i < ds.length; i++) if (!tk[ds[i].id]) return false;
      return true;
    }
    return !!h.days[day];
  }
  /* هل اليوم ده مستهدف أصلًا؟ العادة اللي ليها أيام محددة مش بتتحسب فايتة
     في الأيام التانية، ودي أساس نسبة الالتزام وخريطة الـ٩٠ يوم */
  function hbTarget(h, day) {
    var w = h && h.week;
    if (!w || !w.length || w.length >= 7) return true;
    return w.indexOf(new Date(day + 'T12:00:00').getDay()) >= 0;
  }
  function hbKeys(h) {
    var set = {};
    ['days', 'log', 'taken'].forEach(function (k) {
      var o = h[k] || {};
      for (var d in o) set[d] = 1;
    });
    return Object.keys(set).sort();
  }
  function streak(h) {
    var n = 0, d = new Date();
    for (var i = 0; i < 400; i++) {
      var k = A.ymd(d);
      if (!hbTarget(h, k)) { d = A.addDays(d, -1); continue; }   /* يوم مش مستهدف: بيعدّي من غير ما يقطع */
      if (hbDone(h, k)) { n++; d = A.addDays(d, -1); }
      else if (i === 0) { d = A.addDays(d, -1); }
      else break;
    }
    return n;
  }
  function bestStreak(h) {
    var keys = hbKeys(h);
    var best = 0, run = 0, prev = null;
    for (var i = 0; i < keys.length; i++) {
      if (!hbDone(h, keys[i])) { prev = null; run = 0; continue; }
      var cur = new Date(keys[i] + 'T12:00:00');
      if (prev && Math.round((cur - prev) / 86400000) === 1) run++;
      else run = 1;
      if (run > best) best = run;
      prev = cur;
    }
    return best;
  }
  function monthPct(h) {
    var days = lastN(30), on = 0, tot = 0;
    for (var i = 0; i < days.length; i++) {
      if (!hbTarget(h, days[i])) continue;   /* الأيام المستهدفة بس */
      tot++;
      if (hbDone(h, days[i])) on++;
    }
    return tot ? Math.round(on / tot * 100) : 0;
  }

  App.screens.habits = function () {
    var s = S();
    if (!s.habits) s.habits = [];
    var days = lastN(7), h = '';
    var avg = 0;
    for (var x = 0; x < s.habits.length; x++) avg += monthPct(s.habits[x]);
    if (s.habits.length) avg = Math.round(avg / s.habits.length);

    h += '<div class="hdr"><div><div class="sub">' + A.arNum(s.habits.length) + ' عادات · آخر ٣٠ يوم ' + A.arNum(avg) + '%</div><h1>العادات</h1></div>' +
      '<div class="round-btn">' + A.IC.flame + '</div></div>';

    if (!s.habits.length) {
      h += App.ui.card(App.ui.empty('لا توجد عادات بعد.', 'اضغط + لإضافة عادة مثل «قرآن» أو «رياضة».', 'إضافة عادة', 'App.fab()'));
    }

    for (var i = 0; i < s.habits.length; i++) {
      var hb = s.habits[i];
      if (!hb.days) hb.days = {};
      var cells = '';
      for (var j = 0; j < days.length; j++) {
        var on = hbDone(hb, days[j]);
        var isToday = days[j] === A.today();
        var tgt = hbTarget(hb, days[j]);
        cells += '<button class="hcell' + (on ? ' on' : '') + (isToday ? ' today' : '') + (tgt ? '' : ' off') + '" data-act="habitToggle" data-arg="[' + i + ',&quot;' + days[j] + '&quot;]"' + (tgt ? '' : ' aria-label="يوم مش مستهدف"') + '>' +
          '<span class="hd">' + A.dayLetter((new Date(days[j] + 'T12:00:00')).getDay()) + '</span>' +
          '<span class="hdot">' + (on ? '✓' : '') + '</span></button>';
      }
      /* 30-day strip */
      var strip = '';
      var m30 = lastN(30);
      for (var k = 0; k < m30.length; k++) {
        strip += '<i class="' + (hbDone(hb, m30[k]) ? 'on' : '') + '"></i>';
      }
      var body = '';
      if (hb.kind === 'count') {
        var v = (hb.log && hb.log[A.today()]) || 0, tg = hb.target || 1;
        var mn = hb.min || 0;
        body = '<div class="srow" style="margin-top:2px"><span>اليوم</span>' +
          '<b style="color:var(--teal)">' + A.arNum(v) + ' من ' + A.arNum(tg) +
          (mn && mn < tg ? ' <span class="muted" style="font-size:11.5px">· ' + A.t('الحد الأدنى') + ' ' + A.arNum(mn) + '</span>' : '') + '</b></div>' +
          '<div class="bar"><i style="width:' + Math.min(100, v / tg * 100).toFixed(0) + '%"></i></div>' +
          '<div style="display:flex;gap:8px;margin-top:10px">' +
            '<button class="btn-line" style="flex:1;padding:9px" data-act="habitAdd" data-arg="' + App._.esc(JSON.stringify([i,-1])) + '">− ١</button>' +
            '<button class="btn-teal" style="flex:1.4;padding:9px" data-act="habitAdd" data-arg="' + App._.esc(JSON.stringify([i,1])) + '">+ ١</button>' +
          '</div>';
      } else if (hb.kind === 'med') {
        var ds = hb.doses || [], tk = (hb.taken && hb.taken[A.today()]) || {};
        var tookN = 0;
        var rows = '';
        for (var di = 0; di < ds.length; di++) {
          var d0 = ds[di], on0 = !!tk[d0.id];
          if (on0) tookN++;
          rows += '<div class="srow"><span>' + A.esc(d0.label || 'جرعة') +
            ' <span class="muted" style="font-size:11.5px">' + A.esc(d0.time || '') + '</span></span>' +
            '<button class="cb small' + (on0 ? ' on' : '') + '" data-act="habitDose" data-arg="[' + i + ',&quot;' + d0.id + '&quot;]"">' + A.IC.check + '</button></div>';
        }
        if (!ds.length) {
          body = '<div class="muted" style="font-size:12.5px;line-height:1.8;margin:2px 0 4px">مفيش جرعات محددة لسه.</div>' +
            '<button class="btn-line" style="width:100%;padding:9px" data-act="habitDoseSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">أضِف جرعة بوقتها</button>';
        } else body = rows + '<div class="muted" style="font-size:12px;margin-top:7px">' +
          'اتأكد ' + A.arNum(tookN) + ' من ' + A.arNum(ds.length) + ' جرعة اليوم' +
          '<button class="btn-line mini" style="margin-right:8px" data-act="habitDoseSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">تعديل الجرعات</button></div>';
      }
      h += '<div class="card"><div class="card-h" style="margin-bottom:8px">' +
        '<h3 style="font-size:15.5px">' + A.esc(hb.t) + '</h3>' +
        '<button class="pill p-low" data-act="habitLog" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.t('السجل') + '</button>' +
        '<span class="pill p-low">' + A.arNum(streak(hb)) + ' ' + A.t('يوم متتابع') + '</span></div>' +
        body +
        '<div class="hgrid">' + cells + '</div>' +
        '<div class="hstrip" title="آخر ٣٠ يوم">' + strip + '</div>' +
        '<div class="hstats"><span>أطول سلسلة <b>' + A.arNum(bestStreak(hb)) + '</b></span>' +
        '<span>هذا الشهر <b dir="ltr">' + A.arNum(monthPct(hb)) + '٪</b></span>' +
        '<button class="btn-line mini" data-act="habitDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button></div>' +
        '</div>';
    }
    document.getElementById('s-habits').innerHTML = h + '<div style="height:14px"></div>';
  };

  App.habitAdd = function (i, n) {
    var hb = S().habits[i]; if (!hb) return;
    if (!hb.log) hb.log = {};
    var t = A.today();
    hb.log[t] = Math.max(0, (hb.log[t] || 0) + n);
    A.save();
    try { App.haptic(10); } catch (e) {}
    A.render();
  };

  App.habitDose = function (i, id) {
    var hb = S().habits[i]; if (!hb) return;
    if (!hb.taken) hb.taken = {};
    var t = A.today();
    if (!hb.taken[t]) hb.taken[t] = {};
    if (hb.taken[t][id]) delete hb.taken[t][id]; else hb.taken[t][id] = true;
    A.save();
    try { App.haptic(10); } catch (e) {}
    A.render();
  };

  App.habitDoseSheet = function (i) {
    var hb = S().habits[i]; if (!hb) return;
    if (!Array.isArray(hb.doses)) hb.doses = [];
    var list = hb.doses.map(function (d, k) {
      return '<div class="srow"><span>' + A.esc(d.label || 'جرعة') + ' <span class="muted" style="font-size:11.5px">' + A.esc(d.time || '') + '</span></span>' +
        '<button class="btn-line mini" data-act="doseDel" data-arg="' + App._.esc(JSON.stringify([i,k])) + '">حذف</button></div>';
    }).join('');
    A.openSheet('<h3>جرعات الدواء</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:8px">كل جرعة ليها وقتها وتأكيدها لوحدها.</div>' +
      (list || '<div class="muted" style="font-size:13px">مفيش جرعات.</div>') +
      '<input type="text" id="dgl" placeholder="اسم الجرعة (مثال: الصبح)">' +
      '<input type="time" id="dgt" style="width:100%;margin-top:8px;font-family:inherit;font-size:15px;padding:11px;border:1px solid var(--line);border-radius:14px;background:var(--field);color:var(--ink)">' +
      '<button class="btn-line" style="width:100%;margin-top:9px" data-act="doseAdd" data-arg="' + App._.esc(JSON.stringify([i])) + '">أضِف جرعة</button>' +
      '<button class="go" style="margin-top:9px" data-act="closeSheet" data-arg="[]">تم</button>');
  };
  App.doseAdd = function (i) {
    var hb = S().habits[i]; if (!hb) return;
    if (!Array.isArray(hb.doses)) hb.doses = [];
    var l = (document.getElementById('dgl').value || '').trim();
    var t = document.getElementById('dgt').value || '';
    if (!l && !t) { A.toast('اكتب اسم الجرعة أو وقتها'); return; }
    hb.doses.push({ id: A.id(), label: l || ('جرعة ' + (hb.doses.length + 1)), time: t });
    A.save(); App.habitDoseSheet(i); A.render();
  };
  App.doseDel = function (i, k) {
    var hb = S().habits[i]; if (!hb || !hb.doses) return;
    hb.doses.splice(k, 1);
    A.save(); App.habitDoseSheet(i); A.render();
  };

  App.habitToggle = function (i, day) {
    var hb = S().habits[i]; if (!hb) return;
    if (hb.days[day]) delete hb.days[day]; else hb.days[day] = true;
    A.save();
    try { App.haptic(12); } catch (e) {}
    A.render();
  };

  App.habitDelete = function (i) {
    var s = S(), hb = s.habits[i]; if (!hb) return;
    A.openSheet('<h3>حذف عادة</h3><div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">' +
      'سيؤدي هذا إلى حذف «' + A.esc(hb.t) + '» وكل أيامها (' + A.arNum(Object.keys(hb.days || {}).length) + ' يوم).</div>' +
      '<button class="go" style="background:#C4574A" data-act="habitDeleteYes" data-arg="' + App._.esc(JSON.stringify([i])) + '">احذف</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };
  App.habitDeleteYes = function (i) {
    S().habits.splice(i, 1);
    A.save(); A.closeSheet(); A.render(); A.toast('حُذفت');
  };

  var newKind = 'check';
  App.habitKind = function (k) { newKind = k; App.addHabitSheet(); };
  App.addHabitSheet = function () {
    A.openSheet('<h3>عادة جديدة</h3>' +
      '<div class="row2">' +
        [['check', 'تأشير يومي'], ['count', 'عدّاد بهدف'], ['med', 'جرعات دواء']].map(function (x) {
          return '<button class="opt' + (newKind === x[0] ? ' on' : '') + '" data-act="habitKind" data-arg="[&quot;' + x[0] + '&quot;]">' + x[1] + '</button>';
        }).join('') + '</div>' +
      '<input type="text" id="hn" placeholder="اسم العادة…">' +
      (newKind === 'count' ? '<input type="number" id="hgt" inputmode="numeric" placeholder="الهدف اليومي (مثال: ٨ أكواب)" style="width:100%;margin-top:8px;font-family:inherit;font-size:15px;padding:11px;border:1px solid var(--line);border-radius:14px;background:var(--field);color:var(--ink)">' : '') +
      (newKind === 'med' ? '<div class="muted" style="font-size:12px;margin:7px 2px">هتضيف الجرعات ومواعيدها بعد الحفظ.</div>' : '') +
      '<div class="row2">' + (newKind === 'med' ? ['دواء الضغط', 'فيتامين د'] : ['قرآن', 'رياضة', 'المية', 'قراءة', 'صدقة']).map(function (x) {
        return '<button class="opt" data-act="setValue" data-arg="' + x + '|&quot;' + x + '&quot;"">' + x + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="saveHabit" data-arg="[]">حفظ</button>');
  };
  App.saveHabit = function () {
    var t = (document.getElementById('hn').value || '').trim();
    if (!t) { A.toast('اكتب اسم العادة'); return; }
    var hb = { id: A.id(), t: t, days: {} };
    if (newKind === 'count') {
      var g = parseInt((document.getElementById('hgt') || {}).value, 10);
      hb.kind = 'count'; hb.target = (g > 0 ? g : 8); hb.log = {};
    } else if (newKind === 'med') {
      /* مفيش جرعات افتراضية: المستخدم هو اللي بيحدّد جرعاته ومواعيدها */
      hb.kind = 'med'; hb.doses = []; hb.taken = {};
    }
    S().habits.push(hb);
    A.save(); A.closeSheet(); A.render(); A.toast('أُضيفت');
  };

  /* ================= لوحة إنتاج المحتوى ================= */
  var STAGES = ['فكرة', 'سكريبت', 'تصوير', 'مونتاج', 'نشر'];
  function stageLabel(k) { return k === 'سكريبت' ? 'كتابة النص' : k === 'مونتاج' ? 'تحرير' : k; }
  var stageFilter = 'الكل';

  App.screens.board = function () {
    var s = S();
    if (!s.board) s.board = [];
    var counts = {};
    for (var z = 0; z < STAGES.length; z++) counts[STAGES[z]] = 0;
    for (var y = 0; y < s.board.length; y++) if (counts[s.board[y].stage] != null) counts[s.board[y].stage]++;

    var chips = '<div class="chips">' + ['الكل'].concat(STAGES).map(function (x) {
      return '<button class="chip' + (stageFilter === x ? ' on' : '') + '" data-act="boardFilter" data-arg="[&quot;' + x + '&quot;]">' +
        stageLabel(x) + (x !== 'الكل' && counts[x] ? ' ' + A.arNum(counts[x]) : '') + '</button>';
    }).join('') + '</div>';

    var statBar = '<div class="card"><div class="card-h"><h3>حالة العمل</h3>' +
      '<span class="muted" style="font-size:12px">' + A.arNum(s.board.length) + ' فكرة</span></div>' +
      STAGES.map(function (st) {
        var pct = s.board.length ? counts[st] / s.board.length : 0;
        return '<div style="margin-top:9px"><div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700">' +
          '<span>' + stageLabel(st) + '</span><span class="muted">' + A.arNum(counts[st]) + '</span></div>' +
          '<div class="bar" style="margin-top:5px"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div></div>';
      }).join('') + '</div>';

    var list = s.board.filter(function (c) { return stageFilter === 'الكل' || c.stage === stageFilter; });
    var body = '';
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var st = STAGES.indexOf(c.stage);
      var nxt = st >= 0 && st < STAGES.length - 1 ? STAGES[st + 1] : null;
      body += '<div class="card" style="padding:13px 16px">' +
        '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15px">' + A.esc(c.t) + '</h3>' +
        '<span class="pill p-tag">' + stageLabel(c.stage) + '</span></div>' +
        (c.note ? '<div class="muted" style="font-size:12.5px;line-height:1.7">' + A.esc(c.note) + '</div>' : '') +
        '<div style="display:flex;gap:8px;margin-top:10px">' +
          (nxt ? '<button class="btn-teal" style="padding:8px 14px;font-size:13px" data-act="boardMove" data-arg="' + App._.esc(JSON.stringify([i,1])) + '">انقل إلى' + stageLabel(nxt) + '</button>' : '<span class="pill p-low">اكتمل ونُشر</span>') +
          '<button class="btn-line" style="padding:8px 12px;font-size:13px" data-act="boardDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button>' +
        '</div></div>';
    }
    if (!body) body = App.ui.card(App.ui.empty('لا توجد عناصر هنا.', 'اضغط + لإضافة فكرة فيديو.', 'إضافة فكرة', 'App.fab()'));

    document.getElementById('s-board').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(s.board.length) + ' فكرة · من الفكرة للنشر</div><h1>لوحة المحتوى</h1></div>' +
      '<div class="round-btn">' + A.IC.note + '</div></div>' +
      statBar + chips + body + '<div style="height:14px"></div>';
  };

  App.boardFilter = function (x) { stageFilter = x; A.render(); };
  App.boardMove = function (i, dir) {
    var s = S();
    var list = s.board.filter(function (c) { return stageFilter === 'الكل' || c.stage === stageFilter; });
    var c = list[i]; if (!c) return;
    var st = STAGES.indexOf(c.stage);
    if (st >= 0 && st < STAGES.length - 1) c.stage = STAGES[st + dir];
    A.save(); A.render();
    if (c.stage === 'نشر') A.toast('تم نشر الفيديو، تهانينا');
  };
  App.boardDelete = function (i) {
    var s = S();
    var list = s.board.filter(function (c) { return stageFilter === 'الكل' || c.stage === stageFilter; });
    var c = list[i]; if (!c) return;
    s.board = s.board.filter(function (x) { return x.id !== c.id; });
    A.save(); A.render();
  };
  App.addBoardSheet = function () {
    A.openSheet('<h3>فكرة فيديو</h3><input type="text" id="bt" placeholder="عنوان الفيديو…">' +
      '<input type="text" id="bn" placeholder="ملاحظة (اختياري)">' +
      '<button class="go" data-act="saveBoard" data-arg="[]">حفظ ضمن «فكرة»</button>');
  };
  App.saveBoard = function () {
    var t = (document.getElementById('bt').value || '').trim();
    if (!t) { A.toast('اكتب عنوان الفيديو'); return; }
    S().board.push({ id: A.id(), t: t, note: (document.getElementById('bn').value || '').trim(), stage: 'فكرة' });
    A.save(); A.closeSheet(); A.render(); A.toast('أُضيفت في «فكرة»');
  };
})();

;
/* ==== p7-notes.js ==== */
/* Khaled Yousry — المواقيت (عد تنازلي، تقويم، قضاء، سنن) + المفكرة */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var N = window.Android || null;

  /* ١٣ صوت مؤذن — نفس ترتيب التطبيق. الافتراضي أذان المدينة (٥) */
  var ADHANS = [
    { id: 1, name: 'الحرم المكي — أحمد بصراوي' },
    { id: 2, name: 'الحرم المكي — توفيق خوج' },
    { id: 3, name: 'الحرم المكي — حسان زبيدي' },
    { id: 4, name: 'علي ملا' },
    { id: 5, name: 'أذان المدينة — المدينة المنورة' },
    { id: 6, name: 'حسين شحات' },
    { id: 7, name: 'أحمد خوجة' },
    { id: 8, name: 'مشاري العفاسي' },
    { id: 9, name: 'محمد غزالي' },
    { id: 10, name: 'فيصل لطيف' },
    { id: 11, name: 'مولانا كورتش' },
    { id: 12, name: 'جنيد تشبتي' },
    { id: 13, name: 'العسي' }
  ];
  A.ADHANS = ADHANS;
  window.App.ADHANS = ADHANS;

  var PKEYS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  var SUNAN = [['fajr', 'سنة الفجر', 'ركعتين'], ['dhuhrPre', 'سنة الظهر القبلية', '٤ ركعات'],
               ['dhuhrPost', 'سنة الظهر البعدية', 'ركعتين'], ['maghrib', 'سنة المغرب', 'ركعتين'],
               ['isha', 'سنة العشاء', 'ركعتين']];

  /* ================= native bridge ================= */
  App.hasNative = function () { return !!N; };

  App.syncNative = function () {
    if (!N || !N.setPrayerConfig) return;
    var st = S().settings;
    var c = A.city();
    var mask = PKEYS.map(function (p) { return st.adhanPer && st.adhanPer[p[0]] ? '1' : '0'; }).join('');
    try {
      N.setPrayerConfig(c.lat, c.lng, st.method, st.adhanSound, !!st.adhanOn, c.n, mask, st.reminderMin || 0, st.madhab || 'shafii');
    } catch (e) {}
  };

  /* Every answer from the phone ends the wait and leaves a path forward: a fix,
     an older fix with its age, or the chosen city - never a spinner. */
  var gpsWatch = null;
  function locFallback(st) {
    return (st.gps && st.lat != null) ? 'المواقيت على آخر موقع محدد' : 'المواقيت على مدينتك المختارة';
  }
  window.nativeLocation = function (status, lat, lng, acc, age, provider) {
    var st = S().settings;
    st.locating = false;
    if (gpsWatch) { clearTimeout(gpsWatch); gpsWatch = null; }
    if (status === 'ok' || status === 'old') {
      st.gps = true; st.lat = lat; st.lng = lng;
      st.place = A.nearestPlace(lat, lng) || st.place || 'موقعك المحدد';
      /* the phone's geocoder names the town; the nearest-city name above stands
         in until it answers, and stays if it never does */
      if (N && N.placeName) { try { N.placeName(lat, lng); } catch (e) {} }
      st.locAcc = Math.round(acc || 0); st.locAge = Math.max(0, Math.round(age || 0));
      st.locState = status === 'ok' ? 'fixed' : 'last';
      A.save(); App.syncNative(); A.render();
      A.toast(status === 'old' ? 'ضُبطت المواقيت على آخر موقع معروف' : 'ضُبطت المواقيت وفق موقعك');
      return;
    }
    st.locState = status === 'denied' ? 'denied' : status === 'off' ? 'off'
      : status === 'timeout' ? 'timeout' : 'failed';
    A.save(); A.render();
    if (status === 'denied') A.toast('لم يُسمح بالوصول إلى الموقع — ' + locFallback(st));
    else if (status === 'off') A.toast('خدمة الموقع مقفولة على الهاتف — ' + locFallback(st));
    else A.toast('تعذّر تحديد الموقع — ' + locFallback(st));
  };

  window.nativePlace = function (res) {
    var st = S().settings;
    if (!st.gps || !res || !res.ok) return;
    /* the whole name the phone knows: neighbourhood · town · governorate.
       Nothing is cut here - the card wraps the line instead. */
    var parts = [];
    function push(v) {
      v = String(v || "").replace(/\s+/g, " ").trim();
      if (!v) return;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i] === v || parts[i].indexOf(v) >= 0 || v.indexOf(parts[i]) >= 0) return;
      }
      parts.push(v);
    }
    push(res.sub); push(res.city); push(res.region);
    var name = parts.join(" · ");
    if (!name) return;
    st.place = name;
    A.save();
    var cur = A.current();
    if (cur === 'home' || cur === 'prayer') A.render();
  };

  window.nativeMic = function (granted) {
    A.toast(granted ? 'اضغط زر التسجيل مجددًا' : 'يلزم السماح باستخدام الميكروفون');
  };

  window.nativeNotif = function (granted) {
    A.toast(granted ? 'تم السماح بالإشعارات' : 'لن يظهر تنبيه الأذان من دون إذن الإشعارات');
    A.render();
  };

  /* ================= prayer log helpers ================= */
  function logFor(d) {
    var s = S();
    if (!s.prayerLog) s.prayerLog = {};
    if (!s.prayerLog[d]) s.prayerLog[d] = {};
    return s.prayerLog[d];
  }
  function sunnahFor(d) {
    var s = S();
    if (!s.sunnah) s.sunnah = {};
    if (!s.sunnah[d]) s.sunnah[d] = {};
    return s.sunnah[d];
  }
  function qadaTotal() {
    var q = S().qada || {}, n = 0;
    for (var k in q) n += q[k] || 0;
    return n;
  }

  App.prayerMark = function (k) {
    var rec = logFor(A.today());
    var cur = rec[k] || '';
    rec[k] = cur === 'done' ? '' : 'done';
    if (rec[k] === 'done' && S().qada && S().qada[k] > 0) {
      /* praying on time doesn't cancel qada automatically */
    }
    A.save(); A.render();
  };

  App.qadaAdd = function (k, n) {
    var s = S();
    if (!s.qada) s.qada = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
    s.qada[k] = Math.max(0, (s.qada[k] || 0) + n);
    A.save(); A.render();
  };

  App.qadaSheet = function () {
    var q = S().qada || {};
    A.openSheet('<h3>صلوات القضاء</h3>' +
      '<div class="hint" style="margin:0 0 10px">سجّل الصلوات الفائتة، ثم أنقص العدد كلما قضيت صلاة.</div>' +
      PKEYS.map(function (p) {
        return '<div class="srow"><span>' + p[1] + '</span>' +
          '<span style="display:flex;align-items:center;gap:10px">' +
          '<button class="btn-line mini" data-act="qadaAdd" data-arg="[&quot;' + p[0] + '&quot;,-1]"">−</button>' +
          '<b style="min-width:26px;text-align:center">' + A.arNum(q[p[0]] || 0) + '</b>' +
          '<button class="btn-line mini" data-act="qadaAdd" data-arg="[&quot;' + p[0] + '&quot;,1]"">+</button></span></div>';
      }).join('') +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">تم</button>');
  };

  App.sunnahToggle = function (k) {
    var r = sunnahFor(A.today());
    r[k] = !r[k];
    A.save(); A.render();
  };

  /* ================= prayer screen ================= */
  App.screens.prayer = function () {
    var pi = A.prayerInfo();
    var st = S().settings;
    var rec = logFor(A.today());
    var rows = '';
    for (var i = 0; i < pi.list.length; i++) {
      var p = pi.list[i];
      var isNext = p.k === pi.next.k;
      var isFard = PKEYS.filter(function (x) { return x[0] === p.k; }).length > 0;
      var done = rec[p.k] === 'done';
      var icon = (p.k === 'fajr' || p.k === 'isha') ? A.IC.moon : A.IC.sun;
      rows += '<div class="prow' + (isNext ? ' next' : '') + (done ? ' prayed' : '') + '">' +
        '<span class="n">' + icon + (isNext ? '<span class="dot"></span>' : '') + p.n + '</span>' +
        '<span class="v">' + (isNext ? '<span class="badge-now">التالية</span>' : '') + A.fmtT(p.h) +
          (isFard ? '<button class="pcheck' + (done ? ' on' : '') + '" data-act="prayerMark" data-arg="[&quot;' + p.k + '&quot;]">✓</button>' : '') +
        '</span></div>';
      /* الضحى نافذة بعد الشروق بربع ساعة، مش وقت الشروق نفسه: بنعرض
         الشروق بتوقيته والضحى بتوقيتها، زي التطبيق بالظبط */
      if (p.k === 'sunrise') {
        var duh = A.duhaWindow ? A.duhaWindow(new Date(), A.timesFor(new Date())) : null;
        if (duh) {
          rows += '<div class="prow">' +
            '<span class="n">' + A.IC.sun + A.t('الضحى') + '</span>' +
            '<span class="v">' + A.fmtT(duh.startH) + '</span></div>';
        }
      }
    }
    var q = A.qiblaDeg();
    var dirs = ['شمال', 'شمال شرقي', 'شرق', 'جنوب شرقي', 'جنوب', 'جنوب غربي', 'غرب', 'شمال غربي'];
    var dir = dirs[Math.round(q / 45) % 8];
    var qt = qadaTotal();
    var sun = sunnahFor(A.today());
    var sunDone = SUNAN.filter(function (x) { return sun[x[0]]; }).length;
    var notifOk = true;
    if (N && N.notificationsEnabled) { try { notifOk = N.notificationsEnabled(); } catch (e) {} }

    document.getElementById('s-prayer').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.esc(A.city().n) + ' · ' + A.dateLabel() + '</div><h1>مواقيت الصلاة</h1></div>' +
      '<div class="round-btn">' + A.IC.chev + '</div></div>' +
      A.prayerHero() +
      '<div class="plist">' + rows + '</div>' +
      '<div class="card" style="padding:12px 16px"><div class="muted" style="font-size:12px;line-height:1.7">' +
        A.t('اضغط على ✓ بجوار الصلاة لتسجيل أدائها اليوم.') +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h3>سنن الرواتب</h3>' +
        '<span class="pill p-low">' + A.arNum(sunDone) + ' من ' + A.arNum(SUNAN.length) + '</span></div>' +
        SUNAN.map(function (x) {
          return '<div class="srow"><span style="display:flex;align-items:center;gap:9px">' +
            '<button class="cb small' + (sun[x[0]] ? ' on' : '') + '" data-act="sunnahToggle" data-arg="[&quot;' + x[0] + '&quot;]">' + A.IC.check + '</button>' +
            x[1] + '<span class="muted" style="font-size:11.5px">(' + x[2] + ')</span></span></div>';
        }).join('') +
        '<div class="hint">' + A.t('«من صلّى اثنتي عشرة ركعة في يوم وليلة بُني له بيت في الجنة» — رواه مسلم.') + '</div></div>' +
      (App.nawafilCard ? App.nawafilCard() : '') +
      (App.fridayCard ? App.fridayCard() : '') +
      '<div class="card"><div class="card-h"><h3>قضاء</h3>' +
        '<span class="pill ' + (qt ? 'p-high' : 'p-low') + '">' + (qt ? A.arNum(qt) + ' متبقية' : 'لا يوجد') + '</span></div>' +
        '<div class="muted" style="font-size:13px;line-height:1.8">' +
        (qt ? 'عليك ' + A.arNum(qt) + ' صلاة فائتة. ابدأ بالفجر ثم اقضِ ما يليه بالترتيب.' : 'لا توجد صلوات فائتة مسجّلة.') + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px" data-act="qadaSheet" data-arg="[]">عدّل صلوات القضاء</button></div>' +
      (function () {
        var f = S().fast || {}, qd = f.qada || 0, td = (f.log || {})[A.today()] || '';
        return '<div class="card" style="cursor:pointer" data-act="go" data-arg="[&quot;fast&quot;]">' +
          '<div class="card-h"><h3>الصيام</h3>' +
          '<span class="pill ' + (td === 'fasted' ? 'p-low' : 'p-mid') + '">' + (td === 'fasted' ? 'صائم اليوم' : 'لم يُسجَّل اليوم') + '</span></div>' +
          '<div class="muted" style="font-size:13px;line-height:1.8">' +
          (qd ? 'عليك ' + A.arNum(qd) + (qd === 1 ? ' يوم' : (qd === 2 ? ' يومان' : ' أيام')) + ' قضاء.' : 'مفيش أيام قضاء مسجّلة.') +
          ' سجّل صيامك وأيام القضاء وأيام الصيام الجاية في مكان واحد.</div>' +
          '<div class="muted" style="font-size:12px;margin-top:6px">اضغط لفتح قسم الصيام</div></div>';
      })() +
      '<div class="card"><div class="card-h"><h3>تقويم الشهر</h3>' +
        '<span class="muted" style="font-size:12px">' + A.esc(monthLabel()) + '</span></div>' +
        monthTable() +
        '<div class="hint">اضغط على أي يوم لعرض جميع مواقيته.</div></div>' +
      '<div class="card"><div class="card-h"><h3>اتجاه القبلة</h3>' +
        '<span class="pill p-low">' + dir + '</span></div>' +
        '<div class="compass" id="compassBox"><div class="dial"></div>' +
          '<div class="tip">شمال</div>' +
          '<div class="needle" id="qneedle"><i style="transform:rotate(' + q.toFixed(1) + 'deg)"></i></div>' +
          '<div class="cen"></div>' +
          '<div class="kaaba" id="qkaaba" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(' + q.toFixed(1) + 'deg) translateY(-52px)"></div>' +
          '<div style="position:absolute;top:50%;right:6px;transform:translateY(-50%);font-size:10.5px;color:var(--muted)">شرق</div>' +
          '<div style="position:absolute;top:50%;left:6px;transform:translateY(-50%);font-size:10.5px;color:var(--muted)">غرب</div>' +
          '<div style="position:absolute;bottom:5px;left:50%;transform:translateX(-50%);font-size:10.5px;color:var(--muted)">جنوب</div></div>' +
        '<div class="qibla-deg">' + A.arNum(Math.round(q)) + ' <span style="font-size:15px;font-weight:700;color:var(--muted)">درجة</span></div>' +
        '<div class="qibla-hint" id="qhint">ضع الهاتف على سطح مستوٍ وحرّكه حتى يشير السهم إلى الكعبة.</div></div>' +
      '<div class="card"><div class="card-h"><h3>الأذان</h3>' +
        '<button class="switch' + (st.adhanOn ? ' on' : '') + '" data-act="toggleAdhan" data-arg="[]"><i></i></button></div>' +
        '<div class="muted" style="font-size:12.5px;line-height:1.8">' +
        (notifOk ? A.t('يعمل الأذان تلقائيًا عند دخول الوقت، حتى إذا كان التطبيق مغلقًا.') : 'الإشعارات غير مفعّلة — اسمح بالإشعارات لتفعيل تنبيه الأذان.') + '</div>' +
        (notifOk ? '' : '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="askNotif" data-arg="[]">اسمح بالتنبيهات</button>') +
        '<div class="rowlink" style="margin-top:6px" data-act="go" data-arg="[&quot;more&quot;]"><span>صوت الأذان وصلوات الأذان والتذكير</span>' + A.IC.chev + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:8px" data-act="stopAdhan" data-arg="[]">إيقاف الأذان إذا كان جاريًا</button></div>' +
      '<div style="height:14px"></div>';

    startCompass();
  };

  function monthLabel() {
    var d = new Date();
    return AR_MONTHS_SAFE(d.getMonth()) + ' ' + A.arNum(d.getFullYear());
  }
  function AR_MONTHS_SAFE(i) {
    return ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][i];
  }

  function monthTable() {
    var now = new Date();
    var days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    var h = '<div style="display:flex;gap:6px;font-size:11px;color:var(--muted);font-weight:700;padding:0 2px 6px">' +
      '<span style="flex:.7">يوم</span><span style="flex:1;text-align:center">فجر</span>' +
      '<span style="flex:1;text-align:center">شروق</span><span style="flex:1;text-align:center">ظهر</span>' +
      '<span style="flex:1;text-align:center">عصر</span><span style="flex:1;text-align:center">مغرب</span>' +
      '<span style="flex:1;text-align:center">عشاء</span></div>';
    for (var d = 1; d <= days; d++) {
      var dt = new Date(now.getFullYear(), now.getMonth(), d);
      var t = A.timesFor(dt);
      var isToday = A.ymd(dt) === A.today();
      h += '<div data-act="daySheet" data-arg="' + App._.esc(JSON.stringify([d])) + '" style="display:flex;gap:6px;font-size:12px;font-weight:700;padding:7px 2px;' +
        'border-top:1px solid var(--line);' + (isToday ? 'background:var(--teal-tint);border-radius:9px;' : '') + '">' +
        '<span style="flex:.7;color:' + (isToday ? 'var(--teal)' : 'inherit') + '">' + A.arNum(d) + '</span>' +
        ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(function (k) {
          return '<span style="flex:1;text-align:center;font-variant-numeric:tabular-nums">' + A.fmtT(t[k]) + '</span>';
        }).join('') + '</div>';
    }
    return h;
  }

  App.daySheet = function (d) {
    var now = new Date();
    var dt = new Date(now.getFullYear(), now.getMonth(), d);
    var t = A.timesFor(dt);
    var rows = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['duha', 'الضحى'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
    var du = A.duhaWindow(dt, t);
    A.openSheet('<h3>' + A.dateLabel(dt) + '</h3>' +
      rows.map(function (r) {
        var v = r[0] === 'duha' ? A.fmtT(du.startH) + ' – ' + A.fmtT(du.endH) : A.fmtT(t[r[0]]);
        return '<div class="srow"><span>' + r[1] + '</span><b>' + v + '</b></div>';
      }).join('') +
      '<div class="hint">الضحى: تبدأ بعد الشروق بربع ساعة وتنتهي قبل الظهر بعشر دقايق.</div>' +
      '<div class="hint">الحساب: ' + window.Prayer.METHODS[S().settings.method].name + ' · العصر على رأي الجمهور</div>' +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">تم</button>');
  };

  /* ---------- actions ---------- */
  App.useGps = function () {
    var st = S().settings;
    /* الويب: نفس الطلب من متصفح الجوال — الإذن بيطلع من المتصفح نفسه، والنتيجة
       بترجع لنفس المسار اللي جسر أندرويد بيرجّع منه (window.nativeLocation)
       علشان الحساب والاسم والرسائل تفضل زي ما هي في النسختين */
    if (!N || !N.requestLocation) {
      if (navigator.geolocation && navigator.geolocation.getCurrentPosition) {
        st.locating = true; st.locState = 'locating';
        A.save(); A.render();
        try {
          navigator.geolocation.getCurrentPosition(function (pos) {
            window.nativeLocation('ok', pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy || 0, 0, 'web');
          }, function (e) {
            var code = e && e.code;
            window.nativeLocation(code === 1 ? 'denied' : code === 3 ? 'timeout' : 'failed', null, null, 0, 0, 'web');
          }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 });
        } catch (e) {
          st.locating = false; st.locState = 'failed'; A.save(); A.render();
          A.toast('تعذّر تحديد الموقع — ' + locFallback(st));
        }
        return;
      }
      A.toast('تحديد الموقع مش مدعوم في المتصفح ده');
      return;
    }
    st.locating = true; st.locState = 'locating';
    A.save(); A.render();
    try { N.requestLocation(); } catch (e) {
      st.locating = false; st.locState = 'failed'; A.save(); A.render(); return;
    }
    /* the phone answers within its own timeout; this is the belt to that braces,
       so a silent bridge still ends with a message and the city underneath */
    if (gpsWatch) clearTimeout(gpsWatch);
    gpsWatch = setTimeout(function () {
      var s2 = S().settings;
      if (!s2.locating) return;
      s2.locating = false; s2.locState = 'timeout';
      A.save(); A.render();
      A.toast('تعذّر تحديد الموقع — ' + locFallback(s2));
    }, 26000);
  };
  App.useCity = function () {
    var st = S().settings;
    st.gps = false; st.locating = false; st.locState = '';
    if (gpsWatch) { clearTimeout(gpsWatch); gpsWatch = null; }
    A.save(); App.syncNative(); A.render();
    A.toast('تمت العودة إلى المدينة المختارة');
  };
  App.setAdhan = function (id) {
    S().settings.adhanSound = id;
    A.save(); App.syncNative(); A.render();
  };
  App.toggleAdhan = function () {
    var st = S().settings;
    st.adhanOn = !st.adhanOn;
    A.save(); App.syncNative(); A.render();
    A.toast(st.adhanOn ? 'الأذان مفعّل' : 'تم إيقاف الأذان');
  };
  App.testAdhan = function (id) {
    if (!N || !N.testAdhan) { A.toast('الأذان متاح على الهاتف فقط'); return; }
    try { N.testAdhan(id); } catch (e) {}
  };
  App.stopAdhan = function () { if (N && N.stopAdhan) { try { N.stopAdhan(); } catch (e) {} } };
  App.askNotif = function () { if (N && N.askNotifications) { try { N.askNotifications(); } catch (e) {} } };

  /* ---------- live compass ---------- */
  var compTimer = null;
  function startCompass() {
    stopCompass();
    if (!N || !N.startCompass) return;
    try { N.startCompass(); } catch (e) { return; }
    compTimer = setInterval(function () {
      if (A.current() !== 'prayer') { stopCompass(); return; }
      var az = 0;
      try { az = N.azimuth(); } catch (e) { return; }
      var q = A.qiblaDeg();
      var rel = (q - az + 360) % 360;
      var nd = document.getElementById('qneedle');
      var kb = document.getElementById('qkaaba');
      var hint = document.getElementById('qhint');
      if (nd) nd.innerHTML = '<i style="transform:rotate(' + rel.toFixed(1) + 'deg)"></i>';
      if (kb) kb.style.transform = 'translate(-50%,-50%) rotate(' + rel.toFixed(1) + 'deg) translateY(-52px)';
      if (hint) {
        var off = Math.abs(((rel + 180) % 360) - 180);
        hint.textContent = off < 6 ? 'مضبوط ✓ — أنت في اتجاه القبلة' : 'حرّك الهاتف يمينًا أو يسارًا حتى يشير السهم إلى أعلى (' + A.arNum(Math.round(off)) + '° بعيد)';
      }
    }, 140);
  }
  function stopCompass() {
    if (compTimer) { clearInterval(compTimer); compTimer = null; }
    if (N && N.stopCompass) { try { N.stopCompass(); } catch (e) {} }
  }

  /* ================= المفكرة: ملاحظات نصية + تسجيلات ================= */
  var recTimer = null, recStart = 0, recording = false;

  App.screens.notes = function () {
    var s = S();
    if (!s.notes) s.notes = [];
    var list = '';
    for (var i = 0; i < s.notes.length; i++) {
      var n = s.notes[i];
      var isVoice = !!(n.path || n.rec);
      list += '<div class="card" style="padding:12px 16px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
        (isVoice
          ? '<button class="pb-play" data-act="notePlay" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.IC.play + '</button>'
          : '<div class="snum" style="background:var(--gold-tint);color:#C99A34">' + A.IC.note + '</div>') +
        '<div style="flex:1;min-width:0" data-act="noteOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
          '<div style="font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + A.esc(n.t || (isVoice ? 'تسجيل' : 'ملاحظة')) + '</div>' +
          '<div class="muted" style="font-size:12px">' + A.esc(n.date) + (isVoice ? ' · ' + A.arNum(n.dur || 0) + ' ثانية' : '') + '</div>' +
        '</div>' +
        '<button class="btn-line mini" data-act="noteDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button></div>' +
        (n.body ? '<div class="muted" style="font-size:13px;line-height:1.8;margin-top:8px;max-height:56px;overflow:hidden">' + A.esc(n.body) + '</div>' : '') +
        '</div>';
    }
    if (!list) list = App.ui.card(App.ui.empty('لا توجد ملاحظات بعد.', 'اضغط + لإضافة ملاحظة، أو اضغط الزر الأحمر للتسجيل الصوتي.', 'ملاحظة جديدة', 'App.noteNew()'));

    document.getElementById('s-notes').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(s.notes.length) + ' ملاحظة · على جهازك فقط</div><h1>المفكرة</h1></div>' +
      '<div class="round-btn">' + A.IC.mic + '</div></div>' +
      '<div class="card" style="text-align:center;padding:18px 16px">' +
        '<button class="rec-btn' + ((recording || App.webRecActive) ? ' on' : '') + '" data-act="noteToggle" data-arg="[]">' +
          '<span class="rec-dot"></span>' + ((recording || App.webRecActive) ? 'إيقاف' : 'سجّل بصوتك') + '</button>' +
        '<div class="muted" style="font-size:12.5px;margin-top:10px" id="recState">' +
          ((recording || App.webRecActive) ? 'جارٍ التسجيل… اضغط «إيقاف» عند الانتهاء' : 'يُحفظ التسجيل على جهازك ولا يُرسل إلى أي جهة') + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:12px" data-act="noteNew" data-arg="[]">اكتب ملاحظة نصية</button>' +
      '</div>' + list + '<div style="height:14px"></div>';
  };

  App.noteNew = function () {
    A.openSheet('<h3>ملاحظة جديدة</h3>' +
      '<input type="text" id="nTitle" placeholder="العنوان…">' +
      '<textarea id="nBody" placeholder="اكتب ملاحظتك…" style="width:100%;height:130px;border:1px solid var(--line);' +
      'border-radius:14px;padding:12px;font-family:inherit;font-size:15px;background:var(--field);color:var(--ink);margin-bottom:10px"></textarea>' +
      '<button class="go" data-act="saveNote" data-arg="[]">حفظ</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
    setTimeout(function () { var el = document.getElementById('nTitle'); if (el) el.focus(); }, 60);
  };

  App.saveNote = function () {
    var t = (document.getElementById('nTitle').value || '').trim();
    var b = (document.getElementById('nBody').value || '').trim();
    if (!t && !b) { A.toast('أدخل نصًا أولًا'); return; }
    S().notes.unshift({ id: A.id(), t: t || 'ملاحظة', body: b, date: A.dateLabel() + ' · ' + A.fmtClock(padNow()) });
    A.save(); A.closeSheet(); A.render(); A.toast('حُفظت');
  };
  function padNow() {
    var d = new Date();
    return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  }

  App.noteOpen = function (i) {
    var n = S().notes[i]; if (!n) return;
    if (n.path) { App.notePlay(i); return; }
    A.openSheet('<h3>' + A.esc(n.t || 'ملاحظة') + '</h3>' +
      '<textarea id="nEdit" style="width:100%;height:180px;border:1px solid var(--line);border-radius:14px;padding:12px;' +
      'font-family:inherit;font-size:15px;background:var(--field);color:var(--ink);margin-bottom:10px">' + A.esc(n.body || '') + '</textarea>' +
      '<input type="text" id="nEditT" value="' + A.esc(n.t || '') + '" placeholder="العنوان">' +
      '<button class="go" data-act="saveNoteEdit" data-arg="' + App._.esc(JSON.stringify([i])) + '">حفظ التعديل</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };

  App.saveNoteEdit = function (i) {
    var n = S().notes[i]; if (!n) return;
    n.t = (document.getElementById('nEditT').value || '').trim() || 'ملاحظة';
    n.body = (document.getElementById('nEdit').value || '').trim();
    A.save(); A.closeSheet(); A.render(); A.toast('تم التعديل');
  };

  App.noteToggle = function () {
    /* على الويب مفيش جسر أندرويد: التسجيل بيمشي بـMediaRecorder */
    if (!N) {
      if (App.webAudio && App.webAudio.supported()) { App.noteToggleWeb(); return; }
      A.errToast('perm');
      return;
    }
    if (!recording) {
      var ok = true;
      try { ok = N.hasMicPermission(); } catch (e) { ok = false; }
      if (!ok) { try { N.askMic(); } catch (e) {} A.toast('اسمح باستخدام الميكروفون أولًا'); return; }
      var path = '';
      try { path = N.startRecording(); } catch (e) {}
      if (!path) { A.toast('تعذّر بدء التسجيل'); return; }
      recording = true; recStart = Date.now();
      A.render();
      recTimer = setInterval(function () {
        var el = document.getElementById('recState');
        if (el) el.textContent = 'جارٍ التسجيل… ' + A.arNum(Math.floor((Date.now() - recStart) / 1000)) + ' ثانية';
      }, 500);
    } else {
      var path2 = '';
      try { path2 = N.stopRecording(); } catch (e) {}
      recording = false;
      if (recTimer) { clearInterval(recTimer); recTimer = null; }
      var dur = Math.max(1, Math.round((Date.now() - recStart) / 1000));
      if (path2) {
        S().notes.unshift({ id: A.id(), path: path2, dur: dur, date: A.dateLabel() + ' · ' + A.fmtClock(padNow()), t: 'تسجيل صوتي' });
        A.save();
        A.toast('حُفظ التسجيل');
      } else {
        A.toast('التسجيل فشل — حاول مجددًا');
      }
      A.render();
    }
  };

  /* leaving the screen must not leave the recorder running in the background:
     the note is finished and kept, the same as if he had pressed stop */
  App.recordingStop = function () {
    if (!recording) return;
    try { App.noteToggle(); } catch (e) {}
  };

  App.notePlay = function (i) {
    var n = S().notes[i];
    if (!n) return;
    if (n.rec && App.webAudio) {
      App.webAudio.play(n.rec).then(function (ok) { if (!ok) A.toast('التسجيل مش موجود على الجهاز'); });
      return;
    }
    if (!N || !N.playNote) { A.toast('التشغيل متاح على الهاتف'); return; }
    try { N.playNote(n.path); } catch (e) {}
  };
  App.noteDelete = function (i) {
    var s = S(), n = s.notes[i]; if (!n) return;
    if (n.path && N && N.deleteNote) { try { N.deleteNote(n.path); } catch (e) {} }
    s.notes.splice(i, 1);
    A.save(); A.render(); A.toast('حُذفت');
  };

  /* boot: push settings to native once + ask for notifications once */
  setTimeout(function () {
    App.syncNative();
    var st = S();
    if (N && N.notificationsEnabled) {
      var ok = true;
      try { ok = N.notificationsEnabled(); } catch (e) {}
      if (!ok && !st._askedNotif) {
        st._askedNotif = true; A.save();
        try { N.askNotifications(); } catch (e) {}
      }
    }
  }, 900);
})();

;
/* ==== p8-wallet.js ==== */
/* Khaled Yousry — المكتبة (تقدم + اقتباسات) والمصروفات (ميزانية) */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  /* ================= المكتبة ================= */
  var bookFilter = 'reading';
  var BOOK_ST = [['reading', 'أقرأها الآن'], ['want', 'أرغب في قراءتها'], ['done', 'أتممت قراءتها']];

  function bookStatusLabel(st) {
    for (var i = 0; i < BOOK_ST.length; i++) if (BOOK_ST[i][0] === st) return BOOK_ST[i][1];
    return '';
  }
  function books() {
    var s = S();
    if (!s.books) s.books = [];
    return s.books;
  }
  function currentBooks() {
    return books().filter(function (b) { return bookFilter === 'all' || b.st === bookFilter; });
  }

  App.screens.library = function () {
    var all = books();
    var done = all.filter(function (b) { return b.st === 'done'; }).length;
    var reading = all.filter(function (b) { return b.st === 'reading'; }).length;
    var quotes = 0;
    for (var q = 0; q < all.length; q++) quotes += (all[q].quotes || []).length;

    var chips = '<div class="chips">' +
      BOOK_ST.map(function (x) {
        return '<button class="chip' + (bookFilter === x[0] ? ' on' : '') + '" data-act="bookFilter" data-arg="[&quot;' + x[0] + '&quot;]">' + x[1] + '</button>';
      }).join('') +
      '<button class="chip' + (bookFilter === 'all' ? ' on' : '') + '" data-act="bookFilter" data-arg="[&quot;all&quot;]">الكل</button></div>';

    var list = currentBooks();
    var body = '';
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      var pct = b.pages ? Math.min(1, (b.read || 0) / b.pages) : (b.st === 'done' ? 1 : 0);
      var leftPages = b.pages ? Math.max(0, b.pages - (b.read || 0)) : 0;
      var qn = (b.quotes || []).length;
      body += '<div class="card" style="padding:14px 16px">' +
        '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15.5px">' + A.esc(b.t) + '</h3>' +
        '<span class="pill ' + (b.st === 'done' ? 'p-low' : (b.st === 'want' ? 'p-tag' : 'p-mid')) + '">' + bookStatusLabel(b.st) + '</span></div>' +
        (b.a ? '<div class="muted" style="font-size:12.5px">' + A.esc(b.a) + '</div>' : '') +
        (b.pages ? '<div class="bar" style="margin-top:10px"><i style="width:' + (pct * 100).toFixed(0) + '%"></i></div>' +
          '<div class="muted" style="font-size:11.5px;margin-top:5px">' + A.arNum(b.read || 0) + ' من ' + A.arNum(b.pages) + ' صفحة' +
          (leftPages ? ' · متبقٍّ ' + A.arNum(leftPages) : '') + '</div>' : '') +
        (b.pages && b.st !== 'done' ? (function () {
          var pl = b.plan || {}, perDay = pl.perDay || 0;
          var left2 = Math.max(0, b.pages - (b.read || 0));
          var fin = perDay ? A.dateLabel(A.addDays(new Date(), Math.ceil(left2 / perDay))) : '';
          return '<div class="srow" style="margin-top:6px"><span>خطة القراءة</span>' +
            '<b style="color:var(--teal);font-size:12.5px">' +
            (perDay ? A.arNum(perDay) + ' صفحة/يوم · تخلص ' + A.esc(fin) : 'لسه مش محددة') + '</b></div>';
        })() : '') +
        (qn ? '<div class="quote-mini">' + A.IC.note + '<span>' + A.arNum(qn) + ' اقتباس محفوظ</span>' +
          '<button class="btn-line mini" data-act="quotesSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">عرض</button></div>' : '') +
        '<div style="display:flex;gap:8px;margin-top:11px;flex-wrap:wrap">' +
          (b.st !== 'done' && b.pages ? '<button class="btn-line" style="flex:1;padding:8px;font-size:13px" data-act="bookReadSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.t('كمّل القراءة') + '</button>' : '') +
          (b.st !== 'done' && b.pages ? '<button class="btn-line" style="padding:8px 12px;font-size:13px" data-act="bookPlanSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">الخطة</button>' : '') +
          (b.st !== 'done' ? '<button class="btn-teal" style="flex:1;padding:8px;font-size:13px" data-act="bookDone" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.t('أتممت قراءتها') + '</button>' :
            '<button class="btn-line" style="flex:1;padding:8px;font-size:13px" data-act="bookReopen" data-arg="' + App._.esc(JSON.stringify([i])) + '">أعِدها إلى القراءة</button>') +
          '<button class="btn-line" style="padding:8px 12px;font-size:13px" data-act="addQuoteSheet" data-arg="' + App._.esc(JSON.stringify([i])) + '">اقتباس</button>' +
          '<button class="btn-line" style="padding:8px 12px;font-size:13px" data-act="bookDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button>' +
        '</div></div>';
    }
    if (!body) body = App.ui.card(App.ui.empty('لا توجد كتب في هذا القسم.', 'اضغط + لإضافة كتاب.', 'إضافة كتاب', 'App.fab()'));

    document.getElementById('s-library').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(all.length) + ' كتاب · أقرأ الآن ' + A.arNum(reading) + ' · أُنجز ' + A.arNum(done) + '</div><h1>المكتبة</h1></div>' +
      '<div class="round-btn">' + A.IC.book + '</div></div>' +
      (all.length ? '<div class="card" style="padding:14px 16px;display:flex;gap:14px;justify-content:space-between;text-align:center">' +
        '<div style="flex:1"><div style="font-size:23px;font-weight:800;color:var(--teal)">' + A.arNum(reading) + '</div><div class="muted" style="font-size:11.5px">أقرأها الآن</div></div>' +
        '<div style="flex:1"><div style="font-size:23px;font-weight:800;color:var(--gold-d)">' + A.arNum(done) + '</div><div class="muted" style="font-size:11.5px">أتممت قراءتها</div></div>' +
        '<div style="flex:1"><div style="font-size:23px;font-weight:800">' + A.arNum(quotes) + '</div><div class="muted" style="font-size:11.5px">اقتباس</div></div>' +
      '</div>' : '') +
      chips + body + '<div style="height:14px"></div>';
  };

  App.bookFilter = function (f) { bookFilter = f; A.render(); };

  /* خطة القراءة: صفحات في اليوم، و«كمّل القراءة» بتسجّل اللي قريته فعلًا */
  App.bookPlanSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var pl = b.plan || {};
    A.openSheet('<h3>خطة القراءة</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.8;margin-bottom:8px">' +
      A.esc(b.t) + ' · متبقٍّ ' + A.arNum(Math.max(0, (b.pages || 0) - (b.read || 0))) + ' صفحة</div>' +
      '<div class="row2">' + [5, 10, 15, 20, 30, 50].map(function (n) {
        return '<button class="opt" data-act="bookPlanSet" data-arg="' + App._.esc(JSON.stringify([i,n])) + '">' + A.arNum(n) + ' صفحة/يوم</button>';
      }).join('') + '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };
  App.bookPlanSet = function (i, n) {
    var b = currentBooks()[i]; if (!b) return;
    b.plan = { perDay: n, start: A.today() };
    A.save(); A.closeSheet(); A.render();
    var left = Math.max(0, (b.pages || 0) - (b.read || 0));
    A.toast('الخطة: ' + A.arNum(n) + ' صفحة يوميًا · تخلص في ' + A.arNum(Math.ceil(left / n)) + ' يوم');
  };
  App.bookReadSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var per = (b.plan && b.plan.perDay) || 10;
    A.openSheet('<h3>كمّل القراءة</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.8;margin-bottom:8px">' + A.esc(b.t) +
      ' · وصلت لـ' + A.arNum(b.read || 0) + ' من ' + A.arNum(b.pages || 0) + '</div>' +
      '<input type="number" id="brn" inputmode="numeric" value="' + per + '" style="width:100%;font-family:inherit;font-size:16px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--field);color:var(--ink)">' +
      '<div class="muted" style="font-size:12px;margin:7px 2px">عدد الصفحات اللي قريتها دلوقتي</div>' +
      '<button class="go" data-act="bookReadSave" data-arg="' + App._.esc(JSON.stringify([i])) + '">أضِف</button>');
  };
  App.bookReadSave = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var n = parseInt(document.getElementById('brn').value, 10);
    if (!n || n <= 0) { A.toast('اكتب عدد صفحات صحيح'); return; }
    b.read = Math.min(b.pages || 9999, (b.read || 0) + n);
    if (b.pages && b.read >= b.pages) { b.st = 'done'; A.toast('تهانينا على إتمام الكتاب'); }
    A.save(); A.closeSheet(); A.render();
  };

  App.bookPages = function (i, n) {
    var b = currentBooks()[i]; if (!b) return;
    b.read = Math.min(b.pages || 9999, (b.read || 0) + n);
    if (b.pages && b.read >= b.pages) { b.st = 'done'; A.toast('تهانينا على إتمام الكتاب'); }
    A.save(); A.render();
  };
  App.bookDone = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    b.st = 'done';
    if (b.pages) b.read = b.pages;
    A.save(); A.render(); A.toast('تهانينا على إتمام الكتاب');
  };
  App.bookReopen = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    b.st = 'reading';
    if (b.pages && b.read >= b.pages) b.read = Math.max(0, b.pages - 1);
    A.save(); A.render();
  };
  App.bookDelete = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    A.openSheet('<h3>حذف كتاب</h3><div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">' +
      'سيؤدي هذا إلى حذف «' + A.esc(b.t) + '» وكل اقتباساته.</div>' +
      '<button class="go" style="background:#C4574A" data-act="bookDeleteYes" data-arg="' + App._.esc(JSON.stringify([i])) + '">احذف</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };
  App.bookDeleteYes = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var s = S();
    s.books = s.books.filter(function (x) { return x.id !== b.id; });
    A.save(); A.closeSheet(); A.render(); A.toast('تم الحذف');
  };

  App.addBookSheet = function () {
    A.openSheet('<h3>كتاب جديد</h3>' +
      '<input type="text" id="bkt" placeholder="اسم الكتاب…">' +
      '<input type="text" id="bka" placeholder="المؤلف (اختياري)">' +
      '<input type="number" id="bkp" placeholder="عدد الصفحات (اختياري)" inputmode="numeric">' +
      '<div class="row2">' + BOOK_ST.map(function (x, i) {
        return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-st="' + x[0] + '" data-act="pickBookSt" data-arg="[&quot;@el&quot;]">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="saveBook" data-arg="[]">حفظ الكتاب</button>');
  };
  var bookSt = 'reading';
  App.pickBookSt = function (b) {
    bookSt = b.getAttribute('data-st');
    var all = document.querySelectorAll('.sheet .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };
  App.saveBook = function () {
    var t = (document.getElementById('bkt').value || '').trim();
    if (!t) { A.toast('اكتب اسم الكتاب'); return; }
    var p = parseInt(document.getElementById('bkp').value, 10);
    books().push({
      id: A.id(), t: t,
      a: (document.getElementById('bka').value || '').trim(),
      pages: p > 0 ? p : 0, read: 0, st: bookSt, quotes: []
    });
    A.save(); A.closeSheet(); A.render(); A.toast('أُضيف إلى المكتبة');
  };

  /* ---------- quotes ---------- */
  App.addQuoteSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    A.openSheet('<h3>اقتباس من «' + A.esc(b.t) + '»</h3>' +
      '<textarea id="qText" placeholder="اكتب الاقتباس…" style="width:100%;height:110px;border:1px solid var(--line);' +
      'border-radius:14px;padding:12px;font-family:inherit;font-size:15px;background:var(--field);color:var(--ink);margin-bottom:10px"></textarea>' +
      '<input type="number" id="qPage" placeholder="رقم الصفحة (اختياري)" inputmode="numeric">' +
      '<button class="go" data-act="saveQuote" data-arg="' + App._.esc(JSON.stringify([i])) + '">حفظ الاقتباس</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
    setTimeout(function () { var el = document.getElementById('qText'); if (el) el.focus(); }, 60);
  };
  App.saveQuote = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var t = (document.getElementById('qText').value || '').trim();
    if (!t) { A.toast('أدخل الاقتباس أولًا'); return; }
    if (!b.quotes) b.quotes = [];
    var pg = parseInt(document.getElementById('qPage').value, 10);
    b.quotes.unshift({ t: t, p: pg > 0 ? pg : 0 });
    A.save(); A.closeSheet(); A.render(); A.toast('حُفظ الاقتباس');
  };
  App.quotesSheet = function (i) {
    var b = currentBooks()[i]; if (!b) return;
    var rows = (b.quotes || []).map(function (q, n) {
      return '<div class="card" style="margin:0 0 10px;background:var(--soft)">' +
        '<div style="font-size:14.5px;line-height:1.9">' + A.esc(q.t) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">' +
        '<span class="muted" style="font-size:11.5px">' + (q.p ? 'صفحة ' + A.arNum(q.p) : '') + '</span>' +
        '<button class="btn-line mini" data-act="delQuote" data-arg="' + App._.esc(JSON.stringify([i,n])) + '">حذف</button></div></div>';
    }).join('');
    A.openSheet('<h3>اقتباسات «' + A.esc(b.t) + '»</h3>' + (rows || '<div class="empty">لا توجد اقتباسات بعد</div>') +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };
  App.delQuote = function (i, n) {
    var b = currentBooks()[i]; if (!b || !b.quotes) return;
    b.quotes.splice(n, 1);
    A.save(); A.closeSheet(); A.render();
    A.quotesSheet(i);
  };

  /* ================= المصروفات ================= */
  var CATS = [['أكل', '#E06B5B'], ['مواصلات', '#2A8C70'], ['بيت', '#C99A34'], ['شغل', '#5C6F67'], ['تاني', '#8C9A93']];
  function catLabel(c) { return ({'أكل':'طعام','مواصلات':'تنقّل','بيت':'منزل','شغل':'عمل','تاني':'أخرى'})[c] || c; }
  var exFilter = 'month';
  var monthShift = 0;

  function catColor(c) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][1];
    return '#8C9A93';
  }
  function monthKey(d) { return d.slice(0, 7); }
  function viewMonth() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth() + monthShift, 1);
  }
  function viewKey() {
    var d = viewMonth();
    return d.getFullYear() + '-' + ((d.getMonth() + 1) < 10 ? '0' : '') + (d.getMonth() + 1);
  }
  function arMonth(d) {
    return ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][d.getMonth()] + ' ' + A.arNum(d.getFullYear());
  }

  App.screens.expenses = function () {
    var s = S();
    if (!s.expenses) s.expenses = [];
    var ex = s.expenses;
    var today = A.today(), mk = viewKey();
    var todayTotal = 0, monthTotal = 0, byCat = {}, count = 0;
    for (var i = 0; i < ex.length; i++) {
      if (ex[i].date === today) todayTotal += ex[i].amount;
      if (monthKey(ex[i].date) === mk) {
        monthTotal += ex[i].amount; count++;
        byCat[ex[i].cat] = (byCat[ex[i].cat] || 0) + ex[i].amount;
      }
    }
    var list = ex.filter(function (e) { return exFilter === 'all' || monthKey(e.date) === mk; });
    var budget = s.settings.budget || 0;
    var pct = budget ? monthTotal / budget : 0;
    var over = budget && monthTotal > budget;
    var vm = viewMonth();
    var daysInMonth = new Date(vm.getFullYear(), vm.getMonth() + 1, 0).getDate();
    var isThisMonth = monthShift === 0;
    var daysGone = isThisMonth ? new Date().getDate() : daysInMonth;
    var perDay = monthTotal / Math.max(1, daysGone);
    var leftDays = Math.max(0, daysInMonth - daysGone);
    var perDayLeft = (budget && !over && leftDays) ? (budget - monthTotal) / leftDays : 0;

    var catBars = '';
    var keys = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    for (var k = 0; k < keys.length; k++) {
      var p = monthTotal ? byCat[keys[k]] / monthTotal : 0;
      catBars += '<div style="margin-top:9px"><div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600">' +
        '<span>' + A.esc(catLabel(keys[k])) + '</span><span>' + A.arNum(Math.round(byCat[keys[k]])) + ' ج</span></div>' +
        '<div class="bar" style="margin-top:5px"><i style="width:' + (p * 100).toFixed(0) + '%;background:' + catColor(keys[k]) + '"></i></div></div>';
    }

    var rows = '';
    for (var j = 0; j < list.length; j++) {
      var e = list[j];
      var dl = e.date === today ? 'اليوم' : A.dateLabel(new Date(e.date + 'T12:00:00'));
      rows += '<div class="task" style="align-items:center">' +
        '<div class="txt"><div style="font-weight:700">' + A.esc(e.note || catLabel(e.cat)) + '</div>' +
        '<div class="task-meta"><span>' + A.esc(dl) + '</span><span>·</span>' +
        '<span class="pill p-tag">' + A.esc(catLabel(e.cat)) + '</span></div></div>' +
        '<div style="font-weight:800;font-size:14.5px;white-space:nowrap">' + A.arNum(Math.round(e.amount)) + ' ج</div>' +
        '<button class="task-more" data-act="expDelete" data-arg="' + App._.esc(JSON.stringify([j])) + '" aria-label="حذف">×</button>' +
        '</div>';
    }
    if (!rows) rows = A.emptyAct('لا توجد مصروفات في هذا الشهر.', 'اضغط + لتسجيل أول مصروف.', 'تسجيل مصروف', 'App.fab()');

    document.getElementById('s-expenses').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(ex.length) + ' عملية · ' + A.esc(arMonth(vm)) + '</div><h1>المصروفات</h1></div>' +
      '<div class="round-btn">' + A.IC.wallet + '</div></div>' +
      '<div class="hero" style="padding:18px">' +
        '<div class="hero-top"><div><div class="lbl">مصروف الشهر</div>' +
        '<div class="name" style="font-size:28px">' + Math.round(monthTotal) + ' <span style="font-size:16px">جنيه</span></div>' +
        '<div class="time" style="font-size:14px">' + (isThisMonth ? 'اليوم: ' + A.arNum(Math.round(todayTotal)) + ' جنيه' : 'متوسط اليوم: ' + A.arNum(Math.round(perDay)) + ' جنيه') + '</div></div>' +
        '<div style="opacity:.9">' + A.IC.wallet.replace('<svg', '<svg width="46" height="46"') + '</div></div>' +
        (budget ? '<div style="position:relative;z-index:1;margin-top:12px">' +
          '<div class="bar" style="background:rgba(255,255,255,.22);margin-top:0"><i style="width:' + Math.min(100, pct * 100).toFixed(0) + '%;background:' + (over ? '#FFB4A8' : '#F2C96D') + '"></i></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-top:6px;opacity:.95">' +
          '<span>' + (over ? 'تجاوزت الميزانية بـ ' + A.arNum(Math.round(monthTotal - budget)) + ' ج' : 'متبقٍّ من الميزانية ' + A.arNum(Math.round(budget - monthTotal)) + ' ج') + '</span>' +
          '<span dir="ltr">' + Math.round(pct * 100) + '%</span></div>' +
          (perDayLeft && !over ? '<div style="font-size:11.5px;opacity:.85;margin-top:3px">يمكنك إنفاق ' + A.arNum(Math.round(perDayLeft)) + ' جنيه يوميًا لبقية الشهر</div>' : '') +
          '</div>' : '<div style="position:relative;z-index:1;margin-top:10px;font-size:12px;opacity:.9">' + A.t('حدّد ميزانية الشهر أدناه لمتابعة إنفاقك') + '</div>') +
      '</div>' +
      '<div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px">' +
        '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft)" data-act="expMonth" data-arg="[-1]" style="font-size:20px;font-weight:800;color:var(--ink)">‹</button>' +
        '<div style="text-align:center"><div style="font-size:14.5px;font-weight:800">' + A.esc(arMonth(vm)) + '</div>' +
        '<div class="muted" style="font-size:11px">' + A.arNum(count) + ' عملية</div></div>' +
        '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft)' + (monthShift === 0 ? ';opacity:.4' : '') + '" data-act="expMonth" data-arg="[1]" style="font-size:20px;font-weight:800;color:var(--ink)">›</button>' +
      '</div>' +
      '<div class="chips">' +
        '<button class="chip' + (exFilter === 'month' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;month&quot;]">' + A.t('شهر واحد') + '</button>' +
        '<button class="chip' + (exFilter === 'all' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;all&quot;]">' + A.t('كل الفترات') + '</button>' +
      '</div>' +
      '<div class="card"><div class="srow"><span>' + A.t('ميزانية الشهر') + '</span>' +
        '<span style="display:flex;align-items:center;gap:8px">' +
        '<input type="number" inputmode="numeric" value="' + (budget || '') + '" placeholder="مثلاً 3000" ' +
        'style="width:110px;border:1px solid var(--line);border-radius:12px;padding:8px;font-family:inherit;font-size:14px;background:var(--field);color:var(--ink);text-align:center" ' +
        'onchange="App.setBudget(this.value)"><span class="muted" style="font-size:12px">جنيه</span></span></div>' +
        '<div class="srow"><span>' + A.t('متوسط الصرف اليومي') + '</span><b>' + A.arNum(Math.round(perDay)) + ' ج</b></div>' +
        '<div class="srow"><span>' + A.t('عدد العمليات') + '</span><b>' + A.arNum(count) + '</b></div>' +
        (keys.length ? '<div class="srow"><span>أعلى فئات الإنفاق</span><b style="color:#E06B5B">' + A.esc(keys[0]) + '</b></div>' : '') +
      '</div>' +
      (catBars ? '<div class="card"><div class="card-h"><h3>التوزيع</h3></div>' + catBars + '</div>' : '') +
      '<div class="card" style="padding:6px 16px">' + rows + '</div>' +
      '<div style="height:14px"></div>';
  };

  App.expFilter = function (f) { exFilter = f; A.render(); };
  App.expMonth = function (n) {
    monthShift += n;
    if (monthShift > 0) monthShift = 0;
    A.render();
  };
  App.setBudget = function (v) {
    var n = parseFloat(v);
    S().settings.budget = (!n || n < 0) ? 0 : Math.round(n);
    A.save(); A.render();
    A.toast(S().settings.budget ? 'حُفظت الميزانية' : 'أُزيلت الميزانية');
  };
  App.expDelete = function (i) {
    var s = S();
    var list = s.expenses.filter(function (e) { return exFilter === 'all' || monthKey(e.date) === viewKey(); });
    var e = list[i]; if (!e) return;
    s.expenses = s.expenses.filter(function (x) { return x.id !== e.id; });
    A.save(); A.render(); A.toast('تم الحذف');
  };
  var expCat = 'أكل';
  App.addExpenseSheet = function () {
    expCat = 'أكل';
    A.openSheet('<h3>مصروف جديد</h3>' +
      '<input type="number" id="exa" placeholder="المبلغ بالجنيه…" inputmode="numeric">' +
      '<div class="row2" id="exCats">' + CATS.map(function (c, i) {
        return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-c="' + c[0] + '" data-act="pickExpCat" data-arg="[&quot;@el&quot;]">' + catLabel(c[0]) + '</button>';
      }).join('') + '</div>' +
      '<input type="text" id="exn" placeholder="فيمَ أُنفِق؟ (اختياري)">' +
      '<button class="go" data-act="saveExpense" data-arg="[]">حفظ</button>');
    setTimeout(function () { var el = document.getElementById('exa'); if (el) el.focus(); }, 60);
  };
  App.pickExpCat = function (b) {
    expCat = b.getAttribute('data-c');
    var all = document.querySelectorAll('#exCats .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };
  App.saveExpense = function () {
    var v = parseFloat(document.getElementById('exa').value);
    if (!v || v <= 0) { A.toast('اكتب المبلغ'); return; }
    var s = S();
    s.expenses.unshift({
      id: A.id(), amount: Math.round(v * 100) / 100, cat: expCat,
      note: (document.getElementById('exn').value || '').trim(), date: A.today()
    });
    A.save(); A.closeSheet(); A.render();
    var budget = s.settings.budget || 0;
    if (budget) {
      var mk = A.today().slice(0, 7), tot = 0;
      for (var i = 0; i < s.expenses.length; i++) if (monthKey(s.expenses[i].date) === mk) tot += s.expenses[i].amount;
      if (tot > budget) A.toast('تنبيه: تجاوزت ميزانية الشهر');
      else A.toast('تم التسجيل');
    } else A.toast('تم التسجيل');
  };
})();

;
/* ==== p9-settings.js ==== */
/* Khaled Yousry — الإعدادات الكاملة + النسخ الاحتياطي */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var N = window.Android || null;

  var VERSION = '1.12.57';

  /* خيار «عاصمة بلدي»: الافتراضي لما المستخدم ما يختارش مدينة بنفسه */
  function autoCityLabel() {
    var cap = window.App && window.App._ && window.App._.capitalCity
      ? window.App._.capitalCity(window.App._.profileCountry()) : null;
    /* اسم المدينة بلغة الواجهة: A.city() بيرجّع الاسم المناسب للغة (وعاصمة
       البلد بالإنجليزي «Egypt · capital») */
    var shown = cap ? (A.city ? A.city().n : cap.n) : '';
    return 'عاصمة بلدي (تلقائي)' + (shown ? ' — ' + shown : '');
  }
  /* ضبط التاريخ الهجري يدوي: الإزاحة محفوظة في الإعدادات وبتتطبّق في A.hijri */
  function hijriShiftNow() {
    var n = parseInt(S().settings.hijriShift, 10);
    return isNaN(n) ? 0 : n;
  }
  function hijriShiftLabel() {
    var n = hijriShiftNow();
    if (!n) return 'مطابق لأم القرى';
    return (n > 0 ? '+' + A.arNum(n) : '−' + A.arNum(-n)) + ' يوم';
  }
  App.hijriStep = function (d) {
    var cur = hijriShiftNow();
    var next = (d === 0) ? 0 : Math.max(-5, Math.min(5, cur + d));
    S().settings.hijriShift = next;
    A.save(); A.render();
    if (next === cur) A.toast('أقصى ضبط ±٥ أيام');
    else A.toast('التاريخ الهجري: ' + A.hijriLabel(new Date()));
  };
  var PRAYERS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  /* خمس درجات و«طبيعي» في النص: هو اللي الصفحة بتترسم عليه أصلًا، والباقي
     معامل تكبير/تصغير على نوع الحرف والمسافة بين السطور مع بعض */
  var SIZES = [{ n: 'صغير', px: 18 }, { n: 'طبيعي', px: 20 }, { n: 'متوسط', px: 21.5 }, { n: 'كبير', px: 23 }, { n: 'كبير جدًا', px: 24.5 }];
  /* ١٠ مظاهر بس، ألوان هادية. كل مظهر ليه نسخة فاتحة ونسخة داكنة في
     style.css — والوضع (فاتح/داكن) مستقل تمامًا عن اختيار المظهر. */
  var PALETTES = [
    ['classic', 'كلاسيكي', '#2A8C70', '#FCF6E9', 'light'],
    ['sand', 'رملي', '#9A7434', '#FBF4E4', 'light'],
    ['sage', 'أخضر فاتح', '#4E7C5B', '#F6FAF4', 'light'],
    ['sky', 'أزرق فاتح', '#3D6E9E', '#F7FAFD', 'light'],
    ['rose', 'وردي هادئ', '#A6415A', '#FCF6F3', 'light'],
    ['night', 'ليل', '#141926', '#C3CFE4', 'dark'],
    ['charcoal', 'فحمي', '#1B1B1B', '#C9A24A', 'dark'],
    ['forest', 'أخضر غامق', '#14201B', '#9ED0AA', 'dark'],
    ['plum', 'بنفسجي', '#211727', '#D9B0D0', 'dark'],
    ['stone', 'رمادي دافئ', '#1D1B16', '#C9A86A', 'dark']
  ];
  function paletteChoices() {
    var selected = App.paletteId();
    return '<div class="palette-choices" role="group" aria-label="ألوان الواجهة">' + PALETTES.map(function (p) {
      var on = p[0] === selected;
      return '<button type="button" class="palette-choice' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-palette-choice="' + p[0] + '" data-act="palette" data-arg="' + p[0] + '">' +
        '<span class="palette-swatch" aria-hidden="true"><i style="background:' + p[2] + '"></i><i style="background:' + p[3] + '"></i></span>' +
        '<span class="palette-name">' + p[1] + '</span><span class="palette-check" aria-hidden="true">' + (on ? '✓' : '') + '</span></button>';
    }).join('') + '</div>';
  }
  var REMIND = [[0, 'متوقف'], [5, '٥ دقائق'], [10, '١٠ دقائق'], [15, '١٥ دقيقة'], [30, 'نصف ساعة']];
  /* نغمة التذكير قبل الصلاة: آية «إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ
     كِتَابًا مَوْقُوتًا» بصوت المنشاوي (اختيار خالد)، أو صوت الأذان نفسه */
  var REMSOUNDS = [
    ['ayah', 'آية التذكير — محمد صديق المنشاوي'],
    ['adhan', 'نفس صوت الأذان المختار'],
    ['silent', 'بدون صوت (إشعار بس)']
  ];

  A.MUSHAF_SIZES = SIZES;

  /* ---------- small ui helpers ---------- */
  function seg(opts, cur, fn) {
    return '<div class="seg">' + opts.map(function (o) {
      return '<button class="' + (String(o[0]) === String(cur) ? 'on' : '') +
        '" data-act="' + fn + '" data-arg="[&quot;' + o[0] + '&quot;]">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  /* سويتش الإعدادات: بياخد اسم الفعل ووسائطه، مش نص كود */
  function sw(on, act, args) {
    var a = args ? JSON.stringify(args).replace(/"/g, '&quot;') : '[]';
    return '<button class="switch' + (on ? ' on' : '') + '" data-act="' + act + '" data-arg="' + a + '"><i></i></button>';
  }
  function notifOk() {
    var ok = true;
    if (N && N.notificationsEnabled) { try { ok = N.notificationsEnabled(); } catch (e) {} }
    return ok;
  }

  /* ================= الإعدادات ================= */
  App.screens.more = function () {
    var st = S().settings;
    var adhans = window.App.ADHANS || [];
    var sizeIdx = Math.max(0, Math.min(SIZES.length - 1, st.mushafSize == null ? 1 : (st.mushafSize | 0)));
    var ok = notifOk();

    var perPrayer = PRAYERS.map(function (p) {
      /* الوسيط بيتحول لـJSON جوه sw()، فبنبعت الاسم نفسه مش بين علامات —
         الاقتباس الزيادة كان بيعمل مفتاح جديد اسمه "\"fajr\"" والمفتاح
         الحقيقي ما بيتغيرش، فالمفتاح كان بيرجع لحاله بعد كل ضغطة */
      return '<div class="srow"><span>' + p[1] + '</span>' + sw(!!st.adhanPer[p[0]], 'togglePer', [p[0]]) + '</div>';
    }).join('');

    var sounds = adhans.map(function (a) {
      return '<div class="srow" style="border-bottom:1px solid var(--line)">' +
        '<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600">' +
          '<button class="radio' + (st.adhanSound === a.id ? ' on' : '') + '" data-act="setAdhan" data-arg="' + App._.esc(JSON.stringify([a.id])) + '"></button>' +
          a.name + '</span>' +
        '<button class="btn-line mini" data-act="testAdhan" data-arg="' + App._.esc(JSON.stringify([a.id])) + '">اسمع</button></div>';
    }).join('');

    var remSounds = REMSOUNDS.map(function (r) {
      return '<div class="srow" style="border-bottom:1px solid var(--line)">' +
        '<span style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600">' +
          '<button class="radio' + ((st.reminderSound || 'ayah') === r[0] ? ' on' : '') + '" data-act="setReminderSound" data-arg="' + App._.esc(JSON.stringify([r[0]])) + '"></button>' +
          r[1] + '</span>' +
        (r[0] === 'silent' ? '' : '<button class="btn-line mini" data-act="testReminder" data-arg="' + App._.esc(JSON.stringify([r[0]])) + '">اسمع</button>') +
        '</div>';
    }).join('');

    var locState = st.locating ? 'locating' : (st.locState || (st.gps ? 'fixed' : ''));
    var locWhy = {
      denied: 'لم يُسمح بالوصول إلى الموقع',
      off: 'خدمة الموقع مقفولة على الهاتف',
      timeout: 'لم يصل موقع جديد',
      failed: 'تعذّر تحديد الموقع'
    }[locState];
    var locFallback = (st.gps && st.lat != null) ? 'المواقيت على آخر موقع محدد' : 'المواقيت على مدينتك المختارة';
    var locLine = locState === 'locating' ? 'جارٍ تحديد موقعك…'
      : locState === 'fixed' ? 'موقعك محدد' + (st.locAcc ? ' · دقة ≈ ' + A.arNum(Math.round(st.locAcc)) + ' م' : '')
      : locState === 'last' ? 'آخر موقع معروف' + (st.locAge ? ' قبل ' + A.arNum(Math.max(1, Math.round(st.locAge / 60000))) + ' دقيقة' : '')
      : locWhy ? locWhy + ' — ' + locFallback
      : locFallback;
    var gpsRow =
      '<div class="srow"><span>الموقع</span><b style="font-size:12.5px;color:var(--teal);max-width:60%;text-align:left;line-height:1.5">' + locLine + '</b></div>' +
      '<button class="btn-teal" style="width:100%;margin-top:8px" data-act="useGps" data-arg="[]">' + (st.locating ? 'جارٍ التحديد…' : 'حدّد موقعي الآن') + '</button>' +
      (st.gps ? '<button class="btn-line" style="width:100%;margin-top:8px" data-act="useCity" data-arg="[]">استخدم مدينتي المختارة</button>' : '') +
      '<div class="hint">' + A.t("لو تعذّر تحديد الموقع تفضل المواقيت محسوبة من المدينة المختارة تحت.") + '</div>';

    document.getElementById('s-more').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.t('جميع أقسام التطبيق') + ' · ' + A.t('الإصدار') + ' ' + A.arNum(VERSION) + '</div><h1>' + A.t('الإعدادات') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.gear + '</div></div>' +

            '<div class="grp">تعديل البيانات الشخصية</div>' +
      App.ui.card(
        '<label class="ob-lbl">' + A.t('الاسم بالعربي') + '</label>' +
        '<input class="ob-in" id="pf-name" type="text" value="' + A.esc((A.state().profile && A.state().profile.name) || '') + '" placeholder="اسمك">' +
        '<label class="ob-lbl" style="margin-top:12px">' + A.t('الاسم بالإنجليزي (اختياري)') + '</label>' +
        '<input class="ob-in" id="pf-name-en" type="text" dir="ltr" value="' + A.esc((A.state().profile && A.state().profile.nameEn) || '') + '" placeholder="Khaled Yousry">' +
        '<label class="ob-lbl" style="margin-top:12px">العمر</label>' +
        '<input class="ob-in" id="pf-age" type="number" min="5" max="120" inputmode="numeric" value="' + A.esc(String(window.App.profileAge ? window.App.profileAge() : '')) + '" placeholder="كام سنة">' +
        '<label class="ob-lbl" style="margin-top:12px">البلد</label>' +
        window.App.countryField('pf-country', (A.state().profile || {}).country) +
        '<button class="btn-teal" style="width:100%;margin-top:12px" data-act="saveProfile" data-arg="[]">حفظ</button>') +

'<div class="grp">المظهر</div>' +
      App.ui.card(App.ui.btn(A.t('تخصيص الرئيسية'), 'homeCustomize', { ghost: true, style: 'width:100%' })) +
      App.ui.card(
        '<div class="srow" style="border:0;padding-bottom:6px"><span>' + A.t('اللغة') + '</span></div>' +
        '<div class="chips" style="margin:0;padding:0 0 4px;flex-wrap:wrap;overflow:visible">' +
          (window.I18N_LANGS || [['ar', 'العربية']]).map(function (L) {
            return '<button class="chip' + ((A.state().settings.lang || 'ar') === L[0] ? ' on' : '') +
              '" data-act="setLang" data-arg="[&quot;' + L[0] + '&quot;]">' + L[1] + '</button>';
          }).join('') 
      ) +
        '<div class="hint" style="margin-top:0">' + A.t('الترجمة للواجهة والمحتوى. القرآن والتفسير بيفضلوا عربي في كل لغة، والسيرة النبوية عربي وإنجليزي.') + '</div>' +
        '<div class="srow" style="border:0;padding-bottom:6px;margin-top:10px"><span>وضع الشاشة</span></div>' +
        seg([['auto', 'حسب النظام'], ['light', 'فاتح'], ['dark', 'داكن']], st.theme || 'auto', 'setTheme') +
        '<div class="hint">' + A.t("«حسب النظام» يتبع التطبيق مظهر النظام تلقائيًا.") + '</div>' +
        '<div class="srow palette-heading"><span>ألوان الواجهة</span></div>' + paletteChoices() +
        ((window.App && window.App.canVibrate && window.App.canVibrate())
          ? '<div class="srow" style="margin-top:6px"><span>اهتزاز عند التسبيح</span>' + sw(st.vibrate !== false, 'toggleVibrate') + '</div>'
          : '<div class="srow" style="margin-top:6px"><span>اهتزاز عند التسبيح</span><b style="font-size:12px;color:var(--muted);max-width:62%;text-align:left;line-height:1.6">المتصفح ده مش بيدعم الاهتزاز — بيشتغل في تطبيق أندرويد</b></div>') +
      '</div>' +

      '<div class="grp">الصلاة والمواقيت</div>' +
      App.ui.card(
        '<div class="srow"><span>المدينة (تُستخدم لو تعذّر تحديد الموقع)</span><select onchange="App.setCity(this.value)">' +
        '<option value=""' + ((!st.city || !A.CITIES[st.city]) ? ' selected' : '') + '>' + autoCityLabel() + '</option>' +
        Object.keys(A.CITIES).map(function (k) {
          return '<option value="' + k + '"' + (st.city === k && !st.gps ? ' selected' : '') + '>' + A.CITIES[k].n + '</option>';
        }).join('') + '</select></div>' +
        '<div class="srow"><span>طريقة الحساب</span><select onchange="App.setMethod(this.value)">' +
        Object.keys(window.Prayer.METHODS).map(function (k) {
          return '<option value="' + k + '"' + (st.method === k ? ' selected' : '') + '>' + window.Prayer.METHODS[k].name + '</option>';
        }).join('') + '</select></div>' +
        gpsRow +
        '<div class="srow"><span>نظام ٢٤ ساعة</span>' + sw(!!st.h24, 'toggle24') + '</div>' 
      ) +

      '<div class="grp">التاريخ الهجري</div>' +
      App.ui.card(
        '<div class="srow"><span>تاريخ اليوم</span>' +
          '<b style="font-size:13px">' + A.hijriLabel(new Date()) + '</b></div>' +
        '<div class="srow"><span>' + A.t('ضبط التاريخ الهجري يدوي') + '</span>' +
          '<span style="display:flex;align-items:center;gap:8px">' +
            '<button class="btn-line mini" style="white-space:nowrap" data-act="hijriStep" data-arg="[-1]">− يوم</button>' +
            '<b style="min-width:58px;text-align:center;font-size:12.5px">' + hijriShiftLabel() + '</b>' +
            '<button class="btn-line mini" style="white-space:nowrap" data-act="hijriStep" data-arg="[1]">+ يوم</button>' +
          '</span></div>' +
        (hijriShiftNow() ? '<button class="btn-line" style="width:100%;margin-top:8px" data-act="hijriStep" data-arg="[0]">' + A.t('إرجاع لتقويم أم القرى') + '</button>' : '') +
        '<div class="hint">' + A.t('التقويم أم القرى. لو بلدك متقدم أو متأخر يوم، ظبّطه من هنا وبيتطبّق في كل التطبيق.') + '</div>' 
      ) +

      '<div class="grp">الأذان والتنبيهات</div>' +
      App.ui.card(
        '<div class="srow"><span>الأذان مفعّل</span>' + sw(!!st.adhanOn, 'toggleAdhan') + '</div>' +
        '<div class="hint">' + A.t('يوقف هذا المفتاح الأذان لجميع الصلوات. يمكنك إيقافه لصلاة معيّنة من الخيارات أدناه.') + '</div>' +
        '<div style="font-size:13px;font-weight:800;margin:12px 0 0">الصلوات التي يُفعّل لها الأذان؟</div>' +
        perPrayer +
        '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">صوت الأذان</div>' +
        sounds +
        '<div class="srow"><span>تذكير قبل الصلاة</span>' +
          '<select onchange="App.setReminder(this.value)">' +
          REMIND.map(function (r) { return '<option value="' + r[0] + '"' + (st.reminderMin === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') +
          '</select></div>' +
        '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">نغمة التذكير</div>' +
        remSounds +
        '<div class="srow"><span>إشعارات التطبيق</span>' +
          '<span class="dot-badge' + (ok ? '' : ' bad') + '"><i></i>' + (ok ? 'مفعّلة' : 'غير مفعّلة') + '</span></div>' +
        (ok ? '' : '<button class="btn-teal" style="width:100%;margin-top:8px" data-act="askNotif" data-arg="[]">اسمح بالإشعارات</button>') +
        '<button class="btn-line" style="width:100%;margin-top:8px" data-act="stopAdhan" data-arg="[]">إيقاف الأذان إذا كان جاريًا</button>' 
      ) +

      '<div class="grp">المصحف والتلاوة</div>' +
      App.ui.card(
        '<div class="rowlink" data-act="mushafSettings" data-arg="[]"><span>إعدادات المصحف</span><span class="val">حجم الخط · القارئ · المرجعيات</span></div>' +
        '<div class="hint">' + A.t('إعدادات القراءة نفسها موجودة جوّه المصحف كمان، من الترس اللي في شريط القارئ.') + '</div>' +
        '<div class="srow" style="border:0;padding-bottom:6px"><span>حجم خط المصحف</span></div>' +
        seg(SIZES.map(function (s, i) { return [i, s.n]; }), sizeIdx, 'App.setMushafSize') +
        '<div class="mushafPrev" style="font-size:' + SIZES[sizeIdx].px + 'px">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' +
        '<div class="hint">' + A.t('نص المصحف متاح من دون إنترنت. تتطلب التلاوات غير المحفوظة اتصالًا بالإنترنت.') + '</div>' 
      ) +

      '<div class="grp">البيانات</div>' +
      App.ui.card(
        /* كارت النسخة الاحتياطية بالنص بيتملّى من p24-backup.js، عشان الصيغة
           تفضل نفس اللي التطبيق بيصدرها (JSON للحالة كلها) */
        '<div id="bk-card"></div>' +
        '<div class="rowlink" data-act="resetAll" data-arg="[]"><span class="danger">حذف كل البيانات</span>' + A.IC.chev + '</div>' +
        '<div class="hint">' + A.t('تشمل النسخة جميع المهام والأهداف والأذكار والمكتبة والمصروفات والإعدادات.') + '</div>' 
      ) +

      '<div class="grp">عن التطبيق</div>' +
      App.ui.card(
        '<div class="srow"><span>الاسم</span><b>خالد يسري</b></div>' +
        '<div class="srow"><span>الإصدار</span><b>' + A.arDigits(VERSION) + '</b></div>' +
      (function () {
        /* عدّاد أخطاء الأزرار: أي فعل بيرمي استثناء بيتسجل، والرقم بيبان هنا
           بدل ما الزرار يفضل شكله مش متجاوب ومفيش أي أثر */
        var ei = (App.errorInfo && App.errorInfo()) || { count: 0, last: '' };
        if (!ei.count) return '';
        return '<div class="srow"><span>أخطاء التشغيل</span><b style="color:#8A1F1F">' + A.arNum(ei.count) + '</b></div>' +
          '<div class="muted" style="font-size:11.5px;line-height:1.7;padding:0 0 8px;word-break:break-word">' +
          A.esc(String(ei.last || '').slice(0, 120)) + '</div>';
      })() +
        '<div class="muted" style="font-size:13px;line-height:1.9;margin-top:10px">' +
        '' + A.t('تُحفظ بياناتك على جهازك من دون حساب أو تتبّع. الأذكار من حصن المسلم، وتُحسب المواقيت على جهازك.') + '' 
      ) +
      '</div>' +
      '<div style="height:18px"></div>';
  };

  /* ---------- setters ---------- */
  if (App.action) App.action('palette', function (id) {
    var btn = document.querySelector('[data-act="palette"][data-arg="' + id + '"]');
    if (btn) App.selectPalette(btn);
  });
  App.selectPalette = function (button) {
    var v = button && button.getAttribute('data-palette-choice');
    if (!PALETTES.some(function (p) { return p[0] === v; })) return;
    S().settings.palette = v;
    /* اختيار المظهر ما بيغيّرش الوضع (فاتح/داكن): كل مظهر ليه نسخة فاتحة
       ونسخة داكنة، والوضع بيفضل زي ما المستخدم معلّم عليه. */
    A.save(); App.applyTheme();
    var buttons = document.querySelectorAll('.palette-choice');
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute('data-palette-choice') === v;
      buttons[i].classList.toggle('on', on);
      buttons[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      buttons[i].querySelector('.palette-check').textContent = on ? '✓' : '';
    }
  };
  App.setTheme = function (v) {
    S().settings.theme = v; A.save(); App.applyTheme(); A.render();
    A.toast(v === 'auto' ? 'سيتبع التطبيق مظهر النظام' : (v === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'));
  };
  App.toggleVibrate = function () {
    var st = S().settings;
    st.vibrate = st.vibrate === false;
    /* نفس مفتاح المسبحة: الشاشتين ما يتناقضوش */
    if (S().misbaha && typeof S().misbaha === 'object') S().misbaha.vibe = st.vibrate;
    A.save(); A.render();
    if (st.vibrate) { try { App.haptic(20); } catch (e) {} }
  };
  App.setMadhab = function (v) {
    S().settings.madhab = v; A.save(); App.syncNative(); A.render();
    if (A.refreshSheet) A.refreshSheet();
  };
  App.setReciter = function (v) {
    S().settings.reciter = +v; A.save(); A.render();
    if (A.refreshSheet) A.refreshSheet();
  };
  App.setMushafSize = function (v) {
    S().settings.mushafSize = +v; A.save();
    if (A._clearCache) A._clearCache();   /* كل صفحة بتترسم من جديد بالحجم الجديد */
    /* الشيت الأول وقبل الرسم: رسم شاشة المصحف ممكن يقفل الشيت، وساعتها
       refreshSheet بيرجع من غير ما يعمل حاجة — فالمعاينة والاختيار يفضلوا
       على حالهم لحد ما تخرج وتدخل تاني */
    if (A.refreshSheet) A.refreshSheet();
    A.render();
  };
  App.setReminder = function (v) {
    S().settings.reminderMin = +v; A.save(); App.syncNative(); A.render();
    A.toast(+v ? 'سيصلك تنبيه قبل الصلاة بـ' + (function (n) { return n; })(REMIND.filter(function (r) { return r[0] === +v; })[0][1]) : 'تم إيقاف التذكير');
  };
  App.setReminderSound = function (v) {
    S().settings.reminderSound = v; A.save();
    if (A.refreshSheet) A.refreshSheet();
    A.render();
    if (v !== 'silent') App.testReminder(v);
  };
  App.togglePer = function (k) {
    var st = S().settings;
    st.adhanPer[k] = !st.adhanPer[k];
    A.save(); App.syncNative(); A.render();
    if (A.refreshSheet) A.refreshSheet();
  };
  App.toggle24 = function () { var s = S().settings; s.h24 = !s.h24; A.save(); A.render(); if (A.refreshSheet) A.refreshSheet(); };
  App.setTasbeeh = function (v) { S().settings.tasbeehTarget = +v; A.save(); A.render(); if (A.refreshSheet) A.refreshSheet(); };

  /* ---------- backup / restore ---------- */
  function nativeHas(name) {
    if (!N) return false;
    try { return typeof N[name] === 'function'; } catch (e) { return false; }
  }

  App.backupNow = function () {
    if (!nativeHas('backupData')) { A.toast('النسخ الاحتياطي متاح على الهاتف فقط'); return; }
    var path = '';
    try { path = N.backupData(JSON.stringify(S())); } catch (e) { path = ''; }
    if (path) {
      A.render();
      A.toast('أُنشئت نسخة احتياطية: ' + path.split('/').pop());
    } else {
      A.toast('تعذّر حفظ النسخة — تحقّق من المساحة المتاحة على الهاتف');
    }
  };

  App.shareBackup = function () {
    if (!nativeHas('shareText')) { A.toast('المشاركة متاحة على الهاتف فقط'); return; }
    try { N.shareText(JSON.stringify(S())); } catch (e) { A.toast('المشاركة غير متاحة'); }
  };

  App.restoreSheet = function () {
    var items = [];
    if (nativeHas('listBackups')) {
      try { items = JSON.parse(N.listBackups() || '[]') || []; } catch (e) { items = []; }
    }
    var rows = '';
    for (var i = 0; i < items.length; i++) {
      rows += '<div class="listrow">' +
        '<div><div class="nm">' + A.esc(items[i].name) + '</div>' +
        '<div class="meta">' + A.esc(items[i].date || '') + ' · ' + A.arNum(Math.max(1, Math.round((items[i].size || 0) / 1024))) + ' كيلوبايت</div></div>' +
        '<button class="btn-teal mini" data-act="doRestore" data-arg="[&quot;' + A.esc(items[i].name) + '&quot;]">استرجع</button>' +
      '</div>';
    }
    if (!rows) rows = '<div class="empty">لا توجد نسخ احتياطية على الهاتف.<br>أنشئ نسخة أولًا من «إنشاء نسخة احتياطية».</div>';
    A.openSheet('<h3>استرجاع نسخة</h3>' + rows +
      '<div style="height:10px"></div>' +
      '<button class="go ghost" style="margin-top:8px" data-act="pasteRestore" data-arg="[]">استرجع من نص (لصق)</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };

  App.pasteRestore = function () {
    A.openSheet('<h3>استرجاع من نص</h3>' +
      '<div class="hint" style="margin:0 0 10px">الصق محتوى ملف النسخة الاحتياطي هنا.</div>' +
      '<textarea id="pasteBox" style="width:100%;height:120px;border:1px solid var(--line);border-radius:14px;padding:12px;' +
      'font-family:inherit;font-size:13px;background:var(--field);color:var(--ink);direction:ltr"></textarea>' +
      '<button class="go" style="margin-top:10px" data-act="doRestoreText" data-arg="[]">استرجع</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };

  function applyRestored(raw) {
    var n;
    try { n = JSON.parse(raw); } catch (e) { n = null; }
    /* a file that is not the app's own shape is refused whole: nothing of the
       current data is touched, so a bad file cannot cost a good state */
    if (!n || !A.validState(n)) { A.toast('ملف النسخة الاحتياطية غير صالح — بياناتك الحالية كما هي'); return false; }
    /* the state being replaced is kept as the fallback copy first */
    try {
      var cur = JSON.stringify(S());
      if (cur && cur.length > 10) localStorage.setItem('ky_v1_bak', cur);
    } catch (e) {}
    var d = A.defaults();
    for (var k in d) if (!(k in n)) n[k] = d[k];
    for (var j in d.settings) if (!(j in n.settings)) n.settings[j] = d.settings[j];
    if (!n.settings.adhanPer) n.settings.adhanPer = d.settings.adhanPer;
    A.applyState(n);
    App.applyTheme();
    App.syncNative();
    A.closeSheet();
    A.go('home');
    A.toast('استُعيدت البيانات');
    return true;
  }

  App.doRestore = function (name) {
    var raw = '';
    try { raw = N.readBackup(name) || ''; } catch (e) { raw = ''; }
    if (!raw) { A.toast('تعذّر قراءة هذه النسخة'); return; }
    if (!applyRestored(raw)) return;
  };

  App.doRestoreText = function () {
    var el = document.getElementById('pasteBox');
    var raw = el ? (el.value || '').trim() : '';
    if (!raw) { A.toast('ألصق النص أولًا'); return; }
    applyRestored(raw);
  };

  App.resetAll = function () {
    A.openSheet('<h3>حذف كل البيانات؟</h3>' +
      '<div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">سيؤدي هذا إلى حذف المهام والأهداف والعادات والأذكار والملاحظات والكتب والمصروفات والإعدادات. لا يمكن استعادتها من دون نسخة احتياطية.</div>' +
      '<button class="go" style="background:#C4574A" data-act="doReset" data-arg="[]">حذف جميع البيانات</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };

  App.doReset = function () {
    var d = A.defaults();
    d._seeded = false;
    A.applyState(d);
    App.applyTheme();
    App.syncNative();
    A.closeSheet();
    A.go('home');
    A.toast('حُذفت جميع البيانات — أُعيد ضبط التطبيق');
};
})();

;
/* ==== p11-onboard.js ==== */
/* Khaled Yousry — the first run.
   One step: the reader's name and age. Nothing here touches
   the rest of the app: it writes one object into the saved state and hands the
   reader to the home screen. */
(function () {
  var A = window.App;
  if (!A) return;

  function prof() {
    var st = A.state();
    if (!st.profile) st.profile = { name: '', age: '', done: false };
    return st.profile;
  }

  /* الدول بأسماء عربية وكود ISO — مصر أول واحدة وهي الافتراضي (تعديل خالد،
     ديس ٢٠٢٦). الاختيار بيتحفظ ككود + اسم، فالاسم العربي لو اتغيّر بعدين
     ما يلخبطش المحفوظ. */
  var COUNTRIES = [
    ['PS','فلسطين'], ['EG','مصر'], ['SA','المملكة العربية السعودية'],
    ['JO','الأردن'], ['AE','الإمارات العربية المتحدة'], ['BH','البحرين'], ['DZ','الجزائر'],
    ['SD','السودان'], ['SO','الصومال'], ['IQ','العراق'], ['KW','الكويت'],
    ['MA','المغرب'], ['YE','اليمن'], ['TN','تونس'], ['KM','جزر القمر'], ['DJ','جيبوتي'],
    ['SY','سوريا'], ['OM','عُمان'], ['QA','قطر'], ['LB','لبنان'],
    ['LY','ليبيا'], ['MR','موريتانيا'], ['ID','إندونيسيا'], ['TR','تركيا'],
    ['AZ','أذربيجان'], ['AF','أفغانستان'], ['AL','ألبانيا'], ['SN','السنغال'],
    ['GA','الغابون'], ['CM','الكاميرون'], ['NE','النيجر'], ['UZ','أوزبكستان'],
    ['UG','أوغندا'], ['IR','إيران'], ['PK','باكستان'], ['BN','بروناي'],
    ['BD','بنغلاديش'], ['BJ','بنين'], ['BF','بوركينا فاسو'], ['TM','تركمانستان'],
    ['TD','تشاد'], ['TG','توغو'], ['MV','جزر المالديف'], ['CI','ساحل العاج'],
    ['SR','سورينام'], ['SL','سيراليون'], ['TJ','طاجيكستان'], ['GM','غامبيا'],
    ['GY','غيانا'], ['GN','غينيا'], ['GW','غينيا بيساو'], ['KG','قيرغيزستان'],
    ['KZ','كازاخستان'], ['ML','مالي'], ['MY','ماليزيا'], ['MZ','موزمبيق'],
    ['NG','نيجيريا'], ['IS','آيسلندا'], ['ET','إثيوبيا'], ['TF','أراض فرنسية جنوبية وأنتارتيكية'],
    ['AM','أرمينيا'], ['AW','أروبا'], ['ER','إريتريا'], ['ES','إسبانيا'],
    ['AU','أستراليا'], ['EE','إستونيا'], ['SZ','إسواتيني'], ['IO','إقليم المحيط الهندي البريطاني'],
    ['AR','الأرجنتين'], ['EC','الإكوادور'], ['UY','الأوروغواي'], ['BR','البرازيل'],
    ['PT','البرتغال'], ['BA','البوسنة والهرسك'], ['CZ','التشيك'], ['ME','الجبل الأسود'],
    ['BQ','الجزر الكاريبية الهولندية'], ['DK','الدنمارك'], ['CV','الرأس الأخضر'], ['SV','السلفادور'],
    ['SE','السويد'], ['EH','الصحراء الغربية'], ['CN','الصين'], ['VA','الفاتيكان'],
    ['PH','الفلبين'], ['AQ','القارة القطبية الجنوبية'], ['CG','الكونغو'], ['CD','الكونغو الديمقراطية'],
    ['DE','ألمانيا'], ['HU','المجر'], ['MX','المكسيك'], ['GB','المملكة المتحدة'],
    ['NO','النرويج'], ['AT','النمسا'], ['IN','الهند'], ['US','الولايات المتحدة'],
    ['JP','اليابان'], ['GR','اليونان'], ['AG','أنتيغوا وباربودا'], ['AD','أندورا'],
    ['AO','أنغولا'], ['AI','أنغويلا'], ['UA','أوكرانيا'], ['IE','أيرلندا'],
    ['IT','إيطاليا'], ['PG','بابوا غينيا الجديدة'], ['PY','باراغواي'], ['BB','باربادوس'],
    ['PW','بالاو'], ['BS','باهاماس'], ['BM','برمودا'], ['BE','بلجيكا'],
    ['BG','بلغاريا'], ['BZ','بليز'], ['PA','بنما'], ['BT','بوتان'],
    ['BW','بوتسوانا'], ['PR','بورتوريكو'], ['BI','بوروندي'], ['PL','بولندا'],
    ['BO','بوليفيا'], ['PF','بولينزيا الفرنسية'], ['PE','بيرو'], ['TZ','تانزانيا'],
    ['TH','تايلاند'], ['TW','تايوان'], ['TT','ترينيداد وتوباغو'], ['CL','تشيلي'],
    ['TV','توفالو'], ['TK','توكيلاو'], ['TO','تونغا'], ['TL','تيمور الشرقية'],
    ['JM','جامايكا'], ['GI','جبل طارق'], ['GL','جرينلاند'], ['VI','جزر العذراء الأمريكية'],
    ['VG','جزر العذراء البريطانية'], ['UM','جزر الولايات المتحدة'], ['AX','جزر أولاند'], ['PN','جزر بيتكيرن'],
    ['TC','جزر توركس وكايكوس'], ['SB','جزر سليمان'], ['FO','جزر فارو'], ['FK','جزر فوكلاند'],
    ['KY','جزر كايمان'], ['CK','جزر كوك'], ['CC','جزر كوكوس'], ['MH','جزر مارشال'],
    ['MP','جزر ماريانا الشمالية'], ['BV','جزيرة بوفيه'], ['CX','جزيرة عيد الميلاد'], ['IM','جزيرة مان'],
    ['NF','جزيرة نورفولك'], ['HM','جزيرة هيرد وجزر ماكدونالد'], ['CF','جمهورية أفريقيا الوسطى'], ['DO','جمهورية الدومينيكان'],
    ['ZA','جنوب أفريقيا'], ['SS','جنوب السودان'], ['GE','جورجيا'], ['GS','جورجيا الجنوبية وجزر ساندويتش الجنوبية'],
    ['JE','جيرزي'], ['DM','دومينيكا'], ['RW','رواندا'], ['RU','روسيا'],
    ['BY','روسيا البيضاء'], ['RO','رومانيا'], ['ZM','زامبيا'], ['ZW','زيمبابوي'],
    ['WS','ساموا'], ['AS','ساموا الأمريكية'], ['BL','سان بارتيلمي'], ['PM','سان بيير وميكلون'],
    ['SM','سان مارينو'], ['VC','سانت فينسنت والغرينادين'], ['KN','سانت كيتس ونيفيس'], ['LC','سانت لوسيا'],
    ['MF','سانت مارتن (الجزء الفرنسي)'], ['SX','سانت مارتن (الجزء الهولندي)'], ['SH','سانت هيلينا وأسينشين وتريستان دا كونا'], ['ST','ساو تومي وبرينسيب'],
    ['LK','سريلانكا'], ['SJ','سفالبارد ويان ماين'], ['SK','سلوفاكيا'], ['SI','سلوفينيا'],
    ['SG','سنغافورة'], ['CH','سويسرا'], ['SC','سيشل'], ['RS','صربيا'],
    ['GH','غانا'], ['GD','غرينادا'], ['GT','غواتيمالا'], ['GP','غوادلوب'],
    ['GU','غوام'], ['GF','غويانا الفرنسية'], ['GG','غيرنزي'], ['GQ','غينيا الاستوائية'],
    ['VU','فانواتو'], ['FR','فرنسا'], ['VE','فنزويلا'], ['FI','فنلندا'],
    ['VN','فيتنام'], ['FJ','فيجي'], ['CY','قبرص'], ['NC','كاليدونيا الجديدة'],
    ['HR','كرواتيا'], ['KH','كمبوديا'], ['CA','كندا'], ['CU','كوبا'],
    ['CW','كوراساو'], ['KR','كوريا الجنوبية'], ['KP','كوريا الشمالية'], ['CR','كوستاريكا'],
    ['CO','كولومبيا'], ['KI','كيريباتي'], ['KE','كينيا'], ['RE','لا ريونيون'],
    ['LV','لاتفيا'], ['LA','لاوس'], ['LU','لوكسمبورغ'], ['LR','ليبيريا'],
    ['LT','ليتوانيا'], ['LI','ليختنشتاين'], ['LS','ليسوتو'], ['MQ','مارتينيك'],
    ['MO','ماكاو'], ['MW','مالاوي'], ['MT','مالطا'], ['YT','مايوت'],
    ['MG','مدغشقر'], ['MK','مقدونيا الشمالية'], ['MN','منغوليا'], ['MU','موريشيوس'],
    ['MD','مولدوفا'], ['MC','موناكو'], ['MS','مونتسرات'], ['MM','ميانمار'],
    ['NA','ناميبيا'], ['NR','ناورو'], ['NP','نيبال'], ['NI','نيكاراغوا'],
    ['NZ','نيوزيلندا'], ['NU','نييوي'], ['HT','هايتي'], ['HN','هندوراس'],
    ['NL','هولندا'], ['HK','هونغ كونغ'], ['WF','والس وفوتونا'], ['FM','ولايات ميكرونيسيا المتحدة']
    
  ];
  A.COUNTRIES = COUNTRIES;
  A.countryName = function (code) {
    /* اسم البلد بلغة الواجهة من المتصفح؛ لو مش متاح نرجع للاسم العربي */
    if (A.lang && !A.isRtl()) {
      try {
        var dn = new Intl.DisplayNames([A.lang()], { type: 'region' });
        var ln = dn.of(code);
        if (ln && ln !== code) return ln;
      } catch (e) {}
    }
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i][0] === code) return COUNTRIES[i][1];
    return '';
  };
  /* العلم صورة PNG مدمجة في الموقع (img/flags/<code>.png) — مش إيموجي، لأن
     إيموجي العلم مش بيترسم على أندرويد وبيطلع مربعات فاضية (خطة القراء،
     نسخة التطبيق 1.10.105). والاختيار بقى زي التطبيق: خانة بتفتح قايمة. */
  A.flagImg = function (code, cls) {
    var c = String(code || 'EG').toLowerCase().replace(/[^a-z]/g, '');
    return '<img class="cflag' + (cls ? ' ' + cls : '') + '" src="img/flags/' + c + '.png" alt="" loading="lazy">';
  };
  /* اسم البلد بلغة الواجهة: المتصفح نفسه عنده أسماء الدول الرسمية بكل لغة
     (Intl.DisplayNames)، فمفيش داعي نكتب ٢٤٨ اسم بأيدينا. العربي من جدولنا. */
  A.countryLabel = function (code) {
    var L = A.lang ? A.lang() : 'ar';
    if (L && L !== 'ar') {
      try {
        var n = new Intl.DisplayNames([L], { type: 'region' }).of(String(code || '').toUpperCase());
        if (n && n !== String(code).toUpperCase()) return n;
      } catch (e) {}
    }
    return A.countryName(code) || '';
  };
  /* خانة البلد: صورة العلم + الاسم، والقيمة الحقيقية في input مخفي علشان
     الحفظ يفضل زي ما هو */
  A.countryField = function (id, cur) {
    var code = cur && cur.code ? cur.code : 'EG';
    if (!A.countryName(code)) code = 'EG';
    return '<input type="hidden" id="' + id + '" value="' + code + '">' +
      '<button type="button" class="ob-in ctry-field" data-act="countryOpen" data-arg="[&quot;' + id + '&quot;]">' +
        '<span class="ctry-val" id="' + id + '-val">' + A.flagImg(code) + '<span>' + esc(A.countryLabel(code)) + '</span></span>' +
        '<span class="ctry-chev">⌄</span>' +
      '</button>';
  };
  var ctryTarget = null;
  /* تطبيع عربي للبحث: نشيل التشكيل والتطويل، ونوحّد الألف والياء والهاء
     علشان «عمان» تلاقي «عُمان» و«السعوديه» تلاقي «السعودية» */
  function normAr(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }
  A.countryOpen = function (id) {
    ctryTarget = id;
    var inp = document.getElementById(id);
    var cur = inp ? inp.value : 'EG';
    var rows = '';
    for (var i = 0; i < COUNTRIES.length; i++) {
      var c = COUNTRIES[i][0];
      rows += '<button type="button" class="ctry-row' + (c === cur ? ' on' : '') + '" data-c="' + c + '" data-n="' + esc(COUNTRIES[i][1]) + '"' +
        ' data-act="countryPick" data-arg="[&quot;' + c + '&quot;]">' +
        A.flagImg(c) + '<span class="ctry-nm">' + esc(A.countryName(c)) + '</span>' +
        (c === cur ? '<span class="ctry-tick">✓</span>' : '') + '</button>';
    }
    /* بحث فوق القايمة (تعديل خالد، ديس ٢٠٢٦): بالاسم العربي أو بكود الدولة */
    A.openSheet('<h3>البلد</h3>' +
      '<div class="ctry-search">' +
        '<input class="ob-in ctry-q" id="ctry-q" type="text" inputmode="search" autocomplete="off" spellcheck="false"' +
        ' placeholder="ابحث باسم الدولة أو الكود" oninput="App.countryFilter(this.value)">' +
        '<button type="button" class="ctry-clr" id="ctry-clr" hidden aria-label="مسح البحث" data-act="countryClear" data-arg="[]">×</button>' +
      '</div>' +
      '<div class="ctry-list" id="ctry-list">' + rows + '</div>' +
      '<div class="ctry-empty" id="ctry-empty" hidden>مفيش دولة بالاسم ده</div>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };
  A.countryFilter = function (q) {
    var list = document.getElementById('ctry-list');
    if (!list) return;
    var nq = normAr(q), code = String(q == null ? '' : q).trim().toUpperCase();
    var rows = list.querySelectorAll('.ctry-row'), shown = 0;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var ok = !nq || normAr(r.getAttribute('data-n')).indexOf(nq) >= 0 ||
        (code && String(r.getAttribute('data-c')).indexOf(code) === 0);
      if (ok) { r.removeAttribute('hidden'); shown++; } else { r.setAttribute('hidden', ''); }
    }
    var em = document.getElementById('ctry-empty');
    if (em) { if (shown) em.setAttribute('hidden', ''); else em.removeAttribute('hidden'); }
    var clr = document.getElementById('ctry-clr');
    if (clr) { if (String(q || '').trim()) clr.removeAttribute('hidden'); else clr.setAttribute('hidden', ''); }
    list.scrollTop = 0;
  };
  A.countryClear = function () {
    var q = document.getElementById('ctry-q');
    if (q) q.value = '';
    A.countryFilter('');
    if (q) { try { q.focus(); } catch (e) {} }
  };
  A.countryPick = function (code) {
    var id = ctryTarget;
    var inp = document.getElementById(id);
    if (inp) inp.value = code;
    var val = document.getElementById(id + '-val');
    if (val) val.innerHTML = A.flagImg(code) + '<span>' + esc(A.countryLabel(code)) + '</span>';
    A.closeSheet();
  };

  var draft = { name: '', age: '', country: 'EG' };
  var err = '';
  /* خطوتين: البيانات، وبعدها الموقع. الخطوة التانية بتسأل إذن الموقع وفيها
     «تخطي الآن» — المواقيت بتتحسب على عاصمة البلد المختار، مفيش مدينة
     ثابتة في الرسالة (طلب خالد، ديس ٢٠٢٦) */
  var step = 1;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* أول تشغيل بقى زي الإعدادات بالظبط: الاسم + العمر + إيميل اختياري، وخطوة
     الأيقونة والنوع اتشالوا (تعديل خالد، ديس ٢٠٢٦). */
  /* اختيار اللغة من أول تشغيل (طلب خالد، ديس ٢٠٢٦): أسماء اللغات بأصلها،
     وباقي شاشة الترحيب بتترجم فورًا لأن translateDom بيراقب الـDOM. */
  function langCard() {
    var st = A.state().settings;
    var cur = (st.lang || 'ar');
    var th = (st.theme || 'auto');
    return '<div class="card" style="padding:12px 14px 14px">' +
      '<div style="font-size:13px;font-weight:800;margin-bottom:9px">' + A.t('اللغة') + '</div>' +
      '<div class="chips" style="margin:0;padding:0;flex-wrap:wrap;overflow:visible">' +
      (window.I18N_LANGS || [['ar', 'العربية']]).map(function (L) {
        return '<button class="chip' + (cur === L[0] ? ' on' : '') +
          '" data-act="setLang" data-arg="[&quot;' + L[0] + '&quot;]">' + L[1] + '</button>';
      }).join('') + '</div>' +
      '<div style="font-size:13px;font-weight:800;margin:14px 0 9px">' + A.t('وضع الشاشة') + '</div>' +
      '<div class="chips" style="margin:0;padding:0;flex-wrap:wrap;overflow:visible">' +
      [['auto', A.t('حسب النظام')], ['light', A.t('فاتح')], ['dark', A.t('داكن')]].map(function (T) {
        return '<button class="chip' + (th === T[0] ? ' on' : '') +
          '" data-act="setTheme" data-arg="[&quot;' + T[0] + '&quot;]">' + T[1] + '</button>';
      }).join('') + '</div></div>';
  }

  function paint() {
    var el = document.getElementById('s-onboard');
    if (!el) return;
    if (step === 2) {
      el.innerHTML = '<div class="hdr"><div><h1>موقعك</h1></div></div>' +
        '<div class="ob-lead">' + A.t('حدد موقعك لضبط مواقيت الصلاة بدقة') + '</div>' +
        '<button class="btn-teal" id="ob-loc-btn" style="width:calc(100% - 36px);margin:14px 18px 0" data-act="obLocate" data-arg="[]">اسمح بالموقع</button>' +
        '<button class="btn-line" style="width:calc(100% - 36px);margin:10px 18px 0" data-act="obSkip" data-arg="[]">تخطي الآن</button>';
      return;
    }
    el.innerHTML = '<div class="hdr"><div><div class="sub">مرة واحدة · بياناتك تفضل على جهازك</div>' +
      '<h1>أهلًا بك</h1></div></div>' +
      langCard() +
      '<div class="card">' +
        '<label class="ob-lbl">اسمك</label>' +
        '<input class="ob-in" id="ob-name" type="text" value="' + esc(draft.name) + '" placeholder="اكتب اسمك" autocomplete="off" oninput="App.obType(\'name\', this.value)">' +
        '<label class="ob-lbl" style="margin-top:14px">العمر</label>' +
        '<input class="ob-in" id="ob-age" type="number" min="5" max="120" inputmode="numeric" value="' + esc(draft.age) + '" placeholder="كام سنة" oninput="App.obType(\'age\', this.value)">' +
        '<label class="ob-lbl" style="margin-top:14px">البلد</label>' +
        A.countryField('ob-country', prof().country) +
        (err ? '<div class="ob-err">' + err + '</div>' : '') +
      '</div>' +
      '<button class="btn-teal" style="width:calc(100% - 36px);margin:14px 18px 0" data-act="obNext" data-arg="[]">تم</button>' +
      '';
  }

  A.obType = function (k, v) { draft[k] = v; };

  function readInputs() {
    var n = document.getElementById('ob-name'), a = document.getElementById('ob-age'), c = document.getElementById('ob-country');
    if (n) draft.name = n.value.trim();
    if (a) draft.age = String(a.value || '').trim();
    if (c) draft.country = c.value;
  }

  A.obNext = function () {
    readInputs();
    if (draft.name.length < 2) { err = 'اكتب اسمك الأول.'; paint(); return; }
    var age = parseInt(draft.age, 10);
    if (!draft.age || !(age >= 5 && age <= 120)) { err = 'اكتب عمر صحيح.'; paint(); return; }
    err = '';
    var p = prof();
    p.name = draft.name;
    p.age = age;
    p.country = { code: draft.country || 'EG', name: A.countryName(draft.country || 'EG') || 'مصر' };
    delete p.birthYear; delete p.dob; delete p.gender; delete p.iconName;
    /* البيانات اتحفظت، والدخول لسه مقفول لحد ما خطوة الموقع تخلص (سماح أو تخطي) */
    p.done = false;
    A.save();
    step = 2;
    paint();
  };

  function finish() {
    var p = prof();
    p.done = true;
    /* المواقيت على عاصمة البلد المختار لحد ما المستخدم يختار مدينة بنفسه */
    var stt = A.state().settings;
    if (stt && !stt.city) stt.city = '';
    step = 1;
    A.save();
    A.go('home');
  }

  /* «اسمح بالموقع»: طلب حقيقي من المتصفح. أول ما المتصفح يرد — بالموافقة
     أو بالرفض — بنكمّل للرئيسية، والتطبيق شغال في الحالتين. */
  A.obLocate = function () {
    var btn = document.getElementById('ob-loc-btn');
    var ended = false;
    function end() { if (ended) return; ended = true; finish(); }
    if (!navigator.geolocation || !navigator.geolocation.getCurrentPosition) { end(); return; }
    if (btn) { btn.setAttribute('disabled', ''); btn.textContent = 'جارٍ تحديد موقعك…'; }
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        window.nativeLocation('ok', pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy || 0, 0, 'web');
        end();
      }, function (e) {
        var code = e && e.code;
        window.nativeLocation(code === 1 ? 'denied' : code === 3 ? 'timeout' : 'failed', null, null, 0, 0, 'web');
        end();
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    } catch (e) { end(); return; }
    /* لو المتصفح سكت (مش بيحصل عادةً) الشاشة متعلّقش: بنكمّل بعد ١٦ ثانية */
    setTimeout(end, 16000);
  };

  A.obSkip = function () { finish(); };
  /* أسماء قديمة بتتنادى من كود تاني: نفس زرار «تم» */
  A.obFinish = A.obNext;

  A.screens.onboard = function () { paint(); };

  /* boot: a fresh install starts here, and a finished one never sees it again */
  A.onboardGate = function () {
    var p = prof();
    if (p.done) return false;
    var a = A.profileAge ? A.profileAge() : '';
    draft = { name: p.name || '', age: a === '' ? '' : String(a), country: (p.country && p.country.code) || 'EG' };
    err = '';
    step = 1;
    A.go('onboard');
    return true;
  };

  /* البيانات الشخصية بقت الاسم + العمر بس: العمر بيتخزّن كرقم زي ما هو (مفيش
     تاريخ ميلاد خالص)، والنوع واسم الأيقونة الخارجية والإيميل اتشالوا
     (تعديل خالد، ديس ٢٠٢٦). */
  /* العمر بيتخزّن كرقم زي ما هو (قرار خالد: مفيش تاريخ ميلاد خالص). اللي عنده
     تاريخ ميلاد أو سنة محفوظة من نسخة قديمة بيتحوّل لرقم مرة واحدة. */
  /* الأرقام العربية الهندية (٢٤) لازم تتحوّل قبل parseInt، وإلا العمر بيضيع */
  function digits(v) {
    return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/[^0-9]/g, '');
  }
  A.profileAge = function () {
    var pf = (A.state() || {}).profile || {};
    var a = parseInt(digits(pf.age), 10);
    if (a > 0 && a < 130) return a;
    var y = parseInt(pf.birthYear, 10);
    if (!(y > 1900) && pf.dob) y = parseInt(String(pf.dob).slice(0, 4), 10);
    if (!(y > 1900)) return '';
    a = new Date().getFullYear() - y;
    return a > 0 && a < 130 ? a : '';
  };

  A.saveProfile = function () {
    var st = A.state();
    if (!st.profile) st.profile = { name: '', done: true };
    var nm = ((document.getElementById('pf-name') || {}).value || '').trim();
    var ageRaw = digits(((document.getElementById('pf-age') || {}).value || '')).trim();
    if (nm.length < 2) { A.toast('اكتب اسمك الأول'); return; }
    var age = parseInt(ageRaw, 10);
    if (ageRaw && !(age >= 5 && age <= 120)) { A.toast('اكتب عمر صحيح'); return; }
    st.profile.name = nm;
    var nmEn = ((document.getElementById('pf-name-en') || {}).value || '').trim();
    if (nmEn) st.profile.nameEn = nmEn; else delete st.profile.nameEn;
    if (ageRaw) st.profile.age = age;
    var ctry = ((document.getElementById('pf-country') || {}).value || '').trim();
    if (ctry) st.profile.country = { code: ctry, name: A.countryName(ctry) || ctry };
    delete st.profile.birthYear;
    delete st.profile.dob;
    delete st.profile.gender;
    delete st.profile.iconName;
    st.profile.done = true;
    A.save();
    A.render();
    A.toast('اتحفظ');
  };
})();
;
/* ==== p13-life.js ==== */
/* Khaled Yousry — إضافات المهام (ألوان، تذكير، ملاحظات، تكرار، مجموعات جاهزة)
   ملف مستقل: بيوسّع شاشة المهام الموجودة من غير ما يغيّر شكلها أو ترتيبها. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  if (!A || !A.taskRow) return;

  /* ---------- ثوابت ---------- */
  var COLORS = ['#2A8C70', '#254D99', '#8E5BA6', '#C4574A', '#D08A2C',
                '#3E8FA8', '#6B8E23', '#B5586E', '#5C6B73', '#C9A227'];
  var REMINDS = [[0, 'بلا'], [-1, 'عند البدء'], [5, 'قبل ٥ د'], [10, 'قبل ١٠ د'],
                 [15, 'قبل ١٥ د'], [30, 'قبل ٣٠ د'], [60, 'قبل ساعة']];
  var WD = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];   /* الأحد .. السبت */

  /* المجموعات الجاهزة. كل اقتباس منقوش من نص المصحف الموجود في التطبيق
     (window.QURAN) بالحرف — مش مكتوب من الذاكرة. */
  var PRESETS = [
    { n: 'الصلوات الخمس', ref: 'البقرة ٢٣٨', q: 'حَٰفِظُوا۟ عَلَى ٱلصَّلَوَٰتِ وَٱلصَّلَوٰةِ ٱلْوُسْطَىٰ وَقُومُوا۟ لِلَّهِ قَٰنِتِينَ',
      t: [['صلاة الفجر', '05:00', 10], ['صلاة الظهر', '12:30', 10], ['صلاة العصر', '15:45', 10], ['صلاة المغرب', '18:05', 10], ['صلاة العشاء', '19:35', 10]] },
    { n: 'أذكار الصباح والمساء', ref: 'الأحزاب ٤١', q: 'يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱذْكُرُوا۟ ٱللَّهَ ذِكْرًۭا كَثِيرًۭا',
      t: [['أذكار الصباح', '06:30', 0], ['أذكار المساء', '17:30', 0]] },
    { n: 'ورد القرآن', ref: 'العنكبوت ٤٥', q: 'ٱتْلُ مَآ أُوحِىَ إِلَيْكَ مِنَ ٱلْكِتَٰبِ وَأَقِمِ ٱلصَّلَوٰةَ ۖ إِنَّ ٱلصَّلَوٰةَ تَنْهَىٰ عَنِ ٱلْفَحْشَآءِ وَٱلْمُنكَرِ ۗ وَلَذِكْرُ ٱللَّهِ أَكْبَرُ ۗ وَٱللَّهُ يَعْلَمُ مَا تَصْنَعُونَ',
      t: [['ورد القرآن — الصباح', '07:00', 0], ['ورد القرآن — المساء', '20:00', 0]] },
    { n: 'سنن يومية', ref: 'الأحزاب ٢١', q: 'لَّقَدْ كَانَ لَكُمْ فِى رَسُولِ ٱللَّهِ أُسْوَةٌ حَسَنَةٌۭ لِّمَن كَانَ يَرْجُوا۟ ٱللَّهَ وَٱلْيَوْمَ ٱلْءَاخِرَ وَذَكَرَ ٱللَّهَ كَثِيرًۭا',
      t: [['سنة الفجر', '04:50', 0], ['سنن الظهر', '12:45', 0], ['الوتر قبل النوم', '22:30', 0]] },
    { n: 'صحة وحركة', ref: 'الأعراف ٣١', q: '۞ يَٰبَنِىٓ ءَادَمَ خُذُوا۟ زِينَتَكُمْ عِندَ كُلِّ مَسْجِدٍۢ وَكُلُوا۟ وَٱشْرَبُوا۟ وَلَا تُسْرِفُوٓا۟ ۚ إِنَّهُۥ لَا يُحِبُّ ٱلْمُسْرِفِينَ',
      t: [['مشي ٣٠ دقيقة', '17:00', 5], ['٨ أكواب ماء', '13:00', 0]] },
    { n: 'تعلّم ومذاكرة', ref: 'طه ١١٤', q: 'فَتَعَٰلَى ٱللَّهُ ٱلْمَلِكُ ٱلْحَقُّ ۗ وَلَا تَعْجَلْ بِٱلْقُرْءَانِ مِن قَبْلِ أَن يُقْضَىٰٓ إِلَيْكَ وَحْيُهُۥ ۖ وَقُل رَّبِّ زِدْنِى عِلْمًۭا',
      t: [['مذاكرة ٣٠ دقيقة', '19:00', 10], ['مراجعة ما ذُوكر', '21:00', 0]] },
    { n: 'تنظيم الوقت', ref: 'الجمعة ١٠', q: 'فَإِذَا قُضِيَتِ ٱلصَّلَوٰةُ فَٱنتَشِرُوا۟ فِى ٱلْأَرْضِ وَٱبْتَغُوا۟ مِن فَضْلِ ٱللَّهِ وَٱذْكُرُوا۟ ٱللَّهَ كَثِيرًۭا لَّعَلَّكُمْ تُفْلِحُونَ',
      t: [['تخطيط اليوم', '06:00', 5], ['مراجعة الأسبوع', '20:30', 0]] },
    { n: 'صلة الرحم', ref: 'الفرقان ٧٤', q: 'وَٱلَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَٰجِنَا وَذُرِّيَّٰتِنَا قُرَّةَ أَعْيُنٍۢ وَٱجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
      t: [['اتصال بالأهل', '19:30', 0], ['زيارة قريب', '16:00', 0]] },
    { n: 'القراءة', ref: 'العلق ١', q: 'ٱقْرَأْ بِٱسْمِ رَبِّكَ ٱلَّذِى خَلَقَ',
      t: [['قراءة ٢٠ دقيقة', '21:30', 0]] },
    { n: 'راحة ونوم', ref: 'الروم ٢٣', q: 'وَمِنْ ءَايَٰتِهِۦ مَنَامُكُم بِٱلَّيْلِ وَٱلنَّهَارِ وَٱبْتِغَآؤُكُم مِّن فَضْلِهِۦٓ ۚ إِنَّ فِى ذَٰلِكَ لَءَايَٰتٍۢ لِّقَوْمٍۢ يَسْمَعُونَ',
      t: [['نوم مبكر', '22:45', 15], ['راحة ٢٠ دقيقة', '15:00', 0]] }
  ];
  App.TASK_PRESETS = PRESETS;
  App.TASK_COLORS = COLORS;

  /* ---------- صف المهمة: لون + تذكير + ملاحظات + صفحة مرتبطة ---------- */
  var rowBase = A.taskRow;
  A.taskRow = function (t, compact) {
    var html = rowBase(t, compact);
    var bar = t.col ? '<i class="tcol" style="position:absolute;top:10px;bottom:10px;right:0;width:3px;border-radius:3px;background:' + t.col + '"></i>' : '';
    var extra = '';
    if (t.rem) extra += '<span class="pill p-tag">' + (t.rem === -1 ? 'تنبيه عند البدء' : 'قبل ' + A.arNum(t.rem) + ' د') + '</span>';
    if (t.note) extra += '<span class="pill p-tag">ملاحظة</span>';
    if (t.nid) extra += '<span class="pill p-tag">صفحة</span>';
    if (t.wd && t.wd.length && t.rep === 'weekly') extra += '<span class="pill p-tag">' + t.wd.map(function (d) { return A.dayLetter(d); }).join(' ') + '</span>';
    if (t.rep === 'monthly') extra += '<span class="pill p-tag">شهري</span>';
    if (extra) html = html.replace('</div></div>', '</div><div class="task-meta" style="margin-top:4px">' + extra + '</div></div>');
    if (bar) html = html.replace('<div class="task', '<div style="position:relative" class="task-wrap"><div class="task');
    if (bar) html = html.replace(/<\/div>$/, '</div>' + bar + '</div>');
    return html;
  };

  /* ---------- شيت مهمة جديدة: نفس الشيت + الحقول الجديدة ---------- */
  var draft2 = { p: 'mid', d: 'today', rep: 'none', col: '', rem: 0, wd: [] };

  App.fab = (function (orig) {
    return function () {
      if (A.current() !== 'tasks') return orig();
      draft2 = { p: 'mid', d: 'today', rep: 'none', col: '', rem: 0, wd: [] };
      A.openSheet('<h3>مهمة جديدة</h3>' +
        '<input type="text" id="nt" placeholder="اكتب المهمة…" autocomplete="off">' +
        '<div class="lbl-sm">الأهمية</div>' +
        '<div class="row2" id="pOpts">' +
          ['high|عالية', 'mid|مهمة', 'low|عادية'].map(function (x) {
            var v = x.split('|');
            return '<button class="opt' + (v[0] === 'mid' ? ' on' : '') + '" data-p="' + v[0] + '" data-act="pickP" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
          }).join('') + '</div>' +
        '<div class="lbl-sm">اليوم</div>' +
        '<div class="row2" id="dOpts">' +
          ['today|اليوم', 'tomorrow|غدًا', 'week|الأسبوع'].map(function (x) {
            var v = x.split('|');
            return '<button class="opt' + (v[0] === 'today' ? ' on' : '') + '" data-d="' + v[0] + '" data-act="pickD" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
          }).join('') + '</div>' +
        '<div class="lbl-sm">التكرار</div>' +
        '<div class="row2" id="rOpts">' +
          ['none|مرة واحدة', 'daily|كل يوم', 'weekly|كل أسبوع', 'monthly|كل شهر'].map(function (x) {
            var v = x.split('|');
            return '<button class="opt' + (v[0] === 'none' ? ' on' : '') + '" data-r="' + v[0] + '" data-act="pickR" data-arg="[&quot;@el&quot;]">' + v[1] + '</button>';
          }).join('') + '</div>' +
        '<div id="wdWrap" style="display:none"><div class="lbl-sm">أيام الأسبوع</div><div class="row2" id="wdOpts">' +
          WD.map(function (w, i) { return '<button class="opt" data-w="' + i + '" data-act="pickWd" data-arg="[&quot;@el&quot;]">' + w + '</button>'; }).join('') + '</div></div>' +
        '<input type="text" id="ntime" placeholder="الوقت (مثال 18:00) — اختياري">' +
        '<input type="text" id="ntag" placeholder="مشروع أو وسم (اختياري) — مثلاً محتوى">' +
        '<div class="lbl-sm">اللون</div>' +
        '<div class="row2" id="cOpts" style="flex-wrap:wrap">' +
          '<button class="opt on" data-c="" data-act="pickCol" data-arg="[&quot;@el&quot;]" style="flex:0 0 auto;padding:8px 12px">بدون</button>' +
          COLORS.map(function (c) {
            return '<button class="opt" data-c="' + c + '" data-act="pickCol" data-arg="[&quot;@el&quot;]" aria-label="لون" style="flex:0 0 auto;width:34px;height:34px;border-radius:50%;background:' + c + ';border:2px solid var(--line)"></button>';
          }).join('') + '</div>' +
        '<div class="lbl-sm">التذكير</div>' +
        '<div class="row2" id="rmOpts" style="flex-wrap:wrap">' +
          REMINDS.map(function (r) {
            return '<button class="opt' + (r[0] === 0 ? ' on' : '') + '" data-rm="' + r[0] + '" data-act="pickRem" data-arg="[&quot;@el&quot;]" style="flex:0 0 auto">' + r[1] + '</button>';
          }).join('') + '</div>' +
        '<textarea id="nnote" placeholder="ملاحظات على المهمة (اختياري)" style="width:100%;height:70px;border:1px solid var(--line);border-radius:14px;padding:12px;font-family:inherit;font-size:14px;background:var(--field);color:var(--ink)"></textarea>' +
        '<button class="go" data-act="saveTask" data-arg="[]">حفظ المهمة</button>');
      setTimeout(function () { var i = document.getElementById('nt'); if (i) i.focus(); }, 60);
    };
  })(App.fab);

  function mark(sel, btn) {
    var all = document.querySelectorAll(sel);
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    if (btn) btn.classList.add('on');
  }
  App.pickCol = function (b) { draft2.col = b.getAttribute('data-c'); mark('#cOpts .opt', b); };
  App.pickRem = function (b) { draft2.rem = +b.getAttribute('data-rm'); mark('#rmOpts .opt', b); };
  App.pickWd = function (b) {
    var d = +b.getAttribute('data-w'), i = draft2.wd.indexOf(d);
    if (i >= 0) { draft2.wd.splice(i, 1); b.classList.remove('on'); }
    else { draft2.wd.push(d); b.classList.add('on'); }
  };
  var pickRBase = App.pickR;
  App.pickR = function (b) {
    pickRBase(b);
    draft2.rep = b.getAttribute('data-r');
    var w = document.getElementById('wdWrap');
    if (w) w.style.display = draft2.rep === 'weekly' ? 'block' : 'none';
  };

  App.saveTask = function () {
    var txt = (document.getElementById('nt').value || '').trim();
    if (!txt) { A.toast('أدخل نص المهمة أولًا'); return; }
    var time = (document.getElementById('ntime').value || '').trim() || '—';
    var tg = (document.getElementById('ntag').value || '').trim();
    var note = (document.getElementById('nnote').value || '').trim();
    var s = S();
    /* الاختيار بيتقري من الأزرار المعلّمة في الشيت نفسه، لأن draft وdraft2
       بيتمسكوا في مكانين مختلفين والضغط كان بيحدّث واحد بس — فالمهمة كانت
       دايمًا بتتحفظ «النهاردة» مهما اختار المستخدم. */
    function picked(sel, attr) {
      var e = document.querySelector(sel + ' .opt.on');
      return e ? e.getAttribute(attr) : null;
    }
    var dVal = picked('#dOpts', 'data-d') || draft2.d || 'today';
    var pVal = picked('#pOpts', 'data-p') || draft2.p || 'mid';
    var rVal = picked('#rOpts', 'data-r') || draft2.rep || 'none';
    var date = dVal === 'tomorrow' ? A.ymd(A.addDays(new Date(), 1)) : (dVal === 'week' ? '' : A.today());
    var kind = rVal;
    var wdays = kind === 'weekly' ? draft2.wd.slice() : [];
    s.tasks.push({
      id: A.id(), t: txt, d: dVal, date: date, done: false, p: pVal, time: time, tag: tg,
      rep: { kind: kind, days: wdays, n: 1, until: '' }, col: draft2.col || '', rem: draft2.rem || 0,
      wd: wdays, note: note, notes: note, starred: false, attachments: [], categoryId: '', due: ''
    });
    A.save(); A.closeSheet(); A.render(); A.toast('أُضيفت');
  };

  /* ---------- مجموعات جاهزة ---------- */
  App.presetsSheet = function () {
    var rows = PRESETS.map(function (p, i) {
      return '<div class="card" style="margin:0 0 10px;padding:14px">' +
        '<div style="font-size:15px;font-weight:800;margin-bottom:6px">' + A.esc(p.n) + '</div>' +
        '<div class="quran-text" style="font-size:14px;line-height:2">' + A.esc(p.q) + '</div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">' + A.esc(p.ref) + '</div>' +
        '<div class="muted" style="font-size:12px;margin-top:6px">' + p.t.map(function (x) { return A.esc(x[0]); }).join(' · ') + '</div>' +
        '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="addPreset" data-arg="' + App._.esc(JSON.stringify([i])) + '">أضف مهام المجموعة</button>' +
        '</div>';
    }).join('');
    A.openSheet('<h3>مجموعات جاهزة</h3><div class="muted" style="font-size:12.5px;margin-bottom:10px">الاقتباسات من نص المصحف داخل التطبيق.</div>' + rows +
      '<button class="go ghost" data-act="closeSheet" data-arg="[]">إغلاق</button>');
  };

  App.addPreset = function (i) {
    var p = PRESETS[i];
    if (!p) return;
    var s = S(), n = 0;
    for (var k = 0; k < p.t.length; k++) {
      var name = p.t[k][0];
      var dup = s.tasks.some(function (x) { return x.t === name && x.d === 'today'; });
      if (dup) continue;
      s.tasks.push({ id: A.id(), t: name, d: 'today', done: false, p: 'mid', time: p.t[k][1] || '—',
        tag: p.n, rep: 'daily', col: '', rem: p.t[k][2] || 0, wd: [], note: '', preset: i });
      n++;
    }
    A.save(); A.closeSheet(); A.render();
    A.toast(n ? ('أُضيفت ' + A.arNum(n) + ' مهام') : 'المجموعة مضافة بالفعل');
  };

  /* ---------- التذكير داخل التطبيق ---------- */
  function minsOf(t) {
    var m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return -1;
    return (+m[1]) * 60 + (+m[2]);
  }
  function tick() {
    var s = S();
    if (!s || !s.tasks) return;
    var now = new Date(), cur = now.getHours() * 60 + now.getMinutes(), today = A.today();
    for (var i = 0; i < s.tasks.length; i++) {
      var t = s.tasks[i];
      if (!t.rem || t.done || t.d !== 'today') continue;
      if (t.remDate === today) continue;
      var at = minsOf(t.time);
      if (at < 0) continue;
      var due = t.rem === -1 ? at : at - t.rem;
      if (cur >= due && cur - due <= 1) {
        t.remDate = today;
        A.save();
        A.toast('تذكير: ' + t.t + ' — ' + (A.fmtClock(t.time) || ''));
        try { App.haptic(80); } catch (e) {}
      }
    }
  }
  setInterval(tick, 30000);

  /* ---------- زرار «مجموعات جاهزة» داخل شاشة المهام ---------- */
  var screensBase = App.screens.tasks;
  App.screens.tasks = function () {
    screensBase();
    var el = document.getElementById('s-tasks');
    if (!el || el.querySelector('#presetBtn')) return;
    var card = el.querySelector('.card');
    if (!card) return;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'padding:2px 18px 0';
    wrap.innerHTML = '<button class="chip" id="presetBtn" data-act="presetsSheet" data-arg="[]">مجموعات جاهزة</button>';
    if (card.nextSibling) el.insertBefore(wrap, card.nextSibling);
    else el.appendChild(wrap);
  };
})();

;
/* ==== p14-notes-pro.js ==== */
/* Khaled Yousry — المفكرة: محرر كامل + تصنيفات + ربط بالمهام + حفظ تلقائي + بحث
   بتحل محل شاشة المفكرة والمحرر القديمين بنفس الشكل، وتضيف فوقهم الأدوات. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  if (!A || !window.App || !App.screens) return;

  var search = '', cat = '', tagSel = '', editing = -1, saveT = null;

  function nowStamp() {
    var d = new Date();
    var hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
    var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    return A.dateLabel() + ' · ' + A.fmtClock(hh + ':' + mm);
  }
  function esc(s) { return A.esc(s); }
  function plain(html) {
    return String(html || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function noteHtml(n) {
    if (n.html) return App.clean(n.html);
    return esc(n.body || '').replace(/\n/g, '<br>');
  }
  function cats() {
    var s = S(), seen = {}, out = [];
    for (var i = 0; i < s.notes.length; i++) {
      var c = s.notes[i].cat;
      if (c && !seen[c]) { seen[c] = 1; out.push(c); }
    }
    return out;
  }

  /* ---------- شاشة المفكرة ---------- */
  App.screens.notes = function () {
    var s = S();
    if (!s.notes) s.notes = [];
    var el = document.getElementById('s-notes');
    if (!el) return;
    var q = search.trim();
    var list = '';
    /* المثبت الأول، وبعده الباقي بترتيبه */
    var order = [];
    for (var oi = 0; oi < s.notes.length; oi++) order.push(oi);
    order.sort(function (x, y) {
      var px = s.notes[x].pin ? 1 : 0, py = s.notes[y].pin ? 1 : 0;
      return py - px;
    });
    for (var oi2 = 0; oi2 < order.length; oi2++) {
      var i = order[oi2];
      var n = s.notes[i];
      var isVoice = !!n.path;
      var text = plain(noteHtml(n));
      if (cat && n.cat !== cat) continue;
      if (q && (n.t || '').indexOf(q) < 0 && text.indexOf(q) < 0) continue;
      var tagList = n.tags || [];
      if (tagSel && tagList.indexOf(tagSel) < 0) continue;
      var tagsH = tagList.length
        ? '<div class="chips" style="margin-top:6px">' + tagList.map(function (tg) {
            return '<span class="chip" style="pointer-events:none;font-size:11px">#' + esc(tg) + '</span>';
          }).join('') + '</div>'
        : '';
      var linked = '';
      if (n.taskId) {
        var tt = null;
        for (var k = 0; k < s.tasks.length; k++) if (s.tasks[k].id === n.taskId) tt = s.tasks[k];
        if (tt) linked = '<div class="muted" style="font-size:11.5px;margin-top:4px">مهمة: ' + esc(tt.t) + '</div>';
      }
      list += '<div class="card" style="padding:12px 16px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
        (isVoice
          ? '<button class="pb-play" data-act="notePlay" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.IC.play + '</button>'
          : '<div class="snum" style="background:var(--gold-tint);color:#C99A34">' + A.IC.note + '</div>') +
        '<div style="flex:1;min-width:0" data-act="noteEdit" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
          '<div style="font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(n.t || (isVoice ? 'تسجيل' : 'ملاحظة')) + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(n.date) + (n.cat ? ' · ' + esc(n.cat) : '') + (isVoice ? ' · ' + A.arNum(n.dur || 0) + ' ثانية' : '') + '</div>' +
        '</div>' +
        '<button class="btn-line mini" data-act="notePin" data-arg="' + App._.esc(JSON.stringify([i])) + '" aria-label="تثبيت">' + (n.pin ? 'مثبتة' : 'تثبيت') + '</button>' +
        '<button class="btn-line mini" data-act="noteDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button></div>' +
        (text ? '<div class="muted" style="font-size:13px;line-height:1.8;margin-top:8px;max-height:56px;overflow:hidden">' + esc(text.slice(0, 220)) + '</div>' : '') +
        linked + tagsH + '</div>';
    }
    if (!list) list = '<div class="card"><div class="empty">' + (q || cat ? 'لا توجد نتائج لهذا البحث.' : 'لا توجد ملاحظات بعد.<br>اضغط + لإضافة ملاحظة، أو اضغط الزر الأحمر للتسجيل الصوتي.') + '</div></div>';

    var tagChips = '';
    var tagSet = {};
    for (var ti = 0; ti < s.notes.length; ti++) (s.notes[ti].tags || []).forEach(function (x) { tagSet[x] = 1; });
    var tagKeys = Object.keys(tagSet);
    if (tagKeys.length) {
      tagChips = '<div class="chips">' +
        '<button class="chip' + (tagSel === '' ? ' on' : '') + '" data-act="noteTag" data-arg="[&quot;&quot;]">كل الوسوم</button>' +
        tagKeys.map(function (k2) {
          return '<button class="chip' + (tagSel === k2 ? ' on' : '') + '" data-act="noteTag" data-arg="' + App._.esc(JSON.stringify([k2])) + '">#' + esc(k2) + '</button>';
        }).join('') + '</div>';
    }
    var catChips = '';
    var cs = cats();
    if (cs.length) {
      catChips = '<div class="chips">' +
        '<button class="chip' + (cat === '' ? ' on' : '') + '" data-act="noteCat" data-arg="[&quot;&quot;]">كل المجلدات</button>' +
        cs.map(function (c) {
          return '<button class="chip' + (cat === c ? ' on' : '') + '" data-act="noteCat" data-arg="[&quot;' + esc(c).replace(/'/g, '&#39;') + '&quot;]">' + esc(c) + '</button>';
        }).join('') + '</div>';
    }

    el.innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(s.notes.length) + ' ملاحظة · على جهازك فقط</div><h1>المفكرة</h1></div>' +
      '<div class="round-btn">' + A.IC.mic + '</div></div>' +
      '<div style="padding:0 18px 6px"><input class="search" placeholder="ابحث في الصفحات…" value="' + esc(search) + '" oninput="App.noteSearch(this.value)"></div>' +
      catChips + tagChips +
      '<div class="card" style="text-align:center;padding:18px 16px">' +
        '<button class="rec-btn" data-act="noteToggle" data-arg="[]"><span class="rec-dot"></span>سجّل بصوتك</button>' +
        '<div class="muted" style="font-size:12.5px;margin-top:10px" id="recState">يُحفظ التسجيل على جهازك ولا يُرسل إلى أي جهة</div>' +
        '<button class="btn-line" style="width:100%;margin-top:12px" data-act="noteNew" data-arg="[]">اكتب صفحة جديدة</button>' +
      '</div>' + list + '<div style="height:14px"></div>';
  };

  /* البحث بيعيد رسم الشاشة، فبنرجّع التركيز والمؤشر لمكانه بدل ما يضيع */
  App.noteSearch = function (v) {
    search = v;
    var el = document.getElementById('s-notes');
    var old = el && el.querySelector('.search');
    var pos = old ? (old.selectionStart || 0) : 0;
    App.screens.notes();
    var inp = el && el.querySelector('.search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {} }
  };
  App.noteCat = function (c) { cat = c; App.screens.notes(); };
  App.noteTag = function (t) { tagSel = t; App.screens.notes(); };
  App.notePin = function (i) {
    var n = S().notes[i];
    if (!n) return;
    n.pin = !n.pin;
    A.save(); App.screens.notes();
    A.toast(n.pin ? 'تم التثبيت' : 'أُلغي التثبيت');
  };

  /* ---------- المحرر ---------- */
  var TOOLS = [
    ['bold', 'B', 'عريض'], ['italic', 'I', 'مائل'], ['underline', 'U', 'تحته خط'], ['strikeThrough', 'S', 'يتوسطه خط'],
    ['formatBlock:h2', 'H', 'عنوان'], ['insertUnorderedList', '•', 'قائمة نقطية'], ['insertOrderedList', '1.', 'قائمة مرقمة'],
    ['formatBlock:blockquote', '❝', 'اقتباس'], ['insertHorizontalRule', '—', 'فاصل'],
    ['justifyRight', '→', 'محاذاة يمين'], ['justifyCenter', '↔', 'توسيط'], ['justifyLeft', '←', 'محاذاة يسار']
  ];

  function exec(cmd, val) {
    var box = document.getElementById('nEd');
    if (!box) return;
    box.focus();
    var parts = cmd.split(':');
    try { document.execCommand(parts[0], false, parts[1] || val || null); } catch (e) {}
    scheduleSave();
  }
  App.noteCmd = exec;

  App.noteInsertTable = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    box.focus();
    var html = '<table style="width:100%;border-collapse:collapse;margin:8px 0">' +
      '<tr>' + '<td style="border:1px solid var(--line);padding:6px">&nbsp;</td>'.repeat(2) + '</tr>' +
      '<tr>' + '<td style="border:1px solid var(--line);padding:6px">&nbsp;</td>'.repeat(2) + '</tr></table>';
    try { document.execCommand('insertHTML', false, html); } catch (e) {}
    scheduleSave();
  };
  App.noteInsertImage = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    var url = prompt('رابط الصورة:');
    if (!url) return;
    box.focus();
    try { document.execCommand('insertHTML', false, '<img src="' + esc(url) + '" style="max-width:100%;border-radius:10px;margin:6px 0">'); } catch (e) {}
    scheduleSave();
  };
  App.noteInsertLink = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    var url = prompt('الرابط:');
    if (!url) return;
    box.focus();
    try { document.execCommand('createLink', false, url); } catch (e) {}
    scheduleSave();
  };
  App.noteInsertCheck = function () {
    var box = document.getElementById('nEd');
    if (!box) return;
    box.focus();
    try { document.execCommand('insertHTML', false, '<div class="nchk">☐ بند</div>'); } catch (e) {}
    scheduleSave();
  };

  function scheduleSave() {
    if (saveT) clearTimeout(saveT);
    saveT = setTimeout(function () { App.noteSaveNow(true); }, 700);
  }
  App.noteSaveNow = function (quiet) {
    var s = S(), n = s.notes[editing];
    if (!n) return;
    var tEl = document.getElementById('nEdT'), bEl = document.getElementById('nEd'), cEl = document.getElementById('nEdC');
    if (tEl) n.t = (tEl.value || '').trim() || 'صفحة';
    if (cEl) n.cat = (cEl.value || '').trim();
    var tgEl = document.getElementById('nEdTags');
    if (tgEl) n.tags = (tgEl.value || '').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 12);
    if (bEl) { n.html = App.clean(bEl.innerHTML); n.body = plain(n.html).slice(0, 4000); }
    n.date = n.date || nowStamp();
    A.save();
    if (!quiet) A.toast('حُفظت الصفحة');
  };

  App.noteEdit = function (i) {
    var s = S(), n = s.notes[i];
    if (!n) return;
    if (n.path) { App.notePlay(i); return; }
    editing = i;
    var linkTask = '';
    if (n.taskId) {
      var tt = null;
      for (var k = 0; k < s.tasks.length; k++) if (s.tasks[k].id === n.taskId) tt = s.tasks[k];
      if (tt) linkTask = '<button class="chip" data-act="taskSheet" data-arg="[&quot;' + tt.id + '&quot;]">مرتبطة بمهمة: ' + esc(tt.t) + '</button>';
    }
    A.openSheet('<input type="text" id="nEdT" value="' + esc(n.t || '') + '" placeholder="عنوان الصفحة" style="font-size:17px;font-weight:800" oninput="App.noteTouch()">' +
      '<div class="chips" style="margin:8px 0">' +
        '<input id="nEdC" class="chip" style="min-width:110px" placeholder="مجلد" value="' + esc(n.cat || '') + '" oninput="App.noteTouch()">' +
        '<input id="nEdTags" class="chip" style="min-width:130px" placeholder="وسوم، بفاصلة" value="' + esc((n.tags || []).join('، ')) + '" oninput="App.noteTouch()">' +
        linkTask +
      '</div>' +
      '<div class="ntool">' +
        TOOLS.map(function (t) { return '<button onmousedown="event.preventDefault()" data-act="noteCmd" data-arg="[&quot;' + t[0] + '&quot;]" title="' + t[2] + '">' + t[1] + '</button>'; }).join('') +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertCheck" data-arg="[]" title="قائمة مهام">☑</button>' +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertTable" data-arg="[]" title="جدول">▦</button>' +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertImage" data-arg="[]" title="صورة">🖼</button>' +
        '<button onmousedown="event.preventDefault()" data-act="noteInsertLink" data-arg="[]" title="رابط">🔗</button>' +
      '</div>' +
      '<div id="nEd" class="nedit" contenteditable="true" oninput="App.noteTouch()">' + noteHtml(n) + '</div>' +
      '<div class="muted" style="font-size:11.5px;margin:6px 0 10px">يُحفظ تلقائيًا أثناء الكتابة.</div>' +
      '<button class="go" data-act="noteDone" data-arg="[]">تم</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="noteDone" data-arg="[]">إغلاق</button>');
  };
  App.noteTouch = function () { scheduleSave(); };

  App.noteDone = function () {
    App.noteSaveNow(true);
    A.closeSheet();
    A.render();
  };

  App.noteNew = function () {
    var s = S();
    if (!s.notes) s.notes = [];
    s.notes.unshift({ id: A.id(), t: '', html: '', body: '', date: nowStamp(), cat: cat || '' });
    A.save();
    App.noteEdit(0);
  };

  /* من المهمة: «اكتب صفحة عن هذه المهمة» */
  App.noteForTask = function (tid) {
    var s = S(), t = null;
    for (var i = 0; i < s.tasks.length; i++) if (s.tasks[i].id === tid) t = s.tasks[i];
    if (!t) return;
    var idx = -1;
    for (var k = 0; k < s.notes.length; k++) if (s.notes[k].taskId === tid) idx = k;
    if (idx < 0) {
      s.notes.unshift({ id: A.id(), t: t.t, html: '', body: '', date: nowStamp(), taskId: tid });
      t.nid = s.notes[0].id;
      idx = 0;
      A.save();
    }
    A.closeSheet();
    A.go('notes');
    setTimeout(function () { App.noteEdit(idx); }, 120);
  };

  /* زر «صفحة» في شيت المهمة */
  var taskSheetBase = App.taskSheet;
  App.taskSheet = function (tid) {
    taskSheetBase(tid);
    var sheet = document.querySelector('.sheet');
    if (!sheet) return;
    var b = document.createElement('button');
    b.className = 'go ghost';
    b.style.marginTop = '8px';
    b.textContent = 'اكتب صفحة عن هذه المهمة';
    b.onclick = function () { App.noteForTask(tid); };
    sheet.appendChild(b);
  };
})();

;
/* ==== p15-journal.js ==== */
/* Khaled Yousry — دفتر اليوميات + التاريخ الهجري + حلقات الشهر
   ملف مستقل بيضيف الشاشات الجديدة بنفس التصميم، من غير ما يغيّر أي شاشة قديمة. */
(function () {
  'use strict';
  var A = App._;
  if (!A || !window.App || !App.screens) return;

  /* ---------- التاريخ الهجري (تقويم جدولي، نفس الحساب في كل التطبيق) ---------- */
  var HMONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
                 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  /* إزاحة يدوية بالأيام: بلد المستخدم ممكن يكون متقدم أو متأخر يوم عن التقويم
     الرسمي، فبيظبّطها بنفسه من الإعدادات (طلب خالد، ديس ٢٠٢٦) */
  function hijriShift() {
    var n = parseInt((A.state().settings || {}).hijriShift, 10);
    if (isNaN(n)) n = 0;
    return Math.max(-30, Math.min(30, n));
  }
  A.hijriShift = hijriShift;

  /* ---------- أم القرى من الجدول الرسمي ----------
     نفس الجدول اللي تاسك التطبيق بيستخدمه (data/hijri-uaq.js: أول يوم في كل شهر
     هجري كرقم يوم يولياني، ١٤٤٠هـ–١٥٠٠هـ). ده اللي بيضمن إن الويب والتطبيق
     يطلعوا نفس التاريخ بالحرف. */
  function jdnOf(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) -
           Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function fromTable(d) {
    var T = window.HIJRI_UAQ;
    if (!T || !T.m || !T.m.length) return null;
    var jdn = jdnOf(d.getFullYear(), d.getMonth() + 1, d.getDate());
    var M = T.m, lo = 0, hi = M.length - 1;
    if (jdn < M[0] || jdn > M[hi] + 30) return null;   /* برّه الجدول */
    while (lo < hi) {                                   /* آخر شهر بدايته ≤ اليوم */
      var mid = (lo + hi + 1) >> 1;
      if (M[mid] <= jdn) lo = mid; else hi = mid - 1;
    }
    var months = lo, day = jdn - M[lo] + 1;
    if (day < 1 || day > 30) return null;
    var y = T.y0 + Math.floor(months / 12), m = months % 12 + 1;
    return { d: day, m: m, y: y };
  }

  /* أم القرى من المتصفح نفسه: Intl بيدعم تقويم أم القرى (نفس تقويم السعودية
     اللي التطبيق بياخده من أندرويد). الحساب الجدولي القديم كان بيفرّق يوم
     كامل عن أم القرى، فبقى احتياطي فقط لو المتصفح مش داعمه. */
  function umalqura(d) {
    try {
      if (!window.Intl || !Intl.DateTimeFormat) return null;
      /* ظهر اليوم بالتوقيت المحلي، مثبت على الظهر UTC عشان التحويل ما يتحركش */
      var anchor = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12));
      var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
        { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
      var parts = f.formatToParts(anchor), o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      var hd = parseInt(o.day, 10), hm = parseInt(o.month, 10), hy = parseInt(o.year, 10);
      if (hd > 0 && hm >= 1 && hm <= 12 && hy > 1000) return { d: hd, m: hm, y: hy };
    } catch (e) {}
    return null;
  }

  function hijri(date) {
    var d = date || new Date();
    var sh = hijriShift();
    if (sh) d = new Date(d.getTime() + sh * 86400000);
    /* أم القرى من أندرويد نفسه لو موجود؛ بعدها أم القرى من المتصفح؛ والحساب
       الجدولي بديل أخير */
    try {
      if (window.Android && window.Android.hijriOf) {
        var j = window.Android.hijriOf(d.getTime());
        if (j) {
          var o = JSON.parse(j);
          if (o && o.d && o.m && o.y) return { d: o.d, m: o.m, y: o.y };
        }
      }
    } catch (e) {}
    var t = fromTable(d);
    if (t) return t;
    var u = umalqura(d);
    if (u) return u;
    var day = d.getDate(), m = d.getMonth() + 1, y = d.getFullYear();
    var jd = Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4) +
             Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12) -
             Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4) + day - 32075;
    var l = jd - 1948440 + 10632;
    var n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var hm = Math.floor((24 * l) / 709);
    var hd = l - Math.floor((709 * hm) / 24);
    var hy = 30 * n + j - 30;
    return { d: hd, m: hm, y: hy };
  }
  A.hijri = hijri;
  /* أسماء الشهور الهجرية بلغة الواجهة — الترتيب واحد، الأسماء بس بتتغير */
  var HM_I18N = {
    en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhira',
         'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijja'],
    tr: ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir',
         'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'],
    it: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhira',
         'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijja'],
    es: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhira',
         'Rayab', 'Shaabán', 'Ramadán', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijja']
  };
  A.hijriLabel = function (date) {
    var h = hijri(date);
    var L = A.lang ? A.lang() : 'ar';
    if (L === 'ar') return A.arNum(h.d) + ' ' + HMONTHS[h.m - 1] + ' ' + A.arNum(h.y) + 'هـ';
    var names = HM_I18N[L] || HM_I18N.en;
    var suffix = (L === 'tr') ? '' : ' AH';
    return h.d + ' ' + names[h.m - 1] + ' ' + h.y + suffix;
  };

  /* ---------- الرئيسية: التاريخ الميلادي والهجري مع بعض ---------- */
  var homeBase = App.screens.home;
  App.screens.home = function () {
    homeBase();
    var el = document.getElementById('s-home');
    if (!el) return;
    var sub = el.querySelector('.hdr .sub');
    if (sub) sub.textContent = A.dateLabel() + ' · ' + A.hijriLabel(new Date());
    /* بطاقة دفتر اليوميات جوه نفس شبكة الأيقونات */
    var tiles = el.querySelector('.tiles');
    if (tiles && !tiles.querySelector('[data-journal]')) {
      var btn = document.createElement('button');
      btn.className = 'tile';
      btn.setAttribute('data-journal', '1');
      btn.setAttribute('data-act', 'go');
      btn.setAttribute('data-arg', '["journal"]');
      btn.innerHTML = '<span class="ic tint-gold">' + (A.IC.icJournal || A.IC.note || '') + '</span>' +
        '<span class="t">دفتر اليوميات</span><span class="s">' + A.hijriLabel(new Date()) + '</span>';
      tiles.appendChild(btn);
    }
  };

  /* ---------- دفتر اليوميات ---------- */
  var day = A.today(), jSearch = '';

  function jStore() {
    var s = A.state();
    if (!s.journal) s.journal = {};
    return s.journal;
  }
  function jDate(dstr) { return new Date(dstr + 'T12:00:00'); }
  function jLabel(dstr) {
    var d = jDate(dstr);
    return A.dateLabel(d) + ' · ' + A.hijriLabel(d);
  }
  function shift(dstr, n) {
    var d = jDate(dstr); d.setDate(d.getDate() + n);
    return A.ymd(d);
  }

  App.screens.journal = function () {
    var el = document.getElementById('s-journal');
    if (!el) return;
    var st = jStore();
    var entry = st[day] || { html: '', text: '' };
    if (!entry.tags) entry.tags = [];
    var s = A.state();
    var doneToday = (s.tasks || []).filter(function (t) { return t.done && t.doneDate === day; });
    var isToday = day === A.today();

    var hits = '';
    if (jSearch.trim()) {
      var q = jSearch.trim();
      hits = Object.keys(st).filter(function (k) { return (st[k].text || '').indexOf(q) >= 0; })
        .sort().reverse().slice(0, 30).map(function (k) {
          return '<div class="card" style="padding:10px 14px" data-act="journalGo" data-arg="[&quot;' + k + '&quot;]">' +
            '<div style="font-size:13px;font-weight:800">' + A.esc(jLabel(k)) + '</div>' +
            '<div class="muted" style="font-size:12.5px;margin-top:4px">' + A.esc((st[k].text || '').slice(0, 90)) + '</div></div>';
        }).join('');
      if (!hits) hits = App.ui.card(App.ui.empty('لا توجد أيام فيها هذا النص.', 'جرّب كلمة تانية أو امسح البحث.', 'مسح البحث', "App.journalSearch('')"));
    }

    var anyEntry = Object.keys(st).length > 0;
    var emptyHint = anyEntry ? '' : App.ui.card(App.ui.empty('دفتر اليوميات فاضي.', 'اكتب أول سطر في يومك — بسيط ومش لازم يكون كامل.', 'ابدأ الكتابة', "document.getElementById('jText')&&document.getElementById('jText').focus()"));
    el.innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.esc(jLabel(day)) + '</div><h1>دفتر اليوميات</h1></div>' +
      '<div class="round-btn">' + A.IC.check + '</div></div>' +
      emptyHint +
      '<div style="display:flex;gap:8px;padding:0 18px 8px">' +
        '<button class="btn-line" style="flex:1" data-act="journalStep" data-arg="[-1]">اليوم السابق</button>' +
        '<button class="btn-line" style="flex:1" data-act="journalToday" data-arg="[]">اليوم</button>' +
        '<button class="btn-line" style="flex:1" data-act="journalStep" data-arg="[1]">اليوم التالي</button>' +
      '</div>' +
      '<div style="padding:0 18px 8px"><input class="search" placeholder="ابحث في اليوميات…" value="' + A.esc(jSearch) + '" oninput="App.journalSearch(this.value)"></div>' +
      (jSearch.trim() ? hits :
        '<div class="card" style="padding:14px">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:8px">' + (isToday ? 'اكتب عن يومك' : 'هذا اليوم') + '</div>' +
          moodRow(entry) + tagsRow(entry) +
          '<div id="jEd" class="nedit" contenteditable="true" oninput="App.journalTouch()" style="min-height:180px">' + App.clean(entry.html || '') + '</div>' +
          '<div class="muted" style="font-size:11.5px;margin-top:6px">يُحفظ تلقائيًا.</div>' +
        '</div>' +
        '<div class="card"><div class="card-h"><h3>مهام اليوم اللي خلصتها</h3>' +
          '<span class="muted" style="font-size:12px">' + A.arNum(doneToday.length) + '</span></div>' +
          (doneToday.length
            ? doneToday.map(function (t) {
                return '<div class="srow"><span style="display:flex;align-items:center;gap:8px">' +
                  '<span style="color:var(--teal);font-weight:800">✓</span>' + A.esc(t.t) + '</span>' +
                  '<span class="muted" style="font-size:12px">' + (A.fmtClock(t.time) || '') + '</span></div>';
              }).join('')
            : '<div class="muted" style="font-size:13px;padding:6px 0">لا توجد مهام مكتملة في هذا اليوم.</div>') +
        '</div>') +
      '<div style="height:14px"></div>';
  };

  App.journalGo = function (d) { day = d; jSearch = ''; App.screens.journal(); };
  App.journalStep = function (n) { App.journalSave(); day = shift(day, n); App.screens.journal(); };
  App.journalToday = function () { App.journalSave(); day = A.today(); App.screens.journal(); };
  App.journalSearch = function (v) {
    jSearch = v;
    var el = document.getElementById('s-journal');
    var old = el && el.querySelector('.search');
    var pos = old ? (old.selectionStart || 0) : 0;
    App.screens.journal();
    var inp = el && el.querySelector('.search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {} }
  };

  var jT = null;
  App.journalTouch = function () {
    if (jT) clearTimeout(jT);
    jT = setTimeout(function () { App.journalSave(); }, 700);
  };
  /* مزاج اليوم: اختيار واحد، بيتخزن مع الصفحة */
  var MOODS = [['sad', 'متعَب'], ['ok', 'عادي'], ['good', 'كويس'], ['great', 'ممتاز']];
  function moodRow(entry) {
    return '<div class="chips" style="margin-bottom:8px">' +
      MOODS.map(function (m) {
        return '<button class="chip' + (entry.mood === m[0] ? ' on' : '') + '" data-act="journalMood" data-arg="' + App._.esc(JSON.stringify([m[0]])) + '">' + m[1] + '</button>';
      }).join('') + '</div>';
  }
  function tagsRow(entry) {
    return '<input id="jTags" class="search" style="margin-bottom:8px" placeholder="وسوم اليوم، بفاصلة" value="' +
      A.esc((entry.tags || []).join('، ')) + '" onchange="App.journalTags(this.value)">';
  }
  App.journalMood = function (m) {
    var st = jStore();
    if (!st[day]) st[day] = { html: '', text: '', tags: [] };
    st[day].mood = (st[day].mood === m) ? '' : m;
    A.save(); A.render();   /* رسم الصفحة من جديد: التعليم على الزر جاي من الحالة */
  };
  App.journalTags = function (v) {
    var st = jStore();
    if (!st[day]) st[day] = { html: '', text: '', tags: [] };
    st[day].tags = String(v || '').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 10);
    A.save(); A.toast('حُفظت الوسوم');
  };
  /* عرض المزاج والوسوم في ملخص اليوم */
  App.journalMeta = function (dstr) {
    var e = jStore()[dstr] || {};
    var m = '';
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i][0] === e.mood) m = MOODS[i][1];
    return { mood: m, tags: e.tags || [] };
  };

  App.journalSave = function () {
    var el = document.getElementById('jEd');
    if (!el) return;
    var st = jStore();
    var html = App.clean(el.innerHTML);
    var text = String(html).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text && !st[day]) return;
    /* نحافظ على المزاج والوسوم اللي اتكتبوا قبل النص */
    var prev = st[day] || {};
    st[day] = { html: html, text: text, mood: prev.mood || '', tags: prev.tags || [] };
    A.save();
  };

  /* ---------- حلقات إنجاز الشهر في شاشة المهام ---------- */
  var tasksBase = App.screens.tasks;
  App.screens.tasks = function () {
    tasksBase();
    var el = document.getElementById('s-tasks');
    if (!el || el.querySelector('#monthRings')) return;
    var s = A.state(), hist = s.taskHistory || {};
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
    var start = first.getDay();
    var maxN = 1;
    for (var k = 0; k < days; k++) {
      var kk = A.ymd(new Date(y, m, k + 1));
      if ((hist[kk] || 0) > maxN) maxN = hist[kk] || 0;
    }
    var cells = '';
    for (var b = 0; b < start; b++) cells += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var key = A.ymd(new Date(y, m, d));
      var n = hist[key] || 0;
      var pct = Math.min(1, n / maxN);
      var isToday = key === A.today();
      var ring = '<div style="position:relative;width:34px;height:34px;margin:0 auto">' +
        '<svg viewBox="0 0 36 36" width="34" height="34"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="3"/>' +
        (n ? '<circle cx="18" cy="18" r="15" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linecap="round" stroke-dasharray="' +
          (94.2 * pct).toFixed(1) + ' 94.2" transform="rotate(-90 18 18)"/>' : '') + '</svg>' +
        '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;' +
        (isToday ? 'color:var(--teal)' : 'color:var(--ink2)') + '">' + A.arNum(d) + '</span></div>';
      cells += '<div>' + ring + '</div>';
    }
    var card = document.createElement('div');
    card.id = 'monthRings';
    card.className = 'card';
    card.style.margin = '0 18px 10px';
    card.innerHTML = '<div class="card-h"><h3>إنجاز الشهر</h3>' +
      '<span class="muted" style="font-size:12px">' + A.arNum(maxN) + ' في أفضل يوم</span></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center">' +
      [0,1,2,3,4,5,6].map(function (wi) { var w = A.dayLetter(wi);
        return '<div class="muted" style="font-size:10.5px;font-weight:700">' + w + '</div>';
      }).join('') + cells + '</div>';
    var anchor = el.querySelector('.card');
    if (anchor && anchor.nextSibling) el.insertBefore(card, anchor.nextSibling);
    else el.appendChild(card);
  };
})();

;
/* ==== p16-tasbih.js ==== */
/* Khaled Yousry — المسبحة
   عدّاد واحد للتسبيح، والعدّ الحالي منفصل عن إجمالي اليوم وعن الإجمالي التاريخي.
   الهدف حد أقصى للإنجاز مش رقم بيتخصم: المؤشر بيقف عند ١٠٠٪ والعدّ بيكمل.
   كل حاجة بتتحفظ بعد كل تغيير، والجلسة بتستكمل زي ما هي بعد قفل التطبيق. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  /* الأذكار الجاهزة: النص كما هو، وهدف افتراضي لكل ذكر */
  var PRESETS = [
    { id: 'subhan', x: 'سبحان الله', g: 33 },
    { id: 'hamd', x: 'الحمد لله', g: 33 },
    { id: 'akbar', x: 'الله أكبر', g: 33 },
    { id: 'tahlil', x: 'لا إله إلا الله', g: 100 },
    { id: 'istighfar', x: 'أستغفر الله', g: 100 },
    { id: 'hawla', x: 'لا حول ولا قوة إلا بالله', g: 100 }
  ];
  var GOALS = [33, 99, 100];

  /* ---------- المخزن ----------
     مخزن واحد بس: s.misbaha. مفيش مخزن موازي، وعدّاد التسبيح القديم
     (s.tasbeeh) بيتنقل هنا مرة واحدة وبيتحفظ بعده. */
  function st() {
    var s = S();
    if (!s.misbaha || typeof s.misbaha !== 'object') s.misbaha = {};
    var m = s.misbaha;
    if (!m.counts || typeof m.counts !== 'object') m.counts = {};
    if (!m.log || typeof m.log !== 'object') m.log = {};
    if (!Array.isArray(m.sessions)) m.sessions = [];
    if (!Array.isArray(m.custom)) m.custom = [];
    if (!m.goals || typeof m.goals !== 'object') m.goals = {};
    if (typeof m.idx !== 'number' || m.idx < 0) m.idx = 0;
    if (m.vibe == null) m.vibe = true;      /* الاهتزاز مفتوح */
    if (m.sound == null) m.sound = false;   /* الصوت مقفول افتراضيًا */
    if (typeof m.total !== 'number' || m.total < 0) m.total = 0;
    if (m.migrated !== 1) { m.migrated = 1; migrate(m); }
    return m;
  }

  /* ترحيل لمرة واحدة من عداد التسبيح القديم: نفس اليوم بيتنقل لعدّ اليوم،
     ومجموع الأيام اللي في السجل القديم بيتضاف للإجمالي. مفيش جمع مزدوج:
     لو المخزن الجديد فيه عدّ أصلاً، بناخد الأكبر مش المجموع. */
  function migrate(m) {
    var s = S(), old = s.tasbeeh || {};
    var today = A.today();
    var id = idOf(m);
    if (old.count > 0) {
      var cur = (m.log[today] && m.log[today][id]) || 0;
      var take = Math.max(0, old.count - cur);
      if (take > 0) addToDay(m, id, take);
      m.total = Math.max(m.total || 0, old.count);
    }
    A.save();
  }

  function idOf(m) {
    if (m.idx < PRESETS.length) return PRESETS[m.idx].id;
    var c = m.custom[m.idx - PRESETS.length];
    return c ? ('c-' + c) : PRESETS[0].id;
  }
  function dhikrId() { return idOf(st()); }
  function dhikrName(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i].x;
    if (id && id.indexOf('c-') === 0) return id.slice(2);
    return PRESETS[0].x;
  }
  function goalOf(id) {
    var m = st();
    if (m.goals[id]) return m.goals[id];
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i].g;
    return 33;
  }
  function countNow() { var m = st(); return m.counts[dhikrId()] || 0; }
  function todayTotal() {
    var m = st(), d = m.log[A.today()] || {}, n = 0;
    for (var k in d) if (d.hasOwnProperty(k)) n += d[k];
    return n;
  }
  function weekTotal() {
    var m = st(), n = 0, now = new Date();
    for (var i = 0; i < 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var day = m.log[A.ymd(d)] || {};
      for (var k in day) if (day.hasOwnProperty(k)) n += day[k];
    }
    return n;
  }
  function addToDay(m, id, n) {
    var d = m.log[A.today()] || (m.log[A.today()] = {});
    d[id] = (d[id] || 0) + n;
  }

  /* ---------- الاهتزاز والصوت ----------
     الصوت مقفول افتراضيًا، ومفيش أي ملفات صوت: نغمة قصيرة من مذبذب بسيط
     بتبان بس لو المستخدم فتحها، وبعدها بتتقفل لوحدها. */
  function buzz(ms) {
    var m = st();
    if (!m.vibe) return;
    try {
      if (window.App && window.App.haptic) { window.App.haptic(ms || 20, true); return; }
      if (navigator.vibrate) navigator.vibrate(ms || 20);
    } catch (e) {}
  }
  var actx = null;
  function click() {
    var m = st();
    if (!m.sound) return;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      actx = actx || new C();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = 880;
      g.gain.value = 0.05;
      o.connect(g); g.connect(actx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.07);
      o.stop(actx.currentTime + 0.08);
    } catch (e) {}
  }

  /* ---------- الواجهة ---------- */
  function ringInner(m) {
    var n = countNow(), g = goalOf(dhikrId());
    return '<div class="msb-n" id="msbCount">' + A.arNum(n) + '</div>' +
      '<div class="msb-of" id="msbOf">من ' + A.arNum(g) + '</div>';
  }

  function goalPct(n, g) { return Math.min(1, g ? n / g : 0); }

  function statsHTML(m) {
    return '<div class="card" style="padding:14px 16px">' +
      '<div class="card-h" style="margin:0 0 10px"><h3 style="font-size:15px">الإحصاءات</h3></div>' +
      '<div class="msb-stats">' +
        '<div class="msb-stat"><b>' + A.arNum(todayTotal()) + '</b><span>اليوم</span></div>' +
        '<div class="msb-stat"><b>' + A.arNum(weekTotal()) + '</b><span>آخر ٧ أيام</span></div>' +
        '<div class="msb-stat"><b>' + A.arNum(m.total || 0) + '</b><span>الإجمالي</span></div>' +
      '</div></div>';
  }

  function sessionsHTML(m) {
    var list = m.sessions.slice(-6).reverse();
    var h = '<div class="card"><div class="card-h"><h3 style="font-size:15px">سجل الجلسات</h3>' +
      '<span class="pill p-mid">' + A.arNum(m.sessions.length) + '</span></div>';
    if (!list.length) return h + '<div class="empty">لسه مفيش جلسات محفوظة.<br>أول ما تقفل الشاشة أو تغيّر الذكر بتتسجل.</div></div>';
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      h += '<div class="srow" style="gap:8px">' +
        '<span style="flex:1;font-weight:700;font-size:13px">' + A.esc(dhikrName(x.id)) + '</span>' +
        '<span class="muted" style="font-size:11.5px">' + A.esc(x.date) + '</span>' +
        '<span class="pill p-low">' + A.arNum(x.count) + '</span></div>';
    }
    return h + '</div>';
  }

  function chipsHTML(m) {
    var all = PRESETS.map(function (p, i) {
      return '<button class="chip' + (m.idx === i ? ' on' : '') + '" data-preset="1" data-act="msbPick" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + A.esc(p.x) + '</button>';
    });
    for (var c = 0; c < m.custom.length; c++) {
      var ci = PRESETS.length + c;
      all.push('<button class="chip' + (m.idx === ci ? ' on' : '') + '" data-act="msbPick" data-arg="' + App._.esc(JSON.stringify([ci])) + '">' + A.esc(m.custom[c]) + '</button>');
    }
    return '<div class="chips msb-chips">' + all.join('') +
      '<button class="chip" data-act="msbAdd" data-arg="[]">+ ذكر جديد</button></div>';
  }

  App.screens.tasbih = function () {
    var vibOk = (window.App && window.App.canVibrate) ? window.App.canVibrate() : !!navigator.vibrate;
    var m = st(), id = dhikrId(), n = countNow(), g = goalOf(id);
    var goals = GOALS.map(function (x) {
      return '<button class="chip' + (g === x ? ' on' : '') + '" data-act="msbGoal" data-arg="' + App._.esc(JSON.stringify([x])) + '">' + A.arNum(x) + '</button>';
    }).join('');

    var h = '<div class="hdr"><div><div class="sub">عدّاد التسبيح</div><h1>المسبحة</h1></div>' +
      '<div class="round-btn" aria-label="رجوع">' + A.IC.icTasbih + '</div></div>' +

      '<div class="msb-name" id="msbName">' + A.esc(dhikrName(id)) + '</div>' +

      '<div class="msb-wrap">' +
        '<button class="msb-tap" id="msbTap" data-act="msbTap" data-arg="[]" aria-label="سبّح، العدد الحالي ' + A.arNum(n) + '">' +
          A.ring(goalPct(n, g), 224, 13, 'var(--teal)', 'var(--line)', ringInner(m)) +
        '</button>' +
        '<div class="msb-hint">اضغط في أي مكان في الدايرة</div>' +
      '</div>' +

      '<div class="msb-acts3">' +
        '<button class="btn-line" data-act="msbUndo" data-arg="[]">تراجع</button>' +
        '<button class="btn-line" id="msbResetBtn" data-act="msbReset" data-arg="[]">إعادة ضبط</button>' +
        '<button class="btn-line" data-act="msbPickSheet" data-arg="[]">اختيار الذكر</button>' +
      '</div>' +

      chipsHTML(m) +

      '<div class="card" style="padding:12px 14px;margin-top:10px">' +
        '<div class="card-h" style="margin:0 0 8px"><h3 style="font-size:14px">هدف الذكر</h3>' +
        '<span class="muted" style="font-size:12px" id="msbPct">' + A.arNum(Math.round(goalPct(n, g) * 100)) + '%</span></div>' +
        '<div class="chips msb-chips" style="margin:0">' + goals + '</div>' +
        '<div class="msb-acts">' +
          (vibOk
            ? '<button class="btn-line' + (m.vibe ? ' on' : '') + '" data-act="msbVibe" data-arg="[]" aria-pressed="' + (m.vibe ? 'true' : 'false') + '">' +
                (m.vibe ? 'الاهتزاز مفتوح' : 'الاهتزاز مقفول') + '</button>'
            : '') +
          '<button class="btn-line' + (m.sound ? ' on' : '') + '" data-act="msbSound" data-arg="[]" aria-pressed="' + (m.sound ? 'true' : 'false') + '">' +
            (m.sound ? 'الصوت مفتوح' : 'الصوت مقفول') + '</button>' +
        '</div>' +
        (vibOk ? '' : '<div class="msb-hint" style="margin-top:10px;line-height:1.8">الاهتزاز مش مدعوم في المتصفح ده — بيشتغل في تطبيق أندرويد.</div>') +
      '</div>' +

      statsHTML(m) + sessionsHTML(m) + '<div style="height:14px"></div>';

    document.getElementById('s-tasbih').innerHTML = h;
    /* النبضة بتطلع من pointerdown نفسه — أول لحظة في اللمسة — لأن كروم بيرفض
       navigator.vibrate لو اتنادى بعد أي شغل غير متزامن */
    var tapEl = document.getElementById('msbTap');
    if (tapEl && !tapEl.__vibWired) {
      tapEl.__vibWired = 1;
      tapEl.addEventListener('pointerdown', function () {
        window.__msbBuzzAt = Date.now();
        buzz(20);
      }, { passive: true });
    }
  };

  /* ---------- العدّ ---------- */
  function paint() {
    var m = st(), id = dhikrId(), n = countNow(), g = goalOf(id);
    var c = document.getElementById('msbCount');
    if (c) c.textContent = A.arNum(n);
    var of = document.getElementById('msbOf');
    if (of) of.textContent = 'من ' + A.arNum(g);
    var rg = document.querySelector('#s-tasbih .ring svg circle:last-child');
    if (rg) {
      var r = parseFloat(rg.getAttribute('r')), cc = 2 * Math.PI * r;
      rg.setAttribute('stroke-dashoffset', (cc * (1 - goalPct(n, g))).toFixed(1));
    }
    var pc = document.getElementById('msbPct');
    if (pc) pc.textContent = A.arNum(Math.round(goalPct(n, g) * 100)) + '%';
    var tap = document.getElementById('msbTap');
    if (tap) tap.setAttribute('aria-label', 'سبّح، العدد الحالي ' + A.arNum(n));
  }

  App.msbTap = function () {
    var m = st(), id = dhikrId();
    m.counts[id] = (m.counts[id] || 0) + 1;
    m.total = (m.total || 0) + 1;
    addToDay(m, id, 1);
    /* تنبيه اكتمال الهدف: مرة واحدة لكل دورة هدف، ومش بيوقف العدّ */
    var g = goalOf(id), hitKey = id + '|' + A.today() + '|' + g;
    if (m.counts[id] === g) {
      m.hit = m.hit || {};
      if (!m.hit[hitKey]) {
        m.hit[hitKey] = 1;
        window.__msbBuzzAt = Date.now();
        buzz([20, 60, 20]);
        click();
        if (A.toast) A.toast('تمّ الهدف: ' + A.arNum(g) + ' — كمّل لو تحب');
      }
    } else {
      if (Date.now() - (window.__msbBuzzAt || 0) > 400) buzz(20);
      click();
    }
    A.save();
    paint();
  };

  App.msbUndo = function () {
    var m = st(), id = dhikrId();
    if ((m.counts[id] || 0) <= 0) return;
    m.counts[id]--;
    if (m.total > 0) m.total--;
    var d = m.log[A.today()] || {};
    if (d[id] > 0) d[id]--;
    A.save();
    A.render();
  };

  /* إعادة الضبط: تأكيد واضح، وبتحفظ الجلسة في السجل قبل التصفير،
     والإحصاءات التاريخية ما بتتمسحش */
  App.msbReset = function () {
    var btn = document.getElementById('msbResetBtn');
    var m = st(), id = dhikrId();
    if (!btn || btn.getAttribute('data-armed') !== '1') {
      if (btn) {
        btn.setAttribute('data-armed', '1');
        btn.textContent = 'تأكيد الإعادة؟';
        btn.classList.add('danger');
        setTimeout(function () {
          if (!btn.isConnected) return;
          btn.removeAttribute('data-armed');
          btn.textContent = 'إعادة ضبط';
          btn.classList.remove('danger');
        }, 4000);
      }
      return;
    }
    closeSession(m, id);
    m.counts[id] = 0;
    A.save();
    A.render();
    if (A.toast) A.toast('اتصفّر عدّ الذكر الحالي، والإحصاءات زي ما هي');
  };

  /* قفل الجلسة في السجل: بيتنادى وقت تغيير الذكر أو التصفير أو الخروج */
  function closeSession(m, id) {
    var n = m.counts[id] || 0;
    if (n > 0) {
      m.sessions.push({ id: id, count: n, date: A.dateLabel(new Date()), at: Date.now() });
      if (m.sessions.length > 200) m.sessions = m.sessions.slice(-200);
    }
  }

  App.msbPick = function (i) {
    var m = st(), cur = dhikrId();
    if (i === m.idx) return;
    closeSession(m, cur);          /* عدّ الذكر السابق بيتحفظ قبل الانتقال */
    m.idx = i;
    A.save();
    A.render();
  };

  App.msbAdd = function () {
    var nm = window.prompt('اكتب الذكر الجديد');
    if (!nm) return;
    nm = String(nm).trim();
    if (!nm) return;
    var m = st(), cur = dhikrId();
    if (m.custom.indexOf(nm) < 0) m.custom.push(nm);
    closeSession(m, cur);
    m.idx = PRESETS.length + m.custom.indexOf(nm);
    A.save();
    A.render();
  };

  App.msbPickSheet = function () {
    var el = document.getElementById('msbChipsAnchor');
    var chips = document.querySelector('#s-tasbih .msb-chips');
    if (chips) { chips.scrollIntoView({ block: 'center' }); chips.classList.add('flash'); setTimeout(function () { chips.classList.remove('flash'); }, 900); }
  };

  App.msbGoal = function (g) {
    var m = st();
    m.goals[dhikrId()] = g;
    A.save();
    A.render();
  };

  App.msbVibe = function () {
    var m = st();
    m.vibe = !m.vibe;
    S().settings.vibrate = m.vibe;   /* نفس المفتاح في الإعدادات — مفيش مفتاحين متضاربين */
    A.save(); A.render();
    if (m.vibe) buzz(20);
  };
  App.msbSound = function () { var m = st(); m.sound = !m.sound; A.save(); if (m.sound) click(); A.render(); };

  /* الجلسة بتتقفل في السجل لما يسيب الشاشة، والعدّ نفسه محفوظ أصلاً */
  var lastScreen = null;
  setInterval(function () {
    var on = document.querySelector('.screen.on');
    var id = on ? on.id : '';
    if (lastScreen === 's-tasbih' && id !== 's-tasbih') {
      try { var m = st(); closeSession(m, dhikrId()); A.save(); } catch (e) {}
    }
    lastScreen = id;
  }, 800);
})();

;
/* ==== p17-daily.js ==== */
/* Khaled Yousry — «المطلوب النهارده» + متابعة الورد والختمة في المصحف
   كارت واحد تحت كارت الصلاة: اللي فاضل من أذكار الفترة الحالية، واللي فاضل من ورد اليوم.
   البند بيتشال أول ما يخلص. ومفيش أي عدّاد جديد: كل الأرقام من مخزن موجود أصلًا. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var CATNAME = { morning: 'الصباح', evening: 'المساء', night: 'النوم', after: 'بعد الصلاة' };
  var PAGES = 604;

  /* الفترة الحالية زي ما التطبيق بيحسبها، وأذكار النوم كمان بعد الثامنة مساءً */
  function catNow() { return new Date().getHours() >= 16 ? 'evening' : 'morning'; }
  /* أذكار النوم بتحين بعد دخول وقت العشاء، وبتفضل لحد الفجر */
  function nightDue() {
    var pi = A.prayerInfo(), now = new Date(), isha = null, fajr = null;
    for (var i = 0; i < pi.list.length; i++) {
      if (pi.list[i].k === 'isha') isha = pi.list[i];
      if (pi.list[i].k === 'fajr') fajr = pi.list[i];
    }
    if (!isha || !fajr) return new Date().getHours() >= 20;
    return now >= isha.at || now < fajr.at;
  }
  function dueCats() {
    var out = [catNow()];
    if (nightDue() && out.indexOf('night') < 0) out.push('night');
    return out;
  }

  function adhCount(c) {
    var s = S(), d = A.today();
    var rec = (s.adhkar && s.adhkar[d] && s.adhkar[d][c]) || { done: [] };
    var total = ((window.ADHKAR || {})[c] || []).length;
    return { done: (rec.done || []).length, total: total };
  }
  function pageWord(n) { return n === 1 ? 'صفحة' : (n === 2 ? 'صفحتين' : 'صفحات'); }

  /* ---------- كارت الرئيسية ---------- */
  App.dailyCard = function () {
    var cats = dueCats();
    var w = S().wird || { pages: 0, target: 5 };
    var days = (w.days && w.days[A.today()]) || 0;
    var pages = Math.max(w.pages || 0, days);
    var left = Math.max(0, (w.target || 0) - pages);
    var need = 0, have = 0, rows = '';

    for (var ci = 0; ci < cats.length; ci++) {
      var c = cats[ci], ad = adhCount(c);
      if (!ad.total) continue;
      var adLeft = Math.max(0, ad.total - ad.done);
      need++;
      if (!adLeft) { have++; continue; }
      rows += '<button class="dc-row" data-act="dailyAdh" data-arg="[&quot;' + c + '&quot;]">' +
        '<span class="dc-ic">' + A.IC.icAdhkar + '</span>' +
        '<span class="dc-t"><b>أذكار ' + CATNAME[c] + '</b>' +
        '<span class="dc-s">باقي ' + A.arNum(adLeft) + ' من ' + A.arNum(ad.total) + '</span></span>' +
        '<span class="dc-go">‹</span></button>';
    }
    need++;
    if (!left) have++;
    else rows += '<button class="dc-row" data-act="go" data-arg="[&quot;quran&quot;]">' +
      '<span class="dc-ic">' + A.IC.icWird + '</span>' +
      '<span class="dc-t"><b>ورد القرآن</b>' +
      '<span class="dc-s">' + (left === 1 ? 'فاضلة صفحة واحدة من ' + A.arNum(w.target)
        : 'فاضل ' + (left === 2 ? 'صفحتين' : A.arNum(left) + ' صفحات') + ' من ' + A.arNum(w.target)) + '</span></span>' +
      '<span class="dc-go">‹</span></button>';

    if (!rows) {
      return '<div class="card dc-card dc-done">' +
        '<span class="dc-check">' + A.IC.check + '</span>' +
        '<div class="dc-t"><b>أتممت أذكار اليوم وورد اليوم</b>' +
        '<span class="dc-s">تقبّل الله منك</span></div></div>';
    }
    return '<div class="card dc-card">' +
      '<div class="card-h"><h3>المطلوب النهارده</h3>' +
      '<span class="pill p-mid">' + A.arNum(have) + ' من ' + A.arNum(need) + '</span></div>' +
      rows + '</div>';
  };

  App.dailyAdh = function (c) {
    if (App.adhkarCat) App.adhkarCat(c || catNow());
    App.go('adhkar');
  };

  /* ---------- الورد والختمة جوّه المصحف ---------- */
  App.contCard = function () {
    var s = S(), w = s.wird || {}, k = (s.mushaf && s.mushaf.khatma) || {};
    var kp = Math.min(PAGES, (k.pages || 0) + 1);
    var wl = w.pos ? 'صفحة ' + A.arNum(w.pos) : 'لسه مش متحدد';
    return '<div class="card" style="background:var(--teal-tint)">' +
      '<div class="card-h" style="margin-bottom:9px"><h3 style="font-size:15px">متابعة</h3>' +
      '<span class="pill p-low">ورد وختمة</span></div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-teal" style="flex:1;padding:10px 6px;font-size:13px;line-height:1.5" data-act="contWird" data-arg="[]">كمّل الورد' +
          '<br><span style="font-size:11.5px;font-weight:600;opacity:.9">' + wl + '</span></button>' +
        '<button class="btn-line" style="flex:1;padding:10px 6px;font-size:13px;line-height:1.5" data-act="contKhatma" data-arg="[]">كمّل الختمة' +
          '<br><span style="font-size:11.5px;font-weight:600;opacity:.75">صفحة ' + A.arNum(kp) + '</span></button>' +
      '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:8px;padding:8px;font-size:12.5px" data-act="wirdFix" data-arg="[]">تصحيح عدّ الورد</button>' +
      '</div>';
  };

  App.contWird = function () {
    var w = S().wird || (S().wird = {});
    var p = w.pos || 0;
    if (!p) { w.pos = 1; A.save(); p = 1; }
    App.openPage(p);
  };

  App.contKhatma = function () {
    var k = (S().mushaf && S().mushaf.khatma) || { pages: 0 };
    App.openPage(Math.min(PAGES, (k.pages || 0) + 1));
  };

  /* العدّ من القراءة: بيتزوّد واحد لما تفتح الصفحة اللي بعد موضع الورد بالظبط.
     القفز لصفحة بعيدة مبيتحسبش، عشان مايتحسبش لك ٥٠ صفحة بضغطة. */
  App.wirdOnPage = function (n) {
    var s = S(), w = s.wird;
    if (!w || w.auto === false) return;
    if (!w.pos) { w.pos = n; A.save(); return; }
    if (n !== w.pos + 1) return;
    var t = A.today();
    if (!w.days || typeof w.days !== 'object') w.days = {};
    var cur = w.days[t] || 0;
    w.days[t] = cur + 1;
    w.pages = w.days[t];
    w.date = t;
    w.pos = n;
    A.save();
  };

  /* ---------- تصحيح عدّ الورد ---------- */
  App.wirdFix = function () {
    var s = S(), w = s.wird || (s.wird = {}), t = A.today();
    var d = (w.days && w.days[t]) || 0;
    A.openSheet('<h3>تصحيح عدّ الورد</h3>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:6px">' +
      'العدّ بيتزوّد لوحده لما تفتح الصفحة اللي بعد موضع الورد. لو عدّيت أسرع من قراءتك، صحّح من هنا.</div>' +
      '<div class="srow"><span>ورد اليوم</span><b>' + A.arNum(d) + ' ' + pageWord(d) + '</b></div>' +
      '<div class="srow"><span>موضع الورد</span><b>' + (w.pos ? 'صفحة ' + A.arNum(w.pos) : 'لسه مش متحدد') + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
        '<button class="btn-line" style="flex:1" data-act="wirdFixStep" data-arg="[-1]">− صفحة</button>' +
        '<button class="btn-line" style="flex:1" data-act="wirdFixStep" data-arg="[1]">+ صفحة</button>' +
      '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="wirdFixZero" data-arg="[]">تصفير ورد اليوم</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="wirdAuto" data-arg="[]">' +
        (w.auto === false ? 'تشغيل العدّ من القراءة' : 'إيقاف العدّ من القراءة') + '</button>' +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">تم</button>');
  };

  App.wirdFixStep = function (n) {
    var s = S(), w = s.wird, t = A.today();
    if (!w.days) w.days = {};
    var cur = w.days[t] || 0;
    w.days[t] = Math.max(0, cur + n);
    w.pages = w.days[t];
    w.date = t;
    A.save();
    App.wirdFix();
    A.render();
  };

  App.wirdFixZero = function () {
    var s = S(), w = s.wird, t = A.today();
    if (!w.days) w.days = {};
    w.days[t] = 0;
    w.pages = 0;
    w.date = t;
    A.save();
    App.wirdFix();
    A.render();
    A.toast('تصفّر ورد اليوم');
  };

  App.wirdAuto = function () {
    var w = S().wird;
    w.auto = (w.auto === false);
    A.save();
    App.wirdFix();
    A.render();
  };
})();

;
/* ==== p18-fast.js ==== */
/* Khaled Yousry — الصيام والقضاء
   سجل يوم، أيام قضاء، وأيام الصيام القادمة. التواريخ الهجرية محسوبة بالتقويم
   الموجود في التطبيق (أم القرى من الجهاز عند توفره)، ومش بتُقدَّم كتأكيد رؤية هلال. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  function st() {
    var s = S();
    if (!s.fast || typeof s.fast !== 'object') s.fast = {};
    var f = s.fast;
    if (!f.log || typeof f.log !== 'object') f.log = {};
    if (typeof f.qada !== 'number') f.qada = 0;
    return f;
  }
  function dayOf(k) { return st().log[k] || ''; }

  /* أربع حالات: فاضي ← صمت تطوّعًا ← صمت قضاءً ← أفطرت ← فاضي.
     اللي بيتسجّل قضاءً بينقص من عدّاد القضاء، ولو رجعت عنه يرجع تاني. */
  var ORDER = ['', 'fasted', 'qada', 'broke'];
  /* العدّاد بيتسجّل زي ما هو، والأيام اللي بتتسجّل قضاءً بتتخصم وقت العرض.
     كده مفيش يوم وهمي بيزيد لو رجعت عن يوم قضاءً والعدّاد كان صفر. */
  function qadaLogged(f) {
    var n = 0;
    for (var k in f.log) if (f.log[k] === 'qada') n++;
    return n;
  }
  function qadaLeft(f) { return Math.max(0, (f.qada || 0) - qadaLogged(f)); }
  function setLog(f, k, to) {
    var from = f.log[k] || '';
    if (from === to) return;
    if (to) f.log[k] = to; else delete f.log[k];
  }
  App.fastCycle = function (k) {
    var f = st(), cur = f.log[k] || '';
    var i = ORDER.indexOf(cur);
    setLog(f, k, ORDER[(i + 1) % ORDER.length]);
    A.save(); A.render();
  };
  App.fastSet = function (k, v) {
    var f = st();
    setLog(f, k, (f.log[k] === v) ? '' : v);
    A.save(); A.render();
  };
  App.fastQada = function (n) {
    var f = st();
    f.qada = Math.max(0, (f.qada || 0) + n);
    A.save(); A.render();
  };

  /* الأيام القادمة: من اليوم وأسبوعه ومن الهجري، من غير ما نثبت يوم بعينه */
  function upcoming() {
    var out = [], now = new Date();
    for (var i = 0; i < 75 && out.length < 6; i++) {
      var dt = A.addDays(now, i), h = A.hijri(dt);
      if (h.m === 9) continue;                 /* رمضان: الفريضة مش تطوّع */
      var tags = [], wd = dt.getDay();
      if (wd === 1) tags.push('الاثنين');
      if (wd === 4) tags.push('الخميس');
      if (h.d >= 13 && h.d <= 15) tags.push('الأيام البيض');
      if (h.m === 12 && h.d === 9) tags.push('يوم عرفة');
      if (h.m === 1 && h.d === 10) tags.push('عاشوراء');
      if (h.m === 10 && h.d >= 2 && h.d <= 7) tags.push('ست من شوال');
      if (!tags.length) continue;
      out.push({ dt: dt, h: h, tags: tags });
    }
    return out;
  }

  App.screens.fast = function () {
    var f = st(), t = A.today(), td = f.log[t] || '', qLeft = qadaLeft(f);
    var up = upcoming();

    var week = '';
    for (var i = 0; i < 7; i++) {
      var dt = A.addDays(new Date(), -i), k = A.ymd(dt), v = f.log[k] || '';
      var lbl = v === 'fasted' ? 'تطوّع' : (v === 'qada' ? 'قضاء' : (v === 'broke' ? 'أفطرت' : 'سجّل'));
      var cls = (v === 'fasted' || v === 'qada') ? 'btn-teal' : 'btn-line';
      week += '<div class="srow"><span>' + (i === 0 ? 'اليوم' : A.dateLabel(dt)) +
        ' <span class="muted" style="font-size:11.5px">' + A.hijriLabel(dt) + '</span></span>' +
        '<button class="' + cls + ' mini" style="min-width:74px" data-act="fastCycle" data-arg="[&quot;' + k + '&quot;]">' + lbl + '</button></div>';
    }

    var upHTML = '';
    for (var j = 0; j < up.length; j++) {
      var u = up[j];
      upHTML += '<div class="srow"><span>' + A.dateLabel(u.dt) +
        '<span class="muted" style="font-size:11.5px;display:block">' + A.hijriLabel(u.dt) + '</span></span>' +
        '<span style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-start">' +
        u.tags.map(function (x) { return '<span class="pill p-low" style="font-size:10.5px">' + x + '</span>'; }).join('') +
        '</span></div>';
    }
    if (!upHTML) upHTML = '<div class="empty">مفيش أيام قريبة.</div>';

    document.getElementById('s-fast').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.hijriLabel(new Date()) + ' · ' + A.dateLabel() + '</div><h1>الصيام والقضاء</h1></div>' +
      '<div class="round-btn">' + A.IC.moon + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>اليوم</h3>' +
        '<span class="pill ' + (td === 'fasted' ? 'p-low' : (td === 'broke' ? 'p-high' : 'p-mid')) + '">' +
        (td === 'fasted' ? 'صائم تطوّعًا' : (td === 'qada' ? 'صائم قضاءً' : (td === 'broke' ? 'مفطر' : 'لم يُسجَّل'))) + '</span></div>' +
        '<div style="display:flex;gap:7px">' +
          '<button class="' + (td === 'fasted' ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:13px" data-act="fastSet" data-arg="[&quot;' + t + '&quot;,&quot;fasted&quot;]"">صمتُ تطوّعًا</button>' +
          '<button class="' + (td === 'qada' ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:13px" data-act="fastSet" data-arg="[&quot;' + t + '&quot;,&quot;qada&quot;]"">صمتُ قضاءً</button>' +
          '<button class="' + (td === 'broke' ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:13px" data-act="fastSet" data-arg="[&quot;' + t + '&quot;,&quot;broke&quot;]"">أفطرت</button>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-top:8px">' + A.t('اليوم اللي بتسجّله قضاءً بيتخصم من عدّاد القضاء تحت.') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>آخر ٧ أيام</h3>' +
        '<span class="muted" style="font-size:12px">اضغط لتغيير الحالة</span></div>' + week + '</div>' +
      '<div class="card" style="text-align:center;padding:20px 16px">' +
        '<div style="font-size:12.5px;color:var(--muted);font-weight:700">أيام الصيام المتبقية عليك قضاءً</div>' +
        '<div style="font-size:40px;font-weight:800;color:var(--teal);margin:2px 0">' + A.arNum(qLeft) + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
          '<button class="btn-line" style="flex:1" data-act="fastQada" data-arg="[-1]">− يوم</button>' +
          '<button class="btn-teal" style="flex:1.4" data-act="fastQada" data-arg="[1]">+ يوم</button>' +
        '</div>' +
        '<div class="muted" style="font-size:12px;line-height:1.8;margin-top:11px">' +
        (qadaLogged(f) ? 'اتقضى ' + A.arNum(qadaLogged(f)) + ' من ' + A.arNum(f.qada || 0) + ' يوم مسجّل. ' : '') +
        '' + A.t('القضاء بعدد الأيام لا بالتواريخ، وتقدر تعدّل العدّاد بإيدك من فوق.') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>أيام الصيام القادمة</h3>' +
        '<span class="pill p-mid">' + A.arNum(up.length) + '</span></div>' + upHTML +
        '<div class="hint">التاريخ الهجري من تقويم أم القرى في جهازك عند توفره، وإلا من الحساب الجدولي في التطبيق؛ ' +
        'وقد يختلف يومًا عن رؤية الهلال. الأيام دي للفضل، والتوفيق فيه لله.</div></div>' +
      '<div style="height:14px"></div>';
  };
})();

;
/* ==== p19-salah.js ==== */
/* Khaled Yousry — النوافل وأعمال الجمعة (جوّه شاشة الصلاة)
   النوافل: الضحى والوتر وقيام الليل، بنفس مخزن السنن الموجود (sunnah[التاريخ]).
   الجمعة: قائمة أعمال + عدّاد صلاة على النبي ﷺ + نافذة آخر ساعة من الجمعة،
   والنافذة مكتوب عليها من العصر إلى المغرب عشان تبقى واضحة، ومفيش ادعاء
   بتعيين الساعة. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  function sunRec() {
    var s = S(), d = A.today();
    if (!s.sunnah || typeof s.sunnah !== 'object') s.sunnah = {};
    if (!s.sunnah[d] || typeof s.sunnah[d] !== 'object') s.sunnah[d] = {};
    return s.sunnah[d];
  }

  var NAWAFIL = [
    ['duha', 'الضحى'],
    ['witr', 'الوتر'],
    ['qiyam', 'قيام الليل']
  ];

  App.nawafilCard = function () {
    var r = sunRec();
    var t = A.timesFor(new Date());
    var du = A.duhaWindow(new Date(), t);
    var doneN = 0;
    var rows = NAWAFIL.map(function (x) {
      var on = !!r[x[0]];
      if (on) doneN++;
      var sub = '';
      if (x[0] === 'duha') sub = 'تقديريًا من ' + A.fmtT(du.startH) + ' إلى ' + A.fmtT(du.endH);
      else if (x[0] === 'witr') sub = 'بعد العشاء إلى الفجر';
      else sub = 'بعد العشاء';
      return '<div class="srow"><span style="display:flex;align-items:center;gap:9px;min-width:0">' +
        '<button class="cb small' + (on ? ' on' : '') + '" data-act="sunnahToggle" data-arg="[&quot;' + x[0] + '&quot;]">' + A.IC.check + '</button>' +
        '<span style="flex:none">' + x[1] + '</span>' +
        '<span class="muted" style="font-size:11px">' + sub + '</span></span></div>';
    }).join('');
    return '<div class="card"><div class="card-h"><h3>النوافل</h3>' +
      '<span class="pill p-low">' + A.arNum(doneN) + ' من ' + A.arNum(NAWAFIL.length) + '</span></div>' +
      rows +
      '<div class="hint">وقت الضحى تقديري من حساب التطبيق نفسه: شروق الشمس + ١٥ دقيقة، وينتهي قبل الظهر بـ١٠ دقائق. ' +
      'ده تقدير للتنظيم، وليس حدًّا شرعيًّا ثابتًا.</div></div>';
  };

  /* ---------- الجمعة ---------- */
  var FRI = [
    ['ghusl', 'الغُسل'],
    ['siwak', 'السواك'],
    ['teeb', 'التطيّب'],
    ['libs', 'أحسن الثياب'],
    ['early', 'التبكير إلى المسجد'],
    ['kahf', 'قراءة سورة الكهف'],
    ['salawat', 'الإكثار من الصلاة على النبي'],
    ['dua', 'الدعاء']
  ];

  function friSt() {
    var s = S(), d = A.today();
    if (!s.friday || typeof s.friday !== 'object') s.friday = { date: '', acts: [], salawat: 0 };
    var f = s.friday;
    if (f.date !== d) { f.date = d; f.acts = []; f.salawat = 0; }
    if (!Array.isArray(f.acts)) f.acts = [];
    if (typeof f.salawat !== 'number') f.salawat = 0;
    return f;
  }

  App.friAct = function (k) {
    var f = friSt(), i = f.acts.indexOf(k);
    if (i < 0) f.acts.push(k); else f.acts.splice(i, 1);
    A.save(); A.render();
  };

  App.friSalawat = function () {
    var f = friSt();
    f.salawat++;
    A.save();
    try { App.haptic(10); } catch (e) {}
    A.render();
  };

  /* نافذة آخر ساعة: من العصر إلى المغرب، والوقت اللي فاضل منها */
  function hourWin() {
    var pi = A.prayerInfo(), asr = null, maghrib = null;
    for (var i = 0; i < pi.list.length; i++) {
      if (pi.list[i].k === 'asr') asr = pi.list[i];
      if (pi.list[i].k === 'maghrib') maghrib = pi.list[i];
    }
    if (!asr || !maghrib) return null;
    var now = new Date(), total = maghrib.at - asr.at;
    var el = Math.min(total, Math.max(0, now - asr.at));
    var lastMs = maghrib.at - 3600000;                 /* آخر ساعة قبل المغرب */
    var lastD = new Date(lastMs);
    var lastPct = total > 0 ? Math.max(0, (lastMs - asr.at) / total) : 0;
    return {
      asr: asr, maghrib: maghrib, total: total, el: el,
      pct: total > 0 ? el / total : 0,
      lastStart: lastD,
      lastH: lastD.getHours() + lastD.getMinutes() / 60,
      lastPct: Math.min(1, lastPct),
      leftMs: Math.max(0, maghrib.at - now),
      inWindow: now >= asr.at && now < maghrib.at
    };
  }

  function leftText(w) {
    var m = Math.ceil(w.leftMs / 60000);
    if (m <= 0) return 'انتهى وقت المغرب';
    var h = Math.floor(m / 60), r = m % 60;
    if (h > 0) return 'متبقٍّ ' + A.arNum(h) + ' ساعة و' + A.arNum(r) + ' دقيقة على المغرب';
    return 'متبقٍّ ' + A.arNum(r) + ' دقيقة على المغرب';
  }

  var tick = null;
  function startTick() {
    if (tick) { clearInterval(tick); tick = null; }
    tick = setInterval(function () {
      var el = document.getElementById('friLeft');
      var bar = document.getElementById('friBar');
      if (!el) { clearInterval(tick); tick = null; return; }
      var w = hourWin();
      if (!w) return;
      el.textContent = leftText(w);
      if (bar) bar.style.width = (w.pct * 100).toFixed(1) + '%';
    }, 30000);
  }

  App.fridayCard = function () {
    var isFri = new Date().getDay() === 5;
    if (!isFri) return '';
    var f = friSt(), w = hourWin();
    var acts = FRI.map(function (x) {
      var on = f.acts.indexOf(x[0]) >= 0;
      return '<div class="srow"><span style="display:flex;align-items:center;gap:9px">' +
        '<button class="cb small' + (on ? ' on' : '') + '" data-act="friAct" data-arg="[&quot;' + x[0] + '&quot;]">' + A.IC.check + '</button>' +
        x[1] + '</span></div>';
    }).join('');
    var win = '';
    if (w) {
      win = '<div class="srow"><span>من العصر إلى المغرب</span><b style="color:var(--teal)">' +
        A.fmtT(w.asr.h) + ' — ' + A.fmtT(w.maghrib.h) + '</b></div>' +
        '<div class="bar" style="margin-top:2px"><i id="friBar" style="width:' + (w.pct * 100).toFixed(1) + '%"></i></div>' +
        '<div class="muted" id="friLeft" style="font-size:12px;font-weight:700;margin-top:7px">' + leftText(w) + '</div>' +
        '<div class="srow" style="margin-top:4px"><span>آخر ساعة من النهار <span class="muted" style="font-size:11px">جوه النافذة</span></span>' +
        '<b style="color:var(--gold-d)">' + A.fmtT(w.lastH) + ' — ' + A.fmtT(w.maghrib.h) + '</b></div>';
    }
    setTimeout(startTick, 0);
    return '<div class="card"><div class="card-h"><h3>الجمعة</h3>' +
      '<span class="pill p-low">' + A.arNum(f.acts.length) + ' من ' + A.arNum(FRI.length) + '</span></div>' +
      acts +
      '<div class="hint">الحديث: «فَالْتَمِسُوهَا آخِرَ سَاعَةٍ بَعْدَ الْعَصْرِ» — رواه أبو داود (١٠٤٨) والنسائي (١٣٨٩) ' +
      'عن جابر رضي الله عنه، ورجّح ابن القيم أن كونها بعد العصر أرجح القولين. ' +
      'المؤقّت فوق بيغطي من العصر إلى المغرب، وآخر ساعة منه معلّمة لوحدها؛ والخلاف في تعيين الساعة معروف، ' +
      'فادعُ في يوم الجمعة كله.</div>' +
      '<div class="card-h" style="margin-top:12px"><h3 style="font-size:14.5px">الصلاة على النبي</h3>' +
      '<span class="pill p-mid">' + A.arNum(f.salawat) + '</span></div>' +
      '<div class="muted" style="font-size:12px;line-height:1.7">عدّاد للتذكير، مش عدّاد حسنات.</div>' +
      '<button class="btn-teal" style="width:100%;margin-top:9px" data-act="friSalawat" data-arg="[]">صلِّ على النبي</button>' +
      win + '</div>';
  };
})();

;
/* ==== p20-duas.js ==== */
/* Khaled Yousry — «أدعيتي»: أدعية المستخدم بالنص، بدون صوت
   الأدعية المشهورة بصوت القرّاء موجودة في المصحف ومش بتتلمس.
   دي قائمة خاصة بيك: تكتب دعاءك، وتفتحه، وتعدّله، وتمسحه. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };

  function list() {
    var s = S();
    if (!Array.isArray(s.duas)) s.duas = [];
    return s.duas;
  }

  App.screens.duas = function () {
    var d = list(), body = '';
    for (var i = d.length - 1; i >= 0; i--) {
      var x = d[i];
      body += '<div class="card" style="padding:14px 16px;cursor:pointer" data-act="duaOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
        '<div class="card-h" style="margin-bottom:3px"><h3 style="font-size:15.5px">' + A.esc(x.t) + '</h3>' +
        '<span class="pill p-low">' + (x.date || '') + '</span></div>' +
        '<div class="muted" style="font-size:13px;line-height:1.8">' +
        A.esc(String(x.body || '').slice(0, 90)) + (String(x.body || '').length > 90 ? '…' : '') + '</div></div>';
    }
    if (!body) body = App.ui.card(App.ui.empty('مفيش أدعية محفوظة بعد.', 'اضغط «دعاء جديد» واكتب دعاءك.', 'دعاء جديد', 'App.duaNew()'));

    document.getElementById('s-duas').innerHTML =
      '<div class="hdr"><div><div class="sub">' + A.arNum(d.length) + ' دعاء محفوظ</div><h1>أدعيتي</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>' +
      '<button class="btn-teal" style="width:100%;margin-bottom:12px" data-act="duaNew" data-arg="[]">دعاء جديد</button>' +
      body + '<div style="height:14px"></div>';
  };

  App.duaNew = function () {
    A.openSheet('<h3>دعاء جديد</h3>' +
      '<input type="text" id="dqt" placeholder="عنوان الدعاء…">' +
      '<textarea id="dqb" rows="6" placeholder="اكتب الدعاء…" style="width:100%;margin-top:10px;font-family:inherit;font-size:14px;line-height:1.9;border:1px solid var(--line);border-radius:14px;padding:11px;background:var(--field);color:var(--ink)"></textarea>' +
      '<button class="go" style="margin-top:10px" data-act="duaSave" data-arg="[]">حفظ</button>');
  };

  App.duaSave = function () {
    var t = (document.getElementById('dqt').value || '').trim();
    var b = (document.getElementById('dqb').value || '').trim();
    if (!t) { A.toast('اكتب عنوان للدعاء'); return; }
    if (!b) { A.toast('اكتب نص الدعاء'); return; }
    list().push({ id: A.id(), t: t, body: b, date: A.dateLabel() });
    A.save(); A.closeSheet(); A.render(); A.toast('اتحفظ الدعاء');
  };

  App.duaOpen = function (i) {
    var x = list()[i]; if (!x) return;
    A.openSheet('<h3>' + A.esc(x.t) + '</h3>' +
      '<div style="font-size:15px;line-height:2;white-space:pre-wrap;margin:6px 0 12px">' + A.esc(x.body) + '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-line" style="flex:1" data-act="duaEdit" data-arg="' + App._.esc(JSON.stringify([i])) + '">تعديل</button>' +
        '<button class="btn-line" style="flex:1" data-act="duaDelete" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button>' +
      '</div>' +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">تم</button>');
  };

  App.duaEdit = function (i) {
    var x = list()[i]; if (!x) return;
    A.openSheet('<h3>تعديل الدعاء</h3>' +
      '<input type="text" id="dqt" value="' + A.esc(x.t) + '">' +
      '<textarea id="dqb" rows="6" style="width:100%;margin-top:10px;font-family:inherit;font-size:14px;line-height:1.9;border:1px solid var(--line);border-radius:14px;padding:11px;background:var(--field);color:var(--ink)">' + A.esc(x.body) + '</textarea>' +
      '<button class="go" style="margin-top:10px" data-act="duaUpdate" data-arg="' + App._.esc(JSON.stringify([i])) + '">حفظ التعديل</button>');
  };

  App.duaUpdate = function (i) {
    var x = list()[i]; if (!x) return;
    var t = (document.getElementById('dqt').value || '').trim();
    var b = (document.getElementById('dqb').value || '').trim();
    if (!t || !b) { A.toast('العنوان والنص مطلوبين'); return; }
    x.t = t; x.body = b;
    A.save(); A.closeSheet(); A.render(); A.toast('اتعدّل');
  };

  App.duaDelete = function (i) {
    var x = list()[i]; if (!x) return;
    A.openSheet('<h3>حذف الدعاء</h3>' +
      '<div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">«' + A.esc(x.t) + '» هيتشال من القائمة.</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-line" style="flex:1" data-act="closeSheet" data-arg="[]">إلغاء</button>' +
        '<button class="btn-teal" style="flex:1" data-act="duaDeleteNow" data-arg="' + App._.esc(JSON.stringify([i])) + '">حذف</button>' +
      '</div>');
  };

  App.duaDeleteNow = function (i) {
    list().splice(i, 1);
    A.save(); A.closeSheet(); A.render(); A.toast('اتحذف');
  };

  /* كارت المدخل في شاشة الأذكار */
  App.duasCard = function () {
    var n = list().length;
    return '<div class="card" style="cursor:pointer" data-act="go" data-arg="[&quot;duas&quot;]">' +
      '<div class="msb-card"><div class="msb-card-ic">' + A.IC.icAdhkar + '</div>' +
      '<div class="msb-card-t"><b>أدعيتي</b><span>' +
      (n ? A.arNum(n) + ' دعاء محفوظ' : 'احفظ أدعيتك الخاصة هنا') + '</span></div>' +
      '<span class="mchev" style="color:var(--muted)">‹</span></div></div>';
  };

  var base = App.screens.adhkar;
  App.screens.adhkar = function () {
    base.apply(this, arguments);
    var el = document.getElementById('s-adhkar');
    if (el && App.duasCard) el.insertAdjacentHTML('beforeend', App.duasCard() + '<div style="height:14px"></div>');
  };
})();

;
/* ==== p21-hadith.js ==== */
/* Khaled Yousry — «حديث اليوم» في الرئيسية، بنفس فكرة «آية اليوم»
   النصوص والأرقام بتوصل من ملف بيانات محقّق (data/hadith.js)، ومفيش أي نص
   أو شرح من عندنا. لو الملف فاضي، الكارت مش بيظهر خالص. */
(function () {
  'use strict';
  var A = App._;

  function list() {
    var L = window.HADITHS;
    return Array.isArray(L) ? L : [];
  }
  /* رقم اليوم المحلي: ثابت طول اليوم، وبيزيد واحد بعد منتصف الليل المحلي */
  function dayNumber(d) {
    d = d || new Date();
    var mid = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((mid - new Date(1970, 0, 1)) / 86400000);
  }
  function idxFor(L, d) {
    if (!L.length) return -1;
    var k = dayNumber(d) % L.length;
    return k < 0 ? k + L.length : k;
  }
  /* المرجع كامل: المجموعة + الرقم + لاحقة الرواية لو موجودة (٤٤a) */
  function refOf(h) {
    var n = (h.n === 0 || h.n) ? A.arNum(String(h.n)) : '';
    var s = h.s ? String(h.s) : '';
    var coll = h.c ? A.t(h.c) : '';   /* اسم المجموعة بيترجم من ملف i18n-hadith-meta */
    return coll + (n ? ' · ' + n + s : s ? ' · ' + s : '');
  }

  App.hadithToday = function (d) {
    var L = list(), i = idxFor(L, d);
    return i < 0 ? null : L[i];
  };

  App.hadithCard = function () {
    var h = App.hadithToday();
    if (!h || !h.t) return '';
    return '<div class="card">' +
      '<div class="card-h" style="margin-bottom:6px"><h3 style="font-size:15px">حديث اليوم</h3>' +
      '<span style="display:flex;align-items:center;gap:8px"><span class="pill p-tag">' + A.esc(refOf(h)) + '</span>' +
      '<button class="mini-ic" aria-label="' + A.esc(A.t('مشاركة كصورة')) + '" data-act="shareAyahCard" data-arg="' + A.esc(JSON.stringify([h.t, refOf(h)])) + '">' + A.IC.share + '</button></span></div>' +
      '<div class="daily-hadith-text" lang="ar">' + A.esc(h.t) + '</div>' +
      (h.b ? '<div class="muted" style="font-size:11.5px;text-align:center;margin-top:8px">' + A.esc(h.b) + '</div>' : '') +
      '</div>';
  };
})();

;
/* ==== p22-seerah.js ==== */
/* Khaled Yousry — شاشة «السيرة النبوية»: قائمة فصول + قراءة الفصل.
   المحتوى كله من data/seerah.js (مواد محقّقة)، ومفيش نص من عندنا:
   الفقرات والآيات والمراجع بتتعرض زي ما هي، والآية الجزئية بتظهر بملاحظتها. */
(function () {
  'use strict';
  var A = App._;

  function list() {
    var L = window.SEERAH;
    return Array.isArray(L) ? L : [];
  }
  /* المدى الزمني بيتعرض بكلمة «إلى» بدل الشرطة، لأن الشرطة بين رقمين
     بتتقلب في اتجاه العربية فتطلع «٦هـ-٥» بدل «٥–٦هـ» */
  function dash(t) {
    return String(t || '').replace(/\s*[–—-]\s*/g, ' إلى ');
  }
  function periodOf(c) {
    if (!c.from && !c.to) return c.plabel || '';
    if (!c.to || c.to === c.from) return dash(c.from || c.plabel || '');
    return 'من ' + dash(c.from) + ' إلى ' + dash(c.to);
  }

  App.screens.seerah = function () {
    var L = list(), body = '';
    for (var i = 0; i < L.length; i++) {
      var c = L[i], vn = (c.v || []).length;
      body += '<div class="card" style="padding:14px 16px;cursor:pointer" data-act="seerahOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
        '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15.5px">' + A.esc(c.t || '') + '</h3>' +
        (vn ? '<span class="pill p-tag">' + A.arNum(vn) + ' آية</span>' : '') + '</div>' +
        '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-bottom:5px">' +
          A.esc(dash(c.era)) + '</div>' +
        (c.sum ? '<div class="muted" style="font-size:13px;line-height:1.85">' +
          A.esc(String(c.sum).slice(0, 120)) + (String(c.sum).length > 120 ? '…' : '') + '</div>' : '') +
        '</div>';
    }
    if (!body) {
      body = '<div class="card"><div class="empty">مفيش فصول متاحة لسه.<br>' +
        'المحتوى هيتضاف بعد مراجعة المصادر.</div></div>';
    }

    document.getElementById('s-seerah').innerHTML =
      '<div class="hdr"><div><div class="sub">' +
        (L.length ? A.arNum(L.length) + ' فصل' : 'قسم جديد') + '</div><h1>السيرة النبوية</h1></div>' +
      '<div class="round-btn">' + (A.IC.icSeerah || '') + '</div></div>' +
      body + '<div style="height:14px"></div>';
  };

  App.seerahOpen = function (i) {
    var c = list()[i];
    if (!c) return;
    var head = '<div class="card-h" style="margin-bottom:6px"><h3>' + A.esc(c.t || '') + '</h3>' +
      (c.v && c.v.length ? '<span class="pill p-tag">' + A.arNum(c.v.length) + ' آية</span>' : '') + '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-bottom:10px">' +
        A.esc(dash(c.era)) + ((!c.era && periodOf(c)) ? '<br>الفترة: ' + A.esc(periodOf(c)) : '') + '</div>';

    var paras = (c.p || []).map(function (p) {
      return '<p style="font-size:14.5px;line-height:2;margin:0 0 10px">' + A.esc(String(p)) + '</p>';
    }).join('');


    /* الآيات: النص العثماني كما وصلنا بالحرف، والجزئية بملاحظتها */
    var verses = (c.v || []).map(function (v) {
      return '<div style="background:var(--field);border-radius:16px;padding:12px 14px;margin:0 0 10px">' +
        '<div style="font-size:16px;line-height:2.1;text-align:center" lang="ar">' + A.esc(String(v.text || '')) + '</div>' +
        '<div class="muted" style="font-size:11px;text-align:center;margin-top:6px">' + A.esc(String(v.ref || '')) + '</div>' +
        (v.partial && v.note ? '<div class="muted" style="font-size:10.5px;text-align:center;margin-top:3px;font-style:italic">' +
          A.esc(String(v.note)) + '</div>' : '') +
        '</div>';
    }).join('');

    var srcs = (c.r || []).length
      ? '<div class="muted" style="font-size:11px;line-height:1.9;margin-top:12px;border-top:1px solid var(--line);padding-top:9px">' +
        'المصادر: ' + (function () {
          var seen = {}, out = [];
          c.r.forEach(function (r) { var l = String(r.l || ''); if (l && !seen[l]) { seen[l] = 1; out.push(A.esc(l)); } });
          return out.join(' · ');
        })() + '</div>'
      : '';

    A.openSheet(head + paras + verses + srcs +
      '<button class="go" style="margin-top:12px" data-act="closeSheet" data-arg="[]">تم</button>');
  };
})();

;
/* ==== p23-adhan.js ==== */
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

;
/* ==== p24-backup.js ==== */
/* النسخة الاحتياطية بالنص — نفس صيغة التطبيق بالحرف
   ------------------------------------------------------------------
   التطبيق بيصدر نسخة واحدة نصّية = JSON للحالة كلها (نفس اللي بيروح لملف
   النسخة وللمشاركة). هنا بنعمل نفس الحاجة في المتصفح:
   • النص بيتحدّث لوحده كل ما البيانات تتغيّر، وبيتحفظ في المتصفح، فآخر نسخة
     موجودة دايمًا حتى لو قفلت الموقع.
   • «' + A.t("انسخ النسخة") + '» بينسخ النص للحافظة، و«' + A.t('استعادة من نص') + '» بيلزق ويستعيد بعد
     تأكيد، وبيقبل نص التطبيق والعكس لأن الصيغة واحدة.
*/
(function () {
  'use strict';
  var A = App._;
  var KEY = 'atr_backup_text_v1';   /* { at: ms, t: نص النسخة } */
  var pending = '';                 /* النص اللي مستني تأكيد الاستعادة */

  function state() { return A.state(); }

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.t) return null;
      return o;
    } catch (e) { return null; }
  }

  function write(t) {
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), t: t })); return true; }
    catch (e) { return false; }
  }

  /* النص = JSON للحالة كلها، نفس اللي التطبيق بيبعته */
  function snapshot() {
    try { return JSON.stringify(state()); } catch (e) { return ''; }
  }

  function refresh() {
    var t = snapshot();
    if (!t || t.length < 10) return;
    var cur = read();
    if (cur && cur.t === t) return;   /* مفيش تغيير */
    write(t);
    paint();
  }

  /* ---------- العرض ---------- */
  function arDate(ms) {
    try {
      var d = new Date(ms);
      var today = A.today();
      var day = A.ymd(d);
      var hh = d.getHours(), mm = d.getMinutes();
      var clock = A.arNum((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm);
      if (day === today) return 'آخر نسخة النهاردة ' + clock;
      return 'آخر نسخة ' + A.arNum(A.dateLabel ? A.dateLabel(d) : day) + ' · ' + clock;
    } catch (e) { return ''; }
  }

  function sizeText(t) {
    var kb = Math.max(1, Math.round((t || '').length / 1024));
    /* فوق ١٠٢٤ ك.ب بنكتبها ميجا — «١٠٠٠٠ كيلوبايت» مش مقروءة */
    if (kb >= 1024) return A.arNum(Math.round(kb / 1024)) + ' ميجا';
    return A.arNum(kb) + ' كيلوبايت';
  }

  function cardHtml() {
    var b = read();
    if (!b) {
      return '<div class="srow" style="border:0"><span>' + A.t("نسخة احتياطية بالنص") + '</span>' +
        '<b style="font-size:12.5px;color:var(--muted)">جارٍ التحضير…</b></div>';
    }
    return '<div class="srow" style="border:0;padding-bottom:2px"><span>نسخة احتياطية بالنص</span>' +
        '<b style="font-size:12.5px;color:var(--teal);max-width:58%;text-align:left;line-height:1.6">' +
        arDate(b.at) + ' · ' + sizeText(b.t) + '</b></div>' +
      '<div class="hint" style="margin:0 0 8px">نص واحد بيشيل كل بياناتك. انسخه واحفظه في مكان آمن، وارجع ألزقه في أي وقت — ونفس النص بيشتغل في التطبيق والعكس.</div>' +
      '<button class="btn-teal" style="width:100%" data-act="backupCopy" data-arg="[]">انسخ النسخة</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="backupExportFile" data-arg="[]">حفظ كملف JSON</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="backupImportFile" data-arg="[]">استيراد من ملف</button>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="backupRestore" data-arg="[]">استعادة من نص</button>';
  }

  function paint() {
    var host = document.getElementById('bk-card');
    if (!host) return;
    var html = cardHtml();
    if (host.innerHTML !== html) host.innerHTML = html;
  }

  /* ---------- النسخ ---------- */
  App.backupCopy = function () {
    refresh();
    var b = read();
    if (!b) { A.toast('النسخة لسه بتتجهز — جرّب بعد لحظة'); return; }
    var text = b.t;
    function done(ok) {
      A.toast(ok ? 'اتنسخت النسخة — احفظها في مكان آمن' : 'تعذّر النسخ — جرّب تاني');
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
        return;
      }
    } catch (e) {}
    done(fallbackCopy(text));
  };

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ---------- الاستعادة ---------- */
  App.backupRestore = function () {
    pending = '';
    A.openSheet('<h3>استعادة من نص</h3>' +
      '<div class="hint" style="margin:0 0 10px">الصق نص النسخة هنا (نفس النص اللي نسخته من الموقع أو من التطبيق).</div>' +
      '<textarea id="pasteBox" dir="ltr" style="width:100%;height:140px;border:1px solid var(--line);border-radius:14px;' +
      'padding:12px;font-family:inherit;font-size:12px;background:var(--field);color:var(--ink)"></textarea>' +
      '<button class="go" style="margin-top:10px" data-act="backupAskConfirm" data-arg="[]">استرجع</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };

  App.backupAskConfirm = function () {
    var el = document.getElementById('pasteBox');
    var raw = el ? (el.value || '').trim() : '';
    if (!raw) { A.toast('ألصق النص أولًا'); return; }
    var n = null;
    try { n = JSON.parse(raw); } catch (e) { n = null; }
    if (!n || !A.validState(n)) { A.toast('النص ده مش نسخة صالحة — بياناتك كما هي'); return; }
    pending = raw;
    var when = n._savedAt ? '' : '';
    A.openSheet('<h3>تأكيد الاستعادة</h3>' +
      '<div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:6px">' +
      'النسخة دي هتستبدل كل البيانات الحالية: المهام والأهداف والعادات والأذكار والملاحظات والمكتبة والمصروفات والإعدادات.' +
      '</div>' +
      '<div class="hint" style="margin:0 0 12px">مفيش رجوع بعد التأكيد إلا بنسخة تانية.</div>' +
      '<button class="go" style="background:#C4574A" data-act="backupDoRestore" data-arg="[]">تأكيد الاستعادة</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  };

  App.backupDoRestore = function () {
    if (!pending) { A.toast('مفيش نص للاستعادة'); return; }
    keepUndo();
    /* بنمرّر النص على مسار الاستعادة الموجود نفسه (نفس التحقق والحفظ)،
       فمفيش منطق استعادة تاني بيتفرّع عنه */
    var box = document.createElement('textarea');
    box.id = 'pasteBox';
    box.value = pending;
    box.style.position = 'fixed';
    box.style.top = '-1000px';
    document.body.appendChild(box);
    try { App.doRestoreText(); } finally {
      try { document.body.removeChild(box); } catch (e) {}
      pending = '';
    }
    /* بعد الاستعادة النسخة المحفوظة بقت هي نفسها البيانات المستعادة */
    setTimeout(function () { refresh(); paint(); }, 300);
  };


  /* ---------- ملف JSON: تصدير واستيراد ---------- */
  var UNDO_KEY = 'atr_pre_restore_v1';   /* آخر حالة قبل أي استعادة */

  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  App.backupExportFile = function () {
    refresh();
    var b = read();
    var text = b ? b.t : snapshot();
    var n = null;
    try { n = JSON.parse(text); } catch (e) { n = null; }
    if (!n) { A.errToast('storage'); return; }
    var payload = { app: 'atr-athar', kind: 'backup', version: BACKUP_VERSION, schema: (A.schemaVersion ? A.schemaVersion() : 1), savedAt: new Date().toISOString(), data: n };
    try {
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'rafiq-' + stamp() + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 400);
      A.toast('اتحفظ ملف النسخة على جهازك');
    } catch (e) {
      A.errToast('perm');
    }
  };

  /* كل استعادة بتتحفظ قبلها الحالة الحالية، فلو غلط فيها رجوع بضغطة */
  function keepUndo() {
    try { localStorage.setItem(UNDO_KEY, JSON.stringify({ at: Date.now(), t: snapshot() })); } catch (e) {}
  }
  App.backupHasUndo = function () {
    try { return !!localStorage.getItem(UNDO_KEY); } catch (e) { return false; }
  };
  App.backupUndo = function () {
    var raw = '';
    try { raw = localStorage.getItem(UNDO_KEY) || ''; } catch (e) {}
    var o = null;
    try { o = raw ? JSON.parse(raw) : null; } catch (e) { o = null; }
    if (!o || !o.t) { A.toast('مفيش حالة سابقة محفوظة'); return; }
    var n = null;
    try { n = JSON.parse(o.t); } catch (e) { n = null; }
    if (!n || !A.validState(n)) { A.toast('الحالة السابقة مش صالحة'); return; }
    try { A.scrubState(n); } catch (e) {}
    try { A.setState(n); A.save(); } catch (e) {}
    try { localStorage.removeItem(UNDO_KEY); } catch (e) {}
    A.closeSheet();
    A.toast('رجعت للبيانات اللي قبل الاستعادة');
    setTimeout(function () { try { A.render(); } catch (e) {} refresh(); paint(); }, 200);
  };

  function counts(n) {
    function c(k) { return (n && n[k] && n[k].length) || 0; }
    return [
      ['مهمة', c('tasks')], ['هدف', c('goals')], ['عادة', c('habits')],
      ['ملاحظة', c('notes')], ['كتاب', c('books')], ['مصروف', c('expenses')], ['فكرة', c('board')]
    ];
  }

  var BACKUP_VERSION = 1;
  function askImport(obj, rawText) {
    /* قسم الإنجليزية اتشال: أي نسخة احتياطية قديمة فيها المفتاح ده بيتشال
       قبل الاستيراد، فالبيانات المحذوفة ما ترجعش */
    if (obj && typeof obj === 'object' && 'english' in obj) { try { delete obj.english; } catch (e) {} }
    var n = obj && obj.data ? obj.data : obj;
    if (!n || !A.validState(n)) { A.errToast('file'); return; }
    /* تحقق من هوية الملف وإصداره قبل أي استبدال */
    if (obj && obj.app && obj.app !== 'atr-athar') {
      A.errToast('file'); return;
    }
    var v = obj && obj.version ? parseInt(obj.version, 10) : 1;
    if (v > BACKUP_VERSION) {
      A.toast('النسخة دي من إصدار أحدث من الموقع — حدّث الصفحة الأول'); return;
    }
    try { A.scrubState(n); } catch (e) {}
    var rows = counts(n).filter(function (x) { return x[1]; })
      .map(function (x) { return '<span class="pill p-low" style="margin:0 4px 4px 0">' + A.arNum(x[1]) + ' ' + A.t(x[0]) + '</span>'; }).join('');
    pending = JSON.stringify(n);
    A.openSheet('<h3>استيراد نسخة</h3>' +
      '<div class="muted" style="font-size:13.5px;line-height:1.9;margin-bottom:8px">الملف فيه:</div>' +
      '<div style="margin-bottom:10px">' + (rows || '<span class="muted">بيانات أساسية بس</span>') + '</div>' +
      '<div class="hint" style="margin:0 0 12px">الاستيراد بيستبدل البيانات الحالية. هنحفظ نسخة من الحالية قبلها، وتقدر ترجع لها بضغطة.</div>' +
      '<button class="go" style="background:#C4574A" data-act="backupDoRestore" data-arg="[]">استورد واستبدل</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">إلغاء</button>');
  }

  App.backupImportFile = function () {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.style.position = 'fixed';
    inp.style.top = '-1000px';
    document.body.appendChild(inp);
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      try { document.body.removeChild(inp); } catch (e) {}
      if (!f) return;
      /* ملف ضخم بيتقري كله في الذاكرة قبل ما نعرف إنه مش نسخة احتياطية */
      if (f.size > 8 * 1024 * 1024) { A.errToast('file'); return; }
      var r = new FileReader();
      r.onload = function () {
        var obj = null;
        try { obj = JSON.parse(String(r.result || '')); } catch (e) { obj = null; }
        if (!obj) { A.errToast('file'); return; }
        askImport(obj, String(r.result || ''));
      };
      r.onerror = function () { A.errToast('file'); };
      r.readAsText(f);
    });
    inp.click();
  };

  /* الشاشة بتترسم من جديد مع كل تنقّل: نملّي الكارت أول ما تظهر */
  function tick() { refresh(); paint(); }
  /* كل ثانية كان بيعمل JSON.stringify للمقارنة؛ خمس ثواني كفاية */
  setInterval(tick, 5000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  window.addEventListener('pagehide', function () { refresh(); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 400); });
  setTimeout(tick, 600);

  App.backupInfo = function () {
    var b = read();
    return b ? { at: b.at, size: b.t.length } : null;
  };
})();

;
/* ==== p25-qibla.js ==== */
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

;
/* ==== p26-recitation.js ==== */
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

;
/* ==== p27-search.js ==== */
/* Khaled Yousry — بحث شامل من الرئيسية: مهام، ملاحظات، كتب، أذكار، أدعية، سيرة، أحاديث.
   النتيجة واحدة مرتبة بالصلة، والضغط عليها بيفتح مكانها. */
(function () {
  'use strict';
  var A = App._;
  var cache = null;

  /* تطبيع عربي: نشيل التشكيل والتطويل ونوحّد الألف والياء والتاء المربوطة */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .trim();
  }

  function build() {
    var st = A.state(), out = [];
    var T = A.t;
    (st.tasks || []).forEach(function (x) {
      out.push({ type: T('مهمة'), t: x.t || '', body: x.note || '', q: norm(x.t + ' ' + (x.note || '')),
        go: function () { App.go('tasks'); } });
    });
    (st.notes || []).forEach(function (x) {
      out.push({ type: T('ملاحظة'), t: x.t || '', body: x.body || '', q: norm((x.t || '') + ' ' + (x.body || '')),
        go: function () { App.go('notes'); } });
    });
    var jn = st.journal || {};
    Object.keys(jn).forEach(function (k) {
      var e = jn[k] || {}, txt = String(e.text || '').trim();
      if (!txt) return;
      var lbl = k;
      try { lbl = A.dateLabel(new Date(k + 'T12:00:00')); } catch (e2) {}
      out.push({ type: T('يومية'), t: lbl, body: txt, q: norm(k + ' ' + lbl + ' ' + txt),
        go: function () { App.go('journal'); try { App.journalGo(k); } catch (e3) {} } });
    });
    (st.books || []).forEach(function (x) {
      out.push({ type: T('كتاب'), t: x.t || x.title || '', body: x.a || x.author || '', q: norm((x.t || '') + ' ' + (x.a || '')),
        go: function () { App.go('library'); } });
    });
    (window.DUAS || []).forEach(function (x) {
      out.push({ type: T('دعاء'), t: x.t || '', body: x.r || '', q: norm((x.t || '') + ' ' + (x.r || '')),
        go: function () { App.go('duas'); } });
    });
    var adh = window.ADHKAR || {};
    var catName = { morning: T('أذكار الصباح'), evening: T('أذكار المساء'), sleep: T('أذكار النوم'), after: T('أذكار بعد الصلاة') };
    Object.keys(adh).forEach(function (c) {
      (adh[c] || []).forEach(function (it, i) {
        var body = String(it.x || '');
        out.push({ type: catName[c] || T('ذكر'), t: body.slice(0, 90), body: String(it.v || ''), q: norm(body + ' ' + (it.v || '')),
          go: function () { App.go('adhkar'); try { App.adhkarCat(c); App.adhkarOpen(i); } catch (e) {} } });
      });
    });
    (window.SEERAH || []).forEach(function (ch, ci) {
      out.push({ type: T('السيرة'), t: ch.t || '', body: ch.sum || '', q: norm((ch.t || '') + ' ' + (ch.sum || '')),
        go: function () { App.go('seerah'); try { App.seerahOpen(ci); } catch (e) {} } });
      (ch.p || []).forEach(function (p, pi) {
        out.push({ type: T('السيرة'), t: String(p).slice(0, 90), body: ch.t || '', q: norm(p),
          go: function () { App.go('seerah'); try { App.seerahOpen(ci); } catch (e) {} } });
      });
    });
    (window.HADITHS || []).forEach(function (h) {
      out.push({ type: T('حديث'), t: String(h.t || '').slice(0, 90), body: (h.c || '') + (h.n ? ' · ' + h.n : ''),
        q: norm((h.t || '') + ' ' + (h.b || '')),
        go: function () {
          A.openSheet('<h3>' + A.esc(T('حديث اليوم')) + '</h3><div class="dhikr-txt" dir="rtl" style="text-align:right">' + A.esc(h.t) + '</div>' +
            '<div class="muted" style="margin-top:8px">' + A.esc(A.t(h.c || '')) + (h.n ? ' · ' + h.n : '') + '</div>');
        } });
    });
    return out;
  }

  function index() { if (!cache) cache = build(); return cache; }
  App.searchReset = function () { cache = null; };

  function score(item, q) {
    if (!q) return 0;
    var t = norm(item.t), b = norm(item.body), s = 0;
    if (t === q) s = 100;
    else if (t.indexOf(q) === 0) s = 80;
    else if (t.indexOf(q) > -1) s = 60;
    else if (b.indexOf(q) > -1) s = 30;
    else {
      var words = q.split(' ').filter(Boolean), hit = 0;
      for (var i = 0; i < words.length; i++) if (words[i].length > 1 && item.q.indexOf(words[i]) > -1) hit++;
      if (hit === words.length && words.length) s = 10 + hit;
    }
    return s;
  }

  App.searchRun = function (raw) {
    var q = norm(raw), box = document.getElementById('srchRes');
    if (!box) return;
    if (q.length < 2) { box.innerHTML = '<div class="empty">' + A.esc(A.t('اكتب حرفين على الأقل للبحث')) + '</div>'; return; }
    var res = [];
    index().forEach(function (it) { var s = score(it, q); if (s) res.push([s, it]); });
    res.sort(function (a, b) { return b[0] - a[0]; });
    res = res.slice(0, 40);
    if (!res.length) { box.innerHTML = '<div class="empty">' + A.esc(A.t('مفيش نتيجة للبحث ده')) + '</div>'; return; }
    var h = '<div class="muted" style="margin:2px 0 8px">' + A.arNum(res.length) + ' ' + A.esc(A.t('نتيجة')) + '</div>';
    /* الاتجاه: نتيجة عربية تفضل من اليمين، واللاتينية من الشمال */

    App.searchHits = res.map(function (r) { return r[1]; });
    for (var i = 0; i < res.length; i++) {
      var it = res[i][1];
      h += '<div class="task" style="cursor:pointer" data-act="searchGo" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
        '<div class="txt"><span class="pill p-low" style="margin-left:6px">' + A.esc(it.type) + '</span>' +
        '<span style="font-size:13.5px">' + A.esc(String(it.t || '').slice(0, 80)) + '</span>' +
        (it.body ? '<div class="muted" style="font-size:11.5px">' + A.esc(String(it.body).slice(0, 70)) + '</div>' : '') +
        '</div></div>';
    }
    box.innerHTML = h;
  };

  App.searchGo = function (i) {
    var it = (App.searchHits || [])[i];
    if (!it) return;
    A.closeSheet();
    setTimeout(function () { try { it.go(); } catch (e) {} }, 120);
  };

  App.searchOpen = function () {
    cache = null;
    A.openSheet('<div class="srch"><input id="srchQ" type="search" autocomplete="off" placeholder="' +
      A.esc(A.t('ابحث في كل حاجة…')) + '" oninput="App.searchRun(this.value)">' +
      '<div id="srchRes" style="margin-top:10px"><div class="empty">' + A.esc(A.t('اكتب حرفين على الأقل للبحث')) + '</div></div></div>');
    setTimeout(function () { var i = document.getElementById('srchQ'); if (i) i.focus(); }, 80);
  };
})();

;
/* ==== p28-stats.js ==== */
/* Khaled Yousry — شاشة الإحصاءات: انتظام الصلاة، خريطة العادات، الورد والختمة، اتجاه المصروفات.
   كل الأرقام بتتحسب من البيانات المحفوظة على الجهاز نفسه. */
(function () {
  'use strict';
  var A = App._;
  var S = function () { return A.state(); };
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  function lastDays(n) {
    var out = [], d = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
      out.push(A.ymd(x));
    }
    return out;
  }

  function prayerStats() {
    var log = S().prayerLog || {}, days = lastDays(30), done = 0, full = 0, cells = [];
    days.forEach(function (d) {
      var o = log[d] || {}, c = 0;
      FARD.forEach(function (k) { if (o[k]) c++; });
      done += c;
      if (c === 5) full++;
      cells.push({ d: d, c: c });
    });
    return { cells: cells, pct: Math.round(done / (30 * 5) * 100), full: full };
  }

  function habitRows() {
    var days = lastDays(30), out = [];
    (S().habits || []).forEach(function (h) {
      var on = 0, cells = days.map(function (d) {
        var v = (h.days || {})[d];
        if (v) on++;
        return v ? 1 : 0;
      });
      out.push({ t: h.t || '', cells: cells, pct: Math.round(on / 30 * 100) });
    });
    return out;
  }

  function moneyRows() {
    var list = S().expenses || [], now = new Date(), out = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
      var sum = 0;
      list.forEach(function (x) {
        if (String(x.date || '').slice(0, 7) === key) sum += Number(x.amount || 0);
      });
      out.push({ key: key, label: A.t(['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][d.getMonth()]), sum: sum });
    }
    return out;
  }

  function bar(v, max, cls) {
    var w = max > 0 ? Math.round(v / max * 100) : 0;
    return '<div class="st-bar"><i style="width:' + w + '%" class="' + (cls || '') + '"></i></div>';
  }

  App.screens.stats = function () {
    var p = prayerStats(), hb = habitRows(), mn = moneyRows();
    var st = S(), w = st.wird || {}, kh = (st.mushaf && st.mushaf.khatma) || {};
    var maxM = 0; mn.forEach(function (m) { if (m.sum > maxM) maxM = m.sum; });

    var h = '<div class="hdr"><div><div class="sub">' + A.t('آخر ٣٠ يوم') + '</div><h1>' + A.t('الإحصاءات') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.flame + '</div></div>';

    /* انتظام الصلاة */
    h += '<div class="card"><div class="card-h"><h3>' + A.t('انتظام الصلاة') + '</h3>' +
      '<span class="pill p-low">' + A.arNum(p.pct) + '%</span></div>' +
      '<div class="st-strip">' + p.cells.map(function (c) {
        var lvl = c.c === 5 ? 'on5' : c.c >= 3 ? 'on3' : c.c >= 1 ? 'on1' : '';
        return '<i class="' + lvl + '" title="' + c.d + ' · ' + A.arNum(c.c) + '"></i>';
      }).join('') + '</div>' +
      '<div class="muted" style="font-size:12px;margin-top:8px">' + A.t('أيام كملت فيها الخمس صلوات') + ': ' + A.arNum(p.full) + '</div></div>';

    /* العادات */
    h += '<div class="card"><div class="card-h"><h3>' + A.t('خريطة العادات') + '</h3>' +
      '<span class="muted" style="font-size:12px">' + A.t('آخر ٣٠ يوم') + '</span></div>';
    if (!hb.length) {
      h += A.emptyAct('لا توجد عادات بعد.', 'أضف عادة عشان تشوف خريطتها هنا.', 'إضافة عادة', "App.go('habits')");
    } else {
      h += hb.map(function (r) {
        return '<div class="st-hrow"><div class="st-hn">' + A.esc(String(r.t).slice(0, 18)) + '</div>' +
          '<div class="st-strip small">' + r.cells.map(function (v) { return '<i class="' + (v ? 'on3' : '') + '"></i>'; }).join('') + '</div>' +
          '<div class="st-hp">' + A.arNum(r.pct) + '%</div></div>';
      }).join('');
    }
    h += '</div>';

    /* الورد والختمة */
    var target = w.target || 5, pages = (w.date === A.today() ? (w.pages || 0) : 0);
    h += '<div class="card"><div class="card-h"><h3>' + A.t('ورد القرآن والختمة') + '</h3></div>' +
      '<div class="st-lbl"><span>' + A.t('ورد اليوم') + '</span><b>' + A.arNum(pages) + ' / ' + A.arNum(target) + '</b></div>' +
      bar(pages, target, 'teal') +
      '<div class="st-lbl" style="margin-top:10px"><span>' + A.t('سلسلة الأيام') + '</span><b>' + A.arNum(w.streak || 0) + '</b></div>' +
      '<div class="st-lbl" style="margin-top:10px"><span>' + A.t('الختمة') + '</span><b>' + A.arNum(kh.pages || 0) + ' / ' + A.arNum(604) + '</b></div>' +
      bar(kh.pages || 0, 604, 'gold') + '</div>';

    /* المصروفات */
    h += '<div class="card"><div class="card-h"><h3>' + A.t('اتجاه المصروفات') + '</h3>' +
      '<span class="muted" style="font-size:12px">' + A.t('آخر ٦ شهور') + '</span></div>' +
      mn.map(function (m) {
        return '<div class="st-mrow"><div class="st-hn">' + A.esc(m.label) + '</div>' +
          bar(m.sum, maxM, 'gold') + '<div class="st-hp">' + A.arNum(Math.round(m.sum)) + '</div></div>';
      }).join('') + '</div>';

    h += '<div style="height:14px"></div>';
    document.getElementById('s-stats').innerHTML = h;
  };
})();

;
/* ==== p29-share.js ==== */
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
      /* على أندرويد التنزيل بالـblob مش بيعمل حاجة: بنسلم الصورة للجسر يحفظها */
      if (window.Android && window.Android.saveImage) {
        try {
          var okImg = window.Android.saveImage(cur.canvas.toDataURL('image/png'));
          A.toast(okImg === 'ok' ? 'اتحفظت الصورة في الاستوديو' : 'مش قادر أحفظ الصورة');
          return;
        } catch (e) {}
      }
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

;
/* ==== p30-asma.js ==== */
/* Khaled Yousry — أسماء الله الحسنى: ٩٩ اسمًا، والضغط على الاسم يفتح شرحه
   من «شرح أسماء الله الحسنى في ضوء الكتاب والسنة» للقحطاني: نص المؤلف نفسه،
   بالهوامش ورقم الصفحة، وزي التطبيق بالحرف.
   الشرح مش على التحميل الأول: بيتحمّل لما الشاشة تتفتح (data/asma-meanings.js). */
(function () {
  'use strict';
  var A = App._;

  /* المطابقة بالنص العربي مش بالترتيب: شبكة الموقع بترتيب الترمذي،
     وملف الكتاب بترتيب فصوله. بنشيل التشكيل ونوحّد الهمزات والألف
     عشان المقارنة ما تفشلش بسبب رسم الحرف. */
  function norm(s) {
    return String(s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
      .replace(/\s+/g, '').trim();
  }
  /* اسمان في الشبكة مكتوبين في الكتاب برسم مختلف للهمزة/الياء */
  var VAR = { 'الرؤوف': 'الرءوف', 'المتعالي': 'المتعال' };

  var IDX = null;
  function index() {
    if (IDX) return IDX;
    var M = window.ASMA_MEANINGS;
    if (!M || !M.names || !M.names.length) return null;
    IDX = {};
    for (var i = 0; i < M.names.length; i++) IDX[norm(M.names[i].ar)] = M.names[i];
    return IDX;
  }
  function entryFor(name) {
    var ix = index();
    if (!ix) return null;
    var k = norm(name);
    if (ix[k]) return ix[k];
    var v = VAR[name];
    return (v && ix[norm(v)]) || null;
  }
  function byNum(n) {
    var M = window.ASMA_MEANINGS;
    if (!M || !M.names) return null;
    for (var i = 0; i < M.names.length; i++) if (M.names[i].n === n) return M.names[i];
    return null;
  }

  /* تحميل عند الحاجة — ٦٩٨ كيلو مش على أول فتحة للتطبيق */
  var loading = false, failed = false, waiters = [];
  function flush() {
    var w = waiters; waiters = [];
    for (var i = 0; i < w.length; i++) { try { w[i](); } catch (e) {} }
  }
  function ensure(cb) {
    if (window.ASMA_MEANINGS) { if (cb) cb(); return; }
    if (cb) waiters.push(cb);
    if (loading || failed) return;
    loading = true;
    var s = document.createElement('script');
    s.src = 'data/asma-meanings.js';
    s.async = true;
    s.onload = function () { loading = false; flush(); };
    s.onerror = function () { loading = false; failed = true; flush(); };
    document.head.appendChild(s);
  }
  App.asmaRetry = function (i) {
    failed = false; loading = false; IDX = null;
    App.asmaOpen(i);
  };

  function parasHtml(list, rtl) {
    var out = '';
    for (var i = 0; i < list.length; i++) {
      out += '<p style="margin:0 0 12px;font-size:14.5px;line-height:2.05;text-align:' +
        (rtl ? 'justify' : 'left') + '">' + A.esc(list[i]) + '</p>';
    }
    return out;
  }

  function head(it, e) {
    var h = '<h3 style="text-align:center;font-size:26px;margin:6px 0 2px">' + A.esc(it.a) + '</h3>';
    if (e && e.ar_en) {
      h += '<div class="muted" style="text-align:center;font-size:12.5px;margin-bottom:2px">' + A.esc(e.ar_en) + '</div>';
    }
    h += '<div class="muted" dir="' + (A.lang() === 'en' ? 'ltr' : 'rtl') +
      '" style="text-align:center;font-size:12px;margin-bottom:12px">' +
      A.arNum(it.n) + ' / ' + A.arNum(99) + '</div>';
    return h;
  }

  function sheetHtml(it, e, L) {
    var en = (L === 'en');
    var h = head(it, e);
    if (!e) {
      h += '<div class="hint" style="text-align:center">' +
        A.esc(en ? 'The Qahtani book has no separate chapter for this name.'
                 : 'الاسم ده مش له فصل مستقل في شرح القحطاني.') + '</div>';
    } else {
      var paras = (en && e.paras_en && e.paras_en.length) ? e.paras_en : (e.paras || []);
      h += '<div dir="' + (en ? 'ltr' : 'rtl') + '">' + parasHtml(paras, !en) + '</div>';
      var notes = (en && e.notes_en && e.notes_en.length) ? e.notes_en : (e.notes || []);
      if (notes.length) {
        h += '<div style="border-top:1px solid var(--line);margin-top:4px;padding-top:10px">' +
          '<div style="font-size:12px;font-weight:800;margin-bottom:6px">' +
          A.esc(en ? 'Notes' : 'الهوامش') + '</div>';
        for (var i = 0; i < notes.length; i++) {
          h += '<div class="muted" dir="' + (en ? 'ltr' : 'rtl') +
            '" style="font-size:12px;line-height:1.9;margin-bottom:6px;text-align:' +
            (en ? 'left' : 'right') + '">' + A.esc(notes[i]) + '</div>';
        }
        h += '</div>';
      }
      h += '<div class="muted" style="font-size:12px;text-align:center;margin-top:10px">' +
        A.esc(en ? ('al-Qahtani, p. ' + e.page) : (e.src || '')) + '</div>';
      if (e.group && e.group.length > 1) {
        var sibs = [];
        for (var j = 0; j < e.group.length; j++) {
          var n = e.group[j];
          if (n === e.n) continue;
          var x = byNum(n);
          if (!x) continue;
          sibs.push(en ? String(x.ar_en || x.ar).split(' (')[0] : x.ar);
        }
        if (sibs.length) {
          h += '<div class="hint" style="text-align:center;margin-top:8px">' +
            A.esc(en ? ('Explained in one chapter together with: ' + sibs.join(', '))
                     : ('الاسم ده مشروح في فصل واحد مع: ' + sibs.join('، '))) + '</div>';
        }
      }
    }
    h += '<button class="go ghost" style="margin-top:14px" data-act="closeSheet" data-arg="[]">' +
      A.esc(A.t('إغلاق')) + '</button>';
    return h;
  }

  App.asmaOpen = function (i) {
    var it = (window.ASMA || [])[i];
    if (!it) return;
    var L = A.lang();
    if (!window.ASMA_MEANINGS) {
      if (failed) {
        A.openSheet(head(it, null) +
          '<div class="hint" style="text-align:center">' +
          A.esc(L === 'en' ? 'The explanation did not load. Check your connection and try again.'
                           : 'الشرح ما تحمّلش. اتأكد من النت وجرّب تاني.') + '</div>' +
          '<button class="go" style="margin-top:12px" data-act="asmaRetry" data-arg="[' + i + ']">' +
          A.esc(L === 'en' ? 'Try again' : 'جرّب تاني') + '</button>' +
          '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' +
          A.esc(A.t('إغلاق')) + '</button>');
        return;
      }
      A.openSheet(head(it, null) +
        '<div class="hint" style="text-align:center">' +
        A.esc(L === 'en' ? 'Loading the explanation…' : 'بيتحمّل الشرح…') + '</div>');
      ensure(function () { App.asmaOpen(i); });
      return;
    }
    A.openSheet(sheetHtml(it, entryFor(it.a), L));
  };

  App.screens.asma = function () {
    var list = window.ASMA || [];
    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(list.length) + ' ' + A.esc(A.t('اسمًا')) + '</div>' +
      '<h1>' + A.esc(A.t('أسماء الله الحسنى')) + '</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>';
    if (!list.length) {
      h += App.ui.card(App.ui.empty('مفيش أسماء محمّلة.', '', 'الرئيسية', "App.go('home')"));
    } else {
      h += '<div class="asma-grid">';
      for (var i = 0; i < list.length; i++) {
        h += '<button class="asma-cell" data-act="asmaOpen" data-arg="' + App._.esc(JSON.stringify([i])) + '">' +
          '<span class="asma-n">' + A.esc(list[i].a) + '</span>' +
          '<span class="asma-i">' + A.arNum(list[i].n) + '</span></button>';
      }
      h += '</div>';
    }
    h += '<div style="height:14px"></div>';
    document.getElementById('s-asma').innerHTML = h;
    /* نجيب الشرح في الخلفية أول ما الشاشة تفتح، قبل ما حد يدوس على اسم */
    if (list.length) ensure(null);
  };

  /* ---------- تخصيص الرئيسية ---------- */
  /* نفس ترتيب الرئيسية بالظبط: اللي المستخدم رتّبه الأول وبعده الباقي.
     (قبل كده الشيت كان بيعرض الترتيب الافتراضي دايمًا، والسهم كان بيحرّك
     عنصر تاني — فكان شكله إن الأزرار مش شغالة. شكوى خالد ٢٥ ديسمبر.) */
  function orderedDefs() {
    var st = A.state();
    if (!st.home || typeof st.home !== 'object') st.home = { hidden: [], order: [] };
    if (!st.home.hidden) st.home.hidden = [];
    if (!st.home.order) st.home.order = [];
    var defs = App.homeTileDefs ? App.homeTileDefs() : [];
    var byKey = {};
    defs.forEach(function (d) { byKey[d.k] = d; });
    var out = [];
    (st.home.order || []).forEach(function (k) { if (byKey[k]) { out.push(byKey[k]); delete byKey[k]; } });
    defs.forEach(function (d) { if (byKey[d.k]) out.push(d); });
    return out;
  }

  App.homeCustomize = function () {
    var st = A.state();
    if (!st.home) st.home = { hidden: [], order: [] };
    var defs = orderedDefs();
    function row(d, i) {
      var hid = (st.home.hidden || []).indexOf(d.k) >= 0;
      return '<div class="hc-row"><span class="hc-n">' + A.esc(d.label) + '</span>' +
        '<span class="hc-btns">' +
        '<button class="mini-ic" data-act="homeMove" data-arg="' + App._.esc(JSON.stringify([i,-1])) + '" aria-label="' + A.esc(A.t('أعلى')) + '">↑</button>' +
        '<button class="mini-ic" data-act="homeMove" data-arg="' + App._.esc(JSON.stringify([i,1])) + '" aria-label="' + A.esc(A.t('أسفل')) + '">↓</button>' +
        '<button class="mini-ic tgl' + (hid ? ' off' : '') + '" data-act="homeToggle" data-arg="[&quot;' + d.k + '&quot;]" aria-label="' + A.esc(A.t('إظهار أو إخفاء')) + '">' + (hid ? '◻' : '✓') + '</button>' +
        '</span></div>';
    }
    A.openSheet('<h3>' + A.esc(A.t('تخصيص الرئيسية')) + '</h3>' +
      '<div class="hint" style="margin:0 0 10px">' + A.esc(A.t('رتّب المربعات أو اخفِ اللي مش محتاجه.')) + '</div>' +
      defs.map(row).join('') +
      '<button class="go" style="margin-top:10px" data-act="closeSheet" data-arg="[]">' + A.esc(A.t('تم')) + '</button>');
  };

  App.homeToggle = function (k) {
    var st = A.state();
    if (!st.home) st.home = { hidden: [], order: [] };
    if (!st.home.hidden) st.home.hidden = [];
    var i = st.home.hidden.indexOf(k);
    if (i >= 0) st.home.hidden.splice(i, 1); else st.home.hidden.push(k);
    A.save();
    App.homeCustomize();
    A.render();
  };

  App.homeMove = function (i, dir) {
    var st = A.state();
    var o = orderedDefs().map(function (d) { return d.k; });
    var j = i + dir;
    if (i < 0 || j < 0 || i >= o.length || j >= o.length) return;
    var t = o[i]; o[i] = o[j]; o[j] = t;
    st.home.order = o;
    A.save();
    App.homeCustomize();
    A.render();
  };
})();

;
/* ==== p32-scene.js ==== */
/* Khaled Yousry — the desert scene in the prayer card.
   One picture all day: sand and a walking caravan that never move, and a sky,
   sun and stars that follow the six prayer periods. */
(function () {
  'use strict';
  var A = App._;
  var CAMEL = '<symbol id="sc-camel" viewBox="0 0 110 90">' +
    '<ellipse cx="55" cy="54" rx="27" ry="10"/><path d="M36 50 q10-14 19-1"/>' +
    '<path d="M78 52 q7-10 6-19 q0-5 4-5 q4 0 4 5 q0 11-7 19"/>' +
    '<path d="M90 31 q7-1 7 3 q0 3-4 3"/>' +
    '<rect x="33" y="60" width="3.4" height="21" rx="1.7"/><rect x="41" y="60" width="3.4" height="21" rx="1.7"/>' +
    '<rect x="65" y="60" width="3.4" height="21" rx="1.7"/><rect x="73" y="60" width="3.4" height="21" rx="1.7"/>' +
    '</symbol>';

  /* which of the six the clock is in right now */
  function phase() {
    var pi = A.prayerInfo(), now = Date.now(), at = {};
    for (var i = 0; i < pi.list.length; i++) at[pi.list[i].k] = pi.list[i].at.getTime();
    if (now < at.fajr) return 'night';
    if (now < at.sunrise) return 'dawn';
    if (now < at.dhuhr) return 'sunrise';
    if (now < at.asr) return 'noon';
    if (now < at.maghrib) return 'asr';
    if (now < at.isha) return 'sunset';
    return 'night';
  }

  function html(ph) {
    ph = ph || phase();
    var stars = '';
    if (ph === 'night' || ph === 'dawn') {
      var n = ph === 'night' ? 18 : 9, out = '';
      for (var i = 0; i < n; i++) {
        out += '<i style="left:' + ((i * 47 + 11) % 94) + '%;top:' + ((i * 23 + 6) % (ph === 'night' ? 46 : 26)) +
          '%;animation-delay:' + ((i % 6) * 0.8).toFixed(1) + 's"></i>';
      }
      stars = '<div class="sc-st">' + out + '</div>';
    }
    var cv = '<svg class="sc-cv" viewBox="0 0 330 92" aria-hidden="true"><defs>' + CAMEL + '</defs>' +
      '<use href="#sc-camel" x="2" y="2" width="78" height="62"/>' +
      '<use href="#sc-camel" x="84" y="10" width="66" height="52"/>' +
      '<use href="#sc-camel" x="146" y="6" width="60" height="48"/>' +
      '<use href="#sc-camel" x="204" y="14" width="54" height="43"/></svg>';
    return '<div class="sc" data-phase="' + ph + '" aria-hidden="true">' +
      '<div class="sc-sky"></div>' + stars + '<div class="sc-gl"></div><div class="sc-sun"></div>' +
      '<div class="sc-d1"></div><div class="sc-d2"></div>' + cv + '</div>';
  }

  /* Four windows for the card clip: fajr->dhuhr, dhuhr->maghrib, maghrib->isha,
     isha->fajr. Asr sits inside the dhuhr->maghrib clip, as he wanted. */
  function win() {
    var pi = A.prayerInfo(), now = Date.now(), at = {};
    for (var i = 0; i < pi.list.length; i++) at[pi.list[i].k] = pi.list[i].at.getTime();
    if (now < at.fajr) return 'isha';
    if (now < at.dhuhr) return 'fajr';
    if (now < at.maghrib) return 'dhuhr';
    if (now < at.isha) return 'maghrib';
    return 'isha';
  }


  window.CARD_VIDEO = {
    fajr: 'card-fajr.mp4', dhuhr: 'card-dhuhr.mp4',
    maghrib: 'card-maghrib.mp4', isha: 'card-isha.mp4'
  };

  App.scene = { phase: phase, html: html, win: win };
})();

;
/* ==== p33-ui.js ==== */
/* Khaled Yousry — مكوّنات الواجهة المشتركة وحالة الواجهة المؤقتة.
   الهدف: كل شاشة تبني كروتها وأزرارها من نفس المكان، والحالة المؤقتة
   (الشاشة الحالية، مكان التمرير، الفلاتر) تبقى بعيد عن بيانات المستخدم. */
(function () {
  'use strict';
  var A = App._;

  /* ---------- حالة الواجهة: مؤقتة، مش بتتحفظ مع بيانات المستخدم ---------- */
  var UI = {
    screen: 'home',
    scroll: {},          /* شاشة -> مكان التمرير */
    filter: {},          /* شاشة -> فلتر/بحث حالي */
    busy: {}             /* معرّف زر -> شغال؟ */
  };
  App.UIS = UI;

  /* ---------- مكوّنات ---------- */
  function esc(v) { return A.esc(v == null ? '' : String(v)); }

  function card(inner, opts) {
    var o = opts || {};
    var style = o.style ? ' style="' + o.style + '"' : '';
    var attr = o.id ? ' id="' + esc(o.id) + '"' : '';
    var head = o.title ? '<div class="card-h"' + (o.extra ? '' : ' style="margin-bottom:2px"') + '><h3>' + esc(o.title) + '</h3>' +
      (o.extra || '') + '</div>' : '';
    return '<div class="card"' + attr + style + '>' + head + inner + '</div>';
  }

  function row(label, value, opts) {
    var o = opts || {};
    /* الإجراء بيتكتب كفعل (act + args) مش كنص كود */
    var onclick = o.act ? ' data-act="' + esc(o.act) + '" data-arg="' +
      (o.args ? JSON.stringify(o.args).replace(/"/g, '&quot;') : '[]') + '"' : '';
    return '<div class="srow"' + onclick + '><span>' + esc(label) + '</span>' +
      (o.html != null ? o.html : '<b style="font-size:12.5px;color:var(--teal)">' + esc(value == null ? '' : value) + '</b>') + '</div>';
  }

  function btn(label, act, opts) {
    var o = opts || {};
    var cls = o.ghost ? 'btn-line' : 'btn-teal';
    var args = o.args ? JSON.stringify(o.args).replace(/"/g, '&quot;') : '[]';
    return '<button class="' + cls + '"' + (o.style ? ' style="' + o.style + '"' : '') +
      ' data-act="' + esc(act) + '" data-arg="' + args + '">' + esc(label) + '</button>';
  }

  /* حالة فارغة: عنوان + شرح + إجراء واضح (اختياري) */
  function empty(title, sub, actionLabel, action) {
    return A.emptyAct(title, sub || '', actionLabel || '', action || '');
  }

  /* شغل ثقيل: الزر بيتقفل لحد ما يخلص */
  function busy(id, fn) { return A.busyRun(id, fn); }

  App.ui = { card: card, row: row, btn: btn, empty: empty, busy: busy, esc: esc };
})();

;
/* ==== p34-quran.js ==== */
/* Khaled Yousry — وحدة القرآن والورد اليومي.
   اتقصّت من app.js كوحدة مستقلة: نفس المنطق، وكل اللي بتستخدمه
   من التطبيق بتاخده من App._ */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  /* ---------- quran / wird ---------- */
  function wirdDays() {
    var w = S().wird;
    if (!w.days) {
      w.days = {};
      if (w.date && w.pages) w.days[w.date] = w.pages;
    }
    return w.days;
  }
  function wirdStreak() {
    var days = wirdDays(), n = 0, d = new Date();
    for (var i = 0; i < 400; i++) {
      var k = A.ymd(d);
      if ((days[k] || 0) > 0) n++;
      else if (i > 0) break;
      d = A.addDays(d, -1);
    }
    return n;
  }
  function wirdTotal() {
    var days = wirdDays(), n = 0;
    for (var k in days) n += days[k] || 0;
    return n;
  }

  /* ---------- وحدات الورد ---------- */
  var UNITS = {
    page: { one: 'صفحة', two: 'صفحتان', few: 'صفحات' },
    face: { one: 'وجه', two: 'وجهان', few: 'أوجه' },
    hizb: { one: 'حزب', two: 'حزبان', few: 'أحزاب' },
    juz: { one: 'جزء', two: 'جزءان', few: 'أجزاء' },
    ayah: { one: 'آية', two: 'آيتان', few: 'آيات' }
  };
  /* الصيغة اللي تيجي بعد الرقم: ١ صفحة · ٢ صفحتان · ٣ صفحات · ١٧ صفحة */
  function uLabel(u, n) {
    var x = UNITS[u] || UNITS.page;
    n = Math.abs(+n || 0);
    if (n === 2) return x.two;
    if (n >= 3 && n <= 10) return x.few;
    return x.one;
  }
  function uName(u) { return (UNITS[u] || UNITS.page).few; }
  /* مقدار جاهز للعرض: صفحة · صفحتين · ٣ صفحات · ١٥ صفحة (بيشيل الرقم في ١ و٢) */
  function uPhrase(u, n) {
    n = Math.abs(+n || 0);
    var x = UNITS[u] || UNITS.page;
    if (n === 0) return '٠ ' + x.few;
    if (n === 1) return x.one;
    if (n === 2) return x.two.replace(/ان$/, 'ين');
    return A.arNum(n) + ' ' + uLabel(u, n);
  }
  function uShort(u) { return (UNITS[u] || UNITS.page).one; }
  /* نفس المقدار لكن مترجم: «صفحتين» / «2 pages» */
  function UP(u, n) {
    if (A.isRtl()) return uPhrase(u, n);
    n = Math.abs(+n || 0);
    if (n === 0) return '0 ' + A.t(uName(u));
    if (n === 1) return A.t(uShort(u));
    if (n === 2) return A.t((UNITS[u] || UNITS.page).two);
    return A.arNum(n) + ' ' + A.t(uName(u));
  }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }

  /* ---------- الخطة ---------- */
  function planOf() {
    var w = S().wird;
    if (!w.plan) w.plan = { unit: 'page', total: 60, days: 30, start: A.today(), amount: 2 };
    var p = w.plan;
    if (!UNITS[p.unit]) p.unit = 'page';
    if (!(p.days > 0)) p.days = 30;
    if (!(p.total > 0)) p.total = 60;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.start || '')) p.start = A.today();
    if (!(p.amount > 0)) p.amount = Math.max(1, Math.ceil(p.total / p.days));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.since || '')) p.since = p.start;
    return p;
  }
  function dayDiff(a, b) {
    var da = new Date(a + 'T00:00:00'), db = new Date(b + 'T00:00:00');
    if (isNaN(da) || isNaN(db)) return 0;
    return Math.round((db - da) / 86400000);
  }
  function dayKey(start, i) { return A.ymd(A.addDays(new Date(start + 'T00:00:00'), i)); }

  function planStats() {
    var p = planOf(), days = wirdDays(), t = A.today();
    var idx = Math.max(0, dayDiff(p.start, t));   /* أيام عدت من البداية (من غير النهارده) */
    /* الفايت بيتحسب من آخر توزيع/تعديل، مش من أول الخطة، عشان ميفضلش يتكرر */
    var from = Math.max(0, dayDiff(p.start, p.since || p.start));
    var deficit = 0, doneBefore = 0, missedDays = 0;
    for (var i = 0; i < idx; i++) {
      var got = days[dayKey(p.start, i)] || 0;
      if (i < from) { doneBefore += got; continue; }
      doneBefore += got;
      if (got < p.amount) { deficit += p.amount - got; missedDays++; }
    }
    var todayGot = days[t] || 0;
    var remain = Math.max(1, p.days - idx);
    var sug = p.amount + Math.ceil(deficit / remain);
    return {
      p: p, idx: idx, deficit: deficit, missedDays: missedDays, remain: remain,
      sug: sug, done: doneBefore + todayGot, todayGot: todayGot
    };
  }

  /* ---------- سجل القراءة الفعلي ---------- */
  function logOf() {
    var w = S().wird;
    if (!w.log) w.log = [];
    return w.log;
  }
  function addLog(v, unit) {
    var w = S().wird, log = logOf(), d = new Date();
    log.push({ d: A.ymd(d), at: A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()), v: +v, u: unit || planOf().unit });
    if (log.length > 300) w.log = log.slice(-300);
  }

  /* ---------- الشاشة ---------- */
  App.screens.quran = function () {
    var s = S(), w = s.wird;
    var days = wirdDays();
    var p = planOf();
    if (w.date !== A.today()) { w.date = A.today(); w.pages = days[A.today()] || 0; A.save(); }
    var st = planStats();
    var target = p.amount;
    var pct = Math.min(1, w.pages / Math.max(1, target));
    var inner = '<div class="big" style="font-size:30px">' + A.arNum(w.pages) + '</div><div class="small">' + (A.isRtl() ? 'من ' + uPhrase(p.unit, target) : UP(p.unit, target)) + '</div>';
    var streak = wirdStreak();
    var last = s.mushaf && s.mushaf.mark;
    var log = logOf();

    var h = '<div class="hdr"><div><div class="sub">' + A.dateLabel() + ' · متتابع ' + A.arNum(streak) + ' يوم</div><h1>' + T('ورد القرآن') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.book + '</div></div>';

    h += '<div class="card" style="text-align:center;padding:22px 16px">' +
      '<div style="display:flex;justify-content:center">' +
      A.ring(pct, 150, 11, 'var(--alt-accent,#2A8C70)', 'var(--line)', inner).replace('class="ring"', 'class="ring" style="width:150px;height:150px"') +
      '</div>' +
      '<div style="font-size:15px;font-weight:700;margin-top:14px">' +
        (w.pages >= target ? T('أتممت ورد اليوم، بارك الله فيك') : TF('متبقٍّ {u} لإتمام الورد', { u: UP(p.unit, Math.max(0, target - w.pages)) })) + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:16px">' +
        '<button class="btn-line" style="flex:1" data-act="wirdStep" data-arg="[-1]">− ' + T(uShort(p.unit)) + '</button>' +
        '<button class="btn-teal" style="flex:1.4" data-act="wirdStep" data-arg="[1]">+ ' + T(uShort(p.unit)) + '</button>' +
      '</div>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="wirdLogSheet">' + T('سجّل قراءة') + '</button>' +
      '<button class="btn-line" style="width:100%;margin-top:10px" data-act="go" data-arg="[&quot;mushaf&quot;]">' + T('افتح المصحف للقراءة') + '</button>' +
    '</div>';

    /* الفايت + إعادة التوزيع */
    if (st.deficit > 0) {
      h += '<div class="card" style="background:var(--teal-tint)">' +
        '<div class="card-h" style="margin-bottom:4px"><h3 style="font-size:15px">' + T('فايت من الورد') + '</h3><span class="pill p-mid">' + TF('{n} يوم', { n: A.arNum(st.missedDays) }) + '</span></div>' +
        '<div style="font-size:13.5px;line-height:1.9">' +
          TF('فايت عليك {u} من أول الخطة.', { u: UP(p.unit, st.deficit) }) +
        '<br>' + TF('لو وزّعتها على الـ {d} يوم الباقية، تبقى {u} في اليوم.', { d: A.arNum(st.remain), u: UP(p.unit, st.sug) }) + '</div>' +
        '<button class="btn-teal" style="width:100%;margin-top:10px" data-act="wirdRedistribute">' + T('وزّع الفايت على الباقي') + '</button>' +
      '</div>';
    }

    /* الخطة */
    h += '<div class="card"><div class="card-h"><h3>' + T('خطة الورد') + '</h3>' +
      '<button class="pill p-low" data-act="wirdPlanSheet">' + T('تعديل') + '</button></div>' +
      '<div class="srow"><span>' + T('الوحدة') + '</span><b>' + T(uName(p.unit)) + '</b></div>' +
      '<div class="srow"><span>' + T('المقدار اليومي') + '</span><b>' + UP(p.unit, p.amount) + '</b></div>' +
      '<div class="srow"><span>' + T('المدة') + '</span><b>' + TF('{n} يوم', { n: A.arNum(p.days) }) + '</b></div>' +
      '<div class="srow"><span>' + T('البداية') + '</span><b dir="ltr">' + esc(A.arDigits(p.start)) + '</b></div>' +
      '<div class="srow"><span>' + T('الإجمالي المخطط') + '</span><b>' + UP(p.unit, p.total) + '</b></div>' +
      '<div class="srow"><span>' + T('خلصت من الخطة') + '</span><b style="color:var(--teal)">' + A.arNum(st.done) + ' / ' + A.arNum(p.total) + '</b></div>' +
      '<div class="bar" style="margin-top:8px"><i style="width:' + (Math.min(1, st.done / Math.max(1, p.total)) * 100).toFixed(0) + '%"></i></div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('اليوم {a} من {b} · باقي {c} يوم', { a: A.arNum(Math.min(st.idx + 1, p.days)), b: A.arNum(p.days), c: A.arNum(st.remain) }) + '</div>' +
    '</div>';

    /* سجل القراءة */
    h += '<div class="card"><div class="card-h"><h3>' + T('سجل القراءة') + '</h3>' +
      '<button class="pill p-low" data-act="wirdLogSheet">' + T('+ تسجيل') + '</button></div>';
    if (!log.length) {
      h += '<div class="muted" style="font-size:13px;line-height:1.9">' + T('لسه مفيش تسجيلات. كل قراءة بتتسجل بتاريخها ووقتها، عشان تشوف قراءتك الفعلية مش الهدف بس.') + '</div>';
    } else {
      var shown = log.slice(-8).reverse();
      for (var i = 0; i < shown.length; i++) {
        var e = shown[i];
        h += '<div class="srow" style="align-items:center"><span>' + esc(A.arDigits(e.d)) + ' <span class="muted" dir="ltr">' + esc(A.arDigits(e.at || '')) + '</span>' +
          (e.n ? '<div class="muted" style="font-size:11.5px">' + esc(e.n) + '</div>' : '') + '</span>' +
          '<b>' + UP(e.u || p.unit, e.v) + '</b></div>';
      }
      h += '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('آخر {n} تسجيل من {m} · إجمالي {k} {u}', { n: A.arNum(shown.length), m: A.arNum(log.length), k: A.arNum(wirdTotal()), u: UP(p.unit, wirdTotal()) }) + '</div>';
    }
    h += '</div>';

    if (last && window.QURAN && window.QURAN.s) {
      h += '<div class="card" style="background:var(--teal-tint);cursor:pointer" data-act="mushafOpenAt" data-arg="' + App._.esc(JSON.stringify([last.s,last.a])) + '">' +
        '<div class="card-h" style="margin-bottom:2px"><h3 style="font-size:15px">' + T('آخر موضع قراءة') + '</h3><span class="pill p-low">' + T('علامة') + '</span></div>' +
        '<div style="font-size:13.5px;font-weight:700">' + A.esc(window.QURAN.s[last.s][0]) + ' · آية ' + A.arNum(last.a + 1) + '</div></div>';
    }

    /* مؤقت المراجعة هنا كمان مش في صفحة المصحف بس (طلب خالد) */
    if (App.reviewCardHTML) h += App.reviewCardHTML('rvWird');

    h += '<div class="card"><div class="card-h"><h3>' + T('نصيحة') + '</h3></div>' +
      '<div class="muted" style="font-size:13.5px;line-height:1.9">' + T('ورد قليل دائم خير من ورد كثير منقطع. تكفي صفحة يوميًا، وقد قال النبي ﷺ قال: «أحب الأعمال إلى الله أدومها وإن قل».') +
      '</div></div>' +
      '<div style="height:14px"></div>';

    document.getElementById('s-quran').innerHTML = h;
  };

  /* ---------- تسجيل التقدم ---------- */
  App.wirdStep = function (n) {
    var w = S().wird, days = wirdDays(), t = A.today();
    var cur = days[t] || 0;
    var next = Math.max(0, cur + n);
    days[t] = next;
    w.pages = next; w.date = t;
    if (n > 0) {
      try { App.haptic(20); } catch (e) {}
      addLog(n);
    }
    A.save(); A.render();
    if (next >= planOf().amount && cur < planOf().amount) A.toast(T('أتممت ورد اليوم، تقبّل الله منك'));
  };
  App.action('wirdTarget', function (arg) { S().wird.target = +arg; A.save(); A.render(); });

  /* تسجيل قراءة بمقدار مخصص */
  App.action('wirdLogSheet', function () {
    var p = planOf();
    A.openSheet('<h3>' + T('تسجيل قراءة') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + TF('اكتب اللي قرأته فعلًا، والمقدار بالـ{u}.', { u: T(uName(p.unit)) }) + '</div>' +
      '<label class="ob-lbl">' + T('المقدار') + '</label>' +
      '<input class="ob-in" id="wlV" type="number" inputmode="numeric" min="1" value="' + p.amount + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('ملاحظة (اختياري)') + '</label>' +
      '<input class="ob-in" id="wlN" type="text" placeholder="' + T('مثال: من سورة الكهف') + '">' +
      '<button class="go" style="margin-top:12px" data-act="wirdLogSave">' + T('حفظ التسجيل') + '</button>');
  });
  App.action('wirdLogSave', function () {
    var v = +(document.getElementById('wlV').value || 0);
    var note = (document.getElementById('wlN').value || '').trim();
    if (!(v > 0)) { A.toast(T('اكتب مقدار أكبر من صفر')); return; }
    var w = S().wird, days = wirdDays(), t = A.today();
    var cur = days[t] || 0;
    days[t] = cur + v;
    w.pages = days[t]; w.date = t;
    addLog(v);
    if (note) { var log = logOf(); log[log.length - 1].n = note; }
    A.save(); A.closeSheet(); A.render();
    A.toast(TF('اتسجل {u}', { u: UP(planOf().unit, v) }));
  });

  /* تعديل الخطة */
  App.action('wirdPlanSheet', function () {
    var p = planOf();
    A.openSheet('<h3>' + T('خطة الورد') + '</h3>' +
      '<label class="ob-lbl">' + T('الوحدة') + '</label>' +
      '<select class="ob-in" id="wpU">' +
      ['page', 'face', 'hizb', 'juz', 'ayah'].map(function (u) {
        return '<option value="' + u + '"' + (p.unit === u ? ' selected' : '') + '>' + T(uName(u)) + '</option>';
      }).join('') + '</select>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('الإجمالي المخطط') + '</label>' +
      '<input class="ob-in" id="wpT" type="number" inputmode="numeric" min="1" value="' + p.total + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('المدة (أيام)') + '</label>' +
      '<input class="ob-in" id="wpD" type="number" inputmode="numeric" min="1" value="' + p.days + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('تاريخ البداية') + '</label>' +
      '<input class="ob-in" id="wpS" type="text" dir="ltr" value="' + esc(p.start) + '" placeholder="٢٠٢٦-١٢-٢٤">' +
      '<div class="muted" style="font-size:11.5px;margin-top:8px">' + T('المقدار اليومي بيتحسب من الإجمالي ÷ المدة، وتقدر تعدّله بعد كده بالسحب من الفايت.') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="wirdPlanSave">' + T('حفظ الخطة') + '</button>');
  });
  App.action('wirdPlanSave', function () {
    var p = planOf();
    var u = document.getElementById('wpU').value;
    var total = Math.round(+(document.getElementById('wpT').value || 0));
    var d = Math.round(+(document.getElementById('wpD').value || 0));
    /* التاريخ ممكن يتكتب بأرقام عربية-هندية زي ما هو معروض في الشاشة */
    var start = (document.getElementById('wpS').value || '').trim()
      .replace(/[\u0660-\u0669]/g, function (c) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)); });
    if (!(total > 0)) { A.toast(T('الإجمالي لازم يكون أكبر من صفر')); return; }
    if (!(d > 0)) { A.toast(T('المدة لازم تكون يوم على الأقل')); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || isNaN(new Date(start + 'T00:00:00'))) { A.toast(T('التاريخ بالشكل ٢٠٢٦-١٢-٢٤')); return; }
    p.unit = UNITS[u] ? u : 'page';
    p.total = total; p.days = d; p.start = start;
    p.amount = Math.max(1, Math.ceil(total / d));
    p.since = start;
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظت الخطة'));
  });

  /* توزيع الفايت على الأيام الباقية */
  App.action('wirdRedistribute', function () {
    var st = planStats();
    if (!(st.deficit > 0)) { A.toast(T('مفيش فايت')); return; }
    st.p.amount = st.sug;
    st.p.since = A.today();
    A.save(); A.render();
    A.toast(TF('بقى الورد {u} في اليوم', { u: UP(st.p.unit, st.sug) }));
  });

})();

;
/* ==== p35-voice.js ==== */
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

;
/* ==== p36-downloads.js ==== */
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
      if (r.src === 'golden') return 'https://cdn.goldenquran.org/recitations/' + r.gid + '-' + (s + 1) + '.mp3';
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

;
/* ==== p37-tafsir.js ==== */
/* Khaled Yousry — التفسير الموسّع: ابن كثير والوسيط والسعدي من Quran.com API.
   النص بييجي HTML، فبنشيل الوسوم، وبنكاش النتيجة عشان الآية المتكررة
   ما تتحمّلش مرتين، والقارئ يفتحها أوفلاين بعد أول مرة. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  var API = 'https://api.quran.com/api/v4/tafsirs/';
  var SOURCES = [
    { id: 14, name: 'ابن كثير' },
    { id: 93, name: 'الوسيط' },
    { id: 91, name: 'السعدي' }
  ];
  var MEM = {};                 /* id:s:a -> نص */
  var STORE = 'tafsir:';

  function key(id, s, a) { return id + ':' + (s + 1) + ':' + (a + 1); }
  function lsGet(k) { try { return localStorage.getItem(STORE + k); } catch (e) { return null; } }
  function lsSet(k, v) {
    try {
      if (v && v.length < 60000) localStorage.setItem(STORE + k, v);
    } catch (e) {}
  }
  /* HTML → نص: بنحوّل <br> و</p> لأسطر، ونشيل الباقي */
  function toText(html) {
    return String(html || '')
      .replace(/<\s*(br|\/p|\/div|\/li)\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  App.tafsirFetch = function (id, s, a) {
    var k = key(id, s, a);
    if (MEM[k]) return Promise.resolve(MEM[k]);
    var cached = lsGet(k);
    if (cached) { MEM[k] = cached; return Promise.resolve(cached); }
    var url = API + id + '/by_ayah/' + (s + 1) + ':' + (a + 1);
    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        var txt = toText(((j.tafsir || {}).text) || '');
        if (!txt) throw new Error('empty');
        MEM[k] = txt; lsSet(k, txt);
        return txt;
      });
  };

  App.tafsirSheet = function (s, a, id) {
    var cur = id || 14;
    var body = '<div class="chips" style="margin:6px 0 10px">' + SOURCES.map(function (x) {
      return '<button class="chip' + (x.id === cur ? ' on' : '') + '" data-act="tafsirPick" data-arg="[' + s + ',' + a + ',' + x.id + ']">' + x.name + '</button>';
    }).join('') + '</div>' +
      '<div id="tafsirBody" class="tafsir-body"><div class="muted">' + A.t('جارٍ تحميل التفسير…') + '</div></div>' +
      '<div class="hint" style="margin-top:8px">' + A.tf('المصدر: Quran.com — {x}', { x: A.t(SOURCES.filter(function (x) { return x.id === cur; })[0].name) }) + '</div>';
    A.openSheet('<h3>' + A.esc((window.QURAN && window.QURAN.s && window.QURAN.s[s]) ? A.normName(window.QURAN.s[s][0]) : A.tf('سورة {n}', { n: A.arNum(s + 1) })) + ' · ' + A.tf('آية {n}', { n: A.arNum(a + 1) }) + '</h3>' + body,
      function () { App.tafsirSheet(s, a, cur); });
    paint(s, a, cur);
  };

  function paint(s, a, id) {
    var host = document.getElementById('tafsirBody');
    if (!host) return;
    host.innerHTML = '<div class="muted">' + A.t('جارٍ تحميل التفسير…') + '</div>';
    App.tafsirFetch(id, s, a).then(function (txt) {
      var h = document.getElementById('tafsirBody');
      if (!h) return;
      h.textContent = txt;
    }).catch(function () {
      var h = document.getElementById('tafsirBody');
      if (!h) return;
      h.innerHTML = '<div class="muted">' + A.esc(A.errText(navigator.onLine === false ? 'net' : 'unknown')) + '</div>';
    });
  }

  /* النسخة اللي جوه شيت الآية: نفس المحتوى بس من غير شيت جديد */
  App.tafsirInlineHTML = function (s, a, id) {
    var cur = id || 14;
    var one = SOURCES.filter(function (x) { return x.id === cur; })[0] || SOURCES[0];
    return '<div class="chips" style="margin:6px 0 10px">' + SOURCES.map(function (x) {
      return '<button class="chip' + (x.id === cur ? ' on' : '') + '" data-act="tafsirPick" data-arg="[' + s + ',' + a + ',' + x.id + ']">' + x.name + '</button>';
    }).join('') + '</div>' +
      '<div id="tafsirBody" class="tafsir-body"><div class="muted">' + A.t('جارٍ تحميل التفسير…') + '</div></div>' +
      '<div class="hint" style="margin-top:8px">' + A.tf('المصدر: Quran.com — {x}', { x: A.t(one.name) }) + '</div>';
  };
  App.tafsirPaint = paint;

  App.action('tafsirPick', function (arg) {
    var p = JSON.parse(arg || '[]');
    var s = (+p[0]) | 0, a = (+p[1]) | 0, id = (+p[2]) || 14;
    var st = A.state();
    if (!st.settings) st.settings = {};
    st.settings.tafsirSrc = id;
    st.settings.tafsirOpen = true;
    try { A.save(); } catch (e) {}
    if (App.ayahSheet) {
      App.ayahSheet((s + 1) + ':' + (a + 1));
      paint(s, a, id);
    } else {
      App.tafsirSheet(s, a, id);
    }
  });
})();

;
/* ==== p39-mushaf-pro.js ==== */
/* Khaled Yousry — المصحف: مرجعيات باسم وملاحظة، جلسة مراجعة بمؤقت بيوقف
   الصوت فعلًا، وسجل جلسات بيحسب الوقت اللي الشاشة كانت ظاهرة فيه بس. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  var EDITION = App.MUSHAF_EDITION || 'madinah-604-v1';

  function qstore() {
    var s = S();
    if (!s.quran) s.quran = {};
    if (!s.quran.marks) s.quran.marks = [];
    return s.quran;
  }
  function findMark(n) {
    var m = qstore().marks;
    for (var i = 0; i < m.length; i++) {
      if (m[i].editionId === EDITION && m[i].pageNumber === (+n | 0)) return m[i];
    }
    return null;
  }

  /* ---------- مرجعية باسم وملاحظة ---------- */
  function bookmarkSheet(n, existing) {
    var m = existing || {};
    A.openSheet('<h3>' + T(existing ? 'تعديل المرجعية' : 'مرجعية جديدة') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + TF('صفحة {n}', { n: A.arNum(n) }) + '</div>' +
      '<label class="ob-lbl">' + T('الاسم') + '</label>' +
      '<input class="ob-in" id="bmN" type="text" value="' + esc(m.name || TF('صفحة {n}', { n: A.arNum(n) })) + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('ملاحظة (اختياري)') + '</label>' +
      '<textarea class="ob-in" id="bmNote" rows="3" placeholder="' + T('مثال: أبدأ منها المراجعة') + '">' + esc(m.note || '') + '</textarea>' +
      '<button class="go" style="margin-top:12px" data-act="markSave" data-arg="' + App._.esc(JSON.stringify([n])) + '">' + T('حفظ المرجعية') + '</button>');
  }

  /* علامة الحفظ بقت ضغطة واحدة: تحفظ على طول باسم السورة ورقم الصفحة،
     أو تشيل الحفظ لو الصفحة محفوظة. مفيش أي شيت اسم وملاحظة عند الحفظ —
     التسمية والملاحظة لسه موجودين من أيقونة القلم جنب المرجع في القائمة. */
  App.markPage = function () {
    var n = App.mushafPage ? App.mushafPage() : 0;
    if (!n) return;
    var q = qstore();
    var m = findMark(n);
    if (m) {
      q.marks.splice(q.marks.indexOf(m), 1);
      try { A.save(); } catch (e) { q.marks.unshift(m); A.toast(T('تعذّر الحفظ — جرّب تاني')); return; }
      A.render();
      A.toast(TF('شيلت مرجعية صفحة {n}', { n: A.arNum(n) }));
      return;
    }
    q.marks.unshift({ id: 'bm-' + n + '-' + Date.now(), editionId: EDITION, pageNumber: n, createdAt: A.dateLabel(), at: Date.now() });
    try { A.save(); } catch (e) { q.marks.shift(); A.toast(T('تعذّر الحفظ — جرّب تاني')); return; }
    A.render();
    A.toast(TF('اتحفظت: {x}', { x: App.mushafMarkLabel ? App.mushafMarkLabel(n) : TF('صفحة {n}', { n: A.arNum(n) }) }));
  };
  App.action('markEdit', function (arg) {
    var n = +App._.arg1(arg);
    var m = findMark(n);
    if (!m) return;
    bookmarkSheet(n, m);
  });
  App.action('markSave', function (arg) {
    var n = +App._.arg1(arg);
    if (!n) { A.toast(T('صفحة غير صالحة')); return; }
    var name = (document.getElementById('bmN').value || '').trim();
    var note = (document.getElementById('bmNote').value || '').trim();
    var q = qstore();
    var m = findMark(n);
    if (!m) {
      m = { id: 'bm-' + n + '-' + Date.now(), editionId: EDITION, pageNumber: n, createdAt: A.dateLabel(), at: Date.now() };
      q.marks.unshift(m);
    }
    m.name = name || TF('صفحة {n}', { n: A.arNum(n) });
    m.note = note;
    A.save(); A.closeSheet(); A.render();
    A.toast(T('اتحفظت المرجعية'));
  });

  /* ---------- جلسة المراجعة ---------- */
  /* المؤقت مشترك بين صفحة المصحف والورد اليومي: نفس الحالة، نفس العدّاد،
     فأي مكان بيعرض المدة بيعرض نفس الرقم في نفس اللحظة. */
  var rv = { left: 0, total: 0 };

  function sessions() {
    var s = S();
    if (!s.mushafSessions) s.mushafSessions = [];
    return s.mushafSessions;
  }
  function logSession(kind, sec) {
    if (sec < 30) return;
    var d = new Date();
    var arr = sessions();
    arr.push({ d: A.ymd(d), at: A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()), sec: Math.round(sec), kind: kind });
    if (arr.length > 120) S().mushafSessions = arr.slice(-120);
    try { A.save(); } catch (e) {}
  }
  function mmss(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return A.arNum(m) + ':' + A.arNum(A.pad(s));   /* عربي-هندي زي باقي الصفحة */
  }
  /* الأرقام تتقبل عربي-هندي أو لاتيني، والنتيجة دايمًا دقايق صحيحة */
  function toMin(v) {
    var x = String(v == null ? '' : v).replace(/[\u0660-\u0669]/g, function (c) {
      return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    }).replace(/[^\d]/g, '');
    return x ? Math.max(1, Math.min(180, parseInt(x, 10))) : 0;
  }
  var QUICK = [5, 15, 20, 30];
  function lastMin() { return toMin(S().settings.reviewMin) || 20; }

  /* p بادئة الـid: الكارت بيتعرض في المصحف وفي الورد اليومي، والشاشتين
     موجودين في نفس الصفحة، فلازم كل واحد له id مختلف */
  function reviewCardHTML(p) {
    p = p || 'rv';
    var lm = lastMin();
    var h = '<div class="card" id="' + p + 'Card"><div class="card-h"><h3 style="font-size:15px">' + T('جلسة مراجعة') + '</h3>' +
      (rv.left > 0 ? '<span class="pill p-mid" id="' + p + 'Left">' + mmss(rv.left) + '</span>' : '<span class="pill p-low">' + T('مؤقت') + '</span>') + '</div>';
    if (rv.left > 0) {
      h += '<div style="font-size:30px;font-weight:800;text-align:center;margin:6px 0" id="' + p + 'Big">' + mmss(rv.left) + '</div>' +
        '<div class="bar"><i id="' + p + 'Bar" style="width:' + (100 * (1 - rv.left / Math.max(1, rv.total))).toFixed(1) + '%"></i></div>' +
        '<div class="muted" style="font-size:12px;margin-top:8px">' + T('المؤقت شغال. لو خلص الوقت الصوت بيقف لوحده.') + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px;color:#C4574A" data-act="mshReviewStop">' + T('إنهاء الجلسة') + '</button>';
    } else {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اختار مدة، والوقت بيعدّ بالدقيقة. لما يخلص، التلاوة بتقف لو كانت شغالة.') + '</div>' +
        '<div class="chips" style="margin-top:10px">' +
        QUICK.map(function (m) {
          return '<button class="chip' + (lm === m ? ' on' : '') + '" data-act="mshReviewStart" data-arg="' + App._.esc(JSON.stringify([m])) + '">' + TF('{m} د', { m: A.arNum(m) }) + '</button>';
        }).join('') +
        '<button class="chip" data-act="mshReviewCustom">' + T('مدة مخصصة') + '</button>' +
        '</div>' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('آخر مدة اخترتها: {m} دقيقة', { m: A.arNum(lm) }) + '</div>';
    }
    return h + '</div>';
  }
  App.reviewCardHTML = reviewCardHTML;

  function sessionsCard() {
    var arr = sessions(), h = '';
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('سجل الجلسات') + '</h3>' +
      '<span class="pill p-low">' + T('وقت الشاشة') + '</span></div>';
    if (!arr.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('لسه مفيش جلسات. الوقت بيتحسب بس لما المصحف يكون مفتوح والشاشة شغالة.') + '</div>';
    } else {
      var shown = arr.slice(-7).reverse();
      for (var i = 0; i < shown.length; i++) {
        var e = shown[i];
        var mins = Math.max(1, Math.round(e.sec / 60));
        h += '<div class="srow"><span>' + esc(A.arDigits(e.d)) + ' <span class="muted" dir="ltr">' + esc(A.arDigits(e.at || '')) + '</span></span>' +
          '<b>' + TF('{n} دقيقة', { n: A.arNum(mins) }) + '</b></div>';
      }
      var total = 0;
      for (var j = 0; j < arr.length; j++) total += arr[j].sec || 0;
      h += '<div class="muted" style="font-size:11.5px;margin-top:6px">' + TF('إجمالي {n} دقيقة في {m} جلسة', { n: A.arNum(Math.round(total / 60)), m: A.arNum(arr.length) }) + '</div>';
    }
    return h + '</div>';
  }

  /* ---------- العدّ: الوقت الظاهر بس ---------- */
  var visSec = 0;
  function tick() {
    var onMushaf = false;
    try { onMushaf = A.current() === 'mushaf'; } catch (e) {}
    var visible = (typeof document.visibilityState === 'undefined') || document.visibilityState === 'visible';
    if (onMushaf && visible) visSec++;
    else if (visSec) { logSession('read', visSec); visSec = 0; }

    if (rv.left > 0 && visible) {
      rv.left--;
      /* كل عنصر بيعرض المدة بيتحدّث هو نفسه — والشريط العايم ليه id لوحده،
         عشان ما نكتبش فوق كارت الجلسة نفسه */
      var set = function (id, val, prop) {
        var el = document.getElementById(id);
        if (el) { if (prop === 'w') el.style.width = val; else el.textContent = val; }
      };
      var bar = (100 * (1 - rv.left / Math.max(1, rv.total))).toFixed(1) + '%';
      ['rv', 'rvWird'].forEach(function (p) {
        set(p + 'Big', mmss(rv.left));
        set(p + 'Left', mmss(rv.left));
        set(p + 'Bar', bar, 'w');
      });
      set('mshPill', TF('مراجعة {t}', { t: mmss(rv.left) }));
      if (rv.left === 0) {
        try { App.mushafStopAudio(); } catch (e) {}
        logSession('review', rv.total);
        try { A.toast(T('خلصت جلسة المراجعة، والصوت وقف')); } catch (e) {}
        try { A.render(); } catch (e) {}
      }
    }
  }
  if (typeof setInterval === 'function') setInterval(tick, 1000);

  function startReview(m) {
    var mins = toMin(m) || lastMin();
    rv.total = mins * 60;
    rv.left = mins * 60;
    try { S().settings.reviewMin = mins; A.save(); } catch (e) {}
    try { A.toast(TF('بدأت جلسة {m} دقيقة', { m: A.arNum(mins) })); } catch (e) {}
    A.render();
  }
  App.mshReviewStart = startReview;
  App.mshReview = {
    left: function () { return rv.left; },
    total: function () { return rv.total; },
    start: startReview,
    mmss: mmss,
    running: function () { return rv.left > 0; }
  };

  App.action('mshReviewStart', function (arg) { startReview(+App._.arg1(arg)); });
  App.action('mshReviewStop', function () {
    var spent = rv.total - rv.left;
    rv.left = 0; rv.total = 0;
    logSession('review', spent);
    A.render();
    A.toast(T('قفلت الجلسة'));
  });
  /* مدة مخصصة: يكتبها أو يختار من السريع، والاختيار بيتحفظ */
  App.action('mshReviewCustom', function () {
    var lm = lastMin();
    A.openSheet('<h3>' + T('مدة المراجعة') + '</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.9;margin-bottom:10px">' + T('اكتب المدة بالدقايق اللي تناسبك (من ١ لـ ١٨٠).') + '</div>' +
      '<input class="ob-in" id="rvMin" type="text" inputmode="numeric" value="' + A.arNum(lm) + '" aria-label="' + T('الدقايق') + '">' +
      '<div class="chips" style="margin-top:10px">' +
      [10, 20, 40, 60].map(function (m) {
        return '<button class="chip" data-act="rvMinPick" data-arg="' + App._.esc(JSON.stringify([m])) + '">' + TF('{m} د', { m: A.arNum(m) }) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" style="width:100%;margin-top:12px" data-act="mshReviewCustomSave">' + T('ابدأ الجلسة') + '</button>');
  });
  App.action('rvMinPick', function (arg) {
    var el = document.getElementById('rvMin');
    if (el) el.value = A.arNum(+App._.arg1(arg));
  });
  App.action('mshReviewCustomSave', function () {
    var el = document.getElementById('rvMin');
    var m = toMin(el ? el.value : '');
    if (!m) { A.toast(T('اكتب مدة صحيحة بالدقايق')); return; }
    A.closeSheet();
    startReview(m);
  });

  /* ---------- دمج الكروت في شاشة المصحف ---------- */
  var prevScreen = App.screens.mushaf;
  App.screens.mushaf = function () {
    if (prevScreen) prevScreen.apply(null, arguments);
    try {
      var el = document.getElementById('s-mushaf');
      if (!el) return;
      var old = document.getElementById('mshPro');
      if (old) old.remove();
      var oldPill = document.getElementById('mshPill');
      if (oldPill) oldPill.remove();
      if (el.querySelector('.mpage')) {
        /* في وضع الصفحة مفيش كروت، بس المؤقت بيفضل ظاهر كشريط صغير */
        if (rv.left > 0) {
          var pill = document.createElement('div');
          pill.id = 'mshPill';
          pill.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:60;background:var(--teal,#2A8C70);color:#fff;font-weight:800;font-size:13px;padding:6px 14px;border-radius:20px';
          pill.textContent = TF('مراجعة {t}', { t: mmss(rv.left) });
          document.body.appendChild(pill);
        }
        return;
      }
      var box2 = document.createElement('div');
      box2.id = 'mshPro';
      box2.innerHTML = reviewCardHTML('rv') + sessionsCard() + '<div style="height:12px"></div>';
      el.appendChild(box2);
    } catch (e) {}
  };
})();

;
/* ==== p40-adhkar-pro.js ==== */
/* Khaled Yousry — الأذكار: مفضلة ومجموعات.
   المفضلة مفتاحها «التصنيف:الرقم» (زي morning:3) عشان تفضل صح لو النص اتعدّل،
   والمجموعات قوائم بأسماء من عند المستخدم بتجمع أذكار من أي تصنيف. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var CATNAME = { morning: 'الصباح', evening: 'المساء', night: 'النوم', after: 'بعد الصلاة' };

  function favs() {
    var s = S();
    if (!s.adhkarFav) s.adhkarFav = [];
    return s.adhkarFav;
  }
  function groups() {
    var s = S();
    if (!s.adhkarGroups) s.adhkarGroups = [];
    return s.adhkarGroups;
  }
  function keyOf(c, i) { return c + ':' + i; }
  function itemAt(key) {
    var p = String(key).split(':'), c = p[0], i = +p[1];
    var list = (window.ADHKAR && window.ADHKAR[c]) || [];
    var it = list[i];
    return it ? { c: c, i: i, it: it } : null;
  }
  function current() {
    /* التصنيف والرقم الحاليين من الشاشة نفسها: الزرار اللي في الكارت بيحملهم */
    var el = document.querySelector('#s-adhkar .dhikr-card');
    if (!el) return null;
    var k = el.getAttribute('data-dhk');
    if (!k) return null;
    return itemAt(k);
  }

  function label(it) {
    var raw = String((it.it && it.it.x) || '');
    /* في لغة غير العربية بنستخدم نفس ترجمة الذكر اللي الكارت بيستخدمها */
    try {
      if (!A.isRtl() && A.dhikrI18n) {
        var tr = A.dhikrI18n(it.c, it.i);
        if (tr && tr.x) raw = tr.x;
      }
    } catch (e) {}
    var t = raw.replace(/\s+/g, ' ').trim();
    return t.length > 46 ? t.slice(0, 46) + '…' : t;
  }

  function openKey(key) {
    var p = String(key).split(':');
    if (!CATNAME[p[0]]) return;
    App.adhkarCat(p[0]);
    App.adhkarOpen(+p[1]);
  }

  /* ---------- الشاشة ---------- */
  var prev = App.screens.adhkar;
  App.screens.adhkar = function () {
    if (prev) prev.apply(null, arguments);
    try { mount(); } catch (e) {}
  };

  function mount() {
    var host = document.getElementById('s-adhkar');
    if (!host) return;
    var card = host.querySelector('.dhikr-card');
    if (!card) return;
    var old = document.getElementById('adhPro');
    if (old) old.remove();

    /* علامة المفضلة على الذكر الحالي */
    var top = card.querySelector('.dhikr-top');
    var key = card.getAttribute('data-dhk') || '';
    if (top && key && !top.querySelector('.adh-star')) {
      var on = favs().indexOf(key) >= 0;
      var b = document.createElement('button');
      b.className = 'mini-ic adh-star' + (on ? ' on' : '');
      b.setAttribute('data-act', 'adhFav');
      b.setAttribute('data-arg', '[]');
      b.setAttribute('aria-label', T('مفضلة'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.style.cssText = on ? 'color:var(--teal)' : '';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.7l5.8-.8z"/></svg>';
      var share = top.querySelector('[data-act="shareNodeText"]');
      if (share && share.parentNode) share.parentNode.insertBefore(b, share);
      else top.appendChild(b);
    }

    var f = favs(), g = groups();
    var box = document.createElement('div');
    box.id = 'adhPro';

    var h = '';
    /* المفضلة */
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('المفضلة') + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(f.length) + '</span></div>';
    if (!f.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اضغط النجمة على أي ذكر عشان تحفظه هنا.') + '</div>';
    } else {
      for (var i = 0; i < f.length; i++) {
        var it = itemAt(f[i]);
        if (!it) continue;
        h += '<div class="srow" style="gap:8px;align-items:flex-start">' +
          '<span style="flex:1;cursor:pointer;font-size:13px;line-height:1.8" data-act="adhOpenKey" data-arg="' + App._.esc(JSON.stringify([f[i]])) + '">' +
            esc(label(it)) + '<div class="muted" style="font-size:11px">' + T(CATNAME[it.c]) + '</div></span>' +
          '<button class="btn-line mini" data-act="adhFavKey" data-arg="' + App._.esc(JSON.stringify([f[i]])) + '">' + T('شيل') + '</button></div>';
      }
    }
    h += '</div>';

    /* المجموعات */
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('المجموعات') + '</h3>' +
      '<button class="pill p-low" data-act="adhGroupNew">' + T('+ مجموعة') + '</button></div>';
    if (!g.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اعمل مجموعة باسم من عندك (مثال: أذكار السفر) وضيف فيها أذكار من أي تصنيف.') + '</div>';
    } else {
      for (var k = 0; k < g.length; k++) {
        var gr = g[k];
        h += '<div class="srow" style="gap:8px">' +
          '<span style="flex:1;cursor:pointer;font-weight:700;font-size:13.5px" data-act="adhGroupOpen" data-arg="' + App._.esc(JSON.stringify([gr.id])) + '">' +
            esc(gr.name) + ' <span class="muted" style="font-weight:600;font-size:11.5px">· ' + A.arNum(gr.keys.length) + '</span></span>' +
          '<button class="btn-line mini" data-act="adhGroupAdd" data-arg="' + App._.esc(JSON.stringify([gr.id])) + '">' + T('+ الذكر') + '</button>' +
          '<button class="btn-line mini" data-act="adhGroupDel" data-arg="' + App._.esc(JSON.stringify([gr.id])) + '">' + T('حذف') + '</button></div>';
      }
    }
    h += '</div><div style="height:12px"></div>';
    box.innerHTML = h;
    host.appendChild(box);
  }

  /* ---------- الأفعال ---------- */
  App.action('adhFav', function () {
    var it = current();
    if (!it) { A.toast(T('افتح ذكرًا أول')); return; }
    var key = keyOf(it.c, it.i), f = favs(), at = f.indexOf(key);
    if (at >= 0) { f.splice(at, 1); A.toast(T('شيلت من المفضلة')); }
    else { f.push(key); A.toast(T('اتحفظ في المفضلة')); }
    A.save(); A.render();
  });
  App.action('adhFavKey', function (arg) {
    var key = String(App._.arg1(arg) || '');
    var f = favs(), at = f.indexOf(key);
    if (at >= 0) { f.splice(at, 1); A.save(); A.render(); A.toast(T('شيلت من المفضلة')); }
  });
  App.action('adhOpenKey', function (arg) {
    var key = String(App._.arg1(arg) || '');
    openKey(key);
  });

  App.action('adhGroupNew', function () {
    A.openSheet('<h3>' + T('مجموعة جديدة') + '</h3>' +
      '<label class="ob-lbl">' + T('اسم المجموعة') + '</label>' +
      '<input class="ob-in" id="agN" type="text" placeholder="' + T('مثال: أذكار السفر') + '">' +
      '<button class="go" style="margin-top:12px" data-act="adhGroupCreate">' + T('حفظ') + '</button>');
  });
  App.action('adhGroupCreate', function () {
    var n = (document.getElementById('agN').value || '').trim();
    if (!n) { A.toast(T('اكتب اسم للمجموعة')); return; }
    groups().push({ id: 'g' + Date.now(), name: n, keys: [] });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتعملت المجموعة'));
  });
  App.action('adhGroupAdd', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    var it = current();
    if (!it) { A.toast(T('افتح ذكرًا أول')); return; }
    var key = keyOf(it.c, it.i);
    if (g.keys.indexOf(key) >= 0) { A.toast(T('الذكر موجود في المجموعة')); return; }
    g.keys.push(key);
    A.save(); A.render(); A.toast(TF('اتضاف إلى {n}', { n: g.name }));
  });
  App.action('adhGroupDel', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    A.openSheet('<h3>' + T('حذف المجموعة') + '</h3>' +
      '<div class="muted" style="font-size:13px;line-height:1.9">' + TF('هتشيل «{n}» بكل أذكارها.', { n: esc(g.name) }) + '</div>' +
      '<button class="go" style="margin-top:12px;background:#C4574A" data-act="adhGroupDelYes" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('حذف') + '</button>');
  });
  App.action('adhGroupDelYes', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = S();
    s.adhkarGroups = groups().filter(function (x) { return x.id !== id; });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتشالت المجموعة'));
  });
  App.action('adhGroupOpen', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    var rows = '';
    for (var i = 0; i < g.keys.length; i++) {
      var it = itemAt(g.keys[i]);
      if (!it) continue;
      rows += '<div class="srow" style="gap:8px;align-items:flex-start">' +
        '<span style="flex:1;cursor:pointer;font-size:13px;line-height:1.8" data-act="adhOpenKey" data-arg="' + App._.esc(JSON.stringify([g.keys[i]])) + '">' +
          esc(label(it)) + '<div class="muted" style="font-size:11px">' + T(CATNAME[it.c]) + '</div></span>' +
        '<button class="btn-line mini" data-act="adhGroupRm" data-arg="' + App._.esc(JSON.stringify([g.id, g.keys[i]])) + '">' + T('شيل') + '</button></div>';
    }
    if (!rows) rows = '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('المجموعة فاضية. افتح ذكر واضغط «+ الذكر» جنب اسم المجموعة.') + '</div>';
    A.openSheet('<h3>' + esc(g.name) + '</h3>' + rows +
      '<button class="go ghost" style="margin-top:12px" data-act="closeSheet">' + T('تمام') + '</button>');
  });
  App.action('adhGroupRm', function (arg) {
    var a = JSON.parse(arg || '[]');
    var id = String(a[0]), key = String(a[1]);
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    g.keys = g.keys.filter(function (x) { return x !== key; });
    A.save(); A.closeSheet(); A.render();
  });
})();

;
/* ==== p41-tasbih-filter.js ==== */
/* Khaled Yousry — المسبحة: فلتر للأذكار (بحث + جاهزة/خاصة).
   الفلتر بيخفي الشرائح اللي مش مطابقة من غير ما يغيّر ترتيب الأرقام، فالاختيار
   بيفضل مربوط بنفس الذكر. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function T(x) { return A.t(x); }
  var q = '', kind = 'all';

  function apply() {
    var host = document.getElementById('s-tasbih');
    if (!host) return;
    var chips = host.querySelectorAll('.msb-chips .chip');
    var needle = q.trim();
    for (var i = 0; i < chips.length; i++) {
      var el = chips[i];
      if (el.getAttribute('data-act') !== 'msbPick') { el.style.display = ''; continue; }
      var idx = -1;
      try { idx = JSON.parse(el.getAttribute('data-arg'))[0]; } catch (e) {}
      var isCustom = el.getAttribute('data-preset') !== '1';
      var text = (el.textContent || '').trim();
      var okKind = kind === 'all' || (kind === 'custom' ? isCustom : !isCustom);
      var okText = !needle || text.indexOf(needle) >= 0;
      el.style.display = (okKind && okText) ? '' : 'none';
    }
    var empty = host.querySelector('#msbFilterEmpty');
    if (empty) {
      var vis = 0;
      for (var k = 0; k < chips.length; k++) {
        if (chips[k].getAttribute('data-act') === 'msbPick' && chips[k].style.display !== 'none') vis++;
      }
      empty.style.display = vis ? 'none' : '';
    }
  }

  var prev = App.screens.tasbih;
  App.screens.tasbih = function () {
    if (prev) prev.apply(null, arguments);
    try { mount(); } catch (e) {}
  };

  function mount() {
    var host = document.getElementById('s-tasbih');
    if (!host) return;
    var chips = host.querySelector('.msb-chips');
    if (!chips || document.getElementById('msbFilter')) { apply(); return; }

    var box = document.createElement('div');
    box.id = 'msbFilter';
    box.className = 'card';
    box.style.cssText = 'padding:12px 14px;margin-top:10px';
    box.innerHTML = '<div class="card-h" style="margin:0 0 8px"><h3 style="font-size:14px">' + T('فلتر الأذكار') + '</h3></div>' +
      '<input class="search" id="msbQ" type="text" placeholder="' + T('ابحث في الأذكار…') + '" value="' + A.esc(q) + '">' +
      '<div class="chips msb-chips" style="margin:8px 0 0">' +
        [['all', T('الكل')], ['preset', T('الجاهزة')], ['custom', T('الخاصة')]].map(function (x) {
          return '<button class="chip' + (kind === x[0] ? ' on' : '') + '" data-act="msbFilterKind" data-arg="' + App._.esc(JSON.stringify([x[0]])) + '">' + x[1] + '</button>';
        }).join('') +
      '</div>' +
      '<div class="muted" id="msbFilterEmpty" style="display:none;font-size:12px;margin-top:6px">' + T('مفيش ذكر مطابق للفلتر.') + '</div>';
    chips.parentNode.insertBefore(box, chips);

    var input = box.querySelector('#msbQ');
    if (input) input.addEventListener('input', function () { q = input.value; apply(); });
    apply();
  }

  App.action('msbFilterKind', function (arg) {
    kind = String(App._.arg1(arg) || 'all');
    var host = document.getElementById('s-tasbih');
    if (host) {
      var btns = host.querySelectorAll('#msbFilter [data-act="msbFilterKind"]');
      for (var i = 0; i < btns.length; i++) {
        var v = '';
        try { v = JSON.parse(btns[i].getAttribute('data-arg'))[0]; } catch (e) {}
        btns[i].classList.toggle('on', v === kind);
      }
    }
    apply();
  });
})();

;
/* ==== p42-prayer-calendar.js ==== */
/* Khaled Yousry — تقويم الصلاة الشهري: جدول الشهر كله بمواقيت الخمس،
   بيتحسب بنفس حساب التطبيق لنفس البلد والطريقة، والشهر بيتنقل بالأسهم. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var offset = 0;   /* 0 = الشهر الحالي، -1 اللي فات، +1 الجاي */

  function monthTitle(d) {
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return T(months[d.getMonth()]) + ' ' + A.arNum(d.getFullYear());
  }

  function tableHTML() {
    var base = new Date();
    var d0 = new Date(base.getFullYear(), base.getMonth() + offset, 1);
    var days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    var todayKey = A.today();
    var cols = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];

    var h = '<div class="card"><div class="card-h" style="align-items:center">' +
      '<button class="mini-ic" data-act="pcMonth" data-arg="' + App._.esc(JSON.stringify([-1])) + '" aria-label="' + T('الشهر السابق') + '">‹</button>' +
      '<h3 style="font-size:15px">' + esc(monthTitle(d0)) + '</h3>' +
      '<button class="mini-ic" data-act="pcMonth" data-arg="' + App._.esc(JSON.stringify([1])) + '" aria-label="' + T('الشهر التالي') + '">›</button>' +
      '</div>' +
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">' +
      '<thead><tr><th style="padding:6px 4px;text-align:start;color:var(--muted2)">' + T('اليوم') + '</th>' +
      cols.map(function (c) { return '<th style="padding:6px 4px;color:var(--muted2);font-weight:700">' + T(c[1]) + '</th>'; }).join('') +
      '</tr></thead><tbody>';

    for (var day = 1; day <= days; day++) {
      var dt = new Date(d0.getFullYear(), d0.getMonth(), day);
      var key = A.ymd(dt);
      var isToday = key === todayKey;
      var t;
      try { t = A.timesFor(dt); } catch (e) { t = null; }
      h += '<tr style="' + (isToday ? 'background:var(--teal-tint)' : '') + '">' +
        '<td style="padding:6px 4px;font-weight:800;white-space:nowrap">' + A.arNum(day) +
          ' <span class="muted" style="font-size:10.5px;font-weight:600">' + T(A.dayLetter(dt.getDay())) + '</span></td>' +
        cols.map(function (c) {
          return '<td style="padding:6px 4px;white-space:nowrap;text-align:center">' + (t ? esc(A.fmtT(t[c[0]])) : '—') + '</td>';
        }).join('') + '</tr>';
    }
    return h + '</tbody></table></div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:8px">' + T('الحساب بنفس طريقة التطبيق لنفس البلد؛ الأوقات تقديرية للتنظيم.') + '</div></div>';
  }

  var prev = App.screens.prayer;
  App.screens.prayer = function () {
    if (prev) prev.apply(null, arguments);
    try {
      var host = document.getElementById('s-prayer');
      if (!host) return;
      var old = document.getElementById('pcWrap');
      if (old) old.remove();
      var box = document.createElement('div');
      box.id = 'pcWrap';
      box.innerHTML = tableHTML() + '<div style="height:12px"></div>';
      host.appendChild(box);
    } catch (e) {}
  };

  App.action('pcMonth', function (arg) {
    var d = +App._.arg1(arg) || 0;
    offset += d;
    if (offset > 6) offset = 6;
    if (offset < -24) offset = -24;
    A.render();
  });
})();

;
/* ==== p43-habits-pro.js ==== */
/* Khaled Yousry — العادات: خريطة استمرارية ٩٠ يوم، والحد الأدنى للعادة.
   الخريطة بتميّز تلات حالات: ✓ إنجاز، دايرة فاضية = يوم مستهدف وفات،
   منقّط = يوم مش مستهدف. والنسبة بتتحسب من الأيام المستهدفة اللي عدّت بس. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  function done(h, day) {
    if (!h) return false;
    if (h.kind === 'count') return ((h.log && h.log[day]) || 0) >= (h.min || h.target || 1);
    if (h.kind === 'med') {
      var ds = h.doses || [];
      if (!ds.length) return false;
      var tk = (h.taken && h.taken[day]) || {};
      for (var i = 0; i < ds.length; i++) if (!tk[ds[i].id]) return false;
      return true;
    }
    return !!(h.days && h.days[day]);
  }
  function isTarget(h, day) {
    var w = h && h.week;
    if (!w || !w.length || w.length >= 7) return true;
    return w.indexOf(new Date(day + 'T12:00:00').getDay()) >= 0;
  }
  function val(h, day) { return (h.log && h.log[day]) || 0; }

  function mapHTML(h) {
    var today = new Date();
    var cells = [], doneN = 0, targetN = 0;
    var start = A.addDays(today, -89);
    var html = '';
    for (var i = 0; i < 90; i++) {
      var d = A.addDays(start, i);
      var k = A.ymd(d);
      var tgt = isTarget(h, k);
      var on = tgt && done(h, k);
      if (tgt) { targetN++; if (on) doneN++; }
      var bg = on ? 'var(--teal)' : (tgt ? 'transparent' : 'var(--line)');
      var bd = on ? 'var(--teal)' : (tgt ? 'var(--line)' : 'transparent');
      var inner = on ? '<span style="font-size:10px;line-height:1;color:#fff">✓</span>' : '';
      var dash = (!tgt) ? 'border-style:dashed;' : '';
      html += '<span title="' + esc(k) + '" style="display:flex;align-items:center;justify-content:center;height:18px;border-radius:5px;border:1.5px solid ' + bd + ';background:' + bg + ';' + dash + '">' + inner + '</span>';
    }
    var pct = targetN ? Math.round(doneN / targetN * 100) : 0;
    return {
      grid: html,
      pct: pct,
      doneN: doneN,
      targetN: targetN
    };
  }

  App.action('habitLog', function (arg) {
    var i = +App._.arg1(arg);
    var h = (S().habits || [])[i];
    if (!h) return;
    var m = mapHTML(h);
    var rows = '';
    if (h.kind === 'count') {
      var last7 = '';
      for (var d = 6; d >= 0; d--) {
        var k = A.ymd(A.addDays(new Date(), -d));
        var v = val(h, k);
        last7 += '<span class="pill ' + (v >= (h.min || h.target || 1) ? 'p-low' : 'p-tag') + '" style="min-width:26px;justify-content:center">' + A.arNum(v) + '</span>';
      }
      rows = '<div style="margin-top:8px"><div class="muted" style="font-size:11.5px;font-weight:700;margin-bottom:5px">' + T('آخر ٧ أيام') + '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap">' + last7 + '</div></div>';
    }
    A.openSheet('<h3>' + esc(h.t) + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' +
        TF('{n} يوم مستهدف · {d} إنجاز · {p}%', { n: A.arNum(m.targetN), d: A.arNum(m.doneN), p: A.arNum(m.pct) }) +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(15,1fr);gap:4px;margin:6px 0 10px;direction:ltr">' + m.grid + '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.9">' +
        '<span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--teal);margin-left:4px"></span>' + T('إنجاز') +
        '<span style="display:inline-block;width:10px;height:10px;border-radius:3px;border:1.5px solid var(--line);margin:0 10px 0 4px"></span>' + T('فات') +
        '<span style="display:inline-block;width:10px;height:10px;border-radius:3px;border:1.5px dashed var(--line);background:var(--line);margin:0 10px 0 4px"></span>' + T('يوم مش مستهدف') +
      '</div>' +
      rows +
      '<button class="go ghost" style="margin-top:12px" data-act="habitSettings" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + T('إعدادات العادة') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet">' + T('تمام') + '</button>');
  });

  /* ٨.٣ الحد الأدنى + أيام الاستهداف */
  function openSettings(i) {
    var h = (S().habits || [])[i];
    if (!h) return;
    var week = (h.week && h.week.length && h.week.length < 7) ? h.week : [0, 1, 2, 3, 4, 5, 6];
    var days = [['الأحد', 0], ['الاثنين', 1], ['الثلاثاء', 2], ['الأربعاء', 3], ['الخميس', 4], ['الجمعة', 5], ['السبت', 6]];
    A.openSheet('<h3>' + T('إعدادات العادة') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + esc(h.t) + '</div>' +
      (h.kind === 'count' ?
        '<label class="ob-lbl">' + T('الهدف اليومي') + '</label>' +
        '<input class="ob-in" id="hbT" type="number" inputmode="numeric" min="1" value="' + (h.target || 1) + '">' +
        '<label class="ob-lbl" style="margin-top:10px">' + T('الحد الأدنى للاحتساب') + '</label>' +
        '<input class="ob-in" id="hbM" type="number" inputmode="numeric" min="0" value="' + (h.min || 0) + '" placeholder="' + T('اختياري') + '">' +
        '<div class="muted" style="font-size:11.5px;margin-top:6px">' + T('لو وصلت للحد الأدنى يتحسب اليوم إنجاز، حتى لو الهدف أكبر.') + '</div>'
        : '') +
      '<label class="ob-lbl" style="margin-top:12px">' + T('أيام الاستهداف') + '</label>' +
      '<div class="chips" style="flex-wrap:wrap">' +
        days.map(function (x) {
          var on = week.indexOf(x[1]) >= 0;
          return '<button class="chip hbw' + (on ? ' on' : '') + '" data-act="habitWeek" data-arg="' + App._.esc(JSON.stringify([i, x[1]])) + '">' + T(x[0]) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">' + T('الأيام اللي مش مختارة بتظهر منقّطة، ومش بتتحسب فايتة.') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="habitSettingsSave" data-arg="' + App._.esc(JSON.stringify([i])) + '">' + T('حفظ') + '</button>');
  }
  App.action('habitSettings', function (arg) { openSettings(+App._.arg1(arg)); });

  App.action('habitWeek', function (arg) {
    var a = JSON.parse(arg || '[]');
    var i = +a[0], wd = +a[1];
    var h = (S().habits || [])[i];
    if (!h) return;
    var week = (h.week && h.week.length && h.week.length < 7) ? h.week.slice() : [0, 1, 2, 3, 4, 5, 6];
    var at = week.indexOf(wd);
    if (at >= 0) week.splice(at, 1); else week.push(wd);
    if (!week.length) { A.toast(T('لازم يوم واحد على الأقل')); return; }
    h.week = week.sort();
    A.save();
    openSettings(i);   /* الشيت يتعاد بنفس الاختيارات الجديدة */
  });

  App.action('habitSettingsSave', function (arg) {
    var i = +App._.arg1(arg);
    var h = (S().habits || [])[i];
    if (!h) return;
    var tEl = document.getElementById('hbT'), mEl = document.getElementById('hbM');
    if (h.kind === 'count') {
      var t = parseInt((tEl || {}).value, 10);
      var m = parseInt((mEl || {}).value, 10);
      if (t > 0) h.target = t;
      h.min = (m > 0 && m < (h.target || 1)) ? m : 0;
    }
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظت الإعدادات'));
  });
})();

;
/* ==== p44-duas-pro.js ==== */
/* Khaled Yousry — الأدعية: تصنيف بالموقف، مجموعات شخصية، وجلسة قابلة للاستكمال.
   النصوص كلها من المستخدم نفسه — مفيش نص مأثور بنسب مصدر من هنا. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var SITS = ['سفر', 'كرب', 'طلب علم', 'استخارة', 'مرض', 'أخرى'];

  function list() {
    var s = S();
    if (!Array.isArray(s.duas)) s.duas = [];
    for (var i = 0; i < s.duas.length; i++) if (!Array.isArray(s.duas[i].tags)) s.duas[i].tags = [];
    return s.duas;
  }
  function groups() {
    var s = S();
    if (!Array.isArray(s.duaGroups)) s.duaGroups = [];
    return s.duaGroups;
  }
  function sess() {
    var s = S();
    if (!s.duaSession || typeof s.duaSession !== 'object') s.duaSession = { on: false, ids: [], done: {} };
    if (!Array.isArray(s.duaSession.ids)) s.duaSession.ids = [];
    if (!s.duaSession.done || typeof s.duaSession.done !== 'object') s.duaSession.done = {};
    return s.duaSession;
  }
  function byId(id) {
    var l = list();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function sessCount() {
    var x = sess(), n = 0;
    for (var i = 0; i < x.ids.length; i++) if (x.done[x.ids[i]]) n++;
    return { done: n, total: x.ids.length };
  }

  var filter = 'الكل';

  /* ---------- الشاشة ---------- */
  App.screens.duas = function () {
    var d = list();
    var shown = d.filter(function (x) { return filter === 'الكل' || (x.tags || []).indexOf(filter) >= 0; });
    var sc = sessCount();
    var h = '<div class="hdr"><div><div class="sub">' + TF('{n} دعاء محفوظ', { n: A.arNum(d.length) }) + '</div><h1>' + T('أدعيتي') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.icAdhkar + '</div></div>';

    /* شرائح المواقف */
    h += '<div class="chips" style="flex-wrap:wrap">' +
      ['الكل'].concat(SITS).map(function (x) {
        return '<button class="chip' + (filter === x ? ' on' : '') + '" data-act="duaFilter" data-arg="' + App._.esc(JSON.stringify([x])) + '">' + T(x) + '</button>';
      }).join('') + '</div>';

    /* الجلسة */
    if (sess().on && sc.total) {
      h += '<div class="card" style="background:var(--teal-tint)"><div class="card-h" style="margin-bottom:4px">' +
        '<h3 style="font-size:15px">' + T('جلسة الأدعية') + '</h3>' +
        '<span class="pill p-mid">' + A.arNum(sc.done) + '/' + A.arNum(sc.total) + '</span></div>' +
        '<div class="bar"><i style="width:' + (sc.total ? (sc.done / sc.total * 100).toFixed(0) : 0) + '%"></i></div>' +
        '<div style="display:flex;gap:8px;margin-top:10px">' +
          '<button class="btn-teal" style="flex:1.4" data-act="duaSessionOpen">' + TF('كمّل الجلسة ({a}/{b})', { a: A.arNum(sc.done), b: A.arNum(sc.total) }) + '</button>' +
          '<button class="btn-line" style="flex:1" data-act="duaSessionEnd">' + T('إنهاء') + '</button>' +
        '</div></div>';
    } else {
      h += '<button class="btn-teal" style="width:100%;margin-bottom:10px" data-act="duaSessionStart">' + T('ابدأ جلسة أدعية') + '</button>';
    }

    /* المجموعات */
    var g = groups();
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('مجموعاتي') + '</h3>' +
      '<button class="pill p-low" data-act="duaGroupNew">' + T('+ مجموعة') + '</button></div>';
    if (!g.length) {
      h += '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('اعمل مجموعة (مثال: أدعية السفر) وضيف فيها أدعيتك.') + '</div>';
    } else {
      for (var i = 0; i < g.length; i++) {
        h += '<div class="srow" style="gap:8px"><span style="flex:1;cursor:pointer;font-weight:700;font-size:13.5px" data-act="duaGroupOpen" data-arg="' + App._.esc(JSON.stringify([g[i].id])) + '">' +
          esc(g[i].name) + ' <span class="muted" style="font-weight:600;font-size:11.5px">· ' + A.arNum((g[i].ids || []).length) + '</span></span>' +
          '<button class="btn-line mini" data-act="duaGroupStart" data-arg="' + App._.esc(JSON.stringify([g[i].id])) + '">' + T('جلسة') + '</button>' +
          '<button class="btn-line mini" data-act="duaGroupDel" data-arg="' + App._.esc(JSON.stringify([g[i].id])) + '">' + T('حذف') + '</button></div>';
      }
    }
    h += '</div>';

    /* القائمة */
    var body = '';
    for (var k = 0; k < shown.length; k++) {
      var x = shown[k];
      var badges = (x.tags || []).map(function (tg) { return '<span class="pill p-tag" style="font-size:10.5px">' + esc(T(tg)) + '</span>'; }).join(' ');
      body += '<div class="card" style="padding:14px 16px;cursor:pointer" data-act="duaOpen" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">' +
        '<div class="card-h" style="margin-bottom:3px;align-items:flex-start"><h3 style="font-size:15.5px">' + esc(x.t) + '</h3>' +
        '<span class="pill p-low">' + esc(x.date || '') + '</span></div>' +
        (badges ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:4px">' + badges + '</div>' : '') +
        '<div class="muted" style="font-size:13px;line-height:1.8">' +
        esc(String(x.body || '').slice(0, 90)) + (String(x.body || '').length > 90 ? '…' : '') + '</div></div>';
    }
    if (!body) body = '<div class="card"><div class="empty">' + (filter === 'الكل' ? T('مفيش أدعية محفوظة بعد.') : T('مفيش أدعية بالموقف ده.')) + '</div></div>';

    h += '<button class="btn-teal" style="width:100%;margin:4px 0 10px" data-act="duaNew">' + T('دعاء جديد') + '</button>' + body + '<div style="height:14px"></div>';
    document.getElementById('s-duas').innerHTML = h;
  };

  /* ---------- الأفعال ---------- */
  App.action('duaFilter', function (arg) {
    filter = String(App._.arg1(arg) || 'الكل');
    A.render();
  });

  App.action('duaNew', function () {
    var chips = SITS.map(function (x) {
      return '<button class="chip" data-sit="' + x + '" data-act="duaTag" data-arg="' + App._.esc(JSON.stringify([x])) + '">' + T(x) + '</button>';
    }).join('');
    A.openSheet('<h3>' + T('دعاء جديد') + '</h3>' +
      '<input type="text" id="dqt" placeholder="' + T('عنوان الدعاء…') + '">' +
      '<textarea id="dqb" rows="5" placeholder="' + T('اكتب الدعاء…') + '" style="width:100%;margin-top:10px;font-family:inherit;font-size:14px;line-height:1.9;border:1px solid var(--line);border-radius:14px;padding:11px;background:var(--field);color:var(--ink)"></textarea>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('الموقف (تقدر تختار أكتر من واحد)') + '</label>' +
      '<div class="chips" style="flex-wrap:wrap" id="dqsits">' + chips + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="duaSave">' + T('حفظ') + '</button>');
    window.__duaTags = [];
  });

  App.action('duaTag', function (arg) {
    var x = String(App._.arg1(arg) || '');
    var arr = window.__duaTags || [];
    var at = arr.indexOf(x);
    if (at >= 0) arr.splice(at, 1); else arr.push(x);
    window.__duaTags = arr;
    var el = document.querySelector('[data-act="duaTag"][data-sit="' + x + '"]');
    if (el) el.classList.toggle('on', at < 0);
  });

  App.action('duaSave', function () {
    var t = (document.getElementById('dqt').value || '').trim();
    var b = (document.getElementById('dqb').value || '').trim();
    if (!t) { A.toast(T('اكتب عنوان للدعاء')); return; }
    if (!b) { A.toast(T('اكتب نص الدعاء')); return; }
    list().push({ id: A.id(), t: t, body: b, date: A.dateLabel(), tags: (window.__duaTags || []).slice() });
    window.__duaTags = [];
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظ الدعاء'));
  });

  App.action('duaOpen', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var x = byId(id);
    if (!x) return;
    var badges = (x.tags || []).map(function (tg) { return '<span class="pill p-tag" style="font-size:10.5px">' + esc(T(tg)) + '</span>'; }).join(' ');
    A.openSheet('<h3>' + esc(x.t) + '</h3>' +
      (badges ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px">' + badges + '</div>' : '') +
      '<div style="font-size:15px;line-height:2;white-space:pre-wrap;margin:6px 0 12px">' + esc(x.body) + '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-line" style="flex:1" data-act="duaTags" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('المواقف') + '</button>' +
        '<button class="btn-line" style="flex:1" data-act="duaAddGroup" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('ضيف لمجموعة') + '</button>' +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-top:8px">' +
        '<button class="btn-line" style="flex:1" data-act="duaDelete" data-arg="' + App._.esc(JSON.stringify([id])) + '">' + T('حذف') + '</button>' +
        '<button class="btn-line" style="flex:1" data-act="closeSheet">' + T('تمام') + '</button>' +
      '</div>');
  });

  App.action('duaTags', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var x = byId(id);
    if (!x) return;
    A.openSheet('<h3>' + T('مواقف الدعاء') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + esc(x.t) + '</div>' +
      '<div class="chips" style="flex-wrap:wrap">' +
        SITS.map(function (tg) {
          var on = (x.tags || []).indexOf(tg) >= 0;
          return '<button class="chip' + (on ? ' on' : '') + '" data-act="duaTagToggle" data-arg="' + App._.esc(JSON.stringify([id, tg])) + '">' + T(tg) + '</button>';
        }).join('') +
      '</div>' +
      '<button class="go" style="margin-top:12px" data-act="closeSheet">' + T('تمام') + '</button>');
  });
  App.action('duaTagToggle', function (arg) {
    var a = JSON.parse(arg || '[]');
    var x = byId(String(a[0]));
    if (!x) return;
    if (!Array.isArray(x.tags)) x.tags = [];
    var at = x.tags.indexOf(a[1]);
    if (at >= 0) x.tags.splice(at, 1); else x.tags.push(a[1]);
    A.save();
    var el = document.querySelector('[data-act="duaTagToggle"][data-arg*="' + a[1] + '"]');
    if (el) el.classList.toggle('on', at < 0);
  });

  App.action('duaDelete', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = S();
    s.duas = list().filter(function (x) { return x.id !== id; });
    (s.duaGroups || []).forEach(function (g) { g.ids = (g.ids || []).filter(function (k) { return k !== id; }); });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتشال الدعاء'));
  });

  /* ---------- المجموعات ---------- */
  App.action('duaGroupNew', function () {
    A.openSheet('<h3>' + T('مجموعة جديدة') + '</h3>' +
      '<label class="ob-lbl">' + T('اسم المجموعة') + '</label>' +
      '<input class="ob-in" id="dgN" type="text" placeholder="' + T('مثال: أدعية السفر') + '">' +
      '<button class="go" style="margin-top:12px" data-act="duaGroupCreate">' + T('حفظ') + '</button>');
  });
  App.action('duaGroupCreate', function () {
    var n = (document.getElementById('dgN').value || '').trim();
    if (!n) { A.toast(T('اكتب اسم للمجموعة')); return; }
    groups().push({ id: 'dg' + Date.now(), name: n, ids: [] });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتعملت المجموعة'));
  });
  App.action('duaGroupDel', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = S();
    s.duaGroups = groups().filter(function (g) { return g.id !== id; });
    A.save(); A.render(); A.toast(T('اتشالت المجموعة'));
  });
  App.action('duaGroupOpen', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g) return;
    var rows = '';
    for (var i = 0; i < (g.ids || []).length; i++) {
      var x = byId(g.ids[i]);
      if (!x) continue;
      rows += '<div class="srow" style="gap:8px;align-items:flex-start">' +
        '<span style="flex:1;cursor:pointer;font-size:13px;line-height:1.8" data-act="duaOpen" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">' + esc(x.t) + '</span>' +
        '<button class="btn-line mini" data-act="duaGroupRm" data-arg="' + App._.esc(JSON.stringify([g.id, x.id])) + '">' + T('شيل') + '</button></div>';
    }
    if (!rows) rows = '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('المجموعة فاضية. افتح دعاء واضغط «ضيف لمجموعة».') + '</div>';
    A.openSheet('<h3>' + esc(g.name) + '</h3>' + rows +
      '<button class="go" style="margin-top:12px" data-act="duaGroupStart" data-arg="' + App._.esc(JSON.stringify([g.id])) + '">' + T('ابدأ جلسة للمجموعة') + '</button>');
  });
  App.action('duaGroupRm', function (arg) {
    var a = JSON.parse(arg || '[]');
    var g = groups().filter(function (x) { return x.id === a[0]; })[0];
    if (!g) return;
    g.ids = (g.ids || []).filter(function (k) { return k !== a[1]; });
    A.save(); A.closeSheet(); A.render();
  });
  App.action('duaAddGroup', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups();
    if (!g.length) { A.toast(T('اعمل مجموعة الأول')); return; }
    A.openSheet('<h3>' + T('ضيف لمجموعة') + '</h3>' +
      g.map(function (x) {
        var has = (x.ids || []).indexOf(id) >= 0;
        return '<button class="btn-line" style="width:100%;margin-bottom:8px' + (has ? ';opacity:.55' : '') + '" data-act="duaAddToGroup" data-arg="' + App._.esc(JSON.stringify([x.id, id])) + '">' +
          esc(x.name) + (has ? ' · ' + T('موجود') : '') + '</button>';
      }).join(''));
  });
  App.action('duaAddToGroup', function (arg) {
    var a = JSON.parse(arg || '[]');
    var g = groups().filter(function (x) { return x.id === a[0]; })[0];
    if (!g) return;
    if (!Array.isArray(g.ids)) g.ids = [];
    if (g.ids.indexOf(a[1]) < 0) g.ids.push(a[1]);
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتضاف للمجموعة'));
  });

  /* ---------- الجلسة ---------- */
  function sessionShow() {
    var x = sess();
    if (!x.ids.length) { A.toast(T('مفيش أدعية في الجلسة')); return; }
    if (x.i == null || x.i < 0 || x.i >= x.ids.length) x.i = 0;
    var d = byId(x.ids[x.i]);
    if (!d) { x.ids.splice(x.i, 1); A.save(); if (!x.ids.length) { x.on = false; A.save(); A.render(); return; } return sessionShow(); }
    var n = sessCount();
    A.openSheet('<div class="card-h" style="margin-bottom:6px"><h3>' + TF('دعاء {a} من {b}', { a: A.arNum(x.i + 1), b: A.arNum(x.ids.length) }) + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(n.done) + '/' + A.arNum(n.total) + '</span></div>' +
      '<div style="font-weight:800;font-size:15px;margin-bottom:4px">' + esc(d.t) + '</div>' +
      '<div style="font-size:14.5px;line-height:2;white-space:pre-wrap;margin-bottom:12px">' + esc(d.body) + '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn-line" style="flex:1" data-act="duaSessionPrev">' + T('السابق') + '</button>' +
        '<button class="btn-teal" style="flex:1.3" data-act="duaSessionDone">' + (x.done[d.id] ? T('تم ✓') : T('تم')) + '</button>' +
        '<button class="btn-line" style="flex:1" data-act="duaSessionNext">' + T('التالي') + '</button>' +
      '</div>');
  }
  App.action('duaSessionStart', function () {
    var ids = list().map(function (x) { return x.id; });
    if (!ids.length) { A.toast(T('مفيش أدعية محفوظة')); return; }
    var s = S();
    s.duaSession = { on: true, ids: ids, done: {}, i: 0 };
    A.save(); A.render(); sessionShow();
  });
  App.action('duaSessionOpen', function () { sessionShow(); });
  App.action('duaSessionEnd', function () {
    S().duaSession = { on: false, ids: [], done: {}, i: 0 };
    A.save(); A.closeSheet(); A.render();
  });
  App.action('duaSessionNext', function () {
    var x = sess();
    if (x.i < x.ids.length - 1) x.i++; else { A.closeSheet(); A.toast(T('خلصت الجلسة')); x.on = false; A.save(); A.render(); return; }
    A.save(); sessionShow();
  });
  App.action('duaSessionPrev', function () {
    var x = sess();
    if (x.i > 0) x.i--;
    A.save(); sessionShow();
  });
  App.action('duaSessionDone', function () {
    var x = sess();
    var id = x.ids[x.i];
    x.done[id] = !x.done[id];
    A.save(); A.render();
    if (x.done[id] && x.i < x.ids.length - 1) x.i++;
    A.save(); sessionShow();
  });
  App.action('duaGroupStart', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var g = groups().filter(function (x) { return x.id === id; })[0];
    if (!g || !(g.ids || []).length) { A.toast(T('المجموعة فاضية')); return; }
    var s = S();
    s.duaSession = { on: true, ids: g.ids.slice(), done: {}, i: 0 };
    A.save(); A.closeSheet(); A.render(); sessionShow();
  });
})();

;
/* ==== p45-fast-pro.js ==== */
/* Khaled Yousry — الصيام والقضاء: تسجيل من غير استبدال صامت، تقويم شهري
   بنقاط ملوّنة، وتقرير رصيد. الأعداد كلها من إدخال المستخدم — مفيش عدد
   أيام واجبة بيفترضه الموقع. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var STATE = {
    fasted: { lbl: 'صمت تطوّعًا', short: 'تطوّع', color: 'var(--teal)' },
    qada: { lbl: 'صمت قضاءً', short: 'قضاء', color: '#C9A227' },
    broke: { lbl: 'أفطرت', short: 'أفطرت', color: '#9AA0A6' }
  };

  function st() {
    var s = S();
    if (!s.fast || typeof s.fast !== 'object') s.fast = {};
    var f = s.fast;
    if (!f.log || typeof f.log !== 'object') f.log = {};
    if (typeof f.qada !== 'number') f.qada = 0;
    return f;
  }
  function count(kind) {
    var f = st(), n = 0;
    for (var k in f.log) if (f.log[k] === kind) n++;
    return n;
  }
  function countMonth(kind, d0) {
    var f = st(), n = 0;
    for (var k in f.log) {
      if (f.log[k] !== kind) continue;
      var dt = new Date(k + 'T12:00:00');
      if (dt.getFullYear() === d0.getFullYear() && dt.getMonth() === d0.getMonth()) n++;
    }
    return n;
  }
  function lastLog() {
    var f = st(), best = '';
    for (var k in f.log) if (k > best) best = k;
    return best ? { d: best, v: f.log[best] } : null;
  }
  var monthShift = 0;

  function monthTitle(d) {
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return T(months[d.getMonth()]) + ' ' + A.arNum(d.getFullYear());
  }

  function calendarHTML() {
    var f = st();
    var base = new Date();
    var d0 = new Date(base.getFullYear(), base.getMonth() + monthShift, 1);
    var first = d0.getDay();                    /* 0 = الأحد */
    var days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    var todayKey = A.today();
    var h = '<div class="card"><div class="card-h" style="align-items:center">' +
      '<button class="mini-ic" data-act="fastMonth" data-arg="[-1]" aria-label="' + T('الشهر السابق') + '">‹</button>' +
      '<h3 style="font-size:15px">' + esc(monthTitle(d0)) + '</h3>' +
      '<button class="mini-ic" data-act="fastMonth" data-arg="[1]" aria-label="' + T('الشهر التالي') + '">›</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:10.5px;color:var(--muted2);font-weight:700;margin-bottom:4px">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<div>' + T(A.dayLetter(i)) + '</div>'; }).join('') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">';
    for (var e = 0; e < first; e++) h += '<div></div>';
    for (var day = 1; day <= days; day++) {
      var dt = new Date(d0.getFullYear(), d0.getMonth(), day);
      var k = A.ymd(dt);
      var v = f.log[k] || '';
      var col = v ? STATE[v].color : 'transparent';
      var isToday = k === todayKey;
      h += '<button data-act="fastDay" data-arg="' + App._.esc(JSON.stringify([k])) + '" ' +
        'style="position:relative;aspect-ratio:1;border-radius:10px;border:1px solid ' + (isToday ? 'var(--teal)' : 'var(--line)') + ';background:var(--card);font-family:inherit;font-size:12px;font-weight:700;color:var(--ink);display:flex;align-items:center;justify-content:center;padding:0">' +
        A.arNum(day) +
        '<span style="position:absolute;bottom:3px;left:50%;transform:translateX(-50%);width:5px;height:5px;border-radius:50%;background:' + col + '"></span></button>';
    }
    h += '</div>' +
      '<div class="muted" style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;margin-top:8px">' +
        '<span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + STATE.fasted.color + ';margin-left:4px"></i>' + T('تطوّع') + '</span>' +
        '<span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + STATE.qada.color + ';margin-left:4px"></i>' + T('قضاء') + '</span>' +
        '<span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + STATE.broke.color + ';margin-left:4px"></i>' + T('أفطرت') + '</span>' +
      '</div></div>';
    return h;
  }

  App.screens.fast = function () {
    var f = st(), t = A.today(), td = f.log[t] || '';
    var qLeft = Math.max(0, (f.qada || 0) - count('qada'));
    var up = upcoming();
    var last = lastLog();
    var thisMonth = new Date();

    var upHTML = '';
    for (var j = 0; j < up.length; j++) {
      var u = up[j];
      upHTML += '<div class="srow"><span>' + A.dateLabel(u.dt) +
        '<span class="muted" style="font-size:11.5px;display:block">' + A.hijriLabel(u.dt) + '</span></span>' +
        '<span style="display:flex;gap:5px;flex-wrap:wrap">' +
        u.tags.map(function (x) { return '<span class="pill p-low" style="font-size:10.5px">' + esc(x) + '</span>'; }).join('') +
        '</span></div>';
    }
    if (!upHTML) upHTML = '<div class="empty">' + T('مفيش أيام قريبة.') + '</div>';

    var h = '<div class="hdr"><div><div class="sub">' + A.hijriLabel(new Date()) + ' · ' + A.dateLabel() + '</div><h1>' + T('الصيام والقضاء') + '</h1></div>' +
      '<div class="round-btn">' + A.IC.moon + '</div></div>';

    h += '<div class="card"><div class="card-h"><h3>' + T('اليوم') + '</h3>' +
      '<span class="pill ' + (td === 'fasted' ? 'p-low' : (td === 'broke' ? 'p-high' : 'p-mid')) + '">' +
      (td ? T(STATE[td].lbl) : T('لم يُسجَّل')) + '</span></div>' +
      '<div style="display:flex;gap:7px">' +
        ['fasted', 'qada', 'broke'].map(function (k) {
          return '<button class="' + (td === k ? 'btn-teal' : 'btn-line') + '" style="flex:1;padding:11px 4px;font-size:12.5px" data-act="fastPick" data-arg="' + App._.esc(JSON.stringify([t, k])) + '">' + T(STATE[k].lbl) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.7;margin-top:8px">' + T('أي يوم بتختاره بيفتح لك حالته الحالية الأول قبل ما تغيّرها.') + '</div></div>';

    h += calendarHTML();

    /* تقرير الرصيد */
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('رصيد القضاء') + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(qLeft) + ' ' + T('متبقي') + '</span></div>' +
      '<div class="srow"><span>' + T('أيام القضاء المُدخلة') + '</span><b>' + A.arNum(f.qada || 0) + '</b></div>' +
      '<div class="srow"><span>' + T('مسجّلة قضاءً') + '</span><b>' + A.arNum(count('qada')) + '</b></div>' +
      '<div class="srow"><span>' + T('المتبقي') + '</span><b style="color:var(--teal)">' + A.arNum(qLeft) + '</b></div>' +
      '<div class="srow"><span>' + T('صمت تطوّعًا (الإجمالي)') + '</span><b>' + A.arNum(count('fasted')) + '</b></div>' +
      '<div class="srow"><span>' + T('صمت تطوّعًا (هذا الشهر)') + '</span><b>' + A.arNum(countMonth('fasted', thisMonth)) + '</b></div>' +
      '<div class="srow"><span>' + T('أفطرت') + '</span><b>' + A.arNum(count('broke')) + '</b></div>' +
      '<div class="srow"><span>' + T('آخر تسجيل') + '</span><b>' + (last ? A.dateLabel(new Date(last.d + 'T12:00:00')) + ' · ' + T(STATE[last.v].short) : '—') + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
        '<button class="btn-line" style="flex:1" data-act="fastQada" data-arg="[-1]">− ' + T('يوم') + '</button>' +
        '<button class="btn-teal" style="flex:1.4" data-act="fastQada" data-arg="[1]">+ ' + T('يوم') + '</button>' +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;line-height:1.8;margin-top:10px">' + T('العدّاد بيتعدّل بإيدك؛ الموقع مش بيفترض عدد أيام عليك.') + '</div></div>';

    h += '<div class="card"><div class="card-h"><h3>' + T('أيام الصيام القادمة') + '</h3>' +
      '<span class="pill p-mid">' + A.arNum(up.length) + '</span></div>' + upHTML +
      '<div class="hint">' + T('التاريخ الهجري من تقويم أم القرى في جهازك عند توفره، وإلا من الحساب الجدولي؛ وقد يختلف يومًا عن رؤية الهلال.') + '</div></div>' +
      '<div style="height:14px"></div>';

    document.getElementById('s-fast').innerHTML = h;
  };

  /* الأيام القادمة ذات الفضل */
  function upcoming() {
    var out = [], now = new Date();
    for (var i = 0; i < 75 && out.length < 6; i++) {
      var dt = A.addDays(now, i), h = A.hijri(dt);
      if (h.m === 9) continue;
      var tags = [], wd = dt.getDay();
      if (wd === 1) tags.push('الاثنين');
      if (wd === 4) tags.push('الخميس');
      if (h.d >= 13 && h.d <= 15) tags.push('الأيام البيض');
      if (h.m === 12 && h.d === 9) tags.push('يوم عرفة');
      if (h.m === 1 && h.d === 10) tags.push('عاشوراء');
      if (h.m === 10 && h.d >= 2 && h.d <= 7) tags.push('ست من شوال');
      if (!tags.length) continue;
      out.push({ dt: dt, h: h, tags: tags });
    }
    return out;
  }

  /* ---------- الأفعال ---------- */
  function daySheet(k) {
    var f = st(), v = f.log[k] || '';
    var dt = new Date(k + 'T12:00:00');
    A.openSheet('<h3>' + A.dateLabel(dt) + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + A.hijriLabel(dt) + '</div>' +
      '<div style="font-size:13.5px;margin-bottom:10px">' + T('مسجّل حاليًا:') + ' <b>' + (v ? T(STATE[v].lbl) : T('لا شيء')) + '</b></div>' +
      ['fasted', 'qada', 'broke'].map(function (x) {
        return '<button class="' + (v === x ? 'btn-teal' : 'btn-line') + '" style="width:100%;margin-bottom:8px" data-act="fastPick" data-arg="' + App._.esc(JSON.stringify([k, x])) + '">' + T(STATE[x].lbl) + '</button>';
      }).join('') +
      (v ? '<button class="btn-line" style="width:100%;color:#C4574A" data-act="fastPick" data-arg="' + App._.esc(JSON.stringify([k, ''])) + '">' + T('امسح التسجيل') + '</button>' : '') +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet">' + T('تمام') + '</button>');
  }
  App.action('fastDay', function (arg) { daySheet(String(App._.arg1(arg) || '')); });

  App.action('fastPick', function (arg) {
    var a = JSON.parse(arg || '[]');
    var k = String(a[0]), v = String(a[1] || '');
    var f = st();
    if (!k) return;
    if (v) f.log[k] = v; else delete f.log[k];
    A.save(); A.closeSheet(); A.render();
    A.toast(v ? TF('اتسجّل: {x}', { x: T(STATE[v].lbl) }) : T('اتمسح التسجيل'));
  });

  App.action('fastMonth', function (arg) {
    monthShift += (+App._.arg1(arg) || 0);
    if (monthShift > 6) monthShift = 6;
    if (monthShift < -24) monthShift = -24;
    A.render();
  });

  App.fastQada = function (n) {
    var f = st();
    f.qada = Math.max(0, (f.qada || 0) + n);
    A.save(); A.render();
  };
})();

;
/* ==== p46-expenses-pro.js ==== */
/* Khaled Yousry — المصروفات: معاملة في خطوتين، ميزانية لكل تصنيف، ومعاملات
   متكررة بتتسجّل مرة واحدة في الشهر. المبالغ بتتخزن عدد صحيح بالقروش
   (amountMinor) والجمع كله بيه — مفيش عشري بيتراكم. */
(function () {
  'use strict';
  var App = window.App;
  var A = App._;
  function S() { return A.state(); }
  function T(x) { return A.t(x); }
  function TF(x, v) { return A.tf(x, v); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }

  var CATS = [
    ['أكل', 'طعام', '#E06B5B'],
    ['مواصلات', 'تنقّل', '#2A8C70'],
    ['بيت', 'منزل', '#C99A34'],
    ['شغل', 'عمل', '#5C6F67'],
    ['تاني', 'أخرى', '#8C9A93']
  ];
  var METHODS = ['كاش', 'محفظة', 'بطاقة', 'تحويل'];

  function catName(c) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][1]; return c; }
  function catColor(c) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][2]; return '#8C9A93'; }

  /* ترحيل مرة واحدة: أي معاملة قديمة بالجنيه العشري تتحوّل لقروش صحيحة */
  function migrate() {
    var s = S();
    if (!Array.isArray(s.expenses)) s.expenses = [];
    for (var i = 0; i < s.expenses.length; i++) {
      var e = s.expenses[i];
      if (typeof e.amountMinor !== 'number') {
        var v = typeof e.amount === 'number' ? e.amount : parseFloat(e.amount) || 0;
        e.amountMinor = Math.round(v * 100);
        delete e.amount;
      }
    }
    if (!s.settings) s.settings = {};
    if (!s.settings.budgets || typeof s.settings.budgets !== 'object') s.settings.budgets = {};
    if (!Array.isArray(s.recurring)) s.recurring = [];
    return s;
  }
  /* بيقرأ أرقام عربية أو لاتينية، والفاصلة العشرية بأي شكل */
  function toNum(v) {
    var t = String(v == null ? '' : v).trim();
    t = t.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 1632); });
    t = t.replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 1776); });
    t = t.replace(/[\u066B\u066C\u060C\u2018\u2019,]/g, '.');
    return parseFloat(t) || 0;
  }
  function minor(v) { return Math.round(toNum(v) * 100); }
  function money(m) {
    var x = (m || 0) / 100;
    /* النقطة العادية مقصودة: الفاصلة العربية «٫» مش موجودة في خط الواجهة فبتختفي */
    var str = (Math.round(x * 100) / 100).toFixed(2).replace(/\.00$/, '');
    return A.arNum(str) + ' ' + T('ج.م');
  }
  function monthKey(d) { return String(d || '').slice(0, 7); }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function monthTitle(d) { return T(MONTHS[d.getMonth()]) + ' ' + A.arNum(d.getFullYear()); }
  var shift = 0, filter = 'month';

  function viewMonth() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth() + shift, 1);
  }
  function totals(vm) {
    var s = migrate(), mk = A.ymd(vm).slice(0, 7);
    var out = { spend: 0, byCat: {}, count: 0, today: 0, mk: mk };
    var t = A.today();
    for (var i = 0; i < s.expenses.length; i++) {
      var e = s.expenses[i];
      if (monthKey(e.date) !== mk) continue;
      out.spend += e.amountMinor || 0;
      out.count++;
      out.byCat[e.cat] = (out.byCat[e.cat] || 0) + (e.amountMinor || 0);
      if (e.date === t) out.today += e.amountMinor || 0;
    }
    var budget = s.settings.budgetMinor;
    if (typeof budget !== 'number') budget = minor(s.settings.budget || 0);
    out.budget = budget || 0;
    out.left = out.budget - out.spend;
    out.pct = out.budget ? out.spend / out.budget : 0;
    var dim = new Date(vm.getFullYear(), vm.getMonth() + 1, 0).getDate();
    var isThis = shift === 0;
    var gone = isThis ? new Date().getDate() : dim;
    out.leftDays = Math.max(0, dim - gone);
    out.perDayLeft = (out.leftDays > 0 && out.left > 0) ? Math.round(out.left / out.leftDays) : 0;
    return out;
  }

  /* ---------- الشاشة ---------- */
  App.screens.expenses = function () {
    var s = migrate(), vm = viewMonth(), tt = totals(vm);
    var over = tt.budget && tt.spend > tt.budget;

    var h = '<div class="hdr"><div><div class="sub">' + A.arNum(s.expenses.length) + ' ' + T('عملية') + ' · ' + esc(monthTitle(vm)) + '</div>' +
      '<h1>' + T('المصروفات') + '</h1></div><div class="round-btn">' + A.IC.wallet + '</div></div>';

    /* الموجز: كله من نفس المصدر */
    h += '<div class="hero" style="padding:18px">' +
      '<div class="hero-top"><div><div class="lbl">' + T('مصروف الشهر') + '</div>' +
      '<div class="name" style="font-size:26px">' + money(tt.spend) + '</div>' +
      '<div class="time" style="font-size:13.5px">' + (shift === 0 ? T('اليوم') + ': ' + money(tt.today) : TF('{n} عملية', { n: A.arNum(tt.count) })) + '</div></div>' +
      '<div style="opacity:.9">' + A.IC.wallet.replace('<svg', '<svg width="44" height="44"') + '</div></div>' +
      (tt.budget ?
        '<div style="position:relative;z-index:1;margin-top:12px">' +
          '<div class="bar" style="background:rgba(255,255,255,.22);margin-top:0"><i style="width:' + Math.max(2, Math.min(100, tt.pct * 100)).toFixed(1) + '%;background:' + (over ? '#FFB4A8' : '#F2C96D') + '"></i></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-top:6px;opacity:.95">' +
            '<span>' + (over ? T('تجاوزت الميزانية بـ') + ' ' + money(-tt.left) : T('متبقٍّ من الميزانية') + ' ' + money(tt.left)) + '</span>' +
            '<span>' + A.arNum((tt.pct * 100) < 10 ? (tt.pct * 100).toFixed(1) : String(Math.round(tt.pct * 100))) + '٪</span></div>' +
          (!over && tt.perDayLeft ? '<div style="font-size:11.5px;opacity:.85;margin-top:3px">' + T('المعدّل اليومي المسموح') + ': ' + money(tt.perDayLeft) + '</div>' : '') +
        '</div>'
        : '<div style="position:relative;z-index:1;margin-top:10px;font-size:12px;opacity:.9">' + T('حدّد ميزانية الشهر تحت') + '</div>') +
      '</div>';

    /* تنقّل الشهور */
    h += '<div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px">' +
      '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft);font-size:20px;font-weight:800;color:var(--ink)" data-act="expMonth" data-arg="[-1]">‹</button>' +
      '<div style="text-align:center"><div style="font-size:14.5px;font-weight:800">' + esc(monthTitle(vm)) + '</div>' +
      '<div class="muted" style="font-size:11px">' + A.arNum(tt.count) + ' ' + T('عملية') + '</div></div>' +
      '<button class="round-btn" style="width:38px;height:38px;box-shadow:none;background:var(--soft);font-size:20px;font-weight:800;color:var(--ink)' + (shift === 0 ? ';opacity:.4' : '') + '" data-act="expMonth" data-arg="[1]">›</button>' +
      '</div>';

    /* ميزانية الشهر */
    h += '<div class="card"><div class="srow"><span>' + T('ميزانية الشهر') + '</span>' +
      '<span style="display:flex;align-items:center;gap:8px">' +
      '<input type="text" inputmode="decimal" value="' + (tt.budget ? A.arNum((tt.budget / 100).toFixed(tt.budget % 100 ? 2 : 0)) : '') + '" placeholder="' + A.arNum(3000) + '" ' +
      'style="width:110px;border:1px solid var(--line);border-radius:12px;padding:8px;font-family:inherit;font-size:14px;background:var(--field);color:var(--ink);text-align:center" ' +
      'data-act="expBudget" data-arg="[]" onchange="App.setBudget(this.value)"><span class="muted" style="font-size:12px">' + T('ج.م') + '</span></span></div></div>';

    /* ميزانية كل تصنيف */
    var bars = '';
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i][0];
      var spent = tt.byCat[c] || 0;
      var bud = s.settings.budgets[c] || 0;
      var p = bud ? spent / bud : 0;
      var isOver = bud && spent > bud;
      bars += '<div style="margin-top:11px">' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;align-items:center;gap:8px">' +
          '<span>' + T(CATS[i][1]) + '</span>' +
          '<span style="display:flex;align-items:center;gap:6px">' +
            '<b style="color:' + (isOver ? '#C4574A' : 'var(--ink)') + '">' + money(spent) + '</b>' +
            '<input type="text" inputmode="decimal" value="' + (bud ? A.arNum((bud / 100).toFixed(bud % 100 ? 2 : 0)) : '') + '" placeholder="' + T('حد') + '" ' +
              'style="width:74px;border:1px solid var(--line);border-radius:10px;padding:5px;font-family:inherit;font-size:12px;background:var(--field);color:var(--ink);text-align:center" ' +
              'onchange="App.setCatBudget(\'' + c + '\', this.value)">' +
          '</span></div>' +
        '<div class="bar" style="margin-top:5px"><i style="width:' + (bud ? Math.max(2, Math.min(100, p * 100)).toFixed(1) : 0) + '%;background:' + (isOver ? '#C4574A' : catColor(c)) + '"></i></div>' +
        (isOver ? '<div style="font-size:11px;color:#C4574A;margin-top:3px">' + T('تجاوزت حد') + ' ' + money(spent - bud) + '</div>' : '') +
      '</div>';
    }
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('ميزانية التصنيفات') + '</h3>' +
      '<span class="pill p-low">' + T('شهري') + '</span></div>' + bars + '</div>';

    /* المعاملات المتكررة */
    var rec = s.recurring, recH = '';
    var thisMk = A.today().slice(0, 7);
    for (var r = 0; r < rec.length; r++) {
      var x = rec[r];
      var done = x.lastRun === thisMk;
      recH += '<div class="srow" style="gap:8px"><span style="flex:1">' + esc(x.name) +
        '<div class="muted" style="font-size:11.5px">' + T(catName(x.cat)) + ' · ' + money(x.amountMinor) +
        (x.day ? ' · ' + TF('يوم {d}', { d: A.arNum(x.day) }) : '') + '</div></span>' +
        '<button class="' + (done ? 'btn-line' : 'btn-teal') + ' mini" style="min-width:96px' + (done ? ';opacity:.5' : '') + '" data-act="recRun" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">' +
        (done ? T('اتسجّل') : T('سجّل المستحق')) + '</button>' +
        '<button class="task-more" data-act="recDel" data-arg="' + App._.esc(JSON.stringify([x.id])) + '">×</button></div>';
    }
    h += '<div class="card"><div class="card-h"><h3 style="font-size:15px">' + T('معاملات متكررة') + '</h3>' +
      '<button class="pill p-low" data-act="recNew">' + T('+ متكرر') + '</button></div>' +
      (recH || '<div class="muted" style="font-size:12.5px;line-height:1.9">' + T('ضيف مصروف ثابت (إيجار، اشتراك) وتسجّله بضغطة مرة واحدة كل شهر.') + '</div>') +
      '</div>';

    /* القائمة */
    var mk = A.ymd(vm).slice(0, 7);
    var rows = '';
    var arr = s.expenses.filter(function (e) { return filter === 'all' || monthKey(e.date) === mk; });
    for (var j = 0; j < arr.length; j++) {
      var e = arr[j];
      var dl = e.date === A.today() ? T('اليوم') : A.dateLabel(new Date(e.date + 'T12:00:00'));
      rows += '<div class="task" style="align-items:center">' +
        '<div class="txt"><div style="font-weight:700">' + esc(e.note || T(catName(e.cat))) + '</div>' +
        '<div class="task-meta"><span>' + esc(dl) + '</span><span>·</span>' +
        '<span class="pill p-tag">' + T(catName(e.cat)) + '</span>' +
        (e.method ? '<span class="muted" style="font-size:11px">· ' + T(e.method) + '</span>' : '') + '</div></div>' +
        '<div style="font-weight:800;font-size:14px;white-space:nowrap">' + money(e.amountMinor) + '</div>' +
        '<button class="task-more" data-act="expDelete" data-arg="' + App._.esc(JSON.stringify([e.id])) + '" aria-label="' + T('حذف') + '">×</button>' +
        '</div>';
    }
    if (!rows) rows = A.emptyAct(T('لا توجد مصروفات في هذا الشهر.'), T('اضغط + لتسجيل أول مصروف.'), T('تسجيل مصروف'), 'App.addExpenseSheet()');

    h += '<button class="btn-teal" style="width:100%;margin-bottom:10px" data-act="expAdd">' + T('مصروف جديد') + '</button>' +
      '<div class="chips">' +
      '<button class="chip' + (filter === 'month' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;month&quot;]">' + T('شهر واحد') + '</button>' +
      '<button class="chip' + (filter === 'all' ? ' on' : '') + '" data-act="expFilter" data-arg="[&quot;all&quot;]">' + T('كل الفترات') + '</button>' +
      '</div>' +
      '<div class="card" style="padding:6px 16px">' + rows + '</div>' +
      '<div style="height:14px"></div>';

    document.getElementById('s-expenses').innerHTML = h;
    /* القاعدة: مفيش زرار عايم فوق المحتوى — الإضافة من زرار في الشاشة نفسها */
    var fab = document.getElementById('fab');
    if (fab) fab.style.display = 'none';
  };

  /* ---------- معاملة في خطوتين ---------- */
  var draft = { amount: '', cat: 'أكل', date: '', method: 'كاش', note: '' };

  App.action('expAdd', function () { App.addExpenseSheet(); });

  App.addExpenseSheet = function () {
    draft = { amount: '', cat: 'أكل', date: A.today(), method: 'كاش', note: '' };
    A.openSheet('<h3>' + T('مصروف جديد') + '</h3>' +
      '<label class="ob-lbl">' + T('المبلغ') + '</label>' +
      '<input class="ob-in" id="exa" type="number" inputmode="decimal" placeholder="0.00">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('التصنيف') + '</label>' +
      '<div class="row2" id="exCats">' + CATS.map(function (c, i) {
        return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-c="' + c[0] + '" data-act="pickExpCat" data-arg="[&quot;@el&quot;]">' + T(c[1]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" style="margin-top:12px" data-act="expStep2">' + T('التالي') + '</button>');
    setTimeout(function () { var el = document.getElementById('exa'); if (el) el.focus(); }, 60);
  };

  App.pickExpCat = function (b) {
    draft.cat = b.getAttribute('data-c');
    var all = document.querySelectorAll('#exCats .opt');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    b.classList.add('on');
  };

  App.action('expStep2', function () {
    var v = parseFloat((document.getElementById('exa').value || '').replace(',', '.'));
    if (!v || v <= 0) { A.toast(T('اكتب المبلغ')); return; }
    draft.amount = v;
    A.openSheet('<h3>' + T('تفاصيل إضافية') + '</h3>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:8px">' + money(minor(v)) + ' · ' + T(catName(draft.cat)) + '</div>' +
      '<label class="ob-lbl">' + T('التاريخ') + '</label>' +
      '<input class="ob-in" id="exd" type="text" dir="ltr" value="' + esc(draft.date) + '" placeholder="2026-12-24">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('طريقة الدفع') + '</label>' +
      '<div class="chips" id="exM">' + METHODS.map(function (m) {
        return '<button class="chip' + (draft.method === m ? ' on' : '') + '" data-act="expMethod" data-arg="' + App._.esc(JSON.stringify([m])) + '">' + T(m) + '</button>';
      }).join('') + '</div>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('ملاحظة (اختياري)') + '</label>' +
      '<input class="ob-in" id="exn" type="text" placeholder="' + T('فيمَ أُنفِق؟') + '">' +
      '<button class="go" style="margin-top:12px" data-act="saveExpense">' + T('حفظ') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="expStep1">' + T('رجوع') + '</button>');
  });
  App.action('expStep1', function () { App.addExpenseSheet(); });
  App.action('expMethod', function (arg) {
    draft.method = String(App._.arg1(arg) || 'كاش');
    var all = document.querySelectorAll('#exM .chip');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i].textContent.trim() === T(draft.method));
  });

  App.saveExpense = function () {
    var dEl = document.getElementById('exd');
    var d = dEl ? (dEl.value || '').trim() : A.today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { A.toast(T('التاريخ بالشكل 2026-12-24')); return; }
    var noteEl = document.getElementById('exn');
    var s = migrate();
    s.expenses.unshift({
      id: A.id(), amountMinor: minor(draft.amount), cat: draft.cat,
      method: draft.method, note: noteEl ? (noteEl.value || '').trim() : '', date: d
    });
    A.save(); A.closeSheet(); A.render();
    var tt = totals(viewMonth());
    if (tt.budget && tt.spend > tt.budget) A.toast(T('تنبيه: تجاوزت ميزانية الشهر'));
    else A.toast(T('تم التسجيل'));
  };

  /* ---------- الأفعال ---------- */
  App.setBudget = function (v) {
    var s = migrate();
    s.settings.budgetMinor = minor(v);
    s.settings.budget = (s.settings.budgetMinor || 0) / 100;
    A.save(); A.render();
  };
  App.setCatBudget = function (c, v) {
    var s = migrate();
    s.settings.budgets[c] = minor(v);
    A.save(); A.render();
  };
  App.action('expMonth', function (arg) {
    shift += (+App._.arg1(arg) || 0);
    if (shift > 0) shift = 0;
    if (shift < -24) shift = -24;
    A.render();
  });
  App.action('expFilter', function (arg) {
    filter = String(App._.arg1(arg) || 'month');
    A.render();
  });
  App.action('expDelete', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = migrate();
    s.expenses = s.expenses.filter(function (e) { return e.id !== id; });
    A.save(); A.render(); A.toast(T('اتحذف'));
  });

  /* ---------- المتكرر ---------- */
  App.action('recNew', function () {
    A.openSheet('<h3>' + T('مصروف متكرر') + '</h3>' +
      '<label class="ob-lbl">' + T('الاسم') + '</label>' +
      '<input class="ob-in" id="rcN" type="text" placeholder="' + T('مثال: الإيجار') + '">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('المبلغ') + '</label>' +
      '<input class="ob-in" id="rcA" type="number" inputmode="decimal" placeholder="0.00">' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('التصنيف') + '</label>' +
      '<div class="chips" id="rcC">' + CATS.map(function (c, i) {
        return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-act="recCat" data-arg="' + App._.esc(JSON.stringify([c[0]])) + '">' + T(c[1]) + '</button>';
      }).join('') + '</div>' +
      '<label class="ob-lbl" style="margin-top:10px">' + T('يوم الاستحقاق في الشهر') + '</label>' +
      '<input class="ob-in" id="rcD" type="number" inputmode="numeric" min="1" max="31" value="1">' +
      '<button class="go" style="margin-top:12px" data-act="recSave">' + T('حفظ') + '</button>');
    window.__recCat = 'أكل';
  });
  App.action('recCat', function (arg) {
    window.__recCat = String(App._.arg1(arg) || 'أكل');
    var all = document.querySelectorAll('#rcC .chip');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i].textContent.trim() === T(window.__recCat === 'أكل' ? 'طعام' : catName(window.__recCat)));
  });
  App.action('recSave', function () {
    var n = (document.getElementById('rcN').value || '').trim();
    var v = parseFloat(document.getElementById('rcA').value || '');
    var d = parseInt(document.getElementById('rcD').value || '1', 10);
    if (!n) { A.toast(T('اكتب اسم')); return; }
    if (!v || v <= 0) { A.toast(T('اكتب المبلغ')); return; }
    var s = migrate();
    s.recurring.push({ id: 'r' + Date.now(), name: n, amountMinor: minor(v), cat: window.__recCat || 'أكل', day: Math.min(31, Math.max(1, d || 1)), lastRun: '' });
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظ'));
  });
  App.action('recRun', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = migrate();
    var x = s.recurring.filter(function (r) { return r.id === id; })[0];
    if (!x) return;
    var mk = A.today().slice(0, 7);
    if (x.lastRun === mk) { A.toast(T('اتسجّل الشهر ده')); return; }
    var day = Math.min(new Date().getDate(), 28);
    var date = mk + '-' + (day < 10 ? '0' + day : day);
    s.expenses.unshift({ id: A.id(), amountMinor: x.amountMinor, cat: x.cat, method: 'كاش', note: x.name, date: date });
    x.lastRun = mk;
    A.save(); A.render(); A.toast(TF('اتسجّل {n}', { n: x.name }));
  });
  App.action('recDel', function (arg) {
    var id = String(App._.arg1(arg) || '');
    var s = migrate();
    s.recurring = s.recurring.filter(function (r) { return r.id !== id; });
    A.save(); A.render();
  });
})();

;
/* ==== p47-life-pro.js ==== */
/* Khaled Yousry — أهدافي (المخطط الموحّد مع التطبيق).
   ------------------------------------------------------------------
   شكل الهدف:  {id, title, type:'daily'|'weekly'|'monthly'|'secondary'|'life',
                target, done, unit, steps:[{id,text,done}], createdAt, archivedAt?}
   شكل القسم:  goalSections[type] = {log:[{id,ts,kind,text}],
                                     notes:[{id,ts,text}],
                                     plan:[{id,text,done}],
                                     points:[{d:'YYYY-MM-DD',p:number}]}
   البيانات القديمة (t / now / kind / side / steps[].t / hist / notes[].t) بتترحّل
   تلقائيًا أول ما الملف يتحمّل، مرة واحدة، وتتحفظ.
   الملف ده بيملك: شاشة أهدافي + كل أفعال الأهداف + سجل الأقسام.
   التبويبات الأربعة في p49-goal-sections.js. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  var TYPES = ['daily', 'weekly', 'monthly', 'secondary', 'life'];
  var LABEL = { daily: 'أهداف يومية', weekly: 'أهداف أسبوعية', monthly: 'أهداف شهرية', secondary: 'أهداف ثانوية', life: 'أهداف العمر' };
  var ONELABEL = { daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', secondary: 'ثانوي', life: 'هدف عمر' };
  var LOG_CAP = 500;          /* سقف السجل لكل قسم لوحده */

  function typeOf(g) {
    var t = g && g.type;
    if (t === 'side') t = 'secondary';            /* الاسم القديم */
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i] === t) return t;
    return 'secondary';
  }
  function goalPct(g) {
    var tg = Math.max(0, +g.target || 0);
    if (!tg) return 0;
    var p = (+g.done || 0) / tg * 100;
    return Math.max(0, Math.min(100, Math.round(p)));
  }
  function liveGoals() {
    var s = S(), out = [];
    for (var i = 0; i < (s.goals || []).length; i++) if (!s.goals[i].archivedAt) out.push(s.goals[i]);
    return out;
  }
  function goalsOf(type) {
    var all = liveGoals(), out = [];
    for (var i = 0; i < all.length; i++) if (typeOf(all[i]) === type) out.push(all[i]);
    return out;
  }
  function goalById(gid) {
    var g = S().goals || [];
    for (var i = 0; i < g.length; i++) if (g[i].id === gid) return g[i];
    return null;
  }
  function indexOf(gid) {
    var g = S().goals || [];
    for (var i = 0; i < g.length; i++) if (g[i].id === gid) return i;
    return -1;
  }
  /* نسبة القسم = متوسط نسب الأهداف المفردة (كل نسبة مقصوصة ومقرّبة) */
  function sectionPct(type) {
    var gs = goalsOf(type);
    if (!gs.length) return 0;
    var sum = 0;
    for (var i = 0; i < gs.length; i++) sum += goalPct(gs[i]);
    return Math.round(sum / gs.length);
  }
  App.goalPct = goalPct;
  App.sectionPct = sectionPct;

  /* ---------- الأقسام ---------- */
  function section(type) {
    var s = S();
    if (!s.goalSections) s.goalSections = {};
    var t = typeOf({ type: type });
    var o = s.goalSections[t];
    if (!o || typeof o !== 'object') o = s.goalSections[t] = {};
    if (!Array.isArray(o.log)) o.log = [];
    if (!Array.isArray(o.notes)) o.notes = [];
    if (!Array.isArray(o.plan)) o.plan = [];
    if (!Array.isArray(o.points)) o.points = [];
    return o;
  }
  App.goalSectionData = section;

  function stamp() { var d = new Date(); return d.getTime(); }
  function pushLog(type, kind, text) {
    var sec = section(type);
    sec.log.push({ id: A.id(), ts: stamp(), kind: kind, text: text });
    if (sec.log.length > LOG_CAP) sec.log = sec.log.slice(-LOG_CAP);
  }
  /* نقطة تقدم لليوم (بتتحدث لو اتحسبت تاني في نفس اليوم) */
  function recordPoint(type) {
    var sec = section(type), d = A.today(), p = sectionPct(type);
    for (var i = sec.points.length - 1; i >= 0; i--) {
      if (sec.points[i].d === d) { sec.points[i].p = p; return; }
      if (sec.points[i].d < d) break;
    }
    sec.points.push({ d: d, p: p });
    sec.points.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    if (sec.points.length > 400) sec.points = sec.points.slice(-400);
  }
  function afterChange(type) { recordPoint(type); A.save(); }
  App.goalLog = function (type, kind, text) { pushLog(type, kind, text); A.save(); };

  /* معدل آخر ٧ أيام تقويمية: متوسط التغيّر اليومي الحقيقي */
  function rate7(type) {
    var sec = section(type);
    if (!sec.points.length) return null;
    var byDay = {};
    for (var i = 0; i < sec.points.length; i++) byDay[sec.points[i].d] = +sec.points[i].p || 0;
    function at(dstr) {                       /* آخر قيمة معروفة في اليوم ده أو قبله */
      var best = null;
      for (var k in byDay) if (k <= dstr && (best === null || k > best)) best = k;
      return best === null ? null : byDay[best];
    }
    var deltas = [], used = 0;
    for (var n = 0; n < 7; n++) {
      var d1 = A.ymd(A.addDays(new Date(), -n));
      var d0 = A.ymd(A.addDays(new Date(), -n - 1));
      var v1 = at(d1), v0 = at(d0);
      if (v1 == null || v0 == null) continue;
      deltas.push(v1 - v0); used++;
    }
    if (!used) return null;
    var sum = 0;
    for (var j = 0; j < deltas.length; j++) sum += deltas[j];
    return { perDay: sum / used, total: sum, days: used };
  }
  App.goalRate7 = rate7;

  /* ---------- الترحيل (مرة واحدة) ---------- */
  function migrate() {
    var s = S(), changed = false;
    if (!Array.isArray(s.goals)) { s.goals = []; changed = true; }
    for (var i = 0; i < s.goals.length; i++) {
      var g = s.goals[i];
      if (!g || typeof g !== 'object') continue;
      if (!g.id) { g.id = A.id(); changed = true; }
      if (typeof g.title !== 'string') { g.title = g.title || g.t || ''; changed = true; }
      if ('t' in g) { delete g.t; changed = true; }
      if (typeof g.done !== 'number') { g.done = +g.done || +g.now || 0; changed = true; }
      if ('now' in g) { delete g.now; changed = true; }
      var ty = g.type || g.kind;
      if (ty === 'side') ty = 'secondary';
      if (TYPES.indexOf(ty) < 0) ty = 'secondary';
      if (g.type !== ty) { g.type = ty; changed = true; }
      if ('kind' in g) { delete g.kind; changed = true; }
      if (typeof g.target !== 'number') { g.target = +g.target || 0; changed = true; }
      if (typeof g.unit !== 'string') { g.unit = g.unit || ''; changed = true; }
      if (!g.createdAt) { g.createdAt = g.createdAt || stamp(); changed = true; }
      if (!Array.isArray(g.steps)) { g.steps = []; changed = true; }
      for (var k = 0; k < g.steps.length; k++) {
        var st = g.steps[k] || {};
        if (!st.id) { st.id = A.id(); changed = true; }
        if (typeof st.text !== 'string') { st.text = st.text || st.t || ''; changed = true; }
        if ('t' in st) { delete st.t; changed = true; }
        st.done = !!st.done;
        g.steps[k] = st;
      }
      if (Array.isArray(g.log)) { delete g.log; changed = true; }     /* السجل انتقل للأقسام */
    }
    if (!s.goalSections || typeof s.goalSections !== 'object') { s.goalSections = {}; changed = true; }
    /* ترحيل بيانات الأقسام القديمة */
    var legacy = s.goalSections;
    for (var key in legacy) {
      var from = key === 'side' ? 'secondary' : key;
      if (TYPES.indexOf(from) < 0) { delete legacy[key]; changed = true; continue; }
      var sec = section(from);
      if (from !== key) { if (!legacy[from]) legacy[from] = legacy[key]; delete legacy[key]; changed = true; sec = section(from); }
      if (Array.isArray(legacy[from] && legacy[from].hist) || (legacy[from] && legacy[from].hist)) {
        var hist = (legacy[from] || {}).hist || [];
        for (var h = 0; h < hist.length; h++) {
          if (!hist[h] || !hist[h].d) continue;
          if (!sec.points.some(function (x) { return x.d === hist[h].d; })) sec.points.push({ d: hist[h].d, p: Math.max(0, Math.min(100, Math.round(+hist[h].v || 0))) });
        }
        delete legacy[from].hist; changed = true;
      }
      var lg = (legacy[from] || {}).log || [];
      for (var l = 0; l < lg.length; l++) {
        var e = lg[l] || {};
        if (!e.id) { lg[l] = { id: A.id(), ts: +e.ts || new Date((e.d || A.today()) + 'T12:00:00').getTime(), kind: e.kind || 'event', text: e.t || e.text || '' }; changed = true; }
      }
      var nt = (legacy[from] || {}).notes || [];
      for (var m = 0; m < nt.length; m++) {
        var o2 = nt[m] || {};
        if (!o2.id || typeof o2.text !== 'string') {
          nt[m] = { id: o2.id || A.id(), ts: +o2.ts || new Date((o2.d || A.today()) + 'T12:00:00').getTime(), text: o2.text || o2.t || (o2.link || '') };
          changed = true;
        }
      }
      var pl = (legacy[from] || {}).plan || [];
      for (var q = 0; q < pl.length; q++) {
        var p2 = pl[q] || {};
        if (!p2.id || typeof p2.text !== 'string') {
          pl[q] = { id: p2.id || A.id(), text: p2.text || p2.t || '', done: !!p2.done };
          changed = true;
        }
      }
      sec.points.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    }
    for (var ti = 0; ti < TYPES.length; ti++) section(TYPES[ti]);
    if (changed) A.save();
  }
  migrate();

  /* ---------- شاشة أهدافي ---------- */
  var showArchived = false, undoBuf = null;

  function stepRows(g) {
    var h = '';
    for (var k = 0; k < g.steps.length; k++) {
      var st = g.steps[k];
      h += '<div class="task" style="padding:6px 0;align-items:center">' +
        '<div class="txt" style="font-size:13px' + (st.done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + esc(st.text) + '</div>' +
        '<button class="cb small' + (st.done ? ' on' : '') + '" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([g.id, st.id])) + '">' + A.IC.check + '</button>' +
        '<button class="task-more" data-act="goalStepDel" data-arg="' + A.esc(JSON.stringify([g.id, st.id])) + '">×</button></div>';
    }
    return h;
  }
  function goalActions(g) {
    return '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
      '<button class="btn-line" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, -1])) + '">−</button>' +
      '<button class="btn-teal" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, 1])) + '">+</button>' +
      '<button class="btn-line" style="padding:9px 11px" data-act="goalStepAdd" data-arg="' + A.esc(JSON.stringify([g.id])) + '">+ ' + T('مرحلة') + '</button>' +
      '<button class="btn-line" style="padding:9px 11px" data-act="goalEdit" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('تعديل') + '</button>' +
      '<button class="btn-line" style="padding:9px 11px" data-act="goalMore" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('المزيد') + '</button>' +
      '</div>';
  }
  function goalCard(g) {
    var p = goalPct(g);
    var doneSteps = g.steps.filter(function (x) { return x.done; }).length;
    return '<div class="card">' +
      '<div class="card-h" style="margin-bottom:6px">' +
        '<div><div class="muted" style="font-size:11px;font-weight:800;margin-bottom:2px">' + T(ONELABEL[typeOf(g)]) + '</div>' +
        '<h3 style="font-size:15.5px">' + esc(g.title) + '</h3></div>' +
        '<span style="font-size:13px;font-weight:800;color:var(--teal)">' + an(g.done || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + '</span></div>' +
      '<div class="bar"><i style="width:' + p + '%"></i></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px">' +
        '<span class="muted" style="font-size:11.5px">' + (g.steps.length ? an(doneSteps) + ' ' + T('من') + ' ' + an(g.steps.length) + ' ' + T('مرحلة') : '') + '</span>' +
        '<span dir="ltr" style="font-size:12px;font-weight:800;color:var(--teal)">' + an(p) + '٪</span></div>' +
      (g.steps.length ? '<div style="margin-top:8px">' + stepRows(g) + '</div>' : '') +
      goalActions(g) + '</div>';
  }
  function lifeCard(g) {
    var p = goalPct(g);
    var nextStage = null;
    for (var k = 0; k < g.steps.length; k++) if (!g.steps[k].done) { nextStage = g.steps[k]; break; }
    var doneSteps = g.steps.filter(function (x) { return x.done; }).length;
    var ring = 2 * Math.PI * 34;
    return '<div style="border-radius:22px;padding:18px 18px 16px;margin-bottom:14px;background:linear-gradient(150deg,#1E3A32 0%,#12271F 60%,#0E1F19 100%);color:#F4EBD6;box-shadow:0 12px 26px rgba(18,39,31,.22)">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">' +
        '<span style="font-size:10.5px;font-weight:800;padding:4px 10px;border-radius:999px;background:rgba(242,201,109,.16);color:#F2C96D">' + T('هدف عمر') + '</span>' +
        '<span style="font-size:10.5px;opacity:.7">' + (g.steps.length ? an(doneSteps) + ' ' + T('من') + ' ' + an(g.steps.length) + ' ' + T('مرحلة') : '') + '</span></div>' +
      '<div style="display:flex;align-items:center;gap:14px">' +
        '<div style="position:relative;width:82px;height:82px;flex:0 0 auto">' +
          '<svg viewBox="0 0 80 80" width="82" height="82" role="img" aria-label="' + an(p) + '٪">' +
            '<circle cx="40" cy="40" r="34" fill="none" stroke="rgba(244,235,214,.16)" stroke-width="7"/>' +
            '<circle cx="40" cy="40" r="34" fill="none" stroke="#F2C96D" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (ring * p / 100).toFixed(1) + ' ' + ring.toFixed(1) + '" transform="rotate(-90 40 40)"/>' +
          '</svg>' +
          '<div dir="ltr" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800">' + an(p) + '٪</div></div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:16.5px;font-weight:800;line-height:1.4">' + esc(g.title) + '</div>' +
          '<div style="font-size:12.5px;opacity:.82;margin-top:4px">' + A.tf('وصلت فيه لحد {a} من {b}', { a: '<b style="color:#F2C96D">' + an(g.done || 0) + '</b>', b: an(g.target || 0) + (g.unit ? ' ' + esc(g.unit) : '') }) + '</div>' +
          (nextStage ? '<div style="font-size:12px;opacity:.7;margin-top:3px">' + T('المرحلة الجاية:') + ' ' + esc(nextStage.text) + '</div>' : '') +
        '</div></div>' +
      (g.steps.length ? '<div style="margin-top:12px;border-top:1px solid rgba(244,235,214,.14);padding-top:6px">' +
        g.steps.map(function (x) {
          return '<div style="display:flex;align-items:center;gap:9px;padding:5px 0">' +
            '<span style="width:7px;height:7px;border-radius:50%;background:' + (x.done ? '#F2C96D' : 'rgba(244,235,214,.25)') + '"></span>' +
            '<span style="flex:1;min-width:0;font-size:13px;line-height:1.7;' + (x.done ? 'opacity:.62;text-decoration:line-through' : '') + '">' + esc(x.text) + '</span>' +
            '<button style="background:none;border:0;color:rgba(244,235,214,.75);font-size:16px;padding:2px 6px" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([g.id, x.id])) + '">' + (x.done ? '↺' : '✓') + '</button></div>';
        }).join('') + '</div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
        '<button style="flex:1;padding:10px;border-radius:14px;border:1px solid rgba(244,235,214,.22);background:rgba(244,235,214,.06);color:#F4EBD6;font-weight:800;font-size:13px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, 1])) + '">' + T('قدّمت خطوة') + '</button>' +
        '<button style="padding:10px 12px;border-radius:14px;border:1px solid rgba(244,235,214,.22);background:none;color:#F4EBD6;font-weight:800;font-size:13px" data-act="goalStepAdd" data-arg="' + A.esc(JSON.stringify([g.id])) + '">+ ' + T('مرحلة') + '</button>' +
        '<button style="padding:10px 12px;border-radius:14px;border:0;background:none;color:rgba(244,235,214,.6);font-weight:800;font-size:13px" data-act="goalMore" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('المزيد') + '</button>' +
      '</div></div>';
  }

  App.screens.goals = function () {
    var el = document.getElementById('s-goals');
    if (!el) return;
    var s = S();
    var all = s.goals || [];
    var life = goalsOf('life');
    var archivedN = all.filter(function (g) { return !!g.archivedAt; }).length;

    var h = '<div class="hdr"><div><div class="sub">' + an(liveGoals().length) + ' ' + T('هدف') + ' · ' + an(life.length) + ' ' + T('هدف عمر') + '</div>' +
      '<h1>' + T('أهدافي') + '</h1></div><div class="round-btn">' + A.IC.target + '</div></div>';

    if (undoBuf) {
      h += '<div class="card" style="background:var(--gold-tint);display:flex;align-items:center;gap:10px">' +
        '<div style="flex:1;font-size:12.5px;font-weight:700">' + T('اتحذف') + ': «' + esc(undoBuf.goal.title) + '»</div>' +
        '<button class="btn-line" style="padding:7px 12px" data-act="goalUndoDelete" data-arg="[]">' + T('تراجع') + '</button></div>';
    }

    /* أهداف العمر */
    h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:2px 18px 8px">' +
      '<div><div style="font-size:17px;font-weight:800">' + T('أهداف العمر') + '</div>' +
      '<div class="muted" style="font-size:11.5px">' + T('اللي بتشتغل عليه سنين، مش أسبوع') + '</div></div>' +
      '<div style="display:flex;gap:6px">' +
      '<button class="btn-line" style="padding:7px 10px;font-size:12px" data-act="goalSectionOpen" data-arg="[&quot;life&quot;]">' + T('القسم') + ' ›</button>' +
      '<button class="btn-line" style="padding:7px 12px;font-size:12px" data-act="addGoal" data-arg="[&quot;life&quot;]">+ ' + T('هدف عمر') + '</button></div></div>';
    if (!life.length) {
      h += '<div class="card" style="text-align:center;padding:18px"><div class="muted" style="font-size:13px;line-height:1.9">' +
        T('لسه مفيش هدف عمر. اكتب الحاجة الكبيرة اللي نفسك توصلها، وقسّمها مراحل.') + '</div></div>';
    } else {
      for (var L = 0; L < life.length; L++) h += lifeCard(life[L]);
    }

    /* باقي الأنواع */
    var order = ['daily', 'weekly', 'monthly', 'secondary'];
    for (var o = 0; o < order.length; o++) {
      var key = order[o], arr = goalsOf(key);
      h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px 6px">' +
        '<div style="font-size:16px;font-weight:800">' + T(LABEL[key]) + '</div>' +
        '<div style="display:flex;align-items:center;gap:8px">' +
        '<span class="muted" style="font-size:12px">' + an(arr.length) + '</span>' +
        '<button class="btn-line" style="padding:5px 10px;font-size:11.5px" data-act="goalSectionOpen" data-arg="' + A.esc(JSON.stringify([key])) + '">' + T('القسم') + ' ›</button>' +
        '<button class="btn-line" style="padding:5px 9px;font-size:14px" data-act="addGoal" data-arg="' + A.esc(JSON.stringify([key])) + '">+</button></div></div>';
      if (!arr.length) {
        h += '<div class="card" style="padding:12px 16px"><div class="muted" style="font-size:12.5px">' + T('لا يوجد هدف في هذا التصنيف.') + '</div></div>';
      } else {
        for (var q = 0; q < arr.length; q++) h += goalCard(arr[q]);
      }
    }

    if (archivedN) {
      h += '<div style="padding:14px 18px 4px"><button class="btn-line" style="width:100%" data-act="goalArchivedToggle" data-arg="[]">' +
        T('المؤرشفة') + ' (' + an(archivedN) + ')</button></div>';
      if (showArchived) {
        var arch = all.filter(function (g) { return !!g.archivedAt; });
        h += '<div class="card">' + arch.map(function (g) {
          return '<div class="srow"><span style="flex:1;font-size:13px">' + esc(g.title) + '</span>' +
            '<button class="btn-line mini" data-act="goalUnarchive" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('رجّعه') + '</button></div>';
        }).join('') + '</div>';
      }
    }
    el.innerHTML = h + '<div style="height:12px"></div>';
  };

  /* ---------- أفعال الأهداف ---------- */
  function logProgress(g, before, after) {
    /* بالكلام مش بسهم: السهم في RTL بيتقري بالعكس */
    pushLog(typeOf(g), 'progress', T('الهدف') + ' «' + g.title + '»: ' + T('من') + ' ' + an(before) + ' ' + T('إلى') + ' ' + an(after) + ' (' + T('من') + ' ' + an(g.target || 0) + ')');
  }
  App.goalStep = function (gid, d) {
    var g = goalById(gid);
    if (!g) return;
    var before = +g.done || 0;
    var after = before + (d > 0 ? 1 : -1);
    if (after < 0) after = 0;
    if (after === before) return;                     /* − عند صفر ما بيسجلش ولا بيغيّر */
    if (g.target && after > g.target) after = g.target;
    g.done = after;
    logProgress(g, before, after);
    afterChange(typeOf(g));
    A.render();
  };
  App.goalStepToggle = function (gid, sid) {
    var g = goalById(gid);
    if (!g) return;
    var st = null;
    for (var i = 0; i < g.steps.length; i++) if (g.steps[i].id === sid) st = g.steps[i];
    if (!st) return;
    st.done = !st.done;
    pushLog(typeOf(g), st.done ? 'stage-done' : 'stage-open', T('مرحلة') + ' «' + st.text + '»: ' + (st.done ? T('اتقفلت') : T('اتفتحت')) + ' — ' + T('الهدف') + ' «' + g.title + '»');
    if (st.done && g.steps.length && g.steps.every(function (x) { return x.done; })) {
      pushLog(typeOf(g), 'complete', T('كل مراحل الهدف خلصت') + ': «' + g.title + '»');
    }
    afterChange(typeOf(g));
    A.render();
  };
  App.goalStepAdd = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    A.openSheet('<h3>' + T('مرحلة جديدة') + '</h3>' +
      '<input type="text" id="gstT" placeholder="' + T('خطوة صغيرة تقرّبك من الهدف…') + '">' +
      '<button class="go" data-act="goalStepSave" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('حفظ') + '</button>');
    setTimeout(function () { var e = document.getElementById('gstT'); if (e) e.focus(); }, 60);
  };
  App.goalStepSave = function (gid) {
    var g = goalById(gid);
    var el = document.getElementById('gstT');
    var v = (el && el.value || '').trim();
    if (!g) return;
    if (!v) { A.toast(T('اكتب الخطوة')); return; }
    g.steps.push({ id: A.id(), text: v, done: false });
    pushLog(typeOf(g), 'step-add', T('مرحلة جديدة') + ': «' + v + '» — ' + T('الهدف') + ' «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render();
  };
  App.goalStepDel = function (gid, sid) {
    var g = goalById(gid);
    if (!g) return;
    for (var i = 0; i < g.steps.length; i++) {
      if (g.steps[i].id === sid) {
        var st = g.steps[i];
        g.steps.splice(i, 1);
        pushLog(typeOf(g), 'step-del', T('مرحلة اتحذفت') + ': «' + st.text + '» — ' + T('الهدف') + ' «' + g.title + '»');
        break;
      }
    }
    afterChange(typeOf(g));
    A.render();
  };

  /* هدف جديد / تعديل */
  var draftType = 'secondary', editingId = null;
  App.addGoal = function (type) {
    draftType = TYPES.indexOf(type) >= 0 ? type : 'secondary';
    editingId = null;
    A.openSheet('<h3>' + T('هدف جديد') + '</h3>' +
      '<input type="text" id="gTitle" placeholder="' + T('اسم الهدف…') + '">' +
      '<input type="number" id="gTarget" placeholder="' + T('القيمة المستهدفة؟') + '" inputmode="numeric">' +
      '<input type="text" id="gUnit" placeholder="' + T('الوحدة (اختياري): فيديو، جزء، صفحة…') + '">' +
      '<div class="chips" style="margin:10px 0 14px">' +
      TYPES.map(function (k) {
        return '<button class="chip' + (k === draftType ? ' on' : '') + '" data-act="pickGoalType" data-arg="' + A.esc(JSON.stringify([k])) + '">' + T(ONELABEL[k]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="goalSave" data-arg="[]">' + T('حفظ الهدف') + '</button>');
    setTimeout(function () { var e = document.getElementById('gTitle'); if (e) e.focus(); }, 60);
  };
  App.addGoalSheet = function () { App.addGoal('secondary'); };
  App.pickGoalType = function (k) {
    draftType = k;
    var chips = document.querySelectorAll('#sheet .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
    var btn = document.querySelector('#sheet .chip[data-arg*="' + k + '"]');
    if (btn) btn.classList.add('on');
  };
  App.goalSave = function () {
    var tEl = document.getElementById('gTitle'), nEl = document.getElementById('gTarget'), uEl = document.getElementById('gUnit');
    var title = (tEl && tEl.value || '').trim();
    var target = parseInt((nEl && nEl.value) || '0', 10);
    var unit = (uEl && uEl.value || '').trim();
    if (!title) { A.toast(T('اكتب اسم الهدف')); return; }
    if (editingId) {
      var g = goalById(editingId);
      if (!g) return;
      var beforeType = typeOf(g);
      g.title = title;
      g.target = target > 0 ? target : g.target;
      g.unit = unit;
      if (g.type !== draftType) {
        g.type = draftType;
        pushLog(beforeType, 'type-change', T('الهدف') + ' «' + g.title + '» ' + T('انتقل لهذا القسم') + ' (' + T(LABEL[draftType]) + ')');
      }
      pushLog(draftType, 'goal-edit', T('تعديل هدف') + ': «' + g.title + '»');
      editingId = null;
      A.closeSheet(); afterChange(draftType); A.render(); A.toast(T('اتحفظ'));
      return;
    }
    var ng = { id: A.id(), title: title, type: draftType, target: target > 0 ? target : 10, done: 0, unit: unit, steps: [], createdAt: stamp() };
    S().goals.push(ng);
    pushLog(draftType, 'goal-new', T('هدف جديد') + ': «' + title + '» — ' + T('الهدف') + ' ' + an(ng.target) + (unit ? ' ' + unit : ''));
    A.closeSheet(); afterChange(draftType); A.render(); A.toast(T('أُضيف'));
  };
  App.goalEdit = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    editingId = gid;
    draftType = typeOf(g);
    A.openSheet('<h3>' + T('تعديل الهدف') + '</h3>' +
      '<input type="text" id="gTitle" value="' + esc(g.title) + '">' +
      '<input type="number" id="gTarget" value="' + (g.target || 0) + '" inputmode="numeric">' +
      '<input type="text" id="gUnit" value="' + esc(g.unit || '') + '" placeholder="' + T('الوحدة (اختياري)') + '">' +
      '<div class="chips" style="margin:10px 0 14px">' +
      TYPES.map(function (k) {
        return '<button class="chip' + (k === draftType ? ' on' : '') + '" data-act="pickGoalType" data-arg="' + A.esc(JSON.stringify([k])) + '">' + T(ONELABEL[k]) + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="goalSave" data-arg="[]">' + T('حفظ') + '</button>');
  };
  App.goalMore = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    A.openSheet('<h3>' + esc(g.title) + '</h3>' +
      '<button class="go" data-act="goalComplete" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('إكمال الهدف') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="goalArchive" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('أرشفة') + '</button>' +
      '<button class="go ghost" style="margin-top:8px;color:#C4574A" data-act="goalDelete" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('حذف') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إلغاء') + '</button>');
  };
  App.goalComplete = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    var before = +g.done || 0;
    g.done = g.target || before;
    logProgress(g, before, g.done);
    pushLog(typeOf(g), 'complete', T('الهدف اكتمل') + ': «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render(); A.toast(T('مبروك — الهدف اكتمل'));
  };
  App.goalArchive = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    g.archivedAt = stamp();
    pushLog(typeOf(g), 'archive', T('أرشفة هدف') + ': «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render(); A.toast(T('اتأرشف'));
  };
  App.goalUnarchive = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    delete g.archivedAt;
    pushLog(typeOf(g), 'archive', T('رجّع هدف من الأرشيف') + ': «' + g.title + '»');
    afterChange(typeOf(g)); A.render();
  };
  App.goalArchivedToggle = function () { showArchived = !showArchived; A.render(); };
  App.goalDelete = function (gid) {
    var g = goalById(gid);
    if (!g) return;
    A.openSheet('<h3>' + T('حذف هدف') + '</h3><div class="muted" style="font-size:14px;line-height:1.9;margin-bottom:14px">' +
      T('سيُحذف') + ' «' + esc(g.title) + '» ' + T('وكل مراحله. فيه تراجع بعد الحذف.') + '</div>' +
      '<button class="go" style="background:#C4574A" data-act="goalDeleteYes" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('احذف') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إلغاء') + '</button>');
  };
  App.goalDeleteYes = function (gid) {
    var i = indexOf(gid);
    if (i < 0) return;
    var g = S().goals[i];
    undoBuf = { goal: g, index: i };
    S().goals.splice(i, 1);
    pushLog(typeOf(g), 'delete', T('حذف هدف') + ': «' + g.title + '»');
    A.closeSheet(); afterChange(typeOf(g)); A.render(); A.toast(T('اتحذف — فيه تراجع'));
  };
  App.goalUndoDelete = function () {
    if (!undoBuf) return;
    var g = undoBuf.goal;
    S().goals.splice(Math.min(undoBuf.index, S().goals.length), 0, g);
    pushLog(typeOf(g), 'restore', T('تراجع عن حذف') + ': «' + g.title + '»');
    undoBuf = null;
    afterChange(typeOf(g)); A.render(); A.toast(T('رجّعنا الهدف'));
  };
})();

;
/* ==== p48-reminders.js ==== */
/* Khaled Yousry — تذكير المهام المتكررة + تذكير دفتر اليوميات بالليل.
   المهام المتكررة نفسها (يومي/أسبوعي/شهري) موجودة من p13؛ الملف ده بيضيف
   اللي كان ناقص: تذكير فعلي بيحصل في وقته، وتنبيه واحد بالليل لو اليوم
   مكتوب فيه حاجة. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  if (!A || !App.screens) return;

  function hhmm(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (isNaN(h) || isNaN(mi) || h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }

  /* نفس مسار إشعارات الأذان: إشعار من الـservice worker لو متاح (بيفضل ظاهر
     حتى لو التبويب في الخلفية)، وإلا إشعار عادي من الصفحة. */
  function notify(title, body) {
    var opts = { body: body, icon: 'icons/icon-192.png', tag: 'task-reminder', renotify: true };
    try {
      if (!window.Notification || Notification.permission !== 'granted') return;
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg && reg.showNotification) reg.showNotification(title, opts);
          else if (window.Notification && Notification.permission === 'granted') new Notification(title, opts);
        }).catch(function () {
          if (window.Notification && Notification.permission === 'granted') new Notification(title, opts);
        });
        return;
      }
      if (window.Notification && Notification.permission === 'granted') new Notification(title, opts);
    } catch (e) {}
  }

  /* ================= جسر المنبّهات مع التطبيق النيتف =================
     عقد وكيل التطبيق: Bridge.setTaskReminders(json) للمهام،
     Android.setHabitAlarms(json) + Android.habitAlarmState() للعادات،
     والرجوع من الإشعار عبر window.__taskNotifyAction(action, id).
     العنصر: {id, at:<epoch ms>, title, when, p:'high'|'mid', repeat?, days?} */
  function nativeBridge() { return window.Bridge || window.Android || null; }
  function epochAt(day, hh, mm) {
    var d = new Date(day + 'T00:00:00');
    d.setHours(hh || 0, mm || 0, 0, 0);
    return d.getTime();
  }
  function whenText(t, lead) {
    var w = A.fmtClock(t.time) || '';
    if (lead > 0) w += ' · قبلها ' + A.arNum(lead) + ' دقيقة';
    return w;
  }

  function taskAlarms() {
    var s = S(), day = A.today(), out = [];
    var all = s.tasks || [];
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (t.done || !t.time) continue;
      var at = hhmm(t.time);
      if (at == null) continue;
      var d = (t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date)) ? t.date : day;
      if (d !== day) continue;
      var lead = (t.rem > 0 ? t.rem : 0);
      var mins = Math.max(0, at - lead);
      var k = repKind(t);
      var item = {
        id: t.id,
        at: epochAt(day, Math.floor(mins / 60), mins % 60),
        title: t.t,
        when: whenText(t, lead),
        p: (t.p === 'high' || t.starred) ? 'high' : 'mid'
      };
      if (k === 'daily') item.repeat = 'daily';
      else if (k === 'weekly') {
        item.repeat = 'weekly';
        var r = t.rep || {};
        var days = Array.isArray(r.days) && r.days.length ? r.days : (Array.isArray(t.wd) ? t.wd : []);
        if (days.length) item.days = days.slice();
      }
      out.push(item);
    }
    out.sort(function (a, b) { return a.at - b.at; });
    return out;
  }

  function habitAlarms() {
    var s = S(), day = A.today(), out = [];
    var hs = s.habits || [];
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i];
      var rem = h.rem;
      /* تأجيل يوم واحد بس: بيفضل ميعاد العادة زي ما هو، والنهاردة بس بيتأخر */
      if (h.snooze && String(h.snooze).indexOf(day + ':') === 0) rem = String(h.snooze).slice(day.length + 1);
      var at = hhmm(rem);
      if (at == null) continue;
      var item = {
        id: h.id || ('h' + i),
        at: epochAt(day, Math.floor(at / 60), at % 60),
        title: h.t || h.name || '',
        when: A.fmtClock(rem) || '',
        p: 'mid',
        repeat: 'daily'
      };
      var w = h.week;
      if (Array.isArray(w) && w.length && w.length < 7) item.days = w.slice();
      out.push(item);
    }
    out.sort(function (a, b) { return a.at - b.at; });
    return out;
  }

  /* دفع الجدول للنيتف. بيتبعت مع كل حفظ عشان المنبّهات تفضل مطابقة للبيانات. */
  var lastPush = '';
  function pushNative(force) {
    var B = nativeBridge();
    var tasks = taskAlarms(), habits = habitAlarms();
    var sig = JSON.stringify([tasks, habits]);
    if (!force && sig === lastPush) return;
    lastPush = sig;
    try {
      if (B && B.setTaskReminders) B.setTaskReminders(JSON.stringify(tasks));
    } catch (e) {}
    try {
      if (window.Android && window.Android.setHabitAlarms) window.Android.setHabitAlarms(JSON.stringify(habits));
    } catch (e) {}
    try {
      if (window.Android && window.Android.habitAlarmState) window.Android.habitAlarmState();
    } catch (e) {}
  }
  App.pushAlarms = function () { pushNative(true); return { tasks: taskAlarms(), habits: habitAlarms() }; };

  /* الرجوع من إشعار المنبّه */
  window.__taskNotifyAction = function (action, id) {
    var s = S(), t = null, i, h = null;
    for (i = 0; i < (s.tasks || []).length; i++) if (s.tasks[i].id === id) t = s.tasks[i];
    if (!t) {
      /* العادات بتوصل بنفس الدالة: id العادة أو 'h'+ترتيبها */
      for (i = 0; i < (s.habits || []).length; i++) {
        var hb = s.habits[i];
        if ((hb.id && hb.id === id) || ('h' + i) === id) { h = hb; break; }
      }
    }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    if (action === 'open') {
      try { App.go(t ? 'tasks' : (h ? 'habits' : 'home')); } catch (e) {}
      if (t) { try { App.taskSheet(id); } catch (e) {} }
      return 'ok';
    }

    if (h) {
      if (action === 'done') {
        if (!h.days) h.days = {};
        h.days[A.today()] = true;
        delete h.snooze;
        A.save(); A.render(); pushNative(true);
        return 'done';
      }
      if (action === 'postpone') {
        var n0 = new Date();
        n0.setMinutes(n0.getMinutes() + 60);
        h.snooze = A.today() + ':' + pad2(n0.getHours()) + ':' + pad2(n0.getMinutes());
        A.save(); A.render(); pushNative(true);
        return 'postponed';
      }
      if (action === 'resched') { pushNative(true); return 'resched'; }
      return 'unknown';
    }

    if (!t) return 'missing';
    if (action === 'done') {
      if (!t.done) { try { App.toggleTask(id); } catch (e) { t.done = true; A.save(); A.render(); } }
      return 'done';
    }
    if (action === 'postpone') {
      var at = hhmm(t.time);
      if (at != null) {
        var next = at + 60;
        t.time = pad2(Math.floor((next / 60) % 24)) + ':' + pad2(next % 60);
        if (s.reminded) delete s.reminded[A.today() + ':' + t.id];
        A.save(); A.render(); pushNative(true);
      }
      return 'postponed';
    }
    if (action === 'resched') { pushNative(true); return 'resched'; }
    return 'unknown';
  };

  /* ---------- (٢) تذكير المهام، بما فيها المتكررة ---------- */
  function repKind(t) {
    var r = t && t.rep;
    if (!r) return 'none';
    return typeof r === 'string' ? r : (r.kind || 'none');
  }
  function repWord(t) {
    var k = repKind(t);
    if (k === 'daily') return ' · يومية';
    if (k === 'weekly') return ' · أسبوعية';
    if (k === 'monthly') return ' · شهرية';
    if (k === 'every_n') return ' · متكررة';
    return '';
  }

  /* جدول التذكيرات الجاي النهاردة — بيتخزن في الحالة عشان التطبيق النيتف
     (AlarmManager) يقراه من نفس البوابة بدل ما كل واحد يبني جدوله. */
  App.taskReminders = function () {
    var s = S(), day = A.today(), out = [];
    var all = (s.tasks || []).slice();
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (t.done || !t.time) continue;
      var at = hhmm(t.time);
      if (at == null) continue;
      var d = (t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date)) ? t.date : day;
      if (d !== day) continue;
      var lead = (t.rem > 0 ? t.rem : 0);
      var hh = Math.floor((at - lead) / 60), mm = (at - lead) % 60;
      if (hh < 0) { hh = 0; mm = 0; }
      out.push({
        id: 'task:' + t.id + ':' + day,
        taskId: t.id,
        title: t.t,
        at: day + 'T' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ':00',
        lead: lead
      });
    }
    out.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    s.taskReminders = out;
    return out;
  };

  function taskTick() {
    var s = S();
    if (!s.tasks || !s.tasks.length) return;
    var now = new Date(), cur = now.getHours() * 60 + now.getMinutes();
    var day = A.today();
    if (!s.reminded) s.reminded = {};
    /* نمسح تذكيرات الأيام اللي فاتت عشان التخزين ما يكبرش */
    Object.keys(s.reminded).forEach(function (k) {
      if (k.indexOf(day + ':') !== 0) delete s.reminded[k];
    });
    try { App.taskReminders(); } catch (e) {}
    for (var i = 0; i < s.tasks.length; i++) {
      var t = s.tasks[i];
      if (t.done || !t.time) continue;
      var at = hhmm(t.time);
      if (at == null) continue;
      /* مهمة متعلّمة لتاريخ تاني مش بتنبّه النهاردة */
      if (t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date) && t.date !== day) continue;
      var lead = (t.rem > 0 ? t.rem : 0);
      var due = at - lead;
      /* شباك أوسع + التقاط اللي فات: لو التطبيق كان مقفول في وقته، أول ما
         يفتح بيقول «فات معادها» بدل ما التذكير يضيع */
      if (cur < due) continue;
      if (cur > due + 180) continue;
      var key = day + ':' + t.id;
      if (s.reminded[key]) continue;
      s.reminded[key] = 1;
      A.save();
      var when = A.fmtClock(t.time);
      var late = cur > due + 2;
      A.toast((late ? 'فات معادها: ' : 'تذكير: ') + t.t + (when ? ' — ' + when : '') + repWord(t));
      notify(late ? 'تذكير فات' : 'تذكير مهمة', t.t + (when ? ' — ' + when : ''));
    }
  }

  /* ---------- (٥) تذكير الليل: اكتب سطر عن يومك ---------- */
  function journalTick() {
    var s = S();
    var h = new Date().getHours();
    var hour = parseInt((s.settings || {}).jRemindHour, 10);
    if (isNaN(hour)) hour = 21;
    if (h < hour) return;
    var today = A.today();
    var j = s.journal || {};
    var e = j[today];
    var written = e && ((e.text || '').trim().length > 0 || (e.html || '').trim().length > 0);
    if (written) return;
    if (!s.settings) s.settings = {};
    if (s.settings.jRemindDate === today) return;
    s.settings.jRemindDate = today;
    A.save();
    A.toast('اكتب سطر عن يومك قبل ما تنام');
    notify('دفتر اليوميات', 'اكتب سطر عن يومك قبل ما تنام');
  }

  /* تذكير في التطبيق نفسه لو المستخدم قافل الإشعارات: كارت في الرئيسية */
  var homeBase = App.screens.home;
  if (homeBase) {
    App.screens.home = function () {
      homeBase.apply(this, arguments);
      try {
        var s = S(), today = A.today();
        var e = (s.journal || {})[today];
        var written = e && ((e.text || '').trim().length > 0 || (e.html || '').trim().length > 0);
        if (written) return;
        var hr = parseInt((s.settings || {}).jRemindHour, 10);
        if (isNaN(hr)) hr = 21;
        if (new Date().getHours() < hr) return;
        var host = document.getElementById('s-home');
        if (!host || host.querySelector('[data-jremind]')) return;
        var card = document.createElement('div');
        card.className = 'card';
        card.setAttribute('data-jremind', '1');
        card.style.cssText = 'background:var(--gold-tint);cursor:pointer';
        card.onclick = function () { App.go('journal'); };
        card.innerHTML = '<div style="font-size:13.5px;font-weight:800">اكتب سطر عن يومك</div>' +
          '<div class="muted" style="font-size:12px;margin-top:4px">دفتر اليوميات مستنيك — دقيقة واحدة وخلاص.</div>';
        host.insertBefore(card, host.children[1] || null);
      } catch (e2) {}
    };
  }

  var ready = false;
  function start() {
    if (ready) return;
    ready = true;
    try { pushNative(true); } catch (e) {}
    taskTick();
    journalTick();
    setInterval(taskTick, 60000);
    setInterval(journalTick, 60000);
    try {
      var baseSave = A.save;
      A.save = function () {
        var r = baseSave.apply(A, arguments);
        try { pushNative(false); } catch (e) {}
        return r;
      };
    } catch (e) {}
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(start, 2500);
  else document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 2500); });
})();

;
/* ==== p49-goal-sections.js ==== */
/* Khaled Yousry — تبويبات قسم الأهداف: سجل / إضافات / خطة عمل / متابعة التقدم.
   البيانات من المخطط الموحّد في p47: goalSections[type] =
     {log:[{id,ts,kind,text}], notes:[{id,ts,text}], plan:[{id,text,done}], points:[{d,p}]}
   الملف ده عرض وأفعال القسم بس — تسجيل الأحداث نفسه في p47. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  var TYPES = ['daily', 'weekly', 'monthly', 'secondary', 'life'];
  var LABEL = { daily: 'أهداف يومية', weekly: 'أهداف أسبوعية', monthly: 'أهداف شهرية', secondary: 'أهداف ثانوية', life: 'أهداف العمر' };
  var open = null, tab = 'log', drill = null;

  function typeOf(g) {
    var t = g && g.type;
    if (t === 'side') t = 'secondary';
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i] === t) return t;
    return 'secondary';
  }
  function sec(type) { return App.goalSectionData(type); }
  function goalsOf(type) {
    var s = S(), out = [];
    for (var i = 0; i < (s.goals || []).length; i++) {
      var g = s.goals[i];
      if (!g.archivedAt && typeOf(g) === type) out.push(g);
    }
    return out;
  }
  function goalById(gid) {
    var g = S().goals || [];
    for (var i = 0; i < g.length; i++) if (g[i].id === gid) return g[i];
    return null;
  }
  function dLabel(dstr) {
    try { return A.dateLabel(new Date(dstr + 'T12:00:00')); } catch (e) { return dstr; }
  }

  /* ---------- الرسم: المحور الأفقي بترتيب زمني حقيقي ---------- */
  function chart(points) {
    var pts = (points || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    if (pts.length < 2) return '<div class="muted" style="font-size:11.5px">' + T('لسه مفيش نقاط كفاية للرسم — أي تقدّم بيسجل نقطة.') + '</div>';
    var W = 280, H = 64, pad = 6;
    var t0 = new Date(pts[0].d + 'T12:00:00').getTime();
    var t1 = new Date(pts[pts.length - 1].d + 'T12:00:00').getTime();
    var span = Math.max(86400000, t1 - t0);
    function xOf(d) { return pad + (new Date(d + 'T12:00:00').getTime() - t0) / span * (W - pad * 2); }
    function yOf(p) { return H - pad - (Math.max(0, Math.min(100, p)) / 100) * (H - pad * 2); }
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + xOf(p.d).toFixed(1) + ' ' + yOf(p.p).toFixed(1); }).join(' ');
    var last = pts[pts.length - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + T('رسم التقدم') + '">' +
      '<line x1="' + pad + '" y1="' + (H - pad) + '" x2="' + (W - pad) + '" y2="' + (H - pad) + '" stroke="var(--line)" stroke-width="1"/>' +
      '<path d="' + d + '" fill="none" stroke="var(--teal)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="' + xOf(last.d).toFixed(1) + '" cy="' + yOf(last.p).toFixed(1) + '" r="3.2" fill="var(--teal)"/>' +
      '</svg>' +
      '<div style="display:flex;justify-content:space-between;margin-top:2px">' +
      '<span class="muted" style="font-size:10.5px">' + esc(dLabel(pts[0].d)) + '</span>' +
      '<span class="muted" style="font-size:10.5px">' + esc(dLabel(last.d)) + '</span></div>';
  }

  function chip(label, on, act, arg) {
    return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-arg="' + A.esc(JSON.stringify(arg)) + '">' + label + '</button>';
  }

  /* ---------- هدف مفرد (حفر من التقدم) ---------- */
  function goalDetail(g) {
    var p = App.goalPct(g);
    var h = '<div class="card">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">' +
      '<button class="round-btn" data-act="goalDrillClose" data-arg="[]" aria-label="' + T('رجوع') + '">' + A.IC.back + '</button>' +
      '<div style="flex:1"><div class="muted" style="font-size:11px;font-weight:800">' + T('هدف داخل القسم') + '</div>' +
      '<div style="font-size:15.5px;font-weight:800">' + esc(g.title) + '</div></div></div>' +
      '<div class="bar"><i style="width:' + p + '%"></i></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px">' +
      '<span class="muted" style="font-size:12px">' + an(g.done || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + (g.unit ? ' ' + esc(g.unit) : '') + '</span>' +
      '<span dir="ltr" style="font-size:12.5px;font-weight:800;color:var(--teal)">' + an(p) + '٪</span></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
      '<button class="btn-line" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, -1])) + '">−</button>' +
      '<button class="btn-teal" style="flex:1;padding:9px" data-act="goalStep" data-arg="' + A.esc(JSON.stringify([g.id, 1])) + '">+</button>' +
      '<button class="btn-line" style="padding:9px 12px" data-act="goalEdit" data-arg="' + A.esc(JSON.stringify([g.id])) + '">' + T('تعديل') + '</button>' +
      '</div>' +
      (g.steps.length ? '<div style="margin-top:10px">' + g.steps.map(function (x) {
        return '<div class="task" style="padding:6px 0;align-items:center">' +
          '<div class="txt" style="font-size:13px' + (x.done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + esc(x.text) + '</div>' +
          '<button class="cb small' + (x.done ? ' on' : '') + '" data-act="goalStepToggle" data-arg="' + A.esc(JSON.stringify([g.id, x.id])) + '">' + A.IC.check + '</button></div>';
      }).join('') + '</div>' : '') +
      '</div>';
    return h;
  }

  function render() {
    var el = document.getElementById('s-goals');
    if (!el) return;
    var type = open;
    var data = sec(type);
    var gs = goalsOf(type);
    var pct = App.sectionPct(type);
    var r = App.goalRate7(type);

    var h = '<div class="hdr"><div><div class="sub">' + an(gs.length) + ' ' + T('هدف') + ' · ' + an(pct) + '٪</div>' +
      '<h1>' + T(LABEL[type]) + '</h1></div>' +
      '<button class="round-btn" data-act="goalSectionClose" data-arg="[]" aria-label="' + T('رجوع') + '">' + A.IC.back + '</button></div>';

    if (drill) {
      var dg = goalById(drill);
      if (dg) { el.innerHTML = h + goalDetail(dg) + '<div style="height:14px"></div>'; hideFab(); return; }
      drill = null;
    }

    var tabs = [['log', 'السجل'], ['notes', 'إضافات'], ['plan', 'خطة عمل'], ['progress', 'متابعة التقدم']];
    h += '<div class="chips" style="padding:0 18px 10px">' + tabs.map(function (t) {
      return chip(T(t[1]), tab === t[0], 'goalSectionTab', [t[0]]);
    }).join('') + '</div>';

    if (tab === 'log') {
      var rows = data.log.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 80);
      h += '<div class="card"><div class="card-h"><h3>' + T('سجل القسم') + '</h3><span class="muted" style="font-size:12px">' + an(data.log.length) + ' · ' + T('الأحدث أولًا') + '</span></div>';
      if (!rows.length) {
        h += '<div class="muted" style="font-size:13px;line-height:1.9">' + T('مفيش أحداث بعد. أي تقدّم أو مرحلة أو هدف جديد بيتسجل هنا بتاريخه.') + '</div>';
      } else {
        h += rows.map(function (e) {
          var d = new Date(+e.ts || Date.now());
          var hh = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
          return '<div class="srow" style="align-items:flex-start"><span style="flex:1;font-size:13px;line-height:1.8">' + esc(e.text) + '</span>' +
            '<span class="muted" style="font-size:11px;white-space:nowrap">' + an(A.ymd(d).slice(8)) + '/' + an(A.ymd(d).slice(5, 7)) + ' · ' + an(hh) + '</span></div>';
        }).join('');
      }
      h += '</div>';
    }

    if (tab === 'notes') {
      var notes = data.notes.slice().sort(function (a, b) { return b.ts - a.ts; });
      h += '<div class="card"><div class="card-h"><h3>' + T('إضافات القسم') + '</h3><span class="muted" style="font-size:12px">' + an(notes.length) + '</span></div>' +
        (notes.length ? notes.map(function (n) {
          var d = new Date(+n.ts || Date.now());
          var isLink = /^https?:\/\//i.test(n.text || '');
          return '<div style="padding:9px 0;border-bottom:1px solid var(--line)">' +
            (isLink
              ? '<a href="' + esc(n.text) + '" target="_blank" rel="noopener" style="font-size:13px;word-break:break-all;color:var(--teal)">' + esc(n.text) + '</a>'
              : '<div style="font-size:13.5px;font-weight:700;line-height:1.7">' + esc(n.text) + '</div>') +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">' +
            '<span class="muted" style="font-size:11px">' + esc(dLabel(A.ymd(d))) + '</span>' +
            '<button class="btn-line mini" data-act="goalSectionNoteDel" data-arg="' + A.esc(JSON.stringify([n.id])) + '">' + T('حذف') + '</button></div></div>';
        }).join('') : '<div class="muted" style="font-size:13px;line-height:1.9">' + T('مفيش ملاحظات أو ملحقات في القسم ده.') + '</div>') +
        '<input id="gsNote" type="text" placeholder="' + T('ملاحظة أو رابط ملحق…') + '" style="margin-top:10px">' +
        '<button class="go" style="margin-top:8px" data-act="goalSectionNoteAdd" data-arg="[]">' + T('إضافة') + '</button></div>';
    }

    if (tab === 'plan') {
      var doneN = data.plan.filter(function (x) { return x.done; }).length;
      h += '<div class="card"><div class="card-h"><h3>' + T('خطة عمل القسم') + '</h3>' +
        '<span class="muted" style="font-size:12px">' + an(doneN) + ' / ' + an(data.plan.length) + '</span></div>';
      h += data.plan.length ? data.plan.map(function (p) {
        return '<div class="task" style="padding:7px 0;align-items:center">' +
          '<div class="txt" style="font-size:13.5px' + (p.done ? ';text-decoration:line-through;color:var(--muted2)' : '') + '">' + esc(p.text) + '</div>' +
          '<button class="cb small' + (p.done ? ' on' : '') + '" data-act="goalSectionPlanToggle" data-arg="' + A.esc(JSON.stringify([p.id])) + '">' + A.IC.check + '</button>' +
          '<button class="task-more" data-act="goalSectionPlanDel" data-arg="' + A.esc(JSON.stringify([p.id])) + '">×</button></div>';
      }).join('') : '<div class="muted" style="font-size:13px;line-height:1.9">' + T('لسه مفيش خطة للقسم ده. اكتب أول خطوة.') + '</div>';
      h += '<input id="gsPlan" type="text" placeholder="' + T('خطوة في خطة القسم…') + '" style="margin-top:10px">' +
        '<button class="go" style="margin-top:8px" data-act="goalSectionPlanAdd" data-arg="[]">' + T('إضافة خطوة') + '</button></div>';
    }

    if (tab === 'progress') {
      h += '<div class="card"><div class="card-h"><h3>' + T('تقدّم القسم') + '</h3>' +
        '<span dir="ltr" style="font-size:15px;font-weight:800;color:var(--teal)">' + an(pct) + '٪</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div style="display:flex;gap:10px;margin-top:12px">' +
        '<div style="flex:1;background:var(--teal-tint);border-radius:14px;padding:10px">' +
        '<div class="muted" style="font-size:11px">' + T('معدل آخر ٧ أيام') + '</div>' +
        '<div style="font-size:15px;font-weight:800">' + (r ? an(Math.abs(Math.round(r.total))) + '٪' : '—') + '</div>' +
        (r ? '<div class="muted" style="font-size:10px">' + (r.total >= 0 ? T('زيادة') : T('نقصان')) + ' · ' + T('يوميًا') + ' ' + an(Math.abs(Math.round(r.perDay * 10) / 10)) + '٪</div>' : '') +
        '</div>' +
        '<div style="flex:1;background:var(--gold-tint);border-radius:14px;padding:10px">' +
        '<div class="muted" style="font-size:11px">' + T('أهداف القسم') + '</div>' +
        '<div style="font-size:15px;font-weight:800">' + an(gs.length) + '</div></div></div>' +
        '<div style="margin-top:14px">' + chart(data.points) + '</div>' +
        '<button class="btn-line" style="width:100%;margin-top:10px" data-act="goalSectionSnap" data-arg="[]">' + T('سجّل نقطة النهارده') + '</button></div>';

      h += '<div class="card"><div class="card-h"><h3>' + T('أهداف القسم') + '</h3><span class="muted" style="font-size:11.5px">' + T('اضغط على هدف لتفاصيله') + '</span></div>' +
        (gs.length ? gs.map(function (g) {
          var p = App.goalPct(g);
          return '<div class="srow" data-act="goalDrill" data-arg="' + A.esc(JSON.stringify([g.id])) + '" style="cursor:pointer">' +
            '<span style="flex:1;font-size:13px">' + esc(g.title) + '</span>' +
            '<span class="muted" style="font-size:12px">' + an(g.done || 0) + ' ' + T('من') + ' ' + an(g.target || 0) + ' · ' + an(p) + '٪</span>' +
            '<span style="color:var(--muted2);margin-right:6px">‹</span></div>';
        }).join('') : '<div class="muted" style="font-size:13px">' + T('مفيش أهداف في القسم ده.') + '</div>') + '</div>';
    }

    el.innerHTML = h + '<div style="height:14px"></div>';
    hideFab();
  }
  function hideFab() {
    var f = document.getElementById('fab');
    if (f) f.style.display = 'none';
  }

  var baseGoals = App.screens.goals;
  App.screens.goals = function () {
    if (open) { render(); return; }
    if (baseGoals) return baseGoals.apply(this, arguments);
  };

  App.goalSectionOpen = function (k) {
    open = TYPES.indexOf(k) >= 0 ? k : 'secondary';
    tab = 'log'; drill = null;
    A.render();
  };
  App.goalSectionClose = function () {
    open = null; drill = null;
    var f = document.getElementById('fab');
    if (f) f.style.display = 'flex';
    A.render();
  };
  App.goalSectionTab = function (t) { tab = t; drill = null; A.render(); };
  App.goalDrill = function (gid) { drill = gid; A.render(); };
  App.goalDrillClose = function () { drill = null; A.render(); };
  App.goalSectionSnap = function () {
    App.goalSectionData(open);
    var s = S();
    var d = A.today(), p = App.sectionPct(open);
    var pts = App.goalSectionData(open).points;
    var found = false;
    for (var i = 0; i < pts.length; i++) if (pts[i].d === d) { pts[i].p = p; found = true; }
    if (!found) { pts.push({ d: d, p: p }); pts.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); }); }
    A.save(); A.toast(T('اتسجلت نقطة')); A.render();
  };

  App.goalSectionNoteAdd = function () {
    var el = document.getElementById('gsNote');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الملاحظة')); return; }
    App.goalSectionData(open).notes.push({ id: A.id(), ts: Date.now(), text: v });
    App.goalLog(open, 'note', T('إضافة في القسم') + ': ' + v.slice(0, 60));
    A.save(); A.render();
  };
  App.goalSectionNoteDel = function (nid) {
    var sec = App.goalSectionData(open);
    for (var i = 0; i < sec.notes.length; i++) if (sec.notes[i].id === nid) { sec.notes.splice(i, 1); break; }
    A.save(); A.render();
  };
  App.goalSectionPlanAdd = function () {
    var el = document.getElementById('gsPlan');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الخطوة')); return; }
    App.goalSectionData(open).plan.push({ id: A.id(), text: v, done: false });
    App.goalLog(open, 'step-add', T('خطوة جديدة في الخطة') + ': ' + v.slice(0, 60));
    A.save(); A.render();
  };
  App.goalSectionPlanToggle = function (pid) {
    var sec = App.goalSectionData(open);
    for (var i = 0; i < sec.plan.length; i++) {
      if (sec.plan[i].id === pid) {
        sec.plan[i].done = !sec.plan[i].done;
        App.goalLog(open, sec.plan[i].done ? 'stage-done' : 'stage-open', T('خطوة الخطة') + ' «' + sec.plan[i].text + '»: ' + (sec.plan[i].done ? T('اتقفلت') : T('اتفتحت')));
        break;
      }
    }
    A.save(); A.render();
  };
  App.goalSectionPlanDel = function (pid) {
    var sec = App.goalSectionData(open);
    for (var i = 0; i < sec.plan.length; i++) {
      if (sec.plan[i].id === pid) {
        App.goalLog(open, 'step-del', T('خطوة اتحذفت من الخطة') + ': «' + sec.plan[i].text + '»');
        sec.plan.splice(i, 1);
        break;
      }
    }
    A.save(); A.render();
  };
})();

;
/* ==== p50-tasks-pro.js ==== */
/* Khaled Yousry — المهام: تقويم + تصنيفات + نجمة + فرز وفلترة + قادم + إضافة سريعة
   + حقول المهمة الناقصة (ملاحظات، مرفقات صور، تاريخ استحقاق، تكرار مرن).
   ------------------------------------------------------------------
   الحقول الجديدة على المهمة (وكلها اختيارية، والقديم بيترحّل تلقائيًا):
     date      'YYYY-MM-DD'  يوم التنفيذ (كان d: today/tomorrow/week)
     endDate   'YYYY-MM-DD'  لنهاية الأحداث الممتدة
     due       'YYYY-MM-DD'  تاريخ استحقاق منفصل عن يوم التنفيذ
     notes     نص
     attachments [{id,name,mime,dataUrl}]  (حد أقصى ٣ صور، كل واحدة ≤ ~150 ك.ب)
     categoryId  مع s.taskCategories = [{id,name,color}]
     starred   boolean
     rep       {kind:'none'|'daily'|'weekly'|'monthly'|'every_n', days:[0-6], n, until}
   الترحيل مرة واحدة عند التحميل، وما بيمسحش أي بيانات قديمة. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function an(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  if (!A || !App.screens) return;

  var MONTH_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var COLORS = ['#2A8C70', '#254D99', '#8E5BA6', '#C4574A', '#D08A2C', '#3E8FA8', '#B5586E', '#6B8E23'];

  /* ---------- ترحيل ---------- */
  function repObj(r) {
    if (r && typeof r === 'object') {
      var k = r.kind || 'none';
      if (['none', 'daily', 'weekly', 'monthly', 'every_n'].indexOf(k) < 0) k = 'none';
      return { kind: k, days: Array.isArray(r.days) ? r.days : [], n: Math.max(1, parseInt(r.n, 10) || 1), until: r.until || '' };
    }
    var s = String(r || 'none');
    if (s === 'daily' || s === 'weekly' || s === 'monthly') return { kind: s, days: [], n: 1, until: '' };
    return { kind: 'none', days: [], n: 1, until: '' };
  }
  function migrate() {
    var s = S(), changed = false;
    if (!Array.isArray(s.tasks)) { s.tasks = []; changed = true; }
    if (!Array.isArray(s.taskCategories)) { s.taskCategories = []; changed = true; }
    for (var i = 0; i < s.tasks.length; i++) {
      var t = s.tasks[i];
      if (!t || typeof t !== 'object') continue;
      if (typeof t.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.date)) {
        var d = A.today();
        if (t.d === 'tomorrow') d = A.ymd(A.addDays(new Date(), 1));
        else if (t.d === 'week') d = '';
        if (t.d === 'today' || t.d === 'tomorrow') t.date = d;
        else if (!('date' in t)) t.date = '';
        changed = true;
      }
      if (typeof t.rep !== 'object' || t.rep === null) { t.rep = repObj(t.rep); changed = true; }
      if (typeof t.starred !== 'boolean') { t.starred = false; changed = true; }
      if (typeof t.notes !== 'string') { t.notes = t.notes || ''; changed = true; }
      if (!Array.isArray(t.attachments)) { t.attachments = []; changed = true; }
      if (typeof t.categoryId !== 'string') { t.categoryId = t.categoryId || ''; changed = true; }
      if (typeof t.due !== 'string') { t.due = t.due || ''; changed = true; }
    }
    /* تصنيف افتراضي واحد من الوسم القديم لو موجود */
    if (!s.taskCategories.length) {
      var seen = {};
      for (var j = 0; j < s.tasks.length; j++) {
        var tg = s.tasks[j].tag;
        if (!tg || seen[tg]) continue;
        seen[tg] = 1;
        s.taskCategories.push({ id: A.id(), name: tg, color: COLORS[s.taskCategories.length % COLORS.length] });
      }
      if (s.taskCategories.length) {
        for (var k = 0; k < s.tasks.length; k++) {
          var tg2 = s.tasks[k].tag;
          if (!tg2) continue;
          for (var c = 0; c < s.taskCategories.length; c++) if (s.taskCategories[c].name === tg2) s.tasks[k].categoryId = s.taskCategories[c].id;
        }
        changed = true;
      }
    }
    if (changed) A.save();
  }
  migrate();

  function catById(id) {
    var cs = S().taskCategories || [];
    for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
    return null;
  }
  function taskDate(t) { return t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : ''; }
  function isMulti(t) { return !!(t.endDate && taskDate(t) && t.endDate > t.date); }
  function spansDay(t, day) {
    if (!isMulti(t)) return taskDate(t) === day;
    return t.date <= day && t.endDate >= day;
  }
  function repText(t) {
    var r = t.rep || {};
    if (!r.kind || r.kind === 'none') return '';
    if (r.kind === 'daily') return T('كل يوم');
    if (r.kind === 'weekly') return r.days && r.days.length ? r.days.map(function (d) { return A.dayLetter(d); }).join(' ') : T('كل أسبوع');
    if (r.kind === 'monthly') return T('شهري');
    if (r.kind === 'every_n') return T('كل') + ' ' + an(r.n) + ' ' + T('أيام');
    return '';
  }

  /* ---------- ستايل ---------- */
  (function () {
    if (document.getElementById('p50css')) return;
    var st = document.createElement('style'); st.id = 'p50css';
    st.textContent = '.task .txt{min-width:0;flex:1}.task .task-t{font-size:14.5px;font-weight:700;line-height:1.6;white-space:normal}' +
      '.task-meta{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-top:4px;font-size:11px;color:var(--muted)}' +
      '.task-meta .pill{font-size:10.5px;padding:2px 7px}' +
      '.task-note{font-size:11px;color:var(--muted);line-height:1.6;margin-top:3px;max-height:18px;overflow:hidden}' +
      '.task .cb{flex:0 0 auto}.task .task-more{flex:0 0 auto}';
    document.head.appendChild(st);
  })();

  /* ---------- صف المهمة ---------- */
  /* ---------- صف المهمة ---------- */
  var DOTS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>';
  var PR = { high: ['p-high', 'عالية'], mid: ['p-mid', 'مهم'], low: ['p-low', 'عادي'] };
  A.taskRow = function (t, compact) {
    var pr = PR[t.p] || PR.low;
    var bits = '<span>' + esc(A.fmtClock(t.time) || '—') + '</span>' +
      '<span class="pill ' + pr[0] + '">' + T(pr[1]) + '</span>';
    var cat = catById(t.categoryId);
    if (cat) bits += '<span class="pill p-tag" style="background:' + cat.color + '1f;color:' + cat.color + '">' + esc(cat.name) + '</span>';
    else if (t.tag) bits += '<span class="pill p-tag">' + esc(t.tag) + '</span>';
    if (t.due && t.due !== taskDate(t)) bits += '<span class="pill p-tag">' + T('تسليم') + ' <span dir="ltr">' + an(Number(t.due.slice(8))) + '/' + an(Number(t.due.slice(5, 7))) + '</span></span>';
    var rt = repText(t);
    if (rt) bits += '<span class="pill p-tag">' + rt + '</span>';
    if (isMulti(t)) bits += '<span class="pill p-tag">' + T('حتى') + ' <span dir="ltr">' + an(Number(t.endDate.slice(8))) + '/' + an(Number(t.endDate.slice(5, 7))) + '</span></span>';
    if (t.attachments && t.attachments.length) bits += '<span class="pill p-tag">' + an(t.attachments.length) + ' ' + T('صورة') + '</span>';
    if (t.starred) bits += '<span style="color:#D08A2C;font-weight:900">★</span>';
    var notes = t.notes ? '<div class="task-note">' + esc(t.notes.slice(0, 120)) + '</div>' : '';
    return '<div class="task' + (t.done ? ' done' : '') + '">' +
      '<div class="txt" data-act="toggleTask" data-arg="[&quot;' + t.id + '&quot;]">' +
      '<div class="task-t">' + esc(t.t) + '</div>' +
      (compact ? '' : '<div class="task-meta">' + bits + '</div>' + notes) +
      '</div>' +
      '<button class="task-more" data-act="taskSheet" data-arg="[&quot;' + t.id + '&quot;]" aria-label="خيارات">' + DOTS + '</button>' +
      '<div class="cb' + (t.done ? ' on' : '') + '" data-act="toggleTask" data-arg="[&quot;' + t.id + '&quot;]">' + A.IC.check.replace('stroke-width="1.9"', 'stroke-width="2.6"') + '</div>' +
      '</div>';
  };

  /* ---------- شيت المهمة: الحقول الناقصة ---------- */
  var sheetBase = App.taskSheet;
  function findTask(tid) {
    var s = S();
    for (var i = 0; i < s.tasks.length; i++) if (s.tasks[i].id === tid) return s.tasks[i];
    return null;
  }
  App.taskSheet = function (tid) {
    sheetBase(tid);
    var sheet = document.querySelector('.sheet');
    var t = findTask(tid);
    if (!sheet || !t) return;
    var box = document.createElement('div');
    var cat = t.categoryId;
    var cats = S().taskCategories || [];
    box.innerHTML =
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('التصنيف') + '</div>' +
      '<div class="chips" style="margin-bottom:10px;flex-wrap:wrap">' +
      '<button class="chip' + (!cat ? ' on' : '') + '" data-act="taskSetCat" data-arg="' + A.esc(JSON.stringify([tid, ''])) + '">' + T('بدون') + '</button>' +
      cats.map(function (c) {
        return '<button class="chip' + (cat === c.id ? ' on' : '') + '" style="border-color:' + c.color + '" data-act="taskSetCat" data-arg="' + A.esc(JSON.stringify([tid, c.id])) + '">' + esc(c.name) + '</button>';
      }).join('') +
      '<button class="chip" data-act="taskNewCat" data-arg="' + A.esc(JSON.stringify([tid])) + '">+ ' + T('تصنيف') + '</button></div>' +
      '<div style="display:flex;gap:8px;margin-bottom:10px">' +
      '<button class="btn-line" style="flex:1;padding:9px" data-act="taskStar" data-arg="' + A.esc(JSON.stringify([tid])) + '">' + (t.starred ? '★ ' + T('مميّزة') : '☆ ' + T('ميّزها')) + '</button>' +
      '<input id="tDue" type="date" lang="ar" value="' + esc(t.due || '') + '" style="flex:1" onchange="App.taskSetDue(\'' + tid + '\', this.value)" aria-label="' + T('تاريخ الاستحقاق') + '">' +
      '</div>' +
      '<div style="font-size:13px;font-weight:800;margin:6px 0">' + T('ملاحظات المهمة') + '</div>' +
      '<textarea id="tNotes" rows="3" style="width:100%;border-radius:12px;border:1px solid var(--line);padding:10px;font-family:inherit">' + esc(t.notes || '') + '</textarea>' +
      '<button class="btn-line" style="width:100%;margin-top:8px" data-act="taskSaveNotes" data-arg="' + A.esc(JSON.stringify([tid])) + '">' + T('حفظ الملاحظات') + '</button>' +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('مرفقات') + ' (' + an((t.attachments || []).length) + '/' + an(3) + ')</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
      (t.attachments || []).map(function (at, i) {
        return '<div style="position:relative;width:64px;height:64px;border-radius:12px;overflow:hidden;border:1px solid var(--line)">' +
          '<img src="' + at.dataUrl + '" alt="' + esc(at.name) + '" style="width:100%;height:100%;object-fit:cover" data-act="taskAttachOpen" data-arg="' + A.esc(JSON.stringify([tid, i])) + '">' +
          '<button data-act="taskAttachDel" data-arg="' + A.esc(JSON.stringify([tid, i])) + '" style="position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:12px;line-height:1">×</button></div>';
      }).join('') + '</div>' +
      '<input id="tAtt" type="file" accept="image/*" style="display:none" onchange="App.taskAttachAdd(\'' + tid + '\', this)">' +
      '<button class="btn-line" style="width:100%" data-act="taskAttachPick" data-arg="[]">+ ' + T('صورة') + '</button>' +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('التكرار') + '</div>' +
      '<div class="chips" style="margin-bottom:8px">' +
      [['none', 'بدون'], ['daily', 'يومي'], ['weekly', 'أسبوعي'], ['monthly', 'شهري'], ['every_n', 'كل N أيام']].map(function (k) {
        return '<button class="chip' + ((t.rep || {}).kind === k[0] ? ' on' : '') + '" data-act="taskSetRep" data-arg="' + A.esc(JSON.stringify([tid, k[0]])) + '">' + T(k[1]) + '</button>';
      }).join('') + '</div>' +
      ((t.rep || {}).kind === 'every_n'
        ? '<input id="tRepN" type="number" min="1" max="365" value="' + an((t.rep || {}).n || 1) + '" style="margin-bottom:8px" onchange="App.taskSetRepN(\'' + tid + '\', this.value)" aria-label="' + T('كل كام يوم') + '">'
        : '') +
      ((t.rep || {}).kind === 'weekly'
        ? '<div class="chips" style="margin-bottom:8px">' + [0, 1, 2, 3, 4, 5, 6].map(function (d) {
            var on = ((t.rep || {}).days || []).indexOf(d) >= 0;
            return '<button class="chip' + (on ? ' on' : '') + '" data-act="taskRepDay" data-arg="' + A.esc(JSON.stringify([tid, d])) + '">' + A.dayLetter(d) + '</button>';
          }).join('') + '</div>'
        : '') +
      ((t.rep || {}).kind !== 'none'
        ? '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span class="muted" style="font-size:12px">' + T('ينتهي في') + '</span>' +
          '<input type="date" id="tRepUntil" lang="ar" value="' + esc((t.rep || {}).until || '') + '" style="flex:1" onchange="App.taskSetRepUntil(\'' + tid + '\', this.value)"></div>'
        : '') +
      '<div style="font-size:13px;font-weight:800;margin:12px 0 6px">' + T('الأيام') + '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:8px">' +
      '<input type="date" id="tDate" lang="ar" value="' + esc(taskDate(t)) + '" style="flex:1" onchange="App.taskSetDate(\'' + tid + '\', this.value)" aria-label="' + T('يوم التنفيذ') + '">' +
      '<input type="date" id="tEnd" lang="ar" value="' + esc(t.endDate || '') + '" style="flex:1" onchange="App.taskSetEnd(\'' + tid + '\', this.value)" aria-label="' + T('آخر يوم') + '">' +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-bottom:6px">' + T('الثاني اختياري — لو الحدث ممتد لأكتر من يوم.') + '</div>';
    var saveBtn = sheet.querySelector('[data-act="saveTaskEdit"], [data-act="saveTask"]');
    if (saveBtn && saveBtn.parentNode === sheet) sheet.insertBefore(box, saveBtn);
    else sheet.insertBefore(box, sheet.lastChild);
  };

  function reopen(tid) {
    A.save();
    try { A.closeSheet(); } catch (e) {}
    A.render();
    setTimeout(function () { App.taskSheet(tid); }, 70);
  }
  App.taskSetCat = function (tid, cid) { var t = findTask(tid); if (!t) return; t.categoryId = cid || ''; reopen(tid); };
  App.taskStar = function (tid) { var t = findTask(tid); if (!t) return; t.starred = !t.starred; A.save(); A.render(); A.toast(t.starred ? T('اتميّزت') : T('اتشالت النجمة')); };
  App.taskSetDue = function (tid, v) { var t = findTask(tid); if (!t) return; t.due = v || ''; A.save(); A.toast(T('اتحفظ')); };
  App.taskSetDate = function (tid, v) { var t = findTask(tid); if (!t) return; t.date = v || ''; A.save(); A.toast(T('اتحفظ')); };
  App.taskSetEnd = function (tid, v) { var t = findTask(tid); if (!t) return; t.endDate = v || ''; A.save(); A.toast(T('اتحفظ')); };
  App.taskSaveNotes = function (tid) {
    var t = findTask(tid), el = document.getElementById('tNotes');
    if (!t || !el) return;
    t.notes = App.clean(el.value || '').replace(/<[^>]*>/g, '').slice(0, 2000);
    A.save(); A.toast(T('اتحفظت الملاحظات'));
  };
  App.taskSetRep = function (tid, kind) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    t.rep.kind = kind;
    if (kind === 'none') { t.rep.days = []; t.rep.until = ''; }
    reopen(tid);
  };
  App.taskSetRepN = function (tid, v) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    t.rep.n = Math.max(1, Math.min(365, parseInt(v, 10) || 1));
    A.save(); A.toast(T('اتحفظ'));
  };
  App.taskSetRepUntil = function (tid, v) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    t.rep.until = v || '';
    A.save(); A.toast(T('اتحفظ'));
  };
  App.taskRepDay = function (tid, d) {
    var t = findTask(tid);
    if (!t) return;
    t.rep = repObj(t.rep);
    var i = t.rep.days.indexOf(d);
    if (i >= 0) t.rep.days.splice(i, 1); else t.rep.days.push(d);
    reopen(tid);
  };
  App.taskNewCat = function (tid) {
    A.openSheet('<h3>' + T('تصنيف جديد') + '</h3>' +
      '<input type="text" id="catName" placeholder="' + T('اسم التصنيف…') + '">' +
      '<div class="chips" style="margin:10px 0 14px">' + COLORS.map(function (c, i) {
        return '<button class="chip' + (i === 0 ? ' on' : '') + '" style="background:' + c + '22;border-color:' + c + '" data-act="pickCatColor" data-arg="' + A.esc(JSON.stringify([c])) + '">' + '●' + '</button>';
      }).join('') + '</div>' +
      '<button class="go" data-act="taskSaveCat" data-arg="' + A.esc(JSON.stringify([tid])) + '">' + T('حفظ') + '</button>');
    catColor = COLORS[0];
    setTimeout(function () { var e = document.getElementById('catName'); if (e) e.focus(); }, 60);
  };
  var catColor = COLORS[0];
  App.pickCatColor = function (c) {
    catColor = c;
    var chips = document.querySelectorAll('#sheet .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
    var b = document.querySelector('#sheet .chip[data-arg*="' + c + '"]');
    if (b) b.classList.add('on');
  };
  App.taskSaveCat = function (tid) {
    var el = document.getElementById('catName');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب اسم التصنيف')); return; }
    var s = S();
    var c = { id: A.id(), name: App.clean(v).slice(0, 30), color: catColor };
    s.taskCategories.push(c);
    var t = findTask(tid);
    if (t) t.categoryId = c.id;
    A.save(); A.closeSheet(); A.render();
    if (tid) setTimeout(function () { App.taskSheet(tid); }, 80);
  };

  /* ---------- المرفقات: ضغط لـ 1024px و~150 ك.ب ---------- */
  App.taskAttachPick = function () { var i = document.getElementById('tAtt'); if (i) i.click(); };
  App.taskAttachAdd = function (tid, input) {
    var t = findTask(tid);
    var f = input && input.files && input.files[0];
    if (!t || !f) return;
    if ((t.attachments || []).length >= 3) { A.toast(T('الحد ٣ صور للمهمة')); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1024, w = img.width, h = img.height;
        if (w > max || h > max) { var k = Math.min(max / w, max / h); w = Math.round(w * k); h = Math.round(h * k); }
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        var q = 0.72, data = cv.toDataURL('image/jpeg', q);
        while (data.length > 210000 && q > 0.3) { q -= 0.12; data = cv.toDataURL('image/jpeg', q); }
        t.attachments = t.attachments || [];
        t.attachments.push({ id: A.id(), name: f.name || 'image', mime: 'image/jpeg', dataUrl: data });
        A.save(); A.toast(T('اتضافت الصورة'));
        reopen(tid);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  };
  App.taskAttachDel = function (tid, i) {
    var t = findTask(tid);
    if (!t || !t.attachments) return;
    t.attachments.splice(i, 1);
    A.save(); reopen(tid);
  };
  App.taskAttachOpen = function (tid, i) {
    var t = findTask(tid);
    if (!t || !t.attachments || !t.attachments[i]) return;
    A.openSheet('<img src="' + t.attachments[i].dataUrl + '" alt="' + esc(t.attachments[i].name) + '" style="width:100%;border-radius:14px">' +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet" data-arg="[]">' + T('إغلاق') + '</button>');
  };

  /* ---------- إضافة سريعة ---------- */
  App.quickAdd = function (day) {
    A.openSheet('<h3>' + T('إضافة سريعة') + '</h3>' +
      '<input type="text" id="qaT" placeholder="' + T('اسم المهمة…') + '" autocomplete="off">' +
      '<input type="date" id="qaD" lang="ar" value="' + esc(day || A.today()) + '">' +
      '<button class="go" data-act="quickAddSave" data-arg="[]">' + T('حفظ') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="fab" data-arg="[]">' + T('تفاصيل أكتر') + '</button>');
    setTimeout(function () { var e = document.getElementById('qaT'); if (e) e.focus(); }, 60);
  };
  App.quickAddSave = function () {
    var tEl = document.getElementById('qaT'), dEl = document.getElementById('qaD');
    var v = (tEl && tEl.value || '').trim();
    if (!v) { A.toast(T('اكتب المهمة')); return; }
    var s = S();
    s.tasks.push({
      id: A.id(), t: v, d: 'today', date: (dEl && dEl.value) || A.today(), done: false, p: 'mid',
      time: '—', tag: '', rep: repObj('none'), starred: false, notes: '', attachments: [], categoryId: '', due: ''
    });
    A.save(); A.closeSheet(); A.render(); A.toast(T('أُضيفت'));
  };

  /* ---------- شاشة المهام ---------- */
  var view = 'list', filter = 'today', catFilter = '', sortBy = 'date', monthAnchor = null, pickedDay = '';
  App.taskView = function (v) { view = v; A.render(); };
  App.taskFilter = function (f) { filter = f; A.render(); };
  App.taskCat = function (c) { catFilter = (catFilter === c ? '' : c); A.render(); };
  App.taskSort = function (s2) { sortBy = s2; A.render(); };
  App.taskPickDay = function (d) { pickedDay = d; A.render(); };
  App.taskMonthStep = function (n) {
    var b = monthAnchor ? new Date(monthAnchor) : new Date();
    b.setMonth(b.getMonth() + n);
    monthAnchor = A.ymd(b);
    A.render();
  };

  function openTasks() {
    var out = [];
    var all = S().tasks || [];
    for (var i = 0; i < all.length; i++) if (!all[i].done) out.push(all[i]);
    return out;
  }
  function sortList(arr) {
    return arr.slice().sort(function (a, b) {
      if (sortBy === 'priority') {
        var w = { high: 0, mid: 1, low: 2 };
        return (w[a.p] || 1) - (w[b.p] || 1);
      }
      if (sortBy === 'category') {
        var ca = catById(a.categoryId), cb = catById(b.categoryId);
        return String(ca ? ca.name : '').localeCompare(String(cb ? cb.name : ''));
      }
      var da = taskDate(a) || '9999', db = taskDate(b) || '9999';
      if (da !== db) return da < db ? -1 : 1;
      return String(a.time || '').localeCompare(String(b.time || ''));
    });
  }
  function rowFor(t) { return A.taskRow(t, false); }

  function listView() {
    var today = A.today();
    var all = S().tasks || [];
    var shown = [];
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (catFilter && t.categoryId !== catFilter) continue;
      if (filter === 'starred' && !t.starred) continue;
      if (filter === 'done' && !t.done) continue;
      if (filter === 'open' && t.done) continue;
      shown.push(t);
    }
    var secs = [];
    if (filter === 'starred' || filter === 'done') {
      secs.push([filter === 'done' ? T('المكتملة') : T('المميّزة'), sortList(shown)]);
    } else {
      var todays = [], upcoming = [], nodate = [], doneToday = [];
      for (var j = 0; j < shown.length; j++) {
        var x = shown[j];
        if (x.done) { if (x.doneDate === today) doneToday.push(x); continue; }
        var d = taskDate(x);
        if (!d) nodate.push(x);
        else if (d <= today) todays.push(x);
        else upcoming.push(x);
      }
      secs.push([T('اليوم'), sortList(todays)]);
      secs.push([T('قادم'), sortList(upcoming)]);
      if (nodate.length) secs.push([T('بدون تاريخ'), sortList(nodate)]);
      if (doneToday.length) secs.push([T('خلصت النهارده'), sortList(doneToday)]);
    }
    var h = '';
    for (var k = 0; k < secs.length; k++) {
      var arr = secs[k][1];
      if (!arr.length) continue;
      h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 20px 4px">' +
        '<span style="font-size:15px;font-weight:800">' + secs[k][0] + '</span>' +
        '<span class="muted" style="font-size:12px">' + an(arr.length) + '</span></div>' +
        '<div class="card" style="padding:6px 16px">' + arr.map(rowFor).join('') + '</div>';
    }
    if (!h) h = '<div class="card"><div class="empty">' + T('مفيش مهام هنا.') + '</div></div>';
    return h;
  }

  function calendarView() {
    var base = monthAnchor ? new Date(monthAnchor + 'T12:00:00') : new Date();
    var y = base.getFullYear(), m = base.getMonth();
    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), startDow = first.getDay();
    var tasks = S().tasks || [];
    var byDay = {}, multi = [];
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      var d = taskDate(t);
      if (!d) continue;
      if (isMulti(t)) {
        multi.push(t);
        var cur = new Date(d + 'T12:00:00'), end = new Date(t.endDate + 'T12:00:00'), guard = 0;
        while (cur <= end && guard++ < 400) { var kk = A.ymd(cur); (byDay[kk] = byDay[kk] || []).push(t); cur = A.addDays(cur, 1); }
      } else { (byDay[d] = byDay[d] || []).push(t); }
    }
    /* صفوف الأسابيع: كل صف ٧ خانات + مسار للأشرطة */
    var rows = [], row = new Array(7).fill(null), firstDayOfRow = 1 - startDow;
    for (var lead = 0; lead < startDow; lead++) row[lead] = null;
    for (var d2 = 1; d2 <= days; d2++) {
      var col = (startDow + d2 - 1) % 7;
      row[col] = d2;
      if (col === 6) { rows.push({ cells: row, first: firstDayOfRow }); row = new Array(7).fill(null); firstDayOfRow = d2 + 1; }
    }
    if (row.some(function (x) { return x; })) rows.push({ cells: row, first: firstDayOfRow });

    var h = '<div class="card" style="padding:12px 12px 10px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
      '<button class="btn-line" style="padding:6px 10px" data-act="taskMonthStep" data-arg="[-1]">‹</button>' +
      '<div style="font-size:14.5px;font-weight:800">' + T(MONTH_NAMES[m]) + ' ' + an(y) + '</div>' +
      '<button class="btn-line" style="padding:6px 10px" data-act="taskMonthStep" data-arg="[1]">›</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;margin-bottom:4px">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (w) { return '<div class="muted" style="font-size:10px;font-weight:700">' + A.dayLetter(w) + '</div>'; }).join('') + '</div>';

    rows.forEach(function (rw) {
      /* الأشرطة اللي بتعدّي على الأسبوع ده */
      var bars = [];
      for (var q = 0; q < multi.length; q++) {
        var mt = multi[q];
        var s1 = new Date(taskDate(mt) + 'T12:00:00'), e1 = new Date(mt.endDate + 'T12:00:00');
        var rowStart = new Date(y, m, rw.first), rowEnd = new Date(y, m, rw.first + 6);
        if (e1 < rowStart || s1 > rowEnd) continue;
        var from = s1 < rowStart ? rw.first : (s1.getMonth() !== m ? rw.first : s1.getDate());
        var to = e1 > rowEnd ? rw.first + 6 : (e1.getMonth() !== m ? rw.first + 6 : e1.getDate());
        var c1 = Math.max(0, from - rw.first), c2 = Math.min(6, to - rw.first);
        if (c2 < c1) continue;
        var cc = catById(mt.categoryId);
        bars.push({ c1: c1, c2: c2, color: cc ? cc.color : 'var(--teal)', label: mt.t, id: mt.id, open: !!(mt.rep && mt.rep.kind !== 'none') });
      }
      var barsHtml = bars.map(function (b, bi) {
        return '<button data-act="taskSheet" data-arg="[&quot;' + b.id + '&quot;]" style="grid-row:' + (bi + 2) + ';grid-column:' + (b.c1 + 1) + ' / ' + (b.c2 + 2) +
          ';border:0;cursor:pointer;height:15px;border-radius:4px;background:' + b.color + ';color:#fff;font-family:inherit;font-size:9px;font-weight:700;overflow:hidden;text-align:right;padding:0 4px;margin-top:2px;line-height:15px">' +
          esc(String(b.label).slice(0, 18)) + '</button>';
      }).join('');
      var cellsHtml = rw.cells.map(function (dn) {
        if (!dn) return '<div></div>';
        var key = A.ymd(new Date(y, m, dn));
        var list = byDay[key] || [];
        var singles = list.filter(function (x) { return !isMulti(x); });
        var dots = singles.slice(0, 3).map(function (t2) {
          var c = catById(t2.categoryId);
          return '<i style="display:inline-block;width:5px;height:5px;border-radius:50%;background:' + (c ? c.color : 'var(--teal)') + ';margin:0 1px"></i>';
        }).join('');
        var isToday = key === A.today(), isPicked = key === pickedDay;
        return '<div data-act="taskPickDay" data-arg="' + A.esc(JSON.stringify([key])) + '" style="grid-row:1;cursor:pointer;padding:5px 0 3px;border-radius:9px;' +
          (isPicked ? 'background:var(--teal-tint);' : (isToday ? 'background:var(--gold-tint);' : '')) + '">' +
          '<div style="font-size:11.5px;font-weight:800;' + (isToday ? 'color:var(--teal)' : '') + '">' + an(dn) + '</div>' +
          '<div style="height:7px">' + dots + '</div></div>';
      }).join('');
      h += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;margin-bottom:6px;position:relative">' +
        cellsHtml + barsHtml + '</div>';
    });
    h += '</div>';
    /* مهام اليوم المختار */
    var sel = pickedDay || A.today();
    var selList = (byDay[sel] || []).slice(0, 20);
    h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 20px 4px">' +
      '<span style="font-size:15px;font-weight:800">' + esc(A.dateLabel(new Date(sel + 'T12:00:00'))) + '</span>' +
      '<button class="btn-line" style="padding:6px 10px;font-size:12px" data-act="quickAddDay" data-arg="' + A.esc(JSON.stringify([sel])) + '">+ ' + T('مهمة') + '</button></div>';
    h += '<div class="card" style="padding:6px 16px">' + (selList.length ? selList.map(rowFor).join('') : '<div class="empty">' + T('مفيش مهام في اليوم ده.') + '</div>') + '</div>';
    return h;
  }

  App.screens.tasks = function () {
    var el = document.getElementById('s-tasks');
    if (!el) return;
    var s = S();
    var all = s.tasks || [];
    var today = A.today();
    var todays = all.filter(function (t) { return !t.done && taskDate(t) && taskDate(t) <= today; });
    var doneN = todays.filter(function (t) { return t.done; }).length;
    var cats = s.taskCategories || [];

    var h = '<div class="hdr"><div><div class="sub">' + an(todays.length) + ' ' + T('مهام اليوم') + '</div>' +
      '<h1>' + T('مهامي') + '</h1></div>' +
      '<button class="round-btn" data-act="quickAdd" data-arg="[]" aria-label="' + T('إضافة سريعة') + '">+</button></div>';

    /* تبويب العرض — سطر واحد بيتزحلق أفقي */
    h += '<div class="chips" style="padding:0 18px 6px;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch">' +
      '<button class="chip' + (view === 'list' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;list&quot;]">' + T('قائمة') + '</button>' +
      '<button class="chip' + (view === 'calendar' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;calendar&quot;]">' + T('تقويم') + '</button>' +
      '<button class="chip' + (view === 'week' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;week&quot;]">' + T('أسبوع') + '</button>' +
      '<button class="chip' + (view === 'days3' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;days3&quot;]">' + T('٣ أيام') + '</button>' +
      '<button class="chip' + (view === 'stats' ? ' on' : '') + '" style="flex:0 0 auto" data-act="taskView" data-arg="[&quot;stats&quot;]">' + T('إحصائيات') + '</button>' +
      '</div>';

    /* الترتيب — سطر منفصل، ومش بيبان في التقويم والإحصاءات */
    if (view === 'list') {
      h += '<div class="chips" style="padding:0 18px 6px;flex-wrap:wrap">' +
        '<button class="chip' + (sortBy === 'date' ? ' on' : '') + '" data-act="taskSort" data-arg="[&quot;date&quot;]">' + T('بالتاريخ') + '</button>' +
        '<button class="chip' + (sortBy === 'priority' ? ' on' : '') + '" data-act="taskSort" data-arg="[&quot;priority&quot;]">' + T('بالأولوية') + '</button>' +
        '<button class="chip' + (sortBy === 'category' ? ' on' : '') + '" data-act="taskSort" data-arg="[&quot;category&quot;]">' + T('بالتصنيف') + '</button>' +
        '</div>';
    }

    /* تصنيفات + مميّزة */
    h += '<div class="chips" style="padding:0 18px 8px">' +
      cats.map(function (c) {
        return '<button class="chip' + (catFilter === c.id ? ' on' : '') + '" style="border-color:' + c.color + '" data-act="taskCat" data-arg="' + A.esc(JSON.stringify([c.id])) + '">' + esc(c.name) + '</button>';
      }).join('') +
      '<button class="chip' + (filter === 'starred' ? ' on' : '') + '" data-act="taskFilter" data-arg="[&quot;starred&quot;]">★ ' + T('مميّزة') + '</button>' +
      '</div>';

    /* فلتر الحالة */
    h += '<div class="chips" style="padding:0 18px 8px">' +
      [['today', 'الكل'], ['open', 'مفتوح'], ['done', 'مكتمل']].map(function (f) {
        return '<button class="chip' + (filter === f[0] ? ' on' : '') + '" data-act="taskFilter" data-arg="' + A.esc(JSON.stringify([f[0]])) + '">' + T(f[1]) + '</button>';
      }).join('') +
      '</div>';

    if (view === 'list' && App.tasksExtra) h += App.tasksExtra();
    if (view === 'calendar') h += calendarView();
    else if (view === 'stats') h += (App.taskStatsView ? App.taskStatsView() : listView());
    else if (view === 'week' || view === 'days3') h += (App.taskWeekView ? App.taskWeekView(view === 'week' ? 7 : 3) : listView());
    else h += listView();
    el.innerHTML = h + '<div style="height:12px"></div>';
  };
})();

;
/* ==== p51-tasks-stats.js ==== */
/* إحصاءات المهام + مؤقت التركيز + الإدخال الصوتي
   ------------------------------------------------------------------
   • إحصاءات: عدد اللي خلصته، الأيام الكاملة، خريطة سنة كاملة، نسبة كل تصنيف
     (دونات)، مخطّط آخر ٧ أيام + نسبة الإنجاز + أكتر يوم بتنتج فيه.
   • مؤقت تركيز (٢٥ / ٥٠ دقيقة) بيتسجّل في focusLog.
   • إدخال صوتي بـ Web Speech، ولو المتصفح مش داعمه بيقولك اكتب عادي.
   كل الأرقام عربية والاتجاه RTL، والحساب من البيانات المحفوظة على الجهاز. */
(function () {
  'use strict';
  var A = App._;
  function S() { return A.state(); }
  function T(s) { return A.t ? A.t(s) : s; }
  function esc(s) { return A.esc(s); }
  function an(n) {
    var d = '٠١٢٣٤٥٦٧٨٩';
    return String(n == null ? '' : n).replace(/[0-9]/g, function (c) { return d[+c]; });
  }

  /* ---------- أدوات تاريخ ---------- */
  function ymd(d) { return A.ymd(d); }
  function dayBack(n) {
    var d = new Date();
    return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
  }
  function daysRange(n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) out.push(dayBack(i));
    return out;
  }
  function taskDate(t) { return t.date || t.d || ''; }

  /* يوم «كامل» = كل مهام اليوم ده خلصت، وفيه مهمة واحدة على الأقل */
  function perfectDays() {
    var byDay = {}, all = S().tasks || [];
    all.forEach(function (t) {
      var d = taskDate(t);
      if (!d || d.length < 10) return;
      byDay[d] = byDay[d] || { n: 0, done: 0 };
      byDay[d].n++;
      if (t.done) byDay[d].done++;
    });
    var total = 0;
    Object.keys(byDay).forEach(function (d) {
      var o = byDay[d];
      if (o.n > 0 && o.done === o.n && d <= A.today()) total++;
    });
    return total;
  }

  function doneOn(day) {
    var n = 0;
    (S().tasks || []).forEach(function (t) {
      if (t.done && (t.doneDate === day || (!t.doneDate && taskDate(t) === day))) n++;
    });
    return n;
  }

  /* ---------- دونات التصنيفات ---------- */
  function donut() {
    var s = S(), cats = s.taskCategories || [], tasks = s.tasks || [];
    var buckets = {};
    tasks.forEach(function (t) {
      if (!t.done) return;
      var k = t.categoryId || '_none';
      buckets[k] = (buckets[k] || 0) + 1;
    });
    var rows = [], total = 0;
    cats.forEach(function (c) {
      var v = buckets[c.id] || 0;
      if (v) { rows.push({ name: c.name, color: c.color, v: v }); total += v; }
    });
    if (buckets._none) { rows.push({ name: T('بدون تصنيف'), color: '#9AA5A0', v: buckets._none }); total += buckets._none; }
    if (!total) return '';
    var R = 46, C = 2 * Math.PI * R, off = 0;
    var segs = rows.map(function (r) {
      var len = C * (r.v / total);
      var el = '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="' + r.color + '" stroke-width="16" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 60 60)"></circle>';
      off += len;
      return el;
    }).join('');
    var legend = rows.map(function (r) {
      return '<div style="display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:5px">' +
        '<i style="width:9px;height:9px;border-radius:50%;background:' + r.color + ';display:inline-block"></i>' +
        '<span style="flex:1">' + esc(r.name) + '</span>' +
        '<b style="font-size:11.5px" dir="ltr">' + an(Math.round(r.v / total * 100)) + '%</b></div>';
    }).join('');
    return '<div class="card"><div class="sect">' + T('الإنجاز بالتصنيف') + '</div>' +
      '<div style="display:flex;align-items:center;gap:14px">' +
      '<svg viewBox="0 0 120 120" width="110" height="110" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="var(--line)" stroke-width="16"></circle>' + segs +
      '<text x="60" y="58" text-anchor="middle" font-size="17" font-weight="800" fill="currentColor" direction="ltr">' + an(total) + '</text>' +
      '<text x="60" y="74" text-anchor="middle" font-size="9" fill="currentColor" opacity=".6">' + T('مهمة') + '</text>' +
      '</svg><div style="flex:1;min-width:0">' + legend + '</div></div></div>';
  }

  /* ---------- خريطة السنة ---------- */
  function heatmap() {
    var counts = {}, max = 1;
    var all = S().tasks || [];
    all.forEach(function (t) {
      if (!t.done) return;
      var d = t.doneDate || taskDate(t);
      if (!d || d.length < 10) return;
      counts[d] = (counts[d] || 0) + 1;
      if (counts[d] > max) max = counts[d];
    });
    var cells = [], d0 = new Date();
    var start = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - 364);
    var lead = start.getDay();
    for (var i = 0; i < lead; i++) cells.push(null);
    for (var k = 0; k < 365; k++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k);
      var key = ymd(d);
      cells.push({ d: key, n: counts[key] || 0 });
    }
    var weeks = [];
    for (var w = 0; w < cells.length; w += 7) weeks.push(cells.slice(w, w + 7));
    function col(n) {
      if (!n) return 'var(--line)';
      var lv = n / max;
      if (lv > 0.75) return '#1F6B55';
      if (lv > 0.5) return '#2A8C70';
      if (lv > 0.25) return '#4FAF8E';
      return '#A8D6C4';
    }
    var grid = weeks.map(function (wk) {
      return '<div style="display:flex;flex-direction:column;gap:2px">' + wk.map(function (c) {
        if (!c) return '<i style="width:9px;height:9px"></i>';
        return '<i title="' + c.d + '" style="width:9px;height:9px;border-radius:2px;background:' + col(c.n) + ';display:block"></i>';
      }).join('') + '</div>';
    }).join('');
    return '<div class="card"><div class="sect">' + T('سنة كاملة') + '</div>' +
      '<div style="display:flex;gap:2px;direction:ltr;overflow:hidden;justify-content:center">' + grid + '</div>' +
      '<div class="muted" style="font-size:11px;margin-top:8px;text-align:center">' + T('كل مربّع يوم — الغامق أكتر إنجاز') + '</div></div>';
  }

  /* ---------- آخر ٧ أيام ---------- */
  function weekChart() {
    var days = daysRange(7), vals = days.map(doneOn), max = Math.max.apply(null, vals.concat([1]));
    var sum = vals.reduce(function (a, b) { return a + b; }, 0);
    var due = 0, doneDue = 0;
    (S().tasks || []).forEach(function (t) {
      var d = taskDate(t);
      if (d && days.indexOf(d) >= 0) { due++; if (t.done) doneDue++; }
    });
    var rate = due ? Math.round(doneDue / due * 100) : 0;
    var bars = days.map(function (d, i) {
      var h = Math.round(vals[i] / max * 62);
      var isT = d === A.today();
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">' +
        '<div style="height:62px;display:flex;align-items:flex-end"><i style="width:16px;height:' + Math.max(h, 2) + 'px;border-radius:5px;background:' + (isT ? 'var(--teal)' : '#A8D6C4') + ';display:block"></i></div>' +
        '<span style="font-size:9.5px;color:var(--muted)">' + A.dayLetter(new Date(d + 'T12:00:00').getDay()) + '</span></div>';
    }).join('');
    /* أكتر يوم إنتاجية */
    var byDow = [0, 0, 0, 0, 0, 0, 0];
    (S().tasks || []).forEach(function (t) {
      if (!t.done) return;
      var d = t.doneDate || taskDate(t);
      if (!d || d.length < 10) return;
      byDow[new Date(d + 'T12:00:00').getDay()] += 1;
    });
    var best = 0;
    for (var i = 1; i < 7; i++) if (byDow[i] > byDow[best]) best = i;
    var names = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
    var bestTxt = byDow[best] ? T(names[best]) : '—';
    return '<div class="card"><div class="sect">' + T('آخر ٧ أيام') + '</div>' +
      '<div style="display:flex;gap:6px;align-items:flex-end;margin-bottom:10px">' + bars + '</div>' +
      '<div style="display:flex;gap:8px">' +
      '<div style="flex:1;background:var(--teal-tint);border-radius:12px;padding:9px 10px">' +
      '<div style="font-size:11px;color:var(--muted)">' + T('نسبة الإنجاز') + '</div>' +
      '<div style="font-size:17px;font-weight:800" dir="ltr">' + an(rate) + '%</div></div>' +
      '<div style="flex:1;background:var(--gold-tint);border-radius:12px;padding:9px 10px">' +
      '<div style="font-size:11px;color:var(--muted)">' + T('أكتر يوم') + '</div>' +
      '<div style="font-size:14px;font-weight:800;margin-top:3px">' + esc(bestTxt) + '</div></div>' +
      '</div></div>';
  }


  /* كارت «إنجاز الشهر» — كان في p15 وبقى هنا لأن شاشة المهام اتغيّرت بالكامل */
  App.tasksExtra = function () {
    var s = S(), hist = s.taskHistory || {};
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var days = new Date(y, m + 1, 0).getDate(), start = new Date(y, m, 1).getDay();
    var maxN = 1;
    for (var k = 0; k < days; k++) {
      var kk = A.ymd(new Date(y, m, k + 1));
      if ((hist[kk] || 0) > maxN) maxN = hist[kk] || 0;
    }
    var cells = '';
    for (var b = 0; b < start; b++) cells += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var key = A.ymd(new Date(y, m, d));
      var n = hist[key] || 0;
      var pct = Math.min(1, n / maxN);
      var isT = key === A.today();
      cells += '<div><div style="position:relative;width:32px;height:32px;margin:0 auto">' +
        '<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="3"></circle>' +
        (n ? '<circle cx="18" cy="18" r="15" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linecap="round" stroke-dasharray="' +
          (94.2 * pct).toFixed(1) + ' 94.2" transform="rotate(-90 18 18)"></circle>' : '') + '</svg>' +
        '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;' +
        (isT ? 'color:var(--teal)' : 'color:var(--ink2)') + '"><span dir="ltr">' + an(d) + '</span></span></div></div>';
    }
    return '<div class="card" style="margin:0 18px 10px"><div class="card-h"><h3>' + T('إنجاز الشهر') + '</h3>' +
      '<span class="muted" style="font-size:12px">' + (App.arBestDayLabel ? App.arBestDayLabel(maxN) : an(maxN) + ' ' + T('في أفضل يوم')) + '</span></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (w) {
        return '<div class="muted" style="font-size:10px;font-weight:700">' + A.dayLetter(w) + '</div>';
      }).join('') + cells + '</div></div>';
  };

  /* ---------- الشاشة ---------- */
  App.taskStatsView = function () {
    var today = A.today();
    var todays = (S().tasks || []).filter(function (t) { return taskDate(t) === today; });
    var doneToday = todays.filter(function (t) { return t.done; }).length;
    var allDone = (S().tasks || []).filter(function (t) { return t.done; }).length;
    var pf = perfectDays();
    var log = S().focusLog || [];
    var focusMin = log.reduce(function (a, b) { return a + (b.min || 0); }, 0);
    function kpi(v, l, tint) {
      return '<div style="flex:1;background:' + tint + ';border-radius:14px;padding:11px 9px;text-align:center">' +
        '<div style="font-size:20px;font-weight:800;line-height:1.2"><span dir="ltr" style="unicode-bidi:isolate">' + an(v) + '</span></div>' +
        '<div style="font-size:10.5px;color:var(--muted);margin-top:3px">' + T(l) + '</div></div>';
    }
    return '<div style="padding:0 18px 8px;display:flex;gap:8px">' +
      kpi(doneToday, 'خلصت النهارده', 'var(--teal-tint)') +
      kpi(allDone, 'مهام مكتملة', 'var(--gold-tint)') +
      kpi(pf, 'أيام كاملة', '#EFE9F7') + '</div>' +
      (focusMin ? '<div class="card"><div class="sect">' + T('تركيز') + '</div><div style="font-size:14px">' +
        an(focusMin) + ' ' + T('دقيقة تركيز في') + ' ' + an(log.length) + ' ' + T('جلسة') + '</div></div>' : '') +
      weekChart() + donut() + heatmap() +
      '<div style="height:10px"></div>';
  };

  /* ---------- مؤقت التركيز ---------- */
  var fT = null, fLeft = 0, fRun = false, fMin = 25, fTask = '';
  function saveFocus(min) {
    var s = S();
    s.focusLog = s.focusLog || [];
    s.focusLog.push({ id: A.id(), ts: Date.now(), min: min, taskId: fTask || '' });
    A.save();
  }
  function paintTimer() {
    var el = document.getElementById('focusLeft');
    if (el) {
      var m = Math.floor(fLeft / 60), sec = fLeft % 60;
      el.textContent = an((m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec);
      var ring = document.getElementById('focusRing');
      if (ring) {
        var p = 1 - fLeft / (fMin * 60);
        var C = 2 * Math.PI * 52;
        ring.setAttribute('stroke-dasharray', (C * p).toFixed(1) + ' ' + C.toFixed(1));
      }
    }
  }
  function tickFocus() {
    if (!fRun) return;
    fLeft--;
    paintTimer();
    if (fLeft <= 0) {
      fRun = false;
      clearInterval(fT);
      saveFocus(fMin);
      try { A.toast(T('خلصت جلسة التركيز — ') + an(fMin) + ' ' + T('دقيقة')); } catch (e) {}
      try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
      A.closeSheet(); A.render();
    }
  }
  App.focusOpen = function (tid) {
    fTask = tid || '';
    fRun = false; fLeft = fMin * 60;
    if (fT) clearInterval(fT);
    var C = 2 * Math.PI * 52;
    A.openSheet('<h3>' + T('تركيز') + '</h3>' +
      '<div style="display:flex;justify-content:center;margin:6px 0 12px">' +
      '<svg viewBox="0 0 120 120" width="150" height="150" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="9"></circle>' +
      '<circle id="focusRing" cx="60" cy="60" r="52" fill="none" stroke="var(--teal)" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 ' + C.toFixed(1) + '" transform="rotate(-90 60 60)"></circle>' +
      '<text id="focusLeft" x="60" y="68" text-anchor="middle" font-size="24" font-weight="800" fill="currentColor" direction="ltr">' + an(fMin) + ':٠٠</text></svg></div>' +
      '<div class="chips" style="justify-content:center;margin-bottom:12px">' +
      [25, 50].map(function (m) {
        return '<button class="chip' + (fMin === m ? ' on' : '') + '" data-act="focusSet" data-arg="[' + m + ']">' + an(m) + ' ' + T('دقيقة') + '</button>';
      }).join('') + '</div>' +
      '<button class="go" id="focusBtn" data-act="focusToggle" data-arg="[]">' + T('ابدأ') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إغلاق') + '</button>');
  };
  App.focusSet = function (m) { fMin = m; fLeft = m * 60; fRun = false; if (fT) clearInterval(fT); App.focusOpen(fTask); };
  App.focusToggle = function () {
    var b = document.getElementById('focusBtn');
    if (fRun) { fRun = false; clearInterval(fT); if (b) b.textContent = T('كمّل'); return; }
    fRun = true;
    if (b) b.textContent = T('إيقاف مؤقت');
    if (!fLeft) fLeft = fMin * 60;
    fT = setInterval(tickFocus, 1000);
  };

  /* زر التركيز جوه شيت المهمة */
  var sheetBase = App.taskSheet;
  App.taskSheet = function (tid) {
    sheetBase(tid);
    var sh = document.querySelector('.sheet');
    if (!sh) return;
    var b = document.createElement('button');
    b.className = 'btn-line';
    b.style.cssText = 'width:100%;margin-top:8px';
    b.setAttribute('data-act', 'focusOpen');
    b.setAttribute('data-arg', A.esc(JSON.stringify([tid])));
    b.textContent = '⏱ ' + T('ابدأ تركيز على المهمة');
    sh.insertBefore(b, sh.lastChild);
  };

  /* ---------- الإدخال الصوتي ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  App.voiceInput = function (targetId) {
    var el = document.getElementById(targetId);
    if (!el) return;
    if (!SR) { A.toast(T('المتصفح ده مش بيدعم الإدخال الصوتي — اكتب عادي')); el.focus(); return; }
    var r = new SR();
    r.lang = 'ar-EG';
    r.interimResults = false;
    r.maxAlternatives = 1;
    var btn = document.querySelector('[data-act="voiceInput"][data-arg*="' + targetId + '"]');
    if (btn) btn.classList.add('on');
    r.onresult = function (ev) {
      var txt = '';
      for (var i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      txt = txt.trim();
      if (txt) el.value = (el.value ? el.value + ' ' : '') + txt;
      if (btn) btn.classList.remove('on');
      try { A.toast(T('اتكتب بالنطق')); } catch (e) {}
    };
    r.onerror = function () { if (btn) btn.classList.remove('on'); try { A.toast(T('ماسمعتش — جرّب تاني أو اكتب')); } catch (e) {} };
    r.onend = function () { if (btn) btn.classList.remove('on'); };
    try { r.start(); } catch (e) { if (btn) btn.classList.remove('on'); }
  };

  /* ميكروفون في الإضافة السريعة */
  var qaBase = App.quickAdd;
  App.quickAdd = function (day) {
    qaBase(day);
    var inp = document.getElementById('qaT');
    if (!inp) return;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;gap:8px;margin-top:8px';
    wrap.innerHTML = '<button class="btn-line" style="flex:1" data-act="voiceInput" data-arg="[&quot;qaT&quot;]">🎙 ' + T('قولها بصوتك') + '</button>';
    inp.parentNode.insertBefore(wrap, inp.nextSibling);
  };
})();

;
/* ==== p52-ar-fields.js ==== */
/* حقول التاريخ والوقت بالعربي — أرقام هندية وتنسيق يوم/شهر/سنة
   ------------------------------------------------------------------
   حقول المتصفح الأصلية (<input type=date>) بتظهر بشكل المتصفح: mm/dd/yyyy
   وأرقام لاتينية. هنا بنسيب الحقل الأصلي مخفي وشغّال زي ما هو (كل منطق
   الحفظ بيفضل كما هو)، وبنحط مكانه زرار عربي بيفتح بيكر فوق الشيت
   (مش بداله — الشيت اللي تحته بيفضل مفتوح زي ما هو):
   • تاريخ: شهر كامل بالأرقام العربية + اختصارات (اليوم/غدًا/بعد أسبوع/مسح)
   • وقت: ساعات ١٢ ودايرقايق + ص/م
   والاختيار بيحطّ القيمة في الحقل الأصلي ويطلق change، فمفيش منطق مكرر. */
(function () {
  'use strict';
  var A = App._;
  function T(s) { return A.t ? A.t(s) : s; }
  function esc(s) { return A.esc(s); }
  function an(n) {
    var d = '٠١٢٣٤٥٦٧٨٩';
    return String(n == null ? '' : n).replace(/[0-9]/g, function (c) { return d[+c]; });
  }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* ---------- أوقات عربية في كل الشاشات ---------- */
  var clockBase = A.fmtClock;
  A.fmtClock = function (str) { var out = clockBase(str); return out ? an(out) : out; };

  function arDate(ymd) {
    if (!ymd || ymd.length < 10) return T('اختَر تاريخ');
    var y = ymd.slice(0, 4), m = +ymd.slice(5, 7), d = +ymd.slice(8, 10);
    return an(d) + ' ' + MONTHS[m - 1] + ' ' + an(y);
  }
  function arTime(v) {
    var m = String(v || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return T('اختَر وقت');
    var hh = +m[1], mm = m[2];
    var ap = hh < 12 ? 'ص' : 'م';
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return an(h12) + ':' + an(mm) + ' ' + ap;
  }

  /* ---------- الغلاف (أوفرلاي فوق الشيت) ---------- */
  var ov = null, ctx = { target: '', kind: 'date', y: 0, m: 0, cur: '' };
  function overlay() {
    if (ov && document.body.contains(ov)) return ov;
    ov = document.createElement('div');
    ov.id = 'arPickWrap';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;background:rgba(20,28,26,.35)';
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    return ov;
  }
  function close() { if (ov) { try { ov.remove(); } catch (e) {} ov = null; } }
  function panel(html) {
    var w = overlay();
    w.innerHTML = '<div style="width:100%;max-height:82vh;overflow:auto;background:var(--card,#fff);border-radius:20px 20px 0 0;padding:16px 16px 22px;box-shadow:0 -6px 30px rgba(0,0,0,.14)">' + html + '</div>';
  }

  /* ---------- بيكر التاريخ ---------- */
  function openDate(targetId, current) {
    var base = (current && current.length >= 10) ? new Date(current + 'T12:00:00') : new Date();
    ctx = { target: targetId, kind: 'date', y: base.getFullYear(), m: base.getMonth(), cur: current || '' };
    paintDate();
  }
  function paintDate() {
    var y = ctx.y, m = ctx.m, cur = ctx.cur;
    var days = new Date(y, m + 1, 0).getDate(), start = new Date(y, m, 1).getDay();
    var today = A.today();
    var cells = '';
    for (var b = 0; b < start; b++) cells += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var key = y + '-' + (m + 1 < 10 ? '0' : '') + (m + 1) + '-' + (d < 10 ? '0' : '') + d;
      var on = key === cur, isT = key === today;
      cells += '<button data-d="' + key + '" style="border:0;cursor:pointer;background:' +
        (on ? 'var(--teal,#2A8C70)' : (isT ? 'var(--gold-tint,#F6EEDC)' : 'transparent')) +
        ';border-radius:10px;padding:8px 0;font-family:inherit;font-size:13.5px;font-weight:800;color:' +
        (on ? '#fff' : 'inherit') + '">' + an(d) + '</button>';
    }
    panel('<div style="font-size:15px;font-weight:800;text-align:center;margin-bottom:8px">' + T('اختَر التاريخ') + '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin:2px 0 10px">' +
      '<button data-s="-1" class="btn-line" style="padding:6px 14px;cursor:pointer">‹</button>' +
      '<div style="font-size:15px;font-weight:800">' + MONTHS[m] + ' ' + an(y) + '</div>' +
      '<button data-s="1" class="btn-line" style="padding:6px 14px;cursor:pointer">›</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (w) { return '<div style="font-size:10px;font-weight:700;opacity:.55">' + A.dayLetter(w) + '</div>'; }).join('') +
      cells + '</div>' +
      '<div class="chips" style="margin:14px 0 4px;flex-wrap:wrap">' +
      '<button class="chip" data-q="0">' + T('اليوم') + '</button>' +
      '<button class="chip" data-q="1">' + T('غدًا') + '</button>' +
      '<button class="chip" data-q="7">' + T('بعد أسبوع') + '</button>' +
      '<button class="chip" data-q="clear">' + T('مسح') + '</button></div>' +
      '<button data-x="1" class="btn-line" style="width:100%;margin-top:10px;cursor:pointer">' + T('إلغاء') + '</button>');
    bindDate();
  }
  function bindDate() {
    var w = overlay();
    w.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { commit(b.getAttribute('data-d')); });
    });
    w.querySelectorAll('[data-s]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = ctx.m + (+b.getAttribute('data-s')), y = ctx.y;
        if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
        ctx.m = m; ctx.y = y; paintDate();
      });
    });
    w.querySelectorAll('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q');
        if (q === 'clear') { commit(''); return; }
        commit(A.ymd(A.addDays(new Date(), +q)));
      });
    });
    var x = w.querySelector('[data-x]');
    if (x) x.addEventListener('click', close);
  }

  /* ---------- بيكر الوقت ---------- */
  function openTime(targetId, current) {
    var m = String(current || '').match(/^(\d{1,2}):(\d{2})/);
    var hh = m ? +m[1] : 9, mm = m ? m[2] : '00';
    ctx = { target: targetId, kind: 'time', y: 0, m: 0, cur: current || '', h: hh % 12 || 12, min: mm, pm: hh >= 12 };
    paintTime();
  }
  function paintTime() {
    var hours = '', i;
    for (i = 1; i <= 12; i++) hours += '<button class="chip' + (i === ctx.h ? ' on' : '') + '" data-h="' + i + '" style="cursor:pointer">' + an(i) + '</button>';
    var mins = ['00', '15', '30', '45'].map(function (x) {
      return '<button class="chip' + (x === ctx.min ? ' on' : '') + '" data-m="' + x + '" style="cursor:pointer">' + an(x) + '</button>';
    }).join('');
    panel('<div style="font-size:15px;font-weight:800;text-align:center;margin-bottom:10px">' + T('اختَر الوقت') + '</div>' +
      '<div style="font-size:12px;opacity:.6;margin-bottom:6px">' + T('الساعة') + '</div>' +
      '<div class="chips" style="flex-wrap:wrap;margin-bottom:12px">' + hours + '</div>' +
      '<div style="font-size:12px;opacity:.6;margin-bottom:6px">' + T('الدقيقة') + '</div>' +
      '<div class="chips" style="flex-wrap:wrap;margin-bottom:12px">' + mins + '</div>' +
      '<div class="chips" style="margin-bottom:14px">' +
      '<button class="chip' + (!ctx.pm ? ' on' : '') + '" data-ap="am" style="cursor:pointer">' + T('ص') + '</button>' +
      '<button class="chip' + (ctx.pm ? ' on' : '') + '" data-ap="pm" style="cursor:pointer">' + T('م') + '</button></div>' +
      '<button data-save="1" class="go" style="width:100%;cursor:pointer">' + T('تم') + '</button>' +
      '<button data-clear="1" class="btn-line" style="width:100%;margin-top:8px;cursor:pointer">' + T('مسح الوقت') + '</button>');
    var w = overlay();
    w.querySelectorAll('[data-h]').forEach(function (b) { b.addEventListener('click', function () { ctx.h = +b.getAttribute('data-h'); paintTime(); }); });
    w.querySelectorAll('[data-m]').forEach(function (b) { b.addEventListener('click', function () { ctx.min = b.getAttribute('data-m'); paintTime(); }); });
    w.querySelectorAll('[data-ap]').forEach(function (b) { b.addEventListener('click', function () { ctx.pm = b.getAttribute('data-ap') === 'pm'; paintTime(); }); });
    var s = w.querySelector('[data-save]');
    if (s) s.addEventListener('click', function () {
      var h = ctx.h % 12; if (ctx.pm) h += 12;
      commit((h < 10 ? '0' : '') + h + ':' + ctx.min);
    });
    var c = w.querySelector('[data-clear]');
    if (c) c.addEventListener('click', function () { commit(''); });
  }

  /* ---------- تثبيت القيمة في الحقل الأصلي ---------- */
  function commit(v) {
    var inp = document.getElementById(ctx.target);
    if (inp) {
      inp.value = v || '';
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    close();
    setTimeout(refreshFields, 130);
  }

  /* ---------- استبدال الحقول الأصلية بلافتات عربية ---------- */
  function makeField(inp, kind) {
    if (!inp || inp.dataset.arField) return;
    inp.dataset.arField = '1';
    inp.style.display = 'none';
    if (!inp.id) inp.id = 'arf' + Math.random().toString(36).slice(2, 8);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-line ar-field';
    btn.style.cssText = 'width:100%;text-align:right;margin-top:4px;cursor:pointer';
    btn.dataset.for = inp.id;
    btn.dataset.kind = kind;
    inp.parentNode.insertBefore(btn, inp.nextSibling);
    label(btn, inp.value, kind);
    btn.addEventListener('click', function () {
      if (kind === 'date') openDate(inp.id, inp.value);
      else openTime(inp.id, inp.value);
    });
    inp.addEventListener('change', function () { label(btn, inp.value, kind); });
  }
  function label(btn, v, kind) {
    btn.textContent = kind === 'date' ? arDate(v) : arTime(v);
    btn.style.color = v ? '' : 'var(--muted)';
  }
  function refreshFields() {
    var sh = document.querySelector('.sheet');
    if (!sh) return;
    var inps = sh.querySelectorAll('input[type="date"], #ntime');
    for (var i = 0; i < inps.length; i++) {
      var inp = inps[i];
      var kind = inp.type === 'date' ? 'date' : 'time';
      makeField(inp, kind);
      var btn = sh.querySelector('.ar-field[data-for="' + inp.id + '"]');
      if (btn) label(btn, inp.value, kind);
    }
  }

  var sheetBase = App.taskSheet;
  App.taskSheet = function (tid) {
    sheetBase(tid);
    refreshFields();
  };
  var renderBase = A.render;
  if (renderBase) {
    A.render = function () {
      renderBase.apply(null, arguments);
      setTimeout(refreshFields, 60);
    };
  }
  App.arRefreshFields = refreshFields;

  /* ---------- صياغة أفضل يوم ---------- */
  App.arBestDayLabel = function (n) { return T('أفضل يوم:') + ' ' + an(n) + ' ' + T('مهام'); };
})();

;
/* ==== p53-tasks-week.js ==== */
/* عرض أسبوع / ٣ أيام للمهام + ضوضاء بيضاء في مؤقت التركيز
   ------------------------------------------------------------------
   • عرض الأسبوع (٧ أيام) و٣ أيام: شريط أيام للتنقّل + يوم بيوم بالتفصيل،
     والمهام الممتدة بتظهر في كل يوم بتعدّي عليه.
   • الضوضاء البيضاء بتتولّد بالـWebAudio (مفيش ملفات صوت)، وبتقف أول ما
     الشيت يتقفل أو المؤقت يخلص. */
(function () {
  'use strict';
  var A = App._;
  function S() { return A.state(); }
  function T(s) { return A.t ? A.t(s) : s; }
  function esc(s) { return A.esc(s); }
  function an(n) {
    var d = '٠١٢٣٤٥٦٧٨٩';
    return String(n == null ? '' : n).replace(/[0-9]/g, function (c) { return d[+c]; });
  }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var span = 7, anchor = null;
  function ICON() {
    return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8.5a5 5 0 0 1 0 7"/></svg>';
  }

  function taskDate(t) { return t.date || t.d || ''; }
  function isMulti(t) { return !!(t.endDate && t.endDate.length >= 10 && t.endDate > taskDate(t)); }

  function dayKey(d) { return A.ymd(d); }
  function label(d) { return DAYS[d.getDay()] + ' ' + an(d.getDate()) + ' ' + MONTHS[d.getMonth()]; }

  App.taskWeekStep = function (n) {
    anchor = A.addDays(anchor || new Date(), n * span);
    A.render();
  };

  App.taskWeekView = function (n) {
    span = n || 7;
    var base = anchor || new Date();
    var days = [];
    for (var i = 0; i < span; i++) days.push(A.addDays(base, i));
    var tasks = S().tasks || [];
    var today = A.today();

    var head = '<div class="card" style="padding:10px 12px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between">' +
      '<button class="btn-line" style="padding:6px 12px" data-act="taskWeekStep" data-arg="[-1]">‹</button>' +
      '<div style="text-align:center"><div style="font-size:14px;font-weight:800">' + label(days[0]) + ' — ' + label(days[days.length - 1]) + '</div>' +
      '<div class="muted" style="font-size:11px;margin-top:2px">' + (span === 7 ? T('٧ أيام') : T('٣ أيام')) + '</div></div>' +
      '<button class="btn-line" style="padding:6px 12px" data-act="taskWeekStep" data-arg="[1]">›</button></div>';

    var body = '';
    days.forEach(function (d) {
      var key = dayKey(d);
      var list = [];
      for (var j = 0; j < tasks.length; j++) {
        var t = tasks[j];
        var td = taskDate(t);
        if (!td) continue;
        if (isMulti(t)) { if (td <= key && t.endDate >= key) list.push(t); }
        else if (td === key) list.push(t);
      }
      list.sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
      var isToday = key === today;
      body += '<div style="margin-bottom:10px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding:0 20px 4px">' +
        '<span style="font-size:13.5px;font-weight:800;' + (isToday ? 'color:var(--teal)' : '') + '">' + label(d) + (isToday ? ' · ' + T('النهارده') : '') + '</span>' +
        '<button class="btn-line" style="padding:4px 9px;font-size:11px" data-act="quickAddDay" data-arg="' + A.esc(JSON.stringify([key])) + '">+ ' + T('مهمة') + '</button></div>' +
        '<div class="card" style="padding:4px 14px">' +
        (list.length ? list.map(function (t) { return A.taskRow(t, false); }).join('') : '<div class="empty" style="padding:10px 0">' + T('مفيش مهام.') + '</div>') +
        '</div></div>';
    });
    return head + body + '<div style="height:8px"></div>';
  };

  /* ---------- ضوضاء بيضاء ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null, noiseNode = null, noiseGain = null, noiseOn = false;

  function noiseBuffer(ctx) {
    var secs = 2, len = ctx.sampleRate * secs;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;      /* بني خفيف: أهدى من الأبيض */
    }
    return buf;
  }
  function noiseStart() {
    if (!AC) { A.toast(T('المتصفح مش بيدعم الصوت')); return false; }
    try {
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      var src = actx.createBufferSource();
      src.buffer = noiseBuffer(actx);
      src.loop = true;
      var filter = actx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      var g = actx.createGain();
      g.gain.value = 0.16;
      src.connect(filter); filter.connect(g); g.connect(actx.destination);
      src.start();
      noiseNode = src; noiseGain = g; noiseOn = true;
      return true;
    } catch (e) { noiseOn = false; return false; }
  }
  function noiseStop() {
    noiseOn = false;
    try { if (noiseNode) noiseNode.stop(); } catch (e) {}
    try { if (noiseGain) noiseGain.disconnect(); } catch (e) {}
    noiseNode = null; noiseGain = null;
  }
  App.focusNoise = function () {
    if (noiseOn) { noiseStop(); A.toast(T('الضوضاء وقفت')); }
    else if (noiseStart()) A.toast(T('ضوضاء هادية شغالة'));
    var b = document.getElementById('focusNoiseBtn');
    if (b) {
      b.innerHTML = ICON() + ' ' + T('ضوضاء بيضاء');
      b.style.background = noiseOn ? 'var(--teal)' : '';
      b.style.color = noiseOn ? '#fff' : '';
    }
  };

  /* الزرار جوه شيت التركيز + وقف الصوت لما الشيت يتقفل */
  var focusBase = App.focusOpen;
  App.focusOpen = function (tid) {
    focusBase(tid);
    var sh = document.querySelector('.sheet');
    if (!sh) return;
    var b = document.createElement('button');
    b.id = 'focusNoiseBtn';
    b.className = 'btn-line';
    b.style.cssText = 'width:100%;margin-top:8px';
    b.innerHTML = ICON() + ' ' + T('ضوضاء بيضاء');
    if (noiseOn) { b.style.background = 'var(--teal)'; b.style.color = '#fff'; }
    b.addEventListener('click', function () { App.focusNoise(); });
    var closeBtn = sh.lastChild;
    sh.insertBefore(b, closeBtn);
  };
  var closeBase = App.closeSheet;
  App.closeSheet = function () {
    noiseStop();
    return closeBase.apply(App, arguments);
  };
})();

;
/* ==== p54-backup-merge.js ==== */
/* استيراد بالدمج بدل الاستبدال + توضيح إن الملف محلي
   ------------------------------------------------------------------
   الاستيراد القديم (p24) بيستبدل كل البيانات. هنا بنضيف مسار تاني:
   «ادمج ملف» — بيقرأ نفس ملف JSON، بيتحقق منه بنفس الفحص العميق، وبيضيف
   اللي مش موجود بالـid من غير ما يمسح حاجة. قبل الدمج بيتحفظ نسخة من
   الحالة الحالية في نفس مفتاح النسخة اللي p24 بيستخدمه، فزرار «رجوع»
   الموجود بيشتغل بعد الدمج كمان. */
(function () {
  'use strict';
  var A = App._;
  function S() { return A.state(); }
  function T(s) { return A.t ? A.t(s) : s; }
  function esc(s) { return A.esc(s); }
  function an(n) {
    var d = '٠١٢٣٤٥٦٧٨٩';
    return String(n == null ? '' : n).replace(/[0-9]/g, function (c) { return d[+c]; });
  }
  var UNDO_KEY = 'atr_pre_restore_v1';   /* نفس مفتاح p24 — عشان «رجوع» يشتغل */
  var pending = null, pendingName = '';

  function snapshot() { try { return JSON.stringify(S()); } catch (e) { return ''; } }

  function keepUndo() {
    try { localStorage.setItem(UNDO_KEY, JSON.stringify({ at: Date.now(), t: snapshot() })); } catch (e) {}
  }

  /* ---------- الدمج ---------- */
  function mergeState(dst, src) {
    if (src && typeof src === 'object' && 'english' in src) { try { delete src.english; } catch (e) {} }
    var added = 0, skipped = 0, keys = [];
    Object.keys(src || {}).forEach(function (k) {
      var sv = src[k], dv = dst[k];
      if (Array.isArray(sv)) {
        if (!Array.isArray(dv)) { dst[k] = sv.slice(); added += sv.length; keys.push(k); return; }
        var ids = {};
        dv.forEach(function (x) { if (x && x.id) ids[x.id] = 1; });
        var before = dv.length;
        sv.forEach(function (x) {
          if (x && x.id) {
            if (!ids[x.id]) { dv.push(x); ids[x.id] = 1; added++; } else skipped++;
          } else { dv.push(x); added++; }
        });
        if (dv.length !== before) keys.push(k);
        return;
      }
      if (sv && typeof sv === 'object') {
        if (!dv || typeof dv !== 'object') { dst[k] = sv; keys.push(k); return; }
        Object.keys(sv).forEach(function (k2) {
          if (!(k2 in dv)) { dv[k2] = sv[k2]; added++; keys.push(k + '.' + k2); return; }
          var a = dv[k2], b = sv[k2];
          if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
            Object.keys(b).forEach(function (k3) {
              if (!(k3 in a)) { a[k3] = b[k3]; added++; keys.push(k + '.' + k2 + '.' + k3); }
              else skipped++;
            });
          }
        });
        return;
      }
      if (dv == null || dv === '') { dst[k] = sv; keys.push(k); }
    });
    return { added: added, skipped: skipped, keys: keys };
  }

  function counts(n) {
    function c(k) { return (n && n[k] && n[k].length) || 0; }
    return [
      [T('مهمة'), c('tasks')], [T('هدف'), c('goals')], [T('عادة'), c('habits')],
      [T('ملاحظة'), c('notes')], [T('كتاب'), c('books')], [T('مصروف'), c('expenses')], [T('فكرة'), c('board')]
    ];
  }

  App.backupMergeFile = function () {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.style.position = 'fixed';
    inp.style.top = '-1000px';
    document.body.appendChild(inp);
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      try { document.body.removeChild(inp); } catch (e) {}
      if (!f) return;
      pendingName = f.name || '';
      var r = new FileReader();
      r.onload = function () {
        var obj = null;
        try { obj = JSON.parse(String(r.result || '')); } catch (e) { obj = null; }
        if (!obj) { A.errToast('file'); return; }
        var n = obj && obj.data ? obj.data : obj;
        if (!n || !A.validState(n)) { A.errToast('file'); return; }
        if (obj && obj.app && obj.app !== 'atr-athar') { A.errToast('file'); return; }
        try { A.scrubState(n); } catch (e) {}
        pending = n;
        var rows = counts(n).filter(function (x) { return x[1]; })
          .map(function (x) { return '<span class="pill p-low" style="margin:0 4px 4px 0">' + an(x[1]) + ' ' + x[0] + '</span>'; }).join('');
        A.openSheet('<h3>' + T('ادمج نسخة') + '</h3>' +
          '<div class="muted" style="font-size:13.5px;line-height:1.9;margin-bottom:8px">' + T('الملف فيه:') + '</div>' +
          '<div style="margin-bottom:10px">' + (rows || '<span class="muted">' + T('بيانات أساسية بس') + '</span>') + '</div>' +
          '<div class="hint" style="margin:0 0 12px">' +
          T('الدمج بيضيف اللي مش موجود عندك بالـid، ومبيمسحش أي حاجة. لو نفس الـid موجود عندك، نسختك هي اللي تفضل.') +
          '<br>' + T('قبل الدمج بنحفظ نسخة من بياناتك الحالية، وتقدر ترجع لها بضغطة.') + '</div>' +
          '<button class="go" data-act="backupMergeDo" data-arg="[]">' + T('ادمج') + '</button>' +
          '<button class="go ghost" style="margin-top:8px" data-act="closeSheet" data-arg="[]">' + T('إلغاء') + '</button>');
      };
      if (f && f.size > 8 * 1024 * 1024) { A.errToast('file'); return; }
      r.onerror = function () { A.errToast('file'); };
      r.readAsText(f);
    });
    inp.click();
  };

  App.backupMergeDo = function () {
    if (!pending) { A.toast(T('مفيش ملف للدمج')); return; }
    keepUndo();
    var res;
    try { res = mergeState(S(), pending); } catch (e) { A.errToast('file'); return; }
    try { A.save(); } catch (e) {}
    pending = null;
    A.closeSheet();
    A.toast(T('اتدمج:') + ' ' + an(res.added) + ' ' + T('عنصر جديد') + (res.skipped ? ' · ' + an(res.skipped) + ' ' + T('موجود عندك') : ''));
    setTimeout(function () { try { A.render(); } catch (e) {} }, 150);
  };

  /* ---------- توضيح إن الملف محلي + زرار الدمج جنب الاستيراد ---------- */
  function decorate() {
    var host = document.getElementById('bk-card');
    if (!host) return;
    var imp = host.querySelector('[data-act="backupImportFile"]');
    if (imp && !host.querySelector('#bkMergeBtn')) {
      var b = document.createElement('button');
      b.id = 'bkMergeBtn';
      b.className = 'btn-line';
      b.style.cssText = 'width:100%;margin-top:8px';
      b.setAttribute('data-act', 'backupMergeFile');
      b.setAttribute('data-arg', '[]');
      b.textContent = T('دمج من ملف (من غير مسح)');
      imp.parentNode.insertBefore(b, imp.nextSibling);
    }
    if (!host.querySelector('#bkLocalNote')) {
      var note = document.createElement('div');
      note.id = 'bkLocalNote';
      note.className = 'hint';
      note.style.cssText = 'margin:10px 0 2px;line-height:1.9';
      note.textContent = T('الملف بيتحفظ على جهازك بس — مفيش سيرفر ومفيش حساب، ومحدش بيوصله غيرك. احتفظ بيه في مكان آمن (درايف/كمبيوتر).');
      host.appendChild(note);
    }
  }
  /* «١٠٠٠٠ كيلوبايت» تتقري أحسن كـ«١٠ ميجا» */
  function fixSize(host) {
    var nodes = host.querySelectorAll('b');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i], txt = el.textContent || '';
      var m = txt.match(/([\u0660-\u0669\d]+)\s*كيلوبايت/);
      if (!m) continue;
      var raw = m[1].replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); });
      var kb = parseInt(raw, 10);
      if (kb >= 1024) {
        var mb = Math.round(kb / 1024);
        el.textContent = txt.replace(m[0], an(mb) + ' ' + T('ميجا'));
      }
    }
  }
  function watch() {
    var host = document.getElementById('bk-card');
    if (!host) return;
    decorate();
    if (host.dataset.bkWatched) return;
    host.dataset.bkWatched = '1';
    try {
      var mo = new MutationObserver(function () { decorate(); });
      mo.observe(host, { childList: true });
    } catch (e) {}
  }
  setInterval(watch, 900);
  document.addEventListener('DOMContentLoaded', function () { setTimeout(watch, 500); });
  setTimeout(watch, 800);
})();

;
/* ==== p55-nav-stack.js ==== */
/* ---------- مكدّس تنقّل حقيقي ----------
   المشكلة القديمة: زرار الرجوع (بتاع المتصفح/الجهاز أو appBack جوه التطبيق)
   كان بيرجع على الرئيسية على طول، والرجوع بتاع المتصفح كان بيخرج من الموقع.

   الحل: كل انتقال بيتسجّل خطوة في مكدّس — الشاشة، وتاب المصحف، وصفحة القرآن.
   الرجوع بينزل خطوة واحدة بس بالترتيب اللي دخل بيه، لحد الرئيسية.
   الـhistory مجرد مرايا للمكدّس، عشان زر رجوع المتصفح/الإيماءة يشتغل صح. */
(function () {
  var A = window.App;
  if (!A || typeof A.go !== 'function') return;

  var rawGo = A.go;
  var stack = [];
  var applying = false;   /* إحنا اللي بنغيّر الشاشة، مفيش تسجيل خطوة */
  var ignorePop = 0;      /* popstate جاي من history.back() بتاعنا */

  /* الشاشة الحالية: app.js بينشرها في App._.current (مش على App نفسه) */
  function cur() {
    try {
      if (A._ && typeof A._.current === 'function') return A._.current() || 'home';
      if (typeof A.current === 'function') return A.current() || 'home';
    } catch (e) {}
    return 'home';
  }
  function snap() {
    var st = { s: cur() };
    if (st.s === 'mushaf' && typeof A.mushafState === 'function') {
      try { st.m = A.mushafState(); } catch (e) {}
    }
    return st;
  }
  function key(st) {
    var m = st.m || {};
    return st.s + '|' + (m.tab || '') + '|' + (m.view || '') + '|' + (m.page == null ? '' : m.page);
  }

  function apply(st) {
    applying = true;
    try {
      if (cur() !== st.s) rawGo(st.s);
      if (st.s === 'mushaf' && st.m && typeof A.mushafRestore === 'function') {
        A.mushafRestore(st.m);
      }
    } catch (e) {
      window.__navErr = String(e && e.stack || e);
    } finally {
      applying = false;
    }
  }

  function push(st) {
    /* شاشة التعريف مش خطوة: أول انتقال بعدها بياخد مكانها كأول خطوة */
    if (stack.length === 1 && NO_STEP[stack[0].s]) stack[0] = { s: 'home' };
    stack.push(st);
    try { history.pushState({ nv: stack.length }, '', location.href); } catch (e) {}
  }

  /* أي انتقال: نسجّل الخطوة الجديدة، وبنصحّح الخطوة اللي بنسيبها بالحالة
     الحقيقية قبل الانتقال (مثلًا لو المستخدم قلّب صفحات قبل ما يفتح سورة) */
  function wrap(fn) {
    return function () {
      var before = snap();
      var r = fn.apply(this, arguments);
      var after = snap();
      if (!applying && key(before) !== key(after)) {
        if (stack.length) stack[stack.length - 1] = before;
        push(after);
      }
      return r;
    };
  }

  /* الشاشة نفسها مش خطوة جديدة: إعادة الرسم أو فتح نفس التاب مبيزوّدش خطوة.
     كده التاب/الصفحة اللي جوه المصحف هي اللي بتتسجّل من غير تكرار،
     وشاشة التعريف (onboard) مالهاش خطوة رجوع. */
  var NO_STEP = { onboard: 1 };
  A.go = function () {
    var before = snap();
    var r = rawGo.apply(this, arguments);
    var after = snap();
    if (applying) return r;
    if (NO_STEP[after.s] || before.s === after.s) {
      if (stack.length) stack[stack.length - 1] = before;
      return r;
    }
    if (stack.length) stack[stack.length - 1] = before;
    push(after);
    return r;
  };
  if (typeof A.mushafTab === 'function') A.mushafTab = wrap(A.mushafTab);
  if (typeof A.openPage === 'function') A.openPage = wrap(A.openPage);
  if (typeof A.mushafBack === 'function') A.mushafBack = wrap(A.mushafBack);
  if (typeof A.mushafClose === 'function') A.mushafClose = wrap(A.mushafClose);

  function back() {
    if (stack.length > 1) {
      stack.pop();
      apply(stack[stack.length - 1]);
      ignorePop++;
      try { history.back(); } catch (e) { ignorePop--; }
      return 'stay';
    }
    return 'exit';
  }

  window.addEventListener('popstate', function (e) {
    if (ignorePop > 0) { ignorePop--; return; }
    var d = e.state && e.state.nv;
    if (typeof d === 'number' && d >= 1 && d <= stack.length) {
      stack.length = d;
      apply(stack[d - 1]);
      return;
    }
    /* رجوع لأول خطوة أو حالة مش معروفة: نرجع للرئيسية بدل ما نسيب الموقع */
    if (stack.length > 1) {
      stack.length = 1;
      apply(stack[0]);
    }
  });

  /* التطبيق (أندرويد) بينده appBack: نفس منطق الخطوة الواحدة */
  window.appBack = function () {
    try {
      if (typeof A.isSheetOpen === 'function' && A.isSheetOpen()) {
        A.closeSheet();
        return 'stay';
      }
    } catch (e) {}
    return back();
  };

  /* كل الموديولات بتنادي App._.go مباشرة، فلازم تتغلّف هي كمان */
  if (A._ && A._.go) A._.go = A.go;

  A.navStack = function () {
    return stack.map(function (x) { return key(x); });
  };
  A.navBack = back;

  stack = [snap()];
  try { history.replaceState({ nv: 1 }, '', location.href); } catch (e) {}
})();

;
/* ==== p56-jumua.js ==== */
/* Khaled Yousry — فيديو يوم الجمعة في عدّاد وقت الصلاة بالشاشة الرئيسية.
   من مغرب الخميس لمغرب الجمعة بيبقى كليب «جمعة» هو كليب الكارت بدل كليب
   الوقت الحالي، وبنفس سلوك باقي الفيديوهات (نفس الصوت، نفس زرار الصوت،
   نفس الرسم على الكانفس). بره النافذة بيرجع الكليب العادي.
   النافذة بتتحسب من مواقيت الموقع نفسه — مش ساعة ثابتة. */
(function () {
  'use strict';
  var A = App._;
  var SRC = 'jumua.mp4';

  function atHour(base, h) {
    var x = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, 0, 0, 0);
    return new Date(x.getTime() + Math.round(h * 60) * 60000);
  }

  /* الخميس بعد المغرب، والجمعة قبل المغرب */
  function active() {
    try {
      var z = A.zoneNow();
      var dow = z.getDay();                 /* ٤ = الخميس، ٥ = الجمعة */
      if (dow !== 4 && dow !== 5) return false;
      var t = A.timesFor(new Date());
      if (!t || typeof t.maghrib !== 'number') return false;
      var maghrib = atHour(z, t.maghrib);
      return dow === 4 ? (z.getTime() >= maghrib.getTime()) : (z.getTime() < maghrib.getTime());
    } catch (e) { return false; }
  }
  App.jumuaActive = active;

  /* نفس خريطة CARD_VIDEO اللي التطبيق بيرسم منها، بس في نافذة الجمعة
     كل الأوقات بترجع لكليب الجمعة */
  var base = window.CARD_VIDEO || {};
  try {
    Object.defineProperty(window, 'CARD_VIDEO', {
      configurable: true,
      get: function () {
        if (!active()) return base;
        return { fajr: SRC, dhuhr: SRC, maghrib: SRC, isha: SRC };
      }
    });
  } catch (e) {}

  /* أول ما النافذة تفتح أو تقفل، الشاشة الحالية بتترسم تاني عشان الكليب يتغيّر */
  var last = null;
  function tick() {
    var now = active();
    if (last === null) { last = now; return; }
    if (now === last) return;
    last = now;
    try {
      if (App.current && App.current() === 'home' && App.render) App.render();
    } catch (e) {}
  }
  setInterval(tick, 30000);
})();

;
/* ==== p57-offline.js ==== */
/* Khaled Yousry — تنزيل المصحف أوفلاين.
   خطوط صفحات المصحف ٦٠٤ ملف (٩٣ ميجا) بتيجي من CDN وقت فتح الصفحة، فالصفحة
   اللي ما فتحتهاش قبل كده ما تفتحش من غير نت. هنا بننزّلهم كلهم بكاش مخصص
   (atr-qcf-fonts-v1) بيتحفظ بين تحديثات التطبيق، بتحميل متوازي وشريط تقدم،
   وبيكمّل من حيث وقف بعد أي إغلاق. */
(function () {
  'use strict';
  var A = App._;
  var CACHE = 'atr-qcf-fonts-v1';
  var CDN = 'https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p%d.woff2';
  var TOTAL = 604;
  var K_DONE = 'atr.qcf.done';
  var K_BYTES = 'atr.qcf.bytes';
  var K_WIFI = 'atr.qcf.wifi';
  var CONC = 7;

  var st = { running: false, cancel: false, done: null, bytes: 0 };

  function loadDone() {
    if (st.done) return st.done;
    st.done = {};
    try {
      var arr = JSON.parse(localStorage.getItem(K_DONE) || '[]');
      for (var i = 0; i < arr.length; i++) st.done[arr[i]] = 1;
      st.bytes = +(localStorage.getItem(K_BYTES) || 0) || 0;
    } catch (e) {}
    return st.done;
  }
  function save() {
    try {
      var keys = [];
      for (var k in st.done) keys.push(+k);
      localStorage.setItem(K_DONE, JSON.stringify(keys));
      localStorage.setItem(K_BYTES, String(Math.round(st.bytes)));
    } catch (e) {}
  }
  function count() { var d = loadDone(), n = 0; for (var k in d) n++; return n; }
  function mb(bytes) { return (bytes / 1048576).toFixed(1); }
  function wifiOnly() { return localStorage.getItem(K_WIFI) !== '0'; }
  function onWifi() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return true;                       /* مش عارفين: منمنعش */
    if (c.saveData) return false;
    if (!c.type && !c.effectiveType) return true;
    if (c.type) return c.type === 'wifi' || c.type === 'ethernet';
    return c.effectiveType === '4g';           /* تقريب: أسرع شبكة معروفة */
  }

  function paint() {
    var n = count();
    var pct = Math.round(n * 100 / TOTAL);
    var cnt = document.getElementById('qcfCount');
    var fill = document.getElementById('qcfFill');
    var hint = document.getElementById('qcfHint');
    var btn = document.getElementById('qcfStartBtn');
    if (cnt) cnt.textContent = 'نزّل ' + A.arNum(n) + ' من ' + A.arNum(TOTAL) + ' — ' + A.arNum(mb(st.bytes)) + ' ميجا · ' + A.arNum(pct) + '٪';
    if (fill) fill.style.width = pct + '%';
    if (hint) {
      hint.textContent = st.running
        ? ('بيتنزّل… ' + A.arNum(pct) + '% — سيب الشاشة مفتوحة أو ارجع كمّل بعدين، العدد محفوظ')
        : (n >= TOTAL ? 'المصحف كله محفوظ — بيفتح من غير نت' : 'مش محفوظ: ' + A.arNum(TOTAL - n) + ' صفحة محتاجة نت أول مرة');
    }
    var sline = document.getElementById('qcfStore');
    if (sline) sline.textContent = storageLine();
    if (btn) btn.textContent = st.running ? 'بيتنزّل…' : (n >= TOTAL ? 'تنزيل تاني (تأكيد)' : 'تنزيل المصحف (' + A.arNum(93) + ' ميجا)');
  }

  function urlFor(p) { return CDN.replace('%d', p); }

  /* ---------- التخزين: دائم قد الإمكان، ومن غير مسح تلقائي ---------- */
  var K_PERSIST = 'atr.storage.persist';
  var storage = { used: 0, quota: 0, persist: null };
  function readStorage(cb) {
    try {
      if (!navigator.storage || !navigator.storage.estimate) { if (cb) cb(); return; }
      navigator.storage.estimate().then(function (e) {
        storage.used = e.usage || 0; storage.quota = e.quota || 0;
        try {
          if (navigator.storage.persisted) navigator.storage.persisted().then(function (v) { storage.persist = !!v; if (cb) cb(); }).catch(function () { if (cb) cb(); });
          else if (cb) cb();
        } catch (e2) { if (cb) cb(); }
      }).catch(function () { if (cb) cb(); });
    } catch (e) { if (cb) cb(); }
  }
  function askPersist() {
    try {
      if (!navigator.storage || !navigator.storage.persist) return;
      navigator.storage.persist().then(function (ok) {
        storage.persist = !!ok;
        try { localStorage.setItem(K_PERSIST, ok ? '1' : '0'); } catch (e) {}
        paint();
      }).catch(function () {});
    } catch (e) {}
  }
  function storageLine() {
    if (!storage.quota) return 'التخزين: بنحسبه…';
    return 'التخزين: ' + A.arNum(mb(storage.used)) + ' ميجا مستخدمة من ' + A.arNum(Math.round(storage.quota / 1073741824)) +
      ' جيجا متاحة · ' + (storage.persist ? 'تخزين دائم مفعّل (مش بيتمسح لوحده)' : 'المتصفح مش مدّي تخزين دائم');
  }

  function start() {
    if (st.running) return;
    loadDone();
    if (wifiOnly() && !onWifi()) {
      A.toast('التحميل على الواي فاي بس — شيل العلامة لو عايز تنزّل على بيانات الموبايل');
      return;
    }
    if (count() >= TOTAL) {
      /* إعادة التنزيل بتتأكد إن مفيش ملف ناقص، من غير ما تمسح الموجود */
      st.done = {}; save(); st.bytes = 0;
    }
    var queue = [];
    for (var p = 1; p <= TOTAL; p++) if (!st.done[p]) queue.push(p);
    if (!queue.length) { paint(); return; }
    st.running = true; st.cancel = false;
    askPersist();
    paint();
    A.toast('بدأ تنزيل خطوط المصحف');
    caches.open(CACHE).then(function (cache) {
      var idx = 0;
      function next() {
        if (st.cancel || idx >= queue.length) return Promise.resolve();
        var page = queue[idx++];
        var u = urlFor(page);
        /* مهلة لكل ملف: طلب واحد معلّق ما يقفلش الصف كله */
        function attempt(n) {
          var ctl = (window.AbortController) ? new AbortController() : null;
          var timer = setTimeout(function () { if (ctl) { try { ctl.abort(); } catch (e) {} } }, 20000);
          return fetch(u, { mode: 'cors', signal: ctl ? ctl.signal : undefined }).then(function (r) {
            clearTimeout(timer);
            if (!r || !r.ok) throw new Error('bad');
            var size = +(r.headers.get('content-length') || 0) || 158000;
            return cache.put(u, r.clone()).then(function () {
              st.done[page] = 1;
              st.bytes += size;
              if (count() % 7 === 0) { save(); paint(); }
            });
          }).catch(function (e) {
            clearTimeout(timer);
            if (n < 2 && !st.cancel) { return new Promise(function (res) { setTimeout(res, 800); }).then(function () { return attempt(n + 1); }); }
          });
        }
        return attempt(1).then(next);
      }
      var ws = [];
      for (var k = 0; k < CONC; k++) ws.push(next());
      return Promise.all(ws);
    }).then(function () {
      st.running = false;
      save();
      paint();
      if (st.cancel) A.toast('اتوقف التنزيل — العدد محفوظ وهيكمّل من هنا');
      else {
        A.toast(count() >= TOTAL ? 'المصحف نزّل كله — بيفتح أوفلاين' : 'خلص اللي قدرنا عليه — الباقي هيكمّل تاني');
        /* آخر حاجة: كليب الجمعة كمان في الكاش عشان يشتغل أوفلاين */
        fetch('jumua.mp4').then(function (r) {
          if (!r || !r.ok) return;
          return caches.open('atr-athar-v145').then(function (c) { return c.put(location.origin + '/jumua.mp4', r.clone()); });
        }).catch(function () {});
      }
    }).catch(function () { st.running = false; paint(); });
  }

  function stop() {
    if (!st.running) { A.toast('مفيش تنزيل شغال'); return; }
    st.cancel = true;
    A.toast('بنوقف بعد الملفات اللي في إيدها…');
  }

  function clear() {
    if (st.running) { A.toast('استنى التنزيل يوقف الأول'); return; }
    caches.delete(CACHE).then(function () {
      st.done = {}; st.bytes = 0;
      try { localStorage.removeItem(K_DONE); localStorage.removeItem(K_BYTES); } catch (e) {}
      paint();
      A.toast('خطوط المصحف اتشالت من الجهاز');
    });
  }

  App.qcfStart = start;
  App.qcfCancel = stop;
  App.qcfClear = clear;

  function panelHTML() {
    var n = count();
    var pct = Math.round(n * 100 / TOTAL);
    return '<div class="grp">المصحف أوفلاين</div>' +
      '<div style="padding:4px 0 0"><div style="font-size:14px;font-weight:700">خطوط الصفحات (' + A.arNum(TOTAL) + ' صفحة)</div>' +
        '<b id="qcfCount" style="display:block;font-size:12.5px;font-weight:600;color:var(--muted);margin-top:2px">نزّل ' + A.arNum(n) + ' من ' + A.arNum(TOTAL) + ' — ' + A.arNum(mb(st.bytes)) + ' ميجا · ' + A.arNum(pct) + '٪</b></div>' +
      '<div dir="ltr" style="height:8px;border-radius:99px;background:var(--line);overflow:hidden;margin:6px 0 8px">' +
        '<i id="qcfFill" style="display:block;height:100%;width:' + pct + '%;background:var(--teal);border-radius:99px;transition:width .12s linear"></i></div>' +
      '<div class="muted" id="qcfStore" style="font-size:11px;line-height:1.7;margin:0 0 4px">' + storageLine() + '</div>' +
      '<div class="muted" id="qcfHint" style="font-size:11.5px;line-height:1.8;margin-bottom:8px">' +
        (n >= TOTAL ? 'المصحف كله محفوظ — بيفتح من غير نت' : 'مش محفوظ: ' + A.arNum(TOTAL - n) + ' صفحة محتاجة نت أول مرة') + '</div>' +
      '<label class="srow" style="cursor:pointer"><span>نزّل على الواي فاي بس</span>' +
        '<input type="checkbox" id="qcfWifi"' + (wifiOnly() ? ' checked' : '') + ' onchange="try{localStorage.setItem(\'atr.qcf.wifi\',this.checked?\'1\':\'0\')}catch(e){}"></label>' +
      '<button class="go" id="qcfStartBtn" data-act="qcfStart" data-arg="[]" style="margin-top:6px">تنزيل المصحف (' + A.arNum(93) + ' ميجا)</button>' +
      '<div class="row2" style="margin-top:8px">' +
        '<button class="opt" data-act="qcfCancel" data-arg="[]">إيقاف</button>' +
        '<button class="opt" data-act="qcfClear" data-arg="[]">مسح الخطوط</button>' +
      '</div>';
  }
  App.qcfPanelHTML = panelHTML;

  /* بنحط الجزء ده جوه شيت إعدادات المصحف نفسها */
  var orig = App.mushafSettings;
  App.mushafSettings = function () {
    if (orig) orig.apply(null, arguments);
    try {
      var sheet = document.getElementById('sheet');
      if (!sheet) return;
      var old = document.getElementById('qcfBox');
      if (old) old.remove();
      var box = document.createElement('div');
      box.id = 'qcfBox';
      box.innerHTML = panelHTML();
      var close = sheet.querySelector('button.go.ghost');
      if (close) sheet.insertBefore(box, close); else sheet.appendChild(box);
      loadDone();
      paint();
      readStorage(function () { paint(); });
      askPersist();
      /* شريط التقدم بيتحدّث طول ما الشيت مفتوح */
      if (App.__qcfTimer) clearInterval(App.__qcfTimer);
      App.__qcfTicks = 0;
      App.__qcfTimer = setInterval(function () {
        if (!document.getElementById('qcfBox')) { clearInterval(App.__qcfTimer); App.__qcfTimer = null; return; }
        paint();
        /* مساحة التخزين بتتحدّث كل ~٥ ثواني وهي الشيت مفتوح */
        App.__qcfTicks++;
        if (App.__qcfTicks % 7 === 0) readStorage(function () { paint(); });
      }, 700);
    } catch (e) {}
  };
})();

;
/* ==== p58-redesign.js ==== */
/* Khaled Yousry — تصميم ديسمبر ٢٠٢٦ المعتمد لشاشات: المهام / الأهداف / العادات.
   الشاشات التلاتة دي بس، وبتستخدم نفس بيانات التطبيق (s.tasks / s.goals / s.habits)
   ونفس الأفعال الموجودة (toggleTask / taskSheet / goalStep / habitToggle)،
   فكل حاجة بتتحفظ زي ما هي. مفيش أي لمس للمصحف أو أي شاشة تانية. */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  function T(x) { return A.t(x); }
  function esc(x) { return A.esc(x == null ? '' : String(x)); }
  function an(n) { return A.arNum(n); }
  if (!A || !App.screens) return;

  /* ---------- ستايل الشاشات التلاتة ---------- */
  (function () {
    if (document.getElementById('p58css')) return;
    var st = document.createElement('style');
    st.id = 'p58css';
    st.textContent = [
      '.rd-hdr{display:flex;align-items:flex-start;gap:12px;padding:14px 18px 6px}',
      '.rd-hdr .rd-ic{width:44px;height:44px;border-radius:15px;background:var(--teal);color:#fff;display:flex;align-items:center;justify-content:center;flex:0 0 auto;box-shadow:0 10px 20px rgba(46,125,91,.22)}',
      '.rd-hdr .rd-ic svg{width:22px;height:22px}',
      '.rd-hdr .rd-hd{flex:1;min-width:0;text-align:right}',
      '.rd-hdr .rd-sub{font-size:12px;color:var(--muted);font-weight:600;line-height:1.6}',
      '.rd-hdr h1{margin:2px 0 0;font-size:28px;font-weight:800;letter-spacing:-.5px;line-height:1.25}',
      '.rd-wknav{display:flex;align-items:center;gap:6px;padding:10px 18px 2px}',
      '.rd-strip{flex:1;display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:0}',
      '.rd-nav{width:24px;height:52px;flex:0 0 auto;border:0;border-radius:13px;background:var(--card);color:var(--muted);font-size:16px;font-weight:800;font-family:inherit;box-shadow:var(--shadow);cursor:pointer}',
      '.rd-day{background:var(--card);border:0;border-radius:15px;padding:8px 0 6px;display:flex;flex-direction:column;align-items:center;gap:2px;box-shadow:var(--shadow);font-family:inherit;cursor:pointer}',
      '.rd-day .l{font-size:10px;color:var(--muted);font-weight:700}',
      '.rd-day .n{font-size:15px;font-weight:800;color:var(--ink);line-height:1.3}',
      '.rd-day .dot{width:4px;height:4px;border-radius:50%;background:transparent}',
      '.rd-day.has .dot{background:var(--gold)}',
      '.rd-day.on{background:var(--teal);box-shadow:0 10px 20px rgba(46,125,91,.3)}',
      '.rd-day.on .l,.rd-day.on .n{color:#fff}',
      '.rd-day.on .dot{background:var(--gold)}',
      '.rd-seg{display:flex;background:var(--soft);border-radius:15px;padding:4px;margin:10px 18px 0;gap:4px}',
      '.rd-seg button{flex:1;border:0;background:none;font-family:inherit;font-size:13px;font-weight:700;color:var(--muted);padding:8px 0;border-radius:12px;cursor:pointer}',
      '.rd-seg button.on{background:var(--card);color:var(--ink);box-shadow:0 2px 8px rgba(0,0,0,.07)}',
      '.rd-hero{margin:12px 18px 0;border-radius:22px;padding:15px 16px 14px;color:#F6EFDF;background:linear-gradient(140deg,var(--teal) 0%,var(--teal-d) 62%,var(--teal-dd) 100%);box-shadow:0 14px 28px rgba(21,84,63,.22)}',
      '.rd-hero .k{font-size:12px;font-weight:700;opacity:.86}',
      '.rd-hero .v{font-size:22px;font-weight:800;margin-top:3px;letter-spacing:-.3px}',
      '.rd-hero .track{display:flex;height:8px;border-radius:99px;background:rgba(255,255,255,.26);margin-top:13px;overflow:hidden}',
      '.rd-hero .track>i{display:block;height:100%;border-radius:99px;background:var(--gold);transition:width .35s}',
      '.rd-hero .pills{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}',
      '.rd-hero .pill2{background:rgba(255,255,255,.17);border-radius:999px;padding:6px 12px;font-size:11.5px;font-weight:700}',
      '.rd-sec{display:flex;justify-content:space-between;align-items:baseline;padding:16px 20px 6px}',
      '.rd-sec b{font-size:16.5px;font-weight:800}',
      '.rd-sec span{font-size:12px;color:var(--muted);font-weight:600}',
      '.rd-card{background:var(--card);border-radius:20px;margin:0 18px;padding:4px 14px;box-shadow:var(--shadow)}',
      '.rd-row{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px dashed var(--line)}',
      '.rd-row:last-child{border-bottom:0}',
      '.rd-row .tx{flex:1;min-width:0}',
      '.rd-row .ti{font-size:14.5px;font-weight:700;line-height:1.5;color:var(--ink)}',
      '.rd-row .ti.done{text-decoration:line-through;color:var(--muted)}',
      '.rd-row .me{font-size:11.5px;color:var(--muted);margin-top:2px;line-height:1.5}',
      '.rd-cat{font-size:10.5px;font-weight:800;padding:3px 9px;border-radius:9px;flex:0 0 auto;white-space:nowrap}',
      '.rd-star{width:26px;height:26px;border-radius:9px;background:var(--gold-tint);color:var(--gold-d);display:flex;align-items:center;justify-content:center;flex:0 0 auto;border:0;cursor:pointer;font-size:15px;line-height:1}',
      '.rd-mini{background:var(--card);border-radius:20px;margin:0 18px;padding:14px;box-shadow:var(--shadow)}',
      '.rd-mini .grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}',
      '.rd-mini .gh{font-size:10px;color:var(--muted);font-weight:700;padding-bottom:2px}',
      '.rd-mini .d{font-size:11px;font-weight:700;color:var(--muted);padding:3px 0;border-radius:8px}',
      '.rd-mini .d.dn{background:var(--teal);color:#fff}',
      '.rd-mini .d.td{background:var(--gold);color:#3A2A08}',
      '.rd-mini .d.hz{color:var(--teal);font-weight:800}',
      '.rd-tools{padding:8px 18px 0}',
      '.rd-search{width:100%;box-sizing:border-box;border:1px solid var(--line);background:var(--field);border-radius:14px;padding:10px 14px;font-family:inherit;font-size:13.5px;color:var(--ink);outline:none}',
      '.rd-search::placeholder{color:var(--muted)}',
      '.rd-fchips{display:flex;gap:7px;flex-wrap:wrap;padding:8px 0 0}',
      '.rd-fchips::-webkit-scrollbar{display:none}',
      '.rd-chip{flex:0 0 auto;border:1px solid var(--line);background:var(--card);color:var(--muted);border-radius:11px;padding:6px 11px;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer}',
      '.rd-chip.on{background:var(--teal);border-color:var(--teal);color:#fff}',
      '.rd-att{font-size:10.5px;color:var(--muted);font-weight:700}',
      '.rd-note{opacity:.85}',
      '.rd-sheet-sec{margin-top:14px;border-top:1px solid var(--line);padding-top:10px}',
      '.rd-sheet-h{font-size:12.5px;font-weight:800;color:var(--muted);margin-bottom:6px}',
      '.rd-step{display:flex;align-items:center;gap:9px;padding:5px 0}',
      '.rd-step-t{flex:1;min-width:0;font-size:13.5px;line-height:1.6}',
      '.rd-step-t.done{text-decoration:line-through;color:var(--muted)}',
      '.rd-step-x{border:0;background:none;color:var(--muted);font-size:17px;font-family:inherit;cursor:pointer}',
      '.rd-hbctl{display:flex;align-items:center;gap:8px;margin-top:10px;flex-wrap:wrap}',
      '.rd-time{border:1px solid var(--line);background:var(--field);border-radius:10px;padding:5px 8px;font-family:inherit;font-size:12px;color:var(--ink)}',
      '.rd-mini-btn{width:30px;height:30px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--teal);font-size:16px;font-weight:800;font-family:inherit;cursor:pointer}',
      '.rd-cnt{font-size:12px;font-weight:800;color:var(--teal);min-width:38px;text-align:center}',
      '.rd-lbl{font-size:11px;color:var(--muted);font-weight:700}',
      '.rd-num{width:44px;text-align:center}',
      '.rd-mini .ft{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:11.5px;color:var(--muted);font-weight:600}',
      '.rd-goal{background:var(--card);border-radius:20px;margin:0 18px 10px;padding:13px 15px;box-shadow:var(--shadow)}',
      '.rd-goal .top{display:flex;align-items:center;gap:8px;margin-bottom:2px}',
      '.rd-goal .nm{flex:1;min-width:0;font-size:15px;font-weight:800;color:var(--ink)}',
      '.rd-goal .sb{font-size:11.5px;color:var(--muted);font-weight:600;margin-top:1px}',
      '.rd-goal .bar2{display:flex;height:7px;border-radius:99px;background:var(--line);margin-top:10px;overflow:hidden}',
      '.rd-goal .bar2>i{display:block;height:100%;border-radius:99px;background:var(--teal)}',
      '.rd-goal .ft{display:flex;justify-content:space-between;align-items:center;margin-top:7px;font-size:11.5px}',
      '.rd-goal .pc{font-weight:800;color:var(--teal)}',
      '.rd-goal .nx{color:var(--muted);font-weight:600;max-width:65%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.rd-feat{position:relative;margin:12px 18px 0;border-radius:22px;padding:16px;display:flex;align-items:center;gap:14px;background:linear-gradient(135deg,var(--card) 0%,var(--gold-tint) 130%);border:1px solid var(--line);box-shadow:var(--shadow)}',
      '.rd-feat .l{flex:1;min-width:0}',
      '.rd-feat .k{font-size:11px;font-weight:800;color:var(--gold-d);letter-spacing:.2px}',
      '.rd-feat .t{font-size:19px;font-weight:800;margin-top:3px;line-height:1.35;color:var(--ink)}',
      '.rd-feat .s{font-size:12px;color:var(--muted);font-weight:600;margin-top:4px}',
      '.rd-ring{width:78px;height:78px;flex:0 0 auto;position:relative}',
      '.rd-ring .pc2{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:16px;font-weight:800;color:var(--ink)}',
      '.rd-ring .pc2 small{font-size:9px;font-weight:700;color:var(--muted);margin-top:1px}',
      '.rd-weeks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:0 18px}',
      '.rd-wk{background:var(--card);border-radius:16px;padding:10px 6px;text-align:center;box-shadow:var(--shadow)}',
      '.rd-wk .t{font-size:11px;font-weight:700;color:var(--muted)}',
      '.rd-wk .ds{display:flex;justify-content:center;gap:4px;margin-top:6px}',
      '.rd-wk .ds i{width:6px;height:6px;border-radius:50%;background:var(--line2)}',
      '.rd-wk .ds i.on{background:var(--teal)}',
      '.rd-hb{background:var(--card);border-radius:20px;margin:0 18px 10px;padding:13px 15px;box-shadow:var(--shadow)}',
      '.rd-hb .top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}',
      '.rd-hb .nm{font-size:15px;font-weight:800;color:var(--ink)}',
      '.rd-hb .ct{font-size:11.5px;font-weight:700;color:var(--muted)}',
      '.rd-hb .dots{display:grid;grid-template-columns:repeat(15,1fr);gap:4px;margin-top:10px}',
      '.rd-hb .dots i{aspect-ratio:1;border-radius:3px;background:var(--line)}',
      '.rd-hb .dots i.on{background:var(--teal)}',
      '.rd-hb .dots i.td{background:var(--gold)}',
      '.rd-legend{display:flex;gap:14px;justify-content:flex-end;margin-top:10px;font-size:10.5px;color:var(--muted);font-weight:600}',
      '.rd-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-inline-end:5px;vertical-align:-1px}',
      '.rd-bars{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end;height:92px;padding:6px 4px 0}',
      '.rd-bars .b{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:5px}',
      '.rd-bars .b .col{width:70%;border-radius:8px 8px 4px 4px;background:var(--teal-tint);min-height:6px}',
      '.rd-bars .b .col.on{background:var(--teal)}',
      '.rd-bars .b .lb{font-size:10px;color:var(--muted);font-weight:700}',
      '.rd-best{display:flex;align-items:center;gap:10px;margin:12px 18px 0;border-radius:18px;padding:12px 14px;background:var(--gold-tint);border:1px solid var(--line)}',
      '.rd-best .ic{width:34px;height:34px;border-radius:11px;background:var(--gold);color:#3A2A08;display:flex;align-items:center;justify-content:center;flex:0 0 auto;font-size:16px}',
      '.rd-best .tx{flex:1;min-width:0;font-size:12.5px;font-weight:700;color:var(--ink);line-height:1.6}',
      '.rd-empty{text-align:center;color:var(--muted);font-size:13px;padding:18px 0;line-height:1.8}',
      '.rd-hb .dots i{border-radius:50%}',
      '.rd-add{width:38px;height:38px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--teal);font-size:21px;font-weight:800;line-height:1;display:flex;align-items:center;justify-content:center;flex:0 0 auto;align-self:flex-start;margin-top:2px;cursor:pointer;font-family:inherit;box-shadow:var(--shadow)}',
      '[data-theme="dark"] .rd-hero{background:linear-gradient(140deg,#1E6B55 0%,#12483A 62%,#0E3A2F 100%);color:#F4EDDD}',
      '[data-theme="dark"] .rd-hero .track{background:rgba(255,255,255,.22)}',
      '[data-theme="dark"] .rd-feat{background:linear-gradient(135deg,var(--card) 0%,#25301F 130%)}',
      '[data-theme="dark"] .rd-wk,[data-theme="dark"] .rd-goal,[data-theme="dark"] .rd-hb,[data-theme="dark"] .rd-card,[data-theme="dark"] .rd-mini{box-shadow:0 6px 18px rgba(0,0,0,.35)}',
      '[data-theme="dark"] .rd-mini .d.td{color:#1A1405}',
      '[data-theme="dark"] .rd-best{background:#221C14}',
      '[data-theme="dark"] .rd-star{background:#2A2318;color:#E7C57C}'
    ].join('');
    document.head.appendChild(st);
  })();

  /* ---------- أدوات مشتركة ---------- */
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var SAT_FIRST = [6, 0, 1, 2, 3, 4, 5];       /* السبت أول الأسبوع زي التصميم */
  function ymd(d) { return A.ymd(d); }
  function D(s2) { return new Date(s2 + 'T12:00:00'); }
  function shift(s2, n) { return ymd(A.addDays(D(s2), n)); }
  function pct2(a, b) { return b ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0; }
  function hijri(d) { try { return A.hijriLabel ? A.hijriLabel(d) : ''; } catch (e) { return ''; } }
  function clock(t) { try { return A.fmtClock(t) || ''; } catch (e) { return ''; } }

  function head(icon, title, sub) {
    return '<div class="rd-hdr"><div class="rd-hd"><div class="rd-sub">' + sub + '</div><h1>' + esc(title) + '</h1></div>' +
      '<button class="rd-add" data-act="fab" data-arg="[]" aria-label="' + T('إضافة') + '">+</button>' +
      '<div class="rd-ic">' + icon + '</div></div>';
  }
  function seg(opts, cur, act) {
    return '<div class="rd-seg">' + opts.map(function (o) {
      return '<button class="' + (cur === o[0] ? 'on' : '') + '" data-act="' + act + '" data-arg="' + A.esc(JSON.stringify([o[0]])) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  /* الزرار العايم مش بيظهر في الشاشات التلاتة: مكانه زرار + في الهيدر،
     فمفيش حاجة بتغطي أي كارت. الشاشات التانية بترجّعه زي ما هو. */
  function noFab() { var f = document.getElementById('fab'); if (f) f.style.display = 'none'; }
  /* الأرقام عربي-هندي في كل وقت: بنقرا اللي المستخدم بيكتبه (بالعربي أو
     بالإنجليزي، ص/م أو 24 ساعة) وبنعرضه دايماً بصيغة رفيق العربية. */
  function parseTimeInput(v) {
    var s2 = String(v || '').trim();
    if (!s2) return '';
    s2 = s2.replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
    var pm = /م/.test(s2), am = /ص/.test(s2);
    s2 = s2.replace(/[^\d:]/g, '');
    var m = /^(\d{1,2}):?(\d{2})?$/.exec(s2);
    if (!m) return '';
    var h = parseInt(m[1], 10), mi = parseInt(m[2] || '0', 10);
    if (pm && h < 12) h += 12;
    if (am && h === 12) h = 0;
    if (h > 23 || mi > 59) return '';
    return (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
  }
  function timeText(v) { return clock(v) || ''; }
  function plur(n, one, many) { return an(n) + ' ' + T(n === 1 ? one : many); }
  function sec(title, right) {
    return '<div class="rd-sec"><b>' + esc(title) + '</b><span>' + esc(right) + '</span></div>';
  }

  /* ============================================================
     المهام
     ============================================================ */
  var tDay = '', tView = 'day', tShift = 0;
  var tFilter = 'all', tCat = '', tSort = 'date', tQuery = '';
  App.rdTaskDay = function (d) { tDay = d || A.today(); A.render(); };
  App.rdTaskView = function (v) { tView = v; A.render(); };
  App.rdTaskWeek = function (n) { tShift += (n | 0) * 7; A.render(); };
  App.rdTaskFilter = function (f) { tFilter = (tFilter === f && f !== 'all') ? 'all' : f; A.render(); };
  App.rdTaskCat = function (c) { tCat = (tCat === c ? '' : c); A.render(); };
  App.rdTaskSort = function (s2) { tSort = s2; A.render(); };
  App.rdTaskStats = function () {
    var html = (App.taskStatsView ? App.taskStatsView() : '');
    A.openSheet('<h3>' + T('إحصائيات المهام') + '</h3><div style="max-height:60vh;overflow:auto">' + html + '</div>' +
      '<button class="go ghost" style="margin-top:10px" data-act="closeSheet" data-arg="[]">' + T('تم') + '</button>');
  };
  App.rdTaskSearch = function (v) { tQuery = String(v || ''); A.render(); if (rdFocusSearch) { var e = document.getElementById('rdSearch'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } } };
  var rdFocusSearch = false;

  function taskDate(t) { return t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : ''; }
  function spans(t, day) {
    if (t.endDate && taskDate(t) && t.endDate > t.date) return t.date <= day && t.endDate >= day;
    return taskDate(t) === day;
  }
  function catOf(id) {
    var cs = S().taskCategories || [];
    for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
    return null;
  }
  function repObjOf(t) {
    var r = t.rep;
    if (!r) return { kind: 'none', days: [], n: 1, until: '' };
    if (typeof r === 'string') return { kind: r, days: [], n: 1, until: '' };
    return { kind: r.kind || 'none', days: Array.isArray(r.days) ? r.days : [], n: Math.max(1, parseInt(r.n, 10) || 1), until: r.until || '' };
  }
  function repText(t) {
    var r = repObjOf(t);
    if (r.kind === 'none') return '';
    if (r.kind === 'daily') return T('كل يوم');
    if (r.kind === 'weekly') return T('كل أسبوع') + (r.days.length ? ': ' + r.days.map(function (d) { return A.dayLetter(d); }).join(' ') : '');
    if (r.kind === 'monthly') return T('كل شهر');
    if (r.kind === 'every_n') return T('كل') + ' ' + an(r.n) + ' ' + T('أيام');
    return '';
  }
  function dayTasks(day) {
    var all = S().tasks || [], out = [];
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (spans(t, day)) { out.push(t); continue; }
      if (!taskDate(t) && day === A.today()) out.push(t);
    }
    return sortTasks(out);
  }
  function sortTasks(arr) {
    return arr.slice().sort(function (a, b) {
      if (tSort === 'priority') {
        var w = { high: 0, mid: 1, low: 2 };
        return (w[a.p] || 1) - (w[b.p] || 1);
      }
      if (tSort === 'category') {
        var ca = catOf(a.categoryId), cb = catOf(b.categoryId);
        return String(ca ? ca.name : '').localeCompare(String(cb ? cb.name : ''));
      }
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      var da = taskDate(a) || '9999', db = taskDate(b) || '9999';
      if (da !== db) return da < db ? -1 : 1;
      return String(a.time || '').localeCompare(String(b.time || ''));
    });
  }
  function matchQ(t) {
    if (!tQuery) return true;
    var q = tQuery.trim();
    if (!q) return true;
    var hay = (t.t || '') + ' ' + (t.notes || '') + ' ' + (t.note || '');
    return hay.indexOf(q) >= 0;
  }
  function matchFilters(t) {
    if (!matchQ(t)) return false;
    if (tCat && t.categoryId !== tCat) return false;
    if (tFilter === 'open' && t.done) return false;
    if (tFilter === 'done' && !t.done) return false;
    if (tFilter === 'star' && !(t.starred || t.p === 'high')) return false;
    if (tFilter === 'upcoming' && !(taskDate(t) > A.today() && !t.done)) return false;
    if (tFilter === 'nodate' && taskDate(t)) return false;
    return true;
  }
  function isPrio(t) { return t.p === 'high' || !!t.starred; }

  function taskRow(t) {
    var c = catOf(t.categoryId);
    var done = !!t.done;
    var arg = A.esc(JSON.stringify([t.id]));
    var box = done
      ? '<button class="cb on" data-act="toggleTask" data-arg="' + arg + '" aria-label="' + T('تم') + '">' + A.IC.check + '</button>'
      : (isPrio(t)
        ? '<button class="rd-star" data-act="toggleTask" data-arg="' + arg + '" aria-label="' + T('خلّصها') + '">★</button>'
        : '<button class="cb" data-act="toggleTask" data-arg="' + arg + '" aria-label="' + T('خلّصها') + '">' + A.IC.check + '</button>');
    var bits = [];
    if (clock(t.time)) bits.push(clock(t.time));
    if (t.due) bits.push(T('التسليم') + ' ' + A.dateLabel(D(t.due)).replace(/^\S+\s/, ''));
    var rt = repText(t);
    if (rt) bits.push(rt);
    if (repObjOf(t).until) bits.push(T('حتى') + ' ' + A.dateLabel(D(repObjOf(t).until)).replace(/^\S+\s/, ''));
    var meta = bits.join(' · ');
    var note = (t.notes || t.note || '').trim();
    var atts = (t.attachments || []).length;
    return '<div class="rd-row">' + box +
      '<div class="tx" data-act="taskSheet" data-arg="' + arg + '">' +
        '<div class="ti' + (done ? ' done' : '') + '">' + esc(t.t) +
          (atts ? ' <span class="rd-att">· ' + an(atts) + ' ' + T('مرفق') + '</span>' : '') +
          ((t.steps || []).length ? ' <span class="rd-att">· ' + an((t.steps || []).filter(function (x) { return x.done; }).length) + '/' + an(t.steps.length) + ' ' + T('خطوة') + '</span>' : '') + '</div>' +
        (meta ? '<div class="me">' + esc(meta) + '</div>' : '') +
        (note ? '<div class="me rd-note">' + esc(note.length > 60 ? note.slice(0, 60) + '…' : note) + '</div>' : '') +
      '</div>' +
      (c ? '<span class="rd-cat" style="background:' + c.color + '22;color:' + c.color + '">' + esc(c.name) + '</span>' : '') +
      '</div>';
  }
  function emptyCard(msg) { return '<div class="rd-card"><div class="rd-empty">' + esc(msg) + '</div></div>'; }

  function weekStrip(sel) {
    var start = shift(sel, -(((D(sel).getDay()) + 1) % 7) + tShift);
    var out = '<button class="rd-nav" data-act="rdTaskWeek" data-arg="[-1]" aria-label="' + T('الأسبوع اللي فات') + '">›</button><div class="rd-strip">';
    for (var i = 0; i < 7; i++) {
      var d = shift(start, i), dd = D(d);
      var has = dayTasks(d).length > 0;
      out += '<button class="rd-day' + (d === sel ? ' on' : '') + (has ? ' has' : '') + '" data-act="rdTaskDay" data-arg="' + A.esc(JSON.stringify([d])) + '">' +
        '<span class="l">' + A.dayLetter(dd.getDay()) + '</span>' +
        '<span class="n">' + an(dd.getDate()) + '</span>' +
        '<span class="dot"></span></button>';
    }
    return out + '</div><button class="rd-nav" data-act="rdTaskWeek" data-arg="[1]" aria-label="' + T('الأسبوع الجاي') + '">‹</button>';
  }

  function doneCountOn(day) {
    var all = S().tasks || [], n = 0;
    for (var i = 0; i < all.length; i++) if (all[i].done && all[i].doneDate === day) n++;
    var hist = (S().taskHistory || {})[day] || 0;
    return Math.max(n, hist);
  }
  function taskStreak() {
    var best = 0, run = 0, d = new Date();
    for (var i = 0; i < 120; i++) {
      var k = ymd(d);
      if (doneCountOn(k) > 0) { run++; if (run > best) best = run; }
      else if (i > 0) break;
      else run = 0;
      d = A.addDays(d, -1);
    }
    return best;
  }
  function monthGrid(sel, clickable) {
    var base = D(sel), y = base.getFullYear(), m = base.getMonth();
    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
    var lead = (first.getDay() + 1) % 7;
    var cells = '';
    for (var h = 0; h < 7; h++) cells += '<div class="gh">' + A.dayLetter(SAT_FIRST[h]) + '</div>';
    for (var e = 0; e < lead; e++) cells += '<div></div>';
    var doneDays = 0;
    for (var dn = 1; dn <= days; dn++) {
      var k = ymd(new Date(y, m, dn));
      var on = doneCountOn(k) > 0;
      if (on) doneDays++;
      var has = (S().tasks || []).some(function (t) { return spans(t, k); });
      var cls = 'd' + (on ? ' dn' : '') + (k === A.today() ? ' td' : '') + (has && !on ? ' hz' : '');
      cells += '<div class="' + cls + '"' + (clickable ? ' data-act="rdTaskDay" data-arg="' + A.esc(JSON.stringify([k])) + '"' : '') + '>' + an(dn) + '</div>';
    }
    return '<div class="rd-mini"><div class="grid">' + cells + '</div>' +
      '<div class="ft"><span>' + an(doneDays) + ' ' + T('يوم مكتمل من') + ' ' + an(days) + '</span>' +
      '<span>' + T('أطول سلسلة') + ' ' + an(taskStreak()) + ' ' + T('أيام') + '</span></div></div>';
  }

  function toolbar() {
    var cats = S().taskCategories || [];
    var h = '<div class="rd-tools">' +
      '<input id="rdSearch" class="rd-search" type="search" value="' + esc(tQuery) + '" placeholder="' + T('ابحث في المهام…') + '" ' +
        'oninput="App.rdTaskSearch(this.value)" />' +
      '<div class="rd-fchips">' +
        [['all', 'الكل'], ['open', 'مفتوح'], ['done', 'مكتمل'], ['star', '★ مميّزة'], ['upcoming', 'قادم'], ['nodate', 'بدون تاريخ']].map(function (f) {
          return '<button class="rd-chip' + (tFilter === f[0] ? ' on' : '') + '" data-act="rdTaskFilter" data-arg="' + A.esc(JSON.stringify([f[0]])) + '">' + esc(T(f[1])) + '</button>';
        }).join('') +
      '</div>' +
      (cats.length ? '<div class="rd-fchips">' + cats.map(function (c) {
        return '<button class="rd-chip' + (tCat === c.id ? ' on' : '') + '" style="border-color:' + c.color + (tCat === c.id ? ';background:' + c.color + '22;color:' + c.color : '') + '" data-act="rdTaskCat" data-arg="' + A.esc(JSON.stringify([c.id])) + '">' + esc(c.name) + '</button>';
      }).join('') + '</div>' : '') +
      '<div class="rd-fchips">' +
        [['date', 'بالتاريخ'], ['priority', 'بالأولوية'], ['category', 'بالتصنيف']].map(function (f) {
          return '<button class="rd-chip' + (tSort === f[0] ? ' on' : '') + '" data-act="rdTaskSort" data-arg="' + A.esc(JSON.stringify([f[0]])) + '">' + esc(T(f[1])) + '</button>';
        }).join('') +
        '<button class="rd-chip' + (tView === 'calendar' ? ' on' : '') + '" data-act="rdTaskView" data-arg="[&quot;calendar&quot;]">' + T('تقويم') + '</button>' +
        '<button class="rd-chip" data-act="presetsSheet" data-arg="[]">' + T('مجموعات جاهزة') + '</button>' +
        '<button class="rd-chip" data-act="rdTaskStats" data-arg="[]">' + T('إحصائيات') + '</button>' +
      '</div></div>';
    return h;
  }

  App.screens.tasks = function () {
    var el = document.getElementById('s-tasks');
    if (!el) return;
    var sel = tDay || A.today();
    var list = dayTasks(sel).filter(matchFilters);
    var doneN = list.filter(function (t) { return t.done; }).length;
    var open = list.filter(function (t) { return !t.done; });
    var prio = list.filter(function (t) { return isPrio(t) && !t.done; }).slice(0, 3);
    var rest = list.filter(function (t) { return prio.indexOf(t) < 0 && !t.done; });
    var doneRest = list.filter(function (t) { return prio.indexOf(t) < 0 && t.done; });
    var dd = D(sel);
    var special = (tFilter === 'upcoming' || tFilter === 'nodate');

    var h = head(A.IC.icTasks, 'المهام',
      A.dateLabel(dd) + ' ' + an(dd.getFullYear()) + (hijri(dd) ? ' · ' + hijri(dd) : ''));
    h += '<div class="rd-wknav">' + weekStrip(sel) + '</div>';
    h += seg([['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر'], ['calendar', 'تقويم']], tView, 'rdTaskView');
    h += toolbar();

    if (special) {
      var all = (S().tasks || []).filter(matchFilters);
      h += sec(tFilter === 'upcoming' ? 'قادم' : 'بدون تاريخ', plur(all.length, 'مهمة', 'مهام'));
      h += all.length ? '<div class="rd-card">' + sortTasks(all).map(taskRow).join('') + '</div>' : emptyCard(T('مفيش مهام هنا.'));
      el.innerHTML = h + '<div style="height:14px"></div>';
      noFab();
      return;
    }

    if (tView === 'calendar') {
      h += '<div style="height:12px"></div>' + monthGrid(sel, true);
      h += sec(A.dateLabel(dd), plur(open.length, 'فاضلة', 'فاضلة'));
      h += list.length ? '<div class="rd-card">' + list.map(taskRow).join('') + '</div>' : emptyCard(T('مفيش مهام في اليوم ده.'));
    } else if (tView === 'week') {
      var start = shift(sel, -(((dd.getDay()) + 1) % 7) + tShift);
      var wkDone = 0, wkAll = 0;
      for (var i = 0; i < 7; i++) { var l2 = dayTasks(shift(start, i)).filter(matchFilters); wkAll += l2.length; wkDone += l2.filter(function (t) { return t.done; }).length; }
      h += '<div class="rd-hero"><div class="k">' + T('خطة الأسبوع') + '</div>' +
        '<div class="v">' + an(wkDone) + ' ' + T('من') + ' ' + an(wkAll) + ' ' + T('مهام خلصت') + '</div>' +
        '<div class="track"><i style="width:' + pct2(wkDone, wkAll) + '%"></i></div></div>';
      for (var w = 0; w < 7; w++) {
        var day = shift(start, w), dl = dayTasks(day).filter(matchFilters);
        if (!dl.length) continue;
        h += sec(A.dateLabel(D(day)), plur(dl.filter(function (t) { return !t.done; }).length, 'فاضلة', 'فاضلة'));
        h += '<div class="rd-card">' + dl.map(taskRow).join('') + '</div>';
      }
    } else if (tView === 'month') {
      h += '<div style="height:12px"></div>' + monthGrid(sel, true);
      h += sec(A.dateLabel(dd), plur(open.length, 'فاضلة', 'فاضلة'));
      h += list.length ? '<div class="rd-card">' + list.map(taskRow).join('') + '</div>' : emptyCard(T('مفيش مهام في اليوم ده.'));
    } else {
      h += '<div class="rd-hero"><div class="k">' + T('خطة النهاردة') + '</div>' +
        '<div class="v">' + an(doneN) + ' ' + T('من') + ' ' + an(list.length) + ' ' + T('مهام خلصت') + '</div>' +
        '<div class="track"><i style="width:' + pct2(doneN, list.length) + '%"></i></div>' +
        '<div class="pills"><span class="pill2">' + plur(prio.length, 'أولوية', 'أولويات') + '</span>' +
        '<span class="pill2">' + plur(open.length, 'مهمة فاضلة', 'مهام فاضلة') + '</span></div></div>';
      h += sec('أولويات اليوم', plur(prio.length, 'أولوية', 'أولويات'));
      h += prio.length ? '<div class="rd-card">' + prio.map(taskRow).join('') + '</div>' : emptyCard(T('مفيش أولويات محددة — علّم مهمة بنجمة.'));
      h += sec('باقي اليوم', plur(rest.length, 'مهمة', 'مهام'));
      h += rest.length ? '<div class="rd-card">' + rest.map(taskRow).join('') + '</div>' : emptyCard(T('مفيش مهام فاضلة في اليوم ده.'));
      if (doneRest.length) {
        h += sec('خلصت النهاردة', plur(doneRest.length, 'مهمة', 'مهام'));
        h += '<div class="rd-card">' + doneRest.map(taskRow).join('') + '</div>';
      }
      h += sec('نظرة الشهر', MONTHS[dd.getMonth()]);
      h += monthGrid(sel, true);
    }
    el.innerHTML = h + '<div style="height:14px"></div>';
    noFab();
  };

  /* ============================================================
     الأهداف
     ============================================================ */
  var gTab = 'monthly';
  App.rdGoalTab = function (t) { gTab = t || 'monthly'; A.render(); };

  var GT = { daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', yearly: 'سنوي', life: 'هدف عمر' };
  function gType(g) { var t = g && g.type; return GT[t] ? t : 'monthly'; }
  function gPct(g) { var tg = Math.max(0, +g.target || 0); return tg ? Math.max(0, Math.min(100, Math.round((+g.done || 0) / tg * 100))) : 0; }
  function gLive() {
    var out = [], all = S().goals || [];
    for (var i = 0; i < all.length; i++) if (!all[i].archivedAt) out.push(all[i]);
    return out;
  }
  function gNext(g) {
    var st = g.steps || [];
    for (var i = 0; i < st.length; i++) if (!st[i].done) return st[i].text;
    return '';
  }
  function gSub(g) {
    var bits = [];
    if (+g.target) bits.push(an(g.done || 0) + ' ' + T('من') + ' ' + an(g.target) + (g.unit ? ' ' + esc(g.unit) : ''));
    var nx = gNext(g);
    if (!nx && g.steps && g.steps.length) bits.push(T('خلصت كل المراحل'));
    return bits.join(' · ');
  }
  function ring(p) {
    var r = 32, c = 2 * Math.PI * r;
    return '<div class="rd-ring"><svg viewBox="0 0 76 76" width="78" height="78" role="img" aria-label="' + an(p) + '٪">' +
      '<circle cx="38" cy="38" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="7"/>' +
      '<circle cx="38" cy="38" r="' + r + '" fill="none" stroke="var(--gold)" stroke-width="7" stroke-linecap="round" ' +
      'stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 38 38)"/></svg>' +
      '<div class="pc2">' + an(p) + '٪<small>' + T('من الهدف') + '</small></div></div>';
  }
  function goalCard(g) {
    var gt = (typeof goalTaskPct === 'function') ? goalTaskPct(g) : null;
    var p = gt ? gt.pct : gPct(g), nx = gNext(g);
    var dl = (typeof daysLeft === 'function') ? daysLeft(g) : null;
    var sub = gt ? (an(gt.done) + ' ' + T('من') + ' ' + an(gt.total) + ' ' + T('مهام مرتبطة')) : gSub(g);
    return '<div class="rd-goal" data-act="rdGoalTap" data-arg="' + A.esc(JSON.stringify([g.id])) + '" style="cursor:pointer">' +
      '<div class="top"><span class="nm">' + esc(g.title) + '</span>' +
      '<span class="rd-cat" style="background:var(--teal-tint);color:var(--teal)">' + esc(T(GT[gType(g)])) + '</span></div>' +
      (sub ? '<div class="sb">' + sub + (dl == null ? '' : ' · ' + (dl >= 0 ? T('باقي') + ' ' + an(dl) + ' ' + T('يوم') : T('فات الموعد'))) + '</div>' : (dl == null ? '' : '<div class="sb">' + (dl >= 0 ? T('باقي') + ' ' + an(dl) + ' ' + T('يوم') : T('فات الموعد')) + '</div>')) +
      '<div class="bar2"><i style="width:' + p + '%"></i></div>' +
      '<div class="ft"><span class="pc">' + an(p) + '٪</span>' +
      (nx ? '<span class="nx">' + T('الخطوة الجاية:') + ' ' + esc(nx) + '</span>' : (g.reviewEvery ? '<span class="nx">' + T('مراجعة') + ' ' + (g.reviewEvery === 'week' ? T('أسبوعية') : T('شهرية')) + (g.lastReview ? ' · ' + A.dateLabel(D(g.lastReview)) : '') + '</span>' : '<span class="nx"></span>')) +
      '</div></div>';
  }
  /* نقاط كل أسبوع من سجل تقدّم القسم (goalSections) — بيانات حقيقية */
  function weekDots(tab) {
    var secs = S().goalSections || {}, pts = (secs[tab] && secs[tab].points) || [];
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var out = [];
    for (var w = 0; w < 4; w++) {
      var from = ymd(new Date(y, m, w * 7 + 1)), to = ymd(new Date(y, m, Math.min(w * 7 + 7, new Date(y, m + 1, 0).getDate())));
      var n = 0;
      for (var i = 0; i < pts.length; i++) if (pts[i] && pts[i].d >= from && pts[i].d <= to) n++;
      out.push(Math.min(3, n));
    }
    return out;
  }

  /* كارت الهدف بيفتح شيت فيه: قدّمت خطوة / تعديل / المزيد — عشان النسبة تتغيّر فعليًا */
  App.rdGoalTap = function (gid) {
    var all = S().goals || [], g = null;
    for (var i = 0; i < all.length; i++) if (all[i].id === gid) g = all[i];
    if (!g) return;
    var nx = gNext(g);
    A.openSheet('<h3>' + esc(g.title) + '</h3>' +
      (nx ? '<div class="muted" style="font-size:13px;line-height:1.8;margin-bottom:12px">' + T('الخطوة الجاية:') + ' ' + esc(nx) + '</div>' : '') +
      '<button class="go" data-act="rdGoalStep" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('قدّمت خطوة +') + '</button>' +
      '<div class="rd-sheet-sec"><div class="rd-sheet-h">' + T('الموعد النهائي') + '</div>' +
        '<input type="date" class="rd-search" value="' + esc(g.deadline || '') + '" onchange="App.rdGoalDeadline(\'' + gid + '\', this.value)">' +
      '</div>' +
      '<div class="rd-sheet-sec"><div class="rd-sheet-h">' + T('مراجعة دورية') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        [['none', 'بدون'], ['week', 'كل أسبوع'], ['month', 'كل شهر']].map(function (o) {
          return '<button class="rd-chip' + ((g.reviewEvery || 'none') === o[0] ? ' on' : '') + '" data-act="rdGoalReview" data-arg="' + A.esc(JSON.stringify([gid, o[0]])) + '">' + T(o[1]) + '</button>';
        }).join('') + '</div>' +
        (g.lastReview ? '<div class="rd-sheet-h" style="margin-top:8px">' + T('آخر مراجعة') + ': ' + A.dateLabel(D(g.lastReview)) + '</div>' : '') +
        '<button class="go ghost" style="margin-top:8px" data-act="rdGoalReviewed" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('راجعت الهدف النهاردة') + '</button>' +
      '</div>' +
      '<button class="go ghost" style="margin-top:8px" data-act="goalEdit" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('تعديل') + '</button>' +
      '<button class="go ghost" style="margin-top:8px" data-act="goalMore" data-arg="' + A.esc(JSON.stringify([gid])) + '">' + T('المزيد') + '</button>');
  };
  App.rdGoalDeadline = function (gid, v) {
    var g = findGoal(gid); if (!g) return;
    g.deadline = /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '';
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتحفظ'));
  };
  App.rdGoalReview = function (gid, k) {
    var g = findGoal(gid); if (!g) return;
    g.reviewEvery = k === 'none' ? '' : k;
    A.save(); App.rdGoalTap(gid); A.render();
  };
  App.rdGoalReviewed = function (gid) {
    var g = findGoal(gid); if (!g) return;
    g.lastReview = A.today();
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتسجلت المراجعة'));
  };
  App.rdGoalStep = function (gid) {
    A.closeSheet();
    try { App.goalStep(gid, 1); } catch (e) {}
  };


  /* ============================================================
     الدفعة الجديدة: خطوات فرعية · تأجيل سريع · ربط الهدف
     ============================================================ */
  function findTask(id) {
    var all = S().tasks || [];
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function findGoal(id) {
    var all = S().goals || [];
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function taskSteps(t) { if (!Array.isArray(t.steps)) t.steps = []; return t.steps; }

  /* صفّ الخطوات + التأجيل + ربط الهدف بيتضافوا لشيت المهمة نفسه */
  function decorateSheet(id) {
    var sheet = document.getElementById('sheet');
    var t = findTask(id);
    if (!sheet || !t) return;
    var st = taskSteps(t);
    var doneN = st.filter(function (x) { return x.done; }).length;
    var goals = (S().goals || []).filter(function (g) { return !g.archivedAt; });
    var h = '<div class="rd-sheet-sec"><div class="rd-sheet-h">' + T('خطوات فرعية') +
      (st.length ? ' · ' + an(doneN) + ' ' + T('من') + ' ' + an(st.length) : '') + '</div>';
    for (var i = 0; i < st.length; i++) {
      var x = st[i];
      h += '<div class="rd-step"><button class="cb small' + (x.done ? ' on' : '') + '" data-act="rdStepToggle" data-arg="' +
        A.esc(JSON.stringify([id, x.id])) + '">' + A.IC.check + '</button>' +
        '<span class="rd-step-t' + (x.done ? ' done' : '') + '">' + esc(x.text) + '</span>' +
        '<button class="rd-step-x" data-act="rdStepDel" data-arg="' + A.esc(JSON.stringify([id, x.id])) + '">×</button></div>';
    }
    h += '<div style="display:flex;gap:8px;margin-top:8px">' +
      '<input id="rdStepIn" class="rd-search" style="flex:1" placeholder="' + T('خطوة جديدة…') + '">' +
      '<button class="btn-line" style="padding:0 14px" data-act="rdStepAdd" data-arg="' + A.esc(JSON.stringify([id])) + '">+</button></div></div>';

    h += '<div class="rd-sheet-sec"><div class="rd-sheet-h">' + T('تأجيل سريع') + '</div>' +
      '<div style="display:flex;gap:8px">' +
      '<button class="rd-chip" data-act="rdSnooze" data-arg="' + A.esc(JSON.stringify([id, 60])) + '">' + T('بعد ساعة') + '</button>' +
      '<button class="rd-chip" data-act="rdSnooze" data-arg="' + A.esc(JSON.stringify([id, 1440])) + '">' + T('بكرة') + '</button>' +
      '<button class="rd-chip" data-act="rdSnooze" data-arg="' + A.esc(JSON.stringify([id, 10080])) + '">' + T('الأسبوع الجاي') + '</button>' +
      '</div></div>';

    if (goals.length) {
      h += '<div class="rd-sheet-sec"><div class="rd-sheet-h">' + T('مرتبطة بهدف') + '</div>' +
        '<select class="rd-search" onchange="App.rdTaskGoal(\'' + id + '\', this.value)">' +
        '<option value="">' + T('بدون هدف') + '</option>' +
        goals.map(function (g) {
          return '<option value="' + A.esc(g.id) + '"' + (t.goalId === g.id ? ' selected' : '') + '>' + esc(g.title) + '</option>';
        }).join('') + '</select></div>';
    }
    sheet.insertAdjacentHTML('beforeend', h);
  }
  (function () {
    var base = App.taskSheet;
    App.taskSheet = function (id) {
      base.apply(App, arguments);
      try { decorateSheet(id); } catch (e) {}
    };
  })();

  App.rdStepAdd = function (id) {
    var t = findTask(id); if (!t) return;
    var el = document.getElementById('rdStepIn');
    var v = (el && el.value || '').trim();
    if (!v) { A.toast(T('اكتب الخطوة')); return; }
    taskSteps(t).push({ id: A.id(), text: v, done: false });
    A.save(); App.taskSheet(id); A.render();
  };
  App.rdStepToggle = function (id, sid) {
    var t = findTask(id); if (!t) return;
    var st = taskSteps(t);
    for (var i = 0; i < st.length; i++) if (st[i].id === sid) st[i].done = !st[i].done;
    A.save(); App.taskSheet(id); A.render();
  };
  App.rdStepDel = function (id, sid) {
    var t = findTask(id); if (!t) return;
    t.steps = taskSteps(t).filter(function (x) { return x.id !== sid; });
    A.save(); App.taskSheet(id); A.render();
  };
  App.rdSnooze = function (id, mins) {
    var t = findTask(id); if (!t) return;
    var now = new Date();
    if (mins >= 1440) {
      var days = Math.round(mins / 1440);
      var d = A.ymd(A.addDays(now, days));
      t.date = d; t.d = days === 1 ? 'tomorrow' : 'week';
    } else {
      var at = now.getHours() * 60 + now.getMinutes() + mins;
      var hh = Math.floor((at / 60) % 24), mm = at % 60;
      t.time = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
      t.date = t.date || A.today();
    }
    A.save(); A.closeSheet(); A.render(); A.toast(T('اتأجلت'));
    try { if (App.pushAlarms) App.pushAlarms(); } catch (e) {}
  };
  App.rdTaskGoal = function (id, gid) {
    var t = findTask(id); if (!t) return;
    t.goalId = gid || '';
    A.save(); A.render(); A.toast(T('اتحفظ'));
  };

  /* نسبة الهدف من المهام المرتبطة بيه لو فيه */
  function goalTaskPct(g) {
    var all = S().tasks || [], linked = all.filter(function (t) { return t.goalId === g.id; });
    if (!linked.length) return null;
    var done = linked.filter(function (t) { return t.done; }).length;
    return { pct: pct2(done, linked.length), done: done, total: linked.length };
  }
  function daysLeft(g) {
    if (!g.deadline || !/^\d{4}-\d{2}-\d{2}$/.test(g.deadline)) return null;
    var ms = D(g.deadline) - D(A.today());
    return Math.round(ms / 86400000);
  }

  App.screens.goals = function () {
    var el = document.getElementById('s-goals');
    if (!el) return;
    var live = gLive();
    var list = live.filter(function (g) { return gType(g) === gTab; });
    var feat = list[0] || null;
    var dd = new Date();
    var quarter = Math.floor(dd.getMonth() / 3) + 1;

    var h = head(A.IC.icGoals, 'الأهداف',
      MONTHS[dd.getMonth()] + ' ' + an(dd.getFullYear()) + ' · ' + T('آخر الربع') + ' ' + an(quarter));
    h += seg([['daily', 'يومي'], ['weekly', 'أسبوعي'], ['monthly', 'شهري'], ['yearly', 'سنوي']], gTab, 'rdGoalTab');

    if (feat) {
      var fp = gPct(feat);
      var leftDays = '';
      if (gTab === 'monthly') {
        var dim = new Date(dd.getFullYear(), dd.getMonth() + 1, 0).getDate();
        leftDays = ' · ' + T('باقي') + ' ' + an(Math.max(0, dim - dd.getDate())) + ' ' + T('أيام');
      }
      h += '<div class="rd-feat" data-act="rdGoalTap" data-arg="' + A.esc(JSON.stringify([feat.id])) + '" style="cursor:pointer"><div class="l"><div class="k">' + T('هدف الشهر') + '</div>' +
        '<div class="t">' + esc(feat.title) + '</div>' +
        '<div class="s">' + gSub(feat) + leftDays + '</div></div>' + ring(fp) + '</div>';
    }

    h += sec('أهدافي', an(list.length) + ' ' + T('شغالين'));
    if (!list.length) h += emptyCard(T('مفيش أهداف في القسم ده — ضيف هدف من + .'));
    else h += list.map(goalCard).join('');

    var dots = weekDots(gTab);
    h += sec('نظرة الشهر', an(4) + ' ' + T('أسابيع'));
    h += '<div class="rd-weeks">' + dots.map(function (n, i) {
      var d = '';
      for (var k = 0; k < 3; k++) d += '<i class="' + (k < n ? 'on' : '') + '"></i>';
      return '<div class="rd-wk"><div class="t">' + T('أسبوع') + ' ' + an(i + 1) + '</div><div class="ds">' + d + '</div></div>';
    }).join('') + '</div>';

    var yearly = live.filter(function (g) { return gType(g) === 'life' || gType(g) === 'yearly'; })[0];
    if (yearly) {
      h += '<div class="rd-best"><div class="ic">★</div><div class="tx">' +
        T('هدف السنة:') + ' ' + esc(yearly.title) +
        (gSub(yearly) ? '<div style="font-weight:600;color:var(--muted);font-size:11.5px;margin-top:2px">' + gSub(yearly) + ' · ' + an(gPct(yearly)) + '٪</div>' : '') +
        '</div></div>';
    }
    el.innerHTML = h + '<div style="height:16px"></div>';
    noFab();
  };

  /* ============================================================
     العادات
     ============================================================ */
  var hView = 'month';
  App.rdHabitView = function (v) { hView = v || 'month'; A.render(); };

  function hbName(h) { return h.t || h.name || ''; }
  function hbDone(h, day) {
    if (!h) return false;
    if (h.kind === 'count') { var v = (h.log && h.log[day]) || 0; return v >= Math.max(1, +h.target || 1); }
    if (h.kind === 'med') {
      var ds = h.doses || [];
      if (!ds.length) return false;
      var tk = (h.taken && h.taken[day]) || {};
      for (var i = 0; i < ds.length; i++) if (!tk[ds[i].id]) return false;
      return true;
    }
    return !!(h.days && h.days[day]);
  }
  function hbTarget(h, day) {
    var w = h && h.week;
    if (!w || !w.length || w.length >= 7) return true;
    return w.indexOf(D(day).getDay()) >= 0;
  }
  function hbStreak(h) {
    var n = 0, d = new Date();
    for (var i = 0; i < 400; i++) {
      var k = ymd(d);
      if (!hbTarget(h, k) || (h.skip && h.skip[k])) { d = A.addDays(d, -1); continue; }
      if (hbDone(h, k)) { n++; d = A.addDays(d, -1); }
      else if (i === 0) { d = A.addDays(d, -1); }
      else break;
    }
    return n;
  }
  function hbBest(h) {
    var keys = Object.keys(h.days || {});
    keys.sort();
    var best = 0, run = 0, prev = null;
    for (var i = 0; i < keys.length; i++) {
      if (!hbDone(h, keys[i])) { run = 0; prev = null; continue; }
      var cur = D(keys[i]);
      if (prev && Math.round((cur - prev) / 86400000) === 1) run++; else run = 1;
      if (run > best) best = run;
      prev = cur;
    }
    return best;
  }
  function lastN(n) { var out = [], d = new Date(); for (var i = n - 1; i >= 0; i--) out.push(ymd(A.addDays(d, -i))); return out; }

  function habitCard(h, idx) {
    var days = lastN(30), on = 0, cells = '';
    for (var i = 0; i < days.length; i++) {
      var d = days[i], done = hbDone(h, d), today = d === A.today();
      if (done) on++;
      var cls = done ? 'on' : (today ? 'td' : '');
      cells += '<i class="' + cls + '" title="' + d + '"></i>';
    }
    var count = hView === 'day' ? (hbDone(h, A.today()) ? T('تم النهاردة') : T('لسه')) : an(on) + '/' + an(30);
    var body = '<div class="rd-hb"><div class="top"><span class="nm">' + esc(hbName(h)) + '</span>' +
      '<span class="ct">' + count + '</span></div>';
    if (hView === 'day') {
      body += '<div style="margin-top:10px"><button class="' + (hbDone(h, A.today()) ? 'btn-teal' : 'btn-line') + '" style="width:100%;padding:10px" ' +
        'data-act="habitToggle" data-arg="' + A.esc(JSON.stringify([idx, A.today()])) + '">' +
        (hbDone(h, A.today()) ? T('تم — دوس للتراجع') : T('علّمها تم النهاردة')) + '</button></div>';
    } else if (hView === 'week') {
      var wd = lastN(7), wc = '';
      for (var w = 0; w < 7; w++) {
        var dd2 = wd[w], don2 = hbDone(h, dd2);
        wc += '<button class="' + (don2 ? 'on' : '') + '" data-act="habitToggle" data-arg="' + A.esc(JSON.stringify([idx, dd2])) + '" ' +
          'style="border:0;font-family:inherit;padding:8px 0;border-radius:11px;font-size:11px;font-weight:800;background:' +
          (don2 ? 'var(--teal)' : 'var(--soft)') + ';color:' + (don2 ? '#fff' : 'var(--muted)') + '">' +
          A.dayLetter(D(dd2).getDay()) + '</button>';
      }
      body += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:10px">' + wc + '</div>';
    } else {
      body += '<div class="dots">' + cells + '</div>';
    }
    var hGoals = (S().goals || []).filter(function (g) { return !g.archivedAt; });
    body += '<div class="rd-hbctl">' +
      '<input type="text" inputmode="numeric" class="rd-time" value="' + esc(timeText(h.rem)) + '" placeholder="' + T('وقت المنبّه') + '" onchange="App.rdHabitRem(' + idx + ', this.value)" aria-label="' + T('وقت المنبّه') + '">' +
      (h.kind === 'count'
        ? '<button class="rd-mini-btn" data-act="rdHabitCount" data-arg="' + A.esc(JSON.stringify([idx, -1])) + '">−</button>' +
          '<span class="rd-cnt">' + an((h.log && h.log[A.today()]) || 0) + '/' + an(h.target || 1) + '</span>' +
          '<button class="rd-mini-btn" data-act="rdHabitCount" data-arg="' + A.esc(JSON.stringify([idx, 1])) + '">+</button>'
        : '') +
      '<button class="rd-chip' + ((h.skip && h.skip[A.today()]) ? ' on' : '') + '" data-act="rdHabitSkip" data-arg="' + A.esc(JSON.stringify([idx])) + '">' + T('استثناء النهاردة') + '</button>' +
      '</div>';
    body += '<div class="rd-hbctl">' +
      '<span class="rd-lbl">' + T('أسبوعياً') + '</span>' +
      '<input type="text" inputmode="numeric" class="rd-time rd-num" value="' + (h.perWeek ? an(h.perWeek) : '') + '" placeholder="٠" onchange="App.rdHabitWeek(' + idx + ', this.value)" aria-label="' + T('مرات في الأسبوع') + '">' +
      '<span class="rd-lbl">' + T('مرة/أسبوع') + '</span>' +
      (h.perWeek ? '<span class="rd-cnt">' + an(habitWeekDone(h)) + '/' + an(h.perWeek) + '</span>' : '') +
      (hGoals.length ? '<select class="rd-time" onchange="App.rdHabitGoal(' + idx + ', this.value)">' +
        '<option value="">' + T('بدون هدف') + '</option>' +
        hGoals.map(function (g) {
          return '<option value="' + A.esc(g.id) + '"' + (h.goalId === g.id ? ' selected' : '') + '>' + esc(g.title) + '</option>';
        }).join('') + '</select>' : '') +
      '</div>';
    return body + '</div>';
  }

  /* كم مرة اتعملت العادة في الأسبوع الحالي (السبت → الجمعة) */
  function habitWeekDone(h) {
    var start = A.addDays(new Date(), -((new Date().getDay() + 1) % 7));
    var n = 0;
    for (var i = 0; i < 7; i++) { if (hbDone(h, ymd(A.addDays(start, i)))) n++; }
    return n;
  }
  App.rdHabitWeek = function (i, v) {
    var h = (S().habits || [])[i]; if (!h) return;
    var n = parseInt(String(v || '').replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }), 10);
    h.perWeek = (n > 0 && n <= 7) ? n : 0;
    A.save(); A.render();
  };
  App.rdHabitGoal = function (i, gid) {
    var h = (S().habits || [])[i]; if (!h) return;
    h.goalId = gid || '';
    A.save(); A.render(); A.toast(T('اتحفظ'));
  };

  App.rdHabitRem = function (i, v) {
    var h = (S().habits || [])[i]; if (!h) return;
    h.rem = parseTimeInput(v);
    A.save(); A.render();
    try { if (App.pushAlarms) App.pushAlarms(); } catch (e) {}
    A.toast(T('اتحفظ ميعاد المنبّه'));
  };
  App.rdHabitCount = function (i, d) {
    var h = (S().habits || [])[i]; if (!h) return;
    if (!h.log) h.log = {};
    var day = A.today();
    var v = Math.max(0, (+h.log[day] || 0) + (d | 0));
    if (v) h.log[day] = v; else delete h.log[day];
    if (h.target && v >= h.target) { if (!h.days) h.days = {}; h.days[day] = true; }
    else if (h.days) delete h.days[day];
    A.save(); A.render();
  };
  App.rdHabitSkip = function (i) {
    var h = (S().habits || [])[i]; if (!h) return;
    if (!h.skip) h.skip = {};
    var day = A.today();
    if (h.skip[day]) delete h.skip[day]; else h.skip[day] = true;
    A.save(); A.render(); A.toast(h.skip[day] ? T('اتحسب يوم استثناء') : T('رجع يوم عادي'));
  };

  function weekBars() {
    var days = lastN(7), hs = S().habits || [], vals = [], full = 0, best = -1, bestI = 0;
    for (var i = 0; i < days.length; i++) {
      var tot = 0, on = 0;
      for (var j = 0; j < hs.length; j++) {
        if (!hbTarget(hs[j], days[i])) continue;
        tot++;
        if (hbDone(hs[j], days[i])) on++;
      }
      var p = pct2(on, tot);
      vals.push(p);
      if (tot && on === tot) full++;
      if (p > best) { best = p; bestI = i; }
    }
    var avg = vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : 0;
    var bars = '';
    for (var k = 0; k < days.length; k++) {
      bars += '<div class="b"><div class="col' + (vals[k] > 0 ? ' on' : '') + '" style="height:' + Math.max(6, vals[k]) + '%"></div>' +
        '<span class="lb">' + A.dayLetter(D(days[k]).getDay()) + '</span></div>';
    }
    return '<div class="rd-card" style="padding:14px">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:15px;font-weight:800">' + T('الأسبوع الحالي') + '</b>' +
      '<span style="font-size:12px;font-weight:800;color:var(--teal)">' + an(avg) + '٪ ' + T('التزام') + '</span></div>' +
      '<div class="rd-bars">' + bars + '</div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:11.5px;color:var(--muted);font-weight:600">' +
      '<span>' + T('أحسن يوم:') + ' ' + A.dateLabel(D(days[bestI])).split(' ')[0] + '</span>' +
      '<span>' + an(full) + ' ' + T('أيام كاملة') + '</span></div></div>';
  }

  App.screens.habits = function () {
    var el = document.getElementById('s-habits');
    if (!el) return;
    var hs = S().habits || [];
    var dd = new Date();
    var cur = 0, best = 0, bestH = null, bestN = -1;
    for (var i = 0; i < hs.length; i++) {
      var s1 = hbStreak(hs[i]), b1 = hbBest(hs[i]);
      if (s1 > cur) cur = s1;
      if (b1 > best) best = b1;
      var n1 = 0, d30 = lastN(30);
      for (var k = 0; k < d30.length; k++) if (hbDone(hs[i], d30[k])) n1++;
      if (n1 > bestN) { bestN = n1; bestH = hs[i]; }
    }

    var h = head(A.IC.icHabits, 'العادات', (hijri(dd) ? hijri(dd) + ' · ' : '') + MONTHS[dd.getMonth()]);
    h += '<div class="rd-hero"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px">' +
      '<div><div class="v" style="color:var(--gold);font-size:26px">' + an(cur) + '</div><div class="k">' + T('يوم متواصل') + '</div></div>' +
      '<div style="text-align:left"><div class="k">' + T('أطول سلسلة') + '</div><div class="v" style="color:var(--gold);font-size:18px">' + an(best) + ' ' + T('يوم') + '</div></div>' +
      '</div></div>';
    h += seg([['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر']], hView, 'rdHabitView');

    if (!hs.length) {
      h += emptyCard(T('مفيش عادات بعد — ضيف عادة من + .'));
    } else {
      h += sec('متابعة الشهر', an(30) + ' ' + T('يوم'));
      for (var j = 0; j < hs.length; j++) h += habitCard(hs[j], j);
      h += '<div class="rd-card" style="padding:0 14px 10px"><div class="rd-legend">' +
        '<span><i style="background:var(--teal)"></i>' + T('تم') + '</span>' +
        '<span><i style="background:var(--gold)"></i>' + T('النهاردة') + '</span>' +
        '<span><i style="background:var(--line)"></i>' + T('فايت') + '</span></div></div>';
      h += '<div style="height:12px"></div>' + weekBars();
      if (bestH) {
        h += '<div class="rd-best"><div class="ic">★</div><div class="tx">' +
          T('أفضل عادة الشهر:') + ' ' + esc(hbName(bestH)) + ' · ' + an(bestN) + ' ' + T('يوم') + '</div></div>';
      }
    }
    el.innerHTML = h + '<div style="height:16px"></div>';
    noFab();
  };
})();
