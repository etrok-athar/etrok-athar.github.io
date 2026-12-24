/* تقرير اكتمال اللغات: بيقارن مفاتيح الترجمة بين اللغات، ويطلّع المفقود
   والفاضي والمكرر، وبيعدّ النصوص العربية اللي لسه في ملفات الواجهة.
   التشغيل: node tools/i18n-report.mjs [--json] */
import fs from 'fs';
import vm from 'vm';

const sandbox = { window: {} };
vm.createContext(sandbox);
const files = fs.readdirSync('data').filter(f => /^i18n.*\.js$/.test(f));
for (const f of files) {
  try { vm.runInContext(fs.readFileSync('data/' + f, 'utf8'), sandbox); }
  catch (e) { console.error('خطأ في', f, e.message); }
}
const I = sandbox.window.I18N || {};
const LANGS = Object.keys(I);
const allKeys = new Set();
for (const l of LANGS) for (const k of Object.keys(I[l])) allKeys.add(k);

const report = { langs: LANGS, totalKeys: allKeys.size, perLang: {}, missing: {}, empty: {}, untranslatedArabic: {} };
for (const l of LANGS) {
  const d = I[l] || {};
  report.perLang[l] = Object.keys(d).length;
  /* النص العربي المقصود (قرآن/أذكار) مش «مفقود»: لو قيمة en فيها عربي
     وما فيهاش حروف لاتينية، يبقى ده نص المفروض يفضل عربي في كل اللغات */
  /* النصوص اللي المفروض تفضل عربية في كل اللغات: الأذكار والأدعية
     والقرآن. بنعرفها من إن المفتاح نفسه موجود في ملفات محتواها. */
  const arabicSources = ['data/adhkar.js', 'data/duas.js']
    .map(f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } }).join('\n');
  const byDesign = k => {
    const v = String((I.en || {})[k] || '');
    if (/[\u0600-\u06FF]/.test(v) && !/[A-Za-z]/.test(v)) return true;
    return k.length > 12 && arabicSources.indexOf(k) >= 0;
  };
  report.missing[l] = [...allKeys].filter(k => !(k in d) && !byDesign(k));
  report.empty[l] = Object.keys(d).filter(k => d[k] == null || String(d[k]).trim() === '');
  /* نص عربي متسرب في لغة غير عربية = ترجمة ناقصة */
  report.untranslatedArabic[l] = Object.keys(d).filter(k => /[\u0600-\u06FF]/.test(String(d[k] || '')));
}

/* نصوص عربية ثابتة في ملفات الشاشات مش عدّية عبر A.t */
const jsFiles = fs.readdirSync('.').filter(f => /^p\d+.*\.js$/.test(f)).concat(['app.js']);
const hardcoded = {};
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  const hits = (src.match(/['"][^'"\n]*[\u0600-\u06FF][^'"\n]*['"]/g) || []).length;
  hardcoded[f] = hits;
}
report.hardcodedArabicStrings = hardcoded;

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log('اللغات:', LANGS.join(', '), '| إجمالي المفاتيح:', report.totalKeys);
  for (const l of LANGS) {
    console.log(`- ${l}: ${report.perLang[l]} مفتاح · مفقود ${report.missing[l].length} · فاضي ${report.empty[l].length} · عربي متسرب ${report.untranslatedArabic[l].length}`);
  }
  for (const l of LANGS) {
    if (report.missing[l].length) console.log(`  مفقود في ${l}:`, report.missing[l].slice(0, 12).join(' · '));
  }
  const worst = Object.entries(hardcoded).sort((a, b) => b[1] - a[1]).slice(0, 8);
  console.log('أكتر ملفات فيها نصوص عربية مباشرة:', worst.map(([f, n]) => `${f}=${n}`).join(' · '));
}
