import { useRef, useState } from "react";
import { estimateSession } from "@shared/estimate";
import type { Locale, Translate } from "@shared/i18n";
import { connectionFor, ensureConnection } from "@shared/connection";
import { isSignInProvider, type ProviderKind } from "@shared/provider";
import { skillPathForWorkspace } from "@shared/project-skill";
import { settingsFromForm } from "@shared/settings";
import { resolveRequest } from "@shared/train-request";
import type { Connection, FormState, ModelOption } from "@shared/types";
import { usageTotals, type TokenUsage } from "@shared/usage";
import { AgentPane } from "./AgentPane";
import { messageOf } from "./format";
import { HistoryFeed } from "./HistoryFeed";
import { useI18n } from "./i18n";
import { skillLabel } from "./labels";
import { isLive } from "./live-run";
import { bundleChanged } from "./report";
import { ResizeHandle, usePaneSizes } from "./ResizeHandle";
import { SessionPanel } from "./SessionPanel";
import { viewUsage } from "./session-view";
import type { TabSnapshot } from "./tab-snapshot";
import { TrainerForm } from "./TrainerForm";
import { trainingLabel, trainingStatus } from "./training-status";
import { useAgentTabs } from "./useAgentTabs";
import { useDefaultModels } from "./useDefaultModels";
import { foundSkills, skillListFailed, useProjectSkills } from "./useProjectSkills";
import type { ProviderCatalogs } from "./useProviderCatalogs";
import { useRunClock } from "./useRunClock";
import { useSessionEvents } from "./useSessionEvents";
import { useSkillInfo } from "./useSkillInfo";
import { useStickToBottom } from "./useStickToBottom";
import { useTabSnapshot } from "./useTabSnapshot";
import { usageSummary } from "./usage-format";

const NO_MODELS: ModelOption[] = [];

type Notice = string | { skillPath: string; backupPath: string | null; stateNote: string | null } | null;

/**
 * One training tab: the settings form, the session history and the agent pane. It owns the
 * form and its session; the global tab bar only sees the snapshots it reports. Both roles
 * use the same app-wide connection; edits to it reach every tab that uses it.
 */
