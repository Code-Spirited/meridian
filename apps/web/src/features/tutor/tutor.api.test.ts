import { describe, expect, it } from 'vitest';
import { readEvents } from './tutor.api';

/** A response whose body arrives in the given pieces, split anywhere (as networks do). */
function streamOf(pieces: string[]): Response {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(controller) {
        for (const p of pieces) controller.enqueue(encoder.encode(p));
        controller.close();
      },
    }),
  );
}

describe('readEvents', () => {
  it('rebuilds lines that were split across network pieces', async () => {
    const response = streamOf([
      '{"type":"start","remaining":3}\n{"type":"del',
      'ta","text":"Hel"}\n{"type":"delta","text":"lo"}',
      '\n{"type":"done"}\n',
    ]);
    const events = [];
    for await (const e of readEvents(response)) events.push(e);
    expect(events).toEqual([
      { type: 'start', remaining: 3 },
      { type: 'delta', text: 'Hel' },
      { type: 'delta', text: 'lo' },
      { type: 'done' },
    ]);
  });
});
