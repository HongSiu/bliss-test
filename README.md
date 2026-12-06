# Bliss Registry

A user directory with a NestJS API and a Next.js frontend. Sign in with a JWT, browse every user, and open a record. Administrators can reveal a full HKID number. Other signed-in users see it masked.

## Run everything

```bash
docker compose up --build
```

- Web: http://localhost:3000
- API: http://localhost:3001
- OpenAPI: http://localhost:3001/docs
- MySQL: localhost:3306 (`bliss` / `bliss`, database `bliss`)

Demo accounts, seeded on API startup:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@example.com | Admin123! |
| User | user@example.com | User123! |

## Local development

Requires Node.js 22 and MySQL or MariaDB. Use npm 11 or newer if `npm install` fails in `apps/api`.

```bash
cd apps/api
cp .env.example .env
npm install
npx prisma migrate dev
npm run seed
npm run start:dev
```

```bash
cd apps/web
cp .env.example .env.local
npm install
npm run dev
```

The API listens on port 3001. The site listens on port 3000.

## API

- `POST /auth/login` returns a bearer token.
- `GET /auth/me` returns the signed-in caller.
- `GET /users?page=1&limit=10` returns `{ total, page, limit, data }`.
- `GET /users/:id` returns one user. `:id` must be a positive integer.

Send `Authorization: Bearer <token>` on every route except login and the health checks. A regular user's HKID looks like `A****456`. An admin receives the full value, such as `A123456(3)`.
