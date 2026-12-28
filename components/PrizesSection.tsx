"use client";

import { TOURNAMENT_CONFIG } from "@/lib/tournament-config";
import { RoyalLink } from "@/components/ui/RoyalLoader";
import { ChevronRightIcon, TrophyIcon } from "@/components/ui/Icons";

function RoyalCrownCrest() {
  return (
    <svg
      viewBox="0 0 96 68"
      fill="none"
      aria-hidden="true"
      className="w-16 h-12 drop-shadow-[0_8px_18px_rgba(212,175,55,0.55)]"
    >
      <defs>
        <linearGradient id="podiumCrownGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF4C8" />
          <stop offset="30%" stopColor="#F7DF8B" />
          <stop offset="65%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9A7014" />
        </linearGradient>
      </defs>
      {/* Couronne impériale élancée à 5 pointes */}
      <path
        d="M12 52 L6 20 L27 35 L48 10 L69 35 L90 20 L84 52 Z"
        fill="url(#podiumCrownGold)"
        stroke="#FFF0B4"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Bandeau royal inférieur */}
      <rect
        x="13"
        y="54"
        width="70"
        height="8"
        rx="4"
        fill="url(#podiumCrownGold)"
        stroke="#FFF0B4"
        strokeWidth="1.6"
      />
      {/* Joyaux des pointes */}
      <circle cx="6" cy="17" r="3.5" fill="#FFF6D6" />
      <circle cx="48" cy="7" r="4.5" fill="#FFF6D6" />
      <circle cx="90" cy="17" r="3.5" fill="#FFF6D6" />
      {/* Joyau losange central */}
      <path d="M48 29 L53 36 L48 43 L43 36 Z" fill="#09080C" stroke="#FFF0B4" strokeWidth="1.5" />
    </svg>
  );
}

