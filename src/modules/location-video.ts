// The clinic video on the location pages. It plays by itself, muted and
// looping, while it is on screen; the round button pauses and plays it
// (WCAG 2.2.2: anything that moves by itself needs a pause control).
// Markup: [data-location-video="<video address>"] holding
// video[data-location-video-media] (no src) and
// button[data-location-video-toggle] with the icon inside. The address is
// the Locations Video field; with none, the whole block is hidden.
// The file (~14 MB) is requested only when the block comes near the screen.
// Reduced motion or Data Saver: nothing loads or plays until the button.
const PLAY = 'ri-play-fill';
const PAUSE = 'ri-pause-fill';

export function initLocationVideo() {
  const blocks = Array.from(document.querySelectorAll<HTMLElement>('[data-location-video]'));
  if (!blocks.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

  blocks.forEach((block) => {
    const src = block.dataset.locationVideo?.trim();
    const video = block.querySelector<HTMLVideoElement>('video[data-location-video-media]');
    const button = block.querySelector<HTMLButtonElement>('[data-location-video-toggle]');
    if (!src) { block.hidden = true; return; }
    if (!video || !button) return;
    const icon = button.querySelector('i');
    let wanted = !reduce && !saveData; // what the visitor wants, kept while it is off screen
    let visible = false;

    const show = () => {
      const playing = !video.paused;
      button.setAttribute('aria-label', playing ? 'Pause the clinic video' : 'Play the clinic video');
      icon?.classList.toggle(PAUSE, playing);
      icon?.classList.toggle(PLAY, !playing);
    };
    const play = () => {
      if (!video.src) video.src = src;
      video.play().catch(() => { /* autoplay blocked: the button still plays it */ }).finally(show);
    };
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.addEventListener('play', show);
    video.addEventListener('pause', show);
    button.addEventListener('click', () => {
      wanted = video.paused;
      if (wanted) play(); else video.pause();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && wanted) play();
      else if (!visible && !video.paused) video.pause();
    }, { threshold: 0.25 }).observe(block);
    show();
  });
}
