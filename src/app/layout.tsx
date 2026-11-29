import type { Metadata } from "next";
import { Instrument_Serif, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { AppShell } from "@/components/layout/app-shell";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Geist({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const code = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-code",
  display: "swap",
});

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
    <html
      lang="en"
      data-theme="dark"
      className={`${display.variable} ${body.variable} ${code.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
