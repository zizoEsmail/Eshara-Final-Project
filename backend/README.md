# Hakeem API (Node.js)

Express 4 + Prisma 6. SQLite for development (no database install), PostgreSQL in production.

```bash
cd backend
npm install
copy .env.example .env     # then set JWT_SECRET (see the comment in the file)
npm run db:reset           # tables + fictional demo data
npm run dev                # http://localhost:5080/api/v1/health
```

| Script | Does |
|---|---|
| `dev` | API with auto-restart (reads `.env`) |
| `db:push` / `db:seed` / `db:reset` / `db:studio` | SQLite schema, demo data, both, browse data |
| `test` | unit tests (no DB) |
| `test:api` | integration tests on a separate `prisma/test.db` |
| `pg:schema` / `build:prod` / `start:prod` | production on PostgreSQL — see `docs/DEPLOYMENT.md` |

Layout: `src/config` (validated env) · `src/lib` (prisma, shapes, availability, booking lock, private files) · `src/middleware` (auth, errors) · `src/modules/<area>/*.routes.js` · `prisma/` (schema, seed) · `test/`.
Endpoints: `docs/API_DESIGN.md`. Database: `docs/DATABASE_DESIGN.md`.
