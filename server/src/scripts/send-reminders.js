import { closePool } from '../db/pool.js';

/**
 * Placeholder reminder dispatcher script; SMTP dispatch logic is implemented in Milestone 2.
 */
async function main() {
  throw new Error('Reminder dispatcher not implemented yet.');
}

try {
  await main();
} finally {
  await closePool();
}
