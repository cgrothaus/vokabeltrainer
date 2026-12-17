# Product Requirements Document (PRD)

## Allgemeiner, mobiler Vokabeltrainer

**Version:** 2.20 – Lückensätze: wo sie vorkommen und welche Wahl Lernende haben  
**Stand:** 17. Dezember 2026  
**Status:** In Umsetzung; an Nutzende ausgeliefert seit M2, Umsetzungsstand im TDD (Kap. 21)  
**Ausgangspunkt (historisch):** HTML-Prototyp „Vokabeltrainer Englisch“  
**Entstehung und Autorenschaft:** siehe Kapitel 13 (Änderungshistorie)

---

## 1. Produktvision

Der Vokabeltrainer ist eine **mobile-first, lokal arbeitende Web-App**, mit der Lernende Vokabeln verschiedener Sprachen, Lernstufen und Lehrwerke in einer persönlichen Bibliothek verwalten, lernen und dauerhaft wiederholen können.

Die App wird über statisches Hosting bereitgestellt und lässt sich auf dem Smartphone wie eine App zum Home-Bildschirm hinzufügen. Sie besteht im Kern aus einer HTML-Datei mit eingebettetem JavaScript und CSS, ergänzt nur um die für Installation und Offline-Betrieb nötigen Dateien. Sie benötigt weder ein Backend noch ein Benutzerkonto. Vokabelsets können aus dokumentierten JSON-Dateien oder per eingefügtem Text importiert, in der App bearbeitet, zum externen Korrigieren exportiert und anschließend gezielt aktualisiert werden. Ein vollständiger Export ermöglicht den Umzug auf ein anderes Gerät.

Die App soll nicht auf ein bestimmtes Lehrwerk, eine Sprache oder ein Schuljahr festgelegt sein. Die im Prototyp eingebetteten Vokabeln stammen aus einem Lehrwerk; sie werden weder in der App noch in Beispiel- oder Testdaten unverändert verwendet (siehe FR-32).

### 1.1 Problem

Vokabellisten liegen in unterschiedlichen Lehrwerken, Lernkästen, Arbeitsblättern und selbst erstellten Sammlungen vor. Lernende benötigen eine einfache Möglichkeit, diese Inhalte in einem gemeinsamen Werkzeug zu sammeln und zu üben. Zugleich sollen Vokabelsets mit Unterstützung von Menschen oder LLMs erstellt und qualitätsgesichert werden können, ohne dass Lernfortschritt und persönliche Einstellungen verloren gehen.

### 1.2 Ziele

- **Z-01:** Vokabeln mehrerer Sprachen, Lernstufen und Lehrwerke in einer App verwalten.
- **Z-02:** Auf Smartphones und Tablets besonders einfach und angenehm lernen; Desktop-Nutzung bleibt möglich.
- **Z-03:** Vokabelsets und Lernfortschritt lokal und dauerhaft speichern.
- **Z-04:** Neue Vokabelsets möglichst einfach importieren und vorhandene Inhalte sicher aktualisieren.
- **Z-05:** Vokabeln direkt in der App korrigieren und strukturieren können.
- **Z-06:** Vokabelsets und ausgewählte Sektionen für Weitergabe und externe Qualitätssicherung exportieren.
- **Z-07:** Den vollständigen lokalen Bestand einschließlich Lernfortschritt und Einstellungen sichern und auf einem anderen Gerät wiederherstellen können.
- **Z-08:** Eine dokumentierte, stabile und LLM-freundliche Dateiformatspezifikation bereitstellen.
- **Z-09:** Die Lernfunktionen schrittweise didaktisch verbessern, ohne die grundlegende Architektur später neu aufbauen zu müssen.
- **Z-10:** Die App so intuitiv gestalten, dass neue Nutzende ohne Anleitung beginnen können; kontextbezogene Hilfen unterstützen nur dort, wo die Bedienung allein nicht ausreichend verständlich ist.

### 1.3 Nicht-Ziele

- Keine Benutzerkonten, kein Backend und keine verpflichtende Cloud.
- Keine automatische geräteübergreifende Synchronisierung; eine mögliche spätere Lösung steht im Ideenspeicher (Kap. 11).
- Kein eingebauter KI- oder OCR-Dienst. Lernmaterial kann extern, beispielsweise mithilfe eines LLMs oder OCR-Werkzeugs, aufbereitet und danach importiert werden.
- Keine native App aus einem App-Store; das Produkt bleibt eine eigenständige, installierbare Web-App.
- Keine Benutzerprofile. Teilen sich mehrere Lernende ein Gerät, teilen sie auch Bibliothek und Lernstand; das wird bewusst in Kauf genommen.
- Keine Pflicht, Lernmaterial aus einem bestimmten Schulbuch oder für eine bestimmte Klassenstufe zu verwenden.

---

## 2. Zielgruppen und Nutzungssituationen

### 2.1 Primäre Zielgruppe

Schülerinnen und Schüler ab etwa 10 Jahren sowie andere Lernende, die Vokabeln regelmäßig auf einem Smartphone oder Tablet üben. Die Bedienung muss ohne technische Vorkenntnisse und ohne Unterstützung durch Eltern oder Lehrkräfte verständlich sein.

### 2.2 Sekundäre Zielgruppe

Eltern, Lehrkräfte und Lernende, die Vokabelmaterial zusammenstellen, korrigieren, strukturieren, sichern oder mit anderen teilen.

### 2.3 Zentrale Nutzungssituationen

- Ein Kind importiert ein neues Vokabelset und beginnt direkt mit dem Lernen.
- Lernende wechseln zwischen mehreren Sprachen, Lernstufen, Lehrwerken und Sektionen.
- Eine Person öffnet die App zum ersten Mal und sieht noch keine Vokabelsets; sie versteht, wie sie beginnen kann, und findet den Import ihres ersten Sets.
- Bei einer weniger vertrauten Aktion – zum Beispiel dem Aktualisieren eines bestehenden Sets oder dem Wiederherstellen eines Backups – erhält die Person bei Bedarf eine kurze Erklärung genau an dieser Stelle.
- Ein Set wird aus einem Foto, einer Buchseite, einer Wortliste oder einer anderen Quelle extern erstellt und als JSON importiert.
- Ein Kind kopiert in der App eine Prompt-Vorlage, lässt ein LLM daraus und aus einem Foto der Vokabelseite ein Set erzeugen, kopiert die Antwort und fügt sie direkt in der App ein – ohne eine Datei speichern zu müssen.
- Ein Kind übt längere Zeit nicht (z. B. in den Ferien); Sets und Lernstand dürfen dadurch nicht unbemerkt verloren gehen.
- Ein vorhandenes Set wird exportiert, extern geprüft und korrigiert und anschließend aktualisiert.
- Einzelne Sektionen werden exportiert, überarbeitet und zurückgespielt, ohne andere Sektionen unbeabsichtigt zu verändern.
- Lernende üben weiter, nachdem sie die App geschlossen oder das Gerät neu gestartet haben.
- Der gesamte lokale Bestand wird auf ein anderes Gerät übertragen.

---

## 3. Produktprinzipien

### 3.1 Mobile first

Die App wird zuerst für Smartphones gestaltet und anschließend für größere Bildschirme angepasst. Häufige Aufgaben müssen mit wenigen Schritten erreichbar sein. Touch-Flächen, Schriftgrößen, Karten, Slider und Dialoge müssen auf kleinen Bildschirmen gut bedienbar bleiben. Wischgesten sind eine Ergänzung, dürfen aber keine einzige Möglichkeit zur Bedienung darstellen.

### 3.2 Selbsterklärende Bedienung, kontextbezogene Hilfe und Onboarding

Die Oberfläche soll in erster Linie durch klare Struktur, verständliche Bezeichnungen und vorhersehbares Verhalten intuitiv sein. Hilfetexte sind kein Ersatz für gutes UI/UX-Design. Wo sich eine Aktion oder eine wichtige Folge nicht ausreichend aus der Oberfläche erschließt, erhält die Person eine kurze, leicht verständliche Erklärung direkt im passenden Kontext („in-place“). Hilfen sollen relevante Entscheidungen erleichtern, aber nicht dauerhaft ablenken oder den Arbeitsfluss blockieren.

Wenn noch keine Vokabelsets vorhanden sind, dient ein klarer Empty State als Onboarding: Er erklärt knapp, was die App ermöglicht und was der nächste sinnvolle Schritt ist, und bietet eine eindeutig erkennbare primäre Aktion zum Importieren des ersten Sets. Als sekundäre Wege stehen „Beispielset ausprobieren“ und „Leeres Set anlegen“ zur Verfügung. Der Weg zum ersten Set erklärt seine Schritte selbst, mit einer kopierbaren Prompt-Vorlage für LLMs und einem Formatbeispiel; eine getrennte Hilfeseite dafür gibt es nicht. Ein obligatorischer, mehrstufiger Einführungstour-Dialog ist nicht erforderlich. Derselbe hilfreiche Leerzustand wird auch angezeigt, wenn die Bibliothek später wieder leer ist.

### 3.3 Lokal und selbstbestimmt

Vokabelsets, Lernfortschritt und Einstellungen bleiben im Browser des verwendeten Geräts. Die App sendet keine Lern- oder Vokabeldaten an einen Server. Ein Export ist jederzeit möglich.

Browser können lokale Daten von sich aus löschen – Safari auf iOS etwa bei Websites, die einige Tage nicht genutzt wurden, sofern die App nicht zum Home-Bildschirm hinzugefügt wurde. Die App schützt die Daten deshalb aktiv: Sie fordert dauerhaften Speicher beim Browser an, empfiehlt verständlich die Installation auf dem Home-Bildschirm und erinnert an ein Backup, wenn das letzte zu lange zurückliegt.

### 3.4 Einfacher Import statt technischer Importmodi

Es gibt einen zentralen, verständlichen Import-Einstieg. Inhalte können dort als Datei ausgewählt oder als Text eingefügt werden; beide Wege führen durch denselben Ablauf. Die App entscheidet anhand der Datei und vorhandener IDs, ob ein neues Set hinzugefügt oder ein bekanntes Set aktualisiert werden kann. Nutzende werden nur dann zu einer Auswahl aufgefordert, wenn sie für die sichere Übernahme wirklich nötig ist. Fachbegriffe wie „interne ID“ müssen in der normalen Bedienoberfläche nicht im Vordergrund stehen.

### 3.5 Inhalte bleiben unabhängig von der App bearbeitbar

Das JSON-Format ist offen dokumentiert, versioniert, menschenlesbar und für LLMs leicht zu erzeugen und zu korrigieren. Eine externe Bearbeitung soll insbesondere dann möglich sein, wenn ein Set zuvor aus der App exportiert wurde.

### 3.6 Lernfortschritt gehört zum Inhalt, nicht zur Datei zum Teilen

Ein normales Vokabelset enthält Lerninhalte, aber keine persönlichen Lernhistorien oder Einstellungen. Diese werden im lokalen Anwendungsbestand gespeichert und nur im vollständigen Backup mitgenommen.

### 3.7 Didaktischer Nutzen vor zusätzlichen Effekten

Neue Lernfunktionen sollen nachweisbar beim Behalten, Abrufen und gezielten Wiederholen helfen. Optische Spielereien oder Sprachtechnik haben geringere Priorität als gute Lernabläufe und verlässliche Daten.

---

## 4. Informationsarchitektur und Datenmodell auf Produktebene

Die App verwaltet mehrere unabhängige Vokabelsets in einer persönlichen Bibliothek. Die Datenhierarchie lautet:

**Bibliothek → Vokabelset → geordnete Sektionen → Vokabeleinträge**

Lernsprache, Bedeutungssprache und Lernstufe sind **Eigenschaften eines Sets**, keine eigenen Navigationsebenen. Die Bibliothek nutzt sie zum Gruppieren, Sortieren und Filtern, z. B. als Liste nach Lernsprache gruppiert. Bei wenigen Sets darf die Navigation keine zusätzlichen Ebenen erzwingen; Sets ohne Lernstufe erscheinen ganz normal in ihrer Sprachgruppe.

Ein Vokabelset entspricht in der Regel einer **größeren, in sich geschlossenen Lerneinheit**, etwa einer Lektion eines Lehrwerks, einem Arbeitsblatt oder einer thematischen Sammlung – nicht einem ganzen Lehrwerk, das so viele Sets ergibt, wie es Lektionen hat. Sektionen gliedern ein Set nach seinen größeren Zwischenüberschriften, z. B. in Teile einer Lektion oder Themen; kleinere Überschriften ergeben keine eigene Sektion.

### 4.1 Lernsprache und Bedeutungssprache

Jedes Vokabelset legt mindestens die Sprache fest, in der gelernt wird, und die Sprache, in der die Bedeutung angegeben ist. Dadurch sind Abfragen in beide Richtungen möglich. Die Oberfläche ist zunächst auf Deutsch ausgelegt; die Datenstruktur darf nicht auf Deutsch als Bedeutungssprache festgelegt sein.

### 4.2 Schuljahr und Lernstufe

Schuljahr beziehungsweise Lernstufe dienen der Orientierung und Sortierung. Die Angabe soll nicht unnötig eng auf deutsche Schulklassen festgelegt sein; beispielsweise können auch Kursstufen oder freie Niveaubezeichnungen genutzt werden. Für Sets, bei denen diese Information nicht passt oder nicht bekannt ist, sollte sie optional bleiben.

### 4.3 Vokabelset

