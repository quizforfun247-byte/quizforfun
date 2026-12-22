import type { EuropeanClubEntry } from "../types/quizpulse";

export const EUROPEAN_LEAGUES = [
  "Bundesliga",
  "La Liga",
  "Ligue 1",
  "Premier League",
  "Serie A",
] as const;

export const EUROPEAN_CLUBS_DATA: EuropeanClubEntry[] = [
  // Bundesliga (Germany) — 10 clubs A–Z
  {
    id: "bayern-munich", name: "Bayern Munich", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1900, colors: "Red & White", city: "Munich", nickname: "Der FCB / Die Roten", stadium: "Allianz Arena",
    nameOrigin: "Named after Bavaria ('Bayern' in German) and the host city Munich.",
    summary: "Germany's most decorated club with record Bundesliga titles and multiple European Cups.",
  },
  {
    id: "bayer-leverkusen", name: "Bayer 04 Leverkusen", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1904, colors: "Red & Black", city: "Leverkusen", nickname: "Die Werkself", stadium: "BayArena",
    nameOrigin: "Founded by employees of the Bayer pharmaceutical company in 1904.",
    summary: "Completed the historic unbeaten Bundesliga double under Xabi Alonso in 2023–24.",
  },
  {
    id: "borussia-dortmund", name: "Borussia Dortmund", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1909, colors: "Black & Yellow", city: "Dortmund", nickname: "BVB / Die Schwarzgelben", stadium: "Signal Iduna Park",
    nameOrigin: "Borussia is Latin for Prussia, borrowed from the local Borussia brewery.",
    summary: "Famous for the Yellow Wall and 1997 Champions League triumph over Juventus.",
  },
  {
    id: "borussia-monchengladbach", name: "Borussia Mönchengladbach", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1900, colors: "Green, White & Black", city: "Mönchengladbach", nickname: "Die Fohlen", stadium: "Borussia-Park",
    nameOrigin: "Uses the Latin 'Borussia' (Prussia) plus the Rhineland city name.",
    summary: "Dominated German football in the 1970s with five league titles and two UEFA Cups.",
  },
  {
    id: "eintracht-frankfurt", name: "Eintracht Frankfurt", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1899, colors: "Red, Black & White", city: "Frankfurt", nickname: "Die Adler", stadium: "Deutsche Bank Park",
    nameOrigin: "'Eintracht' translates to 'harmony' or 'concord' in German.",
    summary: "Founding Bundesliga member and two-time UEFA Cup / Europa League winner.",
  },
  {
    id: "hamburger-sv", name: "Hamburger SV", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1887, colors: "Blue, White & Black", city: "Hamburg", nickname: "Die Rothosen", stadium: "Volksparkstadion",
    nameOrigin: "Abbreviation for Hamburger Sport-Verein (Hamburg Sports Club).",
    summary: "1983 European Cup winners who stayed in the Bundesliga continuously until 2018.",
  },
  {
    id: "koln", name: "1. FC Köln", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1948, colors: "Red & White", city: "Cologne", nickname: "Die Geißböcke", stadium: "RheinEnergieStadion",
    nameOrigin: "First (1.) Football Club of Cologne ('Köln'); mascot goat Hennes.",
    summary: "Won the inaugural 1963–64 Bundesliga championship.",
  },
  {
    id: "schalke-04", name: "FC Schalke 04", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1904, colors: "Royal Blue & White", city: "Gelsenkirchen", nickname: "Die Königsblauen", stadium: "Veltins-Arena",
    nameOrigin: "Named after the Schalke district of Gelsenkirchen and founding year 1904.",
    summary: "Historic Ruhr club, seven-time German champions and 1997 UEFA Cup winners.",
  },
  {
    id: "stuttgart", name: "VfB Stuttgart", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1893, colors: "White & Red", city: "Stuttgart", nickname: "Die Schwaben", stadium: "MHPArena",
    nameOrigin: "VfB stands for Verein für Bewegungsspiele (Club for Movement Games).",
    summary: "Five-time German champions with a renowned youth academy.",
  },
  {
    id: "werder-bremen", name: "Werder Bremen", league: "Bundesliga", country: "Germany", flag: "🇩🇪",
    founded: 1899, colors: "Green & White", city: "Bremen", nickname: "Die Grün-Weißen", stadium: "Weserstadion",
    nameOrigin: "'Werder' is a German geographic word for a river island or embankment.",
    summary: "Four-time Bundesliga winners with iconic eras under Otto Rehhagel and Thomas Schaaf.",
  },

  // La Liga (Spain) — 10 clubs A–Z
  {
    id: "athletic-bilbao", name: "Athletic Club (Bilbao)", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1898, colors: "Red & White", city: "Bilbao", nickname: "Los Leones", stadium: "San Mamés",
    nameOrigin: "Anglicized spelling 'Athletic' reflects British dockworkers and students who brought football.",
    summary: "Never relegated from La Liga and renowned for its Basque-only recruitment tradition.",
  },
  {
    id: "atletico-madrid", name: "Atlético Madrid", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1903, colors: "Red, White & Blue", city: "Madrid", nickname: "Los Colchoneros", stadium: "Riyadh Air Metropolitano",
    nameOrigin: "Founded by Basque students in Madrid as a youth branch of Athletic Club.",
    summary: "Spain's third-most decorated league side with 11 La Liga titles and fierce Madrid derby rivalry.",
  },
  {
    id: "barcelona", name: "FC Barcelona", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1899, colors: "Blaugrana (Blue & Garnet)", city: "Barcelona", nickname: "Barça / Culers", stadium: "Spotify Camp Nou",
    nameOrigin: "Named after Catalonia's capital; club motto 'Més que un club' (More than a club).",
    summary: "Pioneered tiki-taka football via La Masia, winning five Champions League crowns.",
  },
  {
    id: "deportivo-la-coruna", name: "Deportivo de La Coruña", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1906, colors: "Blue & White", city: "A Coruña", nickname: "Super Depor", stadium: "Riazor",
    nameOrigin: "From 'Deportivo' (sporting) and the Galician port city A Coruña.",
    summary: "Shocked Spain to win the 1999–2000 La Liga title during the Super Depor era.",
  },
  {
    id: "espanyol", name: "RCD Espanyol", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1900, colors: "Blue & White", city: "Barcelona", nickname: "Los Periquitos", stadium: "RCDE Stadium",
    nameOrigin: "Chosen as 'Sociedad Española de Football' to signify founding by Spanish nationals.",
    summary: "Co-founder of La Liga with four Copa del Rey titles and Barcelona derby heritage.",
  },
  {
    id: "real-betis", name: "Real Betis", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1907, colors: "Green & White", city: "Seville", nickname: "Los Verdiblancos", stadium: "Benito Villamarín",
    nameOrigin: "Betis comes from Baetis, the Roman name for Seville's Guadalquivir River; 'Real' granted by King Alfonso XIII.",
    summary: "1935 La Liga winners known for passionate support and the Seville derby.",
  },
  {
    id: "real-madrid", name: "Real Madrid", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1902, colors: "All White", city: "Madrid", nickname: "Los Blancos", stadium: "Santiago Bernabéu",
    nameOrigin: "King Alfonso XIII bestowed the royal title 'Real' and crown emblem in 1920.",
    summary: "Record 15-time European Cup / Champions League winners and FIFA Club of the 20th Century.",
  },
  {
    id: "real-sociedad", name: "Real Sociedad", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1909, colors: "Blue & White", city: "San Sebastián", nickname: "La Real / Txuri-urdin", stadium: "Reale Arena",
    nameOrigin: "Literally 'Royal Society', granted royal patronage by Alfonso XIII in 1910.",
    summary: "Back-to-back La Liga champions in 1981 and 1982 from the Basque Country.",
  },
  {
    id: "sevilla", name: "Sevilla FC", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1890, colors: "White & Red", city: "Seville", nickname: "Los Nervionenses", stadium: "Ramón Sánchez Pizjuán",
    nameOrigin: "Named after Andalusia's capital city, founded by Scottish expatriates on Burns Night.",
    summary: "All-time record 7-time UEFA Europa League / UEFA Cup champions.",
  },
  {
    id: "valencia", name: "Valencia CF", league: "La Liga", country: "Spain", flag: "🇪🇸",
    founded: 1919, colors: "White & Black", city: "Valencia", nickname: "Los Che", stadium: "Mestalla",
    nameOrigin: "Named after the Mediterranean port city; bat on crest honors King James I's legend.",
    summary: "Six-time La Liga winners and back-to-back Champions League finalists (2000, 2001).",
  },

  // Ligue 1 (France) — 10 clubs A–Z
  {
    id: "as-monaco", name: "AS Monaco", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1924, colors: "Red & White", city: "Monaco", nickname: "Les Monégasques", stadium: "Stade Louis II",
    nameOrigin: "Association Sportive de Monaco, representing the sovereign principality in French leagues.",
    summary: "Eight-time French champions famous for diagonal kits and developing superstars like Henry and Mbappé.",
  },
  {
    id: "as-saint-etienne", name: "AS Saint-Étienne", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1919, colors: "Green & White", city: "Saint-Étienne", nickname: "Les Verts", stadium: "Stade Geoffroy-Guichard",
    nameOrigin: "Originated from employees of the Casino grocery chain in Saint-Étienne.",
    summary: "Won 10 French league titles, dominating the 1960s and 1970s.",
  },
  {
    id: "fc-nantes", name: "FC Nantes", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1943, colors: "Yellow & Green", city: "Nantes", nickname: "Les Canaris", stadium: "Stade de la Beaujoire",
    nameOrigin: "Named after the Loire port city; yellow colors came from founder's horse-racing silks.",
    summary: "Eight-time Ligue 1 winners famed for 'jeu à la nantaise' fluid passing.",
  },
  {
    id: "girondins-bordeaux", name: "Girondins de Bordeaux", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1881, colors: "Navy Blue & White", city: "Bordeaux", nickname: "Les Girondins", stadium: "Matmut Atlantique",
    nameOrigin: "Named after the historic Gironde department and French Revolution faction.",
    summary: "Six-time French champions whose alumni include Zinedine Zidane and Jean Tigana.",
  },
  {
    id: "lille-osc", name: "LOSC Lille", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1944, colors: "Red & White", city: "Lille", nickname: "Les Dogues", stadium: "Stade Pierre-Mauroy",
    nameOrigin: "Lille Olympique Sporting Club, created from a 1944 merger of two Lille clubs.",
    summary: "Four-time French champions who upset PSG to win Ligue 1 in 2020–21.",
  },
  {
    id: "nice", name: "OGC Nice", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1904, colors: "Red & Black", city: "Nice", nickname: "Les Aiglons", stadium: "Allianz Riviera",
    nameOrigin: "Olympique Gymnaste Club de Nice, starting as a gymnastics society.",
    summary: "Won four French league titles in the golden 1950s era.",
  },
  {
    id: "olympique-lyonnais", name: "Olympique Lyonnais", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1950, colors: "White, Red & Blue", city: "Lyon", nickname: "Les Gones", stadium: "Groupama Stadium",
    nameOrigin: "Adopted 'Olympique' honoring ancient ideals when splitting from Lyon OU.",
    summary: "Won a record seven consecutive Ligue 1 titles (2002–2008).",
  },
  {
    id: "olympique-marseille", name: "Olympique de Marseille", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1899, colors: "White & Sky Blue", city: "Marseille", nickname: "OM / Les Phocéens", stadium: "Stade Vélodrome",
    nameOrigin: "Combines 'Olympique' with the ancient Phocaean Greek roots of Marseille.",
    summary: "First and iconic French club to lift the UEFA Champions League (1993).",
  },
  {
    id: "psg", name: "Paris Saint-Germain", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1970, colors: "Blue, Red & White", city: "Paris", nickname: "PSG / Les Parisiens", stadium: "Parc des Princes",
    nameOrigin: "Merged Paris FC and Stade Saint-Germain (named after Saint-Germain-en-Laye).",
    summary: "France's record Ligue 1 champions with 12+ league titles and global star power.",
  },
  {
    id: "stade-de-reims", name: "Stade de Reims", league: "Ligue 1", country: "France", flag: "🇫🇷",
    founded: 1931, colors: "Red & White", city: "Reims", nickname: "Les Rouges et Blancs", stadium: "Stade Auguste-Delaune",
    nameOrigin: "'Stade' reflects traditional French multi-sport club naming in the Champagne city.",
    summary: "Pioneered French European glory, reaching the first European Cup final in 1956.",
  },

  // Premier League (England) — 10 clubs A–Z
  {
    id: "arsenal", name: "Arsenal", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1886, colors: "Red & White", city: "London", nickname: "The Gunners", stadium: "Emirates Stadium",
    nameOrigin: "Formed by munitions workers at the Royal Arsenal factory in Woolwich.",
    summary: "13-time English champions famed for the unbeaten 2003–04 'Invincibles' season.",
  },
  {
    id: "aston-villa", name: "Aston Villa", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1874, colors: "Claret & Blue", city: "Birmingham", nickname: "The Villans", stadium: "Villa Park",
    nameOrigin: "Founded by members of the Villa Cross Wesleyan Chapel in Aston, Birmingham.",
    summary: "Founding Football League member and 1982 European Cup winners.",
  },
  {
    id: "chelsea", name: "Chelsea", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1905, colors: "Royal Blue & White", city: "London", nickname: "The Blues", stadium: "Stamford Bridge",
    nameOrigin: "Named after the neighbouring metropolitan borough of Chelsea rather than Fulham.",
    summary: "Two-time Champions League winners who transformed modern Premier League competition.",
  },
  {
    id: "everton", name: "Everton", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1878, colors: "Royal Blue & White", city: "Liverpool", nickname: "The Toffees", stadium: "Goodison Park / Bramley-Moore",
    nameOrigin: "Originally St Domingo FC, renamed after the Everton district of Liverpool in 1879.",
    summary: "Nine-time English champions with the most seasons spent in England's top flight.",
  },
  {
    id: "leeds-united", name: "Leeds United", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1919, colors: "All White", city: "Leeds", nickname: "The Whites", stadium: "Elland Road",
    nameOrigin: "Adopted 'United' when reformed after Leeds City's liquidation to unite the city.",
    summary: "Three-time English champions led by Don Revie's legendary 1960s–70s side.",
  },
  {
    id: "liverpool", name: "Liverpool", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1892, colors: "All Red", city: "Liverpool", nickname: "The Reds", stadium: "Anfield",
    nameOrigin: "Founded by Anfield landlord John Houlding after Everton vacated the stadium.",
    summary: "England's most successful European club with six European Cup / Champions League titles.",
  },
  {
    id: "manchester-city", name: "Manchester City", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1880, colors: "Sky Blue & White", city: "Manchester", nickname: "The Citizens", stadium: "Etihad Stadium",
    nameOrigin: "Began as St Mark's (West Gorton) and Ardwick before becoming Manchester City in 1894.",
    summary: "Won the 2023 continental Treble and four consecutive Premier League titles under Guardiola.",
  },
  {
    id: "manchester-united", name: "Manchester United", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1878, colors: "Red, White & Black", city: "Manchester", nickname: "The Red Devils", stadium: "Old Trafford",
    nameOrigin: "Founded as Newton Heath LYR railway club; rescued and renamed Manchester United in 1902.",
    summary: "Record 20-time English league champions and 1999 Treble winners under Sir Alex Ferguson.",
  },
  {
    id: "newcastle-united", name: "Newcastle United", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1892, colors: "Black & White", city: "Newcastle", nickname: "The Magpies", stadium: "St James' Park",
    nameOrigin: "Created by the 1892 merger of Newcastle East End and Newcastle West End.",
    summary: "Four-time English champions famed for passionate Tyneside support and Alan Shearer.",
  },
  {
    id: "tottenham-hotspur", name: "Tottenham Hotspur", league: "Premier League", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    founded: 1882, colors: "White & Navy", city: "London", nickname: "Spurs", stadium: "Tottenham Hotspur Stadium",
    nameOrigin: "Named after Sir Henry Percy ('Harry Hotspur'), medieval nobleman immortalized by Shakespeare.",
    summary: "First British club to win a major European trophy (1963 Cup Winners' Cup) and 1961 Double winners.",
  },

  // Serie A (Italy) — 10 clubs A–Z
  {
    id: "ac-milan", name: "AC Milan", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1899, colors: "Red & Black", city: "Milan", nickname: "I Rossoneri", stadium: "San Siro",
    nameOrigin: "English-founded as Milan Foot-Ball and Cricket Club, retaining the English spelling 'Milan'.",
    summary: "Seven-time European champions, second only to Real Madrid in European Cup history.",
  },
  {
    id: "as-roma", name: "AS Roma", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1927, colors: "Crimson & Gold", city: "Rome", nickname: "I Giallorossi", stadium: "Stadio Olimpico",
    nameOrigin: "Associazione Sportiva Roma; crest features the Roman wolf (Lupa Capitolina) and Romulus & Remus.",
    summary: "Three-time Serie A champions immortalized by Francesco Totti.",
  },
  {
    id: "bologna", name: "Bologna FC 1909", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1909, colors: "Red & Blue", city: "Bologna", nickname: "I Rossoblù", stadium: "Stadio Renato Dall'Ara",
    nameOrigin: "Named after the university city of Bologna and its founding year 1909.",
    summary: "Seven-time Italian champions known historically as the team that made the world tremble.",
  },
  {
    id: "fiorentina", name: "ACF Fiorentina", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1926, colors: "Purple & White", city: "Florence", nickname: "La Viola", stadium: "Stadio Artemio Franchi",
    nameOrigin: "Adjective 'Fiorentina' meaning Florentine; famous purple kit reportedly born from a wash mix-up.",
    summary: "Two-time Serie A champions and first Italian club to reach a European Cup final (1957).",
  },
  {
    id: "genoa", name: "Genoa CFC", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1893, colors: "Red & Navy", city: "Genoa", nickname: "Il Grifone", stadium: "Stadio Luigi Ferraris",
    nameOrigin: "Founded as Genoa Cricket & Athletic Club by Britons; uses the English spelling 'Genoa'.",
    summary: "Italy's oldest active football club and nine-time Serie A champions.",
  },
  {
    id: "inter-milan", name: "Inter Milan", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1908, colors: "Black & Blue", city: "Milan", nickname: "I Nerazzurri", stadium: "San Siro",
    nameOrigin: "Split from AC Milan as 'Internazionale' to welcome foreign players alongside Italians.",
    summary: "Never relegated from Serie A; won Italy's only men's Treble in 2010 under Mourinho.",
  },
  {
    id: "juventus", name: "Juventus", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1897, colors: "Black & White Stripes", city: "Turin", nickname: "La Vecchia Signora", stadium: "Allianz Stadium",
    nameOrigin: "Latin word 'iuventus' meaning 'youth', chosen by Turin high-school student founders.",
    summary: "Record 36-time Serie A champions and first club to win all three original UEFA trophies.",
  },
  {
    id: "lazio", name: "SS Lazio", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1900, colors: "Sky Blue & White", city: "Rome", nickname: "I Biancocelesti", stadium: "Stadio Olimpico",
    nameOrigin: "Named after the broader Lazio region rather than Rome, with sky blue honoring Greek Olympics.",
    summary: "Two-time Serie A champions and winners of the final Cup Winners' Cup (1999).",
  },
  {
    id: "napoli", name: "SSC Napoli", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1926, colors: "Azure Blue & White", city: "Naples", nickname: "Gli Azzurri", stadium: "Stadio Diego Armando Maradona",
    nameOrigin: "Società Sportiva Calcio Napoli, representing southern Italy's largest city.",
    summary: "Transformed into legends by Diego Maradona's Scudetti (1987, 1990) and 2023 title.",
  },
  {
    id: "torino", name: "Torino FC", league: "Serie A", country: "Italy", flag: "🇮🇹",
    founded: 1906, colors: "Maroon (Granata)", city: "Turin", nickname: "Il Toro", stadium: "Stadio Olimpico Grande Torino",
    nameOrigin: "Named after Turin ('Torino'); crest bull ('Toro') is the city's medieval symbol.",
    summary: "Seven-time Serie A champions remembered eternally for the Grande Torino Superga tragedy (1949).",
  },
];
