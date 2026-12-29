<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Tests\TestCase;

class RoutingTest extends TestCase
{
    use LazilyRefreshDatabase;

    public function test_spa_routes_and_client_fallbacks_serve_the_app_shell(): void
    {
        $this->withoutVite();

        foreach (['/', '/courses', '/courses/1', '/lessons/1', '/challenges/1', '/profile', '/login', '/arbitrary/client/path'] as $path) {
            $this->get($path)
                ->assertOk()
                ->assertViewIs('app');
        }
    }

    public function test_non_numeric_api_ids_return_a_clean_json_not_found_response(): void
    {
        $user = User::factory()->create();

        foreach (['/api/challenges/not-a-number', '/api/lessons/not-a-number', '/api/submissions/not-a-number'] as $path) {
            $this->actingAs($user)
                ->getJson($path)
                ->assertNotFound()
                ->assertJsonPath('error_code', 'not_found')
                ->assertJsonPath('message', 'The requested resource was not found.');
        }
    }

    public function test_unknown_api_routes_return_json_not_found_instead_of_the_spa_shell(): void
    {
        $this->withoutVite();

        foreach (['/api', '/api/', '/api/unknown-route'] as $path) {
            $this->getJson($path)
                ->assertNotFound()
                ->assertJsonPath('error_code', 'not_found')
                ->assertJsonPath('message', 'The requested resource was not found.');

            $this->get($path)
                ->assertNotFound()
                ->assertHeader('content-type', 'application/json')
                ->assertJsonPath('error_code', 'not_found');
        }
    }

    public function test_missing_models_return_friendly_not_found_messages(): void
    {
        $user = User::factory()->create();

        $this->getJson('/api/courses/999999')
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Course not found.');

        $this->actingAs($user);

        $this->getJson('/api/lessons/999999')
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Lesson not found.');

        $this->getJson('/api/challenges/999999')
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Quest not found.');

        $this->getJson('/api/submissions/999999')
            ->assertNotFound()
            ->assertJsonPath('error_code', 'not_found')
            ->assertJsonPath('message', 'Submission not found.');
    }
}
