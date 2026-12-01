import {
  Apple,
  Award,
  Code,
  Cpu,
  Crown,
  Film,
  Gamepad2,
  Guitar,
  Landmark,
  Lightbulb,
  Map,
  Megaphone,
  Music,
  Palette,
  PartyPopper,
  PenTool,
  Trophy,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

export const SCHEDULE_DATA = {
  'Day 1': [
    {
      time: '10:00 AM',
      title: 'Inauguration',
      description:
        'Official opening of CROSSROADS 2027 with dignitaries, lamp lighting, and keynote address.',
      category: 'ceremony',
      icon: Trophy,
      duration: '1 hr',
      venue: 'Main Amphitheatre',
    },
    {
      time: '11:00 AM – 2:00 PM',
      title: 'Project Exhibition',
      description:
        'Showcase working hardware, software, IoT, and AI prototypes (1–4 members) before the jury.',
      category: 'technical',
      icon: Lightbulb,
      duration: '3 hrs',
      venue: 'Exhibition Ground',
    },
    {
      time: '11:00 AM Onwards',
      title: 'Reel Making Contest',
      description:
        'Campus-wide short video & reel production kick-off (1–2 members); shoot and edit original content across the fest.',
      category: 'cultural',
      icon: Film,
      duration: 'Day I & Day II',
      venue: 'Entire Campus / Block 1 Lab F',
    },
    {
      time: '2:00 PM – 4:00 PM',
      title: 'Cultural Event (Dance Competition) – Round 1',
      description:
        'Solo & Group Dance preliminary showcase across classical, Bollywood, hip-hop, folk, and fusion choreography.',
      category: 'cultural',
      icon: Music,
      duration: '2 hrs',
      venue: 'Main Amphitheatre',
    },
    {
      time: '4:00 PM – 5:00 PM',
      title: 'Academics Award Ceremony',
      description:
        'Honoring academic toppers, scholars, and meritorious student achievements across HIET departments.',
      category: 'ceremony',
      icon: Award,
      duration: '1 hr',
      venue: 'Main Amphitheatre',
    },
    {
      time: '5:30 PM – 7:30 PM',
      title: 'Live Rock Musical Band Competition',
      description:
        'High-decibel inter-college live rock band showdown with live vocals, guitars, keys, and percussion.',
      category: 'entertainment',
      icon: Guitar,
      duration: '2 hrs',
      venue: 'Main Stage / Amphitheatre',
    },
  ],
  'Day 2': [
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Robot Competition',
      description:
        'Compete with wired/wireless robots (max 3 kg, 12V) across ramps, seesaws, and obstacle tracks.',
      category: 'robotics',
      icon: Cpu,
      duration: '3 hrs',
      venue: 'Block 3 Ground',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Rangoli Competition',
      description:
        'Create a vibrant 5x5 ft themed floor art rangoli in teams of 1–3 within the morning competition window.',
      category: 'cultural',
      icon: Palette,
      duration: '3 hrs',
      venue: 'Amphitheatre Courtyard',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Food Without Fire',
      description:
        'Flameless culinary challenge crafting gourmet dishes, salads, and mocktails judged on taste and hygiene.',
      category: 'cultural',
      icon: Apple,
      duration: '3 hrs',
      venue: 'Block 3 Corridor Area',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Youth Parliament',
      description:
        'Structured parliamentary policy debate, resolution drafting, and live delegate deliberation.',
      category: 'cultural',
      icon: Landmark,
      duration: '3 hrs',
      venue: 'Seminar Hall / Auditorium',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Poster Making',
      description:
        'Handmade original chart posters on technical and social-innovation themes (1–4 members).',
      category: 'technical',
      icon: PenTool,
      duration: '3 hrs',
      venue: 'Block 3 304 / Stage',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Coding Competition',
      description:
        'Solo algorithmic problem-solving & debugging contest across Python, Java, C++, and C.',
      category: 'technical',
      icon: Code,
      duration: '3 hrs',
      venue: 'Block 1 Computer Lab',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Online Game Competition',
      description:
        'Collegiate multiplayer esports & tactical gaming showdown (1–4 players per squad).',
      category: 'technical',
      icon: Gamepad2,
      duration: '3 hrs',
      venue: 'Block 1 Gaming Arena',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Treasure Hunt',
      description:
        'Squad-based cryptic clue expedition (5–8 members) racing across campus checkpoints.',
      category: 'adventure',
      icon: Map,
      duration: '3 hrs',
      venue: 'Entire Campus / Block 3 Ground',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Reel Making Contest',
      description:
        'Day 2 continuation, final reel editing & jury submission for on-campus short video creators.',
      category: 'cultural',
      icon: Film,
      duration: '3 hrs',
      venue: 'Block 1 Lab F',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Ad-Mad Show',
      description:
        'Witty, creative live advertisement pitch & brand parody performance by teams of 1–5 members.',
      category: 'cultural',
      icon: Megaphone,
      duration: '3 hrs',
      venue: 'Block 2 Stage',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Nukkad-Natak',
      description:
        'Hard-hitting campus street theatre & social-awareness live drama by squads of 5–8 members.',
      category: 'cultural',
      icon: Users,
      duration: '3 hrs',
      venue: 'Amphitheatre / Open Stage',
    },
    {
      time: '10:00 AM – 1:00 PM',
      title: 'Fashion Show',
      description:
        'Thematic couture runway showcase judged on poise, styling, theme coherence & stage presence.',
      category: 'cultural',
      icon: Crown,
      duration: '3 hrs',
      venue: 'Main Runway / Amphitheatre',
    },
    {
      time: '1:00 PM – 3:00 PM',
      title: 'Cultural Event (Dance Competition) – Round II',
      description:
        'Grand Finale round of Solo & Group Dance finalists battling for top podium honors.',
      category: 'cultural',
      icon: Music,
      duration: '2 hrs',
      venue: 'Main Amphitheatre',
    },
    {
      time: '4:00 PM – 5:00 PM',
      title: 'Award Ceremony',
      description:
        'Grand prize distribution honoring winners, rolling trophies, certificates & special mentions.',
      category: 'ceremony',
      icon: Trophy,
      duration: '1 hr',
      venue: 'Main Amphitheatre',
    },
    {
      time: '5:00 PM – 8:00 PM',
      title: 'Celebrity Night & Flower Holi',
      description:
        'Grand evening celebration featuring live star performances and an exuberant campus Flower Holi.',
      category: 'entertainment',
      icon: PartyPopper,
      duration: '3 hrs',
      venue: 'Main Ground / Amphitheatre',
    },
    {
      time: '8:00 PM onwards',
      title: 'Dinner',
      description:
        'Festive closing dinner and celebration gathering for participants, faculty, and organizers.',
      category: 'general',
      icon: UtensilsCrossed,
      duration: 'Ongoing',
      venue: 'College Dining Area',
    },
  ],
};

