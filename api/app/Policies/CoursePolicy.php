<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Department;
use App\Models\User;

class CoursePolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return false;
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Course $course): bool
    {
        return false;
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        return $user->is_admin === true || $this->isFacultyStaff($user);
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Course $course): bool
    {
        return $this->manage($user, $course);
    }

    public function manage(User $user, Course $course): bool
    {
        if ($user->is_admin === true) {
            return true;
        }

        return $this->isFacultyStaff($user)
            && $user->department_id === $course->department_id;
    }

    /**
     * 教務課の職員だけが、授業一覧を外部連携用CSVとして取得できる。
     */
    public function export(User $user): bool
    {
        return $user->is_admin === true;
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Course $course): bool
    {
        return false;
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Course $course): bool
    {
        return false;
    }

    /**
     * Determine whether the user can permanently delete the model.
     */
    public function forceDelete(User $user, Course $course): bool
    {
        return false;
    }

    private function isFacultyStaff(User $user): bool
    {
        return $user->department_id !== null
            && $user->department?->code !== Department::GENERAL;
    }
}
