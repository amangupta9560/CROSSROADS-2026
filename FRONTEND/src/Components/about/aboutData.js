import {
  Award,
  Layers,
  Music,
  Palette,
  Rocket,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Users2,
  Zap,
} from 'lucide-react';

import imgDance from '../../assets/ai-events/solo-dance.jpg';
import imgRangoli from '../../assets/ai-events/rangoli-competition.jpg';
import imgProject from '../../assets/ai-events/project-exhibition.jpg';
import imgTreasure from '../../assets/ai-events/treasure-hunt.jpg';

export const aboutStats = [
  {
    icon: Sparkles,
    label: 'Annual Events',
    value: '17',
    numericTarget: 17,
    prefix: '',
    suffix: '',
    formatComma: false,
    tag: '26–27 FEB 2027',
  },
  {
    icon: Award,
    label: 'Prize Pool (Up to ₹3 Lakh Cash)',
    value: '₹3 Lakh+',
    numericTarget: 3,
    prefix: '₹',
    suffix: ' Lakh+',
    formatComma: false,
    tag: 'CASH PRIZES',
  },
  {
    icon: TrendingUp,
    label: 'Campuses Joining',
    value: '100+',
    numericTarget: 100,
    prefix: '',
    suffix: '+',
    formatComma: false,
    tag: 'ALL INDIA',
  },
  {
    icon: Users2,
    label: 'Campus Footfall',
    value: '5,000',
    numericTarget: 5000,
    prefix: '',
    suffix: '',
    formatComma: true,
    tag: 'FOOTFALL',
  },
];

export const uniqueFeatures = [
  {
    icon: Rocket,
    rune: 'PILLAR 01',
    title: 'Zero Registration Fees',
    desc: '100% free participation across every track so talent—not budgets—decides who steps onto the CROSSROADS 2k27 stage.',
  },
  {
    icon: Users,
    rune: 'PILLAR 02',
    title: '100+ Campuses Competing',
    desc: 'Technocrats, UG & PG scholars, school students, performers, artists, and gamers uniting under one campus banner.',
  },
  {
    icon: Sparkles,
    rune: 'PILLAR 03',
    title: '20+ Years of HIET Legacy',
    desc: 'Hosted since 2004 by Hi-Tech Institute of Engineering & Technology Ghaziabad with thriving alumni and industry networks.',
  },
  {
    icon: Trophy,
    rune: 'PILLAR 04',
    title: '₹3 Lakh+ Cash Prize Pool',
    desc: 'Winners earn up to ₹3 Lakh in cash prizes, rolling trophies, and verifiable merit certificates across all 17 CROSSROADS 2k27 events.',
  },
  {
    icon: Zap,
    rune: 'PILLAR 05',
    title: 'Innovation Meets Culture',
    desc: 'From Coding, Robotics, and Project Exhibition to Reel Making, Rangoli, Live Rock Band, and Street Theatre across both days.',
  },
  {
    icon: Music,
    rune: 'PILLAR 06',
    title: 'Awards & Celebrity Night',
    desc: 'Two unforgettable days culminating in Grand Awards Ceremony, Celebrity Night performances, and festive closing dinner.',
  },
];

