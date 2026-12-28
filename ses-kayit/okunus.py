"""Soru metnini sesli okunacak hale getirir. Ekranda görünen soruya dokunmaz."""
import re

BIR = 'sıfır bir iki üç dört beş altı yedi sekiz dokuz'.split()
ON = ' on yirmi otuz kırk elli altmış yetmiş seksen doksan'.split(' ')
SIRA = dict(sıfır='sıfırıncı', bir='birinci', iki='ikinci', üç='üçüncü', dört='dördüncü', beş='beşinci', altı='altıncı', yedi='yedinci',
            sekiz='sekizinci', dokuz='dokuzuncu', on='onuncu', yirmi='yirminci', otuz='otuzuncu', kırk='kırkıncı', elli='ellinci',
            altmış='altmışıncı', yetmiş='yetmişinci', seksen='sekseninci', doksan='doksanıncı', yüz='yüzüncü', bin='bininci', milyon='milyonuncu')
ROMA = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8, 'IX': 9, 'X': 10}
HARF = dict(A='a', B='be', C='ce', Ç='çe', D='de', E='e', F='fe', G='ge', Ğ='yumuşak ge', H='he', I='ı', İ='i', J='je', K='ka', L='le', M='me', N='ne',
            O='o', Ö='ö', P='pe', Q='kü', R='re', S='se', Ş='şe', T='te', U='u', Ü='ü', V='ve', W='dabılyu', X='iks', Y='ye', Z='ze')
# Harf adları: oyunun soru başında söylediği "Be harfi." kaydı bunlardan üretilir
HARF_ADI = {**{k: v for k, v in HARF.items() if k not in 'QWX'}, 'H': 'ha'}


