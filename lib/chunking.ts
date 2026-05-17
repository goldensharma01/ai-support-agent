export type ChunkOptions = {
  chunkSize?: number;
  chunkOverlap?: number;
};

/**
 * Sliding-window character chunking with overlap (good enough for FAQ / pasted docs).
 */
export function chunkText(text: string, options: ChunkOptions = {}): string[] {
  const raw = text.trim();
  if (!raw) return [];

  const chunkSize = options.chunkSize ?? 1200;
  const overlap = Math.min(
    options.chunkOverlap ?? 200,
    Math.max(0, Math.floor(chunkSize / 2)),
  );

  const chunks: string[] = [];
  let start = 0;

  while (start < raw.length) {
    const end = Math.min(start + chunkSize, raw.length);
    const slice = raw.slice(start, end).trim();
    if (slice) chunks.push(slice);
    if (end === raw.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}
