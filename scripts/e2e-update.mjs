// E2E voor bijwerken naar een nieuwe versie van de kalender: gegevens blijven staan, een oudere
// versie overschrijft nooit gegevens van een nieuwere, en de voettekst toont het versienummer.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const hier = path.dirname(fileURLToPath(import.meta.url));
const UIT = path.resolve(hier, '../test-resultaten/update');
fs.mkdirSync(UIT, { recursive: true });
const DIST = path.resolve(hier, '../dist/kwaliteitskalender.html');
const URL = 'file://' + DIST;
const res = [];
const ok = (n, c, x = '') => res.push(`${c ? 'OK  ' : 'FOUT'} ${n}${x ? ' :: ' + x : ''}`);
const STATE = 'kwaliteitskalender:state:v5';

const b = await chromium.launch();
const fouten = [];
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const nieuwePagina = async () => {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('console', (m) => m.type() === 'error' && fouten.push(m.text()));
  return p;
};
// De rondleiding is hier al aangeboden (zie e2e-rondleiding.mjs); bewust via een eenmalige pagina.
{
  const p0 = await ctx.newPage();
  await p0.goto(URL);
  await p0.evaluate(() => localStorage.setItem('kwaliteitskalender:rondleiding:v1', JSON.stringify({ aangeboden: true })));
  await p0.waitForTimeout(150);
  await p0.close();
}

