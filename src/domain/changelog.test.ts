import { describe, expect, it } from "vitest";
import { formatChangelogDate, parseChangelog } from "./changelog";

const text = [
  "# Was ist neu?",
  "",
  "Hier steht, was sich geändert hat.",
  "",
  "## 2026-12-17",
  "",
  "- Erste Zeile.",
  "- Zweite Zeile.",
  "",
  "## 2026-12-03",
  "",
  "- Ältere Zeile.",
  "",
].join("\n");

describe("parseChangelog", () => {
  it("liest Titel, Einleitung und Abschnitte je Datum", () => {
    expect(parseChangelog(text)).toEqual({
      title: "Was ist neu?",
      intro: "Hier steht, was sich geändert hat.",
      entries: [
        { date: "2026-12-17", items: ["Erste Zeile.", "Zweite Zeile."] },
        { date: "2026-12-03", items: ["Ältere Zeile."] },
      ],
    });
  });

  it("akzeptiert Windows-Zeilenenden", () => {
    expect(parseChangelog(text.replaceAll("\n", "\r\n")).entries).toHaveLength(2);
  });

  it("verlangt den Titel in der ersten Zeile", () => {
    expect(() => parseChangelog("Was ist neu?\n")).toThrow("Zeile 1");
  });

  it("verlangt eine Einleitung vor dem ersten Datum", () => {
    expect(() => parseChangelog("# Titel\n\n## 2026-12-17\n\n- Zeile.\n")).toThrow("Einleitung");
  });

  it("lehnt Überschriften ohne gültiges Datum ab", () => {
    expect(() => parseChangelog("# T\n\nE.\n\n## Dezember 2026\n\n- Zeile.\n")).toThrow("Zeile 5");
    expect(() => parseChangelog("# T\n\nE.\n\n## 2026-02-30\n\n- Zeile.\n")).toThrow("Zeile 5");
  });

  it("lehnt Stichpunkte vor dem ersten Datum ab", () => {
    expect(() => parseChangelog("# T\n\nE.\n\n- Zeile.\n")).toThrow("Zeile 5");
  });

  it("lehnt andere Zeilen in einem Abschnitt ab", () => {
    expect(() => parseChangelog("# T\n\nE.\n\n## 2026-12-17\n\nText.\n")).toThrow("Zeile 7");
    expect(() => parseChangelog("# T\n\nE.\n\n## 2026-12-17\n\n* Zeile.\n")).toThrow("Zeile 7");
  });

  it("lehnt leere Abschnitte und leere Stichpunkte ab", () => {
    expect(() => parseChangelog("# T\n\nE.\n\n## 2026-12-17\n\n## 2026-12-16\n\n- Z.\n")).toThrow(
      "2026-12-17",
    );
    expect(() => parseChangelog("# T\n\nE.\n\n## 2026-12-17\n\n- \n")).toThrow("Zeile 7");
  });

  it("verlangt absteigende, eindeutige Daten", () => {
    expect(() =>
      parseChangelog("# T\n\nE.\n\n## 2026-12-03\n\n- A.\n\n## 2026-12-17\n\n- B.\n"),
    ).toThrow("Zeile 9");
    expect(() =>
      parseChangelog("# T\n\nE.\n\n## 2026-12-17\n\n- A.\n\n## 2026-12-17\n\n- B.\n"),
    ).toThrow("Zeile 9");
  });

  it("erlaubt eine Datei ohne Abschnitte", () => {
    expect(parseChangelog("# T\n\nE.\n").entries).toEqual([]);
  });
});

describe("formatChangelogDate", () => {
  it("schreibt das Datum aus", () => {
    expect(formatChangelogDate("2026-12-17")).toBe("17. Dezember 2026");
    expect(formatChangelogDate("2027-03-01")).toBe("1. März 2027");
  });
});
