<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Song extends Model
{
    /** @use HasFactory<\Database\Factories\SongFactory> */
    use HasFactory;

    protected $fillable = [
        'lrclib_id',
        'track_name',
        'artist_name',
        'album_name',
        'duration',
        'instrumental',
        'plain_lyrics',
        'synced_lyrics',
    ];

    protected function casts(): array
    {
        return [
            'lrclib_id' => 'integer',
            'duration' => 'integer',
            'instrumental' => 'boolean',
        ];
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(History::class);
    }

    public function playlists(): BelongsToMany
    {
        return $this->belongsToMany(Playlist::class, 'playlist_song')
            ->withPivot('position')
            ->withTimestamps();
    }
}
