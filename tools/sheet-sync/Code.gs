/**
 * Phone click log: receives one POST per phone_click from the GTM tag and
 * appends a row to the "Clicks" sheet. Looker Studio reads that sheet.
 *
 * Setup: see docs/handoff/PHONE-TRACKING.md ("Google Sheet log").
 * Set SHEET_ID and TOKEN below (the real values live only in the deployed script and the GTM tag, never in this public repo).
 * Deploy: Deploy > New deployment > Web app, Execute as: Me,
 * Who has access: Anyone. Copy the /exec URL into the GTM tag.
 */
const SHEET_ID = 'PASTE_SPREADSHEET_ID'; // from the sheet's URL
const TOKEN = 'PASTE_LONG_RANDOM_STRING'; // same value as in the GTM tag
const COLUMNS = [
  'received_at', 'click_time', 'click_id', 'clinic', 'page_clinic', 'page_path',
  'click_area', 'contact_method', 'channel', 'source', 'medium', 'campaign',
  'landing_page', 'has_click_id', 'phone_number', 'link_text', 'page_title', 'hostname',
];
const CLINICS = ['north-york', 'parliament', 'unknown'];
const CHANNELS = ['paid_search', 'paid_social', 'gmb', 'google_maps', 'organic_search',
  'organic_social', 'email', 'referral', 'direct'];

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out('bad json'); }
  // Soft barrier: wrong token, wrong host or a made-up value never reaches the sheet.
  if (!d || d.token !== TOKEN) return out('denied');
  if (!/^(www\.)?tvshospitals\.com$/.test(String(d.hostname || ''))) return out('host');
  if (CLINICS.indexOf(d.clinic) < 0 || CHANNELS.indexOf(d.channel) < 0) return out('values');
  if (['call', 'text'].indexOf(d.contact_method) < 0) return out('values');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Clicks') || ss.insertSheet('Clicks');
    if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
    // Same click_id twice (GTM retry) is written once; checks the last 500 rows.
    const n = Math.min(sheet.getLastRow() - 1, 500);
    if (n > 0) {
      const col = COLUMNS.indexOf('click_id') + 1;
      const ids = sheet.getRange(sheet.getLastRow() - n + 1, col, n, 1).getValues();
      if (ids.some(function (r) { return r[0] === d.click_id; })) return out('dup');
    }
    d.received_at = new Date();
    const row = COLUMNS.map(function (c) {
      const v = d[c];
      return typeof v === 'string' ? v.slice(0, 200) : (v === undefined ? '' : v);
    });
    sheet.appendRow(row);
  } finally { lock.releaseLock(); }
  return out('ok');
}

function out(msg) {
  return ContentService.createTextOutput(msg);
}
