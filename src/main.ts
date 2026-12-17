import "./styles/main.css";
import { checkBackup, lastBackupAt, prepareBackup, restore, saveBackup } from "./app/backup";
import { loadReminder, snoozeReminder } from "./app/backupReminder";
import {
  clearStorageProblem,
  mountStorageNotice,
  reportStorageProblem,
  reportStorageUnreachable,
} from "./app/components/storageNotice";
import { mountUpdateNotice, showUpdateNotice } from "./app/components/updateNotice";
import { dataScope, removeAllData } from "./app/deleteAll";
import { deletionScope, removeSet } from "./app/deleteSet";
import {
  addSectionTo,
  createSet,
  moveEntryIn,
  moveSectionIn,
  placeEntryIn,
  removeEntry,
  removeSection,
  renameSectionIn,
  saveEntry,
  type EntryTarget,
  saveSetInfo,
} from "./app/editSet";
import { deliverExport, prepareExport } from "./app/exportSet";
import { forgetAllOverviews, loadOverview } from "./app/overview";
import { previewImport, saveImport, saveKnownImport } from "./app/importText";
import { loadSampleSet } from "./app/sampleSet";
import { loadLibraryStart } from "./app/library";
import {
  archiveSets,
  loadLanguageFilter,
  readArchived,
  saveLanguageFilter,
  setLevel,
} from "./app/archive";
import {
  beginPlanned,
  beginPlannedTogether,
  beginPractice,
  beginTogether,
  currentPractice,
  recommendedStart,
  recommendedTogether,
  rememberedSetup,
  rememberedTogether,
} from "./app/practice";
import { goBack, historyDepth, replaceRoute, type Router, startRouter } from "./app/router";
import { archiveView } from "./app/views/archive";
import { levelView } from "./app/views/level";
import { loadSpeakAloud, saveSpeakAloud } from "./app/speech";
import { loadPlanTyping, savePlanTyping } from "./app/typing";
import { applyTheme, loadTheme, saveTheme } from "./app/theme";
import { backupView } from "./app/views/backup";
import { editSetView } from "./app/views/editSet";
import { entryEditorView } from "./app/views/entryEditor";
import { exportView } from "./app/views/export";
import { newSetView, setInfoView } from "./app/views/setInfo";
import { aboutHelpView } from "./app/views/aboutHelp";
import { newsHelpView } from "./app/views/newsHelp";
import { learningHelpView } from "./app/views/learningHelp";
import { importView } from "./app/views/import";
import { learnView } from "./app/views/learn";
import { togetherView } from "./app/views/together";
import { libraryView } from "./app/views/library";
import { notFoundView } from "./app/views/notFound";
import { practiceView } from "./app/views/practice";
import { setView } from "./app/views/set";
import { settingsView } from "./app/views/settings";
import { storageErrorView } from "./app/views/storageError";
import {
  announceAnswers,
  announceChange,
  onAnswersElsewhere,
  onChangeElsewhere,
} from "./platform/broadcast";
import { canReadClipboard, copyText, readClipboard } from "./platform/clipboard";
import { iosDeviceName, isInstalled, isIos } from "./platform/device";
import { canInstall, install, onInstallChange, watchInstall } from "./platform/install";
import { dismissInstallOffer, installOfferDismissed } from "./app/installOffer";
import { persistenceState, requestPersistence } from "./platform/persistence";
import { preloadVoices, speakerFor } from "./platform/speech";
import type { EntryForm } from "./domain/entryForm";
import type { StoredSet } from "./domain/model";
import type { PracticeSetup } from "./domain/practiceSetup";
import { protectionNotice } from "./domain/storageProtection";
import type { Theme } from "./domain/theme";
import { registerServiceWorker } from "./platform/serviceWorker";
import { keepConnected } from "./storage/connection";
import { type OpenOptions, type OpenResult, openDatabase } from "./storage/database";
import { getMeta, setMeta } from "./storage/meta";
import type { StoreName } from "./storage/schema";
import { discardExpiredPreMigrationCopy } from "./storage/preMigrationCopy";
import { interruptActiveSessions } from "./storage/sessions";
import { countSets, getSet, listSets } from "./storage/sets";

declare const __APP_VERSION__: string;

const root = document.getElementById("app");
const notice = document.getElementById("update-notice");
const storageNotice = document.getElementById("storage-notice");
if (!root || !notice || !storageNotice)
  throw new Error("Element #app, #update-notice oder #storage-notice fehlt");

