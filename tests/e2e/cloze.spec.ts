// E2E-40 (TDD 15.4): Lückensätze (FR-47, AK-41) – im Plan ab Phase 4 getippt, mit „Im Lernplan
// tippen“ aus zum Aufdecken, „ergänzt“ an einem Satz aus dem KI-Chat und das Feld „Wort für die
// Lücke“ im Eintragsformular. Die Vokabeln sind frei gewählter Grundwortschatz.
import { expect, type Page, test } from "@playwright/test";
import { entryRev } from "../../src/domain/hash";
import type { ReviewEvent, Session, StoredSet } from "../../src/domain/model";
import { collectErrors, readStore, setAction } from "./support";

const SET: StoredSet = {
  id: "c7l2z9q4wx",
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
      entries: [
        {
          id: "erainx",
          term: { text: "to rain" },
          meanings: [{ text: "regnen" }],
          examples: [
            {
              text: "It rains a lot in autumn.",
              translation: "Im Herbst regnet es viel.",
              gap: "rains",
              added: true,
            },
          ],
        },
        { id: "esunxx", term: { text: "sun" }, meanings: [{ text: "Sonne" }] },
        { id: "esnowx", term: { text: "snow" }, meanings: [{ text: "Schnee" }] },
      ],
    },
  ],
};

/**
 * „to rain“ in Richtung Lernsprache: richtig am 10., 11., 14. und 21. Oktober, also Phase 4 mit 14 Tagen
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
    dataVersion: 3,
    appVersion: "0.1.0+test",
    exportedAt: "2026-11-20T11:00:00.000Z",
    data: { sets: [SET], reviewEvents, sessions, settings },
  });
}

async function restore(page: Page, settings: { key: string; value: unknown }[]): Promise<void> {
  await page.clock.setFixedTime(new Date("2026-11-20T12:30:00.000Z"));
  await page.goto("./#/backup");
  await page.getByLabel("Backup-Datei auswählen").setInputFiles({
    name: "Vokabeltrainer-Backup_2026-11-20.json",
    mimeType: "application/json",
    buffer: Buffer.from(backup(settings)),
  });
  await page.getByRole("button", { name: "Wiederherstellen", exact: true }).click();
  await expect(page.getByText("Backup wiederhergestellt.")).toBeFocused();
  await page.goto("./");
}

/** Startet „Wiederholen“: „to rain“ fällig, dazu „sun“ und „snow“ neu (als Karteikarte). */
async function review(page: Page): Promise<void> {
  await page.getByRole("link", { name: SET.title, exact: true }).click();
  await page.locator(".dock").getByRole("button", { name: "Wiederholen (1)" }).click();
  await expect(page.getByText("0 von 3 geschafft")).toBeVisible();
}

/** Wartet, bis die gezeigte Karte durch die nächste ersetzt ist. */
async function nextCard(page: Page, run: () => Promise<void>): Promise<void> {
  const shown = (await page.locator(".typing-q, .flash").first().elementHandle())!;
  await run();
  await expect.poll(() => shown.evaluate((element) => element.isConnected)).toBe(false);
}

const done = (page: Page) => page.getByRole("heading", { name: "Geschafft" });

async function knowFlashcard(page: Page): Promise<void> {
  await page.locator(".flash:not(.flipped) .front").click();
  await nextCard(page, () => page.getByRole("button", { name: "Gewusst", exact: true }).click());
}

async function rainModes(page: Page): Promise<[string, string][]> {
  const events = await readStore<ReviewEvent>(page, "reviewEvents");
  return events
    .filter((event) => event.occurredAt.startsWith("2026-11-20") && event.entryId === "erainx")
    .map((event) => [event.mode, event.result]);
}

