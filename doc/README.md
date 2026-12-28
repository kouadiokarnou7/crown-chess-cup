# Documentation Officielle — CROWN CHESS CUP (Édition 01)

Bienvenue dans la documentation technique et opérationnelle de la **CROWN CHESS CUP** (*Prestige et Domination*).

## Fiche d'identité du tournoi

| Paramètre | Décision Officielle |
|---|---|
| **Nom** | `CROWN CHESS CUP` (Édition 01) |
| **Public cible** | Débutants |
| **Capacité** | 30 participants maximum (`#01` à `#30`) |
| **Participation** | `1 500 FCFA` |
| **Plateforme de jeu** | `Chess.com` |
| **Cadence** | `10 minutes` (Rapide `10+0`) |
| **Format** | Système Suisse — `5 rondes` (zéro élimination) |
| **Récompenses** | Podium des **3 premiers** (50% / 30% / 20%) |
| **Stack technique** | Next.js 16.5.3 + React 19.3 + Tailwind CSS v4 + WebGL 3D + Supabase |
| **Déploiement** | Vercel |

---

## Sommaire de la documentation (`doc/`)

1. [**01 — Architecture Technique & Interface 3D**](./01-architecture-technique.md)
   Structure Multi-Pages, moteur WebGL 3D temps réel en arrière-plan, barre de chargement royale (`/icon.svg`) et conventions Next.js 16 (`cacheComponents: true`).
2. [**02 — Base de Données Supabase & Déploiement Vercel**](./02-base-de-donnees-supabase.md)
   Schéma SQL (`registrations`, `rounds`, `matches`), sécurité RLS, mode hybride local/cloud et variables d'environnement `.env`.
3. [**03 — Intégration Chess.com & Capacités Antigravity**](./03-integration-chess-com.md)
   Vérification automatique des pseudos Chess.com (avatar, Elo Rapide, anti-triche Fair-Play), limites de l'API publique Chess.com (lecture seule) et méthodes concrètes pour créer et lancer le tournoi sur Chess.com.
4. [**04 — Guide de l'Organisateur (Jour J)**](./04-guide-organisateur.md)
   Procédure complète depuis l'ouverture des 30 places et la validation Mobile Money (`1 500 FCFA`) jusqu'au pilotage des 5 rondes Suisses sur `/admin`.
5. [**05 — Pipeline CI/CD, Compilation & Guide « Prêt à Déployer »**](./05-ci-cd-et-deploiement.md)
   Workflows GitHub Actions (`ci.yml` + `cd-deploy.yml`), configuration `vercel.json`, endpoint `/api/health`, secrets GitHub et checklist finale de mise en production.
