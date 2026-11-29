const EVENT_CATALOG = {
  'code-puzzle': {
    id: 'code-puzzle',
    name: 'Code Puzzle',
    category: 'Technical',
    teamSizeRule: 'Individual (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Feb 05, 2027 · 10:00 AM – 2:00 PM',
    venue: 'Block 1 Computer Lab',
    description: '20-minute algorithmic coding & debugging sprint across Python, Java, C++, etc.'
  },
  'project-exhibition': {
    id: 'project-exhibition',
    name: 'Project Exhibition',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 05, 2027 · 10:00 AM – 2:00 PM',
    venue: 'Exhibition Ground',
    description: 'Working hardware, software, and AI prototypes showcased before judges.'
  },
  'robo-race': {
    id: 'robo-race',
    name: 'Robo Race',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 05, 2027 · 10:00 AM – 2:00 PM',
    venue: 'Block 3 Ground',
    description: 'Wired/wireless obstacle-course robots (max 3 kg, 12V) navigating ramps and pits.'
  },
  'technical-poster': {
    id: 'technical-poster',
    name: 'Technical Poster Presentation',
    category: 'Technical',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 05, 2027 · 10:00 AM – 2:00 PM',
    venue: 'Block 3 304 / Stage',
    description: 'Handmade original technical posters on chart paper without printouts.'
  },
  'dance-competition': {
    id: 'dance-competition',
    name: 'Dance Competition (Solo)',
    category: 'Cultural',
    teamSizeRule: 'Solo (1 Member)',
    minSize: 1,
    maxSize: 1,
    timing: 'Feb 05, 2027 · 2:00 PM – 4:00 PM',
    venue: 'Amphitheatre',
    description: 'Solo choreography across classical, Bollywood, hip-hop, contemporary & freestyle.'
  },
  'cultural-events': {
    id: 'cultural-events',
    name: 'Cultural Events (Group Dance)',
    category: 'Cultural',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 · 2:00 PM – 4:00 PM',
    venue: 'Amphitheatre',
    description: 'High-energy group dance routines, folk, and fusion choreography.'
  },
  'rangoli-competition': {
    id: 'rangoli-competition',
    name: 'Rangoli Competition',
    category: 'Cultural',
    teamSizeRule: '1 – 3 Members',
    minSize: 1,
    maxSize: 3,
    timing: 'Feb 05, 2027 · 10:00 AM onwards',
    venue: 'Amphitheatre',
    description: '5x5 ft floor art restricted strictly to the Nature theme (1.5 hrs).'
  },
  'food-without-fire': {
    id: 'food-without-fire',
    name: 'Food Without Fire',
    category: 'Cultural',
    teamSizeRule: '1 – 4 Members',
    minSize: 1,
    maxSize: 4,
    timing: 'Feb 06, 2027 · 10:00 AM – 2:00 PM',
    venue: 'Block 3 Corridor Area',
    description: 'Flameless gourmet dishes, salads, mocktails & culinary presentation.'
  },
  'short-film-maker': {
    id: 'short-film-maker',
    name: 'Short Film Maker',
    category: 'Cultural',
    teamSizeRule: '1 – 2 Members',
    minSize: 1,
    maxSize: 2,
    timing: 'Feb 06, 2027 · 10:00 AM – 2:00 PM',
    venue: 'Block 1 Lab F',
    description: '30–60 sec original short film shot and edited entirely on campus.'
  },
  'nukkad-natak': {
    id: 'nukkad-natak',
    name: 'Nukkad Natak',
    category: 'Cultural',
    teamSizeRule: '5 – 8 Members',
    minSize: 5,
    maxSize: 8,
    timing: 'Feb 06, 2027 · 2:00 PM – 4:00 PM',
    venue: 'Amphitheatre / Open Stage',
    description: 'Impactful street theatre & social-awareness live drama on campus.'
  },
  'treasure-hunt': {
    id: 'treasure-hunt',
    name: 'Treasure Hunt',
    category: 'Adventure',
    teamSizeRule: '5 – 8 Members',
    minSize: 5,
    maxSize: 8,
    timing: 'Feb 06, 2027 · 11:00 AM – 2:00 PM',
    venue: 'Entire Campus / Block 3 Ground',
    description: 'Campus-wide cryptic clue expedition across timed checkpoints.'
  }
};

module.exports = { EVENT_CATALOG };
