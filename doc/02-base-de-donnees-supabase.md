# 02 — Base de Données Supabase & Déploiement Vercel

## Projet Supabase lié

- **Nom du projet** : `crown chess cup`
- **Project Ref** : `islgvxlilwbwswvenwfw`
- **URL API** : `https://islgvxlilwbwswvenwfw.supabase.co`
- **Migration SQL** : `supabase/migrations/20261228000000_crown_chess_cup.sql` (déjà appliquée en production via `npx supabase db push --remote`).

---

## Structure des Tables PostgreSQL

### 1. `public.registrations`
Stocke les 30 participants et leurs statistiques Suisses :
- `id` (`uuid`, clé primaire)
- `seat_number` (`integer`, unique, contrainte `between 1 and 30`)
- `full_name` (`text`)
- `chess_com_username` (`text`, index unique insensible à la casse `lower(chess_com_username)`)
- `chess_com_avatar` (`text`, URL de l'avatar Chess.com)
- `chess_com_rating` (`integer`, Elo Rapide détecté à l'inscription)
- `whatsapp` (`text`, privé — visible uniquement par l'organisateur dans `/admin`)
- `email` (`text`, optionnel, privé)
- `skill_level` (`novice` | `debutant` | `amateur`)
- `payment_status` (`pending` | `confirmed`)
- `payment_reference` (`text`, référence Mobile Money `1 500 FCFA`)
- `points` (`numeric(3,1)`), `buchholz` (`numeric(4,1)`), `wins`, `draws`, `losses`

### 2. `public.rounds`
Pré-peuplée avec les **5 rondes** (`round_number` de `1` à `5`) et leur statut (`upcoming`, `live`, `completed`).

### 3. `public.matches`
Stocke chaque échiquier généré par l'algorithme Suisse :
- `round_number` (`1..5`), `board_number` (`1..15`)
- `white_player_id`, `black_player_id` (`null` si nombre impair = joueur exempt *Bye* crédité de `1-0`)
- `result` (`pending` | `1-0` | `0-1` | `1/2-1/2`)

---

## Mode Hybride Intelligent (`lib/tournament-store.ts`)

Le store utilise l'API REST native PostgREST de Supabase (`fetch` standard, zéro dépendance SDK supplémentaire) :

1. **Mode Cloud Supabase** : activé automatiquement dès que `NEXT_PUBLIC_SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` (ou `NEXT_PUBLIC_SUPABASE_ANON_KEY`) sont renseignés dans `.env`.
2. **Mode Local Développement** : si ces variables sont absentes, les données sont enregistrées dans `.data/tournament-dev.json` (ignoré par Git, initialisé à `0 / 30` joueurs).

> **Important pour `/admin` en production** : Renseignez `SUPABASE_SERVICE_ROLE_KEY` dans les variables d'environnement serveur (`.env` local et dashboard Vercel) afin que les routes serveur `/api/admin` puissent mettre à jour les paiements, générer les matchs et recalculer les scores malgré le RLS public.

---

## Variables d'environnement à configurer sur Vercel (`.env`)

```env
NEXT_PUBLIC_SUPABASE_URL="https://islgvxlilwbwswvenwfw.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="votre_cle_anon_publique"
SUPABASE_SERVICE_ROLE_KEY="votre_cle_service_role_secrete"

ADMIN_PASSCODE="votre_mot_de_passe_organisateur_solide"
NEXT_PUBLIC_TOURNAMENT_DATE="2027-01-16T15:00:00.000Z"
NEXT_PUBLIC_ORGANIZER_WHATSAPP="+229 01 XX XX XX XX"
```
