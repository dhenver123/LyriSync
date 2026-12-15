<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreFavoriteRequest;
use App\Http\Resources\FavoriteResource;
use App\Models\Song;
use App\Services\LrclibException;
use App\Services\LrclibNotFoundException;
use App\Services\SongCacheService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function __construct(private readonly SongCacheService $songCache)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $favorites = $request->user()
            ->favorites()
            ->with('song')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        return response()->json([
            'message' => 'Favorites retrieved successfully.',
            'data' => [
                'favorites' => FavoriteResource::collection($favorites->getCollection())
                    ->resolve($request),
                'pagination' => [
                    'current_page' => $favorites->currentPage(),
                    'last_page' => $favorites->lastPage(),
                    'per_page' => $favorites->perPage(),
                    'total' => $favorites->total(),
                ],
            ],
        ]);
    }

    public function store(StoreFavoriteRequest $request): JsonResponse
    {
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

        $favorite = $request->user()->favorites()->firstOrCreate([
            'song_id' => $song->id,
        ]);

        if (! $favorite->wasRecentlyCreated) {
            $identifier = isset($validated['song_id']) ? 'song_id' : 'lrclib_id';
            $message = 'This song is already in your favorites.';

            return response()->json([
                'message' => $message,
                'errors' => [
                    $identifier => [$message],
                ],
            ], 422);
        }

        $favorite->load('song');

        return response()->json([
            'message' => 'Song added to favorites.',
            'data' => FavoriteResource::make($favorite)->resolve($request),
        ], 201);
    }

    public function destroy(Request $request, int $songId): JsonResponse
    {
        $favorite = $request->user()
            ->favorites()
            ->where('song_id', $songId)
            ->first();

        if (! $favorite) {
            return response()->json([
                'message' => 'Favorite not found.',
                'data' => null,
            ], 404);
        }

        $favorite->delete();

        return response()->json([
            'message' => 'Song removed from favorites.',
            'data' => null,
        ]);
    }
}
