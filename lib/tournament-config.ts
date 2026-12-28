export type SkillLevel = "novice" | "debutant" | "amateur";
export type PaymentStatus = "pending" | "confirmed";
export type RoundStatus = "upcoming" | "live" | "completed";
export type MatchResult = "pending" | "1-0" | "0-1" | "1/2-1/2";

export interface PlayerRecord {
  id: string;
  seatNumber: number;
  fullName: string;
  chessComUsername: string;
  chessComAvatar: string | null;
  chessComRating: number;
  whatsapp: string;
  email: string | null;
  skillLevel: SkillLevel;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  points: number;
  buchholz: number;
  wins: number;
  draws: number;
  losses: number;
  createdAt: string;
}

export interface PublicPlayer {
  id: string;
  seatNumber: number;
  fullName: string;
  chessComUsername: string;
  chessComAvatar: string | null;
  chessComRating: number;
  skillLevel: SkillLevel;
  paymentStatus: PaymentStatus;
  points: number;
  buchholz: number;
  wins: number;
  draws: number;
  losses: number;
  createdAt: string;
}

export interface RoundRecord {
  roundNumber: number;
  status: RoundStatus;
  scheduledLabel: string;
}

export interface MatchRecord {
  id: string;
  roundNumber: number;
  boardNumber: number;
  whitePlayerId: string;
  blackPlayerId: string | null; // null = exempt (bye) si nombre impair
  result: MatchResult;
  chessComGameUrl: string | null;
}

export const TOURNAMENT_CONFIG = {
  name: "CROWN CHESS CUP",
  edition: "ÉDITION 01",
  motto: "Prestige et Domination",
  audience: "Débutants",
  maxPlayers: 30,
  entryFee: 1500,
  entryFeeFormatted: "1 500 FCFA",
  platform: "Chess.com",
  cadence: "10 minutes",
  cadenceDetail: "Rapide 10+0 (10 min par joueur)",
  format: "Système Suisse",
  totalRounds: 5,
  formatSummary: "Suisse • 5 Rondes",
  rewardsSummary: "Top 3 récompensés",
  // Date cible par défaut (configurable via NEXT_PUBLIC_TOURNAMENT_DATE)
  defaultStartDateIso: "2027-01-16T15:00:00.000Z",
  organizerWhatsapp:
    process.env.NEXT_PUBLIC_ORGANIZER_WHATSAPP || "+229 / +225 / +221 (Groupe officiel)",
  skillLevels: [
    {
      value: "novice" as SkillLevel,
      label: "Novice complet",
      description: "Je connais les règles et je veux vivre mon 1er tournoi.",
    },
    {
      value: "debutant" as SkillLevel,
      label: "Débutant régulier",
      description: "Je joue de temps en temps sur Chess.com (400 – 900 Elo).",
    },
    {
      value: "amateur" as SkillLevel,
      label: "Amateur progression",
      description: "Je m'entraîne régulièrement (900 – 1200 Elo max).",
    },
  ],
  prizes: [
    {
      rank: 1,
      title: "Champion Crown Chess Cup",
      medal: "OR",
      subtitle: "1ère Place • Couronne d'Or",
      shareLabel: "50% de la cagnotte + Titre Officiel",
      highlight: "22 500 FCFA*",
      perks: [
        "Récompense principale du podium (50% de la dotation)",
        "Badge numérique « Champion Édition 01 »",
        "Qualification prioritaire gratuite pour l'Édition 02",
      ],
    },
    {
      rank: 2,
      title: "Vice-Champion Royal",
      medal: "ARGENT",
      subtitle: "2ème Place • Médaille d'Argent",
      shareLabel: "30% de la cagnotte",
      highlight: "13 500 FCFA*",
      perks: [
        "2ème prix du podium (30% de la dotation)",
        "Certificat officiel Vice-Champion Édition 01",
        "Mise en avant sur le tableau d'honneur du site",
      ],
    },
    {
      rank: 3,
      title: "Troisième du Trône",
      medal: "BRONZE",
      subtitle: "3ème Place • Médaille de Bronze",
      shareLabel: "20% de la cagnotte",
      highlight: "9 000 FCFA*",
      perks: [
        "3ème prix du podium (20% de la dotation)",
        "Certificat officiel Podium Édition 01",
        "Accès prioritaire aux prochaines éditions",
      ],
    },
  ],
  roundsSchedule: [
    {
      roundNumber: 1,
      title: "Ronde 1 — Ouverture",
      timing: "Coup d'envoi • T+00 min",
      desc: "Premiers appariements aléatoires contrôlés. Tous les joueurs entrent dans l'arène simultanément.",
    },
    {
      roundNumber: 2,
      title: "Ronde 2 — Montée en Pression",
      timing: "T+25 min",
      desc: "Les vainqueurs de la R1 s'affrontent entre eux ; les autres joueurs jouent pour se relancer.",
    },
    {
      roundNumber: 3,
      title: "Ronde 3 — Mi-Tournoi",
      timing: "T+50 min",
      desc: "Les leaders se détachent en haut du tableau. Le départage Buchholz commence à peser.",
    },
    {
      roundNumber: 4,
      title: "Ronde 4 — Avant-Dernier Virage",
      timing: "T+75 min",
      desc: "Matchs décisifs pour sécuriser une place sur le podium des 3 premiers.",
    },
    {
      roundNumber: 5,
      title: "Ronde 5 — Finale Suisse",
      timing: "T+100 min",
      desc: "Dernière ronde décisive ! Remise virtuelle de la couronne et annonce officielle du Top 3.",
    },
  ],
  rules: [
    {
      number: "01",
      title: "Tournoi strictement réservé aux Débutants",
      body: "La CROWN CHESS CUP Édition 01 est conçue pour offrir un cadre bienveillant et compétitif aux joueurs débutants. Les comptes suspects ou surclassés peuvent être vérifiés par l'organisateur avant le lancement.",
    },
    {
      number: "02",
      title: "Système Suisse : 5 rondes, zéro élimination",
      body: "Contrairement à une élimination directe, personne n'est éliminé ! Chaque inscrit joue ses 5 parties de 10 minutes. Victoire = 1 pt, Nulle = 0,5 pt, Défaite = 0 pt. En cas d'égalité, le départage Buchholz (somme des points des adversaires affrontés) tranche.",
    },
    {
      number: "03",
      title: "Parties jouées sur Chess.com en 10 minutes (Rapide)",
      body: "Chaque joueur doit disposer d'un compte Chess.com actif avant le début du tournoi. Les parties se jouent en cadence 10 minutes sans incrément (10+0) sur le club/tournoi officiel Chess.com.",
    },
    {
      number: "04",
      title: "Confirmation de place — 1 500 FCFA (30 places max)",
      body: "Le tournoi est strictement limité à 30 participants. Votre pré-inscription réserve votre siège ; votre place est définitivement validée dès confirmation de la participation de 1 500 FCFA auprès de l'organisateur.",
    },
    {
      number: "05",
      title: "Fair-Play & Anti-Triche absolu",
      body: "L'utilisation de moteurs d'analyse (Stockfish, bots ou aide extérieure) pendant une partie entraîne une disqualification immédiate et sans remboursement, appuyée par la détection Fair-Play de Chess.com.",
    },
  ],
} as const;

export function getTournamentStartDateIso(): string {
  return (
    process.env.NEXT_PUBLIC_TOURNAMENT_DATE ||
    TOURNAMENT_CONFIG.defaultStartDateIso
  );
}
