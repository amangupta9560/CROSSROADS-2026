import {
  Award,
  Music,
  Palette,
  Layers,
  Sparkles,
  Rocket,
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
    icon: Users2,
    label: 'Students Expected',
    value: '1,500+',
    numericTarget: 1500,
    prefix: '',
    suffix: '+',
    formatComma: true,
    tag: 'FOOTFALL',
  },
  {
    icon: Trophy,
    label: 'Annual Fest Events',
    value: '16',
    numericTarget: 16,
    prefix: '',
    suffix: '',
    formatComma: false,
    tag: 'EVENTS',
  },
  {
    icon: Award,
    label: 'Total Prize Pool',
    value: '₹1L+',
    numericTarget: 1,
    prefix: '₹',
    suffix: 'L+',
    formatComma: false,
    tag: 'REWARDS',
  },
  {
    icon: TrendingUp,
    label: 'Colleges Joining',
    value: '50+',
    numericTarget: 50,
    prefix: '',
    suffix: '+',
    formatComma: false,
    tag: 'CAMPUSES',
  },
];

export const uniqueFeatures = [
  {
    icon: Music,
    rune: 'PILLAR 01',
    title: 'Culture & Creativity First',
    desc: 'From high-energy Live Rock Bands, Dance, and Fashion Shows to Rangoli and Street Theatre—built to celebrate student spirit.',
  },
  {
    icon: Users,
    rune: 'PILLAR 02',
    title: 'Cross-Campus Community',
    desc: 'Performers, artists, storytellers, innovators, and gamers uniting across 50+ colleges under one campus banner.',
  },
  {
    icon: Zap,
    rune: 'PILLAR 03',
    title: 'Post-Inaugural Kick-Off',
    desc: 'Day 1 opens cleanly with Inauguration followed directly by the Reel Making Contest and Rangoli Competition.',
  },
  {
    icon: Trophy,
    rune: 'PILLAR 04',
    title: 'Verified Honors & Prizes',
    desc: 'Winners earn cash awards, rolling trophies, and verifiable merit certificates across all 17 Annual Fest events.',
  },
  {
    icon: Rocket,
    rune: 'PILLAR 05',
    title: 'Powered by Sunstone Ecosystem',
    desc: 'Backed by HIET Ghaziabad and Educational Partner Sunstone for high-craft campus experiences and career inspiration.',
  },
  {
    icon: Sparkles,
    rune: 'PILLAR 06',
    title: 'Celebrity Night & Flower Holi',
    desc: 'Two unforgettable days culminating in Awards, Celebrity Night performances, Flower Holi, and closing dinner.',
  },
];

export const eventTypes = [
  {
    category: 'Music, Dance & Runway',
    badge: '05 EVENTS',
    chamber: 'MAIN AMPHITHEATRE STAGE',
    image: imgDance,
    events: [
      'Dance Competition (Solo) & Group Dance (2 Rounds)',
      'Live Rock Musical Band & Fashion Show',
      'Celebrity Night & Flower Holi (Day II Evening)',
    ],
  },
  {
    category: 'Fine Arts, Media & Oratory',
    badge: '06 EVENTS',
    chamber: 'CREATIVE COURTYARD & STAGE',
    image: imgRangoli,
    events: [
      'Reel Making Contest & Rangoli Competition (Post-Inaugural)',
      'Youth Parliament, Ad-Mad Show & Nukkad-Natak',
      'Food Without Fire & Creative Poster Making',
    ],
  },
  {
    category: 'Innovation, Coding & Esports',
    badge: '04 EVENTS',
    chamber: 'CAMPUS SHOWCASE LABS',
    image: imgProject,
    events: [
      'Project Exhibition (Day I)',
      'Robot Competition & Coding Competition',
      'Online Game Competition (Esports Arena)',
    ],
  },
  {
    category: 'Adventure & Honors',
    badge: '02 HIGHLIGHTS',
    chamber: 'CAMPUS-WIDE CELEBRATION',
    image: imgTreasure,
    events: [
      'Campus-Wide Treasure Hunt (5–8 Squad)',
      'Academics Award & Grand Award Ceremony',
    ],
  },
];

export const participantCategories = [
  'First-year freshers',
  'Final-year graduates',
  'Dancers & musicians',
  'Content & reel creators',
  'Artists & rangoli teams',
  'Street theatre squads',
  'Innovators & gamers',
  'Inter-college teams',
];

export const whyJoin = [
  {
    icon: Trophy,
    glyph: '01',
    title: 'Recognition & Rewards',
    desc: 'Stand out with stage wins, cultural laurels, and official HIET × Sunstone merit certificates.',
  },
  {
    icon: Palette,
    glyph: '02',
    title: 'Creative Expression',
    desc: 'Showcase your choreography, music, storytelling, fashion styling, culinary flair, and visual art.',
  },
  {
    icon: Users,
    glyph: '03',
    title: 'Vibrant Campus Network',
    desc: 'Connect and celebrate with ambitious college teams across Delhi-NCR and North India.',
  },
  {
    icon: Layers,
    glyph: '04',
    title: '100% Free Entry',
    desc: 'Zero registration fee for all college students with instant digital confirmation Team IDs.',
  },
  {
    icon: Rocket,
    glyph: '05',
    title: 'Two Days of Celebration',
    desc: 'Uninterrupted festival energy from morning Inauguration, Reel & Rangoli to Live Rock Band & Flower Holi.',
  },
  {
    icon: Zap,
    glyph: '06',
    title: 'Unforgettable Memories',
    desc: 'Step onto the HIET amphitheatre stage and make CROSSROADS 2k27 the highlight of your semester.',
  },
];

export const timelineMilestones = [
  {
    step: '01',
    label: 'Registration Opens',
    date: 'January 10, 2027',
    detail: 'Online fest registration portal goes live',
  },
  {
    step: '02',
    label: 'Last Date to Register',
    date: 'January 31, 2027',
    detail: 'Portal locks at 11:59 PM IST',
  },
  {
    step: '03',
    label: 'Annual Fest Dates',
    date: '05 Feb & 06 Feb 2027',
    detail: 'HIET Ghaziabad Campus (NH-9)',
  },
];
