# Roadmap — Rift Suspects

> Règles complètes : [docs/REGLES.md](docs/REGLES.md). Conventions de code : [CLAUDE.md](CLAUDE.md).
> Cochez les cases au fur et à mesure (`- [x]`). Ne passez à une phase qu'une fois la précédente terminée et testée.

**Stack** : Next.js 15 (App Router) · TypeScript strict · Tailwind CSS · Supabase (Postgres, Realtime, Auth anonyme) · Zod · Vitest · Playwright · déploiement sur Vercel.

---

## Phase 0 — Mise en place (½ journée)

- [x] `npx create-next-app@latest rift-suspects --ts --tailwind --eslint --app --src-dir --import-alias "@/*"`, puis copier `CLAUDE.md`, `ROADMAP.md` et `docs/` dans le dossier `rift-suspects/` créé (create-next-app refuse un dossier qui contient déjà des fichiers)
- [x] Activer `"strict": true` et `"noUncheckedIndexedAccess": true` dans `tsconfig.json`
- [x] Installer : `@supabase/supabase-js @supabase/ssr zod nanoid`
- [x] Installer les outils de dev : `vitest @vitest/coverage-v8 @playwright/test prettier prettier-plugin-tailwindcss`
- [x] Ajouter les scripts `test`, `test:watch`, `test:e2e`, `typecheck`, `format` dans `package.json`
- [ ] Créer un projet Supabase et installer la CLI (`npx supabase init`)
  - [x] CLI installée (`supabase` en devDependency) et `npx supabase init` fait
  - [ ] Projet Supabase hébergé créé sur supabase.com (à faire à la main)
