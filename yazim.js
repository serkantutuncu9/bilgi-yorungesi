// yazim.js — aynı doğru cevabın farklı yazılışlarını eş sayar. Soru dosyaları değişmez, kurallar ve adlar burada durur.
// Kısa cevap başka bir şeyin adıysa kabul edilmez (Timurlular için "Timur"): böyle adlar ~ ile yazılır, "Eksik" uyarısı alır.
(() => {
  const kok = typeof window === 'undefined' ? globalThis : window, BY = kok.BY = kok.BY || {};
  const buyut = (m) => m.normalize('NFC').toLocaleUpperCase('tr').replace(/\s+/g, ' ').trim();
  // Büyük küçük harf, şapka, yabancı aksan ve kesme işareti gözetilmez. Türkçe klavyesi
  // olmayanlar için ş yerine s, ı yerine i gibi yazımlar da doğru sayılır.
  const sade = (m) => buyut(m).replace(/[İı]/g, 'I').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘ʻ`.,]/g, '').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').trim();

  // II. Abdülhamid, 2. Abdülhamid ve İkinci Abdülhamid
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu', 'Onuncu'];
  const ROMA = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const sirali = (m) => m.trim().replace(/^(\d{1,2}|[ıiİIvVxX]{1,4})(\.\s*|\s+)(?=\p{L})/u, (t, n, ara) => {
    if (!/\d/.test(n) && !ara.includes('.') && n.length < 2) return t;
    const i = /\d/.test(n) ? +n : ROMA.indexOf(n.toUpperCase().replace(/İ/g, 'I')); return SIRA[i] ? SIRA[i] + ' ' : t;
  });
  // Antlaşması ile Barışı, Savaşı ile Muharebesi gibi son sözcükler eş sayılır
  const SON = [
    [/ (MEYDAN |DENIZ )?(SAVASI|SAVASLARI|MUHAREBESI|MUHAREBELERI|HARBI)$/, ' SAVASI'],
    [/ (ATESKES |BARIS )?(ANLASMASI|ANTLASMASI|SOZLESMESI|MUAHEDESI|BARISI|ATESKESI|MUTAREKESI)$/, ' ANTLASMASI'],
    [/ (DEVRIMI|IHTILALI|INKILABI)$/, ' DEVRIMI'], [/ (DAGLARI|DAGI)$/, ' DAGI'], [/ (YASASI|KANUNU)$/, ' KANUNU'],
    [/ (SEFERLERI|SEFERI)$/, ' SEFERI'], [/ (ISYANLARI|ISYANI|AYAKLANMALARI|AYAKLANMASI)$/, ' ISYANI'], [/ (GORUSMELERI|GORUSMESI)$/, ' GORUSMESI'],
    [/ (YAZITLARI|YAZITI|ABIDELERI|KITABELERI|ANITLARI)$/, ' YAZITI'], [/ (BILDIRISI|BILDIRGESI|DEKLARASYONU)$/, ' BILDIRISI'], [/ (HARFLERI|ALFABESI)$/, ' HARFLERI'],
  ];
  // Okunuşu aynı kalan yazım farkları: W ve V, Q ve K, X ve KS, SH ve Ş, CH ve Ç, TH ve T, PH ve F, CK ve K, sondaki Y ve İ,
  // çift ünsüz ve sondaki D ile T (Mehmed, Mehmet), DDİN ile TTİN (Selahaddin, Selahattin)
  const ses = (s) => {
    s = s.replace(/W/g, 'V').replace(/Q/g, 'K').replace(/X/g, 'KS').replace(/Ø/g, 'O').replace(/Đ/g, 'D').replace(/Ł/g, 'L');
    if (s.length < 5) return s;
    s = s.replace(/PH/g, 'F').replace(/([SCT])H/g, '$1').replace(/CK/g, 'K').replace(/C(?=[TR])/g, 'K').replace(/([^AEIOU])Y$/, '$1I').replace(/(.)\1+/g, '$1').replace(/[AE]+[DT]IN$/, 'ETIN');
    return s.replace(/D$/, 'T').replace(/B$/, 'P');
  };
  const anahtar = (m) => { let s = sade(sirali(m)); for (const [a, b] of SON) s = s.replace(a, b); return s.split(' ').map(ses).join(''); };

  const HALK_KAT = ['teknoloji', 'bilim', 'yasam'];
  // Uygarlık, devlet ve halklar : her satır aynı topluluğun adları.
  // Hepsinin "... Uygarlığı", "... Devleti" gibi söylenişi de kabul edilir. ~ işaretli ad tek başına yetmez.
  const HALK_EK = / (UYGARLI(K|GI|KLARI)|MEDENIYET(I|LERI)?|DEVLET(I|LERI)?|SEHIR DEVLETI|IMPARATORLU(K|GU)|KRALLI(K|GI)|CUMHURIYETI|BEYLI(K|GI)|HANEDAN(I|LIGI)?|HALK(I|LARI)?|KAGANLIGI|HAKANLIGI|HANLIGI|HALIFELIGI|SULTANLIGI|TURKLERI|OGULLARI|TOPLUMU|TOPLULUGU|KAVMI|MILLETI|ULUSU|BOYU|KULTURU)$/, HALK_ON = /^(ANTIK|ESKI|KADIM) /;
  // "Eski Mısır uygarlığı" için "Mısır"; ek yoksa boş döner
  const yalin = (m) => { const t = sade(m), k = t.replace(HALK_EK, '').replace(HALK_ON, ''); return k && k !== t ? anahtar(k) : ''; };
  const HALK = `Abbasiler/Abbasi
Aztekler/Aztek
Akkoyunlular/Akkoyunlu/~Akkoyun
Artuklular/Artuklu/Artukoğulları/~Artuk
Asurlular/Asurlu/Asur/Asurlar/Asurya/Assur
Avarlar/Avar
Babiller/Babilliler/Babilli/Babil
Babürler/Babürlüler/Babürlü/Babür
Bizans/Bizanslılar/Bizanslı/Doğu Roma
Bolşevikler/Bolşevik
Candaroğulları/Candaroğlu/Candarlılar/İsfendiyaroğulları/~Candar
Ceneviz/Cenevizliler/Cenevizli
Çinliler/Çinli/Çin
Danişmentliler/Danişmentli/Danişment/Danişmendoğulları
Dorlar/Dor/Dorlular
Dulkadiroğulları/Dulkadiroğlu/Dulkadirliler/Dulkadirli/Dulkadir/Zülkadiroğulları
Emeviler/Emevi
Eretna Beyliği/Eretnalılar/Eretnalı/Eretnaoğulları/~Eretna
Eti/Etiler
Etrüskler/Etrüsk
Eyyubiler/Eyyubi/Eyyübi/Eyyübiler
Fatımiler/Fatımi
Fenikeliler/Fenikeli/Fenike
Frank/Franklar
Frigler/Frig/Frigyalılar/Frigyalı/Frigya
Gazneliler/Gazneli/Gazne
Germiyanoğulları/Germiyanoğlu/Germiyanlılar/Germiyan
Göktürkler/Göktürk/Köktürkler/Köktürk
Haçlılar/Haçlı
Hamitoğulları/Hamitoğlu/~Hamit
Harzemşahlar/Harzemşah/Harezmşahlar/Harezmşah/Harzem/Harezm
Hazarlar/Hazar
Hititler/Hitit
Hunlar/Hun/Büyük Hun/Asya Hun
Ihşidiler/Ihşidi/Akşitler
Irak Selçukluları/Irak Selçuklu/Irak Selçuklular
İnkalar/İnka
İspanya Emevileri/İspanya Emevi/İspanya Emeviler/Endülüs Emevileri/Endülüs Emevi
İyonyalılar/İyonlar/İyon/İyonya/İyonyalı
Jakobenler/Jakoben
Jön Türkler/Jön Türk
Karahanlılar/Karahanlı/~Karahan
Karamanoğulları/Karamanoğlu/~Karaman
Kartacalılar/Kartacalı/Kartaca
Komagene/Kommageneliler
Lidyalılar/Lidyalı/Lidya
Likyalılar/Likyalı/Likya
Mayalar/Maya
Memlükler/Memlük/Memlüklüler/Memlüklü/Kölemenler/Kölemen
Mengücekliler/Mengücekli/Mengücek/Mengücükler/Mengücüklüler/Mengücük/Mengücekoğulları
Mezopotamyalılar/Mezopotamyalı/Mezopotamya
Mısırlılar/Mısırlı/Mısır/Eski Mısır/Antik Mısır/Eski Mısırlılar
Moğollar/Moğol
Oğuzlar/Oğuz
Osmanlılar/Osmanlı/Osmanlı Devleti/~Osman
Özbekler/Özbek
Persler/Pers/Persli/Persliler/Ahameniş
Ramazanoğulları/Ramazanoğlu/~Ramazan
Romalılar/Romalı/Roma/Antik Roma
Ruslar/Rus/Rusya
Safeviler/Safevi
Saltuklular/Saltuklu/Saltukoğulları/~Saltuk
Selçuklular/Selçuklu/~Selçuk
Büyük Selçuklu Devleti/Büyük Selçuklu/Büyük Selçuklular/Büyük Selçukluları
Anadolu Selçuklu Devleti/Anadolu Selçuklu/Anadolu Selçukluları/Anadolu Selçuklular/Türkiye Selçukluları/Türkiye Selçuklu/Türkiye Selçuklular
Spartalılar/Spartalı/Sparta
Sümerler/Sümer/Sümerliler/Sümerli
Tatarlar/Tatar/Kırım Tatarları/Kırım Tatarı
Timurlular/Timurlu/Timuroğulları/~Timur
Truvalılar/Truvalı/Truva/Troyalılar/Troyalı/Troya
Urartular/Urartu/Urartulular
Uygurlar/Uygur
Venedikliler/Venedikli/Venedik
Vikingler/Viking
Yunanlar/Yunan/Yunanlılar/Yunanlı/Antik Yunan/Eski Yunan/Yunanistan`;

  // Kişiler, yerler, sözleşmeler. Soldaki cevabın sağdaki yazılışları da kabul edilir; tersi geçerli değildir,
  // iki yönlü olanların hepsi soldadır. Başta "tarih>" varsa yalnızca o kategoride geçer.
  const ES = `Jül Sezar/Julius Caesar/Sezar = Jul Sezar/Julius Sezar/Jules Sezar/Jül Cesar/Jul Cesar/Caesar/Gaius Julius Caesar/Gaius Jül Sezar/Yul Sezar/Yulius Sezar
Kleopatra = Cleopatra
Aristoteles = Aristo/Aristotales/Aristotle
Sokrates = Sokrat/Socrates
Platon = Eflatun/Plato
Diyojen = Diogenes/Diyojenes
Herodot = Herodotos/Heredot/Herodotus
Perikles = Pericles
Hammurabi = Hamurabi
Arşimet/Archimedes = Arşimed/Arkhimedes/Arkimedes
Attila = Atila/Attilla
Augustus = Agustus/Ogüst/Augustos
Octavianus = Oktavianus/Octavian/Oktavyan/Oktavian
Hadrianus = Hadrian/Adrianus
Justinianus = Jüstinyen/Justinyanus/Jüstinyanus/Justinian/Jüstinianus
Konstantin = Büyük Konstantin/Constantinus/Konstantinus/Constantine/Birinci Konstantin
Çiçero/Ciceron/Cicero/Çiçeron = Kikero/Marcus Tullius Cicero/Sisero
Neron = Nero
Brutus = Brütüs
Spartaküs = Spartacus/Spartakus
Romen Diyojen = Romanos Diyojen/Romen Diogenes/Romanus Diogenes/Roman Diyojen/Dördüncü Romen Diyojen
Kristof Kolomb = Kristof Colomb/Christopher Columbus/Kristoff Kolomb/Kristofer Kolomb/Kristof Kolombo/Kolomb
Macellan/Magellan/Ferdinand Macellan = Ferdinand Magellan/Fernando Macellan/Fernão de Magalhães/Majellan
Marco Polo = Marko Polo
Vasco da Gama = Vasko da Gama/Vasko dö Gama/Vasco de Gama
Şarlman = Charlemagne/Şarlmayn/Büyük Karl/Karl der Grosse
Jeanne d'Arc/Jean d'Arc = Jan Dark/Jan Dark/Jandark/Joan of Arc/Jan d'Ark/Jeanne Dark/Jean Dark/Jan Dak
Marie Antoinette = Mari Antuanet/Marie Antuanet/Mari Antoinette/Maria Antoinette
Napolyon = Napoleon/Napolyon Bonapart/Napoleon Bonaparte/Napolyon Bonaparte/Napoleyon/Napolyen
Üçüncü Napolyon = Üçüncü Napoleon
Robespierre = Robespiyer/Robespier/Maximilien Robespierre/Robespiere
Machiavelli = Makyavelli/Makyavel/Niccolo Machiavelli/Makiavelli
Montesquieu = Monteskiyö/Monteskiyo/Montesku/Monteskü/Montesquie
Voltaire = Volter
Jean-Jacques Rousseau = Jan Jak Russo/Jean Jack Rousseau/Jan Jak Ruso/Rousseau/Jean Jacques Russo/Jean Jacques Rouseu/Jan Jack Russo
Bismarck = Bismark/Otto von Bismarck/Otto von Bismark
Garibaldi = Giuseppe Garibaldi
Lenin = Vladimir Lenin/Vladimir İlyiç Lenin
Joseph Stalin/Jozef Stalin = Josef Stalin/Yosif Stalin/Josip Stalin/Stalin/Josif Stalin/Jozeph Stalin
Karl Marx = Karl Marks/Carl Marx
Adolf Hitler/Hitler = Adolph Hitler/Adolf Hittler
Mussolini = Musolini/Benito Mussolini/Muselini/Mussollini
Churchill = Çörçil/Winston Churchill/Churcil/Çörçıl/Churchil/Vinston Çörçil
Roosevelt = Ruzvelt/Rozvelt/Franklin Roosevelt/Franklin D. Roosevelt/Rosevelt
Eleanor Roosevelt = Eleanor Ruzvelt/Elenor Roosevelt/Eleanor Rosevelt
Lincoln/Abraham Lincoln = Abraham Linkoln/Linkoln/Abraham Linkon/Abraham Lincon/Lincon/Abraham Lincolin
Eisenhower = Ayzenhover/Dwight Eisenhower/Ayzınhovır/Eisenhover
Truman = Harry Truman
George Washington = Corc Vaşington/George Vaşington/Corç Vaşington/George Vashington
John F. Kennedy = John Kennedy/Con Kenedi/John Fitzgerald Kennedy/Kennedy
Charles de Gaulle = Şarl de Gol/Charles de Gol/Şarl dö Gol/De Gaulle/Charles de Gaul/Charles de Gaule
Mao/Mao Zedong = Mao Çe Tung/Mao Zedung/Mao Tse Tung/Mao Tse-tung/Mao Zetung/Mao Çetung
Ho Chi Minh = Ho Şi Min/Ho Şi Minh/Ho Çi Min
Gandi/Gandhi = Mahatma Gandhi/Mahatma Gandi/Ghandi
Mandela = Nelson Mandela
Fidel Castro = Fidel Kastro
Che Guevara = Çe Guevara/Che Gevara/Çe Gevara/Che Guevera/Ernesto Che Guevara
Gorbaçov = Gorbachev/Mihail Gorbaçov/Gorbaçev/Gorbaçof
Çavuşesku = Ceausescu/Nikolay Çavuşesku/Çavuçesku/Nikolae Çavuşesku
Nicolae = Nikolae/Nikolay/Nikola
Venizelos = Elefterios Venizelos/Eleftherios Venizelos
Franco = Franko/Francisco Franco/Fransisko Franko
Tito = Josip Broz Tito/Mareşal Tito
Rasputin = Grigori Rasputin
Lawrence = Arabistanlı Lawrence/Lavrens/Lorens/Lawrens/Laurence
Luther = Martin Luther
Martin Luther King = Martin Lutherking/Martin Luther King Jr/Martin Lüter King
Rosa Parks = Roza Parks
Gutenberg = Johannes Gutenberg/Guttenberg/Gutenburg
Catherine = Katherine/Katerina/Katerin/Ekaterina/İkinci Katerina
Isabella/Isabel = Isabelle/Izabella/İzabella/Izabel
Louis = Lui/On Altıncı Louis/Luis/16. Louis/XVI. Louis
Leopold = İkinci Leopold/Leopolt
Victoria = Viktorya/Victorya/Viktoria/Kraliçe Victoria/Kraliçe Viktorya
tarih> İvan = Ivan/Korkunç İvan/Dördüncü İvan
Deli Petro = Büyük Petro/Birinci Petro/Petro
Franz Ferdinand = Franz Ferdinant/Frans Ferdinand/Arşidük Franz Ferdinand
Vlad = Vlad Tepeş/Kazıklı Voyvoda/Üçüncü Vlad
Champollion = Şampolyon/Jean François Champollion/Şampollion/Champolion/Champollian
Livingstone = Livingston/David Livingstone/Livinston
James Cook = Kaptan Cook/James Kook/Ceyms Kuk
Pizarro = Francisco Pizarro/Pizaro
Simon Bolivar = Bolivar
Pol Pot = Polpot
Anne Frank = Anna Frank/Ann Frank/Ana Frank
Oscar Schindler = Oskar Schindler/Oskar Şindler/Oscar Şindler
Pasteur/Louis Pasteur = Pastör/Louis Pastör/Lui Pastör
Darwin = Charles Darwin/Şarl Darwin/Çarls Darwin
Galileo/Galileo Galilei = Galile/Galilei/Galileo Galile/Galileo Galilie
Leonardo da Vinci = Leonardo Davinci/Leonardo da Vinçi/Leonardo Vinci/Leonarda da Vinci/Leonardo de Vinci/Da Vinci
Ramses = İkinci Ramses/Ramsis/Ramesses
Tutankamon/Tutankhamun = Tutankhamon/Tutankamun/Tutanhamon/Tutankamen/Tutanhamun/Tuthankamon
Akhenaton = Ekhnaton/Ehnaton/Akhnaton/Ahenaton/Akenaton/Akhenaten
Hatçepsut = Hatshepsut/Hatşepsut
Nefertiti = Nefertit
Asurbanipal = Assurbanipal
Şuppiluliuma = Suppiluliuma/Şuppiliulima/Şuppiluliyuma/Şuppilulima
Darius = Dara/Dareios/Daryus/Birinci Darius
Hannibal = Anibal
Leonidas = Leonidis
Konfüçyüs = Konfiçyüs/Konfüçyus/Konfüçyüz/Confucius/Konfiçyus/Konfüçius/Konfüçüs
Cengiz Han = Çinggis Han/Cengizhan/Çingiz Han
Kubilay Han = Kubilay/Kublay Han/Kubilayhan/Kublai Han/Kubilay Kağan
Metehan/Mete Han = Mete/Motun/Mao-tun/Bagatur/Mete Kağan
Ögeday = Ögedey/Ogeday/Ögeday Han/Oktay Han/Ögedey Han
Hülagü = Hülegü/Hulagu/Hülagu/Hulagü/Hülagü Han
Tomris/Tomris Hatun = Tomiris/Tomyris
Tonyukuk = Bilge Tonyukuk/Tunyukuk
Timur/Emir Timur = Aksak Timur/Timurlenk/Timur Han/Emir Timurlenk
tarih> Babür = Babür Şah/Babur/Zahireddin Babür
Alparslan/Sultan Alparslan = Alp Aslan/Alparslan Gazi/Sultan Alp Aslan
Tuğrul Bey = Tuğrul/Tuğrul Beg
Çağrı Bey = Çağrı/Çağrı Beg
Kılıç Arslan = Kılıçaslan/Birinci Kılıç Arslan/Birinci Kılıçaslan
Alaeddin Keykubad = Alaaddin Keykubat/Alaattin Keykubat/Alaeddin Keykubat/Alaadin Keykubad/Birinci Alaeddin Keykubad/Alaettin Keykubat
Süleyman Şah = Kutalmışoğlu Süleyman Şah/Süleymanşah/Kutalmışoğlu Süleyman
Satuk Buğra Han = Abdülkerim Satuk Buğra Han/Saltuk Buğra Han
Selahaddin Eyyubi/Salahaddin Eyyubi/Selahattin Eyyubi = Selahattin Eyyübi/Selahaddin Eyyübi/Selahaddini Eyyubi/Selahaddin-i Eyyubi/Salahattin Eyyubi
Nizamülmülk = Nizam-ül Mülk/Nizamü'l-Mülk
Nasıreddin Tusi = Nasirüddin Tusi/Nasuriddin Tusi/Nasreddin Tusi
Harun Reşid = Harun Er Reşid/Harunürreşid
İbn Sina/İbni Sina = Avicenna/İbnisina/İbn-i Sina
İbn Battuta = İbni Batuta/İbn-i Battuta/İbni Battuta
İbn Haldun = İbni Haldun/İbn-i Haldun
İbn Tufeyl = İbni Tufeyl/İbn-i Tufeyl
İbnü'l-Heysem = İbn-i Heysem/İbni Heysem/İbn Heysem/El Heysem/İbnü Heysem/İbn el-Heysem/Alhazen
Muaviye = Muaviya
Ebu Bekir = Ebubekir/Hazreti Ebubekir/Hz. Ebubekir/Hz. Ebu Bekir
Ömer = Hz. Ömer/Hazreti Ömer
Tarık bin Ziyad = Tarık Bin Ziyat/Tarık İbn Ziyad/Tarık İbni Ziyad
Nureddin Zengi = Nurettin Zengi/Nureddin Mahmud Zengi
Ahmet Yesevi = Hoca Ahmet Yesevi/Ahmed-i Yesevi/Hoca Ahmed Yesevi
Hacı Bektaş Veli = Hacı Bektaş/Hacı Bektaşi Veli/Hacı Bektaş-ı Veli
Mevlana = Mevlana Celaleddin Rumi/Celaleddin Rumi/Mevlana Celalettin Rumi
Kaşgarlı Mahmut = Kaşkarlı Mahmut
Şeyh Edebali = Şeyh Edebalı/Edebali/Şeyh Edebâlî
Şeyh Bedreddin = Şeyh Bedrettin/Bedreddin/Simavnalı Bedreddin
Akşemseddin = Akşemsettin/Ak Şemseddin
Ertuğrul Gazi = Ertuğrul Bey/Ertuğrul
Osman Bey/Osman Gazi = Birinci Osman
Orhan Bey/Orhan Gazi = Orhan
Yıldırım Bayezid = Yıldırım Beyazid/Birinci Bayezid/Birinci Beyazıt/Yıldırım Bayezit/Yıldırım Beyazıd
Çelebi Mehmed = Birinci Mehmed/Mehmet Çelebi/Çelebi Sultan Mehmet
Fatih Sultan Mehmet = İkinci Mehmed/Fatih Sultan Mehmed
Atatürk/Mustafa Kemal/Mustafa Kemal Atatürk = Ulu Önder/Mustafa Kemal Paşa/Gazi Mustafa Kemal/Kemal Atatürk/Gazi Mustafa Kemal Atatürk/Gazi Mustafa Kemal Paşa
Yavuz Sultan Selim = Birinci Selim/Yavuz Selim
Kanuni Sultan Süleyman = Muhteşem Süleyman/Birinci Süleyman/Kanuni Süleyman
Üçüncü Murad = Sultan Üçüncü Murat
Genç Osman = İkinci Osman
Üçüncü Selim = Sultan Üçüncü Selim
Abdülhamid = İkinci Abdülhamid/Abdul Hamid/Abdülhamit Han/Abdulhamit/Sultan Abdülhamid
Abdülmecid = Birinci Abdülmecid/Abdul Mecid/Abdulmecit/Sultan Abdülmecid
Abdülaziz = Abdulaziz/Sultan Abdülaziz/Abdul Aziz
Vahdettin/Sultan Vahdettin = Vahideddin/Vahidettin/Sultan Vahideddin/Altıncı Mehmed/Mehmed Vahdeddin/Mehmet Vahdettin
Hürrem Sultan = Hürrem/Roksalana/Haseki Hürrem Sultan
Kösem Sultan = Kösem/Mahpeyker Kösem Sultan/Mahpeyker Sultan
Ayşe Hafsa Sultan = Hafsa Sultan/Ayşe Hafza Sultan
Barbaros Hayrettin Paşa = Barbaros Hayreddin/Barbaros Hayrettin/Hayrettin Paşa/Barbaros Hayreddin Paşa/Hızır Reis
Oruç Reis = Uruç Reis
Turgut Reis = Turgutça/Dragut
Uluç Ali Reis = Kılıç Ali Paşa/Uluç Ali/Uluç Ali Paşa
Seydi Ali Reis = Seyyid Ali Reis
Sokullu/Sokullu Mehmet Paşa = Sokollu/Sokollu Mehmet Paşa
tarih> İbrahim Paşa = Pargalı İbrahim Paşa/Pargalı İbrahim/Makbul İbrahim Paşa/Maktul İbrahim Paşa
Kara Mustafa Paşa = Merzifonlu Kara Mustafa Paşa/Merzifonlu Mustafa Paşa
Damat Ferit Paşa = Damat Ferit
Damat İbrahim Paşa = Nevşehirli Damat İbrahim Paşa/Nevşehirli İbrahim Paşa
Fahrettin Paşa = Fahreddin Paşa/Ömer Fahrettin Paşa/Medine Müdafii Fahrettin Paşa
Ebussuud Efendi = Ebusuud Efendi/Ebu's-Suud Efendi/Ebussuud/Ebu Suud Efendi/Ebusud Efendi
Hezarfen Ahmed Çelebi = Hazerfen Ahmet Çelebi/Hezârfen Ahmed Çelebi
Lagari Hasan Çelebi = Lagâri Hasan Çelebi/Lagari Hasan
Mimar Sinan = Koca Sinan/Koca Mimar Sinan
İbrahim Müteferrika = İbrahim Müteferika
Nasreddin Hoca = Nasrettin Hoca/Nasretdin Hoca
Seyit Onbaşı = Seyit Ali Onbaşı/Koca Seyit/Seyid Onbaşı/Seyit Ali Çabuk
Onbaşı Seyit = Onbaşı Seyid/Onbaşı Seyit Ali
Kazım Karabekir = Kazım Karabekir Paşa
Halide Edip Adıvar = Halide Edib Adıvar/Halide Edip
Kara Fatma/Fatma Seher = Kara Fatma Seher/Fatma Seher Erden
İsmet İnönü = İsmet Paşa
Celal Bayar = Celâl Bayar/Mahmut Celal Bayar
tarih> Menderes = Adnan Menderes
Demirel = Süleyman Demirel
Özal = Turgut Özal
Çiller = Tansu Çiller
Şeyh Şamil = İmam Şamil/Şeyh Şamıl
Şapur = Birinci Şapur/Şahpur
Yezdigirt = Yezdicerd/Üçüncü Yezdigirt/Yezdigerd/Yezdicert
Oğuz Kağan = Oğuz Han
Bumin Kağan = Bumin/Bumın Kağan
Bilge Kağan = Bilge Han
Uluğ Bey = Uluğbey
Vespasianus = Vespasian/Vespasyanus/Vespasiyanus
Zenobia = Zenobya/Zeynep Zenobia
Theodora = Teodora
Ephialtes = Efialtes
Zheng He = Zeng He/Çeng Ho/Cheng Ho
Sitting Bull = Oturan Boğa
Pierre Loti = Piyer Loti
Zonaro = Fausto Zonaro
Romulus = Romülüs/Romulüs
Remus = Remüs
Jüpiter = Jupiter
Apollo = Apollon/Apolon
Zeus = Zeüs
Midas = Kral Midas
Gılgamış = Gilgameş/Gılgameş
Minos = Kral Minos
Lozan/Lozan Antlaşması = Lausanne/Lausanne Antlaşması/Lozan Barış Antlaşması/Lozon
Sevr/Sevr Antlaşması = Sevres/Sevres Antlaşması/Sevr Barışı/Serv
Mondros = Mondros Mütarekesi/Mondros Ateşkes Antlaşması/Moudros
Montrö = Montreux/Montreux Sözleşmesi/Montrö Boğazlar Sözleşmesi/Montrö Boğazlar Antlaşması
Mudanya = Mudanya Mütarekesi/Mudanya Ateşkesi
Versay/Versay Antlaşması = Versailles/Versailles Antlaşması/Versaille
Neuilly = Nöyyi/Nöyi/Nöyyi Antlaşması/Neuilly Antlaşması/Neuily/Nöyi Antlaşması
Triyanon = Trianon/Trianon Antlaşması
Vestfalya = Westphalia/Vestfalia/Westfalya/Westphalia Antlaşması/Westfalen
Ayastefanos = Yeşilköy Antlaşması/Aya Stefanos/Ayestefanos/Ayestefanos Antlaşması
Karlofça = Karlofça Antlaşması/Karlowitz/Karloviç
Pasarofça = Pasarofça Antlaşması/Passarowitz
Küçük Kaynarca = Küçükkaynarca Antlaşması
Kasr-ı Şirin = Kasrışirin/Kasr-ı Şirin Barışı/Kasri Şirin
Zitvatorok = Zitvatorok Antlaşması/Zitvatoruk/Zitvatörök/Zitva Torok
Ziştovi = Ziştovi Antlaşması/Zıştovi
Yaş Antlaşması = Yaş Barışı
Uşi = Ouchy/Uşi Barışı/Ouchy Antlaşması
Gümrü = Gümrü Antlaşması
Edirne-Segedin = Segedin/Edirne Szeged
Brest Litovsk = Brest Litovks/Brest-Litowsk
Sykes-Picot = Skays Piko/Sykes Piko/Sayks Piko/Saykıs Piko/Sykes Pikot/Sayks-Pico
Halepa = Halepa Sözleşmesi/Haleppa
Sadabat Paktı = Sadabad Paktı/Sadabad/Sadabat
Amasya Genelgesi/Amasya Tamimi = Amasya Bildirgesi
Magna Carta = Magna Karta
Islahat = Islahat Hareketi
Sened-i İttifak/Senediittifak = Senet-i İttifak/Senedi İttifak
Misak-ı Millî/Misakımillî = Misaki Milli
Tekalif-i Milliye/Tekâlifimilliye = Tekalif-i Milliye Emirleri/Tekalifi Milliye
Düyunuumumiye = Düyun-ı Umumiye/Düyunu Umumiye/Duyunu Umumiye
Kanun-ı Esasi = Kanuni Esasi/Kanun-u Esasi
Nizamıcedit = Nizam-ı Cedid/Nizamı Cedid
Vaka-i Hayriye = Vakayı Hayriye/Vakai Hayriye/Vaka-yı Hayriye
Asakir-i Mansure-i Muhammediye = Asakiri Mansurei Muhammediye/Asakir-i Mansure
İttihat ve Terakki = İttihad ve Terakki/İttihat ve Terakki Cemiyeti/İttihat Terakki
Kutulamare = Kut'ül Amare/Kutül Amare/Kutü'l-Amare
Çanakkale Savaşı = Çanakkale Savaşları/Çanakkale Muharebeleri
Birinci Dünya Savaşı = Birinci Cihan Harbi/Birinci Cihan Savaşı
İkinci Dünya Savaşı = İkinci Cihan Harbi
Büyük Taarruz = Büyük Taaruz/Büyük Taruz
Peloponnesos = Peloponez/Peloponnes/Peloponez Savaşı/Peloponnes Savaşı/Peloponezya Savaşı
Actium = Aktium/Aktiyum/Aktium Savaşı/Aktiyum Savaşı
Miryokefalon = Miryakefalon/Myriokephalon/Miriokefalon/Miryokefalon Savaşı/Miryakefalon Savaşı
Leipzig Savaşı = Laypzig Savaşı/Leipzig
Friedland = Fridland/Fridland Savaşı
Trafalgar = Trafalgar Burnu
Verdun = Verdün/Verdün Savaşı
Pearl Harbor = Pearl Harbour/Pörl Harbır/Perl Harbor/Pearl Harbur
Dunkirk = Dunkerque/Dunkerk/Dünkerk/Dankirk
Normandiya = Normandiya Çıkarması/Normandy
Hiroşima = Hiroshima
Nagazaki = Nagasaki
Aynicalut = Ayn Calut/Ayn-ı Calut/Aynicalut Savaşı/Ayncalut
Mercidabık = Mercidabık Savaşı/Merc-i Dabık
Ridaniye = Ridaniye Savaşı/Reydaniye
Otlukbeli = Otluk Beli Savaşı
Sırpsındığı = Sırpsındığı Savaşı/Sırp Sındığı
Dandanakan = Dandanakan Savaşı/Dandanekan
Fransız İhtilali/Fransız Devrimi = Fransa Devrimi/Fransız Büyük Devrimi
Ekim Devrimi = Bolşevik Devrimi/Ekim Devrimleri
Cumhuriyet Halk Partisi = CHP
TBMM = Türkiye Büyük Millet Meclisi
Sovyetler Birliği = SSCB/Sovyet Rusya/Sovyetler
Doğu Roma = Bizans
Truva/Troya = Troia/Troy
Göbeklitepe = Göbekli Tepe
Hattuşa = Hattuşaş/Hatuşa/Hattusas
Çatalhöyük = Çatal Höyük
Afrodisias = Aphrodisias/Afrodisyas/Afrodisiyas
Halikarnas Mozolesi = Halikarnassos Mozolesi/Halikarnas Mausoleumu/Mausolos Anıtı
Parthenon = Partenon
Akropolis = Akropol/Acropolis
Pompei = Pompeii/Pompeyi/Pompey
Bastille = Bastil Hapishanesi/Bastiy
Guernica = Gernika/Guernika
Louvre = Luvr/Louvre Müzesi/Luvr Müzesi/Lour
Tenochtitlan = Tenoçtitlan/Tenoktitlan/Tenochtitlán
Rosetta/Rosetta Taşı = Reşit Taşı/Rozetta/Rozetta Taşı/Roseta
Ziggurat = Zigurat/Zikkurat/Zikurat
Hiyeroglif = Hieroglif/Hiyeroglifi/Hiyoroglif
Sfenks = Sphinx/Sifenks
Zigetvar = Szigetvar/Sigetvar/Zigetvar Seferi
Magosa = Mağusa/Gazimağusa/Famagusta
Belgrad = Belgrat/Beograd
Edessa = Edesa/Edassa
Neandertal = Neanderthal/Neandertal insanı/Neandertaller
Homo sapiens = Homo sapien/Homosapiens
Janissary = Yanissary/Janisary/Janissaries
Cülus = Culus
Darüşşifa = Darü'ş-şifa/Dar-üş Şifa
Reisülküttap = Reis-ül Küttab/Reisü'l-Küttab
Kaptanıderya = Kaptan-ı Derya/Kaptanı Derya
Şeyhülislam = Şeyh-ül İslam
Nürnberg = Nuremberg/Nurnberg
Orleans = Orlean/Orlean Bakiresi
Atlantik Okyanusu = Atlas Okyanus
Himalayalar = Himalaya/Himalaya Dağları
Alpler/Alp Dağları = Alp
And Dağları = And/Andes/Andes Dağları
Toroslar = Toros Dağları/Toros
Pireneler = Pirene/Pirene Dağları/Pireneler
Karpatlar = Karpat/Karpat Dağları
Rodoplar = Rodop/Rodop Dağları
Balkanlar = Balkan/Balkan Yarımadası
Bahamalar = Bahama/Bahama Adaları/Bahamas
Maldivler = Maldiv/Maldiv Adaları/Maldives
Seyşeller = Seyşel/Seyşel Adaları/Seychelles
Komorlar = Komor/Komor Adaları/Comoros
Filipinler = Filipin/Filipin Adaları/Philippines
Marshall Adaları = Marşal Adaları/Marşal/Marshall
Solomon Adaları = Solomon
Galler = Wales
Amerika Birleşik Devletleri = Amerika/Birleşik Devletler/USA
Birleşik Krallık = İngiltere/Büyük Britanya
Çekya = Çek Cumhuriyeti
Myanmar = Birmanya/Burma
Esvatini = Svaziland/Eswatini
Belarus = Beyaz Rusya
Fildişi Sahili = Fildişi Sahilleri/Fildişi Kıyısı
Gine-Bissau = Gine Bissav/Gine Bissao
Lihtenştayn = Liechtenstein/Lihtenştein/Liechtenştayn/Lihtenstayn
Lüksemburg = Luxembourg/Luksemburg
Letonya = Latviya
Botsvana = Botswana
Zimbabve = Zimbabwe
Mauritius = Moritus/Mauritus/Mauritiyus
Kosta Rika = Costa Rica
Moritanya = Mauritania
Sri Lanka = Srilanka
Singapur = Singapore
Kiev = Kyiv
Seul = Seoul
Pekin = Beijing/Peking
Pyongyang = Piyongyang/Pyonyang/Pyong Yang/Piyongyong/Pyongyong
Sidney = Sydney
Barselona = Barcelona
Tahran = Tehran
Cakarta = Jakarta
Canberra = Kanberra/Canbera
Kopenhag = Copenhagen/Kopenhagen
Varşova = Warsaw/Warszawa
Prag = Praha/Prague
Brüksel = Brussels/Bruksel
Bükreş = Bucharest/Bükreç
Budapeşte = Budapest
Lizbon = Lisbon
Stockholm = Stokholm/Stokolm
Reykjavik = Reykyavik/Reykavik/Rejkjavik/Reykjavık/Reykiyavik
Ljubljana = Lubliyana/Liubliana/Ljublana/Lübliyana/Lubyana
Priştine = Priştina/Pristina
Kişinev = Chişinau/Kişinau
Vilnius = Vilnus/Vilniüs
Tallinn = Talin
Valletta = Valetta/Valeta/Valletta
Katmandu = Kathmandu
Thimphu = Timpu/Timbu/Thimbu/Thimpu/Thimpfu
Phnom Penh = Pnom Pen/Pnom Penh/Phom Penh/Phnom Pen
Kuala Lumpur = Kuala Lumpor/Kualalumpur
Vientiane = Viyentiyan/Vientian/Vientyan/Viyentian
Bandar Seri Begawan = Bandar Seri Begavan/Bender Seri Begavan/Bandar Seri Begevan
Nepido = Naypyidaw/Neypido/Naypyitaw/Nay Pyi Taw
Dakka = Dhaka
Abu Dabi = Abu Dhabi/Ebu Dabi/Abudabi
Riyad = Riyadh
Addis Ababa = Adis Ababa/Addis Abeba/Adis Abeba
Yaoundé = Yaunde/Yavunde
Yamoussoukro = Yamusukro/Yamusokro
Ouagadougou = Vagadugu/Uagadugu/Ouagadugu
Encemine = N'Djamena/Ndjamena/Encamena/Njamena
Nuakşot = Nouakchott/Nuakçot
Mogadişu = Mogadişo/Mogadiscio
Kinşasa = Kinshasa
Brazzaville = Brazavil/Brazzavil
Libreville = Librevil
Bangui = Bangi/Bangi
Konakri = Conakry
Trablus = Tripoli
Hartum = Khartoum/Hartoum
Kigali = Kigalli
Lilongve = Lilongwe
Port-au-Prince = Port o Prens/Porto Prens/Port of Prince/Port o Prins
Tegucigalpa = Tegusigalpa/Tegucigolpa
Karakas = Caracas
Havana = La Habana
Santiago = Santiago de Chile
Asunción = Asuncion/Asunsiyon/Asunsion
Buenos Aires = Buenos Ayres/Bones Aires/Buenos Aries/Buenos Eyres
Rio de Janeiro = Rio de Janerio/Rio de Janeyro/Rio
Montevideo = Montevidyo
New York = Nev York/Nüyork/Newyork
Las Vegas = Lasvegas/Las Wegas
Ottawa = Otava
Yellowstone = Yellovstone/Yelovstın/Yelloston
Yangtze = Yangçe/Yang Çe/Yangzı/Yangze/Yangtse
Meksiko = Mexico City/Meksika City/Mexico
Hakkâri = Hakkari
Istranca = Istranca Dağları/Yıldız Dağları/Istıranca
Eyfel Kulesi = Eiffel Kulesi/Eyfel/Eifel Kulesi
Şanlıurfa = Urfa
Shakespeare = Şekspir/William Shakespeare/Shakespare/Shakespear/Sheakspeare/Sheakespeare/Şekspır/Shekspir/Shakspeare/Vilyam Şekspir
Dostoyevski = Dostoevski/Fyodor Dostoyevski/Dostoyevsky/Dostoevsky/Dostoyevksi/Dostayevski/Dostoyevskiy
Tolstoy/Lev Tolstoy = Leo Tolstoy/Lev Nikolayeviç Tolstoy/Tolstoi/Lev Tolstoi
Çehov/Anton Çehov = Anton Chekhov/Chekhov/Çekov/Anton Çekov
Puşkin = Aleksandr Puşkin/Pushkin
Gogol = Nikolay Gogol
Gorki = Maksim Gorki/Gorky/Maksim Gorky
İvan Gonçarov = Ivan Gonçarov
Cervantes = Servantes/Miguel de Cervantes/Cervantez/Servantez
Don Kişot = Don Quijote/Don Quixote/Donkişot/Don Kihote
Victor Hugo = Viktor Hugo/Viktor Ügo/Victor Ugo/Viktor Hügo
Balzac = Balzak/Honore de Balzac/Honoré de Balzac
Stendhal = Stendal
Flaubert/Gustave Flaubert = Gustav Flaubert/Flober/Gustave Flober/Gustav Flober
Zola/Emile Zola = Emil Zola
Proust = Marcel Proust/Prust/Marsel Prust
Molière = Molyer/Moliyer
Montaigne = Montenye/Monteyn/Michel de Montaigne/Monteny
La Fontaine/Lafonten = Lafontaine/Lafontein/Lafontein/La Fonten/Jean de La Fontaine
Jules Verne = Jül Vern/Jul Vern/Jules Vern/Jül Verne/Jul Verne/Jule Verne
Charles Baudelaire = Şarl Bodler/Charles Bodler/Charles Baudelare/Baudelaire/Charles Baudlaire
Guy de Maupassant = Guy de Mopasan/Guy de Mopassan/Gi dö Mopasan/Guy de Maupasant
Alexandre Dumas = Alexander Dumas/Aleksandr Dumas/Aleksandre Düma/Alexandre Duma/Aleksander Dumas
Camus/Albert Camus = Albert Kamü/Kamü/Alber Kamü/Albert Kamu
Jean-Paul Sartre = Jan Pol Sartr/Jean Paul Sartr/Jan Paul Sartre/Sartre
Saint-Exupéry = Antoine de Saint-Exupéry/Sen Egzüperi/Saint Exupery/Saint Exupry/Exupery
Goethe = Göte/Gote/Johann Wolfgang von Goethe/Geothe/Göthe
Friedrich Nietzsche = Friedrich Niçe/Nietzsche/Niçe/Friedrich Nietsche/Friedrich Nietche/Fredrich Nietzsche/Friedrich Nietzche/Friedrich Nitche/Friedrich Nitzsche/Frederick Nietzsche/Friedrich Nietzcshe
Franz Kafka/Kafka = Frans Kafka/Kafka/Franz Kavka
Stefan Zweig = Ştefan Zweig/Stephan Zweig/Stefan Svayg/Stefan Zvayg/Stefan Zweing/Steven Zweig
Hermann Hesse = Herman Hesse/Herman Hese
Thomas Mann = Tomas Man
Bram Stoker = Brem Stoker/Bram Stocker
Daniel Defoe = Daniel Defo/Daniel de Foe
Charles Dickens = Çarls Dikens/Charles Dikens/Charles Dickins/Carles Dickens/Dickens
Jonathan Swift = Jonatan Swift/Conatan Svift
Oscar Wilde = Oskar Wilde/Oscar Wild/Oskar Vayld
George Orwell/Orwell = Corc Orvel/George Orwel/Georges Orwell/Corç Orvel
Hemingway/Ernest Hemingway = Ernest Hemingvey/Hemingvey/Ernst Hemingway/Ernest Hemmingway/Hemingvay/Ernest Hemingvay
Jack London = Cek Landın/Jak London
Mark Twain = Mark Tveyn/Mark Tvain/Mark Tven
John Steinbeck = John Steinback/Con Staynbek/John Steinbek/John Stainbeck
Agatha Christie = Agata Kristi/Agatha Cristie/Agatha Kristi/Agata Christie/Agatha Christi
Virginia Woolf = Virjinya Woolf/Virginia Wolf/Virjinya Vulf/Virginya Woolf
Jane Austen = Jane Austin/Ceyn Ostın/Jane Osten
Charlotte Brontë = Charlotte Bronte/Şarlot Bronte/Charlot Bronte
Emily Brontë = Emily Bronte/Emili Bronte
Edgar Allan Poe = Edgar Alan Poe/Edgar Allen Poe/Edgar Alan Po
Gabriel García Márquez = Gabriel Garcia Marquez/Gabriel Garsia Markez/Gabriel Garcia Markez/Marquez/Gabriel Garsiya Markez
Paulo Coelho = Paulo Koelho/Paolo Coelho/Paulo Coelo/Paulo Coelyo/Paul Coelho
Pablo Neruda = Paplo Neruda
Lorca = Federico Garcia Lorca/Lorka
Umberto Eco = Umberto Eko
Dante = Dante Alighieri
Boccaccio = Bokaçyo/Boccacio/Giovanni Boccaccio/Bokaçio
José Saramago = Hose Saramago/Jose Saramango
Ibsen/İbsen = Henrik İbsen/Henrik Ibsen
Hans Christian Andersen = Hans Kristian Andersen/Hans Christian Anderson/Hans Kristiyan Andersen/Andersen
Cengiz Aytmatov = Cengiz Aytmatof
Erich Fromm = Erih From/Eric Fromm
Herman Melville = Hermann Melville/Herman Melvil
Lewis Carroll = Lewis Carol/Luis Karol/Louis Carroll/Lewis Carrol/Levis Karol
Harper Lee = Harperlee
Khaled Hosseini = Halit Hüseyni/Khaled Hüseyni/Halid Hüseyni/Halid Hosseini/Khalid Hosseini/Khaled Hosseyni
Samed Behrengi = Samet Behrengi/Samed Behrangi
Ömer Hayyam = Ömer Hayam
Sherlock Holmes = Şerlok Holms/Sherlok Holmes/Şarlok Holms/Sherlock Holms
Robinson Crusoe = Robinson Kruzo/Robenson Kruzo/Robinson Cruso/Robinson Crusoé/Robinson Kruse/Robinson Kurusoe
Güliver = Gulliver/Guliver
Romeo ve Juliet = Romeo ve Jülyet/Romeo ve Julyet/Romeo Juliet/Romeo ve Juliyet/Romeo ve Jülyet
Othello = Otello/Otelo
Odysseus = Odiseus/Ulysses/Odisseus/Odyseus
Odysseia = Odise/Odyssey/Odessa Destanı/Odisseia/Odysea/Odysse
Frankenstein = Frankeştayn/Frankenştayn/Frankenşitayn/Frenkeştayn
Raskolnikov = Raskolnikof/Rodion Raskolnikov
Jean Valjean = Jan Valjan/Jean Valjan
Harry Potter = Heri Potır/Hari Potter/Herry Potter/Harry Poter
Oliver Twist = Oliver Tvist/Olivır Tvist
Pollyanna = Polyanna/Poliana/Polianna/Polyana/Pollyana
Moby Dick = Mobi Dik/Moby Dik/Mobydick
Attilâ İlhan = Atilla İlhan
Yusuf Has Hacib = Yusuf Has Hacip
Abdülhak Hâmit Tarhan = Abdülhak Hamid Tarhan/Abdülhak Hamid
Mehmet Akif Ersoy = Mehmet Akif/Mehmed Akif Ersoy
Neşet Ertaş = Neşat Ertaş
Nâzım Hikmet = Nazım Hikmet Ran
Reşat Nuri Güntekin = Reşat Nuri/Raşat Nuri Güntekin
Beethoven = Betoven/Ludwig van Beethoven/Bethoven/Beethowen/Bethooven/Bethoveen
Mozart = Motzart/Wolfgang Amadeus Mozart/Mozard
Bach = Johann Sebastian Bach/Bah/Johan Sebastian Bach
Chopin = Şopen/Frederic Chopin/Chopen/Shopin
Çaykovski = Tchaikovsky/Pyotr İlyiç Çaykovski/Çaykovsky/Tchaikovski/Çaykofski
Vivaldi = Antonio Vivaldi
Verdi = Giuseppe Verdi
Brahms = Johannes Brahms/Brams
Schubert = Şubert/Franz Schubert
Schumann = Şuman/Robert Schumann
Haydn = Joseph Haydn/Hayden/Haydın
Liszt/Franz Liszt = List/Franz List
Rossini = Gioachino Rossini/Rosini
Şostakoviç = Shostakovich/Dmitri Şostakoviç
Stravinski = Stravinsky/İgor Stravinski
Rahmaninov = Rachmaninoff/Rachmaninov/Rahmaninof/Sergey Rahmaninov
Mussorgsky = Musorgski/Mussorgski/Modest Mussorgsky
Picasso/Pablo Picasso = Pikasso/Pablo Pikasso/Picaso/Pablo Picaso
Van Gogh/Vincent van Gogh = Vangog/Van Gog/Vincent van Gog/Vinsent van Gogh/Van Gough/Vincent van Gough/Van Goh/Van Googh/Vangoh/Vincent
Monet/Claude Monet = Claude Mone/Klod Mone/Mone
Manet/Edouard Manet = Eduard Manet/Edouard Mane
Matisse/Henri Matisse = Henri Matis/Henry Matisse/Matis
Cézanne/Paul Cézanne = Sezan/Paul Sezan/Pol Sezan
Degas/Edgar Degas = Edgar Dega/Dega
Renoir = Pierre-Auguste Renoir/Renuar/Auguste Renoir
Rembrandt = Rembrant/Rembrand/Rembrandt van Rijn
Michelangelo = Mikelanj/Mikelanjelo/Mikelangelo/Michalengelo/Michelangello/Michel Angelo/Mikelancelo/Mikel Anj
Rafael/Raffaello = Raphael/Raffael/Rafaello/Raffaello Sanzio
Botticelli = Boticelli/Sandro Botticelli/Botiçelli
Caravaggio = Karavaggio/Caravagio/Karavacyo/Caravacio
Goya = Francisco Goya
Vermeer/Jan Vermeer = Johannes Vermeer/Vermer
Dali/Salvador Dali = Salvodor Dali/Dalí
Klimt/Gustav Klimt = Gustave Klimt
Edvard Munch = Edward Munch/Edvard Munk/Edward Munk/Edvard Münch
Frida Kahlo = Frida Kalo/Firida Kahlo/Frida Khalo
Kandinsky = Vasili Kandinski/Kandinski/Wassily Kandinsky
Banksy = Banksi
Ivan Ayvazovski = İvan Ayvazovski/Ayvazovski/Ivan Aivazovsky/Ayvazovsky
Velázquez/Velazquez = Velaskez/Diego Velazquez/Velasquez
Mona Lisa = Monalisa/Mona Liza/Monaliza
Charlie Chaplin = Çarli Çaplin/Şarlo/Charli Chaplin/Charles Chaplin/Charlie Chaplen/Carli Caplin
Alfred Hitchcock/Hitchcock = Alfred Hiçkok/Hiçkok/Alfred Hitchkock/Alfred Hitchcook
Steven Spielberg/Spielberg = Stephen Spielberg/Steven Şpilberg/Steven Speilberg/Steven Spilberg/Spilberg
Quentin Tarantino/Tarantino = Tarantıno/Quentin Tarantino
Arnold Schwarzenegger = Arnold Şvarzeneger/Arnold Schwarzeneger/Arnold Schwarznegger/Arnold Swarzenegger/Arnold Schwarzenager/Arnold Şıvarzeneger/Arnold/Arnold Schwartzenegger
Sylvester Stallone = Silvester Stallone/Sylvester Stalone/Silvester Stalone/Silvestır Stalon
Leonardo DiCaprio = Leonardo di Kaprio/Leonardo Dicapryo/Leonardo Di Caprio/Leonardo Dikaprio
Bruce Lee = Brus Li/Bruce Li/Burus Li
Jackie Chan = Ceki Çen/Jacky Chan/Jackie Chen/Jeki Çen/Jackie Çen/Jaki Çan
Johnny Depp = Johny Dep/Coni Dep/Jhonny Depp/Jonny Depp/Johnny Deep/Johhny Depp
Brad Pitt = Bred Pit/Brat Pitt
Tom Cruise = Tom Kruz/Tom Cruse/Tom Kruse
Robert De Niro = Robert de Nero/Robert Deniro
Al Pacino = Al Paçino/El Paçino/Alpacino
Marilyn Monroe = Merilin Monro/Marlyn Monroe/Marlin Monroe/Marilin Monroe/Marilyn Monreo/Merlin Monroe
Michael Jackson = Maykıl Ceksın/Michel Jackson/Micheal Jackson/Maykıl Jackson/Maykil Ceksin/Maykıl Cekson
Jackson = Ceksın/Cekson
Elvis Presley = Elvis Presli/Elvıs Presley/Elvis Pressley
Freddie Mercury = Fredi Merküri/Freddy Mercury/Fredy Mercury/Fredie Mercury
Bob Marley = Bob Marli
Celine Dion = Selin Diyon/Selin Dion/Celin Dion
Shakira = Şakira
Lady Gaga = Leydi Gaga
Edith Piaf = Edit Piyaf/Edit Piaf/Edith Piyaf
Pavarotti = Luciano Pavarotti/Pavaroti
Batman = Betmen/Batmen
Süpermen = Superman/Süperman/Supermen
Örümcek Adam = Örümcekadam/Spider-Man/Spiderman
Mickey Mouse = Miki Maus/Miki Mouse/Mickey Mause/Micky Mouse/Mickey Maus/Miki Fare/Miky Mouse
Donald Duck = Donald Dak/Donald Dack
Bugs Bunny = Bags Bani/Bugs Bani/Bax Bunny/Bugs Buny/Baks Bani
Tweety = Tivitii/Tviti/Tweeti/Twety/Tvity/Tivity/Tuiti
Sylvester = Silvester/Silvestır
Scooby Doo = Skubi Du/Scoobydoo/Scoby Doo/Scooby Do/Skubi Doo/Skuby Doo
Snoopy = Snupi/Snopy
Garfield = Garfild/Garfilt
Pikachu = Pikaçu/Pikacu
Süngerbob = Sünger Bob/Süngerbob Karepantolon/Sünger Bob Kare Pantolon/Spongebob
Shrek = Şrek
Bambi = Bembi
Casper = Kasper/Gasper/Kesper
Voldemort = Lord Voldemort/Valdemort/Voldemor/Voldomort
Hermione = Hermiyon/Hermione Granger/Hermiyone/Hermoine/Hermayoni/Harmione/Hermonie
Gandalf = Gandalff/Gendalf
Gollum = Golum/Smeagol/Smeagol Gollum/Golem
Frodo = Frodo Baggins
Darth Vader = Dart Veyder/Dart Vader/Darth Veyder/Dark Vader/Darth Wader/Dart Veydır
Luke Skywalker = Luk Skayvolkır/Luk Skywalker/Luke Skywolker/Luk Sikayvolkır/Luke Skaywalker
Yoda = Üstat Yoda/Usta Yoda
Indiana Jones = İndiana Jones/Indiana Cons/İndiyana Cons/İndiana Cons
James Bond = Ceyms Bond/Jems Bond
Jack Sparrow = Kaptan Jack Sparrow/Cek Sperov/Jack Sparov/Cek Sparov/Jack Sperrow
Lucky Luke/Red Kit = Red Kid/Redkit/Laki Luk
Obelix = Oburiks/Hopdediks/Obeliks
Tenten = Tintin
King Kong = Kingkong
Cinderella = Sindirella/Sinderella/Külkedisi/Cindirella
Aladdin = Alaaddin/Alaattin/Alladin/Aladin
Mowgli = Mogli/Movgli
Zorro = Zoro
Tarzan = Terzan
Rocky = Roki/Rocky Balboa
Doraemon = Doremon
Cruella = Kruella/Cruella de Vil
Groot = Grut
Kont Drakula = Kont Dracula/Drakula/Dracula
Barış Manço = Barış Manco
Disney = Walt Disney/Disny/Disniy
Guggenheim = Gugenheim/Guggenhaym/Gugenhaym
Hollywood = Holivut/Holivud/Hollivud/Holywood/Hollvood
Eurovision = Örovizyon/Eurovizyon/Örövizyon/Eurovison
Flamenko = Flamenco
Jazz = Caz
Notre Dame = Notr Dam/Notredam/Notre Dam
Titanik = Titanic
Einstein = Albert Einstein/Aynştayn/Anştayn/Ayınştayn/Einstain/Einstien/Albert Aynştayn/Eistein/Aynştain/Enstein
Newton/Isaac Newton = İsaac Newton/Nivton/Isac Newton/İzak Nevton/Issac Newton/İsak Newton/Ayzek Nivtın/Sir Isaac Newton
Tesla/Nikola Tesla = Nicola Tesla/Nikolay Tesla
Hawking = Stephen Hawking/Hoking/Havking/Hawkins/Stephen Hoking
Freud = Froyd/Sigmund Freud/Froyt/Sigmund Froyd/Fröyd/Fruid
Kepler = Johannes Kepler
Mendel = Gregor Mendel
Hubble/Edwin Hubble = Edvin Hubble/Habıl/Edwin Habıl
Faraday = Michael Faraday/Faradey
Schrödinger = Schrodinger/Şrödinger/Erwin Schrödinger/Şırödinger/Shrödinger/Schroedinger
Rutherford = Radırford/Ernest Rutherford/Raderford/Rutherfort
Lamarck = Lamark/Jean-Baptiste Lamarck
Fleming/Alexander Fleming = Aleksander Fleming/Alexsander Fleming/Aleksandr Fleming/Alexandre Fleming/Alexander Flemming
Marie Curie/Curie = Mari Küri/Madam Curie/Küri/Marie Küri/Madame Curie/Maria Curie/Marie Cruie/Mary Curie
Alexander Graham Bell = Graham Bell/Aleksander Graham Bell/Alexander Gram Bell/Aleksandr Graham Bell/Alexandre Graham Bell/Alexander Grahambell/Alexander Graam Bell
Thomas Edison = Tomas Edison/Edison/Thomas Alva Edison/Tomas Alva Edison/Thomas Edisson
James Watt = Ceyms Vat/James Wat/Jems Watt
Yuri Gagarin = Yuriy Gagarin/Juri Gagarin/Yuri Gagari
Neil Armstrong = Nil Armstrong/Niel Armstrong/Neil Amstrong/Nail Armstrong/Neil Armstorng
Steve Jobs = Stiv Cobs/Steve Job/Stev Jobs/Steven Jobs
Bill Gates = Bil Geyts/Bill Gate/Bil Gates
Elon Musk = Elan Musk/Elon Mask/Elan Mask/İlon Mask
Mark Zuckerberg/Zuckerberg = Mark Zukerberg/Zukerberg/Mark Zuckenberg/Mark Zakırbörg/Marc Zuckerberg/Mark Zuckerburg
Benjamin Franklin = Bencamin Franklin/Benjamin Frenklin
Blaise Pascal = Blez Paskal/Blaise Paskal/Pascal/Balise Pascal/Blaze Pascal
Alessandro Volta = Alesandro Volta/Aleksandro Volta/Alexandro Volta/Volta
Alan Turing = Alan Türing/Allan Turing/Alen Turing
Fibonacci = Fibonaççi/Leonardo Fibonacci/Fibonaci/Fibbonaci/Fibonnaci
Guglielmo Marconi = Marconi/Guglielmo Markoni/Gugliemo Marconi/Guglielmo Marcony/Gulyelmo Markoni
Louis Braille/Braille = Louis Brail/Lui Brayl/Brail/Brayl/Louis Braile/Braile
Joystick = Coystik/Joistik/Joystik/Coyistik
Bluetooth = Blutut/Blututh/Bluetoot/Bluetoth/Bulutut
Volkswagen = Vosvos/Volswagen/Volksvagen/Wolkswagen/Volkswogen/Wosvagen/Vosvagen/Wolswagen
Twitter = Tivitır/Tvitır/X
Huawei = Huavey/Huvavey/Huawey/Huaweii
Photoshop = Fotoşop/Fotoshop/Photoşop/Adobe Photoshop
Playstation = Pleysteyşın/Play Station
Facebook = Feysbuk/Facebok
Google = Gugıl/Gogle
YouTube = Yutup/Yutub/You Tube/Youtup
Netflix = Netfliks/Netfilix/Netfiliks/Netflix
Instagram = İnstagram/İnsta/Instegram/İnstegram
Python = Paytın/Piton/Pyton/Phyton/Payton
Linux = Linüks/Lınux
Drone/Dron = Dıron/Droon/Dorn
Bowling = Boling/Bovling/Bowlink/Bovlink
Snowboard = Snovbort/Snovbord/Snowbord/Sinovbort/Snowboad
Squash = Skuaş/Skvoş/Squaş
Squat = Skuat/Skuvat/Sıkuat
Crawl = Kravl/Krol/Crol/Kravıl
Rugby = Ragbi/Rugbi/Ragbı
spor> Curry = Köri/Stephen Curry
Stephen Curry = Steph Curry/Stefan Curry/Steven Curry/Stefın Köri
Kick boks = Kickboks/Kick Box/Kickboxing/Kikboks/Kik Boks
Muay Thai = Muay Tay/Muaythai/Muay Tai
Cristiano = Kristiano/Kristiyano/Christiano/Cristiyano
Cristiano Ronaldo = Cristiano/Kristiano Ronaldo/Kristiyano Ronaldo/Christiano Ronaldo/Christiano/Kristiano/Cristiyano Ronaldo/Ronaldo
Lionel Messi = Lionel Mesi/Leonel Messi/Lyonel Messi/Messi/Liyonel Messi
David Beckham = Deyvid Bekım/David Bekham/David Becham/David Beckam/Deyvid Bekam
Johan Cruyff/Cruyff = Johan Cruijff/Cruijff/Kroyf/Johan Kroyf/Cruyf/Johan Cruyf/Yohan Kroyf/Cryuff/Johan Cryuff
Beckenbauer = Franz Beckenbauer/Bekenbaur/Bekenbauer/Beckenbaur
Gheorghe Hagi = George Hagi/Hagi/Georghe Hagi/Gheorge Hagi/Georgi Hagi/Corç Hagi
Michael Schumacher = Mikael Şumaher/Michael Şumaher/Michael Schumaher/Michael Shumacher/Micheal Schumacher/Michel Schumacher/Mihael Şumaher
Michael Phelps = Maykıl Felps/Micheal Phelps/Michael Felps
Muhammed Ali = Muhammet Ali/Muhammad Ali/Muhammed Ali Clay
Mike Tyson = Mayk Taysın/Mike Tayson/Mayk Tayson/Mike Taysın
Usain Bolt = Useyn Bolt/Hussein Bolt/Usein Bolt/Yusein Bolt/Usian Bolt
Robert Lewandowski = Robert Levandovski/Robert Lewandovski/Lewandowski/Robert Lewandowsky
Kylian Mbappé = Kilyan Mbape/Kylian Embape/Kylian Mbape/Kilian Mbappe/Mbappe/Killian Mbappe
Garry Kasparov = Gari Kasparov/Gary Kasparov/Garri Kasparov
Magnus Carlsen = Magnus Karlsen/Magnus Carlson
Nadia Comaneci = Nadya Komaneçi/Nadia Komaneci/Nadya Comaneci/Nadia Comaneçi/Nadia Komaneçi
Shaquille O'Neal = Şakil Onil/Shaquille Oneil/Shaquil Oneal/Shaquille O'Neil/Şekil Onil/Shaq/Shaquile Oneal
Dirk Nowitzki = Dirk Novitski/Dirk Nowitzky/Dirk Nowitski/Dirk Novitzki
Ricardo Quaresma = Rikardo Kuaresma/Rikardo Quaresma/Quaresma/Ricardo Kuaresma/Ricardo Karesma
Pep Guardiola = Pep Gardiola/Pep Guardiyola/Pep Quardiola
Jürgen Klopp = Yürgen Klop/Jurgen Kloop
José Mourinho = Jose Morinho/Jose Murinho/Jose Mourinyo/Jose Morinyo/Jose Muriniyo
Lefter Küçükandonyadis = Lefter/Lefter Küçükandoniadis/Lefter Küçükandonyatis/Lefter Küçük Andonyadis
Liverpool = Livırpul/Liverpol/Livarpool
Chelsea = Çelsi/Chelsi/Chealse
Manchester = Mançester/Mençıstır
Marsilya = Marseille
Münih = Munich/München
Diwali = Divali/Dipavali
Halloween = Haloween/Hallowen/Helovin/Helovın/Halovin/Halovin
Noodle = Nudıl/Nudle/Nodle/Noodles/Nudul
Kruvasan = Croissant/Kuruvasan/Kruasan
Espresso = Ekspresso/Expresso/Espreso
Üç Silahşörler = Üç Silahşör/Üç Silahşorlar/3 Silahşörler
Garipçiler = Garip/Garip Akımı/Birinci Yeni/Garipçi
Yedi Meşaleciler = Yedi Meşale/Yedi Meşaleci
Minyonlar = Minyon/Minions/Minionlar
Şirinler = Şirin/Smurfs
Ninja Kaplumbağalar = Ninja Kaplumbağa
Vurmalılar = Vurmalı çalgılar/Vurmalı/Vurmalı çalgı
Üflemeli çalgılar = Üflemeliler/Üflemeli/Üflemeli çalgı
Yaylı çalgılar = Yaylılar/Yaylı/Yaylı çalgı
Haritalar = Harita/Google Haritalar/Google Harita
Üçüzler = Üçüz
Işıklar = Işık
Eller = El
Çiftler = Çift
Veteranlar = Veteran
Anafartalar = Anafarta
sanat> Vikingler = Viking
Endülüs = Endülüs Emevi/Endülüs Emevileri/Andalus/El Endülüs
Üçüncü Ur Hanedanı = Üçüncü Ur/Ur/Sümer/Sümerler/Üçüncü Ur Sülalesi/Ur Hanedanı/Yeni Sümer
tarih> Pontus = Pontuslular/Pontos/Pontus Rum
Alman = Almanlar/Almanya
Japon = Japonlar
İnuit = İnuitler/Inuit/Eskimo/Eskimolar
Levanten = Levantenler
Kayı = Kayılar/Kayı Boyu
Kınık = Kınıklar/Kınık Boyu
Brest Litovsk = Brest Litowsk/Brest-Litovski/Brest Litovks/Brest Litovsk Barışı
Belgrad Antlaşması = Belgrat Antlaşması/Belgrade Antlaşması
Varşova Paktı = Warsaw Paktı/Warszawa Paktı
Potsdam Bildirisi = Postdam Bildirisi/Potsdam
Dömeke = Dömeke Savaşı/Domokos/Domokos Savaşı
Zenta = Senta/Senta Savaşı
Niğbolu = Niğbolu Savaşı/Nikopolis/Nicopolis
Kosova Savaşı = Kosovo Savaşı
Mohaç = Mohaç Savaşı/Mohacs/Mohács
Zama = Zama Savaşı
Kadeş = Kadeş Antlaşması/Kadeş Barışı/Kadesh
Talas = Talas Savaşı
Çaldıran = Çaldıran Savaşı
Preveze = Preveze Deniz Savaşı/Prevesa
Yassıçemen = Yassıçemen Savaşı/Yassı Çemen
Prut Antlaşması = Pruth Antlaşması/Purut Antlaşması
Prut Savaşı = Pruth Savaşı/Purut Savaşı
Vasvar = Vaşvar/Vasvar Barışı
Falkland Savaşı = Malvinas Savaşı/Falklend Savaşı/Folkland Savaşı/Falkland Adaları Savaşı
Stalingrad = Stalingrat
Lepanto = Lepanto Savaşı/Lepante
Maraton Savaşı = Marathon Savaşı
Leipzig Savaşı = Leipzig Muharebesi/Laypsig Savaşı
Yom Kippur = Yom Kipur/Yom Kipur Savaşı
Vietnam Savaşı = Viyetnam Savaşı/Vietnam Harbi
Yüzyıl Savaşları = 100 Yıl Savaşları/100 Yıl Savaşı
Otuz Yıl Savaşları = 30 Yıl Savaşları/30 Yıl Savaşı
İnebahtı = İnebahtı Deniz Savaşı/Lepanto
Kasr-ı Şirin = Zühab/Kasr-ı Şirin Antlaşması
Hünkâr İskelesi = Hünkar İskelesi Barışı
Marshall Planı = Marşal Planı/Marshal Planı/Marshall Yardımı
Yalta = Yalta Konferansı
Plevne = Pleven
Viyana Kuşatması = Viyana Kuşatmaları/Wien Kuşatması
Cromwell = Kromvel/Oliver Cromwell/Kromwell
Jean Jaurès = Jan Jores/Jean Jores
Julianus = Julian/Jülyen/Jülyanus/Julyanus
tarih> İskender/Büyük İskender = Alexander/Aleksandros/Büyük Aleksandr/Makedonyalı İskender
Gordion = Gordiyon/Gordium
Buda = Budin
Hacıvat ve Karagöz = Hacivat ile Karagöz/Hacivat Karagöz/Karagöz ve Hacivat/Karagöz ile Hacivat/Karagöz Hacivat
Firavun = Pharaoh
Yugoslavya = Yugoslavia
Çekoslovakya = Çekoslavakya/Czechoslovakia
Midway = Midvey/Midvey Savaşı
Aspendos = Aspendus
Karun = Krezüs/Kroisos
Issık Göl = Issık Gölü/Isık Göl
Napolyon = Napolion
Wales/Galler = Galer
Amsterdam = Amesterdam
Atina = Athens
Bangkok = Bankok/Banghok
Bern = Berne
Bogota = Bagota
Brasilia = Brazilia
Bratislava = Pressburg
Beyrut = Beirut
Cannes = Kan
Casablanca = Kazablanka
Cenevre = Geneva
Johannesburg = Yohannesburg/Johanesburg
Kilimanjaro = Kilimancaro/Klimanjaro
Kahire = Cairo
Havana = Habana
Katar = Qatar
Kudüs = Jerusalem
Niagara = Niyagara/Niagra
Yucatan = Yukatan
Zanzibar = Zengibar
Zambezi = Zambesi
Zürih = Zurich/Zürich
Viyana = Wien/Vienna
Vezüv = Vesuvius/Vezuv
Volga = İdil/Wolga
Venezuela = Venezüella/Venezuella
Vaduz = Vadus
Vanuatu = Vanuato
Vietnam = Viyetnam
Titicaca = Titikaka
Şikago/Chicago = Çikago
Rotterdam = Roterdam
Semerkant = Samarkand/Samarkant/Semerkand
Saraybosna = Sarajevo
Sofya = Sofia
Roseau = Rozo
Podgorica = Podgoritsa
Pretoria = Pretorya
Paramaribo = Paramoribo
Orinoko = Orinoco
Okavango = Okovango
Ontario = Ontaryo
Mekong = Mekong Nehri
Moldova = Moldovya
Nepal = Nebal
Nairobi = Nayrobi
Niamey = Niyamey
Nikaragua = Nicaragua
Mikronezya = Micronesia
Madagaskar = Madagascar
Luanda = Luvanda
Loire = Loir
Lesotho = Lesoto
Kamboçya = Kamboçia/Cambodia
Kamçatka = Kamchatka
Kiribati = Kiribas
Honduras = Hondüras
Hanoi = Hanoy
Helsinki = Helsinky
Guatemala = Guetamala/Guvatemala
Guyana = Guayana
Galapagos = Galapagos Adaları
Gaborone = Gaboron
Etna = Aetna
Estonya = Estonia
Erivan = Yerevan
Ekvador = Ecuador
Dublin = Dablin
Bolivya = Bolivia
Botsvana = Botsuana
Bridgetown = Bridgetavn/Bridge Town
Georgetown = Corctavn/George Town
Kingstown = Kings Town
Freetown = Fritavn/Free Town
Cape Town = Kap/Keyp Tavn/Cape Tavn/Keyptavn/Capetavn
Güney Tarawa = Tarawa
Lilongve = Lilongue
Mbabane = Babane
Svalbard = Svalbart
Tasmanya = Tazmanya/Tasmania
Tiflis = Tbilisi
Tiran = Tirana
Üsküp = Skopje
Ulan Batur/Ulanbator = Ulan Bator/Ulaanbaatar/Ulan Batır
Uruguay = Urugay
Paraguay = Paragay
Urmiye Gölü = Urumiye Gölü
Ürümçi = Urumçi/Urumqi
Trinidad ve Tobago = Trinidat ve Tobago
Tunus = Tunis
Sri Lanka = Siri Lanka
Hipokrat = Hippokrates/Hipokrates/Hippocrates
Harvey = William Harvey/Vilyım Harvey
Mendeleyev = Dmitri Mendeleyev/Mendeleev/Mendelyev
Lavoisier = Lavoazye/Antoine Lavoisier/Lavoiser/Lavuazye
Jenner = Edward Jenner/Cenner
Nobel = Alfred Nobel
Röntgen = Wilhelm Röntgen/Rontgen/Wilhelm Conrad Röntgen
Van der Waals = Van der Vals/Van der Wals/Van der Valls
Betelgeuse = Betelgöz/Betelgeus/Betelgeuz
James Webb = Ceyms Veb/James Web/James Webb Uzay Teleskobu/James Webb Teleskobu
James Clerk Maxwell = James Maxwell/Maxwell/Ceyms Klerk Maksvel/James Clark Maxwell/Maksvel
Halley = Halley Kuyruklu Yıldızı/Haley
Joule = Jul/Cul/James Joule
Coulomb = Kulon/Kulomb/Charles Coulomb
Planck = Max Planck/Plank
Doppler = Christian Doppler/Doplır
Bernoulli = Bernuli/Bernoulli Prensibi/Daniel Bernoulli
Volvox = Volvoks
Celsius = Selsiyus/Selsius/Celcius/Santigrat
Fahrenheit = Fahrenayt/Fahranhayt/Fahrenhayt/Fahreneit
Ohm = Om/Georg Simon Ohm
Pisagor = Pythagoras/Pitagoras/Pisagor Teoremi
Öklid = Euclid/Euklides/Öklit
Thales = Tales
Homeros = Homer/Homerus
Sofokles = Sophokles/Sophocles
Euripides = Öripides/Evripides
Aldous Huxley = Aldus Haksli/Aldous Huksley/Aldoux Huxley/Aldous Haksley/Huxley
Erich Maria Remarque = Erich Maria Remark/Erih Maria Remark/Remarque
Harriet Beecher Stowe = Harriet Beecher Stove/Harriet Beecher
Jean Webster = Jean Vebster/Jan Webster
Tennessee Williams = Tenesi Vilyıms/Tennessee William
Tom Sawyer = Tom Soyer/Tom Savyer/Tom Sövyer/Tom Sayer
Dan Brown = Den Braun/Dan Braun/Den Brown
James Joyce = Ceyms Coys/James Joys
Jane Eyre = Jane Eyr/Ceyn Eyr/Jane Eyer
Margaret Mitchell = Margaret Miçel/Margaret Michell
Mary Shelley = Meri Şelli/Mary Shelly/Meri Şeli
Michael Ende = Mişel Ende/Mihael Ende/Micheal Ende
Jorge Luis Borges = Jorge Louis Borges/Horhe Luis Borges/Borges
Rainer Maria Rilke = Rayner Maria Rilke/Rilke
Rabindranath Tagore = Tagore/Rabindranat Tagor
Ray Bradbury = Rey Bradbury/Ray Bradburi/Ray Bredbıri
Roald Dahl = Rold Dahl/Ronald Dahl/Roald Dal
Robert Louis Stevenson = Robert Luis Stevenson/Robert Stevenson/Robert Lui Stevenson
Patrick Süskind = Patrik Suskind/Patrick Suskınd/Patrik Süzkind
Panait Istrati = Panait İstrati
Pearl S. Buck = Pearl Buck/Pörl Bak
F. Scott Fitzgerald = Scott Fitzgerald/Skot Fitzgerald/Fitzgerald/Francis Scott Fitzgerald
J.D. Salinger = Salinger/J.D. Selincır/Jerome David Salinger
Carlo Collodi = Karlo Kolodi/Carlo Colodi
Edmond Rostand = Edmond Rostan/Edmon Rostan/Edmund Rostand
Doris Lessing = Doris Lesing
Johanna Spyri = Yohanna Spiri/Johanna Spiri
Louisa May Alcott = Luiza May Alkot/Louisa May Alcot/Louise May Alcott
Kazancakis = Kazantzakis/Nikos Kazancakis/Nikos Kazantzakis
Lermontov = Mihail Lermontov/Lermontof
Turgenyev = Turgenev/İvan Turgenyev/İvan Turgenev/Turgenyef
Tolkien = J.R.R. Tolkien/Tolkin/Tolkein/Tolkiyen
Truman Capote = Truman Kapote/Truman Kapot
Thomas More = Tomas Mor/Thomas Moore/Thomas Mor
Viktor Frankl = Viktor E. Frankl/Viktor Frankel
Sun Tzu = Sun Zu/Sun Tsu/Sun Çu
Vasconcelos = Jose Mauro de Vasconcelos/Vaskonselos/Vasconselos
Dorian Gray = Doryan Gray/Dorian Grey/Doryın Grey
Faust = Faustus/Faus
Zerdüşt = Zerdüst/Zarathustra/Zerdüş
Notre Dame'ın Kamburu = Notre Dame Kamburu/Notr Dam'ın Kamburu/Notredamın Kamburu
Üç Silahşörler = Three Musketeers
Andy Warhol = Andi Varhol/Endi Varhol/Andy Warholl/Warhol
Anthony Hopkins = Antoni Hopkins/Entıni Hopkins/Antony Hopkins
Audrey Hepburn = Odri Hepbörn/Audrey Hepbur/Audry Hepburn/Odrey Hepburn
Akira Kurosawa = Kurosawa/Akira Kurasawa
Christopher Nolan = Kristofır Nolan/Kristofer Nolan/Christoper Nolan
Clint Eastwood = Klint İstvud/Clint Eastvud/Clint Eastwod/Clint Estwood
Clown = Klovn/Klaun
Charlie Brown = Çarli Braun/Charli Brown/Çarli Brown
David Fincher = Deyvid Finçır/David Finçer
Debussy = Claude Debussy/Debusi/Debüsi
Dürer = Albrecht Dürer
Dvorak = Antonin Dvorak/Dvorjak/Dvojak
Ed Sheeran = Ed Şiran/Ed Sheran/Ed Şiren
Edvard Grieg = Edward Grieg/Edvard Grig
Edward Hopper = Edvard Hopır/Edwart Hopper
Emma Watson = Emma Vatsın/Ema Vatson
Ennio Morricone = Ennio Morikone/Enio Morricone/Ennio Moricone
Erik Satie = Eric Satie/Erik Sati
Eugène Delacroix = Delacroix/Öjen Delakrua/Eugene Delakrua/Delakrua/Ejen Delakrua
Fred Çakmaktaş = Fred Flintstone
Francis Ford Coppola = Fransis Ford Kopola/Francis Ford Copola/Coppola
Federico Fellini = Federiko Fellini/Fellini
Frank Sinatra = Frenk Sinatra
Gaudi = Antoni Gaudi/Antonio Gaudi
George Lucas = George Lukas/Corç Lukas
George Gershwin = Corç Gerşvin/George Gerşvin/George Gerhswin
Georges Braque = George Braque/Jorj Brak/Georges Brak/Braque
Grant Wood = Grant Vud/Grand Wood
Gustav Mahler = Mahler/Gustave Mahler
Haendel = Hendel/Georg Friedrich Haendel/Georg Friedrich Händel/Haendal
Hans Zimmer = Hanz Zimmer
Hayao Miyazaki = Miyazaki/Hayao Miyazakı
Iron Man = Ayrın Men/Demir Adam
Jean Reno = Jan Reno/Jean Renault
Jennifer Lawrence = Cenifır Lorıns/Jenifer Lawrence/Jennifer Lavrens/Jennifer Lorens
Jim Carrey = Cim Keri/Jim Carry/Jim Carey/Jim Kerry
James Cameron = Ceyms Kemırın/James Kameron/Jemes Cameron
Jaws = Covs
Jimi Hendrix = Jimmy Hendrix/Cimi Hendriks/Jimi Hendriks/Jimy Hendrix
John Lennon = Con Lenın/Jhon Lennon/John Lenon
John Williams = Con Vilyıms/John William
Johann Strauss = Yohan Ştraus/Johan Strauss/Johann Ştraus
Julia Roberts = Culya Rabırts/Julya Roberts
Joan Miró = Juan Miro/Miro
Jan van Eyck = Jan van Eyk/Van Eyck
Van Eyck = Jan van Eyck/Van Eyk
Leonard Cohen = Leonard Kohen/Lenard Cohen
Louis Armstrong = Lui Armstrong/Louis Amstrong
Lumière = Lumiyer/Lumier/Lumiere Kardeşler
Lumière Kardeşler = Lumiere/Lumiyer Kardeşler/Lumier Kardeşler
Madonna = Madona
Meryl Streep = Meril Strip/Merly Streep/Meryl Strip
Martin Scorsese = Martin Skorseze/Martin Scorcese/Martin Scorsesse/Martin Scorsesi
Mel Gibson = Mel Cibson/Mel Gipson
Mendelssohn = Felix Mendelssohn/Mendelson/Mendelsohn
Mike Wazowski = Mayk Vazovski/Mike Wazovsky
Orson Welles = Orson Vels/Orson Vells/Orson Wells
Offenbach = Jacques Offenbach/Ofenbah
Optimus Prime = Optimus Praym
Pachelbel = Johann Pachelbel/Pahelbel
Paganini = Niccolo Paganini
Paul McCartney = Pol Mekartni/Paul Mccartny/Paul McCarthney/Paul Mc Cartney
Peter Jackson = Piter Ceksın
Pink Floyd = Pink Floyt/Ping Floyd
Prokofyev = Prokofiev/Sergey Prokofyev
Puccini = Puçini/Giacomo Puccini/Pucini
Ravel = Maurice Ravel
Rodin = Auguste Rodin/Roden
Robert Downey Jr = Robert Downey/Rabırt Davni/Robert Davni Junior/Robert Downey Junior/Robert Downy Jr/Robert Dovni
Roman Polanski = Romen Polanski
Rimski-Korsakov = Rimsky Korsakoff
Rolling Stones = Roling Stons/The Rolling Stones/Roling Stones
Beatles = The Beatles/Bitıls/Bitles/Beatless
Saint-Saëns = Camille Saint-Saëns/Sen Sans/Sen-San
Stan Lee = Sten Li/Sten Lee
Stanley Kubrick = Stenli Kubrik/Stanley Cubrick/Kubrick
Tarkovski = Andrey Tarkovski/Tarkowski
Taylor Swift = Teylır Svift/Tylor Swift/Teylor Swift/Taylor Svift
Thor = Tor
Tom Hanks = Tom Henks/Tom Hangs
Tim Burton = Tim Börtın/Tim Barton
Toulouse-Lautrec = Tuluz Lotrek/Henri de Toulouse-Lautrec
Victor Fleming = Viktor Fleming/Victor Flemming
Zorro = Zorra
Alex de Souza = Aleks de Suza/Alex de Suza/Alex de Sousa/Alex
Chicago = Şikago/Chicago Bulls
Dortmund = Dormund/Borussia Dortmund
Dallas = Dalas
Ferenc Puskás = Puskas/Frenç Puşkaş/Ferenc Puskaş/Puşkaş
Eddy Merckx = Edi Merks/Eddie Merckx/Eddy Merks/Eddy Merx
Frankfurt = Frankfut/Eintracht Frankfurt
Glasgow = Glaskov/Glasgov/Glaskow
Ipswich = Ipsviç/Ipswic
Jesse Owens = Cesi Ovıns/Jessie Owens/Jesse Owen/Cesi Ovens
Juventus = Yuventus/Juventüs
Lakers = Los Angeles Lakers/Leykırs
LeBron James = Lebron Ceyms/Labron James
Leicester City = Leicester/Lestır Siti/Leister City/Lester City
Magic Johnson = Mecik Consın/Magic Jhonson/Mejik Johnson
Milwaukee = Milvoki/Milwauke/Milvauki/Milwakee
Mönchengladbach = Borussia Mönchengladbach/Monchengladbah/Münchengladbach
Newcastle = Nivkasıl/Newcastle United/Nevkastıl/New Castle
Pele = Pelé
Rafael Nadal = Rafa Nadal/Nadal
Serena Williams = Serena Vilyıms/Serena William/Sirena Williams
Venus Williams = Venüs Williams/Vinıs Vilyıms/Venus William
Tiger Woods = Taygır Vuds/Tiger Wood/Tayger Woods
Tony Hawk = Toni Hovk/Tony Hawks/Toni Havk
Vedat Muriqi = Vedat Muriç/Vedat Muriçi/Vedat Murici/Vedat Murigi
Victor Wembanyama = Wembanyama/Victor Wembenyama/Viktor Vembanyama
Uwe Seeler = Uve Zeler/Uwe Seler
Verstappen = Max Verstappen/Verstapen
Zugzwang = Zugzvang/Zugswang/Zugtswang
Ribaund = Rebound/Ribaunt
BMX = Bemeks/BiEmEks
Alfred Nobel = Nobel
Charles Babbage = Çarls Bebic/Charles Babage
Babbage = Charles Babbage/Babage
Charles Goodyear = Charles Gudyir/Goodyear/Çarls Gudyır
Christiaan Huygens = Christian Huygens/Huygens/Kristiyan Haygens
Dennis Ritchie = Dennis Ritche/Denis Riçi/Dennis Richie
Douglas Engelbart = Duglas Engelbart/Douglas Englebart
Dyson/James Dyson = Daysın/James Dayson
Edwin Land = Edvin Lend
Eli Whitney = Eli Vitni/Eli Witney/Elli Whitney
Elisha Otis = Elişa Otis/Eliza Otis/Otis
Evangelista Torricelli = Torricelli/Evangelista Toriçelli/Toriçelli
Ferdinand Porsche = Ferdinant Porşe/Ferdinand Porşe/Ferdinand Porche/Porsche
Firefox = Fayrfoks/Mozilla Firefox/Firefoks
Firmware = Fırmver/Firmver
Frank Whittle = Frank Vitıl/Frank Vitle/Frank Wittle
George Eastman = George Istman/Corç Istmın/George Estman
George Stephenson = George Stevenson/Corç Stivınsın/George Stephanson
Henry Ford = Henri Ford/Hanry Ford
Igor Sikorsky = İgor Sikorski/Sikorsky
Isaac Singer = İsak Singer/Isac Singer/Ayzek Singer
Jimmy Wales = Cimi Veyls/Jimmy Vales/Jimmy Weles
John Logie Baird = John Baird/Con Logi Berd/John Logi Beard
Joseph Lister = Jozef Lister/Cozef Listır
Karl Benz = Carl Benz
Kellogg = Kelog/John Harvey Kellogg/Will Keith Kellogg/Kellogs
Leeuwenhoek = Antonie van Leeuwenhoek/Löwenhuk/Leuvenhuk/Leeuwenhook/Levenhuk/Leewenhoek
Leo Baekeland = Leo Bakeland/Leo Bekeland
Linus Torvalds = Linus Torvald/Linus Torwalds
Minecraft = Maynkraft/Maincraft/Mine Craft
Newcomen = Nivkomın/Nevkomen/Thomas Newcomen
Thomas Newcomen = Newcomen/Tomas Nevkomen
Orville Wright = Orvil Rayt/Orville Right/Orvile Wright/Orvil Wright
Percy Spencer = Persi Spensır/Percy Spenser
Powerpoint = Pavırpoint/Pauer Point/Power Point/Microsoft Powerpoint
Ransomware = Rensımver/Ransomvare/Ransomwear
Rudolf Diesel = Rudolf Dizel/Rudolph Diesel
Samuel Morse = Samuel Mors
Steve Wozniak = Stiv Vozniyak/Wozniak/Steve Wosniak
Spotify = Spotifay/Spotfy
Solidworks = Solid Vorks/Solidwork
Swift = Svift/Suift
Tim Berners-Lee = Tim Berners/Tim Börnırs Li/Tim Barners Lee/Tim Berner Lee
Von Braun = Wernher von Braun/Fon Braun/Von Brown
TikTok = Tik Tak/Tiktak
Zeppelin = Zeplin
Zworykin = Vladimir Zworykin/Zvorikin/Vladimir Zvorikin/Zworikin
ZX Spectrum = ZX Spektrum/Zx Spectrumm
Uzay-zaman = Uzay ve zaman
Internet Explorer = İnternet Eksplorer/İnternet Explorer
Excel = Eksel/Microsoft Excel
Kwanzaa = Kuanza/Kvanza
Jacquard = Jakar/Jakard/Jaquard`;

  const temiz = (x) => x.trim().replace(/^~/, ''), bol = (m) => m.split('/').map((x) => x.trim()).filter(Boolean);
  const halk = new Map(), es = new Map(), KISI = 'tumu';
  const ekle = (h, k, v) => { const a = h.get(k); if (a) a.push(v); else h.set(k, [v]); };
  let kuruldu = false;
  function kur() {
    if (kuruldu) return; kuruldu = true;
    HALK.split('\n').forEach((s) => {
      const l = bol(s), tam = l.filter((x) => x[0] !== '~');
      const grup = { tam: tam.map(anahtar), eksik: l.filter((x) => x[0] === '~').map((x) => anahtar(temiz(x))) };
      new Set(tam.map(anahtar)).forEach((k) => ekle(halk, k, grup));
    });
    ES.split('\n').forEach((s) => {
      const k = s.match(/^(\w+)> /), [sol, sag] = s.slice(k ? k[0].length : 0).split(' = ').map(bol), hepsi = [...sol, ...sag].map(anahtar);
      new Set(sol.map(anahtar)).forEach((a) => ekle(es, a, { kat: k ? k[1] : KISI, hepsi }));
    });
  }
  setTimeout(kur, 300); // ilk soruda yazarken beklenmesin

  // Sorunun içinde zaten geçen ad cevap olamaz: "Külkedisi'nin İngilizce adı?" için "Külkedisi" sayılmaz
  function gecenler(soru) {
    const l = (soru || '').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(anahtar), k = new Set();
    l.forEach((_, i) => { for (let n = 1; n < 5 && i + n <= l.length; n++) k.add(l.slice(i, i + n).join('')); }); return k;
  }
  // Bir sorunun kabul edilen bütün yazılışları, ilk sorulduğunda hazırlanır
  const bellek = new WeakMap();
  function yazilislar(q) {
    let y = bellek.get(q); if (y) return y; y = { tam: new Set(), eksik: new Set(), halk: new Set() }; bellek.set(q, y); kur();
    const gecen = gecenler(q.soru), al = (x) => { if (!gecen.has(x)) y.tam.add(x); };
    // Tarih dışında yalnızca cevap topluluğun adıysa ("Kâğıdı bulan?" Çinliler); ülke soran "Çin" için "Çinliler" sayılmaz
    const halkMi = HALK_KAT.includes(q.kat) && /L[AE]R$/.test(sade(q.cevap[0]));
    q.cevap.map(anahtar).forEach((a) => {
      y.tam.add(a);
      for (const g of es.get(a) || []) if (g.kat === KISI || g.kat === q.kat) g.hepsi.forEach(al);
      if (q.kat === 'tarih' || halkMi) for (const g of halk.get(a) || []) { g.tam.forEach(al); g.eksik.forEach((x) => y.eksik.add(x)); [...g.tam, ...g.eksik].forEach((x) => { if (!gecen.has(x)) y.halk.add(x); }); }
    });
    return y;
  }
  BY.yazim = {
    sade, anahtar, yazilislar,
    dogruMu: (q, m) => { const a = anahtar(m), y = yazilislar(q); return !!a && (y.tam.has(a) || y.halk.size > 0 && y.halk.has(yalin(m))); },
    // Cevabın baştaki sözcükleri yazılmış, gerisi eksik: "Ankara Kalesi" için "Ankara", "Timurlular" için "Timur"
    eksik: (q, m) => { const s = sade(m); return s.length > 2 && (q.cevap.some((c) => sade(c).startsWith(s + ' ')) || yazilislar(q).eksik.has(anahtar(m))); },
  };
})();
