// Staggered reveal: cards (or any items) fade in and rise a little, one after
// the other, as they scroll into view. Used wherever a group of cards sits:
// why-choose cards, service tiles, team, reviews, blog cards…
// Markup: data-reveal-stagger on the group. The items are its direct
// children, or, when some descendants carry data-reveal-item, those.
// Optional on the group: data-reveal-stagger="<seconds between items>"
// (default 0.08), data-reveal-y="<rise in px>" (default 24, 0 for none),
// data-reveal-scale="<starting scale>" (default 1: no scaling), and
// data-reveal-order="x" to reveal from left to right by where each item
// sits on screen rather than in page order (a marquee, whose clones sit
// beside the originals): the delay follows the item's position across the
// window, so what is visible plays first and the rest follows at once.
// Items that enter together are staggered together, so a long grid reveals
// row by row as it scrolls in, not all at once. It plays once. What enters is
// watched live (IntersectionObserver): ScrollTrigger measured the page once,
// and accordions, the contact form switch, the blog filter and late photos
// change its height afterwards, so cards came in late, early or never.
// Items jumped over (the End key, an anchor) appear at once. Nothing is
// hidden by CSS: without JavaScript, in the Webflow
// Designer and for visitors who ask for reduced motion, everything is simply
// visible. The inline transform is cleared afterwards so hover effects on
// the cards keep working.
import gsap from 'gsap';

// The bundle loads after the page's load event (loader.html, piece 3). When
// that is late, cards already on screen have been seen: hiding them to fade
// them in again would blink. They stay as they are; only cards still below
// the fold reveal. On a quick load the entrance plays as before.
const LATE_BOOT_MS = 1000;

// An item starts as its top edge comes in (2% of the window above the bottom
// edge). Everything above the window counts as entered, so nothing that was
// jumped over stays hidden.
const ROOT_MARGIN = '1000000px 0px -2% 0px';

export function initReveal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const late = performance.now() > LATE_BOOT_MS;
  const seen = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0 && r.width > 0;
  };
  document.querySelectorAll<HTMLElement>('[data-reveal-stagger]').forEach((group) => {
    const marked = group.querySelectorAll<HTMLElement>('[data-reveal-item]');
    const all = marked.length ? Array.from(marked) : (Array.from(group.children) as HTMLElement[]);
    const items = late ? all.filter((el) => !seen(el)) : all;
    if (!items.length) return;
    const num = (value: string | undefined, fallback: number) => {
      const n = parseFloat(value ?? '');
      return Number.isFinite(n) ? n : fallback;
    };
    const each = num(group.dataset.revealStagger, 0.08) || 0.08;
    const y = num(group.dataset.revealY, 24);
    const scale = num(group.dataset.revealScale, 1);
    const byX = group.dataset.revealOrder === 'x';
    // Left to right: the item's place across the window (0 at the left edge,
    // 1 at the right) times the spread of about eight items.
    const stagger = byX
      ? (_: number, el: Element) => Math.min(Math.max(el.getBoundingClientRect().left / window.innerWidth, 0), 1) * each * 8
      : each;
    // Opacity only, never visibility: a hidden card would drop out of the Tab
    // order until it had scrolled in (the team cards are focusable).
    gsap.set(items, { opacity: 0, y, scale });
    const clear = 'transform,opacity,visibility';
    const show = (batch: HTMLElement[]) => gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: byX ? 0.9 : 0.7, ease: 'power3.out', stagger, overwrite: true, clearProps: clear });
    // A left-to-right group (the marquee) is watched as a whole: most of its
    // items are clipped, so the observer would never see them enter.
    const observer = new IntersectionObserver((entries) => {
      const entered = entries.filter((entry) => entry.isIntersecting);
      if (!entered.length) return;
      entered.forEach((entry) => observer.unobserve(entry.target));
      if (byX) { show(items); return; }
      const passed = entered.filter((entry) => entry.boundingClientRect.bottom < 0).map((entry) => entry.target as HTMLElement);
      if (passed.length) gsap.set(passed, { clearProps: clear });
      const onScreen = entered.filter((entry) => entry.boundingClientRect.bottom >= 0).map((entry) => entry.target as HTMLElement);
      if (onScreen.length) show(onScreen);
    }, { rootMargin: ROOT_MARGIN });
    (byX ? [group] : items).forEach((el) => observer.observe(el));
  });
}
