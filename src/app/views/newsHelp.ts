// „Was ist neu?“ (TDD 13.1, FR-45, D-78): Änderungen der App aus CHANGELOG.md, das Neueste oben.
// Erreichbar aus den Einstellungen. Nur Textknoten (TAK-03).
import { changelog } from "../../content/changelog";
import { formatChangelogDate } from "../../domain/changelog";
import { frame } from "../components/frame";
import { h } from "../dom";

export function newsHelpView(): Node {
  const main = h(
    "main",
    { class: "help" },
    h("p", { class: "lead" }, changelog.intro),
    ...changelog.entries.map(({ date, items }) =>
      h(
        "section",
        { "aria-labelledby": `news-${date}` },
        h("h2", { id: `news-${date}` }, formatChangelogDate(date)),
        h("ul", null, ...items.map((item) => h("li", null, item))),
      ),
    ),
  );
  return frame({ title: changelog.title, back: { parent: "#/settings" } }, main).element;
}
