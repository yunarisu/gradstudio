import { closePool } from '../db/pool.js';
import { dispatchDueReminders } from '../services/reminders.service.js';

/**
 * Dispatch due reminder emails via SMTP using APP_NOW when configured (R9).
 */
async function main() {
  const result = await dispatchDueReminders();
  console.log(
    `Processed ${result.processed} due reminders (sent: ${result.sent}, failed: ${result.failed}).`,
  );
}

try {
  await main();
} finally {
  await closePool();
}
