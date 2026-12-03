# 要望5 学部ごとの編集権限の約束

## ① 要望

| 項目 | 内容 |
|---|---|
| 正式番号 | 要望5 |
| 内容 | 学部職員が自分の学部の授業だけを登録・更新・管理できるようにする |
| 解決する課題 | 教務課だけに集中していた授業管理を学部へ分担しつつ、他学部のデータ変更を防ぐ |
| 選んだ理由の候補 | 権限をデータとして管理し、画面やリクエストの書き換えでは越えられない境界をAPI側に作れるため |
| 種類 | API・認可・データベース。既存Blade経路の認可もそろえる |
| 点数 | 2点 |
| 累計点数 | 5点（要望3・4を含む） |

## ② 操作の一覧

| だれが | 何をする | どうなるか |
|---|---|---|
| 学部職員 | 授業を登録する | 授業コードに関係なく、その職員の学部の授業になる |
| 学部職員 | 自学部の授業を更新する | 更新できる。所属学部は変更できない |
| 学部職員 | 他学部・全学共通の授業を更新する | 403で拒否され、DBは変わらない |
| 学部職員 | 自学部の履修を承認・却下する | 成功する |
| 学部職員 | 他学部・全学共通の履修を承認・却下する | 403で拒否され、状態は変わらない |
| 学部職員 | 自学部のお知らせを作る | 成功する |
| 学部職員 | 他学部・全学共通のお知らせを作る | 403で拒否され、保存されない |
| 学部職員 | 自学部のレビューを職員権限で削除する | API・Bladeのどちらでも削除できる |
| 学部職員 | 他学部・全学共通のレビューを職員権限で削除する | 403で拒否され、レビューは残る |
| レビュー投稿者本人 | 自分のレビューを削除する | 学部に関係なく既存どおり削除できる |
| 教務課職員 | すべての学部と全学共通を操作する | 既存どおり成功する |
| 学部職員 | 要望4のCSVを取得する | 403。CSVは教務課専用のまま |
| 学生 | 職員向け操作を行う | 403で拒否される |

## ③ API・既存経路の約束

| メソッドとURL | 操作できる人 | 送るもの | 成功 | 失敗条件 | 失敗 | DBへの影響 |
|---|---|---|---|---|---|---|
| POST `/api/courses` | 教務課、学部職員 | 既存の授業項目。教務課だけ任意の`department_id` | 201、授業JSON | 学生、所属なし職員、学部職員によるdepartment_id送信 | 403または422 | coursesに1件追加 |
| PATCH `/api/courses/{course}` | 教務課、授業と同じ学部の職員 | 変更する授業項目。教務課だけ`department_id`可 | 200、授業JSON | 他学部・全学共通、学部職員による所属変更 | 403または422 | 対象授業だけ更新 |
| GET `/api/courses/export` | 教務課のみ | 要望4と同じ | 200、CSV | 学部職員・学生 | 403 | なし |
| POST `/admin/entries/{entry}/approve` | 教務課、同じ学部の職員 | なし | 302、approved | 他学部・全学共通、学生 | 403 | 許可時だけ履修更新 |
| POST `/admin/entries/{entry}/reject` | 教務課、同じ学部の職員 | なし | 302、rejected | 他学部・全学共通、学生 | 403 | 許可時だけ履修更新 |
| POST `/admin/courses/{course}/announcements` | 教務課、同じ学部の職員 | title、body | 302、お知らせ作成 | 他学部・全学共通、学生 | 403 | 許可時だけ追加 |
| DELETE `/api/reviews/{review}` | 投稿者本人、教務課、同じ学部の職員 | なし | 204 | 本人でなく他学部の職員・学生 | 403 | 許可時だけ削除 |
| DELETE `/reviews/{review}` | 投稿者本人、教務課、同じ学部の職員 | なし | 302 | 本人でなく他学部の職員・学生 | 403 | 許可時だけ削除 |

### 授業登録時の所属

