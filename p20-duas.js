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
