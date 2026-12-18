# Phone click tracking

Code: `src/modules/phone-tracking.ts` (one click listener on the document).
Every tap on a `tel:` or `sms:` link pushes to the GTM `dataLayer`
(container `GTM-W4QNPPMP`).

## Events

`phone_click`: parameters

| Parameter | Example | Answers |
| --- | --- | --- |
| `clinic` | `north-york` / `parliament` | which location's number was tapped |
| `page_clinic` | `north-york` (empty off clinic pages) | which location page it happened on |
| `page_path` | `/north-york-vet` | which page |
| `click_area` | `nav`, `topbar`, `footer`, `call-chooser`, `sticky-bar`, or the section id | where on the page |
| `contact_method` | `call` / `text` | call or SMS |
| `channel` | `paid_search`, `gmb`, `google_maps`, `organic_search`, `organic_social`, `paid_social`, `email`, `referral`, `direct` | where the visitor came from |
| `source`, `medium`, `campaign`, `landing_page`, `has_click_id` | `google` / `cpc` / `brand` | detail behind the channel |
| `click_id`, `click_time` | | unique id and ISO time of each click |
| `phone_number`, `link_text`, `page_title`, `page_location` | | detail |

`call_chooser_open`: the "Call / Text" buttons that open the clinic picker
(they do not dial). The number picked inside the dialog is a `phone_click`
with `click_area = call-chooser`. Parameters: `click_area`, `page_*`.

Override the area for a block with `data-track-area="name"` on it.

## GTM setup

Done as an unpublished draft in container `GTM-W4QNPPMP` (2026-12-18): 15
`dlv –` variables, triggers `CE – phone_click` and `CE – call_chooser_open`
(both only fire when Page Hostname is tvshospitals.com / www.), tags
`GA4 – phone_click` and `GA4 – call_chooser_open` on G-90WGTXWGW0.
Importable copy: `tools/sheet-sync/gtm-phone-import.json` (Merge, never
Overwrite). GA4 event parameter names: `clinic`, `page_clinic`, `click_area`,
`contact_method`, `visit_channel`, `visit_source`, `visit_medium`,
`visit_campaign`, `visit_landing_page`, `click_id`. Register the first eight
as custom dimensions in GA4. Publish the GTM container together with the new
site bundle.

The older manual steps below are kept for reference.

1. Variables, type Data Layer Variable: `clinic`, `page_clinic`, `page_path`,
   `click_area`, `contact_method`, `phone_number`, `link_text`.
2. Trigger, type Custom Event: `phone_click` (second one for `call_chooser_open`).
3. Tag, type GA4 Event, the site's GA4 configuration tag, event name
   `phone_click`, event parameters = the variables above. Same for
   `call_chooser_open`.
4. GA4 Admin → Custom definitions: register `clinic`, `page_clinic`,
   `click_area`, `contact_method` as event-scoped custom dimensions
   (`page_path` is already a standard dimension). Reports fill from then on.
5. Mark `phone_click` as a key event if wanted.
6. Check in GTM Preview (`?gtm_debug`) on a clinic page, then in GA4 DebugView.

Report: Explore → rows `clinic`, `page_clinic`, `page_path`, `click_area`;
value Event count, filtered to event `phone_click`.

## Notes

- Hrefs differ across the site (`tel:+14165467493`, `tel:(416)546-7493`);
  the module normalizes both to one number per clinic.
- A tel: link not matching either clinic is reported as `clinic: unknown`.
- Test: `tests/modules.spec.mjs` "phone tracking".

## Clean data: what is blocked

- The module sends only on `tvshospitals.com` / `www.tvshospitals.com`, as the
  top page (not in an iframe), in a non-automated browser. Same link twice in
  one second counts once.
- `loader.html` loads GTM itself only on those hosts (the old `?gtm=1`
  staging override is gone). **Paste the new GTM snippet into Webflow's site
  head code** — `loader.html` is the source, Webflow does not read it.
