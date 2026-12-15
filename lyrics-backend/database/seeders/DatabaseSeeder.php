<?php

namespace Database\Seeders;

use App\Models\Playlist;
use App\Models\Song;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $user = User::factory()->create([
            'name' => 'LyriSync Test User',
            'email' => 'test@lyrisync.com',
            'password' => 'password123',
        ]);

        $songs = collect([
            Song::factory()->create([
                'lrclib_id' => 910000001,
                'track_name' => 'First Light',
                'artist_name' => 'LyriSync Demo',
                'album_name' => 'Practice Sessions',
                'duration' => 180,
                'instrumental' => false,
                'plain_lyrics' => "First light fills the room\nWe find the beat and start again",
                'synced_lyrics' => "[00:00.00]First light fills the room\n[00:05.00]We find the beat and start again",
            ]),
            Song::factory()->create([
                'lrclib_id' => 910000002,
                'track_name' => 'Steady Rhythm',
                'artist_name' => 'LyriSync Demo',
                'album_name' => 'Practice Sessions',
                'duration' => 210,
                'instrumental' => false,
                'plain_lyrics' => "Count the rhythm, take your time\nEvery new attempt can shine",
                'synced_lyrics' => "[00:00.00]Count the rhythm, take your time\n[00:06.00]Every new attempt can shine",
            ]),
        ]);

        $playlist = Playlist::factory()->for($user)->create([
            'name' => 'My Practice Playlist',
            'description' => 'Sample songs for karaoke practice.',
        ]);

        foreach ($songs as $position => $song) {
            $playlist->songs()->attach($song->id, ['position' => $position]);
        }
    }
}
