<?php

namespace App\Http\Controllers;

use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ApiCourseExportController extends Controller
{
    private const DAY_NAMES = [
        1 => '月',
        2 => '火',
        3 => '水',
        4 => '木',
        5 => '金',
    ];

    public function __invoke(Request $request): StreamedResponse
    {
        Gate::authorize('export', Course::class);

        $validated = $request->validate([
            'day' => ['nullable', 'integer', 'between:1,5'],
        ]);

        $query = Course::query()
            ->orderBy('day')
            ->orderBy('period')
            ->orderBy('code');

        if (isset($validated['day'])) {
            $query->where('day', $validated['day']);
        }

        return response()->streamDownload(function () use ($query): void {
            $output = fopen('php://output', 'w');

            if ($output === false) {
                return;
            }

            fwrite($output, "\xEF\xBB\xBF");
            $this->writeRow($output, [
                '授業コード',
                '授業名',
                '担当',
                '曜日',
                '時限',
                '教室',
                '単位',
            ]);

            foreach ($query->cursor() as $course) {
                $this->writeRow($output, [
                    $this->safeValue($course->code),
                    $this->safeValue($course->name),
                    $this->safeValue($course->teacher),
                    self::DAY_NAMES[$course->day],
                    (string) $course->period,
                    $this->safeValue($course->room),
                    (string) $course->credits,
                ]);
            }

            fclose($output);
        }, 'timetable.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @param  resource  $output
     * @param  array<int, string>  $values
     */
    private function writeRow($output, array $values): void
    {
        fputcsv($output, $values, ',', '"', '', "\r\n");
    }

    private function safeValue(?string $value): string
    {
        $value ??= '';

        if (preg_match('/^[=+\-@]/u', $value) === 1) {
            return "'{$value}";
        }

        return $value;
    }
}
