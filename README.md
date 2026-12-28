# CROWN CHESS CUP — Édition 01 (*Prestige et Domination*)

Plateforme officielle immersive du tournoi d'échecs **CROWN CHESS CUP** dédié aux débutants :
- **30 participants maximum** • Participation **1 500 FCFA**
- **Chess.com** • Cadence **10 minutes** (`10+0`)
- **Système Suisse en 5 rondes** (zéro élimination, départage Buchholz)
- **Podium Top 3 récompensé**

---

## Fonctionnalités principales

- **Arène 3D WebGL temps réel en arrière-plan** (`components/three/RoyalChessScene.tsx`) : échiquier en marbre obsidienne & or, Roi couronné 24K, parallaxe souris et préréglages caméra.
- **Barre & écrans de chargement royaux** (`components/ui/RoyalLoader.tsx`) avec le blason SVG officiel (`app/icon.svg`) à chaque navigation et action réseau.
- **Vérification automatique Chess.com** (`lib/chess-com.ts`) : contrôle client + serveur de l'existence réelle du pseudo, récupération de l'avatar et de l'Elo Rapide, et blocage automatique des comptes fermés pour infraction Fair-Play.
- **Architecture Multi-Pages épurée** :
  - `/` — Accueil 3D plein écran & Podium élancé couronné
  - `/inscription` — Inscription Express & Ticket Royal (`#01` à `#30`)
  - `/tournoi` — Classement Suisse, 5 Rondes (avec lien de défi Chess.com en 1 clic) & recherche *Mon Pass*
  - `/reglement` — Format Suisse & 5 articles officiels en accordéon
  - `/admin` — Direction du tournoi (validation des paiements `1 500 FCFA` & générateur automatique des 5 rondes Suisses)
- **Stockage Supabase + Fallback Local** (`lib/tournament-store.ts`).

---

## Documentation complète (`doc/`)

Toute la documentation technique et le guide organisateur se trouvent dans le dossier [**`doc/`**](./doc/README.md) :

- [01 — Architecture Technique & Interface 3D](./doc/01-architecture-technique.md)
- [02 — Base de Données Supabase & Déploiement Vercel](./doc/02-base-de-donnees-supabase.md)
- [03 — Intégration Chess.com & Capacités Antigravity](./doc/03-integration-chess-com.md)
- [04 — Guide de l'Organisateur (Jour J)](./doc/04-guide-organisateur.md)
- [05 — Pipeline CI/CD, Compilation & Guide « Prêt à Déployer »](./doc/05-ci-cd-et-deploiement.md)

---

## Démarrage rapide & Commandes CI/CD

1. Copier `.env.example` vers `.env` et renseigner vos clés Supabase ainsi que `ADMIN_PASSCODE`.
2. Lancer le serveur de développement :
   ```bash
   npm run dev
   ```
3. Vérifier l'ensemble du projet avant un push / déploiement (TypeScript + ESLint + Build Next.js 16) :
   ```bash
   npm run check
   ```
4. Ouvrir `http://localhost:3000` (site public), `http://localhost:3000/admin` (direction du tournoi) et `http://localhost:3000/api/health` (statut du service).
