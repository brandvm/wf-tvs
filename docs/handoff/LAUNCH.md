# TVS launch list

Pre-launch check run by Claude on 2026-12-02 against
https://wf-tvs.webflow.io and https://www.tvshospitals.com. The checks were
made on the published pages (the Webflow connection was down then); site
settings and form notification addresses were not read.

## Fixed on staging (2026-12-02, afternoon)

Done by Claude after the person reconnected `webflow-wf-tvs`; published to
wf-tvs.webflow.io only.

- [x] **Google Tag Manager** `GTM-W4QNPPMP` is in the site head code (and
      `loader.html`). Off on webflow.io so tests don't reach the client's
      reports; GTM no longer loads on staging at all (no `?gtm=1`); test with GTM Preview on the live site. Checked: loads on
      www.tvshospitals.com (simulated), not on staging. Only Tag Manager's
      script was checked, not what fires inside it. The no-JavaScript
      fallback that live has was not added.
- [x] **Structured data**: Home (page schema), both clinics (an Embed next to
      each clinic's form on the Locations template, so a change of hours must
      be made there too), every blog post (template head code). Same facts as
      live; `dateModified`, `description` and `articleSection` left out of
      posts. Every block parses. Left: an apostrophe shows as `&#39;` in three post
      headlines, as it does on live (`dog-allergies-itching`,
      `pet-annual-wellness-exam`, `when-a-cat-wont-eat`).
- [x] **Three missing blog posts** published; text matches live.
- [x] **Share image** (default) on Home, Services, Blog, Contact.
- [x] **404 page**: heading, message, Back to home, Contact Us.

### Asked for later the same day

- [x] Service hero lines up with the other sections on large screens (new
      Layout variable Service Hero/Padding Left). On staging.
- [x] Footer credit "Website by: Brand Vision". On staging.
- [x] Clinic video on both location pages from the Locations Video field: the
      same file as the landing hero (MD5 identical). Markup on staging; autoplay
      and pause (module `location-video`) wait for the push.
- [x] Nav border on scroll, 8% of the text colour (module `nav-scrolled`).
      Waits for the push.
- [x] Seven page titles lost their ending period. On staging.
- [x] Home photo on phones fades out, both pets in frame. On staging.
- [x] Hero buttons side by side on phones; call icon at the left edge. On staging.
- [x] Services banner dog on phones. On staging.
- [x] Article breadcrumb above the cover on tablet and phone. On staging.
- [x] Service cards: circle link hidden and "Learn more" at the bottom on tablet
      and phone (on staging); its own service link waits for the push (FE).
- [x] Reviews loop (module `slider`), centred and edge to edge on phones. Waits
      for the push.
- [x] Article links in the text's colour, underlined. Waits for the push.
- [x] Home About collage: team and vet photos replaced from Figma (311:15, 311:22), new
      alt text. On staging.
- [x] About Us hero photo replaced from Figma (291:925). On staging. The full photo (1448x1086,
      the largest in Figma) is used, framed by About Hero Photo and the Layout variables About
      Hero/Photo Width and Photo Top (992px up), and by its Tablet and Mobile styles.
- [x] About Us story photo is the clinic video, autoplay, no button (asked for). On staging. Same
      file and module (`location-video`) as the location pages; the module needs a button, so the
      block holds a `hidden` one. Reduced motion or Data Saver shows the still.
- [ ] No pause control on that video (WCAG 2.2.2). The person's choice, 2026-12-02.
- [x] Ten service hero photos replaced from Figma (frames 307:3 to 307:201), new alt text. On
      staging. Tablet: Service Hero Media is 5:4 (max 44em) and the photo sits at 50% 15%, so the
      portrait photos keep their heads; phones keep Photo Height, with the same position.
- [x] Both location card photos replaced from Figma (313:41, 313:61). On staging.
- [x] Home hero: "1,000+ happy customers". Home Team section no longer jumps (Team List). On staging.
- [x] Cards that came in late or never (modules `reveal`, `scroll-refresh`), and the lines above the
      first row in How we can help (untitled groups). On staging.
- [ ] About Us team photo is a dachshund, but its alt text still describes the team.
- [ ] The name sewn on the blue scrubs is garbled and differs in the three new photos (Home team,
      Home vet, About hero). Owner: person, before launch.

## Must fix before launch

- [ ] **Tag Manager triggers**: a person checks in GTM that they match the new
      site's forms and buttons (they were made for the old site).
- [ ] **Five scheduled posts**: they exist here as drafts, matching live. Set
      the same dates: `periodontal-disease-dogs-health-effects` (Dec 8),
      `holiday-foods-plants-toxic-pets` (Dec 15),
      `dog-arthritis-symptoms-senior-dogs` (Dec 22),
      `winter-parasite-prevention-pets` (Dec 29),
      `pet-blood-tests-x-rays-costs` (Jan 5). Owner: person.
- [ ] **No release.** `RELEASE` is null and the repo has no tag, so the
      custom domain would run the staging bundle. Tag a CI-passed commit and
      set `RELEASE` in the head code. Owner: Claude, with OK.
- [ ] **301 redirects.** Export them from the live site (Site settings ›
      Publishing › 301 redirects) and import them on the new one; the API
      can't read them. Owner: person.
