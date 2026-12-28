import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import {
  TOURNAMENT_CONFIG,
  type MatchRecord,
  type MatchResult,
  type PaymentStatus,
  type PlayerRecord,
  type PublicPlayer,
  type RoundRecord,
  type SkillLevel,
} from "./tournament-config";

export interface TournamentState {
  players: PlayerRecord[];
  rounds: RoundRecord[];
  matches: MatchRecord[];
}

export interface StorageMeta {
  backend: "supabase" | "local";
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "tournament-dev.json");

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const key = serviceKey || anonKey;
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

function createInitialSeedState(): TournamentState {
  const players: PlayerRecord[] = [];

  const rounds: RoundRecord[] = TOURNAMENT_CONFIG.roundsSchedule.map((r) => ({
    roundNumber: r.roundNumber,
    status: "upcoming",
    scheduledLabel: r.title,
  }));

  return { players, rounds, matches: [] };
}

// ---------- Local JSON Persistence ----------

async function readLocalState(): Promise<TournamentState> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as TournamentState;
    if (
      Array.isArray(parsed.players) &&
      Array.isArray(parsed.rounds) &&
      Array.isArray(parsed.matches)
    ) {
      return parsed;
    }
  } catch {
    // Fichier inexistant ou invalide : initialisation automatique
  }
  const initial = createInitialSeedState();
  await writeLocalState(initial);
  return initial;
}

async function writeLocalState(state: TournamentState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
}

// ---------- Supabase PostgREST Direct Helpers (Zero SDK) ----------

async function supabaseRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase n'est pas configuré.");
  }

  const headers = new Headers(options.headers);
  headers.set("apikey", cfg.key);
  headers.set("Authorization", `Bearer ${cfg.key}`);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${cfg.url}/rest/v1/${endpoint}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase REST (${res.status}): ${text}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

interface DbRegistrationRow {
  id: string;
  seat_number: number;
  full_name: string;
  chess_com_username: string;
  chess_com_avatar: string | null;
  chess_com_rating: number;
  whatsapp: string;
  email: string | null;
  skill_level: SkillLevel;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  points: number | string;
  buchholz: number | string;
  wins: number;
  draws: number;
  losses: number;
  created_at: string;
}

interface DbRoundRow {
  round_number: number;
  status: "upcoming" | "live" | "completed";
  scheduled_label: string;
}

interface DbMatchRow {
  id: string;
  round_number: number;
  board_number: number;
  white_player_id: string;
  black_player_id: string | null;
  result: MatchResult;
  chess_com_game_url: string | null;
}

function mapRegistrationRow(row: DbRegistrationRow): PlayerRecord {
  return {
    id: row.id,
    seatNumber: Number(row.seat_number),
    fullName: row.full_name,
    chessComUsername: row.chess_com_username,
    chessComAvatar: row.chess_com_avatar,
    chessComRating: Number(row.chess_com_rating || 0),
    whatsapp: row.whatsapp,
    email: row.email,
    skillLevel: row.skill_level,
    paymentStatus: row.payment_status,
    paymentReference: row.payment_reference,
    points: Number(row.points || 0),
    buchholz: Number(row.buchholz || 0),
    wins: Number(row.wins || 0),
    draws: Number(row.draws || 0),
    losses: Number(row.losses || 0),
    createdAt: row.created_at,
  };
}

// ---------- Core Swiss Standings & Buchholz Engine ----------

