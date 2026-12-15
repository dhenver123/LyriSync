<?php

namespace Tests\Feature;

use App\Models\Playlist;
use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PlaylistApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_rename_and_delete_a_playlist(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/playlists', [
                'name' => 'Practice',
                'description' => 'Songs for practice.',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Practice')
            ->assertJsonPath('data.songs_count', 0);

        $playlistId = $response->json('data.id');

        $this->withToken($token)
            ->putJson('/api/playlists/'.$playlistId, [
                'name' => 'Evening Practice',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Evening Practice');

        $this->withToken($token)
            ->putJson('/api/playlists/'.$playlistId, [
                'description' => 'Updated description.',
            ])
            ->assertOk()
            ->assertJsonPath('data.description', 'Updated description.');

        $this->withToken($token)
            ->patchJson('/api/playlists/'.$playlistId, [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('playlist');

        $this->withToken($token)
            ->deleteJson('/api/playlists/'.$playlistId)
            ->assertOk();

        $this->assertDatabaseMissing('playlists', ['id' => $playlistId]);
    }

    public function test_index_is_user_scoped_and_includes_song_counts(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $playlist = Playlist::factory()->for($user)->create();
        $otherPlaylist = Playlist::factory()->for($otherUser)->create();
        $song = Song::factory()->create();
        $playlist->songs()->attach($song->id, ['position' => 0]);
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/playlists')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $playlist->id)
            ->assertJsonPath('data.0.songs_count', 1)
            ->assertJsonMissing(['id' => $otherPlaylist->id]);
    }

    public function test_show_returns_songs_in_position_order(): void
    {
        $user = User::factory()->create();
        $playlist = Playlist::factory()->for($user)->create();
        $firstSong = Song::factory()->create();
        $secondSong = Song::factory()->create();
        $playlist->songs()->attach($secondSong->id, ['position' => 1]);
        $playlist->songs()->attach($firstSong->id, ['position' => 0]);
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/playlists/'.$playlist->id)
            ->assertOk()
            ->assertJsonPath('data.songs.0.id', $firstSong->id)
            ->assertJsonPath('data.songs.0.position', 0)
            ->assertJsonPath('data.songs.1.id', $secondSong->id)
            ->assertJsonPath('data.songs.1.position', 1);
    }

    public function test_playlist_song_can_be_added_and_removed_and_duplicates_are_rejected(): void
    {
        $user = User::factory()->create();
        $playlist = Playlist::factory()->for($user)->create();
        $song = Song::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;
        $url = '/api/playlists/'.$playlist->id.'/songs';

        $this->withToken($token)
            ->postJson($url, ['song_id' => $song->id])
            ->assertCreated()
            ->assertJsonPath('data.songs.0.id', $song->id)
            ->assertJsonPath('data.songs.0.position', 0);

        $this->withToken($token)
            ->postJson($url, ['song_id' => $song->id])
            ->assertUnprocessable()
            ->assertJsonPath('errors.song_id.0', 'This song is already in the playlist.');

        $this->withToken($token)
            ->deleteJson($url.'/'.$song->id)
            ->assertOk();

        $this->assertDatabaseMissing('playlist_song', [
            'playlist_id' => $playlist->id,
            'song_id' => $song->id,
        ]);
    }

    public function test_playlist_song_add_caches_an_lrclib_song_when_needed(): void
    {
        Http::fake([
            'lrclib.net/api/get/42' => Http::response([
                'id' => 42,
                'trackName' => 'Practice Track',
                'artistName' => 'Demo Artist',
                'albumName' => null,
                'duration' => 180,
                'instrumental' => false,
                'plainLyrics' => 'Sample lyrics',
                'syncedLyrics' => null,
            ]),
        ]);

        $user = User::factory()->create();
        $playlist = Playlist::factory()->for($user)->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/playlists/'.$playlist->id.'/songs', ['lrclib_id' => 42])
            ->assertCreated()
            ->assertJsonPath('data.songs.0.lrclib_id', 42);

        $this->assertDatabaseHas('playlist_song', [
            'playlist_id' => $playlist->id,
            'song_id' => Song::where('lrclib_id', 42)->value('id'),
            'position' => 0,
        ]);
    }

    public function test_users_cannot_access_or_change_another_users_playlist(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $playlist = Playlist::factory()->for($owner)->create();
        $song = Song::factory()->create();
        $playlist->songs()->attach($song->id, ['position' => 0]);
        $token = $otherUser->createToken('test-token')->plainTextToken;
        $playlistUrl = '/api/playlists/'.$playlist->id;
        $songsUrl = $playlistUrl.'/songs';

        $this->withToken($token)
            ->getJson($playlistUrl)
            ->assertForbidden()
            ->assertJsonPath('data', null);

        $this->withToken($token)
            ->putJson($playlistUrl, ['name' => 'Not allowed'])
            ->assertForbidden();

        $this->withToken($token)
            ->deleteJson($playlistUrl)
            ->assertForbidden();

        $this->withToken($token)
            ->postJson($songsUrl, ['song_id' => $song->id])
            ->assertForbidden();

        $this->withToken($token)
            ->deleteJson($songsUrl.'/'.$song->id)
            ->assertForbidden();

        $this->assertDatabaseHas('playlists', ['id' => $playlist->id]);
        $this->assertDatabaseHas('playlist_song', [
            'playlist_id' => $playlist->id,
            'song_id' => $song->id,
        ]);
    }
}
