<?php

namespace Tests\Feature\Api;

use Tests\TestCase;

class DepartmentPermissionTest extends TestCase
{
    public function test_情報学部の職員は情報学部の授業を登録できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_情報学部の職員は情報学部の授業を更新できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_情報学部の職員は経済学部の授業を更新できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_情報学部の職員は人文学部の授業を更新できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は全学共通の授業を更新できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は授業の所属学部を変更できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_異なる学部のプレフィックスでも登録した職員の学部になる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員はリクエストで所属学部を偽装できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は他学部の履修を承認できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は他学部の履修を却下できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は自学部の履修を承認できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は自学部の履修を却下できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員の承認一覧には自学部の履修だけが表示される(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は他学部のお知らせを作成できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は自学部のお知らせを作成できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は他学部のレビューをAPIから削除できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は自学部のレビューをAPIから削除できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は他学部のレビューをBlade経路から削除できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_レビュー投稿者本人は学部に関係なく削除できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_教務課はすべての学部の授業を更新できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_教務課は全学共通の授業を更新できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_教務課は所属学部を指定して授業を登録できる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_教務課が所属を省略して登録すると全学共通になる(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学生は職員向け操作を実行できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_学部職員は教務課専用CSVを取得できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_全学共通所属の一般職員は授業を管理できない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_各学部の職員アカウントがSeederで作成される(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_既存授業が指定された学部へすべて分類される(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_分類されていない既存授業が存在しない(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }

    public function test_授業APIは保存された所属学部を返す(): void
    {
        $this->markTestIncomplete('要望5の実装後に完成させる');
    }
}
