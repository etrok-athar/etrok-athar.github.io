/* Khaled Yousry — the first run.
   One step: the reader's name, age and an optional email. Nothing here touches
   the rest of the app: it writes one object into the saved state and hands the
   reader to the home screen. */
(function () {
  var A = window.App;
  if (!A) return;

  function prof() {
    var st = A.state();
    if (!st.profile) st.profile = { name: '', age: '', email: '', done: false };
    return st.profile;
  }

  var draft = { name: '', age: '', email: '' };
  var err = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* أول تشغيل بقى زي الإعدادات بالظبط: الاسم + العمر + إيميل اختياري، وخطوة
     الأيقونة والنوع اتشالوا (تعديل خالد، ديس ٢٠٢٦). */
  function paint() {
    var el = document.getElementById('s-onboard');
    if (!el) return;
    el.innerHTML = '<div class="hdr"><div><div class="sub">مرة واحدة · بياناتك تفضل على جهازك</div>' +
      '<h1>أهلًا بك</h1></div></div>' +
      '<div class="card">' +
        '<label class="ob-lbl">اسمك</label>' +
        '<input class="ob-in" id="ob-name" type="text" value="' + esc(draft.name) + '" placeholder="اكتب اسمك" autocomplete="off" oninput="App.obType(\'name\', this.value)">' +
        '<label class="ob-lbl" style="margin-top:14px">العمر</label>' +
        '<input class="ob-in" id="ob-age" type="number" min="5" max="120" inputmode="numeric" value="' + esc(draft.age) + '" placeholder="كام سنة" oninput="App.obType(\'age\', this.value)">' +
        '<label class="ob-lbl" style="margin-top:14px">اكتب البريد الإلكتروني لحفظ نسختك الاحتياطية</label>' +
        '<input class="ob-in" id="ob-email" type="email" inputmode="email" dir="ltr" autocomplete="email" value="' + esc(draft.email) + '" placeholder="name@example.com" oninput="App.obType(\'email\', this.value)">' +
        (err ? '<div class="ob-err">' + err + '</div>' : '') +
      '</div>' +
      '<button class="btn-teal" style="width:calc(100% - 36px);margin:14px 18px 0" onclick="App.obNext()">تم</button>' +
      '<div class="hint" style="margin:12px 18px 0">مش لازم إيميل — التطبيق بيشتغل ويحفظ من غيره.</div>';
  }

  A.obType = function (k, v) { draft[k] = v; };

  function readInputs() {
    var n = document.getElementById('ob-name'), a = document.getElementById('ob-age'), e = document.getElementById('ob-email');
    if (n) draft.name = n.value.trim();
    if (a) draft.age = String(a.value || '').trim();
    if (e) draft.email = e.value.trim();
  }

  A.obNext = function () {
    readInputs();
    if (draft.name.length < 2) { err = 'اكتب اسمك الأول.'; paint(); return; }
    var age = parseInt(draft.age, 10);
    if (!draft.age || !(age >= 5 && age <= 120)) { err = 'اكتب عمر صحيح.'; paint(); return; }
    if (draft.email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(draft.email)) { err = 'الإيميل مش صحيح.'; paint(); return; }
    err = '';
    var p = prof();
    p.name = draft.name;
    p.age = age;
    p.email = draft.email;
    delete p.birthYear; delete p.dob; delete p.gender; delete p.iconName;
    p.done = true;
    A.save();
    A.go('home');
  };
  /* أسماء قديمة بتتنادى من كود تاني: نفس زرار «تم» */
  A.obFinish = A.obNext;

  A.screens.onboard = function () { paint(); };

  /* boot: a fresh install starts here, and a finished one never sees it again */
  A.onboardGate = function () {
    var p = prof();
    if (p.done) return false;
    var a = A.profileAge ? A.profileAge() : '';
    draft = { name: p.name || '', age: a === '' ? '' : String(a), email: p.email || '' };
    err = '';
    A.go('onboard');
    return true;
  };

  /* البيانات الشخصية بقت الاسم + العمر + الإيميل بس: العمر بيتخزّن كرقم زي
     ما هو (مفيش تاريخ ميلاد خالص)، والنوع واسم الأيقونة الخارجية اتشالوا
     (تعديل خالد، ديس ٢٠٢٦). الإيميل اختياري ومش مستخدم في أي حاجة غير العرض. */
  /* العمر بيتخزّن كرقم زي ما هو (قرار خالد: مفيش تاريخ ميلاد خالص). اللي عنده
     تاريخ ميلاد أو سنة محفوظة من نسخة قديمة بيتحوّل لرقم مرة واحدة. */
  A.profileAge = function () {
    var pf = (A.state() || {}).profile || {};
    var a = parseInt(pf.age, 10);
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
    var ageRaw = String(((document.getElementById('pf-age') || {}).value || '')).trim();
    var email = ((document.getElementById('pf-email') || {}).value || '').trim();
    if (nm.length < 2) { A.toast('اكتب اسمك الأول'); return; }
    var age = parseInt(ageRaw, 10);
    if (ageRaw && !(age >= 5 && age <= 120)) { A.toast('اكتب عمر صحيح'); return; }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { A.toast('الإيميل مش صحيح'); return; }
    st.profile.name = nm;
    st.profile.email = email;
    if (ageRaw) st.profile.age = age;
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