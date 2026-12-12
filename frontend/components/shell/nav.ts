import type { IconName } from "@/components/shell/icons";

export const NAV: readonly { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/shield", label: "Scam Shield", icon: "shield" },
  { href: "/cover", label: "Cover", icon: "cover" },
  { href: "/wallet", label: "Wallet", icon: "wallet" },
  { href: "/family", label: "Family", icon: "family" },
  { href: "/info", label: "Info", icon: "info" },
];

export const isActive = (pathname: string | null, href: string): boolean =>
  pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** Page title shown in the top bar for a path. */
export const titleFor = (pathname: string | null): string =>
  NAV.find((item) => isActive(pathname, item.href))?.label ?? "Raksha";
