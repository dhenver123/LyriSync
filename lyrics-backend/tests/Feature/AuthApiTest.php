<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_creates_a_user_and_returns_a_plain_text_token(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'New Listener',
            'email' => 'listener@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'message',
                'data' => [
                    'user' => ['id', 'name', 'email'],
                    'token',
                ],
            ])
            ->assertJsonPath('data.user.email', 'listener@example.com');

        $this->assertArrayNotHasKey('password', $response->json('data.user'));
        $this->assertTrue(
            Hash::check('password123', User::where('email', 'listener@example.com')->firstOrFail()->password)
        );
    }

    public function test_invalid_login_returns_a_422_email_error(): void
    {
        User::factory()->create([
            'email' => 'listener@example.com',
            'password' => 'password123',
        ]);

        $this->postJson('/api/login', [
            'email' => 'listener@example.com',
            'password' => 'wrong-password',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'The provided credentials are incorrect.');
    }

    public function test_authenticated_user_route_hides_password_and_logout_revokes_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-token');

        $this->withToken($token->plainTextToken)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.email', $user->email);

        $this->assertArrayNotHasKey(
            'password',
            $this->getJson('/api/user')->json('data')
        );

        $this->withToken($token->plainTextToken)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('data', null);

        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $token->accessToken->id,
        ]);
    }

    public function test_profile_can_update_details_and_password_with_current_password(): void
    {
        $user = User::factory()->create([
            'email' => 'listener@example.com',
            'password' => 'password123',
        ]);
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->putJson('/api/profile', [
                'name' => 'Updated Listener',
                'email' => 'listener@example.com',
                'current_password' => 'password123',
                'password' => 'new-password123',
                'password_confirmation' => 'new-password123',
            ])
            ->assertOk()
            ->assertJsonPath('data.user.name', 'Updated Listener');

        $this->assertTrue(Hash::check('new-password123', $user->fresh()->password));
    }

    public function test_profile_rejects_another_users_email_and_incorrect_current_password(): void
    {
        $user = User::factory()->create(['password' => 'password123']);
        $otherUser = User::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->putJson('/api/profile', [
                'name' => $user->name,
                'email' => $user->email,
                'current_password' => 'incorrect-password',
                'password' => 'new-password123',
                'password_confirmation' => 'new-password123',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('current_password');

        $this->withToken($token)
            ->putJson('/api/profile', [
                'name' => $user->name,
                'email' => $otherUser->email,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }
}
