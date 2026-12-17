// Richtung, Anzahl und Anteil an Multiple Choice für die Einrichtung (TDD 12.1) und „Zusammen lernen“
// (12.10): Richtung und Anzahl als Segmentschalter, der Anteil als Regler in Schritten von 5, dazu der
// Schalter fürs Tippen in Richtung Lernsprache (12.3, D-79) und für Lückensätze (D-83).
import type { Direction } from "../../domain/model";
import {
  type CountChoice,
  countOptions,
  fitCount,
  MC_SHARE_STEP,
  type PracticeSetup,
} from "../../domain/practiceSetup";
import { h } from "../dom";

type Options = Pick<PracticeSetup, "direction" | "count" | "mcShare" | "typing" | "cloze">;

export interface SetupOptions {
  readonly direction: HTMLElement;
  readonly count: HTMLElement;
  readonly share: HTMLElement;
  /** Nur sichtbar, wenn die Richtung Karten in die Lernsprache enthält. */
  readonly typing: HTMLElement;
  /** Ebenso, und nur, wenn die Sets Lückensätze haben. */
  readonly cloze: HTMLElement;
  /** Die gewählte Stufe bleibt, auch wenn sie bei kleinerer Auswahl zeitweise als „alle“ erscheint. */
  value(): Options;
  /** Baut die Stufen der Anzahl für so viele verfügbare Einträge, wenn sich die Zahl geändert hat. */
  setAvailable(total: number): void;
}

/**
 * `term` und `meaning` sind die Namen der Sprachen; `onChange` folgt jeder Wahl der Anzahl, damit die
 * Schaltfläche die Folge nennt. `withCloze`: Die gewählten Sets haben Einträge mit Lückensatz.
 */
export function setupOptions(
  initial: Options,
  languages: { term: string; meaning: string },
  onChange: () => void,
  withCloze = false,
): SetupOptions {
  let { direction, count: chosenCount, mcShare, typing, cloze } = initial;
  const { term, meaning } = languages;
  const directions: [Direction | "mixed", string][] = [
    ["termToMeaning", `${term} → ${meaning}`],
    ["meaningToTerm", `${meaning} → ${term}`],
    ["mixed", "Gemischt"],
  ];

  const directionChoice = h(
    "fieldset",
    null,
    h("legend", null, "Richtung"),
    h(
      "div",
      { class: "seg" },
      directions.map(([value, label]) =>
        h(
          "label",
          null,
          h("input", {
            type: "radio",
            name: "direction",
            value,
            checked: value === direction,
            onchange: () => {
              direction = value;
              showTyping();
            },
          }),
          h("span", null, label),
        ),
      ),
    ),
  );

  const countChoices = h("div", { class: "seg" });
  const countChoice = h("fieldset", null, h("legend", null, "Anzahl"), countChoices);
  // Was neben Multiple Choice gestellt wird: mit Tippen bzw. Lückensätzen je nach Richtung.
  const restText = () => {
    if (direction === "termToMeaning") return "Karteikarten";
    // Nur in eine Richtung und mit Tippen wird alles geschrieben, sonst bleiben Karteikarten.
    const forms = [
      ...(direction === "meaningToTerm" && typing ? [] : ["Karteikarten"]),
      ...(withCloze && cloze ? ["Lückensätze"] : []),
      ...(typing ? ["Tippen"] : []),
    ];
    return forms.length === 1 ? forms[0]! : `${forms.slice(0, -1).join(", ")} und ${forms.at(-1)!}`;
  };
  const shareText = () => `${mcShare} % (Rest: ${restText()})`;
  const shareValue = h("span", { class: "share-value" }, shareText());
  const slider = h("input", {
    type: "range",
    id: "mc-share",
    min: 0,
    max: 100,
    step: MC_SHARE_STEP,
    value: mcShare,
    "aria-valuetext": `${mcShare} Prozent`,
    "aria-describedby": "mc-share-hint",
    oninput: () => {
      mcShare = slider.valueAsNumber;
      shareValue.textContent = shareText();
      slider.setAttribute("aria-valuetext", `${mcShare} Prozent`);
    },
  });
  const shareChoice = h(
    "div",
    { class: "share" },
    h("label", { for: "mc-share" }, "Multiple Choice"),
    slider,
    shareValue,
    h(
      "p",
      { class: "hint-text", id: "mc-share-hint" },
      "So viele Fragen bekommst du mit Antworten zur Auswahl.",
    ),
  );

  const typingBox = h("input", {
    type: "checkbox",
    role: "switch",
    checked: typing,
    onchange: () => {
      typing = typingBox.checked;
      shareValue.textContent = shareText();
    },
  });
  const typingChoice = h(
    "label",
    { class: "switch-row" },
    h(
      "span",
      null,
      h("span", { class: "label" }, "Antworten tippen"),
      h(
        "span",
        { class: "muted" },
        `In Richtung ${term} tippst du das Wort, statt die Karte aufzudecken.`,
      ),
    ),
    typingBox,
  );
  const clozeBox = h("input", {
    type: "checkbox",
    role: "switch",
    checked: cloze,
    onchange: () => {
      cloze = clozeBox.checked;
      shareValue.textContent = shareText();
    },
  });
  const clozeChoice = h(
    "label",
    { class: "switch-row" },
    h(
      "span",
      null,
      h("span", { class: "label" }, "Lückensätze"),
      h(
        "span",
        { class: "muted" },
        "Wo eine Vokabel einen Beispielsatz mit Lücke hat, ergänzt du das Wort im Satz.",
      ),
    ),
    clozeBox,
  );
  const showTyping = () => {
    typingChoice.hidden = direction === "termToMeaning";
    clozeChoice.hidden = direction === "termToMeaning" || !withCloze;
    shareValue.textContent = shareText();
  };
  showTyping();

  let shownTotal = -1;
  const renderCounts = (total: number) => {
    const shown = fitCount(chosenCount, total);
    countChoices.replaceChildren(
      ...countOptions(total).map((option: CountChoice) =>
        h(
          "label",
          null,
          h("input", {
            type: "radio",
            name: "count",
            value: String(option),
            checked: option === shown,
            onchange: () => {
              chosenCount = option;
              onChange();
            },
          }),
          h("span", null, option === "all" ? `alle (${total})` : String(option)),
        ),
      ),
    );
  };

  return {
    direction: directionChoice,
    count: countChoice,
    share: shareChoice,
    typing: typingChoice,
    cloze: clozeChoice,
    value: () => ({ direction, count: chosenCount, mcShare, typing, cloze }),
    setAvailable(total) {
      // Nur bei geänderter Auswahl neu aufbauen, sonst verlöre die gewählte Stufe den Fokus.
      if (total !== shownTotal) renderCounts(total);
      shownTotal = total;
    },
  };
}
