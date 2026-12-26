export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://crossroads-hiet.netlify.app'
).replace(/\/+$/, '');

export const SITE_NAME = 'CROSSROADS 2k27';
export const SITE_TAGLINE = 'HIET GHAZIABAD ANNUAL FEST';
export const OG_IMAGE_URL = `${SITE_URL}/og-banner.jpg`;

export const INSTITUTE_INFO = {
  name: 'Hi-Tech Institute of Engineering & Technology Ghaziabad',
  shortName: 'HIET Ghaziabad',
  organizerName: 'HIET Ghaziabad Annual Fest Committee',
  email: 'crossroads2k27@hietgroup.org',
  telephone: '+91-8377916454',
  streetAddress: 'Plot No. 766, 26th KM Milestone, NH-9',
  city: 'Ghaziabad',
  region: 'Uttar Pradesh',
  postalCode: '201015',
  country: 'IN',
  latitude: 28.6863,
  longitude: 77.5037,
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad',
  sameAs: [
    'https://hiet.org/',
    'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/',
    'https://www.instagram.com/hitech_college_',
    'https://www.youtube.com/@hietgroup',
  ],
};

export const ROUTE_PATHS = {
  home: '/',
  about: '/about',
  events: '/events',
  schedule: '/schedule',
  team: '/team',
  register: '/register',
  contact: '/contact',
  attendance: '/attendance',
  studentLogin: '/student/login',
  studentChangePassword: '/student/change-password',
  studentForgotPassword: '/student/forgot-password',
  studentResetPassword: '/student/reset-password',
  studentDashboard: '/student/dashboard',
  adminLogin: '/admin/login',
  adminDashboard: '/admin/dashboard',
  adminRsvp: '/admin/rsvp',
  coordinatorLogin: '/coordinator/login',
  coordinatorDashboard: '/coordinator/dashboard',
};

// Map public URL slugs <-> backend EventRegistration enum slugs
export const EVENT_URL_ALIASES = {
  'short-film-maker': 'short-film-making',
};

export function normalizeEventUrlSlug(slug) {
  if (!slug) return '';
  const cleaned = String(slug).trim().toLowerCase();
  return EVENT_URL_ALIASES[cleaned] || cleaned;
}

export function getCanonicalUrl(pathname = '/') {
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (cleanPath === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${cleanPath.replace(/\/+$/, '')}`;
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': ['EducationalOrganization'],
    '@id': `${SITE_URL}/#organization`,
    name: `${INSTITUTE_INFO.name} (HIET)`,
    alternateName: ['HIET Ghaziabad', 'CROSSROADS HIET'],
    description:
      'Hi-Tech Institute of Engineering & Technology Ghaziabad (HIET) — host institution of CROSSROADS 2k27, the inter-college Annual Fest.',
    url: `${SITE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/icon-512.png`,
      width: 512,
      height: 512,
    },
    image: OG_IMAGE_URL,
    telephone: INSTITUTE_INFO.telephone,
    email: INSTITUTE_INFO.email,
    priceRange: 'Free',
    address: {
      '@type': 'PostalAddress',
      streetAddress: INSTITUTE_INFO.streetAddress,
      addressLocality: INSTITUTE_INFO.city,
      addressRegion: INSTITUTE_INFO.region,
      postalCode: INSTITUTE_INFO.postalCode,
      addressCountry: INSTITUTE_INFO.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: INSTITUTE_INFO.latitude,
      longitude: INSTITUTE_INFO.longitude,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:00',
        closes: '17:00',
      },
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Annual Fest Registration & Student Support',
      telephone: INSTITUTE_INFO.telephone,
      email: INSTITUTE_INFO.email,
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    },
    sameAs: INSTITUTE_INFO.sameAs,
  };
}

export function buildWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: `${SITE_NAME} — ${INSTITUTE_INFO.shortName} Annual Fest`,
    alternateName: 'CROSSROADS 2k27 HIET Ghaziabad',
    url: `${SITE_URL}/`,
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
  };
}

export function buildFestivalJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Festival',
    '@id': `${SITE_URL}/#festival`,
    name: 'CROSSROADS 2k27 — HIET Ghaziabad Annual Fest',
    description:
      'Annual inter-college technical & cultural festival hosted by HIET Ghaziabad featuring 17 events across innovation, coding, robotics, E-Sports, dance, live rock band, fashion show, rangoli, reel making, youth parliament, ad-mad show, nukkad natak, culinary arts, treasure hunt, and Grand Celebrity Night.',
    startDate: '2027-02-05T10:00:00+05:30',
    endDate: '2027-02-06T20:00:00+05:30',
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    isAccessibleForFree: true,
    image: [OG_IMAGE_URL],
    url: `${SITE_URL}/`,
    location: {
      '@type': 'Place',
      name: `${INSTITUTE_INFO.name} Campus`,
      address: {
        '@type': 'PostalAddress',
        streetAddress: INSTITUTE_INFO.streetAddress,
        addressLocality: INSTITUTE_INFO.city,
        addressRegion: INSTITUTE_INFO.region,
        postalCode: INSTITUTE_INFO.postalCode,
        addressCountry: INSTITUTE_INFO.country,
      },
    },
    organizer: {
      '@id': `${SITE_URL}/#organization`,
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      validFrom: '2026-12-15T00:00:00+05:30',
      url: `${SITE_URL}/register`,
    },
  };
}

export function buildBreadcrumbJsonLd(items = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: getCanonicalUrl(item.path),
    })),
  };
}
