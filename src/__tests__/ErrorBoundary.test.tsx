import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ErrorBoundary from "../components/ErrorBoundary";

function BrokenComponent(): React.ReactNode {
  throw new Error("Test crash");
}

describe("ErrorBoundary", () => {
  it("should render children when no error", () => {
    render(
      <ErrorBoundary>
        <div>Hello</div>
      </ErrorBoundary>,
    );
    expect(screen.getByText("Hello")).toBeDefined();
  });

  it("should render fallback on error", () => {
    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>,
    );
    expect(screen.getByText("出错了")).toBeDefined();
  });
});
