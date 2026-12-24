# -*- coding: utf-8 -*-
"""يحوّل onclick="App.foo(1,'x')" إلى data-act="foo" data-arg="[1,\"x\"]".
بيحوّل الحالات البسيطة بس (أرقام، نصوص، this). أي حاجة معقّدة بتتساب زي ما هي."""
import re, sys, json

CALL = re.compile(r"App\.([A-Za-z_$][\w$]*)\((.*)\)$", re.S)
SAFE_ARG = re.compile(r"^\s*(?:-?\d+(?:\.\d+)?|'[^']*'|\"[^\"]*\"|true|false|null|this)\s*$")

def parse(expr):
    # داخل نص JS، علامات التنصيص بتبقى مهرّبة \' — نفكّها قبل التحليل
    e = expr.replace("\\'", "'").replace('\\"', '"').strip()
    m = CALL.match(e)
    if not m:
        return None
    name, raw = m.group(1), m.group(2).strip()
    args = []
    if raw:
        parts, depth, cur, q = [], 0, '', None
        for ch in raw:
            if q:
                cur += ch
                if ch == q: q = None
                continue
            if ch in "'\"":
                q = ch; cur += ch; continue
            if ch in '([{': depth += 1
            if ch in ')]}': depth -= 1
            if ch == ',' and depth == 0:
                parts.append(cur); cur = ''; continue
            cur += ch
        parts.append(cur)
        for a in parts:
            a = a.strip()
            if not SAFE_ARG.match(a):
                return None
            if a == 'this':
                args.append('@el')
            elif a in ('true', 'false'):
                args.append(a == 'true')
            elif a == 'null':
                args.append(None)
            elif a[0] in "'\"":
                args.append(a[1:-1])
            else:
                args.append(float(a) if '.' in a else int(a))
    return name, args

ATTR = re.compile(r'onclick="([^"]*)"')

def convert(path, limit):
    src = open(path, encoding='utf-8').read()
    out, pos, done = [], 0, 0
    for m in ATTR.finditer(src):
        if done >= limit:
            break
        expr = m.group(1)
        if ';' in expr or expr.count('(') != expr.count(')'):
            continue
        parsed = parse(expr)
        if not parsed:
            continue
        name, args = parsed
        rep = 'data-act="%s" data-arg="%s"' % (name, json.dumps(args, ensure_ascii=False).replace('"', '&quot;'))
        out.append(src[pos:m.start()])
        out.append(rep)
        pos = m.end()
        done += 1
    out.append(src[pos:])
    if done:
        open(path, 'w', encoding='utf-8').write(''.join(out))
    return done

if __name__ == '__main__':
    total = 0
    for path in sys.argv[2:]:
        n = convert(path, int(sys.argv[1]))
        total += n
        print(path, n)
    print('converted', total)
