import type { SyncedLyricLine } from '@/types';

const metadataPattern = /\[(?:ar|ti|al|by|re|ve|length|offset):[^\]]*\]/gi;

export function parseLrc(lrcText: string): SyncedLyricLine[] {
  const parsed: Array<SyncedLyricLine & { order: number }> = [];
  let order = 0;

  for (const line of lrcText.split(/\r?\n/)) {
    const timestampPattern = /\[(\d+):(\d{2})(?:\.(\d{1,3}))?\]/g;
    const times: number[] = [];
    let match: RegExpExecArray | null;

    while ((match = timestampPattern.exec(line)) !== null) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fraction = match[3] ? Number(`0.${match[3]}`) : 0;
      times.push(minutes * 60 + seconds + fraction);
    }

    if (times.length === 0) {
      continue;
    }

    const text = line.replace(timestampPattern, '').replace(metadataPattern, '').trim();
    if (!text) {
      continue;
    }

    for (const time of times) {
      parsed.push({ time, text, order });
      order += 1;
    }
  }

  parsed.sort((left, right) => left.time - right.time || left.order - right.order);
  return parsed.map(({ time, text }) => ({ time, text }));
}
