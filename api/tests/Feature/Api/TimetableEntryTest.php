<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Database\Factories\TimetableEntryFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TimetableEntryTest extends TestCase
{
    use DatabaseTransactions;

    private const ENTRIES_URL = '/api/me/entries';

    // 01 自分の時間割に授業を登録する
    public function test_自分の時間割に授業を登録できる(): void
    {
        $student = User::factory()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        $this->actingAs($student, 'sanctum')
            ->postJson(self::ENTRIES_URL, [
                'course_id' => $course->id,
            ])
            ->assertStatus(201);

        $this->assertDatabaseHas('timetable_entries', [
            'user_id' => $student->id,
            'course_id' => $course->id,
        ]);
    }

    // 02 自分の時間割から授業を削除する
    public function test_自分の時間割から授業を削除できる(): void
    {
        $student = User::factory()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        $entry = TimetableEntryFactory::new()->create([
            'user_id' => $student->id,
            'course_id' => $course->id,
        ]);

        $this->actingAs($student, 'sanctum')
            ->deleteJson(self::ENTRIES_URL . '/' . $entry->id)
            ->assertStatus(204);

        $this->assertDatabaseMissing('timetable_entries', [
            'id' => $entry->id,
        ]);
    }

    // 03 他人の時間割は削除できない
    public function test_他人の時間割を削除できない(): void
    {
        $studentA = User::factory()->create();
        $studentB = User::factory()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        // 学生Bの時間割を作る
        $entry = TimetableEntryFactory::new()->create([
            'user_id' => $studentB->id,
            'course_id' => $course->id,
        ]);

        // 学生Aが学生Bの時間割を削除しようとする
        $response = $this->actingAs($studentA, 'sanctum')
            ->deleteJson(self::ENTRIES_URL . '/' . $entry->id);

        $this->assertContains(
            $response->status(),
            [403, 404]
        );

        // 学生Bの時間割が残っていることを確認
        $this->assertDatabaseHas('timetable_entries', [
            'id' => $entry->id,
            'user_id' => $studentB->id,
            'course_id' => $course->id,
        ]);
    }

    // 04 自分の時間割だけを取得する
    public function test_自分の時間割だけを取得できる(): void
    {
        $studentA = User::factory()->create();
        $studentB = User::factory()->create();

        $courseA = Course::where('code', 'CS101')
            ->firstOrFail();

        $courseB = Course::where('code', '!=', 'CS101')
            ->firstOrFail();

        // 学生Aの時間割
        TimetableEntryFactory::new()->create([
            'user_id' => $studentA->id,
            'course_id' => $courseA->id,
        ]);

        // 学生Bの時間割
        TimetableEntryFactory::new()->create([
            'user_id' => $studentB->id,
            'course_id' => $courseB->id,
        ]);

        // 学生Aとして時間割を取得
        $this->actingAs($studentA, 'sanctum')
            ->getJson(self::ENTRIES_URL)
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonFragment([
                'code' => $courseA->code,
            ])
            ->assertJsonMissing([
                'code' => $courseB->code,
            ]);
    }

    // 05 同じ授業を二重登録できない
    public function test_同じ授業を二重登録できない(): void
    {
        $student = User::factory()->create();

        $course = Course::where('code', 'CS101')
            ->firstOrFail();

        // すでに登録されている授業を用意
        TimetableEntryFactory::new()->create([
            'user_id' => $student->id,
            'course_id' => $course->id,
        ]);

        // 同じ授業をもう一度登録する
        $this->actingAs($student, 'sanctum')
            ->postJson(self::ENTRIES_URL, [
                'course_id' => $course->id,
            ])
            ->assertStatus(422);

        // 同じ授業が1件しか存在しないことを確認
        $count = DB::table('timetable_entries')
            ->where('user_id', $student->id)
            ->where('course_id', $course->id)
            ->count();

        $this->assertEquals(1, $count);
    }

    // 06 未ログインでは時間割を取得できない
    public function test_未ログインでは時間割を取得できない(): void
    {
        $this->getJson(self::ENTRIES_URL)
            ->assertStatus(401);
    }
}