export function TrainingSession({
  sessionId,
  ordinal,
  initialForm,
  active,
  catalogs,
  connections,
  onConnectionChange,
  onSnapshot,
}: {
  sessionId: string;
  ordinal: number;
  initialForm: FormState;
  active: boolean;
  catalogs: ProviderCatalogs;
  connections: Connection[];
  onConnectionChange: (connection: Connection) => void;
  onSnapshot: (snapshot: TabSnapshot) => void;
}) {
  const { locale, t } = useI18n();
  const api = window.trainer;
  const [form, setForm] = useState<FormState>(initialForm);
  const provider = connectionFor(connections, form.target.connectionId);
  const catalog = isSignInProvider(provider.kind) ? catalogs[provider.kind] : undefined;
  const models = catalog?.models ?? NO_MODELS;
  const skillInfo = useSkillInfo(api, form.skillPath, form.workflow);
  const skillName = skillInfo ? skillLabel(skillInfo, t) : null;
  const [projectSkills, setProjectSkills] = useProjectSkills(api, form.workspacePath, t, setForm);
  const [running, setRunning] = useState(false);
  const [deriving, setDeriving] = useState(false);
  const [view, dispatch] = useSessionEvents(api, sessionId);
  const [notice, setNotice] = useState<Notice>(null);
  const agents = useAgentTabs();
  const agentScroll = useStickToBottom();
  const now = useRunClock(view.runs);
  const starting = useRef(false);
  const deriveGen = useRef(0);
  const layoutRef = useRef<HTMLDivElement>(null);
  const panes = usePaneSizes(layoutRef);

  useDefaultModels(models, provider.id, running || deriving, setForm);
  const liveCount = view.runs.filter((run) => isLive(run)).length;
  const tabState = trainingStatus(running, view.phase, view.summary, liveCount, locale, t);
  useTabSnapshot({ id: sessionId, label: trainingLabel(form, ordinal, skillName, t), status: tabState.status, tone: tabState.tone, running, form }, onSnapshot);
  const estimate = estimateSession(form);

  if (!api) return null;

  const note = (text: string) => dispatch({ type: "note", text });

  /** Moves both roles to the first connection of the kind, creating it from the preset if needed. */
  function changeProvider(next: ProviderKind) {
    deriveGen.current += 1;
    const { connection } = ensureConnection(connections, next);
    if (!connections.includes(connection)) onConnectionChange(connection);
    const model = isSignInProvider(next) ? catalogs[next].models[0]?.id ?? "" : "";
    const role = { connectionId: connection.id, model };
    setForm((prev) => ({ ...prev, target: role, optimizer: role }));
  }

  async function chooseSkill() {
    const picked = await api.pickSkill();
    if (picked) setForm((prev) => ({ ...prev, skillPath: picked }));
  }

  async function chooseDestination() {
    const picked = await api.pickSkillDestination();
    if (picked) setForm((prev) => ({ ...prev, skillPath: picked }));
  }

  async function chooseFolder() {
    const picked = await api.pickFolder();
    if (!picked) return;
    try {
      const skills = await api.listProjectSkills(picked);
      setProjectSkills(foundSkills(skills, t));
      setForm((prev) => ({
        ...prev,
        workspacePath: picked,
        skillPath: prev.workflow === "create" ? prev.skillPath : skillPathForWorkspace(prev.skillPath, prev.workspacePath, skills),
      }));
    } catch (err) {
      setProjectSkills(skillListFailed(err));
      setForm((prev) => ({ ...prev, workspacePath: picked }));
    }
  }

  async function pickRun() {
    if (!form.workspacePath.trim()) {
      note(t("app.chooseProject"));
      return;
    }
    try {
      const prompt = await api.pickCursorRun(form.workspacePath);
      if (prompt) setForm((prev) => ({ ...prev, task: prompt }));
    } catch (err) {
      note(messageOf(err));
    }
  }

  async function deriveFields() {
    const skillPath = form.skillPath.trim();
    const fineTune = form.workflow === "train" || form.trainAfterDraft;
    const model = (fineTune ? form.target.model : form.optimizer.model).trim();
    if (!skillPath || form.workflow === "create") {
      note(t("runner.chooseSkill"));
      return;
    }
    if (!model) {
      note(t("runner.noModel"));
      return;
    }
    const generation = ++deriveGen.current;
    setDeriving(true);
    const label = models.find((item) => item.id === model)?.label ?? model;
    note(t("runner.readingSkill", { model: label }));
    try {
      const fields = await api.deriveSkillFields(skillPath, model, provider);
      if (generation !== deriveGen.current) return;
      setForm((prev) => ({ ...prev, skillBrief: fields.goal, task: fields.task }));
      note(fieldsFilledNote(fields.usage, t, locale));
    } catch (err) {
      if (generation !== deriveGen.current) return;
      note(messageOf(err));
    } finally {
      if (generation === deriveGen.current) setDeriving(false);
    }
  }

  async function saveScenario() {
    try {
      const saved = await api.saveScenario(settingsFromForm(connections, form));
      note(t("project.scenarioSaved", { id: saved.scenarioId, path: saved.manifestPath }));
    } catch (err) {
      note(messageOf(err));
    }
  }

  async function start() {
    if (starting.current || deriving) return;
    starting.current = true;
    setRunning(true);
    setNotice(null);
    dispatch({ type: "reset" });
    agents.reset();
    try {
      await api.start(resolveRequest(form, connections), sessionId);
    } catch (err) {
      note(messageOf(err));
      dispatch({ type: "phase", phase: "ready" });
    } finally {
      starting.current = false;
      setRunning(false);
    }
  }

  async function writeBack() {
    setNotice(null);
    try {
      setNotice(await api.writeBack(sessionId));
    } catch (err) {
      setNotice(messageOf(err));
    }
  }

  function openAgent(runId: string) {
    agents.open(runId);
    agentScroll.stick();
  }

  const summary = view.summary;
  return (
    <div className="workspace" hidden={!active}>
      <div
        className="layout"
        ref={layoutRef}
        style={{ gridTemplateColumns: `${panes.sizes.panel}px 1px ${panes.sizes.feed}px 1px minmax(0, 1fr)` }}
      >
        <SessionPanel
          estimate={estimate}
          runBudget={form.runBudget}
          usage={usageTotals(viewUsage(view.runs)).total}
          running={running}
          deriving={deriving}
          phase={view.phase}
          onStart={() => void start()}
          onCancel={() => void api.cancel(sessionId)}
        >
          <TrainerForm
            form={form}
            connection={provider}
            onConnectionChange={onConnectionChange}
            running={running}
            models={models}
            modelError={catalog?.error}
            skillName={skillName}
            projectSkills={projectSkills.skills}
            skillsNote={projectSkills.note}
            onChange={setForm}
            onProviderChange={changeProvider}
            onChooseSkill={() => void chooseSkill()}
            onChooseDestination={() => void chooseDestination()}
            onChooseFolder={() => void chooseFolder()}
            onPickRun={() => void pickRun()}
            onDerive={() => void deriveFields()}
            onSaveScenario={() => void saveScenario()}
            deriving={deriving}
          />
        </SessionPanel>

        <ResizeHandle
          label={t("app.settingsWidth")}
          value={panes.sizes.panel}
          min={panes.limits.panel.min}
          max={panes.limits.panel.max}
          initial={panes.limits.panel.initial}
          onChange={panes.setPanel}
        />

        <HistoryFeed
          view={view}
          openRun={agents.openRun}
          now={now}
          improved={summary ? bundleChanged(summary) : false}
          notice={noticeText(notice, t)}
          onOpenAgent={openAgent}
          onApply={() => void writeBack()}
          onOpenSession={(sessionDir) => void api.openPath(sessionDir)}
        />

        <ResizeHandle
          label={t("app.historyWidth")}
          value={panes.sizes.feed}
          min={panes.limits.feed.min}
          max={panes.limits.feed.max}
          initial={panes.limits.feed.initial}
          onChange={panes.setFeed}
        />

        <AgentPane
          runs={view.runs}
          tabs={agents.tabs}
          openRun={agents.openRun}
          now={now}
          scroll={agentScroll}
          onSelect={agents.select}
          onClose={agents.close}
          onOpenPath={(target) => void api.openPath(target)}
        />
      </div>
    </div>
  );
}

/** The note after "fill with model", with the analysis' usage when the provider reported it. */
function fieldsFilledNote(usage: TokenUsage | undefined, t: Translate, locale: Locale): string {
  const filled = t("runner.fieldsFilled");
  return usage ? `${filled} ${t("usage.analysis", { usage: usageSummary(usage, t, locale) })}` : filled;
}

/** The report's notice: an error text, or where the skill was saved and backed up, plus the note about the training state. */
function noticeText(notice: Notice, t: Translate): string | null {
  if (typeof notice === "string" || !notice) return notice;
  const backup = notice.backupPath ? t("app.backup", { path: notice.backupPath }) : "";
  return [t("app.applied", { path: notice.skillPath }), backup, notice.stateNote ?? ""].filter(Boolean).join(" ");
}
