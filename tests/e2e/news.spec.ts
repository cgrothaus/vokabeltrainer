// E2E-38 (TDD 15.4): „Was ist neu?“ aus den Einstellungen zeigt CHANGELOG.md, das Neueste oben –
// FR-45, D-78.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { formatChangelogDate, parseChangelog } from "../../src/domain/changelog";
import { backButton, collectErrors } from "./support";

const changelog = parseChangelog(
  readFileSync(new URL("../../CHANGELOG.md", import.meta.url), "utf8"),
);

test("E2E-38 „Was ist neu?“ zeigt die Änderungen, das Neueste oben", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("./#/settings");
  await page.getByRole("link", { name: "Was ist neu?" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Was ist neu?");

  const newest = changelog.entries[0]!;
  const headings = page.getByRole("main").getByRole("heading", { level: 2 });
  await expect(headings).toHaveCount(changelog.entries.length);
  await expect(headings.first()).toHaveText(formatChangelogDate(newest.date));
  const section = page.getByRole("region", { name: formatChangelogDate(newest.date) });
  await expect(section.getByRole("listitem")).toHaveText(newest.items);

  await backButton(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Einstellungen");
  expect(errors).toEqual([]);
});
