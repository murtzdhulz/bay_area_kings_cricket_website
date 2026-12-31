// Counts what visitors use, as named events in Umami (Base.astro loads the script). Page views, page speed and errors
// are counted by Umami itself. Umami's own data-umami-event attribute is not used, because on links it reloads the
// whole page, which would stop the soundtrack.
// Never send personal details: no search text, payment IDs or phone numbers.
type Data = Record<string, string>;
type Umami = { track: (name: string, data?: Data) => void };

// Does nothing when Umami is blocked or has not loaded.
const track = (name: string, data?: Data) => (window as { umami?: Umami }).umami?.track(name, data);

const label = (el: Element) => (el.textContent ?? '').replace(/[←→↓↗+]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100);

function trackLink(link: HTMLAnchorElement) {
  const { protocol, origin, hostname, hash, pathname } = link;
  if (protocol === 'tel:') return track('Call to sponsor');
  if (!protocol.startsWith('http')) return;
  if (hostname === 'calendar.google.com') return track('Add to calendar', { what: 'CalCup', app: 'Google' });
  if (pathname.endsWith('.ics')) return track('Add to calendar', { what: pathname.split('/').at(-1)!.replace('.ics', ''), app: 'Calendar file' });
  if (origin !== location.origin) {
    if (hostname.startsWith('calcup-scorer')) return track('Open live scorer');
    if (hostname.endsWith('instagram.com')) return track('Open Instagram', { link: pathname });
    if (hostname === 'www.google.com' || hostname === 'maps.apple.com') {
      return track('Get directions', { app: hostname === 'maps.apple.com' ? 'Apple Maps' : 'Google Maps' });
    }
    return track('Open other website', { site: hostname });
  }
  if (hash && pathname === location.pathname) return track('Jump to section', { section: hash.slice(1) });
  if (link.matches('.btn-gold, .btn-ghost')) track('Button', { button: label(link), to: pathname });
}

function onClick(event: MouseEvent) {
  const el = (event.target as Element | null)?.closest?.<HTMLElement>('a[href], button, summary');
  if (!el) return;
  if (el instanceof HTMLAnchorElement) return trackLink(el);
  if (el.matches('summary')) {
    // The click is seen before the browser opens or closes it.
    if ((el.parentElement as HTMLDetailsElement).open) return;
    return el.closest('header') ? track('Open menu') : track('Open question', { question: label(el) });
  }
  if (el.matches('[data-soundtrack-toggle]')) return track(el.getAttribute('aria-pressed') === 'true' ? 'Pause soundtrack' : 'Play soundtrack');
  if (el.matches('[data-copy-zelle]')) return track('Copy Zelle ID');
  if (el.matches('[data-gallery-item]')) return track('Open photo', { photo: el.dataset.title ?? '' });
  if (el.matches('[data-gallery-step]')) return track('Next photo');
  if (el.matches('[data-pick]')) {
    const { pick, name } = el.dataset;
    return track(document.documentElement.dataset.team === pick ? 'Unpick team' : 'Pick team', { team: name ?? '' });
  }
  if (el.matches('[data-card-open]')) return track('Open player card', { team: el.dataset.team ?? '' });
  if (el.matches('[data-card-save]')) return track('Save player card', { team: el.dataset.team ?? '' });
  if (el.matches('[data-role-filter]')) return track('Filter players', { role: label(el) });
}

// How far down each page people get: halfway, and the end. Counted once per page view.
let depths: number[] = [];
function onScroll() {
  if (!depths.length) return;
  const seen = (scrollY + innerHeight) / document.documentElement.scrollHeight;
  while (depths.length && seen >= depths[0]) {
    track('Scroll', { reached: depths.shift() === 0.5 ? 'Halfway' : 'End of page' });
  }
}

// Call once per visit. The listeners sit on the document, so they keep working as pages change.
export function trackVisit() {
  document.addEventListener('click', onClick, true);
  document.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement && target.id === 'team-filter') {
      track('Filter schedule', { team: label(target.selectedOptions[0]) });
    }
    if (target instanceof HTMLInputElement && target.id === 'player-search' && target.value) track('Search players');
  });
  document.addEventListener('astro:before-swap', () => (depths = []));
  document.addEventListener('astro:page-load', () => (depths = [0.5, 0.95]));
}
