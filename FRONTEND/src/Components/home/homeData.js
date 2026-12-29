import {
  Briefcase,
  Code2,
  Compass,
  Cpu,
  Crown,
  Film,
  Flame,
  Gamepad2,
  Guitar,
  Landmark,
  Layers,
  Megaphone,
  Palette,
  Sparkles,
  Star,
  Trophy,
  Users,
  Utensils,
} from 'lucide-react';

import chairman from '../../Teams/chairman.jpg';
import segalsir from '../../Teams/segalsir.webp';
import laveen from '../../Teams/laveen.webp';
import director from '../../Teams/director-sir.jpeg';
import hodcs from '../../Teams/hod-mam.jpeg';
import hodmca from '../../Teams/hodmca.png';
import hodee from '../../Teams/hodee.png';
import akanshaMam from '../../Teams/akansha-mam.jpeg';
import ektaMam from '../../Teams/ekta-mam.jpeg';
import shipraMam from '../../Teams/shipra-mam.jpeg';
import neenuMam from '../../Teams/neenu-mam.jpeg';
import pradeepSir from '../../Teams/pradeep-sir.jpeg';
import deepakSir from '../../Teams/deepak-sir.jpeg';
import apoorvaMam from '../../Teams/apporva-mam.jpeg';
import abhilashSir from '../../Teams/abhilash-sir.jpeg';

import imgProject from '../../assets/ai-events/project-exhibition.jpg';
import imgCoding from '../../assets/ai-events/coding-competition.jpg';
import imgRobo from '../../assets/ai-events/robo-race.jpg';
import imgPoster from '../../assets/ai-events/poster-making.jpg';
import imgOnlineGame from '../../assets/ai-events/online-game.jpg';
import imgReelMaking from '../../assets/ai-events/reel-making.jpg';
import imgRangoli from '../../assets/ai-events/rangoli-competition.jpg';
import imgSoloDance from '../../assets/ai-events/solo-dance.jpg';
import imgGroupDance from '../../assets/ai-events/group-dance.jpg';
import imgRockBand from '../../assets/ai-events/rock-band.jpg';
import imgFood from '../../assets/ai-events/food-without-fire.jpg';
import imgParliament from '../../assets/ai-events/youth-parliament.jpg';
import imgAdMad from '../../assets/ai-events/ad-mad-show.jpg';
import imgNukkad from '../../assets/ai-events/nukkad-natak.jpg';
import imgFashion from '../../assets/ai-events/fashion-show.jpg';
import imgTreasure from '../../assets/ai-events/treasure-hunt.jpg';
import imgCelebrity from '../../assets/ai-events/celebrity-night.jpg';

