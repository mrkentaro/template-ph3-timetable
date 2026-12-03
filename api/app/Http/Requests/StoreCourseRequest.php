<?php

namespace App\Http\Requests;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Course::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'code' => [
                'required',
                'string',
                'regex:/^[A-Z]{2,3}[0-9]{3}$/D',
                Rule::unique('courses', 'code'),
            ],

            'name' => ['required', 'string', 'max:100'],

            'teacher' => ['nullable', 'string', 'max:50'],

            'day' => ['required', 'integer', 'between:1,5'],

            'period' => ['required', 'integer', 'between:1,6'],

            'room' => [
                'required',
                'string',
                Rule::exists('rooms', 'code'),
            ],

            'credits' => ['required', 'integer', 'between:1,4'],

            'required' => ['required', 'boolean'],

            'department_id' => $this->user()?->is_admin
                ? ['sometimes', 'required', 'integer', Rule::exists('departments', 'id')]
                : ['prohibited'],
        ];
    }

    public function attributes(): array
    {
        return [
            'code' => '授業コード',
            'name' => '授業名',
            'teacher' => '担当',
            'day' => '曜日',
            'period' => '時限',
            'room' => '教室',
            'credits' => '単位',
            'required' => '必修',
            'department_id' => '所属学部',
        ];
    }

    public function messages(): array
    {
        return [
            'required' => ':attributeは必須です',
            'string' => ':attributeは文字で入力してください',
            'integer' => ':attributeは整数で入力してください',
            'between' => ':attributeは:min〜:maxで入力してください',
            'max' => ':attributeは:max文字以内で入力してください',
            'boolean' => ':attributeは真偽値で入力してください',
            'prohibited' => ':attributeは変更できません',

            'code.regex' => '授業コードは英大文字2〜3文字と3桁の数字で入力してください',

            'code.unique' => 'この授業コードはほかの授業で使われています',

            'room.exists' => '指定された教室は存在しません',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                // 教室・曜日・時限が正しくない場合は検索しない
                foreach (['room', 'day', 'period'] as $field) {
                    if ($validator->errors()->has($field)) {
                        return;
                    }
                }

                $this->checkRoomConflict(
                    $validator,
                    $this->input('room'),
                    (int) $this->input('day'),
                    (int) $this->input('period')
                );
            },
        ];
    }

    protected function checkRoomConflict(
        Validator $validator,
        string $room,
        int $day,
        int $period,
        ?Course $course = null
    ): void {
        $query = Course::query()
            ->where('room', $room)
            ->where('day', $day)
            ->where('period', $period);

        if ($course !== null) {
            $query->where('id', '!=', $course->id);
        }

        $conflict = $query->first();

        if ($conflict !== null) {
            $days = [
                1 => '月',
                2 => '火',
                3 => '水',
                4 => '木',
                5 => '金',
            ];

            $label = $days[$day];

            $validator->errors()->add(
                'room',
                "{$room} の{$label}{$period}にはすでに {$conflict->name} があります"
            );
        }
    }
}
