<?php

namespace App\Http\Controllers;

use App\Http\Resources\FavoriteResource;
use App\Http\Resources\HistoryResource;
use App\Http\Resources\PlaylistResource;
use App\Models\History;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $recentHistory = History::query()
            ->latestPerSongForUser((int) $user->getKey())
            ->with('song')
            ->limit(5)
            ->get();

        $latestFavorites = $user->favorites()
            ->with('song')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(3)
            ->get();

        $latestPlaylists = $user->playlists()
            ->withCount('songs')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(3)
            ->get();

        return response()->json([
            'message' => 'Dashboard retrieved successfully.',
            'data' => [
                'user_name' => $user->name,
                'counts' => [
                    'favorites' => $user->favorites()->count(),
                    'playlists' => $user->playlists()->count(),
                ],
                'recent_history' => HistoryResource::collection($recentHistory)->resolve($request),
                'latest_favorites' => FavoriteResource::collection($latestFavorites)->resolve($request),
                'latest_playlists' => PlaylistResource::collection($latestPlaylists)->resolve($request),
            ],
        ]);
    }
}
