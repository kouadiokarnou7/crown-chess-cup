export interface ChessComProfile {
  username?: string;
  player_id?: number;
  avatar?: string;
  url?: string;
  status?: string;
  title?: string;
  joined?: number;
}

export interface ChessComStats {
  chess_rapid?: {
    last?: { rating?: number };
    best?: { rating?: number };
  };
  chess_blitz?: {
    last?: { rating?: number };
  };
}

export interface VerifiedChessAccount {
  exists: boolean | null; // null = hors-ligne / API indisponible
  verifiedOnline: boolean;
  username: string;
  avatar: string | null;
  profileUrl: string;
  rapidRating: number;
  fairPlayBanned: boolean;
  beginnerWarning: string | null;
  error?: string;
  message?: string;
}

export function isValidChessUsernameFormat(username: string): boolean {
  return /^[a-zA-Z0-9_-]{3,25}$/.test(username.trim());
}

/**
 * Vérifie un compte joueur auprès de l'API publique officielle Chess.com (PubAPI).
 * Aucune clé API requise. Détecte également les comptes fermés pour triche (fair_play_violations).
 */
export async function verifyChessComAccount(
  rawUsername: string
): Promise<VerifiedChessAccount> {
  const username = rawUsername.trim();
  const slug = encodeURIComponent(username.toLowerCase());
  const defaultProfileUrl = `https://www.chess.com/member/${slug}`;

  if (!isValidChessUsernameFormat(username)) {
    return {
      exists: false,
      verifiedOnline: false,
      username,
      avatar: null,
      profileUrl: defaultProfileUrl,
      rapidRating: 0,
      fairPlayBanned: false,
      beginnerWarning: null,
      error:
        "Pseudo invalide (3 à 25 caractères : lettres, chiffres, tirets ou underscores).",
    };
  }

  const headers = {
    "User-Agent": "CrownChessCup/1.0 (Official Tournament Verification)",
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
      return {
        exists: false,
        verifiedOnline: true,
        username,
        avatar: null,
        profileUrl: defaultProfileUrl,
        rapidRating: 0,
        fairPlayBanned: false,
        beginnerWarning: null,
        error: `Aucun compte Chess.com n'existe sous le pseudo « ${username} ».`,
      };
    }

    if (!profileRes.ok) {
      return {
        exists: null,
        verifiedOnline: false,
        username,
        avatar: null,
        profileUrl: defaultProfileUrl,
        rapidRating: 0,
        fairPlayBanned: false,
        beginnerWarning: null,
        message:
          "Chess.com ne répond pas momentanément. Votre pseudo sera vérifié par l'organisateur.",
      };
    }

    const profile = (await profileRes.json()) as ChessComProfile;
    const accountStatus = (profile.status || "").toLowerCase();
    const fairPlayBanned = accountStatus.includes("fair_play");

    if (fairPlayBanned || accountStatus.startsWith("closed")) {
      return {
        exists: false,
        verifiedOnline: true,
        username: profile.username || username,
        avatar: profile.avatar || null,
        profileUrl: profile.url || defaultProfileUrl,
        rapidRating: 0,
        fairPlayBanned,
        beginnerWarning: null,
        error: fairPlayBanned
          ? "Ce compte Chess.com a été fermé pour infraction Fair-Play et ne peut pas participer."
          : "Ce compte Chess.com est fermé ou désactivé.",
      };
    }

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
      // Les statistiques sont optionnelles si le joueur n'a pas encore de parties classées
    }

    return {
      exists: true,
      verifiedOnline: true,
      username: profile.username || username,
      avatar: profile.avatar || null,
      profileUrl: profile.url || defaultProfileUrl,
      rapidRating,
      fairPlayBanned: false,
      beginnerWarning:
        rapidRating > 1300
          ? `Elo Rapide détecté (${rapidRating}) supérieur au seuil habituel Débutants (~1200) : validation soumise à l'organisateur.`
          : null,
    };
  } catch {
    return {
      exists: null,
      verifiedOnline: false,
      username,
      avatar: null,
      profileUrl: defaultProfileUrl,
      rapidRating: 0,
      fairPlayBanned: false,
      beginnerWarning: null,
      message:
        "Vérification en direct indisponible hors-ligne : votre pseudo sera vérifié par l'organisateur.",
    };
  }
}
