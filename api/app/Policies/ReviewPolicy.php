<?php

namespace App\Policies;

use App\Models\Review;
use App\Models\User;

class ReviewPolicy
{
    // 投稿者本人、教務課、または授業と同じ学部の職員が削除できる
    public function delete(User $user, Review $review): bool
    {
        return $user->id == $review->user_id
            || $user->can('manage', $review->course);
    }
}
