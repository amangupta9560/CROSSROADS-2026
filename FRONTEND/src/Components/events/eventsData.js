// Event Images
import event1 from '../../assets/coding.jpg';
import event2 from '../../assets/project.jpg';
import event3 from '../../assets/robo.jpg';
import event4 from '../../assets/cultural.jpg';
import event5 from '../../assets/rangoli.jpeg';
import event6 from '../../assets/food.jpg';
import event9 from '../../assets/poster.jpg';
import dramaImg from '../../assets/drama.jpg';
import event11 from '../../assets/dance.jpg';
import event12 from '../../assets/tresure.jpeg';
import event13 from '../../assets/film.jpeg';
import rockImg from '../../assets/rock.jpg';
import onlineGameImg from '../../assets/two.jpg';
import parliamentImg from '../../assets/song.jpg';
import adMadImg from '../../assets/admad.jpg';
import fashionImg from '../../assets/fashion.jpg';
import celebrityImg from '../../assets/celebrity.jpg';

// Hall of Fame Archive Images
import w1 from '../../assets/w1.jpg';
import w2 from '../../assets/w2.jpg';
import w3 from '../../assets/w3.jpg';
import w4 from '../../assets/w4.jpg';
import w5 from '../../assets/w5.jpg';
import w6 from '../../assets/w6.jpg';
import w7 from '../../assets/w7.jpg';
import w8 from '../../assets/w8.jpg';
import w9 from '../../assets/w9.jpg';
import w10 from '../../assets/w10.jpg';
import w11 from '../../assets/w11.jpg';
import w12 from '../../assets/w12.jpg';
import w13 from '../../assets/w13.jpg';
import w14 from '../../assets/w14.jpg';

// Rules PDFs
import codeRules from '../../assets/CODE.pdf';
import posterRules from '../../assets/POSTER.pdf';
import roboRules from '../../assets/ROBO.pdf';
import foodRules from '../../assets/FOOD.pdf';
import rangoliRules from '../../assets/RANGOLI.pdf';
import shortFilmRules from '../../assets/SHORT.pdf';
import treasureRules from '../../assets/TREASURE.pdf';

