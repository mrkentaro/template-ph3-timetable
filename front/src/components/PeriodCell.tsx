import type { Course } from "../types.ts";
import { CourseCard } from "./CourseCard.tsx";

type PeriodCellProps = {
courses: Course[];
};

export function PeriodCell({ courses }: PeriodCellProps) {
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
        <CourseCard key={course.id} course={course} />
    ))}
    </div>
    );
}