/**
 * Nieuwe versies. De kalender kan niet zelf nagaan of er een nieuwere versie is (geen netwerk) en
 * herinnert daar ook niet uit zichzelf aan: Project Leren verbeteren bepaalt wanneer er een update
 * is en meldt die zelf aan wie zich daarvoor heeft aangemeld.
 * NieuweVersieKaart (op Contact): het versienummer, het adres van de downloadpagina en "Houd me op
 * de hoogte". Dat opent het eigen mailprogramma met een aanmeldmail; de kalender verstuurt zelf niets.
 */
import { Copy, Mail } from 'lucide-react';
import { Button, Card, knopKlassen, useToast } from '../componenten';
import { CONTACT, UPDATE_AANMELDEN_MAILTO } from '../domein/inhoud';
import { formatDatumKort } from '../domein/hulp';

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
