# Shortly - URL Shortener

A full-stack URL shortener built with Node.js, Express, MongoDB and a plain HTML/JS frontend.

## Features
- Register / login with hashed passwords (bcrypt) and JWT auth
- Create short links with custom slugs
- Redirects (`/your-slug` -> original URL) with click analytics (time, device, referrer, IP)
- Dashboard UI: create, copy, delete links and view stats
- REST API

## Setup
1. Install Node.js 18+ and MongoDB (local) or use a free MongoDB Atlas cluster.
2. `npm install`
3. Copy `.env.example` to `.env` and set `MONGO_URL` and `JWT_KEY`.
4. `npm start` (or `npm run dev` for auto-reload)
5. Open http://localhost:8080

## Tests
`npm test` runs API tests using an in-memory MongoDB (downloads a MongoDB binary on first run).

## API
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | no | `{username, password}` |
| POST | `/login` | no | returns `{token, username}` |
| POST | `/url` | yes | `{longurl, slug}` create link |
| GET | `/url` | yes | list your links with click counts |
| GET | `/url/:slug/analytics` | yes | stats for one link |
| DELETE | `/url/:slug` | yes | delete a link |
| GET | `/:slug` | no | redirect (302) and record a click |

Send the token as `Authorization: Bearer <token>`.

## Project structure
```
src/        Express app, models, routes
public/     Frontend (index.html, app.js, style.css)
test/       API tests
```
