/* Khaled Yousry — بيانات الحديث: أسماء المجموعات وكتب الحديث بـ٤ لغات.
   الشكل: { "الاسم العربي": { en, tr, it, es } }. الأرقام في الواجهة لاتينية.
   مفيش هنا نص حديث — ده بيانات مرجعية بس. */
window.I18N_EXTRA = window.I18N_EXTRA || {};
(function(D){
  for (var k in D) {
    var e = window.I18N_EXTRA[k] || (window.I18N_EXTRA[k] = {});
    for (var lg in D[k]) { if (!e[lg]) e[lg] = D[k][lg]; }
  }
})({
 "صحيح البخاري": {
  "en": "Sahih al-Bukhari",
  "tr": "Sahih-i Buhârî",
  "it": "Sahih al-Bukhari",
  "es": "Sahih al-Bujari"
 },
 "صحيح مسلم": {
  "en": "Sahih Muslim",
  "tr": "Sahih-i Müslim",
  "it": "Sahih Muslim",
  "es": "Sahih Muslim"
 },
 "كتاب الأدب": {
  "en": "Book of Manners",
  "tr": "Edeb Kitabı",
  "it": "Libro del buon comportamento",
  "es": "Libro de los buenos modales"
 },
 "كتاب الإيمان": {
  "en": "Book of Faith",
  "tr": "İman Kitabı",
  "it": "Libro della fede",
  "es": "Libro de la fe"
 },
 "كتاب البر والصلة والآداب": {
  "en": "Book of Righteousness, Kinship and Manners",
  "tr": "İyilik, Akrabalık ve Edeb Kitabı",
  "it": "Libro della rettitudine, dei legami di parentela e del buon comportamento",
  "es": "Libro de la rectitud, los lazos familiares y los buenos modales"
 },
 "كتاب التوحيد": {
  "en": "Book of Tawhid",
  "tr": "Tevhid Kitabı",
  "it": "Libro del tawhid",
  "es": "Libro del tawhid"
 },
 "كتاب الدعوات": {
  "en": "Book of Supplications",
  "tr": "Dualar Kitabı",
  "it": "Libro delle suppliche",
  "es": "Libro de las súplicas"
 },
 "كتاب الذكر والدعاء والتوبة والاستغفار": {
  "en": "Book of Remembrance, Supplication, Repentance and Seeking Forgiveness",
  "tr": "Zikir, Dua, Tövbe ve İstiğfar Kitabı",
  "it": "Libro del ricordo, della supplica, del pentimento e della richiesta di perdono",
  "es": "Libro del recuerdo, la súplica, el arrepentimiento y la petición de perdón"
 },
 "كتاب الرقاق": {
  "en": "Book of Heart-Softening",
  "tr": "Rikâk Kitabı",
  "it": "Libro di ciò che ammorbidisce il cuore",
  "es": "Libro de lo que enternece el corazón"
 },
 "كتاب الزهد والرقائق": {
  "en": "Book of Asceticism and Heart-Softening",
  "tr": "Zühd ve Rikâk Kitabı",
  "it": "Libro dell'ascetismo e di ciò che ammorbidisce il cuore",
  "es": "Libro del ascetismo y de lo que enternece el corazón"
 },
 "كتاب الطهارة": {
  "en": "Book of Purification",
  "tr": "Tahâret Kitabı",
  "it": "Libro della purificazione",
  "es": "Libro de la purificación"
 },
 "كتاب العلم": {
  "en": "Book of Knowledge",
  "tr": "İlim Kitabı",
  "it": "Libro della conoscenza",
  "es": "Libro del conocimiento"
 },
 "كتاب الفضائل": {
  "en": "Book of Virtues",
  "tr": "Faziletler Kitabı",
  "it": "Libro dei meriti",
  "es": "Libro de las virtudes"
 },
 "كتاب الوصية": {
  "en": "Book of Wills",
  "tr": "Vasiyet Kitabı",
  "it": "Libro dei testamenti",
  "es": "Libro de los testamentos"
 },
 "كتاب الْمَسَاجِدِ وَمَوَاضِعِ الصَّلاَةِ": {
  "en": "Book of Mosques and Places of Prayer",
  "tr": "Mescidler ve Namaz Yerleri Kitabı",
  "it": "Libro delle moschee e dei luoghi di preghiera",
  "es": "Libro de las mezquitas y los lugares de oración"
 },
 "كتاب بدء الوحى": {
  "en": "Book of the Beginning of Revelation",
  "tr": "Vahyin Başlangıcı Kitabı",
  "it": "Libro dell'inizio della rivelazione",
  "es": "Libro del comienzo de la revelación"
 },
 "كتاب فضائل القرآن": {
  "en": "Book of the Virtues of the Quran",
  "tr": "Kur'an'ın Faziletleri Kitabı",
  "it": "Libro dei meriti del Corano",
  "es": "Libro de las virtudes del Corán"
 }
});
