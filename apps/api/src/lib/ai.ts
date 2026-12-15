import { env } from '../config/env.js';
import { AppError } from '../middleware/errors.js';
import { logger } from './logger.js';

/**
 * The AI adapter: the ONLY file that talks to Gemini and Groq.
 *
 * `startChat` tries the providers in order. A provider counts as working once its first words
 * arrive; if it errors, or stays silent for FIRST_WORDS_TIMEOUT_MS, the next one is tried.
 * Only when every provider has failed does the learner see "the tutor is unavailable".
 * Once words are flowing we can't switch (the learner is already reading them).
 */

export type AiProvider = 'gemini' | 'groq';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  system: string;
  messages: ChatMessage[];
  /** Fired when the learner stops the answer or leaves: we stop paying for words nobody reads. */
  signal?: AbortSignal;
}

export interface ChatStream {
  provider: AiProvider;
  /** The answer, piece by piece. */
  chunks: AsyncGenerator<string>;
}

const FIRST_WORDS_TIMEOUT_MS = 8_000;
const MAX_ANSWER_TOKENS = 1_200; // a "token" is a piece of a word; ~1,200 tokens ≈ 900 words

/** Reads a "Server-Sent Events" response (lines starting with `data:`), one event at a time. */
async function* sseEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const bytes of body) {
    buffer += decoder.decode(bytes, { stream: true });
    let newline: number;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line.startsWith('data:')) {
        const data = line.slice(5).trim();
        if (data && data !== '[DONE]') yield data;
      }
    }
  }
}

interface Provider {
  name: AiProvider;
  enabled: () => boolean;
  open: (request: ChatRequest, signal: AbortSignal) => Promise<Response>;
  /** Pulls the answer text out of one streamed event. */
  textOf: (event: unknown) => string;
}

const gemini: Provider = {
  name: 'gemini',
  enabled: () => Boolean(env.GEMINI_API_KEY),
  open: (request, signal) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:streamGenerateContent?alt=sse`,
      {
        method: 'POST',
        signal,
        headers: { 'x-goog-api-key': env.GEMINI_API_KEY!, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.system }] },
          contents: request.messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          generationConfig: { maxOutputTokens: MAX_ANSWER_TOKENS, temperature: 0.4 },
        }),
      },
    ),
  textOf: (event) => {
    const parts =
      (event as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] })
        .candidates?.[0]?.content?.parts ?? [];
    // "thought" parts are the model's private reasoning, not the answer.
    return parts.map((p) => (p.thought ? '' : (p.text ?? ''))).join('');
  },
};

const groq: Provider = {
  name: 'groq',
  enabled: () => Boolean(env.GROQ_API_KEY),
  open: (request, signal) =>
    fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY!}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.GROQ_MODEL,
        stream: true,
        temperature: 0.4,
        max_completion_tokens: MAX_ANSWER_TOKENS,
        // gpt-oss models "think" before answering; a little thinking is enough for a tutor.
        ...(env.GROQ_MODEL.startsWith('openai/gpt-oss') && { reasoning_effort: 'low' }),
        messages: [{ role: 'system', content: request.system }, ...request.messages],
      }),
    }),
  textOf: (event) =>
    (event as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta?.content ?? '',
};

const PROVIDERS = [gemini, groq];

/** Tries one provider; resolves once its first words arrive, or throws. */
async function tryProvider(provider: Provider, request: ChatRequest): Promise<ChatStream> {
  const controller = new AbortController();
  const stopForLearner = () => controller.abort();
  request.signal?.addEventListener('abort', stopForLearner, { once: true });
  const timer = setTimeout(
    () => controller.abort(new Error('no answer in time')),
    FIRST_WORDS_TIMEOUT_MS,
  );

  try {
    const response = await provider.open(request, controller.signal);
    if (!response.ok || !response.body) {
      const detail = (await response.text().catch(() => '')).slice(0, 300);
      throw new Error(`HTTP ${response.status}: ${detail}`);
    }
    const events = sseEvents(response.body);

    // Wait for the first piece of real text (some events carry none). We call `next()` by hand:
    // leaving a `for await` loop with `break` would CLOSE the stream and lose the rest.
    let first = '';
    while (!first) {
      const step = await events.next();
      if (step.done) break;
      first = provider.textOf(JSON.parse(step.value));
    }
    if (!first) throw new Error('empty answer');
    clearTimeout(timer);

    async function* chunks(): AsyncGenerator<string> {
      try {
        yield first;
        for await (const event of events) {
          const text = provider.textOf(JSON.parse(event));
          if (text) yield text;
        }
      } finally {
        request.signal?.removeEventListener('abort', stopForLearner);
        controller.abort(); // closes the connection if we stop early
      }
    }
    return { provider: provider.name, chunks: chunks() };
  } catch (err) {
    clearTimeout(timer);
    request.signal?.removeEventListener('abort', stopForLearner);
    controller.abort();
    throw err;
  }
}

export async function startChat(request: ChatRequest): Promise<ChatStream> {
  for (const provider of PROVIDERS.filter((p) => p.enabled())) {
    if (request.signal?.aborted) break;
    try {
      return await tryProvider(provider, request);
    } catch (err) {
      // Logged without the key or the learner's words: only which provider failed and why.
      logger.warn(
        { provider: provider.name, reason: (err as Error).message },
        'AI provider failed',
      );
    }
  }
  throw new AppError(
    503,
    'TUTOR_UNAVAILABLE',
    'The tutor is very busy right now. Please try again in a minute, or ask in the lesson’s Q&A.',
  );
}