Ein Set besitzt einen Titel und die für den Betrieb erforderlichen Sprachangaben. Es umfasst typischerweise eine Lektion oder eine ähnlich große Lerneinheit (siehe oben). Quelle, Lehrwerk, Ausgabe, Lernstufe, Hinweise zur Herkunft und Bearbeitungs- beziehungsweise Prüfstatus sind optionale Metadaten.

### 4.4 Sektionen

Sektionen haben einen Namen und eine definierte Reihenfolge. Sie können einzeln gelernt, ausgewählt, exportiert und aktualisiert werden. Die Reihenfolge muss nach Import und Export erhalten bleiben.

### 4.5 Vokabeleinträge

Ein Eintrag enthält die darzustellende Form und die Bedeutung beziehungsweise Übersetzung. Das Format muss mehrere gültige Antwortvarianten und optionale Hinweise ermöglichen, ohne zusätzliche Felder für jede Sprache verpflichtend zu machen.

Dabei sind zwei Fälle zu unterscheiden, die im Prototyp beide mit „;“ getrennt sind:

- **Varianten derselben Bedeutung** (Synonyme, Schreibweisen, Kurzformen), z. B. *car* → „Auto; Wagen“ – jede davon ist eine gleichwertig richtige Antwort.
- **Verschiedene Bedeutungen** eines Wortes, z. B. *bank* → „Bank (Geldinstitut)“ und „Ufer“ oder *to miss* → „vermissen“ und „verpassen“ – sie werden getrennt angezeigt; sie auch getrennt zu bewerten, steht im Ideenspeicher (Kap. 11).

Das Format muss beide Fälle abbilden können; für einfache Einträge bleibt eine einzelne Bedeutung ohne Zusatzstruktur ausreichend. Beispiele, Grammatikhinweise, Genus, Pluralformen, Stammformen, Notizen, Quelle und Bearbeitungsstatus sind optionale Erweiterungsmöglichkeiten.

Einträge und Sektionen benötigen stabile Identitäten, wenn der Inhalt exportiert und später wieder importiert wird. Bei neu erstellten Sets dürfen solche IDs in der Importdatei fehlen; die App vergibt sie beim Import. IDs aus einem Export müssen bei einer externen Korrektur erhalten bleiben, damit Änderungen zuverlässig zugeordnet und Lernstände bewahrt werden können.

---

## 5. Umfang

Die App verallgemeinert den früheren Prototyp und ergänzt die lokale Datenverwaltung; seine Lernfunktionen wurden weiterverwendet, soweit sie zur Produktvision passten. Der Umfang wächst in Meilensteinen (5.3); was noch keinen Meilenstein hat, steht im Ideenspeicher (Kap. 11).

### 5.1 In Scope – Überblick

Die Liste fasst den Umfang zusammen; verbindlich sind die jeweils referenzierten Anforderungen.

- Verwaltung mehrerer Sprachen, Lernstufen, Vokabelsets und Sektionen (FR-01–03).
- Import neuer Sets aus einem dokumentierten JSON-Format, auch wenn die Datei keine internen IDs enthält – per Dateiauswahl oder per eingefügtem Text (FR-13, FR-30).
- Wiedererkennen vorhandener Sets anhand erhaltener IDs und Aktualisierung über denselben Import-Einstieg (FR-14).
- Einfache Importvorschau und verständliche Validierungsfehler (FR-16).
- Bearbeiten, Ergänzen, Löschen und Umsortieren von Vokabeln und Sektionen (FR-03, FR-04).
- Export eines vollständigen Vokabelsets sowie ausgewählter Sektionen (FR-18).
- Sicheres Aktualisieren beziehungsweise Ersetzen des importierten Inhaltsbereichs, ohne nicht betroffene Sektionen zu verändern (FR-15, FR-17, FR-29).
- Vollständiger Backup-Export aller lokal gespeicherten Sets, Lernstände, Lernhistorien und Einstellungen sowie Wiederherstellung auf einem anderen Gerät (FR-19).
- Lokale, dauerhafte Speicherung ohne Backend; IndexedDB ist als primärer Speicher vorgesehen (FR-22, FR-23).
- Aktiver Schutz vor Datenverlust durch den Browser: Anfrage nach dauerhaftem Speicher, Empfehlung zur Installation auf dem Home-Bildschirm, Backup-Erinnerung (FR-31).
- Persistente Präferenzen und Lernfortschritte über das Schließen und erneute Öffnen der App hinweg; jede Antwort wird protokolliert (FR-11, FR-21).
- Weiterführung der vorhandenen Übungsformen und Sitzungsfunktionen, angepasst an die neue Set-Struktur (FR-07–10, FR-12).
- Eigenständige Dokumentation des Importformats mit Schema, Beispielen, Regeln und Hinweisen für LLM-gestützte Erstellung und Korrektur, dazu eine kopierbare Prompt-Vorlage in der App (FR-20).
- Ein rechtlich unbedenkliches Beispielset (Englisch–Deutsch, Niveau etwa 6. Klasse), das zugleich als Testdatensatz dient (FR-32). Die Vokabeln des Prototyps werden nicht unverändert übernommen.
- Bereitstellung über statisches Hosting als installierbare, offline nutzbare Web-App (NFR-01–05).
- Weiterarbeiten mit dem vorhandenen lokalen Bestand nach jedem App-Update (FR-33, DF-11).
- Eine Oberfläche, die sich wie eine App bedient, mit Lernen im Mittelpunkt und einem Angebot zur Installation (FR-34, FR-35).
- Lernen mit Plan: Lernstand pro Vokabel und Richtung, Wiederholen fälliger Vokabeln mit einem empfohlenen Einstieg, Lernen über mehrere Sets, Vorlesen der Lernsprache und Schreiben ohne Tastatur (FR-36, FR-37, FR-39–FR-41). Die Vorbereitung auf einen Test (FR-38) ist zurückgestellt (Ideenspeicher, Kap. 11).
- Schreiben und Anwenden: Vokabeln in der Lernsprache selbst tippen, mit Hilfen statt sofortiger Lösung, und in Lückensätzen im Satzzusammenhang anwenden (FR-46, FR-47).

### 5.2 Bewusst nicht Teil des Umfangs

- Automatische Synchronisierung zwischen Geräten (Ideenspeicher, Kap. 11).
- Benutzerprofile oder Cloud-Accounts.
- Integrierte OCR- oder LLM-Verarbeitung.
- Spracheingabe (Ideenspeicher, Kap. 11) und verpflichtende Aussprachefunktionen; das Vorlesen der Lernsprache (FR-40) bleibt ein Angebot.
- Start der App direkt aus einer lokal gespeicherten Datei (`file://`); dieser Startmodus wird nicht unterstützt.
- Zusammenführen eines Backups mit vorhandenen Daten; eine Wiederherstellung ersetzt immer den gesamten lokalen Bestand.

### 5.3 Meilensteine innerhalb der Version

Die Anforderungen werden in folgender Reihenfolge umgesetzt. Zuerst entsteht ein **Walking Skeleton** (M0): ein dünner, aber vollständig lauffähiger Durchstich durch alle technisch riskanten Teile – von Build und Deployment über Offline-Betrieb und Speicherung bis zu Backup und Wiederherstellung auf einem echten iPhone. Erst danach werden die Funktionen in die Breite ausgebaut. Ab M1 ergibt jeder Meilenstein eine nutzbare App; der Schutz der Daten kommt bewusst früh.

Diese Tabelle legt nur Inhalt und Reihenfolge fest. Arbeitspakete und Umsetzungsstand werden ausschließlich im Umsetzungsplan des TDD geführt.

| Meilenstein | Inhalt | Wesentliche Anforderungen |
|---|---|---|
| **M0 – Walking Skeleton** | Build- und Testumgebung mit CI, provisorisches HTTPS-Deployment, Installation und Offline-Start, Datenhaltung mit dauerhaftem Speicher und Rahmen für Datenmigrationen, minimaler Import (Text und Datei), Karteikarten mit Antwortprotokoll, Backup-Export und Wiederherstellung (auch über das Teilen-Menü auf iOS), ein automatischer End-to-End-Test, manuelle Prüfung auf einem echten iPhone. Jeweils in einfachster Form, ohne Vorschau, Bibliothek oder Gestaltung. | Durchstich zu FR-11, FR-13, FR-19, FR-22, FR-31, FR-33, NFR-01–05; vorrangig zur Klärung von R-01, R-05 und R-11 |
| **M1 – Lernen mit eigenen Sets** | Datenhaltung, Bibliothek, Import neuer Sets (Datei und Text), Löschen von Sets, Empty State mit Prompt-Vorlage und Beispielset, Lernsitzungen mit dauerhaftem Antwortprotokoll, Präferenzen; Ausbau des in M0 angelegten Grundgerüsts | FR-01, FR-02 (ohne „Leeres Set anlegen“), FR-03 (Anzeigen und Auswählen), FR-05–13, FR-16, FR-20–28, FR-30, FR-32 |
| **M2 – Daten sichern** | Vollständiges Backup und Wiederherstellung, Speicherschutz und Backup-Erinnerung | FR-19, FR-31, FR-33 |
| **M3 – Inhalte pflegen und teilen** | Vokabeleditor, leeres Set anlegen, Sektionen anlegen, umbenennen, umsortieren und löschen, Export von Sets und Sektionen | FR-02 (Leeres Set anlegen), FR-03 (Bearbeiten), FR-04, FR-18 |
| **M4 – Korrigieren und aktualisieren** | Erkennen bekannter Sets, Aktualisieren und Ersetzen (auch einzelner Sektionen), Warnung bei lokalen Änderungen seit dem Export | FR-14, FR-15, FR-17, FR-29 |
| **M5 – Oberfläche als App, Lernen im Mittelpunkt** | Eigene, kindgerechte Gestaltung mit App-Rahmen; Lernen als hervorgehobene Hauptaktion mit Lernstand in der Bibliothek und Schnellstart; Lernsitzung in Daumenreichweite; Installation und lokale Datenhaltung verständlich erklärt, Backup-Erinnerung später und ruhiger; Hinzufügen per Einfügen zuerst; aufgeräumte Pflege; eigenes Layout für Tablets. Grundlage ist eine UX/UI-Durchsicht nach M4 mit klickbarem Entwurf. Keine Änderung am gespeicherten Datenmodell | FR-08, FR-11, FR-24, FR-27, FR-28, FR-31, FR-34, FR-35 |
| **M6 – Lernen mit Plan** | Grundlage ist eine Recherche zur Didaktik des Vokabellernens nach M4. Zuerst die Sitzung nach Erkenntnissen zum Abrufüben: Fehler kommen später und mehrfach wieder, Multiple Choice erst nach einem eigenen Erinnerungsversuch und mit plausibleren falschen Antworten, Einladung zum lauten Sprechen. Dann Vorlesen der Lernsprache. Danach als gemeinsame Grundlage ein Lernstand pro Vokabel und Richtung in Phasen eines Karteikastens; darauf bauen fällige Wiederholungen mit empfohlenem Einstieg und die Abfrageform nach Lernstand auf; die Vorbereitung auf einen Test mit Termin ist zurückgestellt (FR-38). Zuletzt Lernen über mehrere Sets und Schreiben in der Lernsprache ohne Tastatur. Erste Änderung am gespeicherten Datenmodell seit der Auslieferung, gebündelt in einem Schritt (FR-33) | FR-07–FR-11, FR-33, FR-36, FR-37, FR-39–FR-41 |
| **M7 – Schreiben und Anwenden** | Ausgelöst durch den Vergleich mit dem Vokabeltrainer eines Spanischlehrers. Zuerst ein Versuch im klickbaren Entwurf, ob Tippen mit Bildschirmtastatur auf dem Smartphone genug Platz lässt und Autokorrektur und Wortvorschläge sich abschalten lassen. Dann Tippen in die Lernsprache mit Tasten für die Sonderzeichen der Sprache, toleranter Prüfung, Rückmeldung bei Beinahe-Treffern und einem Hinweis vor der Lösung; danach Lückensätze aus Beispielsätzen, die KI-Chats ergänzen, wo die Vorlage keine hat. Zweite Änderung am gespeicherten Datenmodell seit der Auslieferung, gebündelt in einem Schritt (FR-33) | FR-09, FR-11, FR-20, FR-33, FR-37, FR-46, FR-47 |

FR-06 (Schutz vor Datenverlust) und FR-16 (Vorschau und Validierung) gelten in jedem Meilenstein für die dort hinzukommenden Aktionen. FR-33 gilt ab der ersten Auslieferung an Nutzende: Ab dann muss jede weitere Version den vorhandenen Bestand übernehmen. Das provisorische Deployment aus M0 dient nur Tests; die endgültige Adresse (eigene Domain) wird vor der ersten Auslieferung an Nutzende festgelegt, weil lokal gespeicherte Daten an die Adresse der App gebunden sind.

---

## 6. Funktionale Anforderungen

Prioritäten: **MUST** = Kern der App, muss in seinem Meilenstein erfüllt sein; **SHOULD** = sinnvoll, sofern ohne Gefährdung der Kernanforderungen umsetzbar; **LATER** = zurückgestellt, ohne Meilenstein (Ideenspeicher, Kap. 11). Die Reihenfolge der Umsetzung ergibt sich aus den Meilensteinen in Abschnitt 5.3.

Neu hinzugekommene Anforderungen erhalten fortlaufende Nummern ab FR-29 und stehen in ihrem thematischen Abschnitt, damit bestehende Verweise (z. B. im TDD) gültig bleiben.

