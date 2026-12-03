import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { fetchCourseDetail } from "../api/courses.ts";
import { useAuth } from "../auth/AuthContext.tsx";

type DetailResult = Awaited<
  ReturnType<typeof fetchCourseDetail>
>;

type DetailState = {
  id: number;
  result: DetailResult;
} | null;

export function CourseDetailPage() {
  const { auth } = useAuth();
  const params = useParams();

  // URLのidが正しい数値か確認する
  const id =
    params.id !== undefined &&
    /^[1-9][0-9]*$/.test(params.id) &&
    Number.isSafeInteger(Number(params.id))
      ? Number(params.id)
      : null;

  const [detail, setDetail] =
    useState<DetailState>(null);

  useEffect(() => {
    // 不正なidはAPIに送らない
    if (id === null) return;

    let active = true;

    fetchCourseDetail(id).then((result) => {
      if (active) {
        setDetail({ id, result });
      }
    });

    return () => {
      active = false;
    };
  }, [id]);

  // 不正なidの場合
  if (id === null) {
    return <p>授業が見つかりません</p>;
  }

  // 読み込み中
  if (
    detail === null ||
    detail.id !== id
  ) {
    return <p>読み込み中...</p>;
  }

  const result = detail.result;

  // APIのエラーを区別する
  if (!result.ok) {
    if (result.reason === "notFound") {
      return <p>授業が見つかりません</p>;
    }

    return <p>授業を読み込めませんでした</p>;
  }

  const course = result.data;

  return (
    <div className="rounded-lg border bg-white p-6">
      <Link
        to="/courses"
        className="text-blue-600 hover:underline"
      >
        授業一覧へ
      </Link>

      <div className="my-6 flex items-center justify-between gap-3">
  <h1 className="text-2xl font-bold">
    {course.name}
  </h1>

  {auth.status === "signedIn" && auth.user.is_admin && (
    <Link
      to={`/courses/${course.id}/edit`}
      className="rounded bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
    >
      更新する
    </Link>
  )}
</div>

      <div className="space-y-2">
        <p>授業コード：{course.code}</p>
        <p>担当教員：{course.teacher ?? "担当未定"}</p>
        <p>教室：{course.room}</p>
        <p>単位数：{course.credits}</p>
        <p>曜日：{course.day}</p>
        <p>時限：{course.period}</p>
        <p>{course.required ? "必修" : "選択"}</p>
      </div>

      <h2 className="mb-3 mt-6 text-xl font-bold">
        タグ
      </h2>

      <div className="flex flex-wrap gap-2">
        {course.tags.map((tag, index) => (
          <span
            key={index}
            className="rounded-full bg-blue-100 px-3 py-1 text-blue-700"
          >
            {tag}
          </span>
        ))}
      </div>

      <h2 className="mb-3 mt-6 text-xl font-bold">
        レビュー
      </h2>

      {course.reviews.length === 0 && (
        <p>レビューはまだありません</p>
      )}

      {course.reviews.map((review) => (
        <div
          key={review.id}
          className="mb-3 rounded border p-4"
        >
          <p className="font-bold">
            {review.author}
          </p>
          <p className="whitespace-pre-line break-words">
            {review.body}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {review.created_at}
          </p>
        </div>
      ))}
    </div>
  );
}
