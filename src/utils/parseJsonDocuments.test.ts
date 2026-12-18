import { describe, expect, it } from 'vitest';
import { parseJsonDocument, parseJsonDocuments } from './parseJsonDocuments';

describe('parseJsonDocuments (import editor, TYPESENSE-DASHBOARD-3W)', () => {
  it('accepts an array of objects', () => {
    expect(parseJsonDocuments('[{"id":"1"},{"id":"2"}]')).toEqual({
      ok: true,
      value: [{ id: '1' }, { id: '2' }],
    });
  });

  it('wraps a single object instead of crashing at .map', () => {
    expect(parseJsonDocuments('{"id":"1"}')).toEqual({
      ok: true,
      value: [{ id: '1' }],
    });
  });

  it('rejects invalid JSON without throwing', () => {
    expect(parseJsonDocuments('{"id": 1,\n}')).toEqual({
      ok: false,
      error: 'Invalid JSON',
    });
  });

  it.each(['"text"', '42', 'null', '[1, 2]', '[[{"id":"1"}]]'])(
    'rejects non-document input %s',
    (text) => {
      expect(parseJsonDocuments(text).ok).toBe(false);
    },
  );
});

describe('parseJsonDocument (edit dialog, TYPESENSE-DASHBOARD-3Z)', () => {
  it('accepts an object', () => {
    expect(parseJsonDocument('{"title":"x"}')).toEqual({
      ok: true,
      value: { title: 'x' },
    });
  });

  it('rejects the trailing-comma JSON from the Sentry event without throwing', () => {
    expect(parseJsonDocument('{\n  "title": "x",\n}')).toEqual({
      ok: false,
      error: 'Invalid JSON',
    });
  });

  it.each(['[]', '"x"', 'null'])('rejects non-object %s', (text) => {
    expect(parseJsonDocument(text)).toEqual({
      ok: false,
      error: 'Document must be a JSON object',
    });
  });
});
