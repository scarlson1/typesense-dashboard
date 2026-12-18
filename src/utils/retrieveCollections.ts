import type { Client } from 'typesense';
import type { CollectionSchema } from 'typesense/lib/Typesense/Collection';
import type { CurationSetsListEntrySchema } from 'typesense/lib/Typesense/CurationSets';
import type { SynonymSetSchema } from 'typesense/lib/Typesense/SynonymSets';

/**
 * Thrown when a node answers a list endpoint (`GET /collections`,
 * `GET /synonym_sets`, ...) with something that is not a list.
 *
 * typesense-js only `JSON.parse`s a response whose content-type starts with
 * `application/json`. A node (or a proxy/web server in front of one) that
 * answers 200 with `text/html` therefore resolves `retrieve()` with the raw
 * body *as a string*, which every caller then treats as an array. A string has
 * a truthy `.length`, so `if (!collections.length)` guards pass it through and
 * the failure surfaces far from its cause as `collections?.map is not a
 * function`.
 */
export class UnexpectedResponseError extends Error {
  /** A human-readable description of what came back instead of a list. */
  readonly received: string;

  constructor(received: string, resource = 'collection list') {
    super(
      `The server returned an unexpected response for the ${resource} (received ${received} instead of a list). ` +
        'Check that the host, port and protocol point at a Typesense node rather than at a proxy or web server.',
    );
    this.name = 'UnexpectedResponseError';
    this.received = received;
  }
}

/** Describe a bad payload without echoing its contents into the message. */
const describeShape = (value: unknown): string => {
  if (value === null) return 'null';
  if (typeof value === 'string') return `a ${value.length}-character string`;
  if (typeof value === 'object') return 'an object with no list';
  return `a ${typeof value}`;
};

/**
 * Retrieve the collection list, guaranteeing an array.
 *
 * Use this instead of calling `client.collections().retrieve()` directly: it
 * normalizes the one wrapped shape some deployments return and otherwise fails
 * loudly with an actionable message, rather than letting a malformed body reach
 * render code as a fake array or be silently rendered as "no collections".
 */
export const retrieveCollections = async (
  client: Client,
): Promise<CollectionSchema[]> => {
  const res: unknown = await client.collections().retrieve();

  if (Array.isArray(res)) return res as CollectionSchema[];

  // Some versions/proxies wrap the list, mirroring `{ aliases: [...] }` and
  // `{ rules: [...] }` elsewhere in this API.
  if (
    res !== null &&
    typeof res === 'object' &&
    Array.isArray((res as { collections?: unknown }).collections)
  ) {
    return (res as { collections: CollectionSchema[] }).collections;
  }

  throw new UnexpectedResponseError(describeShape(res));
};

/**
 * Guard a list endpoint's result: the same non-JSON 200 response that breaks
 * the collection list turns `retrieve()` into a string here too, which then
 * crashes render code at `.map`/`.flatMap` (TYPESENSE-DASHBOARD-40).
 */
const expectList = <T>(res: unknown, resource: string): T[] => {
  if (Array.isArray(res)) return res as T[];
  throw new UnexpectedResponseError(describeShape(res), resource);
};

/** Retrieve v30 synonym sets, guaranteeing an array. */
export const retrieveSynonymSets = async (
  client: Client,
): Promise<SynonymSetSchema[]> =>
  expectList<SynonymSetSchema>(
    await client.synonymSets().retrieve(),
    'synonym set list',
  );

/** Retrieve v30 curation sets, guaranteeing an array. */
export const retrieveCurationSets = async (
  client: Client,
): Promise<CurationSetsListEntrySchema[]> =>
  expectList<CurationSetsListEntrySchema>(
    await client.curationSets().retrieve(),
    'curation set list',
  );
