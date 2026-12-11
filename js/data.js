// Game content: name pools, clubs, trainers, sponsors, facilities, scout odds.
// Famous footballers and clubs appear under deliberately altered names; no real names,
// photos or likenesses are used.

// [name, nationality, position, stars, age]
export const STARS = [
  ["K. Mbappo", "FRA", "CF", 7, 25], ["E. Haalund", "NOR", "CF", 7, 24], ["Vinicios Jr.", "BRA", "LWF", 7, 24],
  ["J. Bellinghan", "ENG", "AMF", 7, 21], ["K. De Bruyna", "BEL", "CMF", 7, 33], ["Rodry", "ESP", "DMF", 7, 28],
  ["H. Kaine", "ENG", "CF", 7, 31], ["L. Messo", "ARG", "RWF", 7, 37], ["M. Salha", "EGY", "RWF", 6, 32],
  ["R. Lewandowsky", "POL", "CF", 6, 36], ["C. Ronalda", "POR", "CF", 6, 39], ["Pedry", "ESP", "CMF", 6, 22],
  ["L. Yamel", "ESP", "RWF", 6, 17], ["F. Wirtsch", "GER", "AMF", 6, 21], ["J. Musiola", "GER", "AMF", 6, 21],
  ["B. Sakka", "ENG", "RWF", 6, 23], ["M. Odegardd", "NOR", "AMF", 6, 26], ["D. Ryce", "ENG", "DMF", 6, 25],
  ["V. van Dijke", "NED", "CB", 6, 33], ["W. Salibo", "FRA", "CB", 6, 23], ["R. Dyas", "POR", "CB", 6, 27],
  ["A. Rudigger", "GER", "CB", 5, 31], ["T. Alexander-Arnot", "ENG", "RB", 6, 26], ["A. Hakimy", "MAR", "RB", 6, 26],
  ["T. Hernandes", "FRA", "LB", 5, 27], ["A. Davyes", "CAN", "LB", 5, 24], ["J. Kimich", "GER", "RB", 6, 29],
  ["T. Courtoys", "BEL", "GK", 6, 32], ["Alissun", "BRA", "GK", 6, 32], ["G. Donnarumo", "ITA", "GK", 6, 25],
  ["M. Ter Stegan", "GER", "GK", 6, 32], ["E. Martines", "ARG", "GK", 5, 32], ["L. Martinaz", "ARG", "CF", 6, 27],
  ["V. Osimhem", "NGA", "CF", 6, 26], ["K. Kvaratshelia", "GEO", "LWF", 6, 23], ["P. Fodden", "ENG", "AMF", 6, 24],
  ["B. Silvo", "POR", "AMF", 6, 30], ["B. Fernandas", "POR", "AMF", 6, 30], ["M. Rashfort", "ENG", "LWF", 5, 27],
  ["H. Sun", "KOR", "LWF", 6, 32], ["A. Griezmenn", "FRA", "SS", 6, 33], ["A. Isaak", "SWE", "CF", 6, 25],
  ["O. Watkens", "ENG", "CF", 5, 28], ["C. Palmar", "ENG", "AMF", 6, 22], ["N. Kantey", "FRA", "DMF", 5, 33],
  ["F. Valverda", "URU", "CMF", 6, 26], ["E. Camaveenga", "FRA", "CMF", 5, 22], ["A. Tchouameny", "FRA", "DMF", 5, 24],
  ["L. Modrik", "CRO", "CMF", 6, 39], ["J. Frimpung", "NED", "RB", 5, 24], ["X. Simmons", "NED", "LWF", 5, 21],
  ["N. Williems", "ESP", "LWF", 6, 22], ["D. Olmu", "ESP", "AMF", 5, 26], ["A. Lukman", "NGA", "LWF", 5, 27],
  ["M. Olysee", "FRA", "RWF", 5, 23], ["J. Alvares", "ARG", "CF", 6, 24], ["Enzo Fernandas", "ARG", "CMF", 5, 23],
  ["A. Mac Alister", "ARG", "CMF", 6, 26], ["M. Caicedu", "ECU", "DMF", 5, 23], ["D. Nunyez", "URU", "CF", 5, 25],
  ["C. Gackpo", "NED", "LWF", 5, 25], ["J. Gvardiel", "CRO", "CB", 6, 22], ["M. de Licht", "NED", "CB", 5, 25],
  ["K. Koulibali", "SEN", "CB", 5, 33], ["M. Maignon", "FRA", "GK", 5, 29], ["J. Oblack", "SVN", "GK", 6, 32],
  ["Y. Bonou", "MAR", "GK", 5, 33], ["Ederzon", "BRA", "GK", 6, 31], ["R. Leau", "POR", "LWF", 6, 25],
  ["P. Dybalo", "ARG", "SS", 5, 31], ["Neimar", "BRA", "LWF", 6, 32], ["R. Mahrex", "ALG", "RWF", 5, 33],
  ["S. Manet", "SEN", "LWF", 5, 32], ["S. Guirassi", "GUI", "CF", 5, 28], ["V. Gyokeris", "SWE", "CF", 6, 26],
  ["N. Jacksen", "SEN", "CF", 5, 23], ["K. Walkker", "ENG", "RB", 5, 34], ["J. Stonnes", "ENG", "CB", 5, 30],
  ["M. Ugartte", "URU", "DMF", 5, 23], ["F. de Jongh", "NED", "CMF", 6, 27], ["I. Gundogen", "GER", "CMF", 5, 34],
  ["B. Barkola", "FRA", "LWF", 5, 22], ["W. Zaire-Emeri", "FRA", "CMF", 5, 18], ["A. Guller", "TUR", "AMF", 5, 19],
  ["K. Mainu", "ENG", "CMF", 5, 19], ["A. Garnachio", "ARG", "LWF", 5, 20], ["Endrik", "BRA", "CF", 5, 18],
  ["P. Cubarzi", "ESP", "CB", 5, 17], ["J. Grealesh", "ENG", "LMF", 5, 29], ["F. Chiesu", "ITA", "RMF", 5, 27],
  ["N. Barella", "ITA", "CMF", 6, 27], ["S. Tonalli", "ITA", "DMF", 5, 24], ["H. Calhanoglou", "TUR", "DMF", 5, 30],
];

