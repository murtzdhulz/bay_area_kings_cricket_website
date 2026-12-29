// Opt in a complete block or the direct children of a list/grid. Keep the DOM
// readable by default, including before hydration and on history restoration.
export function revealPage() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const controller = new AbortController();
  const { signal } = controller;
  const running = new Map<Element, Animation>();
  const targets = document.querySelectorAll('main [data-reveal], main [data-reveal-items] > *, body > footer');
  let opening = true;
  const observer = new IntersectionObserver((entries) => {
    // Whatever is on screen when the page opens has already been seen. Fading it in now would make it blink.
    if (opening) {
      opening = false;
      entries.forEach(({ isIntersecting, target }) => isIntersecting && observer.unobserve(target));
      return;
    }
    const rowIndex = new Map<Element, Map<number, number>>();
    for (const { isIntersecting, target, boundingClientRect } of entries) {
      if (!isIntersecting || signal.aborted) continue;
      observer.unobserve(target);
      if (target.matches(':focus-within') || boundingClientRect.top < 0) continue;

      // Restart the stagger on each visible row, not at the start of a roster.
      const parent = target.parentElement!;
      const rows = rowIndex.get(parent) ?? new Map<number, number>();
      rowIndex.set(parent, rows);
      const y = Math.round(boundingClientRect.top);
      const column = rows.get(y) ?? 0;
      rows.set(y, column + 1);
      const animation = target.animate(
        [{ opacity: 0, translate: '0 16px' }, { opacity: getComputedStyle(target).opacity, translate: '0 0' }],
        { duration: 500, delay: Math.min(column * 60, 240), fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' },
      );
      running.set(target, animation);
      animation.onfinish = () => running.delete(target);
    }
  });

  function show(el: Element) {
    observer.unobserve(el);
    running.get(el)?.cancel();
    running.delete(el);
  }
  function showDestination() {
    const destination = document.querySelector(':target');
    if (!destination) return;
    targets.forEach((el) => {
      if (destination.contains(el) || el.contains(destination)) show(el);
    });
  }
  function stop() {
    controller.abort();
    observer.disconnect();
    running.forEach((animation) => animation.cancel());
    running.clear();
  }

  targets.forEach((el) => observer.observe(el));
  showDestination();
  window.addEventListener('hashchange', showDestination, { signal });
  document.addEventListener('focusin', (event) => {
    for (let el = event.target as Element | null; el; el = el.parentElement) show(el);
  }, { signal });
  // Filtering should replace the current list immediately, never play it again.
  const showFiltered = () => document.querySelectorAll('[data-player], [data-slot]').forEach(show);
  document.querySelectorAll('main input, main select, [data-role-filter]').forEach((control) => {
    control.addEventListener(control.matches('button') ? 'click' : 'input', showFiltered, { signal });
  });
  reduced.addEventListener('change', stop, { signal });
  document.addEventListener('astro:before-swap', stop, { signal });
}
