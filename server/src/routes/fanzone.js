import { Router } from 'express';
import { moderate } from '../ai/moderation.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { chatLimit } from '../middleware/chatLimit.js';
import { publishEvent } from '../realtime/bus.js';
import { fanPulse, REACTIONS } from '../services/reactions.js';

const router = Router();

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

const shape = (row) => ({
  id: row.id,
  userId: row.userId,
  name: row.user.name,
  text: row.text,
  createdAt: row.createdAt,
});

async function findMatch(req, res, next) {
  req.match = await prisma.match.findUnique({ where: { id: req.params.id } });
  if (!req.match) return fail(res, 404, 'NOT_FOUND', 'Match not found');
  next();
}

router.get('/:id/chat', findMatch, async (req, res) => {
  const rows = await prisma.chatMessage.findMany({
    where: { matchId: req.match.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { user: { select: { name: true } } },
  });
  res.json({ messages: rows.reverse().map(shape) });
});

router.post('/:id/chat', requireAuth, findMatch, chatLimit, async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 300) return fail(res, 400, 'BAD_TEXT', 'Write 1 to 300 characters');

  // Nothing is saved or broadcast until moderation has passed
  const verdict = await moderate(text);
  const data = { matchId: req.match.id, userId: req.user.id, text };

  if (!verdict.allowed) {
    await prisma.moderationLog.create({ data: { ...data, source: verdict.source } });
    return fail(res, 422, 'ABUSIVE', 'Message rejected: please keep the chat respectful');
  }

  const row = await prisma.chatMessage.create({
    data: { ...data, reviewed: verdict.reviewed },
    include: { user: { select: { name: true } } },
  });
  const message = shape(row);
  publishEvent({ type: 'chat', matchId: req.match.id, message });
  res.status(201).json({ message });
});

router.get('/:id/reactions', findMatch, async (req, res) => {
  res.json(await fanPulse(req.match.id, req.match.lastSeq));
});

router.post('/:id/reactions', requireAuth, findMatch, async (req, res) => {
  const type = req.body?.type;
  if (!REACTIONS.includes(type)) return fail(res, 400, 'BAD_REACTION', 'Unknown reaction');

  try {
    await prisma.reaction.create({
      data: { matchId: req.match.id, userId: req.user.id, ballSeq: req.match.lastSeq, type },
    });
  } catch (error) {
    if (error.code === 'P2002') return fail(res, 409, 'ALREADY_REACTED', 'Already sent for this ball');
    throw error;
  }

  const pulse = await fanPulse(req.match.id, req.match.lastSeq);
  publishEvent({ type: 'reactions', matchId: req.match.id, pulse });
  res.status(201).json(pulse);
});

export default router;