import { useEffect, useMemo, useRef, useState } from "react";
import { connectionFor, replaceConnection } from "@shared/connection";
import { isSignInProvider } from "@shared/provider";
import { DEFAULT_SETTINGS, formFromSettings, settingsFromForm } from "@shared/settings";
import type { Connection, FormState, SettingsFile } from "@shared/types";
import { AppHeader } from "./AppHeader";
import { AuthPill } from "./AuthPill";
import { Backdrop } from "./Backdrop";
import type { AppliedForm } from "@shared/manifest/apply";
import { ProjectView } from "./ProjectView";
import { useI18n } from "./i18n";
import { sameSnapshot, type TabSnapshot } from "./tab-snapshot";
import { TrainingSession } from "./TrainingSession";
import { TrainingTabs, type TrainingTab } from "./TrainingTabs";
import { useProviderCatalogs } from "./useProviderCatalogs";
import { useSettingsAutosave } from "./useSettingsAutosave";

/** A new training tab with its own copy of the form it starts from. */
function newTrainingTab(ordinal: number, form: FormState): TrainingTab {
  return { id: crypto.randomUUID(), ordinal, initialForm: structuredClone(form) };
}

/**
 * The main window: the project view, global training tabs, each a TrainingSession that keeps
 * running while hidden, and the title bar with the active tab's provider account. The
 * provider connections are app-wide; the active tab's form is saved together with them. The
 * project view covers the active training tab while it is open.
 */
export function App() {
  const { locale, setLocale, t, saveError } = useI18n();
  const api = window.trainer;
  const accounts = useProviderCatalogs(api);
  const [tabs, setTabs] = useState<TrainingTab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, TabSnapshot>>({});
  const [connections, setConnections] = useState<Connection[]>(DEFAULT_SETTINGS.connections);
  const [projectOpen, setProjectOpen] = useState(false);
  const ordinals = useRef(0);
  const activeForm = (activeId && snapshots[activeId]?.form) || tabs.find((tab) => tab.id === activeId)?.initialForm;
  const settings = useMemo(() => (activeForm ? settingsFromForm(connections, activeForm) : null), [connections, activeForm]);
  useSettingsAutosave(api, settings);

  useEffect(() => {
    if (!api) return;
    let cancelled = false;
    const open = (saved: SettingsFile) => {
      if (cancelled) return;
      const tab = newTrainingTab(++ordinals.current, formFromSettings(saved));
      setConnections(saved.connections);
      setTabs([tab]);
      setActiveId(tab.id);
    };
    void api.loadSettings().then((saved) => open(saved ?? DEFAULT_SETTINGS)).catch(() => open(DEFAULT_SETTINGS));
    return () => {
      cancelled = true;
    };
  }, [api]);

  if (!api) {
    return <main className="fallback">{t("app.fallback")}</main>;
  }

  const runningCount = Object.values(snapshots).filter((snapshot) => snapshot.running).length;
  const provider = connectionFor(connections, activeForm?.target.connectionId ?? "");
  const signInProvider = isSignInProvider(provider.kind) ? provider.kind : null;

  function changeConnection(connection: Connection) {
    setConnections((prev) => replaceConnection(prev, connection));
  }

  function rememberSnapshot(snapshot: TabSnapshot) {
    setSnapshots((prev) => (sameSnapshot(prev[snapshot.id], snapshot) ? prev : { ...prev, [snapshot.id]: snapshot }));
  }

  function selectTab(id: string) {
    setActiveId(id);
    setProjectOpen(false);
  }

  function addTab(form: FormState = activeForm ?? formFromSettings(DEFAULT_SETTINGS)) {
    const tab = newTrainingTab(++ordinals.current, form);
    setTabs((prev) => [...prev, tab]);
    selectTab(tab.id);
  }

  /** Opens a training the project view prepared, with the connections its form needs. */
  function openTraining(applied: AppliedForm) {
    setConnections(applied.connections);
    addTab(applied.form);
  }

  function closeTab(id: string) {
    if (snapshots[id]?.running) void api.cancel(id);
    setSnapshots((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setTabs((prev) => {
      const index = prev.findIndex((tab) => tab.id === id);
      const remaining = prev.filter((tab) => tab.id !== id);
      if (remaining.length === 0) {
        const form = snapshots[id]?.form ?? prev[index]?.initialForm ?? formFromSettings(DEFAULT_SETTINGS);
        const tab = newTrainingTab(++ordinals.current, form);
        setActiveId(tab.id);
        return [tab];
      }
      if (activeId === id) {
        const neighbor = remaining[Math.max(0, index - 1)] ?? remaining[0];
        setActiveId(neighbor?.id ?? null);
      }
      return remaining;
    });
  }

  return (
    <div className={runningCount > 0 ? "app is-running" : "app"}>
      <Backdrop />
      {saveError ? (
        <div className="locale-save-error" role="alert">
          <span>{t("app.localeSaveError")}</span>
          <button type="button" onClick={() => setLocale(locale)}>{t("app.retry")}</button>
        </div>
      ) : null}
      <AppHeader
        runningCount={runningCount}
        tabs={<TrainingTabs tabs={tabs} snapshots={snapshots} activeId={activeId} projectOpen={projectOpen}
          onSelect={selectTab} onOpenProject={() => setProjectOpen(true)} onClose={closeTab} onAdd={() => addTab()} />}
        account={
          <AuthPill
            kind={provider.kind}
            auth={signInProvider ? accounts.authByProvider[signInProvider] : null}
            loggingIn={accounts.loggingInFor !== null && accounts.loggingInFor === signInProvider}
            loginDisabled={runningCount > 0 || accounts.loggingInFor !== null}
            onLogin={() => {
              if (signInProvider) void accounts.login(signInProvider);
            }}
          />
        }
      />
      {tabs.length > 0 ? (
        <ProjectView
          active={projectOpen}
          initialWorkspace={tabs[0]?.initialForm.workspacePath ?? ""}
          baseForm={activeForm ?? formFromSettings(DEFAULT_SETTINGS)}
          connections={connections}
          onTrain={openTraining}
        />
      ) : null}
      {tabs.map((tab) => (
        <TrainingSession
          key={tab.id}
          sessionId={tab.id}
          ordinal={tab.ordinal}
          initialForm={tab.initialForm}
          active={!projectOpen && tab.id === activeId}
          catalogs={accounts.catalogs}
          connections={connections}
          onConnectionChange={changeConnection}
          onSnapshot={rememberSnapshot}
        />
      ))}
    </div>
  );
}
