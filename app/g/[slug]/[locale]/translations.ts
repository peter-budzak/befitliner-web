import { createHash } from "node:crypto";

// Server-side snapshot, keyed by gym ID, field group and exact source text.
// A changed source falls back to the original. No extra database lookups.
const languages = ["en", "de", "es", "fr", "zh-Hans"];
const snapshot: Record<string, [string,string,string,string,string]> = {
  "a03c29ff24329c8eacbaa9e6a01e10ad6aa46806894b3626fa785c2ac9fefe68": ["Train in Spišská Belá before work, in the evening or at weekends. ŠK FITKO has free weights, strength machines and cardio equipment. Open the door with your phone.","Trainiere in Spišská Belá vor der Arbeit, abends oder am Wochenende. Im ŠK FITKO erwarten dich freie Gewichte, Kraft- und Cardiogeräte. Die Tür öffnest du mit dem Handy.","Entrena en Spišská Belá antes de trabajar, por la tarde o el fin de semana. En ŠK FITKO encontrarás pesas libres, máquinas de fuerza y equipos de cardio. Abre la puerta con el móvil.","Entraîne-toi à Spišská Belá avant le travail, le soir ou le week-end. Chez ŠK FITKO, tu trouveras des poids libres, des machines de musculation et des appareils de cardio. Ouvre la porte avec ton téléphone.","无论是上班前、晚上还是周末，都可以来 Spišská Belá 的 ŠK FITKO 健身。这里有自由重量区、力量训练器械和有氧设备，用手机就能开门。"],
  "48c6426d25c7994f4f1e588a3b2b377eb699853575a824818c6828ad3746f222": ["Download Fitliner and select ŠK FITKO","Lade Fitliner herunter und wähle ŠK FITKO aus","Descarga Fitliner y selecciona ŠK FITKO","Télécharge Fitliner et sélectionne ŠK FITKO","下载 Fitliner，选择 ŠK FITKO"],
  "bedde3108091f4012e4ec4aa7d29499a1e52c30989ef40c9bd33cb38c422bd21": ["Get your membership approved before your first payment","Lass deine Mitgliedschaft vor der ersten Zahlung bestätigen","Solicita la aprobación de tu inscripción antes del primer pago","Fais valider ton inscription avant ton premier paiement","首次付款前，请先获得会员资格审批"],
  "16e3e891d31e77b25c168e660f5997f0363032e4bf0c8d3580fc6ba8324c79fc": ["After paying, turn on Bluetooth and open the door in the app","Schalte nach der Zahlung Bluetooth ein und öffne die Tür in der App","Tras pagar, activa el Bluetooth y abre la puerta desde la app","Après le paiement, active le Bluetooth et ouvre la porte dans l’appli","付款后，打开蓝牙，用应用开门"],
  "16dbdaa076ec3bcbb24713dbb28172aca6e2c6b1cc30cde26a6bded4481da7a1": ["Single entry","Einzeleintritt","Entrada individual","Entrée à l’unité","单次入场"],
  "5c15151e0e834f20265cd78018c576e972ee9366aa132a58fd39ce54d5770b7d": ["One entry, valid until midnight.","Ein Eintritt, gültig bis Mitternacht.","Una entrada válida hasta medianoche.","Une entrée valable jusqu’à minuit.","可入场一次，有效期至当晚午夜。"],
  "a7ae4d0f4162b48b01ca279553e4be81227ecfbf1f04b13ffa84e39c50fdea78": ["Monthly pass · 9 am–3 pm","Monatskarte · 9–15 Uhr","Pase mensual · 9:00–15:00","Abonnement mensuel · 9 h – 15 h","月卡 · 9:00–15:00"],
  "0908e010425d74b3f9e3301ae4edec8d0902aa099fd3d9805116022ef6d0651a": ["Train between 9 am and 3 pm.","Trainiere zwischen 9 und 15 Uhr.","Entrena entre las 9:00 y las 15:00.","Entraîne-toi entre 9 h et 15 h.","训练时段为上午 9 点至下午 3 点。"],
  "6ab1d07ac80e35bef36538e6842fdc9955feb1fb00617dd40c3e2b5e83864bb4": ["24/7 monthly pass","Monatskarte 24/7","Pase mensual 24/7","Abonnement mensuel 24 h/24 et 7 j/7","全天候月卡"],
  "334034b30f4474df6318cbe8a4e9e83cd1ebbe3c7adf4c711b5432f7fd73088a": ["Round-the-clock access for 30 days.","30 Tage lang rund um die Uhr trainieren.","Acceso las 24 horas durante 30 días.","Accès 24 h/24 pendant 30 jours.","30 天内全天开放，随时可入场。"],
  "10d645295575771c032e279f2674360679b1df792f55b9c57b880b375b1ff024": ["Annual membership","Jahresmitgliedschaft","Abono anual","Abonnement annuel","年卡"],
  "0b6c1d65c399c4a52e9bdbd712f924ca766626e08bf5f60a5b5a03138f61d1b2": ["€29.17 a month. Save €70 over 12 months compared with a monthly pass.","29,17 € pro Monat. In 12 Monaten sparst du 70 € gegenüber der Monatskarte.","29,17 € al mes. Ahorras 70 € en 12 meses frente al pase mensual.","29,17 € par mois. Sur 12 mois, tu économises 70 € par rapport à l’abonnement mensuel.","平均每月 29.17 欧元。与按月购买相比，12 个月共节省 70 欧元。"],
  "ecfdd073bd376ed2c99f1168d02d2e43ef49ef141921067f722ddec49aa3f512": ["10 months + 2 free","10 Monate + 2 gratis","10 meses + 2 gratis","10 mois + 2 offerts","买 10 个月送 2 个月"],
  "00807b2d675052d786a36e02a9afbee11ed27c2003709919abeb95c03e35ea83": ["Free weights","Freie Gewichte","Pesas libres","Poids libres","自由重量器械"],
  "3f09cb99554638a94d854b5e0b0c63e1c6d5fe4fe0e8348b4c394a7189aa1b8a": ["Strength machines","Kraftgeräte","Máquinas de fuerza","Machines de musculation","力量训练器械"],
  "ab69071afbce49d0b37bd4c55f8f435a3026a41515b9bfa31894bcc998ec458d": ["Cardio","Cardio","Cardio","Cardio","有氧训练"],
  "9c3907c617fabc2f8ef502ddd073c8b58f47d16487013e50fb7bf4de30efb073": ["Changing rooms","Umkleiden","Vestuarios","Vestiaires","更衣室"],
  "7fc87ffee45da791bd604996952a548f1a117da95c211f2073d434fd7642bf6b": ["Phone entry","Zutritt per Handy","Acceso con el móvil","Accès par téléphone","手机开门"],
  "1d98c28aa9c01dde6f94f49d27c7ab6bb78cde86eafd0b4cf99255d6a6aeaca7": ["How do I get into ŠK FITKO for the first time?","Wie komme ich beim ersten Besuch ins ŠK FITKO?","¿Cómo entro en ŠK FITKO por primera vez?","Comment entrer chez ŠK FITKO pour la première fois ?","第一次来 ŠK FITKO，怎么入场？"],
  "6b6049de9e58734461a20959941a2a88268a07a12a5a780ce2c4816afce15ab9": ["Select ŠK FITKO in the Fitliner app. Before your first payment, call the number in the contact section and ask for membership approval.","Wähle ŠK FITKO in der Fitliner-App aus. Ruf vor der ersten Zahlung die Nummer unter „Kontakt“ an und bitte um Freischaltung deiner Mitgliedschaft.","Selecciona ŠK FITKO en la app Fitliner. Antes del primer pago, llama al número que figura en «Contacto» y solicita que aprueben tu inscripción.","Sélectionne ŠK FITKO dans l’appli Fitliner. Avant ton premier paiement, appelle le numéro indiqué dans la rubrique « Contact » pour faire valider ton inscription.","在 Fitliner 应用中选择 ŠK FITKO。首次付款前，请拨打“联系方式”中的电话，申请会员资格审批。"],
  "b891bb3c5fc3df332e96ed7af61369c0be75d32a922c83328668c1f178499096": ["Can I train at night?","Kann ich auch nachts trainieren?","¿Puedo entrenar por la noche?","Puis-je m’entraîner la nuit ?","夜间也可以训练吗？"],
  "fdbb2485ce826a9731957190217dc608ebf68c5eaa29136569764bb8e9ce0dfb": ["Yes, with an active 24/7 membership. The discounted 9 am–3 pm pass is only valid during those hours.","Ja, mit einer aktiven 24/7-Mitgliedschaft. Die vergünstigte Karte für 9–15 Uhr gilt nur in diesem Zeitraum.","Sí, con un abono 24/7 activo. El pase de tarifa reducida solo es válido de 9:00 a 15:00.","Oui, avec un abonnement 24 h/24 et 7 j/7 en cours de validité. Le forfait à tarif réduit est valable uniquement de 9 h à 15 h.","可以，持有效的全天候会员卡即可。优惠时段卡仅限 9:00 至 15:00 使用。"],
  "26b9f99462d52570964a8e82700614aa7a233d97b64b68a1aa54a95ae815e8c2": ["How do I open the door?","Wie öffne ich die Tür?","¿Cómo abro la puerta?","Comment ouvrir la porte ?","怎么开门？"],
  "0680d4fdd883322dd0377278dfc2f223ef801c740d4af1e135ee12055c5e0160": ["At the entrance, turn on Bluetooth and tap “Open doors” in the Fitliner app.","Schalte am Eingang Bluetooth ein und tippe in der Fitliner-App auf „Tür öffnen“.","Activa el Bluetooth en la entrada y pulsa «Abrir puerta» en la app Fitliner.","À l’entrée, active le Bluetooth et appuie sur « Ouvrir la porte » dans l’appli Fitliner.","到达入口后，打开蓝牙，在 Fitliner 应用中点击“开门”。"],
  "c9f028a0b703af99c54b8425219f0f7ed38b01fcce022c33ba89cf6da12751c0": ["I’m a Level 1 personal trainer. Send me a message or book a session directly. 💪","Ich bin Personal Trainer der Stufe 1. Schreib mir oder buche direkt einen Termin. 💪","Soy entrenador personal de nivel 1. Escríbeme o reserva una sesión directamente. 💪","Je suis coach personnel de niveau 1. Écris-moi ou réserve directement une séance. 💪","我是一级私人教练。可以给我发消息，也可以直接预约课程。💪"],
  "b53f4632fb8112c2577012b3846135160c1b188fdd89f1279e4f7d66c2d26d4f": ["9 months + 3 free","9 Monate + 3 gratis","9 meses + 3 gratis","9 mois + 3 offerts","买 9 个月送 3 个月"],
  "114b9985975bf2977d3a2967e91cc1034638c4d403191aaa5098bc3ca7b4514e": ["Get an annual pass for just €315 by the end of the month.","Hol dir bis Monatsende die Jahreskarte für nur 315 €.","Compra tu pase anual por solo 315 € antes de que termine el mes.","Profite de l’abonnement annuel à seulement 315 € jusqu’à la fin du mois.","本月底前购买年卡，仅需 315 欧元。"],
  "c9abd1d6f81f267474dbc34c93e795f487eec27314e111269812acc2d8c96122": ["Buy for €315","Für 315 € kaufen","Comprar por 315 €","Acheter pour 315 €","315 欧元购买"],
  "278500cf07a49ffe69ae51e830eba9239a89f651ef2a2589679b873e1511fe50": ["Highly recommended!","Sehr zu empfehlen!","¡Lo recomiendo!","Je recommande !","推荐！"],
  "689cb41f8f693f4399487dc6808f0ab0c6c08e6d354e97e30f53144d763a36a8": ["Very well-equipped gym, nice atmosphere, clean and well maintained. I’ve been to many gyms in my ten years of training, but I’m sticking with this one. I recommend it to everyone!","Sehr gut ausgestattetes Studio, angenehme Atmosphäre, sauber und gepflegt. In zehn Jahren Training war ich in vielen Studios, aber hier bleibe ich. Kann ich allen empfehlen!","Gimnasio muy bien equipado, buen ambiente, limpio y cuidado. En diez años de entrenamiento he pasado por muchos gimnasios, pero me quedo con este. ¡Se lo recomiendo a todo el mundo!","Salle très bien équipée, ambiance agréable, propre et bien entretenue. En dix ans d’entraînement, j’ai fréquenté beaucoup de salles, mais je reste dans celle-ci. Je la recommande à tout le monde !","设备很齐全，气氛好，干净又整洁。健身十年来我去过很多健身房，但决定留在这家。推荐给大家！"],
  "89b2e70d6ea818752fa07d36dabffe23035e5f27df9db3aea09c5a1127da4839": ["Happy with it","Zufrieden","Muy a gusto","Ça me plaît","很满意"],
  "66f7bb712b03f131da3125d1ba05d8b465bc8522ec05d39d433c3ac3f77e9ec0": ["Open 24/7, lots of machines, always something new and a nice atmosphere. :)","Rund um die Uhr offen, viele Geräte, immer etwas Neues und eine schöne Atmosphäre. :)","Abierto 24/7, muchas máquinas, siempre hay algo nuevo y buen ambiente. :)","Ouvert 24 h/24 et 7 j/7, beaucoup de machines, toujours des nouveautés et une ambiance sympa. :)","全天开放，器械多，总有新东西，环境也不错。:)"],
  "5c9b74bf4da71c00d33b4e8bbda2ab21b63efb35c6dfd615d12b42a1deb282e5": ["Great gym","Tolles Studio","Muy buen gimnasio","Super salle","很棒的健身房"],
  "cc6ed05c7cc666a4348110f51566b26037ce18edd724621dd08286ad5b6e2c2f": ["I love that the gym is open 24/7… No reception desk, just use the app and train whenever you like, no waiting.","Super, dass das Studio rund um die Uhr offen ist … ohne Empfang, einfach per App jederzeit trainieren, ohne zu warten.","Me encanta que abra 24/7… Sin recepción, entras con la app y entrenas cuando quieras, sin esperas.","C’est génial que la salle soit ouverte 24 h/24 et 7 j/7… Pas d’accueil, tu passes par l’appli et tu t’entraînes quand tu veux, sans attendre.","健身房全天开放真好……不用经过前台，随时用应用进来训练，不用等。"],
  "c656ee292d53bf004b7475bfc24dbbc5f8c4aacc0411d4b34515bbb454c7c512": ["Top-notch","Top","Excelente","Au top","一流"],
  "cadb2ff2b367a6c9a84916332fd6c1b35819fe909c830c30d10639d98147dd59": ["New machines, nice atmosphere, 24/7 access","Neue Geräte, angenehme Atmosphäre, rund um die Uhr zugänglich","Máquinas nuevas, buen ambiente, acceso las 24 horas","Machines neuves, ambiance agréable, accès 24 h/24","器械新，环境舒适，全天都能进"],
  "963524d4f80555d4e21e47120dc121fa1888095309d49793d89e0472be512819": ["Absolutely brilliant","Einfach spitze","De lo mejor","Vraiment au top","特别棒"],
  "7ec38c6fc31f09be251367c892ed232b971bf099799781bac20dd541026a999b": ["I’m happy here. It’s great that it’s open 24/7.","Bin zufrieden. Rund um die Uhr geöffnet ist super.","Estoy contenta. Que abra 24/7 es genial.","Je suis contente. L’accès 24 h/24 et 7 j/7, c’est super.","很满意，全天开放太好了。"],
  "cacfa288820a8574e5e24438d119e37bbb8b285ed61441b2ee6c44c64de681a6": ["Great","Super","Genial","Super","很棒"],
  "1c8b67169f52c4cc107aa047294a8f898cd6592df72b818617f298808c2a4e34": ["I like it here","Mir gefällt es hier","Me gusta este sitio","J’aime bien cet endroit","我喜欢这里"],
  "abfce1b87b10b91f9667a4e419d50a6bbe2a78d5658f3111b43db370474aa2eb": ["It’s great here","Hier ist es super","Aquí se está genial","C’est super ici","这里很棒"],
  "a48b90c40bd5cac62bc44b8262e863c423ca3364dcc9efaf27a83dbf8f426b74": ["It’s good, I like it","Ist in Ordnung, gefällt mir","Está bien, me gusta","C’est bien, ça me plaît","还不错，我喜欢"],
  "58619eb7363323e9d0da787f70b8d0a4bab3af195da69b9455df027d6db8678d": ["I like this gym","Mir gefällt das Studio","Me gusta el gimnasio","J’aime bien cette salle","我喜欢这家健身房"],
  "9bf22fe2b48edb598e0958a9cb1b33eaef9cf4c8c19d1b7626a303cb5f868303": ["Still missing machines for glutes","Es fehlen noch Geräte fürs Gesäß","Aún faltan máquinas para glúteos","Il manque encore des machines pour les fessiers","还缺练臀的器械"],
  "6b6717694a0b2ff713b6023d6578b526d01b18f0eaf8e6bb1150baf6dcbfaadb": ["Test","Test","Prueba","Test","测试"],
  "b475eb1f4dc56e3d71644b4eb9f8562bff8327eda03ba0f718bfea33c79ed0e5": ["It’s good, I really like it","Ist in Ordnung, gefällt mir sehr gut","Está bien, me gusta mucho","C’est bien, ça me plaît beaucoup","还不错，我很喜欢"],
  "23ebbb03d7ed6afed980346bf1f2feae87313c825ffdb98cff1270455c346f61": ["Great","Super","Genial","Super","很棒"],
  "d99b27a41ac573b72c727ff5b03ee6869f262d363c9fcc72b7b42a0713148d69": ["Great gym, I like it here","Super Studio, mir gefällt es hier","Muy buen gimnasio, me gusta estar aquí","Super salle, je m’y plais","健身房很棒，我喜欢这里"],
};

