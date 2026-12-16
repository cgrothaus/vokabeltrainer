# Vokabeltrainer

Ein mobiler Vokabeltrainer, der offline funktioniert. Man installiert ihn als Web-App (PWA) auf dem Home-Bildschirm. Es gibt kein Backend und kein Konto: Alle Daten bleiben auf dem Gerät.

> **Status:** Die Meilensteine M0 bis M2 sind umgesetzt: Vokabelsets importieren, lernen und sichern. Die App läuft unter https://vokabeltrainer.cgrothaus.de/; gespeicherte Daten bleiben bei Updates erhalten. Sets in der App bearbeiten und exportierte Sets aktualisieren kommen mit M3 und M4. Den aktuellen Stand zeigt der [Umsetzungsplan](docs/TDD_Vokabeltrainer_Allgemein_v2.md) (TDD Kap. 21).

## Funktionen (geplant)

- **Für jede Sprache:** Vokabeln aus verschiedenen Sprachen, Lernstufen und Quellen in einer persönlichen Bibliothek sammeln
- **Import per JSON-Datei oder Einfügen:** Sets lassen sich zum Beispiel mit einem LLM aus einem Foto der Vokabelseite erstellen
- **Bearbeiten, exportieren, wieder einlesen:** Sets extern korrigieren lassen und gezielt aktualisieren, ohne dass der Lernstand verloren geht
- **Lernen auf dem Smartphone:** Karteikarten und Multiple Choice, der Lernfortschritt wird dauerhaft gespeichert
- **Vollständige Sicherung:** Bibliothek, Lernstand und Einstellungen auf ein anderes Gerät mitnehmen

## Technik

- TypeScript, ohne Framework und ohne Laufzeitabhängigkeiten
- Speicherung in IndexedDB, Offline-Betrieb über einen eigenen Service Worker
- Build mit Vite zu einer einzelnen `index.html`, Tests mit Vitest und Playwright
- Auslieferung als statische Seite über GitHub Pages

## Dokumentation

| Dokument | Inhalt |
|---|---|
| [PRD](docs/PRD_Vokabeltrainer_Allgemein_v2.md) | Anforderungen, Akzeptanzkriterien, Meilensteine |
| [TDD](docs/TDD_Vokabeltrainer_Allgemein_v2.md) | Architektur, Datenmodell, Tests, Entscheidungen, Umsetzungsplan (Kap. 21) |
| [Formatspezifikation](docs/Formatspezifikation_Vokabelset_v1.md) | Dateiformat für Vokabelsets, für Menschen und LLMs gleichermaßen verständlich |
| [Was ist neu?](CHANGELOG.md) | Änderungen nach Datum, wie die App sie unter „Einstellungen“ zeigt |

## Entwicklung

Voraussetzung ist Node.js mit npm.

```bash
npm install
npx playwright install chromium webkit   # einmalig: Browser für die E2E-Tests
npm run dev         # Dev-Server
npm run build       # Build nach dist/index.html mit Prüfung der Ausgabe
npm run preview     # Build lokal ausliefern
npm run typecheck   # Typprüfung
npm test            # Unit- und Integrationstests (Vitest)
npm run test:e2e    # End-to-End-Tests (Playwright, mobiles Chromium und WebKit)
```

Hinweise für Coding-Agents stehen in [CLAUDE.md](CLAUDE.md).

## Lizenz

Der Quellcode steht unter der [MIT-Lizenz](LICENSE).

Die Formatspezifikation (`docs/Formatspezifikation_Vokabelset_v1.md`) und das JSON Schema (`docs/vokabeltrainer-set.schema.json`) stehen unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de): Sie dürfen mit Namensnennung frei genutzt, weitergegeben und verändert werden, auch in eigenen Programmen. Das Beispielset (`src/content/beispielset.json`) ist unter [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.de) ohne Bedingungen frei verwendbar.

Ausgenommen ist außerdem der Skill unter `.claude/skills/playwright-cli/` aus [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli); er steht unter der Apache-2.0-Lizenz (siehe `LICENSE` dort).
