<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

class LrclibService
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function search(string $query): array
    {
        $response = $this->send('/api/search', ['q' => $query]);
        $this->ensureSuccessful($response);

        $results = $response->json();

        if (! is_array($results)) {
            throw new LrclibException('LRCLIB returned an invalid search response.');
        }

        if ($results === []) {
            throw new LrclibNoResultsException('LRCLIB returned no songs for this search.');
        }

        return array_map(
            fn (mixed $result): array => $this->validateSongRecord($result),
            $results
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function getById(int $id): array
    {
        $response = $this->send('/api/get/'.$id);

        if ($response->status() === 404) {
            throw new LrclibNotFoundException('The requested song was not found on LRCLIB.');
        }

        $this->ensureSuccessful($response);

        $song = $response->json();

        if (! is_array($song) || $song === []) {
            throw new LrclibNotFoundException('LRCLIB did not return song data for this ID.');
        }

        $song = $this->validateSongRecord($song);

        if ((int) $song['id'] !== $id) {
            throw new LrclibException('LRCLIB returned song data for a different ID.');
        }

        return $song;
    }

    /**
     * @param  array<string, scalar>|array{}  $query
     */
    private function send(string $path, array $query = []): Response
    {
        try {
            return Http::baseUrl(rtrim(config('lyrisync.lrclib.base_url'), '/'))
                ->withUserAgent(config('lyrisync.lrclib.user_agent'))
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(10)
                ->get($path, $query);
        } catch (ConnectionException $exception) {
            throw new LrclibException(
                'LRCLIB could not be reached or timed out.',
                previous: $exception
            );
        }
    }

    private function ensureSuccessful(Response $response): void
    {
        if (! $response->ok()) {
            throw new LrclibException(
                'LRCLIB returned an unsuccessful response (HTTP '.$response->status().').'
            );
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function validateSongRecord(mixed $song): array
    {
        if (
            ! is_array($song)
            || ! isset($song['id'])
            || ! is_numeric($song['id'])
            || ! is_string($song['trackName'] ?? null)
            || trim($song['trackName']) === ''
            || ! is_string($song['artistName'] ?? null)
            || trim($song['artistName']) === ''
        ) {
            throw new LrclibException('LRCLIB returned incomplete song data.');
        }

        foreach (['albumName', 'plainLyrics', 'syncedLyrics'] as $field) {
            if (isset($song[$field]) && ! is_string($song[$field])) {
                throw new LrclibException('LRCLIB returned invalid song data.');
            }
        }

        if (isset($song['duration']) && ! is_numeric($song['duration'])) {
            throw new LrclibException('LRCLIB returned an invalid song duration.');
        }

        if (isset($song['instrumental']) && ! is_bool($song['instrumental'])) {
            throw new LrclibException('LRCLIB returned an invalid instrumental flag.');
        }

        return $song;
    }
}
