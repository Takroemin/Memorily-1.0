import { assetUrl } from '../lib/apiUrl';
import { CategoryId, CategoryMeta, LifeQuestion } from '../types';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'childhood',
    title: 'Vroege Jeugd & Familiewortels',
    episodeTitle: 'Aflevering 1 · Vroege Jeugd & Familiewortels',
    subtitle: 'Eerste herinneringen, het ouderlijk huis, familietradities en kinderdromen.',
    episodeNumber: 1,
    coverImage: assetUrl('/src/assets/images/cartoon_chapter_childhood_1797022557647.jpg'),
    accentHex: '#3E6B58',
  },
  {
    id: 'teen_years',
    title: 'Schooltijd & Tienerjaren',
    episodeTitle: 'Aflevering 2 · Schooltijd & Tienerjaren',
    subtitle: 'Eerste schooldag, beste vrienden, muziek, eerste baantje en puberavonturen.',
    episodeNumber: 2,
    coverImage: assetUrl('/src/assets/images/cartoon_chapter_teens_1797022557442.jpg'),
    accentHex: '#5C5470',
  },
  {
    id: 'adulthood_love_career',
    title: 'Volwassenheid, Liefde & Carrière',
    episodeTitle: 'Aflevering 3 · Volwassenheid, Liefde & Carrière',
    subtitle: 'Op jezelf wonen, loopbaan, liefde, vriendschappen en bijzondere reizen.',
    episodeNumber: 3,
    coverImage: assetUrl('/src/assets/images/cartoon_chapter_adulthood_1797022558386.jpg'),
    accentHex: '#8C3B4A',
  },
  {
    id: 'family_life',
    title: 'Thuis, Naasten & Dierbare Momenten',
    episodeTitle: 'Aflevering 4 · Thuis, Naasten & Dierbare Momenten',
    subtitle: 'Je eigen plek, geliefden en gezin, tradities, vakanties en trotse momenten.',
    episodeNumber: 4,
    coverImage: assetUrl('/src/assets/images/cartoon_chapter_family_1797022558799.jpg'),
    accentHex: '#7A5438',
  },
  {
    id: 'wisdom_legacy',
    title: 'Reflecties, Favorieten & Wijsheid',
    episodeTitle: 'Aflevering 5 · Reflecties, Favorieten & Wijsheid',
    subtitle: 'Levenslessen, favorieten, kernwaarden en wensen voor de toekomst.',
    episodeNumber: 5,
    coverImage: assetUrl('/src/assets/images/cartoon_chapter_wisdom_1797022559057.jpg'),
    accentHex: '#3D5A6C',
  },
];

