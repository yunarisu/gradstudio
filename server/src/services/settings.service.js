import { pool } from '../db/pool.js';
import {
  assertBodyObject,
  checkUnknownFields,
  validateIntInRange,
  validateTimeHHMM,
} from '../middleware/validate.js';
import { validationError } from '../utils/errors.js';

const DEFAULT_SETTINGS = {
  openingTime: '08:00',
  closingTime: '18:00',
  reminderLeadHours: 24,
};

function formatSettings(row) {
  if (!row) {
    return { ...DEFAULT_SETTINGS };
  }
  return {
    openingTime: row.opening_time,
    closingTime: row.closing_time,
    reminderLeadHours: row.reminder_lead_hours,
  };
}

/**
 * Read studio operating hours and reminder lead time settings.
 */
export async function getStudioSettings() {
  const res = await pool.query(
    `SELECT opening_time, closing_time, reminder_lead_hours
     FROM studio_settings
     WHERE id = 1`,
  );
  return {
    settings: formatSettings(res.rows[0]),
  };
}

/**
 * Validate and persist studio operating hours and reminder lead time settings.
 */
export async function updateStudioSettings(body) {
  assertBodyObject(body);
  checkUnknownFields(body, ['openingTime', 'closingTime', 'reminderLeadHours']);

  const openingCheck = validateTimeHHMM(body.openingTime, 'Opening time');
  const closingCheck = validateTimeHHMM(body.closingTime, 'Closing time');
  const leadCheck = validateIntInRange(body.reminderLeadHours, 1, 168, 'Reminder lead hours');

  const fields = {};
  if (openingCheck.error) {
    fields.openingTime = openingCheck.error;
  }
  if (closingCheck.error) {
    fields.closingTime = closingCheck.error;
  }
  if (leadCheck.error) {
    fields.reminderLeadHours = leadCheck.error;
  }
  if (!openingCheck.error && !closingCheck.error && openingCheck.value >= closingCheck.value) {
    fields.closingTime = 'Closing time must be later than opening time.';
  }
  if (Object.keys(fields).length > 0) {
    throw validationError(fields);
  }

  const res = await pool.query(
    `INSERT INTO studio_settings (id, opening_time, closing_time, reminder_lead_hours)
     VALUES (1, $1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET
       opening_time = EXCLUDED.opening_time,
       closing_time = EXCLUDED.closing_time,
       reminder_lead_hours = EXCLUDED.reminder_lead_hours
     RETURNING opening_time, closing_time, reminder_lead_hours`,
    [openingCheck.value, closingCheck.value, leadCheck.value],
  );

  return {
    settings: formatSettings(res.rows[0]),
  };
}