- [ ] **Form notification addresses** (MANUAL-TODO AF, AJ, BB) to the clinic
      inboxes, then one real submission of each form. Owner: person.

## Decide before launch

- [x] **Service page titles without "Toronto": kept as is** (the person,
      2026-12-02, after seeing both side by side). The new approved copy stays.
- [ ] **Service meta descriptions are 307–375 characters**; Google shows about
      155, so they get cut. Owner: person, Claude can draft.
- [ ] **No privacy policy** (none on live either), while the forms collect
      names, addresses and phone numbers. Owner: client.
- [ ] "1,000+ happy patients", "4.8 from 1,000+ reviews": still unconfirmed.
      Owner: client.
- [ ] Conversion-pass items still open in BUILD-NOTES: click and form events,
      services mobile action bar, FAQ structured data. Before or after launch?

- [x] Nav's Contact Us button (cut off the screen from 992 to about 1206px, not
      only past the edge at 1280): fixed on staging with fluid Layout variables
      (Nav/Padding H, Nav/Logo Height, new Nav/Gap). Dental H1: non-breaking
      hyphen in "X‑Rays". Diagnostics H1 still splits; its item is a draft.
- [x] Diagnostics published (the person, 2026-12-02): lighter hero photo, non-breaking
      hyphen in "X‑Rays".
- [x] Service H1 ran on one long line on wide screens: capped at its 1440 width
      (new Layout variable Service Hero/Text Width, 44.75em). On staging.
- [ ] Service page titles at 992 to about 1100px run past their space (When to
      book steps; some H1s at 992). A fix (Book Card min-width 50%, Service
      Hero/Photo Width min(33.75em, 45%)) was reverted by the person 2026-12-02.
- [x] Article dates showed a day early: all 27 saved times moved from 00:00 to
      12:00 UTC (drafts stay drafts). Set new posts to midday, not midnight.

## Check in site settings (not visible from outside)

- [ ] `sitemap.xml` answers 404 on staging, and robots.txt blocks everything.
      The block is normal for webflow.io. Confirm auto-generated sitemap is on.
- [ ] Paid site plan on the new site.
- [ ] No unpublished Designer changes that shouldn't go out.

## Not checked yet

- [ ] Keyboard-only pass on every page (only Home's first six stops were
      tried); heading order (`pnpm wf:outline`); page transitions and anchors.
- [ ] Safari and Firefox, real phones, full proofread, a real form submission.
- [ ] Cookie banner: none on the site. Decide if one is needed once Tag
      Manager is in.

## Passed on 2026-12-02

- Installed snippets match `loader.html`; deployed bundle matches `dist/`;
  last CI run passed; `pnpm check` clean. (`pnpm test` not run.)
- Every other live URL answers 200 on staging (41 of 50 tracked URLs; the
  other 9 are the 8 posts above and an unpublished style guide).
- No broken internal links or images, no placeholder text, no leftover
  manual-step notes. External: several medical sites block bots (403); the
  two `inspection.canada.ca` links open in a normal browser.
- All 8 form placements: same form names, fields, order and required flags as
  live; spam protection present; empty forms are refused. No form was
  submitted.
- Live FAQs, team, reviews and services: nothing changed since the Nov 11 copy.
- Phones, emails, addresses and hours match live. The wrong "6 days a week"
  and North York number on `/parliament-vet` are gone.
- Accessibility scan: 0 failures, 16 pages, desktop and phone.
- Sideways scroll: none, 16 pages, 12 widths. (Correction: this check missed
  the nav's cut-off button, see Decide; the page clips its overflow.)
- No page errors on 17 URLs. Work: phone menu, desktop dropdowns, Call/Text
  popup (and Escape), FAQ, blog search, share links, contact clinic choice,
  landing action bar, skip link and focus ring on Home's first six tab stops.
- Titles, descriptions, one H1 each, favicon, webclip, noindex on the five
  landing and registration pages, unknown URLs give 404.
- `wf:html` listed 272 items: 259 are default component variants (false
  alarms), the rest are script or unused classes.

Phone speed (Lighthouse, median of 3):

| Page | Score | LCP |
| --- | --- | --- |
| Home | 82 | 4.4 s |
| Urgent care | 93 | 2.8 s |
| North York | 91 | 3.0 s |
| Contact | 93 | 2.8 s |
| /north-york-vet | 92 | 3.1 s |
| Blog post | 90 | 3.1 s |

Target is 2.5 s; Home is the slow one. Fix after launch unless wanted sooner.

## Launch day

- [ ] [Person] Go-live approval, content freeze, date.
- [ ] [Person] Proofread; real iPhone and Android; Safari, Firefox, Edge;
      screen reader spot check.
- [ ] [Person] Move `www.tvshospitals.com` and `tvshospitals.com` from the
      old Webflow site to the new one (both records already point at Webflow;
      expect a few minutes' gap). Leave the Google mail record alone.
- [ ] [Person] Global canonical URL = `https://www.tvshospitals.com`.
- [ ] [Claude, with OK] Publish to the domain.
- [ ] [Claude] Check SSL, www and https redirects, robots, sitemap,
      canonicals, the 301s, tags firing; save the visual baselines.
- [ ] [Person] Sitemap in Search Console; one real form on the live site;
      GA4 real-time.
