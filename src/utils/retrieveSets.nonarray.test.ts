/**
 * Regression test for TYPESENSE-DASHBOARD-40 (`data?.flatMap is not a
 * function` in SynonymsGridV30): the same 200 non-JSON body that broke the
 * collection list makes `synonymSets().retrieve()` / `curationSets().retrieve()`
 * resolve with a string. The guards must reject it before render code sees it.
 */
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  getTypesenseClient,
  retrieveCurationSets,
  retrieveSynonymSets,
  UnexpectedResponseError,
} from '@/utils';
import { server } from '@/test/server';
import { resetTestState, testCreds, TS_BASE } from '@/test/utils';

const serveHtml = (path: string) =>
  server.use(
    http.get(`${TS_BASE}${path}`, () =>
      HttpResponse.html('<!doctype html><html><body></body></html>'),
    ),
  );

describe('set lists with a 200 non-JSON body', () => {
  it('rejects synonym sets with an actionable error', async () => {
    resetTestState();
    serveHtml('/synonym_sets');

    await expect(
      retrieveSynonymSets(getTypesenseClient(testCreds)),
    ).rejects.toThrow(/unexpected response for the synonym set list/i);
  });

  it('rejects curation sets with an actionable error', async () => {
    resetTestState();
    serveHtml('/curation_sets');

    await expect(
      retrieveCurationSets(getTypesenseClient(testCreds)),
    ).rejects.toBeInstanceOf(UnexpectedResponseError);
  });

  it('passes a real synonym set array through', async () => {
    resetTestState();
    server.use(
      http.get(`${TS_BASE}/synonym_sets`, () =>
        HttpResponse.json([{ name: 'default', items: [] }]),
      ),
    );

    const sets = await retrieveSynonymSets(getTypesenseClient(testCreds));
    expect(sets.map((s) => s.name)).toEqual(['default']);
  });
});
