import { describe, expect, it } from "vitest";
import {
  cardKey,
  cardStates,
  type CardState,
  dayNumber,
  dueIn,
  INTERVALS,
  isDue,
  MAX_PHASE,
  phaseCounts,
  stage,
} from "./learningState";
import type { Direction, ReviewEvent, StoredSet } from "./model";

/** Tag `day` im November 2026, `hour` Uhr Ortszeit. */
const local = (day: number, hour = 10) => new Date(2026, 10, day, hour).toISOString();
const today = (day: number) => dayNumber(new Date(2026, 10, day, 12));

let nextId = 0;

interface Answer {
  day: number;
  hour?: number;
  result?: ReviewEvent["result"];
  mode?: ReviewEvent["mode"];
  direction?: Direction;
  entryId?: string;
  rev?: string;
}

function event({
  day,
  hour = 10,
  result = "correct",
  mode = "flashcard",
  direction = "termToMeaning",
  entryId = "rain",
  rev = "rev1",
}: Answer): ReviewEvent {
  return {
    id: `event${nextId++}`.padEnd(12, "x"),
    sessionId: `session${day}`.padEnd(12, "x"),
    setId: "m4x8c2r9tw",
    entryId,
    entryRev: rev,
    occurredAt: local(day, hour),
    direction,
    mode,
    result,
    firstAttempt: true,
  };
}

const revs = new Map([
  ["rain", "rev1"],
  ["sun", "rev1"],
]);

/** Zustand der Karte `rain` Lernsprache → Muttersprache nach den Antworten. */
function state(answers: Answer[], current = revs): CardState | undefined {
  return cardStates(answers.map(event), current).get(cardKey("rain", "termToMeaning"));
}

/** Dasselbe in Richtung Lernsprache (Schreiben); dort gibt es keinen Sprung (D-80). */
function writing(answers: Answer[], current = revs): CardState | undefined {
  return cardStates(
    answers.map((answer) => event({ ...answer, direction: "meaningToTerm" })),
    current,
  ).get(cardKey("rain", "meaningToTerm"));
}

