git# 03 — Intégration Chess.com & Capacités Antigravity

Ce document explique précisément comment fonctionne la **vérification des pseudos Chess.com** dans Crown Chess Cup, et ce qui est techniquement possible (ou non) pour **créer et piloter le tournoi sur Chess.com**.

---

## 1. Vérification automatique du pseudo Chess.com (100% opérationnelle)

Chess.com met à disposition une API publique officielle gratuite sans clé API : la **Published-Data API (`https://api.chess.com/pub/...`)**.

Dans Crown Chess Cup (`lib/chess-com.ts`), **deux niveaux de contrôle** protègent les inscriptions :

1. **Vérification en direct dans le formulaire (`/inscription`)** :
   - Dès que le joueur quitte le champ *Pseudo Chess.com* (`onBlur`) ou clique sur **Vérifier**, le site appelle `/api/chess-verify?username=...`.
   - S'affiche immédiatement : **son vrai avatar Chess.com**, la confirmation du compte, et **son Elo Rapide (`10 min`)**.
   - Si son Elo Rapide dépasse `1300`, un avertissement signale que le tournoi est réservé aux **Débutants**.
2. **Vérification obligatoire côté serveur (`POST /api/register`)** :
   - Même si un joueur tente d'envoyer le formulaire sans cliquer sur *Vérifier*, le serveur interroge directement `https://api.chess.com/pub/player/{username}` et `/stats`.
   - **Compte inexistant (`404`)** → Inscription bloquée avec un message clair.
   - **Compte banni pour triche (`status: "closed:fair_play_violations"`) ou fermé** → Inscription bloquée automatiquement !
   - **Compte valide (`200`)** → Le serveur enregistre l'orthographe exacte du pseudo, l'avatar officiel et l'Elo Rapide réel.

---

## 2. Peut-on créer un tournoi directement sur Chess.com par API ?

### La règle technique de Chess.com
Contrairement à Lichess, **l'API officielle de Chess.com (`api.chess.com/pub`) est strictement en LECTURE SEULE (`GET` uniquement)**.
Chess.com n'autorise aucune application externe à créer un tournoi ou lancer une partie automatiquement via une requête `POST` API.

### Les 2 méthodes concrètes pour ton tournoi (et comment Antigravity t'aide)

#### Méthode A — Piloter les 5 Rondes Suisses sur ton site + Défi Chess.com en 1 clic *(Déjà intégré !)*
C'est la méthode la plus souple quand tu gères des inscriptions payantes (`1 500 FCFA`) limitées à `30 joueurs` :
1. Seuls les joueurs ayant payé `1 500 FCFA` sont marqués **Confirmé** dans ton dashboard `/admin`.
2. Le Jour J, tu cliques sur **« Générer Ronde Suivante »** dans `/admin` : le site calcule instantanément les tables (`Table #1` à `Table #15`, Blancs vs Noirs) selon le vrai **Système Suisse**.
3. Sur la page `/tournoi` (onglet **5 Rondes**), chaque table affiche un bouton **« Défier 10 min »** (`https://www.chess.com/play/online/new?opponent={pseudo}`) qui ouvre directement Chess.com avec l'adversaire pré-sélectionné !
4. À la fin de chaque partie de 10 minutes, tu cliques sur `1-0`, `½-½` ou `0-1` dans `/admin` et le site recalcule en temps réel les points et le départage **Buchholz**.

#### Méthode B — Créer un Salon « Tournoi Suisse Live » dans un Club Chess.com
Si tu préfères que Chess.com lance automatiquement les horloges `10+0` et enchaîne les 5 rondes tout seul :
1. Crée un **Club privé « Crown Chess Cup »** sur Chess.com (n'accepte dans ce club que les 30 pseudos ayant payé `1 500 FCFA` listés dans ton `/admin`).
2. Dans l'interface Chess.com du Club : *Jouer → Tournois → Créer un tournoi Live → Format Suisse → Cadence 10+0 → 5 rondes*.
3. **Astuce Antigravity (`/browser`)** : bien que l'API Chess.com soit en lecture seule, **Antigravity possède un sous-agent Navigateur Chrome** ! Si tu es connecté à ton compte Chess.com dans Chrome, tu peux demander dans le chat :
   > *« Ouvre Chess.com dans le navigateur et aide-moi à créer le Club et configurer le tournoi Suisse 10 minutes 5 rondes »*
   et l'agent navigateur d'Antigravity peut naviguer dans l'interface web Chess.com avec toi pour paramétrer le salon.
