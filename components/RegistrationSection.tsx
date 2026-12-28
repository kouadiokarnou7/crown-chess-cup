"use client";

import { useState } from "react";
import {
  TOURNAMENT_CONFIG,
  type PublicPlayer,
  type SkillLevel,
} from "@/lib/tournament-config";
import { useTournament } from "@/components/TournamentContext";
import { RoyalLink, useRoyalLoader } from "@/components/ui/RoyalLoader";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CopyIcon,
  CrownIcon,
  ExternalLinkIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

interface ChessVerifyResult {
  exists: boolean | null;
  verifiedOnline: boolean;
  username?: string;
  avatar?: string | null;
  profileUrl?: string;
  rapidRating?: number;
  beginnerWarning?: string | null;
  message?: string;
  error?: string;
}

export function RegistrationSection() {
  const { data, refreshTournament } = useTournament();
  const { withLoader } = useRoyalLoader();

  const [fullName, setFullName] = useState("");
  const [chessComUsername, setChessComUsername] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("debutant");
  const [paymentReference, setPaymentReference] = useState("");
  const [acceptRules, setAcceptRules] = useState(false);

  const [verifying, setVerifying] = useState(false);
  const [verifyData, setVerifyData] = useState<ChessVerifyResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<PublicPlayer | null>(null);
  const [copied, setCopied] = useState(false);

  const isFull = data.totalCount >= data.maxPlayers;
  const spotsRemaining = Math.max(0, data.maxPlayers - data.totalCount);

  const handleVerifyChessCom = async () => {
    const clean = chessComUsername.trim();
    if (clean.length < 3) return;
    setVerifying(true);
    setVerifyData(null);
    setErrorMsg(null);
    try {
      const result = await withLoader("Vérification Chess.com...", async () => {
        const res = await fetch(
          `/api/chess-verify?username=${encodeURIComponent(clean)}`
        );
        return (await res.json()) as ChessVerifyResult;
      });
      setVerifyData(result);
    } catch {
      setVerifyData({
        exists: null,
        verifiedOnline: false,
        username: clean,
        message:
          "Vérification hors-ligne : votre pseudo sera contrôlé manuellement.",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!acceptRules) {
      setErrorMsg("Acceptez le règlement Fair-Play pour continuer.");
      return;
    }

    if (verifyData?.verifiedOnline && verifyData.exists === false) {
      setErrorMsg(
        `Le pseudo Chess.com « ${chessComUsername} » est introuvable.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await withLoader(
        "Attribution de votre siège...",
        async () => {
          const res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fullName,
              chessComUsername: verifyData?.username || chessComUsername,
              chessComAvatar: verifyData?.avatar || null,
              chessComRating: verifyData?.rapidRating || 0,
              whatsapp,
              email: email.trim() || null,
              skillLevel,
              paymentReference: paymentReference.trim() || null,
            }),
          });
          const json = (await res.json()) as {
            success?: boolean;
            ticket?: PublicPlayer;
            error?: string;
          };
          return { ok: res.ok, json };
        }
      );

      if (!response.ok || !response.json.ticket) {
        setErrorMsg(
          response.json.error || "Impossible de finaliser l'inscription."
        );
        return;
      }

      setCreatedTicket(response.json.ticket);
      await refreshTournament(false);
    } catch {
      setErrorMsg("Erreur réseau. Réessayez dans un instant.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTicket = async () => {
    if (!createdTicket) return;
    const summary = [
      `PASS OFFICIEL — ${TOURNAMENT_CONFIG.name} (${TOURNAMENT_CONFIG.edition})`,
      `Siège : #${String(createdTicket.seatNumber).padStart(2, "0")} / ${data.maxPlayers}`,
      `Joueur : ${createdTicket.fullName}`,
      `Chess.com : @${createdTicket.chessComUsername}`,
      `Participation : ${TOURNAMENT_CONFIG.entryFeeFormatted}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard indisponible
    }
  };

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 space-y-8">
        {/* En-tête court */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#121118] px-3.5 py-1 text-xs font-mono tabular-nums text-[#f7df8b]">
            <span>
              {data.totalCount} / {data.maxPlayers} inscrits
            </span>
            <span className="text-zinc-600">•</span>
            <span>{TOURNAMENT_CONFIG.entryFeeFormatted}</span>
          </div>
          <h1 className="font-royal text-3xl sm:text-4xl font-bold text-white text-balance">
            Réserver mon <span className="text-gold-gradient">Siège</span>
          </h1>
          <p className="text-sm text-zinc-400 text-pretty">
            Tournoi Débutants sur Chess.com (10 min, 5 rondes Suisses).
          </p>
        </div>

        {/* Formulaire Express ou Ticket Royal */}
        {createdTicket ? (
          <div className="glass-gold rounded-3xl p-6 sm:p-8 border-[#f7df8b]/45 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-400">
                  <CheckCircleIcon className="size-6" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-emerald-400">
                    Siège réservé
                  </div>
                  <h2 className="font-royal text-xl font-bold text-white">
                    Ticket Royal
                  </h2>
                </div>
              </div>
              <div className="rounded-xl border border-[#f7df8b]/40 bg-[#d4af37]/15 px-4 py-2 text-center">
                <div className="text-[11px] text-[#f7df8b]">Siège</div>
                <div className="font-mono text-2xl font-extrabold text-white tabular-nums">
                  #{String(createdTicket.seatNumber).padStart(2, "0")}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#d4af37]/35 bg-black/55 p-5 flex flex-col sm:flex-row items-center gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/image01.png"
                alt="Blason Crown Chess Cup"
                className="size-24 rounded-xl object-cover border border-[#d4af37]/40 shrink-0"
              />
              <div className="text-center sm:text-left space-y-1.5">
                <div className="font-royal text-xl font-bold text-white">
                  {createdTicket.fullName}
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-mono">
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[#f7df8b]">
                    @{createdTicket.chessComUsername}
                  </span>
                  <span className="rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-1 text-amber-300">
                    En attente de validation ({TOURNAMENT_CONFIG.entryFeeFormatted})
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs text-zinc-300 text-pretty">
              Confirmez votre participation de{" "}
              <strong className="text-[#f7df8b]">1 500 FCFA</strong> auprès de
              l&apos;organisateur ({TOURNAMENT_CONFIG.organizerWhatsapp}) pour
              valider définitivement votre place.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCopyTicket}
                className="btn-royal inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
              >
                <CopyIcon className="size-4" />
                <span>{copied ? "Ticket copié" : "Copier mon Ticket"}</span>
              </button>
              <RoyalLink
                href="/tournoi"
                loadingLabel="Chargement du classement..."
                className="inline-flex items-center rounded-full border border-[#d4af37]/35 bg-white/5 px-5 py-3 text-xs font-semibold text-[#f7df8b] hover:bg-[#d4af37]/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
              >
                Voir ma place dans le classement
              </RoyalLink>
            </div>
          </div>
        ) : isFull ? (
          <div className="glass-gold rounded-3xl p-8 text-center space-y-4">
            <CrownIcon className="size-10 mx-auto text-[#f7df8b]" />
            <h2 className="font-royal text-2xl font-bold text-white text-balance">
              Les 30 places sont complètes
            </h2>
            <p className="text-sm text-zinc-400 text-pretty">
              Suivez le tournoi en direct depuis la page Classement &amp; Rondes.
            </p>
            <RoyalLink
              href="/tournoi"
              loadingLabel="Chargement du classement..."
              className="btn-royal inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs"
            >
              <span>Voir le classement</span>
            </RoyalLink>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="glass-gold rounded-3xl p-6 sm:p-8 space-y-5"
          >
            {/* 1. Pseudo Chess.com */}
            <div className="space-y-1.5">
              <label
                htmlFor="chess-username"
                className="block text-xs font-semibold text-zinc-300"
              >
                Pseudo Chess.com *
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="chess-username"
                  type="text"
                  required
                  value={chessComUsername}
                  onChange={(e) => {
                    setChessComUsername(e.target.value);
                    setVerifyData(null);
                  }}
                  onBlur={() => {
                    if (
                      chessComUsername.trim().length >= 3 &&
                      !verifyData &&
                      !verifying
                    ) {
                      void handleVerifyChessCom();
                    }
                  }}
                  placeholder="Votre pseudo exact sur Chess.com"
                  className="flex-1 rounded-xl border border-white/15 bg-black/60 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleVerifyChessCom}
                  disabled={verifying || chessComUsername.trim().length < 3}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-4 py-3 text-xs font-semibold text-[#f7df8b] hover:bg-[#d4af37]/25 disabled:opacity-45 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
                >
                  <ShieldCheckIcon className="size-4" />
                  <span>{verifying ? "Contrôle..." : "Vérifier"}</span>
                </button>
              </div>

              {verifyData && (
                <div
                  className={`mt-2 rounded-xl border p-3 text-xs flex items-center gap-3 ${
                    verifyData.exists === true
                      ? "border-emerald-500/40 bg-emerald-950/35 text-emerald-200"
                      : verifyData.exists === false
                        ? "border-red-500/40 bg-red-950/35 text-red-200"
                        : "border-amber-500/35 bg-amber-950/25 text-amber-200"
                  }`}
                >
                  {verifyData.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={verifyData.avatar}
                      alt={verifyData.username || "Avatar Chess.com"}
                      className="size-9 rounded-lg object-cover border border-[#d4af37]/40 shrink-0"
                    />
                  ) : verifyData.exists === false ? (
                    <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
                  ) : (
                    <CheckCircleIcon className="size-4 shrink-0 text-emerald-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    {verifyData.exists === true ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">
                          @{verifyData.username}
                        </span>
                        <span className="font-mono tabular-nums text-emerald-300">
                          {verifyData.rapidRating && verifyData.rapidRating > 0
                            ? `Elo ${verifyData.rapidRating}`
                            : "Débutant"}
                        </span>
                        {verifyData.profileUrl && (
                          <a
                            href={verifyData.profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#f7df8b] hover:underline"
                          >
                            Profil <ExternalLinkIcon className="size-3" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <span>{verifyData.error || verifyData.message}</span>
                    )}
                    {verifyData.beginnerWarning && (
                      <p className="mt-1 text-amber-300">
                        {verifyData.beginnerWarning}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 2 & 3. Nom & WhatsApp */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="full-name"
                  className="block text-xs font-semibold text-zinc-300"
                >
                  Nom &amp; Prénom *
                </label>
                <input
                  id="full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Jean Dupont"
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="whatsapp"
                  className="block text-xs font-semibold text-zinc-300"
                >
                  WhatsApp *
                </label>
                <input
                  id="whatsapp"
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+229 / +225 / +221..."
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
                />
              </div>
            </div>

            {/* 4. Niveau Débutant (1 ligne compacte) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-300">
                Niveau estimé *
              </span>
              <div className="grid grid-cols-3 gap-2">
                {TOURNAMENT_CONFIG.skillLevels.map((lvl) => {
                  const active = skillLevel === lvl.value;
                  return (
                    <button
                      key={lvl.value}
                      type="button"
                      onClick={() => setSkillLevel(lvl.value)}
                      className={`rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] ${
                        active
                          ? "border-[#f7df8b] bg-[#d4af37]/20 text-[#f7df8b]"
                          : "border-white/10 bg-black/45 text-zinc-300 hover:border-[#d4af37]/40"
                      }`}
                    >
                      {lvl.label.split(" ")[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Champs optionnels repliés (Progressive Disclosure) */}
            <details className="rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-xs">
              <summary className="cursor-pointer font-medium text-zinc-300 hover:text-[#f7df8b] select-none">
                + Ajouter un email ou une référence Mobile Money (optionnel)
              </summary>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="email" className="block text-zinc-400">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@exemple.com"
                    className="w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="payment-ref" className="block text-zinc-400">
                    Réf. Paiement 1 500 FCFA
                  </label>
                  <input
                    id="payment-ref"
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="ID transaction si déjà payé"
                    className="w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>
            </details>

            {/* Fair-Play */}
            <label className="flex items-start gap-3 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptRules}
                onChange={(e) => setAcceptRules(e.target.checked)}
                className="mt-0.5 size-4 accent-[#d4af37]"
              />
              <span className="text-pretty">
                J&apos;accepte le{" "}
                <RoyalLink
                  href="/reglement"
                  loadingLabel="Chargement du règlement..."
                  className="text-[#f7df8b] underline"
                >
                  règlement Fair-Play
                </RoyalLink>{" "}
                et m&apos;engage à régler la participation de 1 500 FCFA pour
                confirmer mon siège.
              </span>
            </label>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200 flex items-center gap-2"
              >
                <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-royal w-full rounded-full py-3.5 px-6 text-sm flex items-center justify-center gap-2 tabular-nums disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b]"
            >
              <CrownIcon className="size-4" />
              <span>
                {submitting
                  ? "Enregistrement..."
                  : `Valider mon inscription • ${TOURNAMENT_CONFIG.entryFeeFormatted}`}
              </span>
            </button>
          </form>
        )}

        {/* Rappel ultra-concis en 1 ligne */}
        {!createdTicket && !isFull && (
          <div className="rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-center text-xs text-zinc-400 tabular-nums">
            Plus que{" "}
            <strong className="text-[#f7df8b]">{spotsRemaining} places</strong>{" "}
            disponibles • Validation des 1 500 FCFA sur WhatsApp :{" "}
            <span className="font-mono text-zinc-200">
              {TOURNAMENT_CONFIG.organizerWhatsapp}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
