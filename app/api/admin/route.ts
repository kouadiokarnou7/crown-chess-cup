import { NextResponse } from "next/server";
import type { MatchResult, PaymentStatus } from "@/lib/tournament-config";
import {
  deletePlayer,
  generateNextRound,
  getTournamentState,
  recordMatchResult,
  sortStandings,
  togglePlayerPayment,
} from "@/lib/tournament-store";

interface AdminRequestBody {
  passcode?: string;
  action?:
    | "list_full"
    | "toggle_payment"
    | "delete_player"
    | "generate_round"
    | "set_match_result";
  playerId?: string;
  paymentStatus?: PaymentStatus;
  roundNumber?: number;
  matchId?: string;
  result?: MatchResult;
}

function getExpectedPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || "crown2026";
}

function isAuthorized(request: Request, bodyPasscode?: string): boolean {
  const headerPass = request.headers.get("x-admin-passcode")?.trim();
  const provided = (bodyPasscode || headerPass || "").trim();
  return provided.length > 0 && provided === getExpectedPasscode();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AdminRequestBody;

    if (!isAuthorized(request, body.passcode)) {
      return NextResponse.json(
        { error: "Code organisateur invalide." },
        { status: 401 }
      );
    }

    switch (body.action) {
      case "list_full": {
        const { state, meta } = await getTournamentState();
        return NextResponse.json({
          players: [...state.players].sort(
            (a, b) => a.seatNumber - b.seatNumber
          ),
          standings: sortStandings(state.players),
          rounds: state.rounds,
          matches: state.matches,
          backend: meta.backend,
        });
      }

      case "toggle_payment": {
        if (!body.playerId || !body.paymentStatus) {
          return NextResponse.json(
            { error: "Paramètres playerId et paymentStatus requis." },
            { status: 400 }
          );
        }
        const updated = await togglePlayerPayment(
          body.playerId,
          body.paymentStatus
        );
        return NextResponse.json({
          success: true,
          players: [...updated.players].sort(
            (a, b) => a.seatNumber - b.seatNumber
          ),
          standings: sortStandings(updated.players),
          rounds: updated.rounds,
          matches: updated.matches,
        });
      }

      case "delete_player": {
        if (!body.playerId) {
          return NextResponse.json(
            { error: "Paramètre playerId requis." },
            { status: 400 }
          );
        }
        const updated = await deletePlayer(body.playerId);
        return NextResponse.json({
          success: true,
          players: [...updated.players].sort(
            (a, b) => a.seatNumber - b.seatNumber
          ),
          standings: sortStandings(updated.players),
          rounds: updated.rounds,
          matches: updated.matches,
        });
      }

      case "generate_round": {
        const { state, roundNumber } = await generateNextRound(body.roundNumber);
        return NextResponse.json({
          success: true,
          generatedRound: roundNumber,
          players: [...state.players].sort(
            (a, b) => a.seatNumber - b.seatNumber
          ),
          standings: sortStandings(state.players),
          rounds: state.rounds,
          matches: state.matches,
        });
      }

      case "set_match_result": {
        if (!body.matchId || !body.result) {
          return NextResponse.json(
            { error: "Paramètres matchId et result requis." },
            { status: 400 }
          );
        }
        const validResults: MatchResult[] = [
          "pending",
          "1-0",
          "0-1",
          "1/2-1/2",
        ];
        if (!validResults.includes(body.result)) {
          return NextResponse.json(
            { error: "Résultat invalide." },
            { status: 400 }
          );
        }
        const updated = await recordMatchResult(body.matchId, body.result);
        return NextResponse.json({
          success: true,
          players: [...updated.players].sort(
            (a, b) => a.seatNumber - b.seatNumber
          ),
          standings: sortStandings(updated.players),
          rounds: updated.rounds,
          matches: updated.matches,
        });
      }

      default:
        return NextResponse.json(
          { error: "Action admin inconnue." },
          { status: 400 }
        );
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur d'administration.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
