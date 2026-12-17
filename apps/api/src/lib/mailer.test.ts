import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseAddress, sendWithBrevo } from './mailer.js';

afterEach(() => vi.unstubAllGlobals());

const mail = { to: 'ana@example.com', subject: 'Confirm', text: 'Hi', html: '<p>Hi</p>' };

describe('the email sender', () => {
  it('reads "Name <address>" senders', () => {
    expect(parseAddress('Meridian <hello@example.com>')).toEqual({
      name: 'Meridian',
      email: 'hello@example.com',
    });
    expect(parseAddress('"Meridian Team" <team@example.com>')).toEqual({
      name: 'Meridian Team',
      email: 'team@example.com',
    });
    expect(parseAddress('plain@example.com')).toEqual({
      name: 'Meridian',
      email: 'plain@example.com',
    });
  });

  it('sends through Brevo’s web API with the key in a header', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"messageId":"1"}', { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    await sendWithBrevo(mail, 'xkeysib-test-key-0000000000', 'Meridian <hello@example.com>');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.headers['api-key']).toBe('xkeysib-test-key-0000000000');
    expect(JSON.parse(init.body)).toEqual({
      sender: { name: 'Meridian', email: 'hello@example.com' },
      to: [{ email: 'ana@example.com' }],
      subject: 'Confirm',
      htmlContent: '<p>Hi</p>',
      textContent: 'Hi',
    });
  });

  it('explains a refusal without revealing the key', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"message":"sender not valid"}', { status: 400 })),
    );
    const error = await sendWithBrevo(
      mail,
      'xkeysib-secret-key-000000',
      'Meridian <x@example.com>',
    ).catch((e: Error) => e);
    expect((error as Error).message).toContain('sender not valid');
    expect((error as Error).message).not.toContain('xkeysib-secret');
  });
});