// Legends: historic greats as prime-age snapshots, renamed.
export const LEGENDS = [
  ["D. Maradano", "ARG", "AMF"], ["Pelle", "BRA", "CF"], ["J. Cruyf", "NED", "SS"], ["Z. Zidanne", "FRA", "AMF"],
  ["R. Ronaldu", "BRA", "CF"], ["Ronaldinyo", "BRA", "AMF"], ["T. Henri", "FRA", "CF"], ["P. Maldinni", "ITA", "CB"],
  ["F. Beckenbauar", "GER", "CB"], ["F. Cannavarro", "ITA", "CB"], ["A. Pirlow", "ITA", "DMF"], ["Xavy", "ESP", "CMF"],
  ["A. Iniestra", "ESP", "CMF"], ["S. Gerard", "ENG", "CMF"], ["F. Lampart", "ENG", "CMF"], ["D. Beckhem", "ENG", "RMF"],
  ["P. Scholles", "ENG", "CMF"], ["R. Carlus", "BRA", "LB"], ["Kafu", "BRA", "RB"], ["G. Buffonn", "ITA", "GK"],
  ["O. Kahan", "GER", "GK"], ["P. Schmeichal", "DEN", "GK"], ["M. van Bastun", "NED", "CF"], ["R. Gullitt", "NED", "AMF"],
  ["E. Cantonna", "FRA", "SS"], ["G. Batistutta", "ARG", "CF"], ["A. Shevchenkko", "UKR", "CF"], ["D. Drogbo", "CIV", "CF"],
  ["S. Eto'oh", "CMR", "CF"], ["G. Weeah", "LBR", "CF"], ["Kakka", "BRA", "AMF"], ["R. Baggo", "ITA", "SS"],
  ["F. Toti", "ITA", "SS"], ["L. Feego", "POR", "RWF"], ["Rivaldu", "BRA", "LWF"], ["C. Puyoll", "ESP", "CB"],
  ["R. Ferdinandd", "ENG", "CB"], ["N. Vidik", "SRB", "CB"], ["C. Makelelle", "FRA", "DMF"], ["P. Vierra", "FRA", "DMF"],
  ["T. Krooz", "GER", "CMF"], ["W. Rooni", "ENG", "SS"], ["Z. Ibrahimovik", "SWE", "CF"], ["I. Casilles", "ESP", "GK"],
];

// Nicknamed big clubs used for rivals in the upper tiers.
export const BIG_CLUBS = ["Man Blue", "Man Red", "Merseyside Red", "London Blue", "North London", "Madrid Chamartin",
  "Madrid Rojiblanco", "Catalunya FC", "Bavaria Munchen", "Dortmund Gelb", "Milano Rossoneri", "Milano Nerazzurri",
  "Torino Bianconeri", "Napoli Azzurri", "Paris Rouge", "Lisboa Encarnado", "Porto Dragao", "Amsterdam Ajacied"];

