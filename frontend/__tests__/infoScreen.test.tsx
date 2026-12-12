import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/info", useRouter: () => ({ replace: vi.fn() }) }));

import { discountFor, languageName, listWords, scamsToMax, type Rules } from "@/components/info/rules";
import { NAV, titleFor } from "@/components/shell/nav";
import { SideRail } from "@/components/shell/SideRail";
import { InfoScreen, TOPICS } from "@/screens/InfoScreen";
import { FAMILY, apiError, fakeApi, renderWith } from "./helpers/services";

const RULES: Rules = {
  safety_score_per_scam: 5,
  safety_score_max: 100,
  safety_discount_pct_per_point: 0.2,
  safety_discount_max_pct: 20,
  max_cover_weeks_of_income: 4,
  policy_term_days: 7,
  wallet_topup_max: 50000,
  languages: ["hi-IN", "en-IN"],
};

describe("rules helpers", () => {
  it("works out the discount, capped, and the scams left to the maximum", () => {
    expect(discountFor(25, RULES)).toBe(5);
    expect(discountFor(150, RULES)).toBe(20);
    expect(scamsToMax(25, RULES)).toBe(15);
    expect(scamsToMax(100, RULES)).toBe(0);
  });

  it("names languages and lists words", () => {
    expect(languageName("or-IN")).toBe("Odia");
    expect(languageName("xx")).toBe("xx");
    expect(listWords(["Hindi", "English", "Odia"])).toBe("Hindi, English and Odia");
    expect(listWords(["Hindi"])).toBe("Hindi");
  });
});

describe("Info navigation", () => {
  it("puts Info after Family and titles the page", () => {
    expect(NAV.map((n) => n.label).slice(-2)).toEqual(["Family", "Info"]);
    expect(titleFor("/info")).toBe("Info");
    render(<SideRail onLogout={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Info" })).toHaveAttribute("aria-current", "page");
  });
});

describe("InfoScreen", () => {
  it("shows every topic with the live rules and the family's own discount", async () => {
    const api = fakeApi((path) => (path === "GET /info/rules" ? RULES : null));
    renderWith(<InfoScreen />, api);
    for (const t of TOPICS) expect(await screen.findByRole("heading", { name: t.label, level: 2 })).toBeInTheDocument();
    expect(screen.getByText(/By 5 points each time Scam Shield gives a scam verdict, up to 100/)).toBeInTheDocument();
    expect(screen.getByText(/takes 0.2% off new quotes, up to 20% off/)).toBeInTheDocument();
    // FAMILY has a safety score of 30: 30 × 0.2% = 6%, and 14 more scams reach 100.
    expect(screen.getByText(/has a score of 30, so new quotes get 6% off\. 14 more scams/)).toBeInTheDocument();
    expect(screen.getByText(/up to ₹50,000 at a time/)).toBeInTheDocument();
    expect(screen.getByText(/Calls are understood in Hindi and English/)).toBeInTheDocument();
    expect(screen.getByText(/start 7-day cover/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Scam Shield" })[0]).toHaveAttribute("href", "#shield");
    expect(FAMILY.safety_score).toBe(30);
  });

  it("says so when the rules can't be loaded", async () => {
    renderWith(<InfoScreen />, fakeApi(() => apiError("SOMETHING_NEW", 500)));
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });
});
