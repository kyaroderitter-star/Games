/* Pauze — Woordjacht: raad het woord van vijf letters in zes pogingen. */
(() => {
  const P = window.Pauze;
  const ID = 'woord';
  const LEN = 5, TRIES = 6, MAX_HINTS = 2;

  /* =========================================================
     Word lists (lowercase a-z, five letters; "ij" = two letters).
     ANSWERS is ordered from most to least common.
     ========================================================= */
  const ANSWERS = ('nooit alles terug nodig komen weten leven tegen maken laten vader vrouw zeker spijt beter klaar geven graag onder staan nemen samen thuis eigen halen vraag horen bijna vroeg hoofd broer kamer later boven groot bezig avond reden agent leren lopen nacht klein buurt dicht mogen langs prima begin geval woord geluk kwijt nieuw recht kwaad schip licht juist kopen grond einde kerel trots lucht enkel leger gezin feest wonen sterk aarde maand lezen meter zeven hemel droom slaan zwaar naast prijs keuze geest lijst delen onzin macht kapot raken slaap tafel ruzie groep hotel kaart derde extra stuur regel teken bevel brief paard brand adres angst helft negen wagen broek vrede trein steek boord beurt spoor duren enorm links basis stoel tante vlees haast beeld vaker ouder zwart video krant keren hopen actie motor lunch bezit steun gedoe tonen radio grens trouw zomer magie klant kleur straf beest steen jagen drank taart flink bende draai lenen kluis koken kunst vloer roken raden vrees komst start troep pauze zicht borst amper vorig alarm woede smaak virus storm blind poort vogel haten markt kerst busje ronde pizza gunst brood jeugd blauw shirt jacht wijze optie koers dwars opzij diner winst regen alibi media brein zonde groen engel eisen super hekel genie stijl coach haven route slang zijde stand fiets dwaas wegen voort zacht chaos vlieg tekst zusje nicht lever sport flauw besef bruid kopie bodem zegen titel datum kopje serie heten toren humor pakje dorst gemak robot wreed jarig strak varen apart kruis sloot draak afval kroon raket snoep proef troon bezet vloot inzet jasje plant huren draad stoer uniek falen piano offer allee bloem kwart hitte drama motel baard graaf ritje koper plaat massa zweet schok fruit prooi metro firma oppas hobby krijt clown lente kleed match hecht hamer leeuw staal plots heden kudde blank daten deken visie naald steeg dosis bruin natie liter maart kroeg jager amber nader zesde ploeg bizar bingo appel gezag sfeer reeks album front exact boete laden radar chips potje wodka kabel boter stank nabij blaas tempo bocht delta regio marge spook toast beker knoop menen puppy dutje rijst breuk vaart dieet inval spuit hapje blond emmer stoot worst racen plaag ijsje grijs woest stoep opera alert barst villa ritme score preek meten vuist kater hoera etage bonus stout stier griep sjaal kassa lobby getal thema mythe omver genot breed oogst deels groei dwerg ijzer order uiten noord stijf koets tocht pruik mager vegen dalen steel stoom toost rente kraan focus haard godin salon oprit plein zwijn donor boren imago alias stunt riool pasta halte beton lepel fluit hoorn korps deugd dagje airco serum balen zadel label steak party viool graad drang poker pinda sloop knaap arena eitje motto groet motie kapel cover stage toets wazig anker baken wenen fonds zegel luier elite kloof fusie flirt donut zweep laser schep balie kusje smoes pasje spoed tombe afwas sushi zetel kring loper laars linie ketel cobra topje claim graal tabak graan karma dwang paars waken gebit hevig zonet zucht timer garde stomp maker visum tasje fraai bezem flits vacht kraag haaks typen ophef spier gilde friet volop baden peper nagel lozen verte vorst snack molen toorn oever omweg zalig hoest wagon loods keten laken glimp panda erven rebel omega strip dreun slijm puree plank tango sauna omzet farao gazon patat traan kramp doven rapen gekte gevat zwaai beven troef slank zwerm reuze essay gebak lolly staak gloed roest stipt asbak zebra depot aaien grill sonar atlas audio koord benul kruit parel frame glans nevel kubus dopen beleg zenuw ijdel lotus kader spons kraai turbo komma legen horde idool eland azijn katje navel piste zwaan gamma polis kraak sloep trend havik kruid rugby bazin teder groef lezer onwel kever cocon totem bekaf cello dweil mixen klauw decor klerk mango curry kiosk forum salsa kwast kraam puber poema tsaar hagel barak snaar spray derby tarwe faxen abdij beige modus snuit icoon print afrit atoom globe huwen kolom forel bever minus drift lotto weide klank genre cider bloes kreet salto pupil loket eiwit druif snede gelei vezel wafel meute tosti schil roven kreek garen kebab kwaal kweek input gapen cavia orgel latex bosje saldo vroom gewei lenig getij foyer regie grind matig folie giraf rally holte aroma brons veraf veter pruim tabel roker intro heide gevel fauna index hoeve hulst larve ovaal fjord proza revue slurf teelt vinyl tenor krans vlies magma netto stift bruto sober prent stoet gerst gewas banjo dogma hymne akker curve cacao otter zenit spaak ivoor kegel snoek braam adder spaan tegel egaal pluim samba fabel kraal lelie merel spade twijg kwark kwiek koala bizon tapir hinde linde ceder ijzel olijf dadel ijzig grauw weven loven anijs bries klomp vlaai anjer snoer baret credo dille effen erker ficus filet fobie frase gazel geeuw gemis gilet gleuf graat haiku hulde humus imker innig jubel kajak karaf kavel kieuw kilte kluif kokos krent kreuk krimp kunde lasso linze luwte manie meeuw mixer mokka netel nylon kaars oksel opaal palet parka pekel pesto pioen pixel plooi plons polka praal pronk rafel ratel rebus retro rogge rumba salie sesam sfinx sinas schol schub slede sleuf snert spalk spies sprei stoof tobbe torso trede tucht tweed vlaag vlerk vlier wasem weids welig wrang zwoel zwier zedig blaar beits bivak').split(' ');
  const ALLOWED = ('aagje aaide aanga aapje aapte aards aardt aasde aasje aatje abaci abaja abces abdis abeel abele abten abuis acces acres acryl actes actio actje actor actum acute acuut addax adelt ademt adept aders adert adieu adios adobe adult aequo afbad afbak afbek afbel afbet afbid afbik afbod afbol afdak afdam afdek afdoe afdok afdop afduw afeet affix afgaf afgod afhak afhap afhel afhol afijn afkam afkan afkap afkat afkit afkom afkon aflag aflak aflap aflas afleg aflek aflig aflik aflos afmat afmik afnam afoog afpak afpas afpen afpik afrem afren afrij afris afrol afros afrot afrui afruk afsla afsol afsop afsta aftak aftap aftar aftel aften aftik aftip aftje aftob afton aftop aftyp afvel afvis afvul afwen afwis afwon afzag afzak afzat afzeg afzei afzet afzie afzit agaat agame agape agave ageer agens agger agiel agile agnio agoge agoog agora ahorn aioli ajour ajuin ajuus akant akela akers aksen akten aktes alaaf alaam alant alben aldra aldus aleer algen algje alien alken alkyn allel allen aller almee almen alpen alras alree alsem alsnu alsof alten alter aluin alver amahs amant amica amice amici amict amide amigo amine amish amorf ampel ampul amsoi amuse ander angel anima anime animo anion annex anode anten aorta apaan apend apert apneu appen appje appte apsis arden arend argon argot argus aride arken arkje armee armen armoe armer armst aroom array arren artes asbus asemt asgat asiel asjes askar asman aspic aspot assem assen asset asten aster astma aston asurn atjar atria atten audit avers aviso awara award awari axels azend azuki azuur baadt baalt baant baars baart baast baboe babok bacil backt bacon bader badge badje bagel baggy bagno bahai bajes baker bakje bakra bakte balba balde balkt balsa balts bamba bamis banco bande bands bandy banen banga bange bangs bankt bapao baren barge barok baron barre barse basen bases baset basht basso basta baste batch baten batig batik batje baton batte bauwt bavet bazel bazen bazig beaam beaat bebop bebos bedam bedde bedek bedel beden bedes bedil bedje bedot beeft beemd beent beert befje befte begaf begon behuw beide beidt beien beier bejag bekak bekap beken bekje bekom bekte belag belas belde belet belik belle beman bemat bemin benam benen benig bente bents benut beoog bepak bepek bepte berde beren berge bergt beril berin berst besje besla besom besta beste betel beten bette beugt beukt beult beunt beurs bevak beval bevat bevek bevis bevit bewal bewas bezag bezak bezat bezel bezie bezin bezon bidet bidon biebs biedt biels biest biets bigde bigot bijas bijen bijou biken bikte bilan bilde bilge bindt binst biopt bisam biste biten bitje bitse bitst blaag blaak blaam blaat blaft blanc bleef bleek blees blein bleke blekt bleue blief bliek bliep blies blije blijf blijk blikt blini blink blits blitz blobs bloed bloei blogs blogt blokt blonk bloos bloot blote blows blowt blues bluft blunt blust bluts bobde boden bodes boede boeit boekt boent boers boert bofte bogen bogey bogie boire bokje bokst bokte bolde bolle bolst bolus bomde bomen bomer bomig bomma bompa bonen bongo bongs bonje bonkt bonne bonst bonte bonze boogt boomt boort boost boots borat borax borgt boson boste bosui botaf botel boten botje botst botte boude boute bouwt bowls bowlt boxen boxer boxje bozen bozer bozig braad braaf braai braak brabo bralt brasa brast brave bravo brede breek breel breid breit brems breng breve briek brijn brilt brink brits brode brodt broed broei broem broes broge brokt bromt bronk broom broos brost brouw broze bruis bruls brult brute bruut bucht buddy bufen bugel buggy bugje buide buien buigt buiig buist bukte bulkt bulls bully bunny buren buret burin burlt busbo buste buten butst buxus bytes caban cache caddy cadet cadre cajon cajun cakes camee camel cameo camjo campo camps campy candy canna canon canto capes capex capje caput caret carga cargo carne carte casco cases casht casts casus cauda causa cedel celeb celen cella cents chant chape chats check chefs chemo chick chics chijl chili chill chimp chino chipt choco choke chole chook choro chose chute cijns cinch circa cirri citer civet clans clash clave click clips clous clubs cocci codec codes codex codon cokes colli collo colon colts combi combo comic comme conga conti conto conus coole cools corgi corps corsa corso cotta couch coupe coups coupt cours coxen crack crank crash crawl crews croon cropt cross crost crypt culpa cults cumul cunet cupje curia curie cuvee cyaan cyber cycli cyste daags daagt daalt daast dabde dacht daden dader dagen dager dagge daken dakje dalai dalem daler damar damde dames dampt dandy danig dankt danse dansi danst darde darts dasje dater dates datet datje dauwt daver davit dawet dazen deals dealt debat debet debug decaf decks deden deelt deern deert degel degen deins deint dekje dekte deler delft delgt demon dempt denim denke denkt dente depri depte deren derft derny desem desks detox deuce deugt deukt deunt dezen dezer dezes dicta dieft diens dient diepe dieps diept diets digde dijde dijen dijkt dikke dikst dikte dimde dinar dingo dingt dinky diode dipje dipte disco discs disks diste ditje divan dixit dizzy djaks djakt djati djinn dobbe doble dobro docht doden doder doekt doelt doemt doend doffe dofst dofte dogen doges dogla doken dokje dokte dolce dolde dolen doler dolik dolle dolly dolma dolst dombo domig domme dompt domst domus doods doodt dooft dooie dooit doolt doopt doorn doper dopes dopje dopte dorde doren dorps dorre doses doste dotje douch doula douwt dover dovig downs doyen dozen draaf draag draal drain dramt drast draws dreef dregt dreig drein drens drieg dries drijf drilt dring drink drive droef droeg droes droge dromt drone drong dronk droog droop droos drops dropt drost drugs druil druip druis drukt drums drumt drupt druus duaal duale dubde dubio ducht ducks duels duffe dufst duidt duikt duimt duist duldt dulia dummy dumps dumpt dunde dunks dunkt dunne dunst dunte dupes duplo durft durum dushi dutte duurs duurt duvel duwde duwen duwer dwaal dwaze dweep dwing dwong dyade dynes dyogo ebben ebden ecart echec echel echie echte echts ecrue edele edels edict edoch educt eedje eenre eerde eerst egale egard egden egels eggen eggig eiber eicel eider eiige eiken eiker eikje eindt einze eiser eiste eivol elfde elfen elfje elger eloge elpee elpen elven elzen email emelt emirs emmes emoes emoji enden endje enfin enger engst engte enige enken ennui enten enter entje entre entte enzym eonen epiek epoxy eraan erbij erend erfde erfje erger ergon ergst erica erken ermee ernst error ertoe eruit ervan esjes espen essen ester etend eters ether ethos ethyl ethyn etnie etsen etser etsje etste etude etuis euvel euzie event evers exces exoot expat ezels ezelt faalt facet facie facit facta facto faden fagen fagot faken faket fakir falie farad farce farde fasen fases fatum faxje faxte fazen feces fecit feeks feilt feite felle felst femel femme fenol ferme ferry fezel fiber fiche fichu fielt fiere fijne fijns fikse fikst files films filmt fiool fitis fitst fitte fixen fixer fixte fixus flair flank flans flapt flard flash flati flats fleem fleer flens flest flets fleur flexi flier flikt flint flipt floep floer floot flopt flora floss flost flowt fluim fluks fluor flyer fnuik foert fokje fokte folio folky folly fondu fonts foons fopte foren forma forse forst forte forti forto fossa foton foute fouts foxen franc frank frats freak frees freon frets fries frigo frijn frist frons frust fugue fuift fumet fundi fungi funkt funky furie fusee futen futon fylum fysio gaafs gaand gaans gaapt gaard gaart gabbe gaden gaffe gagel gages gaine gajes gakte galde galei galen galmt galon galop gamay gamba gamel gamen games gamet ganse gaper gapte garft garoe garst garve gasla gaste gaten gatje gauss gaven gaver gazen gazet geard gebal gebat gebbe gebed gebel gebep gebet gebod gebot gedag gedek gedij gedol gedut geduw geeft geels geelt geers gefit gegak gegil gehad gehak gehik gehol gehop gehos gehot gehum geide gejat gejij gejou gejut gekap gekat gekef gekir gekit gekke gekko gekst gekus gelag gelal gelat gelde geldt gelee gelek gelen geler gelet gelid gelig gelik gelui geluw gemat gemet gemma gemok gemor gemot genas genat genen gener genet genst genua genus genut geode geoha geout gepak gepas gepen gepit gepot gepuf geput geram gerat gered gerei gerel gerem geren gerij gerit gerol gerot geruk gesar gesco gesel gesis gesol gespt gesse gesso geste getik getob getok getto getut geuit geurt geuze gever gevet gevit gevut gewag gewed gewen gewet gewin gewis gewit gewon gezap gezel gezet gezon gibus gidst giert gifje gigue gijle gijpt ginds ginst gipst gipsy gispt gisse giste glads gladt gleed gleis glijd glimt glipt gloei glooi gloop gloor gluip gluur gneis gnoes gnoom gnuif godan goden godje goede goeds goeie gogen gogme gojse gokje gokte golem golft gomde gomma gongs gonje gonst gooit goors gordt gorig goten goths gouwe graai graas graft grage grapt grata grave greep grein grief griek griel grien gries griet grift grijn grijp grilt grime grimt grint griot grise grist grofs grogs grolt gromt groos grote grove gruis grunt gruwt guano guave gulle gulpt gulst gumde gummi gunde gupje guppy guste gutst gymde gyros haagt haait haakt haalt haars haart hacks hackt hadji hagen hager haken haker hakje hakte halal haler hallo halls halma halon halst halve hamam hamei hamel hamen handt handy hanen hangt hanig hapax haper hapte haram harde hards hardt harem haren harig harkt harpt harre harst harte hater haute haver hazen healt heeft heelt heers heest heets heffe hegge hegje heien heier heiig heisa heken hekje hekst helde helen heler helix helle helpe helpt helse helst hemen henen henna heren herig herik herop heros hertz hesen heser hesje heter hetze heugt heult heuse heust hevea hevel heven hiaat hield hielp hielt hiero hieuw hihat hijgt hijst hiken hikje hikte hinkt hints hippe hippo hipst hipte hitje hitst hocus hoede hoedt hoeft hoeks hoekt hoela hoezo hofje hogen hoger hokje hokte holde holen holes holle holst honds honen honig honkt hoody hoofs hoogs hoogt hooit hoont hoopt hoort hoost hopje hopla hoppa hoppe hopsa hopte horig horst hosta hoste hotst hotte houdt houwt hoven hozen hubje huift huilt huist huize hukte humde hunne hupje hupse hupst hupte hurkt husky hutje hutst huurt huwde hydra hyena hyfen hypen hyper hypes hypet hysop hyven iaden icing idiot iebel ieder ieler ielig iepen iftar ijken ijker ijkte ijlde ijlen ijler ijlst ijsco ijsde ijver ijzen ikken image imams immer immes inbed inbel inbox indam indek inden indik indom indut induw ineen inent inert infra ingaf ingot inhad inhak inham inheb inhei inhou inkak inkom inkop inlas inlay inleg inlog inlos inmat innam innen inpak inpas inpek inpik inren inrij inrit inrol inruk insla insop insta insuf intik intyp invet invul inwin inwit inwon inzag inzak inzat inzie inzit ionen ippon ismen ismes issue items jaagt jaapt jabot jacks jaden jajem jakje jalap jalon jambe jamde jankt japen japon jaren jaste jatte javel jawel jawls jazzy jeans jeeps jeint jelui jemig jende jetje jeton jeukt jeune jicht jijde jijen jingo jiven jobde jobje jocks jodel joden jodin joego joelt joept joert jofel jogde joint joken joker jokte jolde jolen jolig jonde jonen jonge jongs jongt joods jookt joolt jopen joude jouen joule jours jouwe jouwt jubee judas judex juich jukte jumbo jumpt junks junta juten jutte kaait kaakt kaamt kaant kaapt kaard kaast kaats kabas kadee kaden kades kadet kaffa kafje kagen kagie kakel kaken kaker kakje kakte kalde kalen kaler kalft kalig kalis kalkt kalle kalme kalot kamde kamen kamig kampt kanen kanis kanji kanon kante kapen kaper kapje kapok kappa kapte karde karet karig karnt karos karot karst karte karts kasba kasje kaste katte kauri kauwt kawai kawas kazak kazen kazer kazoo kebon keelt keept keert keest kefir kefte kegge kegje keien keilt keken keker kekke kelen kelim kemel kenau kende kendo kepel kepen keper kepie kerft kerke kerks kerkt kermt ketje keton ketst keude keuen keure keurs keurt kevel keven kevie keyen kezen kickt kidde kiekt kielt kiemt kiene kient kiept kiert kiese kiest kijft kijkt kikje kikte kilde kille kilst kilts kimde kimme kinds kinky kipje kipte kirde kiste kiten kitje kitst kitte klaaf klaag klaas kladt klakt klamp klapt klare klats kleef kleit klemt klept klets kleum kleun klief kliek klier kliko klikt klimt kling klink klist kloef kloek kloet klokt klonk klont klooi kloon klopt klost klots klove kluft kluit kluns klust kluts kluun kluut knaag knaak knakt knalt knaps knapt knarp knars knauw kneed kneep knelt kneus kniel knier knies knijp knikt knipt knoei knoet knokt knook knopt knorf knort knots knust koans kobbe kocht kodde koekt koele koels koelt koene koert koest kogel kogen kogge koine koker koket kolde kolen kolft kolkt kolos komaf konen konik kooit kookt koopt koost kopal kopij kopra kopse kopte koran korde koren korft korre korst korte korts koste koten koter kotje kotst koude kouds kouwe kovel koven kozak kozen krabt krach krakt kramt krank krapa krast krats krauw kreeg krees kreng krept kreun kribt kriek kriel krijg krijn krijs krikt krill krimi krist kroel kroep kroes kroko krols krolt kromp kroms kromt krook kroop kroos kroot kropt kruch kruif kruik kruim kruin kruip krukt krult kubbe kubel kucht kuier kuift kuilt kuipt kuise kuist kukel kulas kulde kunne kuras kuren kurkt kuste kuurt kwaak kwade kwakt kwant kwats kweel kween kweet kwekt kwelm kwelt kwets kwijl kwijn kwint kwips kwist kyrie laadt laaft laaie laait laakt laats labda labje lacht lader lades laffe lafst lagen lager lakei lakje lakke lakse lakst lakte lalde lamel lamet lamme lammy lamst lande lands landt lanen lange langt lapel lapis lapje lapte laren large largo larie lasje laste latei latin latje latte latuw laude lauwe lavas laven lavet lazen leads lease leden leder ledig leeft leegs leegt leekt leemt leent leert leest legde leges legio leidt leien leken lekje lekke lekst lekte lelde lemen lemig lemma lende lener lengt lenst lento lenze leper lepte lesje leste lette leuke leuks leunt leurt leute leuze level liaan liane libel libre licet lidje liefs liegt lieve lijdt lijft lijkt lijmt lijnt lijpe lijve liken likes liket likje likte lilde liman limbo limes limit linea lingo linke linkt lipje lipte lires lispt litho lobje lockt locus loden loeft loeit loens loert lofts logde logee logen loges logge login logje logos logst loipe loken lokje lokte lokus lolde lomer lomig lompe lonen lonkt loodt looft loogt looit looms loont loops loopt loost lorde lorre lorum losse loste loten lotje lover lozer lubde luide luidt luien luikt luimt luist lukte lumen lumme lunet lunst lupus luren lurkt lusje lutje luwde luwen luwer luwst luxer luxes lycea lymfe lynch lysis maagd maait maakt maalt maant maast maats macha macho macro madam maden mades maffe mafje mafst mafte magen magot mails mailt majem major makam makel makke makst malde malen maler malie malle malse malst malus malve mamba mambo mamma manco mande manen maner manga manke mankt manna manou manse manta mapje marde maren marlt marot masse maten mater matje matse matst matte mauve mauwt maxim mazel mazen meden medio medoc meeat meeeg meega meein meeis meent meers meert meest meier mekka mekte melba melde meldt melen melig melis melkt meluw memel memen memes mende mengt menie menig mensa mepte merci meren merkt mesje meson metal metra metst meukt meurt mezen mezze mezzo miauw micro miept miert miese mijdt mijne mijns mijnt mikte mikwa mikwe milde mille mimen mimer mimes mimet minde minks minne minor minst mirre mirte misga misse miste mitra mitst mixed mixje mixte mocht model modem modes moede moeit moeke moert moest mofje mogol mogul moker mokje mokte molde molik molmt momde monde mondt moogt mooie moois moord mopje morde morel moren mores morse morst mosje moten motet motje motse motst motte moven movet mudde mudje mudra muffe mufst mufte mugje muien muikt muist mulch mulle mulst mungo muren murwe murwt musea musje musts muzak muzen myoop naait naakt naars nabob nacho nadar nadat naden nadir nadoe nafta nagaf naken nakie nakom nalas namat namen nanny naoog napje nappa narde nasla naste natel naten natje natst natte nauwe naven navul nawee nazag nazat nazeg nazei nazet nebbe nebje necro neder neemt negge negus neigt nekje nekte nemer nepen neppe nepte nerds nerdy neren nerts nesse neten netje netst nette neust neven nexus ngoni niche nidan niest niets nifty nigra nihil nijgt nijpt nikst nikte nimby ninja nipje nipte nisje nixen nobel noden nodus noemt noest nogal noirs nokje nokte nolle nomen nonen nonet nonna noodt noopt nopen nopje nopte noren noria norse norst noten notie novae novel novum nozem nufje nuken nulde nurks nurse nutst nutte oasen oases obees obers obese oblie obool octet oculi odeur odium oefen oehoe oemma oempa oenen oenig oeros ofwel ogend ogief ohade ohmse ojief okapi okers olies oliet olijk olmen omarm omber omdat omdoe omduw omgaf omhak omhul omina omkat omkom omleg omrij omrit omrol omsla omsta omval omvat omwal omwas omwip omzag omzeg omzei omzie omzit oneer onera ongel onkel onmin onnet onnut onpas onsen onsje ontga ontij onwil onwis onzen onzer onzes oogde oogje ooien ootje opaak opake opart opbak opbel opbod opdat opdek opdis opdoe opdof opduw opeen opeet opeis opens opent opfok opgaf ophad opheb ophou opium opjut opkam opkap opkom oplap oplas opleg oplet oplos opmat opnam opoes oppak opper oppik oppor oppot oprek oprij opril oprol oprot oprui opruk opsla opsom opsta optas optel optil opval opvat opvis opvul opwas opwek opwel opzag opzak opzat opzeg opzei opzet opzie opzit oraal orbit orden ordes oreer oribi ossen otium ouden oudje oudst ounce outen outte ouwel ouwen ovale ovens overs oxers oxide paait paalt paaps paart pacen pacet pacht packs paddo paddy paden padie padje paffe pafje pafte pager pages pairs pakte palen palmt palts pampa pandt panel panen panga pangi pangs panna panne panty papel papen paper papil papje pappa papte paren pareo pares paret paria parse parwa pasar pasja passe passt paste patch pater patio patst paukt pedis peelt peert peest pegel peies peilt peins pekte pelde pelen peluw pence pende penen penny pepte peren perkt perse perst peten peter petit petje petst petto peurt pezen pezig piais pieds piekt pielt piepa piept piert piest pijen pijne pijnt piket pikje pikol pikte pilav pilde pilot pimpt pinas pinde pingo pinkt pinot pions pipet pipse pipst piron pitch pitje pitst pitta pitte plagt plaid plakt plane plano plans plast plats plebs pleeg plees pleet pleit plekt plemp pleng plens plets pleur plint ploft plomp ploos ploot plugt pluis plukt plume plurk plust pluut pocht pocus podia poefs poeha poert poets pofte pogen poger poken pokje pokte polen polio polls polst pompt ponem ponen ponst poogt pooit pookt pools poolt poost popel popen popes popje poppy porde porem porie porti porto posen poses posse poste potas poten poter potig potte poule pover power pozen praai praam praat prakt prang prauw preeg prees prefs prest priel priem prijk prikt prime primo prins prion prior profs promo pront propt prose prots prove provo proxy pruil prune pruts psalm psych pucks pufje pufte puien puike puilt puimt puist pukje pulkt pulls pulst pumps punch punks punky pupje puren pusht puste putje putse putst putte putti putto putts puurs puurt pylon quads quant quark quasi qubit query queue quilt quizt quoot quota quote raadt raagt raait raakt raamt raapt raars raast rabat rabbi races racet radde rader radii radix radja radje radon radst rafts ragde ragen rager rages raids rails raita rakel raker rakia ramde ramee ramen rames ramin ramsj rance ranch randt range ranja ranke ranks rankt ranse ranst ranze rapje rappe rapst rapte rasje raspt rasse rasta raten ratio ratje ratst ratte raust rauwe rauws raven ravot rayon razen reaal realo rebbe recap reces recta recto recul redde reder redes redox reeds reeft reent reept reeuw regde reide reien reiki reikt reilt reine reins reist rekel reken rekje rekke rekte relax relde relen remde remix remme rende renet repel repen repro repte resem reset resto reten retor reuen reuma reven rezen rials riant ribbe ribde ribes ribje richt rider riekt riemt riffs rifje rigor rijde rijdt rijen rijer rijft rijgt rijke rijks rijmt rijns rijpe rijpt rikte rilde rille rilst ringt rinks rinse rinst rioja risee riste riten rites ritst ritte ritus rivet riyal robes rocks rockt rodel roden rodeo roder roede roeit roemt roept roers roert rogje rokje rokte rolde roman romen romer romig rondo ronds rondt ronin ronkt roods rooft rooie rooit rookt rooms roomt roost roots ropij ropte rosse roste rotan roten rotje rotor rotst rotte rouge rouwe rouwt rouxs rover rowan royal rozen rozet rozig ruche rugje ruide ruien ruift ruige ruigs ruikt ruilt ruime ruimt ruist ruite rukje rukte rulle rulst runde runen ruste ruwde ruwen ruwer ruwst ruwte saaie saais sabel sabra sacra safer safes sagen sajet salam saldi salet salmi salut salvo saoto sapje sappe sarde saste sater satyr saust saven savet saxen scala scalp scant scart scene schab schaf schal schap schar schat schee scheg schei schel schik schim schob schop schor schot schro schud schup schut schuw scifi scone scoop scoor scope scout scrip scrol scrub scrum scuba sealt secce secco sedan seder sedum seint seist sekse sekst sekte sepia sepot seraf sereh serge serre serve servo setje shaky shawl shish shock shogi shopt showt showy shoyu shunt sibbe sicav siena siert sifon sigma signa sikhs sikje silex simde sinds sinjo sinus sippe sipst sipte sirih sisal sissy siste sitar sjahs sjako sjans sjapt sjees sjeik sjerp sjilp sjirk sjirp sjoel sjokt sjort sjouw sjwas skaat skald skate skeet skiet skiff skimt skink skins skipt skunk slaaf slaag slaak slaat slaje slams slaps slapt slash sleed sleep sleet slemp slenk sleur slibt slice slick sliep slier sliet slijk slijp slijt slikt slims slink slipt slist sloef sloeg sloft slokt slome slomo slomp slonk slons sloof slooi slook sloom sloor slorp sluif sluik sluip sluis sluit slump slums slurp sluwe smaad smaal smack smakt smalt smart smash smeed smeek smeer smeet smele smelt smeue smeul smijt smoel smokt smolt smook smoor smots smout smukt smult smurf snaai snaak snakt snapt snars snauw sneed sneef sneep sneer snees snels snelt snerk snerp sneue snibt snift snijd snikt snobs snode snoef snoei snoes snoet snoge snokt snood snoof snoot snork snort snuft snuif snurk soefi soeks soeps soera soesa soest softe softs sokje solde solen somde somma sonde soort sopje sopte sores sorry sotto sozen spaad spaar spaat spahi spamt spang spant spart spats speed speel speen speer speet spekt speld spelt spert speur spied spiek spijk spijl spijs spike spilt spina spins spint spion spits split spoel spong spoog spoom spoot spore spots spouw sprak sprik sprot spruw spurt spuug spuwt squat staaf staag staar staat stade stads stalk stalt stamp stamt stang stans stapt statu steef steil stekt stele stelp stelt stemt steng steno stens stent stept sterf stern steur stick stiel stiet stijg stikt stilt stink stins stint stock stoei stoft stokt stola stolp stolt stoma stoms stond stonk stook stool stoop stoor stops stopt store stork stort stouw stram stras strek strem stres strik strop stros strot studs stufi stuft stuif stuik stuip stuit stuks stulp stuwt stylo suave subje suffe sufst sufte suilt suist suite sujet sulde sulky sumak summa surah surft suste swami swapt swing swipi sylfe syrah taaie taakt taalt taant taats tabee tabla taboe tafia tagde tahin tahoe taiga takel taken takje takte talen talie talig talmt talon talud tamme tampt tamst tandt tanen tanga tange tanig tanks tankt tapen tapet tapje tapse tapte tarde tarnt tarok tarot tarra taste tater taupe tawny taxit taxol taxon taxus teams teddy teems teemt teers teert teeuw teint telco telde telen teler telex teloh temde temen temer temet tempi tempt tenen tenge tenue tepel teren tergt terig terne terra terts tests tetje tetra tetse tetst teute texte tezen thans thees theet these thuja thyrs tiaar tiara tibbe ticje tiend tiens tiert tijde tijds tijen tijgt tikje tikte tilde timen timet tinas tinkt tinne tinto tipje tipse tipsy tipte tiran tiras titer tjalk tjapt tjerk tjilp tjirp tjokt tobde toddy toean toeft toega toept toert toffe tofoe tofst togen toges token tokte tolde tolkt tomen tonde tondo toner tongt tonic tonus tooit toomt toont topas topic topoi topos topse topte toque tornt toros torst torus toste toten totok tourt touwt tover traaf traag tract trafo trage tramp trams tramt trans trant trapt trash trast treed treef treem treft treil trekt trema trens treur trias trien triep trijp trijs trike trilt trimt trips tript trits troel trolt tromp tromt tronk troop trost truck trucs trust tsuba tuben tubes tufte tuide tuien tuier tuigt tuint tuist tukje tukke tukst tukte tulen tules tumba tumor tunen tuner turen turft turkt turnt tuten tutje tutte tutti tuurt tweep tweet twens twerk twijn twint twist typte uiers uiige uilen uilig uitat uitga uitje uitte uiver ukjes ukken ukkie ulaan ulcus ultra umami unica unief unies unzip uppen uppie uraan ureum urine urmde urmen urnen uwent uzelf vaags vaagt vaals vaalt vaars vaats vacua vadem vadis vagen vager vakje valer valig valse valst vamen vamps vanaf vanen vangt vanop varia vaste vasts vaten vatte vazal vazen vecht vedel veder veegt veelt veert veest vegan veger veile veils veilt veine veins velde velen veler velum vemen venae vendu venen venig vents verba veren verft verga vergt verre versa verse verso verst verts verve veste veten vetes vetje vetst vette vezen vides viert viest vieux vieve vieze vijlt vijst vilde vindt vinkt viola vipje viral visje vista viste visus vitae vitse vitte vivat vlaak vlade vlagt vlaks vlakt vlamt vlast vleet vleit vlekt vleug vleze vlied vliem vliet vlijm vlijt vloed vloei vloek vlogs vlogt vlokt vlood vloog vlooi vlouw vocal vocht vodde vodje vodka voedt voege voegt voelt voert vogue voile volde volgt volks volle volst volta volte volts vonkt voogd voois voord voorn voors voost voren vormt vosje votum voute vouwt vozen vozer vraat vrank vreet vreze vries vrije vrijt vrind vroed vroem vrome vroon vroor vucht vuige vuile vuils vulde vulgo vunst vunze vuren vurig vutte vuurt waadt waagt waait waaks waakt waalt waant waard waars waart wacht waden wagyu waker wakke wakst walde walen walgt walkt walmt walst wamde wande wanen wanne wants wapen warde waren warez warme warms warmt wasco washi wasje waste water watje watts wauwe waven waxen wazen webbe webje weckt wedde weden weder wedje weeft weegs weegt weeks weekt weent weeps weerd weert weest wegel weger wegga wegge wegje weidt weien weken weker wekte welde welen welft welke welks welkt welnu wemel wende wendt wener wenkt wenst wepel weren werft werkt werpt werst wessi wetje wette wever wezel wezen whist wicca wicht wiedt wiegt wiekt wielt wieme wiens wierf wierp wiers wigge wigje wijde wijdt wijkt wijle wijlt wijst wikke wikte wilde wilds wille winch winde windt winti wipje wipte wisse wiste witje witst witte woedt woelt woerd wogen wokje wokte wolft wonde wondt woont wordt worgt wraak wrake wrede wreef wreek wrens wrijf wrikt wring wroeg wroet wrokt wrong wufte wuien wuift wulps wurgt wurmt xenon xeres yacon yelde yucca zaagt zaait zaaks zaden zagen zager zaken zakje zakte zalen zalft zamak zambo zamel zandt zanik zapte zaten zatst zatte zavel zeboe zeden zeeft zeelt zeemt zeept zegde zeges zegge zegje zeilt zeken zelen zelfs zelve zemel zemen zemig zendt zenen zengt zenig zepen zeper zepig zerpe zesje zeste zetje zette zeult zeurt zever ziedt zieke zieks ziekt ziele ziend ziens ziezo zijgt zijig zijnd zijne zijns zilte zinde zingt zinkt zipte zitje zloty zoals zocht zodat zoden zodra zoeft zoekt zoele zoemt zoent zoete zoets zogen zolen zomen zomin zonen zones zoogt zoolt zoomt zoons zopas zopen zopie zorgt zotje zotst zotte zoudt zoute zouts zover zowat zowel zuigt zuipt zulke zulks zulle zulte zuren zurig zuurs zuurt zwade zwaks zwakt zwalk zwalp zwamp zwamt zwang zwans zware zweed zweef zweeg zweel zweem zweer zwelg zwelt zwemt zwenk zwerf zwerk zwets zwiep zwijg zwijm zwikt zwilk zwing zwoeg zwoer zwolg zwoor').split(' ');
  const VALID = new Set(ANSWERS.concat(ALLOWED));

  /* =========================================================
     Pure logic
     ========================================================= */
  /** Feedback per position: 2 = right spot, 1 = elsewhere in the word, 0 = not (again) in the word. */
  function score(guess, answer) {
    guess = String(guess).toLowerCase();
    answer = String(answer).toLowerCase();
    const res = [0, 0, 0, 0, 0];
    const left = {};
    for (let i = 0; i < LEN; i++) {
      if (guess[i] === answer[i]) res[i] = 2;
      else left[answer[i]] = (left[answer[i]] || 0) + 1;
    }
    for (let i = 0; i < LEN; i++) {
      if (res[i] === 2) continue;
      const c = guess[i];
      if (left[c] > 0) { res[i] = 1; left[c]--; }
    }
    return res;
  }

  // Bands of the frequency-ordered answer list. Daily puzzles draw from disjoint bands so a word never
  // comes back within ~2.4 years: easy days (2 per week) use band A, medium (2/week) band B, hard (3/week) band C.
  // A lies inside the most common third, A+B inside the most common two thirds.
  const N = ANSWERS.length;
  const BAND_A = Math.floor(N * 2 / 7);
  const BANDS = [null, [0, BAND_A], [BAND_A, 2 * BAND_A], [2 * BAND_A, N]];
  const WEEK_DIFF = [3, 1, 1, 2, 2, 3, 3]; // Sunday..Saturday, same as the hub
  const orders = {};
  function bandOrder(d) {
    if (!orders[d]) {
      const [a, b] = BANDS[d];
      orders[d] = P.shuffle(P.rng('woordjacht:volgorde:v1:' + d), ANSWERS.slice(a, b));
    }
    return orders[d];
  }
  const DAY = 864e5;
  const EPOCH_UTC = Date.UTC(2026, 11, 1);
  /** Number of days with difficulty d in the half-open day range [0, n) counted from the epoch (n may be negative). */
  function countDays(n, d) {
    const OFF = 7 * 100000; // whole weeks keep weekdays aligned and make the range positive
    const m = n + OFF;
    const w0 = new Date(EPOCH_UTC).getUTCDay();
    const perWeek = WEEK_DIFF.filter((x) => x === d).length;
    let c = Math.floor(m / 7) * perWeek;
    for (let i = 0; i < m % 7; i++) if (WEEK_DIFF[(w0 + i) % 7] === d) c++;
    return c;
  }
  function generate(seed, difficulty) {
    const d = Math.max(1, Math.min(3, difficulty | 0 || 2));
    const m = /^pauze:woord:(\d{4})-(\d\d)-(\d\d)$/.exec(String(seed));
    if (m) {
      const n = Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - EPOCH_UTC) / DAY);
      const order = bandOrder(d);
      const k = countDays(n, d) % order.length;
      return { answer: order[k] };
    }
    const r = P.rng(String(seed) + '#woord');
    const pool = Math.ceil(N * d / 3);
    return { answer: ANSWERS[Math.floor(r() * pool)] };
  }

  /* =========================================================
     Art & style
     ========================================================= */
  const ICON = '<svg viewBox="0 0 64 64">' +
    '<rect x="5" y="22" width="16" height="16" rx="3.5" fill="#fff"/>' +
    '<rect x="24" y="22" width="16" height="16" rx="3.5" fill="none" stroke="#fff" stroke-width="3"/>' +
    '<rect x="43" y="22" width="16" height="16" rx="3.5" fill="#fff" opacity=".45"/>' +
    '<path d="M14 22h7v7z" fill="#d99a00" opacity=".55"/><path d="M8.5 30.5l3 3 5.5-6" fill="none" stroke="#d99a00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="30" r="2.6" fill="#fff"/>' +
    '<circle cx="42" cy="44" r="9" fill="none" stroke="#fff" stroke-width="4"/><path d="M48.5 50.5l7 7" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M8 12h18M8 50h20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>';

  const CSS = `
.pz-woord{--wj-g:var(--g,#d99a00);--wj-ok:#e2a100;--wj-ok-ink:#211600;--wj-in:light-dark(#2563eb,#6b9bff);--wj-in-bg:light-dark(#e6eeff,#1d2a4d);--wj-no:light-dark(#d9d6cc,#343947);--wj-no-ink:light-dark(#6b6e78,#9aa0b0);
  --ts:max(40px,min(60px,calc((100vw - 92px) / 5),calc((100dvh - 540px) / 6)));
  position:relative;display:flex;flex-direction:column;align-items:center;gap:12px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;padding:8px 0 6px}
.pz-woord .wj-msg{position:absolute;left:0;right:0;top:-6px;z-index:3;pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center}
.pz-woord .wj-msg span{box-shadow:0 8px 24px -8px rgba(0,0,0,.35)}
.pz-woord .wj-msg span{display:inline-block;background:var(--ink);color:var(--card);font-weight:600;font-size:14px;line-height:1.3;padding:8px 14px;border-radius:12px;max-width:min(440px,92vw);animation:wj-in .18s ease-out}
.pz-woord .wj-msg span.soft{background:var(--card2);color:var(--ink)}
.pz-woord .wj-msg span.win{background:var(--wj-ok);color:var(--wj-ok-ink)}
.pz-woord .wj-grid{display:grid;grid-template-rows:repeat(6,var(--ts));gap:6px}
.pz-woord .wj-row{display:grid;grid-template-columns:repeat(5,var(--ts));gap:6px;position:relative}
.pz-woord .wj-row.shake{animation:wj-shake .42s}
.pz-woord .wj-t{position:relative;display:grid;place-items:center;border-radius:12px;border:2px solid var(--line);background:var(--card);font:600 calc(var(--ts) * .52)/1 Fredoka,Inter,system-ui,sans-serif;text-transform:uppercase;color:var(--ink);transform-style:preserve-3d}
.pz-woord .wj-t.f{border-color:color-mix(in srgb,var(--ink) 45%,var(--line));animation:wj-pop .11s ease-out}
.pz-woord .wj-row.cur .wj-t.cursor{border-color:var(--wj-g);box-shadow:0 0 0 3px color-mix(in srgb,var(--wj-g) 25%,transparent)}
.pz-woord .wj-t.s2{background:var(--wj-ok);border-color:var(--wj-ok);color:var(--wj-ok-ink)}
.pz-woord .wj-t.s2::after{content:"";position:absolute;top:-2px;right:-2px;width:38%;height:38%;border-radius:0 11px 0 9px;background:var(--wj-ok-ink) no-repeat 55% 45%/62% url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 6.4l2.3 2.3L9.6 3.6' fill='none' stroke='%23e2a100' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")}
.pz-woord .wj-t.s1{background:var(--wj-in-bg);border:3px solid var(--wj-in);color:var(--wj-in)}
.pz-woord .wj-t.s1::after{content:"";position:absolute;bottom:9%;left:50%;width:14%;aspect-ratio:1;margin-left:-7%;border-radius:50%;background:var(--wj-in)}
.pz-woord .wj-t.s0{background:var(--wj-no);border-color:var(--wj-no);color:var(--wj-no-ink)}
.pz-woord .wj-t.flip{animation:wj-flip .5s ease-in-out both}
.pz-woord .wj-t.hop{animation:wj-hop .5s ease-out both}
.pz-woord .wj-hint{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--muted);min-height:30px}
.pz-woord .wj-hint[hidden]{display:none}
.pz-woord .wj-hint i{font-style:normal;display:grid;place-items:center;width:26px;height:28px;border-radius:7px;background:var(--card2);color:var(--muted);font:600 16px/1 Fredoka,sans-serif;text-transform:uppercase}
.pz-woord .wj-hint i.on{background:var(--wj-ok);color:var(--wj-ok-ink);animation:wj-pop .25s ease-out}
.pz-woord .wj-kb{display:flex;flex-direction:column;gap:7px;width:100%;max-width:520px;touch-action:manipulation}
.pz-woord .wj-kr{display:flex;gap:5px;justify-content:center}
.pz-woord .wj-k{flex:1 1 0;max-width:46px;height:54px;border:0;border-radius:9px;background:var(--card2);color:var(--ink);font:600 17px/1 Inter,system-ui,sans-serif;text-transform:uppercase;cursor:pointer;display:grid;place-items:center;position:relative;padding:0;box-shadow:inset 0 -2px 0 color-mix(in srgb,var(--ink) 12%,transparent);transition:background .2s,color .2s,transform .06s}
.pz-woord .wj-k:active,.pz-woord .wj-k.down{transform:translateY(1px) scale(.96)}
.pz-woord .wj-k.wide{flex:1.6 1 0;max-width:76px;font-size:12px;letter-spacing:.2px}
.pz-woord .wj-k svg{width:24px;height:24px}
.pz-woord .wj-k.s2{background:var(--wj-ok);color:var(--wj-ok-ink)}
.pz-woord .wj-k.s2::after{content:"";position:absolute;top:4px;right:4px;width:6px;height:6px;border-radius:2px;background:var(--wj-ok-ink);opacity:.7}
.pz-woord .wj-k.s1{background:var(--wj-in-bg);color:var(--wj-in);box-shadow:inset 0 0 0 2px var(--wj-in)}
.pz-woord .wj-k.s1::after{content:"";position:absolute;bottom:5px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--wj-in)}
.pz-woord .wj-k.s0{background:transparent;color:var(--wj-no-ink);box-shadow:inset 0 0 0 1px var(--line);opacity:.5}
.pz-woord.ro .wj-kb{opacity:.55;pointer-events:none}
.pz-woord .wj-end{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
.pz-woord .wj-end[hidden]{display:none}
.pz-woord .wj-end small{color:var(--muted);font-weight:600;font-size:13px}
.pz-woord .wj-ans{display:flex;gap:5px}
.pz-woord .wj-ans b{display:grid;place-items:center;width:38px;height:42px;border-radius:9px;background:var(--wj-ok);color:var(--wj-ok-ink);font:600 22px/1 Fredoka,sans-serif;text-transform:uppercase}
.pz-woord .wj-ans.lost b{background:var(--ink);color:var(--card)}
.pz-woord .wj-legend{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;font-size:12px;color:var(--muted);font-weight:600}
.pz-woord .wj-legend span{display:inline-flex;align-items:center;gap:6px}
.pz-woord .wj-legend .wj-t{--ts:20px;border-radius:5px;font-size:11px;border-width:2px}
.pz-woord .wj-legend .wj-t.s1{border-width:2px}
.pz-woord .wj-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes wj-pop{0%{transform:scale(.88)}60%{transform:scale(1.07)}100%{transform:scale(1)}}
@keyframes wj-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
@keyframes wj-shake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-8px)}40%,60%{transform:translateX(8px)}}
@keyframes wj-flip{0%{transform:rotateX(0)}50%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
@keyframes wj-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-34%)}70%{transform:translateY(4%)}}
@media(max-width:400px){.pz-woord .wj-k{height:50px;font-size:15px}.pz-woord .wj-kr{gap:4px}.pz-woord .wj-k.wide{font-size:11px}}
`;
  function injectCss() {
    if (document.querySelector('style[data-game="' + ID + '"]')) return;
    const s = document.createElement('style');
    s.dataset.game = ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const ROWS = ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'];
  const BACK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 9.5l5 5M16.5 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const EMO = ['\u2B1C', '\uD83D\uDFE6', '\uD83D\uDFE7']; // ⬜ 🟦 🟧

  /* =========================================================
     Mount
     ========================================================= */
  function mount(el, ctx) {
    injectCss();
    const { answer } = generate(ctx.seed, ctx.difficulty);
    const reduced = P.reducedMotion();
    const saved = ctx.saved && typeof ctx.saved === 'object' ? ctx.saved : {};
    const clean = (w) => typeof w === 'string' && /^[a-z]{5}$/.test(w);
    let guesses = Array.isArray(saved.g) ? saved.g.filter(clean).slice(0, TRIES) : [];
    let hints = Array.isArray(saved.h) ? saved.h.filter((i) => Number.isInteger(i) && i >= 0 && i < LEN).slice(0, MAX_HINTS) : [];
    let typed = typeof saved.c === 'string' && /^[a-z]{0,5}$/.test(saved.c) ? saved.c : '';
    let confirmWord = null;
    let busy = false; // during a reveal animation
    let finished = false;
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

    el.innerHTML = '';
    const root = document.createElement('div');
    root.className = 'pz-woord';
    root.innerHTML =
      '<div class="wj-msg" aria-live="polite"></div>' +
      '<div class="wj-grid" role="grid" aria-label="Speelbord, zes pogingen van vijf letters">' +
      Array.from({ length: TRIES }, (_, r) => '<div class="wj-row" role="row" data-r="' + r + '">' + Array.from({ length: LEN }, () => '<div class="wj-t" role="gridcell"></div>').join('') + '</div>').join('') +
      '</div>' +
      '<div class="wj-end" hidden></div>' +
      '<div class="wj-hint" hidden></div>' +
      '<div class="wj-kb" role="group" aria-label="Toetsenbord">' +
      ROWS.map((row) => '<div class="wj-kr">' + [...row].map((k) =>
        k === '>' ? '<button type="button" class="wj-k wide" data-k="enter" tabindex="-1">Enter</button>'
          : k === '<' ? '<button type="button" class="wj-k wide" data-k="back" tabindex="-1" aria-label="Wissen">' + BACK_SVG + '</button>'
            : '<button type="button" class="wj-k" data-k="' + k + '" tabindex="-1">' + k + '</button>').join('') + '</div>').join('') +
      '</div>' +
      '<div class="wj-legend" aria-hidden="true"><span><i class="wj-t s2">a</i>goede plek</span><span><i class="wj-t s1">b</i>zit erin, andere plek</span><span><i class="wj-t s0">c</i>zit er niet in</span></div>' +
      '<div class="wj-sr" aria-live="polite"></div>';
    el.appendChild(root);
    const msgEl = root.querySelector('.wj-msg');
    const srEl = root.querySelector('.wj-sr');
    const rowsEl = [...root.querySelectorAll('.wj-row')];
    const tile = (r, c) => rowsEl[r].children[c];
    const keyEls = {};
    root.querySelectorAll('.wj-k').forEach((b) => (keyEls[b.dataset.k] = b));
    const hintEl = root.querySelector('.wj-hint');
    const endEl = root.querySelector('.wj-end');

    /* ---------- messages ---------- */
    let msgT = null;
    function say(text, kind = '', ms = 2200) {
      clearTimeout(msgT);
      msgEl.innerHTML = text ? '<span class="' + kind + '">' + P.esc(text) + '</span>' : '';
      if (text && ms) msgT = later(() => { msgEl.innerHTML = ''; }, ms);
    }

    /* ---------- derived state ---------- */
    const solved = () => guesses.length > 0 && guesses[guesses.length - 1] === answer;
    const over = () => solved() || guesses.length >= TRIES;
    function knownCorrect() {
      const k = new Set(hints);
      for (const g of guesses) score(g, answer).forEach((s, i) => { if (s === 2) k.add(i); });
      return k;
    }
    function keyStates(list) {
      const st = {};
      for (const g of list) score(g, answer).forEach((s, i) => { const c = g[i]; st[c] = Math.max(st[c] ?? -1, s); });
      for (const i of hints) st[answer[i]] = 2;
      return st;
    }

    /* ---------- painting ---------- */
    function paintRow(r, word, sc) {
      for (let c = 0; c < LEN; c++) {
        const t = tile(r, c);
        const ch = word[c] || '';
        t.textContent = ch;
        t.className = 'wj-t' + (ch ? ' f' : '') + (sc ? ' s' + sc[c] : '');
        t.setAttribute('aria-label', ch ? ch.toUpperCase() + (sc ? ', ' + ['zit er niet in', 'andere plek', 'goede plek'][sc[c]] : '') : 'leeg');
      }
    }
    function paintCurrent() {
      const r = guesses.length;
      if (r >= TRIES || over()) return;
      rowsEl.forEach((x, i) => x.classList.toggle('cur', i === r && !finished));
      for (let c = 0; c < LEN; c++) {
        const t = tile(r, c);
        const ch = typed[c] || '';
        if (t.textContent !== ch) {
          t.textContent = ch;
          t.className = 'wj-t' + (ch ? ' f' : '');
        }
        t.classList.toggle('cursor', c === typed.length);
        t.setAttribute('aria-label', ch ? ch.toUpperCase() : 'leeg');
      }
    }
    function paintKeys(list = guesses) {
      const st = keyStates(list);
      for (const k in keyEls) {
        if (k.length !== 1) continue;
        const b = keyEls[k];
        b.classList.remove('s0', 's1', 's2');
        if (st[k] != null) b.classList.add('s' + st[k]);
        b.setAttribute('aria-label', k.toUpperCase() + (st[k] != null ? ', ' + ['zit er niet in', 'zit erin', 'goede plek'][st[k]] : ''));
      }
    }
    function paintHints() {
      if (!hints.length) { hintEl.hidden = true; return; }
      hintEl.hidden = false;
      hintEl.innerHTML = '<span>Hint' + (hints.length > 1 ? 's' : '') + '</span>' + Array.from({ length: LEN }, (_, i) => hints.includes(i) ? '<i class="on">' + answer[i] + '</i>' : '<i>·</i>').join('');
      hintEl.setAttribute('aria-label', 'Hints: ' + hints.map((i) => 'letter ' + (i + 1) + ' is ' + answer[i].toUpperCase()).join(', '));
    }
    function paintEnd() {
      if (!over()) { endEl.hidden = true; return; }
      endEl.hidden = false;
      const won = solved();
      endEl.innerHTML = '<small>' + (won ? 'Gevonden in ' + guesses.length + ' van de 6 pogingen' : 'Het woord was') + '</small><div class="wj-ans' + (won ? '' : ' lost') + '">' + [...answer].map((c) => '<b>' + c + '</b>').join('') + '</div>';
    }
    function paintAll() {
      for (let r = 0; r < TRIES; r++) {
        if (r < guesses.length) paintRow(r, guesses[r], score(guesses[r], answer));
        else paintRow(r, '', null);
      }
      rowsEl.forEach((x) => x.classList.remove('cur'));
      paintCurrent();
      paintKeys();
      paintHints();
      paintEnd();
      root.classList.toggle('ro', finished);
    }

    function persist() { ctx.save({ g: guesses.slice(), h: hints.slice(), c: typed }); }
    function shareText() {
      const won = solved();
      return 'Poging ' + (won ? guesses.length : 'X') + '/6\n' + guesses.map((g) => score(g, answer).map((s) => EMO[s]).join('')).join('\n');
    }
    function shake(r) {
      const row = rowsEl[r];
      if (!row || reduced) return;
      row.classList.remove('shake');
      void row.offsetWidth;
      row.classList.add('shake');
      later(() => row.classList.remove('shake'), 450);
    }

    /* ---------- finishing ---------- */
    function finishNow(animate) {
      if (finished) return;
      finished = true;
      typed = '';
      const won = solved();
      persist();
      root.classList.add('ro');
      rowsEl.forEach((x) => x.classList.remove('cur'));
      paintEnd();
      if (won) {
        say(['Geniaal!', 'Wauw, knap!', 'Sterk gedaan!', 'Mooi zo!', 'Goed gevonden!', 'Op het nippertje!'][guesses.length - 1] || 'Gevonden!', 'win', 0);
        if (animate && !reduced) {
          const r = guesses.length - 1;
          for (let c = 0; c < LEN; c++) {
            const t = tile(r, c);
            t.style.animationDelay = c * 90 + 'ms';
            t.classList.add('hop');
          }
        }
      } else {
        say(ctx.mode === 'daily' ? 'Helaas! Morgen een nieuwe kans.' : 'Helaas! Volgende keer beter.', 'soft', 0);
      }
      srEl.textContent = won ? 'Opgelost! Het woord was ' + answer.toUpperCase() : 'Niet gelukt. Het woord was ' + answer.toUpperCase();
      if (!ctx.done) ctx.finish(won ? { share: shareText() } : { failed: true, share: shareText() });
    }

    /* ---------- input ---------- */
    function addLetter(ch) {
      if (finished || busy || typed.length >= LEN) return;
      typed += ch;
      confirmWord = null;
      paintCurrent();
      persist();
    }
    function backspace() {
      if (finished || busy || !typed.length) return;
      typed = typed.slice(0, -1);
      confirmWord = null;
      paintCurrent();
      persist();
    }
    function submit() {
      if (finished || busy) return;
      const r = guesses.length;
      if (typed.length < LEN) { say('Te weinig letters'); shake(r); return; }
      const w = typed;
      if (guesses.includes(w)) { say('Dat woord heb je al geprobeerd'); shake(r); return; }
      if (!VALID.has(w) && confirmWord !== w) {
        confirmWord = w;
        say('Niet in de woordenlijst \u2014 druk nog een keer op Enter om toch te proberen', '', 4200);
        shake(r);
        return;
      }
      confirmWord = null;
      say('');
      const prevKeys = guesses.slice();
      guesses.push(w);
      typed = '';
      persist();
      reveal(r, w, prevKeys);
    }
    function reveal(r, w, prevKeys) {
      const sc = score(w, answer);
      rowsEl[r].classList.remove('cur');
      srEl.textContent = w.toUpperCase() + ': ' + sc.map((s, i) => w[i].toUpperCase() + ' ' + ['nee', 'andere plek', 'goed'][s]).join(', ');
      const done = () => {
        busy = false;
        paintKeys();
        if (over()) finishNow(true);
        else paintCurrent();
      };
      if (reduced) { paintRow(r, w, sc); done(); return; }
      busy = true;
      paintKeys(prevKeys);
      const STEP = 280, DUR = 500;
      for (let c = 0; c < LEN; c++) {
        const t = tile(r, c);
        t.style.animationDelay = c * STEP + 'ms';
        t.classList.remove('f');
        t.classList.add('flip');
        later(() => {
          t.classList.add('s' + sc[c]);
          t.setAttribute('aria-label', w[c].toUpperCase() + ', ' + ['zit er niet in', 'andere plek', 'goede plek'][sc[c]]);
        }, c * STEP + DUR / 2);
      }
      later(() => {
        for (let c = 0; c < LEN; c++) { const t = tile(r, c); t.classList.remove('flip'); t.style.animationDelay = ''; }
        done();
      }, (LEN - 1) * STEP + DUR + 30);
    }

    function press(k) {
      if (k === 'enter') submit();
      else if (k === 'back') backspace();
      else if (/^[a-z]$/.test(k)) addLetter(k);
    }

    // On-screen keyboard: act on pointerdown for snappy typing, keep focus where it is.
    const onKbDown = (e) => {
      const b = e.target.closest('.wj-k');
      if (!b || !root.contains(b)) return;
      e.preventDefault();
      if (e.button != null && e.button !== 0) return;
      b.classList.add('down');
      later(() => b.classList.remove('down'), 90);
      press(b.dataset.k);
    };
    const onKbClick = (e) => {
      // keyboard-less activation (e.g. assistive tech fires click without pointerdown)
      if (e.detail !== 0) return;
      const b = e.target.closest('.wj-k');
      if (b && root.contains(b)) press(b.dataset.k);
    };
    const kb = root.querySelector('.wj-kb');
    kb.addEventListener('pointerdown', onKbDown);
    kb.addEventListener('click', onKbClick);

    const onKey = (e) => {
      if (!root.isConnected || P.isModalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const k = e.key;
      let action = null;
      if (k === 'Enter') {
        // A focused link keeps its normal Enter behaviour.
        if (t && t.tagName === 'A') return;
        action = 'enter';
      } else if (k === 'Backspace') action = 'back';
      else if (k && k.length === 1 && /[a-zA-Z]/.test(k)) action = k.toLowerCase();
      if (!action) return;
      if (finished) return;
      e.preventDefault();
      e.stopPropagation();
      const b = keyEls[action];
      if (b && !reduced) { b.classList.add('down'); later(() => b.classList.remove('down'), 90); }
      press(action);
    };
    window.addEventListener('keydown', onKey, true);

    /* ---------- restore ---------- */
    if (over()) {
      typed = '';
      paintAll();
      if (ctx.done) {
        finished = true;
        root.classList.add('ro');
        rowsEl.forEach((x) => x.classList.remove('cur'));
        const won = solved();
        say(won ? 'Opgelost in ' + guesses.length + ' van de 6 pogingen' : 'Niet gelukt deze keer', won ? 'win' : 'soft', 0);
      } else finishNow(false);
    } else if (ctx.done) {
      // Finished elsewhere without a saved board: show the answer read-only.
      finished = true;
      paintAll();
      endEl.hidden = false;
      endEl.innerHTML = '<small>Het woord was</small><div class="wj-ans">' + [...answer].map((c) => '<b>' + c + '</b>').join('') + '</div>';
      root.classList.add('ro');
    } else {
      paintAll();
      if (!guesses.length && !typed) say('Typ een woord van vijf letters', 'soft', 3200);
    }

    return {
      destroy() {
        window.removeEventListener('keydown', onKey, true);
        kb.removeEventListener('pointerdown', onKbDown);
        kb.removeEventListener('click', onKbClick);
        for (const t of timers) clearTimeout(t);
        timers.clear();
        clearTimeout(msgT);
      },
      // The hub always shows "Opnieuw". Guesses can't be taken back, so this only clears the row being typed.
      reset() {
        if (finished || busy) return;
        typed = '';
        confirmWord = null;
        paintCurrent();
        persist();
        say(guesses.length ? 'Je pogingen blijven staan; alleen de huidige rij is gewist' : 'Rij gewist', 'soft', 2600);
      },
      hint() {
        if (finished || busy || hints.length >= MAX_HINTS) return false;
        const known = knownCorrect();
        const free = [];
        for (let i = 0; i < LEN; i++) if (!known.has(i)) free.push(i);
        if (!free.length) return false;
        const i = free[0];
        hints.push(i);
        paintHints();
        paintKeys();
        persist();
        say('Letter ' + (i + 1) + ' is een ' + answer[i].toUpperCase(), 'soft', 2600);
        return true;
      },
    };
  }

  Pauze.register({
    id: ID,
    name: 'Woordjacht',
    kind: 'daily',
    tagline: 'Vind het woord van vijf letters in zes pogingen.',
    color: '#d99a00',
    icon: ICON,
    par: [100, 150, 210],
    howTo:
      '<p>Raad het Nederlandse woord van <b>vijf letters</b> in hooguit <b>zes pogingen</b>. Na elke poging zie je per letter hoe dichtbij je zit:</p>' +
      '<ul><li><b>Goudgeel met vinkje</b>: goede letter op de goede plek.</li>' +
      '<li><b>Blauwe rand met stip</b>: de letter zit in het woord, maar op een andere plek.</li>' +
      '<li><b>Grijs</b>: de letter zit er niet (vaker) in.</li></ul>' +
      '<p>Typ met je toetsenbord of tik op de letters onder het bord. <b>Enter</b> bevestigt, <b>Backspace</b> wist. ' +
      '"IJ" telt als twee letters: i en j. Kent de woordenlijst je woord niet? Druk dan nog een keer op Enter om het toch te proberen.</p>' +
      '<p>Een hint onthult één letter op de goede plek (max. twee, kost punten). Kopieer na afloop je kleurenrooster voor de teamchat, zonder het woord te verklappen.</p>',
    mount,
    generate,
    score,
    solve: (pz) => (pz && pz.answer ? pz.answer : null),
    _lists: { answers: ANSWERS, allowed: ALLOWED },
  });
})();
