Markdown# Email Automation Platform (MERN Stack)

A full-stack **MERN (MongoDB, Express, React, Node.js)** event-driven email automation platform that allows any external website or backend service to trigger dynamic, template-based emails through a single REST endpoint (`POST /api/events`). It includes an admin console for managing HTML templates, conditional automation rules, live previews, and delivery logs, alongside a standalone external client website (**NovaStore**) proving real-world cross-site webhook integration.

---

## 1. Project Name & Description

**Email Automation Platform (`email-automation-mern`)** decouples transactional and alert emails—such as welcome messages, order receipts, low-credit alerts, and login security notifications—from individual application codebases into a reusable MERN service.

- Define reusable HTML email templates with automatic `{{variable}}` placeholder extraction.
- Bind product events (`user.signup`, `order.completed`, `credits.low`, `user.login`) to templates with optional metadata conditions (e.g., `metadata.credits lt 10`).
- Accept events from any external website over HTTP (`POST /api/events`), evaluate triggers, deliver emails via **SMTP** (Gmail, Brevo, or custom SMTP) or zero-config **Ethereal** test inboxes, and persist every delivery outcome in **MongoDB**.

---

## 2. Features & Functionality

- **Real-Time Analytics Dashboard:** Powered by MongoDB aggregation pipelines (`GET /api/stats`) displaying Total Sent, Failed, Skipped, Success Rate, per-event delivery breakdowns, Recent Activity, and live `DB` / `Email` provider health badges.
- **Dynamic HTML Templates (CRUD):** Create, edit, and delete HTML email templates with automatic `{{variable}}` detection on save and a `409 Conflict` referential guard blocking deletion of templates still referenced by triggers.
- **Conditional Automation Triggers (CRUD):** Link event names to required templates, toggle triggers active/inactive, and attach optional metadata conditions that automatically log non-matching events as `SKIPPED`.
- **Live Template Preview:** Render HTML templates against sample JSON payloads in real time with missing-variable warnings.
- **Delivery Logs & Filtering:** Paginated, filterable audit trail (`All`, `Sent`, `Failed`, `Skipped`) with event/recipient search, latency metrics, and clickable Ethereal preview links.
- **Security & Validation:** Input validation via **Zod**, security headers via **Helmet**, origin-validated **CORS**, and opt-in **`API_KEY` (`x-api-key`)** authentication on API routes while keeping `/api/health` endpoints public for uptime checks.
- **External Website Integration (`demo-site/`):** Standalone **NovaStore** web app (`index.html` and `login.html`) with a **Live Integration Inspector** demonstrating cross-origin `POST /api/events` calls from an independent site.
- **Portable Database & Mail Transport:** Runs against local MongoDB or MongoDB Atlas, and automatically falls back to Ethereal test accounts whenever `SMTP_*` credentials are omitted.

---

## 3. Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`client/`)** | React, Vite, JavaScript (ES Modules), Fetch API, CSS |
| **Backend (`server/`)** | Node.js, Express.js, Mongoose, Nodemailer, Zod, Helmet, CORS, dotenv |
| **Database** | MongoDB (Local MongoDB Community Server or MongoDB Atlas) |
| **Email Transport** | Custom SMTP (Gmail / Brevo / any SMTP) + automatic Ethereal fallback |
| **External Demo (`demo-site/`)** | Vanilla HTML5, CSS3, JavaScript (`fetch` webhook integration) |
| **Testing** | Vitest, Supertest |

---

## 4. Application Architecture

