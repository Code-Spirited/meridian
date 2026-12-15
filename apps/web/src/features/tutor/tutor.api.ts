import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { TUTOR_HISTORY_MAX, type TutorStatus, type TutorStreamEvent } from '@meridian/shared';
import { api, ApiRequestError, apiStream } from '../../lib/api';

const tutorKey = (slug: string, lessonId: string) => ['tutor', slug, lessonId] as const;

export function useTutorStatus(slug: string, lessonId: string) {
  return useQuery({
    queryKey: tutorKey(slug, lessonId),
    queryFn: async () =>
      (
        await api.get<{ status: TutorStatus }>(
          `/learn/${encodeURIComponent(slug)}/lessons/${lessonId}/tutor`,
        )
      ).status,
  });
}

/** Reads "NDJSON" (one JSON object per line) as it arrives, one event at a time. */
export async function* readEvents(response: Response): AsyncGenerator<TutorStreamEvent> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline: number;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) yield JSON.parse(line) as TutorStreamEvent;
    }
  }
}

export interface TutorMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  /** streaming: still arriving · stopped: the learner pressed Stop · error: it failed. */
  state: 'streaming' | 'done' | 'stopped' | 'error';
}

/**
 * One conversation with the tutor about one lesson. It lives only in this page (nothing is
 * saved), so leaving the lesson starts a fresh conversation.
 */
export function useTutorChat(slug: string, lessonId: string) {
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const nextId = useRef(1);

  // Leaving the page stops an answer that is still arriving.
  useEffect(() => () => controllerRef.current?.abort(), []);

  const patchLast = (change: Partial<TutorMessage>) =>
    setMessages((list) => list.map((m, i) => (i === list.length - 1 ? { ...m, ...change } : m)));

  const ask = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || busy) return;
      // The AI has no memory: we send the recent conversation with every question.
      const history = messages
        .filter((m) => m.state === 'done' || (m.role === 'assistant' && m.state === 'stopped'))
        .slice(-TUTOR_HISTORY_MAX)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));

      setMessages((list) => [
        ...list,
        { id: nextId.current++, role: 'user', content: text, state: 'done' },
        { id: nextId.current++, role: 'assistant', content: '', state: 'streaming' },
      ]);
      setBusy(true);
      const controller = new AbortController();
      controllerRef.current = controller;

      let answer = '';
      try {
        const response = await apiStream(
          `/learn/${encodeURIComponent(slug)}/lessons/${lessonId}/tutor`,
          { message: text, history },
          controller.signal,
        );
        for await (const event of readEvents(response)) {
          if (event.type === 'start') {
            queryClient.setQueryData<TutorStatus>(tutorKey(slug, lessonId), (old) =>
              old ? { ...old, remaining: event.remaining } : old,
            );
          } else if (event.type === 'delta') {
            answer += event.text;
            patchLast({ content: answer });
          } else if (event.type === 'error') {
            patchLast({ content: answer || event.message, state: 'error' });
            return;
          }
        }
        patchLast({ state: 'done' });
      } catch (err) {
        if (controller.signal.aborted) {
          patchLast({ state: 'stopped' });
        } else {
          const message =
            err instanceof ApiRequestError ? err.message : 'The tutor couldn’t answer. Try again.';
          patchLast({ content: message, state: 'error' });
          if (err instanceof ApiRequestError && err.code === 'TUTOR_LIMIT') {
            void queryClient.invalidateQueries({ queryKey: tutorKey(slug, lessonId) });
          }
        }
      } finally {
        setBusy(false);
        controllerRef.current = null;
      }
    },
    [busy, messages, slug, lessonId, queryClient],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);
  const clear = useCallback(() => {
    controllerRef.current?.abort();
    setMessages([]);
  }, []);

  return { messages, busy, ask, stop, clear };
}
