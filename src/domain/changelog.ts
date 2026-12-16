// „Was ist neu?“ (FR-45, D-78): CHANGELOG.md ist die einzige Quelle. Erlaubt ist nur ein strenges
// Format – Titel, Einleitung, dann Abschnitte „## JJJJ-MM-TT“ (absteigend) mit Stichpunkten „- …“ –,
// damit die App die Datei ohne Markdown-Darstellung als Text zeigen kann. Alles andere ist ein Fehler
// mit Zeilennummer; ein Test prüft die echte Datei.

export interface ChangelogEntry {
  /** Tag des Squash-Merge auf `main`, ISO `JJJJ-MM-TT`. */
  date: string;
  items: string[];
}

export interface Changelog {
  title: string;
  intro: string;
  entries: ChangelogEntry[];
}

const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

function isValidDate(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function parseChangelog(text: string): Changelog {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const fail = (index: number, message: string): never => {
    throw new Error(`CHANGELOG.md, Zeile ${index + 1}: ${message}`);
  };
  const first = lines[0] ?? "";
  if (!first.startsWith("# ") || first.slice(2).trim() === "")
    fail(0, "Die erste Zeile muss der Titel sein („# …“).");
  const title = first.slice(2).trim();

  const intro: string[] = [];
  const entries: ChangelogEntry[] = [];
  let current: ChangelogEntry | null = null;
  const closeSection = (index: number) => {
    if (current && current.items.length === 0)
      fail(index, `Der Abschnitt ${current.date} hat keine Stichpunkte.`);
  };

  lines.forEach((line, index) => {
    if (index === 0 || line.trim() === "") return;
    if (line.startsWith("## ")) {
      const date = line.slice(3).trim();
      if (!isValidDate(date)) fail(index, `„${date}“ ist kein Datum der Form JJJJ-MM-TT.`);
      if (intro.length === 0) fail(index, "Vor dem ersten Datum fehlt die Einleitung.");
      closeSection(index);
      const previous = entries.at(-1);
      if (previous && date >= previous.date)
        fail(index, `${date} muss vor ${previous.date} liegen (das Neueste steht oben).`);
      current = { date, items: [] };
      entries.push(current);
      return;
    }
    if (!current) {
      if (line.startsWith("- ") || line.startsWith("#"))
        fail(index, "Vor dem ersten Datum ist nur die Einleitung erlaubt.");
      intro.push(line.trim());
      return;
    }
    const item = line.startsWith("- ") ? line.slice(2).trim() : "";
    if (item === "") fail(index, "In einem Abschnitt sind nur Stichpunkte „- …“ erlaubt.");
    current.items.push(item);
  });
  closeSection(lines.length);
  return { title, intro: intro.join(" "), entries };
}

/** „2026-12-17“ → „17. Dezember 2026“. */
export function formatChangelogDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  return `${day}. ${MONTHS[month - 1]} ${year}`;
}
