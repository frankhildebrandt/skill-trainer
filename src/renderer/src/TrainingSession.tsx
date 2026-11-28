import { useRef, useState } from "react";
import { estimateSession } from "@shared/estimate";
import type { Locale, Translate } from "@shared/i18n";
import { connectionFor } from "@shared/connection";
import { skillPathForWorkspace } from "@shared/project-skill";
import { resolveForm, settingsFile } from "@shared/settings";
import { resolveRequest } from "@shared/train-request";
import type { Connection, TabAssignment, TrainingDefaults } from "@shared/types";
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
import { defaultCandidates } from "./role-catalog";
import { assignConnection, deriveRole, type ConnectionMove, type RoleName } from "./role-form";
import { useConnectionMove } from "./useConnectionMove";
import { useDefaultModel } from "./useDefaultModel";
import { foundSkills, skillListFailed, useProjectSkills } from "./useProjectSkills";
import type { ProviderCatalogs } from "./useProviderCatalogs";
import { useRoleCatalogs } from "./useRoleCatalogs";
import { useRunClock } from "./useRunClock";
import { useSessionEvents } from "./useSessionEvents";
import { useSkillInfo } from "./useSkillInfo";
import { useStickToBottom } from "./useStickToBottom";
import { useTabSnapshot } from "./useTabSnapshot";
import { usageSummary } from "./usage-format";

type Notice = string | { skillPath: string; backupPath: string | null; stateNote: string | null } | null;

/**
 * One training tab: the form, the session history and the agent pane. It owns its assignment
 * and its session; the global tab bar only sees the snapshots it reports. Each role refers to
 * an app-wide connection, and the training values are the app-wide defaults with the tab's
 * overrides. When the settings page removes a connection, `move` names its replacement.
 */
export function TrainingSession({
  sessionId,
  ordinal,
  initialForm,
  active,
  catalogs,
  connections,
  defaults,
  move,
  onEditConnection,
  onSnapshot,
}: {
  sessionId: string;
  ordinal: number;
  initialForm: TabAssignment;
  active: boolean;
  catalogs: ProviderCatalogs;
  connections: Connection[];
  defaults: TrainingDefaults;
  move: ConnectionMove | null;
  onEditConnection: (connectionId: string) => void;
  onSnapshot: (snapshot: TabSnapshot) => void;
}) {
  const { locale, t } = useI18n();
  const api = window.trainer;
  const [form, setForm] = useState<TabAssignment>(initialForm);
  const resolved = resolveForm(form, defaults);
  const roleConnections: Record<RoleName, Connection> = {
    target: connectionFor(connections, form.target.connectionId),
    optimizer: connectionFor(connections, form.optimizer.connectionId),
  };
  const roleCatalogs = useRoleCatalogs(roleConnections.target, roleConnections.optimizer, catalogs);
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

  useDefaultModel("target", defaultCandidates(roleCatalogs.target), roleConnections.target.id, running || deriving, setForm);
  useDefaultModel("optimizer", defaultCandidates(roleCatalogs.optimizer), roleConnections.optimizer.id, running || deriving, setForm);
  const liveCount = view.runs.filter((run) => isLive(run)).length;
  const tabState = trainingStatus(running, view.phase, view.summary, liveCount, locale, t);
  useTabSnapshot({ id: sessionId, label: trainingLabel(form, ordinal, skillName, t), status: tabState.status, tone: tabState.tone, running, form }, onSnapshot);
  const estimate = estimateSession(resolved);
  useConnectionMove(move, setForm);

  if (!api) return null;

  const note = (text: string) => dispatch({ type: "note", text });

  /**
   * Moves a role to another connection. The model stays when the provider kind does; otherwise
   * it is cleared and a sign-in provider's catalog fills it in. An optimizer on the target
   * model's connection moves along with the target model.
   */
  function selectConnection(role: RoleName, connectionId: string) {
    deriveGen.current += 1;
    const sameKind = connectionFor(connections, connectionId).kind === roleConnections[role].kind;
    setForm((prev) => assignConnection(prev, role, connectionId, sameKind ? prev[role].model : ""));
  }

  /** Puts the optimizer back on the target model's connection, starting from the target model. */
  function followTarget() {
    deriveGen.current += 1;
    setForm((prev) => ({ ...prev, optimizer: { ...prev.target } }));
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
    const role = deriveRole(form);
    const model = form[role].model.trim();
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
    const label = roleCatalogs[role].models.find((item) => item.id === model)?.label ?? model;
    note(t("runner.readingSkill", { model: label }));
    try {
      const fields = await api.deriveSkillFields(skillPath, model, roleConnections[role]);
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
      const saved = await api.saveScenario(settingsFile(connections, defaults, form));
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
      await api.start(resolveRequest(resolved, connections), sessionId);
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
          runBudget={resolved.runBudget}
          usage={usageTotals(viewUsage(view.runs)).total}
          running={running}
          deriving={deriving}
          phase={view.phase}
          onStart={() => void start()}
          onCancel={() => void api.cancel(sessionId)}
        >
          <TrainerForm
            form={form}
            defaults={defaults}
            connections={connections}
            roles={{
              target: { connection: roleConnections.target, catalog: roleCatalogs.target },
              optimizer: { connection: roleConnections.optimizer, catalog: roleCatalogs.optimizer },
            }}
            running={running}
            skillName={skillName}
            projectSkills={projectSkills.skills}
            skillsNote={projectSkills.note}
            onChange={setForm}
            onConnectionSelect={selectConnection}
            onFollowTarget={followTarget}
            onEditConnection={onEditConnection}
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