export const FIRST = ["Adrian", "Bruno", "Carlo", "Dario", "Elias", "Felix", "Goran", "Hugo", "Ivan", "Jonas",
  "Kofi", "Luca", "Mateo", "Nils", "Omar", "Pavel", "Rafa", "Samuel", "Tomas", "Victor", "Yusuf",
  "Emre", "Kwame", "Diego", "Anton", "Malik", "Teo", "Ruben", "Sergio", "Idris", "Brian", "Dennis", "Kevin", "Otieno"];
export const LAST = ["Varga", "Lindqvist", "Moreau", "Okafor", "Petrov", "Quintero", "Rossi", "Sato", "Tanner",
  "Ulloa", "Vidal", "Weller", "Yilmaz", "Zoric", "Brandt", "Kovac", "Mensah", "Novak", "Ortega",
  "Haddad", "Ferro", "Galan", "Holm", "Achebe", "Duarte", "Laine", "Castell", "Mbeki", "Sorensen", "Albu",
  "Wanyama", "Odhiambo", "Kariuki", "Mutua", "Silva", "Keller", "Dumont", "Herrera"];
export const NATIONS = ["ENG", "ESP", "FRA", "GER", "ITA", "NED", "POR", "BRA", "ARG", "NGA", "GHA", "KEN", "JPN", "SWE", "CRO", "TUR"];
export const TOWNS = ["Harbor", "Millbrook", "Stonebridge", "Ashford", "Redcliff", "Northgate", "Elmwood",
  "Kingsport", "Riverside", "Oakhaven", "Westmere", "Larkfield", "Brackwater", "Fenwick"];
export const SUFFIX = ["United", "City", "Athletic", "Rovers", "FC", "Town", "Wanderers", "Albion"];

// Playing styles per position group; each moves the player differently in the match engine.
// push: metres further forward (own frame) when attacking; press: extra pressing urge.
export const STYLES = {
  "Goal Poacher": { pos: ["CF", "SS"], push: 6, press: 0 },
  "Target Man": { pos: ["CF"], push: 0, press: 0 },
  "Fox in the Box": { pos: ["CF", "SS"], push: 4, press: 0 },
  "Prolific Winger": { pos: ["LWF", "RWF", "LMF", "RMF"], push: 4, press: 0 },
  "Roaming Flank": { pos: ["LWF", "RWF", "LMF", "RMF"], push: 2, press: 0.5 },
  "Creative Playmaker": { pos: ["AMF", "SS", "CMF"], push: 2, press: 0 },
  "Hole Player": { pos: ["AMF", "CMF"], push: 5, press: 0 },
  "Box-to-Box": { pos: ["CMF", "DMF"], push: 4, press: 1 },
  "Anchor Man": { pos: ["DMF"], push: -4, press: 0 },
  "Destroyer": { pos: ["DMF", "CB"], push: -2, press: 1.5 },
  "Orchestrator": { pos: ["DMF", "CMF"], push: 0, press: 0 },
  "Build-up Defender": { pos: ["CB"], push: 1, press: 0 },
  "Offensive Full-back": { pos: ["LB", "RB"], push: 8, press: 0 },
  "Defensive Full-back": { pos: ["LB", "RB"], push: -3, press: 0.5 },
  "Offensive Goalkeeper": { pos: ["GK"], push: 0, press: 0 },
  "Defensive Goalkeeper": { pos: ["GK"], push: 0, press: 0 },
};

// Special traits (designed for this game, not taken from any other). Each has a match effect.
export const TRAITS = {
  "Late-Game Specialist": "Attack +10% after the 75th minute",
  "Elite Finisher": "Converts shots on target more often",
  "Big-Match Keeper": "Goalkeeping +6 against stronger opponents",
  "Defensive Organiser": "Every defender gains +3 Defence",
  "Captain's Influence": "Every teammate gains +2 Teamwork",
  "Counter-Attack Style": "Team runs forward faster after winning the ball",
};

export const TRAINING = {
  attack: { name: "Attack", keys: ["atk", "set"] },
  defence: { name: "Defence", keys: ["def"] },
  speed: { name: "Speed", keys: ["spd"] },
  physical: { name: "Physical", keys: ["phy"] },
  technique: { name: "Technique", keys: ["tec"] },
  teamwork: { name: "Teamwork", keys: ["twk"] },
  goalkeeping: { name: "Goalkeeping", keys: ["gk"] },
};
export const TRAINER_COND = [
  { type: "group", value: "fw", label: "Forwards" }, { type: "group", value: "mf", label: "Midfielders" },
  { type: "group", value: "df", label: "Defenders" }, { type: "group", value: "gk", label: "Goalkeepers" },
  { type: "age", value: "young", label: "Age 23 or under" }, { type: "age", value: "veteran", label: "Age 29 or over" },
  { type: "tall", value: 185, label: "185 cm or taller" },
];

