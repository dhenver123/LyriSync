<?php

namespace Tests\Feature;

use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class FavoriteApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_store_accepts_a_cached_song_id_and_rejects_duplicates(): void
    {
        $user = User::factory()->create();
        $song = Song::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/favorites', ['song_id' => $song->id])
            ->assertCreated()
            ->assertJsonPath('data.song.id', $song->id);

        $this->withToken($token)
            ->postJson('/api/favorites', ['song_id' => $song->id])
            ->assertUnprocessable()
            ->assertJsonPath('errors.song_id.0', 'This song is already in your favorites.');
    }

    public function test_store_requires_exactly_one_song_identifier(): void
    {
        $user = User::factory()->create();
        $song = Song::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/favorites', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['song_id', 'lrclib_id']);

        $this->withToken($token)
            ->postJson('/api/favorites', [
                'song_id' => $song->id,
                'lrclib_id' => $song->lrclib_id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.song_id.0', 'Provide only one song identifier.');
    }

    public function test_store_fetches_and_caches_a_song_when_given_an_lrclib_id(): void
    {
        Http::fake([
            'lrclib.net/api/get/42' => Http::response([
                'id' => 42,
                'trackName' => 'Practice Track',
                'artistName' => 'Demo Artist',
                'albumName' => null,
                'duration' => 180,
                'instrumental' => false,
                'plainLyrics' => 'A sample line',
                'syncedLyrics' => '[00:00.00]A sample line',
            ]),
        ]);

        $user = User::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/favorites', ['lrclib_id' => 42])
            ->assertCreated()
            ->assertJsonPath('data.song.lrclib_id', 42);

        $song = Song::where('lrclib_id', 42)->firstOrFail();
        $this->assertDatabaseHas('favorites', [
            'user_id' => $user->id,
            'song_id' => $song->id,
        ]);

        $this->withToken($token)
            ->postJson('/api/favorites', ['lrclib_id' => 42])
            ->assertUnprocessable()
            ->assertJsonPath('errors.lrclib_id.0', 'This song is already in your favorites.');

        Http::assertSentCount(1);
    }

    public function test_index_is_user_scoped_newest_first_and_paginated_by_twenty(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $songs = Song::factory()->count(21)->create();
        $token = $user->createToken('test-token')->plainTextToken;

        foreach ($songs as $index => $song) {
            $favorite = $user->favorites()->create(['song_id' => $song->id]);
            $favorite->forceFill(['created_at' => now()->subMinutes($index)])->save();
        }

        $otherSong = Song::factory()->create();
        $otherUser->favorites()->create(['song_id' => $otherSong->id]);

        $this->withToken($token)
            ->getJson('/api/favorites')
            ->assertOk()
            ->assertJsonCount(20, 'data.favorites')
            ->assertJsonPath('data.favorites.0.song.id', $songs[0]->id)
            ->assertJsonPath('data.pagination.total', 21)
            ->assertJsonPath('data.pagination.per_page', 20);

        $this->withToken($token)
            ->getJson('/api/favorites?page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data.favorites');
    }

    public function test_destroy_only_removes_the_authenticated_users_favorite(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $song = Song::factory()->create();
        $otherFavorite = $otherUser->favorites()->create(['song_id' => $song->id]);
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->deleteJson('/api/favorites/'.$song->id)
            ->assertNotFound();

        $this->assertDatabaseHas('favorites', ['id' => $otherFavorite->id]);

        $favorite = $user->favorites()->create(['song_id' => $song->id]);

        $this->withToken($token)
            ->deleteJson('/api/favorites/'.$song->id)
            ->assertOk();

        $this->assertDatabaseMissing('favorites', ['id' => $favorite->id]);
    }

    public function test_song_detail_reports_whether_the_current_user_favorited_it(): void
    {
        $user = User::factory()->create();
        $song = Song::factory()->create();
        $user->favorites()->create(['song_id' => $song->id]);
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/songs/'.$song->lrclib_id)
            ->assertOk()
            ->assertJsonPath('data.is_favorite', true);
    }
}
