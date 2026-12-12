import type { ReactNode } from "react";

/** A fixed-height panel whose content scrolls inside it, so long lists never stretch the page. */
export function ScrollPanel({ title, footer, children }: { title?: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex h-96 flex-col rounded-xs border border-line-700 bg-ink-900">
      {title && <h2 className="border-b border-line-700 px-4 py-3 font-display text-sm text-text-300">{title}</h2>}
      <div data-testid="scroll-body" className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </div>
      {footer && <div className="border-t border-line-700 px-4 py-2">{footer}</div>}
    </section>
  );
}
