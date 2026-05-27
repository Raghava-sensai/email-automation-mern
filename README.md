# Cloudflare Email Automation MVP

Runnable MVP for accepting product events, deduplicating/cooling them down, queueing email jobs, rendering event-specific templates, and sending through a provider abstraction.

## What Works

- `GET /health`
- `POST /auth/login`
- `GET /auth/me`
- `GET /users`
- `POST /users`
- `POST /events`
- TypeScript payload validation
- Supported/removed trigger enforcement
- KV-backed deduplication and cooldown
- Cloudflare Queue producer and consumer
- Console email provider for local development
- Gmail OAuth2 provider mode for real email delivery
- Optional D1 audit logs for event and send status

## Run Locally

```powershell
cd worker
npm run db:migrate:local
npm run typecheck
npm run dev
```

In another terminal, start the dashboard:

```powershell
cd dashboard
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

In another terminal:

```powershell
curl.exe -X POST http://localhost:8787/events `
  -H "Content-Type: application/json" `
  -d "{\"userId\":\"user_123\",\"eventType\":\"user.signup\",\"metadata\":{\"email\":\"person@example.com\"},\"timestamp\":\"2026-05-01T00:00:00.000Z\"}"
```

With `EMAIL_PROVIDER_MODE = "gmail"`, emails are sent through the Gmail API using OAuth2 refresh-token credentials.

For local Wrangler development, create `worker/.dev.vars` from `worker/.dev.vars.example` and paste your Gmail OAuth2 credentials:

```powershell
Copy-Item .dev.vars.example .dev.vars
```

Then edit `.dev.vars`. Do not commit that file.

## Supported Event Types

- `user.signup`
- `user.trial_started`
- `user.trial_ending`
- `user.subscription_created`
- `user.subscription_cancelled`
- `credits.low`
- `credits.exhausted`

## Production Setup

1. Create a Cloudflare KV namespace and replace `AUTOMATION_STATE` ids in `worker/wrangler.toml`.
2. Create a Cloudflare Queue named `email-automation-jobs`.
3. Create a D1 database named `email-automation-db` and replace `database_id` in `worker/wrangler.toml`.
4. Keep `EMAIL_PROVIDER_MODE = "gmail"`.
5. Keep `EMAIL_PROVIDER_API_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"`.
6. Set `EMAIL_FROM_ADDRESS` to the OAuth-authorized Gmail account or a configured Gmail alias.
7. Store the Gmail OAuth2 credentials as Wrangler secrets:

```powershell
cd worker
npx wrangler secret put GMAIL_CLIENT_ID
npx wrangler secret put GMAIL_CLIENT_SECRET
npx wrangler secret put GMAIL_REFRESH_TOKEN
```

The Gmail OAuth app must include the `https://www.googleapis.com/auth/gmail.send` scope.

8. Store dashboard auth secrets:

```powershell
npx wrangler secret put AUTH_SECRET
npx wrangler secret put ADMIN_BOOTSTRAP_PASSWORD
```

`AUTH_SECRET` must be at least 32 characters. `ADMIN_BOOTSTRAP_EMAIL` is configured in `worker/wrangler.toml`; the first successful login with that email/password will create or attach the admin password in D1.

```powershell
npx wrangler d1 create email-automation-db
```

Then paste the generated `database_id` into `worker/wrangler.toml` and run:

```powershell
npm run db:migrate:remote
```

The D1 config points Wrangler at the root `migrations/` directory.

## Dashboard API Surface

- `GET /triggers`
- `POST /triggers`
- `PATCH /triggers`
- `DELETE /triggers?id=<trigger_id>`
- `GET /templates`
- `PATCH /templates`
- `GET /logs`
- `POST /preview`
- `POST /events`
- `GET /users`
- `POST /users`

All dashboard API routes except `/health`, `/`, and `/auth/login` require:

```text
Authorization: Bearer <dashboard_token>
```

Admin users can register new dashboard users from the Users page. New users are persisted in D1 with a PBKDF2 password hash and salt.

The dashboard routes all API calls through `VITE_API_BASE`.

Default dashboard env:

```text
VITE_API_BASE=https://cloudflare-email-automation-worker.veeraraghava698.workers.dev
```

For local Worker testing, temporarily set `dashboard/.env.development` to:

```text
VITE_API_BASE=http://127.0.0.1:8787
```

## Deploy Dashboard To Vercel

Use these Vercel project settings:

- Root directory: `dashboard`
- Framework preset: `Vite`
- Build command: `npm run build`
- Install command: `npm ci`
- Output directory: `dist`
- Node.js version: `20.x`

Set this environment variable in Vercel:

```text
VITE_API_BASE=https://cloudflare-email-automation-worker.veeraraghava698.workers.dev
```

## Event Payload

```json
{
  "userId": "user_123",
  "eventType": "user.signup",
  "metadata": {
    "email": "person@example.com"
  },
  "timestamp": "2026-05-01T00:00:00.000Z"
}
```

`metadata.email`, `metadata.recipientEmail`, `metadata.to`, or `metadata.userEmail` can be used as the recipient address.
