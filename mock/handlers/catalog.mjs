import { readFileSync } from 'node:fs';

const SEED_CATALOG = JSON.parse(
  readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'),
);

function getServices(store) {
  if (Array.isArray(store?.catalog?.services)) return store.catalog.services;
  if (Array.isArray(store?.catalog)) return store.catalog;
  if (Array.isArray(store?.services)) return store.services;
  return SEED_CATALOG.services;
}

export const routes = [
  {
    method: 'GET',
    path: '/api/catalog',
    roles: [],
    handle: ({ store } = {}) => ({
      status: 200,
      body: { services: structuredClone(getServices(store)) },
    }),
  },
];