test("E2E-40 Der Plan fragt eine Vokabel in Phase 4 als Lückensatz, getippt", async ({ page }) => {
  const errors = collectErrors(page);
  await restore(page, []);
  await review(page);

  let first = true;
  while (!(await done(page).isVisible())) {
    await expect(page.locator(".typing-q, .flash, h1:has-text('Geschafft')").first()).toBeVisible();
    if (await done(page).isVisible()) break;
    if ((await page.locator(".typing-q").count()) === 0) {
      await knowFlashcard(page);
      continue;
    }
    const field = page.getByRole("textbox", { name: "Antwort auf Englisch" });
    const feedback = page.locator(".typing-field .feedback");
    await expect(page.locator(".typing-q .prompt")).toHaveText("It Lücke___ a lot in autumn.");
    await expect(page.locator(".typing-q .cloze-meaning")).toHaveText("regnen");
    if (first) {
      first = false;
      // Ein Buchstabe fehlt: zweiter Versuch, richtig dann „mit Hilfe“.
      await field.fill("rain");
      await page.getByRole("button", { name: "Prüfen" }).click();
      await expect(feedback).toHaveText("Fast! Ein Buchstabe stimmt nicht.");
      await field.fill("Rains");
      await page.getByRole("button", { name: "Prüfen" }).click();
      await expect(feedback).toHaveText(
        "Richtig – mit Hilfe. Die Vokabel kommt gleich noch einmal.",
      );
      // Danach steht der ganze Satz da, mit Übersetzung und „ergänzt“.
      await expect(page.locator(".typing-q .prompt")).toContainText("It rains a lot in autumn.");
      await expect(page.locator(".typing-q .translation")).toHaveText(
        "Im Herbst regnet es viel. ergänzt",
      );
      await nextCard(page, () => page.getByRole("button", { name: "Weiter" }).click());
    } else {
      await field.fill("rains");
      await nextCard(page, () => page.getByRole("button", { name: "Prüfen" }).click());
    }
  }
  // Antworten haben zufällige IDs und dieselbe Zeit (feste Uhr): ohne Reihenfolge vergleichen.
  const modes = await rainModes(page);
  expect(modes).toContainEqual(["cloze", "assisted"]);
  expect(modes.every(([mode]) => mode === "cloze")).toBe(true);
  expect(errors).toEqual([]);
});

test("E2E-40 Ohne „Im Lernplan tippen“ kommt der Lückensatz zum Aufdecken", async ({ page }) => {
  const errors = collectErrors(page);
  await restore(page, [{ key: "planTyping", value: false }]);
  await review(page);

  for (let i = 0; i < 3; i++) {
    await expect(page.locator(".flash:not(.flipped) .front")).toBeVisible();
    await expect(page.locator(".typing-q")).toHaveCount(0);
    if ((await page.locator(".kind").textContent()) === "Lückensatz") {
      const front = page.locator(".flash:not(.flipped) .front");
      await expect(front.locator(".prompt")).toHaveText("It Lücke___ a lot in autumn.");
      await front.click();
      const back = page.locator(".flash.flipped .back");
      await expect(back.locator(".answer")).toHaveText("It rains a lot in autumn.");
      await expect(back.locator(".translation")).toHaveText("Im Herbst regnet es viel. ergänzt");
      await nextCard(page, () =>
        page.getByRole("button", { name: "Gewusst", exact: true }).click(),
      );
    } else await knowFlashcard(page);
  }
  await expect(done(page)).toBeVisible();
  expect(await rainModes(page)).toEqual([["clozeCard", "correct"]]);
  expect(errors).toEqual([]);
});

test("E2E-40 Wort für die Lücke im Eintragsformular", async ({ page }) => {
  const errors = collectErrors(page);
  await restore(page, []);
  await page.getByRole("link", { name: SET.title, exact: true }).click();
  await setAction(page, "Bearbeiten");
  await page.locator(".edit-entries a").filter({ hasText: "to rain" }).click();
  await page.getByText("Weitere Angaben").click();
  const gap = page.getByRole("textbox", { name: "Wort für die Lücke" });
  await expect(gap).toHaveValue("rains");
  await expect(gap).toHaveAccessibleDescription(
    "So, wie es im Satz steht. Beim Lernen fehlt es im Satz, und du ergänzt es.",
  );
  await expect(page.getByText("Diesen Satz hat ein KI-Chat ergänzt.")).toBeVisible();

  await gap.fill("snows");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.locator(".field-error")).toHaveText(
    "Das Wort für die Lücke kommt in Beispiel 1 nicht vor.",
  );
  await gap.fill("rains a lot");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${SET.title} bearbeiten`);
  const [stored] = await readStore<StoredSet>(page, "sets");
  expect(stored!.sections[0]!.entries[0]!.examples).toEqual([
    {
      text: "It rains a lot in autumn.",
      translation: "Im Herbst regnet es viel.",
      gap: "rains a lot",
      added: true,
    },
  ]);
  expect(errors).toEqual([]);
});
