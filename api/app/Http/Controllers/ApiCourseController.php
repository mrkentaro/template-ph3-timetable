<?php

namespace App\Http\Controllers;

use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\Request;

class ApiCourseController extends Controller
{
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

    public function show(Course $course)
{
    $course->load(['tags', 'reviews.user']);

    return new CourseResource($course);
}
}