export const featuredEvents = [
  {
    title: 'Project Exhibition',
    category: 'Innovation · Day 1 (Feb 26, 11 AM–2 PM)',
    chamber: 'Event 01 · Innovation & Hardware',
    icon: Cpu,
    desc: 'Showcase working hardware, IoT, and AI prototypes to expert judges and industry guests.',
    tag: '1 - 4 Members',
    link: '/register?event=project-exhibition',
    urlSlug: 'project-exhibition',
    image: imgProject,
    glyph: '01',
  },
  {
    title: 'Coding Competition',
    category: 'Innovation · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 02 · Algorithmic Sprint',
    icon: Code2,
    desc: 'Solo coding and problem-solving challenge across C, C++, Java, and Python.',
    tag: 'Solo (1)',
    link: '/register?event=code-puzzle',
    urlSlug: 'code-puzzle',
    image: imgCoding,
    glyph: '02',
  },
  {
    title: 'Robot Competition',
    category: 'Innovation · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 03 · Robotics Arena',
    icon: Flame,
    desc: 'Race custom wired or wireless bots (max 3 kg, 12V) through ramps, pits, and obstacle courses.',
    tag: '1 - 4 Members',
    link: '/register?event=robo-race',
    urlSlug: 'robo-race',
    image: imgRobo,
    glyph: '03',
  },
  {
    title: 'Poster Making',
    category: 'Innovation · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 04 · Design & Concepts',
    icon: Layers,
    desc: 'Craft original chart posters highlighting emerging technology, sustainability, and innovation.',
    tag: '1 - 4 Members',
    link: '/register?event=technical-poster',
    urlSlug: 'technical-poster',
    image: imgPoster,
    glyph: '04',
  },
  {
    title: 'Online Game Competition (E-Sports)',
    category: 'E-Sports · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 05 · Competitive E-Sports',
    icon: Gamepad2,
    desc: 'High-energy inter-college multiplayer E-Sports showdown with coordinated tactical squads.',
    tag: '1 - 4 Members',
    link: '/register?event=online-game',
    urlSlug: 'online-game',
    image: imgOnlineGame,
    glyph: '05',
  },
  {
    title: 'Reel Making Contest',
    category: 'Media · Day 1 (11 AM+) & Day 2',
    chamber: 'Event 06 · Campus Creators',
    icon: Film,
    desc: 'Kicking off right after Inauguration — capture, shoot, and edit high-energy reels across both days.',
    tag: '1 - 2 Members',
    link: '/register?event=short-film-maker',
    urlSlug: 'short-film-making',
    image: imgReelMaking,
    glyph: '06',
  },
  {
    title: 'Rangoli Competition',
    category: 'Fine Arts · Day 1 (Feb 26, 11 AM–2 PM)',
    chamber: 'Event 07 · Traditional & Modern Art',
    icon: Palette,
    desc: 'Held right after Inauguration — design breathtaking 5x5 ft themed floor art in vibrant colors.',
    tag: '1 - 3 Members',
    link: '/register?event=rangoli-competition',
    urlSlug: 'rangoli-competition',
    image: imgRangoli,
    glyph: '07',
  },
  {
    title: 'Dance Competition (Solo)',
    category: 'Dance · Day 1 & Day 2 Showcase',
    chamber: 'Event 08 · Solo Choreography',
    icon: Sparkles,
    desc: 'Solo stage spotlight across classical, Bollywood, hip-hop, and fusion held on both Day 1 & Day 2.',
    tag: 'Solo (1)',
    link: '/register?event=dance-competition',
    urlSlug: 'dance-competition',
    image: imgSoloDance,
    glyph: '08',
  },
  {
    title: 'Cultural Event (Group Dance)',
    category: 'Dance · Day 1 & Day 2 Showcase',
    chamber: 'Event 09 · Group Choreography',
    icon: Sparkles,
    desc: 'Electrifying synchronized group dance performances uniting teams across both Day 1 & Day 2.',
    tag: '1 - 4 Members',
    link: '/register?event=cultural-events',
    urlSlug: 'cultural-events',
    image: imgGroupDance,
    glyph: '09',
  },
  {
    title: 'Live Rock Musical Band',
    category: 'Music · Day 1 Evening (5:30–7:30 PM)',
    chamber: 'Event 10 · Live Music Showdown',
    icon: Guitar,
    desc: 'Inter-college live band showcase on Day 1 evening with electrifying vocals, guitars, keys, and percussion.',
    tag: '1 - 6 Members',
    link: '/register?event=rock-band',
    urlSlug: 'rock-band',
    image: imgRockBand,
    glyph: '10',
  },
  {
    title: 'Food Without Fire',
    category: 'Culinary · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 11 · Flameless Kitchen',
    icon: Utensils,
    desc: 'Create gourmet platters, healthy fusion bites, and mocktails without flame or electric heating.',
    tag: '1 - 4 Members',
    link: '/register?event=food-without-fire',
    urlSlug: 'food-without-fire',
    image: imgFood,
    glyph: '11',
  },
  {
    title: 'Youth Parliament',
    category: 'Oratory · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 12 · Policy & Debate',
    icon: Landmark,
    desc: 'Structured individual parliamentary debate testing diplomacy, policy insight, and rebuttal clarity.',
    tag: 'Solo (1)',
    link: '/register?event=youth-parliament',
    urlSlug: 'youth-parliament',
    image: imgParliament,
    glyph: '12',
  },
  {
    title: 'Ad-Mad Show',
    category: 'Stage Craft · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 13 · Brand & Comedy Pitch',
    icon: Megaphone,
    desc: 'Witty and theatrical live advertisement pitches packed with punchy jingles and comic storytelling.',
    tag: '1 - 5 Members',
    link: '/register?event=ad-mad-show',
    urlSlug: 'ad-mad-show',
    image: imgAdMad,
    glyph: '13',
  },
  {
    title: 'Nukkad-Natak',
    category: 'Theatre · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 14 · Street Drama',
    icon: Users,
    desc: 'High-impact street theatre and social-awareness drama performed by spirited ensembles.',
    tag: '5 - 8 Members',
    link: '/register?event=nukkad-natak',
    urlSlug: 'nukkad-natak',
    image: imgNukkad,
    glyph: '14',
  },
  {
    title: 'Fashion Show',
    category: 'Couture · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 15 · Thematic Runway',
    icon: Crown,
    desc: 'Styled couture ramp walk celebrating poise, theme originality, costume craft, and choreography.',
    tag: '1 - 8 Members',
    link: '/register?event=fashion-show',
    urlSlug: 'fashion-show',
    image: imgFashion,
    glyph: '15',
  },
  {
    title: 'Treasure Hunt',
    category: 'Adventure · Day 2 (Feb 27, 10 AM–1 PM)',
    chamber: 'Event 16 · Cryptic Expedition',
    icon: Compass,
    desc: 'Decode clues and race through timed campus checkpoints with speed, strategy, and teamwork.',
    tag: '5 - 8 Members',
    link: '/register?event=treasure-hunt',
    urlSlug: 'treasure-hunt',
    image: imgTreasure,
    glyph: '16',
  },
  {
    title: 'Awards & Celebrity Night',
    category: 'Grand Finale · Day 2 Evening (4–8 PM)',
    chamber: 'Event 17 · Closing Star Night',
    icon: Trophy,
    desc: 'Honor top winners across all competitions followed by high-energy Celebrity Night and festive dinner.',
    tag: 'All Attendees',
    link: '/events/closing-ceremony',
    urlSlug: 'closing-ceremony',
    image: imgCelebrity,
    glyph: '17',
  },
];