export const LIFE_QUESTIONS: LifeQuestion[] = [
  // Deel I: Vroege Jeugd & Familiewortels (1 - 20)
  {
    id: 1,
    categoryId: 'childhood',
    prompt: 'Waar en wanneer ben je geboren, en welke verhalen heb je gehoord over de dag dat je ter wereld kwam?',
    followUpHint: 'Vertel over de plek, het tijdstip en hoe je ouders die dag beleefden.',
  },
  {
    id: 2,
    categoryId: 'childhood',
    prompt: 'Hoe hebben je ouders jouw naam gekozen, en waren er nog andere namen die ze overwogen?',
    followUpHint: 'Ben je vernoemd naar een familielid of had je naam een bijzondere betekenis?',
  },
  {
    id: 3,
    categoryId: 'childhood',
    prompt: 'Wat is je allereerste jeugdherinnering?',
    followUpHint: 'Beschrijf waar je was, wat je zag of hoe dat moment voelde.',
  },
  {
    id: 4,
    categoryId: 'childhood',
    prompt: 'Hoe zag, klonk en rook het huis en de buurt waarin je opgroeide?',
    followUpHint: 'Loop in gedachten door de voordeur, de keuken of de straat van vroeger.',
  },
  {
    id: 5,
    categoryId: 'childhood',
    prompt: 'Hoe zag je kinderkamer eruit, en deelde je die met iemand?',
    followUpHint: 'Denk aan de posters aan de muur, het beddengoed of het uitzicht uit het raam.',
  },
  {
    id: 6,
    categoryId: 'childhood',
    prompt: 'Hoe zou je het karakter en de favoriete bezigheden van je moeder omschrijven toen je jong was?',
    followUpHint: 'Deel haar gewoontes, stem of kleine gebaren van zorg en liefde.',
  },
  {
    id: 7,
    categoryId: 'childhood',
    prompt: 'Hoe zou je het karakter van je vader omschrijven en wat deed hij voor de kost?',
    followUpHint: 'Wat voor werk deed hij en wat herinner je je aan zijn aanwezigheid thuis?',
  },
  {
    id: 8,
    categoryId: 'childhood',
    prompt: 'Welke herinneringen heb je aan je grootouders of overgrootouders?',
    followUpHint: 'Deel een mooi moment waarop jullie samen tijd doorbrachten.',
  },
  {
    id: 9,
    categoryId: 'childhood',
    prompt: 'Hoe zag een typisch familiediner bij jullie thuis eruit, en wat waren je lievelingsgerechten?',
    followUpHint: 'Wie kookte er en wat maakte die maaltijden aan tafel zo speciaal?',
  },
  {
    id: 10,
    categoryId: 'childhood',
    prompt: 'Welke klusjes of verantwoordelijkheden had je als kind in huis?',
    followUpHint: 'Denk aan afwassen, boodschappen halen of helpen in de tuin.',
  },
  {
    id: 11,
    categoryId: 'childhood',
    prompt: 'Welke spelletjes, speelgoed of buitenavonturen hielden je urenlang bezig?',
    followUpHint: 'Denk aan lange zomermiddagen buiten of knusse regenachtige dagen binnen.',
  },
  {
    id: 12,
    categoryId: 'childhood',
    prompt: 'Had je een favoriet huisdier in je jeugd, en hoe heette het en wat was zijn karakter?',
    followUpHint: 'Vertel over een grappige streek of gewoonte van dat dier.',
  },
  {
    id: 13,
    categoryId: 'childhood',
    prompt: 'Naar welke familietradities, verjaardagen of feestdagen keek je elk jaar het meest uit?',
    followUpHint: 'Haal de geuren, muziek en kleine verrassingen van vroeger terug.',
  },
  {
    id: 14,
    categoryId: 'childhood',
    prompt: 'Ging je gezin op zomervakantie of dagjes uit, en waar gingen jullie dan naartoe?',
    followUpHint: 'Hoe reisden jullie erheen en wat gebeurde er onderweg?',
  },
  {
    id: 15,
    categoryId: 'childhood',
    prompt: 'Wie was je favoriete familielid buiten je eigen gezin, en wat maakte diegene zo bijzonder?',
    followUpHint: 'Een oom, tante, neef of nicht met wie je een speciale band had.',
  },
  {
    id: 16,
    categoryId: 'childhood',
    prompt: 'Welke regel van je ouders herinner je je vandaag de dag nog levendig?',
    followUpHint: 'Was je het daar toen mee eens of pas veel later?',
  },
  {
    id: 17,
    categoryId: 'childhood',
    prompt: 'Was je een verlegen kind, een uitgesproken kind, of iets daartussenin?',
    followUpHint: 'Vertel een klein verhaal dat jouw karakter als kind goed samenvat.',
  },
  {
    id: 18,
    categoryId: 'childhood',
    prompt: 'Wat was je grootste angst als kind, en hoe ben je er uiteindelijk overheen gegroeid?',
    followUpHint: 'Wie of wat hielp je om moediger te worden?',
  },
  {
    id: 19,
    categoryId: 'childhood',
    prompt: 'Wat is een grappig verhaal uit je jeugd dat je familie nog steeds graag navertelt?',
    followUpHint: 'Wat gebeurde er en waarom moet iedereen er nog steeds om lachen?',
  },
  {
    id: 20,
    categoryId: 'childhood',
    prompt: 'Als je één middag uit je jeugd opnieuw zou mogen beleven, wat zou je dan doen?',
    followUpHint: 'Wie zouden erbij zijn en wat maakte zo’n middag onvergetelijk?',
  },

  // Deel II: Schooltijd & Tienerjaren (21 - 40)
  {
    id: 21,
    categoryId: 'teen_years',
    prompt: 'Wat herinner je je nog van je allereerste schooldag?',
    followUpHint: 'Wat had je aan, wie bracht je en hoe voelde het om de klas binnen te stappen?',
  },
  {
    id: 22,
    categoryId: 'teen_years',
    prompt: 'Wat was je lievelingsvak op school, en tegen welk vak zag je het meest op?',
    followUpHint: 'Waarom lag het ene vak je zo goed en het andere juist helemaal niet?',
  },
  {
    id: 23,
    categoryId: 'teen_years',
    prompt: 'Welke leraar of lerares heeft de meeste indruk op je gemaakt, en wat maakte hem of haar onvergetelijk?',
    followUpHint: 'Een les, een opmerking of de manier waarop diegene je aanmoedigde.',
  },
  {
    id: 24,
    categoryId: 'teen_years',
    prompt: 'Wie was je beste vriend of vriendin tijdens je jeugd, en hoe hebben jullie elkaar leren kennen?',
    followUpHint: 'Deel een onvergetelijke middag of een grapje dat alleen jullie begrepen.',
  },
  {
    id: 25,
    categoryId: 'teen_years',
    prompt: 'Wat voor kattenkwaad of onschuldige streken haalden jij en je vrienden uit?',
    followUpHint: 'Werd het ooit ontdekt door ouders of leraren?',
  },
  {
    id: 26,
    categoryId: 'teen_years',
    prompt: 'Hoe ging je elke dag naar school, en met wie liep of fietste je samen?',
    followUpHint: 'Denk aan vaste routes, tegenwind, sneeuwbuien of kletsen onderweg.',
  },
  {
    id: 27,
    categoryId: 'teen_years',
    prompt: 'Aan welke muziek, bands of radioprogramma’s was je als tiener verslaafd?',
    followUpHint: 'Waar luisterde je daarnaar en welke liedjes brachten je meteen in beweging?',
  },
  {
    id: 28,
    categoryId: 'teen_years',
    prompt: 'Wat waren je favoriete films, tv-programma’s of boeken in je tienerjaren?',
    followUpHint: 'Welke verhalen verslond je of keek je telkens opnieuw?',
  },
  {
    id: 29,
    categoryId: 'teen_years',
    prompt: 'Welke modetrend of welk kapsel vond je toen geweldig, maar moet je nu om lachen?',
    followUpHint: 'Beschrijf een outfit waarin je je destijds helemaal geweldig voelde.',
  },
  {
    id: 30,
    categoryId: 'teen_years',
    prompt: 'Wat was je allereerste baantje, en wat kocht je van je eerste salaris?',
    followUpHint: 'Hoe voelde het om voor het eerst je eigen geld te verdienen?',
  },
  {
    id: 31,
    categoryId: 'teen_years',
    prompt: 'Hoe brachten jij en je vrienden de vrijdagavonden en weekenden door op de middelbare school?',
    followUpHint: 'Denk aan sportvelden, jeugdhonken, plaatjes draaien of rondhangen in de stad.',
  },
  {
    id: 32,
    categoryId: 'teen_years',
    prompt: 'Deed je op school aan sport, speelde je een instrument of zat je bij een club of vereniging?',
    followUpHint: 'Wat leerde je daar en welke mooie momenten beleefde je met de groep?',
  },
  {
    id: 33,
    categoryId: 'teen_years',
    prompt: 'Wat was je grootste droom of ambitie voor de toekomst toen je zestien was?',
    followUpHint: 'Waar zag je jezelf wonen, werken en reizen?',
  },
  {
    id: 34,
    categoryId: 'teen_years',
    prompt: 'Wie was je eerste grote verliefdheid, en wat herinner je je nog van diegene?',
    followUpHint: 'Hoe leerden jullie elkaar kennen en hoe liet je merken dat je diegene leuk vond?',
  },
  {
    id: 35,
    categoryId: 'teen_years',
    prompt: 'Wat was het meest rebelse dat je ooit als tiener hebt gedaan?',
    followUpHint: 'Hoe reageerden je ouders toen ze erachter kwamen?',
  },
  {
    id: 36,
    categoryId: 'teen_years',
    prompt: 'Wat was het moeilijkste aan tiener zijn in jouw generatie?',
    followUpHint: 'Wat maakte die tijd uitdagend vergeleken met vandaag?',
  },
  {
    id: 37,
    categoryId: 'teen_years',
    prompt: 'Heb je in je tienerjaren leren autorijden of fietsen/brommer rijden, en heb je daar een verhaal over?',
    followUpHint: 'Vertel over je rijlessen, je eerste voertuig en het gevoel van vrijheid.',
  },
  {
    id: 38,
    categoryId: 'teen_years',
    prompt: 'Welk straattaalwoord of welke stopzin gebruikte iedereen toen jij op school zat?',
    followUpHint: 'Wanneer gebruikten jullie dat woord en wat betekende het?',
  },
  {
    id: 39,
    categoryId: 'teen_years',
    prompt: 'Welke wijze les heb je in je tienerjaren met vallen en opstaan geleerd?',
    followUpHint: 'Hoe heeft die ervaring gevormd wie je bent geworden?',
  },
  {
    id: 40,
    categoryId: 'teen_years',
    prompt: 'Welke herinnering aan je diploma-uitreiking of laatste schooljaar springt er het meest uit?',
    followUpHint: 'Een feestje, afscheid nemen of het besef dat een nieuw hoofdstuk begon.',
  },

  // Deel III: Volwassenheid, Liefde & Carrière (41 - 60)
  {
    id: 41,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat ging je direct na school doen, en hoe heb je je loopbaan gekozen?',
    followUpHint: 'Was het een bewuste droom of rolde je er per toeval in?',
  },
  {
    id: 42,
    categoryId: 'adulthood_love_career',
    prompt: 'Waar woonde je voor het eerst helemaal op jezelf, en hoe was dat?',
    followUpHint: 'Hoe richtte je de kamer of woning in en hoe voelde die zelfstandigheid?',
  },
  {
    id: 43,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat was de meest dankbare baan of het mooiste project waar je ooit aan hebt gewerkt?',
    followUpHint: 'Wat gaf je zoveel voldoening of trots?',
  },
  {
    id: 44,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat was het zwaarste of vreemdste baantje dat je ooit hebt gehad?',
    followUpHint: 'Vertel een anekdote over de werkzaamheden of bijzondere collega’s.',
  },
  {
    id: 45,
    categoryId: 'adulthood_love_career',
    prompt: 'Wie was een mentor, baas of collega die heeft gevormd hoe jij werkt en met mensen omgaat?',
    followUpHint: 'Wat heb je van diegene geleerd dat je altijd bent blijven toepassen?',
  },
  {
    id: 46,
    categoryId: 'adulthood_love_career',
    prompt: 'Hoe en waar heb je je partner ontmoet, en wat was je allereerste indruk?',
    followUpHint: 'Deel het oorspronkelijke verhaal, kleine details en wat je direct opviel.',
  },
  {
    id: 47,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat herinner je je het levendigst van jullie eerste afspraakje?',
    followUpHint: 'Waar gingen jullie naartoe, waar praatten jullie over en wat deed je glimlachen?',
  },
  {
    id: 48,
    categoryId: 'adulthood_love_career',
    prompt: 'Wanneer besefte je dat je echt verliefd was?',
    followUpHint: 'Was er een stil of bijzonder moment waarop alles op zijn plek viel?',
  },
  {
    id: 51,
    categoryId: 'adulthood_love_career',
    prompt: 'Hoe zag het eerste huis dat jullie samen deelden eruit, en wat vond je er het fijnst aan?',
    followUpHint: 'Denk aan de meubels, de buurt en jullie eerste gewoontes samen.',
  },
  {
    id: 52,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat is de mooiste reis, vakantie of het mooiste avontuur dat je ooit hebt meegemaakt?',
    followUpHint: 'Waarom blijft die herinnering zo helder bij je?',
  },
  {
    id: 53,
    categoryId: 'adulthood_love_career',
    prompt: 'Is er een plek die je bezocht die jouw kijk op de wereld volledig heeft veranderd?',
    followUpHint: 'Wat zag of ervoer je daar dat diepe indruk maakte?',
  },
  {
    id: 54,
    categoryId: 'adulthood_love_career',
    prompt: 'Welke grote historische gebeurtenis heb je als volwassene meegemaakt, en waar was je toen het gebeurde?',
    followUpHint: 'Hoe hoorde je het nieuws en hoe reageerde iedereen om je heen?',
  },
  {
    id: 55,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat was het grootste financiële of persoonlijke risico dat je ooit nam, en hoe pakte dat uit?',
    followUpHint: 'Wat gaf je de moed om toch te springen?',
  },
  {
    id: 56,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat was de zwaarste uitdaging in je twintiger of dertiger jaren, en hoe heb je die overwonnen?',
    followUpHint: 'Waar haalde je de kracht vandaan om door te zetten?',
  },
  {
    id: 57,
    categoryId: 'adulthood_love_career',
    prompt: 'Wie is je hechtste vriend of vriendin voor het leven, en wat heeft jullie vriendschap sterk gehouden?',
    followUpHint: 'Welke mooie of moeilijke periodes hebben jullie samen gedeeld?',
  },
  {
    id: 58,
    categoryId: 'adulthood_love_career',
    prompt: 'Welke hobby of creatieve passie bracht je de meeste vreugde in je volwassen jaren?',
    followUpHint: 'Tuinieren, handwerken, bakken, muziek, lezen of iets anders maken.',
  },
  {
    id: 59,
    categoryId: 'adulthood_love_career',
    prompt: 'Wat heb je in je carrière of privéleven bereikt waarvoor jarenlang geduld nodig was?',
    followUpHint: 'Hoe voelde het moment waarop je doel eindelijk bereikt was?',
  },
  {
    id: 60,
    categoryId: 'adulthood_love_career',
    prompt: 'Als je één dag uit je jongvolwassen leven opnieuw mocht beleven, welke dag zou dat zijn?',
    followUpHint: 'Wat maakt precies die dag zo dierbaar?',
  },

  // Deel IV: Thuis, Naasten & Dierbare Momenten (61 - 80)
  {
    id: 61,
    categoryId: 'family_life',
    prompt: 'Welke verandering of nieuw hoofdstuk in je leven gaf je het gevoel dat je echt een nieuw thuis begon?',
    followUpHint: 'Denk aan samenwonen, een nieuw gezin, een verhuizing of een bijzondere nieuwe levensfase.',
  },
  {
    id: 62,
    categoryId: 'family_life',
    prompt: 'Wat waren je grootste dromen en zorgen voor de toekomst van jou en de mensen van wie je houdt?',
    followUpHint: 'Welke toekomst stelde je je voor in die periode?',
  },
  {
    id: 63,
    categoryId: 'family_life',
    prompt: 'Wat herinner je je het levendigst van een van de mooiste dagen in je familie of met je dierbaren?',
    followUpHint: 'Beschrijf de sfeer, de gezichten en wat dat moment zo onvergetelijk maakte.',
  },
  {
    id: 64,
    categoryId: 'family_life',
    prompt: 'Welke bijzondere gebeurtenis of viering heeft voor altijd een speciaal plekje in je hart?',
    followUpHint: 'Denk aan een geboorte, bruiloft, jubileum of een spontaan feest met dierbaren.',
  },
  {
    id: 65,
    categoryId: 'family_life',
    prompt: 'Wat heeft jou het meest verrast aan het zorgen voor of opbouwen van een leven met anderen?',
    followUpHint: 'Wat bleek heel anders of nog mooier dan je vooraf had verwacht?',
  },
  {
    id: 66,
    categoryId: 'family_life',
    prompt: 'Wie waren de belangrijkste mensen om je heen in deze levensfase, en hoe vulden jullie elkaar aan?',
    followUpHint: 'Vertel over een partner, kinderen, broers/zussen of dierbare vrienden.',
  },
  {
    id: 67,
    categoryId: 'family_life',
    prompt: 'Welk voorwerp, huisdier of plekje in huis betekende in deze jaren ontzettend veel voor jou?',
    followUpHint: 'Waarom hoorde juist dat zo bij jouw thuisgevoel?',
  },
  {
    id: 68,
    categoryId: 'family_life',
    prompt: 'Wat is een van je favoriete grappige verhalen of uitspraken uit jullie tijd samen?',
    followUpHint: 'Vertel een anekdote waar iedereen meteen weer om moet glimlachen.',
  },
  {
    id: 69,
    categoryId: 'family_life',
    prompt: 'Welke dagelijkse gewoontes of rituelen brachten thuis rust en gezelligheid?',
    followUpHint: 'Denk aan samen eten, koffie in de ochtend, voorlezen of een vast avondmoment.',
  },
  {
    id: 70,
    categoryId: 'family_life',
    prompt: 'Hoe zag een heerlijke, ongedwongen weekenddag bij jou thuis eruit?',
    followUpHint: 'Denk aan ontbijtjes, muziek, spelletjes, wandelen of bezoek ontvangen.',
  },
  {
    id: 71,
    categoryId: 'family_life',
    prompt: 'Welke maaltijden maakte je graag voor familie of vrienden, en wie was er altijd enthousiast aan tafel?',
    followUpHint: 'Waren er bepaalde recepten die altijd weer op tafel kwamen?',
  },
  {
    id: 72,
    categoryId: 'family_life',
    prompt: 'Welke nieuwe traditie ben je bewust gestart of heb je voor je dierbaren in ere gehouden?',
    followUpHint: 'Waarom vond je het belangrijk om precies die traditie levend te houden?',
  },
  {
    id: 73,
    categoryId: 'family_life',
    prompt: 'Wat is je favoriete vakantie- of feestdagherinnering met je dierbaren?',
    followUpHint: 'Waar gingen jullie heen en welk moment tijdens die trip koester je nog steeds?',
  },
  {
    id: 74,
    categoryId: 'family_life',
    prompt: 'Wat waren de pittigste periodes om samen doorheen te komen, en hoe hield je de moed erin?',
    followUpHint: 'Wat hielp je om geduld, liefde en humor te bewaren op drukke of moeilijke dagen?',
  },
  {
    id: 75,
    categoryId: 'family_life',
    prompt: 'Wat was een spannend of emotioneel moment dat je diep raakte, maar uiteindelijk goed afliep?',
    followUpHint: 'Beschrijf de opluchting en wat je achteraf bijbleef.',
  },
  {
    id: 76,
    categoryId: 'family_life',
    prompt: 'Hoe veranderde jouw band met familie en naasten naarmate je zelf meer levenservaring kreeg?',
    followUpHint: 'Begreep je bepaalde keuzes of zorgen van anderen opeens veel beter?',
  },
  {
    id: 77,
    categoryId: 'family_life',
    prompt: 'Op welk moment hebben jij en je dierbaren harder gelachen dan ooit tevoren?',
    followUpHint: 'Beschrijf de situatie en waarom jullie niet meer bijkwamen van het lachen.',
  },
  {
    id: 78,
    categoryId: 'family_life',
    prompt: 'Welk gedeeld moment met familie, vrienden of geliefden maakte je het allergelukkigst en meest trots?',
    followUpHint: 'Dat kan een klein vriendelijk gebaar zijn of een grote gezamenlijke mijlpaal.',
  },
  {
    id: 79,
    categoryId: 'family_life',
    prompt: 'Hoe voelde het om de mensen om je heen te zien groeien en hun eigen pad te zien kiezen?',
    followUpHint: 'Welke eigenschappen bleven door alle jaren heen altijd herkenbaar?',
  },
  {
    id: 80,
    categoryId: 'family_life',
    prompt: 'Wat waardeer je vandaag de dag het meest aan de mensen die dicht bij je staan?',
    followUpHint: 'Welke gesprekken of gedeelde momenten koester je nu het allermeest?',
  },

  // Deel V: Reflecties, Favorieten & Wijsheid (81 - 100)
  {
    id: 81,
    categoryId: 'wisdom_legacy',
    prompt: 'Op welke prestatie in je leven ben je vandaag de dag het meest trots?',
    followUpHint: 'Waarom betekent precies dat bereiken zo veel voor jou?',
  },
  {
    id: 82,
    categoryId: 'wisdom_legacy',
    prompt: 'Wie heeft jou geleerd hoe onvoorwaardelijke liefde en vriendelijkheid eruitzien?',
    followUpHint: 'Hoe liet die persoon dat zien in alledaagse daden?',
  },
  {
    id: 83,
    categoryId: 'wisdom_legacy',
    prompt: 'Wat is het beste advies dat iemand je ooit heeft gegeven?',
    followUpHint: 'Wie gaf het en op welk moment kwam het precies op tijd?',
  },
  {
    id: 84,
    categoryId: 'wisdom_legacy',
    prompt: 'Welk advies dat je kreeg bleek achteraf helemaal niet te kloppen?',
    followUpHint: 'Hoe ben je blij dat je uiteindelijk je eigen gevoel hebt gevolgd?',
  },
  {
    id: 85,
    categoryId: 'wisdom_legacy',
    prompt: 'Hoe zijn je prioriteiten en je kijk op het leven veranderd naarmate je ouder werd?',
    followUpHint: 'Wat is nu veel belangrijker of juist veel minder belangrijk dan vroeger?',
  },
  {
    id: 86,
    categoryId: 'wisdom_legacy',
    prompt: 'Welke kernwaarden hoop je aan mij te hebben doorgegeven?',
    followUpHint: 'Waarom zijn precies die waarden voor jou onmisbaar in het leven?',
  },
  {
    id: 87,
    categoryId: 'wisdom_legacy',
    prompt: 'Wat heb je altijd nog willen leren, zien of proberen, maar heb je nog niet gedaan?',
    followUpHint: 'Een reis, een hobby of een stille wens voor de komende jaren.',
  },
  {
    id: 88,
    categoryId: 'wisdom_legacy',
    prompt: 'Welke kleine alledaagse momenten brengen je nu de meeste rust en vreugde?',
    followUpHint: 'Een kop thee in de ochtendzon, tuinieren, muziek of familiebezoek.',
  },
  {
    id: 89,
    categoryId: 'wisdom_legacy',
    prompt: 'Wat zijn je allerfavorietste boek, film en liedje?',
    followUpHint: 'Waarom raken deze drie je steeds weer opnieuw?',
  },
  {
    id: 90,
    categoryId: 'wisdom_legacy',
    prompt: 'Wat is je favoriete maaltijd, toetje en troostdrankje?',
    followUpHint: 'Waar verlang je altijd naar op een koude dag of bij iets te vieren?',
  },
  {
    id: 91,
    categoryId: 'wisdom_legacy',
    prompt: 'Als je met drie willekeurige mensen uit de geschiedenis of je eigen familie zou mogen dineren, wie zouden dat zijn?',
    followUpHint: 'Wat zou je aan ze willen vragen aan tafel?',
  },
  {
    id: 92,
    categoryId: 'wisdom_legacy',
    prompt: 'Welke vaardigheid of welk talent heb je waar mensen misschien verbaasd over zouden zijn?',
    followUpHint: 'Iets waar je stiekem heel goed in bent of wat je ooit hebt geleerd.',
  },
  {
    id: 93,
    categoryId: 'wisdom_legacy',
    prompt: 'Als je je gestrest of overweldigd voelt, wat helpt je dan om weer tot rust te komen?',
    followUpHint: 'Een wandeling, een gesprek, ademhalen of iets met je handen doen.',
  },
  {
    id: 94,
    categoryId: 'wisdom_legacy',
    prompt: 'Wat is volgens jou het geheim van een gelukkig thuis en duurzame relaties?',
    followUpHint: 'Welke kleine gewoontes houden liefde en verbondenheid levend?',
  },
  {
    id: 95,
    categoryId: 'wisdom_legacy',
    prompt: 'Waar maakte je je vroeger veel zorgen over, waarvan je nu beseft dat het er niet toe deed?',
    followUpHint: 'Wat zou je willen dat jongere generaties sneller loslaten?',
  },
  {
    id: 96,
    categoryId: 'wisdom_legacy',
    prompt: 'Als je je twintigjarige zelf één advies mocht geven, wat zou dat dan zijn?',
    followUpHint: 'Geef geruststelling, moed of een nieuw perspectief mee.',
  },
  {
    id: 97,
    categoryId: 'wisdom_legacy',
    prompt: 'Waartoe voel je de meeste dankbaarheid als je terugkijkt op je leven tot nu toe?',
    followUpHint: 'Noem de mensen, kansen en momenten die je hart vullen.',
  },
  {
    id: 98,
    categoryId: 'wisdom_legacy',
    prompt: 'Wat hoop je dat mensen het meest over jou onthouden?',
    followUpHint: 'Hoe hoop je dat jouw warmte en keuzes voortleven in de verhalen van anderen?',
  },
  {
    id: 99,
    categoryId: 'wisdom_legacy',
    prompt: 'Welke wensen of dromen heb je voor mijn toekomst?',
    followUpHint: 'Spreek vanuit je hart over liefde, moed, plezier en geluk.',
  },
  {
    id: 100,
    categoryId: 'wisdom_legacy',
    prompt: 'Wat is één ding waarvan je wilt dat ik het altijd over jou en hoeveel je van me houdt blijf herinneren?',
    followUpHint: 'Neem rustig de tijd—dit is het slothoofdstuk van jouw stem voor altijd.',
  },
];

export function getCategoryById(id: CategoryId): CategoryMeta {
  if (id === 'love_marriage' || id === 'career_achievements') {
    return CATEGORIES.find((c) => c.id === 'adulthood_love_career') ?? CATEGORIES[0];
  }
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function getQuestionById(id: number): LifeQuestion | undefined {
  return LIFE_QUESTIONS.find((q) => q.id === id);
}

export function resolveRecordingTitle(title: string, questionId: number): string {
  const q = getQuestionById(questionId);
  if (!q) return title;
  const fullDefault = `Verhaal: ${q.prompt.replace(/\?$/, '')}`;
  const legacyTruncated = `Verhaal: ${q.prompt.replace(/\?$/, '').slice(0, 60)}`;
  if (title === legacyTruncated && fullDefault.length > legacyTruncated.length) {
    return fullDefault;
  }
  return title;
}
