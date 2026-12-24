#!/usr/bin/env python3
"""اختبار تفاعل مقاس لكل عناصر الاختيار في الموقع.

المشكلة اللي اتقاست (بلاغ خالد): بتغيّر خيار حجم خط المصحف، الإعداد بيتنفّذ
بس الزرار مش بيتعلّم عليه. الاختبار بيقيس تلات حاجات مع كل ضغطة:

  ١) التعليم فورًا: بعد الضغط مباشرة (نفس التِك، قبل أي إعادة رسم) العنصر
     المختار لازم يكون عليه .on.
  ٢) التعليم يثبت: بعد إعادة الرسم الزرار لازم يفضل متعلّم — يعني التعليم
     جاي من الحالة، مش كلاس قديم على عنصر اتمسح.
  ٣) الحالة اتغيرت: إعدادات التطبيق قبل/بعد الضغط لازم تختلف (للأزرار اللي
     بتغيّر إعداد فعلًا).

وكمان: الأرقام الظاهرة كلها عربي-هندي، وعدّاد المراجعة بيتغيّر كل ثانية.

بيشتغل على أي نسخة من الموقع بمعامل --base، فبيتشغّل على نسخة «قبل الإصلاح»
وعلى نسخة «بعد الإصلاح» بنفس الكود ويطلع نفس الأرقام للمقارنة.

    python3 tests/interact.py --base http://localhost:8099 --json-out /tmp/r.json
"""
import argparse
import json
import sys

from playwright.sync_api import sync_playwright

SCREENS = ['home', 'mushaf', 'adhkar', 'more', 'tasks', 'goals', 'habits', 'notes',
           'journal', 'expenses', 'library', 'board', 'quran', 'prayer', 'duas',
           'seerah', 'stats', 'asma', 'settings', 'tasbih', 'fast', 'salah',
           'qibla', 'recitation', 'downloads', 'search', 'calendar']

SHEETS = [
    ("mushaf-settings", "App.mushafSettings()"),
    ("mushaf-tab-sor", "App.mushafTab('sor')"),
    ("mushaf-tab-juz", "App.mushafTab('juz')"),
    ("mushaf-tab-audio", "App.mushafTab('audio')"),
    ("mushaf-tab-dl", "App.mushafTab('dl')"),
    ("mushaf-tab-khatma", "App.mushafTab('khatma')"),
]

# أفعال بتنقّل أو بتفتح نوافذ المتصفح أو بتشغّل صوت: مش إعدادات
SKIP_CLICK = ('go', 'mushafTab', 'mTapTab', 'closeSheet', 'openPage', 'openSheet',
              'askNotif', 'testAdhan', 'testReminder', 'stopAdhan', 'shareCard',
              'dlStart', 'dlWebOne', 'dlDel', 'dlPlay', 'jumpPage', 'deleteAll',
              'restore', 'logout', 'signOut', 'mic', 'record', 'msbAdd', 'setLang')

INV = r"""() => {
  const groups = [...document.querySelectorAll('.seg')];
  const out = [], seen = new Set(), occ = {};
  const vis = el => !!(el.offsetParent || getComputedStyle(el).position === 'fixed');
  const push = (el, kind) => {
    if (!el || seen.has(el) || !vis(el)) return;
    const act = el.getAttribute('data-act') || '';
    if (!act) return;
    seen.add(el);
    const seg = el.parentElement && el.parentElement.classList.contains('seg') ? el.parentElement : null;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
    const key = kind + '|' + act + '|' + txt;
    occ[key] = (occ[key] || 0) + 1;
    out.push({kind, key, occ: occ[key], txt, act,
              group: seg ? groups.indexOf(seg) : -1,
              idx: seg ? [...seg.children].indexOf(el) : -1,
              on: el.classList.contains('on')});
  };
  document.querySelectorAll('.seg > *').forEach(el => push(el, 'seg'));
  document.querySelectorAll('.switch[data-act]').forEach(el => push(el, 'switch'));
  document.querySelectorAll('.chip[data-act],.opt[data-act],.tfchip[data-act],.tsb[data-act]')
    .forEach(el => push(el, 'chip'));
  const sels = [...document.querySelectorAll('select')].map((s, i) => ({
    i, val: s.value, opts: s.options.length,
    label: (s.closest('.srow') || s.parentElement || s).textContent.replace(/\s+/g, ' ').trim().slice(0, 34),
    visible: vis(s)
  })).filter(x => x.visible && x.opts > 1);
  return {controls: out, selects: sels};
}"""

