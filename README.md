# PayAPI — Payments Microservice

A scalable payment processing microservice integrating **Paystack**, **Flutterwave**, and **Stripe**. Handles charge initiation, webhook verification, retry logic, and reconciliation. Deployed on Docker + AWS ECS with a **99.9% uptime SLA**.

## Features

- **Multi-provider support** — Paystack (Nigeria/Ghana), Flutterwave (Africa), Stripe (global)
- **Idempotent charges** — duplicate request detection via idempotency keys
- **Webhook handling** — signature verification + dead-letter queue for failed deliveries
- **Automatic retries** — exponential backoff for transient failures (3 retries)
- **Reconciliation** — daily job to reconcile transactions against provider dashboards
- **Audit log** — immutable append-only log of every payment state transition
- **Rate limiting** — per-API-key rate limits via Redis token bucket

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 20, TypeScript |
| Framework | Express |
| Database | PostgreSQL (transactions), Redis (idempotency, rate limiting) |
| Queue | BullMQ (webhook retries, reconciliation jobs) |
| Containerisation | Docker, Docker Compose |
| Deployment | AWS ECS Fargate, RDS, ElastiCache |
| Monitoring | AWS CloudWatch, Datadog APM |

## API Reference

### POST `/charge`

Initiate a payment.

```json
// Request
{
  "amount": 5000,
  "currency": "NGN",
  "provider": "paystack",
  "email": "customer@example.com",
  "metadata": { "orderId": "ORD-1234" }
}

// Response 200
{
  "status": "success",
  "reference": "PAY-xK92mNqL",
  "authorizationUrl": "https://checkout.paystack.com/...",
  "amount": 5000,
  "currency": "NGN"
}
```

### GET `/transaction/:reference`

Fetch a transaction by reference.

### POST `/refund`

```json
{ "reference": "PAY-xK92mNqL", "amount": 5000 }
```

### GET `/balance`

Returns live wallet balances from all configured providers.

### POST `/webhook/:provider`

Inbound webhook endpoint. Verifies HMAC signature before processing.

## Project Structure

```
payapi-microservice/
├── src/
│   ├── providers/
│   │   ├── paystack.ts       # Paystack API wrapper
│   │   ├── flutterwave.ts    # Flutterwave API wrapper
│   │   └── stripe.ts         # Stripe API wrapper
│   ├── routes/
│   │   ├── charge.ts
│   │   ├── transaction.ts
│   │   ├── refund.ts
│   │   └── webhook.ts
│   ├── services/
│   │   ├── idempotency.ts    # Redis-based idempotency check
│   │   ├── reconciliation.ts # Daily reconciliation job
│   │   └── auditLog.ts       # Append-only audit trail
│   ├── middleware/
│   │   ├── auth.ts           # API key validation
│   │   └── rateLimiter.ts    # Token bucket (Redis)
│   └── jobs/
│       ├── webhookRetry.ts   # BullMQ retry queue
│       └── dailyRecon.ts     # Scheduled reconciliation
├── db/
│   └── migrations/
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

## Getting Started

```bash
git clone https://github.com/michelllepiper/payapi-microservice.git
cd payapi-microservice
cp .env.example .env
docker-compose up -d        # starts Postgres + Redis
npm install
npm run db:migrate
npm run dev
```

### Environment Variables

```env
DATABASE_URL=postgresql://payapi:secret@localhost:5432/payapi
REDIS_URL=redis://localhost:6379

# Paystack
PAYSTACK_SECRET_KEY=sk_live_...
PAYSTACK_WEBHOOK_SECRET=...

# Flutterwave
FLW_SECRET_KEY=FLWSECK_...
FLW_WEBHOOK_HASH=...

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Service
API_KEYS=key1,key2,key3
PORT=3000
```

## Idempotency

Every `POST /charge` request should include an `Idempotency-Key` header. The service stores results for 24h and returns the cached response for duplicate keys:

```bash
curl -X POST https://api.yourapp.com/charge \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Idempotency-Key: order-1234-attempt-1" \
  -H "Content-Type: application/json" \
  -d '{"amount": 5000, "currency": "NGN", "provider": "paystack", "email": "user@email.com"}'
```

## Deployment

```bash
# Build and push Docker image to ECR
docker build -t payapi .
docker tag payapi:latest <ECR_URI>:latest
docker push <ECR_URI>:latest

# Update ECS service
aws ecs update-service --cluster payapi-cluster --service payapi --force-new-deployment
```

---

Built by [Michelle Piper](https://github.com/michelllepiper) · Handles thousands of daily transactions
