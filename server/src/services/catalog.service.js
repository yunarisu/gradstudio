import { pool } from '../db/pool.js';

/**
 * Load public service catalogue including packages, extras, sample images, and reviews.
 */
export async function getCatalog() {
  const [servicesRes, packagesRes, extrasRes] = await Promise.all([
    pool.query(
      `SELECT id, name, summary, sample_images, reviews
       FROM catalog_services
       ORDER BY sort_order ASC, id ASC`,
    ),
    pool.query(
      `SELECT id, service_id, name, price, duration_minutes, photo_limit, included_extra_ids
       FROM catalog_packages
       ORDER BY sort_order ASC, id ASC`,
    ),
    pool.query(
      `SELECT id, service_id, name, price
       FROM catalog_extras
       ORDER BY sort_order ASC, id ASC`,
    ),
  ]);

  const packagesByService = new Map();
  for (const row of packagesRes.rows) {
    const list = packagesByService.get(row.service_id) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      price: row.price,
      durationMinutes: row.duration_minutes,
      photoLimit: row.photo_limit,
      includedExtraIds: Array.isArray(row.included_extra_ids) ? row.included_extra_ids : [],
    });
    packagesByService.set(row.service_id, list);
  }

  const extrasByService = new Map();
  for (const row of extrasRes.rows) {
    const list = extrasByService.get(row.service_id) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      price: row.price,
    });
    extrasByService.set(row.service_id, list);
  }

  return {
    services: servicesRes.rows.map((svc) => ({
      id: svc.id,
      name: svc.name,
      summary: svc.summary,
      packages: packagesByService.get(svc.id) ?? [],
      extras: extrasByService.get(svc.id) ?? [],
      sampleImages: Array.isArray(svc.sample_images) ? svc.sample_images : [],
      reviews: Array.isArray(svc.reviews) ? svc.reviews : [],
    })),
  };
}