- In GTM, also give the GA4 tags a condition: `Page Hostname` matches RegEx
  `^(www\.)?tvshospitals\.com$`. In GA4: Admin > Data streams > the stream >
  Configure tag settings > Define internal traffic (office IPs) + Data filter
  Internal traffic = Active, and a developer-traffic filter.

## Channels (ads, organic, GMB, referral)

- Ads: Google Ads auto-tagging (`gclid`) or `utm_medium=cpc` → `paid_search`.
- **Google Business Profile**: GBP does not tag itself. Edit each profile's
  website link (and Appointment link) to
  `https://www.tvshospitals.com/north-york-vet?utm_source=google&utm_medium=organic&utm_campaign=gmb-north-york`
  (and `…/parliament-vet?…&utm_campaign=gmb-parliament`). Any `gmb`/`gbp` in
  source/medium/campaign → `gmb`. Without tags, Maps visits still show as
  `google_maps` when the referrer says so, otherwise `organic_search`.
- Social/email/referral are read from the referrer or UTMs.
- The channel is kept for the browser session, so a call tapped on page 3
  still credits the ad that brought the visitor.

## Google Sheet log (every click, one row)

1. New Google Sheet "TVS phone clicks". Extensions > Apps Script, paste
   `tools/sheet-sync/Code.gs`. Project settings > Script properties: add
   `TOKEN` = long random string.
2. Deploy > New deployment > Web app, Execute as Me, access Anyone. Copy the
   `/exec` URL.
3. GTM: Custom HTML tag on trigger `phone_click`, hostname condition as above:

```html
<script>
  fetch('https://script.google.com/macros/s/XXXX/exec', {
    method: 'POST', mode: 'no-cors', keepalive: true,
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({
      token: 'THE_TOKEN', hostname: location.hostname,
      click_id: {{DLV click_id}}, click_time: {{DLV click_time}},
      clinic: {{DLV clinic}}, page_clinic: {{DLV page_clinic}}, page_path: {{DLV page_path}},
      click_area: {{DLV click_area}}, contact_method: {{DLV contact_method}},
      channel: {{DLV channel}}, source: {{DLV source}}, medium: {{DLV medium}},
      campaign: {{DLV campaign}}, landing_page: {{DLV landing_page}},
      has_click_id: {{DLV has_click_id}}, phone_number: {{DLV phone_number}},
      link_text: {{DLV link_text}}, page_title: {{DLV page_title}}
    })
  });
</script>
```

The endpoint and token live in GTM, not in this public repo. The script
rejects wrong tokens, other hostnames, unknown values and repeated `click_id`s.
The log holds no names or personal data.

## Looker Studio report

Two sources: **GA4** (trend, channels, conversions) and the **Sheet "Clicks"**
(every click). Pages: (1) Overview: total clicks, call vs text, by clinic,
by day; (2) By clinic: clinic × page_path × click_area table, chart of
`click_area`; (3) Source: `channel` × `clinic`, campaign table, GMB profile
split via `campaign`; (4) Click log: the raw table with filters for date,
clinic, channel, page. Filters on every page: clinic, channel, date.

## Status (2026-12-18)

- Sheet "TVS phone clicks (live log)" (account relations@brandvm.com) and the
  Apps Script web app "TVS phone click log" are deployed and tested: bad
  token → `denied`, wrong host → `host`, repeat `click_id` → `dup`.
- GTM draft also holds `cHTML – phone_click to Sheet` (fires on
  `CE – phone_click`, live hostname only). Nothing is published yet.
- Looker Studio report "TVS Hospitals – Phone Clicks" (owner relations@brandvm.com,
  not shared yet) reads the Sheet: total clicks, clicks by clinic and by
  channel, a table (campaign, page, channel, area, clinic) and date / clinic /
  channel filters. To do: GA4 data source and the extra pages (by clinic,
  by source, raw log); make `phone_number` a text field in the data source.
- Do not paste the web app URL or token into this repo.
