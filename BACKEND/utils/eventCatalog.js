const EVENT_CATALOG = {
  'project-exhibition': {
    id: 'project-exhibition',
    name: 'Project Exhibition',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 05, 2027 (Day 1) · 11:00 AM – 2:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Working hardware, software, and AI prototypes showcased before judges.'
  },
  'code-puzzle': {
    id: 'code-puzzle',
    name: 'Coding Competition',
    category: 'Technical',
    teamSizeRule: 'Individual (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Algorithmic coding & debugging challenge across Python, Java, C++, and C.'
  },
  'robo-race': {
    id: 'robo-race',
    name: 'Robot Competition',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Wired/wireless obstacle-course robots (max 3 kg, 12V) navigating ramps and pits.'
  },
  'technical-poster': {
    id: 'technical-poster',
    name: 'Poster Making',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Handmade original posters presenting innovative technical & sustainability concepts.'
  },
  'online-game': {
    id: 'online-game',
    name: 'Online Game Competition (E-Sports)',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'High-stakes collegiate E-Sports & competitive multiplayer gaming tournament.'
  },
  'short-film-maker': {
    id: 'short-film-maker',
    name: 'Reel Making Contest',
    category: 'Cultural',
    teamSizeRule: '1 – 2 Members',
    minSize: 1,
    maxSize: 2,
    timing: 'Day 1: Feb 05, 11:00 AM Onwards · Day 2: Feb 06, 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'On-campus reel & short-video storytelling sprint shot and edited live across both days.'
  },
  'rangoli-competition': {
    id: 'rangoli-competition',
    name: 'Rangoli Competition',
    category: 'Cultural',
    teamSizeRule: '1 – 3 Members',
    minSize: 1,
    maxSize: 3,
    timing: 'Feb 05, 2027 (Day 1, Post-Inaugural) · 11:00 AM – 2:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: '5x5 ft vibrant floor art crafted right after Inauguration (11:00 AM – 2:00 PM).'
  },
  'dance-competition': {
    id: 'dance-competition',
    name: 'Dance Competition (Solo)',
    category: 'Cultural',
    teamSizeRule: 'Solo (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Day 1: Feb 05, 2:00–4:00 PM & Day 2: Feb 06, 1:00–3:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Solo choreography showcase across classical, Bollywood, hip-hop & freestyle on both Day 1 & Day 2.'
  },
  'cultural-events': {
    id: 'cultural-events',
    name: 'Cultural Event (Group Dance)',
    category: 'Cultural',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Day 1: Feb 05, 2:00–4:00 PM & Day 2: Feb 06, 1:00–3:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Group dance championship featuring synchronized choreography, folk & fusion on both Day 1 & Day 2.'
  },
  'rock-band': {
    id: 'rock-band',
    name: 'Live Rock Musical Band',
    category: 'Cultural',
    teamSizeRule: '1 – 6 Members',
    minSize: 1,
    maxSize: 6,
    timing: 'Feb 05, 2027 (Day 1) · 5:30 PM – 7:30 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Electrifying live rock musical band competition with vocals, guitars, keys & percussion.'
  },
  'food-without-fire': {
    id: 'food-without-fire',
    name: 'Food Without Fire',
    category: 'Cultural',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Flameless gourmet dishes, salads, mocktails & creative culinary presentation.'
  },
  'youth-parliament': {
    id: 'youth-parliament',
    name: 'Youth Parliament',
    category: 'Cultural',
    teamSizeRule: 'Individual (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Structured parliamentary policy debate, governance simulation & rebuttal rounds.'
  },
  'ad-mad-show': {
    id: 'ad-mad-show',
    name: 'Ad-Mad Show',
    category: 'Cultural',
    teamSizeRule: '1 – 5 Members',
    minSize: 1,
    maxSize: 5,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Humorous, witty & high-energy conceptual brand advertisement pitch on stage.'
  },
  'nukkad-natak': {
    id: 'nukkad-natak',
    name: 'Nukkad-Natak',
    category: 'Cultural',
    teamSizeRule: '5 – 8 Members',
    minSize: 5,
    maxSize: 8,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Impactful street theatre & social-awareness live drama performed unamplified on campus.'
  },
  'fashion-show': {
    id: 'fashion-show',
    name: 'Fashion Show',
    category: 'Cultural',
    teamSizeRule: '1 – 8 Members',
    minSize: 1,
    maxSize: 8,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Thematic couture, confidence, choreography & sustainable runway presentation.'
  },
  'treasure-hunt': {
    id: 'treasure-hunt',
    name: 'Treasure Hunt',
    category: 'Adventure',
    teamSizeRule: '5 – 8 Members',
    minSize: 5,
    maxSize: 8,
    timing: 'Feb 06, 2027 (Day 2) · 10:00 AM – 1:00 PM',
    venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
    description: 'Campus-wide cryptic clue expedition across timed outdoor checkpoints.'
  }
};

module.exports = { EVENT_CATALOG };
