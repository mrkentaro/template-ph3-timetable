<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Department;
use App\Models\Review;
use App\Models\TimetableEntry;
use App\Models\User;
use Database\Factories\CourseFactory;
use Database\Seeders\DepartmentSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class DepartmentPermissionTest extends TestCase
{
    use DatabaseTransactions;

    private function department(string $code): Department
    {
        return Department::where('code', $code)->firstOrFail();
    }

    private function staff(string $code = Department::INFORMATICS): User
    {
        return User::factory()->departmentStaff($code)->create();
    }

    private function course(string $departmentCode, array $attributes = []): Course
    {
        return CourseFactory::new()->create([
            'department_id' => $this->department($departmentCode)->id,
            ...$attributes,
        ]);
    }

    private function entry(Course $course, string $status = 'pending'): TimetableEntry
    {
        $entry = User::factory()->create()->entries()->create([
            'course_id' => $course->id,
        ]);
        $entry->forceFill([
            'status' => $status,
            'decided_at' => $status === 'pending' ? null : now(),
        ])->save();

        return $entry;
    }

    private function review(Course $course): Review
    {
        return User::factory()->create()->reviews()->create([
            'course_id' => $course->id,
            'body' => '学部権限テスト用レビュー',
        ]);
    }

    private function validCourseData(array $overrides = []): array
    {
        $room = DB::table('rooms')->orderBy('code')->value('code');

        for ($day = 1; $day <= 5; $day++) {
            for ($period = 1; $period <= 6; $period++) {
                if (! Course::where(compact('room', 'day', 'period'))->exists()) {
                    return [
                        'code' => 'DP901',
                        'name' => '学部権限テスト用授業',
                        'teacher' => 'テスト教員',
                        'day' => $day,
                        'period' => $period,
                        'room' => $room,
                        'credits' => 2,
                        'required' => false,
                        ...$overrides,
                    ];
                }
            }
        }

        $this->fail('テストに使える空き教室・曜日・時限がありません');
    }

    public function test_情報学部の職員は情報学部の授業を登録できる(): void
    {
        $staff = $this->staff();
        $data = $this->validCourseData();

        $this->actingAs($staff, 'sanctum')->postJson('/api/courses', $data)
            ->assertCreated()
            ->assertJsonPath('data.department.code', Department::INFORMATICS);

        $this->assertDatabaseHas('courses', [
            'code' => $data['code'],
            'department_id' => $staff->department_id,
        ]);
    }

    public function test_情報学部の職員は情報学部の授業を更新できる(): void
    {
        $staff = $this->staff();
        $course = $this->course(Department::INFORMATICS);

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['name' => '更新後'])
            ->assertOk();

        $this->assertSame('更新後', $course->fresh()->name);
    }

    public function test_情報学部の職員は経済学部の授業を更新できない(): void
    {
        $this->assertOtherDepartmentUpdateIsForbidden(Department::ECONOMICS);
    }

    public function test_情報学部の職員は人文学部の授業を更新できない(): void
    {
        $this->assertOtherDepartmentUpdateIsForbidden(Department::HUMANITIES);
    }

    public function test_学部職員は全学共通の授業を更新できない(): void
    {
        $this->assertOtherDepartmentUpdateIsForbidden(Department::GENERAL);
    }

    public function test_学部職員は授業の所属学部を変更できない(): void
    {
        $staff = $this->staff();
        $course = $this->course(Department::INFORMATICS);
        $economicsId = $this->department(Department::ECONOMICS)->id;

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['department_id' => $economicsId])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('department_id');

        $this->assertSame($staff->department_id, $course->fresh()->department_id);
    }

    public function test_異なる学部のプレフィックスでも登録した職員の学部になる(): void
    {
        $staff = $this->staff();
        $data = $this->validCourseData(['code' => 'EC901']);

        $this->actingAs($staff, 'sanctum')->postJson('/api/courses', $data)
            ->assertCreated();

        $this->assertDatabaseHas('courses', [
            'code' => 'EC901',
            'department_id' => $staff->department_id,
        ]);
    }

    public function test_学部職員はリクエストで所属学部を偽装できない(): void
    {
        $staff = $this->staff();
        $data = $this->validCourseData([
            'department_id' => $this->department(Department::ECONOMICS)->id,
        ]);

        $this->actingAs($staff, 'sanctum')->postJson('/api/courses', $data)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('department_id');

        $this->assertDatabaseMissing('courses', ['code' => $data['code']]);
    }

    public function test_学部職員は他学部の履修を承認できない(): void
    {
        $entry = $this->entry($this->course(Department::ECONOMICS));

        $this->actingAs($this->staff())
            ->post("/admin/entries/{$entry->id}/approve")
            ->assertForbidden();

        $this->assertSame('pending', $entry->fresh()->status);
    }

    public function test_学部職員は他学部の履修を却下できない(): void
    {
        $entry = $this->entry($this->course(Department::ECONOMICS));

        $this->actingAs($this->staff())
            ->post("/admin/entries/{$entry->id}/reject")
            ->assertForbidden();

        $this->assertSame('pending', $entry->fresh()->status);
    }

    public function test_学部職員は自学部の履修を承認できる(): void
    {
        $entry = $this->entry($this->course(Department::INFORMATICS));

        $this->actingAs($this->staff())
            ->post("/admin/entries/{$entry->id}/approve")
            ->assertRedirect('/admin/entries');

        $this->assertSame('approved', $entry->fresh()->status);
    }

    public function test_学部職員は自学部の履修を却下できる(): void
    {
        $entry = $this->entry($this->course(Department::INFORMATICS));

        $this->actingAs($this->staff())
            ->post("/admin/entries/{$entry->id}/reject")
            ->assertRedirect('/admin/entries');

        $this->assertSame('rejected', $entry->fresh()->status);
    }

    public function test_学部職員の承認一覧には自学部の履修だけが表示される(): void
    {
        $own = $this->entry($this->course(Department::INFORMATICS, ['name' => '自学部の授業']));
        $other = $this->entry($this->course(Department::ECONOMICS, ['name' => '他学部の授業']));

        $this->actingAs($this->staff())->get('/admin/entries')
            ->assertOk()
            ->assertSee($own->course->name)
            ->assertDontSee($other->course->name);
    }

    public function test_学部職員は他学部のお知らせを作成できない(): void
    {
        Mail::fake();
        $course = $this->course(Department::ECONOMICS);

        $this->actingAs($this->staff())
            ->post("/admin/courses/{$course->id}/announcements", [
                'title' => '他学部', 'body' => '作成禁止',
            ])->assertForbidden();

        $this->assertDatabaseMissing('announcements', ['course_id' => $course->id]);
    }

    public function test_学部職員は自学部のお知らせを作成できる(): void
    {
        Mail::fake();
        $course = $this->course(Department::INFORMATICS);

        $this->actingAs($this->staff())
            ->post("/admin/courses/{$course->id}/announcements", [
                'title' => '自学部', 'body' => '作成できます',
            ])->assertRedirect("/courses/{$course->id}");

        $this->assertDatabaseHas('announcements', [
            'course_id' => $course->id, 'title' => '自学部',
        ]);
    }

    public function test_学部職員は他学部のレビューをAPIから削除できない(): void
    {
        $review = $this->review($this->course(Department::ECONOMICS));

        $this->actingAs($this->staff(), 'sanctum')
            ->deleteJson("/api/reviews/{$review->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('reviews', ['id' => $review->id]);
    }

    public function test_学部職員は自学部のレビューをAPIから削除できる(): void
    {
        $review = $this->review($this->course(Department::INFORMATICS));

        $this->actingAs($this->staff(), 'sanctum')
            ->deleteJson("/api/reviews/{$review->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('reviews', ['id' => $review->id]);
    }

    public function test_学部職員は他学部のレビューをBlade経路から削除できない(): void
    {
        $review = $this->review($this->course(Department::HUMANITIES));

        $this->actingAs($this->staff())
            ->delete("/reviews/{$review->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('reviews', ['id' => $review->id]);
    }

    public function test_学部職員は自学部のレビューをBlade経路から削除できる(): void
    {
        $review = $this->review($this->course(Department::INFORMATICS));

        $this->actingAs($this->staff())
            ->delete("/reviews/{$review->id}")
            ->assertRedirect("/courses/{$review->course_id}");

        $this->assertDatabaseMissing('reviews', ['id' => $review->id]);
    }

    public function test_レビュー投稿者本人は学部に関係なく削除できる(): void
    {
        $course = $this->course(Department::ECONOMICS);
        $author = User::factory()->create();
        $review = $author->reviews()->create([
            'course_id' => $course->id, 'body' => '本人のレビュー',
        ]);

        $this->actingAs($author, 'sanctum')
            ->deleteJson("/api/reviews/{$review->id}")
            ->assertNoContent();
    }

    public function test_教務課はすべての学部の授業を更新できる(): void
    {
        $admin = User::factory()->admin()->create();

        foreach ([Department::INFORMATICS, Department::ECONOMICS, Department::HUMANITIES] as $code) {
            $course = $this->course($code);
            $this->actingAs($admin, 'sanctum')
                ->patchJson("/api/courses/{$course->id}", ['name' => "{$code}更新"])
                ->assertOk();
        }
    }

    public function test_教務課は全学共通の授業を更新できる(): void
    {
        $course = $this->course(Department::GENERAL);

        $this->actingAs(User::factory()->admin()->create(), 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['name' => '全学共通更新'])
            ->assertOk();
    }

    public function test_教務課は所属学部を指定して授業を登録できる(): void
    {
        $department = $this->department(Department::HUMANITIES);
        $data = $this->validCourseData(['department_id' => $department->id]);

        $this->actingAs(User::factory()->admin()->create(), 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertCreated()
            ->assertJsonPath('data.department.code', Department::HUMANITIES);
    }

    public function test_教務課が所属を省略して登録すると全学共通になる(): void
    {
        $data = $this->validCourseData();

        $response = $this->actingAs(User::factory()->admin()->create(), 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertCreated();

        $response->assertJsonPath('data.department.code', Department::GENERAL);
    }

    public function test_学生は職員向け操作を実行できない(): void
    {
        $student = User::factory()->create();
        $course = $this->course(Department::INFORMATICS);
        $entry = $this->entry($course);

        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['name' => '不正更新'])
            ->assertForbidden();
        $this->actingAs($student)
            ->post("/admin/entries/{$entry->id}/approve")
            ->assertForbidden();
        $this->actingAs($student)
            ->post("/admin/courses/{$course->id}/announcements", ['title' => 'x', 'body' => 'x'])
            ->assertForbidden();
    }

    public function test_学部職員は教務課専用CSVを取得できない(): void
    {
        $this->actingAs($this->staff(), 'sanctum')
            ->get('/api/courses/export')
            ->assertForbidden();
    }

    public function test_全学共通所属の一般職員は授業を管理できない(): void
    {
        $generalStaff = User::factory()->departmentStaff(Department::GENERAL)->create();
        $data = $this->validCourseData();

        $this->actingAs($generalStaff, 'sanctum')
            ->postJson('/api/courses', $data)
            ->assertForbidden();
    }

    public function test_各学部の職員アカウントがSeederで作成される(): void
    {
        $this->seed(DepartmentSeeder::class);

        foreach ([
            Department::INFORMATICS => 'informatics.staff@example.com',
            Department::ECONOMICS => 'economics.staff@example.com',
            Department::HUMANITIES => 'humanities.staff@example.com',
        ] as $code => $email) {
            $this->assertDatabaseHas('users', [
                'email' => $email,
                'department_id' => $this->department($code)->id,
                'is_admin' => false,
            ]);
        }
    }

    public function test_既存授業が指定された学部へすべて分類される(): void
    {
        $prefixes = [
            Department::INFORMATICS => ['CS', 'IE', 'DB', 'PG', 'NW', 'DS', 'AL', 'SE', 'UX', 'AI', 'MA', 'LA', 'ST'],
            Department::ECONOMICS => ['EC', 'MK', 'BZ', 'LW'],
            Department::HUMANITIES => ['EN', 'SO', 'HI', 'LI', 'CN', 'PS', 'ART'],
            Department::GENERAL => ['PE', 'CA'],
        ];

        foreach ($prefixes as $departmentCode => $coursePrefixes) {
            $departmentId = $this->department($departmentCode)->id;
            foreach ($coursePrefixes as $prefix) {
                $courses = Course::where('code', 'like', "{$prefix}%")->get();
                $this->assertNotEmpty($courses, "{$prefix}で始まる既存授業がありません");
                foreach ($courses as $course) {
                    $this->assertSame($departmentId, $course->department_id, $course->code);
                }
            }
        }

        $knownPrefixes = collect($prefixes)->flatten();
        $unlistedCourses = Course::all()->reject(
            fn (Course $course) => $knownPrefixes->contains(
                fn (string $prefix) => str_starts_with($course->code, $prefix)
            )
        );
        $generalId = $this->department(Department::GENERAL)->id;
        foreach ($unlistedCourses as $course) {
            $this->assertSame($generalId, $course->department_id, $course->code);
        }
    }

    public function test_分類されていない既存授業が存在しない(): void
    {
        $this->assertSame(0, Course::whereNull('department_id')->count());
    }

    public function test_授業APIは保存された所属学部を返す(): void
    {
        $course = $this->course(Department::HUMANITIES);

        $this->getJson("/api/courses/{$course->id}")
            ->assertOk()
            ->assertJsonPath('data.department.id', $course->department_id)
            ->assertJsonPath('data.department.code', Department::HUMANITIES)
            ->assertJsonPath('data.department.name', '人文学部');
    }

    private function assertOtherDepartmentUpdateIsForbidden(string $departmentCode): void
    {
        $course = $this->course($departmentCode);
        $originalName = $course->name;

        $this->actingAs($this->staff(), 'sanctum')
            ->patchJson("/api/courses/{$course->id}", ['name' => '変更禁止'])
            ->assertForbidden();

        $this->assertSame($originalName, $course->fresh()->name);
    }
}
