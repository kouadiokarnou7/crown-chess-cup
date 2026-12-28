"use client";

import { useMemo, useState } from "react";
import { TOURNAMENT_CONFIG, type PublicPlayer } from "@/lib/tournament-config";
import { useTournament } from "@/components/TournamentContext";
import { RoyalLink, useRoyalLoader } from "@/components/ui/RoyalLoader";
import {
  CheckCircleIcon,
  CrownIcon,
  ExternalLinkIcon,
  RefreshIcon,
  SearchIcon,
  SwordsIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/Icons";

type ActiveTab = "standings" | "rounds" | "players";

const LEVEL_LABELS: Record<string, string> = {
  novice: "Novice",
  debutant: "Débutant",
  amateur: "Amateur",
};

export function StandingsAndRounds() {
  const { data, loading, refreshTournament } = useTournament();
  const { pulseLoading } = useRoyalLoader();

  const [activeTab, setActiveTab] = useState<ActiveTab>("standings");
  const [selectedRound, setSelectedRound] = useState<number>(1);
  const [passQuery, setPassQuery] = useState("");

  const playerMap = useMemo(() => {
    const map = new Map<string, PublicPlayer>();
    for (const p of data.players) map.set(p.id, p);
    return map;
  }, [data.players]);

  const foundPass = useMemo(() => {
    const q = passQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    return (
      data.players.find(
        (p) =>
          p.chessComUsername.toLowerCase() === q ||
          p.chessComUsername.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q)
      ) || null
    );
  }, [passQuery, data.players]);

  const foundPassRank = useMemo(() => {
    if (!foundPass) return null;
    const idx = data.standings.findIndex((p) => p.id === foundPass.id);
    return idx >= 0 ? idx + 1 : null;
  }, [foundPass, data.standings]);

  const currentRoundMatches = useMemo(
    () =>
      data.matches
        .filter((m) => m.roundNumber === selectedRound)
        .sort((a, b) => a.boardNumber - b.boardNumber),
    [data.matches, selectedRound]
  );

  const handleTabChange = (next: ActiveTab, label: string) => {
    if (next === activeTab) return;
    pulseLoading(label, 280);
    setActiveTab(next);
  };

  const handleRoundChange = (roundNumber: number) => {
    if (roundNumber === selectedRound) return;
    pulseLoading(`Chargement Ronde ${roundNumber}...`, 240);
    setSelectedRound(roundNumber);
  };

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        {/* En-tête sobre */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-royal text-3xl sm:text-4xl font-bold text-white text-balance">
              Classement &amp; <span className="text-gold-gradient">5 Rondes</span>
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400 tabular-nums text-pretty">
              {data.totalCount} / {data.maxPlayers} challengers inscrits •{" "}
              {data.confirmedCount} confirmé{data.confirmedCount > 1 ? "s" : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={() => refreshTournament(true)}
            disabled={loading}
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-white/5 px-4 py-2 text-xs font-semibold text-[#f7df8b] hover:bg-[#d4af37]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
          >
            <RefreshIcon className="size-3.5" />
            <span>Actualiser</span>
          </button>
        </div>

        {/* Barre unifiée : Onglets + Recherche Mon Pass */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              {
                id: "standings" as ActiveTab,
                label: "Classement",
                loadText: "Chargement du classement...",
                icon: TrophyIcon,
              },
              {
                id: "rounds" as ActiveTab,
                label: "5 Rondes",
                loadText: "Chargement des rondes...",
                icon: SwordsIcon,
              },
              {
                id: "players" as ActiveTab,
                label: `Joueurs (${data.players.length}/${data.maxPlayers})`,
                loadText: "Chargement des inscrits...",
                icon: UsersIcon,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id, tab.loadText)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold border transition-colors duration-150 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] ${
                    active
                      ? "bg-[#d4af37] text-[#08070a] border-[#f7df8b]"
                      : "glass-gold text-zinc-300 hover:text-[#f7df8b]"
                  }`}
                >
                  <Icon className="size-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Recherche Mon Pass intégrée */}
          <div className="relative lg:w-72">
            <SearchIcon className="size-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Rechercher mon Pass Joueur par pseudo Chess.com"
              value={passQuery}
              onChange={(e) => setPassQuery(e.target.value)}
              placeholder="Mon Pass (@pseudo Chess.com)..."
              className="w-full rounded-full border border-white/15 bg-black/60 pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
            />
          </div>
        </div>

        {/* Résultat instantané de recherche Mon Pass */}
        {passQuery.trim().length >= 2 && (
          <div className="glass-gold rounded-2xl p-4">
            {foundPass ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl border border-[#f7df8b]/40 bg-[#d4af37]/15 font-mono text-sm font-bold text-[#f7df8b] tabular-nums">
                    #{String(foundPass.seatNumber).padStart(2, "0")}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {foundPass.fullName}{" "}
                      <span className="font-mono text-xs text-[#f7df8b]">
                        @{foundPass.chessComUsername}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 tabular-nums">
                      Rang #{foundPassRank} • {foundPass.points.toFixed(1)} pts
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium border ${
                    foundPass.paymentStatus === "confirmed"
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/35"
                      : "bg-amber-500/15 text-amber-300 border-amber-500/35"
                  }`}
                >
                  {foundPass.paymentStatus === "confirmed"
                    ? "Paiement 1 500 FCFA confirmé"
                    : "En attente de validation (1 500 FCFA)"}
                </span>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                Aucun joueur trouvé pour « {passQuery} ».
              </p>
            )}
          </div>
        )}

        {/* État vide unifié quand 0 inscrit sur Classement / Joueurs */}
        {data.players.length === 0 && activeTab !== "rounds" ? (
          <div className="glass-gold rounded-3xl p-10 sm:p-12 text-center space-y-5">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-[#d4af37]/30 bg-black/50 p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icon.svg"
                alt="Crown Chess Cup"
                className="size-11 object-contain"
              />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="font-royal text-2xl font-bold text-white text-balance">
                0 / {data.maxPlayers} challengers inscrits
              </h2>
              <p className="text-sm text-zinc-400 text-pretty">
                L&apos;arène est ouverte et attend son tout premier joueur.
                Inaugurez le Siège #01 dès maintenant.
              </p>
            </div>
            <RoyalLink
              href="/inscription"
              loadingLabel="Ouverture de l'inscription..."
              className="btn-royal inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
            >
              <CrownIcon className="size-4" />
              <span>
                Inaugurer le Siège #01 ({TOURNAMENT_CONFIG.entryFeeFormatted})
              </span>
            </RoyalLink>
          </div>
        ) : activeTab === "standings" ? (
          /* ONGLET 1 : CLASSEMENT SUISSE */
          <div className="glass-gold rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#d4af37]/20 bg-black/55 text-xs text-zinc-400">
                    <th className="py-3.5 px-5 font-medium">Rang</th>
                    <th className="py-3.5 px-4 font-medium">Joueur</th>
                    <th className="py-3.5 px-4 font-medium">Chess.com</th>
                    <th className="py-3.5 px-4 font-medium text-center">Statut</th>
                    <th className="py-3.5 px-4 font-medium text-center">V/N/D</th>
                    <th className="py-3.5 px-4 font-medium text-right">Buchholz</th>
                    <th className="py-3.5 px-5 font-medium text-right text-[#f7df8b]">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 tabular-nums">
                  {data.standings.map((player, index) => {
                    const rank = index + 1;
                    const medalClass =
                      rank === 1
                        ? "bg-[#d4af37] text-black"
                        : rank === 2
                          ? "bg-zinc-200 text-zinc-950"
                          : rank === 3
                            ? "bg-amber-700 text-amber-50"
                            : "bg-white/5 text-zinc-400";

                    return (
                      <tr
                        key={player.id}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <span
                            className={`inline-flex size-7 items-center justify-center rounded-lg font-mono text-xs font-bold ${medalClass}`}
                          >
                            {rank}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {player.chessComAvatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={player.chessComAvatar}
                                alt={player.chessComUsername}
                                className="size-8 rounded-lg object-cover border border-[#d4af37]/30 shrink-0"
                              />
                            ) : (
                              <div className="flex size-8 items-center justify-center rounded-lg border border-[#d4af37]/25 bg-[#15141e] font-mono text-xs font-bold text-[#f7df8b] shrink-0">
                                {player.fullName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">
                                {player.fullName}
                              </div>
                              <div className="text-[11px] text-zinc-500">
                                Siège #{String(player.seatNumber).padStart(2, "0")} •{" "}
                                {LEVEL_LABELS[player.skillLevel] || "Débutant"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <a
                            href={`https://www.chess.com/member/${encodeURIComponent(
                              player.chessComUsername.toLowerCase()
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs text-[#f7df8b] hover:underline"
                          >
                            @{player.chessComUsername}
                            <ExternalLinkIcon className="size-3 opacity-70" />
                          </a>
                          {player.chessComRating > 0 && (
                            <div className="text-[11px] font-mono text-zinc-500">
                              Elo {player.chessComRating}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                              player.paymentStatus === "confirmed"
                                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            }`}
                          >
                            {player.paymentStatus === "confirmed"
                              ? "Confirmé"
                              : "Attente"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-xs text-zinc-300">
                          {player.wins}/{player.draws}/{player.losses}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-zinc-400">
                          {player.buchholz.toFixed(1)}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono text-base font-bold text-[#f7df8b]">
                          {player.points.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === "rounds" ? (
          /* ONGLET 2 : LES 5 RONDES */
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {data.rounds.map((r) => {
                const selected = selectedRound === r.roundNumber;
                const statusLabel =
                  r.status === "live"
                    ? "En cours"
                    : r.status === "completed"
                      ? "Terminée"
                      : "À venir";
                return (
                  <button
                    key={r.roundNumber}
                    type="button"
                    onClick={() => handleRoundChange(r.roundNumber)}
                    className={`rounded-xl border px-4 py-2 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] ${
                      selected
                        ? "border-[#f7df8b] bg-[#d4af37]/20 text-white"
                        : "border-white/10 bg-black/50 text-zinc-400 hover:border-[#d4af37]/40"
                    }`}
                  >
                    <div className="font-mono text-xs font-bold text-[#f7df8b] tabular-nums">
                      Ronde {r.roundNumber}
                    </div>
                    <div className="text-[11px]">{statusLabel}</div>
                  </button>
                );
              })}
            </div>

            {currentRoundMatches.length === 0 ? (
              <div className="glass-gold rounded-3xl p-10 text-center space-y-4">
                <SwordsIcon className="size-8 mx-auto text-[#d4af37]" />
                <div className="space-y-1">
                  <h2 className="font-royal text-xl font-bold text-white text-balance">
                    Appariements Ronde {selectedRound} en attente
                  </h2>
                  <p className="text-sm text-zinc-400 text-pretty max-w-md mx-auto">
                    Les tables Blancs vs Noirs s&apos;afficheront ici dès le
                    lancement de la ronde par l&apos;organisateur.
                  </p>
                </div>
                {data.players.length < data.maxPlayers && (
                  <RoyalLink
                    href="/inscription"
                    loadingLabel="Ouverture de l'inscription..."
                    className="btn-royal inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs"
                  >
                    <span>S&apos;inscrire au tournoi</span>
                  </RoyalLink>
                )}
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {currentRoundMatches.map((match) => {
                  const white = playerMap.get(match.whitePlayerId);
                  const black = match.blackPlayerId
                    ? playerMap.get(match.blackPlayerId)
                    : null;

                  return (
                    <div
                      key={match.id}
                      className="glass-gold rounded-2xl p-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
                          Table #{match.boardNumber}
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="size-3 rounded-xs bg-zinc-100 border border-zinc-400 shrink-0" />
                          <span className="truncate text-sm font-semibold text-white">
                            {white?.fullName || "Joueur"}
                          </span>
                          <span className="truncate font-mono text-xs text-zinc-400">
                            @{white?.chessComUsername}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="size-3 rounded-xs bg-zinc-900 border border-[#d4af37]/50 shrink-0" />
                          {black ? (
                            <>
                              <span className="truncate text-sm font-semibold text-zinc-200">
                                {black.fullName}
                              </span>
                              <span className="truncate font-mono text-xs text-zinc-400">
                                @{black.chessComUsername}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs italic text-[#f7df8b]">
                              Exempt (Bye • +1 pt)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className="rounded-xl border border-[#d4af37]/30 bg-black/60 px-3 py-1.5 text-center min-w-[70px]">
                          <div className="font-mono text-sm font-bold text-[#f7df8b] tabular-nums">
                            {match.result === "pending"
                              ? "VS"
                              : match.result === "1/2-1/2"
                                ? "½ - ½"
                                : match.result}
                          </div>
                        </div>

                        {black && match.result === "pending" && (
                          <a
                            href={`https://www.chess.com/play/online/new?opponent=${encodeURIComponent(
                              black.chessComUsername
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/12 px-2.5 py-1 text-[11px] font-semibold text-[#f7df8b] hover:bg-[#d4af37]/25 transition-colors"
                          >
                            <span>Défier 10 min</span>
                            <ExternalLinkIcon className="size-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ONGLET 3 : GRILLE DES PARTICIPANTS */
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.players.map((p) => (
              <div
                key={p.id}
                className="glass-gold rounded-2xl p-4 flex items-center gap-3.5"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 font-mono text-xs font-bold text-[#f7df8b] tabular-nums">
                  #{String(p.seatNumber).padStart(2, "0")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-white">
                    {p.fullName}
                  </div>
                  <div className="truncate font-mono text-xs text-[#f7df8b]">
                    @{p.chessComUsername}
                  </div>
                </div>
                {p.paymentStatus === "confirmed" ? (
                  <CheckCircleIcon
                    className="size-5 text-emerald-400 shrink-0"
                    aria-label="Paiement confirmé"
                  />
                ) : (
                  <span className="rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-medium text-amber-300 shrink-0">
                    Attente
                  </span>
                )}
              </div>
            ))}

            {data.players.length < data.maxPlayers && (
              <RoyalLink
                href="/inscription"
                loadingLabel="Ouverture de l'inscription..."
                className="rounded-2xl border border-dashed border-[#d4af37]/40 bg-[#d4af37]/[0.04] p-4 flex items-center justify-center gap-2 text-xs font-semibold text-[#f7df8b] hover:bg-[#d4af37]/10 transition-colors tabular-nums"
              >
                <CrownIcon className="size-4" />
                <span>
                  + Prendre le siège #{String(data.players.length + 1).padStart(2, "0")}
                </span>
              </RoyalLink>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
