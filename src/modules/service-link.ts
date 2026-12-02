// Service cards on tablet and phone: the full "Learn more" button at the
// bottom of each card goes to the same page as the card's circle link, which
// is hidden there. The circle's link is bound to the service in Webflow; the
// API can't bind the new one (MANUAL-TODO FE), so its address is copied here.
// Without JavaScript the button goes to /services.
export function initServiceLink() {
  document.querySelectorAll<HTMLElement>('.service-tile').forEach((tile) => {
    const from = tile.querySelector<HTMLAnchorElement>('.service-tile-link a[href]');
    const to = tile.querySelector<HTMLAnchorElement>('.service-tile-more a');
    const name = tile.querySelector('.service-tile-name')?.textContent?.trim();
    if (!from || !to) return;
    to.setAttribute('href', from.getAttribute('href')!);
    // Ten links that all read "Learn more": the service's name for screen readers.
    if (name) to.setAttribute('aria-label', `Learn more about ${name}`);
  });
}
