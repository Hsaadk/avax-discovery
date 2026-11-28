import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: "Avax Discovery — Avalanche Ecosystem Explorer & Mini Wallet",
  description:
    "Discover. Connect. Explore Avalanche. Independent ecosystem discovery platform for Avalanche C-Chain dApps, tokens, NFTs, projects, live telemetry, and non-custodial wallet tools.",
  openGraph: {
    title: "Avax Discovery — Avalanche Ecosystem Explorer & Mini Wallet",
    description:
      "Explore Avalanche C-Chain dApps, real-time token prices, NFT collections, live TVL analytics, Project Passports, and an integrated non-custodial wallet.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body className="font-sans antialiased">
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
