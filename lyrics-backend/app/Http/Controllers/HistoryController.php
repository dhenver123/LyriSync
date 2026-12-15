<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreHistoryRequest;
use App\Http\Resources\HistoryResource;
use App\Models\History;
use App\Models\Song;
use App\Models\User;
use App\Services\LrclibException;
use App\Services\LrclibNotFoundException;
use App\Services\SongCacheService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HistoryController extends Controller
{
    public function __construct(private readonly SongCacheService $songCache)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $histories = History::query()
            ->latestPerSongForUser((int) $request->user()->getKey())
            ->with('song')
            ->limit(30)
            ->get();

        return response()->json([
            'message' => 'History retrieved successfully.',
            'data' => HistoryResource::collection($histories)->resolve($request),
        ]);
    }

    public function store(StoreHistoryRequest $request): JsonResponse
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

        $userId = (int) $request->user()->getKey();
        $action = $validated['action'];

        [$history, $created] = DB::transaction(function () use ($userId, $song, $action): array {
            $user = User::query()->lockForUpdate()->findOrFail($userId);
            $recentHistory = $user->histories()
                ->where('song_id', $song->id)
                ->where('action', $action)
                ->where('created_at', '>=', now()->subMinutes(5))
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->lockForUpdate()
                ->first();

            if ($recentHistory) {
                return [$recentHistory, false];
            }

            return [
                $user->histories()->create([
                    'song_id' => $song->id,
                    'action' => $action,
                ]),
                true,
            ];
        });

        $history->load('song');

        return response()->json([
            'message' => $created
                ? 'History recorded successfully.'
                : 'This song action was already recorded within the last 5 minutes.',
            'data' => HistoryResource::make($history)->resolve($request),
        ], $created ? 201 : 200);
    }

    public function destroy(Request $request): JsonResponse
    {
        $deletedCount = $request->user()->histories()->delete();

        return response()->json([
            'message' => 'History cleared successfully.',
            'data' => ['deleted_count' => $deletedCount],
        ]);
    }
}