Alle Anforderungen und Prüfpunkte tragen eine eindeutige ID: **Z** Ziele (1.2), **FR** funktionale Anforderungen (Kap. 6), **DF** Datenformat (Kap. 7), **NFR** nicht-funktionale Anforderungen (Kap. 8), **AK** Akzeptanzkriterien und **PI** Produktindikatoren (Kap. 9), **R** Risiken (Kap. 10). IDs werden nie neu vergeben; entfallene Anforderungen bleiben mit dem Vermerk „entfallen“ stehen.

### 6.1 Bibliothek und Navigation

**FR-01 – Mehrere Sprachen und Lernstufen (MUST)**  
Die App muss mehrere Lernsprachen und Bedeutungssprachen sowie mehrere Schuljahre beziehungsweise Lernstufen parallel unterstützen. Keine Sprache und keine Klassenstufe darf fest in der Programm-Logik vorausgesetzt werden.

**FR-02 – Vokabelsets (MUST)**  
Nutzende können mehrere Vokabelsets importieren, als leeres Set anlegen und wieder löschen. Das Löschen eines Sets wird vorab mit Umfang (Sektionen, Einträge, betroffener Lernstand) angekündigt. Sets besitzen Titel und Sprachangaben sowie optionale Metadaten. Die App zeigt Sets und zugehörige Sektionen übersichtlich an, nach Lernsprache gruppiert (siehe Kapitel 4).

**FR-43 – Volle Bibliothek ordnen (SHOULD)**  
Auch mit mehreren Lernsprachen und vielen Sets in Lektionsgröße finden Lernende ihre aktuellen Sets schnell. Ab zwei Lernsprachen lässt sich die Bibliothek nach Sprache filtern; die Wahl bleibt gemerkt. Bei vielen Sets einer Sprache stehen die zuletzt gelernten oben, die übrigen in der gewohnten Reihenfolge. Sets, die gerade nicht gelernt werden, lassen sich archivieren und wieder zurückholen; das Archiv blendet sie nur aus der Bibliothek aus, Vokabeln und Lernstand bleiben, und es ist nach Lernstufe geordnet. Mehrere Sets lassen sich auf einmal auswählen, um sie zu archivieren oder ihnen dieselbe Lernstufe zu geben. Nennt eine neue Datei keine Lernstufe, schlägt die Vorschau eine vorhandene vor; eine neue lässt sich dort gleich eingeben.

**FR-44 – Hilfe für Kinder und Eltern (SHOULD)**  
Die App erklärt in kurzen Sätzen am Ort, was Felder und Regler bedeuten, wenn der Name allein nicht reicht (Lernstufe, Varianten, Wortformen, Anteil an Multiple Choice, „Zusammen lernen“). Wer mehr wissen will, findet in den Einstellungen unter „Über die App“ zwei Seiten: „Wie lerne ich mit dem Plan?“ erklärt das Lernprinzip (Karteikasten mit wachsenden Pausen, erst Multiple Choice, dann Karteikarte, dann Buchstaben, beide Richtungen) in Kindersprache und in einem eigenen Abschnitt für Eltern; „Über den Vokabeltrainer“ sagt, wo die Daten liegen, was beim KI-Chat mit dem Foto geschieht und dass die App kostenlos und offen ist. Die Texte bleiben kurz, die Tiefe liegt hinter einem Klick.

**FR-45 – Was ist neu? (SHOULD)**  
Nach einer Aktualisierung können Lernende und Eltern nachlesen, was sich an der App geändert hat: In den Einstellungen führt unter „Über die App“ die Zeile „Was ist neu?“ zu einer Liste nach Datum, das Neueste oben. Sie nennt nur, was man in der App bemerkt (neue Funktionen, geänderte Abläufe, behobene Fehler), in kurzen Sätzen ohne Fachbegriffe, und ist auch ohne Netz lesbar. Dieselbe Liste liegt als `CHANGELOG.md` im Repository. Sie beginnt mit ihrer Einführung; frühere Änderungen werden nicht nachgetragen. Versionsnummern braucht es dafür nicht.

**FR-03 – Sektionen und Reihenfolge (MUST)**  
Sektionen können angezeigt, ausgewählt, erstellt, umbenannt, umsortiert und – unter Beachtung der enthaltenen Einträge – gelöscht werden. Die Reihenfolge bleibt erhalten.

### 6.2 Inhalte pflegen

**FR-04 – Vokabeleditor (MUST)**  
Nutzende können vorhandene Vokabeln direkt in der App ansehen, korrigieren, ergänzen und löschen. Vokabeln können einer Sektion zugeordnet und innerhalb einer Sektion sortiert werden. Änderungen werden lokal dauerhaft gespeichert.

**FR-05 – Optionale Zusatzinformationen (MUST)**  
Das Datenformat darf optionale Angaben wie gültige Antwortvarianten, Grammatikhinweise, Genus, Pluralformen, Stammformen, Beispiele, Notizen, Quelle und Prüfstatus enthalten. Fehlende optionale Angaben verhindern den Import nicht.

**FR-06 – Schutz vor versehentlichem Datenverlust (MUST)**  
Löschungen und ersetzende Änderungen müssen vor der Übernahme verständlich angekündigt werden. Bei einem fehlerhaften Import darf der bestehende Datenbestand nicht teilweise verändert zurückbleiben.

### 6.3 Lernen

**FR-07 – Auswahl des Lernstoffs (MUST)**  
Lernende können ein Vokabelset, einzelne Sektionen oder mehrere Sektionen auswählen. Die verfügbaren Vokabelzahlen richten sich nach der Auswahl. Eine Auswahl aller oder keiner Sektion ist möglich. Mehrere Sets mit demselben Sprachpaar lassen sich zusammen lernen (FR-39).

**FR-08 – Konfiguration einer Sitzung (MUST)**  
Die Abfragerichtung lässt sich auf die beiden Sprachrichtungen oder gemischte Richtungen stellen. Die Anzahl der Vokabeln und der Anteil verschiedener Abfrageformen lassen sich festlegen. Der konkrete Standardwert für den Multiple-Choice-Anteil bleibt konfigurierbar. Wer ein Set schon gelernt hat, startet eine neue Sitzung mit der zuletzt genutzten Einrichtung in einem Schritt, ohne sie erneut durchgehen zu müssen. Sobald es einen Wiederholungsplan gibt (FR-37), ist der empfohlene Einstieg eine Sitzung, deren Auswahl und Abfrageformen die App aus dem Lernstand bestimmt; die freie Einrichtung bleibt als zweiter Weg.

**FR-09 – Abfrageformen und Bedienung (MUST)**  
Die bestehende Kombination aus Karteikarten und Multiple Choice bleibt erhalten. Karteikarten können aufgedeckt und als „gewusst“ oder „nochmal“ bewertet werden.

Für die Bedienwege gilt:

- Jede Aktion ist über einen sichtbaren Button erreichbar; Tastatur und Wischgesten sind Ergänzungen.
- Eine Eingabe (Tippen, Wischen, Taste) löst genau eine Aktion aus; Doppelauslösungen, etwa Aufdecken und Bewerten durch dieselbe Geste, sind ausgeschlossen.
- Eine Bewertung per Wischgeste ist erst nach dem Aufdecken möglich. Ob Wischen vor dem Aufdecken die Karte aufdeckt oder ignoriert wird, wird bewusst festgelegt und einheitlich umgesetzt.

Für Multiple Choice gilt: Die falschen Antwortmöglichkeiten stammen aus demselben Set (bei mehreren Sets aus den Sets der Sitzung, FR-39) und von derselben Sprachseite wie die richtige Antwort. Sie dürfen weder mit der richtigen Antwort noch mit einer ihrer akzeptierten Varianten übereinstimmen. Enthält die Auswahl zu wenige geeignete Einträge, wird die Frage als Karteikarte gestellt.

Damit die Abfrage das Erinnern übt und nicht nur das Wiedererkennen, gilt außerdem:

- Bei Multiple Choice erscheinen die Antwortmöglichkeiten erst nach einem kurzen Moment, in dem Lernende sich selbst an die Antwort erinnern können. Wer schneller ist, kann sie früher aufrufen.
- Die falschen Antwortmöglichkeiten sind möglichst plausibel, z. B. von derselben Wortart, aber nie gleichbedeutend mit der richtigen.
- Die Karteikarte lädt dazu ein, die Antwort vor dem Aufdecken laut zu sagen; das macht die Selbstbewertung verbindlicher.
- Für die Richtung in die Lernsprache kommt eine Abfrageform hinzu, bei der Lernende das Wort selbst tippen (FR-46); sie löst das Zusammensetzen aus Buchstaben (FR-41) ab. Lückensätze üben das Wort im Satz (FR-47).

**FR-10 – Fehlerwiederholung in der Sitzung (MUST)**  
Falsch beantwortete Vokabeln können innerhalb derselben Sitzung erneut abgefragt werden. Sie kommen erst nach mehreren anderen Karten wieder und gelten erst als geschafft, wenn sie danach mehr als einmal gewusst wurden; ein zu kurzer Abstand und ein einziges Wiedererkennen täuschen ein Behalten vor, das am nächsten Tag fehlt. Am Sitzungsende werden mindestens die Erstversuchsquote und die beim ersten Versuch falsch beantworteten Vokabeln angezeigt. Fehler können erneut geübt werden.

**FR-11 – Lernstand dauerhaft speichern (MUST)**  
Die App speichert Lernresultate über Sitzungen hinweg als Protokoll **jeder einzelnen Antwort**. Pro Antwort werden mindestens gespeichert: der Eintrag, die Abfragerichtung, die Abfrageform (z. B. Karteikarte, Multiple Choice oder Buchstaben), das Ergebnis, ob es der erste Versuch in der Sitzung war, die Sitzung und der Zeitpunkt; mit M6 auch, wie lange die Antwort gedauert hat. Dieses Protokoll ist die Grundlage für den Lernstand pro Vokabel und das verteilte Wiederholen (FR-36, FR-37) und darf deshalb nicht auf Zusammenfassungen verkürzt werden.

Ein einfacher Überblick über bisherige Lernergebnisse muss möglich sein. Er zeigt mindestens pro Set und Sektion die Zahl der Sitzungen, das Datum der letzten Sitzung und die Erstversuchsquote der letzten Sitzungen. Schon die Bibliothek zeigt pro Set, wann zuletzt gelernt wurde und wie gut, damit Lernende ohne weiteren Schritt sehen, was als Nächstes dran ist. Der Lernstand darf nicht ausschließlich im flüchtigen Arbeitsspeicher existieren.

**FR-12 – Sitzung unterbrechen und fortsetzen (MUST)**  
Eine vorzeitig beendete Sitzung zeigt einen verständlichen Zwischenstand und erlaubt, die Sitzung fortzusetzen. Der aktuelle Sitzungszustand muss bei einem versehentlichen Neuladen nicht zwingend erhalten bleiben; abgeschlossene Lernergebnisse müssen aber dauerhaft gespeichert sein.

**FR-36 – Lernstand pro Vokabel (MUST)**  
Die App kennt für jede Vokabel und jede Abfragerichtung getrennt, wie sicher sie sitzt: Wer „bank → Bank“ erkennt, kann deshalb noch nicht „Bank → bank“. Der Lernstand folgt dem Bild eines Karteikastens mit wenigen, benannten Phasen von „neu“ bis „sicher“: Wer eine Vokabel an einem Tag weiß, rückt eine Phase vor, wer sie nicht weiß, fängt vorn wieder an. Er wird aus dem Antwortprotokoll (FR-11) berechnet, nicht getrennt gespeichert, und gilt deshalb auch rückwirkend für alles, was schon gelernt wurde. Wiedererkennen aus Auswahlmöglichkeiten bringt eine Vokabel nicht bis „sicher“. Das Verstehen (von der Lernsprache in die eigene Sprache) braucht weniger Phasen als die Gegenrichtung: Wer ein Wort nach einer Woche Pause noch versteht, muss es in dieser Richtung nur noch selten wiederholen, denn das Üben in die Lernsprache festigt das Verstehen mit. Wie eine inhaltliche Änderung an einer Vokabel ihren Lernstand beeinflusst, wird festgelegt (R-04). Die Set-Ansicht zeigt je Richtung, wie viele Vokabeln neu, im Aufbau und sicher sind; die Bibliothek zeigt es knapp für beide Richtungen zusammen.

**FR-37 – Wiederholen nach Plan (MUST)**  
Aus dem Lernstand ergibt sich, wann eine Vokabel wieder dran ist; die Abstände wachsen mit jeder Phase von einem Tag auf zwei Monate; in der letzten Phase kommt eine Vokabel alle zwei Monate wieder, damit das Wiederholen über ein Schuljahr nicht immer mehr wird. Bibliothek und Set-Ansicht zeigen, wie viele Vokabeln heute fällig sind. Der empfohlene Einstieg („Wiederholen“) stellt die fälligen Vokabeln zusammen, ergänzt um wenige neue, und bestimmt die Abfrageform nach dem Lernstand, schneller als die Abstände wachsen: neue Vokabeln als Multiple Choice und in derselben Sitzung noch einmal ohne Auswahl, danach als Karteikarte und in Richtung Lernsprache bald zum Schreiben (FR-46), damit vor einem Vokabeltest schon geschrieben wurde. Ohne Fälliges bietet er neue Vokabeln an oder sagt, wann wieder etwas dran ist. Der Plan blockiert nichts: Wer frei lernen will, nutzt die Einrichtung wie bisher, und auch diese Antworten zählen für den Lernstand. Benachrichtigungen außerhalb der App gibt es nicht; was fällig ist, sieht man beim Öffnen.

