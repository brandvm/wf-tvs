import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

// The starter modules run from the built bundle, on markup as Webflow
// publishes it. Recipes are not in the bundle: they are compiled here the
// way a project's build would compile them once copied into src/modules/.
const js = readFileSync(new URL('../dist/index.js', import.meta.url), 'utf8');

async function recipe(dir, code) {
  const result = await esbuild.build({
    stdin: { contents: code, resolveDir: fileURLToPath(new URL(`../.claude/skills/webflow-build/recipes/${dir}/`, import.meta.url)), loader: 'ts' },
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2019',
  });
  return result.outputFiles[0].text;
}

async function setup(page, body, { script = js, init } = {}) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (init) await page.addInitScript(init);
  await page.route('https://site.test/', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html><head></head><body>${body}<script>${script}</script></body></html>`,
  }));
  await page.goto('https://site.test/');
  return errors;
}

test('data-aria-role replaces the role Webflow publishes', async ({ page }) => {
  const errors = await setup(page, `<div class="w-dyn-list"><div role="list" class="w-dyn-items" data-aria-role="rowgroup">
    <div role="listitem" class="w-dyn-item" data-aria-role="row">One</div>
    <div role="listitem" class="w-dyn-item" data-aria-role=" ">Two</div></div></div>`);
  await expect(page.locator('.w-dyn-items')).toHaveAttribute('role', 'rowgroup');
  await expect(page.locator('.w-dyn-item').first()).toHaveAttribute('role', 'row');
  // An empty value leaves Webflow's role in place.
  await expect(page.locator('.w-dyn-item').last()).toHaveAttribute('role', 'listitem');
  expect(errors).toEqual([]);
});

test('data-placeholder becomes the field placeholder', async ({ page }) => {
  const errors = await setup(page, `<input id="name" placeholder="Designer" data-placeholder="Your name">
    <textarea id="message" data-placeholder="Tell us more"></textarea>
    <input id="empty" placeholder="Designer" data-placeholder="">`);
  await expect(page.locator('#name')).toHaveAttribute('placeholder', 'Your name');
  await expect(page.locator('#message')).toHaveAttribute('placeholder', 'Tell us more');
  await expect(page.locator('#empty')).toHaveAttribute('placeholder', 'Designer');
  expect(errors).toEqual([]);
});

// A filter as Webflow publishes it: radios in a Collection List that all
// carry the Designer id "radio".
const radio = (label, checked = '') => `<div class="w-dyn-item"><label class="w-radio">
  <div class="w-form-formradioinput w-radio-input"></div>
  <input type="radio" name="Category" id="radio" value="Radio" ${checked}>
  <span class="w-form-label" for="radio">${label}</span></label></div>`;

test('duplicate CMS radio ids become unique and labels follow', async ({ page }) => {
  const errors = await setup(page, `<form>${radio('All', 'checked')}${radio('Experiential')}${radio('Media Relations')}${radio('All')}</form>
    <input id="solo" type="text"><label for="solo">Solo</label>`);
  const ids = await page.$$eval('input[type=radio]', (els) => els.map((e) => e.id));
  expect(ids).toEqual(['radio-all', 'radio-experiential', 'radio-media-relations', 'radio-all-2']);
  const fors = await page.$$eval('.w-form-label', (els) => els.map((e) => e.getAttribute('for')));
  expect(fors).toEqual(ids);
  // Unique ids are left alone, and nothing else about the control changes.
  await expect(page.locator('#solo')).toHaveCount(1);
  await expect(page.locator('label[for=solo]')).toHaveCount(1);
  expect(await page.$eval('input[type=radio]', (e) => e.checked)).toBe(true);
  expect(errors).toEqual([]);
});

test('video recipe: refused autoplay starts on the first tap, not before', async ({ page }) => {
  const script = await recipe('video', "import { initAutoplayVideo } from './autoplay-video.ts'; initAutoplayVideo();");
  const errors = await setup(page, '<video autoplay muted loop playsinline style="width:320px;height:180px"></video>', {
    script,
    // iOS Low Power Mode: play() rejects until the visitor interacts.
    init: () => {
      window.__allow = false;
      window.__played = 0;
      HTMLMediaElement.prototype.play = function () {
        if (!window.__allow) return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
        window.__played++;
        return Promise.resolve();
      };
    },
  });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__played)).toBe(0);
  await page.evaluate(() => { window.__allow = true; });
  await page.mouse.click(600, 500);
  await expect.poll(() => page.evaluate(() => window.__played)).toBe(1);
  // The retry is one-shot: a second click does not play again.
  await page.mouse.click(600, 500);
  expect(await page.evaluate(() => window.__played)).toBe(1);
  expect(errors).toEqual([]);
});

const LIVE = 'https://www.tvshospitals.com/';
async function trackingPage(page, { url = LIVE, referer, body = '<a id="n" href="tel:+14165467493">Call</a>' } = {}) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.route(`${new URL(url).origin}/**`, (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html><head></head><body>${body}<script>${js}</script></body></html>`,
  }));
  await page.goto(url, referer ? { referer } : undefined);
  await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()));
}
const events = (page) => page.evaluate(() => (window.dataLayer || []).filter((e) => e.event));

test('phone tracking: tel/sms clicks push phone_click with clinic, page and area', async ({ page }) => {
  await trackingPage(page, { url: `${LIVE}north-york-vet`, body: `
    <nav class="g-nav"><a id="nav" href="tel:(647)347-3300">Call</a></nav>
    <section id="hero"><a id="chooser" data-call-chooser="" href="tel:+14165467493">Call / Text</a></section>
    <section id="cards"><a id="text" href="sms:+14165467493" aria-label="Text (416) 546-7493"><span id="inner">Text</span></a></section>
    <footer><a id="foot" href="tel:+1 416-546-7493">(416) 546-7493</a></footer>
    <a id="other" href="mailto:a@b.c">Mail</a>` });
  await page.click('#nav');
  await page.click('#chooser');
  await page.click('#inner');
  await page.click('#foot');
  await page.click('#other');
  const ev = await events(page);
  expect(ev.map((e) => [e.event, e.clinic, e.contact_method, e.click_area])).toEqual([
    ['phone_click', 'parliament', 'call', 'nav'],
    ['call_chooser_open', undefined, undefined, 'hero'],
    ['phone_click', 'north-york', 'text', 'cards'],
    ['phone_click', 'north-york', 'call', 'footer'],
  ]);
  expect(ev[0].phone_number).toBe('+16473473300');
  expect(ev[0].page_path).toBe('/north-york-vet');
  expect(ev[0].page_clinic).toBe('north-york');
  expect(ev[0].channel).toBe('direct');
});

test('phone tracking: staging, previews and localhost send nothing', async ({ page }) => {
  for (const url of ['https://wf-tvs.webflow.io/', 'https://tvshospitals.com.evil.test/', 'http://localhost:3000/']) {
    await trackingPage(page, { url });
    await page.click('#n');
    expect(await events(page)).toEqual([]);
    await page.unroute(`${new URL(url).origin}/**`);
  }
});

test('phone tracking: inside an iframe sends nothing, and automated browsers are skipped', async ({ page }) => {
  await trackingPage(page, { body: '<iframe id="f" srcdoc="x"></iframe>' });
  const inner = await page.evaluate((src) => {
    const f = document.getElementById('f');
    f.srcdoc = `<a id="n" href="tel:+14165467493">c</a><script>${src.replace(/<\/script>/g, '<\\/script>')}</script>`;
    return new Promise((res) => f.addEventListener('load', () => {
      f.contentDocument.addEventListener('click', (e) => e.preventDefault());
      f.contentDocument.getElementById('n').click();
      res((f.contentWindow.dataLayer || []).filter((e) => e.event).length);
    }, { once: true }));
  }, js);
  expect(inner).toBe(0);
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => true }));
  await page.reload();
  await page.click('#f', { position: { x: 1, y: 1 } }).catch(() => {});
  expect(await events(page)).toEqual([]);
});

test('phone tracking: double tap counts once', async ({ page }) => {
  await trackingPage(page);
  await page.click('#n');
  await page.click('#n');
  expect((await events(page)).length).toBe(1);
});

// A new tab per visit: sessionStorage (the kept channel) starts empty.
const channelOf = async (first, url, referer) => {
  const page = await first.context().newPage();
  await trackingPage(page, { url, referer });
  await page.click('#n');
  const [e] = await events(page);
  await page.close();
  return [e.channel, e.source, e.medium, e.campaign];
};

test('phone tracking: channel from ads, GBP links, search, social and referrers', async ({ page }) => {
  expect(await channelOf(page, `${LIVE}?gclid=abc&utm_source=google&utm_medium=cpc&utm_campaign=brand`)).toEqual(['paid_search', 'google', 'cpc', 'brand']);
  expect(await channelOf(page, `${LIVE}north-york-vet?utm_source=google&utm_medium=organic&utm_campaign=gmb-north-york`)).toEqual(['gmb', 'google', 'organic', 'gmb-north-york']);
  expect(await channelOf(page, LIVE, 'https://www.google.com/')).toEqual(['organic_search', 'google.com', 'organic_search', '(none)']);
  expect(await channelOf(page, LIVE, 'https://www.google.com/maps/place/x')).toEqual(['google_maps', 'google.com', 'google_maps', '(none)']);
  expect(await channelOf(page, LIVE, 'https://l.facebook.com/l.php')).toEqual(['organic_social', 'l.facebook.com', 'organic_social', '(none)']);
  expect(await channelOf(page, LIVE, 'https://blog.example.org/post')).toEqual(['referral', 'blog.example.org', 'referral', '(none)']);
  expect(await channelOf(page, LIVE)).toEqual(['direct', '(direct)', '(none)', '(none)']);
});

test('phone tracking: the landing channel follows the visitor to later pages', async ({ page }) => {
  await trackingPage(page, { url: `${LIVE}?gclid=abc&utm_medium=cpc&utm_source=google` });
  await page.evaluate(() => history.pushState({}, '', '/contact'));
  await page.reload();
  await page.click('#n');
  const [e] = await events(page);
  expect([e.channel, e.page_path, e.landing_page]).toEqual(['paid_search', '/contact', '/']);
});
