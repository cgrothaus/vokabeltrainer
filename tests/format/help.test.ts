// Hilfe und Formatspezifikation (TDD 13.1, 15.7, D-35, D-65, D-77): Das Beispiel der App steht wörtlich
// in der Spezifikation, die Vorlagen enthalten dieselbe Datei, die der Build veröffentlicht (ohne
// Änderungshistorie), und die
// Spezifikation steht als ausgeliefertes Dokument für sich: ohne Vorlage und ohne Verweise auf
// Projektdokumente.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PUBLISHED_DOCS } from "../../scripts/precache";
import { validateSetFile } from "../../src/domain/validate";
import {
  CORRECTION_TASK,
  correctionPrompt,
  FORMAT_EXAMPLE,
  NEW_SET_TASK,
  newSetPrompt,
} from "../../src/content/help";
import { HISTORY_HEADING, specForChat } from "../../src/content/specForChat";

const spec = readFileSync(
  new URL("../../docs/Formatspezifikation_Vokabelset_v1.md", import.meta.url),
  "utf8",
);

/** Inhalt des ersten Codeblocks der Sprache `lang` nach der Überschrift `heading`. */
function codeBlock(heading: string, lang: string): string {
  const section = spec.indexOf(`\n${heading}\n`);
  expect(section, heading).toBeGreaterThan(-1);
  const fence = "```" + lang + "\n";
  const start = spec.indexOf(fence, section) + fence.length;
  return spec.slice(start, spec.indexOf("\n```", start));
}

describe("Hilfe", () => {
  it("zeigt das Beispiel aus Kapitel 1 der Formatspezifikation", () => {
    expect(FORMAT_EXAMPLE).toBe(codeBlock("## 1. Das Wichtigste in Kürze", "json"));
  });

  it("das Beispiel ist ein gültiges Set ohne Warnungen", () => {
    expect(validateSetFile(JSON.parse(FORMAT_EXAMPLE))).toMatchObject({ ok: true, warnings: [] });
  });

  it("die Vorlage für ein neues Set enthält die Spezifikation und endet mit dem Auftrag", () => {
    const prompt = newSetPrompt();
    expect(prompt.split(specForChat(spec))).toHaveLength(2);
    expect(prompt.endsWith(`\n\n${NEW_SET_TASK}`)).toBe(true);
  });

  it("die Korrekturvorlage enthält Spezifikation, Auftrag und zuletzt das Set", () => {
    const prompt = correctionPrompt('{ "set": "Prüfset" }');
    expect(prompt.split(specForChat(spec))).toHaveLength(2);
    expect(prompt.endsWith(`\n\n${CORRECTION_TASK}\n\n{ "set": "Prüfset" }`)).toBe(true);
  });

  // D-77: Die Änderungshistorie hilft dem Chat nicht und kostet Platz. Gemini im Browser kürzt
  // eingefügten Text still auf 32.000 Zeichen; was darüber liegt, wäre der Auftrag am Ende.
  it("die Vorlagen enthalten die Spezifikation ohne Änderungshistorie", () => {
    expect(spec.split(`\n${HISTORY_HEADING}\n`)).toHaveLength(2);
    for (const prompt of [newSetPrompt(), correctionPrompt("{}")]) {
      expect(prompt).not.toContain(HISTORY_HEADING);
      expect(prompt).not.toContain("| Stand | Änderung |");
      expect(prompt).toContain("\n## 12. Versionierung und Kompatibilität\n");
      expect(prompt).not.toMatch(/\n---\n\nMach|\n---\n\nPrüf/);
    }
  });

  it("die Vorlage für ein neues Set bleibt unter 32.000 Zeichen", () => {
    expect(newSetPrompt().length).toBeLessThan(32_000);
  });

  it("ohne die Überschrift der Änderungshistorie bleibt die Spezifikation ganz", () => {
    expect(specForChat("# Titel\n\nText\n")).toBe("# Titel\n\nText");
  });

  it("die eingebettete Spezifikation ist die veröffentlichte Datei", () => {
    expect(PUBLISHED_DOCS["formatspezifikation.md"]).toBe(
      "docs/Formatspezifikation_Vokabelset_v1.md",
    );
  });
});

describe("Formatspezifikation", () => {
  it("verweist nicht auf Projektdokumente oder deren Nummern", () => {
    expect(spec).not.toMatch(/\b(PRD|TDD)\b/);
    expect(spec).not.toMatch(/\b(FR|NFR|DF|AK|TAK|PI|D|S|T|F|O|R|Z)-\d+/);
  });

  it("enthält keine Vorlage für den KI-Chat", () => {
    expect(spec).not.toContain(NEW_SET_TASK);
    expect(spec).not.toContain(CORRECTION_TASK);
  });
});
