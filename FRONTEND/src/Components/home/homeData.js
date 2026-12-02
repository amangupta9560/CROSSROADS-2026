import {
  Users,
  Briefcase,
  Trophy,
  Star,
  Palette,
  Film,
  Guitar,
  Sparkles,
  Gamepad2,
  Cpu,
} from 'lucide-react';

import chairman from '../../Teams/chairman.jpg';
import segalsir from '../../Teams/segalsir.webp';
import laveen from '../../Teams/laveen.webp';
import director from '../../Teams/director.jpeg';
import hodcs from '../../Teams/hodcs.png';
import hodmca from '../../Teams/hodmca.png';
import hodee from '../../Teams/hodee.png';

import imgReelMaking from '../../assets/ai-events/reel-making.jpg';
import imgRangoli from '../../assets/ai-events/rangoli-competition.jpg';
import imgRockBand from '../../assets/ai-events/rock-band.png';
import imgDance from '../../assets/ai-events/solo-dance.jpg';
import imgCelebrity from '../../assets/ai-events/celebrity-night.png';
import imgProject from '../../assets/ai-events/project-exhibition.jpg';

export const featuredEvents = [
  {
    title: 'Reel Making Contest',
    category: 'Media · Day I (Post-Inaugural)',
    chamber: 'Fest Highlight 01 · Campus Creators',
    icon: Film,
    desc: 'Kicking off right after Inauguration — capture, shoot, and edit high-energy reels live across the campus.',
    tag: '1 - 2 Members',
    link: '/register?event=short-film-maker',
    image: imgReelMaking,
    glyph: '01',
  },
  {
    title: 'Rangoli Competition',
    category: 'Fine Arts · Day I (Post-Inaugural)',
    chamber: 'Fest Highlight 02 · Amphitheatre Courtyard',
    icon: Palette,
    desc: 'Held right after Inauguration — design breathtaking 5x5 ft themed floor art in vibrant colors and marigold.',
    tag: '1 - 3 Members',
    link: '/register?event=rangoli-competition',
    image: imgRangoli,
    glyph: '02',
  },
  {
    title: 'Live Rock Musical Band',
    category: 'Music · Day I Evening',
    chamber: 'Fest Highlight 03 · Main Stage',
    icon: Guitar,
    desc: 'Inter-college live band showcase on Day I evening with electrifying vocals, guitars, keys, and percussion.',
    tag: '1 - 6 Members',
    link: '/register?event=rock-band',
    image: imgRockBand,
    glyph: '03',
  },
  {
    title: 'Dance Competition (Solo)',
    category: 'Cultural · 2 Rounds',
    chamber: 'Fest Highlight 04 · Main Amphitheatre',
    icon: Sparkles,
    desc: 'Two-round solo choreography showcase across classical, Bollywood, hip-hop, and freestyle styles.',
    tag: 'Solo (1 Member)',
    link: '/register?event=dance-competition',
    image: imgDance,
    glyph: '04',
  },
  {
    title: 'Awards & Celebrity Night',
    category: 'Grand Finale · Day II Evening',
    chamber: 'Fest Highlight 05 · Main Ground',
    icon: Gamepad2,
    desc: 'Unforgettable closing night with live star performances, grand awards ceremony, and celebratory dinner.',
    tag: 'Open Celebration',
    link: '/events/closing-ceremony',
    image: imgCelebrity,
    glyph: '05',
  },
  {
    title: 'Project Exhibition',
    category: 'Innovation · Day I',
    chamber: 'Fest Highlight 06 · Exhibition Ground',
    icon: Cpu,
    desc: 'Present creative hardware, software, and AI student builds alongside 15 cultural and campus events.',
    tag: '1 - 4 Members',
    link: '/register?event=project-exhibition',
    image: imgProject,
    glyph: '06',
  },
];

export const expeditionStats = [
  {
    icon: Users,
    value: '1,500+',
    numericTarget: 1500,
    suffix: '+',
    formatComma: true,
    label: 'Students Expected',
    rune: 'CAMPUS FOOTFALL',
  },
  {
    icon: Briefcase,
    value: '50+',
    numericTarget: 50,
    suffix: '+',
    formatComma: false,
    label: 'Partner & Guest Colleges',
    rune: 'INTER-COLLEGE',
  },
  {
    icon: Trophy,
    value: '17',
    numericTarget: 17,
    suffix: '',
    formatComma: false,
    label: 'Annual Fest Events',
    rune: 'CELEBRATIONS',
  },
  {
    icon: Star,
    value: '₹1L+',
    numericTarget: 1,
    prefix: '₹',
    suffix: 'L+',
    formatComma: false,
    label: 'Total Prize Pool',
    rune: 'AWARDS & HONORS',
  },
];

