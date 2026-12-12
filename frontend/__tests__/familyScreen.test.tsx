import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { FamilyScreen } from "@/screens/FamilyScreen";
import { useUiStore } from "@/store/uiStore";
import { MEMBER, fakeApi, fakeFamily, page, renderWith } from "./helpers/services";

describe("FamilyScreen", () => {
  beforeEach(() => useUiStore.setState({ toasts: [] }));

  it("lists members with their role and what Raksha does for them", async () => {
    renderWith(<FamilyScreen />, fakeApi(() => page([MEMBER])));
    expect(await screen.findByText("fisherman")).toBeInTheDocument();
    expect(screen.getAllByText("Earns for the family. Weather cover protects their income.").length).toBeGreaterThan(0);
  });

  it("previews the new member, picks the role from a tile and adds them", async () => {
    const useFamily = fakeFamily();
    const api = fakeApi((path) => (path === "POST /members" ? { ...MEMBER, id: 4, name: "Sita Das", role: "elder" } : page([])));
    renderWith(<FamilyScreen />, api, useFamily);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Sita Das" } });
    expect(screen.getByText("SD")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Elder/ }));
    expect(screen.getByRole("radio", { name: /Elder/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Add member" }));
    await waitFor(() => expect(useFamily.getState().refresh).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith("/members", { name: "Sita Das", role: "elder", phone: null, occupation: null });
    expect(useUiStore.getState().toasts[0].message).toBe("Sita Das added.");
  });
});
