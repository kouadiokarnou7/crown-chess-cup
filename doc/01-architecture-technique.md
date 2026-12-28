# 01 — Architecture Technique & Interface 3D

## Vue d'ensemble des pages (Architecture Multi-Pages Épurée)

Le site est découpé en **5 routes spécialisées** pour éviter toute surcharge cognitive tout en offrant une expérience immersive **Royal Dark & Or** :

| Route | Fichier principal | Rôle |
|---|---|---|
| `/` | `app/page.tsx` | **Accueil Immersif** : Scène 3D WebGL plein écran en arrière-plan, compte à rebours, jauge `0/30` et Podium élancé avec Couronne sur le 1er Prix. |
| `/inscription` | `app/inscription/page.tsx` | **Inscription Express** : 4 champs essentiels, vérification Chess.com en direct (au clic ou à la sortie du champ), champs optionnels repliés et génération du **Ticket Royal `#01..#30`**. |
| `/tournoi` | `app/tournoi/page.tsx` | **Arène en Direct** : Classement général Suisse (Points + départage Buchholz), appariements des **5 Rondes** avec bouton *« Défier 10 min »*, grille des 30 joueurs et recherche *« Mon Pass »*. |
| `/reglement` | `app/reglement/page.tsx` | **Format & Règlement** : Explication du Système Suisse (zéro élimination, barème `1 / 0.5 / 0`) et accordéon pliable des 5 articles officiels. |
| `/admin` | `app/admin/page.tsx` | **Direction du Tournoi** : Validation des paiements `1 500 FCFA`, suppression de doublons, génération automatique des rondes Suisses 1 à 5 et saisie des scores (`1-0`, `½-½`, `0-1`). |

---

## Routes API Serveur (`app/api/*`)

Sous Next.js 16.5.3 avec `cacheComponents: true` activé dans `next.config.ts`, toutes les routes `GET` dynamiques appellent `await connection()` (`next/server`) afin de garantir des données fraîches à chaque requête :

- `GET /api/tournament` : retourne la jauge `X / 30`, la liste publique des inscrits (sans exposer les numéros WhatsApp ni emails privés), le classement Suisse trié et les matchs des 5 rondes.
- `GET /api/chess-verify?username=...` : interroge l'API publique Chess.com pour vérifier un pseudo, son statut Fair-Play, son avatar et son Elo Rapide.
- `POST /api/register` : revérifie le compte Chess.com côté serveur, contrôle la limite stricte des **30 places** et l'unicité du pseudo, attribue le premier siège libre (`#01` à `#30`) et crée le Ticket Royal.
- `POST /api/admin` : endpoint sécurisé par `ADMIN_PASSCODE` permettant à l'organisateur de gérer les paiements et de piloter l'algorithme Suisse.

---

## Scène 3D WebGL Pure (`components/three/RoyalChessScene.tsx`)

- **Zéro dépendance externe** : écrite directement en WebGL / GLSL (Raymarching SDF PBR) pour éviter tout conflit avec React 19.3 et garder un bundle ultra-léger sur Vercel.
- **Mode Arrière-Plan (`mode="background"`)** : occupe tout le fond du Hero (`/`). Sur écran large (`>= 1024px`), l'axe optique décale le Roi Couronné en Or 24K sur la droite afin de dégager la lecture du titre et du compte à rebours à gauche.
- **Performance & Accessibilité** :
  - `devicePixelRatio` plafonné à `1.25` pour maintenir 60 FPS fluides.
  - Mise en pause automatique via `IntersectionObserver` dès que l'utilisateur scrolle vers le podium.
  - Respect de `prefers-reduced-motion: reduce` et fallback image automatique (`/image01.png`) si WebGL est désactivé.

---

## Barre & Écrans de Chargement Royaux (`components/ui/RoyalLoader.tsx`)

- **`RoyalTopLoadingBar`** : barre dorée fixe en haut de l'écran accompagnée d'un médaillon flottant affichant le favicon officiel `/icon.svg`. Animée exclusivement sur le compositeur GPU (`transform` et `opacity`).
- **`RoyalLink`** : déclenche instantanément la barre dès le clic sur un lien interne.
- **`withLoader` / `pulseLoading`** : affiche la barre avec un message précis (*« Vérification Chess.com... »*, *« Attribution de votre siège... »*, *« Génération des appariements Suisses... »*) pendant chaque action réseau.
- **`app/*/loading.tsx`** : écrans de transition natifs Next.js App Router centrés sur `/icon.svg`.
