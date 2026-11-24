# Snowball Pro

Simulateur patrimonial français. Il projette une épargne sur 100 ans de marchés
réels, applique la fiscalité française des quatre enveloppes (CTO, PEA, assurance-vie,
PER) et mesure la robustesse du plan par Monte Carlo et par une analyse de rente.

Application **locale-first** : les calculs tournent dans le navigateur, les données
restent sur l'appareil, et le build de production tient dans un seul fichier HTML.

**En ligne :** <https://snowball-pro.vercel.app>

---

## Le produit

Le résultat d'abord. À l'ouverture, l'application montre le capital final, sa
décomposition (épargne versée + croissance) et la trajectoire associée — pas un
formulaire de réglages.

- **Projection patrimoniale** : capital initial, versements mensuels, horizon,
  inflation, frais.
- **Rendements réels** : MSCI World 1970–2025 et S&P 500 SBBI 1926–1969, avec
  les krachs historiques visibles sur la courbe.
- **Fiscalité française** : CTO, PEA, assurance-vie, PER, règles 2026.
- **Monte Carlo** : jusqu'à 10 000 scénarios pour estimer la dispersion du résultat.
- **Rente et retraite** : garde-fous Guyton–Klinger, stress tests 1973 / 2000 / 2008.
- **Onboarding vivant** : chaque réponse recalcule une projection réelle avant la
  révélation finale.
- **PWA offline** : installable, utilisable sans réseau.

## Stack

| Couche | Choix |
|---|---|
| UI | React 19, TypeScript strict, Tailwind CSS 4, framer-motion, lucide-react |
| Graphiques | Recharts |
| Build | Vite 7, `vite-plugin-singlefile` (un seul `index.html`) |
| Tests | Vitest |
| Comptes cloud (optionnel) | Supabase |
| Paiement (optionnel, serverless) | Stripe |
| Déploiement | Vercel |

## Démarrage

Prérequis : Node.js ≥ 22.12 et npm.

```bash
npm install
npm run dev
```

Ouvrir <http://127.0.0.1:5173>.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement Vite |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint sur tout le dépôt |
| `npm run test` | Tests Vitest |
| `npm run build` | Build de production single-file |
| `npm run preview` | Sert le build localement |
| `npm run format` | Prettier |

Le gate avant intégration : `typecheck` → `lint` → `test` → `build`.

## Architecture

```text
src/
  engine/        moteur de projection, fiscalité, Monte Carlo, rente
  components/    Landing, Simulation, Onboarding, Report, Layout, Auth
  hooks/         état, préférences, raccourcis clavier
  lib/           stockage local, thème, formatage
  __tests__/     tests unitaires et d'intégration
api/
  stripe/        création de session Checkout et webhook (serverless)
```

Le moteur est pur et testé indépendamment de l'UI. Les composants consomment des
résultats déjà calculés ; aucun calcul fiscal ne vit dans un composant.

## Données et confidentialité

- Les simulations sont stockées dans `localStorage`.
- Clés : `snowball_v5_settings` (courante), `snowball_v4_settings` (lecture seule,
  compatibilité ascendante) et `snowball_v5_theme`.
- La compatibilité de lecture v4 est un contrat : ne pas la casser.
- Sans variables Supabase, la synchronisation cloud reste désactivée.
- Aucune donnée de simulation n'est envoyée à un serveur pour le calcul.

## Configuration

Copier `.env.example` vers `.env.local` pour le développement.

| Variable | Usage |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Comptes et synchronisation (optionnel) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` | Offre Pro (serverless uniquement) |
| `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL` | Redirections Checkout |

Ne jamais committer de valeur réelle. Les secrets Stripe restent côté serveur.

## Déploiement

```bash
npx vercel --prod
```

Le build produit un `index.html` autonome. `vercel.json` applique les en-têtes de
sécurité (HSTS, `X-Frame-Options: DENY`, `nosniff`, Permissions-Policy) et le cache
du service worker.

L'application iOS (Capacitor) se synchronise avec `npx cap sync ios` ; la
compilation native nécessite macOS et Xcode.

## Qualité

- TypeScript strict, ESLint, Prettier.
- Tests Vitest sur le moteur et les parcours critiques.
- CI GitHub Actions : `ci.yml` (gate) et `ios.yml`.
- Journal de sessions dans `MEMORY.md`, historique versionné dans `CHANGELOG.md`,
  vérité produit dans `PRODUCT.md`.

## Limites

Snowball Pro est un outil de simulation et de pédagogie, pas un conseil en
investissement. Les rendements passés ne préjugent pas des rendements futurs. Les
règles fiscales évoluent : vérifier les hypothèses avant toute décision.
