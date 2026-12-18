// Phone tracking: every tap on a tel: (call) or sms: (text) link pushes one
// event to the GTM dataLayer, so GA4 can report clicks per clinic, per page
// and per place on the page.
//
//   event          phone_click
//   contact_method call | text
//   clinic         the clinic whose number was tapped (north-york | parliament)
//   phone_number   +14165467493 (always the same format, whatever the href says)
//   page_clinic    the clinic the page belongs to (/north-york-vet → north-york),
//                  empty on pages that are not a clinic page
//   page_path      /north-york-vet
//   page_title, page_location
//   click_area     where on the page: nav | topbar | footer | call-chooser |
//                  sticky-bar | <section id or first class> (override with
//                  data-track-area="…" on the link or any parent)
//   link_text      the visible label
//
// The "Call / Text" buttons that open the Call Chooser (data-call-chooser)
// are tel: links that do not dial: they push call_chooser_open instead; the
// number picked inside the dialog then counts as the phone_click.
// Listens on the document, so links added later (CMS, dialogs) are covered.
const CLINICS: Record<string, string> = {
  '+14165467493': 'north-york',
  '+16473473300': 'parliament',
};
const CLINIC_PATHS: [string, string][] = [
  ['north-york', 'north-york'],
  ['parliament', 'parliament'],
];

type DataLayer = Record<string, unknown>[];

// "tel:(416)546-7493", "tel:+1 416-546-7493" and "tel:4165467493" are one number.
function normalize(href: string) {
  const digits = href.replace(/^(tel|sms):/i, '').split(/[?;,]/)[0].replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return digits ? `+${digits}` : '';
}

function clickArea(link: Element) {
  const named = link.closest('[data-track-area]')?.getAttribute('data-track-area');
  if (named) return named;
  if (link.closest('dialog')) return 'call-chooser';
  if (link.closest('footer')) return 'footer';
  if (link.closest('[class*="topbar"]')) return 'topbar';
  if (link.closest('nav, header, [class*="g-nav"]')) return 'nav';
  if (link.matches('[class*="landing-action"]') || link.closest('[class*="landing-action"]')) return 'sticky-bar';
  const section = link.closest('section');
  if (section) return section.id || section.classList[0] || 'section';
  return 'page';
}

function pageClinic() {
  const path = location.pathname.toLowerCase();
  return CLINIC_PATHS.find(([part]) => path.includes(part))?.[1] ?? '';
}

export function initPhoneTracking() {
  const w = window as unknown as { dataLayer?: DataLayer };
  const push = (data: Record<string, unknown>) => {
    (w.dataLayer = w.dataLayer || []).push({
      page_clinic: pageClinic(),
      page_path: location.pathname,
      page_title: document.title,
      page_location: location.href,
      ...data,
    });
  };

  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="tel:" i], a[href^="sms:" i]');
    if (!link) return;
    const area = clickArea(link);
    const text = (link.getAttribute('aria-label') || link.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (link.hasAttribute('data-call-chooser')) {
      push({ event: 'call_chooser_open', click_area: area, link_text: text });
      return;
    }
    const href = link.getAttribute('href') || '';
    const number = normalize(href);
    push({
      event: 'phone_click',
      contact_method: /^sms:/i.test(href) ? 'text' : 'call',
      clinic: CLINICS[number] ?? 'unknown',
      phone_number: number,
      click_area: area,
      link_text: text,
    });
  });
}
