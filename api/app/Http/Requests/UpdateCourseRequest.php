<?php

namespace App\Http\Requests;

use App\Models\Course;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateCourseRequest extends StoreCourseRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can(
            'update',
            $this->route('course')
        ) ?? false;
    }

    public function rules(): array
    {
        $course = $this->route('course');

        $rules = parent::rules();

        $rules['code'] = [
            'required',
            'string',
            'regex:/^[A-Z]{2,3}[0-9]{3}$/D',
            Rule::unique('courses', 'code')->ignore($course->id),
        ];

        $rules['room'] = [
            'required',
            'string',
        ];

        // 教室を変更するときだけ存在確認する
        if (
            $this->has('room') &&
            $this->input('room') !== $course->room
        ) {
            $rules['room'][] = Rule::exists('rooms', 'code');
        }

        // 送られた項目だけを確認する
        foreach ($rules as $field => $rule) {
            $rules[$field] = ['sometimes', ...$rule];
        }

        return $rules;
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $course = $this->route('course');

                if (!$course instanceof Course) {
                    return;
                }

                foreach (['room', 'day', 'period'] as $field) {
                    if ($validator->errors()->has($field)) {
                        return;
                    }
                }

                $room = $this->input('room', $course->room);
                $day = (int) $this->input('day', $course->day);
                $period = (int) $this->input(
                    'period',
                    $course->period
                );

                // 教室・曜日・時限が変わっていなければ確認しない
                if (
                    $room === $course->room &&
                    $day === (int) $course->day &&
                    $period === (int) $course->period
                ) {
                    return;
                }

                $this->checkRoomConflict(
                    $validator,
                    $room,
                    $day,
                    $period,
                    $course
                );
            },
        ];
    }
}
