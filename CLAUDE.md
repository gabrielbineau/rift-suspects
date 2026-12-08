# CLAUDE.md — Rift Suspects

Jeu web de déduction sociale à jouer entre amis pendant une partie de League of Legends, sur le modèle d'*Among Legends* (Solary). Les salons comptent 1 ou 2 équipes de 3 à 5 joueurs. Chaque joueur reçoit un rôle secret (Imposteur, Super-héros, Serpentin, Droïde, Double-face, Roméo, Escroc…). Après la partie, chacun saisit ses stats (kills, morts, assists, dégâts), puis tout le monde débat et chaque joueur devine le rôle de chacun de ses coéquipiers. Le site joue le rôle de maître du jeu.

- **Règles du jeu (source de vérité)** : `docs/REGLES.md` (affiché aux joueurs sur `/regles` : encadrer les notes pour développeurs par `<!-- dev -->` … `<!-- /dev -->`)
- **Plan de travail** : `ROADMAP.md`. Avant chaque tâche, repère la phase en cours. Coche les cases terminées (`- [x]`) à la fin de la tâche.

## Stack

- Next.js 15 (App Router, Server Components, Server Actions) + TypeScript strict
- Tailwind CSS (mobile first, thème sombre par défaut)
- Supabase : Postgres, Realtime (changements et Presence), Auth anonyme
- Zod pour toute validation d'entrée (formulaires, Server Actions, réglages)
- Vitest (unitaires), Playwright (e2e)

## Commandes

```bash
npm run dev          # serveur local http://localhost:3000
npm run test         # tests unitaires (Vitest)
npm run test:e2e     # tests Playwright
npm run typecheck    # next typegen (types des routes) puis tsc --noEmit
npm run lint
npx supabase start   # Supabase local (Docker requis)
npx supabase db reset                                   # réapplique les migrations et le seed
npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
```

Avant de déclarer une tâche terminée : `npm run typecheck && npm run lint && npm run test` doivent passer.

## Architecture

```
src/
  app/                    # routes Next.js
    page.tsx              # accueil : créer / rejoindre
    room/[code]/page.tsx  # salon : affiche le composant de la phase courante
    regles/page.tsx       # page « Règles » : affiche docs/REGLES.md (sans les passages <!-- dev -->)
    actions/              # Server Actions (seul endroit qui écrit l'état du jeu)
  components/
    phases/               # LobbyPhase, RevealPhase, PlayingPhase, StatsPhase, DebatePhase, VotingPhase, ScoringPhase, FinishedPhase
    ui/                   # composants génériques (Button, Card, Timer…)
  lib/
    game/                 # ⭐ MOTEUR PUR : types, rôles, équipes, distribution, double-face, stats, machine à états, votes, score, contenus
    supabase/             # clients (browser, server, admin) + types générés
    hooks/                # useRoom, usePlayers, useMyTeam, useMyRole, usePhaseTimer (abonnements Realtime)
supabase/
  migrations/             # SQL versionné, une migration par changement de schéma
  seed.sql
docs/REGLES.md
```

### Flux des données
1. Le client appelle une **Server Action** (ex. `startRound(roomCode)`).
2. L'action vérifie l'identité (auth Supabase), valide l'entrée avec Zod, charge l'état et appelle le **moteur pur** (`lib/game`) pour calculer le nouvel état. Elle écrit ensuite en base avec le client **admin** (`service_role`).
3. Les clients reçoivent les changements via **Supabase Realtime** et se mettent à jour d'eux-mêmes. Pas de polling.

## Règles impératives

### Moteur de jeu
- `src/lib/game/` ne dépend **jamais** de React, Next, Supabase ni du DOM. Uniquement des fonctions pures et des types.
- Le hasard passe par un paramètre `rng: () => number` injecté. Pas de `Math.random()` direct dans le moteur.
- Toute règle de `docs/REGLES.md` doit avoir un test dans `src/lib/game/__tests__/`. Si tu changes une règle, mets à jour **à la fois** le code, les tests et `REGLES.md`.
- Les transitions de phase passent uniquement par `nextPhase()` (machine à états). Une transition invalide lève une erreur typée.
- Tout ce qui dépend de l'équipe (distribution des rôles, classements de stats, vote) est calculé **équipe par équipe**. Seuls les joueurs du salon comptent : les inconnus de la partie LoL n'existent pas pour le jeu.
- Le barème de points n'est jamais codé en dur dans `scoring.ts` : il vient de `settings.ts`, avec les valeurs par défaut de `docs/REGLES.md` §7.

### Sécurité et secret des rôles (critique pour un jeu de déduction)
- Le client ne doit **jamais** recevoir le rôle d'un autre joueur, ni les votes des autres avant la phase `SCORING`. Pas même dans un payload caché ou un log console.
- RLS activée sur **toutes** les tables. `round_roles`, `droid_orders` et `role_guesses` sont lisibles uniquement par leur propriétaire, sauf les votes (`role_guesses`) une fois la manche en `SCORING`.
- Le mode du Double-face et les ordres du Droïde ne sont envoyés qu'au joueur concerné.
- La clé `SUPABASE_SERVICE_ROLE_KEY` n'est utilisée que dans `src/lib/supabase/admin.ts`, importé uniquement côté serveur (`import "server-only"`). Jamais de préfixe `NEXT_PUBLIC_`.
- Chaque Server Action vérifie que l'appelant appartient au salon, et qu'il est l'hôte pour les actions d'hôte.
- Les chronos partagés reposent sur `phase_ends_at` stocké en base. Le client ne fait que l'afficher.

### Code
- Code, noms de variables et commentaires en **anglais**. Textes de l'interface en **français**.
- Les textes de l'interface sont regroupés dans `src/lib/i18n/fr.ts` (pas de chaînes en dur éparpillées), pour préparer une future traduction.
- TypeScript strict, pas de `any`. Préférer `unknown` et une validation Zod.
- Composants serveur par défaut. `"use client"` seulement si nécessaire (interactivité, Realtime).
- Petits composants, un fichier par phase dans `components/phases/`.
- Pas de nouvelle dépendance sans raison claire. Le signaler dans la réponse si tu en ajoutes une.
- Chaque changement de schéma passe par une nouvelle migration SQL, puis on régénère les types.

### Légal et contenu
- **Aucun asset Riot Games** (images, logos, sons, polices) et aucun visuel de Solary ni d'*Among Legends* (logo, images, charte graphique). Les mécaniques et les noms de rôles viennent d'Among Legends. Les textes et l'identité visuelle du site restent originaux.
- Afficher en pied de page : « Projet fan non affilié à Riot Games ni à Solary. League of Legends est une marque de Riot Games, Inc. »

## Façon de travailler attendue

1. Lire la phase en cours dans `ROADMAP.md` et les sections concernées de `docs/REGLES.md`.
2. Pour le moteur (phase 1) : écrire les tests **d'abord**, puis le code.
3. Faire des changements petits et cohérents, avec un commit par case de la roadmap (messages en anglais, style `feat: …`, `fix: …`, `test: …`).
4. Vérifier (typecheck, lint, tests), puis cocher la case dans `ROADMAP.md`.
5. Si une règle du jeu est ambiguë ou manquante, **demander** plutôt que d'inventer, puis documenter la décision dans `docs/REGLES.md`.
