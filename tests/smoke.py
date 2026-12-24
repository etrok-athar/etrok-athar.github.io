# -*- coding: utf-8 -*-
"""اختبار عدم الانحدار للموقع.
التشغيل: python3 -m http.server 8099  ثم  python3 tests/smoke.py
بيغطي: فتح كل شاشة والرجوع، تغيير اللغة والاتجاه، إضافة سجل ومسحه،
والحفظ بيعيش بعد إعادة التحميل."""
import os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://localhost:8099/index.html')
SCREENS = ['home', 'mushaf', 'adhkar', 'more', 'tasks', 'goals', 'habits', 'notes',
           'journal', 'expenses', 'library', 'board', 'quran', 'prayer', 'duas',
           'seerah', 'stats', 'asma']
LANGS = ['ar', 'en', 'tr', 'it', 'es']
fails = []


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + ((' — ' + extra) if extra else ''))
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(BASE + '?smoke=1')
    pg.wait_for_timeout(2500)
    pg.evaluate("""()=>{const st=App.state();st.profile=Object.assign({},st.profile,{name:'خالد يسري',done:true});App._.save();}""")

    for s in SCREENS:
        before = len(errors)
        pg.evaluate("(x)=>{try{App.go(x)}catch(e){}}", s)
        pg.wait_for_timeout(500)
        visible = pg.evaluate("""(x)=>{const el=document.getElementById('s-'+x);
            return !!(el&&el.classList.contains('on')&&el.innerText.trim().length>0)}""", s)
        ok('screen ' + s, visible and len(errors) == before, ' | '.join(errors[before:]))

    for lg in LANGS:
        before = len(errors)
        pg.evaluate("(l)=>App.setLang(l)", lg)
        pg.wait_for_timeout(600)
        d = pg.evaluate("()=>document.documentElement.getAttribute('dir')")
        ok('lang %s (dir=%s)' % (lg, d), len(errors) == before, ' | '.join(errors[before:]))
    pg.evaluate("()=>App.setLang('ar')")

    crud = pg.evaluate("""()=>{const st=App.state();const n={id:'smoke-'+Date.now(),t:'اختبار',body:'نص',date:'اليوم'};
        st.notes=st.notes||[];st.notes.push(n);App._.save();
        const saved=JSON.parse(localStorage.getItem('ky_v1')||'{}');
        const found=(saved.notes||[]).some(x=>x.id===n.id);
        const st2=App.state();st2.notes=(saved.notes||[]).filter(x=>x.id!==n.id);App._.save();
        const after=JSON.parse(localStorage.getItem('ky_v1')||'{}');
        return {found:found, removed:!(after.notes||[]).some(x=>x.id===n.id)}}""")
    ok('add record', crud['found'])
    ok('delete record', crud['removed'])

    pg.reload()
    pg.wait_for_timeout(2200)
    ok('state persists after reload',
       pg.evaluate("()=>!!(App.state().profile&&App.state().profile.name)"))
    ok('no JS errors', len(errors) == 0, ' | '.join(errors[:3]))
    b.close()

print('\nALL PASSED' if not fails else '\nFAILED: ' + ', '.join(fails))
raise SystemExit(1 if fails else 0)
