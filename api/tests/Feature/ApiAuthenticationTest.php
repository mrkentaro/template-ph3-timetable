<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class ApiAuthenticationTest extends TestCase
{
    use DatabaseTransactions;

    private array $rateLimitKeys = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost:5173');
    }

    protected function tearDown(): void
    {
        foreach ($this->rateLimitKeys as $key) {
            RateLimiter::clear($key);
        }

        parent::tearDown();
    }

    private function createLoginUser(string $email): User
    {
        $this->rateLimitKeys[] = strtolower($email).'|127.0.0.1';

        return User::factory()->create([
            'email' => $email,
            'password' => 'correct-password',
        ]);
    }

    public function test_api_userは職員フラグをbooleanで返す(): void
    {
        $admin = User::factory()->admin()->create();
        $student = User::factory()->create();

        $this->actingAs($admin)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('is_admin', true);

        $this->actingAs($student)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('is_admin', false);
    }

    public function test_5回失敗した後は正しいパスワードでも429になる(): void
    {
        $user = $this->createLoginUser('limited@example.com');

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertStatus(429);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'correct-password',
        ])->assertStatus(429);
    }

    public function test_成功すると失敗回数がリセットされる(): void
    {
        $user = $this->createLoginUser('reset@example.com');

        for ($attempt = 1; $attempt <= 4; $attempt++) {
            $this->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'correct-password',
        ])->assertOk();

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }
    }

    public function test_60秒を過ぎると再びログインできる(): void
    {
        $user = $this->createLoginUser('expired@example.com');

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }

        $this->travel(61)->seconds();

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'correct-password',
        ])->assertOk();
    }
}
