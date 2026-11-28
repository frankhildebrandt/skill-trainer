import type { RunBlock } from "@shared/run-log";
import { useI18n } from "./i18n";
import { BrainIcon } from "./icons";
import { proposalStarted, readProposal } from "./markdown";
import { MarkdownView } from "./MarkdownView";
import { ProposalView } from "./ProposalView";

/**
 * An agent's activity stream. All text blocks together form one reply, shown once: as a
 * proposal card when it parses as one, as a "writing" note while one is being written.
 */
export function StreamBlocks({ blocks }: { blocks: RunBlock[] }) {
  const { t } = useI18n();
  const joined = blocks.filter((block) => block.kind === "text").map((block) => block.text).join("");
  const proposal = readProposal(joined);
  const started = !proposal && proposalStarted(joined);
  let textShown = false;
  return blocks.map((block, index) => {
    if (block.kind !== "text") return <BlockView key={index} block={block} />;
    if (textShown) return null;
    textShown = true;
    if (proposal) return <ProposalView key="proposal" proposal={proposal} />;
    if (started) return <p key="draft" className="note">{t("app.writingProposal")}</p>;
    return <BlockView key={index} block={block} />;
  });
}

/** One block of an agent stream: thinking, reply text, tool call or note. */
function BlockView({ block }: { block: RunBlock }) {
  const { t } = useI18n();
  if (block.kind === "thinking") {
    return (
      <div className="think">
        <BrainIcon />
        <pre className="body">{block.text}</pre>
      </div>
    );
  }
  if (block.kind === "text") {
    const proposal = readProposal(block.text);
    if (proposal) return <ProposalView proposal={proposal} />;
    if (proposalStarted(block.text)) return <p className="note">{t("app.writingProposal")}</p>;
    return <MarkdownView text={block.text} />;
  }
  if (block.kind === "tool") {
    const state = t(block.status === "running" ? "app.running" : block.status === "error" ? "app.error" : "app.finished");
    return (
      <details className="tool">
        <summary>
          <code>{block.name}</code>
          <span>{state}</span>
          {block.detail ? <span className="tool-detail">{block.detail}</span> : null}
        </summary>
        {block.output ? <pre className="body">{block.output}</pre> : null}
      </details>
    );
  }
  return <p className="note">{block.text}</p>;
}
