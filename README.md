# Ghostwriter Copilot

Application web d'IA générative qui transforme des contenus longs (transcriptions YouTube, articles, newsletters) en **posts LinkedIn et X écrits dans la voix d'un fondateur**, selon un objectif choisi : **attirer, nourrir ou convertir** le client idéal.

L'idée centrale : **le contexte avant le prompt**. Le modèle n'est que la dernière étape ; la qualité vient de ce qu'on lui donne (profils, sources prouvées, brief) et de ce qu'on vérifie après (portes de qualité, revue humaine).

> Documentation technique détaillée en anglais : [`docs/README.en.md`](docs/README.en.md).

---

## Captures d'écran

| Interview du copilote (construit un profil, une question à la fois) | Génération avec le verdict des portes |
|---|---|
| ![Interview](docs/screenshots/copilot-interview.png) | ![Génération](docs/screenshots/run.png) |
| **Atomes d'une source, avec leur provenance** | **Profil de contexte** |
| ![Atomes](docs/screenshots/source.png) | ![Profil](docs/screenshots/profile.png) |

---

## Le problème

- Un post prend 45 à 90 minutes à écrire, et la qualité dépend de l'énergie du jour.
- Les outils existants génèrent à partir du transcript brut : le texte sonne IA, pas fondateur.
- Sans traçabilité ni contrôle, on ne peut pas défendre ce qu'on publie.

## L'approche

1. **Cinq profils de contexte** : business, voix de marque, stratégie marketing, client idéal (ICP), profil personnel. Chaque profil est un JSON validé (Zod), versionné, et activable seulement à 80 % de complétude. Un champ inconnu reste vide plutôt qu'inventé.
2. **Des atomes prouvés** : chaque source est découpée en histoires, affirmations, chiffres, frameworks, citations, objections, métaphores et étapes. Chaque atome garde un localisateur `chunk@offset` vers la source.
3. **Un brief structuré** (`PostBrief`) : objectif, canal, niveau de conscience du lecteur, angle, preuve, politique de CTA.
4. **Six portes avant livraison** : ancrage dans la source, voix, adéquation à l'objectif, format de la plateforme, affirmations et limites, sécurité. Quatre portes déterministes et deux mixtes (règles + LLM). Une porte en échec bloque l'export et déclenche une révision ciblée, plafonnée à une.
5. **Revue humaine** : éditer le texte, relancer les portes sans régénérer, choisir les problèmes à corriger, approuver.

## Pipeline en 8 étapes

```
Ingestion → normalisation → atomisation → sélection → brief → rédaction → portes → révision
```

Chaque exécution conserve ses étapes, durées, entrées/sorties, erreurs, ainsi que le coût et les tokens de chaque appel au modèle.

**3 types de sources** :
- **Collage** de texte (toujours disponible) ;
- **URL** avec Mozilla Readability (limite de 3 Mo, délai de 15 s, protection SSRF) ;
- **YouTube** via les sous-titres `yt-dlp` (aucun audio téléchargé).

## Copilote conversationnel

- **Mode interview** : construit un profil de zéro, une question à la fois, avec sauvegarde par appel d'outil et couverture affichée en direct. L'utilisateur peut arrêter quand il veut ; le profil est construit avec ce qui a été donné.
- **Mode création** : liste les sources, demande l'objectif et le canal, lance le pipeline complet et affiche le brief, les posts et chaque verdict.

## Évaluation

Comparaison de quatre baselines sur six dimensions (ancrage, voix, objectif, plateforme, hook, CTA) :

- **B0** prompt naïf → **B1** profils → **B2** profils + brief → **B3** pipeline complet avec portes.

Limites assumées : n = 1 par baseline (illustratif, non statistique) et un juge LLM de la même famille que le générateur. Les portes optimisent la sûreté, pas le charisme : un post peut passer toutes les portes et rester oubliable. La prochaine étape est une calibration par notation humaine.

## Transférabilité

Trois identités testées sans changer le code : deux fondateurs fictifs (Daniel Okafor, Marcus Vale) et une identité de référence construite à partir de contenus publics (Alex Hormozi). Seuls changent les profils, le corpus de voix, les sources, les CTA et les interdits.

---

## Stack technique

| Domaine | Outils |
|---|---|
| Application | Next.js 15, React 19, TypeScript, Tailwind CSS |
| Données | PostgreSQL, Drizzle ORM (migrations SQL explicites), recherche plein texte Postgres |
| IA | Fournisseur LLM compatible OpenAI (DeepSeek par défaut, OpenAI, OpenRouter, Ollama…), Zod pour les sorties structurées |
| Ingestion | Mozilla Readability, jsdom, yt-dlp |
| Sécurité | Mot de passe haché (scrypt), session JWT, clé API chiffrée en AES-256-GCM |
| Tests et CI | Vitest, ESLint, GitHub Actions |
| Déploiement | Docker (image Next.js standalone + yt-dlp), Railway (Fly.io en alternative) |

---

## Lancer le projet

Prérequis : Node.js 22, Docker, une clé d'API d'un fournisseur LLM compatible OpenAI.

```bash
# 1. Installer
npm install

# 2. Configurer
cp .env.example .env
npm run hash-password -- "votre-mot-de-passe"   # à coller dans APP_PASSWORD_HASH
openssl rand -base64 48                          # à coller dans AUTH_SECRET
# puis renseigner LLM_API_KEY, LLM_BASE_URL et les modèles

# 3. Base de données
docker compose up -d db
npm run db:push
npm run db:seed        # optionnel : cinq profils pour un fondateur fictif

# 4. Démarrer
npm run dev
```

Ouvrir <http://localhost:3000> et se connecter.

Image Docker complète (avec `yt-dlp`) :

```bash
docker compose up --build
```

Le déploiement en production (Railway ou Fly.io) est décrit dans [`DEPLOY.md`](DEPLOY.md).

### Commandes utiles

| Commande | Rôle |
|---|---|
| `npm test` | Tests unitaires (Vitest) |
| `npm run lint` / `npm run typecheck` | Qualité du code |
| `npm run db:migrate` | Appliquer les migrations |
| `npm run eval -- --purpose=attract --baselines=b0_naive,b1_profiles,b2_brief,b3_full --limit=1` | Lancer l'évaluation |

---

## Organisation du code

```
src/
  app/          routes et interface
  components/   composants partagés
  db/           schéma Drizzle et client
  lib/
    ai/         adaptateur fournisseur (compatible OpenAI)
    auth/       hachage scrypt, session JWT
    ingest/     ingestion (collage, URL, YouTube) et extraction d'atomes
    pipeline/   étapes et portes de qualité
    policy/     politique d'objectif et de canal
    profiles/   complétude et persistance des profils
    schemas/    contrats Zod
docs/           architecture, cadres des profils, captures d'écran
drizzle/        migrations SQL
scripts/        migration, seed, évaluation, mot de passe
```

## Limites connues (choix de périmètre)

- Un seul opérateur, pas de multi-tenant.
- Pas de publication automatique sur LinkedIn ou X.
- Pas de transcription audio ; texte et sous-titres uniquement.
- Pas de fine-tuning : la voix vient du contexte et des exemples.
- Pipeline synchrone, sans file d'attente.
- Recherche lexicale seulement, pas encore d'embeddings.

## Licence

MIT, voir [`LICENSE`](LICENSE).
