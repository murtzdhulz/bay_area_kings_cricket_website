// CalCup 2027's presenting sponsor and partner, thanked on the CalCup home ("With thanks"), the Partners page and
// the Kings Journey page. Aziz approved this wording on Dec 7, 2026 (feedback log #1 and #2); both of them see the
// site before it goes public.
// The "about" lines follow each company's own website: phizenix.com and naclsportscenter.com.
// Jumana Ben's thank-you and About Phizenix were updated on Dec 7, 2026 with the wording Murtaza Chunia shared, and Reza's the same day.
// Jumana Ben's photo is her approved profile picture, shared by Aziz on Dec 22, 2026.
import jumanaPhoto from '../assets/partners/jumana-ghadiali.jpg';
import rezaPhoto from '../assets/partners/reza-ali-khan.jpg';
import phizenixLogo from '../assets/brand/phizenix.png';
import naclLogo from '../assets/brand/nacl-sports-center.png';

export const partners = [
  {
    id: 'phizenix',
    role: 'Presenting sponsor',
    person: 'Jumana Ben Ghadiali',
    title: 'Owner, Phizenix',
    photo: jumanaPhoto,
    photoAlt: 'Portrait of Jumana Ben Ghadiali',
    // Where narrow cards crop the photo: keeps her face in view.
    photoPosition: 'object-[50%_30%]',
    thanks:
      'Jumana Ben has backed our team since our very first tournament, sponsoring our matches, kits, and jerseys along the way. She made history as the first female sponsor and owner at the Shujaee Premier League in Houston, where we went on to become champions. Now, through Phizenix, she is proud to serve as the presenting sponsor and key funder for CalCup 2027, continuing her commitment to growing cricket in our community.',
    company: 'Phizenix',
    logo: phizenixLogo,
    // A wordmark, so it's sized by height like the "Presented by" logo elsewhere.
    logoClass: 'h-6 w-auto',
    about:
      'Founded in 2025 and based in Livermore, Phizenix is an IT services and consulting company offering tech talent solutions, AI strategy and development, and workforce AI training.',
    website: 'https://www.phizenix.com/',
    websiteLabel: 'phizenix.com',
    // Shorter line for the "With thanks" note on the Kings Journey page.
    journey: 'Owner of Phizenix. Our sponsor since our first tournament, from kits and jerseys to the Houston title.',
  },
  {
    id: 'nacl',
    role: 'Partner',
    person: 'Reza Ali Khan',
    title: 'Founder and owner, NACL',
    photo: rezaPhoto,
    photoAlt: 'Reza Ali Khan in his NACL jersey beside NACL championship trophies',
    photoPosition: 'object-[50%_20%]',
    thanks:
      'Reza generously opened the NACL Sports Center to our team, giving us access to indoor nets for consistent practice. Beyond the facility, he has helped us secure grounds for practice matches whenever we needed, which has played a pivotal role in the progress we have made.',
    company: 'NACL',
    logo: naclLogo,
    // The round NACL Sports Center badge: the only NACL logo used on the site, at the size given, never recolored.
    // Phones get a bigger badge, with `logoName` in text beside it, because its lettering is too small to read there.
    logoClass: 'h-20 w-auto sm:h-14',
    logoName: 'NACL Sports Center',
    about:
      'What began as pandemic-era pickup cricket organized by Reza in 2020 with just six teams has grown into a thriving league of nearly 50 teams. Located at 1111 Felipe Avenue in San Jose, the 6,000-square-foot NACL Sports Center features three cricket lanes built for training sessions and box tournaments.',
    website: 'https://naclsportscenter.com/',
    websiteLabel: 'naclsportscenter.com',
    journey: 'Owner of NACL. Indoor nets at the NACL Sports Center and help finding grounds for practice matches.',
  },
];

export type Partner = (typeof partners)[number];