export function translator(gym: string, locale: string) {
  const index = languages.indexOf(locale);
  function lookup(group: string, source: string) {
    if (index < 0 || !source) return;
    const key = createHash("sha256").update([gym, group, source].join("|")).digest("hex");
    return snapshot[key]?.[index];
  }
  return {
    site: (value: string) => lookup("site", value) ?? value,
    bio: (value: string) => lookup("bio", value) ?? value,
    offer: (value: string) => lookup("offer", value) ?? value,
    review(title: string, body: string) {
      const translated = lookup("review", JSON.stringify(["body", title, body]));
      return {
        title: lookup("review", JSON.stringify(["title", title, body])) ?? title,
        body: translated ?? body,
        note: translated ? ["Translated from Slovak", "Aus dem Slowakischen übersetzt", "Traducción del eslovaco", "Traduit du slovaque", "译自斯洛伐克语"][index] : null,
      };
    },
  };
}

const labels = {
  sk: ["Aktuálna akcia","Momentálne nemáme zverejnenú akciu","Otvoriť ponuku permanentiek","Aplikácia sa neotvorila? Inštalácia a pomoc","Kúpiť permanentku","Otvor Fitliner a vyber si permanentku tohto gymu. Cenu a nákup potvrdíš v aplikácii.","Otvoriť permanentky v aplikácii","Ak sa aplikácia neotvorí, nainštaluj alebo aktualizuj Fitliner a potom sa vráť na túto stránku. Ak si na počítači, otvor tento odkaz na telefóne.","Ak gym nemá dostupné permanentky, kontaktuj priamo gym."],
  en: ["Current offer","No current offer","View memberships","App did not open? Installation and help","Buy a membership","Open Fitliner and choose a membership for this gym. Confirm the price and purchase in the app.","Open memberships in the app","If the app doesn’t open, install or update Fitliner, then return to this page. If you’re on a computer, open this link on your phone.","If no memberships are available, contact the gym directly."],
  de: ["Aktuelles Angebot","Derzeit gibt es kein Angebot","Mitgliedschaften ansehen","App öffnet sich nicht? Installation und Hilfe","Mitgliedschaft kaufen","Öffne Fitliner und wähle eine Mitgliedschaft für dieses Studio. Bestätige Preis und Kauf in der App.","Mitgliedschaften in der App öffnen","Falls sich die App nicht öffnet, installiere oder aktualisiere Fitliner und kehre dann hierher zurück. Am Computer? Öffne diesen Link auf deinem Handy.","Wenn keine Mitgliedschaften verfügbar sind, kontaktiere das Studio direkt."],
  es: ["Oferta actual","No hay ofertas en este momento","Ver abonos","¿No se ha abierto la app? Instalación y ayuda","Comprar un abono","Abre Fitliner y elige un abono para este gimnasio. Confirma el precio y la compra en la app.","Ver abonos en la app","Si la app no se abre, instala o actualiza Fitliner y vuelve a esta página. Si estás en un ordenador, abre este enlace en el móvil.","Si no hay abonos disponibles, contacta directamente con el gimnasio."],
  fr: ["Offre actuelle","Aucune offre en ce moment","Voir les abonnements","L’appli ne s’ouvre pas ? Installation et aide","Acheter un abonnement","Ouvre Fitliner et choisis un abonnement pour cette salle. Confirme le prix et l’achat dans l’appli.","Voir les abonnements dans l’appli","Si l’appli ne s’ouvre pas, installe ou mets à jour Fitliner puis reviens ici. Si tu es sur un ordinateur, ouvre ce lien sur ton téléphone.","Si aucun abonnement n’est disponible, contacte directement la salle."],
  "zh-Hans": ["当前优惠","暂无优惠","查看会员方案","应用未打开？安装与帮助","购买会员卡","打开 Fitliner，选择这家健身房的会员方案，在应用中确认价格并购买。","在应用中查看会员方案","如果应用没有打开，请安装或更新 Fitliner，然后返回此页。如果你正在使用电脑，请用手机打开此链接。","如果没有可选的会员方案，请直接联系健身房。"],
};

export function checkout(locale: string) {
  const lang = Object.hasOwn(labels, locale) ? locale as keyof typeof labels : "sk";
  const [offer, empty, view, help, buy, instructions, open, install, contact] = labels[lang];
  return {lang, offer, empty, view, help, buy, instructions, open, install, contact};
}
