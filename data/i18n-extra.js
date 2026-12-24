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
 }
});
