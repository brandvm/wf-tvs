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
//   click_id, click_time   unique id + ISO time of the click (dedupes the sheet log)
//   click_area     where on the page: nav | topbar | footer | call-chooser |
//                  sticky-bar | <section id or first class> (override with
//                  data-track-area="…" on the link or any parent)
//   link_text      the visible label
//   channel        paid_search | paid_social | gmb | google_maps | organic_search |
//                  organic_social | email | referral | direct (where the visit
//                  came from, kept for the whole browser session)
//   source, medium, campaign, landing_page, has_click_id   the detail behind it
//
// Clean data: nothing is pushed unless the page runs on the real site
// (tvshospitals.com), at the top level (not inside an iframe), in a browser
// that is not automated; the same link tapped twice within a second counts once.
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

const LIVE_HOSTS = ['tvshospitals.com', 'www.tvshospitals.com'];
type DataLayer = Record<string, unknown>[];

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|baidu|yandex|brave|startpage)\./i;
const SOCIAL = /(^|\.)(facebook|instagram|l\.instagram|m\.facebook|lm\.facebook|linkedin|t\.co|twitter|x|pinterest|tiktok|youtube|reddit)\.(com|co)$/i;

type Attribution = { channel: string; source: string; medium: string; campaign: string; landing_page: string; has_click_id: boolean };

function classify(): Attribution {
  const q = new URLSearchParams(location.search);
  const utm = (k: string) => (q.get(`utm_${k}`) || '').toLowerCase().trim();
  let source = utm('source');
  let medium = utm('medium');
  const campaign = utm('campaign');
  const clickId = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid'].some((k) => q.has(k));
  let refHost = '';
  try { refHost = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch { /* bad referrer */ }
  if (refHost === 'tvshospitals.com') refHost = ''; // our own pages are not a source
  const refPath = (() => { try { return new URL(document.referrer).pathname; } catch { return ''; } })();

  const tag = `${source} ${medium} ${campaign}`;
  let channel = 'direct';
  if (/(^|[^a-z])(gmb|gbp|google[-_ ]?business|business[-_ ]?profile|google[-_ ]?my[-_ ]?business)([^a-z]|$)/.test(tag)) channel = 'gmb';
  else if (q.has('gclid') || q.has('gbraid') || q.has('wbraid') || /^(cpc|ppc|paid|paidsearch|paid_search|sem)$/.test(medium)) channel = 'paid_search';
  else if (q.has('msclkid')) channel = 'paid_search';
  else if (q.has('fbclid') && /paid|cpc|ads?/.test(medium + source) || /^(paid[-_ ]?social|social[-_ ]?paid|cpm)$/.test(medium)) channel = 'paid_social';
  else if (/^e-?mail$|newsletter/.test(medium) || source === 'email') channel = 'email';
  else if (/^(social|social[-_ ]?network|organic[-_ ]?social)$/.test(medium)) channel = 'organic_social';
  else if (medium === 'organic') channel = 'organic_search';
  else if (medium === 'referral') channel = 'referral';
  else if (refHost) {
    if (/^maps\.google\./.test(refHost) || (SEARCH.test(refHost) && /^\/maps/.test(refPath))) channel = 'google_maps';
    else if (SEARCH.test(refHost)) channel = 'organic_search';
    else if (SOCIAL.test(refHost)) channel = 'organic_social';
    else channel = 'referral';
  } else if (q.has('fbclid')) channel = 'organic_social';
  if (!source) source = refHost || (channel === 'direct' ? '(direct)' : channel);
  if (!medium) medium = channel === 'direct' ? '(none)' : channel;
  return { channel, source, medium, campaign: campaign || '(none)', landing_page: location.pathname, has_click_id: clickId };
}

// Kept for the browser session. A later visit that brings its own campaign
// tags or an outside referrer replaces it; plain navigation inside the site
// keeps it, so a click three pages deep still credits the ad that brought
// the visitor.
function attribution(): Attribution {
  const KEY = 'wfc_attr';
  let saved: Attribution | null = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  const now = classify();
  const fresh = now.channel !== 'direct';
  if (saved && !fresh) return saved;
  try { sessionStorage.setItem(KEY, JSON.stringify(now)); } catch { /* storage blocked */ }
  return now;
}

function allowed() {
  if (!LIVE_HOSTS.includes(location.hostname)) return false; // staging, previews, localhost, mirrors
  if (window.top !== window.self) return false; // inside an iframe
  if (navigator.webdriver) return false; // automated browsers
  return true;
}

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
  if (!allowed()) return;
  const attr = attribution();
  const w = window as unknown as { dataLayer?: DataLayer };
  const push = (data: Record<string, unknown>) => {
    (w.dataLayer = w.dataLayer || []).push({
      click_id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
      click_time: new Date().toISOString(),
      page_clinic: pageClinic(),
      page_path: location.pathname,
      page_title: document.title,
      page_location: location.href,
      ...attr,
      ...data,
    });
  };

  let last = '';
  let lastAt = 0;
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="tel:" i], a[href^="sms:" i]');
    if (!link) return;
    const stamp = `${link.getAttribute('href')}|${link.hasAttribute('data-call-chooser')}`;
    if (stamp === last && Date.now() - lastAt < 1000) return; // double tap
    last = stamp;
    lastAt = Date.now();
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
