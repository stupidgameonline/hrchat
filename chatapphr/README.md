# Chanakya HR AI Chat App

Production-oriented Next.js 14 App Router application for a private HR assistant with manual Chanakya responses.

## Stack
- Next.js 14 + Tailwind CSS
- MongoDB + Mongoose
- JWT auth in `httpOnly` cookie

## Environment Variables
Create `.env.local` from `.env.example`:

```bash
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_strong_jwt_secret
ADMIN_ID=Alpha#12345
ADMIN_PASSWORD=Alpha#2209
CHANAKYA_BOT_ID=Alpha#6969
CHANAKYA_BOT_PASSWORD=Alpha#6969
APP_ORIGIN=http://localhost:3000
```

## Install & Run

```bash
npm install
npm run dev
```

## Main Routes
- `/login`: shared login page for Admin + HR
- `/admin`: admin dashboard (manage HRs, metrics, all conversations)
- `/chat`: HR chat with __Chanakya__
- `/chanakya`: manual Chanakya response console (login `Alpha#6969` / `Alpha#6969`)

## Security Highlights
- HR passwords hashed with bcrypt (`saltRounds=12`)
- JWT stored in `httpOnly` cookie (8h expiration)
- Route + API role protection via middleware and server checks
- Input sanitization and message size cap (2000 chars)
- Rate limit: 30 messages/hour per HR user
- CORS restricted to same-origin / configured `APP_ORIGIN`
- CSP + hardening headers in `next.config.js`

## Data Retention
Messages include `expiresAt` and use a TTL index (`expireAfterSeconds: 0`) so data expires after 30 days.

## Notes
- Screenshot prevention for HR sessions is implemented as best-effort web controls.
- HR messages are sent to a manual Chanakya queue and answered from the Chanakya console.