def sayi(n):
    n = int(n)
    if n == 0: return 'sıfır'
    s = []
    for b, ad in ((10**9, 'milyar'), (10**6, 'milyon'), (1000, 'bin')):
        if n >= b:
            s.append(ad if b == 1000 and n // b == 1 else f'{sayi(n // b)} {ad}'); n %= b
    if n >= 100: s.append('yüz' if n < 200 else BIR[n // 100] + ' yüz'); n %= 100
    if n >= 10: s.append(ON[n // 10]); n %= 10
    if n: s.append(BIR[n])
    return ' '.join(s)


def sirali(n):
    s = sayi(n).split(); s[-1] = SIRA[s[-1]]; return ' '.join(s)


# Olduğu gibi bir kez değiştirilen özel yazımlar (sıra önemli)
OZEL = [
    ('"anane"', '"annane"'),    ('"www"yi', 'Üç dabılyuyu'), ('google.com', 'gugıl nokta kom'), ('Everyway That I Can', 'Evrivey Det Ay Ken'), ('Tears in Heaven', 'Tirs in Hevın'), ('İPhone', 'Ayfon'), ('iPhone', 'Ayfon'), ("Saint George's", 'Seynt Corcs'), ('mavi "in"', 'mavi in'),
    ("L'Arlésienne", 'Larlezyen'), ("Je t'aime", 'Jö tem'), ('Nukuʻalofa', 'Nukualofa'), ('"B, c, d"', '"Be, ce, de"'),
    ('’', "'"), ('NH₃', 'ne ha üç'), ('CH₄', 'ce ha dört'), ('H₂O', 'ha iki o'), ('H2O', 'ha iki o'), ('mc²', 'me ce kare'), ('2³', 'iki üzeri üç'),
    ('"O / Hakkâri', '"O, Hakkâri'), ("4/4'lük", 'dört dörtlük'), ('Ctrl+Z', 'kontrol ze'), ('Ctrl+C', 'kontrol ce'), ('Ctrl+V', 'kontrol ve'),
    ('# işaretiyle', 'Kare işaretiyle'), ('! ya da # gibi', 'ünlem ya da kare gibi'), ('#FF0000', 'kare fe fe sıfır sıfır sıfır sıfır'),
    ('TCP/IP', 'te ce pe, ay pi'), ("...'dir", 'nokta noktadır'), ('T. rex', 'Ti reks'), ('Hz.', 'Hazreti'), ('Mrs.', 'Misis'), ('Dr.', 'Doktor'), ('St.', 'Sankt'),
    ('G.O.R.A.', 'Gora'), ('E.T.', 'İti'), ('H. G. Wells', 'Eyç Ci Vels'), ('A. Kadir', 'A Kadir'), ('1...c5', 'bir, ce beş'), ('3-0', 'üç sıfır'),
    ('1.0 ya da 2.0', 'bir nokta sıfır ya da iki nokta sıfır'), ('16-17. yüzyıl', 'on altı ve on yedinci yüzyıl'), ('5-7-5', 'beş, yedi, beş'), ('CR7', 'Si Ar yedi'),
    ('U19', 'u on dokuz'), ('Z3', 'zet üç'), ('F5', 'ef beş'), ('3B', 'üç boyutlu'), ('5G', 'beş ge'), ('3G', 'üç ge'), ('3M', 'üç em'), ('K-VI', 'ka altı'),
    ('Wi-Fi', 'vayfay'), ('e-posta', 'e posta'), ('E-Devlet', 'E devlet'), (' - ', ', '), ('.docx', 'nokta doks'), ('.jpg', 'nokta jey peg'), ('Son Heung-min', 'Son Hıng Min'),
    ('Post-it', 'Post it'), ('fi\'t-Tıb', 'fit tıb'), ("Lugâti't-Türk", 'Lugatit Türk'), ("Risaletü'n-Nushiyye", 'Risaletün Nushiyye'), ("Künhü'l-Ahbar", 'Künhül Ahbar'),
    ("Kutü'l-Amare", 'Kutül Amare'), ("Mir'atü'l-Memalik", 'Miratül Memalik'), ("O'nun", 'Onun'),
]
KISALTMA = dict(ABD='a be de', NBA='en bi ey', DNA='de ne a', RNA='re ne a', EURO='avro', UNESCO='Yunesko', UEFA='Uefa', NASA='Nasa', TBMM='te be me me', THY='te he ye',
                BM='be me', BKM='be ka me', MFÖ='me fe ö', İKSV='i ka se ve', UFC='yu ef si', FIA='Fia', FIFA='Fifa', PSG='pe se je', PSV='pe es ve', MMA='em em ey', USB='u se be', LG='el ci',
                HTML='haş te me le', PC='pi si', IP='ay pi', FPS='ef pi es', CERN='Sern', BYD='bi vay di', AVM='a ve me', GPS='ci pi es', LED='led', TV='te ve', TDK='te de ka',
                TEKNOFEST='Teknofest', TOGG='Tog', TSMC='ti es em si', KTM='ka te em', CSKA='se se ka', MGM='em ci em', NATO='Nato', IKEA='İkea', EBA='Eba', KAAN='Kaan', TUSAŞ='Tusaş', YKS='ye ka se',
                YHT='ye he te', DC='di si', DM='di em', MR='me re', MHz='megahertz', VEYA='veya', DEĞİL='değil', VE='ve', GO='go', MÖ='milattan önce', MS='milattan sonra', TL='lira')
# Türkçe kurallarıyla okununca bozulan yabancı adlar ve okunuşları
YABANCI = dict(x.split('=') for x in '''
Ajax=Ayaks Alexander=Aleksandır Alexis=Aleksis Alex=Aleks Alfred=Alfred Alessandro=Alesandro Amsterdam=Amsterdam Andrea=Andrea Android=Android Andy=Endi Angry=Engri Birds=Börds Anthropic=Entropik
Apple=Epıl Arlésienne=Arlezyen Asunción=Asunsiyon Athletic=Atletik Atlético=Atletiko Aubameyang=Obameyang Auckland=Oklınd Baby=Beybi Bach=Bah Banff=Benf Bangkok=Bankok Bayern=Bayern
Beckett=Beket Beckham=Bekım Becquerel=Bekerel Belém=Belem Benz=Benz Bergman=Bergman Bighorn=Bighorn Bill=Bil BioNTech=Biyontek BlackBerry=Blekberi Blackburn=Blekbörn Black=Blek Blacks=Bleks Blanc=Blan
Bled=Bled Blue=Blu Bluetooth=Blutut Bobby=Bobi Boeing=Boing Bohème=Bohem Bond=Bond Bosch=Boş Bovary=Bovari Brachiosaurus=Brakiyozorus Brattain=Bratın Brazzaville=Brazavil Brecht=Breht
Brick=Brik Bridge=Briç Bridgetown=Briçtaun Brontë=Bronte Brown=Braun Bruce=Brus Brugge=Brüj Bruyne=Bröyne Bucks=Baks Buendía=Buendiya Bugs=Bags Bunny=Bani Bulls=Buls Butterfly=Batırflay Buzz=Baz
Campbell=Kembıl Cancún=Kankun Castries=Kastris Celtics=Seltiks Celtic=Seltik Challenger=Çelıncır Chaplin=Çaplin Charlemagne=Şarlman Charles=Çarls Charlie=Çarli Charlotte=Şarlot ChatGPT=Çet_ci_pi_ti Chelsea=Çelsi
Chi=Çi Chiang=Çiyang Chicago=Şikago Chicharito=Çiçarito Chichen=Çiçen Chichén=Çiçen Itza=İtza Itzá=İtza Chiellini=Kiyellini Chilavert=Çilavert Chittagong=Çitagong Chivito=Çivito Chopin=Şopen Chrome=Krom
Churchill=Çörçil City=Siti Clair=Kler Claude=Klod Cleveland=Klivlınd Copán=Kopan Cortés=Kortez Could=Kud Crusoe=Kruzo Cry=Kray Cyrano=Sirano Daisy=Deyzi Dalloway=Dellovey Dancing=Densing Darth=Dart Vader=Veydır
Darwin=Darvin Debugging=Dibaging Delft=Delft Diamonds=Daymınds Dick=Dik Djokovic=Cokoviç Dončić=Donçiç Dorothy=Doroti Dortmund=Dortmund Dory=Dori Duchamp=Düşan Džeko=Ceko Edinburgh=Edinburg Edwin=Edvin
Eintracht=Ayntraht Elizabeth=Elizabet Emmy=Emi Erythrai=Eritrai Eugénie=Öjeni Everest=Everest Everyway=Evriwey Excel=Eksel Eyjafjallajökull=Eyafyatlayökul FarmVille=Farmvil Faust=Faust Felix=Feliks Feyenoord=Feyenort
Finn=Fin Firewall=Fayrvol Fitz=Fits Fleming=Fleming Florence=Florıns Florida=Florida Ford=Ford Forlán=Forlan Forrest=Forest Gump=Gamp Frankenstein=Frankeştayn Freak=Frik Free=Fri Freetown=Fritaun Frida=Frida Frodo=Frodo
Galápagos=Galapagos Gangnam=Gangnam Gary=Geri Gatsby=Getsbi Gdansk=Gdansk Georgetown=Corc_Taun Giggs=Gigs Gogh=Gog Goldberg=Goldberg Goodall=Gudol Goodyear=Gudyır Graham=Greyım Grand=Grand Grande=Grande Grandet=Grande
Grasshoppers=Grashopırs Gray=Grey Greek=Grik Greenwich=Grinviç Gretel=Gretel Grobbelaar=Grobelar Guayaquil=Guayakil Gyan=Giyan Gymnopédie=Jimnopedi Gynt=Günt Göteborg=Göteborg Haaland=Holand Hamšík=Hamşik Harry=Heri
Hawaii=Havai Hayy=Hay Hazard=Azar Heathcliff=Hitklif Henry=Henri Herschel=Hörşıl Higgs=Higs Hoffmann=Hofman Hogwarts=Hogvorts Hollywood=Holivud Huawei=Huavey Huckleberry=Hakılberi Humphrey=Hamfri Hyundai=Hyunday
Ingenuity=İncenyuviti Jack=Cek JavaScript=Cavaskript Jaws=Cavs Jayawardenepura=Cayavardenepura Jerry=Ceri Johannesburg=Yohannesburg John=Con Jokić=Yokiç Joseph=Cozef José=Hose Judy=Cudi Karlovy=Karlovi
Kaspersky=Kasperski Katniss=Katnis Kewell=Kivıl Khaled=Halit Khalifa=Halife Kill=Kil Kimchi=Kimçi Kingston=Kingstın Kingstown=Kingstaun Kitts=Kits Knicks=Niks Knossos=Knosos Koch=Koh Kong=Kong Konglu=Konglu Kung=Kung
Kvaratskhelia=Kvaratshelya Kyoto=Kiyoto Köln=Köln Langkawi=Lankavi Legoland=Legolend Lewandowski=Levandovski Lewis=Levis Liberty=Liberti Linux=Linuks Little=Litıl Livingstone=Livingston Ljubljana=Lübliyana Loch=Loh Ness=Nes
Logitech=Locitek Luang=Luang Lviv=Liviv Macbeth=Makbet Manchester=Mençıstır Manny=Meni Mané=Mane Marshall=Marşal Mary=Meri Matterhorn=Materhorn Mavericks=Mevıriks Max=Maks Mbabane=Embabane Mbappé=Embape McClane=Mekleyn
Medellín=Medeyin Memex=Memeks Microsoft=Maykrosoft Minecraft=Maynkraft Minh=Min Moby=Mobi Modrić=Modriç Mojang=Moyang Molière=Molyer Munch=Munk Musk=Mask My=May Nazário=Nazaryo Nedvěd=Nedved Netflix=Netfliks
Neuschwanstein=Noyşvanştayn New=Nyu Newton=Nivtın Ngerulmud=Engerulmud Nietzsche=Niçe Nightingale=Naytingeyl Nowitzki=Novitski Nuggets=Nagıts Nvidia=Envidya Offline=Oflayn Ohm=Om Olympique=Olimpik Olympus=Olimpus
Orléans=Orlean Ottawa=Ottava Pearl=Pörl Penh=Pen Philips=Filips Phnom=Pnom Pho=Fo Phuket=Puket Picchu=Piçu Machu=Maçu Plate=Pleyt PlayStation=Pileysteyşın Pljeskavica=Pleskavitsa Post=Post Prince=Prens Puskás=Puşkaş
Pyongyang=Piyongyang Quaresma=Kuarezma Quasimodo=Kuazimodo Queen=Kuin Quipu=Kipu Quito=Kito Rhapsody=Rapsodi Rhett=Ret Richard=Riçırd Richter=Rihter Rick=Rik Rockets=Rakıts Rockstar=Rakstar Rocky=Roki Rock=Rok
Rodríguez=Rodrigez Rolex=Roleks Rolling=Roling Rolls=Rols Royce=Roys Rondón=Rondon Ryan=Rayın Sawyer=Soyır Sax=Saks Scarlett=Skarlet Schalke=Şalke Schindler=Şindler Schliemann=Şliman Schmeichel=Şmayhel
Schönbrunn=Şönbrun Scotty=Skoti Scratch=Skreç Shake=Şeyk Shakespeare=Şekspir Shape=Şeyp Shelley=Şeli Sherlock=Şerlok Holmes=Holms Shift=Şift Shockley=Şokli Shrek=Şrek Shuster=Şustır Sinclair=Sinkler Slam=Slem Smells=Smels
Smørrebrød=Smörrebröd Sneijder=Snayder Snooker=Snukır Snoopy=Snupi SpaceX=Speys_iks Spencer=Spensır Spielberg=Spilberg Spirit=Spirit Spock=Spak Spotify=Spotifay Spurs=Spörs Stalker=Stalker Stallman=Stolmın Stamford=Stemfırd
Stark=Stark State=Steyt Statue=Steçu Steaua=Steaua Stephen=Stivın Stockholm=Stokholm Stonehenge=Stonhenç Store=Stor Style=Stayl Suárez=Suarez Svíčková=Sviçkova Sydney=Sidni Sylvester=Silvestır Sánchez=Sançez São=Sao
Tallinn=Tallin Teams=Tims Tell=Tel Tenochtitlan=Tenoçtitlan TensorFlow=Tensırflo Thai=Tay Thales=Tales Thames=Teyms That=Det Theodora=Teodora Thierry=Tiyeri Thimphu=Timpu Thomas=Tomas Thornfield=Tornfild Thriller=Trilır
Thunder=Tandır Tiffany=Tifani Tomb=Tumb Torvalds=Torvalds Town=Taun Traviata=Traviyata Tree=Tri Tussauds=Tüso Tweety=Tviti Twist=Tvist Twitter=Tivitır Tyson=Taysın Ulysses=Yulisis Umbrella=Ambrella Unity=Yuniti Vary=Vari
Vidić=Vidiç Volkswagen=Folksvagen Wadi=Vadi Waffle=Vafıl Waka=Vaka Walkman=Volkmen Wall=Vol Walt=Volt Disney=Dizni Warhol=Vorhol Warriors=Voriyırs Washington=Vaşington Wat=Vat Waterloo=Vaterlo Watt=Vat Wawrinka=Vavrinka
We=Vi Weah=Vea Weill=Vayıl Welles=Vels Wellington=Velington Wells=Vels Werther=Verter What=Vat WhatsApp=Vatsap Wide=Vayd Will=Vil William=Vilyım Williams=Vilyıms Willis=Vilis Wimbledon=Vimbıldın Windhoek=Vinthuk
Windows=Vindovs Wolverine=Volvırin Woman=Vumın Won=Von Wonderful=Vandırful Woody=Vudi Woolf=Vulf Word=Vörd World=Vörld Wright=Rayt Xavi=Çavi Xbox=Eksboks Xiaomi=Şaomi Yandex=Yandeks Yangtze=Yangçe Yaoundé=Yaunde
Yamoussoukro=Yamusukro Ouagadougou=Vagadugu Yellowstone=Yelovstoun Zezé=Zeze Ziyech=Ziyeş Zoom=Zum Čapek=Çapek Čech=Çeh Web=Veb Quixote=Kişot Lomé=Lome Goethe=Göte Baudelaire=Bodler Beethoven=Bethofın Beatles=Bitıls Beagle=Bigıl
Beetle=Bitıl Beat=Bit Another=Enadır Angeles=Encılıs Angel=Eyncıl Artagnan=Artanyan Austen=Ostın Baggins=Begins Bailey=Beyli Baker=Beykır Balzac=Balzak Barbie=Barbi Batistuta=Batistuta Billie=Bili Bennet=Benet Bergerac=Berjerak
Buenos=Buenos Aires=Ayres Buffon=Buffon Bizet=Bize Cache=Keş California=Kaliforniya Canberra=Kanbera Candide=Kandid Cannes=Kan Canon=Kenın CapCut=Kepkat Cape=Keyp Carlos=Karlos Carmen=Karmen Carpe=Karpe Carreras=Kareras Cartagena=Kartahena
Casillas=Kasiyas Catherine=Ketrin Cavaliers=Kavaliyırs Cavani=Kavani Ceviche=Seviçe Celsus=Selsus Ciudad=Siyudad Cobain=Kobeyn Cobra=Kobra Columbia=Kolombiya Cooper=Kupır Core=Kor Corleone=Korleone Cosette=Kozet Curie=Küri Cusco=Kusko Camp=Kamp Campanella=Kampanella
Cities=Sitiz Dacia=Daçya Dallas=Dallas Dame=Dam Decameron=Dekameron Dickens=Dikıns Deep=Dip Dijkstra=Daykstra Disneyland=Diznilend Dürer=Dürer Eco=Eko Edge=Ec Edison=Edisın Einstein=Aynştayn Elise=Elize Emma=Emma Empire=Empayır Epic=Epik Ethan=İtın Ethereum=Ethiriyum Eyre=Eyr
Everton=Evırtın Jane=Ceyn Facebook=Feysbuk Fahrenheit=Fahrenhayt Fair=Fer Feghouli=Fegoli Fiorentina=Fiyorentina Fool=Ful Forint=Forint Fortnite=Fortnayt Foucault=Fuko Gaardebounen=Gardebunen Garden=Gardın Garros=Garos Gaudi=Gaudi GeForce=Ciforz
George=Corc Germinal=Jerminal Gillette=Jilet Goriot=Goryo Gouda=Gauda Guacamole=Guakamole Guernica=Gernika Guerrero=Gerrero Guillaume=Giyom Gustave=Güstav Hallelujah=Haleluya Handel=Hendel Harbor=Harbır Heart=Hart Heat=Hit Heaven=Hevın Hercule=Herkül Hermione=Hermayni Hobbit=Hobit
Hosseini=Hüseyni Houston=Hyustın Hugo=Hügo Ice=Ays Imagine=İmecin Iniesta=İniyesta Instagram=İnstagram Intel=İntel Inter=İnter Ionesco=İyonesko Iron=Ayrın It=İt Jailhouse=Ceylhaus Jamaika=Jamaika Jaipur=Caypur James=Ceyms Janet=Cenıt Janeiro=Janeyro Java=Cava Jatte=Jat Jean=Jan Jeanne=Jan
Jedi=Cedi Jerk=Cörk Joad=Cod Joe=Co Johan=Yohan Joker=Cokır Jollof=Colof Jordan=Cordın Joyce=Coys Juba=Cuba Jude=Cud Juliet=Jülyet Juniors=Juniyors Jurassic=Curasik Jurmala=Yurmala Juventus=Yuventus Justinianus=Jüstinyanus Keane=Kin Keanu=Kiyanu Reeves=Rivs Keukenhof=Kökenhof Kane=Keyn Kirk=Körk
Laudrup=Laudrup Lecter=Lektır Leia=Leya Leica=Layka Lear=Lir Lennon=Lenın Lemon=Lemın Like=Layk Lisa=Liza Liverpool=Livırpul Louis=Lui Lucia=Lusiya Lune=Lün Luther=Luter Mackie=Meki Madame=Madam Madeira=Madeyra Magic=Mecik Mahrez=Mahrez Marley=Marli Mauritius=Moritius Medici=Mediçi Mercedes=Mersedes Meursault=Mörso
Michael=Maykıl Michel=Mişel Michelangelo=Mikelancelo Michigan=Mişigan Mickey=Miki Mouse=Maus Milo=Milo Minaj=Minaj Mississippi=Misisipi Monet=Mone Mont=Mon Saint=Sen Germain=Jermen Montaigne=Monteyn Moore=Mur Moulin=Mulen Rouge=Ruj Natalie=Natali Nike=Nayki Nelson=Nelsın Nobel=Nobel Notre=Notr Norris=Noris Oliver=Olivır Twist=Tvist
Panathinaikos=Panatinaykos Parthenon=Partenon Peer=Per Peugeot=Pejo Poirot=Puaro Poutine=Putin Proust=Prust Pulp=Palp Fiction=Fikşın Renault=Reno Renoir=Rönuar Robin=Robin Hood=Hud Robinson=Robinsın Romeo=Romeo Rooney=Runi Roosevelt=Ruzvelt Rousseau=Ruso Route=Rut Router=Ravtır Seymour=Simor Sergio=Serhiyo
Shaquille=Şakil Simpson=Simpsın Sistine=Sistin Snapchat=Snepçet Steinbeck=Staynbek Steve=Stiv Jobs=Cobs Swift=Svift Teen=Tin Tesla=Tesla Tetris=Tetris Time=Taym Titanic=Titanik Tottenham=Totınım Toy=Toy Toyota=Toyota Trump=Tramp Tube=Tüp Tulp=Tulp Ushuaia=Uşuaya Valjean=Valjan Vancouver=Venkuvır Verne=Vern Versailles=Versay
Vermeer=Vermer Voltaire=Volter Wayne=Veyn You=Yu YouTube=Yutup Yale=Yeyl Zeppelin=Zeplin Zidane=Zidan Zuckerberg=Zakırbörg Lakers=Leykırs Mamba=Mamba Google=Gugıl Seinfeld=Saynfeld Paris=Paris Hotel=Hotel Hit=Hit Huston=Hyustın Knights=Nayts Coldplay=Koldpley Rihanna=Rihanna Shakira=Şakira viva=viva vida=vida offline=oflayn online=onlayn
router=ravtır firewall=fayrvol bug=bag cloud=klaud cookie=kuki hacker=hekır software=softver hardware=hardver download=davnlod upload=aplod laptop=leptop desktop=desktop body=badi head=hed tag=teg triple=tripıl double=dabıl freestyle=fristayl cheesecake=çizkeyk brownie=bravni croissant=kruvasan sandwich=sandviç show=şov jazz=caz
wok=vok boxing=boksing The=De Adolphe=Adolf Aranjuez=Aranhuez Usain=Yuseyn Ibrahimoviç=İbrahimoviç Otranto=Otranto Universiade=Üniversiyad Shuttlecock=Şatılkok shuttlecock=şatılkok Itaipu=İtaypu Ikarus=İkarus Ibiza=İbiza Neuer=Noyır Hive=Hîve Bestseller=Bestselır Yesterday=Yestırdey Schönbrunn=Şönbrun Managua=Managua Jagua=Jagua OpenAI=Opın_ey_ay ace=eys deuce=düs chukka=çaka wicket=viket google=gugıl com=kom Roseau=Rozo Vientiane=Viyentiyan Nassau=Nasav Geiranger=Geyranger Joad=Coud Tears=Tirs Off=Of off=of Alexa=Aleksa'''.split())
YABANCI = {k: v.replace('_', ' ') for k, v in YABANCI.items()}
for a in 'Amsterdam Hotel Hit Paris'.split(): YABANCI.pop(a, None)


def kelime(m):
    w, ek = m.group(1), m.group(2) or ''
    r = KISALTMA.get(w) or YABANCI.get(w)
    if r is None and re.fullmatch('[A-ZÇĞİÖŞÜ]', w) and w not in 'O': r = HARF[w]
    return (r or w) + ek


def okunus(s):
    s = re.sub(r"([Ss]imgesi) ([A-Z])([a-z]?) (?=olan)", lambda m: f"{m[1]} {', '.join(HARF[h.upper().replace('İ', 'I')] if h not in 'iI' else 'i' for h in m[2] + m[3])} ", s)
    for a, b in OZEL: s = s.replace(a, b)
    s = re.sub(r"\(([^)]*)\)", r', \1,', s)
    s = re.sub(r"\b(I|II|III|IV|V|VI|VII|VIII|IX)\. (?=[A-ZÇĞİÖŞÜ])", lambda m: sirali(ROMA[m.group(1)]) + ' ', s)
    s = re.sub(r'(\d)\.(?=\d{3}\b)', r'\1', s)
    s = re.sub(r'(\d+),(\d+)', lambda m: f'{sayi(m[1])} virgül ' + ('sıfır ' if m[2][0] == '0' else '') + sayi(m[2]), s)
    s = re.sub(r'(\d+)-(\d+)', r'\1, \2', s)
    s = re.sub(r"(\d+)\. (?=[A-Za-zÇĞİÖŞÜçğıöşü])", lambda m: sirali(m[1]) + ' ', s)
    s = re.sub(r"(\d+)'inci", lambda m: sirali(m[1]), s)
    s = re.sub(r"(\d+)'", lambda m: sayi(m[1]) + "'", s)
    s = re.sub(r'\d+', lambda m: sayi(m[0]), s)
    s = re.sub(r"km\b(?!²)", 'kilometre', s); s = re.sub(r"(?<=\w)\.(?=\w)", ' ', s)
    s = re.sub(r'^"([^"]*[^"?!.,])"\s+(?!ve |ile |ya da |gibi |için )', r'\1, ', s)          # baştaki tırnaklı sözden sonra kısa es
    s = re.sub(r'(?<=[^\W\d_])"(?=[^\W\d_])', "'", s).replace('"', '')
    s = s.replace('...', ' nokta nokta, ').replace('-', ' ')
    s = re.sub(r"([^\W\d_]+)('[^\W\d_]+)?", kelime, s)
    s = re.sub(r"\b(sıfır|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz|bin|milyon)'(?=[a-zçğıöşü])", r'\1', s)
    s = re.sub(r'\s*,(\s*,)+', ',', s); s = re.sub(r'\s+([,.?!:])', r'\1', s); s = re.sub(r',\s*([.?!:])', r'\1', s)
    s = re.sub(r'\s+', ' ', s).strip(' ,')
    s = s[:1].replace('i', 'İ').upper() + s[1:]
    s = re.sub(r'\bI(?=[a-zçğıöşüâ])', 'ı', s)   # ses modeli büyük I'yı i gibi okuyor
    return s if s[-1:] in '.?!' else s + '.'
