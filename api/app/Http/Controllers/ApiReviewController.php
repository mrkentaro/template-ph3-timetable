<?php

namespace App\Http\Controllers;

use App\Http\Resources\ReviewResource;
use App\Models\Course;
use App\Models\Review;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class ApiReviewController extends Controller
{
    public function store(Request $request, Course $course)
    {
        $user = $request->user();

        // ① 受講が承認されているか確認
        $approved = $user->entries()
            ->where('course_id', $course->id)
            ->where('status', 'approved')
            ->exists();

        abort_unless($approved, 403);

        // ② 本文を確認
        $validated = $request->validate(
            [
                'body' => ['required', 'string', 'max:500'],
            ],
            [
                'body.required' => 'レビューを入力してください',
                'body.string' => 'レビューは文字列で入力してください',
                'body.max' => 'レビューは500文字以内で入力してください',
            ]
        );

        // 全角スペースなど、空白だけの本文も拒否する
        if (preg_match('/\A[\s\p{Z}]*\z/u', $validated['body'])) {
            throw ValidationException::withMessages([
                'body' => ['レビューを入力してください'],
            ]);
        }

        // ③ すでにレビューを書いていないか確認
        $alreadyReviewed = $user->reviews()
            ->where('course_id', $course->id)
            ->exists();

        if ($alreadyReviewed) {
            throw ValidationException::withMessages([
                'body' => ['この授業にはもうレビューを書いています'],
            ]);
        }

        // ④ DBにレビューを保存
        try {
            $review = $user->reviews()->create([
                'course_id' => $course->id,
                'body' => $validated['body'],
            ]);
        } catch (UniqueConstraintViolationException $e) {
            throw ValidationException::withMessages([
                'body' => ['この授業にはもうレビューを書いています'],
            ]);
        }

        // ⑤ 保存したレビューをJSONで返す
        $review->load('user');

        return (new ReviewResource($review))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(Request $request, Review $review)
    {
        // ⑥ 本人、教務課、または同じ学部の職員か確認
        Gate::authorize('delete', $review);

        // ⑦ レビューを削除
        $review->delete();

        return response()->noContent();
    }
}
