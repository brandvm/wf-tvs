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
| `phone_number`, `link_text`, `page_title`, `page_location` | | detail |

`call_chooser_open`: the "Call / Text" buttons that open the clinic picker
(they do not dial). The number picked inside the dialog is a `phone_click`
with `click_area = call-chooser`. Parameters: `click_area`, `page_*`.

Override the area for a block with `data-track-area="name"` on it.

## GTM setup (not done by the code)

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
