import askRoutes from './routes/ask.js';
import express from 'express';
import cors from 'cors';
import { requireAdmin, requireAuth } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import matchRoutes from './routes/matches.js';
import predictionRoutes from './routes/predictions.js';
import fanZoneRoutes from './routes/fanzone.js';
import pushRoutes from './routes/push.js';

const app = express();
app.set('trust proxy', 1); // Render sits in front of us, so read the visitor's real address

app.disable('x-powered-by'); // do not advertise which framework we use
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/matches', predictionRoutes);
app.use('/api/matches', fanZoneRoutes);
app.use('/api/matches', askRoutes);

app.get('/api/me', requireAuth, (req, res) => {
  const { id, email, name, role } = req.user;
  res.json({ user: { id, email, name, role } });
});

app.get('/api/admin/ping', requireAuth, requireAdmin, (req, res) => {
  res.json({ message: 'Hello, admin' });
});

app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status === 500) console.error(error);
  const message = status === 500 ? 'Something went wrong' : 'Invalid request';
  res.status(status).json({ error: { code: 'ERROR', message } });
});

export default app;