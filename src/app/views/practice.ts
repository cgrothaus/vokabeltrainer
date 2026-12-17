// Lernsitzung (TDD 12.2, 12.3, FR-09, FR-10, FR-12) mit Karteikarten, Multiple Choice und Tippen.
// Karteikarte: Tippen, Enter, Leertaste oder Wischen deckt auf, die Karte wendet sich; erst danach
// bewerten die Schaltflächen unten, Pfeil links/rechts oder Wischen. Jede Eingabe löst genau eine
// Aktion aus. Tippen (FR-46, D-79): Eingabefeld ohne Autokorrektur, Tasten für Sonderzeichen, „Tipp“
// bzw. „Lösung“ und „Prüfen“ direkt unter dem Feld; mit offener Tastatur wird die Ansicht auf den
// sichtbaren Bereich zugeschnitten.
// „Beenden“ und die Zurück-Taste zeigen den Zwischenstand als Blatt über der Karte (D-51); das
// Ergebnis listet die Fehler mit „Nur Fehler üben“ (D-29).
import type { StoredEntry } from "../../domain/model";
import { type Cloze, checkCloze, clozeSentence } from "../../domain/cloze";
import { checkTyped, typingHint } from "../../domain/typing";
import {
  type Card,
  cardFaces,
  currentCard,
  responseTime,
  type Result,
  sideText,
} from "../../domain/practice";
import { entryDetails, hasDetails } from "../components/entryDetails";
import { frame } from "../components/frame";
import { openSheet, type Sheet } from "../components/sheet";
import { speakButton } from "../components/speakButton";
import { flyOut, onSwipe, reducedMotion, type SwipeDirection } from "../components/swipe";
import { setUpdateBlocked } from "../components/updateNotice";
import { focusSoon, h } from "../dom";
import { icon } from "../icons";
import { languageName } from "../languages";
import type { PracticeSession, Question } from "../practice";
import { hasMark, pushMark, replaceRoute } from "../router";
import { failureMessage } from "../storageMessages";
import { type Say, stopSpeaking } from "../../platform/speech";

/** Markiert den zusätzlichen Verlaufseintrag, auf dem die Karten liegen. */
const CARDS = "practice-cards";

const SVG = "http://www.w3.org/2000/svg";

/** Pause vor den Antworten bei Multiple Choice in Millisekunden (TDD 12.3, D-60). */
const CHOICE_DELAY = 2000;

/**
 * Sperre, bevor eine Karte aufgedeckt werden kann, in Millisekunden: gegen Doppeltippen und
 * gedankenloses Aufdecken (TDD 12.3, D-60).
 */
const REVEAL_LOCK = 1000;

/**
 * Nach einer richtigen Antwort bei Multiple Choice geht es nach dieser Zeit von selbst weiter (D-67);
 * ein Finger auf dem Inhalt hält es an, bis er gehoben wird (D-73).
 */
const CORRECT_ADVANCE = 1000;

/** Dauer des Einblendens einer Karte (`card-in` in `main.css`), in Millisekunden. */
const CARD_IN = 220;

/** Zeit ab dem Aufbau einer Karte: Sperre und Pause zählen erst ab dem Ende des Einblendens. */
const afterEntrance = (ms: number) => ms + (reducedMotion() ? 0 : CARD_IN);

/** Tasten, die ein Eingabefeld oder eine fokussierte Schaltfläche selbst behandelt. */
const handledByTarget = (event: KeyboardEvent) =>
  event.target instanceof Element &&
  event.target.closest("input, textarea, select, [contenteditable], button, a") !== null;

/** Vorlesen der Lernsprache (TDD 12.11, D-61). */
export interface PracticeSpeech {
  /** Vorlesen in der Sprache, `null` ohne passende Stimme. */
  speaker: (lang: string) => Promise<Say | null>;
  /** „Automatisch vorlesen“ aus den Einstellungen. */
  auto: () => boolean;
}

