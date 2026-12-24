/* Khaled Yousry — نصوص واجهة فاضلة كانت عربي في اللغات التانية (صلاة، صيام، مفكرة، إنجليزي).
   الشكل زي i18n.js: { "النص العربي": { en, tr, it, es } } وبتنضم على I18N_EXTRA. */
window.I18N_EXTRA = window.I18N_EXTRA || {};
(function(D){
  for (var k in D) {
    var e = window.I18N_EXTRA[k] || (window.I18N_EXTRA[k] = {});
    for (var lg in D[k]) { if (!e[lg]) e[lg] = D[k][lg]; }
  }
})({
 "اضغط على ✓ بجوار الصلاة لتسجيل أدائها اليوم.": {
  "en": "Tap ✓ next to a prayer to mark it done today.",
  "tr": "Bugün kıldığınız namazı işaretlemek için yanındaki ✓ simgesine dokunun.",
  "it": "Tocca ✓ accanto a una preghiera per segnarla come eseguita oggi.",
  "es": "Toca ✓ junto a una oración para marcarla como hecha hoy."
 },
 "وقت الضحى تقديري من حساب التطبيق نفسه: شروق الشمس + 15 دقيقة، وينتهي قبل الظهر بـ10 دقائق. ده تقدير للتنظيم، وليس حدًّا شرعيًّا ثابتًا.": {
  "en": "Duha time is an estimate from the app's own calculation: sunrise + 15 minutes, ending 10 minutes before Dhuhr. It is for planning, not a fixed religious limit.",
  "tr": "Duha vakti uygulamanın kendi hesabına göre bir tahmindir: güneş doğuşu + 15 dakika, öğleden 10 dakika önce biter. Bu, düzen için bir tahmindir; sabit bir dinî sınır değildir.",
  "it": "L'orario del Duha è una stima calcolata dall'app: alba + 15 minuti, termina 10 minuti prima del Dhuhr. Serve per organizzarsi, non è un limite religioso fisso.",
  "es": "La hora del Duha es una estimación del propio cálculo de la app: amanecer + 15 minutos y termina 10 minutos antes del Dhuhr. Es para organizarse, no un límite religioso fijo."
 },
 "لسه مفيش قراءة من حساس الاتجاه — دوس على البوصلة وحرّك الهاتف.": {
  "en": "No reading from the heading sensor yet — tap the compass and move your phone.",
  "tr": "Yön sensöründen henüz okuma yok — pusulaya dokunun ve telefonunuzu hareket ettirin.",
  "it": "Nessuna lettura dal sensore di direzione — tocca la bussola e muovi il telefono.",
  "es": "Aún no hay lectura del sensor de dirección: toca la brújula y mueve el teléfono."
 },
 "يعمل الأذان تلقائيًا عند دخول الوقت، حتى إذا كان التطبيق مغلقًا.": {
  "en": "The adhan plays automatically when the time enters, even if the app is closed.",
  "tr": "Ezan vakti girince, uygulama kapalı olsa bile otomatik olarak okunur.",
  "it": "L'adhan parte automaticamente all'ingresso dell'orario, anche se l'app è chiusa.",
  "es": "El adhan suena automáticamente al entrar la hora, aunque la app esté cerrada."
 },
 "يُحفظ التسجيل على جهازك ولا يُرسل إلى أي جهة": {
  "en": "The recording is saved on your device and is not sent anywhere.",
  "tr": "Kayıt cihazınızda saklanır ve hiçbir yere gönderilmez.",
  "it": "La registrazione è salvata sul tuo dispositivo e non viene inviata a nessuno.",
  "es": "La grabación se guarda en tu dispositivo y no se envía a ningún sitio."
 },
 "اليوم اللي بتسجّله قضاءً بيتخصم من عدّاد القضاء تحت.": {
  "en": "A day you mark as make-up is deducted from the make-up counter below.",
  "tr": "Kaza olarak işaretlediğiniz gün, aşağıdaki kaza sayacından düşülür.",
  "it": "Un giorno segnato come recupero viene sottratto dal contatore dei recuperi qui sotto.",
  "es": "Un día marcado como recuperación se descuenta del contador de recuperaciones de abajo."
 },
 "القضاء بعدد الأيام لا بالتواريخ، وتقدر تعدّل العدّاد بإيدك من فوق.": {
  "en": "Make-up is counted in days, not dates, and you can adjust the counter yourself above.",
  "tr": "Kaza, tarihlerle değil gün sayısıyla hesaplanır; sayacı yukarıdan kendiniz değiştirebilirsiniz.",
  "it": "I recuperi si contano in giorni, non in date, e puoi modificare il contatore qui sopra.",
  "es": "Las recuperaciones se cuentan en días, no en fechas, y puedes ajustar el contador arriba."
 },
 "التاريخ الهجري من تقويم أم القرى في جهازك عند توفره، وإلا من الحساب الجدولي في التطبيق؛ وقد يختلف يومًا عن رؤية الهلال. الأيام دي للفضل، والتوفيق فيه لله.": {
  "en": "The Hijri date comes from Umm al-Qura on your device when available, otherwise from the app's tabular calculation, and may differ by a day from the sighting. These days are for virtue, and success is from Allah.",
  "tr": "Hicri tarih, cihazınızda varsa Ümmü'l-Kurâ takviminden, yoksa uygulamanın tablo hesabından alınır ve hilal görüşünden bir gün farklı olabilir. Bu günler fazilet içindir; muvaffakiyet Allah'tandır.",
  "it": "La data hijri viene dal calendario Umm al-Qura del dispositivo quando disponibile, altrimenti dal calcolo tabellare dell'app, e può differire di un giorno dall'avvistamento. Questi giorni sono per il merito, e il successo viene da Allah.",
  "es": "La fecha hijri viene del calendario Umm al-Qura de tu dispositivo cuando está disponible; si no, del cálculo tabular de la app, y puede diferir un día de la visión del creciente. Estos días son para la virtud, y el éxito es de Allah."
 },
 "علّم الكلمات التي حفظتها لتتتبّع تقدّمك في القائمة.": {
  "en": "Mark the words you have learned to track your progress in the list.",
  "tr": "Listedeki ilerlemenizi izlemek için öğrendiğiniz kelimeleri işaretleyin.",
  "it": "Segna le parole che hai imparato per seguire i tuoi progressi nella lista.",
  "es": "Marca las palabras que has aprendido para seguir tu progreso en la lista."
 },
 "«حسب النظام» يتبع التطبيق مظهر النظام تلقائيًا.": {
  "en": "\"System\" makes the app follow your system appearance automatically.",
  "tr": "“Sistem” seçeneğinde uygulama sistem görünümünü otomatik izler.",
  "it": "Con «Sistema» l'app segue automaticamente l'aspetto del sistema.",
  "es": "Con «Sistema» la app sigue automáticamente la apariencia del sistema."
 },
 "لو تعذّر تحديد الموقع تفضل المواقيت محسوبة من المدينة المختارة تحت.": {
  "en": "If your location can't be determined, times are still calculated from the city chosen below.",
  "tr": "Konum belirlenemezse vakitler yine aşağıda seçilen şehre göre hesaplanır.",
  "it": "Se la posizione non è disponibile, gli orari vengono comunque calcolati dalla città scelta qui sotto.",
  "es": "Si no se puede determinar tu ubicación, los horarios se calculan igualmente con la ciudad elegida abajo."
 },
 "يوقف هذا المفتاح الأذان لجميع الصلوات. يمكنك إيقافه لصلاة معيّنة من الخيارات أدناه.": {
  "en": "This switch mutes the adhan for all prayers. You can turn it off for a single prayer in the options below.",
  "tr": "Bu anahtar ezanı tüm namazlar için kapatır. Aşağıdaki seçeneklerden tek bir namaz için kapatabilirsiniz.",
  "it": "Questo interruttore disattiva l'adhan per tutte le preghiere. Puoi disattivarlo per una singola preghiera nelle opzioni qui sotto.",
  "es": "Este interruptor silencia el adhan para todas las oraciones. Puedes desactivarlo para una oración concreta en las opciones de abajo."
 },
 "إعدادات القراءة نفسها موجودة جوّه المصحف كمان، من الترس اللي في شريط القارئ.": {
  "en": "The same reading settings are also inside the Quran, from the gear in the reader bar.",
  "tr": "Aynı okuma ayarları Kur'an ekranında da var; okuyucu çubuğundaki dişli simgesinden.",
  "it": "Le stesse impostazioni di lettura sono anche dentro il Corano, dall'ingranaggio nella barra del lettore.",
  "es": "Los mismos ajustes de lectura están también dentro del Corán, desde el engranaje de la barra del lector."
 },
 "نص المصحف متاح من دون إنترنت. تتطلب التلاوات غير المحفوظة اتصالًا بالإنترنت.": {
  "en": "The Quran text works offline. Recitations you haven't saved need an internet connection.",
  "tr": "Kur'an metni çevrimdışı çalışır. Kaydedilmemiş tilavetler internet bağlantısı gerektirir.",
  "it": "Il testo del Corano funziona offline. Le recitazioni non salvate richiedono una connessione.",
  "es": "El texto del Corán funciona sin conexión. Las recitaciones no guardadas necesitan internet."
 },
 "نسخة احتياطية بالنص": {
  "en": "Text backup",
  "tr": "Metin yedeği",
  "it": "Backup testuale",
  "es": "Copia de seguridad en texto"
 },
 "نص واحد بيشيل كل بياناتك. انسخه واحفظه في مكان آمن، وارجع ألزقه في أي وقت — ونفس النص بيشتغل في التطبيق والعكس.": {
  "en": "One text holds all your data. Copy it and keep it somewhere safe, and paste it back whenever you like — the same text works in the app and back.",
  "tr": "Tüm verileriniz tek bir metinde. Kopyalayıp güvenli bir yerde saklayın, istediğiniz zaman geri yapıştırın — aynı metin uygulamada da çalışır.",
  "it": "Un solo testo contiene tutti i tuoi dati. Copialo e conservalo in un posto sicuro, e incollalo quando vuoi: lo stesso testo funziona nell'app e viceversa.",
  "es": "Un solo texto contiene todos tus datos. Cópialo y guárdalo en un lugar seguro, y pégalo cuando quieras: el mismo texto funciona en la app y al revés."
 },
 "تشمل النسخة جميع المهام والأهداف والأذكار والمكتبة والمصروفات والإعدادات.": {
  "en": "The backup includes all tasks, goals, adhkar, library, expenses and settings.",
  "tr": "Yedek; tüm görevleri, hedefleri, zikirleri, kütüphaneyi, harcamaları ve ayarları içerir.",
  "it": "Il backup include tutte le attività, gli obiettivi, gli adhkar, la biblioteca, le spese e le impostazioni.",
  "es": "La copia incluye todas las tareas, metas, adhkar, biblioteca, gastos y ajustes."
 },
 "تُحفظ بياناتك على جهازك من دون حساب أو تتبّع. الأذكار من حصن المسلم، وتُحسب المواقيت على جهازك.": {
  "en": "Your data is saved on your device, with no account and no tracking. Adhkar are from Hisn al-Muslim, and prayer times are calculated on your device.",
  "tr": "Verileriniz cihazınızda saklanır; hesap yok, takip yok. Zikirler Hisnü'l-Müslim'den, vakitler cihazınızda hesaplanır.",
  "it": "I tuoi dati restano sul dispositivo, senza account e senza tracciamento. Gli adhkar sono da Hisn al-Muslim e gli orari sono calcolati sul dispositivo.",
  "es": "Tus datos se guardan en tu dispositivo, sin cuenta ni seguimiento. Los adhkar son de Hisn al-Muslim y los horarios se calculan en tu dispositivo."
 },
 "ورد قليل دائم خير من ورد كثير منقطع. تكفي صفحة يوميًا، وقد قال النبي ﷺ قال: «أحب الأعمال إلى الله أدومها وإن قل».": {
  "en": "A small, steady wird is better than a large one you break. One page a day is enough — the Prophet ﷺ said: “The deeds most beloved to Allah are the most consistent, even if few.”",
  "tr": "Az ama sürekli bir vird, kesilen çok virdden hayırlıdır. Günde bir sayfa yeter — Peygamber ﷺ şöyle buyurdu: “Allah katında amellerin en sevimlisi, az da olsa en devamlı olanıdır.”",
  "it": "Un wird piccolo e costante è meglio di uno grande e interrotto. Basta una pagina al giorno — il Profeta ﷺ disse: «Le opere più care ad Allah sono le più costanti, anche se poche».",
  "es": "Un wird pequeño y constante es mejor que uno grande que se corta. Basta una página al día — el Profeta ﷺ dijo: «Las obras más queridas por Allah son las más constantes, aunque sean pocas»."
 }
});
