import { describe, it, expect } from "vitest";
import { projectSubmissionSchema, evmAddressSchema } from "@/lib/validation/schemas";
import {
  AVALANCHE_NETWORKS,
  getExplorerAddressUrl,
  getExplorerTxUrl,
  isSupportedAvalancheChain,
} from "@/networks/avalanche";
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
  checkRateLimit,
} from "@/lib/security/auth";
import { isValidEvmAddress, shortenAddress, extractDomain, slugify } from "@/lib/utils";

describe("Validation & Security Schemas", () => {
  it("validates well-formed project submissions", () => {
    const result = projectSubmissionSchema.safeParse({
      projectName: "Avalanche Demo DEX",
      tagline: "Fast decentralized trading built natively on Avalanche C-Chain.",
      description:
        "A fully decentralized AMM protocol built on Avalanche C-Chain with transparent smart contracts and audited liquidity pools.",
      website: "https://example.org",
      categoryId: "cat_123",
      networkId: "net_43113",
      contactEmail: "founder@example.org",
      contractAddresses: ["0xB31f66AA3C1e785363f0875A1B74E27b85FD66c7"],
      auditLinks: ["https://auditor.example.org/report"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects unsafe non-https URL schemes (XSS / javascript:)", () => {
    const result = projectSubmissionSchema.safeParse({
      projectName: "Bad Link App",
      tagline: "Testing unsafe URL scheme rejection.",
      description:
        "This submission deliberately uses a javascript: scheme to ensure server validation rejects it cleanly.",
      website: "javascript:alert(1)",
      categoryId: "cat_123",
      networkId: "net_43113",
      contactEmail: "test@example.org",
    });
    expect(result.success).toBe(false);
  });

  it("validates EVM contract addresses strictly", () => {
    expect(evmAddressSchema.safeParse("0xB31f66AA3C1e785363f0875A1B74E27b85FD66c7").success).toBe(true);
    expect(evmAddressSchema.safeParse("0x1234").success).toBe(false);
    expect(isValidEvmAddress("0x5425890298aed601595a70AB815c96711a31Bc65")).toBe(true);
    expect(isValidEvmAddress("not-an-address")).toBe(false);
  });
});

describe("Avalanche Network Config & Explorer Builders", () => {
  it("supports Avalanche C-Chain Mainnet (43114) exclusively", () => {
    expect(isSupportedAvalancheChain(43114)).toBe(true);
    expect(isSupportedAvalancheChain(43113)).toBe(false);
    expect(isSupportedAvalancheChain(1)).toBe(false);
    expect(AVALANCHE_NETWORKS[43114].isTestnet).toBe(false);
  });

  it("builds correct Mainnet Snowtrace URLs", () => {
    const addr = "0xB31f66AA3C1e785363f0875A1B74E27b85FD66c7";
    expect(getExplorerAddressUrl(43114, addr)).toBe(`https://snowtrace.io/address/${addr}`);
    expect(getExplorerTxUrl(43114, "0xabc")).toBe("https://snowtrace.io/tx/0xabc");
  });
});

describe("Admin Session HMAC & Rate Limiter", () => {
  it("signs and verifies valid admin session tokens and rejects tampered tokens", () => {
    const token = createAdminSessionToken("admin@avaxhub.local");
    const verified = verifyAdminSessionToken(token);
    expect(verified?.email).toBe("admin@avaxhub.local");
    expect(verified?.role).toBe("ADMIN");

    expect(verifyAdminSessionToken(`${token}tampered`)).toBeNull();
    expect(verifyAdminSessionToken(undefined)).toBeNull();
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test-rate-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });
});

describe("Utility Helpers", () => {
  it("formats addresses, domains, and slugs cleanly", () => {
    expect(shortenAddress("0xB31f66AA3C1e785363f0875A1B74E27b85FD66c7", 4)).toBe("0xB31f...66c7");
    expect(extractDomain("https://www.benqi.fi/markets")).toBe("benqi.fi");
    expect(slugify("LFJ (Trader Joe) v2")).toBe("lfj-trader-joe-v2");
  });
});
