import { NextResponse } from "next/server";
import type { SkillLevel } from "@/lib/tournament-config";
import {
  isValidChessUsernameFormat,
  verifyChessComAccount,
} from "@/lib/chess-com";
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

    if (!isValidChessUsernameFormat(chessComUsername)) {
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

    // Vérification serveur systématique auprès de l'API officielle Chess.com
    const check = await verifyChessComAccount(chessComUsername);
    if (check.verifiedOnline && check.exists === false) {
      return NextResponse.json(
        {
          error:
            check.error ||
            `Le compte Chess.com « ${chessComUsername} » est introuvable.`,
        },
        { status: 422 }
      );
    }

    const canonicalUsername =
      check.exists === true ? check.username : chessComUsername;
    const resolvedAvatar =
      check.exists === true ? check.avatar : body.chessComAvatar || null;
    const resolvedRating =
      check.exists === true
        ? check.rapidRating
        : Number(body.chessComRating) || 0;

    const result = await registerPlayer({
      fullName,
      chessComUsername: canonicalUsername,
      chessComAvatar: resolvedAvatar,
      chessComRating: resolvedRating,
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
        chessVerifiedOnline: check.verifiedOnline,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Inscription impossible.";
    const status =
      message.includes("complet") || message.includes("déjà inscrit")
        ? 409
        : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
