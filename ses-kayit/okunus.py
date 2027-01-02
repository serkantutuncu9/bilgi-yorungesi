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
Abramczik=Abramçik Alimpijevic=Alimpiyeviç Allen=Elın Allison=Elisın Alvarez=Alvares Amokachi=Amokaçi Anthony=Entoni Antic=Antiç Arkadiusz=Arkadyuş Armitage=Armitıç Arthur=Artur Auguste=Ogüst Aurelien=Orelyen Aurelio=Aurelyo
Bailly=Bayi Bardhi=Bardi Baros=Baroş Batshuayi=Batşuayi Belhanda=Belanda Benzia=Benziya Bienvenu=Biyenvenü Bilic=Biliç Bjelica=Byelitsa Boey=Bue Bosingwa=Bosingva Bosque=Boske Bourceanu=Burçanu Bournemouth=Bornmut
Brad=Bred Braems=Brams Brian=Brayın Bright=Brayt Brighton=Braytın Bronckhorst=Bronkhorst Buhtz=Buts Cagliari=Kalyari Cale=Çale Caleb=Keyleb Cana=Tsana Cardozo=Kardoso Carew=Keru Carl=Karl
Carole=Karol Castillo=Kastiyo Celta=Selta Celustka=Çelustka Cesare=Çezare Chedjou=Şecu Cheikhou=Şeyku Christ=Krist Christian=Kristiyan Ciro=Çiro Cisse=Sise Clara=Klara Claudio=Klaudyo Colley=Koli
Colman=Kolman Colo=Kolo Conceiçao=Konseysao Copello=Kopeyo Cordoba=Kordoba Cornelius=Kornelyus Crespo=Krespo Crystal=Kristıl Cyle=Kayl Dalian=Dalyan Daniel=Danyel Dany=Dani Danylo=Danilo Datcu=Datku
Davis=Deyvis DeAndre=Diandre Dean=Din Denys=Denis Derwall=Dervall Diatta=Diyatta Didier=Didye Diego=Diyego Djiku=Ciku Domagoj=Domagoy Domenec=Domenek Doye=Doy Dragus=Draguş Dries=Dris
Durica=Dyuritsa Dusan=Duşan Dusko=Duşko Eddie=Edi Edouard=Eduar Emmanuel=Emanuel Erceg=Ertseg Escude=Esküde EuroCup=Yurokap Fabian=Fabyan Fabrice=Fabris Falcao=Falkao Faryd=Farid Federico=Federiko
Fernandes=Fernandeş Filipescu=Filipesku Florent=Floran Fountas=Funtas Fousseni=Fuseni Franco=Franko Frei=Fray Frey=Fray Gabric=Gabriç Gabriel=Gabriyel Garry=Geri Gedson=Jedson Georges=Jorj Gervinho=Jervinyo
Gheorghe=George Ghezzal=Gezal Giovanni=Covanni Giunti=Cunti Giuseppe=Cuzeppe Glowacki=Glovatski Gomez=Gomes Gordon=Gordın Graeme=Greym Guiaro=Giyaro Gutierrez=Gutiyerez Guus=Gus Güiza=Guyza Hagi=Haci
Haim=Hayim Halilhodzic=Halilhociç Hamsik=Hamşik Hayes=Heyz Heinz=Haynts Henrique=Enrike Hertha=Herta Higuain=İguain Hodzic=Hociç Hooijdonk=Hoydonk Howard=Havırd Hrvoje=Hırvoye Hutchinson=Haçinsın Ibrahima=İbrahima
Icardi=İkardi Ignac=İgnats Igor=İgor Ilie=İliye Immobile=İmmobile Imre=İmre Inamoto=İnamoto Inao=İnao Isaac=Ayzek Isimat=İsimat Isla=İsla Ismael=İsmael Ismail=İsmail Iulian=Yulyan
Jackson=Ceksın Jakobs=Yakobs Jan=Yan Janko=Yanko Jason=Ceysın Jay=Cey Jayden=Ceydın Jelert=Yelert Jens=Yens Jeremain=Ceremayn Jermaine=Cermeyn Jes=Yes Jesus=Jezus Jhon=Con
Joachim=Yoahim Jonas=Yunas Jorge=Jorje Jose=Joze Joshua=Coşua Jozef=Yozef Juan=Huan Jules=Jül Julien=Jülyen Junichi=Cuniçi Jupp=Yup Juraj=Yuray Jörgensen=Yörgensen Jürgen=Yürgen
Kadlec=Kadlets Kagawa=Kagava Kinsey=Kinsi Kjaer=Kiyer Kosecki=Kosetski Kostic=Kostiç Kucka=Kutska Kuyt=Kayt Larin=Lerin Leekens=Leykens Leicester=Lestır Letchkov=Leçkov Leverkusen=Leverkuzen Lille=Lil
Livakovic=Livakoviç Ljajic=Lyayiç Ljukovcan=Lyukovçan Love=Lav Lucas=Lukas Lucescu=Luçesku Luciano=Lusyano Luigi=Luici Lundstram=Landstrım Lyon=Liyon Majid=Mecid Malouda=Maluda Mancini=Mançini Mansell=Mensıl
Marc=Mark Marcel=Marsel Marcelo=Marselo Mario=Maryo Markovic=Markoviç Matej=Matey Mateja=Mateya Mathieu=Matyö Matias=Matiyas Mauricio=Maurisyo Maxi=Maksi Mbaye=Embaye Mbia=Embiya Meazza=Meatsa
Meesseman=Mesıman Meireles=Meyreles Meszaros=Mesaroş Meunier=Mönye Michal=Mihal Michy=Mişi Midtsjö=Mitşö Mierzejewski=Miyejeyevski Miguel=Migel Milic=Miliç Miljkovic=Milykoviç Milne=Miln Milos=Miloş Milosevic=Miloşeviç
Mircea=Mirça Mirin=Miren Mirkovic=Mirkoviç Miroslaw=Miroslav Misimovic=Misimoviç Molloy=Moloy Morutan=Morutsan Moses=Mozes Moshoeu=Moşöu Mostafa=Mustafa Mourinho=Morinyo Mrmic=Mırmiç Muriqi=Muriçi Nathan=Neytın
Ndombele=Endombele Neill=Nil Nelsson=Nelson Nevio=Nevyo Newcastle=Nyukasıl Nicolas=Nikola Nicolo=Nikolo Nigel=Naycıl Norwich=Noriç Nouma=Numa Nunnally=Nanıli Nunweiller=Nunveyler Nwakaeme=Nuakeme Obradovic=Obradoviç
Okocha=Okoça Oleksandr=Oleksandır Olimpiu=Olimpyu Oliveira=Oliveyra Ondrej=Ondrey Onuachu=Onuaçu Oosterwolde=Ostervolde Oscar=Oskar Palace=Pelıs Palmeiras=Palmeyras Pancu=Panku Parreira=Pareyra Pascal=Paskal Patrick=Patrik
Paul=Pol Pereira=Pereyra Pesic=Peşiç Pesqueira=Peskeyra Petkovic=Petkoviç Pfaff=Pfaf Phillip=Filip Pierre=Piyer Popescu=Popesku Potter=Potır Promise=Promis Puskas=Puşkaş Rachid=Raşid Rangers=Reyncırs
Rapaic=Rapayiç Rashica=Raşitsa Rausch=Rauş Redmond=Redmınd Reges=Rejis Reiner=Rayner Reinhard=Raynhard Riekerink=Rikerink Riera=Riyera Rigobert=Rigober Rijkaard=Raykard Riot=Rayıt Rodallega=Rodayega Rodrigues=Rodriges
Romain=Romen Rosier=Rozye Sacha=Saşa Saftig=Zaftih Saiss=Sais Sallai=Şalay Sanchez=Sançes Sane=Zane Sasa=Saşa Saunders=Sondırs Savic=Saviç Scala=Skala Schumacher=Şumaher Schuster=Şuster
Sebastian=Sebastiyan Sebastiao=Sebastiyao Sebastien=Sebastiyen Serhiy=Serhi Shabani=Şabani Shakhtar=Şahtar Sheffield=Şefild Shinji=Şinci Sigfried=Zigfrid Simovic=Simoviç Siopis=Siyopis Skibbe=Skibe Sloukas=Slukas Sofiane=Sofyan
Solskjaer=Solşer Souness=Sunes Southampton=Sauthemptın Souza=Soza Stauce=Stauçe Stefan=Ştefan Stephane=Stefan Stewart=Styuırt Stjepan=Styepan Stryger=Strüyer Sturridge=Starıç Stuttgart=Ştutgart Sunderland=Sandırlınd Sundermann=Zunderman
Svensson=Svenson Szymanski=Şimanski Szymkowiak=Şimkovyak Sörloth=Sörlot Tadic=Tadiç Tammy=Temi Tanguy=Tangi Tarik=Tarık Taurasi=Torasi Taxiarchis=Taksiyarhis Tello=Teyo Tomas=Tomaş Tony=Toni Torreira=Toreyra
Toshack=Toşak Tosic=Toşiç Trafford=Trefırd Trezeguet=Trezege Trondsen=Tronsen Uche=Uçe Udinese=Udineze Uduokhai=Uduokay Ujfalusi=Uyfaluşi Ulrich=Ulrih Urbain=Urben Valentin=Valenten Valerien=Valeryen Venglos=Vengloş
Veselinovic=Veselinoviç Vesely=Veseli Vicente=Visente Victor=Viktor Villarreal=Villareal Vincent=Vinsınt Vincenzo=Vinçenzo Visca=Vişça Vugrinec=Vugrinets Walsh=Volş Weghorst=Veghorst Werner=Verner Wesley=Vesli Wiel=Vil
Wilbekin=Vilbekin Wilfred=Vilfred Wilfried=Vilfrid Wolfsburg=Volfsburg Wolves=Vulvs Worrall=Vorıl Wout=Vaut Yaw=Yav Younes=Yunes Zaniolo=Zanyolo Zapotocny=Zapototsni Zeljko=Jelko Ziegler=Zigler Zivan=Jivan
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