export const expeditionStats = [
  {
    icon: Users,
    value: '5,000',
    numericTarget: 5000,
    suffix: '',
    formatComma: true,
    label: 'Students Expected',
    rune: 'CAMPUS FOOTFALL',
  },
  {
    icon: Briefcase,
    value: '100+',
    numericTarget: 100,
    suffix: '+',
    formatComma: false,
    label: 'Campuses Joining',
    rune: 'INTER-COLLEGE',
  },
  {
    icon: Trophy,
    value: '17',
    numericTarget: 17,
    suffix: '',
    formatComma: false,
    label: 'Annual Fest Events',
    rune: '17 COMPETITIONS',
  },
  {
    icon: Star,
    value: '₹3 Lakh+',
    numericTarget: 3,
    prefix: '₹',
    suffix: ' Lakh+',
    formatComma: false,
    label: 'Up to ₹3 Lakh Cash Prizes',
    rune: 'PRIZE POOL',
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
    dept: 'Hi-Tech Institute of Engineering & Technology Ghaziabad',
    image: director,
    category: 'Executive Leadership',
    featured: true,
  },
  {
    name: 'Dr. Tripti Choudhary',
    role: 'Head of Department - CSE',
    dept: 'Computer Science & Engineering',
    image: hodcs,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Mr. Bhaskar Sharma',
    role: 'Head of Department BCA/MCA',
    dept: 'Computer Applications',
    image: hodmca,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Mr. Aman Srivastava',
    role: 'Head of Department - EE',
    dept: 'Electrical Engineering',
    image: hodee,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Ms. Akanksha Sharma',
    role: 'Head of Department BBA/B.Com/MBA',
    dept: 'Management & Commerce',
    image: akanshaMam,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Dr. Neenu Gupta',
    role: 'Head of Department of Applied Science & Humanities',
    dept: 'Applied Science & Humanities',
    image: neenuMam,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Mr. Pradeep Bhardwaj',
    role: 'Head of Department - ECE',
    dept: 'Electronics & Communication Engineering',
    image: pradeepSir,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Mr. Deepak Kumar Bhaskar',
    role: 'Head of Department of Mechanical Engineering',
    dept: 'Mechanical Engineering',
    image: deepakSir,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Ms. Ekta Tyagi',
    role: 'Program Head',
    dept: 'Hi-Tech Institute of Engineering & Technology Ghaziabad',
    image: ektaMam,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Dr. Shipra Jindal',
    role: 'Program Head Management Sunstone',
    dept: 'Management Program',
    image: shipraMam,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Ms. Apoorva Mishra',
    role: 'Campus Program Manager',
    dept: 'Stride School of Business',
    image: apoorvaMam,
    category: 'Department Heads',
    featured: false,
  },
  {
    name: 'Dr. Abhilash Karakoti',
    role: 'Senior Program Manager',
    dept: 'Hi-Tech Institute of Engineering & Technology Ghaziabad',
    image: abhilashSir,
    category: 'Department Heads',
    featured: false,
  },
];