**FR-38 – Vorbereitung auf einen Test (LATER, zurückgestellt)**  
Zurückgestellt am 22. November 2026, weil sie weniger wichtig ist als die übrigen Teile von M6; sie steht im Ideenspeicher (Kap. 11) und wird von dort wieder aufgenommen. Die Beschreibung bleibt als Entwurf stehen.  
Lernende können für ein Set (mit FR-39 auch für mehrere) den Termin eines Tests eintragen. Bis dahin verteilt der Plan das Wiederholen auf wenige Lerntage vor dem Termin, mit Schwerpunkt auf der Richtung in die Lernsprache, wie sie Vokabeltests meist abfragen. Der Termin lässt sich ändern und entfernen; nach dem Termin gilt wieder der normale Plan.

**FR-39 – Lernen über mehrere Sets (SHOULD)**  
Mehrere Sets mit demselben Sprachpaar, etwa mehrere Lektionen vor einer Klassenarbeit, lassen sich zu einer Sitzung zusammenfassen – in der freien Einrichtung und beim Wiederholen, mit FR-38 auch bei der Vorbereitung auf einen Test. Lernstand und Überblick bleiben pro Set richtig; das Löschen eines Sets lässt die Lerndaten der anderen unberührt.

**FR-40 – Vorlesen der Lernsprache (SHOULD)**  
Vokabeln in der Lernsprache lassen sich vorlesen, in der Lernsitzung und in der Set-Ansicht. Die Stimme richtet sich nach der Lernsprache des Sets und kommt vom Gerät; die App nutzt keinen externen Dienst. Gibt es auf dem Gerät keine passende Stimme, bietet die App das Vorlesen nicht an, statt es scheitern zu lassen. Ob in der Sitzung automatisch vorgelesen wird, lässt sich einstellen.

**FR-41 – Schreiben ohne Tastatur (entfallen)**  
Seit Version 2.18 abgelöst durch das Tippen (FR-46): Zwei Formen zum Schreiben wären für Lernende zu viele, und ein Versuch auf den Geräten hat gezeigt, dass das Tippen mit der Bildschirmtastatur trägt. Bis dahin setzten Lernende das Wort in Richtung Lernsprache aus angebotenen Buchstaben zusammen; diese Antworten bleiben im Protokoll gültig.

**FR-46 – Schreiben mit Tastatur (SHOULD)**  
In Richtung Lernsprache tippen Lernende das Wort selbst. Die Bildschirmtastatur bleibt so schlicht wie möglich: Autokorrektur, automatische Großschreibung und Wortvorschläge sind abgeschaltet, soweit das Gerät es erlaubt, denn sie würden die Schreibweise vorwegnehmen, die geübt werden soll. Für die Sonderzeichen der Lernsprache, etwa á, é, ñ und ü im Spanischen, gibt es eigene Tasten unter dem Eingabefeld; welche, ergibt sich aus den Wörtern des Sets, nicht aus einer festen Liste je Sprache. Die Prüfung ist tolerant, wo es für das Lernen nicht darauf ankommt (Groß- und Kleinschreibung, Leerzeichen, Satzzeichen wie ¿ ¡ ! ?), und streng bei Buchstaben und Akzenten; akzeptierte Varianten zählen als richtig. Getippt werden nur Antworten, die sich dafür eignen: kurze Wörter und Wendungen ohne Schreibweisen-Notation wie Schrägstriche, Klammern oder Platzhalter („beau/belle“, „to do sth“); alle anderen bleiben Karteikarte. Bei einem Beinahe-Treffer sagt die App, woran es liegt (z. B. Akzent fehlt, Artikel fehlt), und lässt einen zweiten Versuch zu; vor der Lösung kann ein Hinweis helfen (z. B. Anfangsbuchstabe und Länge). Wer erst mit Hilfe oder im zweiten Versuch richtig liegt, bekommt eine freundliche Bestätigung, in der Sitzung kommt die Karte wie bei „Nochmal“ wieder, im Lernstand bleibt sie in ihrer Phase, statt aufzusteigen oder an den Anfang zurückzufallen. Punkte oder Noten gibt es nicht. Im Plan wird in Richtung Lernsprache früh getippt, ab dem zweiten Wiedersehen einer Vokabel, und wer schon getippt hat, tippt nach einem Fehler weiter; in „Selbst auswählen“ lässt sich das Tippen zuschalten. Wer nicht gern auf dem Handy tippt, schaltet das Tippen im Plan in den Einstellungen aus oder deckt eine einzelne Karte mit „Lieber aufdecken“ als Karteikarte auf; wer das in einer Sitzung dreimal tut, bekommt einmal das freundliche Angebot, ohne Tippen weiterzulernen. Zeigt eine Tastatur trotz allem Wortvorschläge (z. B. die Samsung-Tastatur), weist die App nicht darauf hin.

**FR-47 – Lückensätze (SHOULD)**  
Lernende ergänzen ein Wort in einem Beispielsatz des Eintrags, auch in einer gebeugten Form („Sí, ___ mucha hambre.“ → „tengo“); dazu steht die Bedeutung. Eingegeben wird wie in FR-46. Dafür markiert ein Set in seinen Beispielsätzen das Wort, das die Lücke bildet. Abweichend von „nichts ergänzen“ (FR-20) bitten die Vorlagen für den KI-Chat darum, zu jedem Eintrag ohne Beispielsatz einen einfachen Satz passend zur Lernstufe zu ergänzen; ergänzte Sätze sind gekennzeichnet und in der App als ergänzt erkennbar, gedruckte bleiben unverändert. Vorhandene Sets lassen sich über die Korrekturvorlage nachrüsten. Lückensätze kommen im Plan in Richtung Lernsprache, sobald eine Vokabel gut sitzt (ab dem vierten Fach), statt das Wort allein zu tippen; in „Selbst auswählen“ und „Zusammen lernen“ schaltet „Lückensätze“ sie zu. Wer nicht tippt („Im Lernplan tippen“ aus, „Lieber aufdecken“), deckt den Lückensatz wie eine Karteikarte auf.

**FR-42 – Lernplan erklären (SHOULD)**  
Die Begriffe des Lernplans („fällig“, „im Aufbau“, „sicher“, „Selbst auswählen“) sind für Lernende verständlich, ohne dass sie ein Handbuch lesen. Kurze Sätze am Ort nennen die Regel, wo die Frage entsteht: in der Lernstand-Karte der Set-Ansicht (wann eine Vokabel „sicher“ ist), in der Einrichtung (was für den Lernstand zählt) und im Ergebnis einer Sitzung. Eine eigene, kurze Hilfeseite erklärt das Prinzip im Zusammenhang: Karteikasten, wachsende Abstände, die drei Stufen und der Unterschied zwischen dem Plan und der eigenen Auswahl; sie ist aus der Set-Ansicht erreichbar.

### 6.4 Import, Aktualisierung und Export

**FR-13 – Ein zentraler Importablauf (MUST)**  
Die App bietet einen einzigen, leicht auffindbaren Einstieg zum Importieren. Dort können Inhalte entweder als Datei ausgewählt oder als Text eingefügt werden, etwa direkt aus der Antwort eines LLMs. Beim Einfügen werden übliche Begleitformatierungen wie Markdown-Codeblöcke um das JSON herum toleriert. Neue Sets ohne interne IDs müssen ohne manuelle ID-Erstellung importierbar sein. Die App prüft die Datei, vergibt bei Bedarf IDs und führt verständlich durch die Übernahme.

**FR-14 – Erkennen bestehender Sets (MUST)**  
Enthält eine Importdatei IDs, die zu einem lokal gespeicherten Set gehören, soll die App dieses Set erkennen und eine einfache Vorschau der Änderungen zeigen. Nutzende müssen nicht in mehreren voneinander unabhängigen Importwerkzeugen arbeiten.

**FR-15 – Kontextbezogene Übernahme (MUST)**  
Bei einem neuen Set wird der Import als neues Set angeboten. Bei einem bekannten Set werden nur die zur sicheren Übernahme nötigen Optionen eingeblendet: Änderungen übernehmen, ohne nicht enthaltene Einträge automatisch zu löschen, oder den im Export bezeichneten Bereich durch den Importinhalt ersetzen. Ein Import einzelner Sektionen darf andere Sektionen nicht verändern.

**FR-16 – Vorschau und Validierung (MUST)**  
Vor der Übernahme zeigt die App in einfacher Form an, welches Set beziehungsweise welcher Bereich betroffen ist und wie viele Einträge neu, geändert, unverändert oder entfernt werden. Ungültige Dateien erhalten verständliche Fehlermeldungen. Das Importieren muss vor der Änderung des lokalen Bestands validiert werden.

**FR-17 – Stabiler Korrekturworkflow (MUST)**  
Ein aus der App exportiertes Set oder eine Auswahl an Sektionen muss extern korrigiert und erneut importiert werden können. Stabile IDs und der exportierte Umfang müssen erhalten beziehungsweise erkannt werden, damit bestehende Einträge aktualisiert und nicht betroffene Bereiche geschützt werden. Wenn notwendige Identifikatoren fehlen oder widersprüchlich sind, muss die App dies erklären und darf keine stillschweigende, unsichere Zuordnung vornehmen.

**FR-29 – Lokale Änderungen seit dem Export (MUST)**  
Wurden Einträge oder Sektionen eines Sets nach dem Export, aus dem die Importdatei stammt, in der App geändert, darf ein erneuter Import diese Änderungen nicht stillschweigend überschreiben. Die Vorschau weist betroffene Einträge gesondert aus und zeigt bei Bedarf beide Fassungen. Nutzende entscheiden, ob die importierte Fassung übernommen oder die lokale Fassung behalten wird; mindestens eine gemeinsame Entscheidung für alle betroffenen Einträge muss möglich sein.

**FR-30 – Doppelte Importe erkennen (MUST)**  
Wird ein Set ohne IDs importiert, das einem vorhandenen Set offensichtlich entspricht (z. B. gleicher Titel, gleiche Sprachen und weitgehend gleiche Einträge), weist die App vor der Übernahme darauf hin und bietet an, den Import abzubrechen oder dennoch als weiteres Set anzulegen.

**FR-18 – Export von Lerninhalten (MUST)**  
Nutzende können ein komplettes Vokabelset oder ausgewählte Sektionen als JSON exportieren. Dieser Export enthält keine persönliche Lernhistorie oder App-Einstellungen. Die Reihenfolge, Metadaten, IDs und der exportierte Umfang bleiben soweit vorhanden erhalten.

**FR-19 – Vollständiges Backup und Wiederherstellung (MUST)**  
Nutzende können alle lokal gespeicherten Daten einschließlich Sets, Sektionen, IDs, Lernfortschritt, Lernhistorie und Einstellungen in einem Backup exportieren und auf einem anderen Gerät wiederherstellen. Die Wiederherstellung ersetzt immer den gesamten lokalen Bestand; ein Zusammenführen ist nicht vorgesehen. Sie zeigt vorab den Umfang des Backups und warnt, wenn vorhandene lokale Daten ersetzt werden. Ein Backup ist klar von einem gewöhnlichen Vokabelset-Export unterscheidbar. Die App merkt sich den Zeitpunkt des letzten erfolgreichen Backup-Exports.

**FR-20 – Dokumentiertes JSON-Format (MUST)**  
Es gibt eine separate, verständliche Spezifikation des Vokabelset-Formats mit Versionsregel, Pflicht- und optionalen Feldern, Beispielen, Regeln für stabile IDs, Sektionen und Antwortvarianten sowie Hinweisen für die Erstellung mit KI. Mindestens ein Minimalbeispiel für ein neu erstelltes Set und ein Beispiel für einen exportierten, später zu korrigierenden Datensatz sind erforderlich.

Die Spezifikation wird mit der App ausgeliefert und steht für sich: Sie verweist nicht auf interne Projektdokumente. Statt Anweisungen oder Prompts beschreibt sie Zweck und Ablauf (Foto und Spezifikation in einen KI-Chat, Antwort in die App einfügen) und die Bedeutung der Felder in der App, sodass ein LLM allein daraus erkennt, was zu tun ist. Sie erklärt den Zuschnitt von Sets und Sektionen (Kapitel 4) und welche Angaben einer Vokabelliste in welches Feld gehören.

Zusätzlich gilt:

- Die App enthält eine **kopierbare Prompt-Vorlage** (nur in der App, nicht in der Spezifikation), mit der ein LLM aus einem Foto, einer Buchseite oder einer Wortliste ein importierbares Set erzeugt, sowie eine Vorlage für die Korrektur eines exportierten Sets unter Erhalt der IDs.
- Die Beispiele in der Spezifikation verwenden ausschließlich Inhalte, die die Anforderungen aus FR-32 erfüllen.
- Ein Set gibt die Vorlage treu wieder; ergänzt werden nur Wortart und Genus, wo sie eindeutig sind, und gekennzeichnete Beispielsätze für Lückensätze (FR-47).

**FR-32 – Rechtlich unbedenkliches Beispielset (MUST)**  
Die App liefert ein Beispielset mit, das im Empty State über „Beispielset ausprobieren“ geladen werden kann und zugleich als realistischer Testdatensatz dient. Dafür gilt:

