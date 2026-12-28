import { NextResponse } from "next/server";
import type { SkillLevel } from "@/lib/tournament-config";
import { registerPlayer, toPublicPlayer } from "@/lib/tournament-store";

interface RegisterPayload {
  fullName?: string;
  chessComUsername?: string;
  chessComAvatar?: string | null;
  chessComRating?: number;
  whatsapp?: string;
  email?: string | null;
  skillLevel?: SkillLevel;
  paymentReference?: string | null;
}

const VALID_LEVELS: SkillLevel[] = ["novice", "debutant", "amateur"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterPayload;

    const fullName = (body.fullName || "").trim();
    const chessComUsername = (body.chessComUsername || "").trim();
    const whatsapp = (body.whatsapp || "").trim();
    const email = (body.email || "").trim() || null;
    const skillLevel: SkillLevel = VALID_LEVELS.includes(
      body.skillLevel as SkillLevel
    )
      ? (body.skillLevel as SkillLevel)
      : "debutant";
    const paymentReference = (body.paymentReference || "").trim() || null;

    if (fullName.length < 2 || fullName.length > 80) {
      return NextResponse.json(
        { error: "Veuillez saisir votre nom complet (2 à 80 caractères)." },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z0-9_-]{3,25}$/.test(chessComUsername)) {
      return NextResponse.json(
        {
          error:
            "Pseudo Chess.com invalide (3 à 25 caractères, sans espace).",
        },
        { status: 400 }
      );
    }

    if (whatsapp.length < 6 || whatsapp.length > 30) {
      return NextResponse.json(
        {
          error:
            "Veuillez fournir un numéro WhatsApp valide pour les appariements et la validation des 1 500 FCFA.",
        },
        { status: 400 }
      );
    }

    const result = await registerPlayer({
      fullName,
      chessComUsername,
      chessComAvatar: body.chessComAvatar || null,
      chessComRating: Number(body.chessComRating) || 0,
      whatsapp,
      email,
      skillLevel,
      paymentReference,
    });

    return NextResponse.json(
      {
        success: true,
        ticket: toPublicPlayer(result.player),
        totalCount: result.totalCount,
        backend: result.backend,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Inscription impossible.";
    const status = message.includes("complet") || message.includes("déjà inscrit")
      ? 409
      : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
