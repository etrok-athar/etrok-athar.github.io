/* Khaled Yousry — the first run.
   Two steps: who the reader is, then the name they want under the app's icon.
   Nothing here touches the rest of the app: it writes one object into the saved
   state and hands the reader to the home screen. */
(function () {
  var A = window.App;
  if (!A) return;

  function prof() {
    var st = A.state();
    if (!st.profile) st.profile = { name: '', dob: '', gender: '', iconName: '', done: false };
    return st.profile;
  }

  var draft = { name: '', dob: '', gender: '', iconName: '' };
  var step = 1, err = '', pinMsg = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function chip(val, label, cur) {
    return '<button class="ob-chip' + (cur === val ? ' on' : '') + '" onclick="App.obPick(\'' + val + '\')">' + label + '</button>';
  }

  function paint() {
    var el = document.getElementById('s-onboard');
    if (!el) return;
    var p = prof();
    var head = '<div class="hdr"><div><div class="sub">مرة واحدة · بياناتك تفضل على جهازك</div>' +
      '<h1>' + (step === 1 ? 'أهلًا بك' : 'اسم الأيقونة') + '</h1></div></div>';

    if (step === 1) {
      el.innerHTML = head +
        '<div class="card">' +
          '<label class="ob-lbl">اسمك</label>' +
          '<input class="ob-in" id="ob-name" type="text" value="' + esc(draft.name) + '" placeholder="اكتب اسمك" autocomplete="off" oninput="App.obType(\'name\', this.value)">' +
          '<label class="ob-lbl" style="margin-top:14px">تاريخ الميلاد</label>' +
          '<input class="ob-in" id="ob-dob" type="date" value="' + esc(draft.dob) + '" max="' + new Date().toISOString().slice(0, 10) + '" oninput="App.obType(\'dob\', this.value)">' +
          '<label class="ob-lbl" style="margin-top:14px">النوع</label>' +
          '<div class="ob-row">' + chip('male', 'ذكر', draft.gender) + chip('female', 'أنثى', draft.gender) + '</div>' +
          (err ? '<div class="ob-err">' + err + '</div>' : '') +
        '</div>' +
        '<button class="btn-teal" style="width:calc(100% - 36px);margin:14px 18px 0" onclick="App.obNext()">التالي</button>';
    } else {
      el.innerHTML = head +
        '<div class="card">' +
          '<label class="ob-lbl">الاسم اللي تحبه تحت الأيقونة الإضافية</label>' +
          '<input class="ob-in" id="ob-icon" type="text" value="' + esc(draft.iconName || draft.name) + '" placeholder="مثال: خالد" maxlength="24" oninput="App.obType(\'iconName\', this.value)">' +
          '<div class="hint">ده الاسم اللي هيتكتب تحت أيقونة إضافية بنفس شكل التطبيق على شاشتك. الأيقونة الأصلية بتفضل باسمها، والتحية جوّه التطبيق بتفضل باسمك الأساسي.</div>' +
          '<button class="btn-line" style="width:100%;margin-top:12px" onclick="App.obPin()">ثبّت الاسم على الشاشة</button>' +
          (pinMsg ? '<div class="hint" style="color:var(--teal);font-weight:600">' + pinMsg + '</div>' : '') +
          (err ? '<div class="ob-err">' + err + '</div>' : '') +
        '</div>' +
        '<button class="btn-teal" style="width:calc(100% - 36px);margin:14px 18px 0" onclick="App.obFinish()">تم</button>' +
        '<button class="btn-line" style="width:calc(100% - 36px);margin:10px 18px 0" onclick="App.obSkip()">تخطّى — مش عايز أيقونة إضافية</button>' +
        '<button class="btn-line" style="width:calc(100% - 36px);margin:10px 18px 0" onclick="App.obBack()">رجوع</button>';
    }
  }

  A.obType = function (k, v) { draft[k] = v; };
  A.obPick = function (g) { readInputs(); draft.gender = g; err = ''; paint(); };
  A.obBack = function () { readInputs(); step = 1; err = ''; paint(); };

  function readInputs() {
    var n = document.getElementById('ob-name'), d = document.getElementById('ob-dob');
    if (n) draft.name = n.value.trim();
    if (d) draft.dob = d.value;
  }

  A.obNext = function () {
    readInputs();
    if (draft.name.length < 2) { err = 'اكتب اسمك الأول.'; paint(); return; }
    if (!draft.dob) { err = 'اختار تاريخ الميلاد.'; paint(); return; }
    if (!draft.gender) { err = 'اختار ذكر أو أنثى.'; paint(); return; }
    err = '';
    if (!draft.iconName) draft.iconName = draft.name;
    step = 2;
    paint();
  };

  A.obPin = function () {
    var el = document.getElementById('ob-icon');
    var icon = ((el ? el.value : '') || '').trim() || draft.name;
    if (!icon) { err = 'اكتب الاسم الأول.'; paint(); return; }
    draft.iconName = icon;
    var N = window.Android || null;
    if (!N || !N.pinName) { pinMsg = 'التثبيت بيشتغل جوه التطبيق على الأندرويد.'; paint(); return; }
    var r = '';
    try { r = String(N.pinName(icon) || ''); } catch (e) { r = 'failed'; }
    pinMsg = r === 'asked' ? 'ظهرت نافذة النظام — وافق على الإضافة وهتلاقي الأيقونة على الشاشة.'
      : r === 'updated' ? 'الاسم اتحدّث على الأيقونة المثبتة.'
      : r === 'unsupported' ? 'اللانشر على الجهاز ده مش بيدعم تثبيت الأيقونات.'
      : r === 'old' ? 'الميزة دي محتاجة أندرويد ٨ أو أحدث.'
      : 'التثبيت ما تمّش — جرّب تاني.';
    paint();
  };

  A.obFinish = function () {
    var el = document.getElementById('ob-icon');
    var icon = (el ? el.value : '').trim() || draft.name;
    if (icon.length < 1) { err = 'اكتب الاسم اللي تحبه على الأيقونة.'; paint(); return; }
    var p = prof();
    p.name = draft.name;
    p.dob = draft.dob;
    p.gender = draft.gender;
    p.iconName = icon;
    p.done = true;
    A.save();
    var N = window.Android || null;
    if (N && N.pinName) { try { N.pinName(icon); } catch (e) {} }
    A.go('home');
  };

  /* skipping the second step finishes the first-run setup without pinning
     anything: the reader keeps the app with its original icon */
  A.obSkip = function () {
    readInputs();
    if (draft.name.length < 2) { step = 1; err = 'اكتب اسمك الأول.'; paint(); return; }
    var p = prof();
    p.name = draft.name;
    p.dob = draft.dob;
    p.gender = draft.gender;
    p.iconName = '';
    p.done = true;
    A.save();
    A.go('home');
  };

  A.screens.onboard = function () { paint(); };

  /* boot: a fresh install starts here, and a finished one never sees it again */
  A.onboardGate = function () {
    var p = prof();
    if (p.done) return false;
    draft = { name: p.name || '', dob: p.dob || '', gender: p.gender || '', iconName: p.iconName || '' };
    step = 1; err = '';
    A.go('onboard');
    return true;
  };

  /* everything personal is editable from the settings at any time: the name,
     the birth date, the kind and the name under the home-screen icon, and one
     save updates the greeting and the icon together */
  var pfGender = null;
  A.pfPick = function (g) {
    pfGender = g;
    var btns = document.querySelectorAll('[data-pf]');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].getAttribute('data-pf') === g);
  };
  /* the pin is available from the settings at any time, not only in the first
     run: it takes the name in the field and pins it right away */
  A.pinFromSettings = function () {
    var st = A.state();
    if (!st.profile) st.profile = { name: '', dob: '', gender: '', iconName: '', done: true };
    var el = document.getElementById('pf-icon');
    var icon = ((el ? el.value : '') || '').trim();
    var out = document.getElementById('pf-pin');
    if (!icon) {
      if (out) { out.textContent = 'اكتب الاسم اللي تحبه تحت الأيقونة الأول.'; out.style.display = 'block'; }
      return;
    }
    st.profile.iconName = icon;
    A.save();
    var N = window.Android || null, r = '';
    if (!N || !N.pinName) r = 'noweb';
    else { try { r = String(N.pinName(icon) || ''); } catch (e) { r = 'failed'; } }
    var msg = r === 'asked' ? 'ظهرت نافذة النظام — وافق على الإضافة وهتلاقي الأيقونة على الشاشة.'
      : r === 'updated' ? 'الاسم اتحدّث على الأيقونة المثبتة.'
      : r === 'unsupported' ? 'اللانشر على الجهاز ده مش بيدعم تثبيت الأيقونات.'
      : r === 'old' ? 'الميزة دي محتاجة أندرويد ٨ أو أحدث.'
      : r === 'noweb' ? 'التثبيت بيشتغل جوه التطبيق على الأندرويد.'
      : 'التثبيت ما تمّش — جرّب تاني.';
    if (out) { out.textContent = msg; out.style.display = 'block'; }
  };

  A.saveProfile = function () {
    var st = A.state();
    if (!st.profile) st.profile = { name: '', dob: '', gender: '', iconName: '', done: true };
    var nm = ((document.getElementById('pf-name') || {}).value || '').trim();
    var dob = ((document.getElementById('pf-dob') || {}).value || '').trim();
    var icon = ((document.getElementById('pf-icon') || {}).value || '').trim();
    var g = pfGender || st.profile.gender || '';
    if (nm.length < 2) { A.toast('اكتب اسمك الأول'); return; }
    if (!icon) { icon = nm; }
    st.profile.name = nm;
    st.profile.dob = dob;
    st.profile.gender = g;
    st.profile.iconName = icon;
    st.profile.done = true;
    A.save();
    var N = window.Android || null;
    var r = '';
    if (N && N.pinName) { try { r = String(N.pinName(icon) || ''); } catch (e) { r = 'failed'; } }
    A.render();
    A.toast(r === 'asked' ? 'اتحفظ — وافق على نافذة التثبيت اللي ظهرت'
      : r === 'updated' ? 'اتحفظ والاسم اتحدّث على الأيقونة'
      : r === 'unsupported' || r === 'old' ? 'اتحفظ — اللانشر مش بيدعم تثبيت الأيقونات هنا'
      : 'اتحفظ');
  };
})();