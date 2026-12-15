<?php

namespace Tests\Feature;

use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SongApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_returns_simplified_lrclib_results_with_the_configured_user_agent(): void
    {
        Http::fake([
            'lrclib.net/api/search*' => Http::response([
                [
                    'id' => 42,
                    'trackName' => 'Perfect',
                    'artistName' => 'Ed Sheeran',
                    'albumName' => 'Divide',
                    'duration' => 263.0,
                    'instrumental' => false,
                    'plainLyrics' => 'Sample lyrics',
                    'syncedLyrics' => '[00:00.00]Sample lyrics',
                ],
            ]),
        ]);

        $user = User::factory()->create();

        $response = $this->withToken($user->createToken('test-token')->plainTextToken)
            ->getJson('/api/songs/search?q=Perfect%20Ed%20Sheeran');

        $response->assertOk()
            ->assertJsonPath('data.0.lrclib_id', 42)
            ->assertJsonPath('data.0.track_name', 'Perfect')
            ->assertJsonPath('data.0.artist_name', 'Ed Sheeran')
            ->assertJsonPath('data.0.duration', 263)
            ->assertJsonPath('data.0.has_synced', true)
            ->assertJsonPath('data.0.has_plain', true);

        Http::assertSent(fn (ClientRequest $request): bool => $request->hasHeader(
            'User-Agent',
            'LyriSync v1.0 (school project)'
        ));
    }

    public function test_search_returns_an_empty_list_when_there_are_no_matches(): void
    {
        Http::fake([
            'lrclib.net/api/search*' => Http::response([]),
        ]);

        $user = User::factory()->create();

        $this->withToken($user->createToken('test-token')->plainTextToken)
            ->getJson('/api/songs/search?q=No%20Match')
            ->assertOk()
            ->assertExactJson([
                'message' => 'No songs were found for that search.',
                'data' => [],
            ]);
    }

    public function test_show_fetches_caches_and_parses_lrclib_lyrics(): void
    {
        Http::fake([
            'lrclib.net/api/get/42' => Http::response([
                'id' => 42,
                'trackName' => 'Perfect',
                'artistName' => 'Ed Sheeran',
                'albumName' => 'Divide',
                'duration' => 263.0,
                'instrumental' => false,
                'plainLyrics' => 'First line',
                'syncedLyrics' => "[00:02.50]Second line\n[00:01.25]First line",
            ]),
        ]);

        $user = User::factory()->create();

        $response = $this->withToken($user->createToken('test-token')->plainTextToken)
            ->getJson('/api/songs/42');

        $song = Song::where('lrclib_id', 42)->firstOrFail();

        $response->assertOk()
            ->assertJsonPath('data.id', $song->id)
            ->assertJsonPath('data.lrclib_id', 42)
            ->assertJsonPath('data.plain_lyrics', 'First line')
            ->assertJsonPath('data.synced_lines.0.time', 1.25)
            ->assertJsonPath('data.synced_lines.0.text', 'First line')
            ->assertJsonPath('data.synced_lines.1.time', 2.5)
            ->assertJsonPath('data.is_favorite', false);

        $this->assertSame('Perfect', $song->track_name);
    }

    public function test_lrclib_failure_returns_a_friendly_502_response(): void
    {
        Http::fake([
            'lrclib.net/api/search*' => Http::response([], 503),
        ]);

        $user = User::factory()->create();

        $this->withToken($user->createToken('test-token')->plainTextToken)
            ->getJson('/api/songs/search?q=Perfect')
            ->assertStatus(502)
            ->assertJsonPath(
                'message',
                'Song search is temporarily unavailable. Please try again later.'
            )
            ->assertJsonPath('data', null);
    }
}
