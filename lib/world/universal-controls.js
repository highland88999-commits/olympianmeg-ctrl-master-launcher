// lib/world/universal-controls.js — UNIVERSAL CONTROLS LAW
// (Merlin, Dec 21 2026 night): every 3D space runs the shared
// ControlsCore + camera-law; old per-realm controls are deleted,
// not kept beside the core.
//
// The law, in one place (pure — no DOM/React/THREE, node-tested in
// tests/universal-controls.test.mjs):
//  · Fullscreen is the DEFAULT universal state of a realm. There is
//    NO fullscreen button and NO minimize button anywhere. Browsers
//    only grant real fullscreen from a user gesture, so the shell
//    (components/world/UniversalRealmShell.jsx) requests it on the
//    first gesture inside a realm and the stage is full-viewport
//    CSS everywhere else (iPhone Safari has no element fullscreen).
//  · Realm-specific controls live INSIDE the REALM orb panel of
//    ControlsCore (its children), never as loose orbs scattered
//    over the game screen. Gameplay-critical placements Merlin has
//    not called yet are listed, not invented — see
//    your_files/universal-controls-missing-features.md.
//  · Information lives behind the INFO orb: an overlay with a
//    close/back orb, scrollable overflow, shown on entry and
//    fading after 7 s (the 7-second law); tapping INFO restores it
//    until the close orb is tapped.
//  · Stats are a minimizable orb: click expands the current stats
//    panel, click again minimizes. The choice persists on the
//    device (localStorage) AND on the account (/api/ui-state
//    `stats_hud`).
//  · Camera: lib/world/camera-law.js — persistent user-owned look
//    (never recenters on foot), camera-relative movement, 1st/3rd
//    toggle orb, Enyo ADS, semi-transparent 3rd-person body,
//    multitouch pointer ownership. ControlsCore carries the orbs;
//    scenes consume the law's math.

/** INFO overlay / hint fade: the 7-second law. */
export const UNIVERSAL_INFO_FADE_MS = 7000;
/** The fade itself: the last 500 ms of the 7 s window. */
export const UNIVERSAL_INFO_FADE_OUT_MS = 500;

/** Stats orb persistence keys (device + account). */
export const STATS_HUD_STORAGE_KEY = 'olympus:stats-hud:v1';
export const STATS_HUD_UI_STATE_KEY = 'stats_hud';

/**
 * Sanitize a stats-HUD preference from either store. Only a plain
 * object with a strictly-boolean `minimized` survives; anything
 * else is the default (expanded — the panel Merlin knows today).
 */
export function sanitizeStatsHud(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { minimized: false };
  return { minimized: raw.minimized === true };
}

/** Parse the device copy; corrupt saves return the default, never throw. */
export function parseStatsHud(rawText) {
  if (typeof rawText !== 'string' || !rawText) return { minimized: false };
  try { return sanitizeStatsHud(JSON.parse(rawText)); } catch { return { minimized: false }; }
}

/**
 * Fullscreen-default decision for the shell: request real
 * fullscreen exactly once per realm entry, on the first user
 * gesture, only when not already fullscreen and the platform
 * supports it. Never a button, never a minimize.
 */
export function shouldRequestFullscreen({ isRealm = false, alreadyFullscreen = false, supported = false, attempted = false } = {}) {
  return Boolean(isRealm && supported && !alreadyFullscreen && !attempted);
}

