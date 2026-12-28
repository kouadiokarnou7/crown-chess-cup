import { connection, NextResponse } from "next/server";
import { TOURNAMENT_CONFIG } from "@/lib/tournament-config";
import { isSupabaseConfigured } from "@/lib/tournament-store";

export async function GET() {
  await connection();

  return NextResponse.json({
    status: "ok",
    tournament: TOURNAMENT_CONFIG.name,
    edition: TOURNAMENT_CONFIG.edition,
    backend: isSupabaseConfigured() ? "supabase" : "local",
    timestamp: new Date().toISOString(),
  });
}
