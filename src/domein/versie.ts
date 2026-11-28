/**
 * Nieuwe versies. De kalender heeft geen internetverbinding en kan dus niet nagaan of er een nieuwere
 * versie is. Hij kent wel zijn eigen bouwdatum: is die een half jaar oud, dan herinnert hij de
 * gebruiker eraan om te kijken op de downloadpagina. Puur, met tests.
 */

/** Na zoveel dagen sinds de bouwdatum verschijnt de herinnering. */
export const VERSIE_OUD_NA_DAGEN = 183;
/** Na "Later" blijft de herinnering zoveel dagen weg. */
export const VERSIE_HERINNER_NA_DAGEN = 90;

const DAG = 24 * 60 * 60 * 1000;

/** Hele maanden tussen de bouwdatum ("JJJJ-MM-DD") en nu; 0 bij een onleesbare of toekomstige datum. */
export function maandenOud(bouwdatum: string, nu: number): number {
  const b = Date.parse(`${bouwdatum}T00:00:00`);
  if (Number.isNaN(b) || nu <= b) return 0;
  const van = new Date(b);
  const tot = new Date(nu);
  const m = (tot.getFullYear() - van.getFullYear()) * 12 + (tot.getMonth() - van.getMonth()) - (tot.getDate() < van.getDate() ? 1 : 0);
  return Math.max(0, m);
}

/**
 * Moet de herinnering getoond worden?
 * @param laterGekozenOp tijdstip (ms) waarop de gebruiker "Later" koos voor déze versie, of null
 */
export function versieHerinneringNodig(bouwdatum: string, nu: number, laterGekozenOp: number | null): boolean {
  const b = Date.parse(`${bouwdatum}T00:00:00`);
  if (Number.isNaN(b)) return false;
  if (nu - b < VERSIE_OUD_NA_DAGEN * DAG) return false;
  if (laterGekozenOp !== null && nu - laterGekozenOp < VERSIE_HERINNER_NA_DAGEN * DAG) return false;
  return true;
}

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

/** "november 2026" */
export function maandEnJaar(bouwdatum: string): string {
  const [j, m] = bouwdatum.split('-').map(Number);
  return MAANDEN[(m ?? 1) - 1] ? `${MAANDEN[(m ?? 1) - 1]} ${j}` : bouwdatum;
}