// Aligned strictly to the unified Master Schedule sequence (Innovation & Coding first)
export const eventTypes = [
  {
    category: 'Innovation, Coding & E-Sports',
    badge: '05 EVENTS',
    chamber: 'TECHNICAL & E-SPORTS TRACKS',
    image: imgProject,
    events: [
      'Project Exhibition (Day 1)',
      'Coding Competition (Day 2)',
      'Robot Competition (Day 2)',
      'Poster Making (Day 2)',
      'Online Game Competition — E-Sports (Day 2)',
    ],
  },
  {
    category: 'Media, Fine Arts & Culinary',
    badge: '03 EVENTS',
    chamber: 'CREATIVE COURTYARD & STUDIO',
    image: imgRangoli,
    events: [
      'Reel Making Contest (Day 1 & Day 2)',
      'Rangoli Competition (Day 1 Post-Inaugural)',
      'Food Without Fire (Day 2)',
    ],
  },
  {
    category: 'Music, Dance & Runway Stage',
    badge: '04 EVENTS',
    chamber: 'PERFORMING & RAMP ARENA',
    image: imgDance,
    events: [
      'Dance Competition (Solo — Day 1 & Day 2)',
      'Cultural Event (Group Dance — Day 1 & Day 2)',
      'Live Rock Musical Band (Day 1 Evening)',
      'Fashion Show (Day 2)',
    ],
  },
  {
    category: 'Oratory, Drama, Adventure & Finale',
    badge: '05 EVENTS',
    chamber: 'STAGE, CAMPUS & FINALE',
    image: imgTreasure,
    events: [
      'Youth Parliament (Day 2)',
      'Ad-Mad Show (Day 2)',
      'Nukkad-Natak (Day 2)',
      'Treasure Hunt (Day 2)',
      'Awards & Celebrity Night (Day 2 Evening)',
    ],
  },
];

export const participantCategories = [
  {
    label: 'Technocrats',
    desc: 'Coders, AI builders, robotics teams & E-Sports competitors driving technical excellence',
  },
  {
    label: 'UG Scholars',
    desc: 'Undergraduate innovators and performers across B.Tech, BCA, BBA, B.Com & allied degrees',
  },
  {
    label: 'PG Scholars',
    desc: 'Postgraduate talent from MBA, MCA, M.Tech & specialized postgraduate programs',
  },
  {
    label: 'School Students',
    desc: 'Senior secondary school participants eligible in creative, exhibition, fine arts & stage events',
  },
  {
    label: 'All-India Campuses',
    desc: 'Open inter-college participation uniting 100+ institutions from Delhi-NCR and across India',
  },
  {
    label: 'Squads & Soloists',
    desc: 'Seamless registration for solo challengers as well as squads up to 8 members',
  },
];

export const whyJoin = [
  {
    icon: Trophy,
    glyph: '01',
    title: 'Up to ₹3 Lakh in Cash Prizes',
    desc: 'Compete across 17 technical & cultural events for substantial cash rewards, trophies, and verifiable HIET merit certificates.',
  },
  {
    icon: Palette,
    glyph: '02',
    title: 'Innovation & Creative Freedom',
    desc: 'Showcase your engineering builds, coding speed, choreography, live music, styling, culinary flair, and visual art.',
  },
  {
    icon: Users,
    glyph: '03',
    title: '100+ Campuses Network',
    desc: 'Connect and compete with ambitious technocrats, creators, and teams from across Delhi-NCR and India.',
  },
  {
    icon: Layers,
    glyph: '04',
    title: '100% Free Entry',
    desc: 'Zero registration fee for all eligible participants with instant digital confirmation Team IDs.',
  },
  {
    icon: Rocket,
    glyph: '05',
    title: 'Two Days of Action',
    desc: 'Non-stop campus energy from Project Exhibition, Reel & Rangoli to Coding, E-Sports, Rock Band & Celebrity Night.',
  },
  {
    icon: Zap,
    glyph: '06',
    title: 'Academic Excellence & Stage',
    desc: 'Earn official stage recognition, academic excellence honors, and unforgettable memories at HIET Ghaziabad.',
  },
];

export const timelineMilestones = [
  {
    step: '01',
    label: 'Registration Portal Opens',
    date: 'December 15, 2026',
    detail: 'Zero-fee online fest registration portal goes live for all 17 events',
  },
  {
    step: '02',
    label: 'Last Date to Register',
    date: 'February 10, 2027',
    detail: 'Portal locks at 11:59 PM IST across solo and team tracks',
  },
  {
    step: '03',
    label: 'CROSSROADS 2k27 Dates',
    date: '26 Feb & 27 Feb 2027',
    detail: 'Hi-Tech Institute of Engineering & Technology Ghaziabad',
  },
];