```mermaid
flowchart LR
    EXT["External Website (NovaStore)<br/>localhost:3000"] -->|"POST /api/events<br/>(optional x-api-key)"| API["Express API Server<br/>localhost:5000"]
    UI["MERN Admin Console (React + Vite)<br/>localhost:5173"] -->|REST CRUD & /api/stats| API

    subgraph Server["Backend (server/src)"]
        API --> SEC["Helmet + CORS + apiKeyAuth + Zod Validators"]
        SEC --> MATCH["Trigger & Condition Evaluator"]
        MATCH --> RENDER["{{variable}} HTML Renderer"]
        RENDER --> MAIL["Email Service (Nodemailer)"]
    end

    API <--> DB[("MongoDB<br/>templates | triggers | deliverylogs")]
    MAIL -->|SMTP Configured| SMTP["Real SMTP (Gmail / Brevo)"]
    MAIL -->|Default Zero-Config| ETH["Ethereal Test Inbox + Preview URL"]
Repository Structureemail-automation-mern/
├── server/
│   ├── scripts/seed.js           # Idempotent starter templates & triggers seeder
│   ├── src/
│   │   ├── config/               # Environment validation (env.js) & MongoDB setup
│   │   ├── controllers/          # Route handler logic
│   │   ├── middleware/           # Error handling & optional apiKeyAuth.js
│   │   ├── models/               # Mongoose schemas: Template, Trigger, DeliveryLog
│   │   ├── routes/               # Templates, Triggers, Events, Logs, Stats, Health
│   │   ├── services/             # Email transport (SMTP/Ethereal) & trigger engine
│   │   ├── utils/                # Template variable parser & helpers
│   │   ├── validators/           # Zod request validation schemas
│   │   ├── app.js                # Express app wiring (Helmet, CORS, auth, routes)
│   │   └── server.js             # Server entry point
│   ├── tests/api.test.js         # Vitest + Supertest integration test suite
│   ├── vitest.config.js          # Test runner configuration
│   └── .env.example              # Safe environment template (no secrets)
├── client/                       # React + Vite Management Console
│   ├── src/                      # Dashboard, Templates, Triggers, Preview, Test Event, Logs
│   └── .env.example              # Frontend API base URL config
├── demo-site/                    # Standalone external client website (NovaStore)
│   ├── index.html                # Signup, Checkout, Low Credits, Custom Event demos
│   └── login.html                # Login security alert integration demo
└── docs/
    └── screenshots/              # UI, external integration, and Code0 evidence
5. Setup & Installation InstructionsPrerequisitesNode.js v18+ and npmMongoDB (either MongoDB Community Server running locally on port 27017, or a free MongoDB Atlas cluster)Step 1: Clone the RepositoryBashgit clone [https://github.com/Raghava-sensai/email-automation-mern.git](https://github.com/Raghava-sensai/email-automation-mern.git)
cd email-automation-mern
Step 2: Install DependenciesBashnpm --prefix server install
npm --prefix client install
Step 3: Configure Environment VariablesBackend (server/.env):Bashcp server/.env.example server/.env
Edit server/.env with your MongoDB URI (local or Atlas):Code snippetPORT=5000
CLIENT_URL=http://localhost:5173,http://localhost:3000

# Option A: Local MongoDB
MONGODB_URI=mongodb://127.0.0.1:27017/email_automation
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/email_automation_test

# Option B: MongoDB Atlas
# MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/email_automation?retryWrites=true&w=majority

# Optional API Key Protection (leave blank for open local dev; when set, send in x-api-key header)
API_KEY=

# Optional Real SMTP (leave blank for automatic Ethereal test inbox previews)
SMTP_HOST=
SMTP_PORT=
SMTP_SECURE=
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Email Automation <no-reply@example.com>"
Note for Evaluators:Leaving SMTP_* blank enables zero-config Ethereal mode—every sent email generates a viewable preview link inside Delivery Logs.Leaving API_KEY blank keeps API routes open for quick local testing. When API_KEY is configured, protected API routes require the x-api-key header (returning 401 Unauthorized otherwise), while health endpoints (/api/health, /api/health/smtp) remain public for uptime probes. Browser-entered keys in demo-site/ are strictly for local demonstration—production integrations should always keep API keys server-side.Frontend (client/.env):Bashcp client/.env.example client/.env
Confirm client/.env contains:Code snippetVITE_API_BASE_URL=http://localhost:5000/api
6. Instructions to Run the Application1. Seed Sample Templates & TriggersBashnpm --prefix server run seed
2. Start the Backend API Server (Terminal 1)Bashnpm --prefix server run dev
Verify MongoDB connectivity at http://localhost:5000/api/health ("database": "connected").3. Start the React Management Console (Terminal 2)Bashnpm --prefix client run dev
Open http://localhost:5173 in your browser.4. Start the External Demo Website — NovaStore (Terminal 3)Bashnpx serve demo-site -l 3000
Open http://localhost:3000 side by side with the dashboard, trigger an event (Signup, Order Checkout, Low Credits Alert, Custom Event, or Login Page), inspect the POST /api/events request and response in the Live Integration Inspector, and click Refresh Data in the MERN Console to see live updates from MongoDB.5. Run Automated Tests & Production BuildBashnpm --prefix server test
npm --prefix client run build
7. Screenshots & DemonstrationMERN Console UI — Delivery Logs (SENT, FAILED, SKIPPED)External Website Integration — NovaStore Webhook Inspector (localhost:3000 -> localhost:5000)Code0 Usage — Debugging & Code Quality InspectionCode0 Usage — Planning Optional API Key Authentication (x-api-key)Code0 Usage — Risk Review, Verification Criteria & Task Breakdown8. AI Development Experience — Using Code0I integrated Code0 (CodeZero) directly inside VS Code throughout development, debugging, security hardening, and quality verification. Code0's repository awareness and structured Planning workflow made it easy to inspect Express routes, Mongoose models, Zod validators, and demo pages together before touching any files. In Planning mode, Code0 explicitly surfaced risks (such as avoiding blocking health-check probes and keeping API keys out of browser inspector logs), listed rollback steps, and enforced concrete verification commands (npm --prefix server test and npm --prefix client run build) before finalizing tasks.9. Specific Tasks Completed Using Code0Debug Statement & Code Quality Audit (CODE0use.png)Ran a repository-wide scan via Code0 to check for stray console.log / debugger statements and review separation of concerns across controllers/, services/, models/, validators/ (Zod), middleware/ (Helmet & CORS), .env handling, and Ethereal fallback behavior.Planning & Implementing Optional API_KEY (x-api-key) Authentication (code0use2.png, code0use3.png)Used Code0's Planning mode to design opt-in API key authentication across server/src/config/env.js, server/src/middleware/apiKeyAuth.js, server/src/app.js, server/.env.example, and demo-site/ (index.html & login.html), ensuring health endpoints stayed public and keys stayed hidden from request inspector output.Integration Test Coverage & Verification (code0use2.png, code0use3.png)Expanded server/tests/api.test.js with focused Vitest + Supertest integration cases covering open mode (no API_KEY), protected mode (missing, incorrect, and valid x-api-key headers returning 401/200), public health checks, and verified both npm --prefix server test and npm --prefix client run build.Debugging Runtime, MongoDB & Cross-Origin Integration IssuesUsed Code0 to trace and resolve local environment loading, MongoDB Atlas TLS/IPv4 connectivity on Windows, and cross-origin CORS headers between the React console (localhost:5173), NovaStore (localhost:3000), and Express (localhost:5000).