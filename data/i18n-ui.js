/* Khaled Yousry — نصوص الواجهة اللي كانت فاضلة عربي في وضع إنجليزي (وباقي اللغات).
   نفس شكل i18n.js: { "النص العربي": { en, tr, it, es } }، وبتنضم على I18N_EXTRA.
   مفيش هنا أي نص قرآني ولا أذكار — دي بتفضل عربي بقاعدة I18N_NEVER. */
window.I18N_EXTRA = window.I18N_EXTRA || {};
Object.assign(window.I18N_EXTRA, {
 "اتجاه الهاتف": {
  "en": "Phone heading",
  "tr": "Telefon yönü",
  "it": "Direzione del telefono",
  "es": "Dirección del teléfono"
 },
 "القبلة من الشمال": {
  "en": "Qibla from north",
  "tr": "Kuzeyden kıble",
  "it": "Qibla dal nord",
  "es": "Qibla desde el norte"
 },
 "الفرق": {
  "en": "Difference",
  "tr": "Fark",
  "it": "Differenza",
  "es": "Diferencia"
 },
 "ميل الجهاز —": {
  "en": "Phone tilt —",
  "tr": "Telefon eğimi —",
  "it": "Inclinazione —",
  "es": "Inclinación —"
 },
 "حرّك الهاتف حتى يشير العقرب الذهبي إلى أعلى الشاشة.": {
  "en": "Move the phone until the gold needle points to the top of the screen.",
  "tr": "Telefonu altın ibre ekranın üstünü gösterene kadar çevirin.",
  "it": "Muovi il telefono finché l'ago dorato non punta in alto sullo schermo.",
  "es": "Mueve el teléfono hasta que la aguja dorada apunte arriba en la pantalla."
 },
 "أنت في اتجاه القبلة ✓": {
  "en": "You are facing the qibla ✓",
  "tr": "Kıbleye dönüksünüz ✓",
  "it": "Sei rivolto verso la qibla ✓",
  "es": "Estás orientado a la qibla ✓"
 },
 "شمال شرقي": {
  "en": "North-east",
  "tr": "Kuzeydoğu",
  "it": "Nord-est",
  "es": "Noreste"
 },
 "شمال غربي": {
  "en": "North-west",
  "tr": "Kuzeybatı",
  "it": "Nord-ovest",
  "es": "Noroeste"
 },
 "جنوب غربي": {
  "en": "South-west",
  "tr": "Güneybatı",
  "it": "Sud-ovest",
  "es": "Suroeste"
 },
 "شبه مستوي": {
  "en": "nearly level",
  "tr": "neredeyse düz",
  "it": "quasi in piano",
  "es": "casi nivelado"
 },
 "واقف": {
  "en": "upright",
  "tr": "dik",
  "it": "in verticale",
  "es": "vertical"
 },
 "مايل": {
  "en": "tilted",
  "tr": "eğik",
  "it": "inclinato",
  "es": "inclinado"
 },
 "التاريخ الهجري": {
  "en": "Hijri date",
  "tr": "Hicri tarih",
  "it": "Data hijri",
  "es": "Fecha hijri"
 },
 "تاريخ اليوم": {
  "en": "Today's date",
  "tr": "Bugünün tarihi",
  "it": "Data di oggi",
  "es": "Fecha de hoy"
 },
 "ضبط التاريخ الهجري يدوي": {
  "en": "Adjust the Hijri date manually",
  "tr": "Hicri tarihi elle ayarla",
  "it": "Regola la data hijri a mano",
  "es": "Ajustar la fecha hijri a mano"
 },
 "بدون تعديل": {
  "en": "No adjustment",
  "tr": "Ayar yok",
  "it": "Nessuna regolazione",
  "es": "Sin ajuste"
 },
 "إلغاء التعديل": {
  "en": "Reset adjustment",
  "tr": "Ayarı sıfırla",
  "it": "Annulla regolazione",
  "es": "Anular ajuste"
 },
 "زوّد أو نقّص يوم أو أكتر لحد ما التاريخ يطابق تقويم بلدك. التعديل بيسري على التاريخ الهجري في التطبيق كله، وبيرجع لجدول أم القرى لو صفّرته.": {
  "en": "Add or subtract a day or more until the date matches your country's calendar. The adjustment applies to the Hijri date across the whole app, and returns to the Umm al-Qura table if you set it back to zero.",
  "tr": "Tarih ülkenizin takvimine uyana kadar bir gün veya daha fazla ekleyin ya da çıkarın. Ayar uygulamadaki tüm hicri tarihi etkiler, sıfırlarsanız Ümmü'l-Kura tablosuna döner.",
  "it": "Aggiungi o togli uno o più giorni finché la data non corrisponde al calendario del tuo paese. La regolazione vale per la data hijri in tutta l'app e torna alla tabella di Umm al-Qura se la azzeri.",
  "es": "Suma o resta uno o más días hasta que la fecha coincida con el calendario de tu país. El ajuste se aplica a la fecha hijri en toda la app y vuelve a la tabla de Umm al-Qura si lo pones a cero."
 },
 "النسخة النصية": {
  "en": "Text backup",
  "tr": "Metin yedeği",
  "it": "Backup di testo",
  "es": "Copia de texto"
 },
 "تلقائية": {
  "en": "Automatic",
  "tr": "Otomatik",
  "it": "Automatica",
  "es": "Automática"
 },
 "آخر نسخة": {
  "en": "Last backup",
  "tr": "Son yedek",
  "it": "Ultimo backup",
  "es": "Última copia"
 },
 "انسخ النسخة": {
  "en": "Copy the backup",
  "tr": "Yedeği kopyala",
  "it": "Copia il backup",
  "es": "Copiar la copia"
 },
 "استعادة من نص": {
  "en": "Restore from text",
  "tr": "Metinden geri yükle",
  "it": "Ripristina da testo",
  "es": "Restaurar desde texto"
 },
 "استعادة من نص؟": {
  "en": "Restore from text?",
  "tr": "Metinden geri yüklensin mi?",
  "it": "Ripristinare da testo?",
  "es": "¿Restaurar desde texto?"
 },
 "الاستعادة هتستبدل كل بياناتك الحالية باللي في النص.": {
  "en": "Restoring will replace all your current data with what is in the text.",
  "tr": "Geri yükleme, mevcut tüm verilerinizi metindekiyle değiştirir.",
  "it": "Il ripristino sostituirà tutti i tuoi dati attuali con quelli nel testo.",
  "es": "Restaurar reemplazará todos tus datos actuales por los del texto."
 },
 "استرجاع نسخة من ملفات الهاتف": {
  "en": "Restore a backup from phone files",
  "tr": "Telefon dosyalarından yedek geri yükle",
  "it": "Ripristina un backup dai file del telefono",
  "es": "Restaurar una copia desde archivos del teléfono"
 },
 "استعادة": {
  "en": "Restore",
  "tr": "Geri yükle",
  "it": "Ripristina",
  "es": "Restaurar"
 },
 "مع التطبيق": {
  "en": "In the app",
  "tr": "Uygulamayla",
  "it": "Nell'app",
  "es": "En la app"
 },
 "تحميل": {
  "en": "Download",
  "tr": "İndir",
  "it": "Scarica",
  "es": "Descargar"
 },
 "محمّل": {
  "en": "Downloaded",
  "tr": "İndirildi",
  "it": "Scaricato",
  "es": "Descargado"
 },
 "من الجهاز": {
  "en": "From device",
  "tr": "Cihazdan",
  "it": "Dal dispositivo",
  "es": "Del dispositivo"
 },
 "إعادة المحاولة": {
  "en": "Retry",
  "tr": "Tekrar dene",
  "it": "Riprova",
  "es": "Reintentar"
 },
 "أضف صوت من الجهاز": {
  "en": "Add a sound from the device",
  "tr": "Cihazdan ses ekle",
  "it": "Aggiungi un suono dal dispositivo",
  "es": "Añadir un sonido del dispositivo"
 },
 "مفيش أيام قضاء مسجّلة.": {
  "en": "No make-up fast days recorded.",
  "tr": "Kayıtlı kaza orucu yok.",
  "it": "Nessun giorno di recupero registrato.",
  "es": "No hay días de ayuno pendientes."
 },
 "سجّل صيامك وأيام القضاء وأيام الصيام الجاية في مكان واحد.": {
  "en": "Record your fasts, your make-up days and the fasts ahead in one place.",
  "tr": "Oruçlarınızı, kaza günlerinizi ve önümüzdeki oruçları tek yerde kaydedin.",
  "it": "Registra i tuoi digiuni, i giorni di recupero e i digiuni in arrivo in un unico posto.",
  "es": "Registra tus ayunos, los días de recuperación y los próximos ayunos en un solo lugar."
 },
 "كل أذكار الصباح": {
  "en": "All morning adhkar",
  "tr": "Tüm sabah zikirleri",
  "it": "Tutti i dhikr del mattino",
  "es": "Todos los dhikr de la mañana"
 },
 "كل أذكار النوم": {
  "en": "All sleep adhkar",
  "tr": "Tüm uyku zikirleri",
  "it": "Tutti i dhikr del sonno",
  "es": "Todos los dhikr del sueño"
 },
 "كل أذكار بعد الصلاة": {
  "en": "All after-prayer adhkar",
  "tr": "Tüm namaz sonrası zikirler",
  "it": "Tutti i dhikr dopo la preghiera",
  "es": "Todos los dhikr tras la oración"
 },
 "نفس صيغة الموقع بالظبط، فنسخة التطبيق تتلزق في الويب والعكس. النسخة بتتحدّث لوحدها كل ما بياناتك تتغير.": {
  "en": "Exactly the same format as the web app, so a backup from the app pastes into the web and the other way round. It updates by itself whenever your data changes.",
  "tr": "Web uygulamasıyla tamamen aynı biçim; uygulamadaki yedek web'e, web'deki yedek uygulamaya yapıştırılabilir. Verileriniz değiştikçe kendiliğinden güncellenir.",
  "it": "Esattamente lo stesso formato dell'app web: un backup dell'app si incolla nel web e viceversa. Si aggiorna da solo ogni volta che i tuoi dati cambiano.",
  "es": "Exactamente el mismo formato que la app web: una copia de la app se pega en la web y al revés. Se actualiza solo cada vez que cambian tus datos."
 },
 "مفيش أيام قضاء مسجّلة. سجّل صيامك وأيام القضاء وأيام الصيام الجاية في مكان واحد.": {
  "en": "No make-up fast days recorded. Record your fasts, your make-up days and the fasts ahead in one place.",
  "tr": "Kayıtlı kaza orucu yok. Oruçlarınızı, kaza günlerinizi ve önümüzdeki oruçları tek yerde kaydedin.",
  "it": "Nessun giorno di recupero registrato. Registra i tuoi digiuni, i giorni di recupero e i digiuni in arrivo in un unico posto.",
  "es": "No hay días de ayuno pendientes. Registra tus ayunos, los días de recuperación y los próximos ayunos en un solo lugar."
 },
 "الصلاة القادمة": {
  "en": "Next prayer",
  "tr": "Sıradaki namaz",
  "it": "Prossima preghiera",
  "es": "Próxima oración"
 },
 "وقت الضحى الآن": {
  "en": "Duha time now",
  "tr": "Şu an kuşluk vakti",
  "it": "Ora è il tempo di Duha",
  "es": "Ahora es tiempo de Duha"
 },
 "سبحان الله": {
  "en": "Glory be to Allah",
  "tr": "Sübhânallah",
  "it": "Gloria ad Allah",
  "es": "Gloria a Allah"
 },
 "الحمد لله": {
  "en": "All praise is due to Allah",
  "tr": "Elhamdülillah",
  "it": "La lode è di Allah",
  "es": "La alabanza es de Allah"
 },
 "الله أكبر": {
  "en": "Allah is the Greatest",
  "tr": "Allâhü ekber",
  "it": "Allah è il più grande",
  "es": "Allah es el más grande"
 },
 "لا إله إلا الله": {
  "en": "There is no god but Allah",
  "tr": "Lâ ilâhe illallah",
  "it": "Non c'è dio all'infuori di Allah",
  "es": "No hay más dios que Allah"
 },
 "أستغفر الله": {
  "en": "I seek Allah's forgiveness",
  "tr": "Estağfirullah",
  "it": "Chiedo perdono ad Allah",
  "es": "Pido perdón a Allah"
 },
 "لا حول ولا قوة إلا بالله": {
  "en": "There is no power and no strength except with Allah",
  "tr": "Lâ havle ve lâ kuvvete illâ billâh",
  "it": "Non c'è forza né potenza se non in Allah",
  "es": "No hay fuerza ni poder sino en Allah"
 },
 "«من صلّى اثنتي عشرة ركعة في يوم وليلة بُني له بيت في الجنة» — رواه مسلم.": {
  "en": "“Whoever prays twelve rak‘ahs in a day and a night, a house will be built for him in Paradise.” — narrated by Muslim.",
  "tr": "“Bir gün ve gecede on iki rekât namaz kılan kimseye cennette bir ev yapılır.” — Müslim rivayet etmiştir.",
  "it": "“Chi prega dodici rak‘a in un giorno e una notte, gli sarà costruita una casa nel Paradiso.” — narrato da Muslim.",
  "es": "“Quien rece doce rak‘as en un día y una noche, se le construirá una casa en el Paraíso.” — narrado por Muslim."
 },
 "أذان الحرم المكي — أحمد بصراوي": {
  "en": "Adhan — Ahmad Basrawi",
  "tr": "Ezan — Ahmed Basravî",
  "it": "Adhan — Ahmad Basrawi",
  "es": "Adhan — Ahmad Basrawi"
 },
 "أذان الحرم المكي — توفيق خوج": {
  "en": "Adhan — Tawfiq Khoj",
  "tr": "Ezan — Tevfik Hoc",
  "it": "Adhan — Tawfiq Khoj",
  "es": "Adhan — Tawfiq Khoj"
 },
 "أذان الحرم المكي — حسان زبيدي": {
  "en": "Adhan — Hassan Zubaydi",
  "tr": "Ezan — Hassan Zübeydî",
  "it": "Adhan — Hassan Zubaydi",
  "es": "Adhan — Hassan Zubaydi"
 },
 "أذان مكة — علي ملا": {
  "en": "Adhan — Ali Mulla, Makkah",
  "tr": "Ezan — Ali Molla, Mekke",
  "it": "Adhan — Ali Mulla, La Mecca",
  "es": "Adhan — Ali Mulla, La Meca"
 },
 "أذان المدينة المنورة": {
  "en": "Adhan — Madinah",
  "tr": "Ezan — Medine",
  "it": "Adhan — Medina",
  "es": "Adhan — Medina"
 },
 "أذان حسين شحات": {
  "en": "Adhan — Hussain Shahat",
  "tr": "Ezan — Hüseyin Şahat",
  "it": "Adhan — Hussain Shahat",
  "es": "Adhan — Hussain Shahat"
 },
 "أذان أحمد خوجة": {
  "en": "Adhan — Ahmad Khoja",
  "tr": "Ezan — Ahmed Hoca",
  "it": "Adhan — Ahmad Khoja",
  "es": "Adhan — Ahmad Khoja"
 },
 "أذان مشاري العفاسي": {
  "en": "Adhan — Mishary al-Afasy",
  "tr": "Ezan — Mişari el-Afâsî",
  "it": "Adhan — Mishary al-Afasy",
  "es": "Adhan — Mishary al-Afasy"
 },
 "أذان محمد غزالي": {
  "en": "Adhan — Mohammed Ghazali",
  "tr": "Ezan — Muhammed Gazâlî",
  "it": "Adhan — Mohammed Ghazali",
  "es": "Adhan — Mohammed Ghazali"
 },
 "أذان فيصل لطيف": {
  "en": "Adhan — Faisal Latif",
  "tr": "Ezan — Faysal Latîf",
  "it": "Adhan — Faisal Latif",
  "es": "Adhan — Faisal Latif"
 },
 "أذان مولانا كورتش": {
  "en": "Adhan — Mawlana Kurtishi",
  "tr": "Ezan — Mevlana Kurtişi",
  "it": "Adhan — Mawlana Kurtishi",
  "es": "Adhan — Mawlana Kurtishi"
 },
 "أذان جنيد تشبتي": {
  "en": "Adhan — Junaid Chapti",
  "tr": "Ezan — Cüneyd Çapti",
  "it": "Adhan — Junaid Chapti",
  "es": "Adhan — Junaid Chapti"
 },
 "أذان العسي": {
  "en": "Adhan — Al Ossi",
  "tr": "Ezan — El Ossî",
  "it": "Adhan — Al Ossi",
  "es": "Adhan — Al Ossi"
 }
});
