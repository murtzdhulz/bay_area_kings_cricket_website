// The game on the "page not found" page: tap-ups, like a batter bouncing the ball on the bat.
// Each tap sends the ball back up. It gets a little quicker as you go, and it's over when the ball reaches the grass.
// Distances are in the drawing's own units (1000 across), so it plays the same on every screen.
const REST = { x: 500, y: 235, size: 1 }; // the ball as the zero in 404
const RADIUS = 176;
const GRASS = 380;
const TOP = 95;

export function tapUps() {
  const field = document.querySelector<SVGSVGElement>('[data-field]');
  if (!field) return;
  const ball = field.querySelector<SVGGElement>('[data-ball]')!;
  const seam = field.querySelector<SVGGElement>('.nf-spin')!;
  const score = document.querySelector<HTMLElement>('[data-score]')!;
  const result = document.querySelector<HTMLElement>('[data-result]')!;
  const play = document.querySelector<HTMLButtonElement>('[data-play]')!;
  document.querySelector<HTMLElement>('[data-game]')!.hidden = false;

  let state: 'rest' | 'up' | 'back' = 'rest';
  let { x, y, size } = REST;
  let vx = 0;
  let vy = 0;
  let turn = 0;
  let taps = 0;
  let last = 0;
  let wait = 0;
  // Phones draw the field small, so the ball stays bigger there.
  const small = () => (field.getBoundingClientRect().width < 560 ? 0.52 : 0.4);
  const gravity = () => 1250 * (1 + Math.min(taps, 40) * 0.025);

  const draw = () => {
    ball.setAttribute('transform', `translate(${x - REST.x * size} ${y - REST.y * size}) scale(${size})`);
    seam.style.transform = `rotate(${turn}deg)`;
  };

  // `side` is where the ball was tapped, from -1 (left) to 1 (right). It goes off the other way.
  const tap = (side: number) => {
    if (state === 'back') return;
    if (state === 'rest') {
      taps = 0;
      state = 'up';
      result.textContent = '';
      field.classList.add('is-playing');
      last = performance.now();
      requestAnimationFrame(frame);
    }
    taps++;
    score.textContent = String(taps);
    vy = -Math.sqrt(2 * gravity() * Math.max(60, y - TOP));
    vx = Math.max(-420, Math.min(420, vx * 0.4 - side * 260 + (Math.random() - 0.5) * 160));
  };

  const finish = () => {
    state = 'back';
    wait = 0.7;
    let best = 0;
    try {
      best = Number(localStorage.getItem('tap-ups')) || 0;
      if (taps > best) localStorage.setItem('tap-ups', String(taps));
    } catch { /* Private browsing: no best score, the game still works. */ }
    const line = `Lost in the long grass after ${taps}.`;
    result.textContent = taps > best ? `${line}${best ? ' Your best yet.' : ''}` : `${line} Your best is ${best}.`;
    play.textContent = 'Go again';
  };

  const frame = (now: number) => {
    if (!field.isConnected) return;
    // A tab left in the background carries on where it was instead of jumping ahead.
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    if (state === 'up') {
      size += (small() - size) * Math.min(1, dt * 9);
      vy += gravity() * dt;
      x += vx * dt;
      y += vy * dt;
      turn += vx * dt * 0.8;
      const edge = RADIUS * size;
      if (x < edge || x > 1000 - edge) {
        x = Math.max(edge, Math.min(1000 - edge, x));
        vx = -vx;
      }
      if (y > GRASS) finish();
    } else if ((wait -= dt) > 0) {
      y = Math.min(y + 160 * dt, GRASS + 45); // sinks into the grass
    } else {
      // Rolls back to its place as the zero.
      const k = Math.min(1, dt * 7);
      x += (REST.x - x) * k;
      y += (REST.y - y) * k;
      size += (REST.size - size) * k;
      turn -= turn * k;
      if (Math.abs(REST.size - size) < 0.004 && Math.abs(REST.x - x) < 1) {
        ({ x, y, size } = REST);
        [turn, vx] = [0, 0];
        state = 'rest';
        score.textContent = '';
        draw();
        return;
      }
    }
    draw();
    requestAnimationFrame(frame);
  };

  field.addEventListener('pointerdown', (event) => {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(field.getScreenCTM()!.inverse());
    // Fingers get some room around the ball.
    const reach = RADIUS * size * (state === 'rest' ? 1 : 1.45);
    if (Math.hypot(at.x - x, at.y - y) > reach) return;
    event.preventDefault();
    tap(Math.max(-1, Math.min(1, (at.x - x) / (RADIUS * size))));
  });
  // The button starts the game, and on a keyboard it (or the space bar) keeps the ball up once it's on its way down.
  play.addEventListener('click', () => {
    if (state === 'rest' || vy > 0) tap((x - REST.x) / 500);
  });
}
