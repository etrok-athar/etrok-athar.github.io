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
