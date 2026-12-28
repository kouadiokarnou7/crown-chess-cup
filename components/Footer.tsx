"use client";

import { TOURNAMENT_CONFIG } from "@/lib/tournament-config";
import { useTournament } from "@/components/TournamentContext";
import { RoyalLink } from "@/components/ui/RoyalLoader";
import { LockIcon } from "@/components/ui/Icons";

export function Footer() {
  const { data } = useTournament();

  return (
    <footer className="border-t border-[#d4af37]/15 bg-[#040406] py-8">
      <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon.svg"
            alt="Crown Chess Cup"
            className="size-8 object-contain"
          />
          <div className="text-xs text-zinc-400">
            <span className="font-semibold text-zinc-200">
              {TOURNAMENT_CONFIG.name}
            </span>{" "}
            • {TOURNAMENT_CONFIG.edition} • Chess.com 10 min
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-zinc-400">
            <span
              className={`size-2 rounded-full ${
                data.backend === "supabase" ? "bg-emerald-400" : "bg-[#d4af37]"
              }`}
            />
            {data.backend === "supabase" ? "Supabase" : "Local"}
          </span>

          <RoyalLink
            href="/admin"
            loadingLabel="Ouverture de l'espace organisateur..."
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1.5 font-semibold text-[#f7df8b] hover:bg-[#d4af37]/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
          >
            <LockIcon className="size-3.5" />
            <span>Organisateur</span>
          </RoyalLink>
        </div>
      </div>
    </footer>
  );
}
