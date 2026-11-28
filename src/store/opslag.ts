/**
 * Opslag in de browser (localStorage). Alleen op dit apparaat; er gaat niets over het netwerk.
 */
import { isNieuwereVersie, legeState, migreer } from '../domein/state';
import type { Niveau, SchoolId, State } from '../domein/types';
import { alleenBestand } from './opslagmodus';

export const STATE_SLEUTEL = 'kwaliteitskalender:state:v5';
/** Sleutel van de oude lokale modus; wordt eenmalig gemigreerd als die bestaat. */
export const OUDE_STATE_SLEUTEL = 'kwaliteitskalender:state:v1';
export const UI_SLEUTEL = 'kwaliteitskalender:ui:v1';

/**
 * Kalendergegevens in de browser die deze versie niet kan lezen: bewaard door een nieuwere versie
 * van de Kwaliteitskalender, of beschadigd. Zolang dit gezet is, schrijft de autosave niets: een
 * oudere kalender mag nieuwere gegevens nooit overschrijven met een lege kalender.
 */
export interface OnleesbareOpslag {
  tekst: string;
  /** true: bewaard door een nieuwere versie; false: beschadigd of onbekend. */
  nieuwer: boolean;
}
let onleesbaar: OnleesbareOpslag | null = null;

export function onleesbareOpslag(): OnleesbareOpslag | null {
  return onleesbaar;
}

/** De gebruiker kiest bewust voor opnieuw beginnen: daarna mag de opslag weer overschreven worden. */
export function negeerOnleesbareOpslag(): void {
  onleesbaar = null;
}

function probeer(tekst: string | null): State | null {
  if (!tekst) return null;
  let ruw: unknown;
  try {
    ruw = JSON.parse(tekst);
  } catch {
    onleesbaar ??= { tekst, nieuwer: false };
    return null;
  }
  const s = isNieuwereVersie(ruw) ? null : migreer(ruw);
  if (!s) onleesbaar ??= { tekst, nieuwer: isNieuwereVersie(ruw) };
  return s;
}

export function laadState(): State {
  // Alleen in het kalenderbestand: de browser bevat geen kalender. Begin leeg; het bestand volgt.
  if (alleenBestand()) {
    verwijderState();
    return legeState();
  }
  onleesbaar = null;
  try {
    const nieuw = probeer(localStorage.getItem(STATE_SLEUTEL));
    if (nieuw) {
      onleesbaar = null;
      return nieuw;
    }
    // De oude sleutel telt alleen als er onder de nieuwe niets staat.
    if (!onleesbaar) {
      const oud = probeer(localStorage.getItem(OUDE_STATE_SLEUTEL));
      if (oud) {
        onleesbaar = null;
        return oud;
      }
    }
  } catch {
    /* opslag niet bereikbaar: begin leeg */
  }
  return legeState();
}

/** Bewaart de state. Geeft false als de browser weigert (vol, privémodus). */
export function bewaarState(s: State): boolean {
  // Er staan gegevens die deze versie niet kon lezen: niet overschrijven.
  if (onleesbaar) return true;
  try {
    localStorage.setItem(STATE_SLEUTEL, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

/** Haalt de kalenderinhoud uit de browseropslag (bij "alleen in het kalenderbestand"). */
export function verwijderState(): void {
  if (onleesbaar) return;
  try {
    localStorage.removeItem(STATE_SLEUTEL);
    localStorage.removeItem(OUDE_STATE_SLEUTEL);
  } catch {
    /* niets te verwijderen */
  }
}

export interface UiVoorkeur {
  niveau?: Niveau;
  schoolId?: SchoolId;
  clusterId?: string;
}

export function laadUi(): UiVoorkeur {
  try {
    const t = localStorage.getItem(UI_SLEUTEL);
    return t ? (JSON.parse(t) as UiVoorkeur) : {};
  } catch {
    return {};
  }
}

export function bewaarUi(ui: UiVoorkeur): void {
  try {
    localStorage.setItem(UI_SLEUTEL, JSON.stringify(ui));
  } catch {
    /* niet erg */
  }
}
