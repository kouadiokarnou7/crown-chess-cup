import { connection, NextRequest, NextResponse } from "next/server";

interface ChessComProfile {
  username?: string;
  avatar?: string;
  url?: string;
  title?: string;
  country?: string;
}

interface ChessComStats {
  chess_rapid?: {
    last?: { rating?: number };
    best?: { rating?: number };
  };
  chess_blitz?: {
    last?: { rating?: number };
  };
}

export async function GET(request: NextRequest) {
  await connection();

  const rawUsername = request.nextUrl.searchParams.get("username") || "";
  const username = rawUsername.trim();

  if (!username || !/^[a-zA-Z0-9_-]{3,25}$/.test(username)) {
    return NextResponse.json(
      {
        exists: false,
        verifiedOnline: false,
        error:
          "Pseudo invalide (3 à 25 caractères : lettres, chiffres, tirets ou underscores).",
      },
      { status: 400 }
    );
  }

  const slug = encodeURIComponent(username.toLowerCase());
  const headers = {
    "User-Agent": "CrownChessCup/1.0 (Tournament Registration Portal)",
    Accept: "application/json",
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const profileRes = await fetch(
      `https://api.chess.com/pub/player/${slug}`,
      {
        headers,
        signal: controller.signal,
        cache: "no-store",
      }
    );
    clearTimeout(timer);

    if (profileRes.status === 404) {
      return NextResponse.json({
        exists: false,
        verifiedOnline: true,
        username,
        error: `Aucun compte Chess.com trouvé pour « ${username} ».`,
      });
    }

    if (!profileRes.ok) {
      return NextResponse.json({
        exists: null,
        verifiedOnline: false,
        username,
        message:
          "Chess.com ne répond pas momentanément. Vous pouvez poursuivre votre inscription normalement.",
      });
    }

    const profile = (await profileRes.json()) as ChessComProfile;

    let rapidRating = 0;
    try {
      const statsController = new AbortController();
      const statsTimer = setTimeout(() => statsController.abort(), 3500);
      const statsRes = await fetch(
        `https://api.chess.com/pub/player/${slug}/stats`,
        {
          headers,
          signal: statsController.signal,
          cache: "no-store",
        }
      );
      clearTimeout(statsTimer);

      if (statsRes.ok) {
        const stats = (await statsRes.json()) as ChessComStats;
        rapidRating =
          stats.chess_rapid?.last?.rating ??
          stats.chess_blitz?.last?.rating ??
          0;
      }
    } catch {
      // Les stats sont optionnelles
    }

    const isBeginnerWarning = rapidRating > 1300;

    return NextResponse.json({
      exists: true,
      verifiedOnline: true,
      username: profile.username || username,
      avatar: profile.avatar || null,
      profileUrl: profile.url || `https://www.chess.com/member/${slug}`,
      rapidRating,
      beginnerWarning: isBeginnerWarning
        ? `Attention : votre Elo Rapide (${rapidRating}) dépasse le seuil habituel Débutants (~1200). L'organisateur vérifiera votre éligibilité.`
        : null,
    });
  } catch {
    return NextResponse.json({
      exists: null,
      verifiedOnline: false,
      username,
      message:
        "Vérification en direct indisponible hors-ligne : votre pseudo sera vérifié manuellement par l'organisateur.",
    });
  }
}
