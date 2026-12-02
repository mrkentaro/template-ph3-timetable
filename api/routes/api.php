<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ApiCourseController;

// ここに書いたルートは、URLの頭に /api が付く

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// W5：授業一覧
Route::get('/courses', [ApiCourseController::class, 'index']);

// W5：授業詳細
Route::get('/courses/{course}', [ApiCourseController::class, 'show'])
    ->whereNumber('course');

// W8：授業登録
Route::post('/courses', [ApiCourseController::class, 'store']);

// W8：授業更新
Route::patch('/courses/{course}', [ApiCourseController::class, 'update'])
    ->whereNumber('course');