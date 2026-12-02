const EVENT_CATALOG = {
  'project-exhibition': {
    id: 'project-exhibition',
    name: 'Project Exhibition',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 05, 2027 (Day I) · 11:00 AM – 2:00 PM',
    venue: 'Exhibition Ground',
    description: 'Working hardware, software, and AI prototypes showcased before judges.'
  },
  'code-puzzle': {
    id: 'code-puzzle',
    name: 'Coding Competition',
    category: 'Technical',
    teamSizeRule: 'Individual (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Block 1 Computer Lab',
    description: 'Algorithmic coding & debugging challenge across Python, Java, C++, and C.'
  },
  'robo-race': {
    id: 'robo-race',
    name: 'Robot Competition',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Block 3 Ground',
    description: 'Wired/wireless obstacle-course robots (max 3 kg, 12V) navigating ramps and pits.'
  },
  'technical-poster': {
    id: 'technical-poster',
    name: 'Poster Making',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Block 3 304 / Stage',
    description: 'Handmade original posters presenting innovative technical & sustainability concepts.'
  },
  'online-game': {
    id: 'online-game',
    name: 'Online Game Competition',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Block 1 Lab Arena',
    description: 'High-stakes collegiate esports & competitive multiplayer gaming tournament.'
  },
  'dance-competition': {
    id: 'dance-competition',
    name: 'Dance Competition (Solo)',
    category: 'Cultural',
    teamSizeRule: 'Solo (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Round I: Feb 05, 2:00–4:00 PM · Round II: Feb 06, 1:00–3:00 PM',
    venue: 'Main Amphitheatre',
    description: 'Two-round solo choreography showcase across classical, Bollywood, hip-hop & freestyle.'
  },
  'cultural-events': {
    id: 'cultural-events',
    name: 'Cultural Event (Group Dance)',
    category: 'Cultural',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Round I: Feb 05, 2:00–4:00 PM · Round II: Feb 06, 1:00–3:00 PM',
    venue: 'Main Amphitheatre',
    description: 'Two-round group dance championship featuring synchronized choreography, folk & fusion.'
  },
  'rock-band': {
    id: 'rock-band',
    name: 'Live Rock Musical Band',
    category: 'Cultural',
    teamSizeRule: '1 – 6 Members',
    minSize: 1,
    maxSize: 6,
    timing: 'Feb 05, 2027 (Day I) · 5:30 PM – 7:30 PM',
    venue: 'Main Stage / Amphitheatre',
    description: 'Electrifying live rock musical band competition with vocals, guitars, keys & percussion.'
  },
  'short-film-maker': {
    id: 'short-film-maker',
    name: 'Reel Making Contest',
    category: 'Cultural',
    teamSizeRule: '1 – 2 Members',
    minSize: 1,
    maxSize: 2,
    timing: 'Day I: Feb 05, 11:00 AM Onwards · Day II: Feb 06, 10:00 AM – 1:00 PM',
    venue: 'Entire Campus / Block 1 Lab F',
    description: 'On-campus reel & short-video storytelling sprint shot and edited live across fest venues.'
  },
  'rangoli-competition': {
    id: 'rangoli-competition',
    name: 'Rangoli Competition',
    category: 'Cultural',
    teamSizeRule: '1 – 3 Members',
    minSize: 1,
    maxSize: 3,
    timing: 'Feb 05, 2027 (Day I, Post-Inaugural) · 11:00 AM – 2:00 PM',
    venue: 'Amphitheatre Courtyard',
    description: '5x5 ft vibrant floor art crafted right after Inauguration (11:00 AM – 2:00 PM).'
  },
  'food-without-fire': {
    id: 'food-without-fire',
    name: 'Food Without Fire',
    category: 'Cultural',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Block 3 Corridor Area',
    description: 'Flameless gourmet dishes, salads, mocktails & creative culinary presentation.'
  },
  'youth-parliament': {
    id: 'youth-parliament',
    name: 'Youth Parliament',
    category: 'Cultural',
    teamSizeRule: 'Individual (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Seminar Hall / Auditorium',
    description: 'Structured parliamentary policy debate, governance simulation & rebuttal rounds.'
  },
  'ad-mad-show': {
    id: 'ad-mad-show',
    name: 'Ad-Mad Show',
    category: 'Cultural',
    teamSizeRule: '1 – 5 Members',
    minSize: 1,
    maxSize: 5,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Block 2 Stage',
    description: 'Humorous, witty & high-energy conceptual brand advertisement pitch on stage.'
  },
  'nukkad-natak': {
    id: 'nukkad-natak',
    name: 'Nukkad-Natak',
    category: 'Cultural',
    teamSizeRule: '5 – 8 Members',
    minSize: 5,
    maxSize: 8,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Amphitheatre / Open Stage',
    description: 'Impactful street theatre & social-awareness live drama performed unamplified on campus.'
  },
  'fashion-show': {
    id: 'fashion-show',
    name: 'Fashion Show',
    category: 'Cultural',
    teamSizeRule: '1 – 8 Members',
    minSize: 1,
    maxSize: 8,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Main Runway / Amphitheatre',
    description: 'Thematic couture, confidence, choreography & sustainable runway presentation.'
  },
  'treasure-hunt': {
    id: 'treasure-hunt',
    name: 'Treasure Hunt',
    category: 'Adventure',
    teamSizeRule: '5 – 8 Members',
    minSize: 5,
    maxSize: 8,
    timing: 'Feb 06, 2027 (Day II) · 10:00 AM – 1:00 PM',
    venue: 'Entire Campus / Block 3 Ground',
    description: 'Campus-wide cryptic clue expedition across timed outdoor checkpoints.'
  }
};

module.exports = { EVENT_CATALOG };
