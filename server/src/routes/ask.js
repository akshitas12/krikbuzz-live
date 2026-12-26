import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { answerQuestion } from '../ai/ask.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const askLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  message: { error: { code: 'TOO_FAST', message: 'Ten questions a minute is the limit' } },
});

function notFound(res) {
  return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Match not found' } });
}

router.post('/:id/ask', requireAuth, askLimit, async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question || question.length > 200) {
    return res.status(400).json({ error: { code: 'BAD_QUESTION', message: 'Ask in 1 to 200 characters' } });
  }
  const match = await prisma.match.findUnique({ where: { id: req.params.id } });
  if (!match) return notFound(res);

  res.json({ answer: await answerQuestion(match.id, question) });
});

// The two most recent innings summaries
router.get('/:id/summary', async (req, res) => {
  const rows = await prisma.inningsSummary.findMany({
    where: { matchId: req.params.id },
    orderBy: { createdAt: 'desc' },
    take: 2,
  });
  res.json({ summaries: rows.map((row) => ({ id: row.id, ...row.data })) });
});

export default router;