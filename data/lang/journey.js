/* Texts of the "How a message travels" picture (js/journey.js), in the four languages. */
(() => {
  if (!CQ.lang || !CQ.lang.en) return;
  const add = (l, title, intro, what, risk, fix, stops) => {
    const d = { 'journey.title': title, 'journey.intro': intro, 'journey.what': what, 'journey.risk': risk, 'journey.fix': fix };
    stops.forEach((s, i) => ['name', 'what', 'risk', 'fix'].forEach((k, j) => { d['journey.' + (i + 1) + '.' + k] = s[j]; }));
    Object.assign(CQ.lang[l], d);
  };
  add('en', 'How a message travels', 'Nour checks a bank account on a phone. Tap each stop to see what can go wrong there and how to defend it.', 'What happens', 'What can go wrong', 'Defense', [
    ['Phone', 'The banking app encrypts the request (scrambles it so only the bank can read it) before it leaves. This is called HTTPS.', 'Harmful software on the phone can see what you type before it is encrypted.', 'Install updates, take apps only from the official store, and lock the screen.'],
    ['Cell tower', 'The phone sends the request by radio to a nearby antenna.', 'A fake tower can trick phones into connecting to it, above all over the old 2G network.', 'HTTPS keeps the content unreadable. If your phone lets you, switch 2G off.'],
    ['Carrier', 'Your mobile company passes the request on. It can see which server you reach, not what you say.', 'SIM swap: a criminal talks the company into moving your number to their SIM card, then receives your SMS codes.', 'Use an authenticator app or a security key instead of SMS, and ask your company for an extra account code.'],
    ['Internet', 'The request crosses many routers and cables until it reaches the servers (computers that answer requests).', 'Someone on the way can read or change anything sent without encryption.', 'Use HTTPS and never click past a certificate warning.'],
    ['Bank', 'The bank server checks who you are and sends the answer back the same way.', 'A fake bank page (phishing) collects your password.', 'Open the app or type the address yourself, and turn on MFA (a second proof besides the password).']
  ]);
  add('fr', 'Le voyage d\'un message', 'Nour consulte son compte bancaire sur un téléphone. Touche chaque étape pour voir ce qui peut mal tourner et comment se défendre.', 'Ce qui se passe', 'Ce qui peut mal tourner', 'Défense', [
    ['Téléphone', 'L\'appli de la banque chiffre la demande (la brouille pour que seule la banque puisse la lire) avant son départ. C\'est le HTTPS.', 'Un logiciel malveillant sur le téléphone peut voir ce que tu tapes avant le chiffrement.', 'Installe les mises à jour, ne prends tes applis que sur la boutique officielle et verrouille l\'écran.'],
    ['Antenne', 'Le téléphone envoie la demande par radio à une antenne proche.', 'Une fausse antenne peut pousser des téléphones à s\'y connecter, surtout avec le vieux réseau 2G.', 'Le HTTPS garde le contenu illisible. Si ton téléphone le permet, désactive la 2G.'],
    ['Opérateur', 'Ta compagnie mobile transmet la demande. Elle voit quel serveur tu contactes, pas ce que tu dis.', 'SIM swap : un criminel persuade l\'opérateur de transférer ton numéro sur sa carte SIM, puis reçoit tes codes SMS.', 'Utilise une appli d\'authentification ou une clé de sécurité au lieu du SMS, et demande à ton opérateur un code de compte en plus.'],
    ['Internet', 'La demande traverse de nombreux routeurs et câbles jusqu\'aux serveurs (des ordinateurs qui répondent aux demandes).', 'Quelqu\'un en route peut lire ou modifier tout ce qui part sans chiffrement.', 'Utilise le HTTPS et ne passe jamais outre un avertissement de certificat.'],
    ['Banque', 'Le serveur de la banque vérifie qui tu es et renvoie la réponse par le même chemin.', 'Une fausse page de banque (hameçonnage) récupère ton mot de passe.', 'Ouvre l\'appli ou tape l\'adresse toi-même, et active le MFA (une deuxième preuve en plus du mot de passe).']
  ]);
  add('ar', 'كيف تسافر الرسالة', 'تتفقّد نور الحساب البنكي من الهاتف. اضغط على كل محطة لترى ما الذي قد يحدث فيها من مشاكل وكيف تحمي نفسك.', 'ماذا يحدث', 'ما الذي قد يحدث', 'الدفاع', [
    ['الهاتف', 'يشفّر تطبيق البنك الطلب (يبعثره حتى لا يقرأه إلا البنك) قبل أن يغادر الهاتف. يسمّى هذا HTTPS.', 'يستطيع برنامج ضار في الهاتف أن يرى ما تكتبه قبل تشفيره.', 'ثبّت التحديثات، ونزّل التطبيقات من المتجر الرسمي فقط، واقفل الشاشة.'],
    ['برج الاتصال', 'يرسل الهاتف الطلب بموجات الراديو إلى هوائي قريب.', 'قد يخدع برج مزيّف الهواتف فتتّصل به، خاصة عبر شبكة 2G القديمة.', 'يُبقي HTTPS المحتوى غير مقروء. وإن سمح هاتفك بذلك فأوقف شبكة 2G.'],
    ['مشغّل الشبكة', 'تمرّر شركة الهاتف الطلب. ترى أي خادم تقصد، لا ما تقوله.', 'تبديل شريحة SIM: يقنع مجرم الشركة بنقل رقمك إلى شريحته، فتصله رموز SMS الخاصة بك.', 'استعمل تطبيق مصادقة أو مفتاح أمان بدل SMS، واطلب من الشركة رمزًا إضافيًا لحسابك.'],
    ['الإنترنت', 'يعبر الطلب موجّهات وكابلات كثيرة حتى يصل إلى الخوادم (حواسيب تجيب عن الطلبات).', 'يستطيع من يقف في الطريق أن يقرأ أو يغيّر كل ما يُرسل دون تشفير.', 'استعمل HTTPS ولا تتجاوز أبدًا تحذير الشهادة.'],
    ['البنك', 'يتحقّق خادم البنك من هويتك ويعيد الجواب من الطريق نفسه.', 'صفحة بنك مزيّفة (تصيّد) تجمع كلمة مرورك.', 'افتح التطبيق أو اكتب العنوان بنفسك، وفعّل MFA\u200f (إثبات ثانٍ إضافةً إلى كلمة المرور).']
  ]);
  add('tn', 'كيفاش تسافر الرسالة', 'نور تثبّت في الكونت البنكي من التليفون. انزل على كل محطة باش تشوف شنوّة ينجم يصير فيها وكيفاش تحمي روحك.', 'شنوّة يصير', 'شنوّة ينجم يصير بالغالط', 'الحماية', [
    ['التليفون', 'أبليكاسيون البنكة تشفّر الطلب (تخلّطو باش ما يقراه كان البنكة) قبل ما يخرج. اسمها HTTPS.', 'برنامج خايب في التليفون ينجم يشوف اللي تكتب فيه قبل ما يتشفّر.', 'اعمل الميزاجور، هبّط الأبليكاسيونات كان من الستور الرسمي، وسكّر الإيكرون بكود.'],
    ['الأنتان', 'التليفون يبعث الطلب بالراديو لأنتان قريبة.', 'أنتان مزيّفة تنجم تخدع التليفونات باش تتكونكتا بيها، خاصة في ريزو 2G القديم.', 'HTTPS يخلّي المحتوى ما يتقراش. وإذا تليفونك يسمحلك، طفّي 2G.'],
    ['الأوبيراتور', 'شركة التليفون تعدّي الطلب. تشوف لأنهي سيرفور ماشي، أما ما تشوفش شنوّة تقول.', 'تبديل السيم: مجرم يقنع الشركة تحوّل نومروك لكارت SIM متاعو، ويولّيو كودات SMS يوصلولو هو.', 'استعمل أبليكاسيون مصادقة ولا كلي أمان عوض SMS، واطلب من الأوبيراتور كود زايد للكونت.'],
    ['الأنترنت', 'الطلب يتعدّى على برشة روتورات وكابلات حتى يوصل للسيرفورات (أورديناتورات تجاوب على الطلبات).', 'أي واحد في الثنية ينجم يقرا ولا يبدّل أي حاجة تتبعث من غير تشفير.', 'استعمل HTTPS وعمرك ما تتعدّى على تنبيه متاع سرتيفيكا.'],
    ['البنكة', 'سيرفور البنكة يثبّت شكونك ويرجّعلك الجواب من نفس الثنية.', 'صفحة بنكة مزيّفة (فيشينغ) تلمّ المو دو باس متاعك.', 'حلّ الأبليكاسيون ولا اكتب الأدريسة وحدك، وشعّل MFA\u200f (إثبات ثاني زيادة على المو دو باس).']
  ]);
  Object.assign(CQ.lang.en, {"journey.open":"Watch the journey","journey.back":"Back","journey.next":"Next","journey.play":"Play","journey.pause":"Pause","journey.on":"Defense is on","journey.off":"Defense is off","journey.plain":"Message not protected","journey.sealed":"Protected","journey.foe":"Attacker"});
  Object.assign(CQ.lang.fr, {"journey.open":"Voir le voyage","journey.back":"Retour","journey.next":"Suivant","journey.play":"Lire","journey.pause":"Pause","journey.on":"Défense activée","journey.off":"Défense désactivée","journey.plain":"Message non protégé","journey.sealed":"Protégé","journey.foe":"Attaquant"});
  Object.assign(CQ.lang.ar, {"journey.open":"شاهد الرحلة","journey.back":"السابق","journey.next":"التالي","journey.play":"تشغيل","journey.pause":"إيقاف مؤقت","journey.on":"الدفاع مفعّل","journey.off":"الدفاع معطّل","journey.plain":"رسالة غير محمية","journey.sealed":"محمية","journey.foe":"المهاجم"});
  Object.assign(CQ.lang.tn, {"journey.open":"تفرّج في الرحلة","journey.back":"اللي قبل","journey.next":"اللي بعد","journey.play":"شغّل","journey.pause":"وقّف","journey.on":"الحماية مشعولة","journey.off":"الحماية مطفية","journey.plain":"ميساج موش محمي","journey.sealed":"محمي","journey.foe":"المهاجم"});
})();
