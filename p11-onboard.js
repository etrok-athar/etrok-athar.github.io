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