import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import apiRouter from './routes/api.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

app.use(helmet());
app.use(
  cors({
    origin: [
      FRONTEND_URL,
      'https://drpits.com',
      'https://www.drpits.com',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
);
app.use(morgan('dev'));
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    name: 'DRP IT Services Backend API',
    docs: '/api/health',
  });
});

app.use('/api', apiRouter);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`DRP IT Services backend running on http://localhost:${PORT}`);
  });
}

export default app;