export const teamMembers = [
  {
    name: 'Mr. Anand Prakash',
    role: 'Chairman',
    dept: 'HIET Group of Institutions',
    image: chairman,
    category: 'Executive Leadership',
    featured: true,
  },
  {
    name: 'Mr. Sunil Saigal',
    role: 'Advisor',
    dept: 'Advisory Board',
    image: segalsir,
    category: 'Executive Leadership',
    featured: true,
  },
  {
    name: 'Mr. Laveen Gidwani',
    role: 'Executive Director',
    dept: 'Administration & Leadership',
    image: laveen,
    category: 'Executive Leadership',
    featured: true,
  },
  {
    name: 'Dr. Pankaj Kumar Mishra',
    role: 'Director',
    dept: 'HIET Ghaziabad',
    image: director,
    category: 'Executive Leadership',
    featured: true,
  },
  {
    name: 'Dr. Tripti Choudhary',
    role: 'HOD - CSE',
    dept: 'Computer Science & Engineering',
    image: hodcs,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Mr. Bhaskar Sharma',
    role: 'HOD - BCA / MCA',
    dept: 'Computer Applications',
    image: hodmca,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Mr. Aman Srivastava',
    role: 'HOD - EE',
    dept: 'Electrical Engineering',
    image: hodee,
    category: 'Department Heads',
    featured: false,
  },
];

export const institutionalPartners = [
  {
    href: 'https://hiet.org/',
    logo: '/hiet.png',
    alt: 'HIET Ghaziabad',
    eyebrow: 'Host Institution',
    title: 'HIET Ghaziabad',
  },
  {
    href: 'https://sunstone.in/',
    logo: '/sunstone.jpg',
    alt: 'Sunstone',
    eyebrow: 'Educational Partner',
    title: 'Sunstone',
  },
  {
    href: 'https://linkedin.com/company/hiet-techfusion',
    logo: '/techfusion.png',
    alt: 'Team Tech Fusion',
    eyebrow: 'Organizing Committee',
    title: 'Team Tech Fusion',
  },
];

export const faqs = [
  {
    question: 'What is CROSSROADS 2k27?',
    answer:
      'CROSSROADS 2k27 is the flagship Annual Fest hosted by Hi-Tech Institute of Engineering & Technology (HIET), Ghaziabad in collaboration with Educational Partner Sunstone. It brings together over 1,500 students across North India for 17 vibrant cultural, creative, stage, innovation, and celebration events including Grand Celebrity Night.',
  },
  {
    question: 'When and where will CROSSROADS 2k27 take place?',
    answer:
      'CROSSROADS 2k27 will be held on 05 Feb & 06 Feb 2027 (February 5–6, 2027) at the HIET Ghaziabad campus (NH-9). Day I begins at 10:00 AM with Inauguration followed immediately by the Reel Making Contest & Rangoli Competition, Project Exhibition, Dance Round 1, Academic Awards & Live Rock Band; Day II packs 11 morning events, Dance Finals, Award Ceremony & Grand Celebrity Night.',
  },
  {
    question: 'When do registrations start and what is the last date?',
    answer:
      'Online registrations start on January 10, 2027 and officially close on January 31, 2027 at 11:59 PM. To ensure your team pass is generated and logistical arrangements are finalized, all participants must register online before the deadline.',
  },
  {
    question: 'Is there any registration fee?',
    answer:
      'No! Registration for CROSSROADS 2k27 is completely free of cost for all student participants. Simply choose your event, submit your squad details, and your official Team Pass will be emailed instantly.',
  },
  {
    question: 'Can I participate in multiple events?',
    answer:
      'Yes! Participants are welcome to register for up to 2 events as long as their schedule slots do not clash. Please review the official Day 1 & Day 2 schedule before signing up for overlapping tracks.',
  },
  {
    question: 'Will participants receive certificates and prizes?',
    answer:
      'Yes! All registered participants who attend receive an official Certificate of Participation. Winners in each event receive cash prizes, commemorative trophies, merit certificates, and exclusive gifts from our ₹1,00,000+ prize pool.',
  },
  {
    question: 'What documents should we bring to the fest?',
    answer:
      'Every participant must carry their valid College Identity Card and a copy of the official confirmation email containing their Team ID. Props, musical instruments, art kits, or project setups should be brought by the respective teams.',
  },
];
