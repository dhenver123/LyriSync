<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_creates_demo_user_songs_and_playlist(): void
    {
        $this->seed();

        $user = User::with('playlists.songs')
            ->where('email', 'test@lyrisync.com')
            ->firstOrFail();

        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseCount('songs', 2);
        $this->assertDatabaseCount('playlists', 1);
        $this->assertTrue(Hash::check('password123', $user->password));
        $this->assertCount(1, $user->playlists);
        $this->assertCount(2, $user->playlists->first()->songs);
        $this->assertSame(
            [0, 1],
            $user->playlists->first()->songs->pluck('pivot.position')->all()
        );
        $this->assertIsBool($user->playlists->first()->songs->first()->instrumental);
    }
}
