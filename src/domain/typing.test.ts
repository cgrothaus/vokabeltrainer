import { describe, expect, it } from "vitest";
import { canType, checkTyped, oneOff, readPlanTyping, specialKeys, typingHint } from "./typing";

const answer = (text: string, acceptedVariants?: string[]) =>
  acceptedVariants ? { text, acceptedVariants } : { text };

describe("checkTyped", () => {
  it("ist tolerant bei Groß- und Kleinschreibung, Leerraum und Satzzeichen (AK-40)", () => {
    for (const input of ["la mesa", "La Mesa", "la  mesa", " la mesa ", "LA MESA"])
      expect(checkTyped(input, answer("la mesa"))).toEqual({ kind: "correct" });
    expect(checkTyped("Donde esta", answer("¿Dónde está?"))).toEqual({
      kind: "near",
      reason: "accent",
    });
    expect(checkTyped("donde está", answer("¿Dónde está?"))).toEqual({
      kind: "near",
      reason: "accent",
    });
    expect(checkTyped("dónde está", answer("¿Dónde está?"))).toEqual({ kind: "correct" });
  });

  it("vergleicht in NFC", () => {
    const decomposed = "el cafe" + String.fromCharCode(0x301);
    expect(checkTyped(decomposed, answer("el café"))).toEqual({ kind: "correct" });
  });

  it("ist streng bei Akzenten und meldet sie als Beinahe-Treffer (AK-40)", () => {
    expect(checkTyped("la mésa", answer("la mesa"))).toEqual({ kind: "near", reason: "accent" });
    expect(checkTyped("el cafe", answer("el café"))).toEqual({ kind: "near", reason: "accent" });
    expect(checkTyped("el nino", answer("el niño"))).toEqual({ kind: "near", reason: "accent" });
  });

  it("meldet ein fehlendes kurzes erstes Wort (AK-40)", () => {
    expect(checkTyped("mesa", answer("la mesa"))).toEqual({
      kind: "near",
      reason: "start",
      missing: "la",
      accent: false,
    });
    expect(checkTyped("cafe", answer("el café"))).toEqual({
      kind: "near",
      reason: "start",
      missing: "el",
      accent: true,
    });
    expect(checkTyped("go", answer("to go"))).toEqual({
      kind: "near",
      reason: "start",
      missing: "to",
      accent: false,
    });
  });

  it("meldet ohne `leading` kein fehlendes erstes Wort", () => {
    expect(checkTyped("mesa", answer("la mesa"), { leading: false })).toEqual({ kind: "wrong" });
  });

  it("meldet einen falschen, fehlenden, zusätzlichen oder vertauschten Buchstaben", () => {
    for (const input of ["la mesq", "la mea", "la meesa", "la mesa", "la msea"])
      expect(checkTyped(input, answer("la mesa")).kind).toBe(
        input === "la mesa" ? "correct" : "near",
      );
    expect(checkTyped("la msea", answer("la mesa"))).toEqual({ kind: "near", reason: "typo" });
  });

  it("ist sonst falsch, leer bleibt leer", () => {
    expect(checkTyped("la silla", answer("la mesa"))).toEqual({ kind: "wrong" });
    expect(checkTyped("me", answer("la mesa"))).toEqual({ kind: "wrong" });
    expect(checkTyped("  ", answer("la mesa"))).toEqual({ kind: "empty" });
    expect(checkTyped("¿?", answer("la mesa"))).toEqual({ kind: "empty" });
  });

  it("zählt akzeptierte Varianten", () => {
    expect(checkTyped("grey", answer("gray", ["grey"]))).toEqual({ kind: "correct" });
    expect(checkTyped("grex", answer("gray", ["grey"]))).toEqual({ kind: "near", reason: "typo" });
  });
});

describe("oneOff", () => {
  it("erkennt genau eine Abweichung", () => {
    expect(oneOff("mesa", "mesa")).toBe(false);
    expect(oneOff("mesa", "masa")).toBe(true);
    expect(oneOff("mesa", "mes")).toBe(true);
    expect(oneOff("mesa", "mesas")).toBe(true);
    expect(oneOff("mesa", "emsa")).toBe(true);
    expect(oneOff("mesa", "asem")).toBe(false);
    expect(oneOff("mesa", "mxsx")).toBe(false);
    expect(oneOff("mesa", "me")).toBe(false);
  });
});

describe("typingHint", () => {
  it("zeigt je Wort den Anfangsbuchstaben und die Länge", () => {
    expect(typingHint("la mesa")).toEqual({ pattern: "l _   m _ _ _", letters: 6, first: "l" });
    expect(typingHint("¿Dónde está?")).toEqual({
      pattern: "¿ D _ _ _ _   e _ _ _ ?",
      letters: 9,
      first: "D",
    });
  });
});

describe("specialKeys", () => {
  it("leitet die Tasten aus den Wörtern ab (AK-40)", () => {
    const spanish = [
      "el café",
      "el niño",
      "la canción",
      "el árbol",
      "el pingüino",
      "¿Dónde está?",
      "Último",
      "aquí",
    ];
    expect(specialKeys(spanish, "es")).toEqual(["á", "é", "í", "ñ", "ó", "ú", "ü"]);
    expect(specialKeys(["the rain", "don't", "to go (away)", "U.K."], "en")).toEqual([]);
    expect(specialKeys(["die Straße", "Äpfel"], "de")).toEqual(["ä", "ß"]);
  });
});

describe("canType", () => {
  it("lässt kurze Wörter und Wendungen tippen", () => {
    for (const text of ["la mesa", "¿Dónde está?", "don't", "to go", "a lot of"])
      expect(canType(answer(text))).toBe(true);
  });

  it("lässt Notation, Platzhalter und Langes als Karteikarte (AK-40)", () => {
    for (const text of [
      "beau/belle",
      "to do sth",
      "faire qc",
      "jdm helfen",
      "(to) go",
      "go [went]",
      "to look forward to doing",
      "a very long phrase that never ends",
      "…",
      "123",
    ])
      expect(canType(answer(text))).toBe(false);
  });
});

describe("readPlanTyping", () => {
  it("schaltet nur mit false aus", () => {
    expect(readPlanTyping(false)).toBe(false);
    for (const value of [undefined, true, "false", 0, null])
      expect(readPlanTyping(value)).toBe(true);
  });
});
