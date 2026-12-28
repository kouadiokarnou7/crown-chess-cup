# 05 — Pipeline CI/CD, Compilation & Guide « Prêt à Déployer »

Ce guide documente le système complet d'**Intégration Continue (CI)** et de **Déploiement Continu (CD)** mis en place pour le dépôt GitHub `kouadiokarnou7/crown-chess-cup` vers **Supabase** et **Vercel**.

---

## 1. Architecture du Pipeline CI/CD

```mermaid
flowchart LR
    Dev["Push / Pull Request\n(branches main ou second)"] --> CI["Workflow CI (.github/workflows/ci.yml)\n1. npm ci (.npmrc)\n2. npm run typecheck\n3. npm run lint\n4. npm run build (Next.js 16)\n5. Smoke Test HTTP 200 (8 routes)"]
    CI --> CD["Workflow CD (.github/workflows/cd-deploy.yml)"]
    CD --> DB["Supabase Migrations\nsupabase db push (sur main)"]
    CD --> Vercel["Déploiement Vercel\nPreview (second) / Production (main)"]
```

---

## 2. Fichiers d'infrastructure inclus dans le projet

| Fichier | Rôle exact |
|---|---|
| `.npmrc` | Active `legacy-peer-deps=true` pour garantir que `npm ci` sur GitHub Actions et le builder Vercel résolvent `eslint@10` + `eslint-config-next@16.5.3` sans blocage `ERESOLVE`. |
| `package.json` | Ajoute `npm run typecheck`, `npm run check` (commande tout-en-un locale), `npm run db:dry-run` et `npm run db:push`. |
| `app/api/health/route.ts` | Endpoint de santé `GET /api/health` retournant `HTTP 200` + le mode de stockage actif (`supabase` ou `local`). Utilisé par le Smoke Test CI et pour le monitoring en production. |
| `vercel.json` | Configure la région `cdg1` (Paris — latence optimale Europe / Afrique de l'Ouest), les en-têtes de sécurité HTTP (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) et le cache des assets SVG. |
| `.github/workflows/ci.yml` | **Intégration Continue** : compile le projet avec cache `.next/cache`, vérifie TypeScript + ESLint, démarre le serveur de production et teste en direct toutes les pages (`/`, `/inscription`, `/tournoi`, `/reglement`, `/admin`, `/icon.svg`, `/api/health`, `/api/tournament`). |
| `.github/workflows/cd-deploy.yml` | **Déploiement Continu** : applique automatiquement les nouvelles migrations SQL Supabase sur `main` et déploie sur Vercel (s'adapte intelligemment sans échouer tant que les secrets optionnels ne sont pas encore ajoutés). |

---

## 3. Vérification locale avant chaque `git push`

Avant de pousser vos modifications sur GitHub, exécutez une seule commande à la racine du projet :

```bash
npm run check
```

Cette commande enchaîne dans l'ordre :
1. `next typegen && tsc --noEmit` (génération des types de routes Next.js 16 + zéro erreur TypeScript même sur un clone neuf)
2. `eslint` (zéro erreur de qualité React 19 / Next.js 16)
3. `next build` (compilation complète de production Turbopack avec `cacheComponents: true`)

---

## 4. Mise en Production sur Vercel (2 méthodes au choix)

### Option A (Recommandée & la plus simple) — Intégration GitHub native de Vercel
1. Connectez-vous sur **https://vercel.com/new** avec votre compte GitHub.
2. Importez le dépôt **`kouadiokarnou7/crown-chess-cup`**.
3. Dans **Environment Variables** sur Vercel, ajoutez les variables ci-dessous (voir section 5).
4. Cliquez sur **Deploy** :
   - Chaque push sur `second` (ou une Pull Request) génère automatiquement une **URL Preview** sur Vercel ET exécute le garde-fou GitHub Actions `ci.yml`.
   - Chaque merge sur `main` met automatiquement à jour le **site officiel en Production**.

### Option B (Avancée) — Déploiement piloté à 100% par GitHub Actions (`cd-deploy.yml`)
Si vous souhaitez que GitHub Actions pilote lui-même les migrations Supabase ET la publication Vercel, ajoutez ces secrets dans **GitHub → Settings → Secrets and variables → Actions** :

| Nom du Secret GitHub | Où le trouver ? |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | Dashboard Supabase → *Account Preferences → Access Tokens* |
| `SUPABASE_DB_PASSWORD` | Mot de passe PostgreSQL de votre projet `crown chess cup` |
| `SUPABASE_PROJECT_ID` | `islgvxlilwbwswvenwfw` *(déjà défini par défaut dans le workflow)* |
| `VERCEL_TOKEN` | Dashboard Vercel → *Account Settings → Tokens* |
| `VERCEL_ORG_ID` | Créé dans `.vercel/project.json` après avoir lancé `npx vercel link` une fois en local |
| `VERCEL_PROJECT_ID` | Créé dans `.vercel/project.json` après avoir lancé `npx vercel link` une fois en local |

---

## 5. Checklist finale « Prêt à Déployer » (Variables d'environnement Vercel)

Renseignez ces variables dans **Vercel → Project Settings → Environment Variables** (pour *Production* et *Preview*) :

| Variable | Obligatoire ? | Exemple / Valeur |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Oui | `https://crown-chess-cup.vercel.app` *(ou votre nom de domaine)* |
| `NEXT_PUBLIC_SUPABASE_URL` | Oui | `https://islgvxlilwbwswvenwfw.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Oui | Clé `anon` / `publishable` (Supabase → *Project Settings → API*) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Oui (critique pour `/admin`)** | Clé secrète `service_role` (permet à `/api/admin` d'écrire les rondes, scores et validations `1 500 FCFA`) |
| `ADMIN_PASSCODE` | Oui | Votre code secret d'accès à `/admin` (ne pas laisser `crown2026` en prod !) |
| `NEXT_PUBLIC_TOURNAMENT_DATE` | Oui | Date ISO du coup d'envoi, ex. `2027-01-16T15:00:00.000Z` |
| `NEXT_PUBLIC_ORGANIZER_WHATSAPP` | Oui | Votre numéro WhatsApp officiel pour recevoir la confirmation des `1 500 FCFA` |

---

## 6. Vérification Post-Déploiement en 30 secondes

Une fois le déploiement Vercel terminé :
1. Ouvrez `https://votre-domaine.vercel.app/api/health` → vérifiez que `"status": "ok"` et `"backend": "supabase"` s'affichent !
2. Ouvrez `https://votre-domaine.vercel.app/` → vérifiez la scène 3D plein écran, le compte à rebours et le compteur `0 / 30`.
3. Ouvrez `https://votre-domaine.vercel.app/admin` → connectez-vous avec votre `ADMIN_PASSCODE` et vérifiez que le bandeau indique `Stockage : Supabase`.
