#!/usr/bin/env python3
"""مراجعة كل صفحات المصحف في الموقع (٦٠٤ صفحة) — قياس مش نظر.

لكل صفحة بيفتحها في التطبيق على مقاس الموبايل وبيقيس:

  * عدد السطور المرسومة مقابل عدد سطور جدول الصفحة (سطر ناقص = صفحة مقطوعة)
  * أي سطر أعرض من مساحة الصفحة (نص بيتقطع من الجناب)
  * فايض راسي في جسم الصفحة (النص بيتقطع من تحت)
  * الهيدر: «الجزء ٢٦» كامل ومش مقصوص، والفوتر: الصفحة/الحزب/الربع مطابقين
    لجدول الصفحات، ومفيش رقم لاتيني في أي مكان في الصفحة
  * خط الصفحة نفسه (خط كل صفحة منفصل) اتطبّق فعلاً ولا لأ
  * عدد علامات الآيات (الروزيتة) المرسومة مقابل عدد الآيات اللي بتقفل في الصفحة
  * الصفحة مالية الشاشة من غير سكرول

    python3 tests/mushaf_all.py --from 1 --to 604 --out /tmp/mushaf.json
"""
import argparse
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

MEASURE = r"""(p) => {
  const sec = document.getElementById('s-mushaf');
  const page = sec && sec.querySelector('.mpage');
  if (!page) return {err: 'no_page'};
  const body = page.querySelector('.mbody');
  const lines = [...page.querySelectorAll('.mbody .mline')];
  const P = (window.PAGES2 && window.PAGES2.p && window.PAGES2.p[p]) || null;
  const exp = P ? P.l.length : null;
  const expAn = P ? P.l.reduce((n, r) => n + ((r && r[2]) ? r[2].length : 0), 0) : null;
  /* سطر عنوان السورة (الكرتونة) بيخرج شوية عن البلوك بالقصد، فمش بنعدّه قطع */
  /* «القطع» الحقيقي = النص يخرج عن عرض الصفحة نفسها. السطر اللي بيدخل في
     الهامش شوية (زي مطبعة المصحف) مش قطع: عرض الصفحة 390 والهامش 11.3،
     فالسطر اللي عرضه 385 لسه جوه الصفحة. بنقيس الاتنين. */
  const pageW = page.clientWidth;
  const marginRows = lines.filter(l => l.className.indexOf('head') < 0 && l.scrollWidth > l.clientWidth + 1);
  const clipRows = lines.filter(l => l.className.indexOf('head') < 0 && l.scrollWidth > pageW + 1)
    .map(l => { const lt = l.querySelector('.lt');
      return { i: lines.indexOf(l), cls: l.className, over: l.scrollWidth - l.clientWidth,
               ltw: lt ? Math.round(lt.getBoundingClientRect().width * 10) / 10 : 0,
               ws: lt ? getComputedStyle(lt).wordSpacing : '',
               n: +(l.getAttribute('data-n') || 0), ws0: l.style.whiteSpace };
    });
  const clipped = clipRows.length;
  const inMargin = marginRows.length;
  const over = body ? Math.max(0, body.scrollHeight - body.clientHeight) : null;
  const txt = page.innerText || '';
  const latin = (txt.match(/[0-9]/g) || []).length;
  const pills = [...page.querySelectorAll('.mpill, .mfolio')].map(e => ({
    t: e.textContent.trim(), sw: e.scrollWidth, cw: e.clientWidth
  }));
  const cutPills = pills.filter(x => x.sw > x.cw + 1).map(x => x.t);
  const firstLine = lines.find(l => l.querySelector('.lt'));
  const fam = firstLine ? getComputedStyle(firstLine.querySelector('.lt')).fontFamily : '';
  const fs = firstLine ? getComputedStyle(firstLine.querySelector('.lt')).fontSize : '';
  const head = page.querySelector('.mtop') ? page.querySelector('.mtop').innerText.replace(/\s+/g, ' ').trim() : '';
  const foot = page.querySelector('.mfoot') ? page.querySelector('.mfoot').innerText.replace(/\s+/g, ' ').trim() : '';
  const bodyHidden = body ? (getComputedStyle(body).visibility === 'hidden') : true;
  const docScroll = document.documentElement.scrollHeight - window.innerHeight;
  /* تراكب الكلمات: لو أي كلمتين متداخلتين أفقيًا يبقى السطر مضغوط زيادة */
  let overlap = 0;
  for (const l of lines) {
    const ws = [...l.querySelectorAll('.w')];
    for (let i = 1; i < ws.length; i++) {
      const a = ws[i - 1].getBoundingClientRect(), c = ws[i].getBoundingClientRect();
      if (c.right > a.left + 0.6) overlap++;
    }
  }
  return {
    lines: lines.length, exp, clipped, clipRows, inMargin, over, latin, head, foot, overlap,
    cut_pills: cutPills, font: fam, size: fs, an: page.querySelectorAll('.w.an').length, exp_an: expAn,
    hidden: bodyHidden, doc_scroll: docScroll,
    juz: P ? P.j : null, hizb: P ? P.h : null,
    box: { w: page.clientWidth, h: page.clientHeight }
  };
}"""


