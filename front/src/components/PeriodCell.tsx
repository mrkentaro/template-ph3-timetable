import type { Course } from "../types.ts";
import { CourseCard } from "./CourseCard.tsx";

type PeriodCellProps = {
  courses: Course[];
  onSelect?: (course: Course) => void;
};

export function PeriodCell({
  courses,
  onSelect,
}: PeriodCellProps) {
  if (courses.length === 0) {
    return (
      <div className="text-center text-slate-400">
        —
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {courses.map((course) => (
        <CourseCard
          key={course.id}
          course={course}
          {...(onSelect ? { onSelect } : {})}
        />
      ))}
    </div>
  );
}