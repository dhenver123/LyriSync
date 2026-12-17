<?php

namespace App\Support;

class LrcParser
{
    /**
     * @return array<int, array{time: float, text: string}> Sorted by time in seconds.
     */
    public function parse(?string $lyrics): array
    {
        if ($lyrics === null || trim($lyrics) === '') {
            return [];
        }

        $lines = [];

        foreach (preg_split('/\R/', $lyrics) ?: [] as $line) {
            $line = trim($line);

            if ($line === '' || ! preg_match_all(
                '/\[(\d+):(\d{2})(?:\.(\d+))?\]/',
                $line,
                $timestamps,
                PREG_SET_ORDER | PREG_OFFSET_CAPTURE
            )) {
                continue;
            }

            $lastTimestamp = $timestamps[count($timestamps) - 1];
            $textStart = $lastTimestamp[0][1] + strlen($lastTimestamp[0][0]);
            $text = trim(substr($line, $textStart));

            if ($text === '') {
                continue;
            }

            foreach ($timestamps as $timestamp) {
                $minutes = (int) $timestamp[1][0];
                $seconds = (int) $timestamp[2][0];

                if ($seconds >= 60) {
                    continue;
                }

                $fractionText = $timestamp[3][0] ?? '';
                $fraction = $fractionText === '' ? 0.0 : (float) ('0.'.$fractionText);

                $lines[] = [
                    'time' => (float) ($minutes * 60 + $seconds) + $fraction,
                    'text' => $text,
                ];
            }
        }

        usort($lines, fn (array $left, array $right): int => $left['time'] <=> $right['time']);

        return $lines;
    }
}
