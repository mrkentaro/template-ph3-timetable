<?php

namespace App\Http\Controllers;

use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\Request;
use App\Http\Requests\StoreCourseRequest;
use App\Http\Requests\UpdateCourseRequest;

class ApiCourseController extends Controller
{
    // W5：授業一覧の取得
    public function index(Request $request)
    {
        $request->validate([
            'day' => ['nullable', 'integer', 'between:1,5'],
        ]);

        $query = Course::orderBy('day')
            ->orderBy('period')
            ->orderBy('id');

        if ($request->filled('day')) {
            $query->where('day', $request->integer('day'));
        }

        return CourseResource::collection($query->get());
    }

    // W6：授業詳細の取得
    public function show(Course $course)
    {
        $course->load(['tags', 'reviews.user']);

        return new CourseResource($course);
    }

    // W8：授業の登録
    public function store(StoreCourseRequest $request)
    {
        $course = Course::create($request->validated());

        return (new CourseResource($course))
            ->response()
            ->setStatusCode(201);
    }

    // W8：授業の更新
    public function update(
        UpdateCourseRequest $request,
        Course $course
    ) {
        $course->update($request->validated());

        return new CourseResource($course->refresh());
    }
}