- **Inhalt:** Englisch–Deutsch auf dem Niveau von etwa Klasse 6, etwa 3 bis 5 Sektionen mit je 10 bis 20 Einträgen. Es enthält bewusst Einträge mit Varianten, mehreren Bedeutungen und optionalen Zusatzangaben, damit es die Möglichkeiten des Formats zeigt.
- **Keine Übernahme aus dem Prototyp:** Die im Prototyp eingebetteten Lehrwerksvokabeln dürfen nicht unverändert verwendet werden – weder in der App noch in Beispiel-, Test- oder Dokumentationsdaten.
- **Herkunft:** Zulässig ist genau einer dieser Wege:
  1. eine nachweislich frei lizenzierte Quelle,
  2. eine eigene Auswahl aus allgemein gebräuchlichem Grundwortschatz, unabhängig von Wortliste, Reihenfolge und Struktur eines bestimmten Lehrwerks,
  3. eine ausreichende Verfremdung der Prototyp-Vokabeln: mindestens eigene Sektionsnamen und ein eigener Zuschnitt der Sektionen, sodass weder Auswahl noch Anordnung des Lehrwerks erkennbar bleiben.

  In allen Fällen sind die Sektionen eigenständig benannt und zugeschnitten (z. B. thematisch: Schule, Freizeit, Essen und Trinken, Reisen).
- **Dokumentation:** Herkunft und Lizenz sind in den Metadaten des Sets und in der Formatspezifikation angegeben (bei Eigenzusammenstellung z. B. als frei verwendbar unter CC0). Bei einer fremden Quelle werden deren Lizenzbedingungen eingehalten, einschließlich einer gegebenenfalls nötigen Namensnennung.

### 6.5 Einstellungen und lokale Datenhaltung

**FR-21 – Präferenzen lokal speichern (MUST)**  
Relevante Präferenzen wie Theme, Standard-Abfragerichtung und weitere vorhandene Einstellungen werden lokal gespeichert und in den vollständigen Backup-Export aufgenommen.

**FR-22 – Lokale Persistenz (MUST)**  
Die App verwendet IndexedDB oder eine für strukturierte lokale Daten nachweislich geeignete Alternative als primären Speicher. Vokabelsets, Lernstand und Einstellungen müssen in derselben Browserinstallation nach einem Neustart verfügbar bleiben, solange die Browserdaten nicht gelöscht wurden. Die App fordert beim Browser dauerhaften Speicher an, damit dieser die Daten nicht von sich aus entfernt.

**FR-23 – Speicherprobleme verständlich behandeln (MUST)**  
Wenn der Browser Daten nicht speichern kann oder eine Wiederherstellung scheitert, zeigt die App eine verständliche Meldung. Sie darf nicht fälschlich so tun, als seien Daten dauerhaft gespeichert worden.

**FR-31 – Speicherschutz und Backup-Erinnerung (MUST)**  
Gewährt der Browser keinen dauerhaften Speicher, erklärt die App kurz und verständlich, dass Daten bei längerer Nichtnutzung verloren gehen können, und empfiehlt den passenden Schutz – auf iOS/iPadOS insbesondere das Hinzufügen zum Home-Bildschirm, mit einer kurzen Anleitung für diesen Schritt. Gibt es Lernstand, den noch kein Backup enthält, und liegt der letzte Backup-Export länger als 14 Tage zurück oder wurde noch nie ein Backup erstellt, erinnert die App unaufdringlich daran und bietet den Backup-Export direkt an. Damit die Erinnerung nicht schon nach dem ersten Ausprobieren erscheint, kommt sie erst, wenn dieser ungesicherte Lernstand an mindestens drei verschiedenen Tagen entstanden ist oder seine erste Antwort mindestens 7 Tage zurückliegt. Sie erscheint als ruhige Zeile unter den Sets, nicht davor. Sets allein lösen keine Erinnerung aus, weil sie sich aus ihrer Quelle neu importieren lassen; ohne neues Lernen seit dem letzten Backup erinnert die App nicht. Die Erinnerung lässt sich für eine Weile zurückstellen, blockiert aber nie das Lernen. Wozu ein Backup dient, wohin man es speichert und wie man es zurückholt, erklärt die App beim Backup selbst.

**FR-35 – Installation anbieten (SHOULD)**  
Wo der Browser es erlaubt (z. B. Chrome auf Android und am Computer), bietet die App selbst an, sie als App zu installieren: in den Einstellungen, beim Hinweis auf nicht geschützte Daten und einmal als ruhige Zeile in der Bibliothek, sobald ein Set vorhanden ist. Diese Zeile lässt sich zurückstellen und erscheint nach der Installation nicht mehr; ein aufdringliches Banner gibt es nicht. Hat die installierte App einen eigenen Speicher, führt das Angebot wie auf iOS durch den Umzug: Backup speichern, installieren, in der App das Backup laden. Wo sie die Daten mit dem Browser teilt, sagt das Angebot, dass die Vokabeln mitkommen. Auf iOS/iPadOS, wo die App die Installation nicht selbst auslösen kann, gilt die Anleitung aus FR-31; sie erscheint schon beim ersten Start, bevor Daten angelegt werden.

**FR-33 – Weiterarbeiten nach App-Updates (MUST)**  
Eine neue App-Version übernimmt den vorhandenen lokalen Bestand automatisch und vollständig – Sets, Sektionen, IDs, Antwortprotokoll, Lernstand und Einstellungen –, ohne dass Nutzende etwas tun müssen. Ist dafür eine Umwandlung der gespeicherten Daten nötig, gilt:

- Schlägt die Umwandlung fehl, bleibt der bisherige Bestand unverändert erhalten. Die App zeigt eine verständliche Meldung und bietet den Backup-Export des bisherigen Bestands an.
- Backups und Set-Exporte älterer App-Versionen lassen sich in neueren Versionen wiederherstellen beziehungsweise importieren (siehe DF-11).
- Eine ältere App-Version, die etwa noch in einem anderen Tab oder aus dem Offline-Zwischenspeicher läuft, darf einen bereits umgewandelten Bestand weder beschädigen noch teilweise überschreiben. Sie weist stattdessen darauf hin, dass die App neu geladen werden muss.

### 6.6 Oberfläche und Datenschutz

**FR-24 – Mobilfreundliche Oberfläche (MUST)**  
Die App ist für kleine Touchscreens zuerst gestaltet. Häufige Aktionen sind leicht erreichbar, Touch-Flächen ausreichend groß, Inhalte lesbar und Dialoge auch auf kleinen Displays bedienbar. Desktoplayout ist ebenfalls möglich.

**FR-34 – Bedienung wie eine App (MUST)**  
Die App sieht aus und bedient sich wie eine App, nicht wie eine Webseite – auch als installierte App ohne Browserleiste:

- Jede Ansicht außer der Bibliothek hat oben einen sichtbaren Weg zurück; die Navigation hängt nicht an Links am Seitenende.
- Die Hauptaktion einer Ansicht (z. B. Lernen, Speichern, Importieren) ist eindeutig hervorgehoben und liegt auf dem Smartphone unten in Daumenreichweite. Pro Ansicht gibt es höchstens eine solche Hauptaktion.
- In der Bibliothek ist Lernen die hervorgehobene Aktion; Hinzufügen, Archiv und Einstellungen sind erkennbar und erreichbar, aber zurückhaltender. Backup und Hilfeseiten erreicht man über die Einstellungen.
- Nebenfunktionen eines Sets (Bearbeiten, Exportieren, Löschen) sind gesammelt erreichbar; folgenreiche Aktionen wie Löschen sind als solche erkennbar.
- In der Lernsitzung liegen die Bedienelemente zum Bewerten unten, der Fortschritt ist auf einen Blick sichtbar.
- Die Gestaltung hat eine eigene, freundliche Identität für Lernende ab etwa 10 Jahren, ohne von den Inhalten abzulenken (3.7).
- Auf Tablets nutzt die App den Platz, statt eine schmale Smartphone-Spalte zu zeigen.

**FR-25 – Heller und dunkler Modus (SHOULD)**  
Heller und dunkler Modus werden unterstützt; eine Systemeinstellung kann berücksichtigt werden. Eine manuelle Einstellung hat Vorrang, wenn sie angeboten wird.

**FR-26 – Keine Datenübertragung (MUST)**  
Kernfunktionen benötigen keinen Backend-Dienst. Vokabeldaten, Lernhistorie und Einstellungen werden nicht automatisch an externe Dienste übertragen. Es dürfen keine externen Bibliotheken oder CDNs erforderlich sein, um die Kernfunktionen zu nutzen.

**FR-27 – Verständliche Oberfläche (MUST)**  
Die Benutzeroberfläche verwendet klare, für Lernende ab etwa 10 Jahren verständliche deutsche Texte, eindeutige Beschriftungen und verständliche Rückmeldungen. Häufige Aufgaben und ihre Folgen sollen möglichst aus der Oberfläche selbst hervorgehen. Interne technische Konzepte wie Datenbank- oder ID-Verwaltung werden von der normalen Bedienoberfläche ferngehalten.

**FR-28 – Kontextbezogene Hilfe und Erststart-Onboarding (MUST)**  
Wenn eine Aktion nicht ausreichend selbsterklärend ist oder eine folgenreiche Entscheidung erfordert, zeigt die App eine kurze Erklärung direkt am betreffenden Bereich oder Schritt. Hilfetexte sind konkret, handlungsorientiert und auf das notwendige Maß begrenzt; sie kompensieren keine grundsätzlich unklare Navigation oder Beschriftung. Bei leerer Vokabelbibliothek zeigt die App einen Empty State, der den Zweck der App knapp erklärt, positiv sagt, dass die Vokabeln nur auf diesem Gerät liegen (kein Konto, keine Cloud), den nächsten Schritt sichtbar macht und eine primäre Aktion zum Import des ersten Vokabelsets anbietet. Sekundär werden „Beispielset ausprobieren“ und „Leeres Set anlegen“ angeboten. Der Weg zum ersten Set führt in Schritten durch das Hinzufügen, mit der kopierbaren Prompt-Vorlage für LLMs (FR-20) und einem Formatbeispiel. Das Onboarding blockiert die Nutzung nicht und erscheint nicht als aufdringliche, obligatorische Tour. Der Empty State wird immer dann verwendet, wenn keine Sets vorhanden sind.

---

## 7. Anforderungen an Datenformat und Datenintegrität

Diese Anforderungen legen fest, **was** das Format gewährleisten muss. Die konkrete technische Umsetzung und das genaue Schema werden im zugehörigen TDD beziehungsweise in der Formatspezifikation ausgearbeitet.

- **DF-01 – Versionierung:** Jede Datei muss als zu einer unterstützten Formatversion gehörig erkennbar sein.
- **DF-02 – LLM-Tauglichkeit:** Feldnamen, Typen und Beispiele sind konsistent und ohne implizites Vorwissen verständlich.
- **DF-03 – Einfache Erstellung:** IDs sind für neu erstellte externe Sets optional. Sprachangaben und grundlegende Vokabelinhalte sind erforderlich; Herkunft, Quelle und Bearbeitungsstatus bleiben optional.
- **DF-04 – Stabile Identität:** Bei App-Exporten enthalten Set, Sektionen und Einträge stabile IDs. Externe Korrekturen sollen diese IDs unverändert beibehalten.
- **DF-05 – Antwortvarianten und Bedeutungen:** Pro Sprachseite kann es eine angezeigte Hauptform und mehrere ausdrücklich akzeptierte Varianten geben. Zusätzlich kann ein Eintrag mehrere unterscheidbare Bedeutungen haben (siehe 4.5). Diese Struktur bereitet spätere Eingabemodi vor.
- **DF-06 – Sprachunabhängigkeit:** Sprachkennungen dürfen nicht auf Englisch und Deutsch beschränkt sein.
- **DF-07 – Teil-Export:** Ein Export muss erkennen lassen, welche Sektionen enthalten sind, damit beim Reimport nur der beabsichtigte Bereich bearbeitet wird.
- **DF-08 – Sichere Verarbeitung:** Importierte Daten werden als Daten behandelt, nicht als ausführbarer Code oder HTML.
- **DF-09 – Atomare Übernahme:** Wenn Validierung oder Speicherung fehlschlägt, bleibt der vorherige Datenbestand unverändert.
- **DF-10 – Fortschritt schützen:** Inhaltliche Änderungen sollen Lernfortschritt zuordnen können, solange stabile IDs erhalten bleiben. Wird ein Eintrag gelöscht oder seine Identität unklar, muss die App diese Situation nachvollziehbar behandeln.
- **DF-11 – Abwärtskompatibilität:** Jede App-Version liest Set-Exporte und Backups aller früher veröffentlichten Formatversionen. Dateien einer neueren, noch unbekannten Formatversion werden nicht teilweise übernommen, sondern mit einem verständlichen Hinweis abgelehnt (z. B. „Diese Datei stammt aus einer neueren App-Version. Bitte lade die App neu.“).

---

## 8. Nicht-funktionale Anforderungen

### 8.1 Bereitstellung und Offline-Verhalten

- **NFR-01:** Die Anwendung wird über statisches Hosting (z. B. GitHub Pages) per HTTPS ausgeliefert. Das ist der einzige unterstützte Startmodus; das direkte Öffnen einer lokal gespeicherten Datei (`file://`) wird nicht unterstützt.
- **NFR-02:** Die Anwendung besteht im Kern aus einer HTML-Datei mit eingebettetem CSS und JavaScript. Zusätzliche Dateien sind nur für Installation und Offline-Betrieb vorgesehen (z. B. Web-App-Manifest, Service Worker, App-Icon).
- **NFR-03:** Die App ist als Web-App zum Home-Bildschirm hinzufügbar und startet nach dem ersten Laden auch ohne Netzwerkverbindung vollständig.
- **NFR-04:** Kein eigener Server, keine Anmeldung, kein Backend und keine externen Runtime-Abhängigkeiten.
- **NFR-05:** Aktualisierungen der App dürfen gespeicherte Daten nicht gefährden; vorhandene Daten bleiben nach einem Update nutzbar (FR-33). Eine neue App-Version wird erst aktiv, wenn keine Lernsitzung oder Bearbeitung läuft.

