<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Department;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CourseManagementTest extends TestCase
{
    use DatabaseTransactions;

    private function courseData(array $overrides = []): array
    {
        $room = null;
        $day = null;
        $period = null;

        foreach (DB::table('rooms')->orderBy('code')->pluck('code') as $roomCode) {
            for ($candidateDay = 1; $candidateDay <= 5; $candidateDay++) {
                for ($candidatePeriod = 1; $candidatePeriod <= 6; $candidatePeriod++) {
                    $occupied = Course::where('room', $roomCode)
                        ->where('day', $candidateDay)
                        ->where('period', $candidatePeriod)
                        ->exists();

                    if (! $occupied) {
                        $room = $roomCode;
                        $day = $candidateDay;
                        $period = $candidatePeriod;
                        break 3;
                    }
                }
            }
        }

        $this->assertNotNull($room, '空いている教室・曜日・時限が必要です。');

        return array_merge([
            'code' => 'WT901',
            'name' => 'W10確認用授業',
            'teacher' => '確認 教員',
            'day' => $day,
            'period' => $period,
            'room' => $room,
            'credits' => 2,
            'required' => false,
            'department_id' => Department::where('code', Department::GENERAL)->value('id'),
        ], $overrides);
    }

    public function test_未ログインでは授業を登録も更新もできない(): void
    {
        $course = Course::create($this->courseData(['code' => 'WT902']));
        $before = Course::count();

        $this->postJson('/api/courses', $this->courseData())
            ->assertUnauthorized();
        $this->patchJson("/api/courses/{$course->id}", ['name' => '変更後'])
            ->assertUnauthorized();

        $this->assertSame($before, Course::count());
        $this->assertSame('W10確認用授業', $course->fresh()->name);
    }

    public function test_学生は正しい入力でも不正な入力でも登録できない(): void
    {
        $student = User::factory()->create();
        $before = Course::count();

        $this->actingAs($student)
            ->postJson('/api/courses', $this->courseData())
            ->assertForbidden();
        $this->actingAs($student)
            ->postJson('/api/courses', ['teacher' => str_repeat('あ', 51)])
            ->assertForbidden();

        $this->assertSame($before, Course::count());
        $this->assertDatabaseMissing('courses', ['code' => 'WT901']);
    }

    public function test_学生は正しい入力でも不正な入力でも更新できない(): void
    {
        $student = User::factory()->create();
        $course = Course::create($this->courseData(['code' => 'WT903']));

        $this->actingAs($student)
            ->patchJson("/api/courses/{$course->id}", ['name' => '変更後'])
            ->assertForbidden();
        $this->actingAs($student)
            ->patchJson("/api/courses/{$course->id}", ['teacher' => str_repeat('あ', 51)])
            ->assertForbidden();

        $course->refresh();
        $this->assertSame('W10確認用授業', $course->name);
        $this->assertSame('確認 教員', $course->teacher);
    }

    public function test_職員は授業を登録して更新できる(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)
            ->postJson('/api/courses', $this->courseData());

        $response->assertCreated();
        $courseId = $response->json('data.id');
        $this->assertDatabaseHas('courses', [
            'id' => $courseId,
            'code' => 'WT901',
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/courses/{$courseId}", ['name' => '更新済み授業'])
            ->assertOk();
        $this->assertDatabaseHas('courses', [
            'id' => $courseId,
            'name' => '更新済み授業',
        ]);
    }

    public function test_新しく追加した職員も授業を登録できる(): void
    {
        $anotherAdmin = User::factory()->create([
            'email' => 'another-admin@example.com',
            'is_admin' => true,
        ]);

        $this->actingAs($anotherAdmin)
            ->postJson('/api/courses', $this->courseData(['code' => 'WT904']))
            ->assertCreated();
    }

    public function test_職員の不正な入力は422になる(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->postJson('/api/courses', ['name' => '不足した入力'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code', 'day', 'period', 'room', 'credits', 'required']);
    }

    public function test_担当教員名は50文字とnullを許可し51文字を拒否する(): void
    {
        $admin = User::factory()->admin()->create();

        $created = $this->actingAs($admin)
            ->postJson('/api/courses', $this->courseData([
                'code' => 'WT905',
                'teacher' => str_repeat('あ', 50),
            ]))
            ->assertCreated();

        $courseId = $created->json('data.id');

        $this->actingAs($admin)
            ->patchJson("/api/courses/{$courseId}", ['teacher' => null])
            ->assertOk()
            ->assertJsonPath('data.teacher', null);

        $this->actingAs($admin)
            ->patchJson("/api/courses/{$courseId}", ['teacher' => str_repeat('あ', 51)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('teacher');
    }
}
