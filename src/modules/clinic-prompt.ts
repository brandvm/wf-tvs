// Clinic prompt: on Contact, a dialog asks which clinic is closest when
// nothing else has chosen one (contact-tabs: hash, ?clinic, previous page),
// then the matching form is selected. Runs after contact-tabs.
// Markup: <dialog data-clinic-prompt> with buttons
// data-clinic-prompt-choice="<contact tab key>" and data-clinic-prompt-close.
// A choice, here or on the page's own switch, is remembered (localStorage).
// Closing without choosing keeps it away for the visit (sessionStorage).
// Without JavaScript the dialog stays closed and both forms show.
const CHOICE = 'tvs-clinic';
const CLOSED = 'tvs-clinic-prompt-closed';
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
  if (read(() => sessionStorage, CLOSED)) return;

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
  dialog.addEventListener('close', () => {
    write(() => sessionStorage, CLOSED, '1');
    lock(false);
  });
  // Focus starts on the dialog, so no button looks already chosen.
  dialog.tabIndex = -1;
  dialog.style.outline = 'none';
  dialog.showModal();
  dialog.focus({ preventScroll: true });
  lock(true);
}
