import { AsyncLocalStorage } from 'node:async_hooks';
import type { OpportunityRepository } from './repository.ts';

// Shared across metadata, route checks and RSC rendering, including work outside
// React.cache's render scope. Requests never share a snapshot with one another.
const requests = new AsyncLocalStorage<{ snapshot?: Promise<OpportunityRepository> }>();
export const withOpportunityRequest = <T>(callback: () => T): T => requests.run({}, callback);
export function requestOpportunitySnapshot(load: () => Promise<OpportunityRepository>) {
  const request = requests.getStore();
  return request ? (request.snapshot ??= load()) : load();
}
