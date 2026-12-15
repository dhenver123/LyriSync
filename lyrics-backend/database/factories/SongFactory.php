<?php

namespace Database\Factories;

use App\Models\Song;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Song>
 */
class SongFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'lrclib_id' => fake()->unique()->numberBetween(1, 2000000000),
            'track_name' => fake()->sentence(3),
            'artist_name' => fake()->name(),
            'album_name' => fake()->optional()->words(3, true),
            'duration' => fake()->optional()->numberBetween(60, 600),
            'instrumental' => fake()->boolean(),
            'plain_lyrics' => fake()->optional()->paragraph(),
            'synced_lyrics' => fake()->optional()->paragraph(),
        ];
    }
}
