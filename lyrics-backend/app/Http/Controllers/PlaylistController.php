<?php

namespace App\Http\Controllers;

use App\Http\Requests\PlaylistRequest;
use App\Http\Resources\PlaylistResource;
use App\Models\Playlist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PlaylistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Playlist::class);

        $playlists = $request->user()
            ->playlists()
            ->withCount('songs')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'message' => 'Playlists retrieved successfully.',
            'data' => PlaylistResource::collection($playlists)->resolve($request),
        ]);
    }

    public function store(PlaylistRequest $request): JsonResponse
    {
        Gate::authorize('create', Playlist::class);

        $playlist = $request->user()->playlists()->create($request->validated());
        $playlist->loadCount('songs');

        return response()->json([
            'message' => 'Playlist created successfully.',
            'data' => PlaylistResource::make($playlist)->resolve($request),
        ], 201);
    }

    public function show(Request $request, Playlist $playlist): JsonResponse
    {
        Gate::authorize('view', $playlist);

        $playlist->load([
            'songs' => fn ($query) => $query
                ->orderByPivot('position')
                ->orderBy('songs.id'),
        ])->loadCount('songs');

        return response()->json([
            'message' => 'Playlist retrieved successfully.',
            'data' => PlaylistResource::make($playlist)->resolve($request),
        ]);
    }

    public function update(PlaylistRequest $request, Playlist $playlist): JsonResponse
    {
        Gate::authorize('update', $playlist);

        $playlist->update($request->validated());
        $playlist->loadCount('songs');

        return response()->json([
            'message' => 'Playlist updated successfully.',
            'data' => PlaylistResource::make($playlist)->resolve($request),
        ]);
    }

    public function destroy(Request $request, Playlist $playlist): JsonResponse
    {
        Gate::authorize('delete', $playlist);
        $playlist->delete();

        return response()->json([
            'message' => 'Playlist deleted successfully.',
            'data' => null,
        ]);
    }
}
