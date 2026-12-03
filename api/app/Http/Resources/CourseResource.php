<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'teacher' => $this->teacher,
            'day' => $this->day,
            'period' => $this->period,
            'room' => $this->room,
            'credits' => $this->credits,
            'required' => (bool) $this->required,
            'department' => [
                'id' => $this->department_id,
                'code' => $this->department->code,
                'name' => $this->department->name,
            ],

            'tags' => $this->whenLoaded(
                'tags',
                fn () => $this->tags->pluck('name')
            ),

            'reviews' => ReviewResource::collection(
                $this->whenLoaded('reviews')
            ),
            // W12：レビューを書けるかどうか
            'review_permission' => $this->whenLoaded(
                'reviews',
                fn () => $this->reviewPermission($request)
            ),
        ];
    }

    private function reviewPermission(Request $request): string
    {
        // ① ログインしているか確認
        $user = $request->user('sanctum');

        if (! $user) {
            return 'guest';
        }

        // ② 受講が承認されているか確認
        $approved = $user->entries()
            ->where('course_id', $this->id)
            ->where('status', 'approved')
            ->exists();

        if (! $approved) {
            return 'not_approved';
        }

        // ③ すでにレビューを書いていないか確認
        $alreadyReviewed = $this->reviews->contains(
            fn ($review) => $review->user_id == $user->id
        );

        if ($alreadyReviewed) {
            return 'already_reviewed';
        }

        // ④ すべての条件を満たせば投稿できる
        return 'allowed';
    }
}
