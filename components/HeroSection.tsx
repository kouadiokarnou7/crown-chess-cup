"use client";

import { useEffect, useState } from "react";
import {
  TOURNAMENT_CONFIG,
  getTournamentStartDateIso,
} from "@/lib/tournament-config";
import { useTournament } from "@/components/TournamentContext";
import { RoyalChessScene } from "@/components/three/RoyalChessScene";
import { RoyalLink } from "@/components/ui/RoyalLoader";
import {
  ChevronRightIcon,
  ClockIcon,
  CrownIcon,
  SwordsIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface CountdownValues {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ready: boolean;
}

export function HeroSection() {
  const { data } = useTournament();
  const [countdown, setCountdown] = useState<CountdownValues>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    ready: false,
  });

  useEffect(() => {
    const targetMs = new Date(getTournamentStartDateIso()).getTime();
    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        ready: true,
      });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const spotsRemaining = Math.max(0, data.maxPlayers - data.totalCount);
  const ratio = data.maxPlayers > 0 ? data.totalCount / data.maxPlayers : 0;

  return (
    <section className="relative min-h-[calc(100dvh-65px)] flex flex-col justify-between overflow-hidden">
      {/* SCÈNE 3D WEBGL EN ARRIÈRE-PLAN PLEIN ÉCRAN (DERRIÈRE L'INTERFACE) */}
      <RoyalChessScene mode="background" />

      {/* CONTENU FLOTTANT AU PREMIER PLAN (pointer-events-none pour laisser glisser la 3D autour, pointer-events-auto sur les blocs interactifs) */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pt-12 pb-24 sm:px-6 lg:pt-16">
        <div className="max-w-xl space-y-6">
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#d4af37]/35 bg-black/65 backdrop-blur-md px-3.5 py-1 text-xs font-medium text-[#f7df8b]">
            <span className="size-2 rounded-full bg-[#f7df8b]" />
            <span>
              {TOURNAMENT_CONFIG.edition} • Spécial {TOURNAMENT_CONFIG.audience}
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-royal text-4xl sm:text-6xl font-bold leading-[1.08] text-balance drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]">
              <span className="text-gold-gradient block">CROWN CHESS CUP</span>
            </h1>
            <p className="max-w-lg text-base sm:text-lg text-zinc-200 leading-relaxed text-pretty drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)]">
              Affrontez 29 joueurs débutants en{" "}
              <strong className="text-[#f7df8b] font-semibold">
                5 rondes rapides de 10 minutes
              </strong>{" "}
              sur Chess.com et conquérez la Couronne.
            </p>
          </div>

          {/* Compte à rebours + Jauge 0/30 en verre fumé flottant devant la 3D */}
          <div className="pointer-events-auto glass-gold backdrop-blur-md rounded-2xl p-4 sm:p-5 space-y-4 max-w-md">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Jours", value: countdown.days },
                { label: "Heures", value: countdown.hours },
                { label: "Min", value: countdown.minutes },
                { label: "Sec", value: countdown.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-xl border border-white/10 bg-black/60 py-2.5 text-center"
                >
                  <div className="font-mono text-xl sm:text-2xl font-bold text-[#f7df8b] tabular-nums">
                    {countdown.ready
                      ? String(unit.value).padStart(2, "0")
                      : "--"}
                  </div>
                  <div className="text-[11px] text-zinc-400">{unit.label}</div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-zinc-200">
                  Inscrits :{" "}
                  <strong className="font-mono text-[#f7df8b]">
                    {data.totalCount} / {data.maxPlayers}
                  </strong>
                </span>
                <span className="font-mono text-emerald-400">
                  {spotsRemaining > 0
                    ? `${spotsRemaining} place${spotsRemaining > 1 ? "s" : ""} libre${spotsRemaining > 1 ? "s" : ""}`
                    : "Complet"}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-950/90 border border-white/10">
                <div
                  className="h-full w-full origin-left rounded-full bg-[#d4af37] transition-transform duration-200 ease-out"
                  style={{
                    transform: `scaleX(${Math.max(0.02, Math.min(1, ratio))})`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <RoyalLink
              href="/inscription"
              loadingLabel="Ouverture de l'inscription..."
              className="btn-royal inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
            >
              <CrownIcon className="size-4" />
              <span>S&apos;inscrire • {TOURNAMENT_CONFIG.entryFeeFormatted}</span>
              <ChevronRightIcon className="size-4" />
            </RoyalLink>

            <RoyalLink
              href="/tournoi"
              loadingLabel="Chargement du classement..."
              className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/35 bg-black/65 backdrop-blur-md px-5 py-3.5 text-sm font-semibold text-zinc-100 hover:text-[#f7df8b] hover:border-[#d4af37]/65 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
            >
              <span>Classement &amp; Rondes</span>
            </RoyalLink>
          </div>
        </div>

        {/* Bandeau des 4 specs flottant en bas de la scène */}
        <div className="pointer-events-auto mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4 max-w-5xl">
          {[
            { icon: UsersIcon, label: "30 Joueurs Max", sub: "Public Débutants" },
            { icon: ClockIcon, label: "Chess.com • 10 min", sub: "Cadence Rapide" },
            { icon: SwordsIcon, label: "Suisse • 5 Rondes", sub: "Zéro élimination" },
            { icon: TrophyIcon, label: "1 500 FCFA", sub: "Top 3 récompensé" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-[#d4af37]/25 bg-[#09090f]/80 backdrop-blur-md p-3.5 flex items-center gap-3"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/12 text-[#f7df8b]">
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-xs sm:text-sm text-white truncate tabular-nums">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {item.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
