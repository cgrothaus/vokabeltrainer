// E2E-39 (TDD 15.4): Tippen in die Lernsprache (FR-46, AK-40) – Sondertasten aus dem Set, tolerante
// Prüfung mit Beinahe-Treffer und zweitem Versuch, Tipp und Lösung, Schreibweisen-Notation als
// Karteikarte, „Lieber aufdecken“ mit dem Angebot nach dem dritten Mal, der Schalter in den
// Einstellungen und der Plan mit und ohne „Im Lernplan tippen“. Die Vokabeln sind frei gewählter Grundwortschatz.
import { expect, type Page, test } from "@playwright/test";
import { entryRev } from "../../src/domain/hash";
import type { ReviewEvent, Session, StoredSet } from "../../src/domain/model";
import { collectErrors, endPractice, goToSetup, importText, readStore } from "./support";

const TITLE = "Spanisch Küche";
const SPANISH = JSON.stringify({
  format: "vokabeltrainer-set",
  formatVersion: 1,
  set: { title: TITLE, termLanguage: "es", meaningLanguage: "de" },
  sections: [
    {
      title: "Küche",
      entries: [
        { term: "la mesa", meanings: ["der Tisch"] },
        { term: "el café", meanings: ["der Kaffee"] },
        { term: "el niño", meanings: ["das Kind"] },
        { term: "bueno/buena", meanings: ["gut"] },
      ],
    },
  ],
});

/** Wartet, bis die gezeigte Karte durch die nächste ersetzt ist. */
async function nextCard(page: Page, run: () => Promise<void>): Promise<void> {
  const shown = (await page.locator(".typing-q, .flash").first().elementHandle())!;
  await run();
  await expect.poll(() => shown.evaluate((element) => element.isConnected)).toBe(false);
}

test("E2E-39 Tippen mit Sondertasten, Beinahe-Treffer, Tipp und Lösung; Notation bleibt Karteikarte", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await importText(page, SPANISH, `„${TITLE}“ mit 4 Einträgen gespeichert.`);
  await goToSetup(page, TITLE);
  await page.getByRole("radio", { name: "Deutsch → Spanisch", exact: true }).check();
  await page.getByRole("slider", { name: "Multiple Choice" }).fill("0");
  await page.getByRole("switch", { name: /Antworten tippen/ }).check();
  await expect(page.locator(".share-value")).toHaveText("0 % (Rest: Tippen)");
  await page.getByRole("button", { name: /^4 Vokabeln lernen$/ }).click();
  await expect(page.getByText("0 von 4 geschafft")).toBeVisible();

  const field = page.getByRole("textbox", { name: "Antwort auf Spanisch" });
  const feedback = page.locator(".typing-field .feedback");
  const seen = new Set<string>();
  while (seen.size < 4) {
    await expect(page.locator(".typing-q, .flash").first()).toBeVisible();
    if ((await page.locator(".flash").count()) > 0) {
      // „bueno/buena“ eignet sich nicht zum Tippen.
      await expect(page.locator(".flash:not(.flipped) .front .prompt")).toHaveText("gut");
      seen.add("gut");
      await page.locator(".flash:not(.flipped) .front").click();
      await nextCard(page, () =>
        page.getByRole("button", { name: "Gewusst", exact: true }).click(),
      );
      continue;
    }
    const prompt = (await page.locator(".typing-q .prompt").textContent())!;
    seen.add(prompt);
    await expect(field).toBeFocused();
    // Tasten aus den Wörtern des Sets, ohne Autokorrektur im Feld.
    await expect(page.getByRole("group", { name: "Sonderzeichen" }).getByRole("button")).toHaveText(
      ["é", "ñ"],
    );
    await expect(field).toHaveAttribute("autocorrect", "off");
    await expect(field).toHaveAttribute("spellcheck", "false");
    if (prompt === "der Tisch") {
      await field.fill("Mesa");
      await field.press("Enter");
      await expect(feedback).toHaveText("Fast! Am Anfang fehlt „la“.");
      await field.fill("la  mesa");
      await field.press("Enter");
      await expect(feedback).toHaveText(
        "Richtig – mit Hilfe. Die Vokabel kommt gleich noch einmal.",
      );
      await nextCard(page, () => page.getByRole("button", { name: "Weiter" }).click());
    } else if (prompt === "der Kaffee") {
      await field.fill("El caf");
      await page.getByRole("button", { name: "„é“ einfügen" }).click();
      await expect(field).toHaveValue("El café");
      await expect(field).toBeFocused();
      // Richtig ohne Hilfe: Es geht von selbst weiter (D-67).
      await nextCard(page, () => page.getByRole("button", { name: "Prüfen" }).click());
    } else {
      expect(prompt).toBe("das Kind");
      await page.getByRole("button", { name: "Tipp" }).click();
      await expect(feedback).toHaveText("Tipp: 6 Buchstaben, beginnt mit „e“.");
      await expect(page.locator(".pattern")).toHaveText("e _   n _ _ _");
      await page.getByRole("button", { name: "Lösung" }).click();
      await expect(page.locator(".solution")).toHaveText("Richtig ist: el niño");
      await nextCard(page, () => page.getByRole("button", { name: "Weiter" }).click());
    }
  }
  await expect(page.getByText("2 von 4 geschafft")).toBeVisible();
  await endPractice(page);

  const [set] = await readStore<StoredSet>(page, "sets");
  const term = new Map(set!.sections[0]!.entries.map((entry) => [entry.id, entry.term.text]));
  const events = await readStore<ReviewEvent>(page, "reviewEvents");
  expect(
    Object.fromEntries(
      events.map((event) => [term.get(event.entryId), `${event.mode}:${event.result}`]),
    ),
  ).toEqual({
    "la mesa": "typing:assisted",
    "el café": "typing:correct",
    "el niño": "typing:incorrect",
    "bueno/buena": "flashcard:correct",
  });
  expect(events.every((event) => event.direction === "meaningToTerm")).toBe(true);
  expect(errors).toEqual([]);
});

