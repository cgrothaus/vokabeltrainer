import { describe, expect, it } from "vitest";
import { checkCloze, clozeFor, clozeSentence } from "./cloze";
import type { StoredEntry } from "./model";

const entry = (examples: StoredEntry["examples"]): StoredEntry => ({
  id: "e00001",
  term: { text: "tener hambre" },
  meanings: [{ text: "Hunger haben" }],
  ...(examples ? { examples } : {}),
});

describe("clozeFor", () => {
  it("trennt den Satz an der ersten Fundstelle der Lücke", () => {
    const cloze = clozeFor(
      entry([
        {
          text: "Sí, tengo mucha hambre, tengo sed.",
          translation: "Ja, ich habe großen Hunger.",
          gap: "tengo",
        },
      ]),
    );
    expect(cloze).toEqual({
      before: "Sí, ",
      gap: "tengo",
      after: " mucha hambre, tengo sed.",
      translation: "Ja, ich habe großen Hunger.",
    });
    expect(clozeSentence(cloze!)).toBe("Sí, tengo mucha hambre, tengo sed.");
  });

  it("nimmt den ersten Satz mit brauchbarer Lücke und merkt „ergänzt“", () => {
    expect(
      clozeFor(
        entry([
          { text: "Sin lücke." },
          { text: "Nicht im Satz.", gap: "tengo" },
          { text: "Notation tengo/tienes.", gap: "tengo/tienes" },
          { text: "¿Tienes hambre?", gap: "Tienes", added: true },
        ]),
      ),
    ).toEqual({ before: "¿", gap: "Tienes", after: " hambre?", added: true });
  });

  it("vergleicht in NFC", () => {
    const decomposed = "cafe" + String.fromCharCode(0x301);
    const cloze = clozeFor(entry([{ text: `Un ${decomposed}, por favor.`, gap: "café" }]));
    expect(cloze?.gap).toBe("café");
    expect(cloze?.after).toBe(", por favor.");
  });

  it("liefert ohne Beispiele oder Lücken null", () => {
    expect(clozeFor(entry(undefined))).toBeNull();
    expect(clozeFor(entry([{ text: "Tengo hambre." }]))).toBeNull();
  });
});

describe("checkCloze", () => {
  const cloze = clozeFor(entry([{ text: "Sí, tengo mucha hambre.", gap: "tengo" }]))!;

  it("prüft gegen das Wort im Satz, tolerant wie beim Tippen", () => {
    expect(checkCloze(" Tengo ", cloze)).toEqual({ kind: "correct" });
    expect(checkCloze("tener", cloze)).toEqual({ kind: "wrong" });
    expect(checkCloze("tenga", cloze)).toMatchObject({ kind: "near", reason: "typo" });
    expect(checkCloze("", cloze)).toEqual({ kind: "empty" });
  });

  it("meldet kein fehlendes erstes Wort", () => {
    const two = clozeFor(entry([{ text: "Ella tiene la mesa.", gap: "la mesa" }]))!;
    expect(checkCloze("mesa", two)).toEqual({ kind: "wrong" });
  });
});