export const CATEGORY_THEME = {
  ceremony: {
    badge: 'bg-[#C69B43]/15 border-[#E8C574]/55 text-[#E8C574]',
    accentText: 'text-[#E8C574]',
    ringGlow: 'shadow-[0_0_24px_rgba(232,197,116,0.3)]',
    gem: 'bg-gradient-to-br from-[#F3D98C] via-[#C69B43] to-[#946221]',
  },
  technical: {
    badge: 'bg-emerald-950/75 border-emerald-400/45 text-emerald-300',
    accentText: 'text-emerald-300',
    ringGlow: 'shadow-[0_0_24px_rgba(52,211,153,0.22)]',
    gem: 'bg-gradient-to-br from-emerald-300 via-emerald-500 to-emerald-800',
  },
  robotics: {
    badge: 'bg-[#B86B35]/20 border-[#E59B5D]/55 text-[#F2B57E]',
    accentText: 'text-[#F2B57E]',
    ringGlow: 'shadow-[0_0_24px_rgba(184,107,53,0.3)]',
    gem: 'bg-gradient-to-br from-[#F4B47B] via-[#B86B35] to-[#6E3613]',
  },
  cultural: {
    badge: 'bg-amber-950/75 border-amber-400/50 text-amber-300',
    accentText: 'text-amber-300',
    ringGlow: 'shadow-[0_0_24px_rgba(251,191,36,0.24)]',
    gem: 'bg-gradient-to-br from-amber-300 via-amber-500 to-amber-800',
  },
  entertainment: {
    badge: 'bg-rose-950/70 border-rose-400/45 text-rose-300',
    accentText: 'text-rose-300',
    ringGlow: 'shadow-[0_0_24px_rgba(251,113,133,0.24)]',
    gem: 'bg-gradient-to-br from-rose-300 via-rose-500 to-rose-800',
  },
  adventure: {
    badge: 'bg-lime-950/75 border-lime-400/45 text-lime-300',
    accentText: 'text-lime-300',
    ringGlow: 'shadow-[0_0_24px_rgba(163,230,53,0.24)]',
    gem: 'bg-gradient-to-br from-lime-300 via-lime-500 to-lime-800',
  },
  general: {
    badge: 'bg-[#182B20]/85 border-[#C69B43]/35 text-[#E8DFC8]/85',
    accentText: 'text-[#E8DFC8]',
    ringGlow: 'shadow-[0_0_18px_rgba(198,155,67,0.18)]',
    gem: 'bg-gradient-to-br from-[#D7C69C] via-[#8E7D58] to-[#3B3A32]',
  },
};