MARK = r"""(cs) => {
  const groups = [...document.querySelectorAll('.seg')];
  const all = [...document.querySelectorAll('.switch[data-act],.chip[data-act],.opt[data-act],.tfchip[data-act],.tsb[data-act]')];
  for (const c of cs) {
    let el = null;
    if (c.group >= 0) { const g = groups[c.group]; el = g && g.children[c.idx]; }
    else {
      const norm = e => (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
      const cands = all.filter(e => (e.getAttribute('data-act') || '') === c.act && norm(e) === c.txt);
      el = cands[c.occ - 1] || null;
    }
    if (el) el.setAttribute('data-t', c.key + '#' + c.occ);
  }
}"""

DIG = r"""() => {
  const bad = []; const re = /[0-9]/;
  const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while (n = it.nextNode()) {
    const t = n.nodeValue || '';
    if (!re.test(t)) continue;
    const p = n.parentElement; if (!p) continue;
    const cs = getComputedStyle(p);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (!p.offsetParent && cs.position !== 'fixed') continue;
    bad.push({txt: t.trim().slice(0, 50), cls: (p.className || '').toString().slice(0, 30)});
  }
  return bad;
}"""


def enter(pg, name, js):
    pg.evaluate("() => { try { App.closeSheet(); } catch (e) {} }")
    pg.wait_for_timeout(60)
    if js:
        ok = pg.evaluate("(j) => { try { eval(j); return true; } catch (e) { return false; } }", js)
    else:
        ok = pg.evaluate("(n) => { try { App.go(n); return true; } catch (e) { return false; } }", name)
    pg.wait_for_timeout(420)
    return ok


