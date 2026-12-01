import type { CourseDetail as CourseDetailData } from "../api/courses.ts";

type CourseDetailProps = {
  course: CourseDetailData;
};

export function CourseDetail({ course }: CourseDetailProps) {
  return (
    <section className="space-y-4 rounded-md border border-slate-300 p-4">
      <h2 className="text-xl font-bold">
        {course.name}
      </h2>

      <div className="space-y-1">
        <p>教室：{course.room}</p>
        <p>担当：{course.teacher ?? "担当未定"}</p>
        <p>単位数：{course.credits}</p>
      </div>

      <div>
        <h3 className="mb-2 font-bold">タグ</h3>

        {course.tags.length === 0 ? (
          <p className="text-slate-500">
            タグはありません
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {course.tags.map((tag) => (
              <span
                key={tag}
                className="rounded bg-blue-100 px-2 py-1 text-sm text-blue-700"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 font-bold">
          レビュー
        </h3>

        {course.reviews.length === 0 ? (
          <p className="text-slate-500">
            まだレビューはありません
          </p>
        ) : (
          <ul className="space-y-3">
            {course.reviews.map((review) => (
              <li
                key={review.id}
                className="rounded border p-3"
              >
                <p className="font-bold">
                  {review.author}
                </p>

                <p className="whitespace-pre-wrap break-words">
                  {review.body}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  {review.created_at}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
