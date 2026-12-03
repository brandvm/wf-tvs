// Clinic prompt: on Contact, a dialog asks which clinic is closest when
// nothing else has chosen one (contact-tabs: hash, ?clinic, previous page),
// then the matching form is selected. Runs after contact-tabs.
// Markup: <dialog data-clinic-prompt> with buttons
// data-clinic-prompt-choice="<contact tab key>" and data-clinic-prompt-close.
// A choice, here or on the page's own switch, is remembered (localStorage).
// Closing without choosing saves nothing: the next load asks again.
// Distance (optional): a choice carries data-clinic-prompt-at="<lat>,<lng>"
// and holds a [data-clinic-prompt-distance]; a [data-clinic-prompt-locate]
// button with a [data-clinic-prompt-status] text asks for the visitor's
// position (at once when already allowed). Straight-line kilometres, worked
// out in the browser; the position is neither sent nor stored.
// Without JavaScript the dialog stays closed and both forms show.
const CHOICE = 'tvs-clinic';
const read = (store: () => Storage, key: string) => {
  try { return store().getItem(key); } catch { return null; }
};
const write = (store: () => Storage, key: string, value: string) => {
  try { store().setItem(key, value); } catch { /* storage blocked: ask again next time */ }
};

export function initClinicPrompt() {
  const dialog = document.querySelector<HTMLDialogElement>('dialog[data-clinic-prompt]');
  const root = document.querySelector<HTMLElement>('[data-contact-tabs]');
  if (!dialog || !root || typeof dialog.showModal !== 'function') return;
  const tabs = Array.from(root.querySelectorAll<HTMLElement>('[data-contact-tab]'));
  const tabFor = (key: string | null | undefined) => tabs.find((tab) => tab.dataset.contactTab === key);
  tabs.forEach((tab) => tab.addEventListener('click', () => write(() => localStorage, CHOICE, tab.dataset.contactTab ?? '')));

  if (tabs.some((tab) => tab.getAttribute('aria-checked') === 'true')) return;
  const saved = tabFor(read(() => localStorage, CHOICE));
  if (saved) { saved.click(); return; }

  const lock = (on: boolean) => window.dispatchEvent(new CustomEvent(on ? 'scroll:lock' : 'scroll:unlock'));
  dialog.querySelectorAll<HTMLElement>('[data-clinic-prompt-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const tab = tabFor(button.dataset.clinicPromptChoice);
      dialog.close();
      if (!tab) return;
      tab.click();
      tab.focus({ preventScroll: true });
      // Below the fold (phones): bring the switch and form up, clear of the
      // sticky nav.
      const box = tab.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) {
        tab.style.scrollMarginTop = '8em';
        tab.scrollIntoView({ block: 'start' });
      }
    });
  });
  dialog.querySelector('[data-clinic-prompt-close]')?.addEventListener('click', () => dialog.close());
  // A click on the dialog element itself (not its content) is the backdrop.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => lock(false));
  initDistance(dialog);
  // Focus starts on the dialog, so no button looks already chosen.
  dialog.tabIndex = -1;
  dialog.style.outline = 'none';
  dialog.showModal();
  dialog.focus({ preventScroll: true });
  lock(true);
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const kmBetween = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

function initDistance(dialog: HTMLElement) {
  const locate = dialog.querySelector<HTMLButtonElement>('[data-clinic-prompt-locate]');
  const status = dialog.querySelector<HTMLElement>('[data-clinic-prompt-status]');
  const clinics = Array.from(dialog.querySelectorAll<HTMLElement>('[data-clinic-prompt-at]')).flatMap((choice) => {
    const line = choice.querySelector<HTMLElement>('[data-clinic-prompt-distance]');
    const [lat, lng] = (choice.dataset.clinicPromptAt ?? '').split(',').map(Number);
    if (!line) return [];
    line.hidden = true;
    line.style.display = 'none';
    return Number.isFinite(lat) && Number.isFinite(lng) ? [{ line, lat, lng }] : [];
  });
  if (!locate) return;
  if (!status || !clinics.length || !navigator.geolocation) { locate.style.display = 'none'; return; }

  const find = () => {
    locate.disabled = true;
    status.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const found = clinics.map((clinic) => ({ ...clinic, km: kmBetween(coords.latitude, coords.longitude, clinic.lat, clinic.lng) }));
      const nearest = Math.min(...found.map((clinic) => clinic.km));
      found.forEach(({ line, km }) => {
        const far = km < 1 ? 'Less than 1 km away' : `About ${Math.round(km)} km away`;
        line.textContent = km === nearest ? `${far} · Closest` : far;
        line.hidden = false;
        line.style.display = '';
      });
      locate.style.display = 'none';
    }, () => {
      locate.disabled = false;
      status.textContent = 'We couldn’t get your location. Please choose a clinic.';
    }, { timeout: 10000, maximumAge: 600000 });
  };
  locate.addEventListener('click', find);
  navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted') find(); }).catch(() => { /* ask on click */ });
}