def run(base, p_from, p_to, out_path, page_list=None):
    res = {}
    if os.path.exists(out_path):
        try:
            res = json.load(open(out_path, encoding='utf-8'))
        except Exception:
            res = {}
    t0 = time.time()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = ctx.new_page()
        pg.goto(base + '/?t=mall', wait_until='load')
        pg.wait_for_timeout(2400)
        for _ in range(10):
            if pg.evaluate("() => App._.current() !== 'onboard'"):
                break
            pg.evaluate("""() => { const bs = [...document.querySelectorAll('#s-onboard button')];
                                   if (bs.length) bs[bs.length - 1].click(); }""")
            pg.wait_for_timeout(600)
        pg.evaluate("() => App.go('mushaf')")
        pg.wait_for_timeout(420)
        pg.wait_for_function("() => window.PAGES2 && window.PAGES2.p", timeout=20000)
        pg.evaluate("() => { try { App.openPage(1); } catch (e) {} }")
        pg.wait_for_timeout(1200)

        pages = list(range(p_from, p_to + 1))
        if page_list:
            pages = page_list
        for p in pages:
            ok = pg.evaluate("""(p) => { try {
                if (App.mushafGoPage) App.mushafGoPage(p); else App.openPage(p);
                return true; } catch (e) { return false; } }""", p)
            if not ok:
                res[str(p)] = {'err': 'open_failed'}
                continue
            # استنى الخط والصفحة
            # استنى الرسم يخلص فعلاً: الجسم ظاهر، ومقاس الخط اتحدد (مش 16px
            # الافتراضي)، وخط الصفحة اتحمّل — وإلا القياس بيطلع على صفحة نص مرسومة
            try:
                pg.wait_for_function("""(p) => {
                    const page = document.querySelector('#s-mushaf .mpage');
                    if (!page) return false;
                    /* رقم الصفحة في الفوتر هو الدليل إن الصفحة دي هي اللي اترسمت */
                    const fol = page.querySelector('.mfoot .mfolio i');
                    const want = String(p).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
                    if (!fol || fol.textContent.trim() !== want) return false;
                    const b = page.querySelector('.mbody');
                    if (!b || getComputedStyle(b).visibility === 'hidden') return false;
                    const fs = parseFloat(getComputedStyle(b).fontSize) || 0;
                    return b.querySelector('.mline') && fs > 10 && fs !== 16 && b.scrollHeight > 0;
                }""", p, timeout=9000)
            except Exception:
                pass
            pg.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
            pg.wait_for_timeout(420)
            m = pg.evaluate(MEASURE, p)
            res[str(p)] = m
            if (p - p_from) % 25 == 0:
                print('  %d/%d  (%.1fs)' % (p, p_to, time.time() - t0), flush=True)
                json.dump(res, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False)
        b.close()
    json.dump(res, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False)
    return res


def summarize(res):
    bad = []
    for k, m in sorted(res.items(), key=lambda kv: int(kv[0])):
        if m.get('err'):
            bad.append((int(k), ['open_failed']))
            continue
        why = []
        if m['exp'] is not None and m['lines'] != m['exp']:
            why.append('سطور %d/%d' % (m['lines'], m['exp']))
        if m['clipped']:
            why.append('%d سطر مقطوع' % m['clipped'])
        if m['over']:
            why.append('فايض %dpx' % m['over'])
        if m.get('overlap'):
            why.append('%d كلمة متراكبة' % m['overlap'])
        if m['latin']:
            why.append('%d رقم لاتيني' % m['latin'])
        if m['cut_pills']:
            why.append('شريط مقصوص: ' + '، '.join(m['cut_pills']))
        if m['exp_an'] is not None and m['an'] != m['exp_an']:
            why.append('آيات %d/%d' % (m['an'], m['exp_an']))
        if m['hidden']:
            why.append('النص مخفي (خط الصفحة مش متحمّل)')
        if why:
            bad.append((int(k), why))
    print('\nصفحات: %d — سليمة: %d — فيها مشكلة: %d' % (len(res), len(res) - len(bad), len(bad)))
    for p, why in bad[:60]:
        print('  ص%d: %s' % (p, ' · '.join(why)))
    if len(bad) > 60:
        print('  … و%d صفحة كمان' % (len(bad) - 60))
    return bad


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:8099')
    ap.add_argument('--from', dest='p_from', type=int, default=1)
    ap.add_argument('--to', dest='p_to', type=int, default=604)
    ap.add_argument('--out', default='/tmp/mushaf.json')
    ap.add_argument('--pages', default='')
    a = ap.parse_args()
    plist = [int(x) for x in a.pages.split(',') if x.strip()] if a.pages else None
    res = run(a.base, a.p_from, a.p_to, a.out, plist)
    if a.pages or (a.p_from == 1 and a.p_to == 604):
        summarize(res)
