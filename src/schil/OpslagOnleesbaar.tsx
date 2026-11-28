/**
 * In de browser staan kalendergegevens die deze versie niet kan lezen: bewaard door een nieuwere
 * versie van de Kwaliteitskalender, of beschadigd. De gegevens blijven staan en worden niet
 * overschreven. De gebruiker kan ze veiligstellen, of bewust opnieuw beginnen.
 */
import { Download, TriangleAlert } from 'lucide-react';
import { AppLogo, Button, InfoBalk, LvLogo, useBevestig } from '../componenten';
import { negeerOnleesbareOpslag, type OnleesbareOpslag } from '../store/opslag';
import { downloadTekst } from '../sync/bestandstoegang';

export function OpslagOnleesbaarScherm({ opslag, onOpnieuw }: { opslag: OnleesbareOpslag; onOpnieuw: () => void }) {
  const bevestig = useBevestig();
  const opnieuw = async () => {
    const ok = await bevestig({
      titel: 'Opnieuw beginnen in deze versie?',
      tekst: 'De gegevens die nu in de browser staan, worden dan overschreven zodra je iets invult. Download ze eerst als je ze wilt bewaren.',
      bevestigLabel: 'Opnieuw beginnen',
      gevaarlijk: true,
    });
    if (!ok) return;
    negeerOnleesbareOpslag();
    onOpnieuw();
  };
  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-10">
      <section className="kk-hoek-vlak border border-line-subtle bg-surface-card p-6 sm:p-10">
        <AppLogo groot compact={false} />
        <h1 className="mt-8 text-h1 text-ink-strong">
          {opslag.nieuwer ? 'Je kalender is bijgewerkt met een nieuwere versie' : 'De kalender in deze browser is niet te lezen'}
        </h1>
        <p className="mt-3 text-base text-ink-body">
          {opslag.nieuwer
            ? 'Dit bestand is een oudere versie van de Kwaliteitskalender. Je gegevens zijn bewaard met een nieuwere versie en staan er nog. Open de nieuwste versie van de Kwaliteitskalender om verder te werken. Die staat op www.projectlerenverbeteren.nl/toolkit/format-kwaliteitskalender/.'
            : 'Er staan kalendergegevens in deze browser, maar ze zijn beschadigd of van een onbekende soort. Ze staan er nog en zijn niet overschreven.'}
        </p>
        <InfoBalk tone="warning" icon={TriangleAlert} className="mt-5">
          Deze versie verandert niets aan de opgeslagen gegevens, tot je zelf kiest voor opnieuw beginnen.
        </InfoBalk>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            variant="primary"
            icon={Download}
            onClick={() => downloadTekst('kwaliteitskalender-veiliggesteld.json', opslag.tekst)}
          >
            Gegevens downloaden
          </Button>
          <Button onClick={() => void opnieuw()}>Opnieuw beginnen in deze versie</Button>
        </div>
        <p className="mt-4 text-sm text-ink-muted">
          Het gedownloade bestand kun je in de nieuwste versie openen via Dossier en export, Back-up importeren.
        </p>
      </section>
      <div className="mt-6 flex justify-center">
        <LvLogo className="h-9 opacity-80" />
      </div>
    </div>
  );
}
