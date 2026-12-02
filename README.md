# Construction Owners Events 2027

Directory of 2027 construction trade shows, conventions and association meetings
across the US and Canada. Next.js 16 (App Router) + Payload CMS 3 on Neon Postgres.

- UI source of truth: `design/reference-ui.html`
- Build spec: `PROMPT.md`

## Local setup

Requires Node `^24.22.3` (or `^22.23.5`) and npm.

```bash
cp .env.example .env.local   # fill in DATABASE_URL and PAYLOAD_SECRET at minimum
npm install
npm run dev                  # http://localhost:3000, admin at /admin
```

Full setup, seeding and deploy notes are added in Phase 4.
