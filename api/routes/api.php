<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ApiCourseController;
use App\Http\Controllers\ApiCourseExportController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MeEntryController;
use App\Http\Controllers\ApiReviewController;
// ここに書いたルートは、URLの頭に /api が付く
// W5：授業一覧
Route::get('/courses', [ApiCourseController::class, 'index']);

// W5：授業詳細
Route::get('/courses/{course}', [ApiCourseController::class, 'show'])
    ->whereNumber('course');
Route::post('/login', [
    AuthController::class, 'login'
]);

Route::middleware('auth:sanctum')->group(function () {

    Route::get('/user', [
        AuthController::class, 'user'
    ]);

    Route::post('/logout', [
        AuthController::class, 'logout'
    ]);

    Route::get('/me/entries', [
        MeEntryController::class, 'index'
    ]);

    Route::post('/me/entries', [
        MeEntryController::class, 'store'
    ]);

    Route::delete('/me/entries/{id}', [
        MeEntryController::class, 'destroy'
    ]);
    // 要望4：教務課向け時間割CSV出力
    Route::get('/courses/export', ApiCourseExportController::class);

    Route::post('/courses', [ApiCourseController::class, 'store']);

    // W8：授業更新
    Route::patch('/courses/{course}', [ApiCourseController::class, 'update'])
        ->whereNumber('course');
    // W12：レビュー投稿
Route::post('/courses/{course}/reviews', [
    ApiReviewController::class, 'store'
])->whereNumber('course');

// W12：レビュー削除
Route::delete('/reviews/{review}', [
    ApiReviewController::class, 'destroy'
])->whereNumber('review');
});
