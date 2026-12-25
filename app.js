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
  var paletteIds = ['classic', 'navy', 'plum', 'copper', 'rose', 'lavender', 'midnight', 'olive', 'slate', 'teal', 'kanaf'];
  App.paletteId = function () {
    var id = state.settings.palette;
    return paletteIds.indexOf(id) < 0 ? 'classic' : id;
  };
  function applyTheme() {
    var dark = effectiveDark(), palette = App.paletteId();
    var root = document.documentElement;
    if (palette === 'classic') root.removeAttribute('data-palette');
    else root.setAttribute('data-palette', palette);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var meta = document.querySelector('meta[name=theme-color]');
    var bg = dark ? '#0E1613' : '#FDF9F1';
    var nav = dark ? '#111B17' : '#FFFFFF';
    if (palette !== 'classic') {
      var props = getComputedStyle(root);
      bg = props.getPropertyValue('--bg1').trim() || bg;
      nav = props.getPropertyValue('--sheet').trim() || nav;
    }
    if (meta) meta.setAttribute('content', bg);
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
  App.rollover = function () {
    var s = S(), t = A.today(), changed = false;
    for (var i = 0; i < s.tasks.length; i++) {
      var x = s.tasks[i];
      if (!x.rep || x.rep === 'none' || !x.done) continue;
      if (x.rep === 'daily' && x.doneDate !== t) { x.done = false; changed = true; }
      if (x.rep === 'weekly' && x.doneDate) {
        var diff = Math.round((new Date(t + 'T12:00:00') - new Date(x.doneDate + 'T12:00:00')) / 86400000);
        if (diff >= 7) { x.done = false; changed = true; }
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
  App.saveTask = function () {
    var txt = (document.getElementById('nt').value || '').trim();
    if (!txt) { A.toast('أدخل نص المهمة أولًا'); return; }
    var time = (document.getElementById('ntime').value || '').trim() || '—';
    var tg = (document.getElementById('ntag').value || '').trim();
    var s = S();
    s.tasks.push({ id: A.id(), t: txt, d: draft.d, done: false, p: draft.p, time: time, tag: tg, rep: draft.rep || 'none' });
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
    t.p = draft.p; t.d = draft.d;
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

