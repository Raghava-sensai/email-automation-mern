# Email Automation Platform (MERN)

Multi-server-ready **MERN (MongoDB, Express.js, React + Vite, Node.js)** platform for managing HTML email templates, event-to-template trigger rules, live previews, test events, and delivery logs.

## Architecture & Core Workflows

- **Backend (`server/`)**: Node.js, Express 4, Mongoose 8, Zod validation, Helmet, CORS (multi-origin via `CLIENT_URL`), Morgan, and Nodemailer (auto-cached Ethereal test inbox or real SMTP via `.env`). `app.js` is separated from `server.js` so Supertest imports `app` directly without port conflicts.
- **Frontend (`client/`)**: React 18, Vite 6, centralized `fetch` API client (`VITE_API_BASE_URL`) with normalized error handling.
- **Testing (`server/tests/api.test.js`)**: Vitest + Supertest integration suite with mocked `emailService` and `mongodb-memory-server` fallback.

```text
.
├── client/          # React + Vite dashboard
│   ├── src/api/client.js
│   ├── src/components/
│   └── src/pages/   # Dashboard, Templates, Triggers, Preview, Test Event, Logs
├── server/          # Express + Mongoose + Nodemailer API
│   ├── src/
│   │   ├── config/      # db.js (SRV IPv4 TLS handling), env.js
│   │   ├── models/      # Template, Trigger, DeliveryLog
│   │   ├── validators/  # Zod schemas
│   │   ├── services/    # templateRenderer, conditionEngine, emailService, eventProcessor
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/  # validate, errorHandler
│   │   ├── utils/       # AppError
│   │   ├── app.js
│   │   └── server.js
│   ├── scripts/seed.js
│   └── tests/api.test.js
├── docs/
│   ├── CODE0_LOG.md
│   └── screenshots/
└── README.md
```

## Setup & Multi-Server Portability

Zero hosts are hardcoded. Deploy across local machines, LAN IPs, Render, Railway, Vercel, or VPS purely via environment variables:

### 1. Server (`server/`)

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env`:
- **Local MongoDB**: `MONGODB_URI=mongodb://127.0.0.1:27017/email_automation`
- **MongoDB Atlas (`mongodb+srv://`)**: `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/email_automation?retryWrites=true&w=majority`
  - `db.js` automatically passes `{ family: 4, autoSelectFamily: false, serverSelectionTimeoutMS: 10000 }` for `mongodb+srv://` URIs to prevent Windows/Node.js TLS Alert 80 issues, while connecting directly for local `mongodb://` URIs.
- **CORS (`CLIENT_URL`)**: Comma-separated list of allowed origins, e.g.:
  `CLIENT_URL=http://localhost:5173,https://your-app.vercel.app`
- **Email Provider**:
  - Leave `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` blank to automatically create a cached **Ethereal** test account (`previewUrl` returned in API responses & Delivery Logs).
  - Fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` to use Mailtrap, Gmail SMTP, Brevo, Resend, or custom SMTP.

Seed demo data (idempotent) and start the server:

```powershell
npm run seed
npm run dev
```

Verify connectivity on any new server:
- `GET http://localhost:5000/api/health` → `{ ok, status, database, emailProvider }` (`503` if DB disconnected)
- `GET http://localhost:5000/api/health/smtp` → runs `transporter.verify()`

### 2. Client (`client/`)

In a second terminal:

```powershell
cd client
npm install
Copy-Item .env.example .env
# Set VITE_API_BASE_URL=http://localhost:5000/api (or your deployed API URL)
npm run dev
```

Open `http://localhost:5173`.

## API Reference

| Method | Endpoint | Purpose | Key Validation & Error Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Verifies API, MongoDB state, and active `emailProvider` | `200 OK`, `503` if DB disconnected |
| `GET` | `/api/health/smtp` | Calls `transporter.verify()` for outbound SMTP check | `200 OK`, `503` if unreachable |
| `GET` | `/api/templates` | List all templates | `200 OK` |
| `POST` | `/api/templates` | Create template & auto-extract `{{variables}}` | `201 Created`, `400` invalid body, `409` duplicate name |
| `PUT` | `/api/templates/:id` | Update template & refresh variables | `200 OK`, `400` bad ObjectId, `404` not found |
| `DELETE` | `/api/templates/:id` | Delete template if unused | `200 OK`, `409 Conflict` if referenced by a trigger |
| `GET` | `/api/triggers` | List triggers (populated with template metadata) | `200 OK` |
| `POST` | `/api/triggers` | Create trigger linked to an existing template | `201 Created`, `400` missing `templateId`, `404` template missing |
| `PATCH` | `/api/triggers/:id` | Update trigger fields or toggle `isActive` | `200 OK`, `400`/`404` |
| `DELETE` | `/api/triggers/:id` | Delete trigger | `200 OK`, `404` |
| `POST` | `/api/preview` | Render subject + HTML from `templateId` + `metadata` | `200 OK` (`renderedSubject`, `renderedHtml`, `missingVariables`), `404` |
| `POST` | `/api/events` | Evaluate active triggers, send emails, log results | `200 OK` (per-trigger summary + `previewUrl`), `400` |
| `GET` | `/api/logs` | Paginated logs (`status`, `eventName`, `email`, `page`, `limit`) | `200 OK` |
| `GET` | `/api/stats` | MongoDB aggregation (`sent`, `failed`, `skipped`, `successRate`, `byEvent`) | `200 OK` |

## Testing & Build

```powershell
# Server integration tests (uses MONGODB_TEST_URI if set, else in-memory MongoDB)
cd server
npm test

# Client production build
cd ..\client
npm run build
```

## Known Limitations

- Single-workspace MVP without authentication or multi-tenant RBAC.
- In-process event processing rather than a distributed queue (Redis/BullMQ).
- Defaults to Ethereal test SMTP when `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are omitted.
- No automated retry backoff for transient SMTP failures.

## Engineering Log

See [docs/CODE0_LOG.md](docs/CODE0_LOG.md).
