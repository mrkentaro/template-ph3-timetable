<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class CourseAuthorizationTest extends TestCase
{
    use DatabaseTransactions;

    // 正常に登録できる授業データを用意する
    private function validCourse(): array
    {
        $data = [
            'code' => 'ZZ999',
            'name' => '認可テスト用授業',
            'teacher' => 'テスト先生',
            'day' => 1,
            'period' => 1,
            'room' => 'J201',
            'credits' => 2,
            'required' => true,
        ];

        // 初期データと重複しないコマを探す
        for ($day = 1; $day <= 5; $day++) {
            for ($period = 1; $period <= 5; $period++) {
                $exists = Course::where('room', 'J201')
                    ->where('day', $day)
                    ->where('period', $period)
                    ->exists();

                if (!$exists) {
                    $data['day'] = $day;
                    $data['period'] = $period;

                    return $data;
                }
            }
        }

        $this->fail('テストに使える空きコマがありません');
    }

    public function test_学生は授業を登録できない(): void
    {
        $student = User::factory()->create();
        $data = $this->validCourse();

        $this->actingAs($student, 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertStatus(403);

        $this->assertDatabaseMissing('courses', [
            'code' => $data['code'],
        ]);
    }

    public function test_職員は授業を登録できる(): void
    {
        $staff = User::factory()->admin()->create();
        $data = $this->validCourse();

        $this->actingAs($staff, 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertStatus(201)
            ->assertJsonPath('data.code', $data['code']);

        $this->assertDatabaseHas('courses', [
            'code' => $data['code'],
            'name' => $data['name'],
        ]);
    }

    public function test_未ログインでは授業を登録できない(): void
    {
        $data = $this->validCourse();

        $this->postJson('/api/courses', $data)
            ->assertStatus(401);

        $this->assertDatabaseMissing('courses', [
            'code' => $data['code'],
        ]);
    }

    public function test_学生は授業を更新できない(): void
    {
        $student = User::factory()->create();
        $course = Course::where('code', 'CS101')->firstOrFail();

        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'name' => '変更後の授業名',
            ])
            ->assertStatus(403);

        $this->assertSame(
            $course->name,
            $course->fresh()->name
        );
    }

    public function test_職員は授業を更新できる(): void
    {
        $staff = User::factory()->admin()->create();
        $course = Course::where('code', 'CS101')->firstOrFail();

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'name' => '変更後の授業名',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.name', '変更後の授業名');

        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'name' => '変更後の授業名',
        ]);
    }

    public function test_未ログインでは授業を更新できない(): void
    {
        $course = Course::where('code', 'CS101')->firstOrFail();

        $this->patchJson("/api/courses/{$course->id}", [
            'name' => '変更後の授業名',
        ])
            ->assertStatus(401);

        $this->assertSame(
            $course->name,
            $course->fresh()->name
        );
    }
}