### 8.2 Zielgeräte

- **NFR-06:** Vorrang: Smartphones und Tablets, mit besonderem Augenmerk auf iOS/Safari und Android/Chrome – jeweils sowohl im Browser als auch als zum Home-Bildschirm hinzugefügte Web-App.
- **NFR-07:** Zusätzlich: gängige Desktopbrowser.
- **NFR-08:** Der genaue Umfang unterstützter Browserversionen wird in der technischen Spezifikation und Tests festgelegt.

### 8.3 Bedienbarkeit und Barrierearmut

- **NFR-09:** Bedienung per Touch und Tastatur.
- **NFR-10:** Wischgesten sind optional und durch sichtbare Buttons ergänzbar.
- **NFR-11:** Ausreichender Kontrast, verständliche Statusanzeigen und semantisch sinnvolle Steuerelemente.
- **NFR-12:** Keine Funktion darf ausschließlich durch Farbe oder eine Geste erkennbar beziehungsweise bedienbar sein.
- **NFR-13:** Hilfetexte sind knapp, kontextbezogen und bei Bedarf erreichbar. Sie dürfen wichtige Steuerelemente nicht verdecken oder unnötige Schritte erzwingen. Die Oberfläche selbst bleibt die primäre Orientierungshilfe.

### 8.4 Zuverlässigkeit

- **NFR-14:** Import und Wiederherstellung validieren Daten vor der Übernahme.
- **NFR-15:** Schreibvorgänge dürfen den lokalen Bestand bei Fehlern nicht teilweise überschreiben.
- **NFR-16:** Die App unterscheidet erfolgreich gespeicherte Daten von noch nicht gesicherten Änderungen.
- **NFR-17:** Import- und Backupfehler werden verständlich erklärt und lassen den bestehenden Datenbestand unangetastet.

### 8.5 Erweiterbarkeit und Wartbarkeit

- **NFR-18:** Datenformat, gespeicherte Inhalte und UI-Logik werden konzeptionell sauber getrennt.
- **NFR-19:** Format- und Datenbankänderungen sind versioniert. Jede Änderung am gespeicherten Datenmodell wird mit einer Migration ausgeliefert, die den vorhandenen Bestand überführt (FR-33).
- **NFR-20:** Neue Sprachen, optionale grammatische Informationen und weitere Lernmodi erfordern keine grundlegende Neustrukturierung der Daten.

---

## 9. Erfolgskriterien und überprüfbare Akzeptanzkriterien

Die nächste Version gilt als fachlich erfolgreich, wenn mindestens die folgenden Prüfungen bestanden werden. In Klammern steht, welche Anforderungen ein Kriterium vorrangig prüft.

- **AK-01 – Neues Set** (FR-13, FR-16, DF-03): Ein gültiges Set ohne interne IDs kann über den zentralen Importablauf sowohl als Datei als auch als eingefügter Text (auch innerhalb eines Markdown-Codeblocks) als neues Set übernommen werden. Die App vergibt benötigte IDs automatisch.
- **AK-02 – Mehrere Sets** (FR-01, FR-02, DF-06): Sets für mindestens zwei verschiedene Lernsprachen und mehrere Lernstufen können parallel gespeichert, geöffnet und geübt werden.
- **AK-03 – Bearbeitung** (FR-04, FR-22): Eine Vokabel kann geändert, ergänzt und gelöscht werden; nach einem Neustart bleiben gültige Änderungen vorhanden.
- **AK-04 – Round-trip-Korrektur** (FR-14, FR-17, DF-04, DF-10): Ein Set wird exportiert, extern inhaltlich korrigiert und erneut importiert. Einträge mit erhaltenen IDs werden erkannt und aktualisiert; der Lernfortschritt bleibt ihnen zugeordnet.
- **AK-05 – Teilbereich** (FR-15, FR-18, DF-07): Werden einzelne Sektionen exportiert und zurückimportiert, bleiben nicht exportierte Sektionen unverändert.
- **AK-06 – Vorschau** (FR-06, FR-16): Vor einer Aktualisierung oder Ersetzung ist erkennbar, welche Bereiche und wie viele Einträge betroffen sind. Abweichungen und Löschungen werden nicht stillschweigend durchgeführt.
- **AK-07 – Importfehler** (FR-06, FR-16, DF-09, NFR-14, NFR-15, NFR-17): Eine ungültige Datei verändert den bestehenden Datenbestand nicht teilweise.
- **AK-08 – Lernsitzung** (FR-07, FR-08, FR-09, FR-10, FR-12): Die vorhandenen Abfrageformen, Fehlerwiederholung und Erstversuchsauswertung funktionieren mit frei ausgewählten Sets und Sektionen.
- **AK-09 – Persistenz** (FR-11, FR-21, FR-22): Nach Schließen und erneutem Öffnen sind Vokabelsets, abgeschlossene Lernergebnisse und Einstellungen vorhanden, sofern Browserdaten nicht gelöscht wurden.
- **AK-10 – Backup** (FR-19): Ein vollständiges Backup kann auf einer frischen App-Installation wiederhergestellt werden und enthält Sets, IDs, Lernhistorie, Lernstände und Einstellungen.
- **AK-11 – Keine Übertragung** (FR-26, NFR-04): Die Kernfunktionen sind ohne Backend nutzbar; Vokabeldaten werden nicht an externe Dienste übertragen.
- **AK-12 – Mobile Nutzung** (FR-24, NFR-06): Die zentralen Wege – Set auswählen, Sitzung starten, Karte bewerten, Ergebnis ansehen, Vokabel bearbeiten, importieren und exportieren – funktionieren auf einem Smartphone ohne horizontales Scrollen der Hauptoberfläche.
- **AK-13 – Dokumentation** (FR-20, DF-02): Eine Person oder ein LLM kann allein anhand der Formatspezifikation und des Lernmaterials ein neues gültiges Set erstellen, mit einem Zuschnitt von Set und Sektionen nach Kapitel 4, und versteht, wie IDs bei einer externen Korrektur zu erhalten sind.
- **AK-14 – Erststart** (FR-28, FR-32): Bei einer leeren Bibliothek erklärt der Empty State knapp, wie die App funktioniert, und bietet einen gut erkennbaren Weg zum Import des ersten Sets, der Prompt-Vorlage und Formatbeispiel gleich mitbringt, sowie die Möglichkeit, ein Beispielset auszuprobieren. Neue Nutzende müssen weder die interne Datenstruktur noch die Bedeutung von IDs kennen.
- **AK-15 – Kontextbezogene Hilfe** (FR-27, FR-28): Bei Import, Aktualisierung, Ersetzung und Backup-Wiederherstellung sind die jeweils wichtigen Folgen vor der Bestätigung verständlich erklärt. Hinweise stehen am passenden Schritt und verlangen keine Suche in einer separaten Anleitung.
- **AK-16 – Nicht aufdringliche Führung** (FR-28, NFR-13): Die Kernwege bleiben ohne obligatorische Einführungstour nutzbar. Hilfetexte behindern die Bedienung auf einem kleinen Bildschirm nicht und ersetzen keine notwendigen Verbesserungen an Navigation, Beschriftungen oder Rückmeldungen.
- **AK-17 – Antwortprotokoll** (FR-11, FR-19): Nach einer Sitzung ist für jede beantwortete Frage ein Protokolleintrag mit Eintrag, Richtung, Abfrageform (welche auch immer gestellt wurde), Ergebnis, Erstversuch-Kennzeichen und Zeitpunkt gespeichert und im Backup enthalten. Der Lernüberblick zeigt pro Set und Sektion Sitzungszahl, letzte Sitzung und Erstversuchsquote.
- **AK-18 – Lokale Änderungen** (FR-29): Ein Set wird exportiert, danach wird ein Eintrag in der App geändert und derselbe Eintrag in der Exportdatei extern geändert. Beim Reimport weist die Vorschau den Konflikt aus; ohne Entscheidung der Nutzenden wird die lokale Änderung nicht überschrieben.
- **AK-19 – Doppelter Import** (FR-30): Wird dieselbe Datei ohne IDs zweimal importiert, weist die App beim zweiten Mal auf das vorhandene, entsprechende Set hin.
- **AK-20 – Speicherschutz** (FR-22, FR-31): Gewährt der Browser keinen dauerhaften Speicher, erscheint ein verständlicher Hinweis mit Handlungsempfehlung. Liegt kein oder nur ein über 14 Tage altes Backup vor und gibt es seither neuen Lernstand von mindestens drei verschiedenen Tagen oder einer mindestens 7 Tage alten ersten Antwort, erinnert die App daran, ohne das Lernen zu blockieren; nach dem ersten Ausprobieren erinnert sie noch nicht.
- **AK-21 – Installation und Offline-Start** (NFR-03, NFR-06): Die App kann auf iOS und Android zum Home-Bildschirm hinzugefügt werden und startet nach dem ersten Laden auch im Flugmodus mit allen Daten.
- **AK-22 – Multiple Choice** (FR-09): In einer Bibliothek mit Sets in mindestens zwei Lernsprachen stammen alle falschen Antwortmöglichkeiten aus dem Set (bzw. den Sets der Sitzung) und von der Sprachseite der jeweiligen Frage; keine falsche Antwort entspricht einer akzeptierten Variante der richtigen.
- **AK-23 – Beispielset** (FR-05, FR-32, DF-05): Das Beispielset lässt sich aus dem Empty State laden und üben; Einträge mit Varianten und mehreren Bedeutungen sind korrekt abgebildet. Herkunft und Lizenz sind dokumentiert, und Sektionsnamen und -zuschnitt stammen nicht aus dem Prototyp oder einem Lehrwerk.
- **AK-24 – App-Update** (FR-33, DF-01, DF-11, NFR-05, NFR-19): Ein Bestand mit Sets, Antwortprotokoll und Einstellungen, der mit Version N angelegt wurde, ist nach dem Update auf Version N+1 vollständig und unverändert nutzbar. Ein mit Version N erstelltes Backup lässt sich in Version N+1 wiederherstellen. Eine absichtlich fehlschlagende Migration lässt den bisherigen Bestand unverändert und bietet den Backup-Export an.
- **AK-25 – Sets und Sektionen verwalten** (FR-02, FR-03, FR-06): Ein leeres Set kann angelegt, Sektionen können erstellt, umbenannt, umsortiert und gelöscht werden; die Reihenfolge bleibt nach Neustart, Export und Reimport erhalten. Das Löschen eines Sets oder einer Sektion mit Einträgen wird vorab mit seinem Umfang angekündigt.
- **AK-26 – Speicherfehler** (FR-23, NFR-16): Kann der Browser nicht speichern (z. B. bei vollem Speicher), zeigt die App eine verständliche Meldung und meldet die betroffene Änderung nicht als gespeichert.
- **AK-27 – Bedienung wie eine App** (FR-24, FR-34): In der installierten App ohne Browserleiste führt aus jeder Ansicht ein sichtbarer Weg oben zurück. Auf einem Smartphone liegen Lernen in der Bibliothek, das Bewerten einer Karte und Speichern bzw. Importieren unten in Daumenreichweite; jede Ansicht hat höchstens eine hervorgehobene Hauptaktion. Die Bibliothek zeigt pro Set, wann zuletzt gelernt wurde, und ein gelerntes Set lässt sich mit der letzten Einrichtung in einem Schritt üben.
- **AK-28 – Installation anbieten** (FR-31, FR-35): In Chrome auf Android lässt sich die App aus den Einstellungen und einmal aus der Bibliothek heraus installieren; danach sind dieselben Sets und derselbe Lernstand in der installierten App vorhanden. Auf iOS erscheint die Anleitung zum Home-Bildschirm schon im Empty State.
- **AK-29 – Abrufüben in der Sitzung** (FR-09, FR-10): Eine falsch beantwortete Karte kommt nicht unmittelbar nach wenigen Karten wieder und gilt erst nach mehr als einer richtigen Antwort als geschafft. Bei Multiple Choice erscheinen die Antworten erst nach einem kurzen Moment oder auf Tippen; die falschen Antworten haben, wo das Set Wortarten nennt, dieselbe Wortart wie die richtige.
- **AK-30 – Lernstand pro Vokabel** (FR-36): Nach Antworten an mehreren Tagen zeigt die Set-Ansicht für beide Richtungen getrennt, wie viele Vokabeln neu, im Aufbau und sicher sind; mehrere richtige Antworten am selben Tag rücken eine Vokabel nur eine Phase vor, nur durch Multiple Choice wird keine Vokabel „sicher“. Ein Backup mit Antworten aus der Zeit vor M6 ergibt nach dem Wiederherstellen denselben Lernstand.
- **AK-31 – Wiederholen nach Plan** (FR-37): Mit einer festen Uhr gespielt, sind Vokabeln nach den Abständen ihrer Phase fällig; Bibliothek und Set-Ansicht zeigen die Zahl, „Wiederholen“ fragt genau die fälligen und wenige neue ab. Die freie Einrichtung bleibt erreichbar, ihre Antworten verändern den Lernstand.
- **AK-32 – Vorbereitung auf einen Test** (FR-38, zurückgestellt mit FR-38): Mit einem Termin in fünf Tagen schlägt die App bis dahin mehrere Lerntage vor, fragt überwiegend in die Lernsprache ab und kehrt nach dem Termin zum normalen Plan zurück.
- **AK-33 – Mehrere Sets** (FR-39): Zwei Sets mit demselben Sprachpaar lassen sich in einer Sitzung lernen, Sets mit anderem Sprachpaar nicht; danach zeigt jedes Set seinen eigenen, richtigen Lernstand, und das Löschen des einen lässt die Lerndaten des anderen vollständig.
- **AK-34 – Vorlesen** (FR-40): Auf iPhone, iPad und dem Android-Testgerät liest die App englische Vokabeln mit einer englischen Stimme vor, auch offline und als installierte App; ohne passende Stimme erscheint kein Knopf zum Vorlesen.
- **AK-35 – Schreiben ohne Tastatur** (FR-41): entfallen mit FR-41 (Version 2.18).
- **AK-36 – Lernplan erklären** (FR-42): Die Set-Ansicht eines gelernten Sets nennt unter dem Lernstand die Regel hinter „sicher“ und verweist auf die Hilfeseite „Wie lerne ich mit dem Plan?“; sie erklärt Karteikasten, Abstände, „neu“, „im Aufbau“ und „sicher“ sowie „Wiederholen“, „Neue Vokabeln lernen“ und „Selbst auswählen“, ist ohne Verstöße gegen die Barrierefreiheitsprüfung (NFR-09 bis NFR-13) lesbar und braucht kein Netz. Die Einrichtung und das Ergebnis einer Sitzung nennen, dass für den Lernstand jede Vokabel einmal am Tag zählt.
- **AK-37 – Volle Bibliothek ordnen** (FR-43): Mit Sets in zwei Lernsprachen zeigt die Bibliothek einen Filter nach Sprache, der nach dem Neuladen gemerkt ist; bei fünf und mehr Sets einer Sprache stehen die drei zuletzt gelernten oben. Ein archiviertes Set erscheint nur im Archiv, nicht in „Zusammen lernen“ und „Weiterlernen“, und lässt sich mit unverändertem Lernstand zurückholen; das Archiv übersteht ein Backup. Zwei ausgewählte Sets bekommen in einem Schritt dieselbe neue Lernstufe.
- **AK-38 – Hilfe für Kinder und Eltern** (FR-44): „Weitere Angaben“ nennt unter der Lernstufe ein Beispiel und wofür sie dient. Im Eintragsformular erklären kurze Sätze „Variante“ und „Wortformen“, die Einrichtung sagt, was der Regler „Multiple Choice“ bewirkt, und „Zusammen lernen“ sagt in einem Satz, was in der Runde passiert. In den Einstellungen führen unter „Über die App“ zwei Zeilen zu „Wie lerne ich mit dem Plan?“ (mit Abschnitt „Für Eltern“) und zu „Über den Vokabeltrainer“; die Einrichtung verlinkt den Lernplan.
- **AK-39 – Was ist neu?** (FR-45): In den Einstellungen führt unter „Über die App“ die Zeile „Was ist neu?“ zu einer Seite, die den Inhalt von `CHANGELOG.md` je Datum zeigt, das Neueste oben, mit ausgeschriebenem Datum. Sie ist ohne Netz und ohne Verstöße gegen die Barrierefreiheitsprüfung (NFR-09 bis NFR-13) lesbar. Die Einträge nennen keine Projektnummern und keine Links.
- **AK-40 – Schreiben mit Tastatur** (FR-46): In Richtung Lernsprache lässt sich ein Wort tippen; auf iPhone und Android-Smartphone erscheinen dabei keine Autokorrektur und, wo das Gerät es zulässt, keine Wortvorschläge, und Frage, Eingabe und Prüfen bleiben mit offener Tastatur sichtbar. Ein spanisches Set bietet Tasten für á é í ó ú ñ ü, ein englisches keine. „la mesa“, „La Mesa“ und „la  mesa“ zählen als richtig, „la mésa“ nicht; „mesa“ zu „la mesa“ meldet den fehlenden Artikel, „cafe“ zu „el café“ den fehlenden Akzent. Eine Antwort nach Hinweis oder zweitem Versuch lässt die Phase der Karte unverändert und bringt sie in der Sitzung wieder; das Protokoll hält die Abfrageform fest. „beau/belle“ und „to do sth“ werden nicht getippt, sondern als Karteikarte gefragt. Ist „Im Lernplan tippen“ ausgeschaltet, kommen dieselben Karten im Plan als Karteikarte; „Lieber aufdecken“ macht eine einzelne Karte zur Karteikarte, und beim dritten Mal in einer Sitzung bietet die App einmal an, das Tippen im Plan auszuschalten.
- **AK-41 – Lückensätze** (FR-47): Ein Eintrag mit markiertem Beispielsatz lässt sich als Lückensatz abfragen, auch mit gebeugter Form in der Lücke. Ein mit der Vorlage aus einem Foto ohne Beispielsätze erzeugtes Set enthält zu den Einträgen gekennzeichnete, ergänzte Sätze mit markierter Lücke, die die App als ergänzt zeigt; gedruckte Sätze bleiben wörtlich. Sets ohne markierte Lücken lassen sich weiter importieren und lernen.