export function recalculateStandings(
  players: PlayerRecord[],
  matches: MatchRecord[]
): PlayerRecord[] {
  const stats = new Map<
    string,
    { points: number; wins: number; draws: number; losses: number; opponents: string[] }
  >();

  for (const p of players) {
    stats.set(p.id, { points: 0, wins: 0, draws: 0, losses: 0, opponents: [] });
  }

  for (const m of matches) {
    const white = stats.get(m.whitePlayerId);
    const black = m.blackPlayerId ? stats.get(m.blackPlayerId) : undefined;

    if (!white) continue;

    // Exempt (Bye) si nombre impair
    if (!m.blackPlayerId) {
      if (m.result === "1-0") {
        white.points += 1;
        white.wins += 1;
      }
      continue;
    }

    if (m.result === "pending") continue;

    if (black) {
      white.opponents.push(m.blackPlayerId);
      black.opponents.push(m.whitePlayerId);
    }

    if (m.result === "1-0") {
      white.points += 1;
      white.wins += 1;
      if (black) black.losses += 1;
    } else if (m.result === "0-1") {
      white.losses += 1;
      if (black) {
        black.points += 1;
        black.wins += 1;
      }
    } else if (m.result === "1/2-1/2") {
      white.points += 0.5;
      white.draws += 1;
      if (black) {
        black.points += 0.5;
        black.draws += 1;
      }
    }
  }

  return players.map((p) => {
    const s = stats.get(p.id)!;
    const buchholz = s.opponents.reduce((sum, oppId) => {
      const opp = stats.get(oppId);
      return sum + (opp ? opp.points : 0);
    }, 0);

    return {
      ...p,
      points: Number(s.points.toFixed(1)),
      buchholz: Number(buchholz.toFixed(1)),
      wins: s.wins,
      draws: s.draws,
      losses: s.losses,
    };
  });
}

export function sortStandings<T extends PublicPlayer>(players: T[]): T[] {
  return [...players].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.chessComRating !== a.chessComRating)
      return b.chessComRating - a.chessComRating;
    return a.seatNumber - b.seatNumber;
  });
}

export function toPublicPlayer(p: PlayerRecord): PublicPlayer {
  return {
    id: p.id,
    seatNumber: p.seatNumber,
    fullName: p.fullName,
    chessComUsername: p.chessComUsername,
    chessComAvatar: p.chessComAvatar,
    chessComRating: p.chessComRating,
    skillLevel: p.skillLevel,
    paymentStatus: p.paymentStatus,
    points: p.points,
    buchholz: p.buchholz,
    wins: p.wins,
    draws: p.draws,
    losses: p.losses,
    createdAt: p.createdAt,
  };
}

function generateSwissPairingsForRound(
  players: PlayerRecord[],
  existingMatches: MatchRecord[],
  roundNumber: number
): MatchRecord[] {
  // Priorité aux joueurs confirmés ; si moins de 2 confirmés, on prend tous les inscrits
  const confirmed = players.filter((p) => p.paymentStatus === "confirmed");
  const pool = sortStandings(confirmed.length >= 2 ? confirmed : players);

  if (pool.length < 2) {
    throw new Error("Il faut au moins 2 joueurs inscrits pour générer une ronde.");
  }

  // Historique des adversaires déjà rencontrés & équilibre couleurs
  const playedAgainst = new Map<string, Set<string>>();
  const whiteCount = new Map<string, number>();

  for (const p of pool) {
    playedAgainst.set(p.id, new Set());
    whiteCount.set(p.id, 0);
  }

  for (const m of existingMatches) {
    whiteCount.set(m.whitePlayerId, (whiteCount.get(m.whitePlayerId) || 0) + 1);
    if (m.blackPlayerId) {
      playedAgainst.get(m.whitePlayerId)?.add(m.blackPlayerId);
      playedAgainst.get(m.blackPlayerId)?.add(m.whitePlayerId);
    }
  }

  const remaining = [...pool];
  const newMatches: MatchRecord[] = [];
  let board = 1;

  while (remaining.length >= 2) {
    const p1 = remaining.shift()!;
    // Cherche le premier joueur avec score proche pas encore affronté
    let oppIndex = remaining.findIndex(
      (candidate) => !playedAgainst.get(p1.id)?.has(candidate.id)
    );
    if (oppIndex === -1) {
      oppIndex = 0; // Fallback ultime si tout le monde s'est déjà affronté
    }
    const p2 = remaining.splice(oppIndex, 1)[0];

    const p1Whites = whiteCount.get(p1.id) || 0;
    const p2Whites = whiteCount.get(p2.id) || 0;
    const p1GetsWhite = p1Whites <= p2Whites;

    newMatches.push({
      id: crypto.randomUUID(),
      roundNumber,
      boardNumber: board++,
      whitePlayerId: p1GetsWhite ? p1.id : p2.id,
      blackPlayerId: p1GetsWhite ? p2.id : p1.id,
      result: "pending",
      chessComGameUrl: null,
    });
  }

  // Si nombre impair : 1 joueur exempt (bye = 1 point)
  if (remaining.length === 1) {
    const byePlayer = remaining[0];
    newMatches.push({
      id: crypto.randomUUID(),
      roundNumber,
      boardNumber: board,
      whitePlayerId: byePlayer.id,
      blackPlayerId: null,
      result: "1-0",
      chessComGameUrl: null,
    });
  }

  return newMatches;
}

