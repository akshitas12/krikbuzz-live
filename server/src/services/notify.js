import webpush from 'web-push';
import { prisma } from '../lib/prisma.js';
import { TEAMS } from '../simulator/teams.js';

// The keys prove to the browser's push service that a message really came from us
export const pushKey = () =>
  (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY ? process.env.VAPID_PUBLIC_KEY : null);

export async function notifyWicket(ball) {
  if (!pushKey()) return;
  const subscriptions = await prisma.pushSubscription.findMany();
  if (!subscriptions.length) return;

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  );
  const message = JSON.stringify({
    title: `Wicket! ${ball.dismissedName} is out`,
    body: `${TEAMS[ball.inningsNo - 1].name} ${ball.totalRuns}/${ball.totalWickets} (simulated match)`,
  });

  await Promise.allSettled(subscriptions.map(async ({ id, endpoint, p256dh, auth }) => {
    try {
      await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, message, { TTL: 60, timeout: 5000 });
    } catch (error) {
      // 404 and 410 mean the browser has dropped this subscription
      if ([404, 410].includes(error.statusCode)) await prisma.pushSubscription.deleteMany({ where: { id } });
      else console.error('Wicket alert not delivered:', error.statusCode ?? error.message);
    }
  }));
}