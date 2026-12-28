"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { TOURNAMENT_CONFIG } from "@/lib/tournament-config";
import { useTournament } from "@/components/TournamentContext";
import { RoyalLink } from "@/components/ui/RoyalLoader";
import { CloseIcon, CrownIcon, MenuIcon } from "@/components/ui/Icons";

const NAV_LINKS = [
  { href: "/", label: "Accueil", loadingLabel: "Ouverture de l'arène..." },
  {
    href: "/tournoi",
    label: "Classement & Rondes",
    loadingLabel: "Chargement du classement...",
  },
  {
    href: "/reglement",
    label: "Règlement",
    loadingLabel: "Chargement du règlement...",
  },
];

export function Navbar() {
  const pathname = usePathname();
  const { data } = useTournament();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#d4af37]/20 bg-[#050507]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <RoyalLink
          href="/"
          loadingLabel="Retour à l'accueil..."
          className="flex items-center shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/crown-chess-cup-header.svg"
            alt="Crown Chess Cup — Prestige et Domination"
            className="h-10 sm:h-11 w-auto object-contain"
          />
        </RoyalLink>

        {/* Navigation principale (3 liens clairs) */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-1"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <RoyalLink
                key={link.href}
                href={link.href}
                loadingLabel={link.loadingLabel}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] ${
                  active
                    ? "bg-[#d4af37]/15 text-[#f7df8b]"
                    : "text-zinc-300 hover:text-white hover:bg-white/5"
                }`}
              >
                {link.label}
              </RoyalLink>
            );
          })}
        </nav>

        {/* Compteur places + CTA unique */}
        <div className="hidden md:flex items-center gap-3">
          <RoyalLink
            href="/tournoi"
            loadingLabel="Consultation des inscrits..."
            className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#101017] px-3 py-1.5 text-xs font-mono tabular-nums text-[#f7df8b] hover:border-[#d4af37]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
          >
            <span className="size-2 rounded-full bg-emerald-400" />
            <span>
              {data.totalCount}/{data.maxPlayers}
            </span>
          </RoyalLink>

          <RoyalLink
            href="/inscription"
            loadingLabel="Ouverture de l'inscription..."
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] ${
              pathname === "/inscription"
                ? "border border-[#f7df8b] bg-[#d4af37]/20 text-[#f7df8b]"
                : "btn-royal"
            }`}
          >
            <CrownIcon className="size-3.5" />
            <span className="tabular-nums">
              S&apos;inscrire • {TOURNAMENT_CONFIG.entryFeeFormatted}
            </span>
          </RoyalLink>
        </div>

        {/* Bouton Menu Mobile */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={mobileOpen}
          className="md:hidden inline-flex size-10 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-white/5 text-[#f7df8b] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
        >
          {mobileOpen ? (
            <CloseIcon className="size-5" />
          ) : (
            <MenuIcon className="size-5" />
          )}
        </button>
      </div>

      {/* Menu Mobile */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#d4af37]/15 bg-[#08080e] px-4 py-4 space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-[#d4af37]/20 bg-[#101017] px-3.5 py-2.5 text-xs font-mono tabular-nums text-[#f7df8b]">
            <span>Places réservées</span>
            <span className="font-bold">
              {data.totalCount} / {data.maxPlayers}
            </span>
          </div>
          <nav aria-label="Menu mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <RoyalLink
                  key={link.href}
                  href={link.href}
                  loadingLabel={link.loadingLabel}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#d4af37]/15 text-[#f7df8b]"
                      : "text-zinc-200 hover:bg-white/5"
                  }`}
                >
                  {link.label}
                </RoyalLink>
              );
            })}
          </nav>
          <RoyalLink
            href="/inscription"
            loadingLabel="Ouverture de l'inscription..."
            onClick={() => setMobileOpen(false)}
            className="btn-royal flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold tabular-nums"
          >
            <CrownIcon className="size-4" />
            <span>S&apos;inscrire • {TOURNAMENT_CONFIG.entryFeeFormatted}</span>
          </RoyalLink>
        </div>
      )}
    </header>
  );
}
