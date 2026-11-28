import { describe, expect, it } from 'vitest';
import { maandEnJaar, maandenOud, versieHerinneringNodig } from './versie';

const op = (d: string) => Date.parse(`${d}T12:00:00`);

describe('herinnering aan een nieuwe versie', () => {
  it('niet in het eerste half jaar, daarna wel', () => {
    expect(versieHerinneringNodig('2026-11-28', op('2026-11-28'), null)).toBe(false);
    expect(versieHerinneringNodig('2026-11-28', op('2027-05-01'), null)).toBe(false);
    expect(versieHerinneringNodig('2026-11-28', op('2027-06-01'), null)).toBe(true);
  });

  it('na Later blijft hij negentig dagen weg en komt dan terug', () => {
    const later = op('2027-06-01');
    expect(versieHerinneringNodig('2026-11-28', op('2027-07-15'), later)).toBe(false);
    expect(versieHerinneringNodig('2026-11-28', op('2027-09-05'), later)).toBe(true);
  });

  it('een onleesbare bouwdatum of een klok die achterloopt geeft geen melding', () => {
    expect(versieHerinneringNodig('', op('2030-01-01'), null)).toBe(false);
    expect(versieHerinneringNodig('2026-11-28', op('2020-01-01'), null)).toBe(false);
  });

  it('ouderdom in maanden en de maand in woorden', () => {
    expect(maandenOud('2026-11-28', op('2027-06-01'))).toBe(6);
    expect(maandenOud('2026-11-28', op('2027-11-28'))).toBe(12);
    expect(maandenOud('2026-11-28', op('2026-01-01'))).toBe(0);
    expect(maandEnJaar('2026-11-28')).toBe('november 2026');
  });
});
