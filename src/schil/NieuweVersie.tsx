/**
 * Nieuwe versies. De kalender kan niet zelf nagaan of er een nieuwere versie is (geen netwerk).
 * - VersieHerinnering: een rustige balk als deze versie een half jaar oud is, met het adres van de
 *   downloadpagina. "Later" verbergt hem negentig dagen (onthouden per browser en per versie).
 * - NieuweVersieKaart: op Contact. Het adres van de downloadpagina en "Houd me op de hoogte": dat
 *   opent het eigen mailprogramma met een kant-en-klare aanmeldmail. De kalender verstuurt zelf niets.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Mail, RefreshCw } from 'lucide-react';
import { Button, Card, knopKlassen, useToast } from '../componenten';
import { CONTACT, UPDATE_AANMELDEN_MAILTO } from '../domein/inhoud';
import { formatDatumKort } from '../domein/hulp';
import { maandEnJaar, maandenOud, versieHerinneringNodig } from '../domein/versie';
import { useOefenen } from './rondleiding/RondleidingProvider';

export const VERSIE_MELDING_SLEUTEL = 'kwaliteitskalender:versie-melding:v1';

function laterGekozenOp(): number | null {
  try {
    const v = JSON.parse(localStorage.getItem(VERSIE_MELDING_SLEUTEL) ?? 'null') as { versie?: string; later?: number } | null;
    return v && v.versie === __APP_VERSIE__ && typeof v.later === 'number' ? v.later : null;
  } catch {
    return null;
  }
}

/** Kopieert het adres van de downloadpagina; werkt ook waar de klembord-API niet beschikbaar is. */
function useKopieerAdres() {
  const toast = useToast();
  return async () => {
    const adres = CONTACT.downloadPagina;
    let gelukt = false;
    try {
      await navigator.clipboard.writeText(adres);
      gelukt = true;
    } catch {
      const veld = document.createElement('textarea');
      veld.value = adres;
      veld.setAttribute('readonly', '');
      veld.style.position = 'fixed';
      veld.style.opacity = '0';
      document.body.appendChild(veld);
      veld.select();
      try {
        gelukt = document.execCommand('copy');
      } catch {
        gelukt = false;
      }
      veld.remove();
    }
    toast(gelukt ? 'Adres gekopieerd. Plak het in de adresbalk van je browser.' : 'Kopiëren lukte niet. Selecteer het adres en kopieer het zelf.', gelukt ? 'success' : 'warning', 4000);
  };
}

export function VersieHerinnering() {
  const oefenen = useOefenen();
  const kopieer = useKopieerAdres();
  const [later, setLater] = useState<number | null>(laterGekozenOp);
  const nu = Date.now();
  if (oefenen || !versieHerinneringNodig(__APP_DATUM__, nu, later)) return null;
  const maanden = maandenOud(__APP_DATUM__, nu);
  const kiesLater = () => {
    const t = Date.now();
    try {
      localStorage.setItem(VERSIE_MELDING_SLEUTEL, JSON.stringify({ versie: __APP_VERSIE__, later: t }));
    } catch {
      /* dan komt de melding de volgende keer terug */
    }
    setLater(t);
  };
  return (
    <div role="status" data-versie-herinnering className="no-print border-b border-line-subtle bg-surface-card">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm text-ink-body md:px-6">
        <RefreshCw className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
        <p className="min-w-0 flex-1">
          <strong className="text-ink-strong">
            Deze versie is van {maandEnJaar(__APP_DATUM__)}
            {maanden >= 6 ? ` (${maanden} maanden oud)` : ''}.
          </strong>{' '}
          Kijk of er een nieuwere is op <span className="select-all font-semibold text-ink-strong [overflow-wrap:anywhere]">{CONTACT.downloadPagina}</span>. Je
          gegevens blijven staan als je overstapt.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" icon={Copy} onClick={() => void kopieer()}>
            Adres kopiëren
          </Button>
          <Link to="/contact" className="kk-link text-sm font-semibold">
            Meer over nieuwe versies
          </Link>
          <Button size="sm" variant="ghost" onClick={kiesLater}>
            Later
          </Button>
        </div>
      </div>
    </div>
  );
}

export function NieuweVersieKaart() {
  const kopieer = useKopieerAdres();
  return (
    <Card rondleiding="nieuwe-versie" title="Nieuwe versies" subtitle={`Je gebruikt versie ${__APP_VERSIE__} van ${formatDatumKort(__APP_DATUM__)}.`}>
      <p className="text-sm text-ink-body">
        De Kwaliteitskalender heeft geen internetverbinding en kan dus niet zelf melden dat er een nieuwe versie is. De nieuwste
        versie staat altijd op:
      </p>
      <p className="mt-2 select-all text-base font-semibold text-ink-strong [overflow-wrap:anywhere]">{CONTACT.downloadPagina}</p>
      <p className="mt-1 text-xs text-ink-muted">Typ of plak het adres zelf in je browser. Je gegevens blijven staan als je overstapt.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={Copy} onClick={() => void kopieer()}>
          Adres kopiëren
        </Button>
        <a href={UPDATE_AANMELDEN_MAILTO} className={knopKlassen('niveau', 'sm')} data-aanmelden>
          <Mail className="h-3.5 w-3.5" aria-hidden />
          Houd me op de hoogte
        </a>
      </div>
      <p className="mt-3 text-sm text-ink-muted">
        Houd me op de hoogte opent je eigen mailprogramma met een aanmeldmail aan {CONTACT.organisatie}. Verstuur je die, dan
        kennen wij je mailadres en sturen we je een bericht bij een nieuwe versie. De kalender verstuurt zelf niets.
      </p>
    </Card>
  );
}
