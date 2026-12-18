/** "1 lesson", "3 lessons": a count with the right form of the word. */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