export const eventsList = [
  {
    id: 2,
    imageSrc: event2,
    name: 'Project Exhibition',
    category: 'Technical',
    urlSlug: 'project-exhibition',
    eventSlug: 'project-exhibition',
    dayBadge: 'Day I • Feb 05, 2027',
    startDateIso: '2027-02-05T11:00:00+05:30',
    endDateIso: '2027-02-05T14:00:00+05:30',
    details: {
      description:
        'Showcase working hardware, software, IoT, and AI prototypes (1–4 members) to industry judges and faculty visitors.',
      timing: 'Day I — Feb 05, 2027 · 11:00 AM – 2:00 PM',
      location: 'Exhibition Ground',
      judgingCriteria: 'Originality, Technical Execution, Real-World Impact, Live Demo & Presentation',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 11,
    imageSrc: event13,
    name: 'Reel Making Contest',
    category: 'Cultural',
    urlSlug: 'short-film-making',
    eventSlug: 'short-film-maker',
    dayBadge: 'Day I & II • Feb 05–06',
    startDateIso: '2027-02-05T11:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    rulesPdf: shortFilmRules,
    details: {
      description:
        'Teams of 1–2 creators shoot and edit an original campus reel or 30–60 sec short film capturing CROSSROADS live.',
      timing: 'Day I (Feb 05): 11:00 AM Onwards · Day II (Feb 06): 10:00 AM – 1:00 PM',
      location: 'Entire Campus / Block 1 Lab F',
      judgingCriteria:
        'Concept & Storytelling, Creativity & Innovation, Editing Quality, Visual Impact',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 4,
    imageSrc: event11,
    name: 'Dance Competition (Solo)',
    category: 'Cultural',
    urlSlug: 'dance-competition',
    eventSlug: 'dance-competition',
    dayBadge: 'Day I & II • 2 Rounds',
    startDateIso: '2027-02-05T14:00:00+05:30',
    endDateIso: '2027-02-06T15:00:00+05:30',
    details: {
      description:
        'Two-round solo dance battle (1 member) featuring classical, Bollywood, hip-hop, contemporary, and fusion choreography.',
      timing: 'Round I: Feb 05 (2:00 – 4:00 PM) · Round II: Feb 06 (1:00 – 3:00 PM)',
      location: 'Main Amphitheatre',
      judgingCriteria:
        'Choreography (20), Rhythm & Sync (20), Expression (20), Costume & Props (20), Stage Presence (20)',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 7,
    imageSrc: event4,
    name: 'Cultural Event (Group Dance)',
    category: 'Cultural',
    urlSlug: 'cultural-events',
    eventSlug: 'cultural-events',
    dayBadge: 'Day I & II • 2 Rounds',
    startDateIso: '2027-02-05T14:00:00+05:30',
    endDateIso: '2027-02-06T15:00:00+05:30',
    details: {
      description:
        'Electrifying two-round group dance championship (1–4 members) across folk, Bollywood, hip-hop, and fusion choreography.',
      timing: 'Round I: Feb 05 (2:00 – 4:00 PM) · Round II: Feb 06 (1:00 – 3:00 PM)',
      location: 'Main Amphitheatre',
      judgingCriteria:
        'Choreography (25), Synchronization (25), Expressions & Energy (25), Costumes & Stage Impact (25)',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 14,
    imageSrc: rockImg,
    name: 'Live Rock Musical Band',
    category: 'Cultural',
    urlSlug: 'rock-band',
    eventSlug: 'rock-band',
    dayBadge: 'Day I • Feb 05, 2027',
    startDateIso: '2027-02-05T17:30:00+05:30',
    endDateIso: '2027-02-05T19:30:00+05:30',
    details: {
      description:
        'Inter-college live musical band competition (1–6 members) igniting Day I evening with vocals, guitars, keys, and live percussion.',
      timing: 'Day I — Feb 05, 2027 · 5:30 PM – 7:30 PM',
      location: 'Main Stage / Amphitheatre',
      judgingCriteria: 'Vocal & Instrumental Tightness, Arrangement, Originality, Crowd Energy',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 3,
    imageSrc: event3,
    name: 'Robot Competition',
    category: 'Technical',
    urlSlug: 'robo-race',
    eventSlug: 'robo-race',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    rulesPdf: roboRules,
    details: {
      description:
        'Race custom robots (max 3 kg, 12V, wired/wireless) in teams of 1–4 through ramps, seesaws, slippery zones, and marble pits.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Block 3 Ground',
      judgingCriteria: 'Course Completion Speed, Obstacle Navigation, Bot Build Quality & Control',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 5,
    imageSrc: event5,
    name: 'Rangoli Competition',
    category: 'Cultural',
    urlSlug: 'rangoli-competition',
    eventSlug: 'rangoli-competition',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    rulesPdf: rangoliRules,
    details: {
      description:
        'Craft a 5x5 ft vibrant traditional or contemporary floor art rangoli in teams of 1–3 within the timed morning slot.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Amphitheatre Courtyard',
      judgingCriteria:
        'Theme Relevance, Creativity, Color Harmony, Neatness & Visual Appeal',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 6,
    imageSrc: event6,
    name: 'Food Without Fire',
    category: 'Cultural',
    urlSlug: 'food-without-fire',
    eventSlug: 'food-without-fire',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    rulesPdf: foodRules,
    details: {
      description:
        'Prepare creative no-cook dishes, healthy platters, shakes, and mocktails in teams of 1–4 without flame or electric heating.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Block 3 Corridor Area',
      judgingCriteria: 'Nutritional Value, Taste, Presentation, Cleanliness & Hygiene',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 15,
    imageSrc: parliamentImg,
    name: 'Youth Parliament',
    category: 'Cultural',
    urlSlug: 'youth-parliament',
    eventSlug: 'youth-parliament',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    details: {
      description:
        'Individual parliamentary simulation (1 member) testing diplomacy, national policy debate, rebuttal clarity, and legislative decorum.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Seminar Hall / Auditorium',
      judgingCriteria: 'Policy Knowledge, Oratory & Rebuttal, Parliamentary Decor & Diplomacy',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 9,
    imageSrc: event9,
    name: 'Poster Making',
    category: 'Technical',
    urlSlug: 'technical-poster',
    eventSlug: 'technical-poster',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    rulesPdf: posterRules,
    details: {
      description:
        'Create handmade original technical & concept posters (1–4 members) on chart paper and pitch your concept before the jury.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Block 3 304 / Stage',
      judgingCriteria:
        'Content Clarity, Visual Design & Creativity, Topic Relevance & Verbal Explanation',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 1,
    imageSrc: event1,
    name: 'Coding Competition',
    category: 'Technical',
    urlSlug: 'code-puzzle',
    eventSlug: 'code-puzzle',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    rulesPdf: codeRules,
    details: {
      description:
        'Solo algorithmic coding & debugging showdown (Python, Java, C++, or C) testing problem-solving speed and accuracy.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Block 1 Computer Lab',
      judgingCriteria: 'Test Case Pass Rate, Execution Time, Algorithmic Efficiency & Clean Code',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 16,
    imageSrc: onlineGameImg,
    name: 'Online Game Competition',
    category: 'Technical',
    urlSlug: 'online-game',
    eventSlug: 'online-game',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    details: {
      description:
        'High-intensity inter-college multiplayer esports arena (1–4 players per squad) battling through bracket knockouts and finals.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Block 1 Gaming Arena',
      judgingCriteria: 'Tournament Bracket Wins, Squad Coordination, Objective Points & Fair Play',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 12,
    imageSrc: event12,
    name: 'Treasure Hunt',
    category: 'Adventure',
    urlSlug: 'treasure-hunt',
    eventSlug: 'treasure-hunt',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    rulesPdf: treasureRules,
    details: {
      description:
        'Squad expedition (5–8 members) decoding cryptic campus trails and checkpoints. Fastest fair team claims the relic.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Entire Campus / Block 3 Ground',
      judgingCriteria: 'Checkpoint Completion Speed, Clue Accuracy, Teamwork & Fair Play',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 17,
    imageSrc: adMadImg,
    name: 'Ad-Mad Show',
    category: 'Cultural',
    urlSlug: 'ad-mad-show',
    eventSlug: 'ad-mad-show',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    details: {
      description:
        'Witty, hilarious, and inventive live advertisement pitch stage competition (1–5 members) with props and taglines.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Block 2 Stage',
      judgingCriteria: 'Creativity & Humor, Jingle/Tagline Punch, Stage Energy & Time Management',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 10,
    imageSrc: dramaImg,
    name: 'Nukkad-Natak',
    category: 'Cultural',
    urlSlug: 'nukkad-natak',
    eventSlug: 'nukkad-natak',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    details: {
      description:
        'Hard-hitting campus street theatre & social-awareness live drama performed by squads of 5–8 members.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Amphitheatre / Open Stage',
      judgingCriteria: 'Script & Social Message, Voice Projection, Coordination & Audience Connect',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 18,
    imageSrc: fashionImg,
    name: 'Fashion Show',
    category: 'Cultural',
    urlSlug: 'fashion-show',
    eventSlug: 'fashion-show',
    dayBadge: 'Day II • Feb 06, 2027',
    startDateIso: '2027-02-06T10:00:00+05:30',
    endDateIso: '2027-02-06T13:00:00+05:30',
    details: {
      description:
        'Haute couture & thematic costume runway walk (1–8 members) combining design aesthetics, poise, music & choreography.',
      timing: 'Day II — Feb 06, 2027 · 10:00 AM – 1:00 PM',
      location: 'Main Runway / Amphitheatre',
      judgingCriteria: 'Theme Originality, Costume Styling, Ramp Walk & Poise, Stage Choreography',
      organizer: 'HIET Ghaziabad',
    },
  },
  {
    id: 13,
    imageSrc: celebrityImg,
    name: 'Awards, Celebrity Night & Flower Holi',
    category: 'Ceremony',
    urlSlug: 'closing-ceremony',
    eventSlug: null,
    dayBadge: 'Day II Evening • Feb 06',
    startDateIso: '2027-02-06T16:00:00+05:30',
    endDateIso: '2027-02-06T20:00:00+05:30',
    details: {
      description:
        'Grand finale featuring the CROSSROADS Award Ceremony (4:00–5:00 PM), Celebrity Night & Flower Holi (5:00–8:00 PM), followed by festive Dinner.',
      timing: 'Feb 06, 2027 · Awards 4:00 PM · Celebrity Night & Flower Holi 5:00–8:00 PM · Dinner 8:00 PM',
      location: 'Main Ground / Amphitheatre',
      judgingCriteria: 'Based on cumulative podium finishes across official festival arenas',
      organizer: 'HIET Ghaziabad',
    },
  },
];

export const winnersList = [
  {
    id: 1,
    imageSrc: w1,
    name: 'CROSSROADS Champions Podium — Overall Trophy Felicitations',
    edition: 'Past Edition Highlight',
  },
  {
    id: 2,
    imageSrc: w2,
    name: 'Project Exhibition Winning Hardware Team with Faculty Jury',
    edition: 'Technical Arena',
  },
  {
    id: 3,
    imageSrc: w3,
    name: 'Code Puzzle Top Algorithm Finisher Receiving Merit Certificate',
    edition: 'Coding Arena',
  },
  {
    id: 4,
    imageSrc: w4,
    name: 'Robo Race Track Champions Showcasing Custom Bot Chassis',
    edition: 'Robotics Arena',
  },
  {
    id: 5,
    imageSrc: w5,
    name: 'Technical Poster Presentation Winning Innovators at HIET Block 3',
    edition: 'Design & Research',
  },
  {
    id: 6,
    imageSrc: w6,
    name: 'Amphitheatre Cultural Night Dance Competition Awardees',
    edition: 'Cultural Arena',
  },
  {
    id: 7,
    imageSrc: w7,
    name: 'Amphitheatre Cultural Stage & Finale Honours',
    edition: 'Main Stage Night',
  },
  {
    id: 8,
    imageSrc: w8,
    name: 'Rangoli Art Competition Nature-Theme Winners Display',
    edition: 'Fine Arts Arena',
  },
  {
    id: 9,
    imageSrc: w9,
    name: 'Food Without Fire Culinary Creativity Prize Distribution',
    edition: 'Culinary Arena',
  },
  {
    id: 10,
    imageSrc: w10,
    name: 'Campus Treasure Hunt Winning Squad Celebrating Final Checkpoint',
    edition: 'Adventure Arena',
  },
  {
    id: 11,
    imageSrc: w11,
    name: 'Short Film Making Directors Receiving Storytelling Honours',
    edition: 'Media & Cinema',
  },
  {
    id: 12,
    imageSrc: w12,
    name: 'Departmental Merit & Academic Excellence Award Recipients',
    edition: 'Closing Ceremony',
  },
  {
    id: 13,
    imageSrc: w13,
    name: 'HIET Director and HODs Honouring Inter-College Squads',
    edition: 'Leadership Council',
  },
  {
    id: 14,
    imageSrc: w14,
    name: 'Team Tech Fusion Closing Ceremony Group Photograph at Amphitheatre',
    edition: 'Festival Closing',
  },
];

export const CATEGORY_BADGE_MAP = {
  Technical: 'bg-[#C69B43] text-[#080D0B]',
  Cultural: 'bg-[#B86B35] text-[#FFF7E2]',
  Adventure: 'bg-[#243D2C] text-[#E8C574] border border-[#C69B43]/60',
  Ceremony: 'bg-[#E8C574] text-[#080D0B]',
};
