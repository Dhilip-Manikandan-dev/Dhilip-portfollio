import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import React from "react";

const mockLoaderConfig = vi.hoisted(() => ({ delaySeconds: 0.5 }));
const mockKill = vi.hoisted(() => vi.fn());
const mockCreatePreloaderReveal = vi.hoisted(() =>
  vi.fn((options?: { onRevealStart?: () => void; onComplete?: () => void }) => {
    options?.onRevealStart?.();
    options?.onComplete?.();
    return { kill: mockKill };
  })
);

vi.mock("@/config/site", () => ({
  siteConfig: {
    name: "Dhilip M",
    loader: mockLoaderConfig,
  },
}));

vi.mock("@/lib/animations", () => ({
  PRELOADER_REVEAL_EVENT: "portfolio:preloader-reveal",
  createPreloaderReveal: mockCreatePreloaderReveal,
}));

import { Preloader } from "@/components/ui/Preloader";

describe("Preloader Component", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockCreatePreloaderReveal.mockClear();
    mockKill.mockClear();
    document.body.style.overflow = "";
    mockLoaderConfig.delaySeconds = 0.5;
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = "";
  });

  it("renders nothing when configured delay is 0", () => {
    mockLoaderConfig.delaySeconds = 0;
    const { container } = render(<Preloader />);
    expect(container.firstChild).toBeNull();
  });

  it("reaches 100%, triggers slide-up reveal, dispatches reveal event, and unmounts", async () => {
    const revealListener = vi.fn();
    window.addEventListener("portfolio:preloader-reveal", revealListener);

    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      return window.setTimeout(() => cb(now), 16) as unknown as number;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      window.clearTimeout(id);
    });

    render(<Preloader />);
    expect(screen.getByRole("status", { name: /loading portfolio/i })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    await act(async () => {
      now = 600;
      vi.advanceTimersByTime(16);
    });

    expect(screen.getByText("100%")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    expect(mockCreatePreloaderReveal).toHaveBeenCalledTimes(1);
    expect(revealListener).toHaveBeenCalledTimes(1);
    expect(document.body.style.overflow).toBe("");
    expect(screen.queryByRole("status", { name: /loading portfolio/i })).not.toBeInTheDocument();

    window.removeEventListener("portfolio:preloader-reveal", revealListener);
    vi.restoreAllMocks();
  });
});
