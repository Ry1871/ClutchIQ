# ClutchIQ — Production Deployment Guide

## Stack
- **Frontend + API**: Next.js 14 → Vercel
- **Database**: PostgreSQL → Supabase (free tier available)
- **Payments**: Stripe
- **AI**: Anthropic Claude
- **Game Data**: Clash Royale Official API

---

## Step 1 — Clone & Install

```bash
git clone https://github.com/YOU/clutchiq.git
cd clutchiq
npm install
```

---

## Step 2 — Database (Supabase)

1. Go to [supabase.com](https://supabase.com) → New Project
2. **Project Settings → Database → Connection String** → copy the **URI** (not pooler for migrations)
3. Set in `.env.local`:
   ```
   DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres
   ```
4. Run migrations:
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   node prisma/seed.js   # optional: test users
   ```

> **Important**: For Vercel serverless, use the **connection pooler** URL (port 6543) for `DATABASE_URL` and add `?pgbouncer=true&connection_limit=1` to the end.

---

## Step 3 — Clash Royale API

1. Go to [developer.clashroyale.com](https://developer.clashroyale.com)
2. Create account → **Create New Key**
3. **Allowed IP Addresses**: Add your Vercel deployment IPs
   - Vercel IPs list: [vercel.com/docs/concepts/edge-network/regions](https://vercel.com/docs/concepts/edge-network/regions)
   - Or use a fixed-IP proxy (Railway, Render) as middleware
4. Copy token → set `CLASH_ROYALE_API_TOKEN` in `.env.local`

> **Note**: The CR API requires whitelisted IPs. Vercel's IPs change. For a production app, put a small proxy service with a static IP in front of CR API calls.

---

## Step 4 — Stripe Setup

### Create Products

1. [Stripe Dashboard](https://dashboard.stripe.com) → **Products** → Add Product

**Climb Tier:**
- Name: `ClutchIQ Climb`
- Price: `$5.00` / month / recurring
- Copy the **Price ID** → set `STRIPE_PRICE_CLIMB=price_...`

**Pro Tier:**
- Name: `ClutchIQ Pro`
- Price: `$10.00` / month / recurring
- Copy the **Price ID** → set `STRIPE_PRICE_PRO=price_...`

### API Keys
- **Developers → API Keys** → copy Secret + Publishable keys

### Webhook (Production)
1. **Developers → Webhooks** → Add Endpoint
2. URL: `https://clutchiq.gg/api/stripe/webhook`
3. Events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
4. Copy **Signing Secret** → set `STRIPE_WEBHOOK_SECRET=whsec_...`

### Customer Portal
- **Settings → Billing → Customer Portal** → Enable it
- Set your return URL to `https://clutchiq.gg`

### Local Webhook Testing
```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
# Copy the whsec_ it prints → set as STRIPE_WEBHOOK_SECRET in .env.local
```

---

## Step 5 — Anthropic API Key

1. [console.anthropic.com](https://console.anthropic.com) → Settings → API Keys
2. Create key → set `ANTHROPIC_API_KEY=sk-ant-...`

---

## Step 6 — Fill .env.local

```bash
cp .env.example .env.local
# Fill in every value
```

All required variables:
```
NEXT_PUBLIC_APP_URL
DATABASE_URL
PASSWORD_PEPPER
CLASH_ROYALE_API_TOKEN
STRIPE_SECRET_KEY
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_CLIMB
STRIPE_PRICE_PRO
ANTHROPIC_API_KEY
```

---

## Step 7 — Deploy to Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

Or connect your GitHub repo on [vercel.com](https://vercel.com):
1. New Project → Import Git Repository
2. Framework: **Next.js** (auto-detected)
3. **Environment Variables** → add all vars from `.env.local`
4. Deploy

> After first deploy, update `NEXT_PUBLIC_APP_URL` to your production URL and redeploy.

---

## Step 8 — Run DB Migration on Production

```bash
# One-time after deploy:
npx prisma migrate deploy
```

Or add to your Vercel build command:
```
prisma migrate deploy && next build
```

---

## Step 9 — Verify Everything Works

Checklist:
- [ ] Homepage loads
- [ ] Player tag search returns data (CR API working)
- [ ] Register / Login works
- [ ] Stripe Checkout opens for Climb + Pro
- [ ] After payment, tier updates immediately (webhook working)
- [ ] Cancellation downgrades to free
- [ ] ELITES1 promo grants Pro
- [ ] GRANDOPEN shows 10% off
- [ ] Tag lock: non-Pro can't change tag within 30 days
- [ ] Ghost Coach appears for Climb+ users
- [ ] Free users see paywall on advanced features

---

## Promo Codes

| Code       | Effect                    | Expires  |
|------------|---------------------------|----------|
| `ELITES1`  | Full Pro tier — FREE      | Never    |
| `GRANDOPEN`| 10% off any paid plan     | Never    |

To add new codes: edit `PROMO_CODES` in both:
- `pages/api/stripe/promo-validate.js` (server — authoritative)
- `components/ClutchIQApp.jsx` (client — UX only)

---

## Local Development

```bash
# 1. Start local Postgres (or use Supabase)
# 2. Copy and fill env
cp .env.example .env.local

# 3. Run migrations
npx prisma migrate dev --name init
npx prisma generate

# 4. Seed test users
node prisma/seed.js

# 5. Start Stripe webhook listener (separate terminal)
stripe listen --forward-to localhost:3000/api/stripe/webhook

# 6. Start dev server
npm run dev
```

App runs at [http://localhost:3000](http://localhost:3000)

Test accounts (after seed):
- `free@test.com` / `password123` → Free
- `climb@test.com` / `password123` → Climb  
- `pro@test.com` / `password123` → Pro

---

## Architecture Notes

```
clutchiq/
├── pages/
│   ├── index.js                    # Main SPA entry point
│   ├── _app.js                     # Session hydration
│   └── api/
│       ├── auth/                   # register, login, logout, me
│       ├── player/                 # [tag].js, tag-change.js
│       ├── stripe/                 # checkout, webhook, portal, promo-validate
│       └── insights/               # ghost-coach, deck-builder
├── components/
│   └── ClutchIQApp.jsx             # Full React SPA (all pages)
├── lib/
│   ├── prisma.js                   # DB client singleton
│   ├── auth.js                     # Session + bcrypt + route guards
│   ├── stripe.js                   # Stripe helpers
│   ├── clashRoyale.js              # CR API client + analysis engine
│   ├── validate.js                 # Zod schemas
│   └── rateLimit.js                # Sliding window limiter
├── prisma/
│   ├── schema.prisma               # DB schema
│   └── seed.js                     # Dev seed data
├── styles/globals.css
├── .env.example
├── next.config.js
└── package.json
```

---

## Security Checklist

- [x] All paid routes protected with `withAuth(handler, "climb")` / `"pro"`
- [x] Stripe webhook signature verified on every request
- [x] Webhook idempotency via `WebhookEvent` table
- [x] Passwords hashed with bcrypt (12 rounds)
- [x] Session tokens are random 32-byte hex strings
- [x] Rate limiting on auth + API endpoints
- [x] Input validation via Zod on all API routes
- [x] User enumeration prevented on login
- [x] Tag change lock enforced server-side (not just frontend)
- [x] Subscription access checked server-side on every request
- [x] `.env.local` in `.gitignore`