// Scout tiers. Odds are star → probability and are shown to the player before scouting.
export const SCOUTS = {
  free: { name: "Free Contact", item: "free", odds: { 1: .55, 2: .35, 3: .10 } },
  standard: { name: "Standard Contact", item: "standard", cost: { credits: 1_500_000 }, odds: { 2: .35, 3: .40, 4: .20, 5: .05 } },
  gold: { name: "Gold Contact", item: "gold", cost: { stars: 30 }, odds: { 4: .45, 5: .37, 6: .15, 7: .03 } },
  platinum: { name: "Platinum Contact", item: "platinum", cost: { stars: 60 }, odds: { 5: .50, 6: .38, 7: .12 } },
  young: { name: "Youngstar Scout", item: "young", cost: { stars: 40 }, odds: { 3: .40, 4: .40, 5: .17, 6: .03 }, young: true },
  legend: { name: "Legend Scout", item: "legend", cost: { stars: 120 }, odds: { 6: .70, 7: .30 }, legend: true },
};

// Hometown buildings. lv 0 = not built. cost[i] = price to reach level i+1; time = matches to build.
export const FACILITIES = {
  stadium: { name: "Stadium", max: 7, cost: [0, 2e6, 6e6, 15e6, 35e6, 70e6, 120e6], start: 1,
    effect: lv => `${STADIUM_CAP[lv - 1]?.toLocaleString() ?? 0} seats` },
  training: { name: "Training Facility", max: 8, cost: [0, 1e6, 3e6, 7e6, 14e6, 25e6, 40e6, 60e6], start: 2,
    effect: lv => `${lv} training slots · +${lv * 3}% growth` },
  medical: { name: "Medical Centre", max: 5, cost: [1e6, 3e6, 8e6, 18e6, 35e6], start: 1,
    effect: lv => `+${lv * 4} fitness per matchday · kit every ${7 - lv} matches` },
  scouting: { name: "Scouting Agency", max: 5, cost: [1.5e6, 4e6, 10e6, 22e6, 45e6], start: 0,
    effect: lv => `+${lv * 10}% top-rarity odds · free contact every ${10 - lv} matches` },
  academy: { name: "Youth Academy", max: 5, cost: [2e6, 5e6, 12e6, 25e6, 50e6], start: 0,
    effect: lv => `${lv} prospect${lv > 1 ? "s" : ""} every 6 matches · ${2 + lv} places` },
  office: { name: "Club Office", max: 5, cost: [1e6, 3e6, 8e6, 18e6, 35e6], start: 1,
    effect: lv => `Sponsor income +${lv * 10}%` },
  fanclub: { name: "Fan Club", max: 5, cost: [8e5, 2.5e6, 6e6, 14e6, 30e6], start: 0,
    effect: lv => `Supporters grow +${lv * 2}% per win` },
};
export const STADIUM_CAP = [3000, 8000, 15000, 25000, 40000, 60000, 80000];
export const STADIUM_NAMES = ["Local Ground", "Community Stadium", "Professional Stadium", "Regional Arena",
  "National Stadium", "International Stadium", "Elite Arena"];

export const SPONSORS = ["Voltline Energy", "Nimbus Air", "Kestrel Motors", "Aurora Mobile", "Quantum Bank",
  "Helix Sportswear", "Solaris Drinks", "Orbit Telecom", "Granite Insurance", "Pulse Gaming"];

export const SHOP = [
  { id: "recovery", name: "Recovery Kit", desc: "+35 fitness for one player", price: { credits: 300_000 } },
  { id: "standard", name: "Standard Contact", desc: "One standard scout", price: { credits: 1_500_000 } },
  { id: "trainer", name: "Trainer", desc: "A random 2–4★ trainer", price: { credits: 2_000_000 } },
  { id: "gold", name: "Gold Contact", desc: "One gold scout (4★+)", price: { stars: 30 } },
  { id: "limit", name: "Limit Break", desc: "+3 to every ability limit of one player", price: { stars: 50 } },
  { id: "stars", name: "50 Stars", desc: "Premium currency for credits", price: { credits: 10_000_000 } },
];

export const GOAL_EVENT = [ // season goal milestones ("Goal Rush" event)
  { goals: 10, reward: { free: 2 }, label: "2 Free Contacts" },
  { goals: 25, reward: { standard: 1, recovery: 2 }, label: "Standard Contact + 2 Recovery Kits" },
  { goals: 40, reward: { gold: 1 }, label: "Gold Contact" },
  { goals: 60, reward: { limit: 1, stars: 30 }, label: "Limit Break + 30 Stars" },
];
