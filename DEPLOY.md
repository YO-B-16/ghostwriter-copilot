# Deployment

The application ships as **one Docker image** (Next.js standalone server + `yt-dlp`) and needs **one Postgres database**. `yt-dlp` is a Python zipapp, so the runtime image installs `python3`.

Vercel is intentionally not used: serverless functions cannot host `yt-dlp` and impose timeouts the generation pipeline would hit.

---

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `AUTH_SECRET` | yes | ≥ 32 chars, `openssl rand -base64 48` |
| `APP_PASSWORD_HASH` | yes | `npm run hash-password -- "…"` |
| `LLM_API_KEY` | yes | DeepSeek key |
| `LLM_BASE_URL` | no | default `https://api.deepseek.com/v1` |
| `LLM_MODEL_STRONG` | no | default `deepseek-v4-pro` |
| `LLM_MODEL_CHEAP` | no | default `deepseek-flash` |
| `LLM_SUPPORTS_THINKING` | no | set `false` for providers rejecting `thinking` |
| `APP_URL` | no | public URL, used in feedback context |
| `GITHUB_FEEDBACK_TOKEN` | no | opens GitHub issues from the feedback form |
| `GITHUB_FEEDBACK_REPO` | no | `owner/repo` |

Cost estimates come from a built-in table (`src/lib/ai/pricing.ts`), not from environment variables. Unknown models are recorded with a cost of 0 and `costKnown: false` in the ledger metadata.

Generate the password hash locally:

```bash
npm run hash-password -- "your-password"
```

---

## Railway (recommended)

```bash
# 1. CLI
npm i -g @railway/cli

# 2. Auth
railway login

# 3. Project
railway init

# 4. Database
railway add --database postgres

# 5. Variables (repeat for each)
railway variables --set "AUTH_SECRET=$(openssl rand -base64 48)"
railway variables --set "APP_PASSWORD_HASH=<hash from npm run hash-password>"
railway variables --set "LLM_API_KEY=<deepseek key>"
railway variables --set "LLM_BASE_URL=https://api.deepseek.com/v1"
railway variables --set "LLM_MODEL_STRONG=deepseek-v4-pro"
railway variables --set "LLM_MODEL_CHEAP=deepseek-flash"
railway variables --set "APP_URL=https://<your-domain>"

# 6. Migrations (injects Railway variables into the local command)
railway run npm run db:migrate

# 7. Deploy
railway up

# 8. Public domain
railway domain
```

`railway.json` configures the Dockerfile build and the `/api/health` health check.

---

## Fly.io (alternative)

```bash
brew install flyctl
fly auth login

# Change `app` in fly.toml to a unique name first
fly launch --no-deploy

fly postgres create --name ghostwriter-db
fly postgres attach ghostwriter-db   # sets DATABASE_URL

fly secrets set \
  AUTH_SECRET="$(openssl rand -base64 48)" \
  APP_PASSWORD_HASH="<hash>" \
  LLM_API_KEY="<key>" \
  LLM_BASE_URL="https://api.deepseek.com/v1" \
  LLM_MODEL_STRONG="deepseek-v4-pro" \
  LLM_MODEL_CHEAP="deepseek-flash"

fly deploy
```

Migrations against the Fly database:

```bash
fly proxy 5432 -a ghostwriter-db
# in another terminal:
DATABASE_URL="postgres://postgres:<password>@localhost:5432/ghostwriter" npm run db:migrate
```

---

## Migrations are explicit

The runtime image is a standalone Next.js server and does not ship the migration toolchain. Run `npm run db:migrate` from a machine with the repository and `DATABASE_URL` set, as part of the release process. This is deliberate: schema changes should be an explicit step, not a side effect of a container restart.

---

## Post-deploy smoke test

1. `GET /api/health` → `{"status":"ok","database":"ok"}`.
2. Open the URL, sign in with the configured password.
3. `/profiles` → five profiles, all `active`, 100%.
4. `/sources` → at least one source with atoms.
5. `/generate` → one post, gate badges visible.
6. `/chat` → new Create session lists sources; new Interview session asks one question.
7. Click **Report a problem**, submit, confirm the success message.

If the database is empty after deploy, seed the demo founder:

```bash
railway run npm run db:seed
# or, with DATABASE_URL set locally:
npm run db:seed
```

---

## Manual walkthrough

The deployment is password-protected; there is no public sign-up. To verify a deployment end to end:

- **Flow 1 — context:** open five profiles, show coverage, versions and the field contract.
- **Flow 2 — pipeline:** ingest a URL or paste text, extract atoms, generate attract/nurture/convert posts, open the run inspector and show gates, timing and cost.
- **Flow 3 — copilot:** start an Interview session on one profile, answer two questions, show the live coverage increase and the saved section; start a Create session and generate a post.
- **Flow 4 — evaluation:** `/evaluation` shows the baseline comparison and per-case scores.
- **Failure reporting:** the header button stores the report; the API also opens a GitHub issue when configured.

---

## Operational limits (documented, not hidden)

- **Single instance.** No queue; generation runs inside the request. A crash mid-run leaves a failed run with its completed steps, not a resumable job.
- **In-memory login rate limit.** Resets on restart; fine for a single-operator deployment.
- **`yt-dlp` is best-effort.** YouTube rate-limits repeated caption downloads; the UI surfaces the failure and suggests paste.
- **SSRF guard checks DNS before the fetch**, not the resolved address during it. DNS rebinding remains a theoretical gap.
- **No auto-publishing.** The system drafts; publishing is a human action.
- **Cost controls are per-run, not global.** There is no hard monthly budget in the app; monitor `llm_calls`.
