<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;

class ProfileController extends Controller
{
    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $updates = $request->safe()->only(['name', 'email']);

        if ($request->filled('password')) {
            $updates['password'] = $request->validated('password');
        }

        $user->update($updates);

        return response()->json([
            'message' => 'Profile updated successfully.',
            'data' => [
                'user' => UserResource::make($user)->resolve($request),
            ],
        ]);
    }
}
