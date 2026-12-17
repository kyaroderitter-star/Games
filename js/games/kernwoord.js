/* Pauze — Kernwoord: raad wat vijf woorden met elkaar gemeen hebben. */
(() => {
  const P = window.Pauze;
  const ID = 'kernwoord';
  const CLUES = 5;

  /* =========================================================
     Categories. One line per category:
       'Officieel antwoord|variant;variant;...|hint1,hint2,hint3,hint4,hint5'
     - variants: accepted answers / keywords (the FIRST one is the "kernwoord" for the hint button)
     - hints: ordered from vague or misleading to obvious
     Tier 1 = makkelijk, 2 = gemiddeld, 3 = pittig.
     ========================================================= */
  const T1 = [
    'Dingen met een sleutel|sleutel;sleutels;met een sleutel;sleutelgat;op slot|muziek,auto,kluis,hangslot,voordeur',
    'Fruit|fruit;fruitsoort;fruitsoorten;vrucht;vruchten;fruitsoorten|kiwi,mango,peer,banaan,appel',
    'Groenten|groente;groenten;groentes;groentesoort;groentesoorten|prei,andijvie,spruitjes,broccoli,wortel',
    'Kleuren|kleur;kleuren;kleurtje|oranje,goud,paars,groen,blauw',
    'Maanden|maand;maanden;maanden van het jaar|mei,maart,juni,augustus,december',
    'Planeten|planeet;planeten;zonnestelsel|mars,venus,aarde,jupiter,saturnus',
    'Muziekinstrumenten|instrument;instrumenten;muziekinstrument;muziekinstrumenten|harp,triangel,fluit,trompet,gitaar',
    'Boerderijdieren|boerderijdier;boerderijdieren;boerderij;dieren op de boerderij;vee;boerderijbeesten|geit,kip,varken,schaap,koe',
    'Vogels|vogel;vogels;vogelsoort;vogelsoorten|reiger,ekster,mus,merel,meeuw',
    'Kantoorartikelen|kantoorartikel;kantoorartikelen;kantoorspullen;bureauspullen;kantoorbenodigdheden;bureauartikelen;kantoorartikelen|ordner,perforator,nietmachine,paperclip,balpen',
    'Sporten met een bal|bal;balsport;balsporten;balspel;balspellen;sport met een bal;sporten met een bal|golf,cricket,rugby,tennis,hockey',
    'Weersverschijnselen|weer;weertype;weersverschijnsel;weersverschijnselen;weersomstandigheden;weersomstandigheid;weerbericht|mist,hagel,onweer,sneeuw,regen',
    'Bloemen|bloem;bloemen;bloemsoort;bloemsoorten|iris,lelie,narcis,roos,tulp',
    'Bomen|boom;bomen;boomsoort;boomsoorten|populier,wilg,berk,den,eik',
    'Lichaamsdelen|lichaamsdeel;lichaamsdelen;lichaam;delen van het lichaam;anatomie|palm,knie,elleboog,neus,arm',
    'Zuivelproducten|zuivel;zuivelproduct;zuivelproducten;melkproduct;melkproducten|room,kwark,boter,yoghurt,kaas',
    'Keukengerei|keukengerei;keukenspullen;keukengereedschap;kookgerei;keukenspul;keukenartikelen|garde,vergiet,spatel,pollepel,koekenpan',
    'Meubels|meubel;meubels;meubilair;meubelstuk;meubelstukken|bank,kast,bed,stoel,tafel',
    'Vervoermiddelen|vervoermiddel;vervoermiddelen;vervoer;voertuig;voertuigen;transportmiddel;transportmiddelen;transport|step,tram,boot,fiets,auto',
    'Beroepen|beroep;beroepen;baan;banen;vak;vakmensen|smid,kapper,piloot,bakker,dokter',
    'Speelkaarten|speelkaart;speelkaarten;kaarten;kaartendek;spel kaarten|boer,vrouw,heer,aas,joker',
    'Schaakstukken|schaakstuk;schaakstukken;schaken;schaakspel;schaakbord;schaak|loper,toren,paard,pion,koning',
    'Europese hoofdsteden|hoofdstad;hoofdsteden;europese hoofdstad;europese hoofdsteden|oslo,praag,lissabon,madrid,parijs',
    'Nederlandse provincies|provincie;provincies;nederlandse provincie;nederlandse provincies|limburg,flevoland,drenthe,zeeland,friesland',
    'Waddeneilanden|waddeneiland;waddeneilanden;wadden;eiland;eilanden;waddenzee|schiermonnikoog,vlieland,ameland,terschelling,texel',
    'Snoep|snoep;snoepgoed;snoepjes;snoepje;snoepwaren|drop,spekje,toverbal,zuurtje,lolly',
    'Gereedschap|gereedschap;gereedschappen;werktuig;werktuigen;klusgereedschap;klusspullen;gereedschapskist|tang,beitel,zaag,schroevendraaier,hamer',
    'Kledingstukken|kleding;kledingstuk;kledingstukken;kleren;kleding;outfit|das,rok,trui,broek,jas',
    'Schoeisel|schoen;schoenen;schoeisel;schoensoort;schoensoorten|pump,klomp,laars,sandaal,sneaker',
    'Ontbijt|ontbijt;ontbijten;ontbijtje;ontbijtproducten;ontbijttafel;eerste maaltijd|ei,muesli,croissant,beschuit,hagelslag',
    'Hondenrassen|hond;honden;hondenras;hondenrassen;hondensoort;hondensoorten|boxer,poedel,tekkel,herder,labrador',
    'Katachtigen|katachtige;katachtigen;kat;katten;grote katten;roofkatten;wilde katten;katsoorten|jaguar,poema,lynx,tijger,leeuw',
    'Insecten|insect;insecten;insectensoort;beestjes;ongedierte|krekel,wesp,mier,vlinder,vlieg',
    'Vissen|vis;vissen;vissoort;vissoorten|tong,schol,kabeljauw,zalm,haring',
    'Warme dranken|warme drank;warme dranken;hete drank;hete dranken;warme drankjes;warm drinken|anijsmelk,glühwein,chocolademelk,thee,koffie',
    'Feestdagen|feestdag;feestdagen;feest;feesten;vrije dag;vrije dagen;feestdagen van het jaar|pinksteren,pasen,koningsdag,sinterklaas,kerst',
    'In de kerstboom|kerstboom;kerstversiering;kerstdecoratie;kerstboomversiering;kerstspullen;kerst;versiering|piek,engeltje,slinger,lichtjes,kerstbal',
    'Schoolvakken|schoolvak;schoolvakken;vak;vakken;lessen;lesvakken;schoolvak|gym,tekenen,aardrijkskunde,geschiedenis,rekenen',
    'In de tuin|tuin;tuinen;in de tuin;tuinspullen;tuinieren;achtertuin|schuur,vijver,schutting,gieter,grasmaaier',
    'In de badkamer|badkamer;in de badkamer;badkamerspullen;sanitair;badkamers|spiegel,kraan,handdoek,douche,tandenborstel',
    'Aan het strand|strand;aan het strand;strandspullen;stranddag;kust;naar het strand|duin,schelp,parasol,badlaken,zandkasteel',
    'Circus|circus;circussen;circusact;circusacts;circustent;circusartiest|tent,acrobaat,jongleur,piste,clown',
    'Italiaans eten|italiaans;italiaans eten;italiaanse keuken;italiaanse gerechten;italie;italiaans gerecht|risotto,tiramisu,carpaccio,lasagne,pizza',
    'Kaassoorten|kaas;kaassoort;kaassoorten;kazen;kaasjes|feta,brie,parmezaan,edammer,gouda',
    'Broodbeleg|broodbeleg;beleg;op brood;belegsoorten;broodjesbeleg;boterhambeleg;op je boterham|muisjes,appelstroop,ham,jam,pindakaas',
    'Stamppotten|stamppot;stamppotten;stamppotje|hete bliksem,andijvie,zuurkool,hutspot,boerenkool',
    'Uit de snackbar|snackbar;snack;snacks;frituur;patatzaak;cafetaria;friettent;snackbareten;frietkot;gefrituurd|bamischijf,kaassoufflé,kroket,frikandel,patat',
    'Bordspellen|bordspel;bordspellen;gezelschapsspel;gezelschapsspellen;spelletjes;spel;spellen;spelletje|halma,backgammon,dammen,ganzenbord,schaken',
    'Muziekgenres|muziekgenre;muziekgenres;genre;genres;muziekstijl;muziekstijlen;muzieksoort;muzieksoorten|house,blues,jazz,hiphop,rock',
    'Dansen|dans;dansen;dansstijl;dansstijlen;dansvorm;dansvormen;danssoort;danssoorten|twist,wals,salsa,foxtrot,ballet',
    'Sprookjesfiguren|sprookje;sprookjes;sprookjesfiguur;sprookjesfiguren;sprookjesfiguren;fabeltjes|wolf,stiefmoeder,heks,dwerg,prinses',
    'Het heelal|heelal;ruimte;universum;ruimtevaart;sterrenkunde;astronomie;kosmos;de ruimte|satelliet,komeet,zwart gat,astronaut,melkweg',
    'Vormen|vorm;vormen;geometrische vormen;meetkundige figuren;figuren;figuur;meetkunde|ruit,ster,ovaal,driehoek,vierkant',
    'Munteenheden|munteenheid;munteenheden;valuta;geld;munt;munten;geldsoort;geldsoorten;valutas;betaalmiddel|pond,frank,yen,dollar,euro',
    'Talen|taal;talen;landstaal;landstalen;wereldtalen|fries,pools,deens,spaans,engels',
    'Edelstenen|edelsteen;edelstenen;kostbare stenen;kostbare steen;halfedelstenen;steentjes|opaal,saffier,smaragd,robijn,diamant',
    'Metalen|metaal;metalen;metaalsoort;metaalsoorten|tin,lood,zink,koper,ijzer',
    'Fietsonderdelen|fiets;fietsen;fietsonderdeel;fietsonderdelen;onderdelen van een fiets;rijwiel|ketting,spaak,trapper,zadel,stuur',
    'Auto-onderdelen|auto;autos;autoonderdeel;autoonderdelen;onderdelen van een auto;wagen|bumper,uitlaat,motorkap,versnellingsbak,stuurwiel',
    'Computeronderdelen|computer;computers;pc;computeronderdeel;computeronderdelen;laptop;hardware;onderdelen van een computer|muis,geheugen,processor,toetsenbord,beeldscherm',
    'Zintuigen|zintuig;zintuigen;de vijf zintuigen;waarneming|smaak,tast,reuk,gehoor,zicht',
    'Emoties|emotie;emoties;gevoel;gevoelens;stemming;stemmingen;humeur|jaloezie,angst,woede,verdriet,blijdschap',
    'Sterrenbeelden|sterrenbeeld;sterrenbeelden;dierenriem;horoscoop;astrologie;sterrenteken;sterrentekens|weegschaal,kreeft,maagd,schorpioen,tweelingen',
    'Toetjes|toetje;toetjes;nagerecht;nagerechten;dessert;desserts;natoetje|mousse,crème brûlée,vla,pudding,ijs',
    'Kruiden en specerijen|kruid;kruiden;specerij;specerijen;kruiderij;kruiderijen;smaakmakers|foelie,nootmuskaat,kaneel,basilicum,peper',
    'Noten|noot;noten;nootjes;notensoort;notensoorten;notenmix|pecan,macadamia,cashew,amandel,walnoot',
    'Hoofddeksels|hoofddeksel;hoofddeksels;hoed;hoeden;pet;petten;op je hoofd;hoofdbedekking|helm,tulband,baret,cap,muts',
    'Sieraden|sieraad;sieraden;juweel;juwelen;bijou;bijoux;accessoires|broche,manchetknoop,hanger,armband,oorbel',
    'Wintersporten|wintersport;wintersporten;sneeuwsport;sneeuwsporten;winterspelen;olympische winterspelen;sport in de sneeuw|curling,rodelen,schaatsen,snowboarden,skiën',
    'Zwemslagen|zwemslag;zwemslagen;zwemmen;zwemstijl;zwemstijlen;zwemtechniek|crawl,vlinderslag,rugslag,borstcrawl,schoolslag',
    'Atletiekonderdelen|atletiek;atletiekonderdeel;atletiekonderdelen;baanatletiek;atleten;atleet|estafette,speerwerpen,kogelstoten,hordelopen,hoogspringen',
    'Schoolspullen|schoolspullen;schoolspul;schooltas;schoolartikelen;etui;voor school;schoolbenodigdheden|passer,gum,liniaal,puntenslijper,schrift',
    'In de speeltuin|speeltuin;speeltuinen;speelplaats;speeltoestel;speeltoestellen;schoolplein|wip,klimrek,zandbak,glijbaan,schommel',
    'Op de kermis|kermis;kermissen;kermisattractie;kermisattracties;pretpark;attractie;attracties;kermisterrein|zweefmolen,spookhuis,botsauto,suikerspin,reuzenrad',
    'Boten|boot;boten;schip;schepen;vaartuig;vaartuigen;scheepjes|jacht,sloep,kano,pont,roeiboot',
    'Op het vliegveld|vliegveld;luchthaven;vliegvelden;luchthavens;vliegen;vliegtuig;op reis;schiphol|gate,douane,bagageband,incheckbalie,vertrekhal',
    'In het ziekenhuis|ziekenhuis;ziekenhuizen;zorg;gezondheidszorg;kliniek|brancard,infuus,verpleegkundige,operatiekamer,eerste hulp',
    'In een restaurant|restaurant;restaurants;uit eten;eetcafe;horeca;uiteten|fooi,reservering,ober,menukaart,kok',
    'In de supermarkt|supermarkt;supermarkten;winkel;boodschappen;boodschappen doen;winkelen|schap,statiegeld,zelfscankassa,kassabon,winkelwagen',
    'In de bibliotheek|bibliotheek;bieb;bibliotheken;boekerij;mediatheek|stilte,boete,leeszaal,uitleenbalie,boekenkast',
    'Buitenspelletjes|buitenspel;buitenspelen;buitenspelletjes;buitenspelletje;straatspelletjes;straatspel;kinderspelletjes;kinderspellen;spelletjes buiten|hinkelen,stoepkrijten,knikkeren,verstoppertje,tikkertje',
    'Huisdieren|huisdier;huisdieren;huisdiertjes|goudvis,parkiet,cavia,konijn,hond',
    'Pastasoorten|pasta;pastas;pastasoort;pastasoorten;pastavorm;pastavormen;deegwaren|farfalle,penne,tagliatelle,fusilli,macaroni',
    'Soepen|soep;soepen;soepje;soepsoorten|gazpacho,minestrone,bouillon,snert,tomatensoep',
    'Broodsoorten|brood;broodsoort;broodsoorten;broodjes;bakkerij;bakker|ciabatta,krentenbol,croissant,volkoren,stokbrood',
    'Gebak|gebak;gebakjes;taart;taarten;taartjes;banket;banketbakker;taartje|soes,moorkop,tompouce,appeltaart,slagroomtaart',
    'De zomer|zomer;zomertijd;zomers;zomerseizoen;zomervakantie;zomerse dingen|muggen,barbecue,zwembad,ijsje,hittegolf',
    'De winter|winter;winters;winterseizoen;wintertijd;winterse dingen|kachel,ijzel,handschoenen,sneeuwpop,schaatsen',
    'De herfst|herfst;najaar;herfstig;herfstseizoen;herfstdingen|storm,eikel,kastanje,paddenstoel,vallende bladeren',
    'De lente|lente;voorjaar;lentedingen;lenteseizoen;voorjaarsdingen|schoonmaak,krokussen,bloesem,lammetjes,paashaas',
    'Sinterklaas|sinterklaas;sint;sinterklaasfeest;pakjesavond;sinterklaasavond;5 december;sint nicolaas;sinterklaastijd|schoorsteen,stoomboot,surprise,pepernoten,chocoladeletter',
    'Koningsdag|koningsdag;koninginnedag;27 april;koningsdag viering|kleedje,tompouce,vlag,vrijmarkt,oranje',
    'Verjaardag|verjaardag;verjaardagen;jarig;verjaardagsfeest;verjaardagsfeestje;feestje;verjaren|kring,cadeautjes,slingers,kaarsjes,taart',
    'Bruiloft|bruiloft;bruiloften;huwelijk;trouwen;trouwerij;trouwdag;trouwfeest;huwelijksfeest|taart,ceremoniemeester,sluier,ringen,bruidsjurk',
    'Kamperen|kamperen;camping;campings;kampeerspullen;kampeervakantie;kampeerders|haring,grondzeil,luchtbed,caravan,tent',
    'Kamers in een huis|kamer;kamers;vertrek;vertrekken;kamers in huis;kamers in een huis;ruimtes in huis|zolder,hal,slaapkamer,keuken,woonkamer',
    'Savannedieren|savanne;safari;afrikaanse dieren;savanne;safaridieren;dieren in afrika;savannedieren|gnoe,neushoorn,zebra,giraffe,olifant',
    'Pooldieren|pooldier;pooldieren;poolgebied;pool;noordpool;zuidpool;arctisch;antarctisch;dieren op de pool;ijsdieren|sneeuwuil,walrus,pinguïn,poolvos,ijsbeer',
    'Reptielen|reptiel;reptielen;reptielensoorten|gekko,leguaan,schildpad,krokodil,slang',
    'Knaagdieren|knaagdier;knaagdieren;knagers|bever,eekhoorn,hamster,rat,muis',
    'Bosdieren|bos;bossen;bosdier;bosdieren;dieren in het bos;dieren uit het bos;bosbewoners|das,boommarter,ree,vos,wild zwijn',
    'Hulpdiensten|hulpdienst;hulpdiensten;nooddienst;nooddiensten;112;alarmdiensten;noodhulp;alarmnummer|zwaailicht,sirene,ambulance,brandweer,politie',
    'Tijdseenheden|tijdseenheid;tijdseenheden;tijd;tijdsmaat;tijdsmaten;eenheden van tijd;tijdsduur|eeuw,decennium,seconde,minuut,uur',
    'Lengtematen|lengtemaat;lengtematen;afstandsmaat;afstandsmaten;lengte;lengteeenheid;lengteeenheden;eenheden van lengte;afstand|duim,voet,mijl,centimeter,meter',
    'Speelgoed|speelgoed;speeltjes;speelgoedje;speelgoedwinkel;kinderspeelgoed|tol,jojo,knikkers,pop,knuffel',
    'Plekken op kantoor|kantoorruimte;kantoorruimtes;ruimtes op kantoor;plekken op kantoor;plek op kantoor;kantoorplek;kantoorplekken;kantoorgebouw;werkplek;werkplekken|archief,pantry,receptie,vergaderzaal,flexplek',
    'Dingen die geel zijn|geel;gele dingen;iets geels;gele|mosterd,kanarie,eidooier,citroen,banaan',
    'Dingen die rood zijn|rood;rode dingen;iets roods;rode|kreeft,robijn,brandweerauto,aardbei,tomaat',
    'Dingen met wielen|wiel;wielen;dingen met wielen;op wielen;wieltjes;op wieltjes|koffer,bureaustoel,skateboard,kinderwagen,fiets',
    'Typisch Nederlands|nederland;nederlands;typisch nederlands;typisch hollands;hollands;holland;nederlandse symbolen;hollandse symbolen;oudhollands|delfts blauw,stroopwafel,klompen,tulp,molen',
    'Nederlandse steden|stad;steden;nederlandse stad;nederlandse steden;gemeente;gemeenten;gemeentes|groningen,breda,zwolle,rotterdam,amsterdam',
    'Europese landen|europees land;landen van europa;landen in europa;europese landen;europa;lidstaten;eu landen|malta,ierland,griekenland,spanje,duitsland',
  ];

  const T2 = [
    'Dingen met een kroon|kroon;kronen;met een kroon;gekroond;kroontje|tand,ananas,boom,koningin,koning',
    'Dingen met tanden|tand;tanden;tandjes;getand;met tanden|rits,kam,zaag,vork,haai',
    'Dingen met een staart|staart;staarten;met een staart;staartje|komeet,vlieger,vliegtuig,paard,hond',
    'Dingen met knopen|knoop;knopen;met knopen;knoopjes;geknoopt|stropdas,schoenveter,touw,jas,overhemd',
    'Dingen met een scherm|scherm;schermen;beeldscherm;met een scherm;display;schermpje|geldautomaat,navigatie,smartwatch,tablet,televisie',
    'Dingen die je kunt opladen|opladen;oplaadbaar;oplader;accu;batterij;batterijen;opgeladen;laden|tandenborstel,e-bike,powerbank,laptop,telefoon',
    'Dingen die je opblaast|opblazen;opblaasbaar;opblaas;oppompen;opgeblazen;blaas je op;lucht|kauwgombel,luchtbed,zwembandje,strandbal,ballon',
    'Snaarinstrumenten|snaarinstrument;snaarinstrumenten;snaren;snaar;strijkinstrument;strijkinstrumenten;tokkelinstrument;tokkelinstrumenten|luit,harp,cello,viool,gitaar',
    'Blaasinstrumenten|blaasinstrument;blaasinstrumenten;blazers;blazen;koperblazers;houtblazers;koper;blaasmuziek|hoorn,tuba,klarinet,saxofoon,blokfluit',
    'Nederlandse rivieren|rivier;rivieren;nederlandse rivier;nederlandse rivieren;waterwegen;stromen;stroom|lek,IJssel,waal,maas,rijn',
    'Vergaderen|vergaderen;vergadering;vergaderingen;meeting;meetings;overleg;overleggen;vergadertijd|agenda,voorzitter,actiepunten,rondvraag,notulen',
    'E-mail|email;mail;mailen;emails;mailtje;mailtjes;elektronische post;mailbox|onderwerp,bijlage,CC,spam,afwezigheidsmelding',
    'Toetsen op een toetsenbord|toets;toetsen;toetsenbord;keyboard;knoppen op het toetsenbord;toetsenborden|escape,tab,shift,enter,spatiebalk',
    'Thuiswerken|thuiswerken;thuis werken;thuiskantoor;remote werken;thuiswerk;werken vanuit huis;thuiswerkplek;thuiswerkdag|joggingbroek,keukentafel,headset,webcam,videobellen',
    'Zeezoogdieren|zeezoogdier;zeezoogdieren;zoogdieren in zee;zoogdieren in de zee;walvisachtigen|zeekoe,bruinvis,orka,dolfijn,walvis',
    'Dieren in de sloot|sloot;sloten;slootdieren;dieren in de sloot;slootje;zoetwaterdieren;vijverdieren;dieren in de vijver;vijver|schaatsenrijder,stekelbaars,kikkervisje,eend,kikker',
    'Dieren in de zee|zee;zeedier;zeedieren;dieren in de zee;in de zee;zeeleven;zeebewoners;oceaan|anemoon,zeekomkommer,zeester,krab,kwal',
    'Paddenstoelen|paddenstoel;paddenstoelen;zwam;zwammen;schimmels;paddestoel;paddestoelen|eekhoorntjesbrood,cantharel,oesterzwam,vliegenzwam,champignon',
    'Kleuren van de regenboog|regenboog;regenboogkleuren;kleuren van de regenboog;spectrum;regenbogen|indigo,violet,groen,oranje,geel',
    'Chemische elementen|element;elementen;chemisch element;chemische elementen;periodiek systeem;scheikunde;atomen|neon,helium,koolstof,zuurstof,waterstof',
    'Botten|bot;botten;skelet;been;beenderen;botjes;geraamte;skeletdelen|hamer,kuitbeen,sleutelbeen,schedel,ribben',
    'Organen|orgaan;organen;inwendige organen;ingewanden;lichaamsorganen|lever,milt,nieren,longen,hart',
    'Beroemde wetenschappers|wetenschapper;wetenschappers;natuurkundigen;geleerde;geleerden;onderzoekers;wetenschap|huygens,darwin,curie,newton,einstein',
    'Nederlandse schilders|schilder;schilders;kunstschilder;kunstschilders;nederlandse schilders;kunstenaar;kunstenaars;oude meesters;meesters;schilderkunst|steen,hals,mondriaan,vermeer,rembrandt',
    'Strijd tegen het water|water;waterbeheer;waterstaat;watermanagement;waterbouw;waterkering;waterkeringen;tegen het water;waterbouwkunde;droge voeten|gemaal,sluis,polder,dijk,deltawerken',
    'Solmisatie|solmisatie;toonladder;do re mi;muzieknoten;notennamen;toonnamen;tonen;zangtonen;toonhoogte|la,sol,fa,re,do',
    'Racketsporten|racket;rackets;racketsport;racketsporten;sporten met een racket;slagsporten;racketsport|squash,padel,badminton,tafeltennis,tennis',
    'Vechtsporten|vechtsport;vechtsporten;gevechtssport;gevechtssporten;martial arts;zelfverdediging;vechtkunst;vechtkunsten|schermen,sumo,taekwondo,judo,boksen',
    'Wielrennen|wielrennen;wielersport;wielrenner;wielrenners;tour de france;koers;wielerwedstrijd;wielerronde;racefiets|bidon,demarrage,peloton,tijdrit,gele trui',
    'Voetbaltermen|voetbal;voetballen;voetbalterm;voetbaltermen;voetbalwedstrijd;eredivisie;voetbalveld|corner,buitenspel,keeper,penalty,doelpunt',
    'Elfstedentocht|elfstedentocht;elfsteden;elf steden;friese steden;friese elf steden;elfstedenroute;elfstedensteden|sloten,ijlst,dokkum,franeker,leeuwarden',
    'Landen in Zuid-Amerika|zuid amerika;zuidamerika;zuid amerikaanse landen;zuid amerikaans land;latijns amerika;zuid amerikaans;zuidamerikaanse landen|chili,peru,colombia,argentinië,brazilië',
    'Landen in Azië|azie;aziatische landen;aziatisch land;aziatisch;landen in azie;oosten;verre oosten|laos,nepal,vietnam,china,japan',
    'Afrikaanse landen|afrika;afrikaanse landen;afrikaans land;landen in afrika;landen van afrika;afrikaans|mali,ghana,kenia,marokko,egypte',
    'Gebergten|gebergte;gebergten;bergketen;bergketens;bergen;berg;bergland;hooggebergte|oeral,andes,pyreneeën,himalaya,alpen',
    'Woestijnen|woestijn;woestijnen;zandvlakte;zandvlaktes;woestijngebied|gobi,namib,atacama,kalahari,sahara',
    'In een kasteel|kasteel;kastelen;burcht;burchten;middeleeuws kasteel;kasteelonderdelen;slot;fort|kerker,kantelen,ridderzaal,slotgracht,ophaalbrug',
    'Piraten|piraat;piraten;zeerover;zeerovers;kaper;kapers;piratenschip;boekanier|papegaai,houten been,ooglapje,schatkaart,piratenvlag',
    'Het Wilde Westen|wilde westen;cowboy;cowboys;western;westerns;far west;het westen;cowboyfilm|saloon,postkoets,sheriff,rodeo,lasso',
    'Fabeldieren|fabeldier;fabeldieren;fabelwezen;fabelwezens;mythisch wezen;mythische wezens;mythologie;fantasiewezens;fantasiedieren;mythisch dier;mythische dieren|feniks,griffioen,zeemeermin,eenhoorn,draak',
    'Griekse goden|griekse god;griekse goden;goden;god;griekse mythologie;olympus;godheden;godheid;goden van de olympus|hermes,ares,poseidon,apollo,zeus',
    'De printer|printer;printers;printen;afdrukken;kopieerapparaat;printerkamer;kopieermachine;printje|lade,toner,cartridge,inkt,papierstoring',
    'Koffievarianten|koffie;koffiesoort;koffiesoorten;koffievarianten;koffiedrankjes;koffietjes;koffievariant;bakje koffie|lungo,ristretto,cappuccino,latte macchiato,espresso',
    'Theesoorten|thee;theesoort;theesoorten;theetjes;thees;kopje thee;theevarianten|oolong,darjeeling,rooibos,jasmijn,Earl Grey',
    'Tropisch fruit|tropisch fruit;tropische vruchten;tropisch;tropische fruit;exotisch fruit;exotische vruchten;zuidvruchten;tropen|lychee,papaja,passievrucht,ananas,kokosnoot',
    'Citrusvruchten|citrusvrucht;citrusvruchten;citrus;citrusfruit;citrussen;citrusvruchtjes|limoen,pomelo,grapefruit,mandarijn,citroen',
    'Kleinfruit|kleinfruit;zachtfruit;zacht fruit;bessen;bes;besjes;rood fruit;zomerfruit;rode vruchten|kruisbes,bosbes,braam,framboos,aardbei',
    'Aardappelgerechten|aardappel;aardappelen;aardappels;aardappelgerecht;aardappelgerechten;pieper;piepers;aardappelgerechtjes|rösti,gratin,kroketten,puree,friet',
    'Eiergerechten|ei;eieren;eiergerecht;eiergerechten;eitje;eitjes;eigerechten|meringue,quiche,omelet,uitsmijter,roerei',
    'Sauzen|saus;sauzen;dip;dipsaus;dipsauzen;sausjes;sausje|aioli,pesto,hollandaise,mayonaise,ketchup',
    'Granen|graan;granen;graansoort;graansoorten;gewassen;akkerbouw;cerealien;graangewassen;koren|spelt,gerst,rogge,haver,tarwe',
    'Peulvruchten|peulvrucht;peulvruchten;bonen;boon;peulen;legumes;erwten;peulvruchtjes|pinda,linzen,kapucijners,kikkererwten,doperwten',
    'Rekenkundige bewerkingen|rekenen;bewerking;bewerkingen;rekenkundige bewerkingen;rekensommen;sommen;wiskunde;rekenkunde;rekenbewerkingen;som|worteltrekken,delen,aftrekken,vermenigvuldigen,optellen',
    'Woordsoorten|woordsoort;woordsoorten;grammatica;taalkunde;woordklasse;woordklassen;woordbenoemen;spraakkunst|telwoord,voegwoord,lidwoord,bijvoeglijk naamwoord,werkwoord',
    'Leestekens|leesteken;leestekens;interpunctie;punctuatie;leestekentjes;tekens|puntkomma,apostrof,dubbele punt,uitroepteken,komma',
    'Tempoaanduidingen|tempo;tempoaanduiding;tempoaanduidingen;muziekterm;muziektermen;italiaanse muziektermen;snelheid;tempo in muziek|largo,andante,adagio,presto,allegro',
    'Zangstemmen|stem;stemmen;stemsoort;stemsoorten;zangstem;zangstemmen;koor;stemtype;stemtypes;stemligging;zang|bas,alt,bariton,tenor,sopraan',
    'Kunststromingen|kunststroming;kunststromingen;stroming;stromingen;kunststijl;kunststijlen;kunstgeschiedenis;kunstbeweging;kunstbewegingen;kunst|barok,expressionisme,kubisme,surrealisme,impressionisme',
    'Fotografie|fotografie;foto;fotos;camera;cameras;fotograferen;fototoestel;fotograaf|sluiter,diafragma,statief,lens,flitser',
    'Film|film;films;bioscoop;cinema;filmwereld;filmindustrie;bioscopen;filmen|trailer,aftiteling,regisseur,première,popcorn',
    'Theater|theater;toneel;schouwburg;theaterwereld;toneelstuk;voorstelling;theaters;toneelvoorstelling|decor,souffleur,coulissen,applaus,podium',
    'De krant|krant;kranten;dagblad;dagbladen;journalistiek;nieuws;ochtendkrant;nieuwsblad|kop,column,ingezonden brief,katern,voorpagina',
    'Met de trein|trein;treinen;spoor;spoorwegen;treinreis;treinreizen;station;stations;met de trein;spoorweg|wissel,vertraging,overstappen,conducteur,perron',
    'In het verkeer|verkeer;in het verkeer;verkeersregels;wegverkeer;op de weg;verkeerssituatie;verkeerssituaties;weg|drempel,rotonde,voorrang,zebrapad,stoplicht',
    'Bij de tandarts|tandarts;tandartsen;mondhygienist;tandheelkunde;bij de tandarts;tandartspraktijk;gebit|kroon,boor,beugel,vulling,gaatje',
    'Kapsels|kapsel;kapsels;haarstijl;haarstijlen;haardracht;haar;kapper;kapsalon;haren|pony,staart,knot,matje,vlecht',
    'Afdelingen in een bedrijf|afdeling;afdelingen;bedrijfsafdeling;bedrijfsafdelingen;afdelingen van een bedrijf;organisatieonderdelen;bedrijfsonderdelen;organisatie|inkoop,facilitair,juridische zaken,marketing,personeelszaken',
    'Stoffen|stof;stoffen;textiel;textielsoorten;stofsoorten;weefsels;weefsel;kledingstof;kledingstoffen|zijde,linnen,fluweel,wol,katoen',
    'Bouwmaterialen|bouwmateriaal;bouwmaterialen;materialen om te bouwen;bouwmarkt;bouwstoffen|zand,cement,dakpan,beton,baksteen',
    'Huishoudelijke apparaten|huishoudelijk apparaat;huishoudelijke apparaten;apparaat;apparaten;witgoed;elektrische apparaten;keukenapparaten;huishoudapparaten|droger,waterkoker,magnetron,stofzuiger,wasmachine',
    'Schoonmaakspullen|schoonmaken;schoonmaakspullen;schoonmaakmiddelen;schoonmaakartikelen;poetsen;poetsspullen;huishouden;schoonmaak;schoonmaakspul|trekker,zeem,dweil,emmer,bezem',
    'Slapen|slapen;slaap;bed;naar bed;nachtrust;bedtijd;slaapspullen;bedden;slaapkamer|kussen,dekbed,matras,wekker,pyjama',
    'In je portemonnee|portemonnee;portemonnees;beurs;portefeuille;in je portemonnee;geldbeurs;knip;in je beurs|bonnetjes,pasfoto,rijbewijs,pinpas,muntgeld',
    'Verhuizen|verhuizen;verhuizing;verhuis;verhuisdag;verhuiswagen;verhuisdozen;nieuw huis;verhuizingen;verhuisd|plakband,bestelbus,adreswijziging,sleutels,dozen',
    'Op de bouwplaats|bouwplaats;bouwplaatsen;bouwvakker;bouwvakkers;bouwterrein;bouwput;in de bouw;bouwproject;bouw|steiger,hesje,kraan,betonmolen,helm',
    'Natuurkundige eenheden|eenheid;eenheden;si eenheden;natuurkundige eenheden;meeteenheden;meeteenheid;natuurkunde;si eenheid;eenheden van natuurkunde|newton,joule,watt,ampère,volt',
    'Wolken|wolk;wolken;wolkensoort;wolkensoorten;wolkentypes;wolkentype;bewolking|cirrus,stratus,cumulus,schapenwolkjes,onweerswolk',
    'Gesteenten|gesteente;gesteenten;steen;stenen;steensoort;steensoorten;rotsen;rots;geologie;steentypes|basalt,kalksteen,leisteen,graniet,marmer',
    'Afkortingen|afkorting;afkortingen;afko;afkos;acroniem;acroniemen;letterwoorden;letterwoord|o.a.,m.b.t.,t.a.v.,i.v.m.,z.s.m.',
    'Streektalen en dialecten|dialect;dialecten;streektaal;streektalen;taalvariant;taalvarianten;tongval;regionale talen|twents,gronings,zeeuws,brabants,limburgs',
    'Dierengeluiden|dierengeluid;dierengeluiden;geluid;geluiden;geluiden van dieren;klanken;dierenklanken|hinniken,kwaken,knorren,miauwen,blaffen',
    'Jonge dieren|jong;jongen;jonge dieren;dierenjongen;babydieren;jonkies;jonge dier;dierenjong;babydiertjes|big,veulen,kalf,kuiken,lammetje',
    'Mannetjesdieren|mannetje;mannetjes;mannetjesdier;mannetjesdieren;mannelijke dieren;mannelijk dier;mannelijk|beer,ram,hengst,stier,haan',
    'Dierenverblijven|dierenverblijf;dierenverblijven;onderkomen;dierenhuis;dierenhuizen;waar dieren wonen;behuizing;woonplek;verblijf;verblijven|burcht,hol,stal,nest,hok',
    'Groepen dieren|groep dieren;groepen dieren;dierengroepen;dierengroep;verzamelnaam;verzamelnamen;groepsnamen;groep;groepen|school,roedel,troep,zwerm,kudde',
    'Kamerplanten|kamerplant;kamerplanten;plant;planten;potplant;potplanten;binnenplant;binnenplanten|vrouwentong,monstera,ficus,orchidee,cactus',
    'Watersporten|watersport;watersporten;sport op het water;sporten op het water;waterrecreatie|waterpolo,roeien,kitesurfen,kanoën,zeilen',
    'Paardrijden|paardrijden;paardensport;paardensporten;ruitersport;manege;paard;paarden;rijden;ruiter|draf,dressuur,teugels,stijgbeugel,galop',
    'In de gymzaal|gymzaal;gym;gymles;gymtoestel;gymtoestellen;turnen;turntoestellen;turntoestel;gymnastiek;sportzaal|bok,ringen,brug,wandrek,evenwichtsbalk',
    'Bekende Nederlandse bouwwerken|bouwwerk;bouwwerken;nederlandse bouwwerken;bezienswaardigheden;bezienswaardigheid;bekende gebouwen;nederlandse gebouwen;monumenten;landmarks|afsluitdijk,domtoren,euromast,erasmusbrug,rijksmuseum',
    'Politiek|politiek;de politiek;parlement;regering;democratie;tweede kamer;den haag;binnenhof;kabinet;politici|motie,fractie,coalitie,minister,verkiezingen',
    'In de rechtszaal|rechtbank;rechtspraak;rechtszaal;recht;rechter;justitie;rechtszaak;rechtszaken;advocatuur|advocaat,griffier,toga,getuige,vonnis',
    'Geldzaken|financien;geldzaken;bankzaken;financieel;bankieren;bank;geldkwesties;financiele zaken|rente,saldo,hypotheek,spaarrekening,pinautomaat',
    'Borrelhapjes|borrel;borrelhapjes;borrelhapje;borrelen;vrijdagmiddagborrel;hapjes;hapje;borrelplank;bittergarnituur;borrelgarnituur|olijven,nootjes,blokjes worst,kaasblokjes,bitterballen',
    'Componisten|componist;componisten;klassieke componisten;klassieke muziek;toondichter;toondichters;klassiek|liszt,chopin,vivaldi,mozart,beethoven',
    'Kaartspellen|kaartspellen;kaartspel;kaartspelletjes;kaartspelletje;kaarten;spelletjes met kaarten;kaartspelen|pesten,toepen,hartenjagen,eenendertigen,klaverjassen',
    'Zinnen in een videocall|videocall;videobellen;online vergaderen;videogesprek;onlinemeeting;videovergadering;online meeting;beeldbellen;videocalls|je bevriest,horen jullie mij?,ik zie je niet,je staat op mute,zie je mijn scherm?',
    'In de vergaderzaal|vergaderzaal;vergaderruimte;vergaderkamer;vergaderzalen;overlegruimte;meetingroom;vergaderlocatie|koffiekan,flip-over,beamer,whiteboard,lange tafel',
    'In de EHBO-doos|ehbo;ehbo doos;ehbo kit;verbanddoos;eerste hulp;ehbo trommel;verbandtrommel;ehbodoos;eerstehulpdoos;verbandkist|schaartje,pincet,mitella,verband,pleisters',
    'Projectmanagement|project;projecten;projectmanagement;projectmatig werken;projectleiding;projectmanager;projectplanning;projectwerk|scope,stakeholder,mijlpaal,planning,deadline',
    'Nederlandse schrijvers|schrijver;schrijvers;nederlandse schrijvers;auteur;auteurs;dichter;dichters;literatuur;letterkunde;nederlandse literatuur|hermans,reve,mulisch,multatuli,vondel',
    'Amsterdamse grachten|gracht;grachten;amsterdamse grachten;grachtengordel;amsterdam;kanalen;grachtjes|singel,brouwersgracht,keizersgracht,herengracht,prinsengracht',
    'Formule 1-circuits|circuit;circuits;racecircuit;racecircuits;formule 1;f1;grand prix;autosport;racebaan;racebanen;formule een|spa,monza,silverstone,monaco,zandvoort',
    'Vulkanen|vulkaan;vulkanen;vulkanisme;vuurbergen;vuurspuwende bergen|fuji,stromboli,krakatau,etna,vesuvius',
    'Griekse letters|griekse letter;griekse letters;grieks alfabet;griekse alfabet;grieks;griekse tekens|delta,pi,omega,gamma,alfa',
    'Spellingsalfabet|spellingsalfabet;nato alfabet;navo alfabet;alfabet;internationaal spellingsalfabet;spelalfabet;spellingalfabet;radioalfabet|hotel,golf,victor,charlie,bravo',
  ];

  /* Compound categories: 'Met ‘x’ ervoor' (x + hint) or 'Met ‘x’ erachter' (hint + x).
     The reveal shows the full words automatically. */
  const T3 = [
    'Woorden met een dier erin|dier;dieren;dier erin;dieren erin;verborgen dier;verborgen dieren;verstopt dier;verstopte dieren;diernaam;diernamen|bijzonder,spinazie,lamp,katapult,paardenbloem|bij·zonder · spin·azie · lam·p · kat·apult · paard·enbloem',
    'Woorden met een lichaamsdeel erin|lichaamsdeel;lichaamsdelen;lichaamsdeel erin;lichaamsdelen erin;verborgen lichaamsdeel;verstopt lichaamsdeel|oorzaak,kinderen,armoede,handig,neushoorn|oor·zaak · kin·deren · arm·oede · hand·ig · neus·hoorn',
    'Woorden met een getal erin|getal;getallen;getal erin;getallen erin;telwoord;telwoorden;cijfer;cijfers;nummer;verborgen getal;verstopt getal|achterban,eenzaam,vierkant,zevenmijlslaarzen,tweeling|acht·erban · een·zaam · vier·kant · zeven·mijlslaarzen · twee·ling',
    'Woorden met een kleur erin|kleur;kleuren;kleur erin;kleuren erin;verborgen kleur;verstopte kleur;kleurnaam;kleurnamen|witlof,groente,bruinvis,zwartrijder,blauwdruk|wit·lof · groen·te · bruin·vis · zwart·rijder · blauw·druk',
    'Woorden met een vervoermiddel erin|vervoermiddel;vervoermiddelen;vervoermiddel erin;voertuig;voertuigen;verborgen vervoermiddel;transportmiddel|kanon,autoriteit,trampoline,bootsman,fietsbel|kano·n · auto·riteit · tram·poline · boot·sman · fiets·bel',
    'Met ‘bal’ erachter|bal;ballen|gehakt,bitter,sneeuw,hand,voet',
    'Met ‘boom’ erachter|boom;bomen|slag,stam,palm,appel,kerst',
    'Met ‘huis’ erachter|huis;huizen|raad,slakken,poppen,zieken,tuin',
    'Met ‘vis’ erachter|vis;vissen|zaag,zwaard,stok,inkt,goud',
    'Met ‘steen’ erachter|steen;stenen|hoek,zand,kalk,bak,edel',
    'Met ‘stoel’ erachter|stoel;stoelen|rol,lig,schommel,kinder,bureau',
    'Met ‘licht’ erachter|licht;lichten;lampje|zwaai,kaars,maan,zon,stop',
    'Met ‘zee’ ervoor|zee;zeeen|ster,hond,paard,wier,meeuw',
    'Met ‘water’ ervoor|water|pas,val,koker,lelie,meloen',
    'Met ‘hand’ ervoor|hand;handen|rem,doek,tas,bal,schoen',
    'Met ‘koffie’ ervoor|koffie|boon,filter,pauze,kopje,mok',
    'Met ‘sneeuw’ ervoor|sneeuw|klokje,ketting,schuiver,vlok,pop',
    'Met ‘boek’ ervoor|boek;boeken|weit,binder,houder,handel,winkel',
    'Met ‘zonne’ ervoor|zonne;zon|wijzer,bloem,scherm,brand,bril',
    'Met ‘kast’ erachter|kast;kasten|archief,koel,keuken,boeken,kleding',
    'Met ‘tas’ erachter|tas;tassen|toilet,laptop,school,hand,boodschappen',
    'Met ‘kaart’ erachter|kaart;kaarten|land,zee,ansicht,speel,verjaardags',
    'Met ‘werk’ erachter|werk|kant,vuur,papier,thuis,huis',
    'Met ‘dag’ erachter|dag;dagen|zon,maan,werk,feest,verjaar',
    'Met ‘molen’ erachter|molen;molens|koffie,peper,draai,water,wind',
    'Met ‘bloem’ erachter|bloem;bloemen|boter,snij,koren,paarden,zonne',
    'Met ‘vogel’ erachter|vogel;vogels|stand,trek,roof,zang,water',
    'Met ‘regen’ ervoor|regen|worm,jas,bui,druppel,boog',
    'Met ‘ijs’ ervoor|ijs|kast,hockey,beer,blokje,baan',
    'Met ‘school’ ervoor|school;scholen|reisje,bel,bord,tas,plein',
    'Met ‘appel’ ervoor|appel;appels|stroop,flap,moes,sap,taart',
    'Met ‘kaas’ ervoor|kaas|boer,plank,fondue,soufflé,schaaf',
    'Met ‘kerst’ ervoor|kerst;kerstmis|man,stol,vakantie,diner,boom',
    'Met ‘muis’ ervoor|muis|stil,arm,knop,klik,mat',
    'Met ‘zak’ ervoor|zak;zakken|geld,lamp,agenda,mes,doek',
    'Edelgassen|edelgas;edelgassen;inerte gassen|radon,krypton,xenon,argon,neon',
    'Dingen die je kunt pellen|pellen;pel;pelt;gepeld;afpellen;schillen;schil;doppen|garnaal,ei,ui,mandarijn,banaan',
    'Dingen met gaatjes|gaatje;gaatjes;gaten;gat;met gaten;met gaatjes|knoop,fluit,gieter,vergiet,zeef',
    'Dingen met een wijzer|wijzer;wijzers;met een wijzer;met wijzers;wijzerplaat|weegschaal,snelheidsmeter,zonnewijzer,klok,horloge',
    'Dingen met een veer|veer;veren;met een veer;verend;veertje;vering|balpen,matras,trampoline,pijl,vogel',
    'Dingen met een hals|hals;halzen;met een hals;nek;nekken|fles,gitaar,trui,zwaan,giraffe',
    'Dingen met een kop|kop;koppen;met een kop;kopje|krant,lucifer,schroef,spijker,hamer',
    'Dingen met vleugels|vleugel;vleugels;met vleugels;gevleugeld;vleugeltjes|gebouw,engel,vlinder,vliegtuig,vogel',
    'Dingen met een blad|blad;bladeren;bladen;blaadje;blaadjes;met een blad|tafel,zaag,roeispaan,boek,boom',
    'Dingen met een oog|oog;ogen;met een oog;met ogen;oogjes|storm,naald,aardappel,dobbelsteen,pauw',
    'Dingen met een naald|naald;naalden;met een naald;naaldje|den,kompas,platenspeler,injectiespuit,naaimachine',
    'Dingen met een dop|dop;doppen;met een dop;dopje;dopjes|ei,pinda,tube,pen,fles',
    'Dingen die je kunt strijken|strijken;strijk;gestreken;strijkbaar;strijkt|vlag,zeil,viool,tafelkleed,overhemd',
    'Dingen die je kunt opzetten|opzetten;op zetten;zet je op;opgezet;opzet|plaat,theewater,tent,hoed,bril',
    'Dingen die je kunt breken|breken;gebroken;breekbaar;breekt;brekend|record,belofte,stilte,ijs,arm',
    'Dingen die je kunt vangen|vangen;gevangen;vangt;vang|wind,zon,vlieg,vis,bal',
    'Dingen die je kunt houden|houden;gehouden;houdt;hou|adem,woord,toespraak,vergadering,geheim',
    'Dingen die je kunt leggen|leggen;gelegd;legt;neerleggen|contact,ei,kabel,puzzel,tegels',
    'Dingen die je kunt zetten|zetten;gezet;zet|stap,handtekening,wekker,thee,koffie',
    'Dingen die je kunt trekken|trekken;getrokken;trekt;trek|thee,aandacht,conclusie,lijn,lootje',
    'Dingen die je kunt slaan|slaan;geslagen;slaat;sla|brug,munt,room,alarm,bal',
    'Dingen die je kunt bakken|bakken;gebakken;bakt;bak|poets,ei,pannenkoek,taart,brood',
    'Dingen die je kunt opsteken|opsteken;opgestoken;steek je op;steekt op;opsteekt|licht,haar,kaars,vinger,hand',
    'Dingen die je kunt afsluiten|afsluiten;afgesloten;sluit je af;afsluit;sluiten|hypotheek,verzekering,vergadering,gaskraan,deur',
    'Dingen die je kunt opnemen|opnemen;opgenomen;neem je op;opneemt|contact,geld,vakantiedagen,film,telefoon',
    'Dwergplaneten|dwergplaneet;dwergplaneten;dwergplaneetjes;kleine planeten|haumea,makemake,ceres,eris,pluto',
    'Priemgetallen|priemgetal;priemgetallen;priem;priemen;priemgetalletjes|97,31,17,7,3',
    'Delen van een bloem|bloemdeel;bloemdelen;delen van een bloem;onderdelen van een bloem;bloemonderdelen;plantendelen;delen van een plant|stamper,kelk,meeldraad,kroonblad,stengel',
    'Delen van een cel|cel;cellen;celbiologie;celonderdelen;delen van een cel;organellen;organel;celdelen|kern,membraan,ribosoom,cytoplasma,mitochondriën',
    'De Gouden Eeuw|gouden eeuw;zeventiende eeuw;17e eeuw;republiek;republiek der zeven verenigde nederlanden;vereenigde provincien|tulpenmanie,grachtengordel,VOC,rembrandt,nachtwacht',
    'Deltawerken|deltawerken;deltawerk;deltaplan;stormvloedkering;stormvloedkeringen;waterkeringen;dammen en keringen|brouwersdam,haringvlietdam,volkerakdam,maeslantkering,oosterscheldekering',
    'Caribische eilanden van het Koninkrijk|caribisch;caribisch nederland;caribische eilanden;koninkrijk der nederlanden;koninkrijk;antillen;nederlandse antillen;abc eilanden;bes eilanden;caribisch gebied|saba,Sint Eustatius,Sint Maarten,bonaire,curaçao',
    'Palindromen|palindroom;palindromen;spiegelwoord;spiegelwoorden;achterstevoren hetzelfde;omkeerwoord;omkeerwoorden;omkeerbaar|pap,lepel,negen,kajak,parterretrap',
    'Woorden die ook een voornaam zijn|voornaam;voornamen;naam;namen;jongensnaam;jongensnamen;meisjesnaam;meisjesnamen;persoonsnaam;persoonsnamen|bob,mees,bas,jasmijn,roos',
    'Plaatsnamen die ook een gewoon woord zijn|plaatsnaam;plaatsnamen;plaats;plaatsen;dorp;dorpen;woonplaats;woonplaatsen;gemeente;gemeentes|best,buren,doorn,sluis,hoorn',
    'Excel-functies|excel;spreadsheet;spreadsheets;functie;functies;rekenblad;excelformules;excelfuncties;spreadsheetfuncties|ALS,AANTAL,GEMIDDELDE,VERT.ZOEKEN,SOM',
    'Met ‘vuur’ ervoor|vuur|tang,pijl,vliegje,werk,toren',
    'Met ‘brand’ ervoor|brand|kast,trap,slang,blusser,weer',
    'Met ‘hoofd’ ervoor|hoofd|kussen,letter,kantoor,stad,pijn',
    'Met ‘thee’ ervoor|thee|muts,doek,lepel,pot,zakje',
    'Met ‘nacht’ ervoor|nacht;nachten|merrie,uil,dienst,kastje,wacht',
    'Met ‘tand’ ervoor|tand;tanden|vlees,steen,pasta,zijde,arts',
    'Met ‘sleutel’ ervoor|sleutel;sleutels|bloem,woord,hanger,gat,bos',
    'Met ‘straat’ ervoor|straat;straten|hond,muzikant,feest,naam,lantaarn',
    'Met ‘post’ ervoor|post|kantoor,code,bus,bode,zegel',
    'Met ‘boter’ ervoor|boter|bloem,vloot,letter,koek,ham',
    'Met ‘pan’ erachter|pan;pannen|dak,steel,braad,soep,koeken',
    'Met ‘kamer’ erachter|kamer;kamers|wacht,kleed,bad,slaap,woon',
    'Met ‘deur’ erachter|deur;deuren|klap,draai,schuif,achter,voor',
    'Met ‘bord’ erachter|bord;borden|prik,nummer,dam,schaak,verkeers',
    'Met ‘lepel’ erachter|lepel;lepels|schoen,pol,soep,eet,thee',
    'Met ‘vlieg’ ervoor|vlieg;vliegen|angst,ramp,veld,ticket,tuig',
    'Met ‘kinder’ ervoor|kinder;kind;kinderen|bijslag,arts,opvang,boerderij,wagen',
    'Sterren|ster;sterren;sterretjes;hemelsterren;vaste sterren|vega,betelgeuze,sirius,poolster,zon',
    'Romeinse goden|romeinse god;romeinse goden;romeinse godheden;romeinse mythologie;romeins;romeinen|minerva,juno,neptunus,mars,jupiter',
    'Dieren met een winterslaap|winterslaap;winterslapers;winterslaap houden;overwinteren;in winterslaap;winterrust;winterslapen|zevenslaper,hazelmuis,marmot,vleermuis,egel',
    'Trekvogels|trekvogel;trekvogels;vogeltrek;trekken naar het zuiden;vogels die trekken|grutto,koekoek,gierzwaluw,ooievaar,zwaluw',
    'Nachtdieren|nachtdier;nachtdieren;nachtactief;nachtactieve dieren;dieren van de nacht;dieren in de nacht;nachtbeesten|das,steenmarter,egel,vleermuis,uil',
    'Delen van een schip|scheepsdeel;scheepsdelen;delen van een schip;onderdelen van een schip;aan boord;scheepsterm;scheepstermen;scheepvaart|kiel,kombuis,kajuit,roer,mast',
    'Dynamiek in de muziek|dynamiek;dynamiektekens;dynamische tekens;volume;geluidssterkte;luidheid;hard en zacht;geluidsniveau|piano,mezzoforte,pianissimo,fortissimo,forte',
    'Engelse woorden op kantoor|engels;engelse woorden;anglicisme;anglicismen;kantoorengels;steenkolenengels;engelse termen;denglish;kantoorjargon;jargon;managementtaal|sparren,brainstormen,feedback,deadline,meeting',
    'Provinciehoofdsteden|provinciehoofdstad;provinciehoofdsteden;hoofdstad van een provincie;hoofdsteden van provincies;provinciale hoofdsteden;hoofdsteden van de provincies|assen,lelystad,arnhem,middelburg,maastricht',
    'Nationale parken|nationaal park;nationale parken;natuurgebied;natuurgebieden;natuurreservaat;natuurreservaten;natuurparken;park;parken|schiermonnikoog,dwingelderveld,biesbosch,weerribben,Hoge Veluwe',
    'Indonesische keuken|indonesisch;indonesische keuken;indonesisch eten;indisch;indische keuken;rijsttafel;indonesische gerechten;indonesie|rendang,gado-gado,kroepoek,saté,nasi goreng',
    'Japanse keuken|japans;japanse keuken;japans eten;japan;japanse gerechten;japanner|ramen,miso,wasabi,tempura,sushi',
    'Mexicaanse keuken|mexicaans;mexicaanse keuken;mexicaans eten;mexico;tex mex;mexicaanse gerechten|enchilada,guacamole,burrito,nachos,taco',
    'Franse keuken|frans;franse keuken;frans eten;frankrijk;franse gerechten;fransen|cassoulet,bouillabaisse,ratatouille,crêpe,stokbrood',
    'Hollandse koekjes|koek;koekje;koekjes;koekjestrommel;koektrommel;biscuit;biscuitjes;koeken|bokkenpootjes,kletskoppen,spritsen,speculaas,stroopwafel',
    'Steenvruchten|steenvrucht;steenvruchten;fruit met een pit;vruchten met een pit;met een pit;pit;pitten|olijf,mango,abrikoos,pruim,kers',
    'Nederlandse festivals|festival;festivals;muziekfestival;muziekfestivals;nederlandse festivals;popfestival;popfestivals;festivalseizoen|Zwarte Cross,Down the Rabbit Hole,North Sea Jazz,lowlands,pinkpop',
    'Nederlandse voetbalclubs|voetbalclub;voetbalclubs;nederlandse voetbalclubs;eredivisieclubs;clubs;club;voetbalteams;voetbalploegen;voetbalploeg|AZ,twente,PSV,feyenoord,ajax',
    'Olympische steden|olympische spelen;olympische steden;olympische stad;olympische zomerspelen;olympics;gaststeden;olympische gaststeden;olympisch|amsterdam,sydney,tokio,rome,athene',
    'Arbeidsvoorwaarden|arbeidsvoorwaarden;arbeidsvoorwaarde;arbeidscontract;contract;werkcontract;arbeidsovereenkomst;cao;arbeidsovereenkomsten;secundaire arbeidsvoorwaarden|proeftijd,opzegtermijn,reiskostenvergoeding,dertiende maand,vakantiegeld',
    'Nederlandse meren|meer;meren;nederlandse meren;binnenwater;binnenwateren;plassen;plas|grevelingen,lauwersmeer,veluwemeer,markermeer,ijsselmeer',
  ];

  /* =========================================================
     Parsing
     ========================================================= */
  const COMPOUND = /^Met ‘(.+)’ (ervoor|erachter)$/;
  function parse(list, tier) {
    return list.map((line, i) => {
      const [answer, vars, clues, note] = line.split('|');
      const c = {
        id: tier + '-' + i,
        tier,
        answer,
        variants: vars.split(';').map((v) => v.trim()).filter(Boolean),
        clues: clues.split(',').map((v) => v.trim()),
        note: note || '',
      };
      c.key = c.variants[0];
      const m = answer.match(COMPOUND);
      if (m) {
        const k = m[1];
        c.note = c.clues.map((w) => (m[2] === 'ervoor' ? k + w : w + k)).join(' · ');
        // also accept phrasings like "woorden met zee" / "zee ervoor"
        c.variants.push(k + ' ervoor', k + ' erachter');
      }
      return c;
    });
  }
  const TIERS = [null, parse(T1, 1), parse(T2, 2), parse(T3, 3)];
  const ALL = TIERS[1].concat(TIERS[2], TIERS[3]);

  /* =========================================================
     Matching: normalised, articles dropped, light stemming,
     whole-word containment and a typo tolerance of 1 for words of 5+ letters.
     ========================================================= */
  const STOP = new Set(['de', 'het', 'een', 't', 'n']);
  // Real words we know (from all categories + a few common ones): a guess that IS another
  // real word is never treated as a typo ("landen" is not a typo of "tanden").
  let KNOWN = null;
  const EXTRA = 'dingen spullen iets alles woorden eten drinken dieren mensen landen steden kleren planten bomen boten noten bonen tanden handen nacht dagen wacht spellen pellen koken kopen lopen zaken namen beren maken zingen spelen'.split(' ');
  function known() {
    if (KNOWN) return KNOWN;
    KNOWN = new Set(EXTRA);
    for (const c of ALL) for (const s of c.variants.concat(c.clues, [c.answer])) for (const w of words(s)) { KNOWN.add(w); KNOWN.add(stem(w)); }
    return KNOWN;
  }
  const typo = (g, v) => g.length >= 5 && v.length >= 5 && g[0] === v[0] && !known().has(g) && lev(g, v) <= 1;
  function words(s) {
    const raw = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['‘’`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      let w = raw[i];
      if (!w) continue;
      // glue single letters to the next word: "e mail" → "email"
      if (w.length === 1 && /[a-z]/.test(w) && !STOP.has(w) && raw[i + 1]) { w += raw[++i]; }
      if (!STOP.has(w)) out.push(w);
    }
    return out;
  }
  function stem(w) {
    if (w.length > 5 && w.endsWith('en')) return w.slice(0, -2);
    if (w.length > 4 && /[^s]s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    if (a === b) return 0;
    const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let diag = prev[0];
      prev[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = prev[j];
        prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
        diag = tmp;
      }
    }
    return prev[b.length];
  }
  function contains(hay, needle) {
    if (!needle.length || needle.length > hay.length) return false;
    outer: for (let i = 0; i + needle.length <= hay.length; i++) {
      for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
      return true;
    }
    return false;
  }
  /** Does `guess` name `category`? Accepts the answer, any variant, or a phrase containing a keyword. */
  function match(guess, category) {
    if (!category) return false;
    const gw = words(guess);
    if (!gw.length) return false;
    const gs = gw.map(stem);
    const gJoin = gw.join('');
    const list = category.variants.concat([category.answer]);
    for (const v of list) {
      const vw = words(v);
      if (!vw.length) continue;
      const vs = vw.map(stem);
      if (contains(gs, vs) || contains(gw, vw)) return true;
      const vJoin = vw.join('');
      if (gJoin === vJoin) return true;
      if (gw.length <= 2 && typo(gJoin, vJoin)) return true;
      if (vw.length === 1) {
        for (let i = 0; i < gw.length; i++) if (typo(gw[i], vw[0])) return true;
      }
    }
    return false;
  }

  /* =========================================================
     Puzzle selection (deterministic)
     ========================================================= */
  const ORDER = [null, 1, 2, 3].map((t) => (t ? P.shuffle(P.rng('kernwoord:volgorde:' + t), TIERS[t].map((_, i) => i)) : null));
  const DAY0 = Date.UTC(2026, 11, 1);
  function dayIndex(seed) {
    const m = /^pauze:kernwoord:(\d{4})-(\d\d)-(\d\d)$/.exec(String(seed));
    if (!m) return null;
    return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - DAY0) / 864e5);
  }
  function generate(seed, difficulty) {
    const tier = Math.max(1, Math.min(3, difficulty | 0 || 2));
    const list = TIERS[tier];
    const day = dayIndex(seed);
    let idx;
    if (day != null) {
      const n = list.length;
      idx = ORDER[tier][((day % n) + n) % n];
    } else {
      idx = Math.floor(P.rng('kernwoord:' + seed + ':' + tier)() * list.length);
    }
    const category = list[idx];
    return { category, clues: category.clues.slice() };
  }

  /* =========================================================
     Look & feel
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64">' +
    '<rect x="12" y="10" width="34" height="11" rx="4" fill="#fff" opacity=".55"/>' +
    '<rect x="12" y="24" width="34" height="11" rx="4" fill="#fff" opacity=".75"/>' +
    '<rect x="12" y="38" width="34" height="11" rx="4" fill="#fff"/>' +
    '<rect x="17" y="42.5" width="16" height="2.6" rx="1.3" fill="#c2410c" opacity=".7"/>' +
    '<rect x="17" y="28.5" width="12" height="2.6" rx="1.3" fill="#c2410c" opacity=".45"/>' +
    '<circle cx="45" cy="44" r="9" fill="#c2410c" stroke="#fff" stroke-width="3.4"/>' +
    '<path d="M51.5 50.5 57 56" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/>' +
    '<path d="M42.4 42.2q0-3 2.8-3t2.8 2.6q0 1.6-2.2 2.6v1.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>' +
    '<circle cx="45.8" cy="48.6" r="1.2" fill="#fff"/></svg>';

  const CSS = `
.pz-kernwoord{--kw:var(--g,#c2410c);--kw-soft:color-mix(in srgb,var(--kw) 14%,var(--card));--kw-ink:color-mix(in srgb,var(--kw) 78%,var(--ink));
  position:relative;max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:14px;padding:4px 0 8px}
.pz-kernwoord .kw-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}
.pz-kernwoord .kw-head h2{margin:0;font:600 clamp(18px,2.6vw,22px)/1.2 Fredoka,Inter,system-ui,sans-serif;color:var(--ink)}
.pz-kernwoord .kw-head small{color:var(--muted);font-weight:600;font-size:13px}
.pz-kernwoord .kw-clues{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;counter-reset:kw}
.pz-kernwoord .kw-clue{position:relative;display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 14px 6px 8px;border-radius:14px;border:2px dashed var(--line);background:transparent;color:var(--muted);perspective:600px}
.pz-kernwoord .kw-clue .n{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--card2);color:var(--muted);font:700 15px/1 Inter,system-ui,sans-serif}
.pz-kernwoord .kw-clue .w{font:600 clamp(18px,3.4vw,24px)/1.15 Fredoka,Inter,system-ui,sans-serif;letter-spacing:.2px;overflow-wrap:anywhere}
.pz-kernwoord .kw-clue .w.q{opacity:.45;letter-spacing:4px}
.pz-kernwoord .kw-clue.on{border:2px solid color-mix(in srgb,var(--kw) 35%,var(--line));background:var(--kw-soft);color:var(--ink);box-shadow:0 2px 0 color-mix(in srgb,var(--kw) 22%,transparent)}
.pz-kernwoord .kw-clue.on .n{background:var(--kw);color:#fff}
.pz-kernwoord .kw-clue.cur{border-color:var(--kw);box-shadow:0 0 0 3px color-mix(in srgb,var(--kw) 22%,transparent)}
.pz-kernwoord .kw-clue.new{animation:kw-flip .5s ease-out}
.pz-kernwoord .kw-clue.won{animation:kw-hop .5s ease-out both}
.pz-kernwoord .kw-clue .tag{margin-left:auto;font-size:12px;font-weight:700;color:var(--kw-ink);opacity:.85;white-space:nowrap}
.pz-kernwoord .kw-hint{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:var(--card2);font-size:14px;font-weight:600;color:var(--muted)}
.pz-kernwoord .kw-hint[hidden]{display:none}
.pz-kernwoord .kw-hint .ls{display:flex;gap:4px;flex-wrap:wrap}
.pz-kernwoord .kw-hint .ls i{display:grid;place-items:center;width:24px;height:28px;border-radius:6px;background:var(--card);border:1px solid var(--line);font:700 15px/1 Fredoka,Inter,sans-serif;font-style:normal;text-transform:uppercase;color:var(--ink)}
.pz-kernwoord .kw-hint .ls b.sp{width:10px}
.pz-kernwoord .kw-hint .ls i.k{background:var(--kw);border-color:var(--kw);color:#fff}
.pz-kernwoord .kw-form{display:flex;gap:8px;flex-wrap:wrap}
.pz-kernwoord .kw-form[hidden]{display:none}
.pz-kernwoord .kw-in{flex:1 1 220px;min-width:0;min-height:50px;padding:0 14px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:600 17px/1.2 Inter,system-ui,sans-serif;outline:none;transition:border-color .15s,box-shadow .15s}
.pz-kernwoord .kw-in:focus{border-color:var(--kw);box-shadow:0 0 0 3px color-mix(in srgb,var(--kw) 22%,transparent)}
.pz-kernwoord .kw-in::placeholder{color:var(--muted);font-weight:500}
.pz-kernwoord .kw-form.shake .kw-in{animation:kw-shake .4s}
.pz-kernwoord .kw-btns{display:flex;gap:8px;flex:0 0 auto}
.pz-kernwoord .kw-b{min-height:50px;padding:0 18px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:700 15px/1 Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
.pz-kernwoord .kw-b:hover{background:var(--card2)}
.pz-kernwoord .kw-b.go{background:var(--kw);border-color:var(--kw);color:#fff}
.pz-kernwoord .kw-b.go:hover{filter:brightness(1.07)}
.pz-kernwoord .kw-b:focus-visible{outline:3px solid color-mix(in srgb,var(--kw) 45%,transparent);outline-offset:2px}
.pz-kernwoord .kw-tries{display:flex;flex-wrap:wrap;gap:6px;min-height:0}
.pz-kernwoord .kw-tries:empty{display:none}
.pz-kernwoord .kw-try{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:13px;font-weight:600;background:color-mix(in srgb,var(--bad) 12%,var(--card));color:var(--ink);border:1px solid color-mix(in srgb,var(--bad) 35%,var(--line))}
.pz-kernwoord .kw-try s{text-decoration-color:var(--bad);text-decoration-thickness:2px}
.pz-kernwoord .kw-try.p{background:var(--card2);border-color:var(--line);color:var(--muted)}
.pz-kernwoord .kw-try.ok{background:color-mix(in srgb,var(--good) 16%,var(--card));border-color:color-mix(in srgb,var(--good) 45%,var(--line))}
.pz-kernwoord .kw-try b{font-size:11px;color:var(--muted)}
.pz-kernwoord .kw-dots{display:flex;gap:6px;align-items:center}
.pz-kernwoord .kw-dots i{width:12px;height:12px;border-radius:4px;background:var(--card2);border:1px solid var(--line)}
.pz-kernwoord .kw-dots i.x{background:var(--bad);border-color:var(--bad)}
.pz-kernwoord .kw-dots i.p{background:var(--muted);border-color:var(--muted);opacity:.6}
.pz-kernwoord .kw-dots i.ok{background:var(--good);border-color:var(--good)}
.pz-kernwoord .kw-end{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:16px 14px;border-radius:16px;background:var(--kw-soft);border:2px solid color-mix(in srgb,var(--kw) 35%,var(--line));animation:kw-in .35s ease-out}
.pz-kernwoord .kw-end[hidden]{display:none}
.pz-kernwoord .kw-end small{color:var(--muted);font-weight:700;font-size:12px;letter-spacing:.6px;text-transform:uppercase}
.pz-kernwoord .kw-end .a{font:600 clamp(22px,4vw,30px)/1.15 Fredoka,Inter,system-ui,sans-serif;color:var(--kw-ink)}
.pz-kernwoord .kw-end .note{font-size:14px;color:var(--ink);opacity:.85;font-weight:600}
.pz-kernwoord .kw-end .res{font-weight:700;font-size:15px;color:var(--ink)}
.pz-kernwoord .kw-end.lost{background:var(--card2);border-color:var(--line)}
.pz-kernwoord .kw-msg{position:absolute;left:0;right:0;top:-8px;z-index:3;display:flex;justify-content:center;pointer-events:none}
.pz-kernwoord .kw-msg span{background:var(--ink);color:var(--card);font-weight:600;font-size:14px;padding:8px 14px;border-radius:12px;box-shadow:0 8px 24px -8px rgba(0,0,0,.35);animation:kw-in .18s ease-out;max-width:92%;text-align:center}
.pz-kernwoord .kw-msg span.good{background:var(--good);color:#fff}
.pz-kernwoord .kw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes kw-flip{0%{transform:rotateX(80deg);opacity:.2}60%{transform:rotateX(-8deg);opacity:1}100%{transform:none}}
@keyframes kw-hop{0%,100%{transform:none}45%{transform:translateY(-6px) scale(1.02)}}
@keyframes kw-shake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-7px)}40%,60%{transform:translateX(7px)}}
@keyframes kw-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
@media(max-width:420px){.pz-kernwoord .kw-btns{flex:1 1 100%}.pz-kernwoord .kw-b{flex:1}.pz-kernwoord .kw-clue{min-height:46px}}
@media(prefers-reduced-motion:reduce){.pz-kernwoord *{animation:none!important}}
`;
  function injectCss() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* =========================================================
     Mount
     ========================================================= */
  /** Clue as shown: sentence case ("IJssel", "Oslo"), abbreviations like "o.a." untouched. */
  const cap = (w) => (/\./.test(w) && !/[A-Z]/.test(w) ? w : /^ij/.test(w) ? 'IJ' + w.slice(2) : w.charAt(0).toUpperCase() + w.slice(1));

  function mount(el, ctx) {
    injectCss();
    const { category } = generate(ctx.seed, ctx.difficulty);
    const reduced = P.reducedMotion();
    const esc = P.esc;
    const saved = ctx.saved && typeof ctx.saved === 'object' ? ctx.saved : {};
    // guesses: [text, code] with code 'x' = fout, 'p' = overgeslagen, 'ok' = goed
    let guesses = Array.isArray(saved.g)
      ? saved.g.filter((g) => Array.isArray(g) && typeof g[0] === 'string' && ['x', 'p', 'ok'].includes(g[1])).slice(0, CLUES).map((g) => [g[0].slice(0, 60), g[1]])
      : [];
    let hintUsed = !!saved.h;
    let finished = false;
    let fresh = -1; // index of the clue that was just revealed (animates)
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-kernwoord';
    root.innerHTML =
      '<div class="kw-msg" aria-live="polite"></div>' +
      '<div class="kw-head"><h2>Wat hebben deze woorden gemeen?</h2><div class="kw-dots" aria-hidden="true"></div></div>' +
      '<ol class="kw-clues" aria-label="Hints"></ol>' +
      '<div class="kw-hint" hidden></div>' +
      '<form class="kw-form" autocomplete="off"><input class="kw-in" type="text" maxlength="40" enterkeyhint="send" spellcheck="false" autocapitalize="off" aria-label="Jouw antwoord" placeholder="Wat is het verband?">' +
      '<div class="kw-btns"><button type="submit" class="kw-b go">Raad</button><button type="button" class="kw-b kw-pass">Sla over</button></div></form>' +
      '<div class="kw-tries" aria-label="Je pogingen"></div>' +
      '<div class="kw-end" hidden></div>' +
      '<div class="kw-sr" aria-live="polite"></div>';
    el.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const msgEl = $('.kw-msg'), cluesEl = $('.kw-clues'), hintEl = $('.kw-hint'), form = $('.kw-form'), input = $('.kw-in');
    const triesEl = $('.kw-tries'), endEl = $('.kw-end'), srEl = $('.kw-sr'), dotsEl = $('.kw-dots');

    const keyLen = () => category.key.replace(/[^a-z0-9]/gi, '').length;
    const won = () => guesses.length > 0 && guesses[guesses.length - 1][1] === 'ok';
    const over = () => won() || guesses.length >= CLUES;
    const shown = () => (over() ? CLUES : Math.min(CLUES, guesses.length + 1));
    const save = () => ctx.save({ g: guesses, h: hintUsed ? 1 : 0 });

    let msgT = null;
    function say(text, kind = '', ms = 2200) {
      if (msgT) { clearTimeout(msgT); timers.delete(msgT); }
      msgEl.innerHTML = text ? '<span class="' + kind + '">' + esc(text) + '</span>' : '';
      if (text && ms) msgT = later(() => { msgEl.innerHTML = ''; }, ms);
    }

    function paint() {
      const n = shown();
      const playing = !over() && !finished;
      cluesEl.innerHTML = category.clues.map((w, i) => {
        const on = i < n;
        const cls = 'kw-clue' + (on ? ' on' : '') + (playing && i === n - 1 ? ' cur' : '') + (i === fresh && !reduced ? ' new' : '');
        const tag = on && i < guesses.length && guesses[i][1] === 'ok' ? '<span class="tag">\u2713 geraden</span>' : '';
        return '<li class="' + cls + '"><span class="n">' + (i + 1) + '</span>' +
          (on ? '<span class="w">' + esc(cap(w)) + '</span>' : '<span class="w q" aria-label="nog verborgen">???</span>') + tag + '</li>';
      }).join('');
      fresh = -1;
      dotsEl.innerHTML = Array.from({ length: CLUES }, (_, i) => '<i class="' + (guesses[i] ? guesses[i][1] : '') + '"></i>').join('');
      triesEl.innerHTML = guesses.map(([t, c]) =>
        c === 'p' ? '<span class="kw-try p">overgeslagen</span>'
          : c === 'ok' ? '<span class="kw-try ok">\u2713 ' + esc(t) + '</span>'
            : '<span class="kw-try"><s>' + esc(t) + '</s></span>').join('');
      if (hintUsed && !over()) {
        const k = category.key, len = keyLen();
        hintEl.hidden = false;
        hintEl.innerHTML = '<span>Kernwoord:</span><span class="ls" aria-label="begint met ' + esc(k[0].toUpperCase()) + ', ' + len + ' letters">' +
          [...k].map((ch, i) => (ch === ' ' ? '<b class="sp"></b>' : '<i class="' + (i === 0 ? 'k' : '') + '">' + (i === 0 ? esc(ch) : '') + '</i>')).join('') + '</span><span>' + len + ' letters</span>';
      } else hintEl.hidden = true;
      form.hidden = !playing;
      const pass = $('.kw-pass');
      if (pass) pass.textContent = guesses.length === CLUES - 1 ? 'Opgeven' : 'Sla over';
      if (over()) paintEnd();
      else endEl.hidden = true;
    }

    function paintEnd() {
      const w = won();
      endEl.hidden = false;
      endEl.classList.toggle('lost', !w);
      endEl.innerHTML = '<small>Het verband</small><div class="a">' + esc(category.answer) + '</div>' +
        (category.note ? '<div class="note">' + esc(category.note) + '</div>' : '') +
        '<div class="res">' + (w ? 'Geraden bij hint ' + guesses.length + ' van ' + CLUES + '!' : 'Helaas, niet geraden. ' + (ctx.mode === 'daily' ? 'Morgen een nieuwe kans!' : 'Volgende keer beter!')) + '</div>';
    }

    function shareText() {
      const sq = guesses.map((g) => (g[1] === 'ok' ? '\uD83D\uDFE9' : g[1] === 'p' ? '\u2B1C' : '\uD83D\uDFE5')).join('');
      return won() ? 'Kernwoord: geraden bij hint ' + guesses.length + '/' + CLUES + ' ' + sq : 'Kernwoord: niet geraden ' + sq;
    }

    function finishNow(animate) {
      if (finished) return;
      finished = true;
      paint();
      const w = won();
      if (w) {
        say(['Briljant, al bij de eerste hint!', 'Wauw, knap gezien!', 'Sterk gedaan!', 'Mooi zo!', 'Op het nippertje!'][guesses.length - 1] || 'Goed!', 'good', 2600);
        if (animate && !reduced) {
          cluesEl.querySelectorAll('.kw-clue').forEach((c, i) => { c.style.animationDelay = i * 80 + 'ms'; c.classList.add('won'); });
        }
      }
      srEl.textContent = (w ? 'Goed! ' : 'Niet geraden. ') + 'Het verband was: ' + category.answer;
      if (!ctx.done) ctx.finish(w ? { share: shareText() } : { failed: true, share: shareText() });
    }

    function shake() {
      if (reduced) return;
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
      later(() => form.classList.remove('shake'), 450);
    }

    function commit(entry) {
      guesses.push(entry);
      save();
      if (over()) { finishNow(true); return; }
      fresh = guesses.length; // the next clue appears
      paint();
      srEl.textContent = 'Nieuwe hint ' + (guesses.length + 1) + ': ' + category.clues[guesses.length];
    }

    function submit() {
      if (finished || over()) return;
      const text = input.value.trim().replace(/\s+/g, ' ');
      if (!text) { say('Typ eerst een antwoord'); shake(); input.focus(); return; }
      const key = words(text).join(' ');
      if (!key) { say('Gebruik letters of cijfers'); shake(); return; }
      if (guesses.some((g) => g[1] === 'x' && words(g[0]).join(' ') === key)) { say('Dat heb je al geprobeerd'); shake(); return; }
      input.value = '';
      if (match(text, category)) { commit([text, 'ok']); return; }
      const last = guesses.length === CLUES - 1;
      say(last ? 'Helaas, dat was je laatste poging' : 'Nee, dat is het niet. Hier is een nieuwe hint!', '', 2000);
      shake();
      commit([text, 'x']);
      if (!over()) input.focus({ preventScroll: true });
    }
    function pass() {
      if (finished || over()) return;
      input.value = '';
      commit(['', 'p']);
      if (!over()) input.focus({ preventScroll: true });
    }

    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    $('.kw-pass').addEventListener('click', pass);

    /* ---------- restore ---------- */
    paint();
    if (over()) {
      if (ctx.done) finished = true;
      else finishNow(false);
    }
    // Put the cursor in the answer field at the start and whenever the hub's dialog closes
    // (unless the player is busy elsewhere, e.g. on a button or another input).
    let wasModal = true;
    const focusTick = setInterval(() => {
      const modal = !!(P.isModalOpen && P.isModalOpen());
      if (!modal && wasModal && root.isConnected && !finished && !over()) {
        const a = document.activeElement;
        if (!a || a === document.body || a.id === 'bHow' || a.id === 'howOk') { try { input.focus({ preventScroll: true }); } catch {} }
      }
      wasModal = modal;
    }, 120);

    return {
      hint() {
        if (finished || over() || hintUsed) return false;
        hintUsed = true;
        save();
        paint();
        srEl.textContent = 'Het kernwoord begint met een ' + category.key[0].toUpperCase() + ' en telt ' + keyLen() + ' letters.';
        return true;
      },
      destroy() {
        clearInterval(focusTick);
        timers.forEach((t) => clearTimeout(t));
        timers.clear();
      },
    };
  }

  Pauze.register({
    id: ID,
    name: 'Kernwoord',
    kind: 'daily',
    tagline: 'Vijf woorden, \u00e9\u00e9n verband. Hoe snel zie jij het?',
    color: '#c2410c',
    icon: ICON,
    par: [40, 60, 90],
    howTo:
      '<p>Vijf woorden hebben iets gemeen. Raad <b>het verband</b>, bijvoorbeeld \u201Cdingen met een sleutel\u201D of \u201Cmet \u2018zee\u2019 ervoor\u201D.</p><ul>' +
      '<li>Je begint met \u00e9\u00e9n woord. Elk volgend woord maakt het verband duidelijker.</li>' +
      '<li>Fout geraden of <b>Sla over</b>? Dan komt het volgende woord erbij. Je hebt <b>vijf pogingen</b>.</li>' +
      '<li>Je hoeft het niet letterlijk goed te hebben: het kernwoord (zoals \u201Csleutel\u201D) is genoeg. Een klein typfoutje mag.</li>' +
      '<li>De <b>Hint</b>-knop toont de eerste letter en de lengte van het kernwoord (kost punten).</li></ul>' +
      '<p>Typ je antwoord en druk op <b>Enter</b> of tik op <b>Raad</b>. Na afloop kun je je kleurenrij delen, zonder het antwoord te verklappen.</p>',
    mount,
    generate,
    match,
    solve: (pz) => (pz && pz.category ? pz.category.answer : null),
    _data: { tiers: TIERS, all: ALL, words, stem },
  });
})();
