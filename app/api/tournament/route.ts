import { connection, NextResponse } from "next/server";
import { TOURNAMENT_CONFIG } from "@/lib/tournament-config";
import {
  getTournamentState,
  sortStandings,
  toPublicPlayer,
} from "@/lib/tournament-store";

export async function GET() {
  await connection();

  try {
    const { state, meta } = await getTournamentState();
    const publicPlayers = state.players.map(toPublicPlayer);
    const standings = sortStandings(publicPlayers);
    const confirmedCount = publicPlayers.filter(
      (p) => p.paymentStatus === "confirmed"
    ).length;

    return NextResponse.json({
      maxPlayers: TOURNAMENT_CONFIG.maxPlayers,
      totalCount: publicPlayers.length,
      confirmedCount,
      spotsRemaining: Math.max(
        0,
        TOURNAMENT_CONFIG.maxPlayers - publicPlayers.length
      ),
      players: [...publicPlayers].sort((a, b) => a.seatNumber - b.seatNumber),
      standings,
      rounds: state.rounds,
      matches: state.matches,
      backend: meta.backend,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur lors du chargement.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