export function PrizesSection() {
  // Ordre architectural d'un vrai podium : 2e (Gauche) — 1er (Centre, grand & élancé) — 3e (Droite)
  const second = TOURNAMENT_CONFIG.prizes[1];
  const first = TOURNAMENT_CONFIG.prizes[0];
  const third = TOURNAMENT_CONFIG.prizes[2];

  return (
    <section className="relative py-20 lg:py-28 border-t border-[#d4af37]/15 overflow-hidden">
      {/* Halo vertical subtil derrière le trône central */}
      <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 h-[460px] w-72 rounded-full bg-[#d4af37]/10 blur-[100px]" />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-16">
          <div>
            <h2 className="font-royal text-3xl sm:text-4xl font-bold text-white text-balance">
              Le Podium des <span className="text-gold-gradient">Vainqueurs</span>
            </h2>
            <p className="mt-2 text-sm text-zinc-400 text-pretty">
              Trois places d&apos;honneur. Une seule Couronne au sommet des 5 rondes.
            </p>
          </div>

          <RoyalLink
            href="/reglement"
            loadingLabel="Chargement du règlement..."
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#f7df8b] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] rounded"
          >
            <span>Format Suisse &amp; départage</span>
            <ChevronRightIcon className="size-4" />
          </RoyalLink>
        </div>

        {/* Podium architectural élancé (aligné à la base sur desktop : items-end) */}
        <div className="grid gap-6 md:grid-cols-12 md:items-end pt-6">
          {/* 2ÈME PLACE — ARGENT (Gauche, hauteur intermédiaire) */}
          <div className="order-2 md:order-1 md:col-span-4">
            <div className="glass-gold glass-gold-hover rounded-t-3xl rounded-b-2xl border-zinc-300/25 p-6 md:min-h-[320px] flex flex-col justify-between text-center">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-200 px-3 py-1 text-xs font-bold text-zinc-950">
                  <TrophyIcon className="size-3.5" />
                  <span>2ème Place</span>
                </span>
                <div>
                  <h3 className="font-royal text-lg font-bold text-zinc-100 text-balance">
                    {second.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">{second.shareLabel}</p>
                </div>
              </div>

              <div className="my-5 h-px w-12 mx-auto bg-zinc-400/30" />

              <div className="space-y-3">
                <div className="rounded-2xl border border-zinc-300/15 bg-black/55 py-3.5 px-4">
                  <div className="font-mono text-2xl font-extrabold text-zinc-100 tabular-nums">
                    {second.highlight}
                  </div>
                </div>
                <div className="font-royal text-xs font-semibold text-zinc-500">
                  RANG II • ARGENT
                </div>
              </div>
            </div>
          </div>

          {/* 1ÈRE PLACE — TRÔNE ÉLANCÉ AVEC COURONNE AU SOMMET (Centre, nettement plus haut) */}
          <div className="order-1 md:order-2 md:col-span-4">
            <div className="relative rounded-t-[2rem] rounded-b-2xl border-2 border-[#f7df8b]/65 bg-gradient-to-b from-[#1d1709]/95 via-[#0f0d14]/95 to-[#08070c]/98 px-6 pt-14 pb-7 md:min-h-[455px] flex flex-col justify-between text-center shadow-[0_28px_80px_-18px_rgba(212,175,55,0.4)]">
              {/* LA COURONNE ROYALE POSÉE SUR LE SOMMET DU 1ER PRIX */}
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <div className="rounded-full bg-[#09080d] p-2.5 border border-[#f7df8b]/60 shadow-[0_0_35px_rgba(212,175,55,0.45)]">
                  <RoyalCrownCrest />
                </div>
              </div>

              {/* Filet lumineux vertical donnant la silhouette élancée */}
              <div className="pointer-events-none absolute inset-x-10 top-12 bottom-12 border-x border-[#d4af37]/10" />

              <div className="relative space-y-3 pt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fff0b4] via-[#f7df8b] to-[#d4af37] px-4 py-1 text-xs font-extrabold text-[#08070a]">
                  <span>1er Prix • Le Trône</span>
                </span>

                <div>
                  <h3 className="font-royal text-2xl font-extrabold text-white text-balance">
                    {first.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#f7df8b]">
                    {first.shareLabel}
                  </p>
                </div>
              </div>

              {/* Axe vertical élancé */}
              <div className="relative my-4 flex flex-col items-center gap-1.5">
                <span className="size-1.5 rotate-45 bg-[#f7df8b]" />
                <div className="h-12 w-px bg-gradient-to-b from-[#f7df8b] via-[#d4af37]/50 to-transparent" />
              </div>

              <div className="relative space-y-4">
                <div className="rounded-2xl border border-[#f7df8b]/40 bg-black/70 py-4 px-4">
                  <div className="text-[11px] font-medium text-[#d4af37]">
                    Grand Prix
                  </div>
                  <div className="mt-0.5 font-mono text-3xl sm:text-4xl font-extrabold text-gold-gradient tabular-nums">
                    {first.highlight}
                  </div>
                </div>

                <RoyalLink
                  href="/inscription"
                  loadingLabel="Ouverture de l'inscription..."
                  className="btn-royal inline-flex w-full items-center justify-center gap-2 rounded-full py-3 px-4 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
                >
                  <span>Viser la Couronne</span>
                  <ChevronRightIcon className="size-4" />
                </RoyalLink>

                <div className="font-royal text-xs font-bold text-[#f7df8b]">
                  RANG I • COURONNE D&apos;OR
                </div>
              </div>
            </div>
          </div>

          {/* 3ÈME PLACE — BRONZE (Droite, socle plus bas pour accentuer l'élan du 1er) */}
          <div className="order-3 md:col-span-4">
            <div className="glass-gold glass-gold-hover rounded-t-3xl rounded-b-2xl border-amber-700/35 p-6 md:min-h-[280px] flex flex-col justify-between text-center">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-700 px-3 py-1 text-xs font-bold text-amber-50">
                  <TrophyIcon className="size-3.5" />
                  <span>3ème Place</span>
                </span>
                <div>
                  <h3 className="font-royal text-lg font-bold text-zinc-100 text-balance">
                    {third.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">{third.shareLabel}</p>
                </div>
              </div>

              <div className="my-4 h-px w-12 mx-auto bg-amber-600/30" />

              <div className="space-y-3">
                <div className="rounded-2xl border border-amber-700/25 bg-black/55 py-3 px-4">
                  <div className="font-mono text-2xl font-extrabold text-amber-200 tabular-nums">
                    {third.highlight}
                  </div>
                </div>
                <div className="font-royal text-xs font-semibold text-amber-500/80">
                  RANG III • BRONZE
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500 text-pretty">
          * Dotation calculée sur une grille complète de 30 participants confirmés (1 500 FCFA × 30).
        </p>
      </div>
    </section>
  );
}
