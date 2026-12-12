"use client";

import { useState, type FormEvent } from "react";

import { PagedList } from "@/components/PagedList";
import { usePaged } from "@/components/usePaged";
import { fieldClass, headingClass, inlinePrimaryButtonClass, labelClass, mutedClass, panelClass } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { Member, MemberCreate, MemberRole } from "@/types/api";

const ROLE_LABEL: Record<MemberRole, string> = { elder: "Elder", earner: "Earner" };

/** Family members: the people calls are checked for and cover is bought for. Occupation affects weather prices. */
export function FamilyScreen() {
  const { api, useFamily } = useServices();
  const family = useFamily((s) => s.family);
  const refresh = useFamily((s) => s.refresh);
  const notify = useUiStore((s) => s.notify);
  const notifyError = useUiStore((s) => s.notifyError);
  const members = usePaged<Member>(family ? `/families/${family.id}/members` : null);
  const [form, setForm] = useState<MemberCreate>({ name: "", role: "earner", phone: null, occupation: null });
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post<Member>("/members", form);
      notify("success", `${form.name} added.`);
      setForm({ name: "", role: "earner", phone: null, occupation: null });
      members.reload();
      await refresh();
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <PagedList
        title="Members"
        paged={members}
        empty="No members yet. Add the people you want to protect."
        render={(m) => (
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{m.name}</p>
              <p className={mutedClass}>{[m.occupation, m.phone].filter(Boolean).join(" · ") || "—"}</p>
            </div>
            <span className="text-sm text-text-300">{ROLE_LABEL[m.role]}</span>
          </div>
        )}
      />
      <form onSubmit={onSubmit} className={`${panelClass} flex flex-col gap-4`}>
        <h2 className={headingClass}>Add a member</h2>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Name</span>
          <input
            className={fieldClass}
            required
            maxLength={120}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Role</span>
          <select
            className={fieldClass}
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as MemberRole })}
          >
            <option value="earner">Earner</option>
            <option value="elder">Elder</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Occupation (optional)</span>
          <input
            className={fieldClass}
            maxLength={80}
            placeholder="e.g. fisherman, farmer, vendor"
            value={form.occupation ?? ""}
            onChange={(e) => setForm({ ...form, occupation: e.target.value || null })}
          />
          <span className={mutedClass}>Outdoor and sea-going work pays a little more for weather cover.</span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Phone (optional, with country code)</span>
          <input
            className={fieldClass}
            type="tel"
            pattern="^\+[1-9]\d{7,14}$"
            placeholder="+91…"
            value={form.phone ?? ""}
            onChange={(e) => setForm({ ...form, phone: e.target.value || null })}
          />
        </label>
        <button type="submit" disabled={busy || !form.name.trim()} className={inlinePrimaryButtonClass}>
          {busy ? "Adding…" : "Add member"}
        </button>
      </form>
    </div>
  );
}
