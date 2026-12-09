# Déploiement — Rift Suspects

Production = un projet **Supabase** (base, auth anonyme, Realtime) + un projet **Vercel** (Next.js) branché sur le dépôt **GitHub**. Compter environ 30 minutes la première fois.

## 1. Dépôt GitHub

1. Créer un dépôt (privé ou public) sur GitHub, sans README.
2. Le brancher et pousser :
   ```bash
   git remote add origin https://github.com/<compte>/rift-suspects.git
   git push -u origin master
   ```
3. Onglet **Actions** : le workflow `CI` (`.github/workflows/ci.yml`) se lance. Il doit passer au vert (environ 10 minutes) avant de déployer.

## 2. Supabase de production

1. Sur [supabase.com](https://supabase.com), créer un projet (région Europe, par exemple `eu-west-3` Paris). Noter le **mot de passe de la base**.
2. **Authentication → Sign In / Providers** : activer **Allow anonymous sign-ins**.
3. Appliquer les migrations depuis le poste :
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref du projet>
   npx supabase db push --remote --dry-run           # liste les migrations à appliquer
   npx supabase db push --remote                     # applique supabase/migrations/* sur la prod
   ```
   ⚠️ Avec le CLI v3, `db push` **sans** `--remote` vise la base locale (« Local database is up to date ») et ne touche pas la prod. Le mot de passe de la base peut être demandé au push (**Project Settings → Database** pour le réinitialiser).

   La migration `0003` active `pg_cron` et planifie le nettoyage horaire des salons inactifs : vérifier dans **Integrations → Cron** que la tâche existe.
4. Récupérer dans **Project Settings → API** l'URL, la clé `anon` et la clé `service_role`, et les mettre dans `.env.hosted.local` (jamais commité, voir `.env.example`).
5. Vérifier le projet :
   ```bash
   npm run check:supabase -- .env.hosted.local          # connexion anonyme
   SUPABASE_ENV_FILE=.env.hosted.local npm run test:rls # secret des rôles (RLS)
   ```
   Les tests RLS créent puis suppriment leurs propres salons et utilisateurs.

> Limite par défaut : 30 connexions anonymes par heure et par adresse IP (**Authentication → Rate Limits**). Suffisant pour un groupe d'amis sur la même box ; à relever pour une soirée à beaucoup de joueurs.

## 3. Vercel

1. Sur [vercel.com](https://vercel.com), **Add New → Project**, importer le dépôt GitHub. Framework détecté : Next.js, aucune commande à changer.
2. **Environment Variables** (environnements Production et Preview) :

   | Variable | Valeur |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clé `anon` |
   | `SUPABASE_SERVICE_ROLE_KEY` | clé `service_role` : **sans** préfixe `NEXT_PUBLIC_`, jamais exposée au navigateur |

3. **Deploy**. Ensuite, la production est redéployée à chaque copie de `master` par la CI (voir ci-dessous).
4. Dans Supabase, **Authentication → URL Configuration** : mettre dans **Site URL** le domaine **stable** de production, `https://<projet>.vercel.app` (Vercel → projet → **Settings → Domains**). Les URL aléatoires (`<projet>-<hash>-<compte>.vercel.app`) désignent chacune un déploiement précis : ne pas les partager ni les utiliser ici.

### Dépannage : « Impossible de se connecter. Recharge la page. »

La connexion anonyme échoue dans le navigateur. Vérifier d'abord le projet Supabase avec `npm run check:supabase -- .env.hosted.local`. S'il passe, le problème vient des variables sur Vercel : ouvrir la console du navigateur (F12) sur le site.

- `Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY` : les variables n'existaient pas au moment du build (elles y sont intégrées). Vérifier leur nom exact et l'environnement coché, puis **Deployments → ⋯ → Redeploy**.
- `Invalid API key` (401) : la clé `anon` collée sur Vercel est fausse (guillemets, espace, retour à la ligne, clé d'un autre projet).
- Requête vers `supabase.com/dashboard/…` bloquée (CORS) : `NEXT_PUBLIC_SUPABASE_URL` contient l'adresse du dashboard au lieu de `https://<ref>.supabase.co` (**Project Settings → API → Project URL**).
- Erreur réseau vers `…supabase.co` : l'URL est fausse (guillemets, `/` final, `http` au lieu de `https`).
- `Anonymous sign-ins are disabled` : activer la connexion anonyme dans Supabase (étape 2.2).

Si la connexion marche mais que « Créer un salon » échoue, les migrations n'ont pas été appliquées sur la prod (étape 2.3, avec `--remote`).

### Dépôt déployé : `rift-suspect_dp`

À l'import, Vercel n'a pas pu se brancher directement sur `rift-suspects` et l'a copié dans un nouveau dépôt privé, `rift-suspect_dp`. C'est **ce dépôt** que Vercel déploie. On ne travaille jamais dedans : la CI y recopie `master` une fois tous les tests au vert (job `deploy` de `.github/workflows/ci.yml`), et Vercel redéploie alors la production.

Mise en place, une seule fois :

1. Sur GitHub, **Settings (du compte) → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token** :
   - *Repository access* : **Only select repositories** → `rift-suspect_dp` seulement ;
   - *Permissions* : **Contents → Read and write** et **Workflows → Read and write** (la copie contient `.github/workflows/ci.yml` : sans ce droit, GitHub refuse le push) ;
   - une date d'expiration (la noter : il faudra le renouveler).
2. Dans le dépôt `rift-suspects` : **Settings → Secrets and variables → Actions → New repository secret**, nom `DEPLOY_REPO_TOKEN`, valeur = le token.
3. Vérifier la branche de production du projet Vercel (**Settings → Environments → Production**, ou **Settings → Git**). Par défaut la CI pousse sur `main` ; si Vercel suit une autre branche, créer une **variable** (onglet *Variables*, pas *Secrets*) `DEPLOY_BRANCH` avec son nom. `DEPLOY_REPO` permet de même de changer le dépôt cible.
4. Relancer la CI (**Actions → CI → dernier run → Re-run all jobs**) : le job « Copy master to the deployed repository » doit passer au vert, puis un déploiement apparaît sur Vercel.

> L'historique de `rift-suspect_dp` est **écrasé** à chaque copie (`git push --force`) : ne rien y commiter à la main, ça serait perdu.

Si le job `deploy` échoue avec `Missing secret` ou `403`, le token est absent, expiré ou n'a pas les droits d'écriture sur `rift-suspect_dp`. Avec `refusing to allow a Personal Access Token to create or update workflow`, il lui manque le droit **Workflows**.

## 4. Vérification après déploiement

Sur l'URL de production, avec 3 téléphones ou fenêtres privées :

- [ ] Créer un salon, le rejoindre par le lien, voir les joueurs en direct
- [ ] Jouer une manche jusqu'au score (Realtime OK, chronos synchronisés)
- [ ] Ouvrir les outils de développement : aucun rôle d'un autre joueur dans les réponses réseau
- [ ] Le pied de page affiche la mention légale, `/regles` s'affiche
- [ ] Installer l'app sur un téléphone (PWA) et vérifier que l'écran reste allumé pendant la partie

## Mettre à jour la production

- Code : push sur `master`. Une fois la CI au vert (environ 10 minutes), elle recopie `master` dans `rift-suspect_dp` et Vercel redéploie. Un push dont les tests échouent n'est pas déployé.
- Schéma : nouvelle migration dans `supabase/migrations/`, testée en local (`npx supabase db reset`), puis `npx supabase db push --remote` **avant** de pousser le code qui en dépend.
