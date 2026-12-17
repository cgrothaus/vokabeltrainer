import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entryRev } from "../domain/hash";
import type { Direction, ReviewEvent, Session, StoredSet } from "../domain/model";
import { PLAN_TYPING_KEY } from "../domain/typing";
import { settingKey, TOGETHER_KEY } from "../domain/practiceSetup";
import { validateRecords } from "../domain/validateRecords";
import { openDatabase } from "../storage/database";
import { recordAnswer, startSession } from "../storage/sessions";
import { addSet } from "../storage/sets";
import { getSetting, setSetting } from "../storage/settings";
import { removeSet } from "./deleteSet";
import { forgetAllOverviews, loadOverview } from "./overview";
import {
  beginPlannedTogether,
  beginTogether,
  currentPractice,
  quickStart,
  recommendedStart,
  recommendedTogether,
} from "./practice";

let db: IDBDatabase;

/** Ein Set mit `size` Einträgen in zwei Sektionen, die zweite ab dem fünften Eintrag. */
function setWith(id: string, size: number): StoredSet {
  const entries = Array.from({ length: size }, (_, index) => ({
    id: `e${String(index).padStart(5, "0")}`,
    term: { text: `word ${index}` },
    meanings: [{ text: `Wort ${index}` }],
  }));
  return {
    id,
    editCount: 0,
    createdAt: "2026-11-01T17:00:00.000Z",
    updatedAt: "2026-11-01T17:00:00.000Z",
    title: `Set ${id}`,
    termLanguage: "en",
    meaningLanguage: "de",
    sections: [
      { id: "q7h3kd", title: "Wetter", entries: entries.slice(0, 4) },
      { id: "z2m8vt", title: "Tiere", entries: entries.slice(4) },
    ],
  };
}

const large = setWith("m4x8c2r9tw", 25);
const small = setWith("k2n7w4b8qp", 3);

let counter = 0;

/** Richtige Antworten Lernsprache → Muttersprache zu den ersten `count` Einträgen am Tag `at`. */
async function answered(
  set: StoredSet,
  count: number,
  at: string,
  direction: Direction = "termToMeaning",
): Promise<void> {
  const session: Session = {
    id: `session${String(counter++).padStart(5, "0")}`,
    setId: set.id,
    sectionIds: set.sections.map((section) => section.id),
    startedAt: at,
    status: "completed",
    config: { direction: "termToMeaning", count, mcShare: 0 },
  };
  await startSession(db, session);
  const entries = set.sections.flatMap((section) => section.entries).slice(0, count);
  for (const entry of entries) {
    await recordAnswer(db, {
      id: `event${String(counter++).padStart(7, "0")}`,
      sessionId: session.id,
      setId: set.id,
      entryId: entry.id,
      entryRev: entryRev(entry),
      occurredAt: at,
      direction,
      mode: "flashcard",
      result: "correct",
      firstAttempt: true,
    });
  }
  forgetAllOverviews();
}

function remember(set: StoredSet, mcShare: number): Promise<void> {
  return setSetting(db, {
    key: settingKey(set.id),
    value: { sections: "all", direction: "termToMeaning", count: 10, mcShare },
  });
}

const sessions = () =>
  new Promise<Session[]>((resolve, reject) => {
    const request = db.transaction("sessions").objectStore("sessions").getAll();
    request.onsuccess = () => resolve(request.result as Session[]);
    request.onerror = () => reject(request.error);
  });

const events = () =>
  new Promise<ReviewEvent[]>((resolve, reject) => {
    const request = db.transaction("reviewEvents").objectStore("reviewEvents").getAll();
    request.onsuccess = () => resolve(request.result as ReviewEvent[]);
    request.onerror = () => reject(request.error);
  });

const queued = () => currentPractice()!.state.queue;

