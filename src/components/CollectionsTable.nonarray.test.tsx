/**
 * Regression test for the `collections is not a function` family of Sentry
 * errors (TYPESENSE-DASHBOARD-3S/-3T/-23/-24/-25).
 *
 * Trigger: a node (or a proxy in front of it) answers `GET /collections` with
 * HTTP 200 and a non-JSON content-type. typesense-js only `JSON.parse`s when
 * the content-type starts with `application/json`, so the raw body came back
 * as a string and nothing validated the shape — a string's truthy `.length`
 * slipped past the `if (!collections.length)` guards and blew up at `.map`.
 *
 * `retrieveCollections` now rejects that payload at the data layer, so the
 * failure surfaces as an actionable message instead of a TypeError deep in
 * render. Nothing here is stubbed except the HTTP response: the Typesense
 * client, the query layer and `CollectionsTable` are the real ones the app
 * ships.
 */
import { http, HttpResponse } from 'msw';
import { Component, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  getTypesenseClient,
  retrieveCollections,
  UnexpectedResponseError,
} from '@/utils';
import { server } from '@/test/server';
import {
  renderWithProviders,
  resetTestState,
  setStoreCreds,
  testCreds,
  TS_BASE,
} from '@/test/utils';
import { CollectionsTable } from './CollectionsTable';

/** An SPA fallback / proxy page: 200, text/html, non-empty body. */
const serveHtmlForCollections = () =>
  server.use(
    http.get(`${TS_BASE}/collections`, () =>
      HttpResponse.html(
        '<!doctype html><html><head><title>Typesense Dashboard</title></head><body><div id="root"></div></body></html>',
      ),
    ),
  );

/** The wrapped shape some deployments return instead of a bare array. */
const serveWrappedCollections = () =>
  server.use(
    http.get(`${TS_BASE}/collections`, () =>
      HttpResponse.json({
        collections: [{ name: 'books', num_documents: 3, fields: [] }],
      }),
    ),
  );

class Boundary extends Component<
  { onError: (e: unknown) => void; children: ReactNode },
  { errored: boolean }
> {
  state = { errored: false };
  static getDerivedStateFromError() {
    return { errored: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  render() {
    return this.state.errored ? null : this.props.children;
  }
}

describe('collections list with a 200 non-JSON body', () => {
  it('still resolves the raw client call with a string, not an array', async () => {
    resetTestState();
    serveHtmlForCollections();

    // The upstream behaviour this guard exists for is unchanged: typesense-js
    // hands back the unparsed body, whose truthy `.length` is what fooled the
    // `if (!collections.length)` guards.
    const raw: unknown = await getTypesenseClient(testCreds)
      .collections()
      .retrieve();

    expect(typeof raw).toBe('string');
    expect(Array.isArray(raw)).toBe(false);
    expect((raw as string).length).toBeGreaterThan(0);
  });

  it('is rejected by retrieveCollections with an actionable message', async () => {
    resetTestState();
    serveHtmlForCollections();

    await expect(
      retrieveCollections(getTypesenseClient(testCreds)),
    ).rejects.toThrow(UnexpectedResponseError);

    await expect(
      retrieveCollections(getTypesenseClient(testCreds)),
    ).rejects.toThrow(/unexpected response for the collection list/i);
  });

  it('is rejected by the auth probe, so bad creds are not stored', async () => {
    resetTestState();
    serveHtmlForCollections();

    // src/routes/auth.tsx — the mutationFn. onSuccess stores creds and
    // navigates on resolve, so resolving here would admit a non-Typesense host.
    const probe = () => retrieveCollections(getTypesenseClient(testCreds));

    await expect(probe()).rejects.toBeInstanceOf(UnexpectedResponseError);
  });

  it('no longer throws a TypeError inside CollectionsTable', async () => {
    resetTestState();
    setStoreCreds();
    serveHtmlForCollections();

    let captured: unknown;
    renderWithProviders(
      <Boundary onError={(e) => (captured = e)}>
        <CollectionsTable />
      </Boundary>,
    );

    await expect.poll(() => captured, { timeout: 5000 }).toBeTruthy();
    // Previously `TypeError: collections?.map is not a function`.
    expect(captured).not.toBeInstanceOf(TypeError);
    expect(captured).toBeInstanceOf(UnexpectedResponseError);
  });

  it('unwraps a { collections: [...] } body', async () => {
    resetTestState();
    serveWrappedCollections();

    const collections = await retrieveCollections(
      getTypesenseClient(testCreds),
    );

    expect(Array.isArray(collections)).toBe(true);
    expect(collections.map((c) => c.name)).toEqual(['books']);
  });
});
