import { useEffect, useMemo, useRef, useState } from "react";
import type { AppliedForm } from "@shared/manifest/apply";
import type { ProviderKind } from "@shared/provider";
import { assignmentOf, DEFAULT_SETTINGS, DEFAULT_TAB, DEFAULT_TRAINING, resolveForm, settingsFile } from "@shared/settings";
import type { SettingsFile, TabAssignment, TrainingDefaults } from "@shared/types";
import { AppHeader } from "./AppHeader";
import { Backdrop } from "./Backdrop";
import { connectionUsers } from "./connection-usage";
import { ProjectView } from "./ProjectView";
import { SettingsView, type SettingsSection } from "./SettingsView";
import { useI18n } from "./i18n";
import { sameSnapshot, type TabSnapshot } from "./tab-snapshot";
import { TitleBarAccounts } from "./TitleBarAccounts";
import { TrainingSession } from "./TrainingSession";
import { TrainingTabs, type TrainingTab } from "./TrainingTabs";
import { useConnections } from "./useConnections";
import { useProviderCatalogs } from "./useProviderCatalogs";
import { useSettingsAutosave } from "./useSettingsAutosave";

/** What covers the active training tab: the project view, the settings page, or nothing. */
type Overlay = "project" | "settings" | null;

/** A new training tab with its own copy of the assignment it starts from. */
function newTrainingTab(ordinal: number, form: TabAssignment): TrainingTab {
  return { id: crypto.randomUUID(), ordinal, initialForm: structuredClone(form) };
}

/**
 * The main window: the project view, the settings page, global training tabs, each a
 * TrainingSession that keeps running while hidden, and the title bar with the provider accounts
 * of the active tab's roles. Connections and training defaults are app-wide and edited on the
 * settings page; they are saved together with the active tab's assignment.
 */
export function App() {
  const { locale, setLocale, t, saveError } = useI18n();
  const api = window.trainer;
  const accounts = useProviderCatalogs(api);
  const links = useConnections();
  const { connections, replaceAll } = links;
  const [defaults, setDefaults] = useState<TrainingDefaults>(DEFAULT_TRAINING);
  const [tabs, setTabs] = useState<TrainingTab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, TabSnapshot>>({});
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [settingsPage, setSettingsPage] = useState<{ section: SettingsSection; focus: string | null }>({ section: "providers", focus: null });
  const ordinals = useRef(0);
  const activeForm = (activeId && snapshots[activeId]?.form) || tabs.find((tab) => tab.id === activeId)?.initialForm;
  const settings = useMemo(() => (activeForm ? settingsFile(connections, defaults, activeForm) : null), [connections, defaults, activeForm]);
  useSettingsAutosave(api, settings);

  useEffect(() => api?.onOpenSettings(() => setOverlay("settings")), [api]);

  useEffect(() => {
    if (!api) return;
    let cancelled = false;
    const open = (saved: SettingsFile) => {
      if (cancelled) return;
      const tab = newTrainingTab(++ordinals.current, saved.tab);
      replaceAll(saved.connections);
      setDefaults(saved.defaults);
      setTabs([tab]);
      setActiveId(tab.id);
    };
    void api.loadSettings().then((saved) => open(saved ?? DEFAULT_SETTINGS)).catch(() => open(DEFAULT_SETTINGS));
    return () => {
      cancelled = true;
    };
  }, [api, replaceAll]);

  if (!api) {
    return <main className="fallback">{t("app.fallback")}</main>;
  }

  const runningCount = Object.values(snapshots).filter((snapshot) => snapshot.running).length;
  const tabRoles = tabs.map((tab) => ({
    id: tab.id,
    label: snapshots[tab.id]?.label ?? t("app.trainingNumber", { n: tab.ordinal }),
    form: snapshots[tab.id]?.form ?? tab.initialForm,
  }));

  function rememberSnapshot(snapshot: TabSnapshot) {
    setSnapshots((prev) => (sameSnapshot(prev[snapshot.id], snapshot) ? prev : { ...prev, [snapshot.id]: snapshot }));
  }

  function selectTab(id: string) {
    setActiveId(id);
    setOverlay(null);
  }

  function addTab(form: TabAssignment = activeForm ?? DEFAULT_TAB) {
    const tab = newTrainingTab(++ordinals.current, form);
    setTabs((prev) => [...prev, tab]);
    selectTab(tab.id);
  }

  /** Opens a training the project view prepared, with the connections its form needs. */
  function openTraining(applied: AppliedForm) {
    replaceAll(applied.connections);
    addTab(assignmentOf(applied.form));
  }

  /** Shows the settings page at a connection, for "Edit connection" in a tab. */
  function editConnection(connectionId: string) {
    setSettingsPage({ section: "providers", focus: connectionId });
    setOverlay("settings");
  }

  function addConnection(kind: ProviderKind) {
    const connection = links.add(kind);
    setSettingsPage({ section: "providers", focus: connection.id });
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
        const form = snapshots[id]?.form ?? prev[index]?.initialForm ?? DEFAULT_TAB;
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
        tabs={<TrainingTabs tabs={tabs} snapshots={snapshots} activeId={activeId} projectOpen={overlay === "project"}
          onSelect={selectTab} onOpenProject={() => setOverlay("project")} onClose={closeTab} onAdd={() => addTab()} />}
        account={<TitleBarAccounts form={activeForm} connections={connections} accounts={accounts} busy={runningCount > 0} />}
        settingsOpen={overlay === "settings"}
        onToggleSettings={() => setOverlay((prev) => (prev === "settings" ? null : "settings"))}
      />
      <SettingsView
        active={overlay === "settings"}
        section={settingsPage.section}
        focus={settingsPage.focus}
        connections={connections}
        defaults={defaults}
        accounts={accounts}
        busy={runningCount > 0}
        usersOf={(connectionId) => connectionUsers(tabRoles, connectionId)}
        onSection={(section) => setSettingsPage({ section, focus: null })}
        onClose={() => setOverlay(null)}
        onConnectionChange={links.update}
        onAddConnection={addConnection}
        onDeleteConnection={links.remove}
        onDefaultsChange={setDefaults}
      />
      {tabs.length > 0 ? (
        <ProjectView
          active={overlay === "project"}
          initialWorkspace={tabs[0]?.initialForm.workspacePath ?? ""}
          baseForm={resolveForm(activeForm ?? DEFAULT_TAB, defaults)}
          defaults={defaults}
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
          active={overlay === null && tab.id === activeId}
          catalogs={accounts.catalogs}
          connections={connections}
          defaults={defaults}
          move={links.move}
          onEditConnection={editConnection}
          onSnapshot={rememberSnapshot}
        />
      ))}
    </div>
  );
}
