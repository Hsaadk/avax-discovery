import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  VerificationBadge,
  NetworkBadge,
  EmptyState,
} from "@/components/ui/primitives";

describe("UI Primitives", () => {
  it("renders distinct verification statuses accurately", () => {
    const { rerender } = render(<VerificationBadge status="LISTED" />);
    expect(screen.getByText("Listed")).toBeInTheDocument();

    rerender(<VerificationBadge status="OFFICIAL_LINKS_CHECKED" />);
    expect(screen.getByText("Official Links Checked")).toBeInTheDocument();

    rerender(<VerificationBadge status="CONTRACT_VERIFIED" />);
    expect(screen.getByText("Contract Verified")).toBeInTheDocument();
  });

  it("identifies Avalanche C-Chain Mainnet clearly", () => {
    render(<NetworkBadge chainId={43114} />);
    expect(screen.getByText("C-Chain Mainnet")).toBeInTheDocument();
  });

  it("renders EmptyState with title and description", () => {
    render(
      <EmptyState
        title="No matching projects"
        description="Try resetting your filters."
      />
    );
    expect(screen.getByText("No matching projects")).toBeInTheDocument();
    expect(screen.getByText("Try resetting your filters.")).toBeInTheDocument();
  });
});
