# Rift Suspects

Jeu web de déduction sociale à jouer entre amis pendant une partie de League of Legends : rôles secrets, saisie des stats, débat, vote et score. Le site joue le rôle de maître du jeu.

- Règles du jeu : [docs/REGLES.md](docs/REGLES.md) (aussi sur la page `/regles`)
- Plan de travail : [ROADMAP.md](ROADMAP.md)
- Conventions de code : [CLAUDE.md](CLAUDE.md)
- Mise en production : [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md)

## Développement local

Prérequis : Node 24, Docker.

```bash
npm install
npx supabase start        # Supabase local ; recopier URL et clés dans .env.local (voir .env.example)
npm run dev               # http://localhost:3000
```

| Commande | Rôle |
| --- | --- |
| `npm run lint` · `npm run typecheck` | vérifications statiques |
| `npm run test` | tests unitaires du moteur (Vitest) |
| `npm run test:rls` | tests d'intégration du secret des rôles (Supabase local) |
| `npm run test:e2e` | parties complètes dans plusieurs navigateurs (Playwright, Supabase local) |

La CI GitHub Actions (`.github/workflows/ci.yml`) lance tout cela à chaque push et pull request.

---

Projet fan non affilié à Riot Games ni à Solary. League of Legends est une marque de Riot Games, Inc.
