<?php

namespace App\Services;

use App\Models\Song;

class SongCacheService
{
    public function __construct(private readonly LrclibService $lrclib)
    {
    }

    public function findOrFetch(int $lrclibId): Song
    {
        $song = Song::where('lrclib_id', $lrclibId)->first();

        if ($song) {
            return $song;
        }

        $lrclibSong = $this->lrclib->getById($lrclibId);

        return Song::updateOrCreate(
            ['lrclib_id' => $lrclibId],
            [
                'track_name' => $lrclibSong['trackName'],
                'artist_name' => $lrclibSong['artistName'],
                'album_name' => $this->optionalString($lrclibSong['albumName'] ?? null),
                'duration' => isset($lrclibSong['duration'])
                    ? (int) round((float) $lrclibSong['duration'])
                    : null,
                'instrumental' => (bool) ($lrclibSong['instrumental'] ?? false),
                'plain_lyrics' => $this->optionalString($lrclibSong['plainLyrics'] ?? null),
                'synced_lyrics' => $this->optionalString($lrclibSong['syncedLyrics'] ?? null),
            ]
        );
    }

    private function optionalString(mixed $value): ?string
    {
        return is_string($value) && trim($value) !== '' ? $value : null;
    }
}
