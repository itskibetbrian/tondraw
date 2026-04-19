# Tondraw

Tondraw is a Telegram Mini App slot machine built with Next.js, FastAPI, Django admin, Celery, PostgreSQL, and Redis. The implementation lives in `frontend/` and `backend/`.

## Premium features

- Sound effects with mute persistence, Howler integration, and jackpot celebration audio
- Telegram haptics, theme sync, tab feedback, and inline win sharing
- Daily login streak rewards with milestone bonuses
- Referral links, referral rewards, and referral analytics
- VIP tiers with spin-based progress and coin multipliers
- Weekly leaderboard with Celery-powered winner rewards
- Prometheus metrics, Sentry hooks, and rate-limited API endpoints
- Django admin dashboard for live game and revenue stats

## Local development

1. Clone the repository.
2. Copy `.env.example` to `.env`.
3. Start the local stack:

```bash
docker-compose up --build
```

The services will be available at:

- Frontend: run separately from `frontend/` with `npm install && npm run dev`
- FastAPI: `http://localhost:8000`
- Django admin: `http://localhost:8001/admin`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

## Running Alembic migrations

From the `backend/` directory:

```bash
alembic upgrade 0001_initial
alembic upgrade 0002_streak
alembic upgrade 0003_referrals
alembic upgrade 0004_vip
alembic upgrade 0005_leaderboard
```

To create a new migration later:

```bash
alembic revision --autogenerate -m "describe change"
```

## Creating a Django superuser

With the database running, create an admin account from `backend/`:

```bash
python django_admin/manage.py createsuperuser
```

## Setting the Telegram webhook URL

Set your Telegram bot webhook to the FastAPI webhook endpoint and include the secret token from `WEBHOOK_SECRET`:

```bash
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
  -d "url=https://your-domain.com/api/webhook" \
  -d "secret_token=<YOUR_WEBHOOK_SECRET>"
```

Also set `MINI_APP_URL` so `/start` replies include a working Mini App button URL.

## Environment variables

- `DATABASE_URL`, `SYNC_DATABASE_URL`, `REDIS_URL`, `ENV`
- `TELEGRAM_BOT_TOKEN`, `WEBHOOK_SECRET`, `MINI_APP_URL`
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_TELEGRAM_BOT_NAME`, `NEXT_PUBLIC_TONCONNECT_MANIFEST_URL`
- `NEXT_PUBLIC_APP_URL`, `TON_CENTER_API_KEY`
- `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`

## Railway deployment

1. Link the GitHub repo to a Railway project.
2. Create four Railway services named `fastapi`, `django`, `celery`, and `frontend`.
3. Set the shared environment variables from `.env.example` in Railway.
4. Point each service at this repository and the matching subdirectory.
5. Use the commands from `railway.toml` for each service.
6. For the FastAPI service, run `cd backend && alembic upgrade head` as the pre-deploy command.
7. Deploy the services.

Note: Railway’s current config-as-code docs describe service-level config files, so the root `railway.toml` in this repo is a single-source manifest for the four services rather than a guaranteed auto-applied multi-service format.

## Testing spins locally without Telegram

When `ENV=development`, the FastAPI auth layer accepts `X-Dev-Telegram-Id`. You can test routes without Telegram like this:

```bash
curl -X POST "http://localhost:8000/api/user/upsert" \
  -H "X-Dev-Telegram-Id: 12345"
```

Spin locally with:

```bash
curl -X POST "http://localhost:8000/api/spin" \
  -H "Content-Type: application/json" \
  -H "X-Dev-Telegram-Id: 12345" \
  -d "{\"use_free_spin\": true}"
```

## Premium flow notes

- Place custom audio clips in `frontend/public/sounds/` using the filenames listed in `frontend/public/sounds/README.md`.
- The weekly leaderboard rewards are granted by the Celery beat task every Monday at `00:00 UTC`.
- The Django dashboard is available at `/admin/dashboard/`.
