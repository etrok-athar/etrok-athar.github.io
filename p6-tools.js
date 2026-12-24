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
      '<div class="row2">' + (newKind === 'med' ? ['دواء الضغط', 'فيتامين د'] : ['قرآن', 'رياضة', 'المية', 'قراءة', 'الإنجليزية', 'صدقة']).map(function (x) {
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

  /* ================= الإنجليزي اليومي ================= */
  var WORDS = [
    ['improve', 'يحسّن', 'I want to improve my English.', 'أريد تحسين لغتي الإنجليزية.'],
    ['achieve', 'يحقّق', 'You can achieve anything with patience.', 'يمكنك تحقيق ما تريد بالصبر.'],
    ['patience', 'صبر', 'Patience is the key to success.', 'الصبر مفتاح النجاح.'],
    ['effort', 'جهد', 'Every effort counts.', 'لكل جهد قيمة.'],
    ['habit', 'عادة', 'Reading is a good habit.', 'القراءة عادة طيبة.'],
    ['goal', 'هدف', 'My goal is to speak fluently.', 'هدفي أن أتحدّث بطلاقة.'],
    ['practice', 'تمرين / يتمرّن', 'Practice makes perfect.', 'يساعدك التدريب على الإتقان.'],
    ['confident', 'واثق', 'Speak slowly and be confident.', 'تحدث بهدوء وثقة.'],
    ['learn', 'يتعلّم', 'I learn five words every day.', 'أتعلّم خمس كلمات يوميًا.'],
    ['remember', 'يتذكّر', 'I remember new words quickly.', 'أتذكّر الكلمات الجديدة بسرعة.'],
    ['explain', 'يشرح', 'Can you explain this word?', 'يمكنك شرح هذه الكلمة؟'],
    ['choose', 'يختار', 'Choose one word and use it today.', 'اختر كلمة واستخدمها اليوم.'],
    ['decide', 'يقرّر', 'I decided to study every night.', 'قررت أن أدرس كل ليلة.'],
    ['prepare', 'يجهّز', 'Prepare your script before recording.', 'أعِدّ النص قبل التسجيل.'],
    ['record', 'يسجّل', 'I record videos in the morning.', 'أسجّل المقاطع صباحًا.'],
    ['edit', 'يحرّر / تحرير', 'It takes an hour to edit a video.', 'يستغرق تحرير الفيديو ساعة.'],
    ['audience', 'جمهور', 'My audience likes short videos.', 'يحب جمهوري المقاطع القصيرة.'],
    ['grow', 'يكبر / ينمو', 'The channel is growing fast.', 'تنمو القناة بسرعة.'],
    ['share', 'يشارك', 'Share the video with your friends.', 'شارك الفيديو مع أصدقائك.'],
    ['honest', 'صادق', 'Be honest in your content.', 'كن صادقًا في محتواك.'],
    ['useful', 'مفيد', 'This lesson is very useful.', 'هذا الدرس مفيد جدًا.'],
    ['difficult', 'صعب', 'English is not difficult if you practice.', 'الإنجليزية ليست صعبة إذا تمرّنت.'],
    ['easy', 'سهل', 'This exercise is easy.', 'هذا التمرين سهل.'],
    ['answer', 'إجابة / يجيب', 'Answer the question in English.', 'أجب عن السؤال بالإنجليزية.'],
    ['question', 'سؤال', 'Ask me any question.', 'اسألني أي سؤال.'],
    ['money', 'مال', 'Time is more important than money.', 'الوقت أهم من المال.'],
    ['health', 'صحة', 'Health comes first.', 'الصحة أولًا.'],
    ['family', 'أسرة', 'I spend time with my family.', 'أقضي وقتًا مع أسرتي.'],
    ['future', 'مستقبل', 'Think about your future.', 'فكر في مستقبلك.'],
    ['because', 'لأن', 'I study because I love English.', 'أدرس لأنني أحب الإنجليزية.'],
    ['although', 'بالرغم من', 'Although it is hard, I keep going.', 'أواصل رغم صعوبته.'],
    ['between', 'بين', 'Between you and me.', 'بينك وبيني.'],
    ['enough', 'كافٍ', 'That is enough for today.', 'هذا يكفي لليوم.'],
    ['already', 'بالفعل', 'I already finished the video.', 'لقد أتممت الفيديو بالفعل.'],
    ['probably', 'على الأغلب', 'I will probably post tonight.', 'سأنشر الليلة على الأرجح.'],
    ['instead', 'بدل', 'Use this word instead.', 'استخدم هذه الكلمة بدلًا من.'],
    ['advice', 'نصيحة', 'My advice is to start small.', 'أنصحك بأن تبدأ بخطوة صغيرة.'],
    ['success', 'نجاح', 'Success needs time.', 'النجاح يستغرق وقتًا.']
  ];

  function dayIndex() {
    var d = new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000) % WORDS.length;
  }
  function engState() {
    var s = S();
    if (!s.english || typeof s.english !== 'object') s.english = {};
    if (!s.english.known) s.english.known = {};
    if (!s.english.score) s.english.score = 0;
    return s.english;
  }

  App.screens.english = function () {
    var s = S(), i = dayIndex(), w = WORDS[i];
    var e = engState();
    var answered = e.day === A.today();
    /* stable option order for the day */
    var picks = [i, (i + 7) % WORDS.length, (i + 13) % WORDS.length, (i + 21) % WORDS.length];
    var rot = i % 4;
    picks = picks.slice(rot).concat(picks.slice(0, rot));

    var opts = picks.map(function (k, n) {
      return '<button class="opt wide" data-act="englishAnswer" data-arg="' + App._.esc(JSON.stringify([k,i])) + '">' + WORDS[k][1] + '</button>';
    }).join('');

    /* review: previous 6 days */
    var rev = '';
    for (var back = 1; back <= 6; back++) {
      var idx = (i - back + WORDS.length * 2) % WORDS.length;
      var known = !!e.known[idx];
      rev += '<div class="srow"><span style="display:flex;align-items:center;gap:9px">' +
        '<button class="cb small' + (known ? ' on' : '') + '" data-act="engKnown" data-arg="' + App._.esc(JSON.stringify([idx])) + '">' + A.IC.check + '</button>' +
        '<span style="direction:ltr;font-weight:800;font-size:14px">' + WORDS[idx][0] + '</span>' +
        '<span class="muted" style="font-size:12.5px">' + WORDS[idx][1] + '</span></span>' +
        '<button class="btn-line mini" data-act="engSpeak" data-arg="[&quot;' + WORDS[idx][0] + '&quot;]">اسمع</button></div>';
    }
    var knownCount = Object.keys(e.known).filter(function (k) { return e.known[k]; }).length;

    document.getElementById('s-english').innerHTML =
      '<div class="hdr"><div><div class="sub">كلمة كل يوم · ' + A.dateLabel() + '</div><h1 class="sm">الإنجليزية</h1></div>' +
      '<div class="round-btn">' + A.IC.book + '</div></div>' +
      '<div class="card" style="text-align:center;padding:22px 16px">' +
        '<div class="muted" style="font-size:12.5px">كلمة اليوم</div>' +
        '<div style="font-size:34px;font-weight:800;letter-spacing:-.5px;margin:4px 0 2px;direction:ltr">' + w[0] + '</div>' +
        '<div style="font-size:17px;font-weight:700;color:var(--teal)">' + w[1] + '</div>' +
        '<div style="font-size:14px;margin-top:14px;direction:ltr;color:var(--ink2)">' + w[2] + '</div>' +
        '<div class="muted" style="font-size:13px;margin-top:6px">' + w[3] + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
          '<button class="btn-line" style="flex:1" data-act="engSpeak" data-arg="[&quot;' + w[0] + '&quot;]">اسمع النطق</button>' +
          '<button class="btn-teal" style="flex:1" data-act="engKnown" data-arg="' + App._.esc(JSON.stringify([i])) + '">حفظتها ✓</button>' +
        '</div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>جرّب نفسك</h3><span class="muted" style="font-size:12px">معنى «' + w[0] + '» ما؟</span></div>' +
        opts +
        (answered ? '<div class="muted" style="font-size:13px;margin-top:10px">' + (e.ok ? 'إجابة صحيحة ✓' : 'الإجابة الصحيحة: ' + w[1]) + '</div>' : '') +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>مراجعة الكلمات</h3>' +
        '<span class="pill p-low">' + A.arNum(knownCount) + ' كلمة محفوظة</span></div>' +
        rev +
        '<div class="hint">' + A.t("علّم الكلمات التي حفظتها لتتتبّع تقدّمك في القائمة.") + '</div></div>' +
      '<div class="card"><div class="srow"><span>' + A.t("نقاطك في الاختبارات") + '</span><b style="color:var(--teal)">' + A.arNum(e.score) + '</b></div>' +
        '<div class="srow"><span>' + A.t("كلمة الغد") + '</span><b style="direction:ltr;font-size:14px">' + WORDS[(i + 1) % WORDS.length][0] + '</b></div></div>' +
      '<div style="height:14px"></div>';
  };

  App.englishAnswer = function (k, i) {
    var e = engState();
    var correct = (k === i);
    e.day = A.today();
    e.ok = correct;
    if (correct) e.score = (e.score || 0) + 1;
    A.save(); A.render();
    A.toast(correct ? 'إجابة صحيحة، تابع' : 'غير صحيحة — انظر إلى الإجابة أدناه');
  };

  App.engKnown = function (idx) {
    var e = engState();
    e.known[idx] = !e.known[idx];
    A.save(); A.render();
    if (e.known[idx]) A.toast('تم تسجيل الكلمة ضمن الكلمات المحفوظة');
  };

  App.engSpeak = function (word) {
    if (window.speechSynthesis) {
      try {
        var u = new SpeechSynthesisUtterance(word);
        u.lang = 'en-US';
        u.rate = 0.9;
        speechSynthesis.speak(u);
        return;
      } catch (err) {}
    }
    A.toast('يتطلب النطق تفعيل خدمة الصوت في النظام');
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
