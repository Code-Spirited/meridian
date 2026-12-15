import { afterEach, describe, expect, it, vi } from 'vitest';

// Fake keys, set before the settings are read. No real AI service is ever called here.
vi.hoisted(() => {
  process.env.GEMINI_API_KEY = 'fake-gemini-key-for-tests-0000';
  process.env.GROQ_API_KEY = 'fake-groq-key-for-tests-000000';
});

const { startChat } = await import('./ai.js');

/** A streamed answer in "Server-Sent Events" format, as the providers send it. */
function sse(events: unknown[]): Response {
  const text = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
  return new Response(text, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}
const geminiPiece = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }] });
const groqPiece = (text: string) => ({ choices: [{ delta: { content: text } }] });

async function collect(chunks: AsyncGenerator<string>) {
  let text = '';
  for await (const piece of chunks) text += piece;
  return text;
}

const request = { system: 'Be helpful.', messages: [{ role: 'user' as const, content: 'Hi' }] };

afterEach(() => vi.unstubAllGlobals());

describe('the AI adapter', () => {
  it('uses Gemini first and streams its answer', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(sse([geminiPiece('Hello '), geminiPiece('there')]));
    vi.stubGlobal('fetch', fetchMock);
    const stream = await startChat(request);
    expect(stream.provider).toBe('gemini');
    expect(await collect(stream.chunks)).toBe('Hello there');
    expect(String(fetchMock.mock.calls[0]![0])).toContain('generativelanguage.googleapis.com');
  });

  it('skips Gemini’s private "thought" parts', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        sse([
          {
            candidates: [
              { content: { parts: [{ text: 'secret', thought: true }, { text: 'Answer' }] } },
            ],
          },
        ]),
      ),
    );
    expect(await collect((await startChat(request)).chunks)).toBe('Answer');
  });

  it('falls back to Groq when Gemini is out of quota', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response('{"error":"quota"}', { status: 429 }))
        .mockResolvedValueOnce(sse([groqPiece('From '), groqPiece('Groq')])),
    );
    const stream = await startChat(request);
    expect(stream.provider).toBe('groq');
    expect(await collect(stream.chunks)).toBe('From Groq');
  });

  it('falls back when Gemini answers with nothing, or the network fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(sse([{ candidates: [] }]))
        .mockResolvedValueOnce(sse([groqPiece('Backup')])),
    );
    expect((await startChat(request)).provider).toBe('groq');

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockRejectedValueOnce(new TypeError('fetch failed'))
        .mockResolvedValueOnce(sse([groqPiece('Backup')])),
    );
    expect((await startChat(request)).provider).toBe('groq');
  });

  it('says the tutor is unavailable only when every provider failed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('busy', { status: 503 })));
    await expect(startChat(request)).rejects.toMatchObject({
      status: 503,
      code: 'TUTOR_UNAVAILABLE',
    });
  });
});