def run(base, out_path):
    res = {'base': base, 'controls': [], 'selects': [], 'digit_hits': [],
           'countdown': None, 'totals': {}}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = ctx.new_page()
        pg.on('dialog', lambda d: d.dismiss())
        pg.goto(base + '/?t=interact', wait_until='load')
        pg.wait_for_timeout(2200)
        for _ in range(8):
            if pg.evaluate("() => App._.current() !== 'onboard'"):
                break
            pg.evaluate("""() => { const bs = [...document.querySelectorAll('#s-onboard button')];
                                   if (bs.length) bs[bs.length - 1].click(); }""")
            pg.wait_for_timeout(600)

        # ---- صفحة نضيفة للأرقام والعدّاد: من غير أي تغيير حالة من الجولة ----
        pg2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page()
        pg2.on('dialog', lambda d: d.dismiss())
        pg2.goto(base + '/?t=digits', wait_until='load')
        pg2.wait_for_timeout(2200)
        for _ in range(8):
            if pg2.evaluate("() => App._.current() !== 'onboard'"):
                break
            pg2.evaluate("""() => { const bs = [...document.querySelectorAll('#s-onboard button')];
                                   if (bs.length) bs[bs.length - 1].click(); }""")
            pg2.wait_for_timeout(600)

        for sc in SCREENS:
            enter(pg2, sc, None)
            for h in pg2.evaluate(DIG):
                if 't=digits' in h['txt']:
                    continue
                res['digit_hits'].append({'screen': sc, **h})

        # عدّاد المراجعة: لازم يتغيّر كل ثانية
        enter(pg2, 'mushaf', None)
        pg2.evaluate("""() => {
            const b = document.querySelector('[data-act="mshReviewStart"]');
            if (b) { b.click(); return true; }
            try { App.mshReviewStart(2); return true; } catch (e) { return false; }
        }""")
        pg2.wait_for_timeout(400)
        samples = []
        for _ in range(3):
            samples.append(pg2.evaluate("""() => {
                for (const id of ['#rvBig', '#rvLeft', '#mshPill', '#rvWirdBig']) {
                    const e = document.querySelector(id);
                    if (e) return e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 24);
                }
                return null;
            }"""))
            pg2.wait_for_timeout(1150)
        have = [x for x in samples if x]
        res['countdown'] = {
            'samples': samples,
            'counting': len(have) >= 2 and len(set(have)) == len(have),
            'arabic_digits': all(not any('0' <= ch <= '9' for ch in x) for x in have) if have else False,
        }
        pg2.close()

        contexts = [(s, None) for s in SCREENS] + list(SHEETS)
        for name, js in contexts:
            if not enter(pg, name, js):
                continue
            done = set()
            guard = 0
            while guard < 40:
                guard += 1
                inv = pg.evaluate(INV)
                todo = [c for c in inv['controls'] if (c['key'], c['occ']) not in done]
                if not todo:
                    break
                c = todo[0]
                done.add((c['key'], c['occ']))
                if c['on'] and c['kind'] != 'switch':
                    res['controls'].append({'ctx': name, 'kind': c['kind'], 'act': c['act'],
                                            'txt': c['txt'], 'already_on': True, 'ok': True})
                    continue
                if any(c['act'] == s or c['act'].startswith(s) for s in SKIP_CLICK):
                    res['controls'].append({'ctx': name, 'kind': c['kind'], 'act': c['act'],
                                            'txt': c['txt'], 'skipped': True, 'ok': True})
                    continue
                pg.evaluate(MARK, [c])
                r = pg.evaluate("""(c) => {
                    const el = document.querySelector('[data-t="' + c.key + '#' + c.occ + '"]');
                    if (!el) return {gone: true};
                    const st0 = JSON.stringify(App._.state());
                    const wasOn = el.classList.contains('on');
                    el.click();
                    return {wasOn, onNow: el.classList.contains('on'), st0};
                }""", c)
                if r.get('gone'):
                    continue
                pg.wait_for_timeout(520)
                after = pg.evaluate("""(c) => {
                    const st1 = JSON.stringify(App._.state());
                    const inv2 = (%s)();
                    const m = inv2.controls.find(x => x.key === c.key && x.occ === c.occ);
                    let siblings = null;
                    if (c.group >= 0) siblings = inv2.controls.filter(x => x.group === c.group && x.on).map(x => x.idx);
                    return {st1, found: !!m, marked: m ? m.on : null, siblings};
                }""" % INV, c)

                is_setting = bool(c['act'][:3] == 'set' or c['act'][:6] == 'toggle' or c['act'][:2] == 'sw')
                expect_on = (not r['wasOn']) if c['kind'] == 'switch' else True
                instant_ok = r['onNow'] == expect_on
                if not r['wasOn']:
                    instant_ok = r['onNow'] is True
                sticky_ok = after['found'] and after['marked'] == r['onNow']
                if not r['wasOn']:
                    sticky_ok = sticky_ok and after['marked'] is True
                gone_ok = (not after['found']) and (r['st0'] != after['st1'])
                if gone_ok:
                    sticky_ok = True
                excl_ok = True
                if c['group'] >= 0 and r['onNow']:
                    excl_ok = after['siblings'] == [c['idx']]
                state_changed = r['st0'] != after['st1']
                state_ok = state_changed or (not is_setting) or (c['kind'] == 'seg' and r['wasOn'])
                ok = instant_ok and sticky_ok and excl_ok and state_ok
                res['controls'].append({
                    'ctx': name, 'kind': c['kind'], 'act': c['act'], 'txt': c['txt'],
                    'was_on': r['wasOn'], 'on_now': r['onNow'], 'found_after': after['found'],
                    'marked_after': after['marked'], 'instant_ok': instant_ok,
                    'sticky_ok': sticky_ok, 'exclusive_ok': excl_ok,
                    'state_changed': state_changed, 'state_checked': is_setting,
                    'skipped': False, 'ok': ok})
                if not ok:
                    print('  FAIL %-15s %-6s %-20s %-22s instant=%s sticky=%s excl=%s state=%s(%s)'
                          % (name, c['kind'], c['act'][:20], c['txt'][:22],
                             instant_ok, sticky_ok, excl_ok, state_changed, is_setting))

            # القوائم المنسدلة
            sels = pg.evaluate(INV)['selects']
            for s in sels:
                r = pg.evaluate("""(i) => {
                    const sels = [...document.querySelectorAll('select')]
                      .filter(x => x.offsetParent || getComputedStyle(x).position === 'fixed');
                    const el = sels[i]; if (!el) return {gone: true};
                    const st0 = JSON.stringify(App._.state());
                    const other = [...el.options].map(o => o.value).find(v => v !== el.value);
                    if (other === undefined) return {gone: true};
                    el.value = other;
                    el.dispatchEvent(new Event('change', {bubbles: true}));
                    return {st0};
                }""", s['i'])
                if r.get('gone'):
                    continue
                pg.wait_for_timeout(300)
                st1 = pg.evaluate("() => JSON.stringify(App._.state())")
                ok = r['st0'] != st1
                res['selects'].append({'ctx': name, 'label': s['label'], 'ok': ok})
                if not ok:
                    print('  FAIL select %-15s %s' % (name, s['label'][:40]))

        b.close()

    ctl = res['controls']
    res['totals'] = {
        'controls': len(ctl),
        'controls_ok': sum(1 for c in ctl if c['ok']),
        'instant_fail': sum(1 for c in ctl if not c.get('instant_ok', True)),
        'sticky_fail': sum(1 for c in ctl if not c.get('sticky_ok', True)),
        'exclusive_fail': sum(1 for c in ctl if not c.get('exclusive_ok', True)),
        'state_fail': sum(1 for c in ctl if c.get('state_checked') and not c.get('state_changed')),
        'selects': len(res['selects']),
        'selects_ok': sum(1 for c in res['selects'] if c['ok']),
        'digit_hits': len(res['digit_hits']),
    }
    if out_path:
        with open(out_path, 'w', encoding='utf-8') as f:
            json.dump(res, f, ensure_ascii=False, indent=1)
    return res


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:8099')
    ap.add_argument('--json-out', default='')
    a = ap.parse_args()
    res = run(a.base, a.json_out)
    t = res['totals']
    print('\n== %s' % a.base)
    print('عناصر اختيار: %d — نجحت: %d' % (t['controls'], t['controls_ok']))
    print('تعليم فوري فشل: %d | ما ثبتش بعد الرسم: %d | مش حصري: %d | الحالة ما اتغيرتش: %d'
          % (t['instant_fail'], t['sticky_fail'], t['exclusive_fail'], t['state_fail']))
    print('قوائم منسدلة: %d — نجحت: %d' % (t['selects'], t['selects_ok']))
    print('أرقام لاتينية ظاهرة: %d' % t['digit_hits'])
    for h in res['digit_hits'][:8]:
        print('   %-12s %r %s' % (h['screen'], h['txt'], h['cls']))
    cd = res['countdown']
    print('عدّاد المراجعة: %s | بيتغيّر: %s | أرقام عربية: %s'
          % (cd['samples'], cd['counting'], cd['arabic_digits']))
    ok = (t['controls'] == t['controls_ok'] and t['selects'] == t['selects_ok']
          and t['digit_hits'] == 0 and cd['counting'] and cd['arabic_digits'])
    sys.exit(0 if ok else 1)
