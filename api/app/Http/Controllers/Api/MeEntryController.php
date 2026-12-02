<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CourseResource;
use App\Models\TimetableEntry;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class MeEntryController extends Controller
{
    public function index(Request $request)
    {
        $entries = TimetableEntry::query()
            ->where('user_id', $request->user()->id)
            ->with('course')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $entries->map(fn ($entry) => [
                'id' => $entry->id,
                'status' => $entry->status,
                'course' => new CourseResource($entry->course),
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'course_id' => [
                'required',
                'integer',
                'exists:courses,id',
            ],
        ]);

        $user = $request->user();

        $exists = TimetableEntry::query()
            ->where('user_id', $user->id)
            ->where('course_id', $validated['course_id'])
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'course_id' => ['すでに申請済みの授業です。'],
            ]);
        }

        $entry = new TimetableEntry();
        $entry->user_id = $user->id;
        $entry->course_id = $validated['course_id'];
        $entry->status = 'pending';

        try {
            $entry->save();
        } catch (QueryException $e) {
            if ((string) $e->getCode() === '23505') {
                throw ValidationException::withMessages([
                    'course_id' => ['すでに申請済みの授業です。'],
                ]);
            }

            throw $e;
        }

        return response()->json([
            'data' => [
                'id' => $entry->id,
                'status' => $entry->status,
                'course' => new CourseResource($entry->course),
            ],
        ], 201);
    }

    public function destroy(Request $request, int $id)
    {
        $entry = TimetableEntry::query()
            ->where('user_id', $request->user()->id)
            ->findOrFail($id);

        $entry->delete();

        return response()->noContent();
    }
}