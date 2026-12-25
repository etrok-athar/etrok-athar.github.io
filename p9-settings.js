/* Khaled Yousry — الإعدادات الكاملة + النسخ الاحتياطي */
(function () {
  'use strict';
  var A = App._, S = function () { return A.state(); };
  var N = window.Android || null;

  var VERSION = '1.12.30';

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
  /* ١٠ مظاهر بس: خمسة فاتحين وخمسة داكنين، ألوان هادية. الشكل التالت في كل
     سطر هو وضع المظهر (light/dark) — اختيار المظهر بيضبط الوضع معاه. */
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
      '<div class="card" id="pwa-card"><div class="srow" style="border:0;padding-bottom:6px"><span>' + A.t('التطبيق على جهازك') + '</span></div>' +
        '<div id="pwa-row"><div class="muted" style="font-size:12.5px">' + A.t('جارٍ التحقق…') + '</div></div>' +
        '<div class="hint" style="margin:8px 0 0">' + A.t('التطبيق بيشتغل من غير إنترنت بعد أول فتح.') + '</div></div>' +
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
    var mode = 'light';
    for (var pi = 0; pi < PALETTES.length; pi++) if (PALETTES[pi][0] === v) mode = PALETTES[pi][4] || 'light';
    S().settings.theme = mode;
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
