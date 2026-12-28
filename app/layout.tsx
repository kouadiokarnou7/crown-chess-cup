import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { RoyalLoadingProvider } from "@/components/ui/RoyalLoader";
import { TournamentProvider } from "@/components/TournamentContext";
import "./globals.css";

function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: "CROWN CHESS CUP — Édition 01 • Prestige et Domination",
  description:
    "Site officiel de la CROWN CHESS CUP (Édition 01) : tournoi d'échecs dédié aux débutants. 30 places maximum, Système Suisse en 5 rondes (10 min sur Chess.com), participation 1 500 FCFA, Top 3 récompensé.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "CROWN CHESS CUP — Édition 01 • Prestige et Domination",
    description:
      "Affrontez 29 joueurs débutants en 5 rondes rapides (10 min) sur Chess.com. Participation 1 500 FCFA. Top 3 récompensé.",
    type: "website",
    locale: "fr_FR",
    images: [
      {
        url: "/image01.png",
        width: 1024,
        height: 1024,
        alt: "Blason officiel Crown Chess Cup — Édition 01 — Prestige et Domination",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="fr" className="dark h-full scroll-smooth antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh flex flex-col bg-[#050507] text-[#f4f1ea] font-sans selection:bg-[#d4af37]/30 selection:text-[#f7df8b] overflow-x-hidden">
        <Suspense fallback={null}>
          <RoyalLoadingProvider>
            <TournamentProvider>{children}</TournamentProvider>
          </RoyalLoadingProvider>
        </Suspense>
      </body>
    </html>
  );
}
