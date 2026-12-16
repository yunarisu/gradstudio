/**
 * Atomically allocate the next sequential integer from id_counters.
 */
export async function nextCounterValue(dbClient, name) {
  const { rows } = await dbClient.query(
    `INSERT INTO id_counters (name, next_val)
     VALUES ($1, 2)
     ON CONFLICT (name) DO UPDATE SET next_val = id_counters.next_val + 1
     RETURNING next_val - 1 AS val`,
    [name],
  );
  return Number(rows[0].val);
}

/**
 * Allocate the next formatted ID (e.g. GS-1024) for a named counter.
 */
export async function nextId(dbClient, name, prefix) {
  const val = await nextCounterValue(dbClient, name);
  return `${prefix}${val}`;
}
