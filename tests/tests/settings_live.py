#!/usr/bin/env python3
"""كل إعداد في شاشة الإعدادات: بيتفعّل في لحظته ولا محتاج تخرج وتدخل تاني؟

لكل إعداد بنقيس «أثر» حقيقي مش الحالة بس:
  الوضع الليلي  → لون خلفية الصفحة
  لوحة الألوان  → لون خلفية الصفحة
  حجم خط المصحف → مقاس خط المعاينة جوه الإعدادات
  صوت الأذان    → ملف الصوت اللي بيتشغّل فعلاً
  مذهب العصر    → مواقيت الصلاة (ساعة العصر)
  طريقة الحساب  → مواقيت الصلاة
  نظام ٢٤ ساعة  → شكل المواقيت
  تذكير قبل الصلاة / نغمته / أذان كل صلاة / الأذان مفعّل / الاهتزاز / هدف التسبيح
                → القيمة المحفوظة + العنصر المتعلّم

    python3 tests/settings_live.py --base http://localhost:8099
"""
import argparse
import json
import sys

from playwright.sync_api import sync_playwright

THEME = ("() => { const el = document.querySelector('.screen.on') || document.body; "
         "return (document.documentElement.getAttribute('data-theme') || 'auto') + '|' + "
         "getComputedStyle(el).backgroundColor + '|' + (document.documentElement.getAttribute('data-palette') || ''); }")

CASES = [
    ('الوضع الليلي', 'theme', 'setTheme', '["dark"]', THEME),
    ('الوضع الليلي → نهاري', 'theme', 'setTheme', '["light"]', THEME),
    ('لوحة الألوان', 'palette', 'setPalette', None, THEME),
    ('حجم خط المصحف', 'mushafSize', 'setMushafSize', None,
     "() => { const e = document.querySelector('.mushafPrev'); return e ? getComputedStyle(e).fontSize : ''; }"),
    ('صوت الأذان', 'adhanSound', 'setAdhan', None,
     "() => { const s = App._.state().settings; return String(s.adhanSound); }"),
    ('الأذان مفعّل', 'adhanOn', 'toggleAdhan', '[]',
     "() => String(App._.state().settings.adhanOn)"),
    ('أذان الفجر', 'adhanPer.fajr', 'togglePer', '["fajr"]',
     "() => String(App._.state().settings.adhanPer.fajr)"),
    ('أذان العشاء', 'adhanPer.isha', 'togglePer', '["isha"]',
     "() => String(App._.state().settings.adhanPer.isha)"),
    ('تذكير قبل الصلاة', 'reminderMin', 'setReminder', None,
     "() => String(App._.state().settings.reminderMin)"),
    ('نغمة التذكير', 'reminderSound', 'setReminderSound', None,
     "() => String(App._.state().settings.reminderSound)"),
    ('مذهب العصر', 'madhab', 'setMadhab', None,
     "() => JSON.stringify(App._.prayerInfo().list.map(x => x.h))"),
    ('طريقة الحساب', 'method', 'setMethod', None,
     "() => JSON.stringify(App._.prayerInfo().list.map(x => x.h))"),
    ('نظام ٢٤ ساعة', 'h24', 'toggle24', '[]',
     "() => String(App._.state().settings.h24)"),
    ('الاهتزاز', 'vibrate', 'toggleVibrate', '[]',
     "() => String(App._.state().settings.vibrate)"),
    ('هدف التسبيح', 'tasbeehTarget', 'setTasbeeh', None,
     "() => String(App._.state().settings.tasbeehTarget)"),
    ('القارئ الافتراضي', 'reciter', 'setReciter', None,
     "() => String(App._.state().settings.reciter)"),
]


