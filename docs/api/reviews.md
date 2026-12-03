# W12 レビュー API の約束

## エンドポイント

| メソッドと URL | だれが | 送るもの | 返るもの（成功） | 失敗のとき |
|---|---|---|---|---|
| POST /api/courses/{course}/reviews | 受講が承認された学生で、まだレビューを書いていない人 | body | 201。data にレビューを返す | 未ログイン401、未承認403、授業がない404、入力不備・重複422 |
| DELETE /api/reviews/{review} | レビューを書いた本人、または教務課の職員 | なし | 204。本文なし | 未ログイン401、本人でも職員でもない403、レビューがない404 |

## 送るJSON

```json
{
  "body": "とても分かりやすい授業でした。"
}
```

## 値の決まり

| 項目 | 決まり | 422のときのerrors |
|---|---|---|
| body | 必須の文字列。1〜500文字。空白だけは不可 | errors.body |
| レビューの重複 | 1つの授業につき1人1件まで | errors.body |

## 成功時のJSON

```json
{
  "data": {
    "id": 1,
    "body": "とても分かりやすい授業でした。",
    "author": "佐藤 湊",
    "created_at": "2026-12-03T00:00:00.000000Z"
  }
}
```

## 422の形

```json
{
  "message": "レビューは500文字以内で入力してください",
  "errors": {
    "body": ["レビューは500文字以内で入力してください"]
  }
}
```

## 決めたこと

- ログインしているユーザーから投稿者を決める。
- timetable_entries の user_id、course_id、status を確認する。
- status が approved の場合だけ投稿できる。
- 1人1件はバリデーションとDBの一意制約で守る。
- 削除は本人または職員だけ許可する。
- 投稿時は楽観的更新を使う。
- 投稿が成功したら仮のレビューを正式なレビューに置き換える。
- 投稿が失敗したら仮のレビューを消し、本文とエラーを表示する。
- 今回は画面の削除ボタンは実装せず、削除APIとテストを実装する。
- 授業詳細APIに review_permission を追加する。
- review_permission は guest、not_approved、already_reviewed、allowed の4種類とする。
## テストの名前

### POST /api/courses/{course}/reviews

- test_approved_student_can_create_review
- test_pending_student_cannot_create_review
- test_rejected_student_cannot_create_review
- test_student_without_entry_cannot_create_review
- test_guest_cannot_create_review
- test_duplicate_review_is_rejected
- test_body_with_one_character_is_accepted
- test_body_with_500_characters_is_accepted
- test_body_with_501_characters_is_rejected
- test_empty_body_is_rejected
- test_blank_body_is_rejected

### DELETE /api/reviews/{review}

- test_author_can_delete_review
- test_other_student_cannot_delete_review
- test_admin_can_delete_review
- test_guest_cannot_delete_review

### 授業詳細API

- test_course_detail_returns_review_permission

### 画面のテスト

- 送信直後に仮のレビューが表示される
- 成功したら仮のレビューが正式なレビューに置き換わる
- 失敗したら仮のレビューが消えて本文とエラーが戻る
- 未ログインならログインを促す理由が表示される
- 未承認ならレビューを書けない理由が表示される
- 投稿済みならレビューを書けない理由が表示される