describe("cardStates", () => {
  it("führt eine neue Karte mit der ersten Antwort in Phase 1, richtig oder falsch", () => {
    expect(state([{ day: 1 }])).toEqual({ phase: 1, lastDay: today(1), stale: false, highest: 1 });
    expect(state([{ day: 1, result: "incorrect" }])?.phase).toBe(1);
    expect(state([])).toBeUndefined();
  });

  it("rückt in Richtung Lernsprache mit jeder fälligen richtigen Antwort eine Phase vor, bis Phase 6", () => {
    // Abstände 1, 3, 7, 14, 30, 60 Tage (D-62, D-80).
    expect(INTERVALS).toEqual([1, 3, 7, 14, 30, 60]);
    expect(MAX_PHASE).toBe(6);
    const days = [1, 2, 5, 12, 26, 56, 116, 176];
    const phases = days.map((_, index) =>
      writing(days.slice(0, index + 1).map((day) => ({ day }))),
    );
    expect(phases.map((s) => s?.phase)).toEqual([1, 2, 3, 4, 5, 6, 6, 6]);
    expect(phases.at(-1)?.lastDay).toBe(today(176));
  });

  it("lässt das Verstehen aus Phase 3 mit einer gewussten Karteikarte in Phase 6 springen", () => {
    // Glatter Verlauf (D-80): Tag 0, 1, 4 und 11, dann alle 60 Tage.
    const days = [1, 2, 5, 12, 72];
    const phases = days.map((_, index) => state(days.slice(0, index + 1).map((day) => ({ day }))));
    expect(phases.map((s) => s?.phase)).toEqual([1, 2, 3, 6, 6]);
    // Einen Tag vor der Fälligkeit bestätigt eine Antwort nur.
    expect(state([{ day: 1 }, { day: 2 }, { day: 5 }, { day: 12 }, { day: 71 }])).toMatchObject({
      phase: 6,
      lastDay: today(12),
    });
    // Ein Fehler führt wie immer zurück in Phase 1.
    expect(
      state([{ day: 1 }, { day: 2 }, { day: 5 }, { day: 12 }, { day: 20, result: "incorrect" }]),
    ).toEqual({ phase: 1, lastDay: today(20), stale: false, highest: 6 });
  });

  it("merkt sich die höchste je erreichte Phase, auch nach einem Fehler", () => {
    const answers: Answer[] = [{ day: 1 }, { day: 2 }, { day: 5 }, { day: 6, result: "incorrect" }];
    expect(writing(answers)).toEqual({ phase: 1, lastDay: today(6), stale: false, highest: 3 });
    expect(writing([...answers, { day: 7 }])).toMatchObject({ phase: 2, highest: 3 });
    expect(writing([{ day: 1 }])).toMatchObject({ highest: 1 });
  });

  it("zählt je Tag nur die erste Antwort, auch nach Fehlern in der Sitzung", () => {
    const answers: Answer[] = [
      { day: 1 },
      { day: 2, hour: 9 },
      { day: 2, hour: 10 },
      { day: 2, hour: 11, result: "incorrect" },
    ];
    expect(state(answers)).toMatchObject({ phase: 2, lastDay: today(2) });
    // Erst falsch, dann am selben Tag zweimal richtig: bleibt Phase 1.
    expect(state([{ day: 1 }, { day: 2, result: "incorrect" }, { day: 2, hour: 11 }])?.phase).toBe(
      1,
    );
  });

  it("ordnet nach dem Zeitpunkt, nicht nach der Reihenfolge im Speicher", () => {
    const answers = [event({ day: 2 }), event({ day: 1, result: "incorrect" })];
    expect(cardStates(answers, revs).get(cardKey("rain", "termToMeaning"))?.phase).toBe(2);
  });

  it("bestätigt eine richtige Antwort vor der Fälligkeit nur", () => {
    // Phase 2 ab Tag 2, fällig erst an Tag 5.
    const early = state([{ day: 1 }, { day: 2 }, { day: 3 }, { day: 4 }]);
    expect(early).toEqual({ phase: 2, lastDay: today(2), stale: false, highest: 2 });
    expect(state([{ day: 1 }, { day: 2 }, { day: 3 }, { day: 5 }])?.phase).toBe(3);
  });

  it("setzt eine falsche Antwort immer auf Phase 1 zurück, auch vor der Fälligkeit", () => {
    const answers: Answer[] = [{ day: 1 }, { day: 2 }, { day: 5 }, { day: 6, result: "incorrect" }];
    expect(state(answers)).toEqual({ phase: 1, lastDay: today(6), stale: false, highest: 3 });
  });

  it("bringt eine Karte mit Multiple Choice höchstens bis Phase 3, auch ohne Sprung", () => {
    const answers: Answer[] = [1, 2, 5, 12, 26].map((day) => ({ day, mode: "multipleChoice" }));
    expect(state(answers)).toEqual({ phase: 3, lastDay: today(26), stale: false, highest: 3 });
    expect(writing(answers)).toMatchObject({ phase: 3 });
    // Danach bringt eine Karteikarte sie weiter, beim Verstehen gleich in Phase 6.
    expect(state([...answers, { day: 40 }])?.phase).toBe(6);
    expect(writing([...answers, { day: 40 }])?.phase).toBe(4);
    // In Phase 4 bestätigt Multiple Choice nur; die Phase bleibt.
    const known = [{ day: 1 }, { day: 2 }, { day: 5 }, { day: 12 }];
    expect(writing([...known, { day: 26, mode: "multipleChoice" }])).toMatchObject({
      phase: 4,
      lastDay: today(26),
    });
  });

  it("wertet Buchstaben als Erinnern wie die Karteikarte", () => {
    const answers: Answer[] = [1, 2, 5, 12, 26].map((day) => ({ day, mode: "letters" }));
    expect(writing(answers)).toEqual({ phase: 5, lastDay: today(26), stale: false, highest: 5 });
  });

  it("wertet Tippen und Lückensätze als Erinnern, auch zum Aufdecken", () => {
    for (const mode of ["typing", "cloze", "clozeCard"] as const) {
      const answers: Answer[] = [1, 2, 5, 12, 26].map((day) => ({ day, mode }));
      expect(writing(answers)).toEqual({ phase: 5, lastDay: today(26), stale: false, highest: 5 });
    }
  });

  describe("mit Hilfe", () => {
    // Phase 4 ab Tag 12, fällig an Tag 26.
    const known: Answer[] = [{ day: 1 }, { day: 2 }, { day: 5 }, { day: 12 }];
    const assisted: Answer = { day: 26, mode: "typing", result: "assisted" };

    it("lässt die Phase einer fälligen Karte stehen und macht sie morgen wieder fällig", () => {
      const card = writing([...known, assisted])!;
      expect(card).toMatchObject({ phase: 4, lastDay: today(26), highest: 4, retry: true });
      expect(dueIn(card, today(26))).toBe(1);
      expect(isDue(card, today(27))).toBe(true);
    });

    it("lässt die Karte am nächsten Tag ohne Hilfe wie gewohnt steigen", () => {
      const card = writing([...known, assisted, { day: 27, mode: "typing" }])!;
      expect(card).toEqual({ phase: 5, lastDay: today(27), stale: false, highest: 5 });
      expect(dueIn(card, today(27))).toBe(30);
    });

    it("bleibt morgen fällig, solange es mit Hilfe bleibt; ein Fehler setzt zurück", () => {
      const again = { ...assisted, day: 28 };
      expect(writing([...known, assisted, again])).toMatchObject({ phase: 4, retry: true });
      expect(writing([...known, assisted, { ...again, result: "incorrect" }])).toEqual({
        phase: 1,
        lastDay: today(28),
        stale: false,
        highest: 4,
      });
    });

    it("bestätigt vor der Fälligkeit nur, wie eine richtige Antwort", () => {
      expect(writing([...known, { ...assisted, day: 20 }])).toEqual({
        phase: 4,
        lastDay: today(12),
        stale: false,
        highest: 4,
      });
    });

    it("führt als erste Antwort in Phase 1 wie jede erste Antwort", () => {
      expect(writing([assisted])).toEqual({
        phase: 1,
        lastDay: today(26),
        stale: false,
        highest: 1,
      });
    });

    it("zählt am selben Tag nach einer anderen ersten Antwort nicht", () => {
      expect(writing([...known, { day: 26, mode: "typing" }, { ...assisted, hour: 11 }])).toEqual({
        phase: 5,
        lastDay: today(26),
        stale: false,
        highest: 5,
      });
    });
  });

  it("führt beide Richtungen getrennt", () => {
    const states = cardStates(
      [event({ day: 1 }), event({ day: 2 }), event({ day: 2, direction: "meaningToTerm" })],
      revs,
    );
    expect(states.get(cardKey("rain", "termToMeaning"))?.phase).toBe(2);
    expect(states.get(cardKey("rain", "meaningToTerm"))?.phase).toBe(1);
  });

  it("macht eine inhaltlich geänderte Karte sofort fällig, die Phase bleibt", () => {
    const answers: Answer[] = [{ day: 1 }, { day: 2 }, { day: 5 }];
    const changed = new Map([["rain", "rev2"]]);
    expect(state(answers, changed)).toEqual({
      phase: 3,
      lastDay: today(5),
      stale: true,
      highest: 3,
    });
    expect(isDue(state(answers, changed)!, today(5))).toBe(true);
    // Eine Antwort nach der Änderung zählt als fällig und rückt vor.
    expect(writing([...answers, { day: 6, rev: "rev2" }], changed)).toEqual({
      phase: 4,
      lastDay: today(6),
      stale: false,
      highest: 4,
    });
  });

  it("übergeht Antworten zu Einträgen, die es nicht mehr gibt", () => {
    const states = cardStates([event({ day: 1, entryId: "gone" })], revs);
    expect(states.size).toBe(0);
  });

  it("rechnet Tage in Ortszeit, kurz vor und nach Mitternacht", () => {
    const late = new Date(2026, 10, 1, 23, 50).toISOString();
    const early = new Date(2026, 10, 2, 0, 10).toISOString();
    const states = cardStates(
      [
        { ...event({ day: 1 }), occurredAt: late },
        { ...event({ day: 2 }), occurredAt: early },
      ],
      revs,
    );
    expect(states.get(cardKey("rain", "termToMeaning"))?.phase).toBe(2);
  });
});