// Updates unabhängig vom Speicher anbieten: Eine neue Version kann ein Problem beim Öffnen beheben.
mountUpdateNotice(notice);
registerServiceWorker(showUpdateNotice);
mountStorageNotice(storageNotice);
// Das Angebot des Browsers kann schon vor dem Öffnen der Datenbank kommen (TDD 5.1).
watchInstall();

/** Stores, deren Änderung andere Tabs neu zeichnen lässt (TDD 3.4). */
const CHANGES_ELSEWHERE = new Set<StoreName>(["sets", "settings"]);

/** Für Schreibvorgänge im Hintergrund, die keine eigene Meldung am Ort haben (D-32). */
const SOMETHING_NOT_SAVED = "Gerade konnte etwas nicht gespeichert werden.";

let router: Router | null = null;

function show(view: Node): void {
  router?.stop();
  router = null;
  root!.replaceChildren(view);
}

async function open(): Promise<OpenResult> {
  const options: OpenOptions = {
    appVersion: __APP_VERSION__,
    onBlocked: () => show(storageErrorView({ reason: "blocked" })),
    onVersionChange: () => show(storageErrorView({ reason: "replaced" })),
  };
  if (import.meta.env.DEV) {
    const mode = new URLSearchParams(location.search).get("testmigration");
    if (mode === "ok" || mode === "fail") {
      const { openWithTestMigration } = await import("./storage/testMigration");
      return openWithTestMigration(mode, options);
    }
  }
  return openDatabase(options);
}

