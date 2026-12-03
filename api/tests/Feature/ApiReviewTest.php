<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Department;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class ApiReviewTest extends TestCase
{
    use DatabaseTransactions;

    // テスト用の授業を用意する
    private function course(): Course
    {
        $course = Course::where('code', 'CS101')->first();

        if ($course) {
            return $course;
        }

        $course = new Course;

        $course->forceFill([
            'code' => 'CS101',
            'name' => 'プログラミング入門',
            'teacher' => '前田 光',
            'day' => 1,
            'period' => 1,
            'room' => 'J201',
            'credits' => 2,
            'required' => true,
            'department_id' => Department::where('code', Department::INFORMATICS)->value('id'),
        ])->save();

        return $course;
    }

    // 指定した申請状態の学生を作る
    private function student(
        Course $course,
        ?string $status = 'approved'
    ): User {
        $user = User::factory()->create();

        if ($status !== null) {
            $entry = $user->entries()->make([
                'course_id' => $course->id,
            ]);

            $entry->forceFill([
                'status' => $status,
                'decided_at' => $status === 'pending'
                    ? null
                    : now(),
            ])->save();
        }

        return $user;
    }

    // 01：承認された学生は投稿できる
    public function test_approved_student_can_create_review(): void
    {
        $course = $this->course();
        $user = $this->student($course);

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => '分かりやすい授業でした',
        ])
            ->assertCreated()
            ->assertJsonPath('data.body', '分かりやすい授業でした')
            ->assertJsonPath('data.author', $user->name);

        $this->assertDatabaseHas('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'body' => '分かりやすい授業でした',
        ]);
    }

    // 02：申請中の学生は投稿できない
    public function test_pending_student_cannot_create_review(): void
    {
        $course = $this->course();
        $user = $this->student($course, 'pending');

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => 'テスト',
        ])->assertForbidden();

        $this->assertDatabaseMissing('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
        ]);
    }

    // 03：却下された学生は投稿できない
    public function test_rejected_student_cannot_create_review(): void
    {
        $course = $this->course();
        $user = $this->student($course, 'rejected');

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => 'テスト',
        ])->assertForbidden();

        $this->assertDatabaseMissing('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
        ]);
    }

    // 04：申請していない学生は投稿できない
    public function test_student_without_entry_cannot_create_review(): void
    {
        $course = $this->course();
        $user = $this->student($course, null);

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => 'テスト',
        ])->assertForbidden();

        $this->assertDatabaseMissing('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
        ]);
    }

    // 05：未ログインでは投稿できない
    public function test_guest_cannot_create_review(): void
    {
        $course = $this->course();

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => '未ログイン投稿テスト',
        ])->assertUnauthorized();

        $this->assertDatabaseMissing('reviews', [
            'course_id' => $course->id,
            'body' => '未ログイン投稿テスト',
        ]);
    }

    // 06：同じ授業に2件投稿できない
    public function test_duplicate_review_is_rejected(): void
    {
        $course = $this->course();
        $user = $this->student($course);

        $this->actingAs($user);

        $url = "/api/courses/{$course->id}/reviews";

        $this->postJson($url, [
            'body' => '1回目のレビュー',
        ])->assertCreated();

        $this->postJson($url, [
            'body' => '2回目のレビュー',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('body');

        $this->assertSame(
            1,
            $user->reviews()
                ->where('course_id', $course->id)
                ->count()
        );
    }

    // 07：1文字なら投稿できる
    public function test_body_with_one_character_is_accepted(): void
    {
        $course = $this->course();
        $user = $this->student($course);

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => 'あ',
        ])->assertCreated();

        $this->assertDatabaseHas('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'body' => 'あ',
        ]);
    }

    // 08：500文字なら投稿できる
    public function test_body_with_500_characters_is_accepted(): void
    {
        $course = $this->course();
        $user = $this->student($course);
        $body = str_repeat('あ', 500);

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => $body,
        ])->assertCreated();

        $this->assertDatabaseHas('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
            'body' => $body,
        ]);
    }

    // 09：501文字は投稿できない
    public function test_body_with_501_characters_is_rejected(): void
    {
        $course = $this->course();
        $user = $this->student($course);

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => str_repeat('あ', 501),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('body');

        $this->assertDatabaseMissing('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
        ]);
    }

    // 10：空の本文は投稿できない
    public function test_empty_body_is_rejected(): void
    {
        $course = $this->course();
        $user = $this->student($course);

        $this->actingAs($user);

        $this->postJson("/api/courses/{$course->id}/reviews", [
            'body' => '',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('body');

        $this->assertDatabaseMissing('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
        ]);
    }

    // 11：空白だけの本文は投稿できない
    public function test_blank_body_is_rejected(): void
    {
        $course = $this->course();
        $user = $this->student($course);

        $this->actingAs($user);

        // 半角スペース・全角スペース・改行を確認する
        foreach (['   ', '　　', "\n\t"] as $body) {
            $this->postJson("/api/courses/{$course->id}/reviews", [
                'body' => $body,
            ])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('body');
        }

        $this->assertDatabaseMissing('reviews', [
            'user_id' => $user->id,
            'course_id' => $course->id,
        ]);
    }

    // 12：本人なら削除できる
    public function test_author_can_delete_review(): void
    {
        $course = $this->course();
        $user = $this->student($course);

        $review = $user->reviews()->create([
            'course_id' => $course->id,
            'body' => '削除テスト',
        ]);

        $this->actingAs($user);

        $this->deleteJson("/api/reviews/{$review->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('reviews', [
            'id' => $review->id,
        ]);
    }

    // 13：他人のレビューは削除できない
    public function test_other_student_cannot_delete_review(): void
    {
        $course = $this->course();
        $author = $this->student($course);
        $other = $this->student($course);

        $review = $author->reviews()->create([
            'course_id' => $course->id,
            'body' => '他人のレビュー',
        ]);

        $this->actingAs($other);

        $this->deleteJson("/api/reviews/{$review->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('reviews', [
            'id' => $review->id,
        ]);
    }

    // 14：職員なら他人のレビューも削除できる
    public function test_admin_can_delete_review(): void
    {
        $course = $this->course();
        $author = $this->student($course);

        $admin = User::factory()->create([
            'is_admin' => true,
        ]);

        $review = $author->reviews()->create([
            'course_id' => $course->id,
            'body' => '職員による削除テスト',
        ]);

        $this->actingAs($admin);

        $this->deleteJson("/api/reviews/{$review->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('reviews', [
            'id' => $review->id,
        ]);
    }

    // 15：未ログインでは削除できない
    public function test_guest_cannot_delete_review(): void
    {
        $course = $this->course();
        $author = $this->student($course);

        $review = $author->reviews()->create([
            'course_id' => $course->id,
            'body' => '削除禁止テスト',
        ]);

        $this->deleteJson("/api/reviews/{$review->id}")
            ->assertUnauthorized();

        $this->assertDatabaseHas('reviews', [
            'id' => $review->id,
        ]);
    }

    // 16：授業詳細に正しい投稿権限が返る
    public function test_course_detail_returns_review_permission(): void
    {
        $course = $this->course();
        $user = $this->student($course, 'pending');
        $url = "/api/courses/{$course->id}";

        // 未ログイン
        $this->getJson($url)
            ->assertOk()
            ->assertJsonPath('data.review_permission', 'guest');

        $this->actingAs($user);

        // 申請中
        $this->getJson($url)
            ->assertOk()
            ->assertJsonPath('data.review_permission', 'not_approved');

        // 承認済みに変更する
        $user->entries()
            ->where('course_id', $course->id)
            ->update([
                'status' => 'approved',
                'decided_at' => now(),
            ]);

        $this->getJson($url)
            ->assertOk()
            ->assertJsonPath('data.review_permission', 'allowed');

        // レビューを書いた状態にする
        $user->reviews()->create([
            'course_id' => $course->id,
            'body' => '投稿済みの確認',
        ]);

        $this->getJson($url)
            ->assertOk()
            ->assertJsonPath('data.review_permission', 'already_reviewed');
    }
}
