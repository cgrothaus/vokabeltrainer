// „Was ist neu?“ (FR-45, D-78): CHANGELOG.md aus dem Wurzelverzeichnis, eingebettet wie die
// Formatspezifikation in help.ts. Damit liegt es offline vor; tests/format/changelog.test.ts prüft die Datei.
import text from "../../CHANGELOG.md?raw";
import { parseChangelog } from "../domain/changelog";

export const changelog = parseChangelog(text);
