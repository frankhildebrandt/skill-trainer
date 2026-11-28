import { useEffect, useRef, useState } from "react";
import { isSignInProvider, restoreProvider } from "@shared/provider";
import { DEFAULT_SETTINGS } from "@shared/settings";
import type { FormState } from "@shared/types";
import { AppHeader } from "./AppHeader";
import { AuthPill } from "./AuthPill";
import { Backdrop } from "./Backdrop";
import { useI18n } from "./i18n";
import { sameSnapshot, type TabSnapshot } from "./tab-snapshot";
import { TrainingSession } from "./TrainingSession";
import { TrainingTabs, type TrainingTab } from "./TrainingTabs";
import { useProviderCatalogs } from "./useProviderCatalogs";

/** A new training tab with its own copy of the form it starts from. */
function newTrainingTab(ordinal: number, form: FormState): TrainingTab {
  return { id: crypto.randomUUID(), ordinal, initialForm: structuredClone(form) };
}

/**
 * The main window: global training tabs, each a TrainingSession that keeps running while
 * hidden, and the title bar with the active tab's provider account.
 */
export function App() {
  const { locale, setLocale, t, saveError } = useI18n();
  const api = window.trainer;
  const accounts = useProviderCatalogs(api);
  const [tabs, setTabs] = useState<TrainingTab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, TabSnapshot>>({});
  const ordinals = useRef(0);

  useEffect(() => {
    if (!api) return;
    let cancelled = false;
    const open = (form: FormState) => {
      if (cancelled) return;
      const tab = newTrainingTab(++ordinals.current, form);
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
  const activeForm = (activeId && snapshots[activeId]?.form) || tabs.find((tab) => tab.id === activeId)?.initialForm;
  const provider = restoreProvider(activeForm?.provider);
  const signInProvider = isSignInProvider(provider.kind) ? provider.kind : null;

  function rememberSnapshot(snapshot: TabSnapshot) {
    setSnapshots((prev) => (sameSnapshot(prev[snapshot.id], snapshot) ? prev : { ...prev, [snapshot.id]: snapshot }));
  }

  function addTab() {
    const source = (activeId && snapshots[activeId]?.form) || tabs.find((tab) => tab.id === activeId)?.initialForm || DEFAULT_SETTINGS;
    const tab = newTrainingTab(++ordinals.current, source);
    setTabs((prev) => [...prev, tab]);
    setActiveId(tab.id);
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
        const form = snapshots[id]?.form ?? prev[index]?.initialForm ?? DEFAULT_SETTINGS;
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
        tabs={<TrainingTabs tabs={tabs} snapshots={snapshots} activeId={activeId} onSelect={setActiveId} onClose={closeTab} onAdd={addTab} />}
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
      {tabs.map((tab) => (
        <TrainingSession
          key={tab.id}
          sessionId={tab.id}
          ordinal={tab.ordinal}
          initialForm={tab.initialForm}
          active={tab.id === activeId}
          catalogs={accounts.catalogs}
          onSnapshot={rememberSnapshot}
        />
      ))}
    </div>
  );
}