// ---------- Public Store API ----------

export async function getTournamentState(): Promise<{
  state: TournamentState;
  meta: StorageMeta;
}> {
  if (isSupabaseConfigured()) {
    try {
      const [regRows, roundRows, matchRows] = await Promise.all([
        supabaseRequest<DbRegistrationRow[]>(
          "registrations?select=*&order=seat_number.asc"
        ),
        supabaseRequest<DbRoundRow[]>(
          "rounds?select=*&order=round_number.asc"
        ),
        supabaseRequest<DbMatchRow[]>(
          "matches?select=*&order=round_number.asc,board_number.asc"
        ),
      ]);

      const players = regRows.map(mapRegistrationRow);
      const rounds: RoundRecord[] =
        roundRows.length > 0
          ? roundRows.map((r) => ({
              roundNumber: r.round_number,
              status: r.status,
              scheduledLabel: r.scheduled_label,
            }))
          : TOURNAMENT_CONFIG.roundsSchedule.map((r) => ({
              roundNumber: r.roundNumber,
              status: "upcoming",
              scheduledLabel: r.title,
            }));

      const matches: MatchRecord[] = matchRows.map((m) => ({
        id: m.id,
        roundNumber: m.round_number,
        boardNumber: m.board_number,
        whitePlayerId: m.white_player_id,
        blackPlayerId: m.black_player_id,
        result: m.result,
        chessComGameUrl: m.chess_com_game_url,
      }));

      return {
        state: {
          players: recalculateStandings(players, matches),
          rounds,
          matches,
        },
        meta: { backend: "supabase" },
      };
    } catch (error) {
      console.error("[CrownChess] Erreur Supabase, bascule locale :", error);
    }
  }

  const local = await readLocalState();
  return {
    state: {
      ...local,
      players: recalculateStandings(local.players, local.matches),
    },
    meta: { backend: "local" },
  };
}

export interface NewRegistrationInput {
  fullName: string;
  chessComUsername: string;
  chessComAvatar?: string | null;
  chessComRating?: number;
  whatsapp: string;
  email?: string | null;
  skillLevel: SkillLevel;
  paymentReference?: string | null;
}

