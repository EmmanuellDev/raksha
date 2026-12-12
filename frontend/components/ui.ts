/** Shared class names so every control, panel and button looks the same (Dusk Dune tokens only). */
export const fieldClass =
  "w-full rounded-xs border border-line-700 bg-ink-850 px-3 py-2.5 text-text-100 placeholder:text-text-500 " +
  "focus:border-ember-500 focus:outline-none disabled:opacity-60";
export const labelClass = "text-sm font-medium text-text-300";
export const primaryButtonClass =
  "w-full rounded-xs bg-ember-500 px-4 py-2.5 font-semibold text-ink-950 transition-colors hover:bg-ember-600 " +
  "disabled:cursor-not-allowed disabled:bg-ink-800 disabled:text-text-500";
export const inlinePrimaryButtonClass =
  "rounded-xs bg-ember-500 px-4 py-2 font-semibold text-ink-950 transition-colors hover:bg-ember-600 " +
  "disabled:cursor-not-allowed disabled:bg-ink-800 disabled:text-text-500";
export const secondaryButtonClass =
  "rounded-xs border border-line-700 bg-ink-800 px-4 py-2 text-text-100 hover:border-text-500 " +
  "disabled:cursor-not-allowed disabled:opacity-50";
export const linkClass = "text-ember-300 underline-offset-4 hover:underline";
export const panelClass = "rounded-xs border border-line-700 bg-ink-900 p-5";
export const headingClass = "font-display text-xl text-text-100";
export const mutedClass = "text-sm text-text-500";

export const rupees = (amount: number): string => `₹${Math.round(amount).toLocaleString("en-IN")}`;
export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
