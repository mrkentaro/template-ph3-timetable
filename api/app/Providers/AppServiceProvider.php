<?php

namespace App\Providers;

use App\Models\Course;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // 教務課または学部職員が承認画面を開ける。授業単位の確認はCoursePolicyで行う
        Gate::define('decide-enrollments', function (User $user) {
            return $user->can('create', Course::class);
        });
    }
}