test("E2E-39 „Lieber aufdecken“: nach dem dritten Mal ohne Tippen weiter, Schalter in den Einstellungen", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Beispielset ausprobieren" }).click();
  await page.getByRole("link", { name: /selbst auswählen$/ }).click();
  await page.getByRole("radio", { name: "Deutsch → Englisch", exact: true }).check();
  await page.getByRole("slider", { name: "Multiple Choice" }).fill("0");
  await page.getByRole("switch", { name: /Antworten tippen/ }).check();
  await page.getByRole("radio", { name: "10", exact: true }).check();
  await page.getByRole("button", { name: "10 Vokabeln lernen" }).click();

  for (let i = 0; i < 3; i++) {
    await nextCard(page, () => page.getByRole("button", { name: "Lieber aufdecken" }).click());
    // Dieselbe Vokabel als Karteikarte.
    await expect(page.locator(".flash:not(.flipped) .front")).toBeVisible();
    if (i < 2) {
      await page.locator(".flash:not(.flipped) .front").click();
      await nextCard(page, () =>
        page.getByRole("button", { name: "Gewusst", exact: true }).click(),
      );
    }
  }
  const sheet = page.getByRole("dialog", { name: "Lieber ohne Tippen?" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Ohne Tippen lernen" }).click();
  await expect(sheet).toBeHidden();
  await page.locator(".flash:not(.flipped) .front").click();
  await nextCard(page, () => page.getByRole("button", { name: "Gewusst", exact: true }).click());
  // Die übrigen Karten der Sitzung kommen als Karteikarte.
  await expect(page.locator(".flash")).toBeVisible();
  await expect(page.locator(".typing-q")).toHaveCount(0);
  await endPractice(page);
  expect(await readStore(page, "settings")).toContainEqual({ key: "planTyping", value: false });

  await page.goto("./#/settings");
  const toggle = page.getByRole("switch", { name: /Im Lernplan tippen/ });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect
    .poll(() => readStore(page, "settings"))
    .toContainEqual({ key: "planTyping", value: true });
  await page.reload();
  await expect(page.getByRole("switch", { name: /Im Lernplan tippen/ })).toBeChecked();
  expect(errors).toEqual([]);
});

const WORDS: [string, string][] = [
  ["rain", "Regen"],
  ["sun", "Sonne"],
  ["snow", "Schnee"],
];

const SET: StoredSet = {
  id: "b4n8r2k6zq",
  title: "Englisch – Wetter",
  termLanguage: "en",
  meaningLanguage: "de",
  editCount: 0,
  createdAt: "2026-10-01T12:00:00.000Z",
  updatedAt: "2026-10-01T12:00:00.000Z",
  sections: [
    {
      id: "s4k9tw",
      title: "Wetter",
      entries: WORDS.map(([term, meaning]) => ({
        id: `e${term}`.padEnd(6, "x"),
        term: { text: term },
        meanings: [{ text: meaning }],
      })),
    },
  ],
};

/**
 * „rain“ in Richtung Lernsprache: richtig am 10., 11., 14. und 21. Oktober, also Phase 4 mit 14 Tagen
 * Abstand, seit dem 4. November fällig. Um 12 Uhr UTC, damit der Tag in jeder Zeitzone stimmt.
 */
function backup(settings: { key: string; value: unknown }[]): string {
  const entry = SET.sections[0]!.entries[0]!;
  const days = [10, 11, 14, 21];
  const at = (day: number, second: number) =>
    new Date(Date.UTC(2026, 9, day, 12, 0, second)).toISOString();
  const sessions: Session[] = days.map((day) => ({
    id: `session${String(day).padStart(5, "0")}`,
    setId: SET.id,
    sectionIds: ["s4k9tw"],
    startedAt: at(day, 0),
    endedAt: at(day, 59),
    status: "completed",
    config: { direction: "meaningToTerm", count: 1, mcShare: 0 },
  }));
  const reviewEvents: ReviewEvent[] = days.map((day, i) => ({
    id: `event${String(i).padStart(7, "0")}`,
    sessionId: `session${String(day).padStart(5, "0")}`,
    setId: SET.id,
    entryId: entry.id,
    entryRev: entryRev(entry),
    occurredAt: at(day, 1),
    direction: "meaningToTerm",
    mode: "flashcard",
    result: "correct",
    firstAttempt: true,
  }));
  return JSON.stringify({
    format: "vokabeltrainer-backup",
    formatVersion: 1,
    dataVersion: 1,
    appVersion: "0.1.0+test",
    exportedAt: "2026-11-20T11:00:00.000Z",
    data: { sets: [SET], reviewEvents, sessions, settings },
  });
}

for (const planTyping of [true, false])
  test(`E2E-39 Der Plan lässt fällige Karten in Richtung Lernsprache ${planTyping ? "tippen" : "ohne „Im Lernplan tippen“ aufdecken"}`, async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.clock.setFixedTime(new Date("2026-11-20T12:30:00.000Z"));
    await page.goto("./#/backup");
    await page.getByLabel("Backup-Datei auswählen").setInputFiles({
      name: "Vokabeltrainer-Backup_2026-11-20.json",
      mimeType: "application/json",
      buffer: Buffer.from(backup(planTyping ? [] : [{ key: "planTyping", value: false }])),
    });
    await page.getByRole("button", { name: "Wiederherstellen", exact: true }).click();
    await expect(page.getByText("Backup wiederhergestellt.")).toBeFocused();

    await page.goto("./");
    await page.getByRole("link", { name: SET.title, exact: true }).click();
    await page.locator(".dock").getByRole("button", { name: "Wiederholen (1)" }).click();

    // „rain“ fällig und dazu zwei neue (als Karteikarte: zu wenige Kandidaten für Multiple Choice).
    await expect(page.getByText("0 von 3 geschafft")).toBeVisible();
    for (let i = 0; i < 3; i++) {
      await expect(page.locator(".typing-q, .flash").first()).toBeVisible();
      if ((await page.locator(".typing-q").count()) > 0) {
        await expect(page.locator(".typing-q .prompt")).toHaveText("Regen");
        await page.getByRole("textbox", { name: "Antwort auf Englisch" }).fill("Rain");
        await page.getByRole("button", { name: "Prüfen" }).click();
        await expect(page.locator(".typing-field .feedback")).toHaveText("Richtig!");
      } else {
        await page.locator(".flash:not(.flipped) .front").click();
        await page.getByRole("button", { name: "Gewusst", exact: true }).click();
      }
      if (i < 2) await expect(page.getByText(`${i + 1} von 3 geschafft`)).toBeVisible();
    }
    await expect(page.getByRole("heading", { name: "Geschafft" })).toBeVisible();

    const events = await readStore<ReviewEvent>(page, "reviewEvents");
    const today = events.filter((event) => event.occurredAt.startsWith("2026-11-20"));
    expect(today.map((event) => [event.entryId, event.direction, event.mode]).sort()).toEqual(
      [
        ["erainx", "meaningToTerm", planTyping ? "typing" : "flashcard"],
        ["esnowx", "termToMeaning", "flashcard"],
        ["esunxx", "termToMeaning", "flashcard"],
      ].sort(),
    );
    expect(errors).toEqual([]);
  });
