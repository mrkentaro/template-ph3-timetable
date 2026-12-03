import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  fetchCourseDetail,
  createReview,
} from "../api/courses.ts";
import { useAuth } from "../auth/AuthContext.tsx";
import { ReviewSection } from "../components/ReviewSection.tsx";

type DetailResult = Awaited<
  ReturnType<typeof fetchCourseDetail>
>;

type DetailState = {
  id: number;
  viewer: string;
  result: DetailResult;
} | null;

export function CourseDetailPage() {
  const { auth } = useAuth();
  const params = useParams();

  // W12：現在ログインしている人を識別する
  const viewer =
    auth.status === "signedIn"
      ? `signedIn:${auth.user.id}`
      : auth.status;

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
    if (id === null) return;

    let active = true;

    fetchCourseDetail(id).then((result) => {
      if (active) {
        setDetail({
          id,
          viewer,
          result,
        });
      }
    });

    return () => {
      active = false;
    };
  }, [id, viewer]);

  // 不正なidの場合
  if (id === null) {
    return <p>授業が見つかりません</p>;
  }

  // 読み込み中
  if (
    detail === null ||
    detail.id !== id ||
    detail.viewer !== viewer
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

        {auth.status === "signedIn" &&
          auth.user.is_admin && (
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
        <p>
          担当教員：{course.teacher ?? "担当未定"}
        </p>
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

      {/* W12：レビューの表示・投稿 */}
      <ReviewSection
        key={`${course.id}-${viewer}`}
        courseId={course.id}
        initialReviews={course.reviews}
        permission={
          auth.status !== "signedIn"
            ? "guest"
            : course.review_permission ?? "not_approved"
        }
        author={
          auth.status === "signedIn"
            ? auth.user.name
            : ""
        }
        sendReview={createReview}
      />
    </div>
  );
}