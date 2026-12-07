// Club-wide details. Facts come from the approved Bay Area Kings sponsor flyer v4.1 (bay-area-kings repo).
export const club = {
  name: 'Bay Area Kings',
  tagline: 'A small group became a cricket community.',
  description:
    'Bay Area Kings is a community cricket team from San Jose and Fremont, California: our players, our tournament journey, and CalCup 2027.',
  location: 'San Jose & Fremont, CA',
  crictrack: 'https://cricket-scorer-76028449753.us-west1.run.app/',

  // Keeps the site out of search results (noindex) while content is still being reviewed. Set it to false at the public launch.
  preview: true,

  zelle: 'bayareakings53@gmail.com',
  contact: {
    name: 'Jumana Ben Ghadiali',
    phone: '+1 408 802-9040',
    tel: '+14088029040',
    credit: 'Team owner and sponsor for the Chicago and Houston championship campaigns',
  },
  tiers: [
    { name: 'Title Sponsor', amount: '$5,000+' },
    { name: 'Gold Sponsor', amount: '$2,500' },
    { name: 'Silver Sponsor', amount: '$1,000' },
    { name: 'Bronze Sponsor', amount: '$500' },
    { name: 'Friend of Bay Area Kings', amount: '$100' },
  ],
};

// CalCup 2027 details. Event copy comes from the approved flyers (calcup repo, 2027/Final/Flyers).
export const calcup = {
  name: 'Saifee Burhani CalCup 2027',
  shortName: 'CalCup 2027',
  format: 'T10',
  tagline: 'The Bay is calling. Bring your game.',
  description:
    'Saifee Burhani CalCup 2027 is a T10 cricket tournament in Hayward, California, on March 20–21, 2027. Six teams, two days, one cup. Hosted by Bay Area Kings, presented by Phizenix, with NACL as partner.',
  dates: 'March 20–21, 2027',
  datesShort: 'Mar 20–21, 2027',
  location: 'Hayward, CA',
  // First ball, Pacific time. Drives the countdowns.
  startsAt: '2027-03-20T08:00:00-07:00',
  // Both grounds in the CalCup Schedule sheet (Anthony 1 and Anthony 2) are on this school's field.
  venue: 'Anthony W. Ochoa Middle School',
  address: '2121 Depot Rd, Hayward, CA 94545',
  grounds: 'Anthony 1 & Anthony 2',
  directions: {
    google: 'https://www.google.com/maps/dir/?api=1&destination=2121%20Depot%20Rd%2C%20Hayward%2C%20CA%2094545',
    apple: 'https://maps.apple.com/?daddr=2121%20Depot%20Rd%2C%20Hayward%2C%20CA%2094545',
  },
  presentedBy: 'Phizenix',
  // CalCup's own Instagram account (run by Mustafa Motiwala). Linked from the CalCup home and the footer.
  instagram: { handle: '@bayareacalcup', url: 'https://www.instagram.com/bayareacalcup/' },

  // Registration closed once the squads were finalized (November 2026).
  registration: {
    open: false,
    closedNote: 'Registration is closed. All six squads are final.',
  },

  // The CalCup soundtrack (the Team Hero score). The player is on every page of the site and starts by itself
  // (see Soundtrack.astro).
  soundtrack: {
    title: 'CalCup Soundtrack',
    file: 'audio/calcup-soundtrack.mp3',
  },
};

// Paths are relative to the site root; see lib/url.ts.
export const nav = [
  // The Kings home moved to /kings/ when the site started opening on CalCup (December 2026).
  { href: 'kings/', label: 'Home' },
  { href: 'team/', label: 'Team' },
  { href: 'journey/', label: 'Journey' },
  { href: 'tournaments/', label: 'Tournaments' },
  { href: 'gallery/', label: 'Gallery' },
];

export const calcupBase = 'tournaments/calcup-2027/';

export const calcupNav = [
  { href: '', label: 'Overview' },
  { href: 'schedule/', label: 'Schedule' },
  { href: 'teams/', label: 'Teams' },
  { href: 'format/', label: 'Format & Rules' },
  { href: 'info/', label: 'Venue & FAQ' },
  { href: 'partners/', label: 'Partners' },
];
