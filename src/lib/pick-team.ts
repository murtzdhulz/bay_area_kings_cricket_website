// Picking a team: remembers it on this device, then the team's colour sweeps over the page from the button, the crest
// lands, and the colour lifts off to show what changed.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
let busy = false;

function set(team: string) {
  try {
    team ? localStorage.setItem('team', team) : localStorage.removeItem('team');
  } catch {
    // Private windows may refuse. The choice then lasts until the page is left.
  }
  document.documentElement.dataset.team = team;
}

const say = (text: string) => {
  let live = document.getElementById('pick-status');
  if (!live) {
    live = Object.assign(document.createElement('p'), { id: 'pick-status', className: 'sr-only' });
    live.setAttribute('aria-live', 'polite');
    document.body.append(live);
  }
  live.textContent = text;
};

// On the CalCup home the new panel is above the cards, so go to it.
const showPanel = () => {
  const panel = document.getElementById('your-team');
  if (!panel) return;
  panel.scrollIntoView({ behavior: 'instant', block: 'start' });
};

async function pick(button: HTMLButtonElement) {
  const { pick: team = '', name = '' } = button.dataset;
  if (busy) return;
  if (root.dataset.team === team) {
    // Undo. Keep the button where it is under the finger while the panel above goes away.
    const before = button.getBoundingClientRect().top;
    set('');
    scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' });
    return say(`${name} is no longer your team`);
  }
  if (calm()) {
    set(team);
    showPanel();
    return say(`${name} is your team`);
  }

  busy = true;
  const box = button.getBoundingClientRect();
  const from = `${box.x + box.width / 2}px ${box.y + box.height / 2}px`;
  const cover = document.createElement('div');
  cover.className = 'pick-cover';
  cover.setAttribute('aria-hidden', 'true');
  cover.style.background = button.dataset.colour ?? '';
  const crest = Object.assign(new Image(), { src: button.dataset.crest ?? '', alt: '' });
  const word = Object.assign(document.createElement('p'), { className: 'display', textContent: name });
  cover.append(crest, word);
  document.body.append(cover);
  const out = 'cubic-bezier(.22,1,.36,1)', back = 'cubic-bezier(.34,1.56,.64,1)';
  try {
    crest.animate([{ transform: 'scale(.3) rotate(-14deg)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none' }], { duration: 520, delay: 220, fill: 'backwards', easing: back });
    word.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 420, fill: 'backwards', easing: out });
    await cover.animate([{ clipPath: `circle(0 at ${from})` }, { clipPath: `circle(150vmax at ${from})` }], { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)' }).finished;
    set(team);
    showPanel();
    await new Promise((done) => setTimeout(done, 650));
    await cover.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 520, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).finished;
  } finally {
    set(team);
    cover.remove();
    busy = false;
  }
  say(`${name} is your team`);
}

export function watchPicks() {
  document.addEventListener('click', ({ target }) => {
    const button = (target as Element | null)?.closest?.<HTMLButtonElement>('[data-pick]');
    if (button) pick(button);
  });
}
