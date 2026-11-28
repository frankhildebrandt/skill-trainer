import { useI18n } from "./i18n";
import { opLabel } from "./labels";
import type { ShownFile, ShownProposal } from "./markdown";
import { MarkdownView } from "./MarkdownView";

/** An optimizer proposal as cards: reasoning, slow lesson, file operations and text edits. */
export function ProposalView({ proposal }: { proposal: ShownProposal }) {
  const { t } = useI18n();
  return (
    <article className="proposal-card">
      <header>{t("app.proposalSummary", { files: t(proposal.files.length === 1 ? "app.oneFile" : "app.files", { count: proposal.files.length }), edits: proposal.edits.length })}</header>
      {proposal.reasoning ? (
        <section>
          <h3>{t("app.reasoning")}</h3>
          <MarkdownView text={proposal.reasoning} />
        </section>
      ) : null}
      {proposal.slow ? (
        <section>
          <h3>{t("app.slow")}</h3>
          <MarkdownView text={proposal.slow} />
        </section>
      ) : null}
      {proposal.files.map((file, index) => (
        <FileView key={`${file.path}-${index}`} file={file} />
      ))}
      {proposal.edits.map((edit, index) => (
        <section className="edit" key={`${edit.op}-${index}`}>
          <h3>{t("app.editInSkill", { operation: opLabel(edit.op, t) })}</h3>
          {edit.why ? <p className="why">{edit.why}</p> : null}
          {edit.target ? <pre className="body">{edit.target}</pre> : null}
          {edit.content ? <pre className="body">{edit.content}</pre> : null}
        </section>
      ))}
    </article>
  );
}

/** One proposed file operation; Markdown bodies render, frontmatter and other files stay raw. */
function FileView({ file }: { file: ShownFile }) {
  const { t } = useI18n();
  const frontmatter = file.path.endsWith(".md") ? file.content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/) : null;
  const body = frontmatter ? file.content.slice(frontmatter[0].length) : file.content;
  return (
    <section className="file">
      <header>
        <code>{opLabel(file.op, t)}</code>
        <span className="path">{file.path}</span>
        {file.executable ? <span>{t("app.executable")}</span> : null}
      </header>
      {file.why ? <p className="why">{file.why}</p> : null}
      {file.op === "delete" ? <p className="why">{t("app.fileDeleted")}</p> : null}
      {frontmatter?.[1] ? <pre className="body">{frontmatter[1]}</pre> : null}
      {body ? (file.path.endsWith(".md") ? <MarkdownView text={body} /> : <pre className="body">{body}</pre>) : null}
    </section>
  );
}