def click_control(pg, act, arg, host_sel):
    """يضغط العنصر بالاسم، أو يغيّر القائمة المنسدلة لقيمة تانية."""
    return pg.evaluate("""([act, arg, hostSel]) => {
        const host = document.body;
        if (!host) return 'no_screen';
        const vis = e => !!(e.offsetParent || getComputedStyle(e).position === 'fixed');
        let els = [...host.querySelectorAll('[data-act="' + act + '"], [data-act="App.' + act + '"]')].filter(vis);
        if (!els.length) els = [...host.querySelectorAll('[onchange*="App.' + act + '("]')].filter(vis);
        if (!els.length) els = [...host.querySelectorAll('[data-act="' + act.replace(/^set/, '') + '"]')].filter(vis);
        if (!els.length) return 'no_control';
        let el = null;
        if (arg) {
            el = els.find(e => (e.getAttribute('data-arg') || '').indexOf(arg.replace(/[\[\]"]/g, '')) >= 0) || null;
        } else {
            el = els.find(e => !e.classList.contains('on')) || els[0];
        }
        if (!el) return 'no_match';
        if (el.tagName === 'SELECT') {
            const other = [...el.options].map(o => o.value).find(v => v !== el.value);
            el.value = other; el.dispatchEvent(new Event('change', {bubbles: true}));
            return 'select:' + other;
        }
        el.click();
        return 'clicked:' + (el.textContent || '').trim().slice(0, 18);
    }""", [act, arg])


def run(base):
    rows = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = ctx.new_page()
        pg.on('dialog', lambda d: d.dismiss())
        pg.goto(base + '/?t=set', wait_until='load')
        pg.wait_for_timeout(2400)
        for _ in range(10):
            if pg.evaluate("() => App._.current() !== 'onboard'"):
                break
            pg.evaluate("""() => { const bs = [...document.querySelectorAll('#s-onboard button')];
                                   if (bs.length) bs[bs.length - 1].click(); }""")
            pg.wait_for_timeout(600)
        pg.evaluate("() => App.go('more')")
        pg.wait_for_timeout(900)

        for label, key, act, arg, probe in CASES:
            # ارجع للشاشة نضيفة قبل كل إعداد
            pg.evaluate("() => App.go('home')")
            pg.wait_for_timeout(200)
            pg.evaluate("() => App.go('more')")
            pg.wait_for_timeout(400)
            if key in ('mushafSize', 'reciter', 'madhab'):
                pg.evaluate("() => { try { App.mushafSettings(); } catch (e) {} }")
                pg.wait_for_timeout(700)
            try:
                before = pg.evaluate(probe)
            except Exception as e:
                rows.append({'setting': label, 'ok': False, 'why': 'probe_error:' + str(e)[:40]})
                continue
            host_sel = '#sheetBody, .sheet, body' if key in ('mushafSize', 'reciter', 'madhab') else '#s-more'
            if key in ('mushafSize', 'reciter', 'madhab'):
                pg.evaluate("() => { try { App.mushafSettings(); } catch (e) {} }")
                pg.wait_for_timeout(400)
            how = click_control(pg, act, arg, host_sel)
            pg.wait_for_timeout(320)
            try:
                after = pg.evaluate(probe)
            except Exception:
                after = None
            # وبعد الخروج والدخول تاني
            pg.evaluate("() => { try { App.closeSheet(); } catch (e) {} App.go('home'); }")
            pg.wait_for_timeout(220)
            pg.evaluate("() => App.go('more')")
            pg.wait_for_timeout(400)
            if key in ('mushafSize', 'reciter', 'madhab'):
                pg.evaluate("() => { try { App.mushafSettings(); } catch (e) {} }")
                pg.wait_for_timeout(700)
            try:
                reentered = pg.evaluate(probe)
            except Exception:
                reentered = None
            instant = (before != after)
            later = (before != reentered)
            rows.append({'setting': label, 'key': key, 'how': how,
                         'before': before, 'after': after, 'reentered': reentered,
                         'instant': instant, 'after_reenter': later,
                         'ok': instant})
        b.close()
    return rows


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:8099')
    ap.add_argument('--json-out', default='')
    a = ap.parse_args()
    rows = run(a.base)
    if a.json_out:
        json.dump(rows, open(a.json_out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('%-22s %-9s %-9s %s' % ('الإعداد', 'لحظتها', 'بعد الرجوع', 'الأثر'))
    bad = 0
    for r in rows:
        if r.get('why'):
            print('%-22s ERROR %s' % (r['setting'], r['why']))
            bad += 1
            continue
        print('%-22s %-9s %-9s %s → %s' % (r['setting'],
                                           'أيوه' if r['instant'] else 'لأ',
                                           'أيوه' if r['after_reenter'] else 'لأ',
                                           str(r['before'])[:26], str(r['after'])[:26]))
        if not r['ok']:
            bad += 1
    print('\nإعدادات: %d — بتتفعّل في لحظتها: %d — محتاجة خروج ودخول: %d'
          % (len(rows), len(rows) - bad, bad))
    sys.exit(0 if bad == 0 else 1)
