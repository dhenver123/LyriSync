<?php

namespace App\Http\Controllers;

use App\Http\Requests\SongSearchRequest;
use App\Http\Resources\SongResource;
use App\Models\Song;
use App\Services\LrclibException;
use App\Services\LrclibNoResultsException;
use App\Services\LrclibNotFoundException;
use App\Services\LrclibService;
use App\Support\LrcParser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SongController extends Controller
{
    public function __construct(
        private readonly LrclibService $lrclib,
        private readonly LrcParser $lrcParser
    ) {
    }

    public function search(SongSearchRequest $request): JsonResponse
    {
        try {
            $results = $this->lrclib->search($request->validated('q'));
        } catch (LrclibNoResultsException) {
            return response()->json([
                'message' => 'No songs were found for that search.',
                'data' => [],
            ]);
        } catch (LrclibException $exception) {
            report($exception);

            return response()->json([
                'message' => 'Song search is temporarily unavailable. Please try again later.',
                'data' => null,
            ], 502);
        }

        $songs = array_map(fn (array $song): array => [
            'lrclib_id' => (int) $song['id'],
            'track_name' => $song['trackName'],
            'artist_name' => $song['artistName'],
            'album_name' => $this->optionalString($song['albumName'] ?? null),
            'duration' => isset($song['duration']) ? (int) round((float) $song['duration']) : null,
            'instrumental' => (bool) ($song['instrumental'] ?? false),
            'has_synced' => $this->hasLyrics($song['syncedLyrics'] ?? null),
            'has_plain' => $this->hasLyrics($song['plainLyrics'] ?? null),
        ], $results);

        return response()->json([
            'message' => 'Songs searched successfully.',
            'data' => $songs,
        ]);
    }

    public function show(int $lrclibId, Request $request): JsonResponse
    {
        $song = Song::where('lrclib_id', $lrclibId)->first();

        if (! $song) {
            try {
                $lrclibSong = $this->lrclib->getById($lrclibId);
            } catch (LrclibNotFoundException $exception) {
                return response()->json([
                    'message' => $exception->getMessage(),
                    'data' => null,
                ], 404);
            } catch (LrclibException $exception) {
                report($exception);

                return response()->json([
                    'message' => 'Lyrics are temporarily unavailable. Please try again later.',
                    'data' => null,
                ], 502);
            }

            $song = Song::updateOrCreate(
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

        $data = SongResource::make($song)->resolve($request);
        $data['plain_lyrics'] = $song->plain_lyrics;
        $syncedLines = $this->lrcParser->parse($song->synced_lyrics);
        $data['synced_lines'] = $syncedLines === [] ? null : $syncedLines;

        return response()->json([
            'message' => 'Song lyrics loaded successfully.',
            'data' => $data,
        ]);
    }

    private function hasLyrics(mixed $lyrics): bool
    {
        return is_string($lyrics) && trim($lyrics) !== '';
    }

    private function optionalString(mixed $value): ?string
    {
        return is_string($value) && trim($value) !== '' ? $value : null;
    }
}