async function start(): Promise<void> {
  // Performance-Messung (TDD 15.6): eigene Datenbank, ohne die App zu starten.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has("perf")) {
    const { perfView } = await import("./dev/perf");
    return show(perfView());
  }
  const result = await open();
  if (!result.ok) return show(storageErrorView(result));
  const { db } = result;
  // Verliert der Browser die Verbindung, öffnet der nächste Zugriff sie neu (TDD 6.5, D-32).
  keepConnected(db, {
    reopen: open,
    onReopenFailed: (failed) => {
      if (failed.reason === "newer-version" || failed.reason === "migration-failed")
        show(storageErrorView(failed));
      else reportStorageUnreachable();
    },
    onSaved: (stores) => {
      clearStorageProblem();
      // Andere Tabs zeichnen ihre Leseansichten neu (TDD 3.4); Antworten allein verwerfen dort nur den
      // Lernstand im Zwischenspeicher (D-48).
      if (stores.some((store) => CHANGES_ELSEWHERE.has(store))) announceChange();
      else if (stores.includes("reviewEvents")) announceAnswers();
    },
  });
  // Ohne Meldung: Die Person kann nichts tun, und der nächste Start versucht es wieder (TDD 7.3).
  discardExpiredPreMigrationCopy(db, new Date()).catch((error: unknown) =>
    console.warn("Sicherungskopie vor der Migration nicht gelöscht", error),
  );
  let persistence = await persistenceState();
  const askForPersistence = async () => {
    persistence = await requestPersistence();
    await setMeta(db, "persistRequested", true).catch((error: unknown) => {
      console.warn("Anfrage nach dauerhaftem Speicher nicht vermerkt", error);
      reportStorageProblem(error, SOMETHING_NOT_SAVED);
    });
    return persistence;
  };
  // TDD 6.6: nach dem ersten gespeicherten oder wiederhergestellten Set einmal anfragen.
  const askOnceAfterSave = async () => {
    const asked = await getMeta(db, "persistRequested").catch(() => true);
    if (!asked) await askForPersistence();
  };
  // Installiert gewähren Chrome und Safari den Speicher ohne Rückfrage (S-11), auch wenn die Anfrage im
  // Browser-Tab abgelehnt wurde; deshalb dort bei jedem Start erneut (D-38). Im Tab fragte Firefox jedes Mal.
  if (persistence === "not-granted" && isInstalled()) {
    void countSets(db)
      .then(async (sets) => {
        if (sets > 0) await askForPersistence();
      })
      .catch((error: unknown) =>
        console.warn("Dauerhafter Speicher nicht erneut angefragt", error),
      );
  }
  // Vor dem Routing abwarten, sonst träfe es eine gerade neu begonnene Sitzung (TDD 12.5).
  await interruptActiveSessions(db).catch((error: unknown) => {
    console.warn("Unterbrochene Sitzungen nicht vermerkt", error);
    reportStorageProblem(error, SOMETHING_NOT_SAVED);
  });
  // Vor der ersten Ansicht (TDD 13.5); bis die Datenbank offen ist, gilt die Darstellung des Geräts.
  let theme: Theme = await loadTheme(db);
  const showTheme = (chosen: Theme) => {
    theme = chosen;
    applyTheme(chosen);
  };
  showTheme(theme);
  // „Automatisch vorlesen“ (TDD 12.11); die Stimmen früh laden, iOS liefert sie verzögert.
  let speakAloud = await loadSpeakAloud(db);
  preloadVoices();
  // Meldung nach Import oder Löschen für die Bibliothek; lebt nur bis zum nächsten Anzeigen.
  let message: string | null = null;
  const takeMessage = () => {
    const taken = message;
    message = null;
    return taken;
  };
  const library = (signal: AbortSignal) =>
    libraryView(
      {
        protection: (hasSets) =>
          protectionNotice({ persistence, ios: isIos(), installed: isInstalled(), hasSets }),
        device: iosDeviceName(),
        canInstall,
        install: () => void install(),
        onInstallChange,
        installOfferDismissed: () => installOfferDismissed(db),
        dismissInstallOffer: () => dismissInstallOffer(db),
        loadReminder: () => loadReminder(db),
        prepareBackup: () => prepareBackup(db, __APP_VERSION__),
        saveBackup: (prepared) => saveBackup(db, prepared),
        snoozeReminder: () => snoozeReminder(db),
        loadSets: () => listSets(db),
        loadArchived: () => readArchived(db),
        loadLanguageFilter: () => loadLanguageFilter(db),
        saveLanguageFilter: (language) => saveLanguageFilter(db, language),
        archive: (setIds) => archiveSets(db, setIds, true),
        loadStart: (sets) => loadLibraryStart(db, sets),
        loadOverview: (set) => loadOverview(db, set),
        startLearning: async (set) => {
          // Wie aus der Einrichtung ein neuer Verlaufseintrag, damit Zurück zur Bibliothek führt (D-49).
          // Empfohlener Einstieg: Fälliges, sonst Neues, sonst der Schnellstart (D-63).
          location.hash =
            (await recommendedStart(db, set)) === "started"
              ? "#/practice"
              : `#/learn/${encodeURIComponent(set.id)}`;
        },
        startTogether: async (sets) => {
          const [first] = sets;
          location.hash =
            (await recommendedTogether(db, sets)) === "started"
              ? "#/practice"
              : `#/together/${encodeURIComponent(first!.termLanguage)}/${encodeURIComponent(first!.meaningLanguage)}`;
        },
        loadSampleSet: async () => {
          const outcome = await loadSampleSet(db);
          if (outcome.ok) {
            void askOnceAfterSave();
            // Die Set-Ansicht zeigt den Inhalt und „Lernen“; die Bibliothek zeichnete `#/` nicht neu.
            location.hash = `#/set/${encodeURIComponent(outcome.id)}`;
          }
          return outcome;
        },
        takeMessage,
      },
      signal,
    );
  const importPage = (signal: AbortSignal) =>
    importView(
      {
        previewImport: (text) => previewImport(db, text),
        saveImport: (set) => saveImport(db, set),
        saveKnownImport: (preview, mode, decisions) =>
          saveKnownImport(db, preview, mode, decisions),
        readClipboard: canReadClipboard() ? readClipboard : null,
        copyText,
        // Ein neues Set öffnet sich mit der Meldung, ein bekanntes ebenso (TDD 9.1, 9.2).
        onSaved: (setId, saved) => {
          void askOnceAfterSave();
          message = saved;
          replaceRoute(`#/set/${encodeURIComponent(setId)}`);
        },
        onUpdated: (setId, saved) => {
          message = saved;
          replaceRoute(`#/set/${encodeURIComponent(setId)}`);
        },
      },
      signal,
    );
  const setPage = (_signal: AbortSignal, id: string) =>
    setView({
      loadSet: () => getSet(db, id),
      loadOverview: (set) => loadOverview(db, set),
      deletionScope: (set) => deletionScope(db, set),
      removeSet: (set) => removeSet(db, set),
      onRemoved: (removed) => {
        message = removed;
        replaceRoute("#/");
      },
      takeMessage,
      speaker: speakerFor,
      loadArchived: async (set) => (await readArchived(db)).has(set.id),
      setArchived: (set, archived) => archiveSets(db, [set.id], archived, set.title),
      startPlanned: async (set) => {
        // Inzwischen nichts mehr dran (z. B. in einem anderen Tab gelernt): zur Einrichtung.
        location.hash = (await beginPlanned(db, set))
          ? "#/practice"
          : `#/learn/${encodeURIComponent(set.id)}`;
      },
    });
  const editPage = (signal: AbortSignal, id: string) =>
    editSetView(
      {
        loadSet: () => getSet(db, id),
        addSection: (set, title) => addSectionTo(db, set, title),
        renameSection: (set, sectionId, title) => renameSectionIn(db, set, sectionId, title),
        removeSection: (set, sectionId) => removeSection(db, set, sectionId),
        moveSection: (set, sectionId, step) => moveSectionIn(db, set, sectionId, step),
        moveEntry: (set, entryId, step) => moveEntryIn(db, set, entryId, step),
        placeEntry: (set, entryId, sectionId, index) =>
          placeEntryIn(db, set, entryId, sectionId, index),
      },
      signal,
      id,
    );
  const exportPage = (_signal: AbortSignal, id: string) =>
    exportView(
      {
        loadSet: () => getSet(db, id),
        prepareExport,
        deliverExport,
        copyText,
      },
      id,
    );
  // Sprachen vorhandener Sets für die Auswahl beim Anlegen und Bearbeiten (D-41).
  const loadLanguages = async () =>
    (await listSets(db)).flatMap((set) => [set.termLanguage, set.meaningLanguage]);
  const newSetPage = (signal: AbortSignal) =>
    newSetView(
      {
        loadLanguages,
        createSet: (form, sectionTitle) => createSet(db, form, sectionTitle),
        // TDD 6.6: wie nach einem Import.
        onCreated: () => void askOnceAfterSave(),
      },
      signal,
    );
  const setInfoPage = (signal: AbortSignal, id: string) =>
    setInfoView(
      {
        loadSet: () => getSet(db, id),
        loadLanguages,
        saveSetInfo: (set, form) => saveSetInfo(db, set, form),
      },
      signal,
      id,
    );
  const entryContext = (setId: string) => ({
    loadSet: () => getSet(db, setId),
    saveEntry: (set: StoredSet, form: EntryForm, target: EntryTarget) =>
      saveEntry(db, set, form, target),
    removeEntry: (set: StoredSet, entryId: string) => removeEntry(db, set, entryId),
  });
  const entryPage = (signal: AbortSignal, setId: string, entryId: string) =>
    entryEditorView(entryContext(setId), signal, setId, { entryId });
  const newEntryPage = (signal: AbortSignal, setId: string, sectionId: string) =>
    entryEditorView(entryContext(setId), signal, setId, { sectionId });
  const learnPage = (_signal: AbortSignal, id: string) =>
    learnView(
      {
        loadSet: () => getSet(db, id),
        loadSetup: (set) =>
          rememberedSetup(db, set).catch((error: unknown) => {
            console.warn("Einrichtung nicht lesbar", error);
            return null;
          }),
        startPractice: async (set: StoredSet, setup: PracticeSetup) => {
          await beginPractice(db, set, setup);
          location.hash = "#/practice";
        },
      },
      id,
    );
  // Archivierte Sets fehlen in „Zusammen lernen“ wie in der Bibliothek (D-72).
  const activeSets = async () => {
    const [sets, archived] = await Promise.all([listSets(db), readArchived(db)]);
    return sets.filter((set) => !archived.has(set.id));
  };
  const archivePage = (signal: AbortSignal) =>
    archiveView(
      {
        loadSets: () => listSets(db),
        loadArchived: () => readArchived(db),
        unarchive: (setIds) => archiveSets(db, setIds, false),
        takeMessage,
      },
      signal,
    );
  const levelPage = (_signal: AbortSignal, from: string, ids: string) => {
    const parent = from === "archive" ? "#/archive" : "#/";
    return levelView(
      {
        parent,
        loadSets: () => listSets(db),
        setLevel: (setIds, level) => setLevel(db, setIds, level),
        onDone: (done) => {
          message = done;
          // Vorbei am Zusatzeintrag der Auswahl zurück zur Liste (D-72).
          if (historyDepth() >= 2) history.go(-2);
          else replaceRoute(parent);
        },
        onCancel: () => goBack(parent),
      },
      ids.split(",").filter((id) => id !== ""),
    );
  };
  const togetherPage = (_signal: AbortSignal, term: string, meaning: string) =>
    togetherView(
      {
        loadSets: activeSets,
        loadOverview: (set) => loadOverview(db, set),
        loadSetup: (candidates) => rememberedTogether(db, candidates),
        startPlanned: async (sets) => {
          const started = await beginPlannedTogether(db, sets);
          if (started) location.hash = "#/practice";
          return started;
        },
        startPractice: async (candidates, setup) => {
          await beginTogether(db, candidates, setup);
          location.hash = "#/practice";
        },
      },
      term,
      meaning,
    );
  const practicePage = (signal: AbortSignal) =>
    practiceView(currentPractice(), signal, { speaker: speakerFor, auto: () => speakAloud });
  const backupPage = () =>
    backupView({
      prepareBackup: () => prepareBackup(db, __APP_VERSION__),
      saveBackup: (prepared) => saveBackup(db, prepared),
      lastBackupAt: () => lastBackupAt(db),
      localScope: () => dataScope(db),
      checkBackup,
      restore: async (backup) => {
        const outcome = await restore(db, backup);
        if (outcome.ok) {
          // Das Backup bringt seine Darstellung mit.
          showTheme(await loadTheme(db));
          speakAloud = await loadSpeakAloud(db);
          // Typischer Weg in die frisch installierte App auf iOS, die einen eigenen Speicher hat.
          void askOnceAfterSave();
        }
        return outcome;
      },
    });
  const settingsPage = (signal: AbortSignal) =>
    settingsView(
      {
        theme,
        chooseTheme: (chosen) => {
          showTheme(chosen);
          return saveTheme(db, chosen);
        },
        speakAloud,
        chooseSpeakAloud: (on) => {
          speakAloud = on;
          return saveSpeakAloud(db, on);
        },
        planTyping: () => loadPlanTyping(db),
        choosePlanTyping: (on) => savePlanTyping(db, on),
        hasVoice: async () => {
          const languages = new Set((await listSets(db)).map((set) => set.termLanguage));
          for (const lang of languages) if (await speakerFor(lang)) return true;
          return false;
        },
        dataScope: () => dataScope(db),
        removeAllData: () => removeAllData(db),
        onRemoved: (removed) => {
          showTheme("system");
          speakAloud = false;
          message = removed;
          replaceRoute("#/");
        },
        appVersion: __APP_VERSION__,
        persistence,
        homeScreen: isIos() && !isInstalled() ? iosDeviceName() : null,
        hasSets: async () => (await countSets(db)) > 0,
        canInstall,
        install: () => void install(),
        onInstallChange,
      },
      signal,
    );
  // Die Hilfe ist in „Vokabelset hinzufügen“ aufgegangen (D-71); alte Lesezeichen führen dorthin.
  const helpPage = () => {
    replaceRoute("#/import");
    return document.createElement("main");
  };
  router = startRouter(
    root!,
    {
      "/": library,
      "/set/*": setPage,
      "/new-set": newSetPage,
      "/edit/*": editPage,
      "/export/*": exportPage,
      "/set-info/*": setInfoPage,
      "/entry/*/*": entryPage,
      "/new-entry/*/*": newEntryPage,
      "/import": importPage,
      "/help": helpPage,
      "/help/learning": learningHelpView,
      "/help/about": aboutHelpView,
      "/help/news": newsHelpView,
      "/learn/*": learnPage,
      "/together/*/*": togetherPage,
      "/archive": archivePage,
      "/level/*/*": levelPage,
      "/practice": practicePage,
      "/backup": backupPage,
      "/settings": settingsPage,
    },
    notFoundView,
    // Reine Leseansichten; Formulare, Sitzung, Import und Backup behalten ihren Stand (D-43).
    ["/", "/set/*", "/edit/*", "/archive"],
  );
  onAnswersElsewhere(forgetAllOverviews);
  onChangeElsewhere(() => {
    forgetAllOverviews();
    loadTheme(db).then(showTheme, (error: unknown) =>
      console.warn("Darstellung nicht neu gelesen", error),
    );
    router?.refresh();
  });
}

void start();
