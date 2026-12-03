import { useState } from "react";
import type { FormEvent } from "react";

import type {
  Review,
  ReviewPermission,
  CreateReviewResult,
} from "../api/courses.ts";

type Props = {
  courseId: number;
  initialReviews: Review[];
  permission: ReviewPermission;
  author: string;
  sendReview: (
    courseId: number,
    body: string
  ) => Promise<CreateReviewResult>;
};

export function ReviewSection({
  courseId,
  initialReviews,
  permission,
  author,
  sendReview,
}: Props) {
  const [reviews, setReviews] = useState(initialReviews);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [posted, setPosted] = useState(false);

  // ① フォームが送信されたとき
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      sending ||
      posted ||
      permission !== "allowed"
    ) {
      return;
    }

    // ② 送信前の本文を保存する
    const submittedBody = body;

    // ③ 仮のレビューを作る
    const temporaryReview: Review = {
      id: -Date.now(),
      author,
      body: submittedBody,
      created_at: new Date().toISOString(),
    };

    // ④ APIの応答前に一覧へ追加する
    setReviews((current) => [
      temporaryReview,
      ...current,
    ]);

    setBody("");
    setError("");
    setSending(true);

    try {
      // ⑤ APIへレビューを送信する
      const result = await sendReview(
        courseId,
        submittedBody
      );

      if (result.ok) {
        // ⑥ 成功：正式なレビューに置き換える
        setReviews((current) =>
          current.map((review) =>
            review.id === temporaryReview.id
              ? result.data
              : review
          )
        );

        setPosted(true);
      } else {
        // ⑦ 失敗：仮のレビューを一覧から消す
        setReviews((current) =>
          current.filter(
            (review) =>
              review.id !== temporaryReview.id
          )
        );

        // ⑧ 本文とエラーをフォームへ戻す
        setBody(submittedBody);
        setError(result.message);
      }
    } catch {
      // 通信エラーの場合も元に戻す
      setReviews((current) =>
        current.filter(
          (review) =>
            review.id !== temporaryReview.id
        )
      );

      setBody(submittedBody);
      setError("レビューの送信に失敗しました");
    } finally {
      setSending(false);
    }
  }

  // ⑨ レビューを書けない理由を決める
  let reason = "";

  if (permission === "guest") {
    reason = "ログインするとレビューを書けます";
  } else if (permission === "not_approved") {
    reason =
      "受講が承認された授業にだけレビューを書けます";
  } else if (
    permission === "already_reviewed" ||
    posted
  ) {
    reason =
      "この授業にはもうレビューを書いています";
  }

  return (
    <section className="mt-6">
      <h2 className="mb-3 text-xl font-bold">
        レビュー
      </h2>

      <div aria-label="レビュー一覧">
        {reviews.length === 0 && (
          <p>レビューはまだありません</p>
        )}

        {reviews.map((review) => (
          <div
            key={review.id}
            className="mb-3 rounded border p-4"
          >
            <div className="flex justify-between">
              <p className="font-bold">
                {review.author}
              </p>

              {review.id < 0 && (
                <p className="text-sm text-slate-500">
                  送信中...
                </p>
              )}
            </div>

            <p className="whitespace-pre-wrap break-words">
              {review.body}
            </p>

            <p className="mt-2 text-xs text-slate-500">
              {review.created_at}
            </p>
          </div>
        ))}
      </div>

      {reason ? (
        <p className="mt-4 rounded bg-slate-100 p-4">
          {reason}
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3"
        >
          <label
            htmlFor="review-body"
            className="block font-bold"
          >
            レビューを書く
          </label>

          <textarea
            id="review-body"
            name="body"
            rows={5}
            value={body}
            onChange={(event) =>
              setBody(event.target.value)
            }
            disabled={sending}
            className="w-full rounded border p-3"
            placeholder="授業の感想を入力してください"
          />

          <p className="text-sm text-slate-500">
            {Array.from(body).length} / 500文字
          </p>

          {error && (
            <p
              role="alert"
              className="rounded bg-red-50 p-3 text-red-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={sending}
            className="rounded bg-blue-600 px-4 py-2 font-bold text-white disabled:opacity-50"
          >
            {sending
              ? "送信中..."
              : "レビューを送信"}
          </button>
        </form>
      )}
    </section>
  );
}