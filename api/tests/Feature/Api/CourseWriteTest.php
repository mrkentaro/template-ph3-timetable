<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Database\Factories\CourseFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class CourseWriteTest extends TestCase
{
    use DatabaseTransactions;

    // 正常な授業データを用意する
    private function validCourse(): array
    {
        for ($day = 1; $day <= 5; $day++) {
            for ($period = 1; $period <= 5; $period++) {

                $exists = Course::where('room', 'J201')
                    ->where('day', $day)
                    ->where('period', $period)
                    ->exists();

                if (!$exists) {
                    return [
                        'code' => 'ZZ998',
                        'name' => 'テスト授業',
                        'teacher' => 'テスト教員',
                        'day' => $day,
                        'period' => $period,
                        'room' => 'J201',
                        'credits' => 2,
                        'required' => false,
                    ];
                }
            }
        }

        throw new \RuntimeException(
            '空いている教室・曜日・時限がありません'
        );
    }

    // 不正なデータを送ったときの共通処理
    private function assertInvalidCourse(
        string $field,
        mixed $value
    ): void {
        $staff = User::factory()->admin()->create();

        $data = $this->validCourse();
        $data[$field] = $value;

        $before = Course::count();

        $this->actingAs($staff, 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertStatus(422)
            ->assertJsonValidationErrors([$field]);

        $this->assertDatabaseCount('courses', $before);
    }

    // 01 授業名が空の場合
    public function test_授業名が空なら登録できない(): void
    {
        $this->assertInvalidCourse('name', '');
    }

    // 02 授業コードが空の場合
    public function test_授業コードが空なら登録できない(): void
    {
        $this->assertInvalidCourse('code', '');
    }

    // 03 授業名が長すぎる場合
    public function test_授業名が長すぎると登録できない(): void
    {
        $this->assertInvalidCourse(
            'name',
            str_repeat('あ', 1000)
        );
    }

    // 04 授業コードが長すぎる場合
    public function test_授業コードが長すぎると登録できない(): void
    {
        $this->assertInvalidCourse(
            'code',
            str_repeat('A', 1000)
        );
    }

    // 05 曜日が範囲外の場合
    public function test_曜日が範囲外なら登録できない(): void
    {
        $this->assertInvalidCourse('day', 0);
    }

    // 06 時限が範囲外の場合
    public function test_時限が範囲外なら登録できない(): void
    {
        $this->assertInvalidCourse('period', 0);
    }

    // 07 単位数が範囲外の場合
    public function test_単位数が範囲外なら登録できない(): void
    {
        $this->assertInvalidCourse('credits', 999);
    }

    // 08 単位数が数値ではない場合
    public function test_単位数が文字列なら登録できない(): void
    {
        $this->assertInvalidCourse('credits', 'abc');
    }

    // 09 必修かどうかが真偽値ではない場合
    public function test_必修の値が不正なら登録できない(): void
    {
        $this->assertInvalidCourse('required', 'abc');
    }

    // 10 存在しない教室の場合
    public function test_存在しない教室には登録できない(): void
    {
        $this->assertInvalidCourse('room', 'Z999');
    }

    // 11 授業コードが重複している場合
    public function test_同じ授業コードは登録できない(): void
    {
        $this->assertInvalidCourse('code', 'CS101');
    }

    // 12 教室・曜日・時限が重複している場合
    public function test_同じ教室と曜日と時限には登録できない(): void
    {
        $staff = User::factory()->admin()->create();

        $existing = Course::where('code', 'CS101')
            ->firstOrFail();

        $data = $this->validCourse();

        $data['room'] = $existing->room;
        $data['day'] = $existing->day;
        $data['period'] = $existing->period;

        $before = Course::count();

        $this->actingAs($staff, 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['room']);

        $this->assertDatabaseCount('courses', $before);
    }

    // 13 正常な授業データの場合
    public function test_正常なデータなら授業を登録できる(): void
    {
        $staff = User::factory()->admin()->create();

        $data = $this->validCourse();

        $before = Course::count();

        $this->actingAs($staff, 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertStatus(201)
            ->assertJsonPath('data.code', $data['code']);

        $this->assertDatabaseCount('courses', $before + 1);

        $this->assertDatabaseHas('courses', [
            'code' => $data['code'],
            'name' => $data['name'],
            'room' => $data['room'],
            'day' => $data['day'],
            'period' => $data['period'],
        ]);
    }

    // 14 自分自身との重複は許可される
    public function test_自分自身との重複では更新が拒否されない(): void
    {
        $staff = User::factory()->admin()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'code' => $course->code,
                'name' => '更新後の授業名',
                'room' => $course->room,
                'day' => $course->day,
                'period' => $course->period,
            ])
            ->assertStatus(200);

        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'name' => '更新後の授業名',
        ]);
    }

    // 15 他の授業と教室・曜日・時限が重複する更新
    public function test_他の授業と重複する更新はできない(): void
    {
        $staff = User::factory()->admin()->create();

        $existing = Course::where('code', 'CS101')
            ->firstOrFail();

        $course = CourseFactory::new()
            ->create($this->validCourse());

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'room' => $existing->room,
                'day' => $existing->day,
                'period' => $existing->period,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['room']);

        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'room' => $course->room,
            'day' => $course->day,
            'period' => $course->period,
        ]);
    }

    // 16 単位数だけを更新する場合
    public function test_単位数だけでも更新できる(): void
    {
        $staff = User::factory()->admin()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'credits' => 1,
            ])
            ->assertStatus(200);

        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'credits' => 1,
            'name' => $course->name,
            'code' => $course->code,
        ]);
    }

    // 17 不正な単位数に更新する場合
    public function test_不正な単位数には更新できない(): void
    {
        $staff = User::factory()->admin()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'credits' => 'abc',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['credits']);

        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'credits' => $course->credits,
        ]);
    }

    // 18 授業名を空に更新する場合
    public function test_授業名を空には更新できない(): void
    {
        $staff = User::factory()->admin()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", [
                'name' => '',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'name' => $course->name,
        ]);
    }
}