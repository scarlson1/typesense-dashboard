import { QueryCache, QueryClient } from '@tanstack/react-query';
import { UnexpectedResponseError } from './retrieveCollections';

// React Query's own default. Spelled out because the retry predicate below has
// to re-implement the count check it replaces.
const DEFAULT_RETRIES = 3;

const queryCache = new QueryCache();
export const queryClient = new QueryClient({
  queryCache,
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      // suspense: true,
      retry: (failureCount, error) => {
        // A malformed response body is deterministic: the same request will
        // return the same unusable payload, so retrying only delays the error
        // reaching the boundary. Transient failures keep the default budget.
        if (error instanceof UnexpectedResponseError) return false;
        return failureCount < DEFAULT_RETRIES;
      },
    },
    mutations: {
      // mutation options
    },
  },
});
