<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\HistoryController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PlaylistController;
use App\Http\Controllers\PlaylistSongController;
use App\Http\Controllers\SongController;
use Illuminate\Support\Facades\Route;

Route::get('/ping', function () {
    return response()->json(['message' => 'LyriSync API is running']);
});

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::get('/history', [HistoryController::class, 'index']);
    Route::post('/history', [HistoryController::class, 'store']);
    Route::delete('/history', [HistoryController::class, 'destroy']);
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites', [FavoriteController::class, 'store']);
    Route::delete('/favorites/{song}', [FavoriteController::class, 'destroy'])
        ->whereNumber('song');
    Route::apiResource('playlists', PlaylistController::class);
    Route::post('/playlists/{playlist}/songs', [PlaylistSongController::class, 'store']);
    Route::delete('/playlists/{playlist}/songs/{song}', [PlaylistSongController::class, 'destroy'])
        ->whereNumber('song');
    Route::get('/songs/search', [SongController::class, 'search']);
    Route::get('/songs/{lrclibId}', [SongController::class, 'show'])->whereNumber('lrclibId');
});
