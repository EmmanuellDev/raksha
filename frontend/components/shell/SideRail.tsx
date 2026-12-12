"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { Icon } from "@/components/shell/icons";
import { isActive, NAV } from "@/components/shell/nav";

/** Floating icon rail on wide screens; a floating dock at the bottom on phones. */
export function SideRail({ onLogout }: { onLogout: () => void }) {
  return (
    <nav aria-label="Sections" className="dash-glass fixed inset-y-4 left-4 z-30 hidden w-16 flex-col items-center justify-between rounded-3xl py-4 lg:flex">
      <Link href="/" aria-label="Raksha home" className="rounded-2xl p-1.5">
        <Image src="/logo.svg" alt="" width={32} height={32} priority />
      </Link>
      <Suspense fallback={<Items pathname={null} vertical />}>
        <CurrentItems vertical />
      </Suspense>
      <button type="button" onClick={onLogout} aria-label="Log out" className="dash-rail-item group relative">
        <Icon name="logout" />
        <span className="dash-tip">Log out</span>
      </button>
    </nav>
  );
}

export function BottomDock() {
  return (
    <nav aria-label="Sections" className="dash-glass fixed inset-x-4 bottom-4 z-30 rounded-full px-2 py-2 lg:hidden">
      <Suspense fallback={<Items pathname={null} vertical={false} />}>
        <CurrentItems vertical={false} />
      </Suspense>
    </nav>
  );
}

/** The current path is only known at request time, so the highlighted item streams in behind Suspense. */
function CurrentItems({ vertical }: { vertical: boolean }) {
  return <Items pathname={usePathname()} vertical={vertical} />;
}

function Items({ pathname, vertical }: { pathname: string | null; vertical: boolean }) {
  return (
    <ul className={vertical ? "flex flex-col gap-2" : "flex items-center justify-around"}>
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link href={item.href} aria-current={active ? "page" : undefined} aria-label={item.label}
              className={`dash-rail-item group relative ${active ? "dash-rail-active" : ""}`}>
              <Icon name={item.icon} />
              {vertical && <span className="dash-tip">{item.label}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
