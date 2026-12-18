import { describe, expect, it } from 'vitest';
import { stripLegacyHashPrefix } from './legacyHashPrefix';

const PAGES = '/typesense-dashboard/';

describe('stripLegacyHashPrefix', () => {
  it.each([
    ['#/typesense-dashboard/collections', '#/collections'],
    ['#/typesense-dashboard/', '#/'],
    ['#/typesense-dashboard', '#/'],
    [
      '#/typesense-dashboard/auth?node=x&port=443',
      '#/auth?node=x&port=443',
    ],
    ['#/typesense-dashboard?redirect=%2F', '#/?redirect=%2F'],
    [
      '#/typesense-dashboard/collections/books/synonyms',
      '#/collections/books/synonyms',
    ],
  ])('maps %s to %s', (hash, expected) => {
    expect(stripLegacyHashPrefix(hash, PAGES)).toBe(expected);
  });

  it.each(['#/collections', '#/', '', '#/typesense-dashboard-x/collections'])(
    'leaves %s alone',
    (hash) => {
      expect(stripLegacyHashPrefix(hash, PAGES)).toBeNull();
    },
  );

  it('does nothing on root-domain hosts', () => {
    expect(stripLegacyHashPrefix('#/collections', '/')).toBeNull();
  });

  it("does nothing for Electron's relative base", () => {
    expect(stripLegacyHashPrefix('#/collections', './')).toBeNull();
  });
});