- 学部職員が登録すると、送信された授業コードに関係なく`user.department_id`を保存する。
- 学部職員から送られた`department_id`は422で拒否する。
- 教務課は`department_id`を指定できる。
- 教務課が`department_id`を省略した場合は全学共通にする。既存の登録リクエストを壊さず、所属なしの授業を作らないためである。

## ④ 画面の約束

新しいReact画面は作らない。既存Blade画面では、学部職員に自学部のお知らせフォームとレビュー削除ボタンだけを表示する。履修承認一覧には自学部の申請だけを表示する。

## ⑤ 決めたこと

| あいまいな言葉 | 定義 | 理由 | 必要なデータ | 既存データ | 範囲 |
|---|---|---|---|---|---|
| 学部 | 情報学部、経済学部、人文学部、全学共通の4件 | 名前の揺れと偽装を防ぎ、外部キーで整合性を守るため | departments | 新規作成 | DB・API |
| 学部職員 | `is_admin=false`かつ`department_id`が全学共通以外のユーザー | 学生と職員を既存の管理者フラグだけで混同しないため | users.department_id | 新規作成 | DB・認可 |
| 自学部 | user.department_idとcourse.department_idが一致し、全学共通ではないこと | ID比較で一貫して判定するため | users/courses.department_id | 新規作成 | 認可 |
| 教務課 | `is_admin=true` | 既存権限を維持するため | users.is_admin | ある | 認可 |
| 全学共通 | departments.code=`general` | 通常の学部と区別して教務課専用にするため | departments.code | 新規作成 | DB・認可 |

### 既存授業の一度だけの分類

Migrationで既存データを次のプレフィックスから分類する。新規授業の判定には使わない。

| 学部 | プレフィックス |
|---|---|
| 情報学部 | CS、IE、DB、PG、NW、DS、AL、SE、UX、AI、MA、LA、ST |
| 経済学部 | EC、MK、BZ、LW |
| 人文学部 | EN、SO、HI、LI、CN、PS、ART |
| 全学共通 | PE、CA |

分類できない既存授業がある場合、Migrationは途中で成功扱いにせず例外で停止する。

## ⑥ 作らないもの

- 新しいReact管理画面は作らない。要望5はAPIと既存操作の認可が中心だからである。
- 学部職員が所属学部を変更するAPIは作らない。Seeder・DB管理外から権限を増やさないためである。
- 新規授業の学部を授業コードから推測しない。コード変更や新しい命名規則で権限が変わるのを防ぐためである。
- 学部職員へCSV権限を広げない。要望4の教務課専用という約束を維持するためである。
- 全学共通職員アカウントは作らない。全学共通を操作できるのは教務課だけだからである。

## ⑦ 変更するファイル