- [x] Créer `.env.local` (non commité) et `.env.example` (commité) avec `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Activer **Anonymous Sign-Ins** dans Supabase (Auth → Providers)
  - [x] En local : `enable_anonymous_sign_ins: true` dans `supabase/config.jsonc`
  - [ ] Sur le projet hébergé (à faire à la main dans le tableau de bord)
- [x] `git init` et premier commit

**Terminé quand** : `npm run dev`, `npm run test` et `npm run typecheck` passent sur un projet vide.

---

## Phase 1 — Moteur de jeu pur (2–3 jours) ⭐ le cœur du projet

Tout dans `src/lib/game/`, **sans aucune dépendance** à React, Next ou Supabase. On développe en TDD.

- [x] `types.ts` : `RoleId`, `TeamId` (`"A" | "B"`), `RoomFormat` (`"single" | "duo"`), `Phase`, `Player`, `RoomSettings`, `RoundState`, `TeamResult` (victoire/défaite + durée), `PlayerStats` (kills, morts, assists, dégâts), `RoleGuess`, `RoundScore`
- [x] `roles.ts` : définition déclarative des 9 rôles (7 d'Among Legends + 2 maison) : id, nom, objectif, description, activé par défaut, `secretInfo`
- [x] `settings.ts` : schéma Zod des réglages et valeurs par défaut (format, rôles actifs, Imposteurs par équipe, durées, barème complet de [REGLES.md §7](docs/REGLES.md), option « consignes votées »)
- [x] `teams.ts` : validation des équipes (1 ou 2 équipes, 3 à 5 joueurs chacune) et équilibrage automatique
- [x] `assign.ts` : `assignRoles(teams, settings, rng)`, avec un RNG **injectable** pour des tests déterministes
  - [x] Distribution **par équipe** : au moins 1 Imposteur (2 possible à 5 joueurs), les autres rôles tous différents
  - [x] Erreur typée s'il n'y a pas assez de rôles actifs pour remplir la plus grande équipe
  - [x] Infos secrètes : âme sœur de Roméo, cible et rôle vu par l'Oracle, mot du Bavard, mode de départ du Double-face (toujours dans la même équipe)
- [x] `double-face.ts` : `modeAt(startMode, elapsedSeconds)` et `finalMode(startMode, durationSeconds)` (bascule toutes les 7 min)
- [x] `stats.ts` : `teamLeaders(stats)` → premiers en kills, assists, morts et dégâts **par équipe**, les égalités comptant toutes comme premières
- [x] `state-machine.ts` : `nextPhase(state, event)` pour `LOBBY → REVEAL → PLAYING → STATS → DEBATE → VOTING → SCORING`, avec une erreur typée pour toute transition interdite
- [x] `votes.ts` : validation d'un vote (un rôle actif attribué à **chaque** coéquipier, pas à soi-même) et calcul par joueur des votes corrects, des « a découvert mon rôle » et des « m'a désigné Imposteur »
- [x] `scoring.ts` : `scoreRound(roles, guesses, results, stats, settings)` → points par joueur, avec le **détail ligne par ligne** (règles universelles + règles du rôle) pour l'affichage
- [x] `content/orders.ts` (au moins 40 ordres du Droïde) et `content/words.ts` (au moins 60 mots du Bavard)
- [x] Tests : au moins 1 test par règle de [REGLES.md](docs/REGLES.md) §2, §3, §5, §6 et §7, dont l'exemple de calcul du §7 (Anna = +4). Couverture visée de 100 % sur `scoring.ts`, `assign.ts`, `stats.ts` et `votes.ts`

**Terminé quand** : on peut simuler dans un test une manche complète en format 2 équipes, de la distribution au score.

---

## Phase 2 — Base de données et sécurité (1 jour)

- [x] Migration `supabase/migrations/0001_init.sql` :
  - `rooms` (id, code unique sur 5 caractères, host_id, format, phase, settings jsonb, current_round, created_at)
  - `players` (id, room_id, user_id, nickname, team, is_host, total_score, joined_at)
  - `rounds` (id, room_id, number, phase, phase_ends_at, game_started_at)
  - `round_teams` (round_id, team, result, duration_seconds)
  - `round_roles` (round_id, player_id, role, secret jsonb, seen_at) 🔒
  - `droid_orders` (id, round_id, player_id, text, sent_at) 🔒
  - `player_stats` (round_id, player_id, kills, deaths, assists, damage, validated_by_host)
  - `role_guesses` (round_id, voter_id, target_id, guessed_role) 🔒
  - `rule_checks` (round_id, voter_id, target_id, respected) 🔒 : vote « consigne respectée ? », utilisé seulement si l'option est activée
  - `round_scores` (round_id, player_id, role, points, breakdown jsonb) : `role` y est recopié pour que la révélation en `SCORING` n'ait jamais besoin de lire `round_roles` des autres
  - Vérifiée sur Postgres (PGlite, schéma `auth` simulé) : la migration s'applique et les règles RLS ci-dessous se comportent comme prévu
- [x] **RLS sur toutes les tables**. Règles clés :
  - Un joueur ne lit **que sa propre ligne** de `round_roles` et de `droid_orders`
  - `role_guesses` : un joueur ne lit que ses propres votes jusqu'à la phase `SCORING`, puis tout le salon peut les lire
  - `player_stats` : chacun écrit les siennes pendant `STATS`, l'hôte peut corriger celles de tout le monde
  - Seul l'hôte peut modifier `rooms.settings`, `rooms.phase` et les équipes, et uniquement via les actions serveur
- [x] Toutes les écritures sensibles (distribution des rôles, changement de phase, calcul des scores) passent par des **Server Actions** qui utilisent la clé `service_role`, jamais par le client
  - Les clients n'ont aucun droit d'écriture en base, sauf sur `player_stats` (colonnes de stats uniquement)
  - Garde-fous `requireMember` / `requireHost` dans `src/lib/server/room-access.ts`, actions `startRound` et `advancePhase` dans `src/app/actions/game.ts`. L'action de calcul des scores (`END_VOTING`) viendra en phase 5
- [x] Génération des types : `npx supabase gen types typescript --local > src/lib/supabase/database.types.ts` (raccourci : `npm run db:types`)
- [x] Tests RLS : un test d'intégration vérifie qu'un joueur B ne peut lire ni le rôle, ni les ordres, ni les votes du joueur A avant `SCORING`
  - `tests/integration/rls.test.ts`, lancé par `npm run test:rls` (Supabase local démarré). `SUPABASE_ENV_FILE=.env.hosted.local` pour viser le projet hébergé

**Terminé quand** : la migration s'applique en local (`npx supabase db reset`) et les tests RLS passent.

---

## Phase 3 — Accueil, salon et lobby (1–2 jours)

- [x] Page `/` : « Créer un salon » (avec le choix **1 équipe / 2 équipes**) et « Rejoindre » (code + pseudo)
  - Server Actions dans `src/app/actions/lobby.ts`. Le lien `/room/CODE` propose aussi de rejoindre directement. Codes de 5 caractères sans caractères ambigus (0/O, 1/I/L)
- [x] Connexion anonyme automatique au premier chargement (`useAnonymousSession`, session en cookies, donc visible des Server Actions)
- [x] Page `/room/[code]` : liste des joueurs en temps réel (Supabase Realtime + **Presence** pour voir qui est en ligne)
  - Hooks `useRoom` (changements de `rooms` et `players`) et `usePresence` (seuls les id de joueurs sont partagés)
- [x] En format 2 équipes : deux colonnes Équipe A / Équipe B. Chaque joueur choisit la sienne, l'hôte peut déplacer les joueurs et équilibrer
- [x] Indicateur de validité : « Équipe A : 4/5 ✔ · Équipe B : 2 joueurs, il en faut au moins 3 ✖ »
- [x] Panneau de réglages de l'hôte : format, rôles actifs (rôles maison désactivés par défaut), Imposteurs par équipe, nombre de manches, durées, barème (réglages avancés)
- [x] Validation : 3 à 5 joueurs par équipe, pseudos uniques, 20 caractères maximum, assez de rôles actifs
  - `lobbyStatus()` dans `src/lib/game/lobby.ts`. Un nouveau joueur va dans l'équipe la moins remplie, et on ne peut plus rejoindre un salon complet ni une partie commencée
- [x] Possibilité de quitter, et pour l'hôte d'expulser un joueur (dans le lobby uniquement, voir REGLES.md §2)
- [x] Transfert automatique du rôle d'hôte si l'hôte quitte (au joueur arrivé le plus tôt ; le salon est supprimé quand le dernier joueur part). Un hôte déconnecté reste hôte : en cas de blocage, un joueur crée un nouveau salon
- [x] Reconnexion : recharger la page remet le joueur dans son salon, son équipe et sa phase
- Tests e2e : `e2e/lobby.spec.ts` (6 fenêtres privées en 2 équipes de 3, changement d'équipe, équilibrage, rechargement, expulsion, transfert d'hôte, réglages en direct). Supabase local requis

**Terminé quand** : 6 onglets (fenêtres privées) forment deux équipes de 3 dans le même salon et se voient en direct.

---

## Phase 4 — Révélation et phase de jeu (1–2 jours)

- [x] `REVEAL` : carte de rôle cachée, à **maintenir appuyée** pour la voir (anti-regard indiscret), avec les infos secrètes (âme sœur, rôle vu par l'Oracle, mot secret, mode de départ du Double-face), puis bouton « J'ai vu »
- [x] Indicateur « 4/6 joueurs ont vu leur rôle » visible par tous (table publique `round_progress`, migration `0002`)
- [x] `PLAYING` : bouton hôte **« Top départ »** à presser quand LoL affiche 0:00, qui enregistre `game_started_at`. Grand chrono, et rappel discret de l'objectif en maintenant appuyé
- [x] Double-face : affichage du mode actuel calculé avec `modeAt()`, plus une alerte et une vibration à chaque bascule (toutes les 7 min)
- [x] Ordres du Droïde : envoi planifié côté serveur (l'ordre s'affiche quand `sent_at <= now()`), avec notification visuelle et vibration (`navigator.vibrate`). Le client relit à l'heure du prochain ordre, donnée par `my_next_droid_order_at()` (pas de polling)
- [x] Bouton hôte « Partie terminée » → `STATS`

**Terminé quand** : une manche peut aller de `LOBBY` à `STATS` avec plusieurs clients synchronisés.

---

## Phase 5 — Stats, débat, vote et score (2–3 jours)

- [x] `STATS` : chaque joueur saisit ses kills, morts, assists et dégâts. Les champs sont adaptés au téléphone (clavier numérique)
- [x] `STATS` : l'hôte saisit le résultat et la durée de chaque équipe. La durée est pré-remplie depuis le chrono (au clic sur « Partie terminée »), et l'option « même partie » inverse le résultat pour l'autre équipe
- [x] `STATS` : l'hôte voit un tableau récapitulatif, corrige les saisies si besoin et valide (stats non saisies = 0, voir REGLES.md §5)
- [x] `DEBATE` : chrono commun basé sur `phase_ends_at` côté serveur, et non sur un timer client. À 0, un client le signale (`endTimedPhase`) et le serveur vérifie l'heure
- [x] `VOTING` : pour chaque coéquipier, un sélecteur de rôle parmi les rôles actifs. Le bouton « Valider » ne s'active que si tout est rempli, puis le vote est verrouillé
- [x] `VOTING` : vote « consigne respectée ? » pour le Roméo, le Droïde et le Bavard, uniquement si l'option est activée (question liée au rôle deviné, voir REGLES.md §7)
- [x] Indicateur de progression des votes (qui a fini, jamais le contenu)
- [x] `SCORING` : révélation animée joueur par joueur (rôle réel, puis rôles que les autres lui ont attribués, puis points avec le détail), puis classement général
- [x] Bouton hôte « Manche suivante » / « Terminer la partie »

**Terminé quand** : une session de 3 manches en format 2 équipes se joue de bout en bout.

---

## Phase 6 — Fin de partie et historique (½–1 jour)

- [x] Écran final : podium et stats amusantes (« Imposteur le plus discret », « Meilleur détective » pour le plus de votes corrects, « Le plus soupçonné »…), avec l'historique des manches (règles des distinctions : REGLES.md §8)
- [x] Bouton « Rejouer avec les mêmes joueurs » (en gardant les équipes) : transition `REPLAY` FINISHED → LOBBY, points et manches précédentes effacés
- [x] Nettoyage automatique des salons inactifs depuis plus de 24 h (cron Supabase ou Vercel Cron) : `pg_cron` toutes les heures, `rooms.last_activity_at` (migration `0003`)

---

## Phase 7 — Finitions (1–3 jours)

- [x] Design **mobile first** et soigné : thème sombre, identité visuelle originale (aucun asset Riot, Solary ou Among Legends) : couleurs `ink` / `rift` dans `globals.css`, logo SVG maison (`Logo.tsx`, `app/icon.svg`)
- [x] Animations (Framer Motion) pour la révélation et le score : paquet `motion` (nouveau nom de Framer Motion), carte retournée, révélation pas à pas, compteur de points, classement, podium, changement de phase. Respecte « réduire les animations » du système
- [x] Sons courts optionnels, désactivables : synthétisés en Web Audio (aucun fichier), bouton 🔊 dans l'en-tête, choix mémorisé sur l'appareil. Jamais de son pour les alertes secrètes (REGLES.md §4)
- [x] PWA (installable sur téléphone) et écran qui reste allumé pendant `PLAYING` (Wake Lock API, important pour les alertes du Double-face et du Droïde) : `app/manifest.ts`, icônes générées par `scripts/generate-icons.mjs`, `useWakeLock`. Pas de service worker : le jeu n'a pas de sens hors ligne et Chrome n'en exige plus pour l'installation
- [x] Accessibilité : contrastes, navigation au clavier, `aria-live` pour les changements de phase : texte ≥ 4,5:1, contour de focus partout, lien d'évitement, focus et annonce à chaque phase (`e2e/a11y.spec.ts`)
- [x] Page « Règles » qui reprend [REGLES.md](docs/REGLES.md) : `/regles` lit le document au build (parseur `src/lib/markdown.ts`), avec un sommaire et un lien en pied de page
- [x] Mention légale : « Projet fan non affilié à Riot Games ni à Solary. League of Legends est une marque de Riot Games, Inc. » : pied de page de toutes les pages (`e2e/legal.spec.ts`)

---

## Phase 8 — Tests de bout en bout et déploiement (1 jour)

- [x] Tests Playwright : un salon à 1 équipe (3 contextes de navigateur) et un salon à 2 équipes (6 contextes) jouent chacun une manche complète : `e2e/complete-round.spec.ts` (le rôle révélé au score est celui vu sur la carte), aides partagées dans `e2e/helpers.ts`
- [x] CI GitHub Actions : lint + typecheck + tests unitaires + e2e : `.github/workflows/ci.yml`, deux jobs (vérifications ; Supabase local dans Docker puis tests RLS et e2e sur le build de production, un test à la fois). Passe sur GitHub
- [x] Déploiement : projet Supabase de production avec migrations appliquées, et projet Vercel avec les variables d'environnement : guide `docs/DEPLOIEMENT.md`. Migration `0004` : droits explicites pour `service_role` (les projets hébergés n'en donnent plus par défaut). Tests RLS passés sur la prod
- [x] Partie test réelle avec des amis 🎮 et collecte des retours

---

# v1.1 — Retours de la première partie test

Décisions prises suite aux retours (à reporter dans [REGLES.md](docs/REGLES.md) au fil des phases) :
- **Alertes secrètes** (Droïde, Double-face, Bavard) : un son court et neutre est joué si le son du site est activé, avec une option séparée pour le couper.
- **Super-héros** : seul le texte de §3 change (« ou » → cumulable). Le barème reste +1 par classement où il est premier.
- **Droïde** : 1ʳᵉ mission au top départ (0:00), puis une nouvelle à la fréquence réglée.
- **Bavard** : 1er mot visible dès la révélation, puis un nouveau mot toutes les N min après le top départ (5 par défaut). Seuls les mots reçus avant « Partie terminée » comptent. Avec p = mots cochés / mots reçus : p < 25 % → −2 · 25 % ≤ p < 50 % → −1 · 50 % ≤ p ≤ 75 % → +1 · p > 75 % → +2 (réglable). « Repéré » = au moins un coéquipier lui a attribué le rôle Bavard : il n'a alors ni bonus ni malus de mots. Victoire/défaite et règles universelles inchangées. Un mot non coché compte comme non dit. Le Bavard sort du vote « consigne respectée ? » et la ligne « +1 mot placé » disparaît.
- **Plus de débat** : le chrono du vote passe à 4 min par défaut, 30 min au maximum.
- **Fréquences réglables par l'hôte** : Droïde = intervalle min–max (4–7 min par défaut), Double-face = intervalle fixe (7 min), Bavard = intervalle fixe (5 min). Bornes : 1 à 20 min.
- **Draft / ARAM** : les 9 rôles existent dans les deux modes, avec une liste de rôles actifs propre à chaque mode. Seules les missions du Droïde diffèrent. La structure permet d'ajouter plus tard des rôles propres à un mode.

---

## Phase 9 — Corrections et confort (1–2 jours)

- [x] **Règles en overlay** : bouton « Règles » dans l'en-tête (accueil et salon) qui ouvre une fenêtre par-dessus l'écran courant, avec un bouton « Fermer » (et Échap). En fermant, on retrouve exactement le même écran, sans rechargement ni perte de saisie. Le contenu reste généré depuis `docs/REGLES.md` côté serveur. La page `/regles` est conservée pour les liens directs
- [x] **Volume** : le bouton son devient un petit panneau : couper/activer + curseur de volume (mémorisé sur l'appareil, gain global dans `synth.ts`). En activant le son ou en lâchant le curseur, un court son d'essai est joué
- [x] **Son des alertes secrètes** : enquêter d'abord (l'alerte se déclenche-t-elle ? relecture à l'heure du prochain ordre, onglet en arrière-plan, pas de vibration web sur iPhone), puis nouveau son neutre `secret` joué à chaque nouvel ordre du Droïde et à chaque bascule du Double-face, si le son est activé. Option « Son des alertes secrètes » (activée par défaut) dans le panneau son. Mettre à jour REGLES.md §4 et le commentaire de `synth.ts`
- [x] **Suppression de la phase `DEBATE`** : `STATS → VOTING` directement (`VALIDATE_STATS`). Retirer `DebatePhase`, `debateSeconds` (réglages, résumé, panneau), les textes et les étapes e2e. Migration SQL : les contraintes de `rooms.phase` / `rounds.phase` n'acceptent plus `DEBATE` (un salon éventuellement en `DEBATE` passe en `VOTING`). Chrono du vote : 4 min par défaut. Mettre à jour REGLES.md §1 et §4
- [x] **Stats pendant le vote** : en `VOTING`, tableau des stats de l'équipe (K / D / A, dégâts, « premiers » mis en évidence via `teamLeaders()`) et résultat de la partie. Les stats sont déjà lisibles par les membres (RLS de `player_stats`)
- [x] **Super-héros** : corriger la description du rôle (REGLES.md §3 et `roles.ts`) : récompensé pour chaque classement où il termine premier (kills, dégâts, assists), cumulables

**Terminé quand** : une manche se joue sans débat, les règles s'ouvrent et se ferment depuis n'importe quelle phase, et un Droïde entend son alerte.

---

## Phase 10 — Fréquences réglables (1 jour)

- [x] `settings.ts` / `types.ts` : nouveaux réglages `droidOrderMinMinutes`, `droidOrderMaxMinutes` (min ≤ max), `twoFaceSwitchMinutes`, `chatterboxWordMinutes`, validés par Zod avec leurs valeurs par défaut. Tests
- [x] `double-face.ts` : `modeAt`, `finalMode` et `secondsUntilNextSwitch` prennent l'intervalle en paramètre (plus de constante figée). `scoring.ts` et l'affichage en jeu lisent l'intervalle des réglages. Tests (ex. intervalle de 5 min, partie de 30:12)
- [x] `droid.ts` : `scheduleDroidOrders(rng, { minGap, maxGap, horizon })` avec la **1ʳᵉ mission à 0 s** (au top départ), puis un écart aléatoire entre min et max. Tests
- [x] Panneau de l'hôte : section « Rythme des rôles » (3 réglages) et résumé visible des joueurs
- [x] À « Partie terminée », supprimer les ordres (et mots) planifiés mais pas encore envoyés, pour qu'ils n'apparaissent pas plus tard
- [x] REGLES.md §3 et §4 : les fréquences deviennent des réglages, avec leurs valeurs par défaut

---

## Phase 11 — Bavard multi-mots (1–2 jours)

- [x] Moteur : `chatterbox.ts` avec `scheduleChatterboxWords(rng, intervalSeconds, horizon)` (mot n° 1 à la révélation, puis un par intervalle après le top départ, jamais deux fois le même) et `chatterboxBonus(said, received, discovered, scale)`. Tests pour chaque seuil et chaque frontière (25 %, 50 %, 75 %), le cas « repéré » et le cas 0 mot reçu
- [x] Barème : `chatterbox` devient `{ win, loss, wordsUnder25, wordsUnder50, wordsOver50, wordsOver75 }` (−2 / −1 / +1 / +2), sans `ruleRespected`. Nouvelles clés de ligne de score pour le détail. Le Bavard sort des `votedRuleChecks`
- [x] Migration : table `chatterbox_words` (round_id, player_id, word, sent_at, said) calquée sur `droid_orders` : RLS lecture par le propriétaire seulement et `sent_at <= now()`, droits `service_role`. Fonction `my_next_chatterbox_word_at()` sur le modèle de `my_next_droid_order_at()`. Régénérer les types
- [x] `PLAYING` : la carte du Bavard affiche ses mots reçus, avec la même alerte (vibration + son secret) qu'un ordre du Droïde. Hook `useChatterboxWords` sur le modèle de `useDroidOrders`
- [x] `STATS` : le Bavard coche, dans un bloc discret de son écran, les mots qu'il a vraiment placés (Server Action dédiée qui vérifie qu'il est bien le Bavard de la manche). Non coché = non dit
- [x] `SCORING` : ligne « X / Y mots placés » dans le détail des points
- [x] REGLES.md §3, §7 (tableau du Bavard et nouvelle règle) et §9

---

## Phase 12 — Modes Draft et ARAM (2 jours)

- [ ] `types.ts` : `GameMode = "draft" | "aram"`. Réglage `gameMode` (draft par défaut) choisi par l'hôte dans le lobby
- [x] `roles.ts` : chaque rôle déclare les modes où il existe (`modes: GameMode[]`, aujourd'hui les deux). Rôles actifs stockés **par mode** (`activeRoles: { draft: RoleId[]; aram: RoleId[] }`) avec leurs valeurs par défaut. Distribution, vote et validation du lobby lisent la liste du mode choisi. Les anciens réglages (tableau simple) sont convertis par le schéma Zod
- [x] `content/orders.ts` : chaque mission déclare ses modes (`modes: GameMode[]`). Revoir les 45 missions actuelles (balises, lanes, retour à la base… ne vont pas en ARAM) et écrire **au moins 30 missions ARAM** originales. `pickOrder` filtre par mode. Tests : assez de missions par mode pour une heure de jeu sans doublon aux réglages par défaut, et la planification s'arrête proprement quand il n'y a plus de missions inédites (intervalle très court)
- [x] Lobby : sélecteur Draft / ARAM visible de tous, et liste des rôles actifs du mode choisi
- [x] REGLES.md : nouvelle partie sur les modes (§2), §3 et §9

---

## Phase 13 — Tests de bout en bout et mise en production (½–1 jour)

- [x] Mettre à jour `e2e/helpers.ts`, `complete-round.spec.ts` et `full-game.spec.ts` (plus de débat). Nouveaux tests : overlay des règles ouvert puis fermé en pleine phase, manche en ARAM, Bavard qui coche ses mots avec le score attendu
- [x] Appliquer les nouvelles migrations sur la prod (`db push`, droits `service_role` sur la nouvelle table), relancer les tests RLS sur la prod, déployer
- [ ] Deuxième partie test avec des amis 🎮 (dont une partie en ARAM)

---

## Phase 14 — Retours de partie : nouveaux rôles et mode par manche

- [x] Rôle maison **Néophyte**, ARAM seulement (`modes: ["aram"]` dans `roles.ts`) : +2 / −2. Migration `0007`. Tests
- [x] Rôles maison **Mime** (+2 / −2) et **Voleur** (+2 / −2, +1 plus de kills, +1 moins de dégâts), dans les deux modes. Classement « moins de » par équipe (`teamTrailers`) dans `stats.ts`. Migration `0008`. Tests
- [x] Mode Draft / ARAM choisi à nouveau avant chaque manche, sur l'écran des résultats (`startRound(code, mode)`, `withGameMode`). Test e2e
- [x] Lobby : lancement bloqué tant que l'hôte a des réglages non enregistrés (cause d'ordres Draft reçus en ARAM)
- [x] REGLES.md §2, §3, §5 et §7
- [x] Appliquer les migrations `0007` et `0008` sur la prod, puis déployer
- [x] Rôle maison **Bipolaire** (+2 / −2), dans les deux modes : comportement de départ et changements (écart aléatoire réglable, 5 à 7 min) tirés à la distribution dans son info secrète (`bipolar.ts`), affichage en jeu et alerte secrète. Migration `0009`. Tests
- [x] Appliquer la migration `0009` sur la prod, puis déployer
- [x] Imposteur désactivable (l'Escroc n'est cochable qu'avec l'Imposteur, `requires` dans `roles.ts`) et option **rôles en double** (`duplicateRoles` : tirage avec remise hors Imposteur, nombre d'Imposteurs fixe). REGLES.md §3. Tests

---

## Idées pour une v2 (ne pas commencer avant la v1)

- Récupération automatique du résultat, de la durée et des stats via l'**API Riot** (nécessite une clé de production approuvée par Riot)
- Nouveaux rôles, et rôles personnalisés créés par l'hôte
- Option de vote sur **tout le salon** (et pas seulement sur son équipe) en format 2 équipes
- Mode streamer : overlay OBS qui affiche les phases et le vote sans dévoiler les rôles
- Traduction en anglais (i18n)
