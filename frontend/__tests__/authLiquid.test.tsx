import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import AuthLayout from "@/app/(auth)/layout";
import { STRIP_COUNT, stripDelays } from "@/components/auth/liquid";

describe("liquid welcome panel", () => {
  it("bows the moving edge: middle strips leave first, the ends trail", () => {
    const delays = stripDelays(9, 260);
    const middle = delays[4];
    expect(Math.min(...delays)).toBe(middle);
    expect(delays[0]).toBeGreaterThan(middle);
    expect(delays[8]).toBeGreaterThan(delays[0]); // the tilt: bottom trails a little more than top
    expect(Math.max(...delays)).toBeLessThanOrEqual(260);
    expect(stripDelays(1)).toEqual([0]);
  });

  it("renders the strips and both welcome copies, hidden from screen readers", () => {
    const { container, getByRole } = render(<AuthLayout><form data-auth="login" /></AuthLayout>);
    const strips = container.querySelectorAll("[data-strip]");
    expect(strips).toHaveLength(STRIP_COUNT);
    expect((strips[0] as HTMLElement).style.transitionDelay).toMatch(/ms$/);
    expect(container.querySelector('[data-brand="login"]')?.textContent).toContain("Welcome back");
    expect(container.querySelector('[data-brand="signup"]')?.textContent).toContain("Hello, family");
    expect(container.querySelector('[data-brand="login"]')?.closest("[aria-hidden]")).not.toBeNull();
    expect(getByRole("heading", { name: "Raksha" })).toBeInTheDocument();
  });
});
