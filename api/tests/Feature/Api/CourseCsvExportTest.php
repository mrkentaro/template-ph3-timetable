<?php

namespace Tests\Feature\Api;

use Tests\TestCase;

class CourseCsvExportTest extends TestCase
{
    public function test_教務課の職員はCSVを取得できる(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_学生はCSVを取得できない(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_未ログインの利用者はCSVを取得できない(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_CSVのレスポンスヘッダーとファイル名が正しい(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_CSVの見出しは指定された7列である(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_授業1件につきCSVの1レコードになる(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_曜日は日本語で出力される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_授業は曜日_時限_授業コードの順に並ぶ(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_曜日を指定するとその曜日の授業だけが出力される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_不正な曜日を指定すると拒否される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_担当が未定の場合は空欄になる(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_カンマを含む値が1つの列として出力される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_ダブルクォートを含む値が正しく出力される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_改行を含む値が1つのレコードとして出力される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_数式開始文字を含む値が安全に出力される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_CSVはUTF8_BOM付きで出力される(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }

    public function test_CSV取得ではデータベースが変更されない(): void
    {
        $this->markTestIncomplete('要望4の実装後に完成させる');
    }
}
