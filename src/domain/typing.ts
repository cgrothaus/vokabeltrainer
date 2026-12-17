// Tippen in die Lernsprache (TDD 12.3, FR-46, D-79, D-82): tolerante Prüfung mit Beinahe-Treffern, Tipp
// aus Anfangsbuchstaben und Länge, Tasten für Sonderzeichen aus den Wörtern des Sets und die Frage, ob
// sich eine Antwort zum Tippen eignet. Regeln wie im klickbaren Entwurf (Version 14, Spike S-65).
import type { Answer } from "./model";

/** Ergebnis einer Prüfung; `near` erlaubt einen zweiten Versuch (FR-46). */
export type TypedCheck =
  | { readonly kind: "empty" }
  | { readonly kind: "correct" }
  | { readonly kind: "near"; readonly reason: "accent" }
  | {
      readonly kind: "near";
      readonly reason: "start";
      /** Das fehlende erste Wort, so wie es in der Antwort steht, z. B. „la“. */
      readonly missing: string;
      /** Auch ein Akzent fehlt oder ist zu viel. */
      readonly accent: boolean;
    }
  | { readonly kind: "near"; readonly reason: "typo" }
  | { readonly kind: "wrong" };

/** Satzzeichen, die beim Vergleich nicht zählen (FR-46: ¿ ¡ ! ? und Ähnliche). */
const IGNORED = /[¡¿!?.,;:…"„“”«»]/gu;

/** Für den Vergleich: NFC, klein, ohne die Satzzeichen oben, Leerraum zusammengefasst. */
export const folded = (text: string) =>
  text.normalize("NFC").toLowerCase().replace(IGNORED, " ").replace(/\s+/gu, " ").trim();

/** Ohne Akzente und andere kombinierende Zeichen, z. B. „café“ → „cafe“, „niño“ → „nino“. */
const bare = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");

/**
 * Genau ein Zeichen anders, zu viel oder zu wenig, oder zwei benachbarte vertauscht. Gleiche Texte
 * zählen nicht.
 */
export function oneOff(a: string, b: string): boolean {
  const x = [...a];
  const y = [...b];
  if (a === b || Math.abs(x.length - y.length) > 1) return false;
  if (x.length === y.length) {
    const diff = x.flatMap((c, k) => (c === y[k] ? [] : [k]));
    if (diff.length === 1) return true;
    const [i, j] = diff;
    return diff.length === 2 && j === i! + 1 && x[i!] === y[j] && x[j] === y[i!];
  }
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  const joined = short.join("");
  return long.some((_, k) => long.toSpliced(k, 1).join("") === joined);
}

/** Ein kurzes erstes Wort vor weiteren gilt als Artikel o. Ä. („la mesa“, „to go“, wie `plausibility`). */
const SHORT_LEAD = 3;

function nearMiss(got: string, text: string, leading: boolean): TypedCheck | null {
  const want = folded(text);
  if (bare(got) === bare(want)) return { kind: "near", reason: "accent" };
  const words = want.split(" ");
  if (leading && words.length > 1 && [...words[0]!].length <= SHORT_LEAD) {
    const rest = words.slice(1).join(" ");
    if (bare(got) === bare(rest)) {
      const missing = text
        .normalize("NFC")
        .trim()
        .replace(/^[¡¿]+/u, "")
        .split(/\s+/u)[0]!;
      return { kind: "near", reason: "start", missing, accent: got !== rest };
    }
  }
  if (oneOff(bare(got), bare(want))) return { kind: "near", reason: "typo" };
  return null;
}

/**
 * Prüft eine getippte Antwort (TDD 12.3, FR-46): tolerant bei Groß- und Kleinschreibung, Leerraum und
 * Satzzeichen wie ¿ ¡ ! ?, streng bei Buchstaben und Akzenten. Richtig ist der Text oder eine
 * akzeptierte Variante. Beinahe-Treffer: nur ein Akzent anders, ein fehlendes kurzes erstes Wort
 * (ohne `leading`, z. B. bei Lückensätzen, nicht) oder ein Buchstabe anders, zu viel, zu wenig oder
 * mit dem Nachbarn vertauscht.
 */
export function checkTyped(
  input: string,
  answer: Answer,
  options: { readonly leading?: boolean } = {},
): TypedCheck {
  const { leading = true } = options;
  const got = folded(input);
  if (got === "") return { kind: "empty" };
  const texts = [answer.text, ...(answer.acceptedVariants ?? [])];
  if (texts.some((text) => folded(text) === got)) return { kind: "correct" };
  for (const text of texts) {
    const near = nearMiss(got, text, leading);
    if (near) return near;
  }
  return { kind: "wrong" };
}

/** Der Tipp (FR-46): Anfangsbuchstabe jedes Worts, Zahl der Buchstaben und ein Muster. */
export interface TypingHint {
  /** Je Wort der erste Buchstabe, dann „_“ je weiteren Buchstaben, Zeichen mit Leerzeichen getrennt. */
  readonly pattern: string;
  readonly letters: number;
  readonly first: string;
}

const isLetter = (c: string) => /\p{L}/u.test(c);

export function typingHint(text: string): TypingHint {
  const words = text.normalize("NFC").trim().split(/\s+/u);
  const pattern = words
    .map((word) => {
      const chars = [...word];
      const first = chars.findIndex(isLetter);
      return chars.map((c, k) => (k <= first || !isLetter(c) ? c : "_")).join(" ");
    })
    .join("   ");
  const all = [...text.normalize("NFC")];
  return { pattern, letters: all.filter(isLetter).length, first: all.find(isLetter) ?? "" };
}

/**
 * Tasten für Sonderzeichen (D-79): alle Buchstaben der Wörter außerhalb von a–z, klein, ohne Doppelte,
 * nach der Sprache sortiert. Englisch bekommt so keine, Spanisch á é í ó ú ñ ü, soweit sie vorkommen.
 */
export function specialKeys(texts: Iterable<string>, language: string): string[] {
  const keys = new Set<string>();
  for (const text of texts)
    for (const c of text.normalize("NFC").toLowerCase())
      if (isLetter(c) && !/[a-z]/.test(c)) keys.add(c);
  return [...keys].sort((a, b) => a.localeCompare(b, language));
}

/** Längere Antworten bleiben Karteikarte (D-82). */
export const TYPING_MAX_LENGTH = 30;
export const TYPING_MAX_WORDS = 4;
/** Schreibweisen-Notation: Schrägstrich, Klammern, Auslassung, Gleichheitszeichen, Tilde, Semikolon. */
const NOTATION = /[/()[\]{}…=~;]|\.\.\./u;
/** Platzhalter in Wörterbüchern und Lehrwerken („to do sth“, „faire qc“, „jdm helfen“). */
const PLACEHOLDERS = new Set([
  "sb",
  "sth",
  "smb",
  "smth",
  "sb's",
  "o.s.",
  "qn",
  "qc",
  "qch",
  "jdn",
  "jdm",
  "jds",
  "etw",
  "etw.",
]);

/**
 * Ob sich die Antwort zum Tippen eignet (FR-46, D-82): höchstens 30 Zeichen und vier Wörter, mit einem
 * Buchstaben, ohne Notation und Platzhalter. Sonst bleibt die Karte Karteikarte.
 */
export function canType(answer: Answer): boolean {
  const text = answer.text.normalize("NFC").trim();
  if ([...text].length > TYPING_MAX_LENGTH || NOTATION.test(text) || ![...text].some(isLetter))
    return false;
  const words = text.toLowerCase().split(/\s+/u);
  return words.length <= TYPING_MAX_WORDS && !words.some((word) => PLACEHOLDERS.has(word));
}

/** Schlüssel im Store `settings` für „Im Lernplan tippen“; gilt für die ganze App (13.6, D-82). */
export const PLAN_TYPING_KEY = "planTyping";

/** Tolerant, weil der Wert auch aus einem Backup stammen kann: Nur `false` schaltet aus. */
export function readPlanTyping(value: unknown): boolean {
  return value !== false;
}
