// Gespeichertes Datenmodell (TDD 6.2). Intern immer in Langform; die Reihenfolge der Arrays ist maßgeblich.

export type ReviewStatus = "unchecked" | "checked";

export interface Answer {
  text: string;
  acceptedVariants?: string[];
}

/** Beispielsatz eines Eintrags; `gap` und `added` ab `DB_VERSION` 3 (TDD 6.2, Lückensätze). */
export interface Example {
  text: string;
  /** Übersetzung in die Bedeutungssprache. */
  translation?: string;
  /** Wort für die Lücke, genau wie im Satz; kommt in `text` vor, maßgeblich ist die erste Stelle. */
  gap?: string;
  /** Von einem KI-Chat ergänzt, nicht aus der Vorlage; nur `true`. */
  added?: true;
}

export interface StoredEntry {
  /** 6 Zeichen, beim Import auch fremde IDs (TDD 6.3). */
  id: string;
  term: Answer;
  /** Mindestens eine. */
  meanings: Answer[];
  notes?: string;
  examples?: Example[];
  grammar?: { partOfSpeech?: string; gender?: string; plural?: string; forms?: string[] };
  reviewStatus?: ReviewStatus;
}

export interface StoredSection {
  /** 6 Zeichen, beim Import auch fremde IDs. */
  id: string;
  title: string;
  entries: StoredEntry[];
}

export interface StoredSet {
  /** 10 Zeichen, beim Import auch fremde IDs. */
  id: string;
  /** +1 bei jeder Änderung; Grundlage der Prüfung veralteter Vorschauen (TAK-07). */
  editCount: number;
  /** ISO 8601, UTC. */
  createdAt: string;
  updatedAt: string;
  title: string;
  /** BCP 47, kanonisiert. */
  termLanguage: string;
  meaningLanguage: string;
  level?: string;
  textbook?: string;
  edition?: string;
  source?: string;
  license?: string;
  notes?: string;
  reviewStatus?: ReviewStatus;
  sections: StoredSection[];
}

export type Direction = "termToMeaning" | "meaningToTerm";

/** Eine Antwort (TDD 12.4); wird sofort und einzeln gespeichert. */
export interface ReviewEvent {
  /** 12 Zeichen. */
  id: string;
  sessionId: string;
  setId: string;
  entryId: string;
  /** `rev` des Eintrags zum Zeitpunkt der Antwort (R-04). */
  entryRev: string;
  /** ISO 8601, UTC. */
  occurredAt: string;
  direction: Direction;
  /**
   * `letters` ab `DB_VERSION` 2 (TDD 12.3, seit S-67 nicht mehr angeboten); ab `DB_VERSION` 3 `typing`
   * (Tippen), `cloze` (Lückensatz getippt) und `clozeCard` (Lückensatz zum Aufdecken).
   */
  mode: "flashcard" | "multipleChoice" | "letters" | "typing" | "cloze" | "clozeCard";
  /**
   * Bei Selbstbewertung: `correct` = „gewusst“, `incorrect` = „nochmal“. Ab `DB_VERSION` 3 `assisted`:
   * getippt richtig erst nach Tipp oder im zweiten Versuch (TDD 12.4).
   */
  result: "correct" | "incorrect" | "assisted";
  /** Nur die erste Antwort zu einem Eintrag in einer Sitzung. */
  firstAttempt: boolean;
  /**
   * Ab `DB_VERSION` 2 (TDD 12.4, D-68): Millisekunden, bis die Karte aufgedeckt bzw. eine Antwort
   * gewählt war, höchstens `MAX_RESPONSE_MS`. Fehlt bei unterbrochener Messung und älteren Antworten.
   */
  responseMs?: number;
}

export type SessionStatus = "active" | "completed" | "ended" | "interrupted";

/** Eine Lernsitzung (TDD 12.5). Kennzahlen werden aus den Events berechnet, nicht hier gespeichert. */
export interface Session {
  /** 12 Zeichen. */
  id: string;
  setId: string;
  sectionIds: string[];
  startedAt: string;
  endedAt?: string;
  status: SessionStatus;
  config: { direction: Direction | "mixed"; count: number; mcShare: number };
  /** „Nur Fehler üben“: die Sitzung, deren Fehler hier wiederholt werden (D-29). */
  repeatOf?: string;
  /** Ab `DB_VERSION` 2 (TDD 12.5, D-68): vom Plan oder selbst ausgewählt; fehlt bei älteren Sitzungen. */
  origin?: "plan" | "setup";
  /**
   * Ab `DB_VERSION` 2 (TDD 12.5, D-68): Eine Sitzung über mehrere Sets hat je Set einen Datensatz,
   * alle mit derselben Kennung; `config` gilt dann für die ganze Sitzung. Fehlt bei einem Set.
   */
  groupId?: string;
}