describe("isDue und dueIn", () => {
  const card: CardState = { phase: 2, lastDay: today(10), stale: false, highest: 2 };

  it("ist fällig, wenn der Abstand der Phase bis heute abgelaufen ist", () => {
    expect(isDue(card, today(12))).toBe(false);
    expect(isDue(card, today(13))).toBe(true);
    expect(isDue(card, today(20))).toBe(true);
  });

  it("nennt die Tage bis zur Fälligkeit, negativ für überfällige", () => {
    expect(dueIn(card, today(11))).toBe(2);
    expect(dueIn(card, today(13))).toBe(0);
    expect(dueIn(card, today(15))).toBe(-2);
    expect(dueIn({ ...card, stale: true }, today(11))).toBe(-1);
  });
});

describe("phaseCounts und stage", () => {
  const set: StoredSet = {
    id: "m4x8c2r9tw",
    editCount: 0,
    createdAt: "2026-10-01T08:00:00.000Z",
    updatedAt: "2026-10-01T08:00:00.000Z",
    title: "Grundwortschatz",
    termLanguage: "en",
    meaningLanguage: "de",
    sections: [
      {
        id: "s1",
        title: "s1",
        entries: ["rain", "sun", "snow"].map((id) => ({
          id,
          term: { text: id },
          meanings: [{ text: id }],
        })),
      },
    ],
  };

  it("ordnet Phasen den Stufen neu, im Aufbau und sicher zu", () => {
    expect(([0, 1, 2, 3, 4, 5, 6] as const).map(stage)).toEqual([
      "fresh",
      "building",
      "building",
      "building",
      "secure",
      "secure",
      "secure",
    ]);
  });

  it("zählt je Richtung, Einträge ohne Antwort sind neu", () => {
    const cards = new Map<string, CardState>([
      [cardKey("rain", "termToMeaning"), { phase: 4, lastDay: 0, stale: false, highest: 4 }],
      [cardKey("sun", "termToMeaning"), { phase: 2, lastDay: 0, stale: false, highest: 2 }],
      [cardKey("rain", "meaningToTerm"), { phase: 1, lastDay: 0, stale: false, highest: 1 }],
    ]);
    expect(phaseCounts(set, cards)).toEqual({
      termToMeaning: { fresh: 1, building: 1, secure: 1 },
      meaningToTerm: { fresh: 2, building: 1, secure: 0 },
    });
  });
});
