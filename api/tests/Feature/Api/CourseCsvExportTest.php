<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Database\Factories\CourseFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class CourseCsvExportTest extends TestCase
{
    use DatabaseTransactions;

    private function export(?User $user = null, array $query = []): TestResponse
    {
        if ($user !== null) {
            $this->actingAs($user, 'sanctum');
        }

        return $this->get('/api/courses/export'.($query === [] ? '' : '?'.http_build_query($query)));
    }

    /**
     * @return array<int, array<int, string|null>>
     */
    private function csvRows(TestResponse $response): array
    {
        $content = $response->streamedContent();
        $content = str_starts_with($content, "\xEF\xBB\xBF")
            ? substr($content, 3)
            : $content;

        $stream = fopen('php://temp', 'r+');
        $this->assertNotFalse($stream);
        fwrite($stream, $content);
        rewind($stream);

        $rows = [];

        while (($row = fgetcsv($stream, null, ',', '"', '')) !== false) {
            $rows[] = $row;
        }

        fclose($stream);

        return $rows;
    }

    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    private function makeCourse(array $attributes = []): Course
    {
        return CourseFactory::new()->create(array_merge([
            'code' => 'CSV'.fake()->unique()->numberBetween(100, 999),
            'day' => 5,
            'period' => 6,
            'room' => 'CSV教室',
        ], $attributes));
    }

    public function test_教務課の職員はCSVを取得できる(): void
    {
        $this->export($this->admin())
            ->assertOk()
            ->assertDownload('timetable.csv');
    }

    public function test_学生はCSVを取得できない(): void
    {
        $this->export(User::factory()->create())
            ->assertForbidden();
    }

    public function test_未ログインの利用者はCSVを取得できない(): void
    {
        $this->export()
            ->assertUnauthorized();
    }

    public function test_CSVのレスポンスヘッダーとファイル名が正しい(): void
    {
        $this->export($this->admin())
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8')
            ->assertDownload('timetable.csv');
    }

    public function test_CSVの見出しは指定された7列である(): void
    {
        $rows = $this->csvRows($this->export($this->admin()));

        $this->assertSame(
            ['授業コード', '授業名', '担当', '曜日', '時限', '教室', '単位'],
            $rows[0]
        );
        $this->assertCount(7, $rows[0]);
    }

    public function test_授業1件につきCSVの1レコードになる(): void
    {
        $rows = $this->csvRows($this->export($this->admin()));

        $this->assertCount(Course::count() + 1, $rows);

        foreach (array_slice($rows, 1) as $row) {
            $this->assertCount(7, $row);
        }
    }

    public function test_曜日は日本語で出力される(): void
    {
        $rows = array_slice($this->csvRows($this->export($this->admin())), 1);
        $expected = [1 => '月', 2 => '火', 3 => '水', 4 => '木', 5 => '金'];

        foreach ($rows as $row) {
            $course = Course::where('code', $row[0])->firstOrFail();
            $this->assertSame($expected[$course->day], $row[3]);
        }
    }

    public function test_授業は曜日_時限_授業コードの順に並ぶ(): void
    {
        $rows = array_slice($this->csvRows($this->export($this->admin())), 1);
        $actualCodes = array_column($rows, 0);
        $expectedCodes = Course::orderBy('day')
            ->orderBy('period')
            ->orderBy('code')
            ->pluck('code')
            ->all();

        $this->assertSame($expectedCodes, $actualCodes);
    }

    public function test_曜日を指定するとその曜日の授業だけが出力される(): void
    {
        $rows = array_slice($this->csvRows($this->export($this->admin(), ['day' => 2])), 1);

        $this->assertCount(Course::where('day', 2)->count(), $rows);
        $this->assertNotEmpty($rows);

        foreach ($rows as $row) {
            $this->assertSame('火', $row[3]);
        }
    }

    public function test_不正な曜日を指定すると拒否される(): void
    {
        foreach ([0, 6, 'mon', '1.5'] as $invalidDay) {
            $this->export($this->admin(), ['day' => $invalidDay])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('day');
        }
    }

    public function test_担当が未定の場合は空欄になる(): void
    {
        $course = $this->makeCourse(['code' => 'CSV101', 'teacher' => null]);
        $rows = $this->csvRows($this->export($this->admin()));
        $row = collect($rows)->first(fn (array $row) => $row[0] === $course->code);

        $this->assertNotNull($row);
        $this->assertSame('', $row[2]);
    }

    public function test_カンマを含む値が1つの列として出力される(): void
    {
        $course = $this->makeCourse(['code' => 'CSV102', 'name' => 'データ,分析']);
        $rows = $this->csvRows($this->export($this->admin()));
        $row = collect($rows)->first(fn (array $row) => $row[0] === $course->code);

        $this->assertNotNull($row);
        $this->assertCount(7, $row);
        $this->assertSame('データ,分析', $row[1]);
    }

    public function test_ダブルクォートを含む値が正しく出力される(): void
    {
        $course = $this->makeCourse(['code' => 'CSV103', 'teacher' => '山田 "先生"']);
        $rows = $this->csvRows($this->export($this->admin()));
        $row = collect($rows)->first(fn (array $row) => $row[0] === $course->code);

        $this->assertNotNull($row);
        $this->assertSame('山田 "先生"', $row[2]);
    }

    public function test_改行を含む値が1つのレコードとして出力される(): void
    {
        $course = $this->makeCourse(['code' => 'CSV104', 'name' => "前半\n後半"]);
        $rows = $this->csvRows($this->export($this->admin()));
        $matchingRows = collect($rows)->filter(fn (array $row) => $row[0] === $course->code);

        $this->assertCount(1, $matchingRows);
        $this->assertSame("前半\n後半", $matchingRows->first()[1]);
    }

    public function test_数式開始文字を含む値が安全に出力される(): void
    {
        $this->makeCourse(['code' => '=CSV201', 'name' => '授業コード確認用']);
        $this->makeCourse(['code' => 'CSV202', 'name' => '+cmd']);
        $this->makeCourse(['code' => 'CSV203', 'teacher' => '-1']);
        $this->makeCourse(['code' => 'CSV204', 'room' => '@function']);

        $rows = $this->csvRows($this->export($this->admin()));
        $rowsByCode = collect($rows)->keyBy(0);
        $codeRow = collect($rows)->first(fn (array $row) => $row[1] === '授業コード確認用');

        $this->assertNotNull($codeRow);
        $this->assertSame("'=CSV201", $codeRow[0]);
        $this->assertSame("'+cmd", $rowsByCode['CSV202'][1]);
        $this->assertSame("'-1", $rowsByCode['CSV203'][2]);
        $this->assertSame("'@function", $rowsByCode['CSV204'][5]);
    }

    public function test_CSVはUTF8_BOM付きで出力される(): void
    {
        $content = $this->export($this->admin())->streamedContent();

        $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
    }

    public function test_CSV取得ではデータベースが変更されない(): void
    {
        $before = Course::orderBy('id')->get()->toArray();

        $this->export($this->admin())->streamedContent();

        $this->assertSame($before, Course::orderBy('id')->get()->toArray());
    }
}
