"use client";

import { useEffect, useState } from "react";

import { BasicsSections } from "@/components/info/basics";
import { MoneySections, RulesSections } from "@/components/info/money";
import type { Rules } from "@/components/info/rules";
import { useActiveTopic } from "@/components/info/useActiveTopic";
import { describeError } from "@/lib/describeError";
import { useServices } from "@/lib/apiContext";

export const TOPICS = [
  { id: "about", label: "What Raksha is" },
  { id: "start", label: "Getting started" },
  { id: "home", label: "Home" },
  { id: "shield", label: "Scam Shield" },
  { id: "cover", label: "Cover" },
  { id: "wallet", label: "Wallet" },
  { id: "family", label: "Family" },
  { id: "safety", label: "Safety score" },
  { id: "languages", label: "Languages and voice" },
  { id: "privacy", label: "Privacy and safety" },
  { id: "glossary", label: "Glossary" },
] as const;
const TOPIC_IDS = TOPICS.map((t) => t.id);

/** In-app documentation: how to use each page and what every number and badge means. Configured values (score
 *  steps, discounts, limits, languages) are read from GET /info/rules, so the notes match the running backend. */
export function InfoScreen() {
  const { api, useFamily, recordMaxSeconds } = useServices();
  const family = useFamily((s) => s.family);
  const [rules, setRules] = useState<Rules | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<Rules>("/info/rules").then(setRules).catch((err: unknown) => setError(describeError(err)));
  }, [api]);

  const active = useActiveTopic(TOPIC_IDS, rules !== null && family !== null);

  if (error) return <p className="text-danger-500">{error}</p>;
  if (!rules || !family) return <p className="text-text-500">Loading…</p>;
  const props = { rules, family, recordMaxSeconds };
  return (
    <div className="grid gap-6 lg:grid-cols-[12rem_1fr]">
      <nav aria-label="Topics" className="dash-in info-toc-rail lg:sticky lg:self-start">
        <ul className="info-toc-list flex flex-wrap gap-2 lg:flex-col lg:gap-0">
          {TOPICS.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.id}`}
                className="info-toc"
                aria-current={active === t.id ? "location" : undefined}
              >
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="dash-in flex min-w-0 flex-col gap-4">
        <BasicsSections {...props} />
        <MoneySections {...props} />
        <RulesSections {...props} />
      </div>
    </div>
  );
}