try {
  /* ---- 1. Een nieuw gedownload bestand (andere naam, andere map) vindt dezelfde gegevens ---- */
  let p = await nieuwePagina();
  await p.goto(URL);
  await p.click('text=Begin met mijn eigen bestuur');
  await p.fill('input[placeholder="bv. Stichting Onderwijs Regio X"]', 'Stichting Update');
  await p.click('button:has-text("Volgende")');
  await p.fill('input[placeholder="bv. Lyceum Noord"]', 'School A');
  await p.click('button:has-text("Toevoegen")');
  await p.click('button:has-text("Volgende")');
  await p.click('text=Kalender aanmaken');
  await p.waitForSelector('nav[aria-label="Hoofdmenu"]');
  await p.waitForTimeout(300);
  const voor = await p.evaluate((k) => localStorage.getItem(k), STATE);
  await p.close();

  const kopieMap = path.join(UIT, 'nieuwe-download');
  fs.mkdirSync(kopieMap, { recursive: true });
  const kopie = path.join(kopieMap, 'kwaliteitskalender (1).html');
  fs.copyFileSync(DIST, kopie);
  p = await nieuwePagina();
  await p.goto('file://' + kopie);
  await p.waitForSelector('nav[aria-label="Hoofdmenu"]', { timeout: 8000 });
  ok('nieuw bestand op een andere plek: dezelfde kalender', (await p.textContent('body')).includes('School A'));
  ok('nieuw bestand op een andere plek: gegevens ongewijzigd', (await p.evaluate((k) => localStorage.getItem(k), STATE)) === voor);
  const versie = await p.locator('[data-versie]').first().textContent();
  ok('voettekst toont versie en datum', /Versie \d+\.\d+\.\d+ · /.test(versie ?? ''), versie ?? '');
  ok('geen telefoonnummer meer in de voettekst', !(await p.textContent('footer')).includes('088'));
  await p.goto('file://' + kopie + '#/contact');
  await p.waitForSelector('h1');
  ok('geen telefoonnummer meer op Contact', !/088|Telefoon/.test(await p.textContent('main')));
  await p.close();

  /* ---- 2. Gegevens van een nieuwere versie: een oudere kalender overschrijft ze niet ---- */
  p = await nieuwePagina();
  await p.goto(URL);
  await p.waitForSelector('nav[aria-label="Hoofdmenu"]');
  const nieuwer = await p.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k));
    s.versie = 99;
    s.organisatie.bestuurNaam = 'Stichting Toekomst';
    const t = JSON.stringify(s);
    localStorage.setItem(k, t);
    return t;
  }, STATE);
  await p.close();
  p = await nieuwePagina();
  await p.goto(URL);
  await p.waitForSelector('text=Je kalender is bijgewerkt met een nieuwere versie');
  ok('nieuwere gegevens: duidelijke melding in plaats van een lege kalender', true);
  await p.waitForTimeout(1200);
  ok('nieuwere gegevens: niets overschreven', (await p.evaluate((k) => localStorage.getItem(k), STATE)) === nieuwer);
  await p.screenshot({ path: UIT + '/01-nieuwere-versie.png' });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Gegevens downloaden")')]);
  const pad = path.join(UIT, 'veiliggesteld.json');
  await dl.saveAs(pad);
  ok('nieuwere gegevens: te downloaden, byte voor byte gelijk', fs.readFileSync(pad, 'utf8') === nieuwer);
  await p.reload();
  await p.waitForSelector('text=Je kalender is bijgewerkt met een nieuwere versie');
  ok('nieuwere gegevens: ook na herladen niets overschreven', (await p.evaluate((k) => localStorage.getItem(k), STATE)) === nieuwer);
  // bewust opnieuw beginnen
  await p.click('button:has-text("Opnieuw beginnen in deze versie")');
  await p.click('[role=dialog] button:has-text("Opnieuw beginnen")');
  await p.waitForSelector('text=Welkom bij de Kwaliteitskalender VO');
  ok('nieuwere gegevens: opnieuw beginnen kan, na bevestiging', true);
  await p.close();

  /* ---- 3. Beschadigde gegevens: ook dan niets overschrijven ---- */
  p = await nieuwePagina();
  await p.goto(URL);
  await p.evaluate((k) => localStorage.setItem(k, '{"kapot":'), STATE);
  await p.close();
  p = await nieuwePagina();
  await p.goto(URL);
  await p.waitForSelector('text=De kalender in deze browser is niet te lezen');
  await p.waitForTimeout(800);
  ok('beschadigde gegevens: melding en niets overschreven', (await p.evaluate((k) => localStorage.getItem(k), STATE)) === '{"kapot":');
  await p.close();

  /* ---- 4. Nieuwe versies: adres van de downloadpagina, aanmelden en de herinnering na een half jaar ---- */
  p = await nieuwePagina();
  await p.goto(URL);
  await p.evaluate((k) => localStorage.removeItem(k), STATE);
  await p.close();
  const ADRES = 'www.projectlerenverbeteren.nl/toolkit/format-kwaliteitskalender/';
  const opDatum = async (dagenLater) => {
    const q = await nieuwePagina();
    await q.clock.install({ time: new Date(Date.now() + dagenLater * 86400000) });
    await q.goto(URL);
    if (await q.isVisible('text=Verken eerst de demo')) await q.click('text=Verken eerst de demo');
    await q.waitForSelector('nav[aria-label="Hoofdmenu"]');
    return q;
  };
  p = await opDatum(0);
  ok('nieuwe versie: geen herinnering bij een verse versie', !(await p.isVisible('[data-versie-herinnering]')));
  await p.evaluate(() => (location.hash = '#/contact'));
  await p.waitForSelector('[data-rondleiding="nieuwe-versie"]');
  const kaart = await p.textContent('[data-rondleiding="nieuwe-versie"]');
  ok('contact: kaart Nieuwe versies met versienummer en adres van de downloadpagina', kaart.includes('Je gebruikt versie') && kaart.includes(ADRES));
  const href = await p.getAttribute('[data-aanmelden]', 'href');
  ok('contact: Houd me op de hoogte opent een mail aan het contactadres', (href ?? '').startsWith('mailto:contact@projectlerenverbeteren.nl?subject=') && decodeURIComponent(href).includes('nieuwe versie'), href ?? '');
  const links = await p.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')).filter((h) => /^https?:/.test(h)));
  ok('contact: geen links naar buiten (het adres staat als tekst)', links.length === 0, links.join(' '));
  await p.screenshot({ path: UIT + '/02-contact-nieuwe-versies.png', fullPage: true });
  await p.close();

  p = await opDatum(215);
  await p.waitForSelector('[data-versie-herinnering]');
  const balk = await p.textContent('[data-versie-herinnering]');
  ok('na zeven maanden: herinnering met ouderdom en adres', /Deze versie is van \w+ \d{4} \(7 maanden oud\)/.test(balk) && balk.includes(ADRES), balk.slice(0, 160));
  await p.screenshot({ path: UIT + '/03-herinnering.png' });
  await p.click('[data-versie-herinnering] button:has-text("Later")');
  ok('Later: herinnering weg', !(await p.isVisible('[data-versie-herinnering]')));
  await p.close();
  p = await opDatum(230);
  ok('twee weken na Later: nog steeds weg', !(await p.isVisible('[data-versie-herinnering]')));
  await p.close();
  p = await opDatum(215 + 95);
  ok('ruim drie maanden na Later: herinnering komt terug', await p.isVisible('[data-versie-herinnering]'));
  await p.close();
} catch (e) {
  ok('script liep door', false, String(e).slice(0, 300));
}
ok('geen paginafouten', fouten.length === 0, fouten.join(' | ').slice(0, 300));
await b.close();
console.log(res.join('\n'));
const mis = res.filter((r) => r.startsWith('FOUT')).length;
console.log(`${res.length - mis} OK, ${mis} FOUT`);
process.exit(mis ? 1 : 0);
