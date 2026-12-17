// Lückensätze (TDD 12.3, FR-47, D-81, D-83): Aus dem ersten Beispielsatz eines Eintrags mit einer Lücke,
// die im Satz steht und sich tippen lässt, wird die Frage; geprüft wird wie beim Tippen.
import type { StoredEntry } from "./model";
import { canType, checkTyped, type TypedCheck } from "./typing";

export interface Cloze {
  /** Satz vor und nach der Lücke (NFC), getrennt an ihrer ersten Fundstelle. */
  readonly before: string;
  readonly gap: string;
  readonly after: string;
  readonly translation?: string;
  /** Von einem KI-Chat ergänzt, nicht aus der Vorlage (FR-47). */
  readonly added?: true;
}

/** Der erste Beispielsatz mit einer brauchbaren Lücke; `null`, wenn der Eintrag keinen hat. */
export function clozeFor(entry: StoredEntry): Cloze | null {
  for (const example of entry.examples ?? []) {
    const gap = example.gap?.normalize("NFC").trim();
    if (!gap || !canType({ text: gap })) continue;
    const text = example.text.normalize("NFC");
    const at = text.indexOf(gap);
    if (at < 0) continue;
    return {
      before: text.slice(0, at),
      gap,
      after: text.slice(at + gap.length),
      ...(example.translation ? { translation: example.translation } : {}),
      ...(example.added ? { added: true as const } : {}),
    };
  }
  return null;
}

/** Ob der Eintrag einen brauchbaren Lückensatz hat. */
export const hasCloze = (entry: StoredEntry) => clozeFor(entry) !== null;

/** Der ganze Satz, z. B. zum Vorlesen. */
export const clozeSentence = (cloze: Cloze) => cloze.before + cloze.gap + cloze.after;

/**
 * Prüft die getippte Lücke wie das Tippen (FR-46), aber nur gegen das Wort im Satz: ohne die Varianten
 * des Eintrags und ohne „am Anfang fehlt“, denn die Lücke ist genau das markierte Wort.
 */
export function checkCloze(input: string, cloze: Cloze): TypedCheck {
  return checkTyped(input, { text: cloze.gap }, { leading: false });
}