beforeEach(async () => {
  // Nur die Uhr: Die Rückrufe von fake-indexeddb laufen weiter.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-20T08:00:00.000Z"));
  indexedDB = new IDBFactory();
  forgetAllOverviews();
  const result = await openDatabase({ appVersion: "test" });
  if (!result.ok) throw new Error(result.reason);
  db = result.db;
  for (const set of [large, small]) await addSet(db, set);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("recommendedStart", () => {
  it("startet ohne Gelerntes zehn neue Vokabeln als Multiple Choice, ohne die Einrichtung zu merken", async () => {
    await remember(large, 0);
    expect(await recommendedStart(db, large)).toBe("started");
    expect(queued()).toHaveLength(10);
    expect(new Set(queued().map((card) => card.direction))).toEqual(new Set(["termToMeaning"]));
    expect(new Set(queued().map((card) => card.mode))).toEqual(new Set(["multipleChoice"]));
    expect(
      queued()
        .map((card) => card.entryId)
        .sort(),
    ).toEqual(
      large.sections
        .flatMap((section) => section.entries)
        .slice(0, 10)
        .map((entry) => entry.id),
    );
    const [session] = await sessions();
    expect(session).toMatchObject({
      sectionIds: ["q7h3kd", "z2m8vt"],
      config: { direction: "mixed", count: 10, mcShare: 100 },
    });
  });

  it("wiederholt Fälliges von gestern und füllt mit fünf neuen auf", async () => {
    await remember(large, 0);
    await answered(large, 3, "2026-11-19T08:00:00.000Z");
    expect(await recommendedStart(db, large)).toBe("started");
    expect(
      queued()
        .map((card) => card.entryId)
        .sort(),
    ).toEqual(["e00000", "e00001", "e00002", "e00003", "e00004", "e00005", "e00006", "e00007"]);
  });

  it("fragt nach der Phase ab, nicht nach der gemerkten Einrichtung, und speichert den tatsächlichen Anteil", async () => {
    await remember(large, 0);
    // Zwei Tage gewusst: Phase 2, nach drei Tagen heute fällig und als Karteikarte gestellt.
    await answered(large, 3, "2026-11-16T08:00:00.000Z");
    await answered(large, 3, "2026-11-17T08:00:00.000Z");
    expect(await recommendedStart(db, large)).toBe("started");
    expect(Object.fromEntries(queued().map((card) => [card.entryId, card.mode]))).toEqual({
      e00000: "flashcard",
      e00001: "flashcard",
      e00002: "flashcard",
      e00003: "multipleChoice",
      e00004: "multipleChoice",
      e00005: "multipleChoice",
      e00006: "multipleChoice",
      e00007: "multipleChoice",
    });
    const planned = (await sessions()).find((session) => session.config.direction === "mixed");
    expect(planned?.config.mcShare).toBe(63);
    // Die gemerkte Einrichtung bleibt, wie sie war.
    const stored = await new Promise((resolve) => {
      const request = db.transaction("settings").objectStore("settings").get(settingKey(large.id));
      request.onsuccess = () => resolve(request.result);
    });
    expect(stored).toEqual({
      key: settingKey(large.id),
      value: { sections: "all", direction: "termToMeaning", count: 10, mcShare: 0 },
    });
  });

  it("startet ohne Fälliges und ohne Neues wie bisher den Schnellstart", async () => {
    await answered(small, 3, "2026-11-20T07:00:00.000Z");
    expect(await recommendedStart(db, small)).toBe("setup");
    await remember(small, 0);
    expect(await recommendedStart(db, small)).toBe("started");
    // Die gemerkte Einrichtung: alle drei Einträge in ihrer Richtung.
    expect(queued()).toHaveLength(3);
  });
});

describe("Herkunft und Antwortdauer (TDD 12.4, 12.5, D-68)", () => {
  it("hält fest, ob eine Sitzung vom Plan stammt; „Nur Fehler üben“ übernimmt das", async () => {
    expect(await recommendedStart(db, large)).toBe("started");
    const practice = currentPractice()!;
    for (let i = practice.state.queue.length; i > 0; i--) await practice.answer("incorrect");
    vi.setSystemTime(new Date("2026-11-20T08:10:00.000Z"));
    await practice.repeatMistakes();
    await remember(small, 0);
    vi.setSystemTime(new Date("2026-11-20T08:20:00.000Z"));
    expect(await quickStart(db, small)).toBe("started");
    const byStart = (await sessions()).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    expect(byStart.map((session) => [session.origin, session.repeatOf !== undefined])).toEqual([
      ["plan", false],
      ["plan", true],
      ["setup", false],
    ]);
  });

  it("speichert die Antwortdauer nur, wenn es eine gibt", async () => {
    await remember(small, 0);
    expect(await quickStart(db, small)).toBe("started");
    const practice = currentPractice()!;
    await practice.answer("correct", 2400);
    await practice.answer("correct");
    const recorded = await events();
    expect(recorded.map((event) => event.responseMs).sort()).toEqual([2400, undefined]);
    expect(recorded.filter((event) => "responseMs" in event)).toHaveLength(1);
  });
});

describe("Mehrere Sets (TDD 12.10, AK-22, AK-33)", () => {
  /** Gleiche Eintrags-IDs wie `small`, aber andere Wörter. */
  const other: StoredSet = {
    ...setWith("p7k2v9q4zd", 6),
    title: "Anderes",
    sections: [
      {
        id: "q7h3kd",
        title: "Farben",
        entries: Array.from({ length: 6 }, (_, index) => ({
          id: `e${String(index).padStart(5, "0")}`,
          term: { text: `colour ${index}` },
          meanings: [{ text: `Farbe ${index}` }],
        })),
      },
    ],
  };
  const both = [small, other];
  const setup = (mcShare: number) =>
    ({
      setIds: [small.id, other.id],
      direction: "termToMeaning",
      count: "all",
      mcShare,
      typing: false,
      cloze: false,
    }) as const;

  beforeEach(async () => {
    await addSet(db, other);
  });

  /** Beim ersten Versuch alles falsch, danach richtig, bis die Runde fertig ist. */
  async function missAll(): Promise<void> {
    const practice = currentPractice()!;
    while (!practice.finished) {
      await practice.answer(practice.state.queue[0]!.firstAttempt ? "incorrect" : "correct");
    }
  }

  async function knowAll(): Promise<void> {
    const practice = currentPractice()!;
    while (!practice.finished) await practice.answer("correct");
  }

  it("legt je Set einen Datensatz mit gemeinsamer Gruppe an, jede Antwort gehört zu ihrem Set", async () => {
    await beginTogether(db, both, setup(0));
    const practice = currentPractice()!;
    expect(practice.title).toBe("Set k2n7w4b8qp und Anderes");
    expect(practice.state.total).toBe(9);
    await knowAll();
    const records = await sessions();
    expect(records.map((record) => record.setId).sort()).toEqual([small.id, other.id].sort());
    expect(new Set(records.map((record) => record.groupId)).size).toBe(1);
    expect(records[0]!.groupId).toHaveLength(12);
    expect(new Set(records.map((record) => record.startedAt)).size).toBe(1);
    expect(records.every((record) => record.status === "completed")).toBe(true);
    const sessionOf = new Map(records.map((record) => [record.setId, record.id]));
    const recorded = await events();
    expect(recorded.every((event) => event.sessionId === sessionOf.get(event.setId))).toBe(true);
    expect(recorded.filter((event) => event.setId === small.id)).toHaveLength(3);
    expect(recorded.filter((event) => event.setId === other.id)).toHaveLength(6);
    expect(await getSetting(db, TOGETHER_KEY)).toEqual(setup(0));
    // Jedes Set sieht nur seine Antworten (TDD 12.6).
    expect((await loadOverview(db, small)).cards.size).toBe(3);
    expect((await loadOverview(db, other)).cards.size).toBe(6);
  });

  it("nimmt falsche Antworten aus allen Sets der Sitzung", async () => {
    // Allein hat `small` zu wenige Kandidaten für Multiple Choice.
    await beginTogether(db, both, setup(100));
    const practice = currentPractice()!;
    expect(practice.state.queue.every((card) => card.mode === "multipleChoice")).toBe(true);
    const question = practice.question();
    if (question.mode !== "multipleChoice") throw new Error("Multiple Choice erwartet");
    const meanings = new Set(
      [...small.sections, ...other.sections]
        .flatMap((section) => section.entries)
        .map((entry) => entry.meanings[0]!.text),
    );
    expect(question.options.every((option) => meanings.has(option))).toBe(true);
  });

  it("wiederholt Fehler je Set mit Verweis auf den Datensatz desselben Sets", async () => {
    await beginTogether(db, both, setup(0));
    await missAll();
    vi.setSystemTime(new Date("2026-11-20T08:10:00.000Z"));
    await currentPractice()!.repeatMistakes();
    const records = await sessions();
    const first = records.filter((record) => record.repeatOf === undefined);
    const repeat = records.filter((record) => record.repeatOf !== undefined);
    expect(repeat).toHaveLength(2);
    for (const record of repeat) {
      const original = first.find((candidate) => candidate.id === record.repeatOf)!;
      expect(original.setId).toBe(record.setId);
    }
    expect(repeat[0]!.groupId).toBeDefined();
    expect(repeat[0]!.groupId).toBe(repeat[1]!.groupId);
    expect(repeat[0]!.groupId).not.toBe(first[0]!.groupId);
  });

  it("lässt beim Löschen eines Sets die Lerndaten des anderen vollständig", async () => {
    await beginTogether(db, both, setup(0));
    await missAll();
    const before = (await events()).filter((event) => event.setId === other.id);
    expect((await removeSet(db, small)).ok).toBe(true);
    expect((await sessions()).map((record) => record.setId)).toEqual([other.id]);
    const left = await events();
    expect(left).toHaveLength(before.length);
    expect(left.every((event) => event.setId === other.id)).toBe(true);
    const records = { sets: [large, other], sessions: await sessions(), reviewEvents: left };
    expect(validateRecords({ ...records, settings: [] })).toEqual([]);
  });

  it("wiederholt nach Plan über alle gewählten Sets und behält die gemerkte freie Auswahl", async () => {
    await setSetting(db, {
      key: TOGETHER_KEY,
      value: { setIds: [other.id], direction: "mixed", count: 10, mcShare: 50 },
    });
    expect(await beginPlannedTogether(db, both)).toBe(true);
    // Neue Vokabeln aus beiden Sets: alle neun, höchstens zehn.
    expect(currentPractice()!.state.total).toBe(9);
    expect((await sessions()).map((record) => record.origin)).toEqual(["plan", "plan"]);
    expect(await getSetting(db, TOGETHER_KEY)).toEqual({
      setIds: [small.id, other.id],
      direction: "mixed",
      count: 10,
      mcShare: 50,
    });
  });

  it("startet ohne Fälliges und Neues die gemerkte freie Auswahl", async () => {
    await beginTogether(db, both, setup(0));
    await knowAll();
    // Alles in Phase 1, die Gegenrichtung ist erst ab Phase 2 neu: Der Plan hat nichts.
    expect(await recommendedTogether(db, both)).toBe("started");
    expect(currentPractice()!.state.total).toBe(9);
    expect((await sessions()).filter((record) => record.origin === "setup")).toHaveLength(4);
  });

  it("öffnet ohne gemerkte Zusammenstellung die Auswahl", async () => {
    await beginPlannedTogether(db, both);
    await knowAll();
    await setSetting(db, { key: TOGETHER_KEY, value: null });
    expect(await recommendedTogether(db, both)).toBe("setup");
  });
});

describe("Tippen", () => {
  it("lässt mit gemerktem Schalter in Richtung Lernsprache tippen und speichert die Form", async () => {
    await setSetting(db, {
      key: settingKey(large.id),
      value: { sections: "all", direction: "meaningToTerm", count: 10, mcShare: 0, typing: true },
    });
    expect(await quickStart(db, large)).toBe("started");
    expect(new Set(queued().map((card) => card.mode))).toEqual(new Set(["typing"]));
    const practice = currentPractice()!;
    const question = practice.question();
    if (question.mode !== "typing") throw new Error("Nicht getippt");
    // Englisch braucht keine Sondertasten.
    expect(question.keys).toEqual([]);
    // Dieselbe Karte fragt beim erneuten Zeichnen nicht neu.
    expect(practice.question()).toBe(question);
    await practice.answer("assisted", 1500);
    expect(await events()).toMatchObject([
      { mode: "typing", direction: "meaningToTerm", result: "assisted" },
    ]);
    const [session] = await sessions();
    // Die Sitzung hält den Schalter nicht fest, nur die Antworten (D-70).
    expect(session!.config).toEqual({ direction: "meaningToTerm", count: 10, mcShare: 0 });
  });

  it("übernimmt den früheren Schalter „Buchstaben“", async () => {
    await setSetting(db, {
      key: settingKey(large.id),
      value: { sections: "all", direction: "meaningToTerm", count: 10, mcShare: 0, letters: true },
    });
    await quickStart(db, large);
    expect(new Set(queued().map((card) => card.mode))).toEqual(new Set(["typing"]));
  });

  it("bietet Tasten für die Sonderzeichen aus allen Wörtern der Sets", async () => {
    const spanish: StoredSet = {
      ...setWith("s5p7n3x2kd", 6),
      termLanguage: "es",
    };
    const words = ["el niño", "el café", "la mesa", "el árbol", "pequeño", "la canción"];
    spanish.sections
      .flatMap((section) => section.entries)
      .forEach((entry, index) => {
        (entry as { term: { text: string } }).term = { text: words[index]! };
      });
    await addSet(db, spanish);
    await setSetting(db, {
      key: settingKey(spanish.id),
      value: {
        sections: ["q7h3kd"],
        direction: "meaningToTerm",
        count: 10,
        mcShare: 0,
        typing: true,
      },
    });
    await quickStart(db, spanish);
    const question = currentPractice()!.question();
    if (question.mode !== "typing") throw new Error("Nicht getippt");
    expect(question.keys).toEqual(["á", "é", "ñ", "ó"]);
  });

  it("tippt im Plan ab Phase 2, mit „Im Lernplan tippen“ aus als Karteikarte (D-82)", async () => {
    await answered(large, 3, "2026-11-16T08:00:00.000Z", "meaningToTerm");
    await answered(large, 3, "2026-11-17T08:00:00.000Z", "meaningToTerm");
    const due = (mode: string) =>
      Object.fromEntries(
        queued()
          .filter((card) => card.direction === "meaningToTerm")
          .map((card) => [card.entryId, mode]),
      );
    await recommendedStart(db, large);
    const typed = Object.fromEntries(
      queued()
        .filter((card) => card.direction === "meaningToTerm")
        .map((card) => [card.entryId, card.mode]),
    );
    expect(typed).toEqual(due("typing"));
    expect(Object.keys(typed)).toHaveLength(3);
    currentPractice()!.end();
    await setSetting(db, { key: PLAN_TYPING_KEY, value: false });
    await recommendedStart(db, large);
    const plain = Object.fromEntries(
      queued()
        .filter((card) => card.direction === "meaningToTerm")
        .map((card) => [card.entryId, card.mode]),
    );
    expect(plain).toEqual(due("flashcard"));
  });

  it("„Lieber aufdecken“ und „Ohne Tippen lernen“ stellen Karteikarten", async () => {
    await setSetting(db, {
      key: settingKey(large.id),
      value: { sections: "all", direction: "meaningToTerm", count: 10, mcShare: 0, typing: true },
    });
    await quickStart(db, large);
    const practice = currentPractice()!;
    expect(practice.question().mode).toBe("typing");
    practice.revealInstead();
    expect(practice.question().mode).toBe("flashcard");
    expect(queued()[1]!.mode).toBe("typing");
    await practice.answer("correct");
    expect(await events()).toMatchObject([{ mode: "flashcard" }]);
    expect(await practice.withoutTyping()).toEqual({ ok: true });
    expect(new Set(queued().map((card) => card.mode))).toEqual(new Set(["flashcard"]));
    expect(await getSetting(db, PLAN_TYPING_KEY)).toBe(false);
  });
});

describe("Lückensätze", () => {
  /** Sechs Einträge, die ersten vier mit Lückensatz; „ú“ steht nur in einer Lücke. */
  function clozeSet(): StoredSet {
    const set = setWith("c6l9z2e4sx", 6);
    set.termLanguage = "es";
    set.sections
      .flatMap((section) => section.entries)
      .forEach((entry, index) => {
        if (index < 4)
          (entry as StoredSet["sections"][0]["entries"][0]).examples = [
            { text: `Hoy tú ves word ${index}.`, gap: index === 0 ? "tú" : `word ${index}` },
          ];
      });
    return set;
  }

  it("stellt mit gemerktem Schalter Lückensätze vor dem Tippen und speichert die Form", async () => {
    const set = clozeSet();
    await addSet(db, set);
    await setSetting(db, {
      key: settingKey(set.id),
      value: {
        sections: "all",
        direction: "meaningToTerm",
        count: "all",
        mcShare: 0,
        typing: true,
        cloze: true,
      },
    });
    await quickStart(db, set);
    const modes = Object.fromEntries(queued().map((card) => [card.entryId, card.mode]));
    expect(modes).toEqual({
      e00000: "cloze",
      e00001: "cloze",
      e00002: "cloze",
      e00003: "cloze",
      e00004: "typing",
      e00005: "typing",
    });
    const practice = currentPractice()!;
    const question = practice.question();
    if (question.mode !== "cloze" && question.mode !== "typing") throw new Error("Nicht getippt");
    expect(question.keys).toEqual(["ú"]);
    // Bis zum ersten Lückensatz beantworten (höchstens zwei getippte Karten davor).
    for (let i = 0; i < 2 && practice.question().mode !== "cloze"; i++)
      await practice.answer("correct");
    const cloze = practice.question();
    if (cloze.mode !== "cloze") throw new Error("Kein Lückensatz");
    expect(cloze.cloze.before).toBe("Hoy tú ves ");
    await practice.answer("correct");
    expect((await events()).map((event) => event.mode)).toContain("cloze");
  });

  it("deckt ohne Tippen auf, „Lieber aufdecken“ ebenso", async () => {
    const set = clozeSet();
    await addSet(db, set);
    await setSetting(db, {
      key: settingKey(set.id),
      value: { sections: "all", direction: "meaningToTerm", count: "all", mcShare: 0, cloze: true },
    });
    await quickStart(db, set);
    expect(
      queued()
        .map((card) => card.mode)
        .sort(),
    ).toEqual(["clozeCard", "clozeCard", "clozeCard", "clozeCard", "flashcard", "flashcard"]);
    const question = currentPractice()!.question();
    if (question.mode === "clozeCard") expect(question.cloze.gap).toMatch(/tú|word/);
  });

  it("fragt im Plan ab Phase 4 als Lückensatz, mit „Im Lernplan tippen“ aus zum Aufdecken", async () => {
    const set = clozeSet();
    await addSet(db, set);
    // Richtig am 26. und 27. Oktober, 30. Oktober und 6. November: Phase 4, heute fällig.
    for (const at of ["2026-10-26", "2026-10-27", "2026-10-30", "2026-11-06"])
      await answered(set, 6, `${at}T08:00:00.000Z`, "meaningToTerm");
    const toTerm = () =>
      Object.fromEntries(
        queued()
          .filter((card) => card.direction === "meaningToTerm")
          .map((card) => [card.entryId, card.mode]),
      );
    await recommendedStart(db, set);
    expect(toTerm()).toEqual({
      e00000: "cloze",
      e00001: "cloze",
      e00002: "cloze",
      e00003: "cloze",
      e00004: "typing",
      e00005: "typing",
    });
    currentPractice()!.end();
    await setSetting(db, { key: PLAN_TYPING_KEY, value: false });
    await recommendedStart(db, set);
    expect(Object.values(toTerm()).sort()).toEqual([
      "clozeCard",
      "clozeCard",
      "clozeCard",
      "clozeCard",
      "flashcard",
      "flashcard",
    ]);
  });
});