export const institutionalPartners = [
  {
    href: 'https://hiet.org/',
    logo: '/hiet.png',
    alt: 'Hi-Tech Institute of Engineering & Technology Ghaziabad',
    eyebrow: 'Host Institution',
    title: 'HIET Ghaziabad',
  },
  {
    href: 'https://sunstone.in/',
    logo: '/sunstone.jpg',
    alt: 'Sunstone',
    eyebrow: 'Powered By',
    title: 'Sunstone',
  },
  {
    href: 'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/',
    logo: '/techfusion.png',
    alt: 'Team Tech Fusion',
    eyebrow: 'Tech Club',
    title: 'Team Tech Fusion',
  },
];

export const educationalPartners = [
  {
    name: 'Sunstone',
    logo: '/sunstone.jpg',
    alt: 'Sunstone Educational Partner Logo',
    eyebrow: 'Educational Partner',
    href: 'https://sunstone.in/',
    darkLogoBg: false,
  },
  {
    name: 'Stride',
    logo: '/stride.webp',
    alt: 'Stride Educational Partner Logo',
    eyebrow: 'Educational Partner',
    href: null,
    darkLogoBg: true,
  },
  {
    name: 'Mirai School of Technology',
    logo: '/mirai.svg',
    alt: 'Mirai School of Technology Educational Partner Logo',
    eyebrow: 'Educational Partner',
    href: null,
    darkLogoBg: true,
  },
];

export const faqs = [
  {
    question: 'What is CROSSROADS 2k27?',
    answer:
      'CROSSROADS 2k27 is the Annual Fest hosted by Hi-Tech Institute of Engineering & Technology Ghaziabad (HIET). It unites 5,000 students from 100+ campuses across India for 17 innovation, coding, E-Sports, cultural, stage, and celebration events including Grand Celebrity Night.',
  },
  {
    question: 'When and where will CROSSROADS 2k27 take place?',
    answer:
      'CROSSROADS 2k27 will be held on 26 Feb & 27 Feb 2027 (February 26–27, 2027) at Hi-Tech Institute of Engineering & Technology Ghaziabad (NH-9). Day 1 begins at 10:00 AM with Inauguration followed by Project Exhibition, Reel Making, Rangoli, Dance Showcase, Academic Excellence Awards & Live Rock Band; Day 2 opens with Coding, Robotics, Poster Making, E-Sports & cultural showcases before Awards & Grand Celebrity Night.',
  },
  {
    question: 'When do registrations start and what is the last date?',
    answer:
      'Online registrations start on December 15, 2026 and officially close on February 10, 2027 at 11:59 PM. To ensure your team pass is generated and logistical arrangements are finalized, all participants must register online before the deadline.',
  },
  {
    question: 'Is there any registration fee?',
    answer:
      'No! Registration for CROSSROADS 2k27 is completely free of cost for all student participants across Technocrat, UG, PG & school tracks. Simply choose your event, submit your squad details, and your official Team Pass will be emailed instantly.',
  },
  {
    question: 'Can I participate in multiple events?',
    answer:
      'Yes! Participants are welcome to register for up to 2 events as long as their schedule slots do not clash. Please review the official Day 1 & Day 2 schedule before signing up for overlapping tracks.',
  },
  {
    question: 'Will participants receive certificates and prizes?',
    answer:
      'Yes! All registered participants who attend receive an official Certificate of Participation. Winners in each event receive cash prizes, commemorative trophies, merit certificates, and gifts from our ₹3 Lakh+ prize pool (up to ₹3 Lakh in cash prizes).',
  },
  {
    question: 'What documents should we bring to the fest?',
    answer:
      'Every participant must carry their valid College/School Identity Card and a copy of the official confirmation email containing their Team ID. Props, musical instruments, art kits, or project setups should be brought by the respective teams.',
  },
];
