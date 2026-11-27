import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import React from "react";

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => {
    const { fill: _fill, priority: _priority, alt, src, className } = props;
    return <span role="img" aria-label={alt ?? ""} data-src={typeof src === "string" ? src : ""} className={className} />;
  },
}));

vi.mock("gsap", () => ({
  default: {
    fromTo: vi.fn(() => ({ kill: vi.fn() })),
    registerPlugin: vi.fn(),
  },
}));

vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: {},
}));

import { Projects } from "@/components/sections/Projects";

describe("Projects Interactive Showcase Slider", () => {
  it("renders left content with title, app question, Check Now button, and preview thumbnails", () => {
    render(<Projects />);

    expect(
      screen.getByRole("heading", { level: 3, name: "Sri Kaliyammal" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Need a fast Next\.js web app backed by secure PostgreSQL/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /check now/i })
    ).toBeInTheDocument();
    expect(screen.getByText("01 / 06")).toBeInTheDocument();
  });

  it("moves both the main showcase track and small preview thumbnail track on Next and Prev clicks", () => {
    render(<Projects />);

    const mainTrack = screen.getByTestId("project-main-track");
    const thumbTrack = screen.getByTestId("project-thumbnail-track");

    expect(mainTrack.style.transform).toBe("translateX(-0%)");
    expect(thumbTrack.style.transform).toContain("-0");

    fireEvent.click(screen.getByRole("button", { name: "Next project" }));

    expect(
      screen.getByRole("heading", { level: 3, name: "HireZ" })
    ).toBeInTheDocument();
    expect(screen.getByText("02 / 06")).toBeInTheDocument();
    expect(mainTrack.style.transform).toBe("translateX(-100%)");
    expect(thumbTrack.style.transform).toContain("-1");

    fireEvent.click(screen.getByRole("button", { name: "Previous project" }));

    expect(
      screen.getByRole("heading", { level: 3, name: "Sri Kaliyammal" })
    ).toBeInTheDocument();
    expect(screen.getByText("01 / 06")).toBeInTheDocument();
  });

  it("selects a project when clicking its small preview thumbnail and exposes live Check Now link", () => {
    render(<Projects />);

    fireEvent.click(
      screen.getByRole("button", { name: "Select project LoomsNWeaves" })
    );

    expect(
      screen.getByRole("heading", { level: 3, name: "LoomsNWeaves" })
    ).toBeInTheDocument();
    expect(screen.getByText("03 / 06")).toBeInTheDocument();

    const checkNowLink = screen.getByRole("link", { name: /check now/i });
    expect(checkNowLink).toHaveAttribute("href", "https://loomsnweaves.com");
  });

  it("opens and closes the project case study modal when Check Now is clicked for non-external project", () => {
    render(<Projects />);

    fireEvent.click(screen.getByRole("button", { name: /check now/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Close project details" })
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("filters projects by category tab and resets slide index", () => {
    render(<Projects />);

    fireEvent.click(screen.getByRole("button", { name: "Next project" }));
    expect(screen.getByText("02 / 06")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Shopify E-Commerce" }));

    expect(
      screen.getByRole("heading", { level: 3, name: "LoomsNWeaves" })
    ).toBeInTheDocument();
    expect(screen.getByText("01 / 02")).toBeInTheDocument();
  });
});
