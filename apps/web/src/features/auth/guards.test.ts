import { describe, expect, it } from 'vitest';
import { safeNext } from './guards';

describe('safeNext (open-redirect protection)', () => {
  it('keeps addresses on our own site', () => {
    expect(safeNext('/settings/account')).toBe('/settings/account');
  });

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', ''])(
    'rejects %s',
    (next) => {
      expect(safeNext(next)).toBe('/home');
    },
  );
});
