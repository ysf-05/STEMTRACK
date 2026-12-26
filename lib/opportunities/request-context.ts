import { AsyncLocalStorage } from 'node:async_hooks';
import type { OpportunityRepository } from './repository.ts';

// Shared across metadata, route checks and RSC rendering, including work outside
// React.cache's render scope. Requests never share a snapshot with one another.
type Loader = () => Promise<OpportunityRepository>;
const requests = new AsyncLocalStorage<{
  preview?: Loader;
  snapshot?: Promise<OpportunityRepository>;
}>();
export const withOpportunityRequest = <T>(
  callback: () => T,
  preview?: Loader,
): T => requests.run({ preview }, callback);
export function requestOpportunitySnapshot(
  load: () => Promise<OpportunityRepository>,
) {
  const request = requests.getStore();
  return request ? (request.snapshot ??= (request.preview ?? load)()) : load();
}

export const usingPreviewSnapshot = () => Boolean(requests.getStore()?.preview);
