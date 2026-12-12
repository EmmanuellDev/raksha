"use client";

import { useState, type FormEvent } from "react";

import { PagedList } from "@/components/PagedList";
import { usePaged } from "@/components/usePaged";
import { order } from "@/components/dash/parts";
import { initials } from "@/components/shell/FamilyRail";
import { Icon, type IconName } from "@/components/shell/icons";
import { fieldClass, labelClass, mutedClass, primaryButtonClass } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { Member, MemberCreate, MemberRole } from "@/types/api";

const ROLE_LABEL: Record<MemberRole, string> = { elder: "Elder", earner: "Earner" };
/** What Raksha does for each role, shown on the role tiles and under each member. */
const ROLE_INFO: Record<MemberRole, { icon: IconName; help: string }> = {
  earner: { icon: "cover", help: "Earns for the family. Weather cover protects their income." },
  elder: { icon: "shield", help: "Scam Shield checks the calls they get." },
};
const avatarClass = (role: MemberRole) => (role === "elder" ? "dash-avatar-elder" : "dash-avatar-earner");

/** Family members: the people calls are checked for and cover is bought for. Occupation affects weather prices.
 *  The add form previews the new member's avatar as it is filled in. */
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
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <div className="dash-in" style={order(1)}>
        <PagedList
          title="Members"
          paged={members}
          empty="No members yet. Add the people you want to protect."
          render={(m) => (
            <div className="shield-row flex items-center gap-4">
              <span className={`dash-avatar h-12 w-12 text-sm ${avatarClass(m.role)}`}>{initials(m.name)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-text-100">{m.name}</p>
                <p className={mutedClass}>{[m.occupation, m.phone].filter(Boolean).join(" · ") || "—"}</p>
                <p className="mt-0.5 text-xs text-text-500">{ROLE_INFO[m.role].help}</p>
              </div>
              <span className="dash-chip"><Icon name={ROLE_INFO[m.role].icon} className="h-3.5 w-3.5" />{ROLE_LABEL[m.role]}</span>
            </div>
          )}
        />
      </div>
      <form onSubmit={onSubmit} className="dash-card dash-in shield-studio flex flex-col gap-5 p-6" style={order(2)}>
        <header className="flex items-center gap-4">
          <span aria-hidden className={`dash-avatar family-preview ${avatarClass(form.role)}`}>
            {form.name.trim() ? initials(form.name) : <Icon name="plus" className="h-6 w-6" />}
          </span>
          <div>
            <h2 className="text-xl font-semibold text-text-100">Add a member</h2>
            <p className={mutedClass}>{form.name.trim() || "Someone to protect"}{form.occupation ? ` · ${form.occupation}` : ""}</p>
          </div>
        </header>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Name</span>
          <input className={fieldClass} required maxLength={120} value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <div role="radiogroup" aria-label="Role" className="grid grid-cols-2 gap-2">
          {(["earner", "elder"] as const).map((role) => (
            <button key={role} type="button" role="radio" aria-checked={form.role === role}
              onClick={() => setForm({ ...form, role })} className={`family-role ${form.role === role ? "family-role-on" : ""}`}>
              <Icon name={ROLE_INFO[role].icon} className="h-5 w-5" />
              <span className="font-semibold text-text-100">{ROLE_LABEL[role]}</span>
              <span className="text-xs text-text-300">{ROLE_INFO[role].help}</span>
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Occupation (optional)</span>
          <input className={fieldClass} maxLength={80} placeholder="e.g. fisherman, farmer, vendor" value={form.occupation ?? ""}
            onChange={(e) => setForm({ ...form, occupation: e.target.value || null })} />
          <span className="text-xs text-text-500">Outdoor and sea-going work pays a little more for weather cover.</span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Phone (optional, with country code)</span>
          <input className={fieldClass} type="tel" pattern="^\+[1-9]\d{7,14}$" placeholder="+91…" value={form.phone ?? ""}
            onChange={(e) => setForm({ ...form, phone: e.target.value || null })} />
        </label>
        <button type="submit" disabled={busy || !form.name.trim()} className={`${primaryButtonClass} rounded-full`}>
          {busy ? "Adding…" : "Add member"}
        </button>
      </form>
    </div>
  );
}