// 3D realm routes (audit Dec 21 2026: page carries a three.js /
// R3F canvas, the shared joystick/core, or a scene component).
// The shell treats these as fullscreen-default realms. Dynamic
// god realms match by prefix. Tool/commerce/account pages are
// deliberately absent — they are programs, not realms.
export const UNIVERSAL_REALM_ROUTES = [
  '/aaru', '/abyssal-voyage', '/air-hockey', '/alexandria', '/alien',
  '/alien-predator', '/annwn', '/apollo-realm', '/architectural-legacy',
  '/ares/prison', '/argo', '/atlantis', '/atlantis-2', '/attractions-complex', '/babel',
  '/basketball', '/battleship', '/beehive', '/beer-pong', '/blade-runner',
  '/candy-cane-village', '/cerberus', '/checker-tracks', '/chess',
  '/christmas-light-drive', '/christmas-market', '/coney-island',
  '/convergence', '/diyu', '/dk-hero', '/dodgeball',
  '/dream-engine', '/earth-2', '/earth-4', '/earth-bolt', '/earth-walk',
  '/elysium', '/enyo', '/erebus', '/excalibur', '/flying-dutchman',
  '/fortress-of-solitude', '/geometry-engine', '/ghost-rider',
  '/greeting-globes', '/grief-gully', '/guillotine', '/hall-of-mirrors',
  '/hamunaptra', '/heaven', '/helheim', '/hell', '/hephaestus',
  '/hercules', '/hermes', '/hitchhikers-guide', '/hockey',
  '/hollow-earth', '/ice-dragon', '/ice-monster', '/ice-skating-rink',
  '/kombat', '/krampus', '/kur', '/labyrinth', '/land-of-the-dead',
  '/light-particle-engine', '/luge', '/maestro', '/magic-mirror',
  '/london', '/mars-2', '/mars-moon', '/maya-sky', '/mega-city', '/merry-go-round',
  '/moscow', '/british-columbia', '/yukon', '/northwest-territories', '/nunavut', '/alberta', '/saskatchewan', '/manitoba',
  '/nova-scotia', '/prince-edward-island', '/newfoundland-labrador',
  '/washington', '/oregon', '/california', '/idaho', '/nevada', '/arizona',
  '/utah', '/montana', '/wyoming', '/colorado',
  '/new-mexico', '/texas', '/oklahoma',
  '/north-dakota', '/south-dakota', '/nebraska', '/kansas',
  '/minnesota', '/iowa', '/missouri', '/arkansas', '/louisiana',
  '/wisconsin', '/illinois', '/michigan', '/indiana', '/ohio',
  '/mississippi', '/alabama', '/georgia', '/florida', '/south-carolina',
  '/tennessee', '/kentucky', '/virginia', '/west-virginia', '/north-carolina',
  '/maryland', '/delaware', '/district-of-columbia', '/pennsylvania', '/new-jersey',
  '/new-york', '/connecticut', '/rhode-island', '/massachusetts', '/vermont',
  '/new-hampshire', '/maine', '/alaska', '/hawaii',
  '/baja-california', '/baja-california-sur', '/sonora',
  '/chihuahua', '/sinaloa', '/durango',
  '/coahuila', '/nuevo-leon', '/tamaulipas',
  '/zacatecas', '/san-luis-potosi', '/nayarit', '/jalisco',
  '/aguascalientes', '/guanajuato', '/queretaro', '/hidalgo',
  '/colima', '/michoacan', '/guerrero',
  '/mexico', '/distrito-federal', '/morelos', '/puebla', '/tlaxcala',
  '/veracruz', '/oaxaca', '/chiapas',
  '/tabasco', '/campeche', '/yucatan', '/quintana-roo',
  '/alta-verapaz', '/baja-verapaz', '/chimaltenango', '/chiquimula',
  '/el-progreso', '/escuintla', '/guatemala', '/huehuetenango',
  '/izabal', '/jalapa', '/jutiapa', '/peten',
  '/quezaltenango', '/quiche', '/retalhuleu', '/sacatepequez',
  '/san-marcos', '/santa-rosa', '/solola', '/suchitepequez',
  '/totonicapan', '/zacapa',
  '/belize', '/cayo', '/corozal', '/orange-walk',
  '/stann-creek', '/toledo',
  '/atlantida', '/choluteca', '/colon', '/comayagua',
  '/copan', '/cortes', '/el-paraiso', '/francisco-morazan',
  '/gracias-a-dios', '/intibuca', '/islas-de-la-bahia', '/la-paz',
  '/lempira', '/ocotepeque', '/olancho', '/santa-barbara',
  '/valle', '/yoro', '/ahuachapan', '/cabanas',
  '/chalatenango', '/cuscatlan', '/la-libertad', '/la-paz-el-salvador',
  '/la-union', '/morazan', '/san-miguel', '/san-salvador',
  '/san-vicente', '/santa-ana', '/sonsonate', '/usulutan',
  '/boaco', '/carazo', '/chinandega', '/chontales',
  '/esteli', '/granada', '/jinotega', '/leon',
  '/madriz', '/managua', '/masaya', '/matagalpa',
  '/nueva-segovia', '/rio-san-juan', '/rivas', '/atlantico-norte',
  '/atlantico-sur', '/alajuela', '/cartago', '/guanacaste',
  '/heredia', '/limon', '/puntarenas', '/san-jose',
  '/bocas-del-toro', '/chiriqui', '/cocle', '/colon-panama',
  '/darien', '/herrera', '/los-santos', '/panama',
  '/panama-oeste', '/veraguas', '/embera', '/kuna-yala',
  '/ngobe-bugle',
  '/amazonas', '/antioquia', '/arauca', '/atlantico',
  '/bogota', '/bolivar', '/boyaca', '/caldas',
  '/caqueta', '/casanare', '/cauca', '/cesar',
  '/choco', '/cordoba', '/cundinamarca', '/guainia',
  '/guaviare', '/huila', '/la-guajira', '/magdalena',
  '/meta', '/narino', '/norte-de-santander', '/putumayo',
  '/quindio', '/risaralda', '/san-andres-y-providencia', '/santander',
  '/sucre', '/tolima', '/valle-del-cauca', '/vaupes',
  '/vichada', '/azuay', '/bolivar-ecuador', '/carchi',
  '/canar', '/chimborazo', '/cotopaxi', '/el-oro',
  '/esmeraldas', '/galapagos', '/guayas', '/imbabura',
  '/loja', '/los-rios', '/manabi', '/morona-santiago',
  '/napo', '/orellana', '/pastaza', '/pichincha',
  '/santa-elena', '/santo-domingo-de-los-tsachilas', '/sucumbios', '/tungurahua',
  '/zamora-chinchipe',
  '/amazonas-peru', '/ancash', '/apurimac', '/arequipa',
  '/ayacucho', '/cajamarca', '/callao', '/cusco',
  '/huancavelica', '/huanuco', '/ica', '/junin',
  '/la-libertad-peru', '/lambayeque', '/lima', '/lima-province',
  '/loreto', '/madre-de-dios', '/moquegua', '/pasco',
  '/piura', '/puno', '/san-martin', '/tacna',
  '/tumbes', '/ucayali', '/chuquisaca', '/cochabamba',
  '/el-beni', '/la-paz-bolivia', '/oruro', '/pando',
  '/potosi', '/santa-cruz', '/tarija',
  '/acre', '/alagoas', '/amapa', '/amazonas-brazil',
  '/bahia', '/ceara', '/distrito-federal-brazil', '/espirito-santo',
  '/goias', '/maranhao', '/mato-grosso', '/mato-grosso-do-sul',
  '/minas-gerais', '/parana', '/paraiba', '/para',
  '/pernambuco', '/piaui', '/rio-grande-do-norte', '/rio-grande-do-sul',
  '/rio-de-janeiro', '/rondonia', '/roraima', '/santa-catarina',
  '/sergipe', '/sao-paulo', '/tocantins',
  '/alto-paraguay', '/alto-parana', '/amambay', '/asuncion',
  '/boqueron', '/caaguazu', '/caazapa', '/canindeyu',
  '/central', '/concepcion', '/cordillera', '/guaira',
  '/itapua', '/misiones', '/paraguari', '/presidente-hayes',
  '/san-pedro', '/neembucu', '/artigas', '/canelones',
  '/cerro-largo', '/colonia', '/durazno', '/flores',
  '/florida-uruguay', '/lavalleja', '/maldonado', '/montevideo',
  '/paysandu', '/rivera', '/rocha', '/rio-negro',
  '/salto', '/san-jose-uruguay', '/soriano', '/tacuarembo',
  '/treinta-y-tres', '/aisen-del-general-carlos-ibanez-del-campo', '/antofagasta', '/arica-y-parinacota',
  '/atacama', '/bio-bio', '/coquimbo', '/la-araucania',
  '/libertador-general-bernardo-o-higgins', '/los-lagos', '/los-rios-chile', '/magallanes-y-antartica-chilena',
  '/maule', '/region-metropolitana-de-santiago', '/tarapaca', '/valparaiso',
  '/nuble',
  '/buenos-aires', '/catamarca', '/chaco', '/chubut',
  '/ciudad-de-buenos-aires', '/corrientes', '/cordoba-argentina', '/entre-rios',
  '/formosa', '/jujuy', '/la-pampa', '/la-rioja',
  '/mendoza', '/misiones-argentina', '/neuquen', '/rio-negro-argentina',
  '/salta', '/san-juan', '/san-luis', '/santa-cruz-argentina',
  '/santa-fe', '/santiago-del-estero', '/tierra-del-fuego', '/tucuman',
  '/amazonas-venezuela', '/anzoategui', '/apure', '/aragua',
  '/barinas', '/bolivar-venezuela', '/carabobo', '/cojedes',
  '/delta-amacuro', '/dependencias-federales', '/distrito-capital', '/falcon',
  '/guarico', '/lara', '/merida', '/miranda',
  '/monagas', '/nueva-esparta', '/portuguesa', '/sucre-venezuela',
  '/tachira', '/trujillo', '/vargas', '/yaracuy',
  '/zulia', '/barima-waini', '/cuyuni-mazaruni', '/demerara-mahaica',
  '/east-berbice-corentyne', '/essequibo-islands-west-demerara', '/mahaica-berbice', '/pomeroon-supenaam',
  '/potaro-siparuni', '/upper-demerara-berbice', '/upper-takutu-upper-essequibo', '/brokopondo',
  '/commewijne', '/coronie', '/marowijne', '/nickerie',
  '/para-suriname', '/paramaribo', '/saramacca', '/sipaliwini',
  '/wanica', '/guyane-francaise',
  '/artemisa', '/camaguey', '/ciego-de-avila', '/cienfuegos',
  '/ciudad-de-la-habana', '/granma', '/guantanamo', '/holguin',
  '/isla-de-la-juventud', '/las-tunas', '/matanzas', '/mayabeque',
  '/pinar-del-rio', '/sancti-spiritus', '/santiago-de-cuba', '/villa-clara',
  '/centre', '/grand-anse', '/l-artibonite', '/nippes',
  '/nord', '/nord-est', '/nord-ouest', '/ouest',
  '/sud', '/sud-est', '/azua', '/bahoruco',
  '/barahona', '/dajabon', '/distrito-nacional', '/duarte',
  '/el-seibo', '/elias-pina', '/espaillat', '/hato-mayor',
  '/hermanas-mirabal', '/independencia', '/la-altagracia', '/la-romana',
  '/la-vega', '/maria-trinidad-sanchez', '/monsenor-nouel', '/monte-cristi',
  '/monte-plata', '/pedernales', '/peravia', '/puerto-plata',
  '/samana', '/san-cristobal', '/san-jose-de-ocoa', '/san-juan-dominican-republic',
  '/san-pedro-de-macoris', '/sanchez-ramirez', '/santiago', '/santiago-rodriguez',
  '/santo-domingo', '/valverde', '/clarendon', '/hanover',
  '/kingston', '/manchester', '/portland', '/saint-andrew',
  '/saint-ann', '/saint-catherine', '/saint-elizabeth', '/saint-james',
  '/saint-mary', '/saint-thomas', '/trelawny', '/westmoreland',
  '/acklins', '/berry-islands', '/bimini', '/black-point',
  '/cat-island', '/central-abaco', '/central-andros', '/central-eleuthera',
  '/city-of-freeport', '/crooked-island-and-long-cay', '/east-grand-bahama', '/exuma',
  '/harbour-island', '/inagua', '/long-island', '/mangrove-cay',
  '/mayaguana', '/moore-s-island', '/new-providence', '/north-abaco',
  '/north-andros', '/north-eleuthera', '/ragged-island', '/rum-cay',
  '/san-salvador-bahamas', '/south-abaco', '/south-andros', '/south-eleuthera',
  '/spanish-wells', '/west-grand-bahama',
  '/blowing-point', '/east-end', '/george-hill', '/island-harbour',
  '/north-hill', '/north-side', '/sandy-ground', '/sandy-hill',
  '/south-hill', '/stoney-ground', '/the-farrington', '/the-quarter',
  '/the-valley', '/west-end', '/barbuda', '/redonda',
  '/saint-george-antigua-and-barbuda', '/saint-john-antigua-and-barbuda', '/saint-mary-antigua-and-barbuda', '/saint-paul-antigua-and-barbuda',
  '/saint-peter-antigua-and-barbuda', '/saint-philip-antigua-and-barbuda', '/aruba', '/christ-church',
  '/saint-andrew-barbados', '/saint-george-barbados', '/saint-james-barbados', '/saint-john-barbados',
  '/saint-joseph-barbados', '/saint-lucy', '/saint-michael', '/saint-peter-barbados',
  '/saint-philip-barbados', '/saint-thomas-barbados', '/city-of-hamilton', '/city-of-saint-george',
  '/devonshire', '/hamilton', '/paget', '/pembroke',
  '/saint-george-s', '/sandys', '/smith-s', '/southampton',
  '/warwick', '/british-virgin-islands', '/cayman-islands', '/curacao',
  '/saint-andrew-dominica', '/saint-david-dominica', '/saint-george-dominica', '/saint-john-dominica',
  '/saint-joseph-dominica', '/saint-luke', '/saint-mark-dominica', '/saint-patrick-dominica',
  '/saint-paul-dominica', '/saint-peter-dominica', '/carriacou-and-petite-martinique', '/saint-andrew-grenada',
  '/saint-david-grenada', '/saint-george-grenada', '/saint-john-grenada', '/saint-mark-grenada',
  '/saint-patrick-grenada', '/puerto-rico', '/anse-la-raye', '/castries',
  '/choiseul', '/dauphin', '/dennery', '/gros-islet',
  '/laborie', '/micoud', '/praslin', '/soufriere',
  '/vieux-fort', '/sint-maarten', '/st-martin', '/christ-church-nichola-town',
  '/saint-anne-sandy-point', '/saint-george-basseterre', '/saint-george-gingerland', '/saint-james-windward',
  '/saint-john-capesterre', '/saint-john-figtree', '/saint-mary-cayon', '/saint-paul-capesterre',
  '/saint-paul-charlestown', '/saint-peter-basseterre', '/saint-thomas-lowland', '/saint-thomas-middle-island',
  '/trinity-palmetto-point', '/charlotte', '/grenadines', '/saint-andrew-saint-vincent-and-the-grenadines',
  '/saint-david-saint-vincent-and-the-grenadines', '/saint-george-saint-vincent-and-the-grenadines', '/saint-patrick-saint-vincent-and-the-grenadines', '/arima',
  '/chaguanas', '/couva-tabaquite-talparo', '/diego-martin', '/eastern-tobago',
  '/penal-debe', '/point-fortin', '/port-of-spain', '/princes-town',
  '/rio-claro-mayaro', '/san-fernando', '/san-juan-laventille', '/sangre-grande',
  '/siparia', '/tunapuna-piarco', '/western-tobago', '/grand-turk',
  '/middle-caicos', '/north-caicos', '/providenciales-and-west-caicos', '/salt-cay',
  '/south-caicos-and-east-caicos', '/saint-croix', '/saint-john-u-s-virgin-islands', '/saint-thomas-u-s-virgin-islands',
  '/guadeloupe', '/martinique', '/bonaire',
  '/falkland-islands', '/kommune-kujalleq', '/kommuneqarfik-sermersooq', '/nationalparken',
  '/pituffik', '/qaasuitsup-kommunia', '/qeqqata-kommunia', '/saint-anthony',
  '/saint-georges', '/saint-peter', '/saint-barthelemy', '/miquelon-langlade',
  '/saint-pierre', '/austurland', '/hofuborgarsvi', '/norurland-eystra',
  '/norurland-vestra', '/reykjavik', '/suurland', '/suurnes',
  '/vestfirir', '/vesturland', '/carlow', '/cavan',
  '/clare', '/cork', '/cork-2', '/donegal',
  '/dublin', '/dun-laoghairerathdown', '/fingal', '/galway',
  '/galway-2', '/kerry', '/kildare', '/kilkenny',
  '/laoighis', '/leitrim', '/limerick', '/limerick-2',
  '/longford', '/louth', '/mayo', '/meath',
  '/monaghan', '/north-tipperary', '/offaly', '/roscommon',
  '/sligo', '/south-dublin', '/south-tipperary', '/waterford',
  '/waterford-2', '/westmeath', '/wexford', '/wicklow',
  '/saba', '/st-eustatius',
  '/hovedstaden', '/midtjylland', '/nordjylland', '/sjalland',
  '/syddanmark', '/eysturoyar', '/central-finland', '/central-ostrobothnia',
  '/finland-proper', '/kainuu', '/kymenlaakso', '/lapland',
  '/north-karelia', '/northern-ostrobothnia', '/northern-savonia', '/ostrobothnia',
  '/pirkanmaa', '/paijat-hame', '/satakunta', '/south-karelia',
  '/southern-ostrobothnia', '/southern-savonia', '/tavastia-proper', '/uusimaa',
  '/akershus', '/aust-agder', '/bouvet-island', '/buskerud',
  '/finnmark', '/hedmark', '/hordaland', '/mre-og-romsdal',
  '/nord-trndelag', '/nordland', '/oppland', '/oslo',
  '/rogaland', '/sogn-og-fjordane', '/svalbard', '/sr-trndelag',
  '/telemark', '/troms', '/vest-agder', '/vestfold',
  '/stfold', '/blekinge', '/dalarna', '/gotland',
  '/gavleborg', '/halland', '/jamtland', '/jonkoping',
  '/kalmar', '/kronoberg', '/norrbotten', '/orebro',
  '/skane', '/stockholm', '/sodermanland', '/uppsala',
  '/varmland', '/vasterbotten', '/vasternorrland', '/vastmanland',
  '/vastra-gotaland', '/ostergotland', '/brando', '/eckero',
  '/foglo', '/jomala', '/kumlinge', '/kokar',
  '/lemland', '/lumparland', '/mariehamn', '/sottunga',
  '/vardo',
  '/gibraltar', '/sark', '/isle-of-man', '/jersey',
  '/aberdeen', '/aberdeenshire', '/anglesey', '/angus',
  '/antrim', '/ards', '/argyll-and-bute', '/armagh',
  '/ballymena', '/ballymoney', '/banbridge', '/barking-and-dagenham',
  '/barnet', '/barnsley', '/bath-and-north-east-somerset', '/bedford',
  '/belfast', '/bexley', '/birmingham', '/blackburn-with-darwen',
  '/blackpool', '/blaenau-gwent', '/bolton', '/bournemouth',
  '/bracknell-forest', '/bradford', '/brent', '/bridgend',
  '/brighton-and-hove', '/bristol', '/bromley', '/buckinghamshire',
  '/bury', '/caerphilly', '/calderdale', '/cambridgeshire',
  '/camden', '/cardiff', '/carmarthenshire', '/carrickfergus',
  '/castlereagh', '/central-bedfordshire', '/ceredigion', '/cheshire-east',
  '/cheshire-west-and-chester', '/city', '/clackmannanshire', '/coleraine',
  '/conwy', '/cornwall', '/coventry', '/craigavon',
  '/croydon', '/cumbria', '/darlington', '/denbighshire',
  '/derby', '/derbyshire', '/derry', '/devon',
  '/doncaster', '/dorset', '/down', '/dudley',
  '/dumfries-and-galloway', '/dundee', '/dungannon', '/durham',
  '/ealing', '/east-ayrshire', '/east-dunbartonshire', '/east-lothian',
  '/east-renfrewshire', '/east-riding-of-yorkshire', '/east-sussex', '/edinburgh',
  '/eilean-siar', '/enfield', '/essex', '/falkirk',
  '/fermanagh', '/fife', '/flintshire', '/gateshead',
  '/glasgow', '/gloucestershire', '/greenwich', '/gwynedd',
  '/hackney', '/halton', '/halton-2', '/hammersmith-and-fulham',
  '/hampshire', '/haringey', '/harrow', '/hartlepool',
  '/havering', '/herefordshire', '/hertfordshire', '/highland',
  '/hillingdon', '/hounslow', '/inverclyde', '/isle-of-wight',
  '/isles-of-scilly', '/islington', '/kensington-and-chelsea', '/kent',
  '/kingston-upon-hull', '/kingston-upon-thames', '/kirklees', '/knowsley',
  '/lambeth', '/lancashire', '/larne', '/leeds',
  '/leicester', '/leicestershire', '/lewisham', '/limavady',
  '/lincolnshire', '/lisburn', '/liverpool', '/luton',
  '/magherafelt', '/manchester-2', '/medway', '/merseyside',
  '/merthyr-tydfil', '/merton', '/mid-ulster', '/middlesbrough',
  '/midlothian', '/milton-keynes', '/monmouthshire', '/moray',
  '/moyle', '/neath-port-talbot', '/newcastle-upon-tyne', '/newham',
  '/newport', '/newry-and-mourne', '/newtownabbey', '/norfolk',
  '/north-ayshire', '/north-down', '/north-east-lincolnshire', '/north-lanarkshire',
  '/north-lincolnshire', '/north-somerset', '/north-tyneside', '/north-yorkshire',
  '/northamptonshire', '/northumberland', '/nottingham', '/nottinghamshire',
  '/oldham', '/omagh', '/orkney', '/oxfordshire',
  '/pembrokeshire', '/perthshire-and-kinross', '/peterborough', '/plymouth',
  '/poole', '/portsmouth', '/powys', '/reading',
  '/redbridge', '/redcar-and-cleveland', '/renfrewshire', '/rhondda-cynon-taff',
  '/richmond-upon-thames', '/rochdale', '/rotherham', '/royal-borough-of-windsor-and-maidenhead',
  '/rutland', '/salford', '/sandwell', '/scottish-borders',
  '/sefton', '/sheffield', '/shetland-islands', '/shropshire',
  '/slough', '/solihull', '/somerset', '/south-ayrshire',
  '/south-gloucestershire', '/south-lanarkshire', '/south-tyneside', '/southampton-2',
  '/southend-on-sea', '/southwark', '/staffordshire', '/stirling',
  '/stockport', '/stockton-on-tees', '/stoke-on-trent', '/strabane',
  '/suffolk', '/sunderland', '/surrey', '/sutton',
  '/swansea', '/swindon', '/tameside', '/telford-and-wrekin',
  '/thurrock', '/torbay', '/torfaen', '/tower-hamlets',
  '/trafford', '/vale-of-glamorgan', '/wakefield', '/walsall',
  '/waltham-forest', '/wandsworth', '/warrington', '/warwickshire',
  '/west-berkshire', '/west-dunbartonshire', '/west-lothian', '/west-sussex',
  '/westminster', '/wigan', '/wiltshire', '/wokingham',
  '/wolverhampton', '/worcestershire', '/wrexham', '/york',
  '/antwerp', '/brussels', '/east-flanders', '/flemish-brabant',
  '/hainaut', '/liege', '/limburg-2', '/luxembourg-2',
  '/namur', '/walloon-brabant', '/west-flanders', '/baden-wurttemberg',
  '/bayern', '/berlin', '/brandenburg', '/bremen',
  '/hamburg', '/hessen', '/mecklenburg-vorpommern', '/niedersachsen',
  '/nordrhein-westfalen', '/rheinland-pfalz', '/saarland', '/sachsen',
  '/sachsen-anhalt', '/schleswig-holstein', '/thuringen', '/diekirch',
  '/grevenmacher', '/luxembourg', '/drenthe', '/flevoland',
  '/friesland', '/gelderland', '/groningen', '/limburg',
  '/noord-brabant', '/noord-holland', '/overijssel', '/utrecht',
  '/zeeland', '/zuid-holland',
  '/andorra-la-vella', '/canillo', '/encamp', '/escaldes-engordany',
  '/la-massana', '/ordino', '/sant-julia-de-loria', '/ain',
  '/aisne', '/allier', '/alpes-maritimes', '/alpes-de-haute-provence',
  '/ardennes', '/ardeche', '/ariege', '/aube',
  '/aude', '/aveyron', '/bas-rhin', '/bouches-du-rhone',
  '/calvados', '/cantal', '/charente', '/charente-maritime',
  '/cher', '/correze', '/corse-du-sud', '/creuse',
  '/cote-d-or', '/cotes-d-armor', '/deux-sevres', '/dordogne',
  '/doubs', '/drome', '/essonne', '/eure',
  '/eure-et-loir', '/finistere', '/gard', '/gers',
  '/gironde', '/haute-corse', '/haute-garonne', '/haute-loire',
  '/haute-marne', '/haute-rhin', '/haute-savoie', '/haute-saone',
  '/haute-vienne', '/hautes-alpes', '/hautes-pyrenees', '/hauts-de-seine',
  '/herault', '/ille-et-vilaine', '/indre', '/indre-et-loire',
  '/isere', '/jura', '/la-reunion', '/landes',
  '/loir-et-cher', '/loire', '/loire-atlantique', '/loiret',
  '/lot', '/lot-et-garonne', '/lozere', '/maine-et-loire',
  '/manche', '/marne', '/mayenne', '/mayotte',
  '/meurthe-et-moselle', '/meuse', '/morbihan', '/moselle',
  '/nievre', '/nord-2', '/oise', '/orne',
  '/paris-2', '/pas-de-calais', '/puy-de-dome', '/pyrenees-atlantiques',
  '/pyrenees-orientales', '/rhone', '/sarthe', '/savoie',
  '/saone-et-loire', '/seien-et-marne', '/seine-maritime', '/seine-saint-denis',
  '/somme', '/tarn', '/tarn-et-garonne', '/territoire-de-belfort',
  '/val-d-oise', '/val-de-marne', '/var', '/vaucluse',
  '/vendee', '/vienne', '/vosges', '/yonne',
  '/yvelines', '/monaco',
  '/mictlan', '/middle-earth', '/monopoly', '/moon', '/mordor-smelting',
  '/mount-olympus', '/myriad', '/naraka', '/nav',
  '/neon-void', '/nether-realm', '/new-earth', '/new-york-city',
  '/northern-lights', '/nova', '/omega-500',
  '/orun', '/paris', '/pearl', '/perfect-storm', '/planet-surface',
  '/predator', '/quidditch', '/rogers-arena', '/rollercoaster',
  '/run-it-straight', '/santas-workshop', '/sentinels', '/shadow-realm',
  '/skyscraper', '/sleigh-ride', '/snowman-village', '/soccer',
  '/sports-complex', '/star-wars', '/statue-of-liberty', '/sun-base',
  '/svarga', '/swamp-run', '/t-1000', '/table-tennis', '/takamagahara',
  '/tennis', '/the-afterlife', '/the-big-bang', '/tiangong',
  '/tidal-rush', '/tir-na-nog', '/tlalocan', '/training-ground',
  '/trampoline', '/truman', '/valhalla', '/volleyball', '/vyraj',
  '/water-slide', '/world-engine/engine', '/xibalba', '/yomi',
  '/hub', '/earth-2/ar', '/dream-engine/ar', '/hollow-earth/ar',
  '/blade-runner/ar', '/monsterverse/ar', '/ar',
];

const REALM_SET = new Set(UNIVERSAL_REALM_ROUTES);

/** True when a pathname is a 3D realm (fullscreen-default state). */
export function isUniversalRealmRoute(pathname) {
  if (typeof pathname !== 'string' || !pathname) return false;
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (REALM_SET.has(clean)) return true;
  // Dynamic god realms + AR sub-routes of a realm.
  if (clean.startsWith('/god-realm/')) return true;
  if (clean.startsWith('/ar/')) return true;
  return false;
}
