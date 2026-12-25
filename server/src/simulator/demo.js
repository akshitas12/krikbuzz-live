// Prints a simulated innings in the terminal. Nothing is saved.
import { applyDelivery, formatOvers, newInnings } from '../engine/scoring.js';
import { generateDelivery } from './outcome.js';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let innings = newInnings();

while (!innings.complete) {
  const result = applyDelivery(innings, generateDelivery(innings));
  innings = result.innings;
  const { over, ballInOver, batterRuns, extraType, extraRuns, wicketType } = result.ball;

  const what = wicketType ? `WICKET (${wicketType})`
    : extraType ? `${extraType} +${batterRuns + extraRuns}`
    : `${batterRuns} run(s)`;

  console.log(
    `${over}.${ballInOver}  ${what.padEnd(18)} Score ${innings.runs}/${innings.wickets} (${formatOvers(innings.legalBalls)})`,
  );
  await delay(300);
}

console.log('Innings complete');