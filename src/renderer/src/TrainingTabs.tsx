import type { TabAssignment } from "@shared/types";
import { useI18n } from "./i18n";
import { CloseIcon, FolderIcon, PlusIcon } from "./icons";
import type { TabSnapshot } from "./tab-snapshot";

/** A training tab of the window; its contents live in TrainingSession. */
export interface TrainingTab {
  id: string;
  ordinal: number;
  initialForm: TabAssignment;
}

/**
 * The global tab bar: the project view first, then one tab per training with its live status,
 * plus a button for a new one. While the project view is open, no training tab is selected.
 */
export function TrainingTabs({
  tabs,
  snapshots,
  activeId,
  projectOpen,
  onSelect,
  onOpenProject,
  onClose,
  onAdd,
}: {
  tabs: TrainingTab[];
  snapshots: Record<string, TabSnapshot>;
  activeId: string | null;
  projectOpen: boolean;
  onOpenProject: () => void;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onAdd: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="global-tabs" role="tablist" aria-label={t("app.trainings")}>
      <button type="button" className={projectOpen ? "project-tab on" : "project-tab"} role="tab" aria-selected={projectOpen} onClick={onOpenProject}>
        <FolderIcon />
        <span className="project-tab-label">{t("project.tab")}</span>
      </button>
      {tabs.map((tab) => {
        const snapshot = snapshots[tab.id];
        const selected = !projectOpen && tab.id === activeId;
        const tone = snapshot?.tone ?? "idle";
        const label = snapshot?.label ?? t("app.trainingNumber", { n: tab.ordinal });
        const status = snapshot?.status ?? t("app.ready");
        return (
          <div key={tab.id} className={`global-tab ${tone}${selected ? " on" : ""}`}>
            <button
              type="button"
              className="global-tab-main"
              role="tab"
              aria-selected={selected}
              title={`${label} · ${status}`}
              onClick={() => onSelect(tab.id)}
            >
              <span className="global-tab-mark" aria-hidden="true" />
              <span className="global-tab-copy">
                <span className="global-tab-label">{label}</span>
                <span className="global-tab-status">{status}</span>
              </span>
            </button>
            <button type="button" className="global-tab-x" aria-label={t("app.closeLabel", { label })} title={t("app.close")} onClick={() => onClose(tab.id)}>
              <CloseIcon />
            </button>
          </div>
        );
      })}
      <div className="global-tabs-end">
        <button type="button" className="global-tab-add" onClick={onAdd} aria-label={t("app.addTraining")} title={t("app.addTraining")}>
          <PlusIcon />
          <span className="global-tab-add-label">{t("app.training")}</span>
        </button>
      </div>
    </div>
  );
}
