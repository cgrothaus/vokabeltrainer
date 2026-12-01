// Die Formatspezifikation, wie die Vorlagen sie in den KI-Chat kopieren (TDD 13.1, D-77): ohne die
// Änderungshistorie am Ende. Sie hilft dem Chat nicht und kostet Platz; Gemini im Browser kürzt
// eingefügten Text still auf 32.000 Zeichen, und was darüber liegt, wäre der Auftrag am Ende.
// Eigenes Modul ohne `?raw`, damit auch Vitest und Playwright es laden können.

/** Überschrift, vor der die kopierte Fassung endet; tests/format/help.test.ts prüft, dass es sie gibt. */
export const HISTORY_HEADING = "## 13. Änderungshistorie";

/** Die Spezifikation bis vor die Änderungshistorie, ohne den Trennstrich davor; ohne sie ganz. */
export function specForChat(spec: string): string {
  const at = spec.indexOf(`\n${HISTORY_HEADING}\n`);
  const kept = at < 0 ? spec : spec.slice(0, at);
  return kept
    .trimEnd()
    .replace(/\n---$/, "")
    .trimEnd();
}
