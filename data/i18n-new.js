/* Khaled Yousry — نصوص الأقسام الجديدة (الأهداف، الورد، المصحف، التفسير،
   المفكرة الصوتية، مدير التنزيل) في الأربع لغات.
   الشكل زي i18n-extra.js: { "النص العربي": { en, tr, it, es } }.
   الجمل اللي فيها أرقام بتتكتب بـ{n} و{u} وبيتستبدلوا بعد الترجمة بـApp._.tf. */
window.I18N_EXTRA = window.I18N_EXTRA || {};
(function (D) {
  for (var k in D) {
    var e = window.I18N_EXTRA[k] || (window.I18N_EXTRA[k] = {});
    for (var lg in D[k]) { if (!e[lg]) e[lg] = D[k][lg]; }
  }
})({

  /* ---------- الورد ---------- */
  "أتممت ورد اليوم، بارك الله فيك": {
    "en": "You finished today's wird, may Allah bless you",
    "tr": "Bugünkü virdi tamamladın, Allah razı olsun",
    "it": "Hai completato il wird di oggi, che Allah ti benedica",
    "es": "Has completado el wird de hoy, que Allah te bendiga"
  },
  "متبقٍّ {u} لإتمام الورد": {
    "en": "{u} left to finish the wird",
    "tr": "Virdi bitirmek için {u} kaldı",
    "it": "Mancano {u} per completare il wird",
    "es": "Quedan {u} para completar el wird"
  },
  "سجّل قراءة": {
    "en": "Log reading",
    "tr": "Okuma kaydet",
    "it": "Registra lettura",
    "es": "Registrar lectura"
  },
  "افتح المصحف للقراءة": {
    "en": "Open the Quran to read",
    "tr": "Okumak için mushafı aç",
    "it": "Apri il Corano per leggere",
    "es": "Abre el Corán para leer"
  },
  "فايت من الورد": {
    "en": "Missed wird",
    "tr": "Kaçan vird",
    "it": "Wird arretrato",
    "es": "Wird pendiente"
  },
  "{n} يوم": {
    "en": "{n} days",
    "tr": "{n} gün",
    "it": "{n} giorni",
    "es": "{n} días"
  },
  "فايت عليك {u} من أول الخطة.": {
    "en": "You are {u} behind since the plan started.",
    "tr": "Plan başlayalı {u} geridesin.",
    "it": "Sei in ritardo di {u} dall'inizio del piano.",
    "es": "Llevas {u} de retraso desde el inicio del plan."
  },
  "لو وزّعتها على الـ {d} يوم الباقية، تبقى {u} في اليوم.": {
    "en": "Spread over the {d} days left, that is {u} a day.",
    "tr": "Kalan {d} güne yayarsan günde {u} olur.",
    "it": "Distribuito sui {d} giorni rimasti, sono {u} al giorno.",
    "es": "Repartido en los {d} días que quedan, son {u} al día."
  },
  "وزّع الفايت على الباقي": {
    "en": "Spread the missed amount",
    "tr": "Kaçanı kalan günlere yay",
    "it": "Distribuisci l'arretrato",
    "es": "Repartir lo pendiente"
  },
  "خطة الورد": {
    "en": "Wird plan",
    "tr": "Vird planı",
    "it": "Piano del wird",
    "es": "Plan del wird"
  },
  "تعديل": { "en": "Edit", "tr": "Düzenle", "it": "Modifica", "es": "Editar" },
  "الوحدة": {
    "en": "Unit",
    "tr": "Birim",
    "it": "Unità",
    "es": "Unidad"
  },
  "المقدار اليومي": {
    "en": "Daily amount",
    "tr": "Günlük miktar",
    "it": "Quantità giornaliera",
    "es": "Cantidad diaria"
  },
  "المدة": {
    "en": "Duration",
    "tr": "Süre",
    "it": "Durata",
    "es": "Duración"
  },
  "البداية": {
    "en": "Start",
    "tr": "Başlangıç",
    "it": "Inizio",
    "es": "Inicio"
  },
  "الإجمالي المخطط": {
    "en": "Planned total",
    "tr": "Planlanan toplam",
    "it": "Totale pianificato",
    "es": "Total planificado"
  },
  "خلصت من الخطة": {
    "en": "Done from the plan",
    "tr": "Plandan tamamlanan",
    "it": "Fatto del piano",
    "es": "Hecho del plan"
  },
  "اليوم {a} من {b} · باقي {c} يوم": {
    "en": "Day {a} of {b} · {c} days left",
    "tr": "{b} günün {a}. günü · {c} gün kaldı",
    "it": "Giorno {a} di {b} · mancano {c} giorni",
    "es": "Día {a} de {b} · quedan {c} días"
  },
  "سجل القراءة": {
    "en": "Reading log",
    "tr": "Okuma kaydı",
    "it": "Registro di lettura",
    "es": "Registro de lectura"
  },
  "+ تسجيل": {
    "en": "+ Log",
    "tr": "+ Kaydet",
    "it": "+ Registra",
    "es": "+ Registrar"
  },
  "لسه مفيش تسجيلات. كل قراءة بتتسجل بتاريخها ووقتها، عشان تشوف قراءتك الفعلية مش الهدف بس.": {
    "en": "No entries yet. Every reading is logged with its date and time, so you see what you actually read, not just the target.",
    "tr": "Henüz kayıt yok. Her okuma tarihi ve saatiyle kaydedilir; böylece sadece hedefi değil gerçekte okuduğunu görürsün.",
    "it": "Ancora nessuna voce. Ogni lettura è registrata con data e ora, così vedi quanto leggi davvero, non solo l'obiettivo.",
    "es": "Aún no hay registros. Cada lectura se guarda con su fecha y hora, para que veas lo que realmente lees, no solo el objetivo."
  },
  "آخر {n} تسجيل من {m} · إجمالي {k} {u}": {
    "en": "Last {n} of {m} entries · {k} {u} total",
    "tr": "Son {n} / {m} kayıt · toplam {k} {u}",
    "it": "Ultime {n} di {m} voci · totale {k} {u}",
    "es": "Últimos {n} de {m} registros · total {k} {u}"
  },
  "آخر موضع قراءة": {
    "en": "Last reading position",
    "tr": "Son okuma yeri",
    "it": "Ultima posizione di lettura",
    "es": "Última posición de lectura"
  },
  "علامة": {
    "en": "Bookmark",
    "tr": "Yer imi",
    "it": "Segnalibro",
    "es": "Marcador"
  },
  "نصيحة": {
    "en": "Tip",
    "tr": "Öneri",
    "it": "Consiglio",
    "es": "Consejo"
  },
  "تسجيل قراءة": {
    "en": "Log a reading",
    "tr": "Okuma kaydet",
    "it": "Registra una lettura",
    "es": "Registrar una lectura"
  },
  "اكتب اللي قرأته فعلًا، والمقدار بالـ{u}.": {
    "en": "Write what you actually read. The amount is in {u}.",
    "tr": "Gerçekte okuduğunu yaz. Miktar {u} cinsinden.",
    "it": "Scrivi ciò che hai letto davvero. La quantità è in {u}.",
    "es": "Escribe lo que has leído de verdad. La cantidad va en {u}."
  },
  "المقدار": {
    "en": "Amount",
    "tr": "Miktar",
    "it": "Quantità",
    "es": "Cantidad"
  },
  "ملاحظة (اختياري)": {
    "en": "Note (optional)",
    "tr": "Not (isteğe bağlı)",
    "it": "Nota (facoltativa)",
    "es": "Nota (opcional)"
  },
  "مثال: من سورة الكهف": {
    "en": "e.g. from Surah Al-Kahf",
    "tr": "örn. Kehf suresinden",
    "it": "es. dalla sura Al-Kahf",
    "es": "p. ej. de la sura Al-Kahf"
  },
  "حفظ التسجيل": {
    "en": "Save entry",
    "tr": "Kaydı sakla",
    "it": "Salva voce",
    "es": "Guardar registro"
  },
  "اكتب مقدار أكبر من صفر": {
    "en": "Enter an amount above zero",
    "tr": "Sıfırdan büyük bir miktar gir",
    "it": "Inserisci una quantità maggiore di zero",
    "es": "Escribe una cantidad mayor que cero"
  },
  "اتسجل {u}": {
    "en": "Logged {u}",
    "tr": "{u} kaydedildi",
    "it": "Registrati {u}",
    "es": "Registrados {u}"
  },
  "المدة (أيام)": {
    "en": "Duration (days)",
    "tr": "Süre (gün)",
    "it": "Durata (giorni)",
    "es": "Duración (días)"
  },
  "تاريخ البداية": {
    "en": "Start date",
    "tr": "Başlangıç tarihi",
    "it": "Data di inizio",
    "es": "Fecha de inicio"
  },
  "المقدار اليومي بيتحسب من الإجمالي ÷ المدة، وتقدر تعدّله بعد كده بالسحب من الفايت.": {
    "en": "The daily amount is the total ÷ duration. You can change it later by spreading the missed amount.",
    "tr": "Günlük miktar toplam ÷ süre. Sonradan kaçanı yayarak değiştirebilirsin.",
    "it": "La quantità giornaliera è il totale ÷ durata. Puoi cambiarla dopo distribuendo l'arretrato.",
    "es": "La cantidad diaria es el total ÷ duración. Puedes cambiarla luego repartiendo lo pendiente."
  },
  "حفظ الخطة": {
    "en": "Save plan",
    "tr": "Planı kaydet",
    "it": "Salva piano",
    "es": "Guardar plan"
  },
  "الإجمالي لازم يكون أكبر من صفر": {
    "en": "The total must be above zero",
    "tr": "Toplam sıfırdan büyük olmalı",
    "it": "Il totale deve essere maggiore di zero",
    "es": "El total debe ser mayor que cero"
  },
  "المدة لازم تكون يوم على الأقل": {
    "en": "The duration must be at least one day",
    "tr": "Süre en az bir gün olmalı",
    "it": "La durata deve essere almeno un giorno",
    "es": "La duración debe ser al menos un día"
  },
  "التاريخ بالشكل 2026-12-24": {
    "en": "Date format: 2026-12-24",
    "tr": "Tarih biçimi: 2026-12-24",
    "it": "Formato data: 2026-12-24",
    "es": "Formato de fecha: 2026-12-24"
  },
  "اتحفظت الخطة": {
    "en": "Plan saved",
    "tr": "Plan kaydedildi",
    "it": "Piano salvato",
    "es": "Plan guardado"
  },
  "مفيش فايت": {
    "en": "Nothing missed",
    "tr": "Kaçan yok",
    "it": "Nessun arretrato",
    "es": "Nada pendiente"
  },
  "بقى الورد {u} في اليوم": {
    "en": "The wird is now {u} a day",
    "tr": "Vird artık günde {u}",
    "it": "Ora il wird è {u} al giorno",
    "es": "Ahora el wird es {u} al día"
  },

  /* وحدات الورد */
  "صفحة": { "en": "page", "tr": "sayfa", "it": "pagina", "es": "página" },
  "صفحتان": { "en": "2 pages", "tr": "2 sayfa", "it": "2 pagine", "es": "2 páginas" },
  "صفحات": { "en": "pages", "tr": "sayfa", "it": "pagine", "es": "páginas" },
  "وجه": { "en": "face", "tr": "yüz", "it": "faccia", "es": "cara" },
  "وجهان": { "en": "2 faces", "tr": "2 yüz", "it": "2 facce", "es": "2 caras" },
  "أوجه": { "en": "faces", "tr": "yüz", "it": "facce", "es": "caras" },
  "حزب": { "en": "hizb", "tr": "hizip", "it": "hizb", "es": "hizb" },
  "حزبان": { "en": "2 hizbs", "tr": "2 hizip", "it": "2 hizb", "es": "2 hizbs" },
  "أحزاب": { "en": "hizbs", "tr": "hizip", "it": "hizb", "es": "hizbs" },
  "جزء": { "en": "juz", "tr": "cüz", "it": "juz", "es": "yuz" },
  "جزءان": { "en": "2 juz", "tr": "2 cüz", "it": "2 juz", "es": "2 yuz" },
  "أجزاء": { "en": "juz", "tr": "cüz", "it": "juz", "es": "yuz" },
  "آية": { "en": "verse", "tr": "ayet", "it": "versetto", "es": "versículo" },
  "آيتان": { "en": "2 verses", "tr": "2 ayet", "it": "2 versetti", "es": "2 versículos" },
  "آيات": { "en": "verses", "tr": "ayet", "it": "versetti", "es": "versículos" },

  /* ---------- الأهداف ---------- */
  "{n} أهداف قيد الإنجاز": {
    "en": "{n} goals in progress",
    "tr": "{n} hedef sürüyor",
    "it": "{n} obiettivi in corso",
    "es": "{n} objetivos en marcha"
  },
  "المعيار: {x}": {
    "en": "Criterion: {x}",
    "tr": "Ölçüt: {x}",
    "it": "Criterio: {x}",
    "es": "Criterio: {x}"
  },
  "الموعد: {x}": {
    "en": "Due: {x}",
    "tr": "Tarih: {x}",
    "it": "Scadenza: {x}",
    "es": "Fecha: {x}"
  },
  "المراحل ({a} من {b})": {
    "en": "Stages ({a} of {b})",
    "tr": "Aşamalar ({a} / {b})",
    "it": "Tappe ({a} di {b})",
    "es": "Etapas ({a} de {b})"
  },
  "+ مرحلة": {
    "en": "+ Stage",
    "tr": "+ Aşama",
    "it": "+ Tappa",
    "es": "+ Etapa"
  },
  "مراجعة": {
    "en": "Review",
    "tr": "Gözden geçir",
    "it": "Revisione",
    "es": "Revisión"
  },
  "آخر مراجعة · {d}": {
    "en": "Last review · {d}",
    "tr": "Son gözden geçirme · {d}",
    "it": "Ultima revisione · {d}",
    "es": "Última revisión · {d}"
  },
  "التقدم: {x}": {
    "en": "Progress: {x}",
    "tr": "İlerleme: {x}",
    "it": "Progresso: {x}",
    "es": "Progreso: {x}"
  },
  "العائق: {x}": {
    "en": "Blocker: {x}",
    "tr": "Engel: {x}",
    "it": "Ostacolo: {x}",
    "es": "Obstáculo: {x}"
  },
  "الخطوة الجاية: {x}": {
    "en": "Next step: {x}",
    "tr": "Sonraki adım: {x}",
    "it": "Prossimo passo: {x}",
    "es": "Siguiente paso: {x}"
  },
  "لسه مفيش تسجيلات كفاية للرسم — ضغط −/+ بيسجل نقطة.": {
    "en": "Not enough entries to draw yet — each −/+ logs a point.",
    "tr": "Çizmek için yeterli kayıt yok — her −/+ bir nokta kaydeder.",
    "it": "Non ci sono ancora abbastanza voci per il grafico: ogni −/+ registra un punto.",
    "es": "Aún no hay suficientes registros para el gráfico: cada −/+ guarda un punto."
  },
  "آخر {n} تسجيل · الوحدة: {u}": {
    "en": "Last {n} entries · unit: {u}",
    "tr": "Son {n} kayıt · birim: {u}",
    "it": "Ultime {n} voci · unità: {u}",
    "es": "Últimos {n} registros · unidad: {u}"
  },
  "المرحلة": {
    "en": "Stage",
    "tr": "Aşama",
    "it": "Tappa",
    "es": "Etapa"
  },
  "اسم المرحلة": {
    "en": "Stage name",
    "tr": "Aşama adı",
    "it": "Nome della tappa",
    "es": "Nombre de la etapa"
  },
  "معيار الاكتمال": {
    "en": "Completion criterion",
    "tr": "Tamamlanma ölçütü",
    "it": "Criterio di completamento",
    "es": "Criterio de finalización"
  },
  "الموعد (اختياري)": {
    "en": "Due date (optional)",
    "tr": "Tarih (isteğe bağlı)",
    "it": "Scadenza (facoltativa)",
    "es": "Fecha (opcional)"
  },
  "إزاي تعرف إنها خلصت؟": {
    "en": "How do you know it's done?",
    "tr": "Bittiğini nasıl anlarsın?",
    "it": "Come sai che è finita?",
    "es": "¿Cómo sabes que está hecha?"
  },
  "مثال: ٢٨ ديسمبر": {
    "en": "e.g. 28 December",
    "tr": "örn. 28 Aralık",
    "it": "es. 28 dicembre",
    "es": "p. ej. 28 de diciembre"
  },
  "مراجعة أسبوعية": {
    "en": "Weekly review",
    "tr": "Haftalık gözden geçirme",
    "it": "Revisione settimanale",
    "es": "Revisión semanal"
  },
  "إيه اللي اتحقق من التقدم؟": {
    "en": "What progress happened?",
    "tr": "Ne kadar ilerleme oldu?",
    "it": "Quale progresso c'è stato?",
    "es": "¿Qué progreso hubo?"
  },
  "إيه العائق؟": {
    "en": "What is blocking?",
    "tr": "Engel ne?",
    "it": "Cosa ti blocca?",
    "es": "¿Qué te bloquea?"
  },
  "الخطوة الجاية": {
    "en": "Next step",
    "tr": "Sonraki adım",
    "it": "Prossimo passo",
    "es": "Siguiente paso"
  },
  "حفظ المراجعة": {
    "en": "Save review",
    "tr": "Gözden geçirmeyi kaydet",
    "it": "Salva revisione",
    "es": "Guardar revisión"
  },
  "اكتب حاجة واحدة على الأقل": {
    "en": "Write at least one thing",
    "tr": "En az bir şey yaz",
    "it": "Scrivi almeno una cosa",
    "es": "Escribe al menos una cosa"
  },
  "اتحفظت المراجعة": {
    "en": "Review saved",
    "tr": "Gözden geçirme kaydedildi",
    "it": "Revisione salvata",
    "es": "Revisión guardada"
  },

  /* ---------- المصحف ---------- */
  "مرجعية جديدة": {
    "en": "New bookmark",
    "tr": "Yeni yer imi",
    "it": "Nuovo segnalibro",
    "es": "Nuevo marcador"
  },
  "تعديل المرجعية": {
    "en": "Edit bookmark",
    "tr": "Yer imini düzenle",
    "it": "Modifica segnalibro",
    "es": "Editar marcador"
  },
  "صفحة {n}": {
    "en": "Page {n}",
    "tr": "Sayfa {n}",
    "it": "Pagina {n}",
    "es": "Página {n}"
  },
  "الاسم": {
    "en": "Name",
    "tr": "Ad",
    "it": "Nome",
    "es": "Nombre"
  },
  "مثال: أبدأ منها المراجعة": {
    "en": "e.g. I start reviewing here",
    "tr": "örn. gözden geçirmeye buradan başlarım",
    "it": "es. inizio la revisione da qui",
    "es": "p. ej. empiezo a repasar aquí"
  },
  "حفظ المرجعية": {
    "en": "Save bookmark",
    "tr": "Yer imini kaydet",
    "it": "Salva segnalibro",
    "es": "Guardar marcador"
  },
  "صفحة غير صالحة": {
    "en": "Invalid page",
    "tr": "Geçersiz sayfa",
    "it": "Pagina non valida",
    "es": "Página no válida"
  },
  "اتحفظت المرجعية": {
    "en": "Bookmark saved",
    "tr": "Yer imi kaydedildi",
    "it": "Segnalibro salvato",
    "es": "Marcador guardado"
  },
  "جلسة مراجعة": {
    "en": "Review session",
    "tr": "Gözden geçirme oturumu",
    "it": "Sessione di revisione",
    "es": "Sesión de repaso"
  },
  "مؤقت": {
    "en": "Timer",
    "tr": "Zamanlayıcı",
    "it": "Timer",
    "es": "Temporizador"
  },
  "المؤقت شغال. لو خلص الوقت الصوت بيقف لوحده.": {
    "en": "Timer running. When it ends, the recitation stops by itself.",
    "tr": "Zamanlayıcı çalışıyor. Süre bitince ses kendiliğinden durur.",
    "it": "Timer attivo. Alla fine la recitazione si ferma da sola.",
    "es": "Temporizador en marcha. Al terminar, la recitación se detiene sola."
  },
  "إنهاء الجلسة": {
    "en": "End session",
    "tr": "Oturumu bitir",
    "it": "Termina sessione",
    "es": "Terminar sesión"
  },
  "اختار مدة، والوقت بيعدّ بالدقيقة. لما يخلص، التلاوة بتقف لو كانت شغالة.": {
    "en": "Pick a length. When it ends, the recitation stops if it was playing.",
    "tr": "Bir süre seç. Süre bitince ses çalıyorsa durur.",
    "it": "Scegli una durata. Alla fine, se la recitazione è in corso si ferma.",
    "es": "Elige una duración. Al terminar, si la recitación estaba sonando, se detiene."
  },
  "{m} د": {
    "en": "{m} min",
    "tr": "{m} dk",
    "it": "{m} min",
    "es": "{m} min"
  },
  "سجل الجلسات": {
    "en": "Session log",
    "tr": "Oturum kaydı",
    "it": "Registro sessioni",
    "es": "Registro de sesiones"
  },
  "وقت الشاشة": {
    "en": "Screen time",
    "tr": "Ekran süresi",
    "it": "Tempo a schermo",
    "es": "Tiempo en pantalla"
  },
  "لسه مفيش جلسات. الوقت بيتحسب بس لما المصحف يكون مفتوح والشاشة شغالة.": {
    "en": "No sessions yet. Time counts only while the Quran is open and the screen is on.",
    "tr": "Henüz oturum yok. Süre yalnızca mushaf açıkken ve ekran açıkken sayılır.",
    "it": "Ancora nessuna sessione. Il tempo conta solo con il Corano aperto e lo schermo acceso.",
    "es": "Aún no hay sesiones. El tiempo cuenta solo con el Corán abierto y la pantalla encendida."
  },
  "{n} دقيقة": {
    "en": "{n} minutes",
    "tr": "{n} dakika",
    "it": "{n} minuti",
    "es": "{n} minutos"
  },
  "إجمالي {n} دقيقة في {m} جلسة": {
    "en": "{n} minutes total across {m} sessions",
    "tr": "{m} oturumda toplam {n} dakika",
    "it": "{n} minuti in totale in {m} sessioni",
    "es": "{n} minutos en total en {m} sesiones"
  },
  "بدأت جلسة {m} دقيقة": {
    "en": "Started a {m}-minute session",
    "tr": "{m} dakikalık oturum başladı",
    "it": "Sessione di {m} minuti avviata",
    "es": "Sesión de {m} minutos iniciada"
  },
  "قفلت الجلسة": {
    "en": "Session closed",
    "tr": "Oturum kapatıldı",
    "it": "Sessione chiusa",
    "es": "Sesión cerrada"
  },
  "خلصت جلسة المراجعة، والصوت وقف": {
    "en": "Review session finished and the audio stopped",
    "tr": "Gözden geçirme oturumu bitti ve ses durdu",
    "it": "Sessione di revisione finita e audio fermato",
    "es": "Sesión de repaso terminada y el audio se detuvo"
  },
  "مراجعة {t}": {
    "en": "Review {t}",
    "tr": "Gözden geçirme {t}",
    "it": "Revisione {t}",
    "es": "Repaso {t}"
  },

  /* ---------- الأذكار: مفضلة ومجموعات ---------- */
  "مفضلة": { "en": "Favourite", "tr": "Favori", "it": "Preferito", "es": "Favorito" },
  "المفضلة": { "en": "Favourites", "tr": "Favoriler", "it": "Preferiti", "es": "Favoritos" },
  "شيل": { "en": "Remove", "tr": "Kaldır", "it": "Rimuovi", "es": "Quitar" },
  "اضغط النجمة على أي ذكر عشان تحفظه هنا.": {
    "en": "Tap the star on any dhikr to save it here.",
    "tr": "Buraya kaydetmek için herhangi bir zikrin yıldızına dokun.",
    "it": "Tocca la stella su un dhikr per salvarlo qui.",
    "es": "Toca la estrella en cualquier dhikr para guardarlo aquí."
  },
  "المجموعات": { "en": "Groups", "tr": "Gruplar", "it": "Gruppi", "es": "Grupos" },
  "+ مجموعة": { "en": "+ Group", "tr": "+ Grup", "it": "+ Gruppo", "es": "+ Grupo" },
  "اعمل مجموعة باسم من عندك (مثال: أذكار السفر) وضيف فيها أذكار من أي تصنيف.": {
    "en": "Make a group with your own name (e.g. travel adhkar) and add adhkar from any category.",
    "tr": "Kendi adınla bir grup oluştur (örn. yolculuk zikirleri) ve her kategoriden zikir ekle.",
    "it": "Crea un gruppo con un tuo nome (es. dhikr di viaggio) e aggiungi dhikr da ogni categoria.",
    "es": "Crea un grupo con tu propio nombre (p. ej. adhkar de viaje) y añade adhkar de cualquier categoría."
  },
  "+ الذكر": { "en": "+ Dhikr", "tr": "+ Zikir", "it": "+ Dhikr", "es": "+ Dhikr" },
  "مجموعة جديدة": { "en": "New group", "tr": "Yeni grup", "it": "Nuovo gruppo", "es": "Grupo nuevo" },
  "اسم المجموعة": { "en": "Group name", "tr": "Grup adı", "it": "Nome del gruppo", "es": "Nombre del grupo" },
  "مثال: أذكار السفر": { "en": "e.g. travel adhkar", "tr": "örn. yolculuk zikirleri", "it": "es. dhikr di viaggio", "es": "p. ej. adhkar de viaje" },
  "اتعملت المجموعة": { "en": "Group created", "tr": "Grup oluşturuldu", "it": "Gruppo creato", "es": "Grupo creado" },
  "اكتب اسم للمجموعة": { "en": "Write a name for the group", "tr": "Gruba bir ad yaz", "it": "Scrivi un nome per il gruppo", "es": "Escribe un nombre para el grupo" },
  "الذكر موجود في المجموعة": { "en": "This dhikr is already in the group", "tr": "Bu zikir grupta zaten var", "it": "Questo dhikr è già nel gruppo", "es": "Este dhikr ya está en el grupo" },
  "اتضاف إلى {n}": { "en": "Added to {n}", "tr": "{n} grubuna eklendi", "it": "Aggiunto a {n}", "es": "Añadido a {n}" },
  "حذف المجموعة": { "en": "Delete group", "tr": "Grubu sil", "it": "Elimina gruppo", "es": "Eliminar grupo" },
  "هتشيل «{n}» بكل أذكارها.": {
    "en": "This removes “{n}” with all its adhkar.",
    "tr": "“{n}” tüm zikirleriyle silinecek.",
    "it": "Rimuoverà “{n}” con tutti i suoi dhikr.",
    "es": "Se quitará “{n}” con todos sus adhkar."
  },
  "اتشالت المجموعة": { "en": "Group deleted", "tr": "Grup silindi", "it": "Gruppo eliminato", "es": "Grupo eliminado" },
  "المجموعة فاضية. افتح ذكر واضغط «+ الذكر» جنب اسم المجموعة.": {
    "en": "The group is empty. Open a dhikr and tap “+ Dhikr” next to the group name.",
    "tr": "Grup boş. Bir zikir aç ve grup adının yanındaki “+ Zikir”e dokun.",
    "it": "Il gruppo è vuoto. Apri un dhikr e tocca “+ Dhikr” accanto al nome del gruppo.",
    "es": "El grupo está vacío. Abre un dhikr y toca “+ Dhikr” junto al nombre del grupo."
  },
  "افتح ذكرًا أول": { "en": "Open a dhikr first", "tr": "Önce bir zikir aç", "it": "Apri prima un dhikr", "es": "Abre primero un dhikr" },
  "شيلت من المفضلة": { "en": "Removed from favourites", "tr": "Favorilerden çıkarıldı", "it": "Rimosso dai preferiti", "es": "Quitado de favoritos" },
  "اتحفظ في المفضلة": { "en": "Saved to favourites", "tr": "Favorilere kaydedildi", "it": "Salvato nei preferiti", "es": "Guardado en favoritos" },

  /* ---------- خريطة العادة ---------- */
  "السجل": { "en": "History", "tr": "Geçmiş", "it": "Storico", "es": "Historial" },
  "يوم متتابع": { "en": "day streak", "tr": "gün seri", "it": "giorni di fila", "es": "días seguidos" },
  "الحد الأدنى": { "en": "min", "tr": "en az", "it": "min", "es": "mín" },
  "{n} يوم مستهدف · {d} إنجاز · {p}%": {
    "en": "{n} target days · {d} done · {p}%",
    "tr": "{n} hedef gün · {d} tamam · {p}%",
    "it": "{n} giorni previsti · {d} fatti · {p}%",
    "es": "{n} días previstos · {d} hechos · {p}%"
  },
  "إنجاز": { "en": "Done", "tr": "Yapıldı", "it": "Fatto", "es": "Hecho" },
  "فات": { "en": "Missed", "tr": "Kaçtı", "it": "Mancato", "es": "Fallado" },
  "يوم مش مستهدف": { "en": "Not a target day", "tr": "Hedef gün değil", "it": "Giorno non previsto", "es": "Día no previsto" },
  "إعدادات العادة": { "en": "Habit settings", "tr": "Alışkanlık ayarları", "it": "Impostazioni abitudine", "es": "Ajustes del hábito" },
  "الهدف اليومي": { "en": "Daily target", "tr": "Günlük hedef", "it": "Obiettivo giornaliero", "es": "Objetivo diario" },
  "الحد الأدنى للاحتساب": { "en": "Minimum to count", "tr": "Sayılması için en az", "it": "Minimo per contare", "es": "Mínimo para contar" },
  "اختياري": { "en": "optional", "tr": "isteğe bağlı", "it": "facoltativo", "es": "opcional" },
  "لو وصلت للحد الأدنى يتحسب اليوم إنجاز، حتى لو الهدف أكبر.": {
    "en": "Reaching the minimum counts the day as done, even if the target is higher.",
    "tr": "En aza ulaşmak, hedef daha yüksek olsa da günü tamam sayar.",
    "it": "Raggiungere il minimo conta il giorno come fatto, anche se l'obiettivo è più alto.",
    "es": "Llegar al mínimo cuenta el día como hecho, aunque el objetivo sea mayor."
  },
  "أيام الاستهداف": { "en": "Target days", "tr": "Hedef günler", "it": "Giorni previsti", "es": "Días previstos" },
  "الأيام اللي مش مختارة بتظهر منقّطة، ومش بتتحسب فايتة.": {
    "en": "Unselected days show dotted and never count as missed.",
    "tr": "Seçilmeyen günler noktalı görünür ve kaçmış sayılmaz.",
    "it": "I giorni non scelti appaiono tratteggiati e non contano come mancati.",
    "es": "Los días no elegidos aparecen punteados y no cuentan como fallados."
  },
  "لازم يوم واحد على الأقل": { "en": "Pick at least one day", "tr": "En az bir gün seç", "it": "Scegli almeno un giorno", "es": "Elige al menos un día" },
  "اتحفظت الإعدادات": { "en": "Settings saved", "tr": "Ayarlar kaydedildi", "it": "Impostazioni salvate", "es": "Ajustes guardados" },
  "آخر ٧ أيام": { "en": "Last 7 days", "tr": "Son 7 gün", "it": "Ultimi 7 giorni", "es": "Últimos 7 días" },
  "الأحد": { "en": "Sunday", "tr": "Pazar", "it": "Domenica", "es": "Domingo" },
  "الاثنين": { "en": "Monday", "tr": "Pazartesi", "it": "Lunedì", "es": "Lunes" },
  "الثلاثاء": { "en": "Tuesday", "tr": "Salı", "it": "Martedì", "es": "Martes" },
  "الأربعاء": { "en": "Wednesday", "tr": "Çarşamba", "it": "Mercoledì", "es": "Miércoles" },
  "الخميس": { "en": "Thursday", "tr": "Perşembe", "it": "Giovedì", "es": "Jueves" },
  "الجمعة": { "en": "Friday", "tr": "Cuma", "it": "Venerdì", "es": "Viernes" },
  "السبت": { "en": "Saturday", "tr": "Cumartesi", "it": "Sabato", "es": "Sábado" },

  /* ---------- فلتر المسبحة وتقويم الصلاة ---------- */
  "فلتر الأذكار": { "en": "Filter adhkar", "tr": "Zikir filtresi", "it": "Filtra i dhikr", "es": "Filtrar adhkar" },
  "ابحث في الأذكار…": { "en": "Search adhkar…", "tr": "Zikirlerde ara…", "it": "Cerca nei dhikr…", "es": "Buscar en los adhkar…" },
  "الكل": { "en": "All", "tr": "Tümü", "it": "Tutti", "es": "Todos" },
  "الجاهزة": { "en": "Built-in", "tr": "Hazır", "it": "Predefiniti", "es": "Predefinidos" },
  "الخاصة": { "en": "Custom", "tr": "Özel", "it": "Personali", "es": "Personalizados" },
  "مفيش ذكر مطابق للفلتر.": { "en": "No dhikr matches the filter.", "tr": "Filtreye uyan zikir yok.", "it": "Nessun dhikr corrisponde al filtro.", "es": "Ningún dhikr coincide con el filtro." },
  "اليوم": { "en": "Day", "tr": "Gün", "it": "Giorno", "es": "Día" },
  "الشهر السابق": { "en": "Previous month", "tr": "Önceki ay", "it": "Mese precedente", "es": "Mes anterior" },
  "الشهر التالي": { "en": "Next month", "tr": "Sonraki ay", "it": "Mese successivo", "es": "Mes siguiente" },
  "الحساب بنفس طريقة التطبيق لنفس البلد؛ الأوقات تقديرية للتنظيم.": {
    "en": "Calculated with the app's own method for the same country; times are estimates for planning.",
    "tr": "Uygulamanın aynı ülke için kullandığı yöntemle hesaplanır; vakitler düzen için tahminidir.",
    "it": "Calcolato con lo stesso metodo dell'app per lo stesso paese; gli orari sono stime per organizzarsi.",
    "es": "Calculado con el mismo método de la app para el mismo país; los horarios son estimaciones para organizarse."
  },
  "الفجر": { "en": "Fajr", "tr": "İmsak", "it": "Fajr", "es": "Fajr" },
  "الظهر": { "en": "Dhuhr", "tr": "Öğle", "it": "Dhuhr", "es": "Dhuhr" },
  "العصر": { "en": "Asr", "tr": "İkindi", "it": "Asr", "es": "Asr" },
  "المغرب": { "en": "Maghrib", "tr": "Akşam", "it": "Maghrib", "es": "Maghrib" },
  "العشاء": { "en": "Isha", "tr": "Yatsı", "it": "Isha", "es": "Isha" },
  "يناير": { "en": "January", "tr": "Ocak", "it": "Gennaio", "es": "Enero" },
  "فبراير": { "en": "February", "tr": "Şubat", "it": "Febbraio", "es": "Febrero" },
  "مارس": { "en": "March", "tr": "Mart", "it": "Marzo", "es": "Marzo" },
  "أبريل": { "en": "April", "tr": "Nisan", "it": "Aprile", "es": "Abril" },
  "مايو": { "en": "May", "tr": "Mayıs", "it": "Maggio", "es": "Mayo" },
  "يونيو": { "en": "June", "tr": "Haziran", "it": "Giugno", "es": "Junio" },
  "يوليو": { "en": "July", "tr": "Temmuz", "it": "Luglio", "es": "Julio" },
  "أغسطس": { "en": "August", "tr": "Ağustos", "it": "Agosto", "es": "Agosto" },
  "سبتمبر": { "en": "September", "tr": "Eylül", "it": "Settembre", "es": "Septiembre" },
  "أكتوبر": { "en": "October", "tr": "Ekim", "it": "Ottobre", "es": "Octubre" },
  "نوفمبر": { "en": "November", "tr": "Kasım", "it": "Novembre", "es": "Noviembre" },
  "ديسمبر": { "en": "December", "tr": "Aralık", "it": "Dicembre", "es": "Diciembre" },

  /* ---------- التفسير ---------- */
  "جارٍ تحميل التفسير…": {
    "en": "Loading tafsir…",
    "tr": "Tefsir yükleniyor…",
    "it": "Caricamento del tafsir…",
    "es": "Cargando el tafsir…"
  },
  "المصدر: Quran.com — {x}": {
    "en": "Source: Quran.com — {x}",
    "tr": "Kaynak: Quran.com — {x}",
    "it": "Fonte: Quran.com — {x}",
    "es": "Fuente: Quran.com — {x}"
  },
  "سورة {n}": { "en": "Surah {n}", "tr": "Sure {n}", "it": "Sura {n}", "es": "Sura {n}" },
  "آية {n}": { "en": "verse {n}", "tr": "ayet {n}", "it": "versetto {n}", "es": "versículo {n}" },
  "ابن كثير": { "en": "Ibn Kathir", "tr": "İbn Kesîr", "it": "Ibn Kathir", "es": "Ibn Kazir" },
  "الوسيط": { "en": "Al-Wasit", "tr": "El-Vasît", "it": "Al-Wasit", "es": "Al-Wasit" },
  "السعدي": { "en": "As-Saadi", "tr": "Sa'dî", "it": "As-Saadi", "es": "As-Saadi" },
  "تعذّر تحميل التفسير — جرّب تاني": {
    "en": "Couldn't load the tafsir — try again",
    "tr": "Tefsir yüklenemedi — tekrar dene",
    "it": "Impossibile caricare il tafsir — riprova",
    "es": "No se pudo cargar el tafsir: inténtalo de nuevo"
  },

  "جارٍ التسجيل… {n} ثانية": {
    "en": "Recording… {n} s",
    "tr": "Kaydediliyor… {n} sn",
    "it": "Registrazione… {n} s",
    "es": "Grabando… {n} s"
  },
  "فشل {n}": {
    "en": "{n} failed",
    "tr": "{n} başarısız",
    "it": "{n} non riuscite",
    "es": "{n} fallidas"
  },
  /* ---------- المفكرة الصوتية ---------- */
  "جارٍ التسجيل…": {
    "en": "Recording…",
    "tr": "Kaydediliyor…",
    "it": "Registrazione…",
    "es": "Grabando…"
  },
  "التسجيل فشل — حاول تاني": {
    "en": "Recording failed — try again",
    "tr": "Kayıt başarısız — tekrar dene",
    "it": "Registrazione non riuscita — riprova",
    "es": "La grabación falló: inténtalo de nuevo"
  },
  "حُفظ التسجيل": {
    "en": "Recording saved",
    "tr": "Kayıt saklandı",
    "it": "Registrazione salvata",
    "es": "Grabación guardada"
  },
  "تسجيل صوتي": {
    "en": "Voice note",
    "tr": "Sesli not",
    "it": "Nota vocale",
    "es": "Nota de voz"
  },
  "ثانية": { "en": "seconds", "tr": "saniye", "it": "secondi", "es": "segundos" },

  /* ---------- مدير التنزيل ---------- */
  "تنزيل التلاوة": {
    "en": "Download recitation",
    "tr": "Tilaveti indir",
    "it": "Scarica la recitazione",
    "es": "Descargar la recitación"
  },
  "جارٍ التنزيل…": {
    "en": "Downloading…",
    "tr": "İndiriliyor…",
    "it": "Download in corso…",
    "es": "Descargando…"
  },
  "تنزيل": { "en": "Download", "tr": "İndir", "it": "Scarica", "es": "Descargar" },
  "نزّل الكل": {
    "en": "Download all",
    "tr": "Tümünü indir",
    "it": "Scarica tutto",
    "es": "Descargar todo"
  },
  "محفوظة": { "en": "Saved", "tr": "Kayıtlı", "it": "Salvata", "es": "Guardada" },
  "المحفوظ: {n}": {
    "en": "Saved: {n}",
    "tr": "Kayıtlı: {n}",
    "it": "Salvate: {n}",
    "es": "Guardadas: {n}"
  },
  "خلص التنزيل": {
    "en": "Download finished",
    "tr": "İndirme bitti",
    "it": "Download completato",
    "es": "Descarga completada"
  },
  "خلص مع فشل في {n}": {
    "en": "Finished, {n} failed",
    "tr": "Bitti, {n} başarısız",
    "it": "Finito, {n} non riuscite",
    "es": "Terminado, {n} fallidas"
  },
  "التنزيل فشل — جرّب تاني": {
    "en": "Download failed — try again",
    "tr": "İndirme başarısız — tekrar dene",
    "it": "Download non riuscito — riprova",
    "es": "La descarga falló: inténtalo de nuevo"
  },
  "فشل تنزيل: {x}": {
    "en": "Download failed: {x}",
    "tr": "İndirme başarısız: {x}",
    "it": "Download non riuscito: {x}",
    "es": "Descarga fallida: {x}"
  },
  "كل السور اتنزلت": {
    "en": "All surahs downloaded",
    "tr": "Tüm sureler indirildi",
    "it": "Tutte le sure scaricate",
    "es": "Todas las suras descargadas"
  },
  "امسح المحفوظ": {
    "en": "Clear saved",
    "tr": "Kayıtlıları sil",
    "it": "Cancella i salvati",
    "es": "Borrar lo guardado"
  },
  "تمام": { "en": "OK", "tr": "Tamam", "it": "Va bene", "es": "Vale" },
  "سورة. التنزيل بيشتغل بعدها من غير إنترنت.": {
    "en": "surah. Downloads then work offline.",
    "tr": "sure. İndirilenler sonra çevrimdışı çalışır.",
    "it": "sura. Poi i download funzionano offline.",
    "es": "sura. Después las descargas funcionan sin conexión."
  },
  "القارئ الحالي بيقرأ آية آية من everyayah، وتنزيله بيتم من قائمة القرّاء في التطبيق. اختر قارئًا ملفه سورة كاملة (فارس عباد أو مصطفى إسماعيل) من الإعدادات وبعدها تقدر تنزّل سوره هنا.": {
    "en": "The current reciter plays verse by verse from everyayah, and its download happens from the reciter list in the app. Choose a reciter whose file is a full surah (Fares Abbad or Mustafa Ismail) in the settings, then you can download his surahs here.",
    "tr": "Geçerli kâri everyayah üzerinden ayet ayet okur ve indirmesi uygulamadaki kâri listesinden yapılır. Ayarlardan dosyası tam sure olan bir kâri seç (Fares Abbad veya Mustafa İsmail), sonra surelerini buradan indirebilirsin.",
    "it": "Il recitatore attuale legge versetto per versetto da everyayah e il suo download avviene dalla lista dei recitatori nell'app. Scegli nelle impostazioni un recitatore il cui file è una sura intera (Fares Abbad o Mustafa Ismail), poi puoi scaricare le sue sure qui.",
    "es": "El recitador actual lee versículo a versículo desde everyayah y su descarga se hace desde la lista de recitadores de la app. Elige en los ajustes un recitador cuyo archivo sea una sura completa (Fares Abbad o Mustafa Ismail) y luego podrás descargar sus suras aquí."
  },

  /* ---------- الأدعية والصيام والمصروفات ---------- */
  "التاريخ الهجري من تقويم أم القرى في جهازك عند توفره، وإلا من الحساب الجدولي؛ وقد يختلف يومًا عن رؤية الهلال.": {
    "en": "The Hijri date comes from Umm al-Qura on your device when available, otherwise from the tabular calculation; it may differ by a day from the moon sighting.",
    "tr": "Hicri tarih cihazınızda varsa Ümmü'l-Kurâ takviminden, yoksa tablo hesabından gelir; hilal görüşünden bir gün farklı olabilir.",
    "it": "La data hijri viene da Umm al-Qura sul dispositivo quando disponibile, altrimenti dal calcolo tabellare; può differire di un giorno dall'avvistamento lunare.",
    "es": "La fecha hijri viene de Umm al-Qura en tu dispositivo cuando está disponible; si no, del cálculo tabular, y puede diferir un día de la visión de la luna."
  },
  "ضيف مصروف ثابت (إيجار، اشتراك) وتسجّله بضغطة مرة واحدة كل شهر.": {
    "en": "Add a fixed expense (rent, subscription) and log it once a month with one tap.",
    "tr": "Sabit bir gider ekle (kira, abonelik) ve ayda bir tek dokunuşla kaydet.",
    "it": "Aggiungi una spesa fissa (affitto, abbonamento) e registrala una volta al mese con un tocco.",
    "es": "Añade un gasto fijo (alquiler, suscripción) y regístralo una vez al mes con un toque."
  },
  "أي يوم بتختاره بيفتح لك حالته الحالية الأول قبل ما تغيّرها.": {
    "en": "Any day you tap shows its current state first, before you change it.",
    "tr": "Dokunduğun gün, değiştirmeden önce mevcut durumunu gösterir.",
    "it": "Ogni giorno toccato mostra prima il suo stato attuale.",
    "es": "Cualquier día que toques muestra primero su estado actual."
  },
  "العدّاد بيتعدّل بإيدك؛ الموقع مش بيفترض عدد أيام عليك.": {
    "en": "You set the counter yourself; the site never assumes a number of days for you.",
    "tr": "Sayacı kendin ayarlıyorsun; site senin için gün sayısı varsaymaz.",
    "it": "Imposti tu il contatore; il sito non presume giorni per te.",
    "es": "Tú ajustas el contador; el sitio no supone días por ti."
  },
  "اعمل مجموعة (مثال: أدعية السفر) وضيف فيها أدعيتك.": {
    "en": "Make a group (e.g. travel duas) and add your duas to it.",
    "tr": "Bir grup oluştur (örn. yolculuk duaları) ve dualarını ekle.",
    "it": "Crea un gruppo (es. du'a di viaggio) e aggiungi le tue du'a.",
    "es": "Crea un grupo (p. ej. du'as de viaje) y añade tus du'as."
  },
  "المجموعة فاضية. افتح دعاء واضغط «ضيف لمجموعة».": {
    "en": "The group is empty. Open a dua and tap “Add to group”.",
    "tr": "Grup boş. Bir dua aç ve “Gruba ekle”ye dokun.",
    "it": "Il gruppo è vuoto. Apri una du'a e tocca “Aggiungi al gruppo”.",
    "es": "El grupo está vacío. Abre una du'a y toca “Añadir al grupo”."
  },
  "الموقف (تقدر تختار أكتر من واحد)": {
    "en": "Situation (you can pick more than one)",
    "tr": "Durum (birden fazla seçebilirsin)",
    "it": "Situazione (puoi sceglierne più di una)",
    "es": "Situación (puedes elegir más de una)"
  },
  "تنبيه: تجاوزت ميزانية الشهر": {
    "en": "Warning: you went over the month's budget",
    "tr": "Uyarı: ayın bütçesini aştın",
    "it": "Attenzione: hai superato il budget del mese",
    "es": "Aviso: has superado el presupuesto del mes"
  },
  "صمت تطوّعًا (هذا الشهر)": {
    "en": "Voluntary fasts (this month)",
    "tr": "Nafile oruç (bu ay)",
    "it": "Digiuni volontari (questo mese)",
    "es": "Ayunos voluntarios (este mes)"
  },
  "صمت تطوّعًا (الإجمالي)": {
    "en": "Voluntary fasts (total)",
    "tr": "Nafile oruç (toplam)",
    "it": "Digiuni volontari (totale)",
    "es": "Ayunos voluntarios (total)"
  },
  "مفيش أدعية بالموقف ده.": {
    "en": "No duas with this situation.",
    "tr": "Bu durumda dua yok.",
    "it": "Nessuna du'a con questa situazione.",
    "es": "Ninguna du'a con esta situación."
  },
  "يوم الاستحقاق في الشهر": {
    "en": "Due day of the month",
    "tr": "Ayın vade günü",
    "it": "Giorno di scadenza nel mese",
    "es": "Día de vencimiento del mes"
  },
  "حدّد ميزانية الشهر تحت": {
    "en": "Set the month's budget below",
    "tr": "Ayın bütçesini aşağıda belirle",
    "it": "Imposta il budget del mese sotto",
    "es": "Fija el presupuesto del mes abajo"
  },
  "المعدّل اليومي المسموح": {
    "en": "Allowed daily average",
    "tr": "Günlük izin verilen ortalama",
    "it": "Media giornaliera consentita",
    "es": "Media diaria permitida"
  },
  "كمّل الجلسة ({a}/{b})": {
    "en": "Resume session ({a}/{b})",
    "tr": "Oturuma devam ({a}/{b})",
    "it": "Riprendi sessione ({a}/{b})",
    "es": "Continuar sesión ({a}/{b})"
  },
  "أيام القضاء المُدخلة": {
    "en": "Qada days entered",
    "tr": "Girilen kaza günleri",
    "it": "Giorni di qada inseriti",
    "es": "Días de qada introducidos"
  },
  "مفيش أدعية في الجلسة": {
    "en": "No duas in the session",
    "tr": "Oturumda dua yok",
    "it": "Nessuna du'a nella sessione",
    "es": "No hay du'as en la sesión"
  },
  "تجاوزت الميزانية بـ": {
    "en": "Over budget by",
    "tr": "Bütçe aşımı",
    "it": "Superato il budget di",
    "es": "Superado el presupuesto en"
  },
  "متبقٍّ من الميزانية": {
    "en": "Left from the budget",
    "tr": "Bütçeden kalan",
    "it": "Rimasto dal budget",
    "es": "Queda del presupuesto"
  },
  "ابدأ جلسة للمجموعة": {
    "en": "Start a session for the group",
    "tr": "Grup için oturum başlat",
    "it": "Avvia una sessione per il gruppo",
    "es": "Iniciar sesión para el grupo"
  },
  "ميزانية التصنيفات": {
    "en": "Category budgets",
    "tr": "Kategori bütçeleri",
    "it": "Budget per categoria",
    "es": "Presupuestos por categoría"
  },
  "مثال: أدعية السفر": {
    "en": "e.g. travel duas",
    "tr": "örn. yolculuk duaları",
    "it": "es. du'a di viaggio",
    "es": "p. ej. du'as de viaje"
  },
  "اعمل مجموعة الأول": {
    "en": "Create a group first",
    "tr": "Önce bir grup oluştur",
    "it": "Crea prima un gruppo",
    "es": "Crea primero un grupo"
  },
  "اكتب عنوان للدعاء": {
    "en": "Write a title for the dua",
    "tr": "Dua için bir başlık yaz",
    "it": "Scrivi un titolo per la du'a",
    "es": "Escribe un título para la du'a"
  },
  "مفيش أدعية محفوظة": {
    "en": "No saved duas",
    "tr": "Kayıtlı dua yok",
    "it": "Nessuna du'a salvata",
    "es": "No hay du'as guardadas"
  },
  "مفيش أيام قريبة.": {
    "en": "No nearby days.",
    "tr": "Yakında gün yok.",
    "it": "Nessun giorno vicino.",
    "es": "No hay días cercanos."
  },
  "اتسجّل الشهر ده": {
    "en": "Already logged this month",
    "tr": "Bu ay kaydedildi",
    "it": "Già registrato questo mese",
    "es": "Ya registrado este mes"
  },
  "دعاء {a} من {b}": {
    "en": "Dua {a} of {b}",
    "tr": "Dua {a} / {b}",
    "it": "Du'a {a} di {b}",
    "es": "Du'a {a} de {b}"
  },
  "ابدأ جلسة أدعية": {
    "en": "Start a dua session",
    "tr": "Dua oturumu başlat",
    "it": "Avvia una sessione di du'a",
    "es": "Iniciar sesión de du'as"
  },
  "معاملات متكررة": {
    "en": "Recurring transactions",
    "tr": "Tekrarlayan işlemler",
    "it": "Transazioni ricorrenti",
    "es": "Transacciones recurrentes"
  },
  "اكتب نص الدعاء": {
    "en": "Write the dua text",
    "tr": "Dua metnini yaz",
    "it": "Scrivi il testo della du'a",
    "es": "Escribe el texto de la du'a"
  },
  "اتضاف للمجموعة": {
    "en": "Added to the group",
    "tr": "Gruba eklendi",
    "it": "Aggiunto al gruppo",
    "es": "Añadido al grupo"
  },
  "المجموعة فاضية": {
    "en": "The group is empty",
    "tr": "Grup boş",
    "it": "Il gruppo è vuoto",
    "es": "El grupo está vacío"
  },
  "{n} دعاء محفوظ": {
    "en": "{n} saved duas",
    "tr": "{n} kayıtlı dua",
    "it": "{n} du'a salvate",
    "es": "{n} du'as guardadas"
  },
  "مثال: الإيجار": {
    "en": "e.g. rent",
    "tr": "örn. kira",
    "it": "es. affitto",
    "es": "p. ej. alquiler"
  },
  "مسجّل حاليًا:": {
    "en": "Currently logged:",
    "tr": "Şu an kayıtlı:",
    "it": "Attualmente registrato:",
    "es": "Registrado ahora:"
  },
  "اتمسح التسجيل": {
    "en": "Entry removed",
    "tr": "Kayıt silindi",
    "it": "Voce rimossa",
    "es": "Registro borrado"
  },
  "عنوان الدعاء…": {
    "en": "Dua title…",
    "tr": "Dua başlığı…",
    "it": "Titolo della du'a…",
    "es": "Título de la du'a…"
  },
  "فيمَ أُنفِق؟": {
    "en": "What was it for?",
    "tr": "Ne için?",
    "it": "Per cosa?",
    "es": "¿Para qué?"
  },
  "مواقف الدعاء": {
    "en": "Dua situations",
    "tr": "Dua durumları",
    "it": "Situazioni della du'a",
    "es": "Situaciones de la du'a"
  },
  "جلسة الأدعية": {
    "en": "Dua session",
    "tr": "Dua oturumu",
    "it": "Sessione di du'a",
    "es": "Sesión de du'as"
  },
  "مسجّلة قضاءً": {
    "en": "Logged as qada",
    "tr": "Kaza olarak kayıtlı",
    "it": "Registrati come qada",
    "es": "Registrados como qada"
  },
  "اتحفظ الدعاء": {
    "en": "Dua saved",
    "tr": "Dua kaydedildi",
    "it": "Du'a salvata",
    "es": "Du'a guardada"
  },
  "سجّل المستحق": {
    "en": "Log the due",
    "tr": "Vadesi geleni kaydet",
    "it": "Registra la scadenza",
    "es": "Registrar lo vencido"
  },
  "اتشال الدعاء": {
    "en": "Dua deleted",
    "tr": "Dua silindi",
    "it": "Du'a eliminata",
    "es": "Du'a eliminada"
  },
  "امسح التسجيل": {
    "en": "Clear the entry",
    "tr": "Kaydı sil",
    "it": "Cancella la voce",
    "es": "Borrar el registro"
  },
  "اكتب الدعاء…": {
    "en": "Write the dua…",
    "tr": "Duayı yaz…",
    "it": "Scrivi la du'a…",
    "es": "Escribe la du'a…"
  },
  "صمت تطوّعًا": {
    "en": "Fasted voluntarily",
    "tr": "Nafile oruç tuttum",
    "it": "Digiunato volontariamente",
    "es": "Ayuné voluntariamente"
  },
  "رصيد القضاء": {
    "en": "Qada balance",
    "tr": "Kaza bakiyesi",
    "it": "Saldo del qada",
    "es": "Saldo del qada"
  },
  "ضيف لمجموعة": {
    "en": "Add to a group",
    "tr": "Gruba ekle",
    "it": "Aggiungi a un gruppo",
    "es": "Añadir a un grupo"
  },
  "خلصت الجلسة": {
    "en": "Session finished",
    "tr": "Oturum bitti",
    "it": "Sessione finita",
    "es": "Sesión terminada"
  },
  "مصروف متكرر": {
    "en": "Recurring expense",
    "tr": "Tekrarlayan gider",
    "it": "Spesa ricorrente",
    "es": "Gasto recurrente"
  },
  "اتسجّل: {x}": {
    "en": "Logged: {x}",
    "tr": "Kaydedildi: {x}",
    "it": "Registrato: {x}",
    "es": "Registrado: {x}"
  },
  "اكتب المبلغ": {
    "en": "Enter the amount",
    "tr": "Tutarı gir",
    "it": "Inserisci l'importo",
    "es": "Escribe el importe"
  },
  "طريقة الدفع": {
    "en": "Payment method",
    "tr": "Ödeme yöntemi",
    "it": "Metodo di pagamento",
    "es": "Método de pago"
  },
  "ست من شوال": {
    "en": "Six of Shawwal",
    "tr": "Şevval'in altı günü",
    "it": "Sei di Shawwal",
    "es": "Seis de Shawwal"
  },
  "تم التسجيل": {
    "en": "Saved",
    "tr": "Kaydedildi",
    "it": "Registrato",
    "es": "Registrado"
  },
  "اتسجّل {n}": {
    "en": "{n} logged",
    "tr": "{n} kaydedildi",
    "it": "{n} registrato",
    "es": "{n} registrado"
  },
  "مصروف جديد": {
    "en": "New expense",
    "tr": "Yeni gider",
    "it": "Nuova spesa",
    "es": "Gasto nuevo"
  },
  "تجاوزت حد": {
    "en": "Over the limit by",
    "tr": "Sınır aşımı",
    "it": "Superato il limite di",
    "es": "Superado el límite en"
  },
  "آخر تسجيل": {
    "en": "Last entry",
    "tr": "Son kayıt",
    "it": "Ultima voce",
    "es": "Último registro"
  },
  "{n} عملية": {
    "en": "{n} entries",
    "tr": "{n} işlem",
    "it": "{n} voci",
    "es": "{n} movimientos"
  },
  "صمت قضاءً": {
    "en": "Fasted as qada",
    "tr": "Kaza orucu tuttum",
    "it": "Digiunato come qada",
    "es": "Ayuné como qada"
  },
  "يوم عرفة": {
    "en": "Day of Arafah",
    "tr": "Arefe günü",
    "it": "Giorno di Arafah",
    "es": "Día de Arafah"
  },
  "مجموعاتي": {
    "en": "My groups",
    "tr": "Gruplarım",
    "it": "I miei gruppi",
    "es": "Mis grupos"
  },
  "اكتب اسم": {
    "en": "Write a name",
    "tr": "Bir ad yaz",
    "it": "Scrivi un nome",
    "es": "Escribe un nombre"
  },
  "استخارة": {
    "en": "Istikhara",
    "tr": "İstihare",
    "it": "Istikhara",
    "es": "Istijara"
  },
  "التاريخ": {
    "en": "Date",
    "tr": "Tarih",
    "it": "Data",
    "es": "Fecha"
  },
  "المواقف": {
    "en": "Situations",
    "tr": "Durumlar",
    "it": "Situazioni",
    "es": "Situaciones"
  },
  "طلب علم": {
    "en": "Seeking knowledge",
    "tr": "İlim talebi",
    "it": "Ricerca del sapere",
    "es": "Búsqueda de conocimiento"
  },
  "يوم {d}": {
    "en": "day {d}",
    "tr": "gün {d}",
    "it": "giorno {d}",
    "es": "día {d}"
  },
  "عاشوراء": {
    "en": "Ashura",
    "tr": "Aşure",
    "it": "Ashura",
    "es": "Ashura"
  },
  "مواصلات": {
    "en": "Transport",
    "tr": "Ulaşım",
    "it": "Trasporti",
    "es": "Transporte"
  },
  "التصنيف": {
    "en": "Category",
    "tr": "Kategori",
    "it": "Categoria",
    "es": "Categoría"
  },
  "+ متكرر": {
    "en": "+ Recurring",
    "tr": "+ Tekrarlayan",
    "it": "+ Ricorrente",
    "es": "+ Recurrente"
  },
  "المبلغ": {
    "en": "Amount",
    "tr": "Tutar",
    "it": "Importo",
    "es": "Importe"
  },
  "السابق": {
    "en": "Previous",
    "tr": "Önceki",
    "it": "Precedente",
    "es": "Anterior"
  },
  "لا شيء": {
    "en": "Nothing",
    "tr": "Hiçbiri",
    "it": "Niente",
    "es": "Nada"
  },
  "اتسجّل": {
    "en": "Logged",
    "tr": "Kaydedildi",
    "it": "Registrato",
    "es": "Registrado"
  },
  "تحويل": {
    "en": "Transfer",
    "tr": "Havale",
    "it": "Bonifico",
    "es": "Transferencia"
  },
  "اتحفظ": {
    "en": "Saved",
    "tr": "Kaydedildi",
    "it": "Salvato",
    "es": "Guardado"
  },
  "بطاقة": {
    "en": "Card",
    "tr": "Kart",
    "it": "Carta",
    "es": "Tarjeta"
  },
  "إنهاء": {
    "en": "End",
    "tr": "Bitir",
    "it": "Termina",
    "es": "Terminar"
  },
  "موجود": {
    "en": "already there",
    "tr": "zaten var",
    "it": "già presente",
    "es": "ya está"
  },
  "اتحذف": {
    "en": "Deleted",
    "tr": "Silindi",
    "it": "Eliminato",
    "es": "Eliminado"
  },
  "تطوّع": {
    "en": "Voluntary",
    "tr": "Nafile",
    "it": "Volontario",
    "es": "Voluntario"
  },
  "متبقي": {
    "en": "left",
    "tr": "kalan",
    "it": "rimasti",
    "es": "restantes"
  },
  "محفظة": {
    "en": "Wallet",
    "tr": "Cüzdan",
    "it": "Portafoglio",
    "es": "Monedero"
  },
  "تاني": {
    "en": "Other",
    "tr": "Diğer",
    "it": "Altro",
    "es": "Otro"
  },
  "رجوع": {
    "en": "Back",
    "tr": "Geri",
    "it": "Indietro",
    "es": "Atrás"
  },
  "تم ✓": {
    "en": "Done ✓",
    "tr": "Tamam ✓",
    "it": "Fatto ✓",
    "es": "Hecho ✓"
  },
  "جلسة": {
    "en": "Session",
    "tr": "Oturum",
    "it": "Sessione",
    "es": "Sesión"
  },
  "منزل": {
    "en": "Home",
    "tr": "Ev",
    "it": "Casa",
    "es": "Casa"
  },
  "أخرى": {
    "en": "Other",
    "tr": "Diğer",
    "it": "Altro",
    "es": "Otra"
  },
  "شهري": {
    "en": "Monthly",
    "tr": "Aylık",
    "it": "Mensile",
    "es": "Mensual"
  },
  "ج.م": {
    "en": "EGP",
    "tr": "EGP",
    "it": "EGP",
    "es": "EGP"
  },
  "عمل": {
    "en": "Work",
    "tr": "İş",
    "it": "Lavoro",
    "es": "Trabajo"
  },
  "أكل": {
    "en": "Food",
    "tr": "Yemek",
    "it": "Cibo",
    "es": "Comida"
  },
  "بيت": {
    "en": "Home",
    "tr": "Ev",
    "it": "Casa",
    "es": "Casa"
  },
  "كرب": {
    "en": "Distress",
    "tr": "Sıkıntı",
    "it": "Angoscia",
    "es": "Angustia"
  },
  "كاش": {
    "en": "Cash",
    "tr": "Nakit",
    "it": "Contanti",
    "es": "Efectivo"
  },
  "شغل": {
    "en": "Work",
    "tr": "İş",
    "it": "Lavoro",
    "es": "Trabajo"
  },
  "سفر": {
    "en": "Travel",
    "tr": "Yolculuk",
    "it": "Viaggio",
    "es": "Viaje"
  },
  "مرض": {
    "en": "Illness",
    "tr": "Hastalık",
    "it": "Malattia",
    "es": "Enfermedad"
  },

});