export async function registerPlayer(
  input: NewRegistrationInput
): Promise<{ player: PlayerRecord; totalCount: number; backend: "supabase" | "local" }> {
  const { state, meta } = await getTournamentState();

  if (state.players.length >= TOURNAMENT_CONFIG.maxPlayers) {
    throw new Error(
      `Le tournoi est complet (${TOURNAMENT_CONFIG.maxPlayers}/${TOURNAMENT_CONFIG.maxPlayers} places réservées).`
    );
  }

  const normalizedUsername = input.chessComUsername.trim().toLowerCase();
  const duplicate = state.players.find(
    (p) => p.chessComUsername.toLowerCase() === normalizedUsername
  );
  if (duplicate) {
    throw new Error(
      `Le pseudo Chess.com "${input.chessComUsername.trim()}" est déjà inscrit (Siège #${String(
        duplicate.seatNumber
      ).padStart(2, "0")}).`
    );
  }

  // Trouver le plus petit numéro de siège libre entre 1 et 30
  const takenSeats = new Set(state.players.map((p) => p.seatNumber));
  let seatNumber = 1;
  while (takenSeats.has(seatNumber) && seatNumber <= TOURNAMENT_CONFIG.maxPlayers) {
    seatNumber++;
  }

  const newPlayer: PlayerRecord = {
    id: crypto.randomUUID(),
    seatNumber,
    fullName: input.fullName.trim(),
    chessComUsername: input.chessComUsername.trim(),
    chessComAvatar: input.chessComAvatar || null,
    chessComRating: Number.isFinite(input.chessComRating)
      ? Math.max(0, Math.round(input.chessComRating!))
      : 0,
    whatsapp: input.whatsapp.trim(),
    email: input.email?.trim() || null,
    skillLevel: input.skillLevel,
    paymentStatus: "pending",
    paymentReference: input.paymentReference?.trim() || null,
    points: 0,
    buchholz: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    createdAt: new Date().toISOString(),
  };

  if (meta.backend === "supabase") {
    const inserted = await supabaseRequest<DbRegistrationRow[]>(
      "registrations",
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          id: newPlayer.id,
          seat_number: newPlayer.seatNumber,
          full_name: newPlayer.fullName,
          chess_com_username: newPlayer.chessComUsername,
          chess_com_avatar: newPlayer.chessComAvatar,
          chess_com_rating: newPlayer.chessComRating,
          whatsapp: newPlayer.whatsapp,
          email: newPlayer.email,
          skill_level: newPlayer.skillLevel,
          payment_status: newPlayer.paymentStatus,
          payment_reference: newPlayer.paymentReference,
        }),
      }
    );
    const created = inserted?.[0] ? mapRegistrationRow(inserted[0]) : newPlayer;
    return {
      player: created,
      totalCount: state.players.length + 1,
      backend: "supabase",
    };
  }

  const updated: TournamentState = {
    ...state,
    players: [...state.players, newPlayer],
  };
  await writeLocalState(updated);
  return {
    player: newPlayer,
    totalCount: updated.players.length,
    backend: "local",
  };
}

export async function togglePlayerPayment(
  playerId: string,
  status: PaymentStatus
): Promise<TournamentState> {
  const { state, meta } = await getTournamentState();
  const target = state.players.find((p) => p.id === playerId);
  if (!target) throw new Error("Joueur introuvable.");

  if (meta.backend === "supabase") {
    await supabaseRequest(`registrations?id=eq.${encodeURIComponent(playerId)}`, {
      method: "PATCH",
      body: JSON.stringify({ payment_status: status }),
    });
    return (await getTournamentState()).state;
  }

  const updated: TournamentState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, paymentStatus: status } : p
    ),
  };
  await writeLocalState(updated);
  return updated;
}

export async function deletePlayer(playerId: string): Promise<TournamentState> {
  const { state, meta } = await getTournamentState();

  if (meta.backend === "supabase") {
    await supabaseRequest(`registrations?id=eq.${encodeURIComponent(playerId)}`, {
      method: "DELETE",
    });
    return (await getTournamentState()).state;
  }

  const remainingPlayers = state.players.filter((p) => p.id !== playerId);
  const remainingMatches = state.matches.filter(
    (m) => m.whitePlayerId !== playerId && m.blackPlayerId !== playerId
  );
  const updated: TournamentState = {
    ...state,
    players: recalculateStandings(remainingPlayers, remainingMatches),
    matches: remainingMatches,
  };
  await writeLocalState(updated);
  return updated;
}

