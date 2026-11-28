import type { ReactNode } from "react";
import { docsUrl, type DocsLink } from "@shared/docs-links";

/** A link to the online documentation; the main process opens it in the system browser. */
export function DocsAnchor({ link, className, title, label, children }: {
  link: DocsLink;
  className?: string;
  title?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <a className={className} href={docsUrl(link)} target="_blank" rel="noreferrer" title={title} aria-label={label}>
      {children}
    </a>
  );
}
