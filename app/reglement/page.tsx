import { TOURNAMENT_CONFIG } from "@/lib/tournament-config";
import { SiteShell } from "@/components/SiteShell";
import { RoyalLink } from "@/components/ui/RoyalLoader";
import {
  ChevronRightIcon,
  CrownIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

export default function ReglementPage() {
  return (
    <SiteShell>
      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-10">
          {/* En-tête + Blason compact */}
          <div className="glass-gold rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/image01.png"
              alt="Blason officiel Crown Chess Cup Édition 01"
              className="size-28 sm:size-32 rounded-2xl object-cover border border-[#d4af37]/40 shrink-0"
            />
            <div className="text-center sm:text-left space-y-2.5">
              <h1 className="font-royal text-3xl sm:text-4xl font-bold text-white text-balance">
                Format &amp; <span className="text-gold-gradient">Règlement</span>
              </h1>
              <p className="text-sm text-zinc-300 text-pretty">
                Système Suisse en <strong>5 rondes</strong> sans élimination,
                parties de <strong>10 minutes</strong> sur Chess.com, réservé
                aux joueurs débutants (30 places max).
              </p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1 font-mono text-xs tabular-nums">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-300">
                  Victoire +1.0
                </span>
                <span className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1 text-[#f7df8b]">
                  Nulle +0.5
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-zinc-400">
                  Défaite 0.0
                </span>
              </div>
            </div>
          </div>

          {/* 5 Articles en Accordéon pliable */}
          <div className="space-y-3">
            <h2 className="font-royal text-xl font-bold text-white text-balance">
              Les 5 articles officiels
            </h2>

            {TOURNAMENT_CONFIG.rules.map((rule, index) => (
              <details
                key={rule.number}
                open={index === 0}
                className="group glass-gold rounded-2xl px-5 py-4"
              >
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none select-none focus-visible:outline-none">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#d4af37] tabular-nums">
                      {rule.number}
                    </span>
                    <span className="font-semibold text-sm sm:text-base text-white">
                      {rule.title}
                    </span>
                  </div>
                  <ChevronRightIcon className="size-4 shrink-0 text-zinc-400 transition-transform duration-150 group-open:rotate-90" />
                </summary>
                <p className="mt-3 pl-7 text-sm text-zinc-300 leading-relaxed text-pretty">
                  {rule.body}
                </p>
              </details>
            ))}
          </div>

          {/* CTA de fin de lecture */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d4af37]/25 bg-black/50 p-5">
            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <ShieldCheckIcon className="size-5 text-[#f7df8b] shrink-0" />
              <span className="text-pretty">
                Prêt à entrer dans l&apos;arène ?
              </span>
            </div>
            <RoyalLink
              href="/inscription"
              loadingLabel="Ouverture de l'inscription..."
              className="btn-royal inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs tabular-nums"
            >
              <CrownIcon className="size-4" />
              <span>S&apos;inscrire • {TOURNAMENT_CONFIG.entryFeeFormatted}</span>
            </RoyalLink>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
