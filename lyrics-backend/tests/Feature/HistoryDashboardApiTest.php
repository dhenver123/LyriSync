<?php

namespace Tests\Feature;

use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class HistoryDashboardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_store_deduplicates_same_song_action_for_five_minutes(): void
    {
        $user = User::factory()->create();
        $song = Song::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $firstResponse = $this->withToken($token)
            ->postJson('/api/history', [
                'song_id' => $song->id,
                'action' => 'viewed',
            ]);

        $firstResponse->assertCreated();
        $historyId = $firstResponse->json('data.id');

        $this->withToken($token)
            ->postJson('/api/history', [
                'song_id' => $song->id,
                'action' => 'viewed',
            ])
            ->assertOk()
            ->assertJsonPath('data.id', $historyId);

        $this->withToken($token)
            ->postJson('/api/history', [
                'song_id' => $song->id,
                'action' => 'practiced',
            ])
            ->assertCreated();

        $this->assertDatabaseCount('histories', 2);

        DB::table('histories')
            ->where('id', $historyId)
            ->update(['created_at' => now()->subMinutes(6)]);

        $this->withToken($token)
            ->postJson('/api/history', [
                'song_id' => $song->id,
                'action' => 'viewed',
            ])
            ->assertCreated();

        $this->assertDatabaseCount('histories', 3);
    }

    public function test_index_returns_the_latest_action_once_per_song_and_limits_to_thirty(): void
    {
        $user = User::factory()->create();
        $songs = Song::factory()->count(31)->create();
        $token = $user->createToken('test-token')->plainTextToken;

        foreach ($songs as $index => $song) {
            $history = $user->histories()->create([
                'song_id' => $song->id,
                'action' => 'viewed',
            ]);
            $history->forceFill(['created_at' => now()->subMinutes($index)])->save();
        }

        $repeatedSongHistory = $user->histories()->create([
            'song_id' => $songs[0]->id,
            'action' => 'practiced',
        ]);
        $repeatedSongHistory->forceFill(['created_at' => now()->subSeconds(30)])->save();

        $this->withToken($token)
            ->getJson('/api/history')
            ->assertOk()
            ->assertJsonCount(30, 'data')
            ->assertJsonPath('data.0.song.id', $songs[0]->id)
            ->assertJsonPath('data.0.action', 'practiced')
            ->assertJsonPath('data.1.song.id', $songs[1]->id);
    }

    public function test_destroy_clears_only_the_current_users_history(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $song = Song::factory()->create();
        $history = $user->histories()->create([
            'song_id' => $song->id,
            'action' => 'viewed',
        ]);
        $otherHistory = $otherUser->histories()->create([
            'song_id' => $song->id,
            'action' => 'practiced',
        ]);
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->deleteJson('/api/history')
            ->assertOk()
            ->assertJsonPath('data.deleted_count', 1);

        $this->assertDatabaseMissing('histories', ['id' => $history->id]);
        $this->assertDatabaseHas('histories', ['id' => $otherHistory->id]);
    }

    public function test_dashboard_returns_counts_and_recent_user_data(): void
    {
        $user = User::factory()->create(['name' => 'Dashboard User']);
        $songs = Song::factory()->count(6)->create();

        foreach ($songs->take(4) as $song) {
            $user->favorites()->create(['song_id' => $song->id]);
            $user->playlists()->create(['name' => 'Playlist '.$song->id]);
        }

        foreach ($songs as $song) {
            $user->histories()->create([
                'song_id' => $song->id,
                'action' => 'viewed',
            ]);
        }

        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('data.user_name', 'Dashboard User')
            ->assertJsonPath('data.counts.favorites', 4)
            ->assertJsonPath('data.counts.playlists', 4)
            ->assertJsonCount(5, 'data.recent_history')
            ->assertJsonCount(3, 'data.latest_favorites')
            ->assertJsonCount(3, 'data.latest_playlists');
    }
}