### 9.1 Produktindikatoren für spätere Evaluation

- **PI-01:** Lernende können ohne Anleitung ein neues Set importieren und eine erste Sitzung starten.
- **PI-02:** Der Wechsel zwischen Set- und Sektionsebene ist verständlich.
- **PI-03:** Die Erstversuchsquote für wiederholt geübte Sektionen entwickelt sich über mehrere Sitzungen nachvollziehbar.
- **PI-04:** Nutzende können den externen Korrekturworkflow durchführen, ohne versehentlich andere Sektionen oder ihren Lernfortschritt zu verlieren.
- **PI-05:** Neue Nutzende finden beim ersten Aufruf aus dem Empty State heraus den Import ihres ersten Vokabelsets; potenzielle Missverständnisse bei Import und Wiederherstellung werden durch kurze kontextbezogene Erklärungen reduziert.
- **PI-06:** Vokabeln, die nach Plan wiederholt werden, sind an späteren Tagen häufiger beim ersten Versuch gewusst als Vokabeln, die nur in einzelnen Sitzungen kurz vor einem Termin gelernt wurden; Lernende nutzen überwiegend den empfohlenen Einstieg.

Diese Indikatoren sind Ziele für eine spätere Evaluation und keine bereits nachgewiesenen Ergebnisse.

---

## 10. Risiken und offene Punkte für das TDD

Alle hier genannten Risiken sind im TDD behandelt und mit Arbeitspaketen umgesetzt; der heutige Umgang und verbliebene offene Fragen stehen in TDD Kap. 18 (offene Punkte O-xx) und bei den Entscheidungen (Kap. 17). Die Liste bleibt als Begründung stehen.

- **R-01 – Datenlöschung durch den Browser:** Browser können lokal gespeicherte Daten entfernen – insbesondere Safari auf iOS/iPadOS bei Websites, die einige Tage nicht genutzt wurden und nicht zum Home-Bildschirm hinzugefügt sind. Verhalten mit und ohne Installation sowie mit und ohne gewährten dauerhaften Speicher muss auf den Zielgeräten praktisch geprüft und dokumentiert werden. Backup-Erinnerung und Installationsempfehlung (FR-31) sind die wichtigsten Gegenmaßnahmen.
- **R-02 – Identität nach externer Bearbeitung:** Entfernte oder geänderte IDs erschweren ein sicheres Update. Das Format muss die Erhaltung von IDs für Korrekturen klar erklären; mehrdeutige Fälle benötigen eine sichere, verständliche Behandlung.
- **R-03 – Replace und Teil-Exporte:** Der Umfang einer Ersetzung muss in der Datei erkennbar sein, damit nicht versehentlich das gesamte Set ersetzt wird.
- **R-04 – Lernfortschritt bei inhaltlichen Änderungen:** Es muss festgelegt werden, wann die Historie erhalten bleibt und wann eine Änderung so wesentlich ist, dass ein bisheriger Beherrschungsstatus zurückgesetzt oder als überprüfungsbedürftig markiert wird. Mit dem Lernstand pro Vokabel (FR-36) in M6 festzulegen.
- **R-05 – Datenmigration:** Für FR-33, DF-11 und NFR-19 ist festzulegen, wie Datenbank- und Formatversionen gezählt, Migrationen ausgeführt und getestet werden und wie eine ältere, parallel laufende App-Version einen neueren Bestand erkennt.
- **R-06 – Importqualität:** Das Format muss ausdrucksstark genug für verschiedene Sprachen sein, dabei aber für manuelle und LLM-gestützte Erstellung einfach bleiben.
- **R-07 – Backup-Wiederherstellung:** Das Produkt muss klar zwischen dem Import von Lerninhalten und dem Ersetzen des vollständigen persönlichen Datenbestands unterscheiden.
- **R-08 – Änderungserkennung seit dem Export:** Für FR-29 muss festgelegt werden, woran die App erkennt, dass ein Eintrag seit einem bestimmten Export lokal geändert wurde, und wie der Bezug einer Importdatei zu diesem Export hergestellt wird.
- **R-09 – Duplikaterkennung:** Für FR-30 sind Kriterien festzulegen, die echte Duplikate zuverlässig erkennen, ohne ähnliche, aber gewollt getrennte Sets (z. B. dieselbe Lektion aus zwei Auflagen eines Lehrwerks) fälschlich zu melden.
- **R-10 – Qualität eingefügter LLM-Antworten:** LLM-Ausgaben enthalten häufig Begleittext, Codeblöcke oder kleine Formatfehler. Es ist festzulegen, was die App tolerant bereinigt und was sie als verständlichen Fehler meldet.
- **R-11 – App-Aktualisierung im Offline-Betrieb:** Der Mechanismus für Offline-Betrieb kann alte App-Versionen zwischenspeichern. Es ist festzulegen, wie neue Versionen zuverlässig, aber ohne Unterbrechung laufender Sitzungen aktiv werden und wie Datenmigrationen dabei ablaufen.

Diese Punkte sind im TDD zu konkretisieren; sie sollen nicht durch unklare Annahmen in der Implementierung entschieden werden.

---

## 11. Ausblick und Ideenspeicher

Neue Lernfunktionen folgen dem Prinzip aus 3.7: Sie sollen nachweisbar beim Behalten, Abrufen und gezielten Wiederholen helfen. Was einen Meilenstein hat, steht in 5.3 und bei den Anforderungen (Kap. 6). Was nur eine Idee ist, sammelt der Ideenspeicher; eine Idee wird erst bei ihrer Wiederaufnahme zu Anforderungen ausgearbeitet und mit dem Nutzer geplant.

### 11.1 Als Nächstes

Die bisher hier gesammelten nächsten Schritte, freie Eingabe und Abfragen im Satzzusammenhang, sind seit Version 2.17 Meilenstein M7 (FR-46, FR-47). Was danach kommt, wird bei Bedarf aus dem Ideenspeicher gewählt.

### 11.2 Ideenspeicher

Jede Idee mit dem Anlass, zu dem sie wieder aufgenommen wird.

- **Vorbereitung auf einen Test (FR-38, AK-32):** Termin pro Set, bis dahin ein verdichteter Plan mit Schwerpunkt auf der Richtung in die Lernsprache. Zurückgestellt am 22. November 2026; der Entwurf steht in FR-38 und TDD 12.9. Vokabeltests fragen nach Einschätzung des Nutzers meist von der eigenen Sprache in die Lernsprache, auch gemischt, mit Wendungen und Lückensätzen; neue Units kommen etwa alle sechs bis acht Wochen. Vor einem festen Termin sind kürzere Abstände besser als der Pflegeplan (TDD Quelle 31). Nach M7 prüfen, ob das frühere Schreiben im Plan (TDD D-80) reicht; sonst wieder aufnehmen, ebenso, wenn Nutzende sich eine gezielte Vorbereitung auf Klassenarbeiten wünschen.
- **Eine Richtung zählt für die andere:** Eine richtige Antwort in die Lernsprache gilt auch für das Verstehen derselben Vokabel, weil das Üben in die Lernsprache das Verstehen mitträgt (TDD Quelle 39). Erwogen am 17. Dezember 2026 und zurückgestellt: Die beiden Richtungen sind im Plan fast nie am selben Tag fällig, und die Regel wäre schwer zu erklären. Wieder aufnehmen, wenn das Verstehen nach dem Sprung ins letzte Fach (TDD D-80) auffällig oft wieder vergessen wird.
- **Set per Link teilen:** Ein Set steckt komprimiert im Teil der Adresse nach `#` (etwa `…/#/import/<daten>`), den der Browser nie an den Server sendet; wer den Link öffnet, bekommt die gewohnte Vorschau zum Hinzufügen. So lässt sich ein Set ohne Datei und ohne Server weitergeben. Wieder aufnehmen, wenn Nutzende Sets untereinander austauschen wollen.
- **Plan aus der eigenen Lernhistorie:** Abstände, die sich nach den eigenen Antworten richten statt nach festen Phasen (TDD 12.7 ist dafür austauschbar angelegt). Wieder aufnehmen, wenn genug Lernhistorie vorliegt, um feste und angepasste Abstände zu vergleichen (PI-06).
- **Fortschritt über längere Zeit:** eine Übersicht, wie sich der Lernstand über Wochen und Monate entwickelt, die motiviert, ohne falsche Genauigkeit vorzutäuschen. Wieder aufnehmen, wenn Lernende oder Eltern danach fragen.
- **Bedeutungen getrennt bewerten:** Hat ein Wort mehrere Bedeutungen (4.5), zählt heute die Karte als Ganzes; später könnte jede Bedeutung ihren eigenen Lernstand haben. Wieder aufnehmen, wenn Karten mit mehreren Bedeutungen sich als hartnäckig erweisen.
- **Spracheingabe:** Antworten sprechen statt tippen. Dafür gilt: nachrangig gegenüber didaktischen Verbesserungen und freier Eingabe; lokale Verarbeitung hat Vorrang, ohne stillen Rückfall auf Cloud-Verarbeitung; je Browser und Sprache zu prüfen, Tastatureingabe bleibt immer verfügbar; eine unsichere Erkennung wird nicht als Fehler gewertet, ohne dass Lernende die erkannte Antwort prüfen oder korrigieren können. Wieder aufnehmen, wenn Geräte verlässlich lokal erkennen.
- **Synchronisierung zwischen Geräten:** nur mit einem geeigneten, datenschutzbewussten Mechanismus ohne eigenes Backend (1.3, 3.3). Bis dahin dient das Backup dem Umzug. Wieder aufnehmen, wenn ein solcher Mechanismus verfügbar ist und Nutzende regelmäßig mehrere Geräte verwenden.

