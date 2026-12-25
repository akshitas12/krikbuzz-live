import { ensureMatch, playNextBall } from './store.js';

const INTERVAL_MS = 2500;

export async function startSimulator(matchId = 'demo') {
  let ready = false;

  async function tick() {
    const started = Date.now();
    let wait = INTERVAL_MS;

    try {
      if (!ready) {
        await ensureMatch(matchId);
        ready = true;
      }
      const ball = await playNextBall(matchId);
      if (ball) wait = Math.max(0, INTERVAL_MS - (Date.now() - started));
      else wait = 500; // another writer played recently
    } catch (error) {
      console.error('Simulator error:', error.message);
    }

    setTimeout(tick, wait);
  }

  await tick();
  console.log(`Simulator running for match "${matchId}"`);
}