<?php

namespace App\Http\Controllers;

use App\Http\Requests\PlaylistSongRequest;
use App\Http\Resources\PlaylistResource;
use App\Models\Playlist;
use App\Models\Song;
use App\Services\LrclibException;
use App\Services\LrclibNotFoundException;
use App\Services\SongCacheService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PlaylistSongController extends Controller
{
    public function __construct(private readonly SongCacheService $songCache)
    {
    }

    public function store(PlaylistSongRequest $request, Playlist $playlist): JsonResponse
    {
        Gate::authorize('update', $playlist);
        $validated = $request->validated();

        if (isset($validated['song_id'])) {
            $song = Song::findOrFail($validated['song_id']);
        } else {
            try {
                $song = $this->songCache->findOrFetch((int) $validated['lrclib_id']);
            } catch (LrclibNotFoundException $exception) {
                return response()->json([
                    'message' => $exception->getMessage(),
                    'data' => null,
                ], 404);
            } catch (LrclibException $exception) {
                report($exception);

                return response()->json([
                    'message' => 'The song provider is temporarily unavailable. Please try again later.',
                    'data' => null,
                ], 502);
            }
        }

        if ($playlist->songs()->where('songs.id', $song->id)->exists()) {
            $identifier = isset($validated['song_id']) ? 'song_id' : 'lrclib_id';
            $message = 'This song is already in the playlist.';

            return response()->json([
                'message' => $message,
                'errors' => [
                    $identifier => [$message],
                ],
            ], 422);
        }

        $lastPosition = $playlist->songs()->max('playlist_song.position');
        $position = $lastPosition === null ? 0 : (int) $lastPosition + 1;
        $playlist->songs()->attach($song->id, ['position' => $position]);

        $playlist->load([
            'songs' => fn ($query) => $query
                ->orderByPivot('position')
                ->orderBy('songs.id'),
        ])->loadCount('songs');

        return response()->json([
            'message' => 'Song added to playlist.',
            'data' => PlaylistResource::make($playlist)->resolve($request),
        ], 201);
    }

    public function destroy(Request $request, Playlist $playlist, int $song): JsonResponse
    {
        Gate::authorize('update', $playlist);

        if (! $playlist->songs()->where('songs.id', $song)->exists()) {
            return response()->json([
                'message' => 'Song not found in this playlist.',
                'data' => null,
            ], 404);
        }

        $playlist->songs()->detach($song);

        return response()->json([
            'message' => 'Song removed from playlist.',
            'data' => null,
        ]);
    }
}
