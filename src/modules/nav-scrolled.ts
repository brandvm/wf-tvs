// Marks the nav bar while the page is scrolled: adds .is-scrolled to every
// .nav-bar (main nav and landing nav) once the page has moved from the top,
// and removes it at the top. The line itself is the Designer's transparent
// border on Nav Bar; styles.css only colours it.
export function initNavScrolled() {
  const bars = Array.from(document.querySelectorAll<HTMLElement>('.nav-bar')).filter((b) => !b.closest('.nav-stage'));
  if (!bars.length) return;
  let on: boolean | null = null;
  const update = () => {
    const next = window.scrollY > 0;
    if (next === on) return;
    on = next;
    bars.forEach((b) => b.classList.toggle('is-scrolled', next));
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}
