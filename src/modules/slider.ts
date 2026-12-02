// Slider: a row of cards that scrolls sideways, with previous and next
// buttons (the reviews). The row is a native scroller with scroll snap, so
// touch swipe, trackpad and keyboard scrolling all work without script; the
// module adds the buttons (each moves by one card) and makes the row loop:
// the cards that are off screen on one side move to the other side before
// the row runs out, so it goes round and round. No cards are copied.
// The order is left alone until the visitor uses the row, and while focus is
// inside it: cards moving ahead of the focus would make the Tab key never
// leave the row. If all cards fit, there is nothing to loop and the buttons
// are disabled. Markup: data-slider on the wrapper, data-slider-track on the
// scrolling row (its children are the cards), data-slider-prev and
// data-slider-next on the buttons. Reduced motion: the jump is instant.
export function initSlider() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll<HTMLElement>('[data-slider]').forEach((slider) => {
    const track = slider.querySelector<HTMLElement>('[data-slider-track]');
    const prev = slider.querySelector<HTMLButtonElement>('[data-slider-prev]');
    const next = slider.querySelector<HTMLButtonElement>('[data-slider-next]');
    if (!track) return;
    const cards = () => Array.from(track.children) as HTMLElement[];
    const edge = () => track.getBoundingClientRect();
    const overflows = () => track.scrollWidth - track.clientWidth > 1;
    // Where a card is, measured from where it should stop: the row's left
    // edge, or its centre where the Designer sets scroll-snap-align: center
    // (phones).
    const centred = () => getComputedStyle(cards()[0]).scrollSnapAlign.includes('center');
    const offset = (card: HTMLElement) => {
      const c = card.getBoundingClientRect();
      const t = edge();
      return centred() ? (c.left + c.right) / 2 - (t.left + t.right) / 2 : c.left - t.left;
    };
    // The card in place; while a button's scroll is still running, the card
    // it is heading for, so quick clicks add up.
    let target: HTMLElement | null = null;
    let idle = 0;
    const current = () => {
      if (target) return target;
      return cards().reduce((a, b) => (Math.abs(offset(b)) < Math.abs(offset(a)) ? b : a));
    };
    // Change the order of the cards without anything moving on screen: the
    // shift is measured on one card that stays where it is, and scroll snap is
    // off meanwhile (at some widths the browser snapped straight back, and the
    // row kept reordering itself). It comes back when the row is at rest. The
    // scroll this causes is not the visitor's, so it doesn't count as one.
    let own = 0;
    const reorder = (keep: HTMLElement, change: () => void) => {
      track.style.scrollSnapType = 'none';
      track.style.setProperty('overflow-anchor', 'none');
      const before = keep.getBoundingClientRect().left;
      change();
      const shift = keep.getBoundingClientRect().left - before;
      if (Math.abs(shift) > 0.5) track.scrollLeft += shift;
      own = performance.now();
      window.clearTimeout(idle);
      idle = window.setTimeout(rest, 160);
    };
    const rest = () => { target = null; own = performance.now(); track.style.scrollSnapType = ''; };
    const spareLeft = () => { const c = cards()[0]; return c.getBoundingClientRect().right < edge().left - 1 ? c : null; };
    const spareRight = () => { const c = cards()[cards().length - 1]; return c.getBoundingClientRect().left > edge().right + 1 ? c : null; };
    // Make sure there is a card waiting on that side.
    const refill = (dir: number) => {
      if (!overflows() || track.contains(document.activeElement)) return;
      const room = dir > 0 ? track.scrollWidth - track.clientWidth - track.scrollLeft : track.scrollLeft;
      if (room > cards()[0].offsetWidth) return;
      const spare = dir > 0 ? spareLeft() : spareRight();
      const keep = current();
      if (spare && spare !== keep) reorder(keep, () => (dir > 0 ? track.append(spare) : track.prepend(spare)));
    };
    const go = (dir: number) => {
      const from = current();
      let to = (dir > 0 ? from.nextElementSibling : from.previousElementSibling) as HTMLElement | null;
      if (!to || (dir > 0 && track.scrollWidth - track.clientWidth - track.scrollLeft < from.offsetWidth)) {
        refill(dir);
        to = (dir > 0 ? from.nextElementSibling : from.previousElementSibling) as HTMLElement | null;
      }
      if (!to) return;
      target = to;
      track.scrollBy({ left: offset(to), behavior: reduce ? 'auto' : 'smooth' });
    };
    const settle = () => { rest(); refill(1); refill(-1); };
    const update = () => {
      const off = !overflows();
      if (prev) prev.disabled = off;
      if (next) next.disabled = off;
    };
    prev?.addEventListener('click', () => go(-1));
    next?.addEventListener('click', () => go(1));
    track.addEventListener('pointerdown', () => { if (!target) { refill(1); refill(-1); } }, { passive: true });
    track.addEventListener('scroll', () => {
      const mine = !target && performance.now() - own < 120;
      window.clearTimeout(idle);
      idle = window.setTimeout(mine ? rest : settle, 160);
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
    // Centred, the first card has a neighbour on each side from the start.
    if (cards().length && overflows() && centred()) {
      const first = cards()[0];
      refill(-1);
      own = performance.now();
      track.scrollLeft += offset(first);
    }
  });
}
