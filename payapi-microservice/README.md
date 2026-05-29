# PayAPI — Payments Microservice

Scalable payment processing microservice integrating Paystack, Flutterwave, and Stripe. Handles charges, webhooks, retries, and reconciliation. Deployed on Docker + AWS ECS with **99.9% uptime SLA**.

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 20, TypeScript |
| Framework | Express |
| Database | PostgreSQL, Redis |
| Queue | BullMQ (retries, reconciliation) |
| Container | Docker, AWS ECS Fargate |
| Monitoring | AWS CloudWatch, Datadog |

## Project Structure

```
payapi-microservice/
├── src/
│   ├── providers/
│   │   ├── types.ts          # PaymentProvider interface
│   │   └── paystack.ts       # Paystack implementation
│   ├── routes/
│   │   ├── charge.ts         # POST /charge — idempotent, Zod validated
│   │   └── webhook.ts        # POST /webhook/:provider — HMAC verified
│   └── services/
│       └── auditLog.ts       # Append-only audit trail
├── db/migrations/
│   └── 001_initial_schema.sql
├── Dockerfile
└── .env.example
```

## API

```
POST  /charge             — initiate payment (supports Paystack, Flutterwave, Stripe)
GET   /transaction/:ref   — fetch transaction status
POST  /refund             — initiate refund
GET   /balance            — live balances from all providers
POST  /webhook/:provider  — inbound webhook (HMAC verified)
```

## Quick Start

```bash
git clone https://github.com/michelllepiper/payapi-microservice.git
cd payapi-microservice
cp .env.example .env
docker-compose up -d    # starts Postgres + Redis
npm install && npm run db:migrate
npm run dev             # API on :3000
```

## Idempotency

All `POST /charge` requests should include an `Idempotency-Key` header. Results are cached for 24h; duplicate keys return the cached response.

## Docker Deploy

```bash
docker build -t payapi .
docker tag payapi:latest <ECR_URI>:latest && docker push <ECR_URI>:latest
aws ecs update-service --cluster payapi-cluster --service payapi --force-new-deployment
```

---
Built by [Michelle Piper](https://github.com/michelllepiper)
