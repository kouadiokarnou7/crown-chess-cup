"use client";

import { useCallback, useMemo, useState } from "react";
import {
  TOURNAMENT_CONFIG,
  type MatchRecord,
  type MatchResult,
  type PaymentStatus,
  type PlayerRecord,
  type RoundRecord,
} from "@/lib/tournament-config";
import { RoyalLink, useRoyalLoader } from "@/components/ui/RoyalLoader";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CrownIcon,
  LockIcon,
  RefreshIcon,
  SwordsIcon,
  TrashIcon,
  TrophyIcon,
} from "@/components/ui/Icons";

interface AdminPayload {
  players: PlayerRecord[];
  standings: PlayerRecord[];
  rounds: RoundRecord[];
  matches: MatchRecord[];
  backend?: "supabase" | "local";
  generatedRound?: number;
  error?: string;
}

export default function AdminPage() {
  const { withLoader } = useRoyalLoader();

  const [passcode, setPasscode] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [players, setPlayers] = useState<PlayerRecord[]>([]);
  const [standings, setStandings] = useState<PlayerRecord[]>([]);
  const [rounds, setRounds] = useState<RoundRecord[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [backend, setBackend] = useState<"supabase" | "local">("local");
  const [selectedRound, setSelectedRound] = useState<number>(1);

  const playerMap = useMemo(() => {
    const map = new Map<string, PlayerRecord>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  const callAdmin = useCallback(
    async (
      body: Record<string, unknown>,
      loaderLabel: string,
      overridePasscode?: string
    ): Promise<AdminPayload | null> => {
      setLoading(true);
      setError(null);
      try {
        const result = await withLoader(loaderLabel, async () => {
          const res = await fetch("/api/admin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...body,
              passcode: overridePasscode ?? passcode,
            }),
          });
          const json = (await res.json()) as AdminPayload;
          return { ok: res.ok, json };
        });

        if (!result.ok) {
          setError(result.json.error || "Action refusée.");
          return null;
        }
        if (result.json.players) setPlayers(result.json.players);
        if (result.json.standings) setStandings(result.json.standings);
        if (result.json.rounds) setRounds(result.json.rounds);
        if (result.json.matches) setMatches(result.json.matches);
        if (result.json.backend) setBackend(result.json.backend);
        return result.json;
      } catch {
        setError("Erreur de communication avec le serveur.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [passcode, withLoader]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await callAdmin(
      { action: "list_full" },
      "Vérification organisateur...",
      passcode
    );
    if (res) {
      setAuthenticated(true);
      setNotice("Connexion organisateur réussie.");
    }
  };

  const handleTogglePayment = async (
    playerId: string,
    currentStatus: PaymentStatus
  ) => {
    const nextStatus: PaymentStatus =
      currentStatus === "confirmed" ? "pending" : "confirmed";
    const res = await callAdmin(
      {
        action: "toggle_payment",
        playerId,
        paymentStatus: nextStatus,
      },
      "Mise à jour du paiement..."
    );
    if (res) {
      setNotice(
        nextStatus === "confirmed"
          ? "Paiement 1 500 FCFA validé."
          : "Paiement remis en attente."
      );
    }
  };

  const handleDeletePlayer = async (player: PlayerRecord) => {
    if (
      !window.confirm(
        `Supprimer ${player.fullName} (@${player.chessComUsername}) et libérer le siège #${player.seatNumber} ?`
      )
    ) {
      return;
    }
    const res = await callAdmin(
      {
        action: "delete_player",
        playerId: player.id,
      },
      "Suppression du joueur..."
    );
    if (res) {
      setNotice(`Siège #${player.seatNumber} libéré.`);
    }
  };

  const handleGenerateNextRound = async () => {
    const res = await callAdmin(
      { action: "generate_round" },
      "Génération des appariements Suisses..."
    );
    if (res?.generatedRound) {
      setSelectedRound(res.generatedRound);
      setNotice(`Appariements de la Ronde ${res.generatedRound} générés.`);
    }
  };

  const handleSetResult = async (matchId: string, result: MatchResult) => {
    const res = await callAdmin(
      {
        action: "set_match_result",
        matchId,
        result,
      },
      "Recalcul du classement & Buchholz..."
    );
    if (res) {
      setNotice("Score enregistré et classement mis à jour.");
    }
  };

  const confirmedCount = players.filter(
    (p) => p.paymentStatus === "confirmed"
  ).length;
  const collectedTotal = confirmedCount * TOURNAMENT_CONFIG.entryFee;
  const currentRoundMatches = matches
    .filter((m) => m.roundNumber === selectedRound)
    .sort((a, b) => a.boardNumber - b.boardNumber);

  if (!authenticated) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-12 chess-grid-bg">
        <div className="w-full max-w-md glass-gold rounded-3xl p-7 sm:p-8 space-y-6">
          <div className="text-center space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.svg"
              alt="Crown Chess Cup"
              className="size-14 mx-auto object-contain"
            />
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1 text-xs font-medium text-[#f7df8b]">
              <LockIcon className="size-3.5" />
              <span>Espace Organisateur</span>
            </div>
            <h1 className="font-royal text-2xl font-bold text-white text-balance">
              Direction du Tournoi
            </h1>
            <p className="text-xs text-zinc-400 text-pretty">
              Validez les paiements (1 500 FCFA) et pilotez les 5 rondes Suisses.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold text-zinc-300"
              >
                Code Organisateur
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Mot de passe admin (défaut dev : crown2026)"
                className="w-full rounded-xl border border-white/15 bg-black/65 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200 flex items-center gap-2"
              >
                <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-royal w-full rounded-full py-3.5 text-xs cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
            >
              {loading ? "Vérification..." : "Accéder au Tableau de Bord"}
            </button>
          </form>

          <div className="text-center">
            <RoyalLink
              href="/"
              loadingLabel="Retour à l'accueil..."
              className="text-xs text-zinc-400 hover:text-[#f7df8b] transition-colors"
            >
              ← Retour au site officiel
            </RoyalLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#050507] text-[#f4f1ea] pb-20">
      <header className="sticky top-0 z-40 border-b border-[#d4af37]/20 bg-[#050507]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CrownIcon className="size-6 text-[#f7df8b]" />
            <div>
              <div className="font-royal text-base font-bold text-[#f7df8b]">
                CROWN CHESS CUP — Organisateur
              </div>
              <div className="text-[11px] font-mono text-zinc-400">
                Stockage : {backend === "supabase" ? "Supabase" : "Local Dev"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                callAdmin({ action: "list_full" }, "Actualisation admin...")
              }
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#f7df8b] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
            >
              <RefreshIcon className="size-3.5" />
              <span>Actualiser</span>
            </button>
            <RoyalLink
              href="/"
              loadingLabel="Retour au site officiel..."
              className="rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-4 py-2 text-xs font-semibold text-[#f7df8b] hover:bg-[#d4af37]/20"
            >
              Site public
            </RoyalLink>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 space-y-8">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/40 bg-red-950/40 p-4 text-xs text-red-200 flex items-center gap-2.5"
          >
            <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/35 p-4 text-xs text-emerald-200 flex items-center gap-2.5">
            <CheckCircleIcon className="size-4 shrink-0 text-emerald-400" />
            <span>{notice}</span>
          </div>
        )}

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 tabular-nums">
          <div className="glass-gold rounded-2xl p-5">
            <div className="text-xs text-zinc-400">Inscrits</div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-white">
              {players.length} / {TOURNAMENT_CONFIG.maxPlayers}
            </div>
          </div>
          <div className="glass-gold rounded-2xl p-5">
            <div className="text-xs text-zinc-400">Confirmés</div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-400">
              {confirmedCount}
            </div>
          </div>
          <div className="glass-gold rounded-2xl p-5">
            <div className="text-xs text-zinc-400">Cagnotte encaissée</div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-[#f7df8b]">
              {collectedTotal.toLocaleString("fr-FR")} F
            </div>
          </div>
          <div className="glass-gold rounded-2xl p-5 flex items-center">
            <button
              type="button"
              onClick={handleGenerateNextRound}
              disabled={loading || players.length < 2}
              className="btn-royal w-full rounded-xl py-3 px-4 text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
            >
              <SwordsIcon className="size-4" />
              <span>Générer Ronde Suivante</span>
            </button>
          </div>
        </div>

        {/* Pilotage des 5 Rondes Suisses */}
        <section className="glass-gold rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <SwordsIcon className="size-5 text-[#f7df8b]" />
              <h2 className="font-royal text-xl font-bold text-white">
                Les 5 Rondes Suisses
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {rounds.map((r) => (
                <button
                  key={r.roundNumber}
                  type="button"
                  onClick={() => setSelectedRound(r.roundNumber)}
                  className={`rounded-xl px-3 py-1.5 font-mono text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                    selectedRound === r.roundNumber
                      ? "bg-[#d4af37] text-black border-[#f7df8b]"
                      : "bg-black/50 text-zinc-300 border-white/10 hover:border-[#d4af37]/40"
                  }`}
                >
                  R{r.roundNumber}
                </button>
              ))}
            </div>
          </div>

          {currentRoundMatches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-black/40 p-6 text-center text-sm text-zinc-400 text-pretty">
              Aucun appariement pour la Ronde {selectedRound}. Il faut au moins
              2 inscrits pour générer la ronde suivante.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {currentRoundMatches.map((m) => {
                const white = playerMap.get(m.whitePlayerId);
                const black = m.blackPlayerId
                  ? playerMap.get(m.blackPlayerId)
                  : null;
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-white/10 bg-black/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 text-xs">
                      <div className="font-mono text-[11px] text-[#d4af37] tabular-nums">
                        Table #{m.boardNumber}
                      </div>
                      <div className="flex items-center gap-2 font-semibold text-white">
                        <span className="size-3 rounded-xs bg-zinc-100 border border-zinc-400 shrink-0" />
                        <span>{white?.fullName}</span>
                        <span className="font-mono text-zinc-400">
                          @{white?.chessComUsername}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-semibold text-zinc-300">
                        <span className="size-3 rounded-xs bg-zinc-900 border border-[#d4af37]/50 shrink-0" />
                        {black ? (
                          <>
                            <span>{black.fullName}</span>
                            <span className="font-mono text-zinc-400">
                              @{black.chessComUsername}
                            </span>
                          </>
                        ) : (
                          <span className="italic text-[#f7df8b]">
                            Exempt (Bye • 1-0)
                          </span>
                        )}
                      </div>
                    </div>

                    {black && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(["1-0", "1/2-1/2", "0-1"] as MatchResult[]).map(
                          (resVal) => (
                            <button
                              key={resVal}
                              type="button"
                              onClick={() => handleSetResult(m.id, resVal)}
                              disabled={loading}
                              className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold border transition-colors cursor-pointer ${
                                m.result === resVal
                                  ? "bg-[#f7df8b] text-black border-[#f7df8b]"
                                  : "bg-white/5 text-zinc-300 border-white/10 hover:border-[#d4af37]/50"
                              }`}
                            >
                              {resVal === "1/2-1/2" ? "½-½" : resVal}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Table des inscrits */}
        <section className="glass-gold rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <TrophyIcon className="size-5 text-[#f7df8b]" />
              <h2 className="font-royal text-xl font-bold text-white">
                Inscriptions &amp; Paiements (1 500 FCFA)
              </h2>
            </div>
            {standings.length > 0 && (
              <span className="text-xs font-mono text-zinc-400 tabular-nums">
                Top 3 :{" "}
                {standings
                  .slice(0, 3)
                  .map((p, i) => `${i + 1}. ${p.chessComUsername} (${p.points})`)
                  .join(" • ")}
              </span>
            )}
          </div>

          {players.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-zinc-400 text-pretty">
                Aucun joueur inscrit pour le moment (0 / {TOURNAMENT_CONFIG.maxPlayers}).
              </p>
              <RoyalLink
                href="/inscription"
                loadingLabel="Ouverture de l'inscription..."
                className="inline-flex items-center rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-4 py-2 text-xs font-semibold text-[#f7df8b] hover:bg-[#d4af37]/20"
              >
                Ouvrir le formulaire d&apos;inscription
              </RoyalLink>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-white/10 bg-black/55 text-xs text-zinc-400">
                    <th className="py-3.5 px-4 font-medium">Siège</th>
                    <th className="py-3.5 px-4 font-medium">Joueur</th>
                    <th className="py-3.5 px-4 font-medium">WhatsApp</th>
                    <th className="py-3.5 px-4 font-medium">Réf.</th>
                    <th className="py-3.5 px-4 font-medium text-right">
                      Pts / Buch.
                    </th>
                    <th className="py-3.5 px-4 font-medium text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {players.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#f7df8b]">
                        #{String(p.seatNumber).padStart(2, "0")}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">
                          {p.fullName}
                        </div>
                        <div className="font-mono text-xs text-zinc-400">
                          @{p.chessComUsername}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-zinc-300">
                        {p.whatsapp}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-zinc-400">
                        {p.paymentReference || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs">
                        <span className="font-bold text-[#f7df8b]">
                          {p.points.toFixed(1)}
                        </span>{" "}
                        <span className="text-zinc-500">
                          / {p.buchholz.toFixed(1)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleTogglePayment(p.id, p.paymentStatus)
                            }
                            disabled={loading}
                            className={`rounded-full px-3 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                              p.paymentStatus === "confirmed"
                                ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                                : "bg-amber-500/20 border-amber-400/40 text-amber-200"
                            }`}
                          >
                            {p.paymentStatus === "confirmed"
                              ? "Confirmé"
                              : "Valider 1 500 F"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePlayer(p)}
                            disabled={loading}
                            aria-label={`Supprimer ${p.fullName}`}
                            className="rounded-lg border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/25 cursor-pointer"
                          >
                            <TrashIcon className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