export async function generateNextRound(
  requestedRound?: number
): Promise<{ state: TournamentState; roundNumber: number }> {
  const { state, meta } = await getTournamentState();

  const existingRoundNumbers = new Set(state.matches.map((m) => m.roundNumber));
  let targetRound = requestedRound;
  if (!targetRound) {
    for (let r = 1; r <= TOURNAMENT_CONFIG.totalRounds; r++) {
      if (!existingRoundNumbers.has(r)) {
        targetRound = r;
        break;
      }
    }
  }

  if (!targetRound || targetRound < 1 || targetRound > TOURNAMENT_CONFIG.totalRounds) {
    throw new Error("Les 5 rondes du système Suisse ont déjà été générées.");
  }

  if (existingRoundNumbers.has(targetRound)) {
    throw new Error(`La ronde ${targetRound} possède déjà des appariements.`);
  }

  const pairings = generateSwissPairingsForRound(
    state.players,
    state.matches,
    targetRound
  );

  if (meta.backend === "supabase") {
    await supabaseRequest("matches", {
      method: "POST",
      body: JSON.stringify(
        pairings.map((m) => ({
          id: m.id,
          round_number: m.roundNumber,
          board_number: m.boardNumber,
          white_player_id: m.whitePlayerId,
          black_player_id: m.blackPlayerId,
          result: m.result,
          chess_com_game_url: m.chessComGameUrl,
        }))
      ),
    });

    await supabaseRequest(`rounds?round_number=eq.${targetRound}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "live" }),
    });

    const refreshed = (await getTournamentState()).state;
    return { state: refreshed, roundNumber: targetRound };
  }

  const allMatches = [...state.matches, ...pairings];
  const updatedPlayers = recalculateStandings(state.players, allMatches);
  const updatedRounds: RoundRecord[] = state.rounds.map((r) => {
    if (r.roundNumber === targetRound) return { ...r, status: "live" };
    if (r.roundNumber < targetRound && r.status === "live") {
      return { ...r, status: "completed" };
    }
    return r;
  });

  const updated: TournamentState = {
    players: updatedPlayers,
    rounds: updatedRounds,
    matches: allMatches,
  };
  await writeLocalState(updated);
  return { state: updated, roundNumber: targetRound };
}

export async function recordMatchResult(
  matchId: string,
  result: MatchResult
): Promise<TournamentState> {
  const { state, meta } = await getTournamentState();
  const target = state.matches.find((m) => m.id === matchId);
  if (!target) throw new Error("Match introuvable.");

  const updatedMatches = state.matches.map((m) =>
    m.id === matchId ? { ...m, result } : m
  );
  const updatedPlayers = recalculateStandings(state.players, updatedMatches);

  // Vérifie si tous les matchs de cette ronde sont terminés
  const roundMatches = updatedMatches.filter(
    (m) => m.roundNumber === target.roundNumber
  );
  const isRoundComplete =
    roundMatches.length > 0 && roundMatches.every((m) => m.result !== "pending");

  if (meta.backend === "supabase") {
    await supabaseRequest(`matches?id=eq.${encodeURIComponent(matchId)}`, {
      method: "PATCH",
      body: JSON.stringify({ result }),
    });

    // Mise à jour des points & Buchholz de chaque joueur impacté
    await Promise.all(
      updatedPlayers.map((p) =>
        supabaseRequest(`registrations?id=eq.${encodeURIComponent(p.id)}`, {
          method: "PATCH",
          body: JSON.stringify({
            points: p.points,
            buchholz: p.buchholz,
            wins: p.wins,
            draws: p.draws,
            losses: p.losses,
          }),
        })
      )
    );

    await supabaseRequest(`rounds?round_number=eq.${target.roundNumber}`, {
      method: "PATCH",
      body: JSON.stringify({ status: isRoundComplete ? "completed" : "live" }),
    });

    return (await getTournamentState()).state;
  }

  const updatedRounds: RoundRecord[] = state.rounds.map((r) =>
    r.roundNumber === target.roundNumber
      ? { ...r, status: isRoundComplete ? "completed" : "live" }
      : r
  );

  const updated: TournamentState = {
    players: updatedPlayers,
    rounds: updatedRounds,
    matches: updatedMatches,
  };
  await writeLocalState(updated);
  return updated;
}
