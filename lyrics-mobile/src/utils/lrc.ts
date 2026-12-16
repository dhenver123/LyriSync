import type { LyricLine } from '@/types';

const metadataPattern = /\[(?:ar|ti|al|by|re|ve|length|offset):[^\]]*\]/gi;

export function parseLrc(lrcText: string): LyricLine[] {
  const parsed: Array<LyricLine & { order: number }> = [];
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

export function getActiveIndex(lines: readonly LyricLine[], currentSeconds: number): number {
  if (lines.length === 0 || !Number.isFinite(currentSeconds)) {
    return -1;
  }

  let low = 0;
  let high = lines.length - 1;
  let activeIndex = -1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);

    if (lines[middle].time <= currentSeconds) {
      activeIndex = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return activeIndex;
}
