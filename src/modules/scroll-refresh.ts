// Scroll refresh: ScrollTrigger (parallax, rise, the marquee) measures the
// page once. Accordions, the contact form switch, the blog filter and photos
// that load later change its height, and the effects below then run at the
// wrong place. When the page's height changes, they are measured again, once
// it has settled and, through refresh(true), only after scrolling has stopped.
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initScrollRefresh() {
  let height = document.body.offsetHeight;
  let timer = 0;
  new ResizeObserver(() => {
    const now = document.body.offsetHeight;
    if (Math.abs(now - height) < 2) return;
    height = now;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(true), 200);
  }).observe(document.body);
}
