// Deletes chat messages containing a phrase. Usage: node --env-file=.env scripts/remove-messages.js worthless
import { prisma } from '../src/lib/prisma.js';

const phrase = process.argv[2];
if (!phrase || phrase.length < 4) {
  console.error('Give a phrase of at least 4 characters.');
  process.exit(1);
}
const { count } = await prisma.chatMessage.deleteMany({
  where: { text: { contains: phrase, mode: 'insensitive' } },
});
console.log(`Removed ${count} message(s).`);
await prisma.$disconnect();