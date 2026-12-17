// „Im Lernplan tippen“ (TDD 12.3, 13.6, D-82): gespeichert in `settings` unter `planTyping`, anfangs
// an. Aus, fragt der Plan in Richtung Lernsprache Karteikarten statt zu tippen; „Selbst auswählen“ hat
// seinen eigenen Schalter.
import { PLAN_TYPING_KEY, readPlanTyping } from "../domain/typing";
import { getSetting, setSetting } from "../storage/settings";
import { failureMessage } from "./storageMessages";

export type SavePlanTypingOutcome = { ok: true } | { ok: false; error: string };

/** Nicht gespeicherte Wahl: Sie gilt, bis die App geschlossen oder erfolgreich gespeichert wird. */
let unsaved: boolean | null = null;

/** Ist der Wert nicht lesbar, wird getippt wie voreingestellt. */
export async function loadPlanTyping(db: IDBDatabase): Promise<boolean> {
  if (unsaved !== null) return unsaved;
  try {
    return readPlanTyping(await getSetting(db, PLAN_TYPING_KEY));
  } catch (error) {
    console.warn("Einstellung zum Tippen nicht lesbar", error);
    return true;
  }
}

export async function savePlanTyping(db: IDBDatabase, on: boolean): Promise<SavePlanTypingOutcome> {
  try {
    await setSetting(db, { key: PLAN_TYPING_KEY, value: on });
    unsaved = null;
    return { ok: true };
  } catch (error) {
    unsaved = on;
    console.error("Einstellung zum Tippen nicht gespeichert", error);
    return {
      ok: false,
      error: failureMessage(
        error,
        "Die Einstellung wurde nicht gespeichert; sie gilt nur, bis du die App schließt.",
      ),
    };
  }
}
