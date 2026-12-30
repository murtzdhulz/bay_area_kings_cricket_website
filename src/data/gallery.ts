import type { ImageMetadata } from 'astro';
import chicago2025 from '../assets/kings/chicago-2025.webp';
import houston2026 from '../assets/kings/houston-2026.webp';
import chicago2026 from '../assets/kings/chicago-2026.webp';
import huddle from '../assets/kings/huddle.webp';
import practice from '../assets/kings/practice-2025.webp';
import { getTournaments, type Tournament } from '../lib/tournaments';

// Web use confirmed by Aziz Khilawala on October 5, 2026. Keep the Houston (Taheri Royals)
// and Chicago 2026 (Kings and Knights) context in the captions.
type Photo = { image: ImageMetadata; title: string; caption: string; alt: string };
// One group photo for each tournament. Its other photos (src/content/tournaments/) follow it.
const groupPhotos: (Photo & { tournament: string })[] = [
  {
    image: chicago2025,
    title: 'Chicago · August 2025',
    tournament: 'chicago-2025',
    caption: 'Bay Area Kings championship group with trophies.',
    alt: 'Bay Area Kings players gathered with trophies in Chicago',
  },
  {
    image: houston2026,
    title: 'Houston · April 2026',
    tournament: 'houston-2026',
    caption: 'The Houston championship group, which competed under the Taheri Royals name.',
    alt: 'Houston championship group gathered with tournament awards',
  },
  {
    image: chicago2026,
    title: 'Chicago · September 2026',
    tournament: 'chicago-2026',
    caption: 'Players from Bay Area Kings and Bay Area Knights together in Chicago.',
    alt: 'Bay Area Kings and Bay Area Knights players posing together in Chicago',
  },
];
const practicePhotos: Photo[] = [
  {
    image: huddle,
    title: 'At practice',
    caption: 'The team joins hands before cricket.',
    alt: 'Cricket players stacking their hands in a team huddle',
  },
  {
    image: practice,
    title: 'At practice',
    caption: 'Getting ready for Chicago, August 2025.',
    alt: 'Bay Area Kings players at practice in August 2025',
  },
];

// The Gallery's sections: each tournament in the order they were played, then practice.
export async function getGallery(): Promise<{ title: string; tournament?: Tournament; photos: Photo[] }[]> {
  const tournaments = await getTournaments();
  return [
    ...groupPhotos.map(({ tournament: id, ...photo }) => {
      const tournament = tournaments.find((t) => t.id === id)!;
      return { title: tournament.data.short, tournament, photos: [photo, ...tournament.data.photos.map((p) => ({ ...p, title: photo.title }))] };
    }),
    { title: 'At practice', photos: practicePhotos },
  ];
}
