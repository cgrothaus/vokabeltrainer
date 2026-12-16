// CHANGELOG.md (FR-45, D-78): Die App zeigt die Datei als Text. Sie muss sich lesen lassen und ist für
// Kinder und Eltern geschrieben: ohne Projektnummern, Links oder Markdown-Auszeichnung.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseChangelog } from "../../src/domain/changelog";

const text = readFileSync(new URL("../../CHANGELOG.md", import.meta.url), "utf8");

describe("CHANGELOG.md", () => {
  const changelog = parseChangelog(text);
  const texts = [changelog.title, changelog.intro, ...changelog.entries.flatMap((e) => e.items)];

  it("lässt sich lesen und hat mindestens einen Eintrag", () => {
    expect(changelog.title).toBe("Was ist neu?");
    expect(changelog.entries.length).toBeGreaterThan(0);
  });

  it("enthält kein Datum in der Zukunft", () => {
    // Datum des Merge auf main; ein Tag Spielraum für Zeitzonen.
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    for (const { date } of changelog.entries) expect(date <= tomorrow, date).toBe(true);
  });

  it("verweist nicht auf Projektnummern", () => {
    for (const line of texts) expect(line).not.toMatch(/\b(S|D|FR|NFR|TAK|AK|E2E)-\d/);
  });

  it("enthält keine Links und keine Markdown-Auszeichnung", () => {
    for (const line of texts) {
      expect(line).not.toMatch(/https?:|www\./);
      expect(line).not.toMatch(/[*_`[\]<>]/);
    }
  });
});