---

## 12. Abgrenzung zum technischen Design

Dieses PRD beschreibt das Produktverhalten und überprüfbare Anforderungen. Die konkrete Architektur, IndexedDB-Struktur, Datenmigration, genaue JSON-Spezifikation, Algorithmen für IDs, Importabgleich, atomare Schreibvorgänge und technische Teststrategie werden im **Technical Design Document (TDD)** beschrieben.

Das TDD muss insbesondere sicherstellen, dass die zentrale Produktanforderung erfüllt bleibt: **Ein neues Set lässt sich einfach hinzufügen; ein bekanntes Set lässt sich ebenso einfach und sicher korrigieren und aktualisieren – ohne den Lernfortschritt oder nicht betroffene Inhalte zu verlieren.**

---

## 13. Änderungshistorie

| Version | Datum | Änderungen | Entstehung |
|---|---|---|---|
| 2.1 | 18. Oktober 2026 | UX-Prinzipien, kontextbezogene Hilfe und Onboarding ergänzt | KI-gestützter Entwurf mit ChatGPT (OpenAI), Modell GPT-6, in iterativer Zusammenarbeit mit dem Nutzer; Grundlage: Nutzeranforderungen, Anforderungsdialog und HTML-Prototyp. Reasoning-Stufe und Modell-Snapshot-ID nicht als überprüfbare Metadaten verfügbar; Knowledge Cutoff Dezember 2025. |
| 2.2 | 19. Oktober 2026 | Review eingearbeitet: Speicherschutz und Backup-Erinnerung (FR-31), statisches Hosting als installierbare Offline-Web-App statt `file://`, Import per eingefügtem Text und Prompt-Vorlage, Protokoll jeder Antwort (FR-11), Warnung bei lokalen Änderungen seit dem Export (FR-29), Duplikaterkennung (FR-30), Meilensteine (5.3), Hierarchie mit Sprache/Lernstufe als Set-Eigenschaften, Unterscheidung von Varianten und Bedeutungen, Regeln für Multiple-Choice-Antworten und Bedienwege (FR-09), Löschen und Leeranlage von Sets, rechtlich unbedenkliches Beispielset ohne unveränderte Prototyp-Vokabeln (FR-32), Zielalter, Wiederherstellung ersetzt immer, freie Eingabe als LATER, Akzeptanzkriterien 17–23, Risiken 8–11 | Review und Überarbeitung mit Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.3 | 19. Oktober 2026 | Eindeutige IDs für Ziele (Z), Datenformat (DF), nicht-funktionale Anforderungen (NFR), Akzeptanzkriterien (AK), Produktindikatoren (PI) und Risiken (R); Akzeptanzkriterien verweisen auf die geprüften Anforderungen; Scope-Überblick verweist auf FR/NFR. Neu: FR-33 (Weiterarbeiten nach App-Updates), DF-11 (Abwärtskompatibilität), NFR-19 verschärft, AK-24 (App-Update), AK-25 (Sets und Sektionen verwalten), AK-26 (Speicherfehler); R-05 konkretisiert | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.4 | 19. Oktober 2026 | Meilenstein M0 (Walking Skeleton) vor M1 ergänzt; Hinweis, dass Umsetzungsstand nur im Umsetzungsplan des TDD geführt wird; provisorisches Deployment vs. endgültige Adresse | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.5 | 29. Oktober 2026 | Zuschnitt: Ein Set entspricht einer größeren Lerneinheit wie einer Lektion, nicht einem ganzen Lehrwerk; Sektionen folgen den größeren Zwischenüberschriften (4, 4.3). Formatspezifikation eigenständig und ausgeliefert, mit Zweck, Ablauf und Bedeutung der Felder statt Anweisungen; Prompt-Vorlage nur in der App (5.1, FR-20, AK-13). R-09 an den Zuschnitt angepasst; Lernen über mehrere Sets als mögliche Ausbaustufe (11) | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.6 | 29. Oktober 2026 | Backup-Erinnerung (FR-31, AK-20): erst bei Lernstand, den noch kein Backup enthält; Sets allein und Zeiten ohne Lernen lösen keine Erinnerung aus | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.7 | 17. November 2026 | Meilenstein M5 nach einer UX/UI-Durchsicht mit klickbarem Entwurf (5.1, 5.3): neu FR-34 (Bedienung wie eine App) und FR-35 (Installation anbieten, auch einmal in der Bibliothek, mit Umzug, wo die installierte App einen eigenen Speicher hat) mit AK-27 und AK-28; Lernstand schon in der Bibliothek (FR-11), Schnellstart mit der letzten Einrichtung (FR-08), Empty State nennt die lokale Datenhaltung positiv (FR-28); Backup-Erinnerung erst ab drei Lerntagen oder einer 7 Tage alten ersten Antwort, als ruhige Zeile unter den Sets, Backup erklärt sich selbst (FR-31, AK-20) | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.8 | 20. November 2026 | Meilenstein M6 „Lernen mit Plan“ nach einer Recherche zur Didaktik des Vokabellernens und einem Brainstorm mit dem Nutzer (5.1, 5.3): Abrufüben in der Sitzung – Fehler später und mehrfach, Multiple Choice erst nach eigenem Erinnern, plausiblere falsche Antworten, lautes Sprechen (FR-09, FR-10, AK-29); neu FR-36 (Lernstand pro Vokabel und Richtung in Phasen eines Karteikastens), FR-37 (Wiederholen nach Plan mit empfohlenem Einstieg, freie Einrichtung bleibt), FR-38 (Vorbereitung auf einen Test), FR-39 (Lernen über mehrere Sets), FR-40 (Vorlesen der Lernsprache), FR-41 (Schreiben ohne Tastatur) mit AK-30 bis AK-35; Antwortdauer im Protokoll (FR-11), empfohlener Einstieg (FR-08), mehrere Sets (FR-07, AK-22), PI-06, R-04 mit FR-36; Ausblick (11) und Abgrenzung (5.2) angepasst | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.9 | 20. November 2026 | Bei der Planung von S-49 präzisiert: Die Set-Ansicht zeigt den Lernstand je Richtung, die Bibliothek knapp für beide zusammen (FR-36) | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.10 | 20. November 2026 | Lernplan erklären: FR-42 und AK-36 (Sätze am Ort und eine kurze Hilfeseite zu Karteikasten, Stufen und „Selbst auswählen“), ausgelöst durch die Beobachtung, dass „fällig“, „im Aufbau“ und „Frei lernen“ unerklärt dastanden | Claude (Anthropic), Modell Claude Sonnet 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.11 | 22. November 2026 | Vorbereitung auf einen Test (FR-38, AK-32) zurückgestellt und in den Ausblick übernommen (5.1, 5.3, 11); FR-39 nennt sie nur noch als spätere Ergänzung. Entscheidung des Nutzers: weniger wichtig als die übrigen Teile von M6 | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.12 | 22. November 2026 | Volle Bibliothek ordnen: FR-43 und AK-37 (Filter nach Sprache, zuletzt gelernte Sets oben, Archiv nach Lernstufe, Auswahl mehrerer Sets für Lernstufe und Archiv, Vorschlag der Lernstufe beim Hinzufügen); Ausblick angepasst (11). Ausgelöst durch die Frage des Nutzers, wie eine Bibliothek mit drei Fremdsprachen in der Oberstufe handhabbar bleibt; Brainstorming und klickbarer Entwurf | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.13 | 26. November 2026 | Hilfe für Kinder und Eltern: FR-44 und AK-38 (Hinweise am Ort, Lernplan mit Elternabschnitt, „Über den Vokabeltrainer“ aus den Einstellungen). Ausgelöst durch die Beobachtung des Nutzers, dass die Lernstufe beim ersten Set und das Lernprinzip für ältere Kinder und Eltern mehr Erklärung brauchen; Brainstorming und klickbarer Entwurf (Version 14) | Claude (Anthropic), Modelle Claude Opus 5.5 und Claude Sonnet 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.14 | 28. November 2026 | FR-43: Nennt eine neue Datei keine Lernstufe, lässt sich in der Vorschau auch eine neue eingeben, nicht nur eine vorhandene wählen. Ausgelöst durch die Rückmeldung des Nutzers, dass eine passende Lernstufe sonst erst über „Bearbeiten“ zu setzen war | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.15 | 16. Dezember 2026 | Was ist neu?: FR-45 und AK-39 (Liste der Änderungen nach Datum in den Einstellungen und als `CHANGELOG.md`, nicht rückwirkend, ohne Versionsnummern). Ausgelöst durch den Wunsch des Nutzers nach einem datumsbasierten Changelog in App und Repository | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.16 | 16. Dezember 2026 | Aufgeräumt mit frischem Blick: Status im Kopf, Kap. 5 ohne Bezug auf eine „nächste Version“, Bedeutung von MUST/SHOULD/LATER; Kap. 11 neu geordnet in „Als Nächstes“ (freie Eingabe, Lückensätze) und **Ideenspeicher** mit Anlass zur Wiederaufnahme (Test-Vorbereitung FR-38, Set per Link, angepasster Plan, Fortschritt über längere Zeit, Bedeutungen getrennt bewerten, Spracheingabe, Synchronisierung); gestrichen: Gruppieren nach Lehrwerk, Vorlesen der Bedeutungsseite, zwei unbestimmte Ausbaustufen; Verweise darauf in 1.3, 4.5, 5.1, 5.2, FR-38; veraltete Stellen an den Stand angepasst: Hilfe mit Formatbeispiel in „Vokabelset hinzufügen“ (3.2, FR-28, AK-14, D-71), Bibliothek ohne Hilfe und Backup (FR-34, D-72), Abfrageform allgemein (FR-11, AK-17), „Wiederholen“ (FR-37, AK-31), Kap. 10 verweist auf TDD Kap. 17 und 18; Akzeptanzkriterien nach Nummer geordnet. Ausgelöst durch den Vergleich mit einem Vokabeltrainer eines Spanischlehrers | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.17 | 16. Dezember 2026 | Meilenstein M7 „Schreiben und Anwenden“ (5.1, 5.3): FR-46 Schreiben mit Tastatur (Sonderzeichen-Tasten aus dem Set, Autokorrektur aus, tolerante Prüfung, Beinahe-Treffer, Hinweis; mit Hilfe richtig zählt wie „Nochmal“, keine Punkte) und FR-47 Lückensätze (markierte Lücke im Beispielsatz, KI-Chats ergänzen fehlende Sätze gekennzeichnet, Einsatzort bei der Planung), AK-40 und AK-41; FR-09 und FR-20 ergänzt, freie Eingabe aus 5.2 und 11.1 übernommen. Ausgelöst durch den Vergleich mit dem Vokabeltrainer eines Spanischlehrers; Entscheidungen des Nutzers vom selben Tag | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.18 | 16. Dezember 2026 | Tippen nach dem Versuch auf den Geräten (TDD D-79): FR-46 löst FR-41 ab (Buchstaben entfallen, AK-35 ebenso); getippt wird im Plan ab „sicher“ und nur bei geeigneten Antworten ohne Schreibweisen-Notation; Ausweg über den Schalter „Im Lernplan tippen“, „Lieber aufdecken“ je Karte und ein einmaliges Angebot nach dreimaligem Aufdecken; „mit Hilfe“ lässt die Phase stehen statt sie zurückzusetzen; kein Hinweis auf Wortvorschläge der Tastatur. FR-09, FR-37, AK-40 angepasst. Entscheidungen des Nutzers vom selben Tag | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.19 | 17. Dezember 2026 | Lernplan überarbeitet (TDD D-80): FR-36 (das Verstehen braucht weniger Phasen), FR-37 (Abstände bis zwei Monate, Abfrageform schneller als die Abstände, neue Vokabeln in derselben Sitzung noch einmal ohne Auswahl), FR-46 (im Plan ab dem zweiten Wiedersehen getippt, nach einem Fehler weiter); Ideenspeicher: Testformen der Schule und neuer Anlass bei der Test-Vorbereitung, neu „Eine Richtung zählt für die andere“. Ausgelöst durch die Frage des Nutzers, ob die Abstände zu groß und beide Richtungen zu aufwendig sind; Entscheidungen nach Diskussion und Recherche am 16. und 17. Dezember 2026 | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
| 2.20 | 17. Dezember 2026 | FR-47: Wo Lückensätze vorkommen und welche Wahl Lernende haben, festgelegt mit dem Nutzer bei der Planung von S-66 bis S-68 (TDD D-81, D-83) | Claude (Anthropic), Modell Claude Opus 5.5, in Zusammenarbeit mit dem Nutzer |
