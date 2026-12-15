<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SongResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'lrclib_id' => $this->lrclib_id,
            'track_name' => $this->track_name,
            'artist_name' => $this->artist_name,
            'album_name' => $this->album_name,
            'duration' => $this->duration,
            'instrumental' => $this->instrumental,
            'position' => $this->whenPivotLoaded(
                'playlist_song',
                fn (): int => (int) $this->pivot->position
            ),
        ];
    }
}
