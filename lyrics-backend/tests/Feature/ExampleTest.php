<?php

namespace Tests\Feature;

// use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    /**
     * A basic test example.
     */
    public function test_the_application_returns_a_successful_response(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
    }

    public function test_api_ping_returns_a_success_message_without_an_accept_header(): void
    {
        $this->call('GET', '/api/ping', [], [], [], ['HTTP_ACCEPT' => ''])
            ->assertOk()
            ->assertExactJson(['message' => 'LyriSync API is running']);
    }

    public function test_unauthenticated_api_errors_are_json_without_an_accept_header(): void
    {
        $this->call('GET', '/api/user', [], [], [], ['HTTP_ACCEPT' => ''])
            ->assertUnauthorized()
            ->assertExactJson([
                'message' => 'Unauthenticated.',
                'data' => null,
            ]);
    }

    public function test_api_not_found_errors_are_json_without_an_accept_header(): void
    {
        $this->call('GET', '/api/does-not-exist', [], [], [], ['HTTP_ACCEPT' => ''])
            ->assertNotFound()
            ->assertExactJson([
                'message' => 'Not found.',
                'data' => null,
            ]);
    }

    public function test_api_cors_allows_expo_development_origins(): void
    {
        $this->call('OPTIONS', '/api/ping', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:8081',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
        ])
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', '*');
    }
}
