import type { Course } from "../types.ts";

type CourseCardProps = {
  course: Course;
  onSelect?: (course: Course) => void;
};

export function CourseCard({
  course,
  onSelect,
}: CourseCardProps) {
  const content = (
    <>
      <div className="font-bold text-slate-900">
        {course.name}

        {course.required && (
          <span className="ml-2 rounded bg-red-100 px-1 text-sm text-red-700">
            必修
          </span>
        )}
      </div>

      <div className="text-slate-700">
        {course.room}
      </div>

      <div className="text-slate-700">
        {course.teacher ?? "担当未定"}
      </div>
    </>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        className="w-full rounded-md border border-slate-300 p-2 text-left hover:bg-blue-50"
        onClick={() => onSelect(course)}
      >
        {content}
      </button>
    );
  }

  return (
    <div className="rounded-md border border-slate-300 p-2">
      {content}
    </div>
  );
}