| ファイルパス | 新規・編集 | 役割 | 変更内容 | 理由 |
|---|---|---|---|---|
| `docs/api/department-permissions.md` | 新規 | 約束 | 要望5のDB・認可・操作を記録 | 実装基準にするため |
| `api/database/migrations/2026_12_21_000000_create_departments_and_assign_courses.php` | 新規 | DB変更 | departments作成、users/coursesへ外部キー、既存授業分類 | 所属を永続化するため |
| `api/app/Models/Department.php` | 新規 | 学部モデル | 定数とusers/courses関連 | 学部データを一か所で表すため |
| `api/app/Models/User.php` | 編集 | ユーザー | department関連 | 職員の所属を取得するため |
| `api/app/Models/Course.php` | 編集 | 授業 | department関連とfillable | 授業の所属を取得・保存するため |
| `api/app/Policies/CoursePolicy.php` | 編集 | 授業認可 | 登録・更新・授業管理・CSVの境界 | 認可を一か所に集約するため |
| `api/app/Policies/ReviewPolicy.php` | 編集 | レビュー認可 | 本人または授業管理権限 | API・Bladeを同じルールにするため |
| `api/app/Http/Requests/StoreCourseRequest.php` | 編集 | 登録入力 | department_idの送信制限 | リクエスト偽装を止めるため |
| `api/app/Http/Controllers/ApiCourseController.php` | 編集 | 授業API | ログインユーザーから所属を確定 | クライアント値を信用しないため |
| `api/app/Http/Resources/CourseResource.php` | 編集 | 授業JSON | 所属学部を返す | 保存された所属をAPIで確認できるため |
| `api/app/Providers/AppServiceProvider.php` | 編集 | 一覧認可 | 学部職員も承認画面へ入れる | 自学部申請を管理するため |
| `api/app/Http/Controllers/Admin/EntryApprovalController.php` | 編集 | 履修管理 | 一覧の学部絞り込み、操作前認可 | 他学部履修を見せず変更させないため |
| `api/app/Http/Controllers/Admin/AnnouncementController.php` | 編集 | お知らせ | 授業単位の認可 | 他学部への投稿を止めるため |
| `api/app/Http/Controllers/ApiReviewController.php` | 編集 | レビューAPI | ReviewPolicyへ認可を統一 | 学部制限と本人権限を両立するため |
| `api/resources/views/courses/show.blade.php` | 編集 | Blade画面 | 自学部だけお知らせフォーム表示 | 画面表示も実権限に合わせるため |
| `api/database/factories/UserFactory.php` | 編集 | テストデータ | 学部職員state | テストを読みやすくするため |
| `api/database/factories/CourseFactory.php` | 編集 | テストデータ | 学部の既定値 | 新しいNOT NULL制約を満たすため |
| `api/database/seeders/DepartmentSeeder.php` | 新規 | 動作確認データ | 3学部の職員アカウント | 各学部を手動確認するため |
| `README.md` | 編集 | セットアップ | Seederコマンドとアカウント | 学習者が再現できるようにするため |
| `api/tests/Feature/Api/DepartmentPermissionTest.php` | 新規 | Feature Test | 正常系・禁止操作・分類を検証 | 完成条件を自動確認するため |

## ⑧ テストの名前

- 情報学部の職員は情報学部の授業を登録できる
- 情報学部の職員は情報学部の授業を更新できる
- 情報学部の職員は経済学部の授業を更新できない
- 情報学部の職員は人文学部の授業を更新できない
- 学部職員は全学共通の授業を更新できない
- 学部職員は授業の所属学部を変更できない
- 異なる学部のプレフィックスでも登録した職員の学部になる
- 学部職員はリクエストで所属学部を偽装できない
- 学部職員は他学部の履修を承認できない
- 学部職員は他学部の履修を却下できない
- 学部職員は自学部の履修を承認できる
- 学部職員は自学部の履修を却下できる
- 学部職員の承認一覧には自学部の履修だけが表示される
- 学部職員は他学部のお知らせを作成できない
- 学部職員は自学部のお知らせを作成できる
- 学部職員は他学部のレビューをAPIから削除できない
- 学部職員は自学部のレビューをAPIから削除できる
- 学部職員は他学部のレビューをBlade経路から削除できない
- レビュー投稿者本人は学部に関係なく削除できる
- 教務課はすべての学部の授業を更新できる
- 教務課は全学共通の授業を更新できる
- 教務課は所属学部を指定して授業を登録できる
- 教務課が所属を省略して登録すると全学共通になる
- 学生は職員向け操作を実行できない
- 学部職員は教務課専用CSVを取得できない
- 全学共通所属の一般職員は授業を管理できない
- 各学部の職員アカウントがSeederで作成される
- 既存授業が指定された学部へすべて分類される
- 分類されていない既存授業が存在しない
- 授業APIは保存された所属学部を返す

## ⑨ 新しく使う技術

新しいライブラリは追加しない。Laravel 12で既に使用中のMigration、Eloquentリレーション、Policy、Gate、FormRequestを組み合わせる。

- Migration・外部キー: https://laravel.com/docs/12.x/migrations#foreign-key-constraints
- Policy・Gate: https://laravel.com/docs/12.x/authorization
- Eloquentリレーション: https://laravel.com/docs/12.x/eloquent-relationships

学部を単なる文字列としてusers/coursesへ重複保存すると表記揺れや不正値が入りやすいため、departmentsテーブルと外部キーを使う。
