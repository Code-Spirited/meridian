import { describe, expect, it } from 'vitest';
import { parseCatalogParams } from './params';
import { toSearchString } from './catalog.api';

describe('Explore address parameters', () => {
  it('reads valid filters and ignores invalid ones', () => {
    const params = new URLSearchParams('level=expert&price=free&page=2&q=  dns ');
    expect(parseCatalogParams(params)).toEqual({ price: 'free', page: 2, q: 'dns' });
  });

  it('writes filters back to an address, skipping empty values', () => {
    expect(toSearchString({ level: 'beginner', q: undefined, page: 2 })).toBe(
      '?level=beginner&page=2',
    );
    expect(toSearchString({})).toBe('');
  });
});
