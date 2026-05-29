// src/index.ts
import 'dotenv/config';
import express from 'express';
import helmet  from 'helmet';
import cors    from 'cors';
import chargeRouter      from './routes/charge';
import transactionRouter from './routes/transaction';
import refundRouter      from './routes/refund';
import webhookRouter     from './routes/webhook';
import { apiKeyAuth }    from './middleware/apiKey';
import { rateLimiter }   from './middleware/rateLimiter';

const app = express();

app.use(helmet());
app.use(cors());

// Raw body needed for webhook HMAC verification
app.use('/webhook', express.raw({ type: 'application/json' }), (req: any, _res, next) => {
  req.rawBody = req.body.toString();
  next();
});

app.use(express.json());
app.use(rateLimiter);
app.use(apiKeyAuth);

app.use('/charge',      chargeRouter);
app.use('/transaction', transactionRouter);
app.use('/refund',      refundRouter);
app.use('/webhook',     webhookRouter);

app.get('/health', (_, res) => res.json({ status: 'ok', ts: new Date() }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`PayAPI running on :${PORT}`));
