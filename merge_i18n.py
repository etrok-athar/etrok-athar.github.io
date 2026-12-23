import json, re, sys, io
p = 'data/i18n.js'
src = open(p, encoding='utf-8').read()
blocks = {}
order = []
for m in re.finditer(r"window\.I18N\['(\w+)'\] = \{(.*?)\n\};", src, re.S):
    lang, body = m.group(1), m.group(2)
    d = {}
    for km in re.finditer(r'"((?:[^"\\]|\\.)*)":\s*"((?:[^"\\]|\\.)*)"', body):
        d[km.group(1)] = km.group(2)
    blocks[lang] = d
    order.append(lang)
rows = []
for line in io.open('/tmp/rows.txt', encoding='utf-8'):
    line = line.rstrip('\n')
    if not line.strip() or line.startswith('#'):
        continue
    parts = line.split('|')
    assert len(parts) == 5, line
    rows.append([x.strip() for x in parts])
langs = ['en', 'tr', 'it', 'es']
for i, L in enumerate(langs):
    for r in rows:
        blocks[L][r[0]] = r[i+1]
out = ["/* ترجمة واجهة الموقع — العربية هي الأصل، والقاموس بيترجم النصوص الظاهرة فقط.",
       "   المحتوى الديني (القرآن، الأذكار، الأدعية، الحديث، التفسير) بيفضل عربي زي ما هو. */",
       "window.I18N_LANGS = [",
       "  ['ar', 'العربية'], ['en', 'English'], ['tr', 'Türkçe'], ['it', 'Italiano'], ['es', 'Español']",
       "];",
       "window.I18N = {};"]
for L in langs:
    out.append("window.I18N['%s'] = {" % L)
    for k, v in blocks[L].items():
        out.append('  %s: %s,' % (json.dumps(k, ensure_ascii=False), json.dumps(v, ensure_ascii=False)))
    out[-1] = out[-1].rstrip(',')
    out.append("};")
open(p, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('langs:', {L: len(blocks[L]) for L in langs})
