import { useApiQuery } from '../../shared/api/useApiQuery.js';

export function useCatalog(enabled = true) {
  return useApiQuery(enabled ? '/api/catalog' : null);
}
