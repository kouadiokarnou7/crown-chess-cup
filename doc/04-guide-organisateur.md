# 04 — Guide de l'Organisateur (Pas-à-pas)

## Avant le tournoi : Inscriptions & Paiements (`1 500 FCFA`)

1. **Partagez le lien officiel du site** sur WhatsApp et vos réseaux sociaux (l'aperçu affichera automatiquement le blason officiel `/image01.png`).
2. **Suivi des 30 sièges** :
   - Chaque joueur remplit `/inscription` ; son pseudo Chess.com est vérifié automatiquement et un siège (`#01` à `#30`) lui est réservé au statut **En attente**.
   - Une fois les `30` places réservées, le formulaire se ferme automatiquement.
3. **Validation des `1 500 FCFA`** :
   - Ouvrez `/admin` et connectez-vous avec votre `ADMIN_PASSCODE` (défini dans `.env`).
   - Dès réception du Mobile Money de `1 500 FCFA` d'un joueur, cliquez sur **`Valider 1 500 F`** : son badge passe en **Confirmé** sur le site public et la **Cagnotte encaissée** se met à jour.
   - Si un inscrit ne règle pas sa place avant la date limite, cliquez sur l'icône corbeille pour **libérer son siège** au profit d'un nouveau joueur.

---

## Le Jour J : Lancement des 5 Rondes Suisses (`10 min`)

1. **Vérification de présence (T-15 min)** :
   - Assurez-vous que tous les joueurs confirmés sont connectés à leur compte **Chess.com** et présents sur le groupe WhatsApp.
2. **Ronde 1** :
   - Dans `/admin`, cliquez sur **« Générer Ronde Suivante »**.
   - L'algorithme Suisse apparie automatiquement tous les joueurs **Confirmés** (et attribue un *Exempt / Bye +1 pt* si le nombre de présents est impair).
   - Invitez les joueurs à consulter l'onglet **5 Rondes** sur `/tournoi` : le joueur ayant les Blancs (ou les Noirs) clique sur **« Défier 10 min »** pour lancer la partie Rapide `10+0` contre son adversaire sur Chess.com.
3. **Saisie des scores** :
   - Au fil des fins de parties, cliquez dans `/admin` sur **`1-0`** (victoire Blancs), **`½-½`** (nulle) ou **`0-1`** (victoire Noirs).
   - Le classement général et le **Buchholz** se mettent à jour instantanément sur `/tournoi`.
4. **Rondes 2, 3, 4 et 5** :
   - Dès que tous les scores d'une ronde sont saisis, cliquez à nouveau sur **« Générer Ronde Suivante »** : l'algorithme fait s'affronter les joueurs ayant le même nombre de points sans jamais répéter deux fois le même duel, tout en équilibrant les couleurs Blancs/Noirs !

---

## Fin de la Ronde 5 : Podium des 3 Premiers

Une fois le dernier match de la **Ronde 5** enregistré :
- L'onglet **Classement** sur `/tournoi` affiche officiellement les **3 premiers** (départagés automatiquement par Points, puis Buchholz, puis nombre de victoires) :
  - **1er Prix (Couronne d'Or)** — 50% de la dotation
  - **2ème Prix (Argent)** — 30% de la dotation
  - **3ème Prix (Bronze)** — 20% de la dotation
