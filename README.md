# GTM Funnel

**[Try the live demo](https://saahilkapoor-gtm.github.io/demos/gtm-funnel/)** (no login, made-up data, saved only in your browser)

The live demo is a separate browser version of the idea: set it up for your company, import leads, and track outreach, campaigns and partners. Scores follow a fixed rule, drafts are templates and nothing is sent. The app in this repo is described below.

A go-to-market command center that tracks a funnel from content to pipeline: leads with ICP scores, outreach, campaigns, content and affiliates in one dashboard.

![Dashboard](docs/screenshots/dashboard.png)

**Walkthrough with the demo data:**

![Walkthrough](docs/screenshots/walkthrough.gif)

> A prototype. `pnpm db:seed` fills an empty database with fictional demo data. "Generate message" fills outreach from built-in templates (no AI model is called), nothing is sent anywhere.

## Features

- Leads with stages and ICP scores
- Content posts by funnel stage
- Outreach tracking with templated LinkedIn and email drafts
- Campaign performance
- Affiliate tracking and revenue share
- Recent activity feed

## Run it locally

You need Node.js 22.9+, [pnpm](https://pnpm.io/installation) and PostgreSQL (the included Docker Compose file starts one). Unix shell (macOS, Linux, or WSL). Tested on Linux.

```bash
git clone https://github.com/saahilkapoor-gtm/gtm-funnel.git
cd gtm-funnel
pnpm install
docker compose up -d        # or point DATABASE_URL at your own Postgres
cp .env.example .env
pnpm db:push                # creates the tables
pnpm db:seed                # optional: fictional demo data
pnpm dev
```

Open http://localhost:5173. The API runs on port 8080.

## Tech

TypeScript, React, Vite, Tailwind CSS, Express 5, PostgreSQL with Drizzle ORM, Zod, an OpenAPI spec with generated client, pnpm workspaces. Originally built on Replit.

## License

[MIT](LICENSE)
