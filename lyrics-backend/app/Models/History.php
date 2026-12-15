<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class History extends Model
{
    /** @use HasFactory<\Database\Factories\HistoryFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'song_id',
        'action',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function song(): BelongsTo
    {
        return $this->belongsTo(Song::class);
    }

    public function scopeLatestPerSongForUser(Builder $query, int $userId): Builder
    {
        $latestHistoryIds = self::query()
            ->selectRaw('MAX(id)')
            ->where('user_id', $userId)
            ->groupBy('song_id');

        return $query
            ->where('user_id', $userId)
            ->whereIn('id', $latestHistoryIds)
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }
}