export function practiceView(
  started: PracticeSession | null,
  signal: AbortSignal,
  speech: PracticeSpeech,
): Node {
  // Nach dem Neuladen gibt es keine Sitzung mehr (TDD 12.2).
  if (!started) {
    replaceRoute("#/");
    return h("main", null);
  }
  // Nach „Nur Fehler üben“ die neue Sitzung; das Set bleibt dasselbe.
  let practice = started;
  // Keine neue App-Version mitten in der Sitzung, auch nicht im Zwischenstand (TAK-12).
  setUpdateBlocked(true);
  signal.addEventListener("abort", () => {
    practice.end();
    setUpdateBlocked(false);
  });

  const main = h("main", { class: "practice" });

  // Vorlesen nur der Lernsprache (TDD 12.11): Der Knopf erscheint, sobald das Wort zu sehen ist und die
  // Stimme bereitsteht. Automatisch nur im Klick, der das Wort zeigt; iOS spricht sonst nicht.
  let say: Say | null = null;
  let offered: { slot: HTMLElement; text: string } | null = null;
  const offerSpeech = (slot: HTMLElement, text: string) => {
    offered = { slot, text };
    if (!say) return;
    slot.replaceChildren(speakButton(text, say));
    if (speech.auto()) say(text);
  };
  void speech.speaker(practice.termLanguage).then((found) => {
    say = found;
    // Die erste Karte steht meist schon da, bevor die Stimme bereit ist: für sie nachholen.
    if (found && offered?.slot.isConnected) offerSpeech(offered.slot, offered.text);
  });
  signal.addEventListener("abort", stopSpeaking);
  // Fortschritt statt Titel in der App-Leiste; die `h1` mit dem Set-Titel bleibt für Screenreader.
  const fill = h("span", null);
  const count = h("span", { class: "count", id: "practice-count" });
  const bar = h(
    "span",
    {
      class: "progress",
      role: "progressbar",
      "aria-labelledby": "practice-count",
      "aria-valuemin": 0,
    },
    fill,
  );
  const progress = h("div", { class: "session-progress" }, bar, count);
  const page = frame({ actions: [progress] }, main);
  const problem = h("div", { role: "alert" });
  // Tastenkürzel der gerade gezeigten Karte; liefert `true`, wenn die Taste etwas ausgelöst hat.
  let onKey: ((event: KeyboardEvent) => boolean) | null = null;
  document.addEventListener(
    "keydown",
    (event) => {
      // Eine gehaltene Taste löst nur einmal aus (FR-09); unter dem Zwischenstand ruht die Karte.
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (screen !== "cards") return;
      if (onKey?.(event)) event.preventDefault();
    },
    { signal },
  );

  // Antwortdauer der gezeigten Karte (TDD 12.4, D-68); ein verborgener Tab macht die Messung ungültig.
  // Nach dem Zwischenstand wird die Karte neu gezeigt und neu gemessen.
  let timing = { from: 0, hidden: false };
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.visibilityState === "hidden") timing.hidden = true;
    },
    { signal },
  );

  const details = (entry: StoredEntry): Node[] =>
    hasDetails(entry) ? [h("div", { class: "details" }, entryDetails(entry, practice))] : [];

  // Was gerade zu sehen ist; eine Antwort, die erst danach gespeichert ist, rückt nicht mehr vor.
  let screen: "cards" | "pause" | "result" = "cards";
  let shown = {};
  const show = (next: typeof screen, ...children: Node[]) => {
    onKey = null;
    page.element.classList.remove("typing");
    screen = next;
    shown = {};
    offered = null;
    waiting = null;
    main.classList.remove("auto-advance");
    main.replaceChildren(...children);
  };

  // Halten auf dem Inhalt pausiert das Weitergehen nach einer richtigen Antwort (D-73): Ist die Zeit beim
  // Loslassen schon um, geht es sofort weiter. `pointercancel` (Scrollen) zählt nicht, `touchend` schon.
  let held = false;
  let waiting: object | null = null;
  main.addEventListener("pointerdown", () => {
    held = true;
  });
  main.addEventListener("contextmenu", (event) => {
    if (main.classList.contains("auto-advance")) event.preventDefault();
  });
  const release = () => {
    held = false;
    if (waiting && screen === "cards" && shown === waiting) proceed();
  };
  for (const type of ["pointerup", "touchend", "touchcancel"])
    window.addEventListener(type, release, { signal });

  // Die Karten liegen auf einem zusätzlichen Verlaufseintrag mit derselben Adresse: Zurück löst so
  // kein `hashchange` aus und öffnet den Zwischenstand, statt die Sitzung zu verlassen (D-29).
  const onCards = () => hasMark(CARDS);
  const enterCards = () => {
    if (!onCards()) pushMark(CARDS);
  };
  // Eine Antwort, die gerade gespeichert wird, zählt schon: Zurück direkt danach zeigt den Zwischenstand.
  let saving = false;
  const answered = () => saving || practice.state.firstAttempts > 0;
  window.addEventListener(
    "popstate",
    () => {
      // Zurück auf eine andere Seite: Der Router verlässt die Ansicht.
      if (location.hash !== "#/practice") return;
      if (onCards()) {
        // Vorwärts aus dem Zwischenstand: weiterlernen.
        if (screen === "pause") resume();
      } else if (screen === "cards" && answered() && !practice.finished) showPause();
      // Ohne Antwort und nach dem Ende gibt es keinen Zwischenstand: gleich weiter zurück.
      else if (screen !== "pause") history.back();
    },
    { signal },
  );

  const proceed = () => (practice.finished ? showResult() : showCard());

  // Tippen (D-79): Die Eingabe einer Karte überdauert den Zwischenstand; „Lieber aufdecken“ zählt mit.
  let typed: { card: Card; value: string; helped: boolean; tries: number } | null = null;
  let revealed = 0;
  // Knöpfe der Tipp-Karte nehmen dem Feld den Fokus nicht, damit die Tastatur offen bleibt.
  for (const type of ["pointerdown", "mousedown"])
    main.addEventListener(type, (event) => {
      if (event.target instanceof Element && event.target.closest("[data-keep]"))
        event.preventDefault();
    });
  // Mit offener Tastatur füllt die Ansicht nur den sichtbaren Bereich; so steht „Prüfen“ direkt über
  // der Tastatur (D-79). Ohne `visualViewport` bleibt es bei der vollen Höhe.
  const fitToViewport = () => {
    const viewport = window.visualViewport;
    if (!viewport || !page.element.classList.contains("typing")) return;
    page.element.style.setProperty("--viewport-height", `${viewport.height}px`);
    page.element.style.setProperty("--viewport-top", `${viewport.offsetTop}px`);
  };
  window.visualViewport?.addEventListener("resize", fitToViewport, { signal });
  window.visualViewport?.addEventListener("scroll", fitToViewport, { signal });

  /** Nach dem dritten „Lieber aufdecken“ einmal das Angebot, ohne Tippen weiterzulernen (FR-46). */
  const offerFlashcards = () => {
    const keepTyping = h(
      "button",
      { type: "button", class: "secondary", onclick: () => sheet.close() },
      "Weiter tippen",
    );
    const stop = h(
      "button",
      {
        type: "button",
        onclick: async () => {
          sheet.close();
          const saved = await practice.withoutTyping();
          if (!saved.ok && !signal.aborted) problem.textContent = saved.error;
        },
      },
      "Ohne Tippen lernen",
    );
    const sheet = openSheet(page.element, {
      title: "Lieber ohne Tippen?",
      content: [
        h("p", null, "Du deckst gerade oft lieber auf. Das ist in Ordnung."),
        h(
          "p",
          null,
          "Ohne Tippen kommen die Vokabeln als Karteikarte, jetzt und später im Lernplan. In den Einstellungen kannst du das Tippen wieder einschalten.",
        ),
        h("div", { class: "actions" }, keepTyping, stop),
      ],
    });
  };

  /** Fortschritt in der App-Leiste; „3 von 12 geschafft“ liest der Screenreader am Balken vor. */
  const showProgress = () => {
    const { done, total } = practice.state;
    page.element.classList.add("in-session");
    count.replaceChildren(
      `${done} von ${total}`,
      h("span", { class: "visually-hidden" }, " geschafft"),
    );
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(done));
    fill.style.width = `${total === 0 ? 0 : Math.round((done / total) * 100)}%`;
  };

  const showCard = () => {
    const card = currentCard(practice.state)!;
    const entry = practice.entry(card.entryId);
    const faces = cardFaces(entry, card.direction);
    // Das Wort der Lernsprache: Frage in Richtung Muttersprache, sonst die Antwort.
    const term = sideText(entry, "term");
    const asksTerm = card.direction === "termToMeaning";
    /**
     * Lückensatz (FR-47): mit Lücke, für Screenreader „Lücke“ statt der Striche, oder mit dem Wort,
     * hervorgehoben durch Fettdruck, nicht nur durch Farbe.
     */
    const sentence = (cloze: Cloze, filled: boolean) =>
      h(
        "span",
        { class: "cloze-sentence", lang: practice.termLanguage },
        cloze.before,
        filled
          ? h("b", { class: "gap" }, cloze.gap)
          : h(
              "span",
              { class: "gap" },
              h("span", { class: "visually-hidden" }, "Lücke"),
              h("span", { "aria-hidden": "true" }, "___"),
            ),
        cloze.after,
      );
    // Übersetzung und die Marke „ergänzt“ (FR-47); fehlt beides, nichts.
    const translation = (cloze: Cloze) =>
      cloze.translation || cloze.added
        ? h(
            "span",
            { class: "translation" },
            cloze.translation && h("span", { lang: practice.meaningLanguage }, cloze.translation),
            cloze.added && [" ", h("span", { class: "added" }, "ergänzt")],
          )
        : null;
    /** Details ohne den Satz, der schon als Lückensatz dasteht. */
    const detailsWithout = (cloze: Cloze | null) =>
      details(
        cloze
          ? {
              ...entry,
              examples: entry.examples?.filter(
                (example) => example.text.normalize("NFC") !== clozeSentence(cloze),
              ),
            }
          : entry,
      );
    const speakSlot = h("span", { class: "speak-slot" });
    const [promptLanguage, answerLanguage] =
      card.direction === "termToMeaning"
        ? [practice.termLanguage, practice.meaningLanguage]
        : [practice.meaningLanguage, practice.termLanguage];
    page.setTitle(practice.title);
    page.setBack({
      label: "Beenden",
      icon: "close",
      // Wie die Zurück-Taste; ohne Antwort gleich zur Bibliothek (D-29).
      onclick: () => (answered() ? history.back() : (location.hash = "#/")),
    });
    showProgress();
    // Gemessen ab dem Ende des Einblendens bis zum Aufdecken bzw. zur Wahl, nicht bis zur Bewertung.
    timing = { from: performance.now() + afterEntrance(0), hidden: false };
    let responseMs: number | undefined;
    const measure = () => {
      responseMs = responseTime(timing.from, performance.now(), timing.hidden);
    };

    /** Speichert die Antwort; erst danach geht es weiter (TDD 12.4). */
    const save = async (result: Result): Promise<boolean> => {
      onKey = null;
      const at = shown;
      saving = true;
      const saved = await practice.answer(result, responseMs);
      saving = false;
      if (signal.aborted) return false;
      if (!saved.ok && saved.setGone) {
        showGone(saved.error);
        return false;
      }
      problem.textContent = saved.ok ? "" : saved.error;
      // Inzwischen zum Zwischenstand gewechselt: ihn mit dem neuen Stand zeigen, statt vorzurücken;
      // „Weiterlernen“ zeigt dann die nächste Karte.
      if (screen === "pause") {
        if (practice.finished) showResult();
        else showPause();
        return false;
      }
      return shown === at;
    };

    /** Karteikarte, mit `cloze` als Lückensatz zum Aufdecken (D-83). */
    const showFlashcard = (cloze: Cloze | null = null) => {
      // Vorgelesen wird nach dem Aufdecken der ganze Satz.
      const spoken = cloze ? clozeSentence(cloze) : term;
      let revealed = false;
      let rating = false;
      // Wie beim Wischen: „Gewusst“ schiebt die Karte nach rechts, „Nochmal“ nach links, während die
      // Antwort gespeichert wird. Inzwischen geöffneter Zwischenstand: nicht vorrücken.
      const rate = async (result: Result) => {
        if (!revealed || rating) return;
        rating = true;
        again.disabled = known.disabled = true;
        const direction: SwipeDirection = result === "correct" ? "right" : "left";
        const gone = flyOut(cardWithSpeaker, direction);
        const saved = save(result);
        await gone;
        if ((await saved) && screen === "cards") proceed();
      };
      const again = h(
        "button",
        { type: "button", class: "secondary", onclick: () => void rate("incorrect") },
        "Nochmal",
      );
      const known = h(
        "button",
        { type: "button", class: "right", onclick: () => void rate("correct") },
        icon("check"),
        h("span", null, "Gewusst"),
      );

      const front = cloze
        ? h(
            "button",
            { type: "button", class: "face front", "aria-disabled": "true" },
            h("span", { class: "lang-tag" }, `Lückensatz · ${languageName(answerLanguage)}`),
            h("span", { class: "prompt cloze" }, sentence(cloze, false)),
            h("span", { class: "cloze-meaning", lang: promptLanguage }, faces.prompt),
            h("span", { class: "small" }, "Sag das fehlende Wort laut, dann tipp zum Aufdecken"),
          )
        : h(
            "button",
            { type: "button", class: "face front", "aria-disabled": "true" },
            h("span", { class: "lang-tag" }, languageName(promptLanguage)),
            h("span", { class: "prompt", lang: promptLanguage }, faces.prompt),
            // Lädt ein, sich vor dem Aufdecken festzulegen (FR-09, D-60).
            h("span", { class: "small" }, "Sag es laut, dann tipp zum Aufdecken"),
          );
      const back = cloze
        ? h(
            "div",
            { class: "face back", tabindex: -1, inert: true },
            h("span", { class: "lang-tag" }, `Lückensatz · ${languageName(answerLanguage)}`),
            h("span", { class: "answer cloze" }, sentence(cloze, true)),
            translation(cloze),
            h(
              "span",
              { class: "prompt small" },
              h("span", { lang: answerLanguage }, faces.answer),
              " – ",
              h("span", { lang: promptLanguage }, faces.prompt),
            ),
            ...detailsWithout(cloze),
            h("span", { class: "small swipe-hint" }, "← Nochmal · Gewusst →"),
          )
        : h(
            "div",
            { class: "face back", tabindex: -1, inert: true },
            h("span", { class: "lang-tag" }, languageName(answerLanguage)),
            h("span", { class: "prompt small", lang: promptLanguage }, faces.prompt),
            h("span", { class: "answer", lang: answerLanguage }, faces.answer),
            ...details(entry),
            h("span", { class: "small swipe-hint" }, "← Nochmal · Gewusst →"),
          );
      const flash = h(
        "div",
        { class: "flash", onclick: () => reveal() },
        h("div", { class: "flash-inner" }, front, back),
      );
      // Neben der Karte, nicht darin: Die Karte fängt den Zeiger fürs Wischen ein.
      const cardWithSpeaker = h("div", { class: "card-wrap" }, flash, speakSlot);

      // Erst nach einer Sperre lässt sich die Karte wenden (TDD 12.3); `aria-disabled` statt
      // `disabled`, damit die Vorderseite den Fokus behält.
      let ready = false;
      const lock = setTimeout(() => {
        ready = true;
        front.removeAttribute("aria-disabled");
        uncover.removeAttribute("aria-disabled");
      }, afterEntrance(REVEAL_LOCK));
      signal.addEventListener("abort", () => clearTimeout(lock));

      const reveal = () => {
        // Ein Klick nach einer Wischgeste darf nicht ein zweites Mal aufdecken.
        if (revealed || !ready) return;
        revealed = true;
        measure();
        flash.classList.add("flipped");
        front.inert = true;
        back.inert = false;
        page.setDock(again, known);
        if (!asksTerm) offerSpeech(speakSlot, spoken);
        onKey = (event) => {
          if (event.key === "ArrowRight") void rate("correct");
          else if (event.key === "ArrowLeft") void rate("incorrect");
          else return false;
          return true;
        };
        // Fokus auf die Antwort, nicht auf eine Schaltfläche: Ein gehaltenes Enter bewertet so nicht.
        focusSoon(back);
      };

      // Vor dem Aufdecken deckt Wischen nur auf, in beide Richtungen (FR-09); danach bewertet eine neue
      // Geste: rechts „Gewusst“, links „Nochmal“. Erst die Rückseite folgt dem Finger.
      onSwipe(
        flash,
        (direction) => {
          if (!revealed) reveal();
          else void rate(direction === "right" ? "correct" : "incorrect");
        },
        () => revealed,
        cardWithSpeaker,
      );
      const uncover = h(
        "button",
        { type: "button", "aria-disabled": "true", onclick: reveal },
        "Aufdecken",
      );
      page.setDock(uncover);
      show(
        "cards",
        h("p", { class: "kind" }, cloze ? "Lückensatz" : "Karteikarte"),
        cardWithSpeaker,
        problem,
      );
      if (asksTerm) offerSpeech(speakSlot, term);
      onKey = (event) => {
        if ((event.key !== "Enter" && event.key !== " ") || handledByTarget(event)) return false;
        reveal();
        return true;
      };
      focusSoon(front);
    };

    /**
     * Rückmeldung nach Multiple Choice (TDD 12.3): Satz im Live-Bereich, speichern, dann
     * Details und „Weiter“. Richtig geht es nach kurzer Zeit von selbst weiter, „Weiter“ geht sofort
     * (D-67). Ein Fehler wartet, damit die richtige Antwort und die Details gelesen werden können.
     */
    const respond = async (
      right: boolean,
      correct: string,
      feedback: HTMLElement,
      after: HTMLElement,
    ) => {
      feedback.classList.add(right ? "good" : "bad");
      feedback.textContent = right ? "Richtig." : `Leider falsch. Richtig ist: ${correct}`;
      if (!asksTerm) offerSpeech(speakSlot, term);
      if (!(await save(right ? "correct" : "incorrect"))) return;
      const next = h("button", { type: "button", onclick: proceed }, "Weiter");
      after.replaceChildren(...details(entry));
      page.setDock(next);
      focusSoon(next);
      if (right) {
        const at = shown;
        main.classList.add("auto-advance");
        const advance = setTimeout(() => {
          if (screen !== "cards" || shown !== at) return;
          if (held) waiting = at;
          else proceed();
        }, CORRECT_ADVANCE);
        signal.addEventListener("abort", () => clearTimeout(advance));
      }
    };

    const showChoice = (question: Extract<Question, { mode: "multipleChoice" }>) => {
      const prompt = h(
        "div",
        {
          class: "question",
          tabindex: -1,
          // Wie bei der Karteikarte deckt auch ein Tippen auf die Frage vorzeitig auf, nicht aber
          // auf den Lautsprecher.
          onclick: (event: Event) => {
            if (ready && !(event.target as Element).closest("button")) reveal();
          },
        },
        h("span", { class: "lang-tag" }, languageName(promptLanguage)),
        h("span", { class: "prompt", lang: promptLanguage }, faces.prompt),
        speakSlot,
      );
      const feedback = h("p", { class: "feedback", "aria-live": "polite" });
      const after = h("div", null);
      const pick = (index: number) => {
        measure();
        for (const option of options) option.disabled = true;
        const right = index === question.correct;
        // Markiert mit Zeichen und Rahmen, nicht nur mit Farbe (TDD 13.4).
        options[question.correct]!.classList.add("right");
        options[question.correct]!.prepend(h("span", { class: "mark" }, "✓ "));
        if (!right) {
          options[index]!.classList.add("wrong");
          options[index]!.prepend(h("span", { class: "mark" }, "✗ "));
        }
        void respond(right, question.options[question.correct]!, feedback, after);
      };
      const options = question.options.map((option, index) =>
        h(
          "button",
          {
            type: "button",
            class: "option",
            lang: answerLanguage,
            onclick: () => pick(index),
          },
          option,
        ),
      );
      // Erst erinnern, dann wählen (FR-09, D-60): Die Antworten folgen nach einer Pause oder sofort auf
      // „Antworten zeigen“. Der Zwischenstand hält die Pause an; danach beginnt sie neu.
      const choices = h("div", { class: "options", hidden: true }, options);
      let timer: ReturnType<typeof setTimeout> | undefined;
      const reveal = () => {
        clearTimeout(timer);
        if (!choices.hidden) return;
        choices.hidden = false;
        onKey = null;
        page.setDock();
      };
      // Vorzeitig (Knopf oder Tippen auf die Frage) erst nach einer Sperre (TDD 12.3).
      const showNow = h(
        "button",
        {
          type: "button",
          class: "secondary",
          "aria-disabled": "true",
          onclick: () => ready && reveal(),
        },
        "Antworten zeigen",
      );
      let ready = false;
      const lock = setTimeout(() => {
        ready = true;
        showNow.removeAttribute("aria-disabled");
      }, afterEntrance(REVEAL_LOCK));
      // „Weiterlernen“ zeichnet die Karte neu und beginnt damit eine neue Pause.
      const wait = () => {
        timer = setTimeout(() => {
          if (screen === "cards" && current === shown) reveal();
        }, afterEntrance(CHOICE_DELAY));
      };
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        clearTimeout(lock);
      });
      page.setDock(showNow);
      show(
        "cards",
        h("p", { class: "kind" }, "Multiple Choice"),
        prompt,
        feedback,
        after,
        choices,
        problem,
      );
      const current = shown;
      if (asksTerm) offerSpeech(speakSlot, term);
      onKey = (event) => {
        if ((event.key !== "Enter" && event.key !== " ") || handledByTarget(event)) return false;
        if (ready) reveal();
        return true;
      };
      wait();
      focusSoon(prompt);
    };

    /** Tippen, mit einem Lückensatz statt der Frage, wenn `question` einen bringt (FR-47, D-83). */
    const showTyping = (question: Extract<Question, { mode: "typing" | "cloze" }>) => {
      const cloze = question.mode === "cloze" ? question.cloze : null;
      // Gesucht ist das Wort bzw. das Wort in der Lücke, so wie es im Satz steht.
      const target = cloze ? cloze.gap : term;
      // Was getippt ist, überdauert den Zwischenstand (gleiche Karte, neu gezeichnet).
      const card = currentCard(practice.state)!;
      const kept = typed?.card === card ? typed : null;
      let helped = kept?.helped ?? false;
      let tries = kept?.tries ?? 0;
      let checked = false;
      const answerName = languageName(answerLanguage);
      const prompt = h(
        "div",
        { class: "typing-q", tabindex: -1 },
        h(
          "span",
          { class: "lang-tag" },
          cloze
            ? `Lückensatz · ${answerName}`
            : `${languageName(promptLanguage)} → ${answerName} schreiben`,
        ),
        cloze
          ? [
              h("span", { class: "prompt cloze" }, sentence(cloze, false)),
              h("span", { class: "cloze-meaning", lang: promptLanguage }, faces.prompt),
            ]
          : h("span", { class: "prompt", lang: promptLanguage }, faces.prompt),
        speakSlot,
      );
      const input = h("input", {
        type: "text",
        id: "typed-answer",
        class: "type-in",
        lang: answerLanguage,
        autocomplete: "off",
        autocorrect: "off",
        autocapitalize: "off",
        spellcheck: "false",
        enterkeyhint: "done",
      });
      input.value = kept?.value ?? "";
      const remember = () => {
        typed = { card, value: input.value, helped, tries };
      };
      input.addEventListener("input", () => {
        input.classList.remove("near");
        remember();
      });
      // Nach dem Prüfen bleibt das Feld fokussiert, damit die Tastatur nicht zu- und aufgeht, nimmt
      // aber nichts mehr an.
      input.addEventListener("beforeinput", (event) => {
        if (checked) event.preventDefault();
      });
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.repeat) return;
        event.preventDefault();
        if (checked) proceed();
        else check();
      });
      const label = h(
        "label",
        { class: "visually-hidden", for: "typed-answer" },
        `Antwort auf ${answerName}`,
      );
      const keepFocus = () => input.focus({ preventScroll: true });
      const insert = (key: string) => {
        if (checked) return keepFocus();
        const { selectionStart: start, selectionEnd: end } = input;
        if (start === null || end === null) input.value += key;
        else input.setRangeText(key, start, end, "end");
        input.classList.remove("near");
        remember();
        keepFocus();
      };
      const keys =
        question.keys.length === 0
          ? null
          : h(
              "div",
              { class: "keys", role: "group", "aria-label": "Sonderzeichen" },
              question.keys.map((key) =>
                h(
                  "button",
                  {
                    type: "button",
                    class: "key",
                    "data-keep": true,
                    "aria-label": `„${key}“ einfügen`,
                    onclick: () => insert(key),
                  },
                  key,
                ),
              ),
            );
      // Tipp bzw. Lösung: das Muster ist nur zum Sehen, der Satz im Live-Bereich sagt dasselbe.
      const hint = h("p", { class: "pattern", lang: answerLanguage, "aria-hidden": "true" });
      hint.hidden = true;
      const feedback = h("p", { class: "feedback", "aria-live": "polite" });
      const after = h("div", null);
      const showHint = () => {
        const { pattern, letters, first } = typingHint(target);
        hint.textContent = pattern;
        hint.hidden = false;
        return `Tipp: ${letters} Buchstaben, beginnt mit „${first}“.`;
      };

      const finish = async (result: Result, text: string) => {
        checked = true;
        typed = null;
        const right = result !== "incorrect";
        input.classList.remove("near");
        input.classList.add(right ? "good" : "bad");
        feedback.className = `feedback ${right ? "good" : "bad"}`;
        feedback.textContent = text;
        if (!right) {
          hint.hidden = false;
          hint.className = "solution";
          hint.removeAttribute("aria-hidden");
          hint.replaceChildren("Richtig ist: ", h("b", { lang: answerLanguage }, target));
        }
        // Der Satz steht jetzt vollständig da, mit Übersetzung.
        if (cloze)
          prompt
            .querySelector(".prompt")!
            .replaceChildren(sentence(cloze, true), " ", translation(cloze) ?? "");
        offerSpeech(speakSlot, cloze ? clozeSentence(cloze) : term);
        bar.replaceChildren();
        instead.hidden = true;
        if (!(await save(result))) return;
        after.replaceChildren(...detailsWithout(cloze));
        const next = h("button", { type: "button", "data-keep": true, onclick: proceed }, "Weiter");
        bar.replaceChildren(next);
        keepFocus();
        if (result === "correct") {
          const at = shown;
          main.classList.add("auto-advance");
          const advance = setTimeout(() => {
            if (screen !== "cards" || shown !== at) return;
            if (held) waiting = at;
            else proceed();
          }, CORRECT_ADVANCE);
          signal.addEventListener("abort", () => clearTimeout(advance));
        }
      };

      const check = () => {
        if (checked) return;
        const verdict = cloze
          ? checkCloze(input.value, cloze)
          : checkTyped(input.value, entry.term);
        if (verdict.kind === "empty") {
          feedback.className = "feedback";
          feedback.textContent = "Schreib zuerst deine Antwort.";
          return keepFocus();
        }
        // Gemessen bis zum ersten Prüfen (TDD 12.4).
        if (tries === 0) measure();
        tries++;
        remember();
        if (verdict.kind === "correct") {
          if (helped || tries > 1)
            void finish("assisted", "Richtig – mit Hilfe. Die Vokabel kommt gleich noch einmal.");
          else void finish("correct", "Richtig!");
          return;
        }
        if (verdict.kind === "near" && tries === 1) {
          // Ein zweiter Versuch; richtig zählt er dann als „mit Hilfe“ (FR-46).
          helped = true;
          remember();
          input.classList.add("near");
          feedback.className = "feedback near";
          feedback.textContent =
            verdict.reason === "accent"
              ? "Fast! Achte auf die Akzente."
              : verdict.reason === "start"
                ? `Fast! Am Anfang fehlt „${verdict.missing}“.${verdict.accent ? " Achte auch auf die Akzente." : ""}`
                : "Fast! Ein Buchstabe stimmt nicht.";
          ask();
          return keepFocus();
        }
        void finish("incorrect", "Nicht ganz. Die Vokabel kommt gleich noch einmal.");
      };

      const bar = h("div", { class: "typing-actions" });
      const ask = () => {
        const help = helped
          ? h(
              "button",
              {
                type: "button",
                class: "secondary",
                "data-keep": true,
                onclick: () => {
                  if (tries === 0) measure();
                  void finish(
                    "incorrect",
                    "Hier ist die Lösung. Die Vokabel kommt gleich noch einmal.",
                  );
                },
              },
              "Lösung",
            )
          : h(
              "button",
              {
                type: "button",
                class: "secondary",
                "data-keep": true,
                onclick: () => {
                  helped = true;
                  remember();
                  feedback.className = "feedback";
                  feedback.textContent = showHint();
                  ask();
                  keepFocus();
                },
              },
              "Tipp",
            );
        bar.replaceChildren(
          help,
          h("button", { type: "button", "data-keep": true, onclick: check }, "Prüfen"),
        );
      };
      ask();
      if (kept?.helped && tries === 0) showHint();

      // „Lieber aufdecken“ (FR-46): diese Karte als Karteikarte; beim dritten Mal einmal das Angebot.
      const instead = h(
        "button",
        { type: "button", class: "link reveal-instead", onclick: () => revealInstead() },
        "Lieber aufdecken",
      );
      const revealInstead = () => {
        if (checked) return;
        typed = null;
        input.blur();
        practice.revealInstead();
        revealed++;
        proceed();
        if (revealed === 3) offerFlashcards();
      };

      page.setDock();
      show(
        "cards",
        prompt,
        h("div", { class: "typing-field" }, label, input, keys, hint, feedback, bar),
        instead,
        after,
        problem,
      );
      page.element.classList.add("typing");
      fitToViewport();
      if (asksTerm) offerSpeech(speakSlot, term);
      focusSoon(input);
    };

    const question = practice.question();
    if (question.mode === "multipleChoice") showChoice(question);
    else if (question.mode === "typing" || question.mode === "cloze") showTyping(question);
    else showFlashcard(question.mode === "clozeCard" ? question.cloze : null);
  };

  const quota = (): Node[] => {
    const { firstCorrect, firstAttempts } = practice.state;
    return [
      h(
        "p",
        { class: "quota" },
        h("span", { class: "hl" }, `${firstCorrect} von ${firstAttempts}`),
        " beim ersten Mal gewusst.",
      ),
      ...unsavedNote(),
    ];
  };
  // Ehrlich bleiben (AK-26, D-32): Was nicht gespeichert ist, fehlt im Lernstand.
  const unsavedNote = (): Node[] => {
    const { unsaved } = practice;
    if (unsaved === 0) return [];
    return [
      h(
        "p",
        null,
        unsaved === 1
          ? "1 Antwort wurde nicht gespeichert und zählt nicht zum Lernstand."
          : `${unsaved} Antworten wurden nicht gespeichert und zählen nicht zum Lernstand.`,
      ),
    ];
  };
  const toLibrary = (secondary: boolean) =>
    h("a", { href: "#/", class: secondary ? "action secondary" : "action" }, "Zur Bibliothek");

  /** Die beim Erstversuch falschen Einträge mit „Nur Fehler üben“ (TDD 12.2); ohne Fehler nichts. */
  const mistakes = (): { list: Node; repeat: HTMLButtonElement } | null => {
    const { missed } = practice.state;
    if (missed.length === 0) return null;
    const again = async () => {
      repeat.disabled = true;
      let next: PracticeSession;
      try {
        next = await practice.repeatMistakes();
      } catch (error) {
        console.error("Lernsitzung nicht gestartet", error);
        if (!signal.aborted) {
          problem.textContent = failureMessage(error, "Die Lernsitzung wurde nicht gestartet.");
          repeat.disabled = false;
        }
        return;
      }
      practice = next;
      // Inzwischen verlassen: Die neue Sitzung gleich wieder beenden.
      if (signal.aborted) return next.end();
      problem.textContent = "";
      setUpdateBlocked(true);
      enterCards();
      showCard();
    };
    const repeat = h(
      "button",
      { type: "button", class: "secondary", onclick: () => void again() },
      `Nur Fehler üben (${missed.length})`,
    );
    const list = h(
      "section",
      { class: "panel", "aria-labelledby": "practice-missed" },
      h("h2", { id: "practice-missed" }, "Zum Nachlernen"),
      h(
        "ul",
        { class: "mistakes" },
        missed.map((card) => {
          const entry = practice.entry(card.entryId);
          return h(
            "li",
            null,
            h("span", { class: "term", lang: practice.termLanguage }, sideText(entry, "term")),
            " – ",
            h("span", { lang: practice.meaningLanguage }, sideText(entry, "meanings")),
          );
        }),
      ),
    );
    return { list, repeat };
  };

  /** Zwischenstand (FR-12, D-51) als Blatt über der Karte; die Sitzung läuft weiter. */
  let pause: Sheet | null = null;
  const closePause = () => {
    const open = pause;
    pause = null;
    open?.close();
  };
  /** „Weiterlernen“, Vorwärts oder das Blatt ohne Wahl schließen: weiter mit der aktuellen Karte. */
  const resume = () => {
    if (signal.aborted || screen !== "pause") return;
    closePause();
    enterCards();
    proceed();
  };
  const showPause = () => {
    const { queue, total } = practice.state;
    closePause();
    screen = "pause";
    // Nicht gespeicherte Antworten nennt der Zwischenstand selbst.
    problem.textContent = "";
    const open = queue.length;
    const proceedButton = h(
      "button",
      { type: "button", onclick: resume },
      `Weiterlernen (${open} offen)`,
    );
    // Den Fokus bekommt der Satz mit dem Stand, damit Screenreader ihn ansagen (TDD 13.7).
    const [rate, ...note] = quota();
    pause = openSheet(page.element, {
      title: "Zwischenstand",
      focus: rate as HTMLElement,
      content: [
        rate,
        ...note,
        h("p", null, `Noch offen: ${open} von ${total} Vokabeln.`),
        practice.unsaved === 0 && h("p", null, "Was du schon beantwortet hast, ist gespeichert."),
        h("div", { class: "actions" }, toLibrary(true), proceedButton),
      ],
      onDismiss: () => {
        pause = null;
        // Erst danach, sonst holt das Blatt den Fokus zurück auf „Beenden“ statt auf die Karte.
        queueMicrotask(resume);
      },
    });
  };

  /** Erstversuchsquote als Ring (TDD 12.3); der Text daneben sagt dasselbe. */
  const ring = (correct: number, of: number): Element => {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", "ring");
    svg.setAttribute("viewBox", "0 0 132 132");
    svg.setAttribute("aria-hidden", "true");
    const circle = (cls: string) => {
      const shape = document.createElementNS(SVG, "circle");
      for (const [key, value] of Object.entries({ class: cls, cx: "66", cy: "66", r: "54" }))
        shape.setAttribute(key, value);
      svg.appendChild(shape);
      return shape;
    };
    circle("bg");
    const fg = circle("fg");
    const length = 2 * Math.PI * 54;
    fg.setAttribute("stroke-dasharray", String(length));
    fg.setAttribute("stroke-dashoffset", String(length));
    const text = document.createElementNS(SVG, "text");
    for (const [key, value] of Object.entries({ x: "66", y: "76", "text-anchor": "middle" }))
      text.setAttribute(key, value);
    text.textContent = `${correct}/${of}`;
    svg.appendChild(text);
    // Erst nach dem Einhängen füllen, damit der Ring sichtbar wächst.
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        fg.setAttribute(
          "stroke-dashoffset",
          String(of === 0 ? length : length * (1 - correct / of)),
        ),
      ),
    );
    return svg;
  };

  const showResult = () => {
    closePause();
    setUpdateBlocked(false);
    problem.textContent = "";
    page.element.classList.remove("in-session");
    const missed = mistakes();
    const { firstCorrect, firstAttempts } = practice.state;
    show(
      "result",
      h("div", { class: "trophy" }, ring(firstCorrect, firstAttempts), ...quota()),
      missed?.list ??
        h(
          "section",
          { class: "panel", "aria-labelledby": "practice-flawless" },
          h("h2", { id: "practice-flawless" }, "Fehlerfrei"),
          h("p", null, "Alles beim ersten Mal gewusst."),
        ),
      // Macht den Plan erlebbar (D-64): Der Lernstand rechnet je Vokabel und Tag nur die erste Antwort.
      h(
        "p",
        { class: "note" },
        "Für den Lernstand zählt jede Vokabel einmal am Tag. Wann sie wieder dran ist, siehst du in der Bibliothek.",
      ),
      problem,
    );
    page.setBack(null);
    page.setDock(missed?.repeat, toLibrary(false));
    focusSoon(page.setTitle("Geschafft"));
  };

  /** Das Set wurde inzwischen gelöscht, z. B. in einem anderen Tab (TDD 3.4): Es geht nicht weiter. */
  const showGone = (message: string) => {
    closePause();
    setUpdateBlocked(false);
    problem.textContent = "";
    page.element.classList.remove("in-session");
    show("result", h("p", null, message));
    page.setBack(null);
    page.setDock(toLibrary(false));
    focusSoon(page.setTitle("Lernsitzung beendet"));
  };

  enterCards();
  showCard();
  return page.element;
}
